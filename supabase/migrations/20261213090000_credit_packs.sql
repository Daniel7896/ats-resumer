-- Supabase Migration: replace monthly plans with one-time credit packs
--
-- One analysis costs one credit. Credits never expire.
-- To change prices or pack sizes, edit the rows in public.credit_packs.
-- To change how many credits a new account gets, edit the 'signup_credits'
-- row in public.credit_settings. The app reads both from the database, and
-- the edge functions never trust a price sent by the browser.

-- ─── 1. Configuration ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.credit_settings (
    key text PRIMARY KEY,
    value integer NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.credit_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read credit settings" ON public.credit_settings;
CREATE POLICY "Anyone can read credit settings" ON public.credit_settings
    FOR SELECT TO authenticated, anon USING (true);

INSERT INTO public.credit_settings (key, value) VALUES
    ('signup_credits', 3)
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.credit_packs (
    id text PRIMARY KEY,
    name text NOT NULL,
    credits integer NOT NULL CHECK (credits > 0),
    price numeric NOT NULL CHECK (price > 0), -- INR
    description text,
    highlight boolean DEFAULT false NOT NULL,
    active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.credit_packs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read active credit packs" ON public.credit_packs;
CREATE POLICY "Anyone can read active credit packs" ON public.credit_packs
    FOR SELECT TO authenticated, anon USING (active);

INSERT INTO public.credit_packs (id, name, credits, price, description, highlight, sort_order) VALUES
    ('starter', 'Starter', 10, 99,  'Enough to tailor your resume for a handful of applications.', false, 1),
    ('pro',     'Pro',     40, 249, 'Best value for an active job hunt.',                          true,  2)
ON CONFLICT (id) DO NOTHING;

-- ─── 2. Balance and ledger ───────────────────────────────────────────────────

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS credits integer DEFAULT 0 NOT NULL;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_credits_nonnegative;
ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_credits_nonnegative CHECK (credits >= 0);

-- Every change to a balance gets one row here, written in the same
-- transaction as the balance change, so the two can never disagree.
CREATE TABLE IF NOT EXISTS public.credit_transactions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    delta integer NOT NULL CHECK (delta <> 0),
    balance_after integer NOT NULL CHECK (balance_after >= 0),
    reason text NOT NULL CHECK (reason IN ('signup_bonus', 'purchase', 'analysis', 'refund', 'migration', 'adjustment')),
    payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
    note text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS credit_transactions_user_created_idx
    ON public.credit_transactions (user_id, created_at DESC);

-- One purchase can only ever credit an account once.
CREATE UNIQUE INDEX IF NOT EXISTS credit_transactions_one_per_payment
    ON public.credit_transactions (payment_id) WHERE reason = 'purchase';

ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own credit transactions" ON public.credit_transactions;
CREATE POLICY "Users can view their own credit transactions" ON public.credit_transactions
    FOR SELECT TO authenticated USING (auth.uid() = user_id);
-- No INSERT/UPDATE/DELETE policies: only the functions below (via service_role) write here.

-- Users may edit their own profile (e.g. full_name) but not their balance,
-- plan or expiry.
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND credits = (SELECT p.credits FROM public.profiles p WHERE p.id = auth.uid())
        AND plan IS NOT DISTINCT FROM (SELECT p.plan FROM public.profiles p WHERE p.id = auth.uid())
        AND plan_expires_at IS NOT DISTINCT FROM (SELECT p.plan_expires_at FROM public.profiles p WHERE p.id = auth.uid())
    );

-- ─── 3. Payments now buy packs ───────────────────────────────────────────────

ALTER TABLE public.payments ALTER COLUMN plan DROP NOT NULL;
ALTER TABLE public.payments
    ADD COLUMN IF NOT EXISTS pack_id text REFERENCES public.credit_packs(id),
    ADD COLUMN IF NOT EXISTS credits integer;

-- ─── 4. Credit functions (service_role only) ─────────────────────────────────

-- Add (or, with a negative delta, remove) credits and record why.
-- Returns the new balance. Raises if the balance would go below zero.
CREATE OR REPLACE FUNCTION public.grant_credits(
    p_user_id uuid,
    p_delta integer,
    p_reason text,
    p_payment_id uuid DEFAULT NULL,
    p_note text DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_balance integer;
BEGIN
    UPDATE public.profiles
    SET credits = credits + p_delta
    WHERE id = p_user_id
    RETURNING credits INTO new_balance;

    IF new_balance IS NULL THEN
        RAISE EXCEPTION 'No profile for user %', p_user_id;
    END IF;

    INSERT INTO public.credit_transactions (user_id, delta, balance_after, reason, payment_id, note)
    VALUES (p_user_id, p_delta, new_balance, p_reason, p_payment_id, p_note);

    RETURN new_balance;
END;
$$;

-- Take one credit for an analysis. Returns the new balance, or NULL when the
-- user has no credits. The row lock on UPDATE means two requests at once can
-- never both spend the last credit.
CREATE OR REPLACE FUNCTION public.consume_credit(p_user_id uuid, p_note text DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_balance integer;
BEGIN
    UPDATE public.profiles
    SET credits = credits - 1
    WHERE id = p_user_id AND credits > 0
    RETURNING credits INTO new_balance;

    IF new_balance IS NULL THEN
        RETURN NULL;
    END IF;

    INSERT INTO public.credit_transactions (user_id, delta, balance_after, reason, note)
    VALUES (p_user_id, -1, new_balance, 'analysis', p_note);

    RETURN new_balance;
END;
$$;

-- Give back the credit taken by consume_credit when the analysis fails.
CREATE OR REPLACE FUNCTION public.refund_credit(p_user_id uuid, p_note text DEFAULT NULL)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT public.grant_credits(p_user_id, 1, 'refund', NULL, COALESCE(p_note, 'Analysis failed'));
$$;

-- Mark a verified Razorpay order as paid and add its credits, exactly once.
-- Call only after the payment signature has been checked.
-- Returns the user's balance and whether this call did the crediting.
CREATE OR REPLACE FUNCTION public.complete_credit_purchase(
    p_order_id text,
    p_payment_id text,
    p_signature text
)
RETURNS TABLE (user_id uuid, credits_added integer, balance integer, already_completed boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    pay public.payments%ROWTYPE;
    new_balance integer;
BEGIN
    -- Lock the order row so concurrent verify calls are serialised.
    SELECT * INTO pay FROM public.payments WHERE razorpay_order_id = p_order_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Unknown order %', p_order_id;
    END IF;
    IF pay.credits IS NULL OR pay.credits <= 0 THEN
        RAISE EXCEPTION 'Order % is not a credit pack purchase', p_order_id;
    END IF;

    IF pay.status = 'paid' THEN
        RETURN QUERY
            SELECT pay.user_id, 0, (SELECT p.credits FROM public.profiles p WHERE p.id = pay.user_id), true;
        RETURN;
    END IF;

    UPDATE public.payments
    SET status = 'paid', razorpay_payment_id = p_payment_id, razorpay_signature = p_signature
    WHERE id = pay.id;

    new_balance := public.grant_credits(
        pay.user_id, pay.credits, 'purchase', pay.id,
        format('%s pack (%s credits)', COALESCE(pay.pack_id, 'credit'), pay.credits)
    );

    RETURN QUERY SELECT pay.user_id, pay.credits, new_balance, false;
END;
$$;

REVOKE ALL ON FUNCTION public.grant_credits(uuid, integer, text, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.consume_credit(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_credit(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_credit_purchase(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_credits(uuid, integer, text, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.consume_credit(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_credit(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_credit_purchase(text, text, text) TO service_role;

-- ─── 5. Free credits on signup ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    starting_credits integer;
BEGIN
    SELECT value INTO starting_credits FROM public.credit_settings WHERE key = 'signup_credits';
    starting_credits := COALESCE(starting_credits, 0);

    INSERT INTO public.profiles (id, full_name, plan, credits)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'User'),
        'free',
        starting_credits
    );

    IF starting_credits > 0 THEN
        INSERT INTO public.credit_transactions (user_id, delta, balance_after, reason, note)
        VALUES (new.id, starting_credits, starting_credits, 'signup_bonus', 'Welcome credits');
    END IF;

    RETURN new;
END;
$$;

-- ─── 6. Move existing users over ─────────────────────────────────────────────
-- Nobody loses anything: each existing account starts with whichever is larger,
-- the scans left this month on their current plan (paid plans that have not
-- lapsed), or the new signup bonus.

WITH settings AS (
    SELECT COALESCE((SELECT value FROM public.credit_settings WHERE key = 'signup_credits'), 0) AS signup_credits
),
remaining AS (
    SELECT
        p.id,
        GREATEST(
            COALESCE(pl.monthly_analyses, 0) - COALESCE(u.analyses_count, 0),
            0
        ) AS scans_left
    FROM public.profiles p
    LEFT JOIN public.plan_limits pl
        ON pl.plan = CASE
            WHEN p.plan <> 'free' AND (p.plan_expires_at IS NULL OR p.plan_expires_at > now()) THEN p.plan
            ELSE 'free'
        END
    LEFT JOIN public.usage_tracking u
        ON u.user_id = p.id
       AND u.month_year = to_char(timezone('utc'::text, now()), 'YYYY-MM')
),
starting AS (
    SELECT r.id, GREATEST(r.scans_left, s.signup_credits) AS credits
    FROM remaining r CROSS JOIN settings s
),
updated AS (
    UPDATE public.profiles p
    SET credits = st.credits
    FROM starting st
    WHERE p.id = st.id
      AND st.credits > 0
      -- Only once: skip accounts that already have ledger rows.
      AND NOT EXISTS (SELECT 1 FROM public.credit_transactions t WHERE t.user_id = p.id)
    RETURNING p.id, p.credits
)
INSERT INTO public.credit_transactions (user_id, delta, balance_after, reason, note)
SELECT id, credits, credits, 'migration', 'Unused scans carried over from monthly plan'
FROM updated;

-- profiles.plan and profiles.plan_expires_at stay: they are free to carry a
-- future premium subscription (e.g. job matching, study material, mock tests)
-- that sits on top of pay-per-use credits. Analyses are charged in credits
-- whatever the plan. plan_limits, usage_tracking and the monthly quota
-- functions are kept so past data stays readable, but nothing uses them now.
COMMENT ON COLUMN public.profiles.plan IS 'Subscription tier, reserved for a future premium plan. Analyses are paid with credits.';
COMMENT ON COLUMN public.profiles.plan_expires_at IS 'End of the current subscription period, reserved for a future premium plan.';
COMMENT ON TABLE public.plan_limits IS 'Deprecated monthly quotas: replaced by credit_packs (20261213090000_credit_packs).';
COMMENT ON TABLE public.usage_tracking IS 'Deprecated monthly usage: replaced by credit_transactions (20261213090000_credit_packs).';

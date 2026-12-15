-- Defense in depth for the public API.
--
-- Supabase gives the anon and authenticated roles full table privileges by
-- default and relies on row-level security alone. RLS is already correct here,
-- but a single policy mistake (or a new column on profiles) would expose data.
-- This migration also removes the privileges themselves, so the browser can
-- only do what the app actually needs.

-- ─── 1. Signed-out visitors: read the public price lists, nothing else ──────
REVOKE ALL ON public.profiles            FROM anon;
REVOKE ALL ON public.resume_history      FROM anon;
REVOKE ALL ON public.payments            FROM anon;
REVOKE ALL ON public.credit_transactions FROM anon;
REVOKE ALL ON public.usage_tracking      FROM anon;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.credit_packs    FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.credit_settings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.plan_limits     FROM anon, authenticated;

-- ─── 2. Signed-in users ─────────────────────────────────────────────────────
-- profiles: read own row (RLS), and change only the display name.
-- credits, plan and plan_expires_at can then never be written from the browser,
-- even if the RLS check on that table is changed later.
REVOKE ALL ON public.profiles FROM authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name) ON public.profiles TO authenticated;

-- resume_history: read and delete own rows (RLS). Rows are written by the
-- analyze-resume function only.
REVOKE ALL ON public.resume_history FROM authenticated;
GRANT SELECT, DELETE ON public.resume_history TO authenticated;

-- Ledgers: read-only from the browser. Written by edge functions only.
REVOKE ALL ON public.payments            FROM authenticated;
REVOKE ALL ON public.credit_transactions FROM authenticated;
REVOKE ALL ON public.usage_tracking      FROM authenticated;
GRANT SELECT ON public.payments            TO authenticated;
GRANT SELECT ON public.credit_transactions TO authenticated;
GRANT SELECT ON public.usage_tracking      TO authenticated;

-- ─── 3. Display name: keep it short and free of markup-looking junk ────────
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_full_name_length;
UPDATE public.profiles SET full_name = left(full_name, 100) WHERE length(full_name) > 100;
ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_full_name_length CHECK (full_name IS NULL OR length(full_name) <= 100);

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
        left(COALESCE(NULLIF(trim(COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name')), ''), 'User'), 100),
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

-- The trigger function must not be callable through the API.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Supabase Migration: Premium teaser (job matches + waitlist)
--
-- After each analysis the AI also suggests the kinds of roles the resume
-- fits. Free users only see a small preview (how many roles, the best fit and
-- its title). The full list is Premium content, so it lives in its own table
-- that only an active Premium subscriber can read. Hiding it with CSS blur
-- alone would leak it: anyone could read it in the browser's dev tools.
--
-- Premium itself is not on sale yet. Users can join a waitlist instead.

-- ─── 1. Who has Premium ──────────────────────────────────────────────────────

-- True when the signed-in user is on the premium plan and it has not expired.
-- It takes no argument on purpose, so nobody can probe other users' plans.
-- profiles.plan / plan_expires_at can only be changed by the service role
-- (see the profiles UPDATE policy), so users cannot give themselves Premium.
CREATE OR REPLACE FUNCTION public.has_active_premium()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND plan = 'premium'
          AND plan_expires_at IS NOT NULL
          AND plan_expires_at > now()
    );
$$;

REVOKE ALL ON FUNCTION public.has_active_premium() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_active_premium() TO authenticated, service_role;

-- ─── 2. Free preview, stored with each report ────────────────────────────────

-- Shape: { "count": 5, "best_fit": 84, "top_role": "Frontend Developer" }
ALTER TABLE public.resume_history
    ADD COLUMN IF NOT EXISTS job_match_preview jsonb;

-- ─── 3. Full role matches (Premium only) ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.premium_job_matches (
    history_id uuid PRIMARY KEY REFERENCES public.resume_history(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    roles jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS premium_job_matches_user_idx
    ON public.premium_job_matches (user_id);

ALTER TABLE public.premium_job_matches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Premium users can view their own job matches" ON public.premium_job_matches;
CREATE POLICY "Premium users can view their own job matches" ON public.premium_job_matches
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id AND public.has_active_premium());

-- No INSERT/UPDATE/DELETE policies: only the analyze-resume function
-- (service role) writes here. Rows go away with their report.

-- ─── 4. Premium waitlist ─────────────────────────────────────────────────────

-- Only the user id is stored; the email is already in auth.users.
CREATE TABLE IF NOT EXISTS public.premium_waitlist (
    user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    source text NOT NULL DEFAULT 'pricing' CHECK (source IN ('pricing', 'results')),
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.premium_waitlist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can join the waitlist themselves" ON public.premium_waitlist;
CREATE POLICY "Users can join the waitlist themselves" ON public.premium_waitlist
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can see their own waitlist entry" ON public.premium_waitlist;
CREATE POLICY "Users can see their own waitlist entry" ON public.premium_waitlist
    FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ─── 5. Planned Premium price (INR per month), shown on the pricing page ─────

INSERT INTO public.credit_settings (key, value) VALUES
    ('premium_monthly_price', 199)
ON CONFLICT (key) DO NOTHING;

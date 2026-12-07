-- Supabase Migration: plan expiry, saved section feedback, race-safe quota

-- 1. Paid plans now last one billing period (30 days) per payment.
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS plan_expires_at timestamp with time zone;

-- Existing paid users had no expiry. Give them a full period from today
-- rather than downgrading them the moment this migration runs.
UPDATE public.profiles
SET plan_expires_at = timezone('utc'::text, now()) + interval '30 days'
WHERE plan <> 'free' AND plan_expires_at IS NULL;

-- Users may still edit their own profile (e.g. full_name), but neither plan
-- nor plan_expires_at. Only service_role (edge functions) can change those.
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can update their own profile" ON public.profiles
    FOR UPDATE TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND plan IS NOT DISTINCT FROM (SELECT p.plan FROM public.profiles p WHERE p.id = auth.uid())
        AND plan_expires_at IS NOT DISTINCT FROM (SELECT p.plan_expires_at FROM public.profiles p WHERE p.id = auth.uid())
    );

-- 2. Keep the per-section feedback so reports reopened from History show it.
ALTER TABLE public.resume_history
    ADD COLUMN IF NOT EXISTS section_feedback jsonb;

-- History rows are written only by the analyze-resume function (service_role).
-- Letting users insert rows directly allowed fake reports, so drop that policy.
DROP POLICY IF EXISTS "Users can insert their own resume history" ON public.resume_history;

-- 3. Atomically reserve one analysis against the monthly quota.
-- Returns the new count, or NULL when the user is already at the limit.
-- Concurrent requests can no longer both pass the check and exceed the quota.
CREATE OR REPLACE FUNCTION public.consume_analysis(p_user_id uuid, p_month_year text, p_limit integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_count integer;
BEGIN
    INSERT INTO public.usage_tracking AS u (user_id, month_year, analyses_count)
    VALUES (p_user_id, p_month_year, 1)
    ON CONFLICT (user_id, month_year) DO UPDATE
        SET analyses_count = u.analyses_count + 1,
            updated_at = timezone('utc'::text, now())
        WHERE p_limit IS NULL OR u.analyses_count < p_limit
    RETURNING u.analyses_count INTO new_count;

    -- A brand-new row with a limit of 0 would slip through the INSERT branch.
    IF new_count IS NOT NULL AND p_limit IS NOT NULL AND new_count > p_limit THEN
        UPDATE public.usage_tracking
        SET analyses_count = analyses_count - 1
        WHERE user_id = p_user_id AND month_year = p_month_year;
        RETURN NULL;
    END IF;

    RETURN new_count;
END;
$$;

-- Give back a reserved analysis when the AI call fails.
CREATE OR REPLACE FUNCTION public.refund_analysis(p_user_id uuid, p_month_year text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    UPDATE public.usage_tracking
    SET analyses_count = GREATEST(analyses_count - 1, 0),
        updated_at = timezone('utc'::text, now())
    WHERE user_id = p_user_id AND month_year = p_month_year;
$$;

-- Only the edge functions (service_role) may call these.
REVOKE ALL ON FUNCTION public.consume_analysis(uuid, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refund_analysis(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_analysis(uuid, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_analysis(uuid, text) TO service_role;

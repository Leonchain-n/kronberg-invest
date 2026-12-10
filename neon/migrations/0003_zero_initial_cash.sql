BEGIN;

ALTER TABLE public.profiles
  ALTER COLUMN available_cash SET DEFAULT 0.00;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_phone text;
  v_country text;
  v_referral text;
  v_has_admin boolean;
  v_role text;
  v_kyc text;
  v_verified boolean;
BEGIN
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  v_phone := coalesce(trim(new.raw_user_meta_data->>'phone'), '');
  v_country := coalesce(nullif(trim(new.raw_user_meta_data->>'country'), ''), 'United Kingdom');
  v_referral := nullif(trim(new.raw_user_meta_data->>'referral_code'), '');

  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE role = 'admin') INTO v_has_admin;
  IF NOT v_has_admin THEN
    v_role := 'admin';
    v_kyc := 'verified';
    v_verified := true;
  ELSE
    v_role := 'user';
    v_kyc := 'unsubmitted';
    v_verified := (new.email_confirmed_at IS NOT NULL);
  END IF;

  INSERT INTO public.profiles (
    id, full_name, email, phone, country, role, is_verified, kyc_status,
    two_factor_enabled, referral_code, available_cash
  ) VALUES (
    new.id, v_full_name, lower(new.email), v_phone, v_country, v_role,
    v_verified, v_kyc, false, v_referral, 0.00
  )
  ON CONFLICT (id) DO UPDATE
    SET email = excluded.email,
        is_verified = (new.email_confirmed_at IS NOT NULL) OR public.profiles.is_verified,
        updated_at = now();

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (
    new.id,
    CASE WHEN v_role = 'admin' THEN 'Administrator Console Activated' ELSE 'Welcome to Kronberg Capital Group' END,
    CASE WHEN v_role = 'admin'
      THEN 'Your primary administrator credentials are active with full governance and settlement authority.'
      ELSE 'Your investor account is ready. Submit a deposit request or complete KYC compliance to get started.'
    END,
    'security'
  );

  INSERT INTO public.audit_logs (actor_user_id, actor_email, action, details)
  VALUES (
    new.id,
    lower(new.email),
    CASE WHEN v_role = 'admin' THEN 'ADMIN_BOOTSTRAP_REGISTRATION' ELSE 'USER_REGISTRATION' END,
    format('%s onboarded from %s via Neon Auth.', CASE WHEN v_role = 'admin' THEN 'Primary Admin' ELSE 'Investor' END, v_country)
  );

  RETURN new;
END;
$$;

COMMIT;

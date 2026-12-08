BEGIN;

CREATE OR REPLACE FUNCTION public.sync_better_auth_two_factor_to_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET two_factor_enabled = COALESCE(NEW."twoFactorEnabled", false),
      updated_at = now()
  WHERE id = NEW.id::uuid;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS neon_auth_two_factor_sync ON public."user";
CREATE TRIGGER neon_auth_two_factor_sync
  AFTER UPDATE OF "twoFactorEnabled" ON public."user"
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_better_auth_two_factor_to_profile();

COMMIT;

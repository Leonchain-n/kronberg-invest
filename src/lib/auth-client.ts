import { createAuthClient } from 'better-auth/react';
import { adminClient, emailOTPClient, twoFactorClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  plugins: [
    adminClient(),
    emailOTPClient(),
    twoFactorClient({
      onTwoFactorRedirect() {
        window.dispatchEvent(new CustomEvent('kronberg:two-factor-required'));
      },
    }),
  ],
});

export const isNeonConfigured = Boolean(import.meta.env.VITE_NEON_AUTH_ENABLED === 'true');

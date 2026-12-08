import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { admin, emailOTP, twoFactor } from 'better-auth/plugins';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';

const databaseUrl = (process.env.DATABASE_URL || '').trim();
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to start Neon authentication.');
}

export const authDatabase = new Pool({
  connectionString: databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

const appUrl = (
  process.env.BETTER_AUTH_URL ||
  process.env.APP_URL ||
  `http://localhost:${process.env.PORT || 3000}`
).replace(/\/$/, '');
const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
const mailFrom = (process.env.RESEND_FROM_EMAIL || 'Kronberg Capital Group <auth@kronbergprivatefinance.org>').trim();

async function sendEmail(to: string, subject: string, html: string) {
  if (!resendApiKey) throw new Error('RESEND_API_KEY is required to send authentication emails.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: mailFrom, to: [to], subject, html }),
  });

  if (!response.ok) {
    console.error('[Neon Auth] Email delivery failed with HTTP', response.status);
    throw new Error('Authentication email could not be delivered.');
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] as string);
}

export const auth = betterAuth({
  appName: 'Kronberg Capital Group',
  baseURL: appUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [appUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'],
  database: authDatabase,
  advanced: {
    database: {
      generateId: () => randomUUID(),
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail(
        user.email,
        'Reset your Kronberg Capital Group password',
        `<p>Use the secure link below to reset your password.</p><p><a href="${escapeHtml(url)}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
      );
    },
  },
  emailVerification: {
    sendOnSignUp: false,
    autoSignInAfterVerification: true,
  },
  user: {
    additionalFields: {
      phone: { type: 'string', required: false, input: true },
      country: { type: 'string', required: false, input: true },
      referralCode: { type: 'string', required: false, input: true },
    },
  },
  plugins: [
    admin(),
    twoFactor({ issuer: 'Kronberg Capital Group' }),
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      sendVerificationOTP: async ({ email, otp, type }) => {
        const labels: Record<string, string> = {
          'email-verification': 'Verify your email address',
          'forget-password': 'Reset your password',
          'sign-in': 'Your sign-in code',
        };
        const heading = labels[type] || 'Your security code';
        await sendEmail(
          email,
          `${heading} — Kronberg Capital Group`,
          `<p>${heading} for Kronberg Capital Group.</p><p style="font-size:28px;font-weight:700;letter-spacing:8px">${escapeHtml(otp)}</p><p>This code expires in 10 minutes. If you did not request it, ignore this message.</p>`,
        );
      },
    }),
  ],
});

export { appUrl };

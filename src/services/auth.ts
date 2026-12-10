import { User, KycStatus } from '../types';
import { storage, mapProfileRowToUser } from './storage';
import { authClient, isNeonConfigured } from '../lib/auth-client';
import QRCode from 'qrcode';

export interface RegisterInput { fullName: string; email: string; phone: string; country: string; password: string; confirmPassword: string; referralCode?: string; agreeTerms: boolean }
export interface AuthState { user: User | null; isAuthenticated: boolean; isAdmin: boolean }
export interface LoginResult { success: boolean; user?: User; error?: string }
export interface RegisterResult { success: boolean; user?: User; needsEmailVerification?: boolean; error?: string }
export interface TotpEnrollmentResult { factorId: string; qrCode: string; secret: string }
const pendingPasswords = new Map<string, string>();
const errorMessage = (result: any) => {
  const error = result?.error;
  if (typeof error === 'string') return error;
  if (typeof error?.message === 'string') return error.message;
  if (typeof error?.statusText === 'string' && error.statusText) return error.statusText;
  return 'Authentication request failed.';
};
async function profileForSession(): Promise<User | null> {
  const result: any = await authClient.getSession();
  const session = result?.data?.session;
  const identity = result?.data?.user || session?.user;
  if (!identity) return null;
  try {
    const response = await fetch('/api/auth/profile', { credentials: 'include' });
    if (response.ok) {
      const payload = await response.json();
      if (payload.profile) return mapProfileRowToUser(payload.profile);
    }
  } catch { /* Session identity remains usable while profile endpoint recovers. */ }
  return { id: identity.id, fullName: identity.name || identity.email.split('@')[0], email: identity.email, phone: identity.phone || '', country: identity.country || 'United Kingdom', role: 'user', isVerified: Boolean(identity.emailVerified), kycStatus: 'unsubmitted', twoFactorEnabled: false, createdAt: new Date().toISOString(), availableCash: 0 };
}

async function verifiedSessionUser(email: string): Promise<User | null> {
  try {
    const result: any = await authClient.getSession();
    const identity = result?.data?.user || result?.data?.session?.user;
    if (
      !identity?.emailVerified ||
      identity.email?.trim().toLowerCase() !== email.trim().toLowerCase()
    ) {
      return null;
    }
    return profileForSession();
  } catch {
    return null;
  }
}
async function postJson(url: string, body: unknown) {
  const response = await fetch(url, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Request failed.');
  return payload;
}
export const auth = {
  isCloudConfigured: () => isNeonConfigured,
  getCurrentUser: () => storage.getCurrentUser(),
  async getCurrentSessionUser() { return isNeonConfigured ? profileForSession() : storage.getCurrentUser(); },
  initAuthListener(onUserChange: (user: User | null) => void, _onPasswordRecovery: () => void) {
    if (!isNeonConfigured) return () => {};
    let active = true;
    const refresh = () => { void profileForSession().then((user) => { if (active) onUserChange(user); }); };
    window.addEventListener('focus', refresh); window.addEventListener('kronberg:auth-changed', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); window.removeEventListener('kronberg:auth-changed', refresh); };
  },
  async login(email: string, password: string): Promise<LoginResult> {
    const normalized = email.trim().toLowerCase();
    if (!isNeonConfigured) { const found = storage.getUsers().find((u) => u.email.toLowerCase() === normalized); if (!found || password.length < 6) return { success: false, error: 'Invalid credentials.' }; storage.setCurrentUser(found); return { success: true, user: found }; }
    const result: any = await authClient.signIn.email({ email: normalized, password });
    if (result.data?.twoFactorRedirect) return { success: false, error: 'MFA_REQUIRED' };
    if (result.error) return { success: false, error: errorMessage(result) };
    const user = await profileForSession();
    window.dispatchEvent(new CustomEvent('kronberg:auth-changed'));
    return user ? { success: true, user } : { success: false, error: 'Unable to load investor profile.' };
  },
  async register(input: RegisterInput): Promise<RegisterResult> {
    if (!input.fullName || !input.email || !input.password || !input.country) return { success: false, error: 'Please fulfill all required institutional onboarding fields.' };
    if (input.password !== input.confirmPassword) return { success: false, error: 'Password and confirmation do not match.' };
    if (input.password.length < 8) return { success: false, error: 'Password must contain at least 8 characters.' };
    if (!input.agreeTerms) return { success: false, error: 'You must agree to the Institutional Terms & Risk Disclosures.' };
    const email = input.email.trim().toLowerCase();
    if (!isNeonConfigured) return { success: false, error: 'Neon authentication is not configured.' };
    const result: any = await authClient.signUp.email({ email, password: input.password, name: input.fullName.trim(), phone: input.phone.trim(), country: input.country.trim(), referralCode: input.referralCode?.trim() || '' } as any);
    if (result.error) return { success: false, error: errorMessage(result) };
    pendingPasswords.set(email, input.password);
    const otp: any = await (authClient as any).emailOtp.sendVerificationOtp({ email, type: 'email-verification' });
    if (otp.error) return { success: false, error: errorMessage(otp) };
    return { success: true, needsEmailVerification: true };
  },
  async resendVerificationEmail(email: string) {
    const result: any = await (authClient as any).emailOtp.sendVerificationOtp({ email: email.trim().toLowerCase(), type: 'email-verification' });
    return result.error ? { success: false, error: errorMessage(result) } : { success: true };
  },
  async verifyEmailOtp(email: string, token: string): Promise<LoginResult> {
    const normalized = email.trim().toLowerCase();
    const alreadyVerified = await verifiedSessionUser(normalized);
    if (alreadyVerified) return { success: true, user: alreadyVerified };

    const result: any = await (authClient as any).emailOtp.verifyEmail({ email: normalized, otp: token.trim() });
    if (result.error) {
      const verifiedAfterError = await verifiedSessionUser(normalized);
      if (verifiedAfterError) return { success: true, user: verifiedAfterError };
      return { success: false, error: errorMessage(result) };
    }
    const password = pendingPasswords.get(normalized); pendingPasswords.delete(normalized);
    const verifiedUser = await verifiedSessionUser(normalized);
    if (!verifiedUser && password) {
      const signedIn: any = await authClient.signIn.email({ email: normalized, password });
      if (signedIn.error) return { success: false, error: errorMessage(signedIn) };
    }
    const user = await profileForSession();
    window.dispatchEvent(new CustomEvent('kronberg:auth-changed'));
    return user ? { success: true, user } : { success: false, error: 'Email verified. Please sign in to continue.' };
  },
  async verifyLoginTotp(code: string): Promise<LoginResult> {
    const result: any = await authClient.twoFactor.verifyTotp({ code: code.trim(), trustDevice: true });
    if (result.error) return { success: false, error: errorMessage(result) };
    const user = await profileForSession();
    window.dispatchEvent(new CustomEvent('kronberg:auth-changed'));
    return user ? { success: true, user } : { success: false, error: 'Unable to load investor profile.' };
  },
  async sendPasswordReset(email: string) {
    const result: any = await authClient.requestPasswordReset({ email: email.trim().toLowerCase(), redirectTo: `${window.location.origin}/` });
    return result.error ? { success: false, error: errorMessage(result) } : { success: true };
  },
  async completePasswordReset(newPassword: string) {
    if (newPassword.length < 8) return { success: false, error: 'Password must contain at least 8 characters.' };
    const token = new URLSearchParams(window.location.search).get('token') || '';
    const result: any = await authClient.resetPassword({ newPassword, token });
    return result.error ? { success: false, error: errorMessage(result) } : { success: true };
  },
  async logout() { if (isNeonConfigured) await authClient.signOut(); storage.setCurrentUser(null); window.dispatchEvent(new CustomEvent('kronberg:auth-changed')); },
  switchRole(targetRole: 'user' | 'admin'): User { const target = storage.getUsers().find((u) => u.role === targetRole) || storage.getUsers()[0]; storage.setCurrentUser(target); return target; },
  async submitKyc(documentType: string, documentNumber: string) { const payload = await postJson('/api/account/kyc', { documentType, documentNumber }); return payload.profile ? mapProfileRowToUser(payload.profile) : null; },
  async updateKycStatus(userId: string, status: KycStatus) { const payload = await postJson('/api/admin/kyc', { userId, status }); return payload.profile ? mapProfileRowToUser(payload.profile) : null; },
  async listVerifiedTotpFactors() { return []; },
  async enrollTotpMfa(password: string): Promise<TotpEnrollmentResult> {
    const result: any = await authClient.twoFactor.enable({ password, method: 'totp', issuer: 'Kronberg Capital Group' });
    if (result.error || !result.data?.totpURI) throw new Error(errorMessage(result));
    const secret = new URL(result.data.totpURI).searchParams.get('secret') || '';
    return { factorId: 'neon-totp', qrCode: await QRCode.toDataURL(result.data.totpURI), secret };
  },
  async verifyTotpMfa(_factorId: string, code: string) {
    const result: any = await authClient.twoFactor.verifyTotp({ code: code.trim() });
    if (result.error) throw new Error(errorMessage(result));
    const state: any = await postJson('/api/db/rpc', { name: 'set_two_factor_state', args: { p_enabled: true } });
    if (state.error) throw new Error(errorMessage(state));
    return profileForSession();
  },
  async disableTotpMfa(password: string) {
    const result: any = await authClient.twoFactor.disable({ password });
    if (result.error) throw new Error(errorMessage(result));
    const state: any = await postJson('/api/db/rpc', { name: 'set_two_factor_state', args: { p_enabled: false } });
    if (state.error) throw new Error(errorMessage(state));
    return profileForSession();
  },
  async toggleTwoFactor() { const user = await profileForSession(); return user; },
  async updateProfile(fullName: string, phone: string, country: string) { const payload = await postJson('/api/account/profile', { fullName, phone, country }); return payload.profile ? mapProfileRowToUser(payload.profile) : null; },
};

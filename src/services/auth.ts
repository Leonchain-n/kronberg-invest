import { User, KycStatus } from '../types';
import { storage, mapProfileRowToUser } from './storage';
import { supabase, isSupabaseConfigured, getAccessToken } from '../lib/supabase';

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  password: string;
  confirmPassword: string;
  referralCode?: string;
  agreeTerms: boolean;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

export interface LoginResult {
  success: boolean;
  user?: User;
  error?: string;
}

export interface RegisterResult {
  success: boolean;
  user?: User;
  needsEmailVerification?: boolean;
  error?: string;
}

export interface TotpEnrollmentResult {
  factorId: string;
  qrCode: string;
  secret: string;
}

async function fetchOrProvisionProfile(authUserId: string, email: string, metadata?: Record<string, unknown>): Promise<User | null> {
  if (!supabase) return null;

  try {
    const token = await getAccessToken();
    if (token) {
      const syncRes = await fetch('/api/auth/sync-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (syncRes.ok) {
        const payload = (await syncRes.json()) as { profile?: Record<string, unknown> };
        if (payload.profile) {
          return mapProfileRowToUser(payload.profile);
        }
      }
    }
  } catch {
    // Fall back to direct RLS-protected Supabase profile read
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUserId)
    .maybeSingle();

  if (data) {
    return mapProfileRowToUser(data as Record<string, unknown>);
  }

  if (error) {
    console.warn('[Supabase] Profile query notice:', error.message);
  }

  // Fallback synthetic user object until schema.sql trigger/table is provisioned
  return {
    id: authUserId,
    fullName:
      (typeof metadata?.full_name === 'string' && metadata.full_name.trim()) ||
      email.split('@')[0] ||
      'Investor',
    email,
    phone: typeof metadata?.phone === 'string' ? metadata.phone : '',
    country: typeof metadata?.country === 'string' && metadata.country ? metadata.country : 'United Kingdom',
    role: 'user',
    isVerified: true,
    kycStatus: 'unsubmitted',
    twoFactorEnabled: false,
    referralCode: typeof metadata?.referral_code === 'string' ? metadata.referral_code : undefined,
    createdAt: new Date().toISOString(),
    availableCash: 25000.0,
  };
}

export const auth = {
  isCloudConfigured(): boolean {
    return isSupabaseConfigured;
  },

  getCurrentUser(): User | null {
    return storage.getCurrentUser();
  },

  async getCurrentSessionUser(): Promise<User | null> {
    if (!isSupabaseConfigured || !supabase) {
      return storage.getCurrentUser();
    }

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return null;
    }

    return fetchOrProvisionProfile(
      data.user.id,
      data.user.email || '',
      data.user.user_metadata as Record<string, unknown> | undefined
    );
  },

  initAuthListener(
    onUserChange: (user: User | null) => void,
    onPasswordRecovery: () => void
  ): () => void {
    if (!isSupabaseConfigured || !supabase) {
      return () => {};
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        onPasswordRecovery();
      }
      if (!session?.user) {
        onUserChange(null);
        return;
      }
      void fetchOrProvisionProfile(
        session.user.id,
        session.user.email || '',
        session.user.user_metadata as Record<string, unknown> | undefined
      ).then((profileUser) => {
        onUserChange(profileUser);
      });
    });

    return () => {
      data.subscription.unsubscribe();
    };
  },

  async login(email: string, password: string): Promise<LoginResult> {
    const normalized = email.trim().toLowerCase();

    if (!isSupabaseConfigured || !supabase) {
      const users = storage.getUsers();
      const found = users.find((u) => u.email.toLowerCase() === normalized);
      if (!found) {
        return { success: false, error: 'No account registered with this email address.' };
      }
      if (password.length < 6) {
        return { success: false, error: 'Invalid credentials provided.' };
      }
      storage.setCurrentUser(found);
      storage.addAuditLog(found.email, 'USER_LOGIN', 'Logged in successfully from web interface.');
      return { success: true, user: found };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalized,
      password,
    });

    if (error || !data.user) {
      return { success: false, error: error?.message || 'Invalid login credentials.' };
    }

    const profile = await fetchOrProvisionProfile(
      data.user.id,
      data.user.email || normalized,
      data.user.user_metadata as Record<string, unknown> | undefined
    );

    if (!profile) {
      return { success: false, error: 'Unable to load investor profile.' };
    }

    return { success: true, user: profile };
  },

  async register(input: RegisterInput): Promise<RegisterResult> {
    if (!input.fullName || !input.email || !input.password || !input.country) {
      return { success: false, error: 'Please fulfill all required institutional onboarding fields.' };
    }

    if (input.password !== input.confirmPassword) {
      return { success: false, error: 'Password and confirmation do not match.' };
    }

    if (input.password.length < 8) {
      return {
        success: false,
        error: 'Password must contain at least 8 characters including mixed case and numerals.',
      };
    }

    if (!input.agreeTerms) {
      return {
        success: false,
        error: 'You must review and agree to the Institutional Terms & Risk Disclosures.',
      };
    }

    const normalizedEmail = input.email.trim().toLowerCase();

    if (!isSupabaseConfigured || !supabase) {
      const users = storage.getUsers();
      const exists = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        return { success: false, error: 'An account with this email address is already registered.' };
      }

      const newUser: User = {
        id: `usr-${Date.now()}`,
        fullName: input.fullName.trim(),
        email: normalizedEmail,
        phone: input.phone.trim(),
        country: input.country.trim(),
        role: 'user',
        isVerified: true,
        kycStatus: 'unsubmitted',
        twoFactorEnabled: false,
        referralCode: input.referralCode?.trim() || undefined,
        createdAt: new Date().toISOString(),
        availableCash: 25000.0,
      };

      users.push(newUser);
      storage.saveUsers(users);
      storage.setCurrentUser(newUser);
      storage.addAuditLog(
        newUser.email,
        'USER_REGISTRATION',
        `New investor onboarded from ${newUser.country}. Starting demo allocation $25,000.`
      );
      return { success: true, user: newUser, needsEmailVerification: true };
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: input.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
          country: input.country.trim(),
          referral_code: input.referralCode?.trim() || '',
        },
      },
    });

    if (error) {
      return { success: false, error: error.message };
    }

    if (!data.user) {
      return { success: false, error: 'Registration could not be completed.' };
    }

    // If session is returned immediately, email confirmation is disabled in Supabase Auth settings
    if (data.session) {
      const profile = await fetchOrProvisionProfile(
        data.user.id,
        data.user.email || normalizedEmail,
        data.user.user_metadata as Record<string, unknown> | undefined
      );
      return {
        success: true,
        user: profile || undefined,
        needsEmailVerification: false,
      };
    }

    return {
      success: true,
      needsEmailVerification: true,
    };
  },

  async resendVerificationEmail(email: string): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { success: true };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) return { success: false, error: error.message };
    return { success: true };
  },

  async verifyEmailOtp(email: string, token: string): Promise<LoginResult> {
    if (!isSupabaseConfigured || !supabase) {
      const current = storage.getCurrentUser();
      return current ? { success: true, user: current } : { success: false, error: 'No pending account.' };
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'signup',
    });

    if (error || !data.user) {
      return { success: false, error: error?.message || 'Verification failed.' };
    }

    const profile = await fetchOrProvisionProfile(
      data.user.id,
      data.user.email || email,
      data.user.user_metadata as Record<string, unknown> | undefined
    );

    if (!profile) {
      return { success: false, error: 'Unable to load investor profile.' };
    }

    return { success: true, user: profile };
  },

  async sendPasswordReset(email: string): Promise<{ success: boolean; error?: string }> {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      return { success: false, error: 'Please enter your registered email address.' };
    }

    if (!isSupabaseConfigured || !supabase) {
      return { success: true };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(normalized, {
      redirectTo: window.location.origin,
    });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  },

  async completePasswordReset(newPassword: string): Promise<{ success: boolean; error?: string }> {
    if (newPassword.length < 8) {
      return { success: false, error: 'Password must contain at least 8 characters.' };
    }

    if (!isSupabaseConfigured || !supabase) {
      return { success: true };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  },

  async logout(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const current = storage.getCurrentUser();
      if (current) {
        storage.addAuditLog(current.email, 'USER_LOGOUT', 'Session terminated by user.');
      }
      storage.setCurrentUser(null);
      return;
    }

    await supabase.auth.signOut();
  },

  switchRole(targetRole: 'user' | 'admin'): User {
    const users = storage.getUsers();
    let target = users.find((u) => u.role === targetRole);
    if (!target) {
      target = users[0];
    }
    storage.setCurrentUser(target);
    storage.addAuditLog(
      target.email,
      'ROLE_SWITCH',
      `Quick switched role to: ${target.role.toUpperCase()}`
    );
    return target;
  },

  async submitKyc(documentType: string, documentNumber: string): Promise<User | null> {
    if (!isSupabaseConfigured || !supabase) {
      const current = storage.getCurrentUser();
      if (!current) return null;
      const updated: User = {
        ...current,
        kycStatus: 'pending',
        kycDocumentType: documentType,
        kycSubmittedAt: new Date().toISOString(),
      };
      storage.setCurrentUser(updated);
      storage.addAuditLog(
        current.email,
        'KYC_SUBMISSION',
        `Submitted ${documentType} (Doc ref: ${documentNumber.slice(-4).padStart(documentNumber.length, '*')})`
      );
      return updated;
    }

    const { data, error } = await supabase.rpc('submit_user_kyc', {
      p_doc_type: documentType,
      p_doc_number: documentNumber,
    });

    if (error || !data) {
      throw new Error(error?.message || 'Unable to submit KYC document.');
    }

    return mapProfileRowToUser(data as Record<string, unknown>);
  },

  async updateKycStatus(userId: string, status: KycStatus): Promise<User | null> {
    if (!isSupabaseConfigured || !supabase) {
      const users = storage.getUsers();
      const target = users.find((u) => u.id === userId);
      if (!target) return null;
      target.kycStatus = status;
      storage.saveUsers(users);
      const currentUser = storage.getCurrentUser();
      if (currentUser && currentUser.id === userId) {
        storage.setCurrentUser(target);
      }
      storage.addAuditLog(
        'compliance@kronbergcapital.com',
        'KYC_STATUS_DECISION',
        `User ${target.email} KYC status updated to: ${status.toUpperCase()}`
      );
      return target;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/kyc', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ userId, status }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to update KYC decision.');
    }

    const payload = (await res.json()) as { profile: Record<string, unknown> };
    return mapProfileRowToUser(payload.profile);
  },

  async listVerifiedTotpFactors(): Promise<Array<{ id: string; friendlyName?: string }>> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error || !data) return [];
    return (data.totp || [])
      .filter((f) => f.status === 'verified')
      .map((f) => ({ id: f.id, friendlyName: f.friendly_name }));
  },

  async enrollTotpMfa(): Promise<TotpEnrollmentResult> {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase MFA requires live Supabase Auth configuration.');
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: 'Kronberg Capital Authenticator',
    });
    if (error || !data) {
      throw new Error(error?.message || 'Unable to start MFA enrollment.');
    }
    return {
      factorId: data.id,
      qrCode: data.totp.qr_code,
      secret: data.totp.secret,
    };
  },

  async verifyTotpMfa(factorId: string, code: string): Promise<User | null> {
    if (!isSupabaseConfigured || !supabase) {
      return this.toggleTwoFactor();
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: code.trim(),
    });
    if (error) {
      throw new Error(error.message || 'Invalid 6-digit authenticator token.');
    }
    const { data, error: rpcErr } = await supabase.rpc('set_two_factor_state', { p_enabled: true });
    if (rpcErr || !data) {
      return this.getCurrentSessionUser();
    }
    return mapProfileRowToUser(data as Record<string, unknown>);
  },

  async disableTotpMfa(): Promise<User | null> {
    if (!isSupabaseConfigured || !supabase) {
      return this.toggleTwoFactor();
    }
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const allTotp = factors?.totp || [];
    for (const f of allTotp) {
      await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.rpc('set_two_factor_state', { p_enabled: false });
    if (error || !data) {
      return this.getCurrentSessionUser();
    }
    return mapProfileRowToUser(data as Record<string, unknown>);
  },

  async toggleTwoFactor(): Promise<User | null> {
    const current = storage.getCurrentUser();
    if (!current) return null;
    const updated: User = {
      ...current,
      twoFactorEnabled: !current.twoFactorEnabled,
    };
    storage.setCurrentUser(updated);
    storage.addAuditLog(
      current.email,
      '2FA_STATE_CHANGE',
      `Two-factor authentication ${updated.twoFactorEnabled ? 'ENABLED' : 'DISABLED'}`
    );
    return updated;
  },

  async updateProfile(fullName: string, phone: string, country: string): Promise<User | null> {
    if (!isSupabaseConfigured || !supabase) {
      const current = storage.getCurrentUser();
      if (!current) return null;
      const updated: User = {
        ...current,
        fullName,
        phone,
        country,
      };
      storage.setCurrentUser(updated);
      storage.addAuditLog(current.email, 'PROFILE_UPDATE', 'Investor profile details updated.');
      return updated;
    }

    const { data, error } = await supabase.rpc('update_user_profile', {
      p_full_name: fullName,
      p_phone: phone,
      p_country: country,
    });

    if (error || !data) {
      throw new Error(error?.message || 'Unable to save investor profile.');
    }
    return mapProfileRowToUser(data as Record<string, unknown>);
  },
};

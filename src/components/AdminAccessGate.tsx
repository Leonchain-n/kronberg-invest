import React, { useEffect, useState } from 'react';
import { KeyRound, Shield } from 'lucide-react';
import { User } from '../types';
import { mapProfileRowToUser } from '../services/storage';

const FALLBACK_ADMIN_USER: User = {
  id: '00000000-0000-0000-0000-000000000001',
  fullName: 'System Administrator',
  email: 'system-admin@kronberg.local',
  phone: '',
  country: 'United Kingdom',
  role: 'admin',
  isVerified: true,
  kycStatus: 'verified',
  twoFactorEnabled: false,
  createdAt: new Date().toISOString(),
  availableCash: 0,
};

interface AdminAccessGateProps {
  children: React.ReactNode | ((adminUser: User) => React.ReactNode);
}

export const AdminAccessGate: React.FC<AdminAccessGateProps> = ({ children }) => {
  const [isChecking, setIsChecking] = useState(true);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [adminUser, setAdminUser] = useState<User>(FALLBACK_ADMIN_USER);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch('/api/admin/access', { credentials: 'include' })
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Unable to verify administrator access.');
        if (active) {
          if (result.adminProfile) setAdminUser(mapProfileRowToUser(result.adminProfile));
          setIsUnlocked(Boolean(result.unlocked));
        }
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to verify administrator access.');
      })
      .finally(() => {
        if (active) setIsChecking(false);
      });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin/access/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Passcode was not accepted.');
      if (result.adminProfile) setAdminUser(mapProfileRowToUser(result.adminProfile));
      setIsUnlocked(true);
      setPasscode('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to verify the passcode.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isUnlocked) return <>{typeof children === 'function' ? children(adminUser) : children}</>;

  return (
    <section className="min-h-[55vh] px-5 py-16 flex items-center justify-center">
      <div className="w-full max-w-md border border-[#A35139]/30 dark:border-[#FFB162]/25 bg-white/70 dark:bg-[#141D26] p-7 sm:p-9 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <span className="w-11 h-11 flex items-center justify-center bg-[#1B2632] text-[#FFB162] dark:bg-[#2C3B4D]">
            <Shield size={21} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#A35139] dark:text-[#FFB162]">Restricted access</p>
            <h1 className="text-xl font-semibold">Administrator Passcode</h1>
          </div>
        </div>

        {isChecking ? (
          <p className="text-sm opacity-70" role="status">Checking access...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <label htmlFor="admin-passcode" className="block text-sm font-medium mb-2">Passcode</label>
            <div className="relative">
              <KeyRound size={17} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-55" aria-hidden="true" />
              <input
                id="admin-passcode"
                type="password"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                autoComplete="current-password"
                required
                autoFocus
                className="w-full border border-[#1B2632]/20 dark:border-white/15 bg-white dark:bg-[#1B2632] py-3 pl-10 pr-3 outline-none focus:border-[#A35139] dark:focus:border-[#FFB162]"
              />
            </div>
            {error && <p className="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>}
            <button
              type="submit"
              disabled={isSubmitting || !passcode}
              className="mt-5 w-full px-4 py-3 font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] disabled:opacity-60"
            >
              {isSubmitting ? 'Verifying...' : 'Unlock Admin Page'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
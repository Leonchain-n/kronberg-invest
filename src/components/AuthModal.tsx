import crestImage from '../assets/images/kronberg_crest_emblem_1796172451052.jpg';
import React, { useState } from 'react';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Phone,
  Globe,
  Sparkles,
  KeyRound,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';
import { auth, RegisterInput } from '../services/auth';
import { User } from '../types';
import { useTranslation } from '../services/i18n';
import { isNeonConfigured } from '../lib/auth-client';

interface AuthModalProps {
  initialTab?: 'login' | 'register' | 'resetPassword';
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialTab = 'login',
  onClose,
  onSuccess,
}) => {
  const { tr, t } = useTranslation();
  const [tab, setTab] = useState<'login' | 'register' | 'forgot' | 'verifyEmail' | 'verifyMfa' | 'resetPassword'>(initialTab);

  // Login form state
  const [loginEmail, setLoginEmail] = useState<string>(isNeonConfigured ? '' : 'investor@kronbergcapital.com');
  const [loginPassword, setLoginPassword] = useState<string>(isNeonConfigured ? '' : 'VaultAccess2026!');
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);

  // Register form state
  const [regFullName, setRegFullName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regCountry, setRegCountry] = useState<string>('United Kingdom');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regConfirmPassword, setRegConfirmPassword] = useState<string>('');
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState<boolean>(false);
  const [regReferral, setRegReferral] = useState<string>('');
  const [agreeTerms, setAgreeTerms] = useState<boolean>(false);

  // Forgot & Password reset state
  const [forgotEmail, setForgotEmail] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [showResetPassword, setShowResetPassword] = useState<boolean>(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState<boolean>(false);

  // Verification state
  const [enteredCode, setEnteredCode] = useState<string>('');

  // Status/Error
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Fast Demo Login Handler (Local Preview Mode only)
  const handleQuickDemo = (role: 'user' | 'admin') => {
    const user = auth.switchRole(role);
    onSuccess(user);
    onClose();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const res = await auth.login(loginEmail, loginPassword);
      if (!res.success || !res.user) {
        if (res.error === 'MFA_REQUIRED') {
          setTab('verifyMfa');
          setEnteredCode('');
          return;
        }
        let message = res.error || 'Authentication failure.';
        if (isNeonConfigured && message.toLowerCase().includes('invalid login credentials')) {
          message =
            'Invalid email or password. Check your credentials or use account recovery.';
        }
        setError(message);
        return;
      }

      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The sign-in service could not be reached. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null); setIsLoading(true);
    try {
      const res = await auth.verifyLoginTotp(enteredCode);
      if (!res.success || !res.user) { setError(res.error || 'Authenticator code was not accepted.'); return; }
      onSuccess(res.user); onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The authentication service could not be reached. Please try again.');
    } finally { setIsLoading(false); }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const input: RegisterInput = {
        fullName: regFullName,
        email: regEmail,
        phone: regPhone,
        country: regCountry,
        password: regPassword,
        confirmPassword: regConfirmPassword,
        referralCode: regReferral,
        agreeTerms,
      };

      const res = await auth.register(input);
      if (!res.success) {
        setError(res.error || 'Onboarding error.');
        return;
      }

      if (!res.needsEmailVerification && res.user) {
        onSuccess(res.user);
        onClose();
        return;
      }

      setTab('verifyEmail');
      setSuccessMsg(
        `Check ${regEmail} for a 6-digit verification code. It expires in 10 minutes.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The account service could not be reached. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await auth.verifyEmailOtp(regEmail, enteredCode);
      if (!res.success || !res.user) {
        setError(res.error || 'Unable to verify the code. Check it and try again.');
        return;
      }

      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The verification service could not be reached. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await auth.resendVerificationEmail(regEmail);
      if (!res.success) {
        setError(res.error || 'Unable to resend verification email.');
      } else {
        setSuccessMsg(`Verification email re-dispatched to ${regEmail}.`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const res = await auth.sendPasswordReset(forgotEmail);
      if (!res.success) {
        setError(res.error || 'Unable to dispatch password recovery email.');
        return;
      }
      setSuccessMsg('A secure password recovery link has been sent to your email address.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompletePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (newPassword !== confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await auth.completePasswordReset(newPassword);
      if (!res.success) {
        setError(res.error || 'Unable to update password.');
        return;
      }
      const user = await auth.getCurrentSessionUser();
      if (user) {
        onSuccess(user);
        onClose();
      } else {
        window.history.replaceState({}, '', window.location.pathname);
        setTab('login');
        setSuccessMsg('Password updated. Sign in with your new password.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto overscroll-contain">
      <div className="max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-8 rounded-3xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/35 text-[#1B2632] dark:text-[#EEE9DF] shadow-2xl relative my-0 sm:my-2 overscroll-contain">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-2 mb-6">
          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/50 mx-auto mb-3 shadow-lg">
            <img
              src={crestImage}
              alt="Kronberg Capital Group Crest"
              className="w-full h-full object-cover scale-110"
              referrerPolicy="no-referrer"
            />
          </div>
          <h3 className="text-2xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
            {tab === 'login' && tr('Institutional Sign In')}
            {tab === 'register' && tr('Open Investor Account')}
            {tab === 'forgot' && tr('Account Recovery')}
            {tab === 'verifyEmail' && tr('Verify Email Address')}
            {tab === 'verifyMfa' && tr('Authenticator Verification')}
            {tab === 'resetPassword' && tr('Set New Password')}
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#C9C1B1]">
            {tr('Kronberg Capital Group Custody & Trading')}
          </p>
        </div>

        {/* Local Setup Hint & Quick Preview Switcher (Shown only when Neon env vars are not yet set) */}
        {!isNeonConfigured && (tab === 'login' || tab === 'register') && (
          <div className="p-3.5 mb-6 rounded-xl bg-[#E5DFD3] dark:bg-[#1B2632] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1]">
              <span className="flex items-center gap-1 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
                {tr('Browser Preview Mode (Neon Not Connected)')}
              </span>
              <span className="text-[10px] uppercase font-mono text-[#A35139] dark:text-[#FFB162]">Local</span>
            </div>
            <p className="text-[11px] text-[#2C3B4D]/85 dark:text-[#C9C1B1]/85 leading-relaxed">
              Run <code className="font-mono font-semibold text-[#A35139] dark:text-[#FFB162]">npm run setup</code> to connect Neon, then run <code className="font-mono">Neon/schema.sql</code> once in the Neon SQL Editor. Get the URL and publishable key from the project’s Connect dialog. See <code className="font-mono">README.md</code> for the quick setup.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo('user')}
                className="py-1.5 px-2 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/30 transition-colors text-center cursor-pointer"
              >
                {tr('Preview Investor')}
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('admin')}
                className="py-1.5 px-2 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 transition-colors text-center cursor-pointer"
              >
                {tr('Preview Admin Console')}
              </button>
            </div>
          </div>
        )}

        {/* Tabs for Login / Register */}
        {(tab === 'login' || tab === 'register') && (
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#E5DFD3] dark:bg-[#1B2632] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 mb-6 text-xs font-semibold">
            <button
              onClick={() => {
                setTab('login');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg transition-colors cursor-pointer ${
                tab === 'login' ? 'bg-[#FFB162] text-[#1B2632]' : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
              }`}
            >
              {t.nav.login}
            </button>
            <button
              onClick={() => {
                setTab('register');
                setError(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg transition-colors cursor-pointer ${
                tab === 'register' ? 'bg-[#FFB162] text-[#1B2632]' : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
              }`}
            >
              {t.nav.register}
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800/50 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800/50 text-xs text-emerald-700 dark:text-emerald-300">
            {successMsg}
          </div>
        )}

        {/* TAB: LOGIN */}
        {tab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Email Address')}</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="investor@domain.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <label className="text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Password')}</label>
                <button
                  type="button"
                  onClick={() => {
                    setTab('forgot');
                    setError(null);
                    setSuccessMsg(null);
                    setForgotEmail(loginEmail);
                  }}
                  className="text-[11px] text-[#A35139] dark:text-[#FFB162] hover:underline cursor-pointer"
                >
                  {tr('Account Recovery')}?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((v) => !v)}
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-lg cursor-pointer transition-all disabled:opacity-50"
            >
              {isLoading ? tr('Authenticating...') : t.nav.login}
            </button>
          </form>
        )}

        {/* TAB: REGISTER */}
        {tab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
            <div className="space-y-1">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Full Legal Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Lord Julian Sterling"
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="investor@domain.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Phone Number</label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    placeholder="+44 20..."
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full pl-8 pr-2 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Country</label>
                <div className="relative">
                  <Globe className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Switzerland"
                    value={regCountry}
                    onChange={(e) => setRegCountry(e.target.value)}
                    className="w-full pl-8 pr-2 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Password</label>
                <div className="relative">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    placeholder="Min 8 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((v) => !v)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showRegConfirmPassword ? 'text' : 'password'}
                    required
                    placeholder="Confirm"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegConfirmPassword((v) => !v)}
                    aria-label={showRegConfirmPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                  >
                    {showRegConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Referral Code (Optional)</label>
              <input
                type="text"
                placeholder="e.g. KRONBERG-GOLD"
                value={regReferral}
                onChange={(e) => setRegReferral(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs font-mono text-[#1B2632] dark:text-[#EEE9DF]"
              />
            </div>

            <label className="flex items-start gap-2 pt-2 text-xs text-[#2C3B4D] dark:text-[#C9C1B1] cursor-pointer">
              <input
                type="checkbox"
                required
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 rounded border-[#FFB162] accent-[#FFB162]"
              />
              <span>
                I agree to the Institutional Terms of Service, Custody Trust Agreement, and Risk Disclosure.
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-lg cursor-pointer transition-all disabled:opacity-50"
            >
              {isLoading ? tr('Provisioning Account...') : 'Complete Account Application'}
            </button>
          </form>
        )}

        {/* TAB: VERIFY EMAIL */}
        {tab === 'verifyEmail' && (
          <form onSubmit={handleVerifyEmail} className="space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FFB162]/20 border border-[#FFB162]/40 flex items-center justify-center mx-auto text-[#A35139] dark:text-[#FFB162]">
              <KeyRound className="w-6 h-6" />
            </div>

            <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
              Enter the 6-digit verification code sent to <strong className="text-[#1B2632] dark:text-[#EEE9DF]">{regEmail}</strong>. The code expires in 10 minutes.
            </p>

            <div className="space-y-1 text-left">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Enter 6-Digit Verification Token</label>
              <input
                type="text"
                maxLength={8}
                required
                inputMode="numeric"
                pattern="[0-9]{6}"
                placeholder="6-digit email OTP"
                value={enteredCode}
                onChange={(e) => setEnteredCode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-center font-mono text-lg tracking-widest text-[#1B2632] dark:text-[#EEE9DF]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer shadow-md disabled:opacity-50"
            >
              {isLoading ? tr('Verifying...') : 'Verify & Launch Dashboard'}
            </button>

            <button
                type="button"
                onClick={handleResendVerification}
                disabled={isLoading}
                className="w-full py-2 text-xs text-[#A35139] dark:text-[#FFB162] hover:underline flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Resend Verification Email</span>
              </button>
          </form>
        )}

        {tab === 'verifyMfa' && (
          <form onSubmit={handleVerifyMfa} className="space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-[#FFB162]/20 border border-[#FFB162]/40 flex items-center justify-center mx-auto text-[#A35139] dark:text-[#FFB162]"><KeyRound className="w-6 h-6" /></div>
            <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Enter the 6-digit code from your authenticator app.</p>
            <input type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={enteredCode} onChange={(e) => setEnteredCode(e.target.value)} placeholder="6-digit authenticator code" className="w-full px-3 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-center font-mono text-lg tracking-widest text-[#1B2632] dark:text-[#EEE9DF]" />
            <button type="submit" disabled={isLoading} className="w-full py-3 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] shadow-md disabled:opacity-50">{isLoading ? 'Verifying…' : 'Verify & Sign In'}</button>
          </form>
        )}

        {/* TAB: FORGOT PASSWORD */}
        {tab === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
              Enter your registered institutional email to receive a secure password recovery link through our secure sign-in service.
            </p>
            <div className="space-y-1">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Email Address</label>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="investor@domain.com"
                className="w-full px-3 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Sending Recovery Link...' : 'Send Recovery Link'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
                setSuccessMsg(null);
              }}
              className="w-full text-center text-xs text-[#A35139] dark:text-[#FFB162] hover:underline cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {/* TAB: RESET PASSWORD (TRIGGERED BY PASSWORD_RECOVERY EVENT) */}
        {tab === 'resetPassword' && (
          <form onSubmit={handleCompletePasswordReset} className="space-y-4">
            <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
              Enter and confirm your new institutional account password.
            </p>
            <div className="space-y-1">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">New Password</label>
              <div className="relative">
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="Min 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword((v) => !v)}
                  aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                >
                  {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showResetConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="Confirm new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                />
                <button
                  type="button"
                  onClick={() => setShowResetConfirmPassword((v) => !v)}
                  aria-label={showResetConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                >
                  {showResetConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Updating Password...' : 'Update Account Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

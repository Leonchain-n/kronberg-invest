import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  Download,
  ArrowDownToLine,
  ArrowUpFromLine,
  ShieldCheck,
  ShieldAlert,
  Bell,
  Settings,
  User as UserIcon,
  Lock,
  ChevronRight,
  FileCheck,
  CheckCircle2,
  Layers,
  Briefcase,
  Users,
  Home,
  Landmark,
  Sun,
  Moon,
  Globe,
  KeyRound,
  Search,
  BarChart3,
  Check,
  X,
  Compass,
  Eye,
  EyeOff,
  RefreshCw,
  Clock,
} from 'lucide-react';
import {
  User,
  PortfolioHolding,
  Transaction,
  NotificationItem,
  AssetOpportunity,
  AnnouncementItem,
  ManagedInvestmentContract,
  IndexFundAccountType,
  IndexFundTierPlan,
  SupportedLanguage,
} from '../types';
import { storage } from '../services/storage';
import { auth, TotpEnrollmentResult } from '../services/auth';
import { isNeonConfigured } from '../lib/auth-client';
import { useTranslation } from '../services/i18n';
import {
  INDEX_FUND_ACCOUNT_META,
  INDEX_FUND_TIERS,
  COLLECTIVE_COMMODITIES_BASKET,
  calculateIndexFundProjection,
} from '../services/managedFundsData';
import { CRYPTO_DEPOSIT_METHODS, getCryptoDepositMethod } from '../services/depositMethods';

interface UserDashboardProps {
  user: User;
  onTradeAsset: (asset: AssetOpportunity) => void;
  onSelectAsset: (asset: AssetOpportunity) => void;
  onUserUpdate: (updated: User) => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
  onExploreAssets?: () => void;
}

const EUR_TO_USD_RATE = 1.08;

type DashboardTab =
  | 'overview'
  | 'index_funds'
  | 'holdings'
  | 'transactions'
  | 'settings'
  | 'kyc'
  | 'security'
  | 'support';

export const UserDashboard: React.FC<UserDashboardProps> = ({
  user,
  onTradeAsset,
  onSelectAsset,
  onUserUpdate,
  isDarkMode = true,
  onToggleTheme,
  onExploreAssets,
}) => {
  const { t, tr, currentLang, changeLanguage, languageList } = useTranslation();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [timeframe, setTimeframe] = useState<'1D' | '1W' | '1M' | '1Y' | 'ALL'>('1M');
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [contracts, setContracts] = useState<ManagedInvestmentContract[]>([]);
  const [assets, setAssets] = useState<AssetOpportunity[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(true);

  // Deposit / Withdrawal Modals
  const [showDepositModal, setShowDepositModal] = useState<boolean>(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState<boolean>(false);
  const [depositAmount, setDepositAmount] = useState<string>('25000');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('10000');
  const [depositMethod, setDepositMethod] = useState<string>('eth');
  const [withdrawBank, setWithdrawBank] = useState<string>(
    'Barclays Private Bank London (GB82 BARC 2000 0012 3456 78)'
  );

  // Index Funds workflow state inside Dashboard
  const [selectedAccountType, setSelectedAccountType] = useState<IndexFundAccountType>('personal');
  const [selectedTierId, setSelectedTierId] = useState<string>('idx-personal-t1');
  const [yieldMode, setYieldMode] = useState<'simple' | 'compounded'>('simple');
  const [pendingIndexTier, setPendingIndexTier] = useState<IndexFundTierPlan | null>(null);
  const [agreeMandate, setAgreeMandate] = useState<boolean>(false);
  const [indexAllocError, setIndexAllocError] = useState<string | null>(null);
  const [indexAllocBusy, setIndexAllocBusy] = useState<boolean>(false);
  const [indexReceipt, setIndexReceipt] = useState<ManagedInvestmentContract | null>(null);

  // Transaction History Filters
  const [txSearch, setTxSearch] = useState<string>('');
  const [txTypeFilter, setTxTypeFilter] = useState<string>('all');
  const [txStatusFilter, setTxStatusFilter] = useState<string>('all');

  // KYC state
  const [kycDocType, setKycDocType] = useState<string>('Passport');
  const [kycDocNumber, setKycDocNumber] = useState<string>('');
  const [kycSuccessMsg, setKycSuccessMsg] = useState<string | null>(null);

  // Profile, Settings & Security state
  const [profileName, setProfileName] = useState<string>(user.fullName);
  const [profilePhone, setProfilePhone] = useState<string>(user.phone);
  const [profileCountry, setProfileCountry] = useState<string>(user.country);
  const [profileSaved, setProfileSaved] = useState<boolean>(false);
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState<boolean>(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [passwordBusy, setPasswordBusy] = useState<boolean>(false);

  // Support / Advisory state
  const [supportSent, setSupportSent] = useState<boolean>(false);
  const [supportMessage, setSupportMessage] = useState<string>('');
  const [supportError, setSupportError] = useState<string | null>(null);

  // Shared error, confirmation & MFA state
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [mfaEnrollment, setMfaEnrollment] = useState<TotpEnrollmentResult | null>(null);
  const [mfaCode, setMfaCode] = useState<string>('');
  const [mfaBusy, setMfaBusy] = useState<boolean>(false);

  const refreshData = async () => {
    setLoadingData(true);
    try {
      const [h, txs, notifs, catalog, managedList, ancs] = await Promise.all([
        storage.fetchHoldings(user.id),
        storage.fetchTransactions(user.id),
        storage.fetchNotifications(user.id),
        storage.fetchAssets(),
        storage.fetchManagedContracts(user.id),
        storage.fetchAnnouncementsAsync(),
      ]);
      setHoldings(h);
      setTransactions(txs);
      setNotifications(notifs);
      setAssets(catalog);
      setContracts(managedList);
      setAnnouncements(ancs);
    } finally {
      setLoadingData(false);
    }
  };

  const handleManualSync = async () => {
    const freshUser = await auth.getCurrentSessionUser();
    if (freshUser) {
      onUserUpdate(freshUser);
    }
    await refreshData();
  };

  useEffect(() => {
    void refreshData();
    setProfileName(user.fullName);
    setProfilePhone(user.phone);
    setProfileCountry(user.country);
  }, [user.id, user.availableCash, user.fullName, user.phone, user.country]);

  // Index Fund computed selections
  const accountTiers = useMemo(
    () => INDEX_FUND_TIERS.filter((tier) => tier.accountType === selectedAccountType),
    [selectedAccountType]
  );

  const selectedTier = useMemo(() => {
    return accountTiers.find((tier) => tier.id === selectedTierId) || accountTiers[0];
  }, [accountTiers, selectedTierId]);

  const tierProjection = useMemo(
    () => calculateIndexFundProjection(selectedTier, yieldMode),
    [selectedTier, yieldMode]
  );

  const handleSelectAccountType = (type: IndexFundAccountType) => {
    setSelectedAccountType(type);
    const firstTier = INDEX_FUND_TIERS.find((tier) => tier.accountType === type);
    if (firstTier) setSelectedTierId(firstTier.id);
  };

  // Portfolio aggregate computations
  const totalHoldingsValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
  const totalHoldingsInvested = holdings.reduce((sum, h) => sum + h.totalInvested, 0);
  const activeContractsPrincipalEur = contracts
    .filter((c) => c.status === 'active')
    .reduce((sum, c) => sum + c.principalAmount, 0);
  const totalManagedPrincipalEur = contracts.reduce((sum, c) => sum + c.principalAmount, 0);
  const totalManagedProjectedPayoutEur = contracts.reduce((sum, c) => sum + c.projectedFinalPayout, 0);
  const totalManagedProjectedProfitEur = contracts.reduce((sum, c) => sum + c.projectedProfit, 0);
  const activeContractsPrincipalUsd = Number((activeContractsPrincipalEur * EUR_TO_USD_RATE).toFixed(2));

  const totalPortfolioValue = totalHoldingsValue + user.availableCash + activeContractsPrincipalUsd;
  const totalAmountInvested = totalHoldingsInvested + activeContractsPrincipalUsd;
  const unrealizedPnL = totalHoldingsValue - totalHoldingsInvested;
  const unrealizedPnLPercent = totalHoldingsInvested > 0 ? (unrealizedPnL / totalHoldingsInvested) * 100 : 0;

  const realizedDividendsUsd = transactions
    .filter((tx) => tx.type === 'dividend' && tx.status === 'completed')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const projectedIndexProfitUsd = Number((totalManagedProjectedProfitEur * EUR_TO_USD_RATE).toFixed(2));
  const combinedYieldUsd = realizedDividendsUsd + projectedIndexProfitUsd;

  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const pendingTransactions = transactions.filter((tx) => tx.status === 'pending');
  const pendingDepositsTotal = pendingTransactions
    .filter((tx) => tx.type === 'deposit')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const pendingWithdrawalsTotal = pendingTransactions
    .filter((tx) => tx.type === 'withdrawal')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const unencumberedCash = Number(Math.max(0, user.availableCash - pendingWithdrawalsTotal).toFixed(2));

  // Category allocation breakdown (Holdings + Active Index Funds)
  const categoryAllocations: Record<string, number> = {};
  holdings.forEach((h) => {
    categoryAllocations[h.category] = (categoryAllocations[h.category] || 0) + h.currentValue;
  });
  if (activeContractsPrincipalUsd > 0) {
    categoryAllocations['index_funds'] =
      (categoryAllocations['index_funds'] || 0) + activeContractsPrincipalUsd;
  }

  // Filtered Transaction Ledger
  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
      if (txStatusFilter !== 'all' && tx.status !== txStatusFilter) return false;
      if (!q) return true;
      return (
        tx.referenceCode.toLowerCase().includes(q) ||
        tx.assetName.toLowerCase().includes(q) ||
        tx.paymentMethod.toLowerCase().includes(q) ||
        (tx.assetSymbol && tx.assetSymbol.toLowerCase().includes(q)) ||
        (tx.notes && tx.notes.toLowerCase().includes(q))
      );
    });
  }, [transactions, txSearch, txTypeFilter, txStatusFilter]);

  // Handle deposit (queued for admin authorization)
  const handleDeposit = async () => {
    const val = parseFloat(depositAmount);
    if (!val || val <= 0) {
      setActionError('Please enter a valid positive deposit amount.');
      return;
    }
    setActionError(null);

    const selectedDepositMethod = getCryptoDepositMethod(depositMethod);
    const res = await storage.executeDeposit(user, val, `${selectedDepositMethod.label} - ${selectedDepositMethod.network}`);
    if (!res.success || !res.user) {
      setActionError(res.error || 'Deposit request failed.');
      return;
    }

    onUserUpdate(res.user);
    setShowDepositModal(false);
    setActionBanner({
      type: 'success',
      text: `Deposit request of $${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} submitted and queued for administrator authorization.`,
    });
    await refreshData();
  };

  // Handle withdrawal (queued for admin authorization)
  const handleWithdrawal = async () => {
    const val = parseFloat(withdrawAmount);
    if (!val || val <= 0 || val > unencumberedCash) {
      setActionError(
        `Insufficient unencumbered cash reserve. Available after pending withdrawals: $${unencumberedCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`
      );
      return;
    }
    setActionError(null);

    const res = await storage.executeWithdrawal(user, val, withdrawBank);
    if (!res.success || !res.user) {
      setActionError(res.error || 'Withdrawal request failed.');
      return;
    }

    onUserUpdate(res.user);
    setShowWithdrawModal(false);
    setActionBanner({
      type: 'success',
      text: `Withdrawal request of $${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} submitted and awaiting administrator release.`,
    });
    await refreshData();
  };

  // Handle Index Fund Tier Subscription inside Dashboard
  const handleConfirmIndexTier = async () => {
    if (!pendingIndexTier) return;
    setIndexAllocError(null);

    if (!agreeMandate) {
      setIndexAllocError('Please review and accept the collective commodities & index trading mandate.');
      return;
    }

    const requiredUsd = Number((pendingIndexTier.investment * EUR_TO_USD_RATE).toFixed(2));
    if (user.availableCash < requiredUsd) {
      setIndexAllocError(
        `Insufficient cash reserve ($${user.availableCash.toLocaleString()} available; €${pendingIndexTier.investment.toLocaleString()} requires $${requiredUsd.toLocaleString()} USD at ${EUR_TO_USD_RATE} clearing rate).`
      );
      return;
    }

    setIndexAllocBusy(true);
    try {
      const projection = calculateIndexFundProjection(pendingIndexTier, yieldMode);
      const res = await storage.executeManagedContract(user, {
        accountType: pendingIndexTier.accountType,
        tierName: pendingIndexTier.tierName,
        planTitle: `${pendingIndexTier.accountLabel} — ${pendingIndexTier.tierName}`,
        principalEur: pendingIndexTier.investment,
        usdCost: requiredUsd,
        projectedFinalPayout: projection.finalPayout,
        projectedProfit: projection.profit,
        dailyRatePercent: pendingIndexTier.dailyRatePercent,
        durationDays: pendingIndexTier.durationDays,
        eurToUsdRate: EUR_TO_USD_RATE,
      });

      if (!res.success || !res.contract) {
        setIndexAllocError(res.error || 'Unable to execute managed index contract.');
        return;
      }

      if (res.user) {
        onUserUpdate(res.user);
      }

      setPendingIndexTier(null);
      setAgreeMandate(false);
      setIndexReceipt(res.contract);
      await refreshData();
    } finally {
      setIndexAllocBusy(false);
    }
  };

  // Handle KYC Submit
  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycDocNumber) return;
    setActionError(null);
    try {
      const updated = await auth.submitKyc(kycDocType, kycDocNumber);
      if (updated) {
        onUserUpdate(updated);
        setKycSuccessMsg(
          'Verification document transmitted. Compliance team will review within 24 hours.'
        );
        await refreshData();
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to submit KYC document.');
    }
  };

  // Handle 2FA Toggle / Neon TOTP MFA Enrollment
  const handleToggle2FA = async () => {
    setActionError(null);
    if (!isNeonConfigured) {
      const updated = await auth.toggleTwoFactor();
      if (updated) onUserUpdate(updated);
      return;
    }

    setMfaBusy(true);
    try {
      if (user.twoFactorEnabled) {
        const password = window.prompt('Enter your account password to disable authenticator protection.');
        if (!password) return;
        const updated = await auth.disableTotpMfa(password);
        if (updated) onUserUpdate(updated);
        setMfaEnrollment(null);
      } else {
        const password = window.prompt('Enter your account password to enable authenticator protection.');
        if (!password) return;
        const enrolled = await auth.enrollTotpMfa(password);
        setMfaEnrollment(enrolled);
        setMfaCode('');
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to configure 2FA.');
    } finally {
      setMfaBusy(false);
    }
  };

  const handleVerifyMfaCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaEnrollment || !mfaCode.trim()) return;
    setActionError(null);
    setMfaBusy(true);
    try {
      const updated = await auth.verifyTotpMfa(mfaEnrollment.factorId, mfaCode);
      if (updated) onUserUpdate(updated);
      setMfaEnrollment(null);
      setMfaCode('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Invalid authenticator code.');
    } finally {
      setMfaBusy(false);
    }
  };

  // Handle Profile Update
  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    try {
      const updated = await auth.updateProfile(profileName, profilePhone, profileCountry);
      if (updated) {
        onUserUpdate(updated);
        setProfileSaved(true);
        setTimeout(() => setProfileSaved(false), 3000);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (newPassword.length < 8) {
      setPasswordMessage({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMessage({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setPasswordBusy(true);
    try {
      const res = await auth.completePasswordReset(newPassword);
      if (!res.success) {
        setPasswordMessage({ type: 'error', text: res.error || 'Unable to update password.' });
      } else {
        setPasswordMessage({ type: 'success', text: 'Account password updated securely.' });
        setNewPassword('');
        setConfirmNewPassword('');
      }
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    await storage.markNotificationReadAsync(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  // Download Statement CSV
  const handleDownloadStatement = () => {
    const headers = ['Transaction ID', 'Date', 'Type', 'Asset', 'Amount', 'Status', 'Reference'];
    const rows = transactions.map((tx) => [
      tx.id,
      new Date(tx.timestamp).toLocaleDateString(),
      tx.type,
      `"${tx.assetName.replace(/"/g, '""')}"`,
      tx.amount,
      tx.status,
      tx.referenceCode,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kronberg_Account_Statement_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Chart curve points depending on timeframe
  const chartBaseline = totalPortfolioValue > 0 ? totalPortfolioValue : 25000;
  const chartPointsMap: Record<string, { label: string; value: number }[]> = {
    '1D': [
      { label: '09:00', value: chartBaseline * 0.994 },
      { label: '11:00', value: chartBaseline * 0.998 },
      { label: '13:00', value: chartBaseline * 0.996 },
      { label: '15:00', value: chartBaseline * 1.002 },
      { label: '17:00', value: chartBaseline },
    ],
    '1W': [
      { label: 'Mon', value: chartBaseline * 0.982 },
      { label: 'Tue', value: chartBaseline * 0.988 },
      { label: 'Wed', value: chartBaseline * 0.991 },
      { label: 'Thu', value: chartBaseline * 0.995 },
      { label: 'Fri', value: chartBaseline },
    ],
    '1M': [
      { label: 'Wk 1', value: chartBaseline * 0.94 },
      { label: 'Wk 2', value: chartBaseline * 0.965 },
      { label: 'Wk 3', value: chartBaseline * 0.98 },
      { label: 'Wk 4', value: chartBaseline },
    ],
    '1Y': [
      { label: 'Q1', value: chartBaseline * 0.82 },
      { label: 'Q2', value: chartBaseline * 0.88 },
      { label: 'Q3', value: chartBaseline * 0.93 },
      { label: 'Q4', value: chartBaseline },
    ],
    ALL: [
      { label: '2023', value: chartBaseline * 0.62 },
      { label: '2024', value: chartBaseline * 0.78 },
      { label: '2025', value: chartBaseline * 0.89 },
      { label: '2026', value: chartBaseline },
    ],
  };

  const currentChartPoints = chartPointsMap[timeframe] || chartPointsMap['1M'];
  const minChart = Math.min(...currentChartPoints.map((p) => p.value));
  const maxChart = Math.max(...currentChartPoints.map((p) => p.value));
  const chartRange = maxChart - minChart || 1;

  const accountIcon = (type: IndexFundAccountType) => {
    switch (type) {
      case 'personal':
        return <Briefcase className="w-4 h-4" />;
      case 'joint':
        return <Users className="w-4 h-4" />;
      case 'family':
        return <Home className="w-4 h-4" />;
      case 'retirement':
        return <Landmark className="w-4 h-4" />;
    }
  };

  return (
    <div className="py-8 bg-[#EEE9DF] dark:bg-[#1B2632] text-[#1B2632] dark:text-[#EEE9DF] min-h-[calc(100vh-80px)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb & User Identity Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FFB162] to-[#D97F43] flex items-center justify-center text-[#1B2632] font-bold text-lg font-display shadow-md shrink-0">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                  {user.fullName}
                </h1>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#FFB162]/18 text-[#A35139] dark:text-[#FFB162] font-semibold">
                  {user.role === 'admin' ? tr('Executive Admin') : tr('Institutional Account')}
                </span>
              </div>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] flex flex-wrap items-center gap-2 mt-0.5">
                <span className="font-mono">{user.email}</span>
                <span>·</span>
                <span>{user.country}</span>
                <span>·</span>
                <span
                  className={`capitalize flex items-center gap-1 ${
                    user.kycStatus === 'verified'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  KYC: {user.kycStatus}
                </span>
              </p>
            </div>
          </div>

          {/* Quick Cash & Index Funds Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('index_funds')}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg text-[#1B2632] dark:text-[#FFB162] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/35 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
              <span>{tr('Index Funds')} ({contracts.length})</span>
            </button>
            <button
              onClick={() => {
                setActionError(null);
                setShowDepositModal(true);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>{t.dashboard.deposit}</span>
            </button>
            <button
              onClick={() => {
                setActionError(null);
                setShowWithdrawModal(true);
              }}
              className="px-4 py-2 text-xs font-medium rounded-lg text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/30 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowUpFromLine className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
              <span>{t.dashboard.withdraw}</span>
            </button>
            <button
              onClick={() => void handleManualSync()}
              className="px-3 py-2 text-xs font-medium rounded-lg text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/20 flex items-center gap-1.5 transition-all cursor-pointer"
              title="Sync Latest Balances & History"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162] ${loadingData ? 'animate-spin' : ''}`} />
              <span>{tr('Sync')}</span>
            </button>
            <button
              onClick={handleDownloadStatement}
              className="px-3 py-2 text-xs font-medium rounded-lg text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/20 transition-all cursor-pointer"
              title="Download Statement"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {actionBanner && (
          <div
            className={`mt-4 p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
              actionBanner.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800/50 text-rose-700 dark:text-rose-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{actionBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Dashboard Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto py-4 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 scrollbar-none text-xs font-medium">
          {(
            [
              { id: 'overview', label: tr('Portfolio Overview') },
              { id: 'index_funds', label: `${tr('Index Funds')} (${contracts.length})` },
              { id: 'holdings', label: `${tr('Active Holdings')} (${holdings.length})` },
              { id: 'transactions', label: `${tr('Transaction History')} (${transactions.length})` },
              { id: 'settings', label: tr('Profile & Settings') },
              { id: 'kyc', label: tr('Verification (KYC)') },
              { id: 'security', label: tr('Security & 2FA') },
              { id: 'support', label: tr('Support & Advisory') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#1B2632] text-white dark:bg-[#2C3B4D] dark:text-[#FFB162] font-semibold border border-[#1B2632] dark:border-[#FFB162]/50'
                  : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ================================================================ */}
        {/* TAB 1: OVERVIEW                                                   */}
        {/* ================================================================ */}
        {activeTab === 'overview' && (
          <div className="py-6 space-y-8">
            {/* KPI Cards Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Portfolio Valuation */}
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-2 shadow-sm dark:shadow-none">
                <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
                  {t.dashboard.portfolioValue}
                </span>
                <p className="text-2xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                  ${totalPortfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <div className="text-xs font-tabular text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>
                    {unrealizedPnL >= 0 ? '+' : ''}$
                    {unrealizedPnL.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">({unrealizedPnLPercent.toFixed(2)}%)</span>
                </div>
              </div>

              {/* Liquid Cash Reserves */}
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-2 shadow-sm dark:shadow-none">
                <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
                  {t.dashboard.availableCash}
                </span>
                <p className="text-2xl font-bold font-tabular text-[#A35139] dark:text-[#FFB162]">
                  ${user.availableCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                {pendingTransactions.length > 0 ? (
                  <div className="text-[11px] font-tabular space-y-0.5">
                    {pendingDepositsTotal > 0 && (
                      <span className="text-amber-700 dark:text-amber-400 block">
                        +${pendingDepositsTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {tr('pending admin authorization')}
                      </span>
                    )}
                    {pendingWithdrawalsTotal > 0 && (
                      <span className="text-amber-700 dark:text-amber-400 block">
                        -${pendingWithdrawalsTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {tr('awaiting release')}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                    {tr('Ready for Index Funds & Asset Trades')}
                  </span>
                )}
              </div>

              {/* Total Capital Deployed */}
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-2 shadow-sm dark:shadow-none">
                <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
                  {t.dashboard.totalInvested}
                </span>
                <p className="text-2xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                  ${totalAmountInvested.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                  {holdings.length} {tr('Holdings')} · {contracts.length} {tr('Index Contracts')}
                </span>
              </div>

              {/* Dividends & Projected Index Return */}
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-2 shadow-sm dark:shadow-none">
                <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
                  {tr('Dividends & Projected Index Yield')}
                </span>
                <p className="text-2xl font-bold font-tabular text-emerald-700 dark:text-emerald-400">
                  +${combinedYieldUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                  {contracts.length > 0
                    ? `€${totalManagedProjectedProfitEur.toLocaleString()} index maturity yield`
                    : tr('Realized dividends & index contract yields')}
                </span>
              </div>
            </div>

            {/* Pending Treasury Authorizations Banner */}
            {pendingTransactions.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 text-xs text-amber-900 dark:text-amber-200">
                  <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                  <div>
                    <span className="font-semibold block">
                      {pendingTransactions.length} {tr('Pending Treasury Authorization Request(s)')}
                    </span>
                    <span className="text-[11px] text-amber-800/90 dark:text-amber-300/90">
                      {pendingDepositsTotal > 0 &&
                        `Pending Deposits: +$${pendingDepositsTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                      {pendingDepositsTotal > 0 && pendingWithdrawalsTotal > 0 && ' · '}
                      {pendingWithdrawalsTotal > 0 &&
                        `Pending Withdrawals: -$${pendingWithdrawalsTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                      {' — '}
                      {tr('Balances settle automatically once authorized and granted by Administration.')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTxStatusFilter('pending');
                    setActiveTab('transactions');
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-500 cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  {tr('Inspect Queue')}
                </button>
              </div>
            )}

            {/* Index Funds Workflow Launcher Banner */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-[#1B2632] via-[#2C3B4D] to-[#37495F] text-[#EEE9DF] border border-[#FFB162]/35 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 max-w-2xl">
                <div
                  onClick={() => setActiveTab('index_funds')}
                  className="w-28 sm:w-32 h-24 rounded-xl overflow-hidden border border-[#FFB162]/45 shadow-md shrink-0 cursor-pointer group bg-[#141D26]"
                >
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.42.30_13e654d1.jpeg"
                    alt="Door to Opportunity — Kronberg Index Funds"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#FFB162]">
                    <Layers className="w-3.5 h-3.5" />
                    <span>{tr('Managed Collective Commodities · Index Funds Desk')}</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-display font-bold">
                    {contracts.length > 0
                      ? `€${totalManagedPrincipalEur.toLocaleString()} Active Across ${contracts.length} Managed Index Mandate${contracts.length > 1 ? 's' : ''}`
                      : tr('Subscribe to Kronberg Collective Commodities Index Funds')}
                  </h2>
                  <p className="text-xs text-[#C9C1B1] leading-relaxed">
                    {contracts.length > 0
                      ? `Projected combined payout at maturity: €${totalManagedProjectedPayoutEur.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} across Personal, Joint, Family, and Retirement desks.`
                      : tr('Select Personal, Joint, Family, or Retirement tiers starting from €500 with automated daily settlement across Gold, Brent Crude, Copper, Silver, Natural Gas, and Timber.')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  onClick={() => setActiveTab('index_funds')}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-md flex items-center gap-2 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>{contracts.length > 0 ? tr('Manage Index Funds') : tr('Launch Index Funds Desk')}</span>
                </button>
                {onExploreAssets && (
                  <button
                    onClick={onExploreAssets}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#EEE9DF] bg-[#EEE9DF]/10 hover:bg-[#EEE9DF]/20 border border-[#EEE9DF]/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-4 h-4 text-[#FFB162]" />
                    <span>{tr('Browse Direct Assets')}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Performance Chart & Asset Allocation Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Interactive Performance Trajectory */}
              <div className="lg:col-span-8 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-6 shadow-sm dark:shadow-none">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                      {tr('Portfolio Performance Trajectory')}
                    </h3>
                    <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                      {tr('Net asset valuation progression including cash reserve, holdings, and managed mandates')}
                    </p>
                  </div>

                  {/* Timeframe Controls */}
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25">
                    {(['1D', '1W', '1M', '1Y', 'ALL'] as const).map((tf) => (
                      <button
                        key={tf}
                        onClick={() => setTimeframe(tf)}
                        className={`px-2.5 py-1 rounded text-xs font-mono font-medium transition-colors cursor-pointer ${
                          timeframe === tf
                            ? 'bg-[#FFB162] text-[#1B2632] font-bold'
                            : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SVG Chart */}
                <div className="h-60 w-full pt-4">
                  <svg viewBox="0 0 600 200" className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FFB162" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#FFB162" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    <polygon
                      fill="url(#chartGrad)"
                      points={`
                        20,180
                        ${currentChartPoints
                          .map((p, i) => {
                            const x = (i / (currentChartPoints.length - 1)) * 560 + 20;
                            const y = 170 - ((p.value - minChart) / chartRange) * 140;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                        580,180
                      `}
                    />

                    <polyline
                      fill="none"
                      stroke="#FFB162"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={currentChartPoints
                        .map((p, i) => {
                          const x = (i / (currentChartPoints.length - 1)) * 560 + 20;
                          const y = 170 - ((p.value - minChart) / chartRange) * 140;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />

                    {currentChartPoints.map((p, i) => {
                      const x = (i / (currentChartPoints.length - 1)) * 560 + 20;
                      const y = 170 - ((p.value - minChart) / chartRange) * 140;
                      return (
                        <g key={i}>
                          <circle cx={x} cy={y} r="4.5" fill="#FFB162" stroke="#1B2632" strokeWidth="2" />
                          <text
                            x={x}
                            y="196"
                            fontSize="10"
                            fill="#64748B"
                            textAnchor="middle"
                            fontFamily="monospace"
                          >
                            {p.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Asset Allocation Matrix */}
              <div className="lg:col-span-4 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-5 shadow-sm dark:shadow-none">
                <div>
                  <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                    {t.dashboard.allocation}
                  </h3>
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                    {tr('Capital Distribution Across Mandate Buckets')}
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  {Object.entries(categoryAllocations).map(([cat, val]) => {
                    const pct = totalPortfolioValue > 0 ? (val / totalPortfolioValue) * 100 : 0;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="capitalize text-[#1B2632] dark:text-[#EEE9DF] font-medium">
                            {cat.replace('_', ' ')}
                          </span>
                          <span className="font-tabular text-[#2C3B4D] dark:text-[#C9C1B1]">
                            ${val.toLocaleString()} ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#1B2632]/10 dark:bg-[#141D26] overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#FFB162] to-[#D97F43] rounded-full"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#A35139] dark:text-[#FFB162] font-medium">
                        {tr('Liquid Cash Reserve')}
                      </span>
                      <span className="font-tabular text-[#2C3B4D] dark:text-[#C9C1B1]">
                        ${user.availableCash.toLocaleString()} (
                        {totalPortfolioValue > 0
                          ? ((user.availableCash / totalPortfolioValue) * 100).toFixed(1)
                          : '0.0'}
                        %)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#1B2632]/10 dark:bg-[#141D26] overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{
                          width: `${
                            totalPortfolioValue > 0 ? (user.availableCash / totalPortfolioValue) * 100 : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Card + Recent Transactions + Notifications & Announcements */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Recent Transaction History Summary (7 cols) */}
              <div className="lg:col-span-7 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                      {tr('Recent Transaction History')}
                    </h3>
                    <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                      {tr('Latest clearing confirmations, deposits, trades, and distributions')}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('transactions')}
                    className="text-xs font-semibold text-[#A35139] dark:text-[#FFB162] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>{tr('Full Ledger')}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {transactions.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26]/70 border border-dashed border-[#C9C1B1] dark:border-[#FFB162]/25 text-center space-y-3">
                    <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                      {loadingData
                        ? tr('Synchronizing ledger entries...')
                        : tr('No settled transactions recorded yet. Deposit funds or subscribe to an Index Fund tier to begin.')}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <button
                        onClick={() => setShowDepositModal(true)}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
                      >
                        {tr('Deposit Capital')}
                      </button>
                      <button
                        onClick={() => setActiveTab('index_funds')}
                        className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 cursor-pointer"
                      >
                        {tr('Open Index Funds')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-[#1B2632]/8 dark:divide-[#FFB162]/12">
                    {transactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-[#A35139] dark:text-[#FFB162]">
                              {tx.referenceCode}
                            </span>
                            <span className="capitalize text-[10px] px-1.5 py-0.5 rounded bg-[#1B2632]/8 dark:bg-white/10 text-[#2C3B4D] dark:text-[#C9C1B1]">
                              {tx.type.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-[#1B2632] dark:text-[#EEE9DF] font-medium truncate mt-0.5">
                            {tx.assetName}
                          </p>
                          <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                            {new Date(tx.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                            ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <span
                            className={`text-[10px] font-mono uppercase font-semibold ${
                              tx.status === 'completed'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : tx.status === 'pending'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Investor Profile Card & Notifications (5 cols) */}
              <div className="lg:col-span-5 space-y-6">
                {/* Profile Summary Card */}
                <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <UserIcon className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                      <h3 className="font-display font-semibold text-base text-[#1B2632] dark:text-[#EEE9DF]">
                        {tr('Profile Information')}
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('settings')}
                      className="text-xs font-semibold text-[#A35139] dark:text-[#FFB162] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>{tr('Edit & Settings')}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26]/70 border border-[#1B2632]/8 dark:border-[#FFB162]/15">
                      <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                        {tr('Legal Name')}
                      </span>
                      <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] block truncate mt-0.5">
                        {user.fullName}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26]/70 border border-[#1B2632]/8 dark:border-[#FFB162]/15">
                      <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                        {tr('Jurisdiction')}
                      </span>
                      <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] block truncate mt-0.5">
                        {user.country}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26]/70 border border-[#1B2632]/8 dark:border-[#FFB162]/15">
                      <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                        {tr('Member Since')}
                      </span>
                      <span className="font-mono font-semibold text-[#1B2632] dark:text-[#EEE9DF] block mt-0.5">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26]/70 border border-[#1B2632]/8 dark:border-[#FFB162]/15">
                      <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                        {tr('2FA Security')}
                      </span>
                      <span
                        className={`font-semibold block mt-0.5 ${
                          user.twoFactorEnabled
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {user.twoFactorEnabled ? tr('Active') : tr('Not Enabled')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Notifications & Executive Broadcasts */}
                <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                      <h3 className="font-display font-semibold text-base text-[#1B2632] dark:text-[#EEE9DF]">
                        {tr('Notifications & Briefings')}
                      </h3>
                    </div>
                    {unreadNotifsCount > 0 && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#FFB162] text-[#1B2632] font-bold">
                        {unreadNotifsCount} NEW
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {notifications.slice(0, 3).map((n) => (
                      <div
                        key={n.id}
                        className={`p-3 rounded-xl border text-xs space-y-1 ${
                          n.read
                            ? 'bg-white/70 dark:bg-[#141D26]/50 border-[#C9C1B1]/60 dark:border-[#FFB162]/15'
                            : 'bg-[#EEE9DF] dark:bg-[#141D26] border-[#FFB162]/50 shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{n.title}</span>
                          {!n.read && (
                            <button
                              onClick={() => handleMarkNotificationRead(n.id)}
                              className="text-[10px] font-semibold text-[#A35139] dark:text-[#FFB162] hover:underline cursor-pointer shrink-0"
                            >
                              {tr('Mark Read')}
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                    {announcements.slice(0, 2).map((anc) => (
                      <div
                        key={anc.id}
                        className="p-3 rounded-xl bg-white/80 dark:bg-[#141D26]/60 border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#A35139] dark:text-[#FFB162]">
                          <span>{anc.category}</span>
                          <span>{new Date(anc.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{anc.title}</p>
                        <p className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] line-clamp-2">{anc.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Active Holdings Snapshot */}
            <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                    {tr('Current Portfolio Allocations')}
                  </h3>
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                    {tr('Direct fractional units in custody with automated daily mark-to-market')}
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('holdings')}
                  className="text-xs font-semibold text-[#A35139] dark:text-[#FFB162] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>{tr('View All Positions')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {holdings.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26]/70 border border-dashed border-[#C9C1B1] dark:border-[#FFB162]/25 text-center space-y-3">
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                    {tr('You have no direct single-asset custodial holdings yet. Explore Equities, Real Estate, Gold, Timber, or Index Funds to allocate capital.')}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {onExploreAssets && (
                      <button
                        onClick={onExploreAssets}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
                      >
                        {tr('Explore Asset Opportunities')}
                      </button>
                    )}
                    <button
                      onClick={() => setActiveTab('index_funds')}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 cursor-pointer"
                    >
                      {tr('Subscribe to Index Funds')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                      <tr>
                        <th className="py-3 px-3">{tr('Asset & Class')}</th>
                        <th className="py-3 px-3 text-right">{tr('Position')}</th>
                        <th className="py-3 px-3 text-right">{tr('Avg Price')}</th>
                        <th className="py-3 px-3 text-right">{tr('Current NAV')}</th>
                        <th className="py-3 px-3 text-right">{tr('Valuation')}</th>
                        <th className="py-3 px-3 text-right">{tr('Net Return')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1B2632]/8 dark:divide-[#FFB162]/12">
                      {holdings.map((h) => {
                        const isPositive = h.unrealizedPnL >= 0;
                        return (
                          <tr
                            key={h.id}
                            className="hover:bg-[#DDD6C7] dark:hover:bg-[#37495F]/40 transition-colors"
                          >
                            <td className="py-3.5 px-3">
                              <span className="font-mono font-bold text-[#A35139] dark:text-[#FFB162] mr-2">
                                {h.assetSymbol}
                              </span>
                              <span className="text-[#1B2632] dark:text-[#EEE9DF] font-medium">{h.assetName}</span>
                            </td>
                            <td className="py-3.5 px-3 text-right font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                              {h.units.toFixed(h.units < 10 ? 4 : 2)}
                            </td>
                            <td className="py-3.5 px-3 text-right font-tabular text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                              ${h.avgBuyPrice.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-3 text-right font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                              ${h.currentPrice.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-3 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                              ${h.currentValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td
                              className={`py-3.5 px-3 text-right font-tabular font-semibold ${
                                isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {isPositive ? '+' : ''}${h.unrealizedPnL.toLocaleString()} ({h.unrealizedPnLPercent.toFixed(2)}%)
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: INDEX FUNDS WORKFLOW (DIRECTLY INSIDE DASHBOARD)           */}
        {/* ================================================================ */}
        {activeTab === 'index_funds' && (
          <div className="py-6 space-y-8 animate-fade-up">
            {/* Header & KPI Strip */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Index Funds · Collective Commodities Desk')}
                </h2>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1">
                  {tr('Kronberg trades collectively across Precious Metals, Energy, Copper, and Timber on your behalf with fixed daily or compounded payouts.')}
                </p>
              </div>
              <div className="flex items-center gap-2 p-1 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 self-start">
                <button
                  onClick={() => setYieldMode('simple')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    yieldMode === 'simple'
                      ? 'bg-[#FFB162] text-[#1B2632]'
                      : 'text-[#2C3B4D] dark:text-[#C9C1B1]'
                  }`}
                >
                  {tr('Simple Daily')}
                </button>
                <button
                  onClick={() => setYieldMode('compounded')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    yieldMode === 'compounded'
                      ? 'bg-[#FFB162] text-[#1B2632]'
                      : 'text-[#2C3B4D] dark:text-[#C9C1B1]'
                  }`}
                >
                  {tr('Compounded Daily')}
                </button>
              </div>
            </div>

            {indexReceipt && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      {tr('Index Fund Contract Activated')}: {indexReceipt.planTitle} ({indexReceipt.referenceCode})
                    </p>
                    <p>
                      Principal: €{indexReceipt.principalAmount.toLocaleString()} · Daily Rate:{' '}
                      {indexReceipt.dailyRatePercent}% · Projected Payout: €
                      {indexReceipt.projectedFinalPayout.toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIndexReceipt(null)}
                  className="text-xs font-semibold underline cursor-pointer self-end sm:self-center"
                >
                  {tr('Dismiss')}
                </button>
              </div>
            )}

            {/* Index Funds Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                  {tr('Active Index Principal (EUR)')}
                </span>
                <p className="text-2xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                  €{totalManagedPrincipalEur.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                  ≈ ${(totalManagedPrincipalEur * EUR_TO_USD_RATE).toLocaleString()} USD @ {EUR_TO_USD_RATE}
                </span>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                  {tr('Projected Maturity Payout (EUR)')}
                </span>
                <p className="text-2xl font-bold font-tabular text-emerald-700 dark:text-emerald-400">
                  €{totalManagedProjectedPayoutEur.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                  {contracts.length} {tr('Contract(s) Recorded')}
                </span>
              </div>
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-1">
                <span className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                  {tr('Available Cash for Allocation')}
                </span>
                <p className="text-2xl font-bold font-tabular text-[#A35139] dark:text-[#FFB162]">
                  ${user.availableCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <button
                  onClick={() => setShowDepositModal(true)}
                  className="text-xs font-semibold text-[#A35139] dark:text-[#FFB162] hover:underline cursor-pointer"
                >
                  + {tr('Add Clearing Capital')}
                </button>
              </div>
            </div>

            {/* Interactive Opportunity Door & Collective Commodities Visual Desk */}
            <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden shadow-md grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-4 relative min-h-[210px] bg-[#141D26] overflow-hidden group">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.42.30_13e654d1.jpeg"
                  alt="Investor standing before the Door to Opportunity"
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141D26] via-[#1B2632]/25 to-transparent" />
                <div className="absolute bottom-3.5 left-4 right-4 text-[#EEE9DF]">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB162] block">
                    {tr('Step Through Opportunity')}
                  </span>
                  <h3 className="font-display font-bold text-base">
                    {tr('Kronberg Index Funds Gateway')}
                  </h3>
                </div>
              </div>
              <div className="lg:col-span-8 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#A35139] dark:text-[#FFB162]">
                    {tr('Underlying Real-Asset & Commodity Allocation')}
                  </span>
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                    {tr('Capital deployed into Personal, Joint, Family, or Retirement index tiers is actively allocated across physical gold & copper bullion, global energy logistics, FSC timberland, and EU-GMP cultivation.')}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Silver & Gold', img: '/assets/images/silver_platinum_bars_1796174577445.jpg' },
                    { label: 'Energy & Crude', img: '/assets/images/energy_crude_infrastructure_1796173916738.jpg' },
                    { label: 'Nordic Forestry', img: '/assets/images/nordic_pine_forestry_1796174577019.jpg' },
                    { label: 'Zurich Real Assets', img: '/assets/images/zurich_commercial_tower_1796174576368.jpg' },
                  ].map((desk) => (
                    <div key={desk.label} className="card-interactive rounded-xl overflow-hidden border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#EEE9DF] dark:bg-[#141D26] group">
                      <div className="h-16 w-full overflow-hidden bg-[#141D26]">
                        <img src={desk.img} alt={desk.label} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      </div>
                      <span className="block px-2 py-1 text-[10px] font-semibold truncate text-center text-[#1B2632] dark:text-[#EEE9DF]">
                        {desk.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Account Plan Tabs (Personal, Joint, Family, Retirement) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(['personal', 'joint', 'family', 'retirement'] as IndexFundAccountType[]).map((accType) => {
                const meta = INDEX_FUND_ACCOUNT_META[accType];
                const isSelected = selectedAccountType === accType;
                return (
                  <button
                    key={accType}
                    onClick={() => handleSelectAccountType(accType)}
                    className={`p-4 rounded-2xl text-left border transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-[#1B2632] text-[#EEE9DF] dark:bg-[#37495F] border-[#FFB162] shadow-lg'
                        : 'bg-[#FAF7F2] dark:bg-[#2C3B4D] text-[#1B2632] dark:text-[#EEE9DF] border-[#C9C1B1]/75 dark:border-[#FFB162]/20 hover:border-[#FFB162]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="p-1.5 rounded-lg bg-[#FFB162]/20 text-[#FFB162]">
                        {accountIcon(accType)}
                      </span>
                      <span className="text-[10px] font-mono uppercase text-[#FFB162]">6 TIERS</span>
                    </div>
                    <h4 className="font-display font-bold text-sm">{tr(meta.title)}</h4>
                    <p className={`text-[11px] leading-snug ${isSelected ? 'text-[#C9C1B1]' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}>
                      {meta.custodyNote}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Tiers Grid & Live Calculator Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {accountTiers.map((tier) => {
                  const proj = calculateIndexFundProjection(tier, yieldMode);
                  const usdCost = Number((tier.investment * EUR_TO_USD_RATE).toFixed(2));
                  const isActiveTier = selectedTier.id === tier.id;
                  return (
                    <div
                      key={tier.id}
                      onClick={() => setSelectedTierId(tier.id)}
                      className={`card-interactive p-5 rounded-2xl border cursor-pointer flex flex-col justify-between space-y-4 ${
                        isActiveTier
                          ? 'bg-white dark:bg-[#37495F] border-[#FFB162] shadow-lg ring-1 ring-[#FFB162]/40'
                          : 'bg-[#FAF7F2] dark:bg-[#2C3B4D] border-[#C9C1B1]/75 dark:border-[#FFB162]/20 hover:border-[#FFB162]/50'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold uppercase text-[#A35139] dark:text-[#FFB162]">
                            {tier.tierName}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FFB162]/15 text-[#A35139] dark:text-[#FFB162] font-semibold">
                            {tier.durationDays} {tr('Days')}
                          </span>
                        </div>
                        <p className="text-2xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                          €{tier.investment.toLocaleString()}
                        </p>
                        <p className="text-[11px] font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                          ≈ ${usdCost.toLocaleString()} USD
                        </p>
                      </div>

                      <div className="space-y-1.5 text-xs border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 pt-3">
                        <div className="flex justify-between">
                          <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Daily Yield')}</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {tier.dailyRatePercent}% / day
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Net Profit')}</span>
                          <span className="font-tabular font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                            +€{proj.profit.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Final Payout')}</span>
                          <span className="font-tabular font-bold text-[#A35139] dark:text-[#FFB162]">
                            €{proj.finalPayout.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTierId(tier.id);
                          setPendingIndexTier(tier);
                          setAgreeMandate(false);
                          setIndexAllocError(null);
                        }}
                        className="w-full py-2 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow cursor-pointer"
                      >
                        {tr('Subscribe & Allocate')}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Live Tier Projection & Basket Breakdown */}
              <div className="lg:col-span-4 space-y-4">
                <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#A35139] dark:text-[#FFB162]">
                        {tr('Selected Tier Simulation')}
                      </span>
                      <h4 className="font-display font-bold text-base text-[#1B2632] dark:text-[#EEE9DF]">
                        {selectedTier.accountLabel} · {selectedTier.tierName}
                      </h4>
                    </div>
                    <BarChart3 className="w-5 h-5 text-[#A35139] dark:text-[#FFB162]" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                      <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">{tr('Base Daily Return')}</span>
                      <span className="font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                        +€{tierProjection.dailyBaseReturn.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                      <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">{tr('Total ROI')}</span>
                      <span className="font-tabular font-bold text-emerald-600 dark:text-emerald-400">
                        +{tierProjection.totalRoiPercent}%
                      </span>
                    </div>
                  </div>

                  {/* Mini Day Schedule Preview */}
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 text-[11px]">
                    {tierProjection.series.slice(1, 8).map((pt) => (
                      <div
                        key={pt.day}
                        className="flex justify-between py-1 border-b border-[#1B2632]/8 dark:border-[#FFB162]/10"
                      >
                        <span className="font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Day {pt.day}</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-tabular">
                          +€{pt.dailyGain.toLocaleString()}
                        </span>
                        <span className="font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                          €{pt.balance.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Collective Commodities Basket */}
                <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-3">
                  <h4 className="font-display font-semibold text-sm text-[#1B2632] dark:text-[#EEE9DF]">
                    {tr('Collective Commodities Allocation Basket')}
                  </h4>
                  <div className="space-y-2">
                    {COLLECTIVE_COMMODITIES_BASKET.map((item) => (
                      <div key={item.symbol} className="space-y-1 text-[11px]">
                        <div className="flex justify-between">
                          <span className="font-medium text-[#1B2632] dark:text-[#EEE9DF]">
                            <span className="font-mono text-[#A35139] dark:text-[#FFB162] mr-1.5">{item.symbol}</span>
                            {item.name}
                          </span>
                          <span className="font-mono font-bold text-[#2C3B4D] dark:text-[#C9C1B1]">
                            {item.weightPercent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#1B2632]/10 dark:bg-[#141D26] overflow-hidden">
                          <div
                            className="h-full bg-[#FFB162] rounded-full"
                            style={{ width: `${item.weightPercent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* User's Active Managed Index Contracts Ledger */}
            <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
              <div>
                <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Your Active & Matured Index Fund Contracts')}
                </h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('Live custody ledger of your subscribed managed commodity mandates')}
                </p>
              </div>

              {contracts.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26]/70 border border-dashed border-[#C9C1B1] dark:border-[#FFB162]/25 text-center text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('You do not have any Index Fund contracts yet. Choose any tier above and click "Subscribe & Allocate" to start earning daily returns.')}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                      <tr>
                        <th className="py-3 px-3">{tr('Reference')}</th>
                        <th className="py-3 px-3">{tr('Plan & Tier')}</th>
                        <th className="py-3 px-3 text-right">{tr('Principal')}</th>
                        <th className="py-3 px-3 text-right">{tr('Daily Rate')}</th>
                        <th className="py-3 px-3">{tr('Term & Maturity')}</th>
                        <th className="py-3 px-3 text-right">{tr('Projected Payout')}</th>
                        <th className="py-3 px-3 text-right">{tr('Status')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1B2632]/8 dark:divide-[#FFB162]/12">
                      {contracts.map((c) => {
                        const startMs = new Date(c.startDate).getTime();
                        const matMs = new Date(c.maturityDate).getTime();
                        const nowMs = Date.now();
                        const totalMs = Math.max(1, matMs - startMs);
                        const progressPct = Math.min(100, Math.max(4, ((nowMs - startMs) / totalMs) * 100));
                        return (
                          <tr key={c.id} className="hover:bg-[#DDD6C7] dark:hover:bg-[#37495F]/40">
                            <td className="py-3.5 px-3 font-mono font-semibold text-[#A35139] dark:text-[#FFB162]">
                              {c.referenceCode}
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] block">{c.planTitle}</span>
                              <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                                {c.accountPlanType} · {c.tierName}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                              €{c.principalAmount.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-3 text-right font-tabular text-emerald-600 dark:text-emerald-400 font-semibold">
                              {c.dailyRatePercent}% / day
                            </td>
                            <td className="py-3.5 px-3 min-w-[160px]">
                              <div className="flex justify-between text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 mb-1">
                                <span>{new Date(c.startDate).toLocaleDateString()}</span>
                                <span>{new Date(c.maturityDate).toLocaleDateString()}</span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-[#1B2632]/10 dark:bg-[#141D26] overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-[#FFB162] to-emerald-500 rounded-full"
                                  style={{ width: `${c.status === 'matured' ? 100 : progressPct}%` }}
                                />
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-right font-tabular font-bold text-[#A35139] dark:text-[#FFB162]">
                              €{c.projectedFinalPayout.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-3 text-right">
                              <span
                                className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold ${
                                  c.status === 'matured'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                                }`}
                              >
                                {c.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: ACTIVE HOLDINGS                                            */}
        {/* ================================================================ */}
        {activeTab === 'holdings' && (
          <div className="py-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-semibold text-xl text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Active Custodial Holdings')}
                </h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('Segregated multi-asset ownership certificates registered to')} {user.fullName}
                </p>
              </div>
              {onExploreAssets && (
                <button
                  onClick={onExploreAssets}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer self-start"
                >
                  + {tr('Allocate to New Asset')}
                </button>
              )}
            </div>

            {holdings.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-dashed border-[#C9C1B1] dark:border-[#FFB162]/30 text-center space-y-3">
                <p className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('No Direct Asset Positions Yet')}
                </p>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] max-w-md mx-auto">
                  {tr('Acquire fractional institutional holdings in Real Estate, Precious Metals, Timber, Equities, or Crypto, or subscribe to Managed Index Funds.')}
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  {onExploreAssets && (
                    <button
                      onClick={onExploreAssets}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
                    >
                      {tr('Explore Offerings')}
                    </button>
                  )}
                  <button
                    onClick={() => setActiveTab('index_funds')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 cursor-pointer"
                  >
                    {tr('Index Funds Desk')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#DDD6C7] dark:bg-[#141D26]/80">
                    <tr>
                      <th className="py-4 px-4">{tr('Symbol / Asset')}</th>
                      <th className="py-4 px-4">{tr('Class')}</th>
                      <th className="py-4 px-4 text-right">{tr('Units')}</th>
                      <th className="py-4 px-4 text-right">{tr('Cost Basis')}</th>
                      <th className="py-4 px-4 text-right">{tr('Current Price')}</th>
                      <th className="py-4 px-4 text-right">{tr('Total Valuation')}</th>
                      <th className="py-4 px-4 text-right">{tr('Unrealized P&L')}</th>
                      <th className="py-4 px-4 text-right">{tr('Execution')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B2632]/8 dark:divide-[#FFB162]/12">
                    {holdings.map((h) => {
                      const isPositive = h.unrealizedPnL >= 0;
                      return (
                        <tr
                          key={h.id}
                          className="hover:bg-[#DDD6C7] dark:hover:bg-[#37495F]/40 transition-colors"
                        >
                          <td className="py-4 px-4">
                            <span className="font-mono font-bold text-[#A35139] dark:text-[#FFB162] block">
                              {h.assetSymbol}
                            </span>
                            <button
                              onClick={() => {
                                const target = assets.find((a) => a.id === h.assetId);
                                if (target) onSelectAsset(target);
                              }}
                              className="text-[#1B2632] dark:text-[#EEE9DF] font-medium block mt-0.5 hover:underline text-left cursor-pointer"
                            >
                              {h.assetName}
                            </button>
                          </td>
                          <td className="py-4 px-4 uppercase text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                            {h.category.replace('_', ' ')}
                          </td>
                          <td className="py-4 px-4 text-right font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                            {h.units.toFixed(h.units < 10 ? 4 : 2)}
                          </td>
                          <td className="py-4 px-4 text-right font-tabular text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                            ${h.totalInvested.toLocaleString()}
                          </td>
                          <td className="py-4 px-4 text-right font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                            ${h.currentPrice.toLocaleString()}
                          </td>
                          <td className="py-4 px-4 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                            ${h.currentValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td
                            className={`py-4 px-4 text-right font-tabular font-semibold ${
                              isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {isPositive ? '+' : ''}${h.unrealizedPnL.toLocaleString()} ({h.unrealizedPnLPercent.toFixed(2)}%)
                          </td>
                          <td className="py-4 px-4 text-right">
                            <button
                              onClick={() => {
                                const target = assets.find((a) => a.id === h.assetId);
                                if (target) onTradeAsset(target);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold rounded bg-[#FFB162]/20 text-[#A35139] dark:text-[#FFB162] hover:bg-[#FFB162] hover:text-[#1B2632] transition-colors cursor-pointer"
                            >
                              {tr('Trade')}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: TRANSACTION HISTORY & STATEMENTS                           */}
        {/* ================================================================ */}
        {activeTab === 'transactions' && (
          <div className="py-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-semibold text-xl text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Institutional Transaction History & Ledger')}
                </h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('Immutable ledger entries, audit trails and clearing confirmations')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowDepositModal(true)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 cursor-pointer"
                >
                  + {tr('Deposit')}
                </button>
                <button
                  onClick={handleDownloadStatement}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr('Export Statement (CSV)')}</span>
                </button>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-4 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25">
              <div className="sm:col-span-6 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Search reference code, asset, method, notes..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                />
              </div>
              <div className="sm:col-span-3">
                <select
                  value={txTypeFilter}
                  onChange={(e) => setTxTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                >
                  <option value="all">All Types</option>
                  <option value="deposit">Deposits</option>
                  <option value="withdrawal">Withdrawals</option>
                  <option value="investment_buy">Investments / Subscriptions</option>
                  <option value="investment_sell">Liquidations</option>
                  <option value="dividend">Dividends / Yields</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={txStatusFilter}
                  onChange={(e) => setTxStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                >
                  <option value="all">All Statuses</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="p-10 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-dashed border-[#C9C1B1] dark:border-[#FFB162]/30 text-center space-y-2">
                <p className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('No Matching Transactions')}
                </p>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {transactions.length === 0
                    ? tr('Your ledger currently has no entries. Deposits, withdrawals, asset orders, and Index Fund subscriptions will appear here automatically.')
                    : tr('Try clearing your active search or status filters.')}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#DDD6C7] dark:bg-[#141D26]/80">
                    <tr>
                      <th className="py-4 px-4">{tr('Ref Code')}</th>
                      <th className="py-4 px-4">{tr('Date / Time')}</th>
                      <th className="py-4 px-4">{tr('Type')}</th>
                      <th className="py-4 px-4">{tr('Asset / Description')}</th>
                      <th className="py-4 px-4">{tr('Settlement Method')}</th>
                      <th className="py-4 px-4 text-right">{tr('Amount')}</th>
                      <th className="py-4 px-4 text-right">{tr('Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B2632]/8 dark:divide-[#FFB162]/12">
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#DDD6C7] dark:hover:bg-[#37495F]/40 transition-colors">
                        <td className="py-4 px-4 font-mono font-semibold text-[#A35139] dark:text-[#FFB162]">
                          {tx.referenceCode}
                        </td>
                        <td className="py-4 px-4 text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 whitespace-nowrap">
                          {new Date(tx.timestamp).toLocaleString()}
                        </td>
                        <td className="py-4 px-4 capitalize font-medium text-[#1B2632] dark:text-[#EEE9DF]">
                          {tx.type.replace('_', ' ')}
                        </td>
                        <td className="py-4 px-4 text-[#1B2632] dark:text-[#EEE9DF] max-w-xs">
                          <span className="font-medium block truncate">{tx.assetName}</span>
                          {tx.notes && (
                            <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block truncate">
                              {tx.notes}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-[#2C3B4D] dark:text-[#C9C1B1]">{tx.paymentMethod}</td>
                        <td className="py-4 px-4 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                          ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <span
                            className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold ${
                              tx.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/40'
                                : tx.status === 'pending'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/40'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800/40'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 5: PROFILE & SETTINGS                                         */}
        {/* ================================================================ */}
        {activeTab === 'settings' && (
          <div className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Account Registry Card + Editable Profile Form (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h3 className="font-display font-semibold text-xl text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Investor Profile & Account Settings')}
                </h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1">
                  {tr('Manage your legal registration details, custody metadata, and platform preferences.')}
                </p>
              </div>

              {/* Immutable Account Metadata Snapshot */}
              <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                    {tr('Registered Email')}
                  </span>
                  <span className="font-mono font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{user.email}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                    {tr('Custody Account ID')}
                  </span>
                  <span className="font-mono text-[#A35139] dark:text-[#FFB162] break-all">{user.id}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                    {tr('Account Created')}
                  </span>
                  <span className="font-mono text-[#1B2632] dark:text-[#EEE9DF]">
                    {new Date(user.createdAt).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                    {tr('Referral / Mandate Code')}
                  </span>
                  <span className="font-mono text-[#1B2632] dark:text-[#EEE9DF]">
                    {user.referralCode || 'DIRECT-INSTITUTIONAL'}
                  </span>
                </div>
              </div>

              {/* Profile Edit Form */}
              <form
                onSubmit={handleProfileSave}
                className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4"
              >
                <h4 className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Update Investor Profile Information')}
                </h4>

                {actionError && (
                  <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 p-2.5 rounded-lg border border-rose-200 dark:border-rose-700/40">
                    {actionError}
                  </p>
                )}

                {profileSaved && (
                  <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/40 p-2.5 rounded-lg dark:border-emerald-800/40">
                    {tr('Profile updated successfully in institutional registry.')}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Full Legal Name')}</label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Registered Phone')}</label>
                    <input
                      type="text"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Tax Residency Country')}</label>
                  <input
                    type="text"
                    required
                    value={profileCountry}
                    onChange={(e) => setProfileCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
                >
                  {tr('Save Profile Changes')}
                </button>
              </form>
            </div>

            {/* Right Column: Appearance, Language & Notifications (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              {/* Theme & Language Preferences */}
              <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-5">
                <h4 className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Platform Preferences')}
                </h4>

                {onToggleTheme && (
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                    <div>
                      <span className="text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] block">
                        {tr('Interface Theme Mode')}
                      </span>
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                        {isDarkMode ? tr('Institutional Navy (Dark)') : tr('Executive Pearl (Light)')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 flex items-center gap-2 cursor-pointer"
                    >
                      {isDarkMode ? (
                        <>
                          <Sun className="w-3.5 h-3.5 text-[#FFB162]" />
                          <span>{tr('Switch to Light')}</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3.5 h-3.5 text-[#1B2632]" />
                          <span>{tr('Switch to Dark')}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                    <label className="text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                      {tr('Display Language')}
                    </label>
                  </div>
                  <select
                    value={currentLang}
                    onChange={(e) => changeLanguage(e.target.value as SupportedLanguage)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                  >
                    {languageList.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.native} ({lang.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-3 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('security')}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 hover:border-[#FFB162] cursor-pointer"
                  >
                    {tr('Password & 2FA Settings')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('kyc')}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 hover:border-[#FFB162] cursor-pointer"
                  >
                    {tr('Manage KYC Credentials')}
                  </button>
                </div>
              </div>

              {/* Complete Notifications Inbox */}
              <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-3">
                <h4 className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Account Notifications Inbox')} ({notifications.length})
                </h4>
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                    {tr('No account alerts at this time.')}
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{n.title}</span>
                          {!n.read ? (
                            <button
                              onClick={() => handleMarkNotificationRead(n.id)}
                              className="text-[10px] font-semibold text-[#A35139] dark:text-[#FFB162] hover:underline cursor-pointer"
                            >
                              {tr('Mark Read')}
                            </button>
                          ) : (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1]">{n.message}</p>
                        <span className="text-[10px] text-slate-400 block">
                          {new Date(n.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 6: KYC VERIFICATION                                           */}
        {/* ================================================================ */}
        {activeTab === 'kyc' && (
          <div className="py-6 max-w-2xl space-y-6">
            <div>
              <h3 className="font-display font-semibold text-xl text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Institutional KYC & Regulatory Compliance')}
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1">
                To fulfill international Anti-Money Laundering (AML) and accredited investor statutory standards, please verify your identity credentials.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase block">
                  {tr('Current Verification Status')}
                </span>
                <p className="text-lg font-bold font-display capitalize text-[#1B2632] dark:text-[#EEE9DF] mt-0.5">
                  {user.kycStatus === 'verified' && tr('Tier-1 Fully Accredited & Verified')}
                  {user.kycStatus === 'pending' && tr('Under Active Compliance Review')}
                  {user.kycStatus === 'unsubmitted' && tr('Action Required: Submit Documentation')}
                  {user.kycStatus === 'rejected' && tr('Review Resubmission Requested')}
                </p>
                {user.kycSubmittedAt && (
                  <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block mt-1">
                    Submitted: {new Date(user.kycSubmittedAt).toLocaleDateString()} ({user.kycDocumentType})
                  </span>
                )}
              </div>
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  user.kycStatus === 'verified'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                }`}
              >
                {user.kycStatus === 'verified' ? (
                  <ShieldCheck className="w-6 h-6" />
                ) : (
                  <ShieldAlert className="w-6 h-6" />
                )}
              </div>
            </div>

            {kycSuccessMsg && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800/40 text-xs dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{kycSuccessMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleKycSubmit}
              className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4"
            >
              <h4 className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Submit Credentials for Verification')}
              </h4>

              <div className="space-y-1.5">
                <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Document Type')}</label>
                <select
                  value={kycDocType}
                  onChange={(e) => setKycDocType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                >
                  <option value="Passport">International Passport</option>
                  <option value="National ID">National Identity Card</option>
                  <option value="Diplomatic Passport">Diplomatic / Sovereign Passport</option>
                  <option value="Institutional Certificate">Articles of Incorporation / Trust Deed</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('Document Identifier / Number')}
                </label>
                <input
                  type="text"
                  placeholder="e.g. GB-9481920X"
                  value={kycDocNumber}
                  onChange={(e) => setKycDocNumber(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs font-mono text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                />
              </div>

              <div className="p-4 rounded-xl border border-dashed border-[#C9C1B1] dark:border-[#FFB162]/35 bg-white/80 dark:bg-[#141D26]/60 text-center space-y-2">
                <FileCheck className="w-6 h-6 text-[#A35139] dark:text-[#FFB162] mx-auto" />
                <span className="text-xs text-[#1B2632] dark:text-[#EEE9DF] block font-medium">
                  {tr('Encrypted Document Attestation')}
                </span>
                <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                  Protected via AES-256 and reviewed by Kronberg Compliance Officers.
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-md cursor-pointer"
              >
                {tr('Transmit to Compliance Officer')}
              </button>
            </form>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 7: SECURITY, 2FA & PASSWORD                                   */}
        {/* ================================================================ */}
        {activeTab === 'security' && (
          <div className="py-6 max-w-2xl space-y-6">
            <div>
              <h3 className="font-display font-semibold text-xl text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Security Architecture & Credentials')}
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1">
                Protect your institutional capital with multi-factor authentication and password controls.
              </p>
            </div>

            {actionError && (
              <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 p-3 rounded-xl border border-rose-200 dark:border-rose-700/40">
                {actionError}
              </p>
            )}

            {/* 2FA Toggle Card */}
            <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                    <span className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                      {tr('Two-Factor Hardware / App Authentication (2FA)')}
                    </span>
                  </div>
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                    {tr('Requires TOTP 6-digit cryptographic token for withdrawals and trades.')}
                  </p>
                </div>

                <button
                  onClick={handleToggle2FA}
                  disabled={mfaBusy}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
                    user.twoFactorEnabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/40'
                      : 'bg-[#FFB162] text-[#1B2632]'
                  }`}
                >
                  {user.twoFactorEnabled ? tr('2FA Active (Enabled)') : tr('Enable 2FA')}
                </button>
              </div>

              {mfaEnrollment && (
                <form
                  onSubmit={handleVerifyMfaCode}
                  className="pt-4 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-4"
                >
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                    Scan this QR code with Google Authenticator, 1Password, or Authy, then enter the 6-digit verification token below.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="p-2 bg-white rounded-xl border border-[#1B2632]/15 shrink-0">
                      <img src={mfaEnrollment.qrCode} alt="Neon-backed authenticator QR code" className="w-32 h-32" />
                    </div>
                    <div className="flex-1 space-y-3 w-full">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                          Manual TOTP Secret
                        </span>
                        <code className="text-xs font-mono break-all text-[#A35139] dark:text-[#FFB162]">
                          {mfaEnrollment.secret}
                        </code>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          required
                          placeholder="6-digit code"
                          value={mfaCode}
                          onChange={(e) => setMfaCode(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs font-mono tracking-widest text-[#1B2632] dark:text-[#EEE9DF]"
                        />
                        <button
                          type="submit"
                          disabled={mfaBusy}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer disabled:opacity-50"
                        >
                          Verify TOTP
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Password Update Form */}
            <form
              onSubmit={handleChangePassword}
              className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                <h4 className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Change Account Password')}
                </h4>
              </div>

              {passwordMessage && (
                <p
                  className={`text-xs p-2.5 rounded-lg border ${
                    passwordMessage.type === 'success'
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/40 dark:border-emerald-800/40'
                      : 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-950/50 dark:border-rose-700/40'
                  }`}
                >
                  {passwordMessage.text}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('New Password')}</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Confirm Password')}</label>
                  <div className="relative">
                    <input
                      type={showConfirmNewPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmNewPassword((v) => !v)}
                      aria-label={showConfirmNewPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                    >
                      {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={passwordBusy}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer disabled:opacity-50"
              >
                {passwordBusy ? tr('Updating...') : tr('Update Password')}
              </button>
            </form>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 8: SUPPORT & ADVISORY                                         */}
        {/* ================================================================ */}
        {activeTab === 'support' && (
          <div className="py-6 max-w-2xl space-y-6">
            <div>
              <h3 className="font-display font-semibold text-xl text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Dedicated Wealth Advisory Salon')}
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1">
                {tr('Direct conduit to your designated private banker and portfolio committee.')}
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FFB162] to-[#D97F43] flex items-center justify-center font-bold text-[#1B2632] shrink-0">
                  CS
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                    Charles Sterling, CFA
                  </h4>
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                    Senior Managing Director, Private Wealth EMEA
                  </p>
                  <p className="text-[11px] text-[#A35139] dark:text-[#FFB162] font-mono">
                    Direct Line: +44 20 7946 0880 · desk@kronbergcapital.com
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-3">
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  Request a structured consultation or tailored bespoke mandate allocation.
                </p>
                <textarea
                  rows={3}
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="Outline your inquiry or portfolio rebalancing mandate..."
                  className="w-full p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] placeholder-[#2C3B4D]/55 dark:placeholder-[#C9C1B1]/60 focus:outline-none focus:border-[#FFB162]"
                />
                {supportSent && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800/40 text-xs dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{tr('Inquiry dispatched to Senior Managing Director Charles Sterling.')}</span>
                  </div>
                )}
                {supportError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800/40 text-xs dark:text-rose-300">
                    {supportError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    setSupportError(null);
                    const res = await storage.submitAdvisoryInquiry(supportMessage);
                    if (!res.success) {
                      setSupportError(res.error || 'Unable to submit inquiry.');
                      return;
                    }
                    setSupportSent(true);
                    setSupportMessage('');
                    setTimeout(() => setSupportSent(false), 5000);
                  }}
                  className="px-5 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
                >
                  {tr('Schedule Advisory Session')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INDEX FUND SUBSCRIPTION MODAL */}
      {pendingIndexTier && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
          <div className="max-w-lg w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-[#1B2632] dark:text-[#EEE9DF] space-y-5 shadow-2xl overscroll-contain">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#A35139] dark:text-[#FFB162]">
                  {tr('Managed Commodities Allocation')}
                </span>
                <h3 className="text-xl font-display font-bold">
                  {pendingIndexTier.accountLabel} · {pendingIndexTier.tierName}
                </h3>
              </div>
              <button
                onClick={() => setPendingIndexTier(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const proj = calculateIndexFundProjection(pendingIndexTier, yieldMode);
              const usdCost = Number((pendingIndexTier.investment * EUR_TO_USD_RATE).toFixed(2));
              return (
                <div className="p-4 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Principal Investment')}</span>
                    <span className="font-bold font-tabular">€{pendingIndexTier.investment.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('USD Clearing Equivalent')}</span>
                    <span className="font-bold font-tabular text-[#A35139] dark:text-[#FFB162]">
                      ${usdCost.toLocaleString()} USD
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Daily Return Rate')}</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {pendingIndexTier.dailyRatePercent}% / day ({pendingIndexTier.durationDays} days)
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                    <span className="font-semibold">{tr('Projected Total Payout')}</span>
                    <span className="font-bold font-tabular text-emerald-600 dark:text-emerald-400">
                      €{proj.finalPayout.toLocaleString()} (+€{proj.profit.toLocaleString()})
                    </span>
                  </div>
                </div>
              );
            })()}

            <label className="flex items-start gap-2.5 text-xs text-[#2C3B4D] dark:text-[#C9C1B1] cursor-pointer">
              <input
                type="checkbox"
                checked={agreeMandate}
                onChange={(e) => setAgreeMandate(e.target.checked)}
                className="mt-0.5 accent-[#FFB162]"
              />
              <span>
                {tr('I authorize Kronberg Capital Group to execute collective commodities index trading under this contract mandate and debit the USD clearing equivalent from my liquid cash reserve.')}
              </span>
            </label>

            {indexAllocError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-700/40 text-xs text-rose-700 dark:text-rose-300 space-y-2">
                <p>{indexAllocError}</p>
                {user.availableCash < pendingIndexTier.investment * EUR_TO_USD_RATE && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingIndexTier(null);
                      setShowDepositModal(true);
                    }}
                    className="underline font-semibold cursor-pointer"
                  >
                    {tr('Deposit Clearing Funds First')}
                  </button>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setPendingIndexTier(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                {tr('Cancel')}
              </button>
              <button
                disabled={indexAllocBusy}
                onClick={handleConfirmIndexTier}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer disabled:opacity-50"
              >
                {indexAllocBusy ? tr('Executing...') : tr('Confirm & Activate')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEPOSIT MODAL */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
          <div className="max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-[#1B2632] dark:text-[#EEE9DF] space-y-5 shadow-2xl overscroll-contain">
            <h3 className="text-xl font-display font-bold">{tr('Inbound Institutional Deposit')}</h3>
            <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
              {tr('Submitted deposits enter the Admin Treasury Authorization Queue and are credited to your cash reserve once authorized and granted.')}
            </p>

            <div className="space-y-1.5">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Settlement Method')}</label>
              <select
                value={depositMethod}
                onChange={(e) => setDepositMethod(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
              >
                {CRYPTO_DEPOSIT_METHODS.map((method) => (
                  <option key={method.id} value={method.id}>
                    {method.label} - {method.network}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Allocation Amount ($ USD)')}</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-sm font-tabular text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
              />
            </div>

            {(() => {
              const selectedMethod = getCryptoDepositMethod(depositMethod);
              return (
                <div className="p-3 rounded-lg bg-[#E5DFD3] dark:bg-[#141D26]/70 text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] border border-[#C9C1B1]/60 dark:border-[#FFB162]/15 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                      {selectedMethod.network} Deposit Address
                    </span>
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard?.writeText(selectedMethod.address)}
                      className="text-[#A35139] dark:text-[#FFB162] font-semibold cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                  <code className="block break-all font-mono text-[10px]">{selectedMethod.address}</code>
                  <p>Send only {selectedMethod.label} on {selectedMethod.network}. Incorrect networks may result in permanent loss.</p>
                </div>
              );
            })()}

            {actionError && (
              <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 p-2.5 rounded-lg border border-rose-200 dark:border-rose-700/40">
                {actionError}
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowDepositModal(false)}
                className="flex-1 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                {tr('Cancel')}
              </button>
              <button
                onClick={handleDeposit}
                className="flex-1 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
              >
                {tr('Submit Deposit Request')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WITHDRAW MODAL */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
          <div className="max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-[#1B2632] dark:text-[#EEE9DF] space-y-5 shadow-2xl overscroll-contain">
            <h3 className="text-xl font-display font-bold">{tr('Redemption & Capital Withdrawal')}</h3>
            <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
              {tr('Withdrawal requests remain pending until authorized and released by Administration.')}
            </p>

            <div className="space-y-1.5">
              <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                {tr('Validated Bank Beneficiary')}
              </label>
              <input
                type="text"
                value={withdrawBank}
                onChange={(e) => setWithdrawBank(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs gap-2">
                <label className="text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('Withdrawal Amount ($ USD)')}
                </label>
                <span className="text-[#A35139] dark:text-[#FFB162] font-tabular font-semibold text-right">
                  Withdrawable: ${unencumberedCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  {pendingWithdrawalsTotal > 0 && ` ($${pendingWithdrawalsTotal.toLocaleString()} pending)`}
                </span>
              </div>
              <input
                type="number"
                min="1"
                step="0.01"
                max={unencumberedCash}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-sm font-tabular text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
              />
            </div>

            {actionError && (
              <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 p-2.5 rounded-lg border border-rose-200 dark:border-rose-700/40">
                {actionError}
              </p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="flex-1 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                {tr('Cancel')}
              </button>
              <button
                onClick={handleWithdrawal}
                className="flex-1 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
              >
                {tr('Submit Withdrawal Request')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState, useMemo, useEffect } from 'react';
import {
  Lock,
  ShieldCheck,
  Layers,
  CheckCircle2,
  ArrowRight,
  Plus,
  X,
  BarChart3,
  Briefcase,
  Users,
  Home,
  Landmark,
  Maximize2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  User,
  IndexFundAccountType,
  IndexFundTierPlan,
  ManagedInvestmentContract,
} from '../types';
import {
  INDEX_FUND_ACCOUNT_META,
  INDEX_FUND_TIERS,
  COLLECTIVE_COMMODITIES_BASKET,
  calculateIndexFundProjection,
} from '../services/managedFundsData';
import { storage } from '../services/storage';
import { useTranslation } from '../services/i18n';
import { CRYPTO_DEPOSIT_METHODS, getCryptoDepositMethod } from '../services/depositMethods';

interface ManagedInvestmentsPageProps {
  user: User | null;
  onOpenAuth: (tab: 'login' | 'register') => void;
  onUserUpdate: (updated: User) => void;
  onNavigateDashboard: () => void;
}

const EUR_TO_USD_RATE = 1.08;

export const ManagedInvestmentsPage: React.FC<ManagedInvestmentsPageProps> = ({
  user,
  onOpenAuth,
  onUserUpdate,
  onNavigateDashboard,
}) => {
  const { tr } = useTranslation();

  // Primary view tab: Index Funds Plans vs Active Contracts
  const [activeTab, setActiveTab] = useState<'plans' | 'contracts'>('plans');

  // Selected Index Fund account plan & tier for inspection/charting
  const [selectedAccountType, setSelectedAccountType] = useState<IndexFundAccountType>('personal');
  const [selectedTierId, setSelectedTierId] = useState<string>('idx-personal-t1');
  const [yieldMode, setYieldMode] = useState<'simple' | 'compounded'>('simple');

  // Interactive chart hover state
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);

  // Contracts state
  const [contracts, setContracts] = useState<ManagedInvestmentContract[]>([]);

  // Allocation / Deposit modals
  const [pendingIndexTier, setPendingIndexTier] = useState<IndexFundTierPlan | null>(null);
  const [agreeMandate, setAgreeMandate] = useState<boolean>(false);
  const [allocError, setAllocError] = useState<string | null>(null);
  const [allocReceipt, setAllocReceipt] = useState<ManagedInvestmentContract | null>(null);

  const [showDepositModal, setShowDepositModal] = useState<boolean>(false);
  const [depositAmount, setDepositAmount] = useState<string>('50000');
  const [depositMethod, setDepositMethod] = useState<string>('eth');

  // Interactive visual desk & lightbox state
  const indexDeskGallery = useMemo(
    () => [
      {
        id: 'opportunity',
        title: 'Gateway to Collective Mandates',
        subtitle: 'Personal · Joint · Family · Retirement',
        image: '/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.42.30_13e654d1.jpeg',
        caption: 'Enter company-managed collective commodity desks starting from €500 with automated daily settlement.',
      },
      {
        id: 'commodities',
        title: 'Physical Gold, Silver & Copper',
        subtitle: 'LBMA Bullion & Electrification Metals',
        image: '/assets/images/category_commodities_1796173461937.jpg',
        caption: 'Allocated Zurich & London vault bullion paired with industrial grade-A copper cathodes.',
      },
      {
        id: 'energy',
        title: 'Energy & Maritime Commodities',
        subtitle: 'Brent Crude · Natural Gas · Terminals',
        image: '/assets/images/energy_crude_infrastructure_1796173916738.jpg',
        caption: 'Managed global energy futures and refined crude supply logistics hedged against inflation.',
      },
      {
        id: 'timber',
        title: 'Sustainable Timber & Forestry',
        subtitle: 'FSC-Certified Carbon & Lumber Reserves',
        image: '/assets/images/category_timberland_1796173463846.jpg',
        caption: 'Managed Douglas fir and Nordic forestry estates generating dual harvest and carbon yields.',
      },
      {
        id: 'cannabis',
        title: 'Licensed Medical Cultivation',
        subtitle: 'EU-GMP Pharmaceutical Bio Facilities',
        image: '/assets/images/category_cannabis_1796173463785.jpg',
        caption: 'Regulated pharmaceutical-grade medical cultivation supplying European healthcare distributors.',
      },
      {
        id: 'real_estate',
        title: 'Prime European Real Estate',
        subtitle: 'Gateway Commercial & Residential Towers',
        image: '/assets/images/category_real_estate_1796173461337.jpg',
        caption: 'Core income-producing towers in Zurich, London, and global financial hubs.',
      },
      {
        id: 'family_office',
        title: 'Private Family & Retirement Desk',
        subtitle: 'Multi-Generational Wealth Custody',
        image: '/assets/images/family_legacy_wealth_1796173914952.jpg',
        caption: 'Dedicated custody structures designed for multi-year family endowments and pension reserves.',
      },
    ],
    []
  );
  const [activeVisualIdx, setActiveVisualIdx] = useState<number>(0);
  const [isVisualHovered, setIsVisualHovered] = useState<boolean>(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (isVisualHovered || lightboxIdx !== null || activeTab !== 'plans') return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveVisualIdx((prev) => (prev + 1) % indexDeskGallery.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isVisualHovered, lightboxIdx, activeTab, indexDeskGallery.length]);

  useEffect(() => {
    let active = true;
    if (user) {
      void storage.fetchManagedContracts(user.id).then((list) => {
        if (active) setContracts(list);
      });
    } else {
      setContracts([]);
    }
    return () => {
      active = false;
    };
  }, [user]);

  const accountTiers = useMemo(
    () => INDEX_FUND_TIERS.filter((t) => t.accountType === selectedAccountType),
    [selectedAccountType]
  );

  const selectedTier = useMemo(() => {
    const found = accountTiers.find((t) => t.id === selectedTierId);
    return found || accountTiers[0];
  }, [accountTiers, selectedTierId]);

  const tierProjection = useMemo(
    () => calculateIndexFundProjection(selectedTier, yieldMode),
    [selectedTier, yieldMode]
  );

  // Sync selectedTierId when switching account type
  const handleSelectAccountType = (type: IndexFundAccountType) => {
    setSelectedAccountType(type);
    const firstTier = INDEX_FUND_TIERS.find((t) => t.accountType === type);
    if (firstTier) setSelectedTierId(firstTier.id);
    setHoveredDayIndex(null);
  };

  // Portfolio metrics for signed-in user
  const totalManagedPrincipalEur = useMemo(() => {
    return contracts.reduce((sum, c) => sum + c.principalAmount, 0);
  }, [contracts]);

  const totalProjectedReturnEur = useMemo(() => {
    return contracts.reduce((sum, c) => sum + c.projectedFinalPayout, 0);
  }, [contracts]);

  // Quick deposit handler
  const handleQuickDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const val = parseFloat(depositAmount);
    if (!val || val <= 0) return;

    const selectedDepositMethod = getCryptoDepositMethod(depositMethod);
    const res = await storage.executeDeposit(user, val, `${selectedDepositMethod.label} - ${selectedDepositMethod.network}`);
    if (!res.success || !res.user) {
      setAllocError(res.error || 'Deposit execution failed.');
      return;
    }

    onUserUpdate(res.user);
    setShowDepositModal(false);
    setAllocError(null);
  };

  // Execute Index Fund Tier Subscription
  const handleConfirmIndexTier = async () => {
    if (!user || !pendingIndexTier) return;
    setAllocError(null);

    if (!agreeMandate) {
      setAllocError('Please review and accept the collective commodities & index trading mandate.');
      return;
    }

    const requiredUsd = Number((pendingIndexTier.investment * EUR_TO_USD_RATE).toFixed(2));
    if (user.availableCash < requiredUsd) {
      setAllocError(
        `Insufficient cash reserve ($${user.availableCash.toLocaleString()} available; €${pendingIndexTier.investment.toLocaleString()} requires $${requiredUsd.toLocaleString()} USD at ${EUR_TO_USD_RATE} clearing rate).`
      );
      return;
    }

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
      setAllocError(res.error || 'Unable to execute managed index contract.');
      return;
    }

    if (res.user) {
      onUserUpdate(res.user);
    }

    const updatedContracts = await storage.fetchManagedContracts(user.id);
    setContracts(updatedContracts);
    setPendingIndexTier(null);
    setAgreeMandate(false);
    setAllocReceipt(res.contract);
  };

  // =========================================================================
  // EXCLUSIVE ACCESS GATE (USER MUST HAVE CREATED AN ACCOUNT & BE SIGNED IN)
  // =========================================================================
  if (!user) {
    return (
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="rounded-3xl border border-[#C9C1B1] dark:border-[#FFB162]/30 bg-[#FAF7F2] dark:bg-[#2C3B4D] text-[#1B2632] dark:text-[#EEE9DF] shadow-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Gate Message (7 cols) */}
            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <div className="flex items-center gap-2 text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                  <Lock className="w-4 h-4" />
                  <span>{tr('Exclusive Registered Member Access')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tr('Index Funds')}</span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance leading-tight">
                  {tr('Index Funds — Collective Commodities Trading')}
                </h1>

                <p className="text-sm sm:text-base text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                  {tr(
                    'Kronberg Capital Group trades on your behalf across all global commodities collectively under structured Index Fund accounts. Access to Personal, Joint, Family, and Retirement return tiers is strictly exclusive to users who have created an account and are signed in.'
                  )}
                </p>

                <div className="pt-2 space-y-3 text-xs sm:text-sm text-[#2C3B4D] dark:text-[#C9C1B1]">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-[#1B2632] dark:text-[#EEE9DF]">Company-Executed Collective Trading:</strong>{' '}
                      Managed exposure across Gold, Brent Crude Oil, Copper, Silver, Natural Gas, Platinum, and Timber desks.
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Layers className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-[#1B2632] dark:text-[#EEE9DF]">Four Structured Account Plans:</strong>{' '}
                      Personal Account, Joint Account, Family Plan, and Retirement Plan spanning Tier 1 to Capitalist VIP (3.0%–7.0% daily).
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                <button
                  onClick={() => onOpenAuth('login')}
                  className="flex-1 py-3 px-5 rounded-xl text-sm font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>{tr('Sign In to Unlock')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="flex-1 py-3 px-5 rounded-xl text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 hover:border-[#FFB162] transition-all cursor-pointer whitespace-nowrap"
                >
                  {tr('Create Account')}
                </button>
              </div>
            </div>

            {/* Right Locked Mandate Preview (5 cols) featuring Opportunity Door */}
            <div className="lg:col-span-5 bg-[#E5DFD3] dark:bg-[#141D26] border-t lg:border-t-0 lg:border-l border-[#C9C1B1]/60 dark:border-[#FFB162]/20 flex flex-col justify-between">
              <div className="relative h-60 sm:h-64 overflow-hidden group cursor-pointer bg-[#141D26]" onClick={() => setLightboxIdx(0)}>
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.42.30_13e654d1.jpeg"
                  alt="Investor standing before the door to Opportunity at Kronberg Index Funds"
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141D26] via-[#1B2632]/30 to-transparent" />
                <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2 text-[#EEE9DF]">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB162] block">
                      {tr('Step Through Opportunity')}
                    </span>
                    <span className="text-sm font-display font-bold">
                      {tr('Index Funds Gateway')}
                    </span>
                  </div>
                  <span className="p-1.5 rounded-lg bg-[#1B2632]/85 border border-[#FFB162]/40 text-[#FFB162]">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <span className="text-xs font-mono text-[#A35139] dark:text-[#FFB162] block">
                    Index Funds Account Plans
                  </span>

                <div className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15 text-xs">
                  <div className="py-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold block">Personal Account</span>
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Tier 1 – Capitalist VIP</span>
                    </div>
                    <span className="font-mono tabular-nums text-right">
                      €500 – €250,000<br />
                      <span className="text-[#A35139] dark:text-[#FFB162]">3.0% – 5.5% daily</span>
                    </span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold block">Joint Account</span>
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Tier 1 – Capitalist VIP</span>
                    </div>
                    <span className="font-mono tabular-nums text-right">
                      €1,000 – €1,150,000<br />
                      <span className="text-[#A35139] dark:text-[#FFB162]">3.5% – 6.0% daily</span>
                    </span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold block">Family Plan</span>
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Tier 1 – Capitalist VIP</span>
                    </div>
                    <span className="font-mono tabular-nums text-right">
                      €2,000 – €1,650,000<br />
                      <span className="text-[#A35139] dark:text-[#FFB162]">4.0% – 6.5% daily</span>
                    </span>
                  </div>
                  <div className="py-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold block">Retirement Plan</span>
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Tier 1 – Capitalist VIP</span>
                    </div>
                    <span className="font-mono tabular-nums text-right">
                      €5,000 – €2,200,000<br />
                      <span className="text-[#A35139] dark:text-[#FFB162]">4.5% – 7.0% daily</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 text-xs text-[#2C3B4D] dark:text-[#C9C1B1] space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  <Lock className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
                  <span>Signed-In Account Required</span>
                </div>
                <p className="leading-relaxed">
                  Only users who have created an account and signed in may inspect full tier schedules, calculate projections, or activate Index Fund allocations.
                </p>
              </div>
              </div>
            </div>
          </div>
        </div>
        {lightboxIdx !== null && (
          <div
            className="fixed inset-0 z-50 bg-[#141D26]/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxIdx(null)}
          >
            <div
              className="relative max-w-3xl w-full rounded-2xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/40 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setLightboxIdx(null)}
                className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-[#141D26]/80 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={indexDeskGallery[lightboxIdx].image}
                alt={indexDeskGallery[lightboxIdx].title}
                className="w-full max-h-[72vh] object-contain bg-[#141D26]"
              />
              <div className="p-4 border-t border-[#FFB162]/20 flex items-center justify-between gap-4 text-[#EEE9DF]">
                <div>
                  <span className="text-[11px] font-mono text-[#FFB162] uppercase">{indexDeskGallery[lightboxIdx].subtitle}</span>
                  <h4 className="font-display font-bold text-base">{indexDeskGallery[lightboxIdx].title}</h4>
                  <p className="text-xs text-[#C9C1B1] mt-0.5">{indexDeskGallery[lightboxIdx].caption}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setLightboxIdx((lightboxIdx - 1 + indexDeskGallery.length) % indexDeskGallery.length)}
                    className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setLightboxIdx((lightboxIdx + 1) % indexDeskGallery.length)}
                    className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  // =========================================================================
  // AUTHENTICATED VIEW — SVG CHART CALCULATIONS
  // =========================================================================
  const activeChartSeries = tierProjection.series;
  const chartW = 540;
  const chartH = 200;
  const padX = 44;
  const padY = 26;
  const minBal = activeChartSeries.length > 0 ? Math.min(...activeChartSeries.map((p) => p.balance)) : 0;
  const maxBal = activeChartSeries.length > 0 ? Math.max(...activeChartSeries.map((p) => p.balance)) : 100;
  const balRange = maxBal - minBal || 1;

  const plottedPoints = activeChartSeries.map((pt, i) => {
    const x =
      activeChartSeries.length > 1
        ? padX + (i / (activeChartSeries.length - 1)) * (chartW - padX * 2)
        : chartW / 2;
    const y =
      chartH - padY - ((pt.balance - minBal) / balRange) * (chartH - padY * 2);
    return { ...pt, x, y };
  });

  const linePointsStr = plottedPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPointsStr =
    plottedPoints.length > 1
      ? `M ${plottedPoints[0].x},${chartH - padY} ` +
        plottedPoints.map((p) => `L ${p.x},${p.y}`).join(' ') +
        ` L ${plottedPoints[plottedPoints.length - 1].x},${chartH - padY} Z`
      : '';

  const hoveredPoint =
    hoveredDayIndex !== null && plottedPoints[hoveredDayIndex]
      ? plottedPoints[hoveredDayIndex]
      : plottedPoints[plottedPoints.length - 1];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 text-[#1B2632] dark:text-[#EEE9DF]">
      {/* Page Header & Authenticated Wallet Strip */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 shadow-xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
              <span>{tr('Verified Signed-In Member')}</span>
              <span aria-hidden="true">·</span>
              <span>{user.fullName}</span>
              <span aria-hidden="true">·</span>
              <span>{tr('Collective Commodities Execution')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              {tr('Index Funds — Managed Collective Commodities')}
            </h1>
            <p className="text-xs sm:text-sm text-[#2C3B4D] dark:text-[#C9C1B1] max-w-3xl leading-relaxed">
              {tr(
                'The company trades across all commodities collectively on your behalf. Choose your Index Fund account structure and return tier below.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setShowDepositModal(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Deposit Capital')}</span>
            </button>
            <button
              onClick={onNavigateDashboard}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 hover:border-[#FFB162] transition-all cursor-pointer whitespace-nowrap"
            >
              {tr('Portfolio Ledger')}
            </button>
          </div>
        </div>

        {/* 4-Metric Financial Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
          <div>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
              {tr('Available Cash Balance (USD)')}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums">
              ${user.availableCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
              {tr('Active Index Contracts')}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums">
              {contracts.length}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
              {tr('Total Index Principal')}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums">
              €{totalManagedPrincipalEur.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
              {tr('Projected Maturity Value')}
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              €{totalProjectedReturnEur.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Primary View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 w-fit">
          <button
            onClick={() => setActiveTab('plans')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'plans'
                ? 'bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Index Funds Plans')}
          </button>
          <button
            onClick={() => setActiveTab('contracts')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'contracts'
                ? 'bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('My Active Contracts')} ({contracts.length})
          </button>
        </div>

        {activeTab === 'plans' && (
          <div className="flex items-center gap-2 p-1 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 text-xs">
            <button
              onClick={() => setYieldMode('simple')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                yieldMode === 'simple'
                  ? 'bg-[#1B2632] text-white dark:bg-[#FFB162] dark:text-[#1B2632] font-semibold'
                  : 'text-[#2C3B4D] dark:text-[#C9C1B1]'
              }`}
            >
              {tr('Daily Fixed Return')}
            </button>
            <button
              onClick={() => setYieldMode('compounded')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                yieldMode === 'compounded'
                  ? 'bg-[#1B2632] text-white dark:bg-[#FFB162] dark:text-[#1B2632] font-semibold'
                  : 'text-[#2C3B4D] dark:text-[#C9C1B1]'
              }`}
            >
              {tr('Compounded Daily')}
            </button>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: INDEX FUNDS PLANS + COLLECTIVE COMMODITIES BASKET            */}
      {/* =================================================================== */}
      {activeTab === 'plans' && (
        <div className="space-y-8 animate-fade-up">
          {/* Auto-Interchanging Gateway to Opportunity & Underlying Real-Asset Photography */}
          <div
            onMouseEnter={() => setIsVisualHovered(true)}
            onMouseLeave={() => setIsVisualHovered(false)}
            className="rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden shadow-lg grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            {/* Primary Auto-Crossfading Photo Stage */}
            <div
              className="lg:col-span-6 relative min-h-[300px] sm:min-h-[360px] bg-[#141D26] overflow-hidden group cursor-pointer"
              onClick={() => setLightboxIdx(activeVisualIdx)}
            >
              {indexDeskGallery.map((item, idx) => {
                const isActive = idx === activeVisualIdx;
                return (
                  <img
                    key={item.id}
                    src={item.image}
                    alt={item.title}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${
                      isActive ? 'opacity-100 animate-kenburns' : 'opacity-0 pointer-events-none'
                    }`}
                  />
                );
              })}
              <div className="absolute inset-0 bg-gradient-to-t from-[#141D26] via-[#1B2632]/30 to-transparent" />
              <div className="absolute top-4 right-4 flex items-center gap-1.5 z-10">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveVisualIdx((activeVisualIdx - 1 + indexDeskGallery.length) % indexDeskGallery.length);
                  }}
                  className="p-2 rounded-xl bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] transition-colors cursor-pointer"
                  title="Previous Sector"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveVisualIdx((activeVisualIdx + 1) % indexDeskGallery.length);
                  }}
                  className="p-2 rounded-xl bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] transition-colors cursor-pointer"
                  title="Next Sector"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx(activeVisualIdx);
                  }}
                  className="p-2 rounded-xl bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/40 text-[#FFB162] transition-colors cursor-pointer"
                  title="Enlarge Photo"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
              <div className="absolute bottom-4 left-5 right-5 text-[#EEE9DF] space-y-2 z-10">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB162]">
                    {indexDeskGallery[activeVisualIdx].subtitle}
                  </span>
                  <h2 className="text-lg sm:text-xl font-display font-bold">
                    {indexDeskGallery[activeVisualIdx].title}
                  </h2>
                  <p className="text-xs text-[#C9C1B1] leading-relaxed">
                    {indexDeskGallery[activeVisualIdx].caption}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  {indexDeskGallery.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`View ${item.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveVisualIdx(idx);
                      }}
                      className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === activeVisualIdx
                          ? 'flex-[2] bg-[#FFB162]'
                          : 'flex-1 bg-[#EEE9DF]/25 hover:bg-[#EEE9DF]/50'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Clean Sector Spotlight Controls (No cramped micro-thumbnail line) */}
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#A35139] dark:text-[#FFB162]">
                    {tr('Collective Mandate Desk Showcase')}
                  </span>
                  <span className="text-[11px] font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                    {activeVisualIdx + 1} / {indexDeskGallery.length}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-display font-bold">
                  {tr('Step Through Opportunity Into Real-World Commodities')}
                </h3>
                <p className="text-xs sm:text-sm text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                  {tr('Our collective trading desk automatically cycles across institutional physical gold bullion, energy infrastructure, sustainable timberland, licensed cultivation, prime real estate, and private family custody.')}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {indexDeskGallery.map((item, idx) => {
                  const isActive = activeVisualIdx === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveVisualIdx(idx)}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isActive
                          ? 'border-[#FFB162] bg-[#DDD6C7] dark:bg-[#141D26] shadow-sm'
                          : 'border-[#C9C1B1]/70 dark:border-[#FFB162]/20 hover:border-[#FFB162]/60 bg-[#EEE9DF]/70 dark:bg-[#141D26]/50'
                      }`}
                    >
                      <span className={`text-xs font-semibold truncate ${isActive ? 'text-[#A35139] dark:text-[#FFB162]' : 'text-[#1B2632] dark:text-[#EEE9DF]'}`}>
                        {item.title}
                      </span>
                      <span className="text-[10px] font-mono text-[#2C3B4D]/70 dark:text-[#C9C1B1]/70 shrink-0">
                        0{idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Collective Commodity Desk Allocation Overview */}
          <div className="p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold tracking-tight">
                  {tr('Collective Commodities Trading Basket')}
                </h2>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('All Index Fund accounts deploy capital collectively across these 7 institutional commodity desks managed by Kronberg Capital Group.')}
                </p>
              </div>
              <span className="text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                {tr('100% Company-Managed Mandate')}
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#141D26]">
              {COLLECTIVE_COMMODITIES_BASKET.map((item, idx) => {
                const colors = [
                  '#FFB162',
                  '#37495F',
                  '#D97706',
                  '#94A3B8',
                  '#0EA5E9',
                  '#10B981',
                  '#65A30D',
                ];
                return (
                  <div
                    key={item.symbol}
                    style={{ width: `${item.weightPercent}%`, backgroundColor: colors[idx % colors.length] }}
                    title={`${item.name}: ${item.weightPercent}%`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-1">
              {COLLECTIVE_COMMODITIES_BASKET.map((item) => (
                <div key={item.symbol} className="text-xs space-y-0.5">
                  <div className="flex items-center justify-between font-mono font-semibold">
                    <span>{item.symbol}</span>
                    <span className="text-[#A35139] dark:text-[#FFB162] tabular-nums">{item.weightPercent}%</span>
                  </div>
                  <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block truncate">
                    {item.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Account Plan Tabs: Personal, Joint, Family, Retirement with Visual Previews */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(['personal', 'joint', 'family', 'retirement'] as IndexFundAccountType[]).map((type) => {
              const meta = INDEX_FUND_ACCOUNT_META[type];
              const isSelected = selectedAccountType === type;
              const Icon =
                type === 'personal'
                  ? Briefcase
                  : type === 'joint'
                  ? Users
                  : type === 'family'
                  ? Home
                  : Landmark;
              const planPhoto =
                type === 'personal'
                  ? '/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.42.30_13e654d1.jpeg'
                  : type === 'joint'
                  ? '/assets/images/zurich_commercial_tower_1796174576368.jpg'
                  : type === 'family'
                  ? '/assets/images/family_legacy_wealth_1796173914952.jpg'
                  : '/assets/images/london_canalside_financial_1796174579061.jpg';
              return (
                <button
                  key={type}
                  onClick={() => handleSelectAccountType(type)}
                  className={`card-interactive rounded-2xl border overflow-hidden text-left cursor-pointer flex flex-col group ${
                    isSelected
                      ? 'bg-[#DDD6C7] dark:bg-[#37495F] border-[#FFB162] shadow-lg'
                      : 'bg-[#FAF7F2] dark:bg-[#2C3B4D] border-[#C9C1B1]/75 dark:border-[#FFB162]/25 hover:border-[#FFB162]/60'
                  }`}
                >
                  <div className="relative h-24 w-full overflow-hidden bg-[#141D26]">
                    <img
                      src={planPhoto}
                      alt={meta.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[#EEE9DF]">
                      <span className="font-bold text-xs">{meta.title}</span>
                      <Icon className="w-3.5 h-3.5 text-[#FFB162]" />
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                      {meta.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 6 Tier Cards for Active Index Account Plan */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold">
                  {INDEX_FUND_ACCOUNT_META[selectedAccountType].title} — {tr('Return Tiers')}
                </h2>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {INDEX_FUND_ACCOUNT_META[selectedAccountType].custodyNote} · Collective Commodities Desk
                </p>
              </div>
              <span className="text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                EUR (€) Denominated · {yieldMode === 'compounded' ? 'Compounded Daily' : 'Fixed Daily Return'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {accountTiers.map((tier) => {
                const proj = calculateIndexFundProjection(tier, yieldMode);
                const isSelected = selectedTier.id === tier.id;
                return (
                  <div
                    key={tier.id}
                    onClick={() => {
                      setSelectedTierId(tier.id);
                      setHoveredDayIndex(null);
                    }}
                    className={`card-interactive p-6 rounded-2xl border cursor-pointer flex flex-col justify-between space-y-5 ${
                      isSelected
                        ? 'bg-[#DDD6C7] dark:bg-[#37495F] border-[#FFB162] shadow-xl'
                        : 'bg-[#FAF7F2] dark:bg-[#2C3B4D] border-[#C9C1B1]/75 dark:border-[#FFB162]/25 hover:border-[#FFB162]/60'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="font-bold text-sm text-[#A35139] dark:text-[#FFB162]">
                          {tier.tierName}
                        </span>
                        <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                          {tier.dailyRatePercent}% daily · {tier.durationDays} days
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                            {tr('Investment')}
                          </span>
                          <span className="text-2xl font-bold font-mono tabular-nums">
                            €{tier.investment.toLocaleString()}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                            {tr('Final Payout')}
                          </span>
                          <span className="text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                            €{proj.finalPayout.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-2 text-xs font-mono tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Daily Return ({tier.dailyRatePercent}%)</span>
                        <span className="font-semibold">
                          €{proj.dailyBaseReturn.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/day
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Total Net Profit</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          +€{proj.profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Total ROI ({tier.durationDays} days)</span>
                        <span className="font-bold text-[#A35139] dark:text-[#FFB162]">
                          +{proj.totalRoiPercent}%
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setAllocError(null);
                        setAgreeMandate(false);
                        setPendingIndexTier(tier);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 transition-all cursor-pointer"
                    >
                      {tr('Invest')} {tier.tierName} (€{tier.investment.toLocaleString()})
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Growth Chart & Day-by-Day Schedule for Selected Tier */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                    <span>
                      {selectedTier.accountLabel} · {selectedTier.tierName} ({selectedTier.dailyRatePercent}% Daily / {selectedTier.durationDays} Days)
                    </span>
                  </h3>
                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                    {tr('Hover over any day marker to inspect projected daily return and cumulative balance.')}
                  </p>
                </div>
                {hoveredPoint && (
                  <div className="text-right font-mono tabular-nums">
                    <span className="text-base font-bold">
                      €{hoveredPoint.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[11px] text-[#A35139] dark:text-[#FFB162] block">
                      Day {hoveredPoint.day} · +€
                      {hoveredPoint.dailyGain.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>

              <div className="w-full overflow-x-auto">
                <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-52 select-none">
                  <defs>
                    <linearGradient id="idxCompGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFB162" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#FFB162" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <line x1={padX} y1={padY} x2={chartW - padX} y2={padY} stroke="#FFB162" strokeOpacity="0.18" strokeDasharray="4 4" />
                  <line x1={padX} y1={chartH - padY} x2={chartW - padX} y2={chartH - padY} stroke="#FFB162" strokeOpacity="0.3" />

                  {areaPointsStr && <path d={areaPointsStr} fill="url(#idxCompGrad)" />}
                  {linePointsStr && (
                    <polyline
                      fill="none"
                      stroke="#FFB162"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={linePointsStr}
                    />
                  )}

                  {plottedPoints.map((pt, idx) => {
                    const showLabel =
                      plottedPoints.length <= 15 ||
                      idx === 0 ||
                      idx === plottedPoints.length - 1 ||
                      idx % 4 === 0;
                    return (
                      <g key={pt.day}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={hoveredDayIndex === idx ? '5.5' : '3'}
                          fill={hoveredDayIndex === idx ? '#10B981' : '#FFB162'}
                          stroke="#1B2632"
                          strokeWidth="1.5"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredDayIndex(idx)}
                          onMouseLeave={() => setHoveredDayIndex(null)}
                        />
                        {showLabel && (
                          <text
                            x={pt.x}
                            y={chartH - 7}
                            fill="#64748B"
                            fontSize="9"
                            fontFamily="monospace"
                            textAnchor="middle"
                          >
                            D{pt.day}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Day-by-Day Return Schedule */}
            <div className="lg:col-span-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden flex flex-col max-h-80">
              <div className="p-4 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                <h3 className="font-bold text-sm">{tr('Day-by-Day Return Schedule')}</h3>
              </div>
              <div className="overflow-y-auto flex-1">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#DDD6C7] dark:bg-[#141D26] font-mono text-[#2C3B4D] dark:text-[#C9C1B1] sticky top-0">
                    <tr>
                      <th className="py-2.5 px-4">Day</th>
                      <th className="py-2.5 px-4 text-right">Daily Gain</th>
                      <th className="py-2.5 px-4 text-right">Cumulative Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B2632]/8 dark:divide-[#FFB162]/12 font-mono tabular-nums">
                    {tierProjection.series.map((row) => (
                      <tr key={row.day} className="hover:bg-[#DDD6C7] dark:hover:bg-[#37495F]/40">
                        <td className="py-2 px-4">Day {row.day}</td>
                        <td className="py-2 px-4 text-right text-emerald-600 dark:text-emerald-400">
                          {row.day === 0 ? '—' : `+€${row.dailyGain.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                        </td>
                        <td className="py-2 px-4 text-right font-semibold">
                          €{row.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Complete All-Account Comparison Matrix */}
          <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden">
            <div className="p-5 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm">{tr('Complete Index Funds Reference Matrix')}</h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  {tr('Compare Personal, Joint, Family, and Retirement Plans across every tier.')}
                </p>
              </div>
              <span className="text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                24 Institutional Tiers
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#DDD6C7] dark:bg-[#141D26] font-mono text-[#2C3B4D] dark:text-[#C9C1B1]">
                  <tr>
                    <th className="py-3 px-4">Account Plan</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4 text-right">Investment</th>
                    <th className="py-3 px-4 text-right">Daily Return</th>
                    <th className="py-3 px-4 text-right">Duration</th>
                    <th className="py-3 px-4 text-right">Projected Payout</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2632]/8 dark:divide-[#FFB162]/12 font-mono tabular-nums">
                  {INDEX_FUND_TIERS.map((t) => {
                    const p = calculateIndexFundProjection(t, yieldMode);
                    return (
                      <tr
                        key={t.id}
                        className="hover:bg-[#DDD6C7] dark:hover:bg-[#37495F]/40 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-sans font-medium">{t.accountLabel}</td>
                        <td className="py-2.5 px-4 font-sans font-semibold text-[#A35139] dark:text-[#FFB162]">
                          {t.tierName}
                        </td>
                        <td className="py-2.5 px-4 text-right">€{t.investment.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right">{t.dailyRatePercent}% / day</td>
                        <td className="py-2.5 px-4 text-right">{t.durationDays} days</td>
                        <td className="py-2.5 px-4 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                          €{p.finalPayout.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedAccountType(t.accountType);
                              setSelectedTierId(t.id);
                              setAllocError(null);
                              setAgreeMandate(false);
                              setPendingIndexTier(t);
                            }}
                            className="px-3 py-1 rounded-lg text-[11px] font-sans font-semibold text-[#1B2632] bg-[#FFB162] hover:brightness-110 cursor-pointer"
                          >
                            Invest
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: ACTIVE MANAGED CONTRACTS                                     */}
      {/* =================================================================== */}
      {activeTab === 'contracts' && (
        <div className="animate-fade-up rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden">
          <div className="p-6 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold">{tr('Active Index Fund Contracts')}</h2>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                {tr('Live overview of your active company-managed collective commodity mandates.')}
              </p>
            </div>
            <button
              onClick={() => setActiveTab('plans')}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer whitespace-nowrap"
            >
              {tr('New Index Allocation')}
            </button>
          </div>

          {contracts.length === 0 ? (
            <div className="p-12 text-center space-y-4">
              <ShieldCheck className="w-10 h-10 text-[#A35139] dark:text-[#FFB162] mx-auto opacity-80" />
              <div className="space-y-1">
                <h3 className="font-bold text-base">{tr('No Active Index Fund Contracts')}</h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] max-w-md mx-auto">
                  {tr(
                    'Select a Personal, Joint, Family, or Retirement Index Fund tier to begin company-managed collective commodities trading.'
                  )}
                </p>
              </div>
              <button
                onClick={() => setActiveTab('plans')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
              >
                {tr('Browse Index Funds Plans')}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
              {contracts.map((c) => {
                const sym = (c.currency as string) === 'USD' ? '$' : '€';
                const startMs = new Date(c.startDate).getTime();
                const endMs = new Date(c.maturityDate).getTime();
                const nowMs = Date.now();
                const span = Math.max(1, endMs - startMs);
                const progress = Math.min(1, Math.max(0.02, (nowMs - startMs) / span));
                const ratio = c.principalAmount > 0 ? c.projectedFinalPayout / c.principalAmount : 1;
                const currentAccrued = Number((c.principalAmount * Math.pow(ratio, progress)).toFixed(2));

                return (
                  <div key={c.id} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-4 space-y-1">
                      <span className="text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                        {c.referenceCode} · {c.durationDays} Days
                      </span>
                      <h4 className="font-bold text-sm">{c.planTitle}</h4>
                      <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                        Started {new Date(c.startDate).toLocaleDateString()} · Matures {new Date(c.maturityDate).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="md:col-span-2 font-mono tabular-nums">
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">Principal</span>
                      <span className="font-bold">{sym}{c.principalAmount.toLocaleString()}</span>
                    </div>

                    <div className="md:col-span-2 font-mono tabular-nums">
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">Accrued Value</span>
                      <span className="font-bold text-[#A35139] dark:text-[#FFB162]">
                        {sym}{currentAccrued.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="md:col-span-2 font-mono tabular-nums">
                      <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">Maturity Payout</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {sym}{c.projectedFinalPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="md:col-span-2 space-y-1">
                      <div className="flex justify-between text-[11px] font-mono">
                        <span>{c.dailyRatePercent}%/day</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Active</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#141D26] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#FFB162] to-emerald-500"
                          style={{ width: `${Math.round(progress * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ALLOCATE INDEX FUND TIER                                     */}
      {/* =================================================================== */}
      {pendingIndexTier && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
          <div className="max-w-lg w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-8 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-[#1B2632] dark:text-[#EEE9DF] space-y-5 shadow-2xl overscroll-contain">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                  {pendingIndexTier.accountLabel} · Collective Commodities Desk
                </span>
                <h3 className="text-xl font-bold">{pendingIndexTier.tierName} Allocation</h3>
              </div>
              <button
                onClick={() => setPendingIndexTier(null)}
                className="p-2 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const proj = calculateIndexFundProjection(pendingIndexTier, yieldMode);
              const usdCost = Number((pendingIndexTier.investment * EUR_TO_USD_RATE).toFixed(2));
              return (
                <div className="p-4 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-2 text-xs font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">EUR Principal</span>
                    <span className="font-bold">€{pendingIndexTier.investment.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">USD Clearing Equivalent (@ {EUR_TO_USD_RATE})</span>
                    <span>${usdCost.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Daily Yield & Duration</span>
                    <span>{pendingIndexTier.dailyRatePercent}% / day for {pendingIndexTier.durationDays} days</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Projected Final Payout (+{proj.totalRoiPercent}%)</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      €{proj.finalPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Available Cash (USD)</span>
                    <span>${user.availableCash.toLocaleString()}</span>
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
                I authorize Kronberg Capital Group to trade collectively across all commodities under the {pendingIndexTier.accountLabel} ({pendingIndexTier.tierName}) schedule.
              </span>
            </label>

            {allocError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/30 dark:border-rose-500/30 text-xs dark:text-rose-300 space-y-2">
                <p>{allocError}</p>
                <button
                  onClick={() => {
                    const usdCost = Math.ceil(pendingIndexTier.investment * EUR_TO_USD_RATE - user.availableCash + 5000);
                    setDepositAmount(String(Math.max(5000, usdCost)));
                    setPendingIndexTier(null);
                    setShowDepositModal(true);
                  }}
                  className="underline font-semibold cursor-pointer"
                >
                  Deposit Funds Now →
                </button>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setPendingIndexTier(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmIndexTier}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
              >
                Confirm & Subscribe
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: EXECUTION RECEIPT                                            */}
      {/* =================================================================== */}
      {allocReceipt && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
          <div className="max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-8 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-[#1B2632] dark:text-[#EEE9DF] space-y-5 shadow-2xl text-center overscroll-contain">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <div className="space-y-1">
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                Mandate Activated
              </span>
              <h3 className="text-xl font-bold">{allocReceipt.planTitle}</h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                Reference: <span className="font-mono">{allocReceipt.referenceCode}</span>
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-2 text-xs font-mono tabular-nums text-left">
              <div className="flex justify-between">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Allocated Principal</span>
                <span className="font-bold">€{allocReceipt.principalAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Projected Maturity Payout</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  €{allocReceipt.projectedFinalPayout.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Maturity Date</span>
                <span>{new Date(allocReceipt.maturityDate).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setAllocReceipt(null);
                  setActiveTab('contracts');
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
              >
                View Active Contracts
              </button>
              <button
                onClick={() => setAllocReceipt(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: DEPOSIT FUNDS                                                */}
      {/* =================================================================== */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
          <form
            onSubmit={handleQuickDeposit}
            className="max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-8 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-[#1B2632] dark:text-[#EEE9DF] space-y-5 shadow-2xl overscroll-contain"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                  Treasury Funding
                </span>
                <h3 className="text-xl font-bold">Deposit Capital (USD)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="p-2 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold block">Crypto Deposit Method</label>
              <select
                value={depositMethod}
                onChange={(e) => setDepositMethod(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-sm text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
              >
                {CRYPTO_DEPOSIT_METHODS.map((method) => (
                  <option key={method.id} value={method.id}>
                    {method.label} - {method.network}
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const selectedMethod = getCryptoDepositMethod(depositMethod);
              return (
                <div className="p-3 rounded-lg bg-[#E5DFD3] dark:bg-[#141D26]/70 border border-[#C9C1B1]/60 dark:border-[#FFB162]/15 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{selectedMethod.network} Deposit Address</span>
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

            <div className="space-y-2">
              <label className="text-xs font-semibold block">Amount ($ USD)</label>
              <input
                type="number"
                min="100"
                step="100"
                required
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-sm font-mono tabular-nums text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {[10000, 50000, 100000, 500000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDepositAmount(String(preset))}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono border border-[#C9C1B1] dark:border-[#FFB162]/25 hover:border-[#FFB162] cursor-pointer"
                  >
                    +${preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
              >
                Credit Treasury Balance
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interactive Photo Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#141D26]/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxIdx(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-[#141D26]/80 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={indexDeskGallery[lightboxIdx].image}
              alt={indexDeskGallery[lightboxIdx].title}
              className="w-full max-h-[72vh] object-contain bg-[#141D26]"
            />
            <div className="p-4 border-t border-[#FFB162]/20 flex items-center justify-between gap-4 text-[#EEE9DF]">
              <div>
                <span className="text-[11px] font-mono text-[#FFB162] uppercase">{indexDeskGallery[lightboxIdx].subtitle}</span>
                <h4 className="font-display font-bold text-base">{indexDeskGallery[lightboxIdx].title}</h4>
                <p className="text-xs text-[#C9C1B1] mt-0.5">{indexDeskGallery[lightboxIdx].caption}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setLightboxIdx((lightboxIdx - 1 + indexDeskGallery.length) % indexDeskGallery.length)}
                  className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % indexDeskGallery.length)}
                  className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

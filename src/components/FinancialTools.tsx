import React, { useState } from 'react';
import {
  Calculator,
  Sliders,
  TrendingUp,
  DollarSign,
  PieChart as PieIcon,
  ShieldCheck,
  ArrowRight,
  Maximize2,
  X,
} from 'lucide-react';
import { AssetOpportunity } from '../types';
import { useTranslation } from '../services/i18n';

interface FinancialToolsProps {
  assets: AssetOpportunity[];
  onTradeAsset: (asset: AssetOpportunity) => void;
}

export const FinancialTools: React.FC<FinancialToolsProps> = ({
  assets,
  onTradeAsset,
}) => {
  const { tr } = useTranslation();
  const [activeTool, setActiveTool] = useState<'calculator' | 'profiler'>('calculator');

  // Calculator State
  const [initialCapital, setInitialCapital] = useState<number>(50000);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(2500);
  const [annualRate, setAnnualRate] = useState<number>(9.5);
  const [years, setYears] = useState<number>(10);

  // Risk Profiler State
  const [riskProfile, setRiskProfile] = useState<'conservative' | 'balanced' | 'growth' | 'endowment'>('balanced');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(2);
  const [roadmapZoomed, setRoadmapZoomed] = useState<boolean>(false);

  const WEALTH_STEPS = [
    {
      step: '01. Dreams',
      desc: 'Define initial capital horizon & baseline savings discipline.',
      initial: 10000,
      monthly: 1000,
      rate: 7.5,
      years: 5,
    },
    {
      step: '02. Goal',
      desc: 'Establish measurable multi-year target wealth milestones.',
      initial: 25000,
      monthly: 1500,
      rate: 8.5,
      years: 10,
    },
    {
      step: '03. Plan',
      desc: 'Balance real estate, timber, bullion & global equity weights.',
      initial: 50000,
      monthly: 2500,
      rate: 9.5,
      years: 10,
    },
    {
      step: '04. Action',
      desc: 'Deploy recurring monthly allocations into compounding mandates.',
      initial: 100000,
      monthly: 5000,
      rate: 11.5,
      years: 15,
    },
    {
      step: '05. Success',
      desc: 'Realize institutional multi-generational compounding wealth.',
      initial: 250000,
      monthly: 10000,
      rate: 13.5,
      years: 20,
    },
  ];

  const applyWealthStep = (idx: number) => {
    const preset = WEALTH_STEPS[idx];
    setActiveStepIdx(idx);
    setInitialCapital(preset.initial);
    setMonthlyContribution(preset.monthly);
    setAnnualRate(preset.rate);
    setYears(preset.years);
    setActiveTool('calculator');
  };

  // Compute compound interest
  // Formula: FV = P*(1+r/n)^(n*t) + PMT * [ ((1+r/n)^(n*t) - 1) / (r/n) ]
  const r = annualRate / 100;
  const n = 12;
  const t = years;
  const totalMonths = n * t;
  const monthlyRate = r / n;

  const fvPrincipal = initialCapital * Math.pow(1 + monthlyRate, totalMonths);
  const fvSeries = monthlyRate > 0
    ? monthlyContribution * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate)
    : monthlyContribution * totalMonths;

  const totalFutureValue = fvPrincipal + fvSeries;
  const totalInvestedCapital = initialCapital + monthlyContribution * totalMonths;
  const totalCompoundedEarnings = totalFutureValue - totalInvestedCapital;

  // Profiler allocations
  const allocationsMap: Record<string, { label: string; pct: number }[]> = {
    conservative: [
      { label: 'Prime Real Estate', pct: 30 },
      { label: 'Physical LBMA Gold', pct: 25 },
      { label: 'Sustainable Timberland', pct: 20 },
      { label: 'Global Blue-Chip Equities', pct: 15 },
      { label: 'Liquid Cash / Treasury', pct: 10 },
    ],
    balanced: [
      { label: 'Global Equities', pct: 30 },
      { label: 'Prime Real Estate', pct: 25 },
      { label: 'Natural Resources (Gold/Copper)', pct: 15 },
      { label: 'Sustainable Timberland', pct: 15 },
      { label: 'Digital Assets (BTC/ETH)', pct: 10 },
      { label: 'Licensed Cannabis Bio', pct: 5 },
    ],
    growth: [
      { label: 'High-Growth Equities (TSMC/Apple)', pct: 35 },
      { label: 'Digital Assets (BTC/SOL)', pct: 20 },
      { label: 'Prime Commercial Real Estate', pct: 15 },
      { label: 'Natural Resources & Copper', pct: 15 },
      { label: 'Licensed Cannabis', pct: 10 },
      { label: 'Sustainable Forestry', pct: 5 },
    ],
    endowment: [
      { label: 'Prime Real Estate & Infrastructure', pct: 35 },
      { label: 'Sustainable Timberland Reserves', pct: 20 },
      { label: 'Global Listed Equities', pct: 20 },
      { label: 'Physical Gold Bullion', pct: 15 },
      { label: 'Emerging Digital Assets', pct: 10 },
    ],
  };

  const currentAllocation = allocationsMap[riskProfile];

  return (
    <div className="py-12 bg-[#EEE9DF] dark:bg-[#1B2632] text-[#1B2632] dark:text-[#EEE9DF] min-h-[calc(100vh-80px)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#A35139] dark:text-[#FFB162] uppercase tracking-wider mb-1">
            <span>{tr('INSTITUTIONAL WEALTH ENGINEERING')}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
            {tr('Financial Analytics & Wealth Simulator')}
          </h1>
          <p className="text-sm text-[#2C3B4D] dark:text-[#C9C1B1] mt-1 max-w-2xl font-light">
            {tr('Model multi-decade compounding trajectories, assess uncorrelated asset allocation strategies, and stress-test portfolio risk profiles.')}
          </p>
        </div>

        {/* Interactive Wealth Progression Photo & Stage Presets */}
        <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden shadow-md grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div
            onClick={() => setRoadmapZoomed(true)}
            className="lg:col-span-4 relative h-52 lg:h-auto min-h-[200px] bg-[#141D26] overflow-hidden group cursor-pointer"
          >
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.56.49_1859d867.jpeg"
              alt="The right steps will always lead to Success — Dreams, Goal, Plan, Action, Success"
              className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/85 via-transparent to-transparent" />
            <span className="absolute top-3 right-3 p-1.5 rounded-lg bg-[#1B2632]/85 border border-[#FFB162]/40 text-[#FFB162]">
              <Maximize2 className="w-3.5 h-3.5" />
            </span>
            <div className="absolute bottom-3 left-4 right-4 text-[#EEE9DF]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#FFB162] block">
                {tr('Disciplined Capital Progression')}
              </span>
              <span className="text-sm font-display font-bold">
                {tr('Click any stage to simulate parameters')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Interactive Strategic Wealth Roadmap')}
              </h2>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                {WEALTH_STEPS[activeStepIdx].desc}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {WEALTH_STEPS.map((st, idx) => {
                const active = activeStepIdx === idx;
                return (
                  <button
                    key={st.step}
                    type="button"
                    onClick={() => applyWealthStep(idx)}
                    className={`card-interactive p-3 rounded-xl border text-left cursor-pointer ${
                      active
                        ? 'bg-gradient-to-br from-[#FFB162] to-[#D97F43] text-[#1B2632] border-[#FFB162] shadow-md'
                        : 'bg-[#EEE9DF] dark:bg-[#141D26] text-[#1B2632] dark:text-[#EEE9DF] border-[#C9C1B1]/75 dark:border-[#FFB162]/20 hover:border-[#FFB162]'
                    }`}
                  >
                    <span className="text-xs font-bold block">{st.step}</span>
                    <span className={`text-[10px] font-mono block mt-1 ${active ? 'text-[#1B2632]/85' : 'text-[#A35139] dark:text-[#FFB162]'}`}>
                      ${(st.initial / 1000).toFixed(0)}k · {st.years}y
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tool Segmented Toggle */}
        <div className="flex items-center gap-2 p-1 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 max-w-md">
          <button
            onClick={() => setActiveTool('calculator')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTool === 'calculator'
                ? 'bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632] shadow-md'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Compound Wealth Calculator')}
          </button>
          <button
            onClick={() => setActiveTool('profiler')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTool === 'profiler'
                ? 'bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632] shadow-md'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Asset Allocation Profiler')}
          </button>
        </div>

        {/* TOOL 1: COMPOUND WEALTH CALCULATOR */}
        {activeTool === 'calculator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-up">
            {/* Input Controls */}
            <div className="lg:col-span-5 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-5 shadow-sm dark:shadow-none">
              <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Trajectory Parameters')}
              </h3>

              {/* Initial Capital */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Initial Allocation')}</span>
                  <span className="font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                    ${initialCapital.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={5000}
                  max={500000}
                  step={5000}
                  value={initialCapital}
                  onChange={(e) => setInitialCapital(Number(e.target.value))}
                  className="w-full accent-[#FFB162]"
                />
              </div>

              {/* Monthly Contribution */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Monthly Additional Contribution')}</span>
                  <span className="font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                    ${monthlyContribution.toLocaleString()}/mo
                  </span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={25000}
                  step={500}
                  value={monthlyContribution}
                  onChange={(e) => setMonthlyContribution(Number(e.target.value))}
                  className="w-full accent-[#FFB162]"
                />
              </div>

              {/* Targeted Annual Rate */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Targeted Annual Yield')}</span>
                  <span className="font-tabular font-bold text-[#A35139] dark:text-[#FFB162]">
                    {annualRate.toFixed(1)}% p.a.
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={20}
                  step={0.5}
                  value={annualRate}
                  onChange={(e) => setAnnualRate(Number(e.target.value))}
                  className="w-full accent-[#FFB162]"
                />
              </div>

              {/* Horizon in Years */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[#2C3B4D] dark:text-[#C9C1B1]">{tr('Investment Horizon')}</span>
                  <span className="font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                    {years} {tr('Years')} ({years * 12} {tr('Months')})
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value))}
                  className="w-full accent-[#FFB162]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] border border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                Mathematical compounding assumes monthly reinvestment of rental dividends and capital appreciation without tax leakage.
              </div>
            </div>

            {/* Visual Output Projection */}
            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-6 shadow-sm dark:shadow-none">
              <div>
                <span className="text-xs uppercase font-mono font-semibold tracking-wider text-[#A35139] dark:text-[#FFB162]">
                  {tr('Projected Portfolio Valuation')}
                </span>
                <p className="text-3xl sm:text-4xl font-display font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF] mt-1">
                  ${totalFutureValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1">
                  At year {years} with an initial ${initialCapital.toLocaleString()} deployment and ${monthlyContribution.toLocaleString()}/mo recurring allocation.
                </p>
              </div>

              {/* Breakdown Metric Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                  <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase block">{tr('Principal Deployed')}</span>
                  <span className="text-lg font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF] block mt-1">
                    ${totalInvestedCapital.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="p-4 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                  <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase block">{tr('Compounded Growth')}</span>
                  <span className="text-lg font-bold font-tabular text-emerald-700 dark:text-emerald-400 block mt-1">
                    +${totalCompoundedEarnings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>

              {/* Progress Proportional Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  <span>{tr('Capital Injected')} ({((totalInvestedCapital / totalFutureValue) * 100).toFixed(0)}%)</span>
                  <span>{tr('Compounded Alpha')} ({((totalCompoundedEarnings / totalFutureValue) * 100).toFixed(0)}%)</span>
                </div>
                <div className="w-full h-3 rounded-full bg-[#1B2632]/15 dark:bg-[#141D26] overflow-hidden flex">
                  <div
                    className="bg-[#1B2632] dark:bg-[#475C75] h-full"
                    style={{ width: `${(totalInvestedCapital / totalFutureValue) * 100}%` }}
                  />
                  <div
                    className="bg-[#FFB162] h-full"
                    style={{ width: `${(totalCompoundedEarnings / totalFutureValue) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TOOL 2: ASSET ALLOCATION PROFILER */}
        {activeTool === 'profiler' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-fade-up">
            <div className="lg:col-span-5 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4 shadow-sm dark:shadow-none">
              <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Select Risk Tolerance Profile')}
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                Calibrated against sovereign endowment models (e.g. Yale Endowment & GIC Singapore).
              </p>

              <div className="space-y-2.5 pt-2">
                {[
                  { id: 'conservative', title: 'Capital Preservation / Conservative', desc: 'Focus on physical gold, timberland, and prime commercial real estate.' },
                  { id: 'balanced', title: 'Endowment Balanced (Recommended)', desc: 'Diversified multi-asset split targeting 9-12% net total return with low beta.' },
                  { id: 'growth', title: 'Dynamic Capital Alpha / Growth', desc: 'Higher weighting towards high-performance digital assets and semiconductor equities.' },
                  { id: 'endowment', title: 'Sovereign Wealth Multi-Generational', desc: 'High real-world asset allocation with 40+ year compounding horizons.' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setRiskProfile(item.id as any)}
                    className={`w-full p-4 rounded-xl text-left border transition-all cursor-pointer ${
                      riskProfile === item.id
                        ? 'bg-white dark:bg-[#37495F] border-[#FFB162] text-[#1B2632] dark:text-[#EEE9DF] shadow-sm'
                        : 'bg-white/60 dark:bg-[#141D26]/70 border-[#C9C1B1]/75 dark:border-[#FFB162]/15 text-[#2C3B4D] dark:text-[#C9C1B1] hover:bg-white dark:hover:bg-[#37495F]/60'
                    }`}
                  >
                    <span className="font-semibold text-xs block text-[#1B2632] dark:text-[#EEE9DF]">
                      {tr(item.title)}
                    </span>
                    <span className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] block mt-1">
                      {item.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-6 shadow-sm dark:shadow-none">
              <div className="relative h-40 rounded-xl overflow-hidden bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                <img
                  src="/assets/images/family_legacy_wealth_1796173914952.jpg"
                  alt="Kronberg Private Family Office Architecture"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/85 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 text-[#EEE9DF]">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#FFB162] block">
                    {tr('Endowment Architecture')}
                  </span>
                  <h3 className="font-display font-semibold text-base">
                    {tr('Target Asset Allocation Architecture')}
                  </h3>
                </div>
              </div>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                {tr('Optimized for minimum portfolio variance and asymmetric upside')}
              </p>

              <div className="space-y-4">
                {currentAllocation.map((item, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#1B2632] dark:text-[#EEE9DF]">{tr(item.label)}</span>
                      <span className="font-tabular font-bold text-[#A35139] dark:text-[#FFB162]">{item.pct}%</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#1B2632]/10 dark:bg-[#141D26] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#FFB162] to-[#D97F43] rounded-full"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {roadmapZoomed && (
        <div
          className="fixed inset-0 z-50 bg-[#141D26]/90 backdrop-blur-md flex items-start sm:items-center justify-center p-4 overflow-y-auto overscroll-contain"
          onClick={() => setRoadmapZoomed(false)}
        >
          <div
            className="relative max-w-2xl w-full rounded-2xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setRoadmapZoomed(false)}
              className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-[#141D26]/85 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.56.49_1859d867.jpeg"
              alt="The right steps will always lead to Success"
              className="w-full max-h-[80vh] object-contain bg-[#141D26]"
            />
          </div>
        </div>
      )}
    </div>
  );
};

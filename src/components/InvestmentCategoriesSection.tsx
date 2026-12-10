import React, { useState } from 'react';
import {
  TrendingUp,
  Building2,
  Leaf,
  Coins,
  Repeat,
  Trees,
  Gem,
  ShieldCheck,
  FileText,
  ArrowRight,
  CheckCircle2,
  Info,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { AssetOpportunity, AssetCategory } from '../types';
import { CATEGORY_IMAGE_MAP, getAssetImage } from '../services/marketData';
import { useTranslation } from '../services/i18n';

interface InvestmentCategoriesSectionProps {
  assets: AssetOpportunity[];
  onSelectAsset: (asset: AssetOpportunity) => void;
  onTradeAsset: (asset: AssetOpportunity) => void;
}

interface CategoryDetailMeta {
  id: AssetCategory;
  name: string;
  icon: React.ElementType;
  tagline: string;
  thesis: string;
  metrics: { label: string; value: string }[];
  regulatoryNotes: string;
  benefits: string[];
}

export const CATEGORY_DETAILS: Record<AssetCategory, CategoryDetailMeta> = {
  stocks: {
    id: 'stocks',
    name: 'Stocks & Equities',
    icon: TrendingUp,
    tagline: 'Global Enterprise Common & Preferred Equity Holdings',
    thesis: 'Direct custodial access to foundational global enterprises with dominant market capitalization, high operating margins, strong free cash flow generation, and durable competitive moats.',
    metrics: [
      { label: 'Target Annual Yield', value: '11.5% - 18.2% Total Return' },
      { label: 'Settlement Standard', value: 'T+1 Interbank Depository' },
      { label: 'Regulatory Oversight', value: 'SEC / FINRA / Euronext' },
      { label: 'Dividend Frequency', value: 'Quarterly Direct Ledger' },
    ],
    regulatoryNotes: 'All equity holdings are registered in segregated institutional client custodial accounts under tier-1 securities clearing regulations.',
    benefits: [
      'Direct ownership of blue-chip multinationals',
      'Fractional shares with zero payment for order flow (PFOF) markup',
      'Continuous quarterly dividend distribution credits',
      'Real-time order execution against deep institutional order books',
    ],
  },
  real_estate: {
    id: 'real_estate',
    name: 'Prime Real Estate',
    icon: Building2,
    tagline: 'Trophy Commercial Towers, Prime Residential & Logistics Hubs',
    thesis: 'High-barrier-to-entry institutional real estate portfolios located in gateway global financial capitals (London, Zurich, New York, Singapore). Designed for inflation hedging and reliable quarterly cash distributions.',
    metrics: [
      { label: 'Net Rental Yield', value: '5.1% - 7.2% Annualized' },
      { label: 'Average Lease Term', value: '11.8 Years WAULT' },
      { label: 'Valuation Auditor', value: 'Knight Frank / Wüest Partner' },
      { label: 'Occupancy Rate', value: '98.8% Weighted' },
    ],
    regulatoryNotes: 'Structures operate under regulated Real Estate Investment Trusts (REITs) and Delaware Statutory Trusts with title deeds independently verified by legal counsel.',
    benefits: [
      'Trophy assets with AAA-rated multinational and banking tenants',
      'Quarterly net rental cash flow distributions directly to cash balance',
      'Long-term capital appreciation and inflation-linked lease escalation',
      'Independent quarterly third-party surveyor appraisals',
    ],
  },
  cannabis: {
    id: 'cannabis',
    name: 'Licensed Cannabis Investments',
    icon: Leaf,
    tagline: 'Pharmaceutical Biotechnology & Regulated Medical Cultivation',
    thesis: 'Strategic capital allocation into fully licensed, government-inspected medicinal cannabis producers, pharmaceutical extraction laboratories, and clinical trial developers operating within strictly legalized jurisdictions.',
    metrics: [
      { label: 'Sector CAGR', value: '16.4% Industry Growth' },
      { label: 'Compliance Level', value: 'EU-GMP / Health Canada / State Licensed' },
      { label: 'Clinical Focus', value: 'Oncology, Epilepsy & Pain Management' },
      { label: 'Operating Status', value: '100% Fully Permitted Facilities' },
    ],
    regulatoryNotes: 'Compliance notice: All cannabis investments strictly adhere to the Cole Memorandum principles, state regulatory boards, and European Medicines Agency (EMA) certifications. Never invested in illicit or non-permitted markets.',
    benefits: [
      'Exposure to high-growth global pharmaceutical healthcare applications',
      'State-of-the-art sterile cleanroom hydroponic facilities with proprietary genetics',
      'Regulated supply agreements with European hospital systems and pharmacies',
      'Strong institutional governance and strict regulatory audits',
    ],
  },
  crypto: {
    id: 'crypto',
    name: 'Cryptocurrency & Digital Assets',
    icon: Coins,
    tagline: 'FIPS 140-2 Level 3 Cold-Storage Cryptographic Reserve',
    thesis: 'Next-generation sovereign digital monetary stores of value and high-throughput settlement rails. Backed by institutional-grade multi-signature offline vault custody, eliminating counterparty exchange risk.',
    metrics: [
      { label: 'Custody Standard', value: '100% Offline Air-Gapped HSM' },
      { label: 'Audit Standard', value: 'Real-Time Merkle Proof of Reserves' },
      { label: 'Staking Yield', value: '3.8% - 6.9% Native PoS' },
      { label: 'Liquidity Depth', value: 'Tier-1 OTC Algorithmic Execution' },
    ],
    regulatoryNotes: 'Digital assets are held in segregated trust structures compliant with US SEC Spot ETF custodian standards and Swiss FINMA banking regulations.',
    benefits: [
      'Complete air-gapped cryptographic cold storage protection',
      'Real-time automated staking yield rewards on supported networks',
      'Institutional OTC execution with tight interbank spreads',
      'Daily independent cryptographic reserve verification',
    ],
  },
  forex: {
    id: 'forex',
    name: 'Foreign Exchange (Forex)',
    icon: Repeat,
    tagline: 'Sovereign Currency Liquidity & Macro Policy Trading',
    thesis: 'Deep institutional access to the $6.6 trillion per day global foreign exchange interbank network. Capitalize on central bank interest rate differentials, macroeconomic cycles, and sovereign fiscal divergence.',
    metrics: [
      { label: 'Average Pip Spread', value: '0.1 - 0.3 Pips (Raw Interbank)' },
      { label: 'Execution Speed', value: '<8 Milliseconds Fiber Cross-Connect' },
      { label: 'Settlement System', value: 'CLS Bank Sovereign Clearing' },
      { label: 'Currency Universe', value: 'Major, Minor & Commodity Pairs' },
    ],
    regulatoryNotes: 'Trades are routed directly through tier-1 interbank liquidity providers with strict negative balance protection and leverage caps in full compliance with FCA and CySEC standards.',
    benefits: [
      'Raw institutional spreads with zero dealing desk manipulation',
      'Interest rate differential carry trade yield accrual',
      'Instant continuous liquidity during all global banking hours',
      'Automated stop-loss, take-profit, and risk management tools',
    ],
  },
  timber: {
    id: 'timber',
    name: 'Sustainable Timber Investments',
    icon: Trees,
    tagline: 'FSC-Certified Commercial Forestry & Carbon Offset Yields',
    thesis: 'An extraordinary inflation-hedging asset combining biological tree growth, steady lumber demand, and verified voluntary/compliance carbon sequestration credits. Timberland values have historically outpaced inflation with exceptionally low equity market correlation.',
    metrics: [
      { label: 'Combined Yield', value: '6.8% - 8.4% (Timber + Carbon)' },
      { label: 'ESG Standard', value: 'Article 9 Dark Green Taxonomy' },
      { label: 'Certification', value: 'FSC / PEFC Gold Standard' },
      { label: 'Carbon Storage', value: '420,000+ tCO2e/yr Monitored' },
    ],
    regulatoryNotes: 'Managed forests comply strictly with the Forest Stewardship Council (FSC) and national forestry services in the US, Sweden, Finland, and New Zealand.',
    benefits: [
      'Dual revenue stream: commercial timber harvest + registered carbon credits',
      'Biological growth compounds independent of macroeconomic cycles',
      'Premier ESG Article 9 institutional classification for sovereign wealth funds',
      'Direct land ownership underlying long-term trust deeds',
    ],
  },
  commodities: {
    id: 'commodities',
    name: 'Natural Resources & Commodities',
    icon: Gem,
    tagline: 'Physical LBMA Gold, Silver Reserves, Copper & Energy Blend',
    thesis: 'Tangible physical commodities that form the backbone of the global industrial economy and monetary architecture. From allocated Swiss gold bullion to critical electrification metals (copper) and energy benchmarks (Brent crude).',
    metrics: [
      { label: 'Gold Purity', value: '999.9 Fine LBMA Good Delivery' },
      { label: 'Vault Locations', value: 'Zurich Freezone & London Vaults' },
      { label: 'Physical Delivery', value: 'Available from 100g Bar Standard' },
      { label: 'Underwriting', value: '100% Insured by Lloyd\'s of London' },
    ],
    regulatoryNotes: 'Gold and silver bars are individually numbered and recorded in the client’s name in accredited bonded freeports without third-party encumbrances.',
    benefits: [
      'Fully allocated, non-fungible physical ownership with individual bar numbers',
      'Electrification metals super-cycle exposure (Grade A copper cathodes)',
      'Unsurpassed sovereign inflation hedge and geopolitical risk hedge',
      'Third-party biometric vault inspections and assay certificates',
    ],
  },
};

export const InvestmentCategoriesSection: React.FC<InvestmentCategoriesSectionProps> = ({
  assets,
  onSelectAsset,
  onTradeAsset,
}) => {
  const { t, tr } = useTranslation();
  const [activeCategory, setActiveCategory] = useState<AssetCategory>('stocks');
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const categoryKeys = Object.keys(CATEGORY_DETAILS) as AssetCategory[];
  const activeMeta = CATEGORY_DETAILS[activeCategory];
  const categoryAssets = assets.filter((a) => a.category === activeCategory);
  const activeImage = CATEGORY_IMAGE_MAP[activeCategory];

  const cycleCategory = (dir: -1 | 1) => {
    const idx = categoryKeys.indexOf(activeCategory);
    const nextIdx = (idx + dir + categoryKeys.length) % categoryKeys.length;
    setActiveCategory(categoryKeys[nextIdx]);
  };

  return (
    <section className="py-20 bg-[#EEE9DF] dark:bg-[#1B2632] text-[#1B2632] dark:text-[#EEE9DF] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold tracking-widest text-[#A35139] dark:text-[#FFB162] uppercase font-sans">
            <span>{tr('Specialized Asset Classes')}</span>
            <span aria-hidden="true">·</span>
            <span>{tr('Uncorrelated Portfolio Architecture')}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF] tracking-tight">
            {t.categories.title}
          </h2>
          <p className="text-sm sm:text-base text-[#2C3B4D] dark:text-[#C9C1B1] font-light">
            {t.categories.subtitle}
          </p>
        </div>

        {/* 7 Interactive Photographic Category Selector Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {categoryKeys.map((catKey) => {
            const meta = CATEGORY_DETAILS[catKey];
            const Icon = meta.icon;
            const isActive = activeCategory === catKey;
            const thumb = CATEGORY_IMAGE_MAP[catKey];

            return (
              <button
                key={catKey}
                onClick={() => setActiveCategory(catKey)}
                className={`card-interactive group rounded-2xl overflow-hidden border cursor-pointer text-left flex flex-col ${
                  isActive
                    ? 'border-[#FFB162] ring-2 ring-[#FFB162]/40 bg-[#FAF7F2] dark:bg-[#2C3B4D] shadow-lg'
                    : 'border-[#C9C1B1]/75 dark:border-[#FFB162]/20 bg-[#FAF7F2]/80 dark:bg-[#141D26] hover:border-[#FFB162]/60'
                }`}
              >
                <div className="relative h-16 w-full overflow-hidden bg-[#141D26]">
                  <img
                    src={thumb}
                    alt={meta.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    referrerPolicy="no-referrer"
                  />
                  <div className={`absolute inset-0 transition-opacity ${isActive ? 'bg-[#1B2632]/15' : 'bg-[#141D26]/45 group-hover:bg-[#141D26]/20'}`} />
                  <span className={`absolute top-1.5 right-1.5 p-1 rounded-md ${isActive ? 'bg-[#FFB162] text-[#1B2632]' : 'bg-[#1B2632]/80 text-[#FFB162]'}`}>
                    <Icon className="w-3 h-3" />
                  </span>
                </div>
                <div className="p-2.5">
                  <span className={`text-[11px] font-semibold tracking-tight line-clamp-1 block ${
                    isActive ? 'text-[#A35139] dark:text-[#FFB162]' : 'text-[#1B2632] dark:text-[#EEE9DF]'
                  }`}>
                    {t.categories[catKey] || meta.name}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Category Marquee Showcase */}
        <div key={activeCategory} className="animate-fade-up rounded-3xl border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 bg-[#FAF7F2] dark:bg-[#2C3B4D] overflow-hidden shadow-xl dark:shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Interactive Visual Column with Lightbox Trigger */}
            <div
              className="lg:col-span-5 relative min-h-[300px] lg:min-h-[460px] bg-[#1B2632] overflow-hidden group cursor-pointer"
              onClick={() => setLightboxOpen(true)}
            >
              <img
                src={activeImage}
                alt={activeMeta.name}
                className="w-full h-full object-cover animate-kenburns"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#141D26] via-transparent to-transparent opacity-90" />
              <div className="absolute top-4 right-4 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    cycleCategory(-1);
                  }}
                  className="p-2 rounded-lg bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
                  title="Previous Sector"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    cycleCategory(1);
                  }}
                  className="p-2 rounded-lg bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
                  title="Next Sector"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxOpen(true);
                  }}
                  className="p-2 rounded-lg bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/45 text-[#FFB162] cursor-pointer"
                  title="Inspect Full Photo"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
              <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-[#1B2632]/85 backdrop-blur-md border border-[#FFB162]/30">
                <span className="text-[10px] text-[#C9C1B1] uppercase tracking-wider block">
                  {tr('Category Oversight')} · {tr('Click photo to expand')}
                </span>
                <p className="text-sm font-semibold text-[#EEE9DF] mt-0.5">
                  {activeMeta.tagline}
                </p>
              </div>
            </div>

            {/* Content & Rationale Column */}
            <div className="lg:col-span-7 p-6 lg:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                  <activeMeta.icon className="w-4 h-4" />
                  <span className="uppercase tracking-widest">{t.categories[activeCategory] || activeMeta.name}</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                  {activeMeta.tagline}
                </h3>

                <p className="text-sm text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                  {activeMeta.thesis}
                </p>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {activeMeta.metrics.map((m, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                      <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">{tr(m.label)}</span>
                      <span className="text-xs font-semibold font-tabular text-[#1B2632] dark:text-[#EEE9DF] block mt-1">
                        {m.value}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Benefits List */}
                <div className="space-y-2 pt-2">
                  {activeMeta.benefits.map((b, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-[#1B2632] dark:text-slate-100">
                      <CheckCircle2 className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] shrink-0" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>

                {/* Regulatory Framework Notice */}
                <div className="p-3.5 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 flex items-start gap-2.5 text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  <ShieldCheck className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] shrink-0 mt-0.5" />
                  <p className="leading-snug">{activeMeta.regulatoryNotes}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Opportunities Listed Under this Category */}
        <div className="space-y-6 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
            <h4 className="text-lg sm:text-xl font-display font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
              {tr('Available Subscriptions')}
            </h4>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-mono">
              {categoryAssets.length} {tr('Prime Offerings Listed')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categoryAssets.map((asset) => {
              const cardImg = getAssetImage(asset);
              return (
                <div
                  key={asset.id}
                  className="card-interactive rounded-2xl overflow-hidden bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 hover:border-[#FFB162] shadow-sm dark:shadow-none flex flex-col justify-between group"
                >
                  <div>
                    {/* Interactive Asset Sector Photo Header */}
                    <div
                      className="relative h-40 overflow-hidden bg-[#141D26] cursor-pointer"
                      onClick={() => onSelectAsset(asset)}
                    >
                      <img
                        src={cardImg}
                        alt={asset.name}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/90 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold font-mono text-[#FFB162] px-2.5 py-1 rounded bg-[#1B2632]/90 border border-[#FFB162]/35">
                          {asset.symbol}
                        </span>
                        <span className="text-[11px] font-mono text-[#EEE9DF] bg-[#1B2632]/80 px-2 py-0.5 rounded">
                          {tr('Min:')} ${asset.minInvestment.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 pb-0">
                      <h5 className="font-display font-bold text-lg text-[#1B2632] dark:text-[#EEE9DF] group-hover:text-[#A35139] dark:group-hover:text-[#FFB162] transition-colors">
                        {asset.name}
                      </h5>

                      <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] line-clamp-2 mt-2 leading-relaxed">
                        {asset.description}
                      </p>

                      {/* Specifications rows */}
                      <div className="mt-4 pt-3 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 space-y-1.5 text-xs">
                        {Object.entries(asset.specifications)
                          .slice(0, 3)
                          .map(([key, val]) => (
                            <div key={key} className="flex justify-between text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                              <span>{key}:</span>
                              <span className="text-[#1B2632] dark:text-[#EEE9DF] font-medium font-tabular">{val}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 pt-5 mt-5 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-lg font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                        ${asset.price.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                      <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                        {asset.historicalYield || tr('Current Net Asset Value')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onSelectAsset(asset)}
                        className="px-3 py-2 text-xs font-medium rounded-lg text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
                      >
                        {t.categories.viewAsset}
                      </button>
                      <button
                        onClick={() => onTradeAsset(asset)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-sm cursor-pointer"
                      >
                        {t.categories.investNow}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Sector Photo Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#141D26]/90 backdrop-blur-md flex items-start sm:items-center justify-center p-4 overflow-y-auto overscroll-contain"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-[#141D26]/80 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={activeImage}
              alt={activeMeta.name}
              className="w-full max-h-[72vh] object-contain bg-[#141D26]"
            />
            <div className="p-4 border-t border-[#FFB162]/20 flex items-center justify-between gap-4 text-[#EEE9DF]">
              <div>
                <span className="text-[11px] font-mono text-[#FFB162] uppercase">{activeMeta.name}</span>
                <h4 className="font-display font-bold text-base">{activeMeta.tagline}</h4>
                <p className="text-xs text-[#C9C1B1] mt-0.5 line-clamp-2">{activeMeta.thesis}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => cycleCategory(-1)}
                  className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => cycleCategory(1)}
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
};

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Search,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { AssetOpportunity, AssetCategory } from '../types';
import { fetchLiveCryptoPrices, getAssetImage, CATEGORY_IMAGE_MAP } from '../services/marketData';
import { useTranslation } from '../services/i18n';

interface MarketOverviewProps {
  assets: AssetOpportunity[];
  onSelectAsset: (asset: AssetOpportunity) => void;
  onTradeAsset: (asset: AssetOpportunity) => void;
}

export const MarketOverview: React.FC<MarketOverviewProps> = ({
  assets,
  onSelectAsset,
  onTradeAsset,
}) => {
  const { t, tr } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [livePrices, setLivePrices] = useState<Record<string, { price: number; change24h: number }> | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchLiveCryptoPrices().then((res) => {
      if (mounted && res) {
        setLivePrices(res);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const categoriesList: { id: string; label: string }[] = [
    { id: 'all', label: t.categories.title },
    { id: 'stocks', label: t.categories.stocks },
    { id: 'real_estate', label: t.categories.real_estate },
    { id: 'cannabis', label: t.categories.cannabis },
    { id: 'crypto', label: t.categories.crypto },
    { id: 'forex', label: t.categories.forex },
    { id: 'timber', label: t.categories.timber },
    { id: 'commodities', label: t.categories.commodities },
  ];

  const filteredAssets = assets.filter((asset) => {
    const matchesCat = selectedCategory === 'all' || asset.category === selectedCategory;
    const matchesSearch =
      asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <section className="py-16 bg-[#EEE9DF] dark:bg-[#1B2632] border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-[#A35139] dark:text-[#FFB162] uppercase font-sans">
              <span>{tr('Verified Market Indications')}</span>
              <span aria-hidden="true">·</span>
              <span>{tr('7 Global Asset Classes')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF] tracking-tight mt-2">
              {tr('Cross-Market Indices & Yield Trajectories')}
            </h2>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 dark:text-[#C9C1B1]/80 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t.nav.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] placeholder-[#2C3B4D]/55 dark:placeholder-[#C9C1B1]/60 focus:outline-none focus:border-[#FFB162]"
            />
          </div>
        </div>

        {/* Institutional Execution Desk Visual Strip */}
        <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden shadow-md grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-4 relative h-52 lg:h-auto min-h-[200px] bg-[#141D26] overflow-hidden group">
            <img
              src={
                selectedCategory !== 'all' && CATEGORY_IMAGE_MAP[selectedCategory as AssetCategory]
                  ? CATEGORY_IMAGE_MAP[selectedCategory as AssetCategory]
                  : '/assets/aistudio/WhatsApp_Image_2026-11-27_at_17.45.01_7cb92b42.jpeg'
              }
              alt="Kronberg Capital Group Multi-Monitor Execution Desk"
              className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/90 via-[#1B2632]/20 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 text-[#EEE9DF]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#FFB162] block">
                {selectedCategory === 'all' ? tr('Institutional Trading Terminal') : selectedCategory.replace('_', ' ')}
              </span>
              <span className="text-sm font-display font-bold">
                {tr('Direct Multi-Asset Desk Coverage')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <h3 className="font-display font-bold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Explore Live Quotations & Tangible Asset Offerings')}
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                {tr('Select any sector desk below to switch the desk preview and filter offerings across global equities, prime real estate, timberland, licensed medical cannabis, precious metals, digital custody, and sovereign FX.')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: tr('All Desks') },
                { id: 'stocks', label: tr('Equities Desk') },
                { id: 'real_estate', label: tr('Prime Real Estate') },
                { id: 'timber', label: tr('Timber & Forestry') },
                { id: 'cannabis', label: tr('Medical Cultivation') },
                { id: 'commodities', label: tr('Gold & Commodities') },
                { id: 'crypto', label: tr('Digital Custody') },
                { id: 'forex', label: tr('Zurich FX') },
              ].map((quick) => (
                <button
                  key={quick.id}
                  type="button"
                  onClick={() => setSelectedCategory(quick.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                    selectedCategory === quick.id
                      ? 'bg-[#FFB162] text-[#1B2632] border-[#FFB162] font-semibold'
                      : 'bg-[#EEE9DF] dark:bg-[#141D26] text-[#1B2632] dark:text-[#EEE9DF] border-[#C9C1B1] dark:border-[#FFB162]/25 hover:border-[#FFB162]'
                  }`}
                >
                  {quick.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filter Segmented Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categoriesList.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632] font-semibold shadow-md shadow-[#FFB162]/20'
                  : 'bg-[#FAF7F2] dark:bg-[#2C3B4D]/70 text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1]/60 dark:border-[#FFB162]/15'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Assets Cards Grid */}
        <div key={selectedCategory} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-up">
          {filteredAssets.map((asset) => {
            // Apply live crypto price if available
            const isLiveCrypto = asset.category === 'crypto' && livePrices && livePrices[asset.symbol];
            const displayPrice = isLiveCrypto ? livePrices[asset.symbol].price : asset.price;
            const displayChange = isLiveCrypto
              ? livePrices[asset.symbol].change24h
              : asset.change24hPercent;
            const isPositive = displayChange >= 0;

            // Generate simple SVG sparkline from historical data
            const prices = asset.historicalData.map((d) => d.price);
            const minP = Math.min(...prices);
            const maxP = Math.max(...prices);
            const range = maxP - minP || 1;
            const points = prices
              .map((p, idx) => {
                const x = (idx / (prices.length - 1)) * 120;
                const y = 35 - ((p - minP) / range) * 30;
                return `${x},${y}`;
              })
              .join(' ');

            const assetPhoto = getAssetImage(asset);

            return (
              <div
                key={asset.id}
                className="card-interactive rounded-2xl overflow-hidden bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#FAF7F2] dark:hover:bg-[#37495F]/90 border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 hover:border-[#FFB162] shadow-sm dark:shadow-none flex flex-col justify-between group"
              >
                <div>
                  {/* Interactive Sector Photo Header */}
                  <div
                    className="relative h-36 overflow-hidden bg-[#141D26] cursor-pointer"
                    onClick={() => onSelectAsset(asset)}
                  >
                    <img
                      src={assetPhoto}
                      alt={asset.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/90 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#FFB162] bg-[#1B2632]/90 px-2.5 py-1 rounded-md border border-[#FFB162]/35">
                          {asset.symbol}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider text-[#EEE9DF] bg-[#1B2632]/75 px-2 py-0.5 rounded font-medium">
                          {asset.category.replace('_', ' ')}
                        </span>
                      </div>
                      {asset.isLiveApi && (
                        <span className="text-[10px] text-emerald-300 font-mono flex items-center gap-1 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          {tr('Verified API')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-6 pb-0">
                    {/* Asset Name */}
                    <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF] group-hover:text-[#A35139] dark:group-hover:text-[#FFB162] transition-colors leading-snug line-clamp-1">
                      {asset.name}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] line-clamp-2 mt-2 leading-relaxed">
                      {asset.description}
                    </p>
                  </div>
                </div>

                {/* Price, Metric & Sparkline */}
                <div className="p-6 pt-5 mt-5 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                  <div className="flex items-baseline justify-between mb-2">
                    <div>
                      <span className="text-xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                        ${displayPrice.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: displayPrice < 10 ? 4 : 2,
                        })}
                      </span>
                      <div
                        className={`text-xs font-tabular font-medium flex items-center gap-1 mt-0.5 ${
                          isPositive ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {isPositive ? (
                          <TrendingUp className="w-3.5 h-3.5" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {isPositive ? '+' : ''}
                          {displayChange.toFixed(2)}%
                        </span>
                        <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 ml-1">24h</span>
                      </div>
                    </div>

                    {/* Sparkline chart */}
                    <div className="w-28 h-9">
                      <svg viewBox="0 0 120 40" className="w-full h-full overflow-visible">
                        <polyline
                          fill="none"
                          stroke={isPositive ? '#10B981' : '#F43F5E'}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={points}
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Target Yield / Info */}
                  <div className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 flex items-center justify-between pt-2">
                    <span>{tr('Min:')} ${asset.minInvestment.toLocaleString()}</span>
                    <span className="text-[#A35139] dark:text-[#FFB162] font-semibold">
                      {asset.historicalYield || asset.riskLevel}
                    </span>
                  </div>

                  {/* Action buttons */}
                  <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                    <button
                      onClick={() => onSelectAsset(asset)}
                      className="px-3 py-2 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/25 flex items-center justify-center gap-1 transition-all cursor-pointer"
                    >
                      <span>{t.categories.viewAsset}</span>
                      <ExternalLink className="w-3 h-3 text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80" />
                    </button>
                    <button
                      onClick={() => onTradeAsset(asset)}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-sm transition-all flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>{t.categories.investNow}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import {
  Radio,
  RefreshCw,
  Search,
  Filter,
  BarChart3,
  TrendingUp,
  TrendingDown,
  ExternalLink,
  ChevronRight,
  Clock,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Activity,
  Globe,
  SlidersHorizontal,
} from 'lucide-react';
import {
  NewsArticle,
  AssetCategory,
  RecommendedNewsSource,
  ArticleSentiment,
  AssetOpportunity,
} from '../types';
import {
  realtimeNews,
  RECOMMENDED_SOURCES,
} from '../services/newsService';
import { NewsArticleModal } from './NewsArticleModal';
import { useTranslation } from '../services/i18n';
import { CATEGORY_IMAGE_MAP, getNewsArticleImage } from '../services/marketData';

interface NewsTerminalProps {
  onTradeAsset?: (symbol: string) => void;
  onSelectCategory?: (category: AssetCategory) => void;
}

export const NewsTerminal: React.FC<NewsTerminalProps> = ({
  onTradeAsset,
  onSelectCategory,
}) => {
  const { t, tr } = useTranslation();
  const [articles, setArticles] = useState<NewsArticle[]>(() => realtimeNews.getArticles());
  const [lastSync, setLastSync] = useState<string>(() => realtimeNews.getLastSync());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [selectedSentiment, setSelectedSentiment] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'wire'>('grid');

  useEffect(() => {
    const unsubscribe = realtimeNews.subscribe((updated) => {
      setArticles(updated);
      setLastSync(realtimeNews.getLastSync());
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    await realtimeNews.fetchLiveSourceUpdates();
    setTimeout(() => {
      setIsSyncing(false);
      setLastSync(realtimeNews.getLastSync());
    }, 600);
  };

  // Categories config
  const categoriesList: { id: string; label: string; catKey?: AssetCategory }[] = [
    { id: 'all', label: tr('All Sectors') },
    { id: 'stocks', label: t.categories.stocks, catKey: 'stocks' },
    { id: 'real_estate', label: t.categories.real_estate, catKey: 'real_estate' },
    { id: 'cannabis', label: t.categories.cannabis, catKey: 'cannabis' },
    { id: 'crypto', label: t.categories.crypto, catKey: 'crypto' },
    { id: 'forex', label: t.categories.forex, catKey: 'forex' },
    { id: 'timber', label: t.categories.timber, catKey: 'timber' },
    { id: 'commodities', label: t.categories.commodities, catKey: 'commodities' },
  ];

  // Sources list grouped
  const sourcesList = useMemo(() => {
    return Object.values(RECOMMENDED_SOURCES);
  }, []);

  // Filtered news
  const filteredArticles = useMemo(() => {
    return articles.filter((art) => {
      const matchCat = selectedCategory === 'all' || art.category === selectedCategory;
      const matchSource = selectedSource === 'all' || art.source === selectedSource;
      const matchSentiment =
        selectedSentiment === 'all' || art.sentiment.toLowerCase() === selectedSentiment.toLowerCase();
      const matchSearch =
        !searchQuery ||
        art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        art.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        art.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
        art.relatedSymbols.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchSource && matchSentiment && matchSearch;
    });
  }, [articles, selectedCategory, selectedSource, selectedSentiment, searchQuery]);

  // Overall sentiment calculation
  const sentimentStats = useMemo(() => {
    const total = articles.length || 1;
    const bullish = articles.filter((a) => a.sentiment === 'Bullish').length;
    const neutral = articles.filter((a) => a.sentiment === 'Neutral').length;
    const bearish = articles.filter((a) => a.sentiment === 'Bearish').length;
    return {
      bullishPct: Math.round((bullish / total) * 100),
      neutralPct: Math.round((neutral / total) * 100),
      bearishPct: Math.round((bearish / total) * 100),
      bullishCount: bullish,
      neutralCount: neutral,
      bearishCount: bearish,
    };
  }, [articles]);

  const categorySentiment = useMemo(() => {
    return realtimeNews.getCategorySentimentSummary();
  }, [articles]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Section: Institutional Terminal Header */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#E5DFD3] dark:bg-gradient-to-br dark:from-[#2C3B4D] dark:via-[#1B2632] dark:to-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 shadow-xl dark:shadow-2xl relative overflow-hidden">
        {/* Subtle decorative grid overlay */}
        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#FFB162_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                {tr('Real-Time News Terminal')}
              </span>
              <span className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] font-mono hidden sm:inline">
                {tr('14 Official Financial & Industry Sources Connected')}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight gold-gradient-text">
              {tr('Institutional Market Intelligence & News')}
            </h1>

            <p className="text-xs sm:text-sm text-[#2C3B4D] dark:text-[#C9C1B1] max-w-3xl leading-relaxed">
              {tr(
                'Live continuous surveillance across 7 asset categories directly integrated with official industry authorities: MJBizDaily, Ganjapreneur, CoinDesk, Cointelegraph, Timberbiz, Forest Trends, London Stock Exchange, Reuters Markets, ForexLive, DailyFX, Property Week, EGi, MINING.com, and OilPrice.com.'
              )}
            </p>
          </div>

          {/* Sync & Timestamp Controls + Newsroom Preview */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
            <div
              onClick={() => filteredArticles[0] && setSelectedArticle(filteredArticles[0])}
              className="hidden xl:block w-44 h-24 rounded-xl overflow-hidden border border-[#C9C1B1] dark:border-[#FFB162]/35 shadow-md cursor-pointer group relative bg-[#141D26]"
              title="Open Top Briefing"
            >
              <img
                src={
                  selectedCategory !== 'all' && CATEGORY_IMAGE_MAP[selectedCategory as AssetCategory]
                    ? CATEGORY_IMAGE_MAP[selectedCategory as AssetCategory]
                    : '/src/assets/images/news_intelligence_briefing_1796173915604.jpg'
                }
                alt="Kronberg Institutional Market Intelligence Briefing"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/85 via-transparent to-transparent" />
              <span className="absolute bottom-1.5 left-2.5 text-[10px] font-mono text-[#FFB162]">
                {tr('Briefing Desk')}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="text-left sm:text-right">
                <span className="text-[10px] uppercase font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                  {tr('Last Feed Refresh')}
                </span>
                <span className="text-xs font-mono text-[#1B2632] dark:text-[#EEE9DF] font-semibold">
                  {new Date(lastSync).toLocaleTimeString()}
                </span>
              </div>

              <button
                onClick={handleManualSync}
                disabled={isSyncing}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-[#FFB162]/20 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? tr('Synchronizing...') : tr('Sync Feeds')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Breaking News Ticker Ribbon */}
        <div className="mt-6 pt-5 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 flex items-center gap-3 overflow-hidden">
          <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#FFB162]/15 border border-[#FFB162]/35 text-[11px] font-mono font-bold text-[#A35139] dark:text-[#FFB162] uppercase whitespace-nowrap">
            <Activity className="w-3.5 h-3.5 animate-pulse text-[#A35139] dark:text-[#FFB162]" />
            <span>{tr('Flash Wire')}</span>
          </div>

          <div className="flex-1 overflow-x-auto no-scrollbar whitespace-nowrap text-xs text-[#2C3B4D] dark:text-[#C9C1B1] flex items-center gap-6 py-0.5">
            {articles.slice(0, 6).map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedArticle(item)}
                className="inline-flex items-center gap-2 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] transition-colors cursor-pointer text-left"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: RECOMMENDED_SOURCES[item.source]?.badgeColor || '#FFB162' }}
                />
                <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{item.source}:</span>
                <span className="truncate max-w-[280px] sm:max-w-[420px]">{item.title}</span>
                {item.metrics && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.2 rounded ${
                      item.metrics.isPositive
                        ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60'
                        : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60'
                    }`}
                  >
                    {item.metrics.value} ({item.metrics.change})
                  </span>
                )}
                <span className="text-[#FFB162]/50">·</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Barometer: Macro Market Sentiment & Source Coverage Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sentiment Distribution Barometer (5 cols) */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#1B2632] dark:text-[#EEE9DF] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
              {tr('Macro Market Sentiment Barometer')}
            </h3>
            <span className="text-[11px] font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
              {articles.length} {tr('Active Feeds')}
            </span>
          </div>

          {/* Segmented Sentiment Bar */}
          <div className="space-y-2">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
              <div
                style={{ width: `${sentimentStats.bullishPct}%` }}
                className="bg-emerald-500 transition-all duration-500"
                title={`Bullish: ${sentimentStats.bullishPct}%`}
              />
              <div
                style={{ width: `${sentimentStats.neutralPct}%` }}
                className="bg-amber-500 transition-all duration-500"
                title={`Neutral: ${sentimentStats.neutralPct}%`}
              />
              <div
                style={{ width: `${sentimentStats.bearishPct}%` }}
                className="bg-rose-500 transition-all duration-500"
                title={`Bearish: ${sentimentStats.bearishPct}%`}
              />
            </div>

            <div className="flex items-center justify-between text-xs font-mono">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {tr('Bullish')} {sentimentStats.bullishPct}% ({sentimentStats.bullishCount})
              </span>
              <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {tr('Neutral')} {sentimentStats.neutralPct}% ({sentimentStats.neutralCount})
              </span>
              <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {tr('Bearish')} {sentimentStats.bearishPct}% ({sentimentStats.bearishCount})
              </span>
            </div>
          </div>

          {/* Sector Momentum Table */}
          <div className="pt-2 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 space-y-2 text-xs">
            <span className="text-[10px] uppercase font-mono tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
              {tr('Sector Sentiment Momentum (Aggregated)')}
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              {(['stocks', 'real_estate', 'cannabis', 'crypto', 'forex', 'timber', 'commodities'] as AssetCategory[]).map(
                (cat) => {
                  const s = categorySentiment[cat] || { avgScore: 0, bullish: 0 };
                  const isPos = s.avgScore >= 0.2;
                  return (
                    <div
                      key={cat}
                      className="p-2 rounded-lg bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/15 flex items-center justify-between"
                    >
                      <span className="text-[#2C3B4D] dark:text-[#C9C1B1] capitalize truncate">{cat.replace('_', ' ')}</span>
                      <span
                        className={`font-semibold ${
                          isPos
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : s.avgScore < -0.1
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {isPos ? '+' : ''}
                        {Math.round(s.avgScore * 100)}%
                      </span>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* 14 Official Sources Coverage Grid (7 cols) */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4 shadow-sm dark:shadow-none">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#1B2632] dark:text-[#EEE9DF] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
              {tr('Recommended News Sources (14 Authorities)')}
            </h3>
            {selectedSource !== 'all' && (
              <button
                onClick={() => setSelectedSource('all')}
                className="text-[11px] text-[#A35139] dark:text-[#FFB162] hover:underline cursor-pointer font-mono"
              >
                {tr('Clear Source Filter')}
              </button>
            )}
          </div>

          <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
            {tr('Click any official source below to isolate dispatches, market indicators and verified charts:')}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {sourcesList.map((src) => {
              const isSelected = selectedSource === src.name;
              const count = articles.filter((a) => a.source === src.name).length;
              return (
                <button
                  key={src.name}
                  onClick={() => setSelectedSource(isSelected ? 'all' : src.name)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'border-[#FFB162] bg-[#FFB162]/12 dark:bg-[#37495F] shadow-md'
                      : 'border-[#C9C1B1]/75 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-[#141D26]/70 hover:border-[#FFB162] hover:bg-white dark:hover:bg-[#37495F]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: src.badgeColor }}
                    />
                    <span className="text-[10px] font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                      {count} {tr('dispatches')}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] block leading-tight truncate">
                    {src.name}
                  </span>
                  <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block font-mono truncate">
                    {src.domain}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Filter & Search Control Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4 shadow-sm dark:shadow-none">
        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categoriesList.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632] font-bold shadow-md'
                  : 'bg-[#E5DFD3] dark:bg-[#141D26] text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Second Row: Search, Sentiment, View Mode */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={tr('Filter by headline, source, ticker (e.g. BRENT, BTC, Gold)...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] placeholder-[#2C3B4D]/55 dark:placeholder-[#C9C1B1]/60 focus:outline-none focus:border-[#FFB162]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Sentiment Filter */}
            <div className="flex items-center gap-1 bg-[#E5DFD3] dark:bg-[#141D26] p-1 rounded-xl border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 text-xs font-mono">
              <button
                onClick={() => setSelectedSentiment('all')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedSentiment === 'all'
                    ? 'bg-[#FFB162] text-[#1B2632] font-bold'
                    : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                }`}
              >
                {tr('All')}
              </button>
              <button
                onClick={() => setSelectedSentiment('bullish')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedSentiment === 'bullish'
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                }`}
              >
                {tr('Bullish')}
              </button>
              <button
                onClick={() => setSelectedSentiment('neutral')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedSentiment === 'neutral'
                    ? 'bg-amber-600 text-white font-bold'
                    : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                }`}
              >
                {tr('Neutral')}
              </button>
              <button
                onClick={() => setSelectedSentiment('bearish')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedSentiment === 'bearish'
                    ? 'bg-rose-600 text-white font-bold'
                    : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                }`}
              >
                {tr('Bearish')}
              </button>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-[#E5DFD3] dark:bg-[#141D26] p-1 rounded-xl border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 text-xs">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-[#FFB162] text-[#1B2632] font-bold'
                    : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                }`}
              >
                {tr('Cards & Charts')}
              </button>
              <button
                onClick={() => setViewMode('wire')}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'wire'
                    ? 'bg-[#FFB162] text-[#1B2632] font-bold'
                    : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                }`}
              >
                {tr('Terminal Wire')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-mono px-1">
        <span>
          {tr('Showing')} {filteredArticles.length} {tr('dispatches across')} {selectedSource === 'all' ? tr('all 14 sources') : selectedSource}
        </span>
        {(selectedCategory !== 'all' || selectedSource !== 'all' || selectedSentiment !== 'all' || searchQuery) && (
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSource('all');
              setSelectedSentiment('all');
              setSearchQuery('');
            }}
            className="text-[#A35139] dark:text-[#FFB162] hover:underline cursor-pointer"
          >
            {tr('Reset all filters')}
          </button>
        )}
      </div>

      {/* VIEW MODE 1: GRID WITH INTERACTIVE CHART PREVIEWS */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-up">
          {filteredArticles.map((article, idx) => {
            const srcMeta = RECOMMENDED_SOURCES[article.source];
            const hasChart = !!article.chartData && article.chartData.points.length > 0;
            const points = article.chartData?.points || [];

            // Mini sparkline generation
            let miniSparkline = '';
            if (hasChart && points.length > 1) {
              const vals = points.map((p) => p.value);
              const minP = Math.min(...vals);
              const maxP = Math.max(...vals);
              const range = maxP - minP || 1;
              const w = 180;
              const h = 48;
              miniSparkline = points
                .map((p, idx) => {
                  const x = (idx / (points.length - 1)) * w;
                  const y = h - 6 - ((p.value - minP) / range) * (h - 12);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
            }

            const cardPhoto = getNewsArticleImage(article.id, article.category, idx);

            return (
              <div
                key={article.id}
                className="card-interactive group rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 hover:border-[#FFB162] shadow-md dark:shadow-xl flex flex-col justify-between overflow-hidden relative"
              >
                {/* Interactive Sector Photo Banner */}
                <div
                  onClick={() => setSelectedArticle(article)}
                  className="relative h-32 overflow-hidden bg-[#141D26] cursor-pointer"
                >
                  <img
                    src={cardPhoto}
                    alt={article.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/90 via-[#1B2632]/20 to-transparent" />
                  <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs">
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-bold text-[#1B2632] font-mono shadow-sm"
                      style={{ backgroundColor: srcMeta?.badgeColor || '#FFB162' }}
                    >
                      {article.source}
                    </span>
                    <span className="text-[10px] text-[#EEE9DF] bg-[#1B2632]/85 px-2 py-0.5 rounded font-mono">
                      {article.timeAgo}
                    </span>
                  </div>
                  <div className="absolute bottom-2 left-3 text-[10px] text-[#FFB162] uppercase font-mono tracking-wider">
                    {article.category.replace('_', ' ')}
                  </div>
                </div>

                {/* Header: Headline & Summary */}
                <div className="p-5 pb-3 space-y-2.5">
                  <h3
                    onClick={() => setSelectedArticle(article)}
                    className="font-display text-base font-bold text-[#1B2632] dark:text-[#EEE9DF] group-hover:text-[#A35139] dark:group-hover:text-[#FFB162] transition-colors leading-snug cursor-pointer line-clamp-2"
                  >
                    {article.title}
                  </h3>

                  <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed line-clamp-2">
                    {article.summary}
                  </p>
                </div>

                {/* Metric & Mini-Chart Preview Box (if available) */}
                <div className="px-5 py-3 bg-[#E5DFD3] dark:bg-[#141D26]/70 border-y border-[#C9C1B1]/60 dark:border-[#FFB162]/15 flex items-center justify-between gap-3">
                  {article.metrics ? (
                    <div>
                      <span className="text-[10px] uppercase font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block truncate max-w-[140px]">
                        {article.metrics.indicatorName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold font-mono text-[#1B2632] dark:text-[#EEE9DF]">
                          {article.metrics.value}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-semibold flex items-center ${
                            article.metrics.isPositive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {article.metrics.isPositive ? '+' : ''}
                          {article.metrics.change}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-mono">
                      <span>By {article.author}</span>
                    </div>
                  )}

                  {/* Interactive Mini Sparkline */}
                  {hasChart && miniSparkline && (
                    <div className="w-24 h-10 select-none">
                      <svg viewBox="0 0 180 48" className="w-full h-full">
                        <polyline
                          fill="none"
                          stroke={article.sentiment === 'Bearish' ? '#F43F5E' : '#FFB162'}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={miniSparkline}
                        />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Footer Controls */}
                <div className="p-4 bg-[#EEE9DF] dark:bg-[#1B2632]/60 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                        article.sentiment === 'Bullish'
                          ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/20'
                          : article.sentiment === 'Bearish'
                          ? 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/20'
                          : 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-500/20'
                      }`}
                    >
                      {article.sentiment}
                    </span>

                    {article.relatedSymbols.length > 0 && (
                      <span className="text-[10px] font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                        {article.relatedSymbols[0]}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => setSelectedArticle(article)}
                    className="text-xs font-semibold text-[#A35139] dark:text-[#FFB162] hover:text-[#1B2632] dark:hover:text-[#EEE9DF] flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>{tr('Read & Chart')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW MODE 2: TERMINAL WIRE TABLE (Bloomberg / Reuters Style) */}
      {viewMode === 'wire' && (
        <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 shadow-xl dark:shadow-2xl overflow-hidden divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
          <div className="px-5 py-3 bg-[#E5DFD3] dark:bg-[#141D26] text-[11px] font-mono uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 grid grid-cols-12 gap-4">
            <span className="col-span-2">{tr('Time & Source')}</span>
            <span className="col-span-6">{tr('Headline & Market Impact')}</span>
            <span className="col-span-2 text-right">{tr('Key Indicator')}</span>
            <span className="col-span-2 text-right">{tr('Actions')}</span>
          </div>

          {filteredArticles.map((article) => {
            const srcMeta = RECOMMENDED_SOURCES[article.source];
            return (
              <div
                key={article.id}
                onClick={() => setSelectedArticle(article)}
                className="px-5 py-4 hover:bg-[#E5DFD3] dark:hover:bg-[#37495F]/70 transition-colors cursor-pointer grid grid-cols-12 gap-4 items-center text-xs"
              >
                {/* Time & Source */}
                <div className="col-span-2 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: srcMeta?.badgeColor || '#FFB162' }}
                    />
                    <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] truncate">{article.source}</span>
                  </div>
                  <span className="text-[10px] font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">
                    {article.timeAgo}
                  </span>
                </div>

                {/* Headline & Summary */}
                <div className="col-span-6 space-y-1 pr-4">
                  <h4 className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] hover:text-[#A35139] dark:hover:text-[#FFB162] transition-colors leading-snug">
                    {article.title}
                  </h4>
                  <p className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] line-clamp-1">{article.summary}</p>
                </div>

                {/* Metric */}
                <div className="col-span-2 text-right font-mono">
                  {article.metrics ? (
                    <div>
                      <span className="text-[#1B2632] dark:text-[#EEE9DF] font-semibold">{article.metrics.value}</span>
                      <span
                        className={`text-[10px] block ${
                          article.metrics.isPositive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {article.metrics.change}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">--</span>
                  )}
                </div>

                {/* Actions */}
                <div className="col-span-2 flex items-center justify-end gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                      article.sentiment === 'Bullish'
                        ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60'
                        : article.sentiment === 'Bearish'
                        ? 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60'
                        : 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60'
                    }`}
                  >
                    {article.sentiment}
                  </span>
                  <a
                    href={article.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="p-1.5 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] transition-all"
                    title="Open on official website"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {filteredArticles.length === 0 && (
        <div className="p-12 text-center rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-3">
          <Filter className="w-8 h-8 text-[#A35139] dark:text-[#FFB162] mx-auto opacity-60" />
          <h3 className="font-display text-base font-bold text-[#1B2632] dark:text-[#EEE9DF]">
            {tr('No dispatches match the selected filter parameters')}
          </h3>
          <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
            {tr('Try resetting the category or source filter, or click Sync Feeds to refresh the wire.')}
          </p>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSource('all');
              setSelectedSentiment('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
          >
            {tr('Reset Filters')}
          </button>
        </div>
      )}

      {/* Article Detail & Chart Modal */}
      {selectedArticle && (
        <NewsArticleModal
          article={selectedArticle}
          onClose={() => setSelectedArticle(null)}
          onTradeSymbol={(sym) => {
            if (onTradeAsset) onTradeAsset(sym);
          }}
        />
      )}
    </div>
  );
};

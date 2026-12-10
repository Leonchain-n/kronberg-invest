import React, { useState } from 'react';
import {
  X,
  ExternalLink,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  Building2,
  Calendar,
  Share2,
  Check,
  BarChart3,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { NewsArticle, AssetOpportunity } from '../types';
import { RECOMMENDED_SOURCES } from '../services/newsService';
import { getNewsArticleImage } from '../services/marketData';
import { useTranslation } from '../services/i18n';

interface NewsArticleModalProps {
  article: NewsArticle;
  onClose: () => void;
  onTradeSymbol?: (symbol: string) => void;
}

export const NewsArticleModal: React.FC<NewsArticleModalProps> = ({
  article,
  onClose,
  onTradeSymbol,
}) => {
  const { tr } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(null);

  const sourceMeta = RECOMMENDED_SOURCES[article.source];

  const handleShare = () => {
    navigator.clipboard.writeText(article.sourceUrl || window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Chart rendering computations
  const chartPoints = article.chartData?.points || [];
  const minVal = chartPoints.length > 0 ? Math.min(...chartPoints.map((p) => p.value)) : 0;
  const maxVal = chartPoints.length > 0 ? Math.max(...chartPoints.map((p) => p.value)) : 100;
  const valRange = maxVal - minVal || 1;
  const chartHeight = 160;
  const chartWidth = 500;
  const paddingX = 40;
  const paddingY = 24;

  const pointsCoords = chartPoints.map((pt, i) => {
    const x =
      chartPoints.length > 1
        ? paddingX + (i / (chartPoints.length - 1)) * (chartWidth - paddingX * 2)
        : chartWidth / 2;
    const y =
      chartHeight -
      paddingY -
      ((pt.value - minVal) / valRange) * (chartHeight - paddingY * 2);
    return { ...pt, x, y };
  });

  const polylineStr = pointsCoords.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPathStr =
    pointsCoords.length > 1
      ? `M ${pointsCoords[0].x},${chartHeight - paddingY} ` +
        pointsCoords.map((p) => `L ${p.x},${p.y}`).join(' ') +
        ` L ${pointsCoords[pointsCoords.length - 1].x},${chartHeight - paddingY} Z`
      : '';

  const hoveredPoint =
    hoveredPointIndex !== null && pointsCoords[hoveredPointIndex]
      ? pointsCoords[hoveredPointIndex]
      : null;

  const sentimentColor =
    article.sentiment === 'Bullish'
      ? 'text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40'
      : article.sentiment === 'Bearish'
      ? 'text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/40'
      : 'text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/40';

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 sm:p-6 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain animate-fade-in">
      <div
        className="relative w-full max-w-3xl rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 shadow-2xl text-[#1B2632] dark:text-[#EEE9DF] overflow-hidden my-2 sm:my-8 max-h-[calc(100dvh-1rem)] sm:max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-gradient-to-r dark:from-[#141D26] dark:to-[#2C3B4D] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span
                className="px-2.5 py-0.5 rounded font-semibold text-[#1B2632]"
                style={{ backgroundColor: sourceMeta?.badgeColor || '#FFB162' }}
              >
                {article.source}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-[#2C3B4D] dark:text-[#C9C1B1] uppercase tracking-wider">
                {article.category.replace('_', ' ')}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-[#A35139] dark:text-[#FFB162] font-semibold">{article.timeAgo}</span>
              {article.isLiveApi && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-sans text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
                    Live Feed
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1B2632] dark:text-[#EEE9DF] leading-snug">
              {article.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleShare}
              className="p-2 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-white dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/25 transition-all cursor-pointer"
              title="Share article URL"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-white dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/25 transition-all cursor-pointer"
              title="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-sm text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
          {/* Editorial Sector Photo */}
          <div className="relative h-44 rounded-xl overflow-hidden bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/25">
            <img
              src={getNewsArticleImage(article.id, article.category, 0)}
              alt={article.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/80 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-4 text-[10px] font-mono uppercase tracking-widest text-[#FFB162]">
              {article.source} · {article.category.replace('_', ' ')}
            </span>
          </div>

          {/* Metadata bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 text-xs">
            <div className="flex items-center gap-4">
              <span className="text-[#1B2632] dark:text-[#EEE9DF]">
                <strong className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-normal font-mono">{tr('Author')}:</strong> {article.author}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-[#1B2632] dark:text-[#EEE9DF] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" /> {article.readingTime}
              </span>
            </div>

            <div className="flex items-center gap-2 font-mono">
              <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Market Sentiment')}:</span>
              <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${sentimentColor}`}>
                {article.sentiment} ({Math.round(article.sentimentScore * 100)}%)
              </span>
            </div>
          </div>

          {/* Key Metric Card */}
          {article.metrics && (
            <div className="p-4 rounded-xl bg-[#E5DFD3] dark:bg-gradient-to-r dark:from-[#141D26] dark:to-[#37495F]/70 border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-mono block">
                  {article.metrics.indicatorName}
                </span>
                <span className="font-display text-2xl font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                  {article.metrics.value}
                </span>
              </div>
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  article.metrics.isPositive
                    ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30'
                    : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/30'
                }`}
              >
                {article.metrics.isPositive ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <span>{article.metrics.change}</span>
              </div>
            </div>
          )}

          {/* Interactive Chart Section (if available for this official source dispatch) */}
          {article.chartData && chartPoints.length > 0 && (
            <div className="p-4 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A35139] dark:text-[#FFB162] font-mono flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
                    {article.chartData.title}
                  </h4>
                  <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                    {article.chartData.metricLabel}
                  </span>
                </div>
                {hoveredPoint && (
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                      {article.chartData.unit || ''}
                      {hoveredPoint.value.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[#A35139] dark:text-[#FFB162] block font-mono">
                      {hoveredPoint.time}
                    </span>
                  </div>
                )}
              </div>

              {/* Responsive SVG Chart */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  className="w-full h-44 select-none"
                >
                  <defs>
                    <linearGradient id={`grad-${article.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#FFB162" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#FFB162" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Guideline Grids */}
                  <line
                    x1={paddingX}
                    y1={paddingY}
                    x2={chartWidth - paddingX}
                    y2={paddingY}
                    stroke="#FFB162"
                    strokeOpacity="0.18"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={paddingX}
                    y1={chartHeight / 2}
                    x2={chartWidth - paddingX}
                    y2={chartHeight / 2}
                    stroke="#FFB162"
                    strokeOpacity="0.18"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={paddingX}
                    y1={chartHeight - paddingY}
                    x2={chartWidth - paddingX}
                    y2={chartHeight - paddingY}
                    stroke="#FFB162"
                    strokeOpacity="0.28"
                  />

                  {/* Area fill */}
                  {areaPathStr && (
                    <path d={areaPathStr} fill={`url(#grad-${article.id})`} />
                  )}

                  {/* Line stroke */}
                  {polylineStr && (
                    <polyline
                      fill="none"
                      stroke="#FFB162"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylineStr}
                    />
                  )}

                  {/* Interactive Nodes */}
                  {pointsCoords.map((pt, i) => (
                    <g key={i}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={hoveredPointIndex === i ? '6' : '3.5'}
                        fill={hoveredPointIndex === i ? '#FFFFFF' : '#FFB162'}
                        stroke="#1B2632"
                        strokeWidth="2"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredPointIndex(i)}
                        onMouseLeave={() => setHoveredPointIndex(null)}
                      />
                      {/* X-axis labels */}
                      <text
                        x={pt.x}
                        y={chartHeight - 6}
                        fill="#64748B"
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {pt.time}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <div className="flex items-center justify-between text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-mono pt-1 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                <span>Low: {article.chartData.unit || ''}{minVal.toLocaleString()}</span>
                <span>High: {article.chartData.unit || ''}{maxVal.toLocaleString()}</span>
                <span className="text-[#A35139] dark:text-[#FFB162]">
                  Verified Data Stream ({article.source})
                </span>
              </div>
            </div>
          )}

          {/* Executive Summary */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A35139] dark:text-[#FFB162] font-mono">
              {tr('Executive Briefing')}
            </h4>
            <p className="text-[#1B2632] dark:text-[#EEE9DF] text-sm font-medium leading-relaxed bg-[#E5DFD3] dark:bg-[#141D26] p-4 rounded-xl border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
              {article.summary}
            </p>
          </div>

          {/* Full Article Content */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A35139] dark:text-[#FFB162] font-mono">
              {tr('Market Intelligence Wire')}
            </h4>
            <div className="text-xs sm:text-sm text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed space-y-3">
              {article.content.split('\n\n').map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          {/* Related Traded Symbols */}
          {article.relatedSymbols && article.relatedSymbols.length > 0 && (
            <div className="space-y-2 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#A35139] dark:text-[#FFB162] font-mono block">
                {tr('Linked Portfolio Assets')}
              </span>
              <div className="flex flex-wrap gap-2">
                {article.relatedSymbols.map((sym) => (
                  <button
                    key={sym}
                    onClick={() => {
                      if (onTradeSymbol) onTradeSymbol(sym);
                      onClose();
                    }}
                    className="px-3 py-1 rounded-lg bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs font-mono text-[#1B2632] dark:text-[#EEE9DF] hover:border-[#FFB162] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{sym}</span>
                    <ArrowRight className="w-3 h-3 text-[#A35139] dark:text-[#FFB162]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer with External Direct Link */}
        <div className="p-4 sm:p-5 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-[#141D26] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1]">
            <span>{tr('Direct Source Publication')}: </span>
            <strong className="text-[#1B2632] dark:text-[#EEE9DF] font-mono">{article.sourceDomain}</strong>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 transition-all cursor-pointer"
            >
              {tr('Close')}
            </button>
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#FFB162]/20"
            >
              <span>{tr('Read on')} {article.source}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

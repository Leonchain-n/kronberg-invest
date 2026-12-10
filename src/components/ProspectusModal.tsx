import React from 'react';
import {
  X,
  ShieldCheck,
  Building,
  Calendar,
  DollarSign,
  TrendingUp,
  FileText,
  Lock,
  ArrowUpRight,
} from 'lucide-react';
import { AssetOpportunity } from '../types';
import { useTranslation } from '../services/i18n';

interface ProspectusModalProps {
  asset: AssetOpportunity;
  onClose: () => void;
  onTrade: () => void;
}

export const ProspectusModal: React.FC<ProspectusModalProps> = ({
  asset,
  onClose,
  onTrade,
}) => {
  const { tr } = useTranslation();
  const prices = asset.historicalData.map((d) => d.price);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const range = maxP - minP || 1;

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
      <div className="max-w-2xl w-full p-5 sm:p-8 rounded-3xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/35 text-[#1B2632] dark:text-[#EEE9DF] shadow-2xl relative my-2 sm:my-8 space-y-6">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-[#E5DFD3] dark:hover:bg-[#37495F] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 pb-4">
          <div className="flex items-center gap-2 text-xs font-mono text-[#A35139] dark:text-[#FFB162] uppercase tracking-wider mb-1">
            <span>{tr('OFFICIAL PROSPECTUS & OFFERING MEMORANDUM')}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
            {asset.name}
          </h2>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
            <span className="font-mono text-[#A35139] dark:text-[#FFB162] font-bold px-2 py-0.5 rounded bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25">
              {asset.symbol}
            </span>
            <span>·</span>
            <span className="uppercase">{asset.category.replace('_', ' ')}</span>
            <span>·</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {asset.legalJurisdiction || 'Tier-1 Regulated'}
            </span>
          </div>
        </div>

        {/* Narrative Description */}
        <div className="space-y-2">
          <h4 className="text-xs uppercase tracking-wider font-semibold text-[#A35139] dark:text-[#FFB162]">
            {tr('Investment Mandate & Overview')}
          </h4>
          <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
            {asset.description}
          </p>
        </div>

        {/* Historical Price Progression Chart */}
        <div className="p-4 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
              {tr('Historical Valuation Progression')}
            </span>
            <span className="text-xs font-tabular text-[#A35139] dark:text-[#FFB162] font-semibold">
              ${asset.price.toLocaleString()} {tr('Current NAV')}
            </span>
          </div>

          <div className="h-36 w-full pt-2">
            <svg viewBox="0 0 500 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="grad-gold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFB162" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#FFB162" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Line */}
              <polyline
                fill="none"
                stroke="#FFB162"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={asset.historicalData
                  .map((d, i) => {
                    const x = (i / (asset.historicalData.length - 1)) * 480 + 10;
                    const y = 110 - ((d.price - minP) / range) * 90;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {/* Nodes */}
              {asset.historicalData.map((d, i) => {
                const x = (i / (asset.historicalData.length - 1)) * 480 + 10;
                const y = 110 - ((d.price - minP) / range) * 90;
                return (
                  <g key={i}>
                    <circle cx={x} cy={y} r="4" fill="#FFB162" stroke="#1B2632" strokeWidth="2" />
                    <text
                      x={x}
                      y={118}
                      fontSize="9"
                      fill="#64748B"
                      textAnchor="middle"
                      fontFamily="sans-serif"
                    >
                      {d.date}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Specifications & Audit Details */}
        <div className="space-y-2">
          <h4 className="text-xs uppercase tracking-wider font-semibold text-[#A35139] dark:text-[#FFB162]">
            {tr('Institutional Specifications & Auditing')}
          </h4>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(asset.specifications).map(([key, val]) => (
              <div key={key} className="p-3 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 text-xs">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block text-[10px]">{key}</span>
                <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] block mt-0.5">{val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-4 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">{tr('Minimum Ticket')}</span>
            <span className="text-sm font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
              ${asset.minInvestment.toLocaleString()}
            </span>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
            >
              {tr('Close')}
            </button>
            <button
              onClick={() => {
                onClose();
                onTrade();
              }}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <span>{tr('Allocate Capital')}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Printer,
  Download,
  Info,
  DollarSign,
  ArrowRight,
} from 'lucide-react';
import { AssetOpportunity, User } from '../types';
import { storage } from '../services/storage';
import { useTranslation } from '../services/i18n';

interface AssetTradeModalProps {
  asset: AssetOpportunity;
  user: User | null;
  onClose: () => void;
  onSuccess: () => void;
  onOpenAuth: () => void;
}

export const AssetTradeModal: React.FC<AssetTradeModalProps> = ({
  asset,
  user,
  onClose,
  onSuccess,
  onOpenAuth,
}) => {
  const { tr } = useTranslation();
  const [amount, setAmount] = useState<string>(asset.minInvestment.toString());
  const [agreeRisk, setAgreeRisk] = useState<boolean>(false);
  const [agreeJurisdiction, setAgreeJurisdiction] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    referenceCode: string;
    units: number;
    totalAmount: number;
    timestamp: string;
  } | null>(null);

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-center space-y-6 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-[#FFB162]/15 border border-[#FFB162]/40 flex items-center justify-center mx-auto text-[#A35139] dark:text-[#FFB162]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
            {tr('Institutional Authentication Required')}
          </h3>
          <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
            {tr('Capital allocation and asset prospectus review require an authenticated investor account. Please sign in or register to proceed.')}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] cursor-pointer"
            >
              {tr('Cancel')}
            </button>
            <button
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="flex-1 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer"
            >
              {tr('Sign In / Register')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const numAmount = parseFloat(amount) || 0;
  const calculatedUnits = numAmount > 0 && asset.price > 0 ? numAmount / asset.price : 0;
  const hasEnoughCash = user.availableCash >= numAmount;

  const handleExecuteOrder = async () => {
    setError(null);

    if (numAmount < asset.minInvestment) {
      setError(`Minimum capital allocation for this asset is $${asset.minInvestment.toLocaleString()}.`);
      return;
    }

    if (!hasEnoughCash) {
      setError(`Insufficient liquid cash reserve. You currently have $${user.availableCash.toLocaleString()} available.`);
      return;
    }

    if (!agreeRisk) {
      setError('You must acknowledge the Institutional Risk Disclosure.');
      return;
    }

    if (asset.category === 'cannabis' && !agreeJurisdiction) {
      setError('You must certify that you are compliant with your domestic and state cannabis investment regulations.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await storage.executeAssetOrder(user, asset, numAmount);
      if (!res.success || !res.transaction) {
        setError(res.error || 'Unable to execute allocation order.');
        return;
      }

      setReceipt({
        referenceCode: res.transaction.referenceCode,
        units: res.transaction.units ?? calculatedUnits,
        totalAmount: res.transaction.amount ?? numAmount,
        timestamp: res.transaction.timestamp,
      });
      onSuccess();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/75 dark:bg-[#141D26]/85 backdrop-blur-md overflow-y-auto overscroll-contain">
      <div className="max-w-xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-8 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-[#1B2632] dark:text-[#EEE9DF] shadow-2xl relative my-2 sm:my-8 overscroll-contain">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-lg text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-[#E5DFD3] dark:hover:bg-[#37495F] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {receipt ? (
          /* Transaction Completed Confirmation Receipt */
          <div className="space-y-6 text-center py-2">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#A35139] dark:text-[#FFB162]">
                {tr('Official Execution Confirmation')}
              </span>
              <h3 className="text-2xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Capital Allocation Executed')}
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                {tr('Your subscription has been matched and recorded to your custodial ledger.')}
              </p>
            </div>

            {/* Receipt Summary Card */}
            <div className="p-5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 text-left space-y-3 font-sans text-xs">
              <div className="flex justify-between border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 pb-2">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Reference Code')}:</span>
                <span className="font-mono font-semibold text-[#A35139] dark:text-[#FFB162]">{receipt.referenceCode}</span>
              </div>
              <div className="flex justify-between border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 pb-2">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Asset / Description')}:</span>
                <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{asset.name} ({asset.symbol})</span>
              </div>
              <div className="flex justify-between border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 pb-2">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Allocated Capital')}:</span>
                <span className="font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">${receipt.totalAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 pb-2">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Units / Shares Acquired')}:</span>
                <span className="font-tabular font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{receipt.units.toFixed(4)}</span>
              </div>
              <div className="flex justify-between border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 pb-2">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Execution NAV Price')}:</span>
                <span className="font-tabular text-[#1B2632] dark:text-[#EEE9DF]">${asset.price.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Custody Status')}:</span>
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">{tr('Segregated Tier-1 Trust')}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handlePrint}
                className="flex-1 py-2.5 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/25 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
                <span>{tr('Print Receipt')}</span>
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-md cursor-pointer"
              >
                {tr('Return to Dashboard')}
              </button>
            </div>
          </div>
        ) : (
          /* Order Configuration Form */
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#A35139] dark:text-[#FFB162] uppercase tracking-wider mb-1">
                <span>{asset.category.replace('_', ' ')}</span>
                <span>·</span>
                <span>Tier-1 Execution</span>
              </div>
              <h3 className="text-2xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                {tr('Allocate Capital to')} {asset.symbol}
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1">{asset.name}</p>
            </div>

            {/* Asset Price Strip */}
            <div className="p-4 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase block">{tr('Current NAV / Spot Price')}</span>
                <span className="text-xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
                  ${asset.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase block">{tr('Liquid Cash Reserve')}</span>
                <span className="text-sm font-semibold font-tabular text-[#A35139] dark:text-[#FFB162]">
                  ${user.availableCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Amount Input */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <label className="text-[#1B2632] dark:text-[#EEE9DF] font-medium">{tr('Allocation Amount ($ USD)')}</label>
                <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{tr('Min:')} ${asset.minInvestment.toLocaleString()}</span>
              </div>
              <div className="relative">
                <DollarSign className="w-4 h-4 text-[#A35139] dark:text-[#FFB162] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={asset.minInvestment}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-9 pr-4 py-3 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-sm font-tabular text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                />
              </div>

              {/* Calculated units */}
              <div className="flex justify-between items-center text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 pt-1">
                <span>{tr('Estimated Units / Shares')}:</span>
                <span className="font-tabular font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  {calculatedUnits.toFixed(4)} {asset.symbol}
                </span>
              </div>
            </div>

            {/* Cannabis Compliance Box if category is Cannabis */}
            {asset.category === 'cannabis' && (
              <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-[#141D26] border border-amber-300 dark:border-amber-500/30 text-xs space-y-2">
                <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-400 font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{tr('Licensed Cannabis Jurisdictional Certification')}</span>
                </div>
                <p className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                  Participation in medical/commercial cannabis entities is restricted to qualified investors residing in jurisdictions with established legal statutory frameworks.
                </p>
                <label className="flex items-start gap-2 pt-1 text-[11px] text-[#1B2632] dark:text-slate-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreeJurisdiction}
                    onChange={(e) => setAgreeJurisdiction(e.target.checked)}
                    className="mt-0.5 rounded border-[#FFB162] accent-[#FFB162]"
                  />
                  <span>
                    I confirm that I reside in a legally authorized jurisdiction and comply with applicable local cannabis regulations.
                  </span>
                </label>
              </div>
            )}

            {/* Risk Disclosure Agreement */}
            <div className="p-3.5 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 text-xs space-y-2">
              <div className="flex items-center gap-1.5 text-[#A35139] dark:text-[#FFB162] font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{tr('Institutional Risk Acknowledgment')}</span>
              </div>
              <p className="text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                I understand that multi-asset alternative investments fluctuate in valuation and capital is at risk. Past historical yield provides no assurance of future returns.
              </p>
              <label className="flex items-start gap-2 pt-1 text-[11px] text-[#1B2632] dark:text-slate-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeRisk}
                  onChange={(e) => setAgreeRisk(e.target.checked)}
                  className="mt-0.5 rounded border-[#FFB162] accent-[#FFB162]"
                />
                <span>I have read the risk disclosure and authorize direct custodial settlement.</span>
              </label>
            </div>

            {error && (
              <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 p-2.5 rounded-lg border border-rose-200 dark:border-rose-700/40">
                {error}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#E5DFD3] dark:bg-[#141D26] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/25 transition-colors cursor-pointer"
              >
                {tr('Cancel')}
              </button>
              <button
                type="button"
                onClick={handleExecuteOrder}
                disabled={isSubmitting}
                className="flex-1 py-3 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-lg shadow-[#FFB162]/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>{tr('Clearing Transaction...')}</span>
                ) : (
                  <>
                    <span>{tr('Confirm & Execute')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

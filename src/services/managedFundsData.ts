import {
  IndexFundAccountType,
  IndexFundTierPlan,
} from '../types';

export const INDEX_FUND_ACCOUNT_META: Record<
  IndexFundAccountType,
  {
    id: IndexFundAccountType;
    title: string;
    subtitle: string;
    custodyNote: string;
  }
> = {
  personal: {
    id: 'personal',
    title: 'Personal Account',
    subtitle: 'Individual managed mandate trading collectively across all global commodities.',
    custodyNote: 'Single-beneficiary segregated custody vault',
  },
  joint: {
    id: 'joint',
    title: 'Joint Account',
    subtitle: 'Dual-signatory collective commodities account with elevated daily return tiers.',
    custodyNote: 'Co-owned dual-key clearing mandate',
  },
  family: {
    id: 'family',
    title: 'Family Plan',
    subtitle: 'Multi-generational collective commodity wealth preservation and daily yield mandate.',
    custodyNote: 'Trust & family office umbrella allocation',
  },
  retirement: {
    id: 'retirement',
    title: 'Retirement Plan',
    subtitle: 'Maximum-tier collective commodities allocation engineered for peak long-term returns.',
    custodyNote: 'Institutional pension & retirement custody',
  },
};

export const INDEX_FUND_TIERS: IndexFundTierPlan[] = [
  // PERSONAL ACCOUNT
  {
    id: 'idx-personal-t1',
    accountType: 'personal',
    accountLabel: 'Personal Account',
    tierName: 'Tier 1',
    currency: 'EUR',
    investment: 500,
    dailyRatePercent: 3.0,
    durationDays: 7,
  },
  {
    id: 'idx-personal-t2',
    accountType: 'personal',
    accountLabel: 'Personal Account',
    tierName: 'Tier 2',
    currency: 'EUR',
    investment: 3000,
    dailyRatePercent: 3.5,
    durationDays: 7,
  },
  {
    id: 'idx-personal-t3',
    accountType: 'personal',
    accountLabel: 'Personal Account',
    tierName: 'Tier 3',
    currency: 'EUR',
    investment: 10000,
    dailyRatePercent: 4.0,
    durationDays: 7,
  },
  {
    id: 'idx-personal-t4',
    accountType: 'personal',
    accountLabel: 'Personal Account',
    tierName: 'Tier 4',
    currency: 'EUR',
    investment: 25000,
    dailyRatePercent: 4.5,
    durationDays: 7,
  },
  {
    id: 'idx-personal-vip',
    accountType: 'personal',
    accountLabel: 'Personal Account',
    tierName: 'VIP',
    currency: 'EUR',
    investment: 75000,
    dailyRatePercent: 5.0,
    durationDays: 14,
  },
  {
    id: 'idx-personal-capvip',
    accountType: 'personal',
    accountLabel: 'Personal Account',
    tierName: 'Capitalist VIP',
    currency: 'EUR',
    investment: 250000,
    dailyRatePercent: 5.5,
    durationDays: 28,
  },

  // JOINT ACCOUNT
  {
    id: 'idx-joint-t1',
    accountType: 'joint',
    accountLabel: 'Joint Account',
    tierName: 'Tier 1',
    currency: 'EUR',
    investment: 1000,
    dailyRatePercent: 3.5,
    durationDays: 7,
  },
  {
    id: 'idx-joint-t2',
    accountType: 'joint',
    accountLabel: 'Joint Account',
    tierName: 'Tier 2',
    currency: 'EUR',
    investment: 5000,
    dailyRatePercent: 4.0,
    durationDays: 7,
  },
  {
    id: 'idx-joint-t3',
    accountType: 'joint',
    accountLabel: 'Joint Account',
    tierName: 'Tier 3',
    currency: 'EUR',
    investment: 25000,
    dailyRatePercent: 4.5,
    durationDays: 7,
  },
  {
    id: 'idx-joint-t4',
    accountType: 'joint',
    accountLabel: 'Joint Account',
    tierName: 'Tier 4',
    currency: 'EUR',
    investment: 95000,
    dailyRatePercent: 5.0,
    durationDays: 7,
  },
  {
    id: 'idx-joint-vip',
    accountType: 'joint',
    accountLabel: 'Joint Account',
    tierName: 'VIP',
    currency: 'EUR',
    investment: 300000,
    dailyRatePercent: 5.5,
    durationDays: 14,
  },
  {
    id: 'idx-joint-capvip',
    accountType: 'joint',
    accountLabel: 'Joint Account',
    tierName: 'Capitalist VIP',
    currency: 'EUR',
    investment: 1150000,
    dailyRatePercent: 6.0,
    durationDays: 28,
  },

  // FAMILY PLAN
  {
    id: 'idx-family-t1',
    accountType: 'family',
    accountLabel: 'Family Plan',
    tierName: 'Tier 1',
    currency: 'EUR',
    investment: 2000,
    dailyRatePercent: 4.0,
    durationDays: 7,
  },
  {
    id: 'idx-family-t2',
    accountType: 'family',
    accountLabel: 'Family Plan',
    tierName: 'Tier 2',
    currency: 'EUR',
    investment: 10000,
    dailyRatePercent: 4.5,
    durationDays: 7,
  },
  {
    id: 'idx-family-t3',
    accountType: 'family',
    accountLabel: 'Family Plan',
    tierName: 'Tier 3',
    currency: 'EUR',
    investment: 40000,
    dailyRatePercent: 5.0,
    durationDays: 7,
  },
  {
    id: 'idx-family-t4',
    accountType: 'family',
    accountLabel: 'Family Plan',
    tierName: 'Tier 4',
    currency: 'EUR',
    investment: 135000,
    dailyRatePercent: 5.5,
    durationDays: 7,
  },
  {
    id: 'idx-family-vip',
    accountType: 'family',
    accountLabel: 'Family Plan',
    tierName: 'VIP',
    currency: 'EUR',
    investment: 450000,
    dailyRatePercent: 6.0,
    durationDays: 14,
  },
  {
    id: 'idx-family-capvip',
    accountType: 'family',
    accountLabel: 'Family Plan',
    tierName: 'Capitalist VIP',
    currency: 'EUR',
    investment: 1650000,
    dailyRatePercent: 6.5,
    durationDays: 28,
  },

  // RETIREMENT PLAN
  {
    id: 'idx-retirement-t1',
    accountType: 'retirement',
    accountLabel: 'Retirement Plan',
    tierName: 'Tier 1',
    currency: 'EUR',
    investment: 5000,
    dailyRatePercent: 4.5,
    durationDays: 7,
  },
  {
    id: 'idx-retirement-t2',
    accountType: 'retirement',
    accountLabel: 'Retirement Plan',
    tierName: 'Tier 2',
    currency: 'EUR',
    investment: 15000,
    dailyRatePercent: 5.0,
    durationDays: 7,
  },
  {
    id: 'idx-retirement-t3',
    accountType: 'retirement',
    accountLabel: 'Retirement Plan',
    tierName: 'Tier 3',
    currency: 'EUR',
    investment: 50000,
    dailyRatePercent: 5.5,
    durationDays: 7,
  },
  {
    id: 'idx-retirement-t4',
    accountType: 'retirement',
    accountLabel: 'Retirement Plan',
    tierName: 'Tier 4',
    currency: 'EUR',
    investment: 175000,
    dailyRatePercent: 6.0,
    durationDays: 7,
  },
  {
    id: 'idx-retirement-vip',
    accountType: 'retirement',
    accountLabel: 'Retirement Plan',
    tierName: 'VIP',
    currency: 'EUR',
    investment: 575000,
    dailyRatePercent: 6.5,
    durationDays: 14,
  },
  {
    id: 'idx-retirement-capvip',
    accountType: 'retirement',
    accountLabel: 'Retirement Plan',
    tierName: 'Capitalist VIP',
    currency: 'EUR',
    investment: 2200000,
    dailyRatePercent: 7.0,
    durationDays: 28,
  },
];

export interface CollectiveCommodityBasketItem {
  symbol: string;
  name: string;
  sector: string;
  weightPercent: number;
  deskStrategy: string;
}

export const COLLECTIVE_COMMODITIES_BASKET: CollectiveCommodityBasketItem[] = [
  {
    symbol: 'XAU',
    name: 'Fine Gold Bullion',
    sector: 'Precious Metals',
    weightPercent: 24,
    deskStrategy: 'Spot-to-Forward Yield Arbitrage',
  },
  {
    symbol: 'BRENT',
    name: 'Brent Crude Oil',
    sector: 'Energy Complex',
    weightPercent: 20,
    deskStrategy: 'Refinery Crack Spread & Term Carry',
  },
  {
    symbol: 'HG',
    name: 'High-Grade Copper',
    sector: 'Industrial Metals',
    weightPercent: 16,
    deskStrategy: 'LME Warehouse Backwardation Capture',
  },
  {
    symbol: 'XAG',
    name: 'Institutional Silver',
    sector: 'Precious Metals',
    weightPercent: 12,
    deskStrategy: 'Gold/Silver Ratio Mean Reversion',
  },
  {
    symbol: 'NG',
    name: 'Natural Gas / LNG',
    sector: 'Energy Complex',
    weightPercent: 12,
    deskStrategy: 'Transatlantic Seasonal Storage Spreads',
  },
  {
    symbol: 'PT/PD',
    name: 'Platinum & Palladium',
    sector: 'PGM Basket',
    weightPercent: 8,
    deskStrategy: 'Industrial Autocatalyst Clearing Desk',
  },
  {
    symbol: 'AG/TIM',
    name: 'Timber & Soft Commodities',
    sector: 'Real Assets',
    weightPercent: 8,
    deskStrategy: 'CME Lumber & Carbon Credit Hedging',
  },
];

/**
 * Computes projection and day-by-day series for Index Fund tiers.
 * Supports both simple daily yield (P * r * d) and compounded daily growth (P * (1+r)^d).
 */
export function calculateIndexFundProjection(
  tier: IndexFundTierPlan,
  mode: 'compounded' | 'simple' = 'simple'
): {
  dailyBaseReturn: number;
  finalPayout: number;
  profit: number;
  totalRoiPercent: number;
  series: { day: number; balance: number; dailyGain: number }[];
} {
  const r = tier.dailyRatePercent / 100;
  const dailyBaseReturn = Number((tier.investment * r).toFixed(2));
  const series: { day: number; balance: number; dailyGain: number }[] = [];

  for (let d = 0; d <= tier.durationDays; d++) {
    const val =
      mode === 'compounded'
        ? Number((tier.investment * Math.pow(1 + r, d)).toFixed(2))
        : Number((tier.investment + dailyBaseReturn * d).toFixed(2));
    const prev = d === 0 ? tier.investment : series[d - 1].balance;
    series.push({
      day: d,
      balance: val,
      dailyGain: d === 0 ? 0 : Number((val - prev).toFixed(2)),
    });
  }

  const finalPayout = series[series.length - 1].balance;
  const profit = Number((finalPayout - tier.investment).toFixed(2));
  const totalRoiPercent = Number(((profit / tier.investment) * 100).toFixed(2));

  return {
    dailyBaseReturn,
    finalPayout,
    profit,
    totalRoiPercent,
    series,
  };
}

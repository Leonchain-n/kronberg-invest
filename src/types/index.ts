export type AssetCategory =
  | 'stocks'
  | 'real_estate'
  | 'cannabis'
  | 'crypto'
  | 'forex'
  | 'timber'
  | 'commodities';

export type UserRole = 'user' | 'admin';

export type KycStatus = 'unsubmitted' | 'pending' | 'verified' | 'rejected';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  role: UserRole;
  isVerified: boolean;
  kycStatus: KycStatus;
  kycDocumentType?: string;
  kycSubmittedAt?: string;
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  avatar?: string;
  referralCode?: string;
  createdAt: string;
  availableCash: number;
}

export interface HistoricalPricePoint {
  date: string;
  price: number;
}

export interface AssetOpportunity {
  id: string;
  symbol: string;
  name: string;
  category: AssetCategory;
  price: number;
  change24h: number;
  change24hPercent: number;
  marketCap?: string;
  volume24h?: string;
  description: string;
  minInvestment: number;
  riskLevel: 'Conservative' | 'Moderate' | 'Aggressive';
  historicalYield?: string;
  legalJurisdiction?: string;
  isLiveApi?: boolean;
  specifications: Record<string, string>;
  historicalData: HistoricalPricePoint[];
}

export interface PortfolioHolding {
  id: string;
  userId: string;
  assetId: string;
  assetSymbol: string;
  assetName: string;
  category: AssetCategory;
  units: number;
  avgBuyPrice: number;
  currentPrice: number;
  totalInvested: number;
  currentValue: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  lastUpdated: string;
}

export type TransactionType =
  | 'deposit'
  | 'withdrawal'
  | 'investment_buy'
  | 'investment_sell'
  | 'dividend';

export type TransactionStatus = 'completed' | 'pending' | 'rejected';

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  assetSymbol?: string;
  assetName: string;
  category?: AssetCategory;
  amount: number;
  units?: number;
  pricePerUnit?: number;
  status: TransactionStatus;
  paymentMethod: string;
  referenceCode: string;
  timestamp: string;
  notes?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'security' | 'transaction' | 'kyc' | 'market' | 'announcement';
  timestamp: string;
  read: boolean;
}

export interface AuditLogItem {
  id: string;
  actorEmail: string;
  action: string;
  ipAddress: string;
  details: string;
  timestamp: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
}

export type SupportedLanguage =
  | 'en'
  | 'fr'
  | 'es'
  | 'de'
  | 'pt'
  | 'ar'
  | 'zh'
  | 'it'
  | 'ru'
  | 'uk';

export type RecommendedNewsSource =
  | 'MJBizDaily'
  | 'Ganjapreneur'
  | 'CoinDesk'
  | 'Cointelegraph'
  | 'Timberbiz'
  | 'Forest Trends'
  | 'London Stock Exchange'
  | 'Reuters Markets'
  | 'ForexLive'
  | 'DailyFX'
  | 'Property Week'
  | 'EGi'
  | 'MINING.com'
  | 'OilPrice.com';

export type ArticleSentiment = 'Bullish' | 'Neutral' | 'Bearish';

export interface NewsChartPoint {
  time: string;
  value: number;
  secondaryValue?: number;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: AssetCategory;
  source: RecommendedNewsSource;
  sourceUrl: string;
  sourceDomain: string;
  author: string;
  publishedAt: string;
  timeAgo: string;
  readingTime: string;
  sentiment: ArticleSentiment;
  sentimentScore: number; // -1.0 to 1.0
  relatedSymbols: string[];
  isLiveApi?: boolean;
  metrics?: {
    indicatorName: string;
    value: string;
    change: string;
    isPositive: boolean;
  };
  chartData?: {
    title: string;
    metricLabel: string;
    points: NewsChartPoint[];
    unit?: string;
  };
}

export type IndexFundAccountType =
  | 'personal'
  | 'joint'
  | 'family'
  | 'retirement';

export interface IndexFundTierPlan {
  id: string;
  accountType: IndexFundAccountType;
  accountLabel: string;
  tierName: 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4' | 'VIP' | 'Capitalist VIP';
  currency: 'EUR';
  investment: number;
  dailyRatePercent: number;
  durationDays: number;
}

export interface ManagedInvestmentContract {
  id: string;
  userId: string;
  programType: 'index_fund';
  planTitle: string;
  accountPlanType: IndexFundAccountType;
  tierName: string;
  currency: 'EUR';
  principalAmount: number;
  projectedFinalPayout: number;
  projectedProfit: number;
  dailyRatePercent: number;
  durationDays: number;
  startDate: string;
  maturityDate: string;
  status: 'active' | 'matured';
  referenceCode: string;
}


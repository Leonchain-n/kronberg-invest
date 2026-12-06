import {
  User,
  PortfolioHolding,
  Transaction,
  AuditLogItem,
  AnnouncementItem,
  NotificationItem,
  AssetOpportunity,
  ManagedInvestmentContract,
  IndexFundAccountType,
} from '../types';
import { INITIAL_ASSETS } from './marketData';
import { supabase, isSupabaseConfigured, getAccessToken } from '../lib/supabase';

const USERS_KEY = 'aureus_users_v2';
const CURRENT_USER_KEY = 'aureus_current_user_v2';
const HOLDINGS_KEY = 'aureus_holdings_v2';
const TRANSACTIONS_KEY = 'aureus_transactions_v2';
const ASSETS_KEY = 'aureus_assets_v2';
const AUDIT_KEY = 'aureus_audit_logs_v2';
const ANNOUNCEMENTS_KEY = 'aureus_announcements_v2';
const NOTIFICATIONS_KEY = 'aureus_notifications_v2';
const WATCHLIST_KEY = 'aureus_watchlist_v2';
const MANAGED_CONTRACTS_KEY = 'aureus_managed_contracts_v2';

const DEFAULT_USERS: User[] = [
  {
    id: 'usr-investor-01',
    fullName: 'Alexander Vance',
    email: 'investor@kronbergcapital.com',
    phone: '+44 20 7946 0912',
    country: 'United Kingdom',
    role: 'user',
    isVerified: true,
    kycStatus: 'verified',
    kycDocumentType: 'British Diplomatic Passport',
    kycSubmittedAt: '2025-01-18T14:30:00Z',
    twoFactorEnabled: true,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    referralCode: 'VANCE-GOLD',
    createdAt: '2025-01-15T10:00:00Z',
    availableCash: 45250.0,
  },
  {
    id: 'usr-admin-01',
    fullName: 'Executive Board (Administrator)',
    email: 'admin@kronbergcapital.com',
    phone: '+41 22 819 0000',
    country: 'Switzerland',
    role: 'admin',
    isVerified: true,
    kycStatus: 'verified',
    kycDocumentType: 'Swiss Federal Identification',
    kycSubmittedAt: '2024-06-01T08:00:00Z',
    twoFactorEnabled: true,
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    referralCode: 'ADMIN-KRONBERG',
    createdAt: '2024-06-01T08:00:00Z',
    availableCash: 1250000.0,
  },
];

const DEFAULT_HOLDINGS: PortfolioHolding[] = [
  {
    id: 'hld-01',
    userId: 'usr-investor-01',
    assetId: 'eq-aapl',
    assetSymbol: 'AAPL',
    assetName: 'Apple Inc. Institutional Common',
    category: 'stocks',
    units: 80,
    avgBuyPrice: 210.0,
    currentPrice: 232.4,
    totalInvested: 16800.0,
    currentValue: 18592.0,
    unrealizedPnL: 1792.0,
    unrealizedPnLPercent: 10.67,
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'hld-02',
    userId: 'usr-investor-01',
    assetId: 're-mayfair',
    assetSymbol: 'RE-MAYF',
    assetName: 'Mayfair Grosvenor Commercial Reserve',
    category: 'real_estate',
    units: 30,
    avgBuyPrice: 2420.0,
    currentPrice: 2540.0,
    totalInvested: 72600.0,
    currentValue: 76200.0,
    unrealizedPnL: 3600.0,
    unrealizedPnLPercent: 4.96,
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'hld-03',
    userId: 'usr-investor-01',
    assetId: 'cm-gold',
    assetSymbol: 'XAU/USD',
    assetName: 'Fine Gold Bullion 999.9 LBMA',
    category: 'commodities',
    units: 25,
    avgBuyPrice: 2480.0,
    currentPrice: 2715.5,
    totalInvested: 62000.0,
    currentValue: 67887.5,
    unrealizedPnL: 5887.5,
    unrealizedPnLPercent: 9.5,
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'hld-04',
    userId: 'usr-investor-01',
    assetId: 'cr-btc',
    assetSymbol: 'BTC',
    assetName: 'Bitcoin Institutional Custody',
    category: 'crypto',
    units: 0.85,
    avgBuyPrice: 74000.0,
    currentPrice: 94850.0,
    totalInvested: 62900.0,
    currentValue: 80622.5,
    unrealizedPnL: 17722.5,
    unrealizedPnLPercent: 28.18,
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'hld-05',
    userId: 'usr-investor-01',
    assetId: 'tb-pnw',
    assetSymbol: 'TB-PNW',
    assetName: 'Pacific Northwest Douglas Fir Trust',
    category: 'timber',
    units: 22,
    avgBuyPrice: 1380.0,
    currentPrice: 1450.0,
    totalInvested: 30360.0,
    currentValue: 31900.0,
    unrealizedPnL: 1540.0,
    unrealizedPnLPercent: 5.07,
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'hld-06',
    userId: 'usr-investor-01',
    assetId: 'cn-curaleaf',
    assetSymbol: 'CURLF',
    assetName: 'Curaleaf Holdings Multi-State Operator',
    category: 'cannabis',
    units: 2000,
    avgBuyPrice: 4.2,
    currentPrice: 4.85,
    totalInvested: 8400.0,
    currentValue: 9700.0,
    unrealizedPnL: 1300.0,
    unrealizedPnLPercent: 15.48,
    lastUpdated: new Date().toISOString(),
  },
];

const DEFAULT_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-001',
    userId: 'usr-investor-01',
    type: 'deposit',
    assetName: 'Institutional Wire Deposit (Barclays Corporate UK)',
    amount: 150000.0,
    status: 'completed',
    paymentMethod: 'CHAPS / SWIFT Interbank',
    referenceCode: 'DEP-8419-LON',
    timestamp: '2025-01-20T11:15:00Z',
    notes: 'Tier-1 Segregated Client Vault Inbound',
  },
  {
    id: 'tx-002',
    userId: 'usr-investor-01',
    type: 'investment_buy',
    assetSymbol: 'RE-MAYF',
    assetName: 'Mayfair Grosvenor Commercial Reserve',
    category: 'real_estate',
    amount: 72600.0,
    units: 30,
    pricePerUnit: 2420.0,
    status: 'completed',
    paymentMethod: 'Internal Clearing',
    referenceCode: 'ORD-7721-RE',
    timestamp: '2025-01-22T14:40:00Z',
  },
  {
    id: 'tx-003',
    userId: 'usr-investor-01',
    type: 'investment_buy',
    assetSymbol: 'XAU/USD',
    assetName: 'Fine Gold Bullion 999.9 LBMA',
    category: 'commodities',
    amount: 62000.0,
    units: 25,
    pricePerUnit: 2480.0,
    status: 'completed',
    paymentMethod: 'Internal Clearing',
    referenceCode: 'ORD-3390-XAU',
    timestamp: '2025-02-05T09:20:00Z',
  },
  {
    id: 'tx-004',
    userId: 'usr-investor-01',
    type: 'dividend',
    assetSymbol: 'RE-MAYF',
    assetName: 'Mayfair Grosvenor Q3 Rental Yield Distribution',
    category: 'real_estate',
    amount: 1160.0,
    status: 'completed',
    paymentMethod: 'Direct Ledger Credit',
    referenceCode: 'DIV-1904-RE',
    timestamp: '2025-03-31T08:00:00Z',
  },
];

const DEFAULT_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'anc-01',
    title: 'Q3 Global Asset Allocation & Macro Stewardship Report Published',
    content: 'Our investment committee has issued its quarterly macro thesis outlining sustained positioning across real-world assets, sovereign gold hedges, and high-yield real estate reserves.',
    category: 'Market Intelligence',
    priority: 'high',
    createdAt: '2026-10-15T09:00:00Z',
  },
  {
    id: 'anc-02',
    title: 'Expansion of FSC-Certified Sustainable Forestry Allocations',
    content: 'Kronberg Capital Group has completed acquisition agreements for 22,000 additional acres of prime Pacific Northwest Douglas fir timberlands, qualifying for sovereign ESG Article 9 carbon credits.',
    category: 'Asset Expansion',
    priority: 'medium',
    createdAt: '2026-11-01T14:00:00Z',
  },
];

const DEFAULT_AUDIT: AuditLogItem[] = [
  {
    id: 'adt-01',
    actorEmail: 'admin@kronbergcapital.com',
    action: 'SYSTEM_BOOTSTRAP',
    ipAddress: '194.230.14.88 (Geneva, Switzerland)',
    details: 'Institutional ledger initialized with dual-signature vault custody policies.',
    timestamp: '2025-01-01T00:00:00Z',
  },
  {
    id: 'adt-02',
    actorEmail: 'investor@kronbergcapital.com',
    action: 'USER_LOGIN_SUCCESS',
    ipAddress: '185.199.108.153 (London, UK)',
    details: 'Two-factor hardware authorization validated successfully.',
    timestamp: new Date().toISOString(),
  },
];

// ============================================================================
// SNAKE_CASE <-> CAMELCASE MAPPERS FOR SUPABASE POSTGRESQL ROWS
// ============================================================================
export function mapProfileRowToUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    fullName: String(row.full_name || 'Investor'),
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    country: String(row.country || 'United Kingdom'),
    role: row.role === 'admin' ? 'admin' : 'user',
    isVerified: Boolean(row.is_verified),
    kycStatus: (row.kyc_status as User['kycStatus']) || 'unsubmitted',
    kycDocumentType: row.kyc_document_type ? String(row.kyc_document_type) : undefined,
    kycSubmittedAt: row.kyc_submitted_at ? String(row.kyc_submitted_at) : undefined,
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    avatar: row.avatar ? String(row.avatar) : undefined,
    referralCode: row.referral_code ? String(row.referral_code) : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
    availableCash: Number(row.available_cash ?? 0),
  };
}

function mapAssetRow(row: Record<string, unknown>): AssetOpportunity {
  return {
    id: String(row.id),
    symbol: String(row.symbol),
    name: String(row.name),
    category: row.category as AssetOpportunity['category'],
    price: Number(row.price),
    change24h: Number(row.change_24h || 0),
    change24hPercent: Number(row.change_24h_percent || 0),
    marketCap: row.market_cap ? String(row.market_cap) : undefined,
    volume24h: row.volume_24h ? String(row.volume_24h) : undefined,
    description: String(row.description),
    minInvestment: Number(row.min_investment || 500),
    riskLevel: (row.risk_level as AssetOpportunity['riskLevel']) || 'Moderate',
    historicalYield: row.historical_yield ? String(row.historical_yield) : undefined,
    legalJurisdiction: row.legal_jurisdiction ? String(row.legal_jurisdiction) : undefined,
    isLiveApi: Boolean(row.is_live_api),
    specifications: (row.specifications as Record<string, string>) || {},
    historicalData: Array.isArray(row.historical_data)
      ? (row.historical_data as Array<{ date: string; price: number }>)
      : [],
  };
}

function mapHoldingRow(row: Record<string, unknown>): PortfolioHolding {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    assetId: String(row.asset_id),
    assetSymbol: String(row.asset_symbol),
    assetName: String(row.asset_name),
    category: row.category as PortfolioHolding['category'],
    units: Number(row.units),
    avgBuyPrice: Number(row.avg_buy_price),
    currentPrice: Number(row.current_price),
    totalInvested: Number(row.total_invested),
    currentValue: Number(row.current_value),
    unrealizedPnL: Number(row.unrealized_pnl || 0),
    unrealizedPnLPercent: Number(row.unrealized_pnl_percent || 0),
    lastUpdated: String(row.last_updated || new Date().toISOString()),
  };
}

function mapTransactionRow(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    type: row.type as Transaction['type'],
    assetSymbol: row.asset_symbol ? String(row.asset_symbol) : undefined,
    assetName: String(row.asset_name),
    category: row.category ? (row.category as Transaction['category']) : undefined,
    amount: Number(row.amount),
    units: row.units !== null && row.units !== undefined ? Number(row.units) : undefined,
    pricePerUnit:
      row.price_per_unit !== null && row.price_per_unit !== undefined
        ? Number(row.price_per_unit)
        : undefined,
    status: row.status as Transaction['status'],
    paymentMethod: String(row.payment_method),
    referenceCode: String(row.reference_code),
    timestamp: String(row.created_at || new Date().toISOString()),
    notes: row.notes ? String(row.notes) : undefined,
  };
}

function mapContractRow(row: Record<string, unknown>): ManagedInvestmentContract {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    programType: 'index_fund',
    planTitle: String(row.plan_title),
    accountPlanType: row.account_plan_type as IndexFundAccountType,
    tierName: String(row.tier_name),
    currency: 'EUR',
    principalAmount: Number(row.principal_amount),
    projectedFinalPayout: Number(row.projected_final_payout),
    projectedProfit: Number(row.projected_profit),
    dailyRatePercent: Number(row.daily_rate_percent),
    durationDays: Number(row.duration_days),
    startDate: String(row.start_date),
    maturityDate: String(row.maturity_date),
    status: row.status === 'matured' ? 'matured' : 'active',
    referenceCode: String(row.reference_code),
  };
}

function mapNotificationRow(row: Record<string, unknown>): NotificationItem {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title),
    message: String(row.message),
    type: (row.type as NotificationItem['type']) || 'market',
    timestamp: String(row.created_at || new Date().toISOString()),
    read: Boolean(row.read),
  };
}

function mapAnnouncementRow(row: Record<string, unknown>): AnnouncementItem {
  return {
    id: String(row.id),
    title: String(row.title),
    content: String(row.content),
    category: String(row.category),
    priority: (row.priority as AnnouncementItem['priority']) || 'medium',
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function mapAuditRow(row: Record<string, unknown>): AuditLogItem {
  return {
    id: String(row.id),
    actorEmail: String(row.actor_email),
    action: String(row.action),
    ipAddress: String(row.ip_address || 'Supabase RPC'),
    details: String(row.details),
    timestamp: String(row.created_at || new Date().toISOString()),
  };
}

// ============================================================================
// LOCAL PREVIEW HELPERS (Fallback when Supabase Env Vars are not configured)
// ============================================================================
export const storage = {
  // Synchronous local helpers preserved for initial state hydration & Local Preview Mode
  getUsers(): User[] {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    }
    return JSON.parse(raw);
  },

  saveUsers(users: User[]) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  getCurrentUser(): User | null {
    if (isSupabaseConfigured) return null;
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setCurrentUser(user: User | null) {
    if (user) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
      const users = this.getUsers();
      const idx = users.findIndex((u) => u.id === user.id);
      if (idx >= 0) {
        users[idx] = user;
        this.saveUsers(users);
      }
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  },

  getHoldings(userId?: string): PortfolioHolding[] {
    const raw = localStorage.getItem(HOLDINGS_KEY);
    let holdings: PortfolioHolding[] = raw ? JSON.parse(raw) : DEFAULT_HOLDINGS;
    if (!raw) {
      localStorage.setItem(HOLDINGS_KEY, JSON.stringify(DEFAULT_HOLDINGS));
    }
    if (userId) {
      holdings = holdings.filter((h) => h.userId === userId);
    }
    return holdings;
  },

  saveHoldings(holdings: PortfolioHolding[]) {
    localStorage.setItem(HOLDINGS_KEY, JSON.stringify(holdings));
  },

  getTransactions(userId?: string): Transaction[] {
    const raw = localStorage.getItem(TRANSACTIONS_KEY);
    let txs: Transaction[] = raw ? JSON.parse(raw) : DEFAULT_TRANSACTIONS;
    if (!raw) {
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(DEFAULT_TRANSACTIONS));
    }
    if (userId) {
      txs = txs.filter((t) => t.userId === userId);
    }
    return txs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  addTransaction(tx: Omit<Transaction, 'id' | 'timestamp'>): Transaction {
    const fullTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
    };
    const txs = this.getTransactions();
    txs.unshift(fullTx);
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(txs));

    this.addAuditLog(
      this.getCurrentUser()?.email || 'system@kronbergcapital.com',
      `TRANSACTION_${tx.type.toUpperCase()}`,
      `Ref: ${fullTx.referenceCode} | Amount: $${tx.amount.toLocaleString()} | Status: ${tx.status}`
    );

    return fullTx;
  },

  updateTransactionStatus(txId: string, status: 'completed' | 'rejected') {
    const txs = this.getTransactions();
    const target = txs.find((t) => t.id === txId);
    if (target && target.status === 'pending') {
      if (status === 'completed') {
        const users = this.getUsers();
        const uIdx = users.findIndex((u) => u.id === target.userId);
        if (uIdx >= 0) {
          const isCredit = target.type === 'deposit' || target.type === 'dividend' || target.type === 'investment_sell';
          if (!isCredit && users[uIdx].availableCash < target.amount) {
            throw new Error('Insufficient investor cash balance to authorize withdrawal.');
          }
          const nextCash = Number(
            (isCredit ? users[uIdx].availableCash + target.amount : users[uIdx].availableCash - target.amount).toFixed(2)
          );
          users[uIdx] = { ...users[uIdx], availableCash: nextCash };
          this.saveUsers(users);
          const cur = this.getCurrentUser();
          if (cur && cur.id === users[uIdx].id) {
            this.setCurrentUser(users[uIdx]);
          }
        }
      }
      target.status = status;
      target.notes = `${target.notes ? `${target.notes} — ` : ''}${
        status === 'completed' ? 'Authorized & granted by administrator.' : 'Declined by administrator.'
      }`;
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(txs));
      this.addAuditLog(
        this.getCurrentUser()?.email || 'system@kronbergcapital.com',
        status === 'completed' ? 'ADMIN_TX_AUTHORIZED' : 'ADMIN_TX_REJECTED',
        `Transaction ${target.referenceCode} (${txId}) marked as ${status}`
      );
    }
  },

  getAssets(): AssetOpportunity[] {
    const raw = localStorage.getItem(ASSETS_KEY);
    if (!raw) {
      localStorage.setItem(ASSETS_KEY, JSON.stringify(INITIAL_ASSETS));
      return INITIAL_ASSETS;
    }
    return JSON.parse(raw);
  },

  saveAssets(assets: AssetOpportunity[]) {
    localStorage.setItem(ASSETS_KEY, JSON.stringify(assets));
  },

  updateAssetPrice(assetId: string, newPrice: number) {
    const assets = this.getAssets();
    const asset = assets.find((a) => a.id === assetId);
    if (asset) {
      const oldPrice = asset.price;
      const change = newPrice - oldPrice;
      const changePercent = (change / oldPrice) * 100;
      asset.price = newPrice;
      asset.change24h = change;
      asset.change24hPercent = changePercent;
      asset.historicalData.push({ date: 'Updated', price: newPrice });
      this.saveAssets(assets);

      const holdings = this.getHoldings();
      holdings.forEach((h) => {
        if (h.assetId === assetId) {
          h.currentPrice = newPrice;
          h.currentValue = h.units * newPrice;
          h.unrealizedPnL = h.currentValue - h.totalInvested;
          h.unrealizedPnLPercent = (h.unrealizedPnL / h.totalInvested) * 100;
          h.lastUpdated = new Date().toISOString();
        }
      });
      this.saveHoldings(holdings);

      this.addAuditLog(
        this.getCurrentUser()?.email || 'system@kronbergcapital.com',
        'ASSET_PRICE_UPDATE',
        `Asset ${asset.symbol} revalued from $${oldPrice} to $${newPrice}`
      );
    }
  },

  getAuditLogs(): AuditLogItem[] {
    const raw = localStorage.getItem(AUDIT_KEY);
    if (!raw) {
      localStorage.setItem(AUDIT_KEY, JSON.stringify(DEFAULT_AUDIT));
      return DEFAULT_AUDIT;
    }
    return JSON.parse(raw).sort(
      (a: AuditLogItem, b: AuditLogItem) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  },

  addAuditLog(actorEmail: string, action: string, details: string) {
    const newLog: AuditLogItem = {
      id: `adt-${Date.now()}`,
      actorEmail,
      action,
      ipAddress: '185.199.108.153 (Client Session)',
      details,
      timestamp: new Date().toISOString(),
    };
    const logs = this.getAuditLogs();
    logs.unshift(newLog);
    localStorage.setItem(AUDIT_KEY, JSON.stringify(logs.slice(0, 100)));
  },

  getAnnouncements(): AnnouncementItem[] {
    const raw = localStorage.getItem(ANNOUNCEMENTS_KEY);
    if (!raw) {
      localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(DEFAULT_ANNOUNCEMENTS));
      return DEFAULT_ANNOUNCEMENTS;
    }
    return JSON.parse(raw);
  },

  addAnnouncement(item: Omit<AnnouncementItem, 'id' | 'createdAt'>) {
    const announcements = this.getAnnouncements();
    const newAnc: AnnouncementItem = {
      ...item,
      id: `anc-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    announcements.unshift(newAnc);
    localStorage.setItem(ANNOUNCEMENTS_KEY, JSON.stringify(announcements));
    return newAnc;
  },

  getNotifications(userId: string): NotificationItem[] {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    let items: NotificationItem[] = raw ? JSON.parse(raw) : [];
    if (!raw) {
      items = [
        {
          id: 'notif-1',
          userId,
          title: 'Institutional Verification Complete',
          message: 'Your Tier-1 accredited investor KYC credential has been validated by compliance.',
          type: 'kyc',
          timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
          read: false,
        },
        {
          id: 'notif-2',
          userId,
          title: 'Quarterly Rental Yield Credited',
          message: '£1,160.00 dividend received from Mayfair Grosvenor Commercial Reserve.',
          type: 'transaction',
          timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
          read: true,
        },
      ];
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(items));
    }
    return items.filter((n) => n.userId === userId);
  },

  markNotificationRead(id: string) {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) return;
    const items: NotificationItem[] = JSON.parse(raw);
    const target = items.find((i) => i.id === id);
    if (target) {
      target.read = true;
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(items));
    }
  },

  getWatchlist(): string[] {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) {
      const defaultWatchlist = ['cr-btc', 'cm-gold', 'eq-aapl', 're-mayfair', 'tb-pnw'];
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(defaultWatchlist));
      return defaultWatchlist;
    }
    return JSON.parse(raw);
  },

  toggleWatchlist(assetId: string): boolean {
    const list = this.getWatchlist();
    const idx = list.indexOf(assetId);
    let added = false;
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push(assetId);
      added = true;
    }
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(list));
    return added;
  },

  getManagedContracts(userId?: string): ManagedInvestmentContract[] {
    const raw = localStorage.getItem(MANAGED_CONTRACTS_KEY);
    let contracts: ManagedInvestmentContract[] = raw ? JSON.parse(raw) : [];
    if (userId) {
      contracts = contracts.filter((c) => c.userId === userId);
    }
    return contracts.sort(
      (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );
  },

  addManagedContract(
    contract: Omit<ManagedInvestmentContract, 'id' | 'startDate' | 'maturityDate' | 'status'>
  ): ManagedInvestmentContract {
    const now = new Date();
    const maturity = new Date(now.getTime() + contract.durationDays * 24 * 60 * 60 * 1000);
    const fullContract: ManagedInvestmentContract = {
      ...contract,
      id: `mng-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      startDate: now.toISOString(),
      maturityDate: maturity.toISOString(),
      status: 'active',
    };
    const contracts = this.getManagedContracts();
    contracts.unshift(fullContract);
    localStorage.setItem(MANAGED_CONTRACTS_KEY, JSON.stringify(contracts));
    return fullContract;
  },

  // ==========================================================================
  // ASYNC SUPABASE OPERATIONS (Automatic Fallback to Local Mode if Unconfigured)
  // ==========================================================================
  async fetchAssets(): Promise<AssetOpportunity[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getAssets();
    }
    try {
      const apiRes = await fetch('/api/assets');
      if (apiRes.ok) {
        const payload = (await apiRes.json()) as { assets?: AssetOpportunity[] };
        if (payload.assets && payload.assets.length > 0) {
          return payload.assets;
        }
      }
      const { data, error } = await supabase.from('assets').select('*').order('id');
      if (error || !data || data.length === 0) {
        return INITIAL_ASSETS;
      }
      return data.map((row) => mapAssetRow(row as Record<string, unknown>));
    } catch {
      return INITIAL_ASSETS;
    }
  },

  async fetchHoldings(userId: string): Promise<PortfolioHolding[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getHoldings(userId);
    }
    const { data, error } = await supabase
      .from('portfolio_holdings')
      .select('*')
      .eq('user_id', userId)
      .order('current_value', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapHoldingRow(row as Record<string, unknown>));
  },

  async fetchTransactions(userId: string): Promise<Transaction[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getTransactions(userId);
    }
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapTransactionRow(row as Record<string, unknown>));
  },

  async fetchNotifications(userId: string): Promise<NotificationItem[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getNotifications(userId);
    }
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapNotificationRow(row as Record<string, unknown>));
  },

  async fetchManagedContracts(userId: string): Promise<ManagedInvestmentContract[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getManagedContracts(userId);
    }
    const { data, error } = await supabase
      .from('managed_contracts')
      .select('*')
      .eq('user_id', userId)
      .order('start_date', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => mapContractRow(row as Record<string, unknown>));
  },

  async fetchAnnouncementsAsync(): Promise<AnnouncementItem[]> {
    if (!isSupabaseConfigured || !supabase) {
      return this.getAnnouncements();
    }
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map((row) => mapAnnouncementRow(row as Record<string, unknown>));
  },

  async markNotificationReadAsync(id: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      this.markNotificationRead(id);
      return;
    }
    await supabase.from('notifications').update({ read: true }).eq('id', id);
  },

  async executeDeposit(
    user: User,
    amount: number,
    method: string
  ): Promise<{ success: boolean; user?: User; transaction?: Transaction; error?: string }> {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { success: false, error: 'Deposit amount must be positive.' };
    }

    if (!isSupabaseConfigured || !supabase) {
      const refCode = `DEP-${Date.now().toString().slice(-6)}-VAULT`;
      const tx = this.addTransaction({
        userId: user.id,
        type: 'deposit',
        assetName: `Institutional Inbound Settlement (${method})`,
        amount: Number(amount.toFixed(2)),
        status: 'pending',
        paymentMethod: method,
        referenceCode: refCode,
        notes: 'Deposit request queued for administrator authorization & grant.',
      });
      return { success: true, user, transaction: tx };
    }

    const { data: txData, error } = await supabase.rpc('execute_deposit', {
      p_amount: Number(amount.toFixed(2)),
      p_method: method,
    });

    if (error || !txData) {
      return { success: false, error: error?.message || 'Deposit execution failed.' };
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    return {
      success: true,
      user: profileRow ? mapProfileRowToUser(profileRow as Record<string, unknown>) : user,
      transaction: mapTransactionRow(txData as Record<string, unknown>),
    };
  },

  async executeWithdrawal(
    user: User,
    amount: number,
    bank: string
  ): Promise<{ success: boolean; user?: User; transaction?: Transaction; error?: string }> {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { success: false, error: 'Withdrawal amount must be positive.' };
    }
    if (amount > user.availableCash) {
      return { success: false, error: 'Insufficient available cash balance.' };
    }

    if (!isSupabaseConfigured || !supabase) {
      const pendingOut = this.getTransactions(user.id)
        .filter((t) => t.type === 'withdrawal' && t.status === 'pending')
        .reduce((s, t) => s + t.amount, 0);
      if (user.availableCash - pendingOut < amount) {
        return { success: false, error: 'Insufficient unencumbered cash balance (pending withdrawals active).' };
      }
      const refCode = `WTH-${Date.now().toString().slice(-6)}-RED`;
      const tx = this.addTransaction({
        userId: user.id,
        type: 'withdrawal',
        assetName: `Capital Redemption (${bank.slice(0, 35)})`,
        amount: Number(amount.toFixed(2)),
        status: 'pending',
        paymentMethod: 'Fedwire / CHAPS Outbound',
        referenceCode: refCode,
        notes: `Outbound withdrawal to ${bank.slice(0, 45)} — awaiting administrator authorization & release.`,
      });
      return { success: true, user, transaction: tx };
    }

    const { data: txData, error } = await supabase.rpc('execute_withdrawal', {
      p_amount: Number(amount.toFixed(2)),
      p_bank: bank,
    });

    if (error || !txData) {
      return { success: false, error: error?.message || 'Withdrawal execution failed.' };
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    return {
      success: true,
      user: profileRow ? mapProfileRowToUser(profileRow as Record<string, unknown>) : user,
      transaction: mapTransactionRow(txData as Record<string, unknown>),
    };
  },

  async executeAssetOrder(
    user: User,
    asset: AssetOpportunity,
    amount: number
  ): Promise<{ success: boolean; user?: User; transaction?: Transaction; error?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      const calculatedUnits = amount / asset.price;
      const updatedUser: User = {
        ...user,
        availableCash: Number((user.availableCash - amount).toFixed(2)),
      };
      this.setCurrentUser(updatedUser);

      const holdings = this.getHoldings(user.id);
      const existing = holdings.find((h) => h.assetId === asset.id);
      if (existing) {
        const newUnits = existing.units + calculatedUnits;
        const newInvested = existing.totalInvested + amount;
        existing.units = newUnits;
        existing.totalInvested = newInvested;
        existing.avgBuyPrice = newInvested / newUnits;
        existing.currentPrice = asset.price;
        existing.currentValue = newUnits * asset.price;
        existing.unrealizedPnL = existing.currentValue - newInvested;
        existing.unrealizedPnLPercent = (existing.unrealizedPnL / newInvested) * 100;
        existing.lastUpdated = new Date().toISOString();
      } else {
        holdings.push({
          id: `hld-${Date.now()}`,
          userId: user.id,
          assetId: asset.id,
          assetSymbol: asset.symbol,
          assetName: asset.name,
          category: asset.category,
          units: calculatedUnits,
          avgBuyPrice: asset.price,
          currentPrice: asset.price,
          totalInvested: amount,
          currentValue: amount,
          unrealizedPnL: 0,
          unrealizedPnLPercent: 0,
          lastUpdated: new Date().toISOString(),
        });
      }
      this.saveHoldings(holdings);

      const refCode = `ORD-${Date.now().toString().slice(-6)}-${asset.symbol
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 4)
        .toUpperCase()}`;
      const tx = this.addTransaction({
        userId: user.id,
        type: 'investment_buy',
        assetSymbol: asset.symbol,
        assetName: asset.name,
        category: asset.category,
        amount,
        units: calculatedUnits,
        pricePerUnit: asset.price,
        status: 'completed',
        paymentMethod: 'Available Cash Reserve',
        referenceCode: refCode,
        notes: 'Subscription executed under Reg D / Institutional mandate.',
      });

      return { success: true, user: updatedUser, transaction: tx };
    }

    // Ensure catalog is seeded in Supabase before running atomic RPC
    await fetch('/api/assets').catch(() => null);

    const { data: txData, error } = await supabase.rpc('execute_asset_order', {
      p_asset_id: asset.id,
      p_amount: Number(amount.toFixed(2)),
    });

    if (error || !txData) {
      return { success: false, error: error?.message || 'Trade execution failed.' };
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    return {
      success: true,
      user: profileRow ? mapProfileRowToUser(profileRow as Record<string, unknown>) : user,
      transaction: mapTransactionRow(txData as Record<string, unknown>),
    };
  },

  async executeManagedContract(
    user: User,
    params: {
      accountType: IndexFundAccountType;
      tierName: string;
      planTitle: string;
      principalEur: number;
      usdCost: number;
      projectedFinalPayout: number;
      projectedProfit: number;
      dailyRatePercent: number;
      durationDays: number;
      eurToUsdRate: number;
    }
  ): Promise<{ success: boolean; user?: User; contract?: ManagedInvestmentContract; error?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      const refCode = `IDX-${Date.now().toString().slice(-6)}-${params.accountType.toUpperCase()}`;
      const updatedUser: User = {
        ...user,
        availableCash: Number((user.availableCash - params.usdCost).toFixed(2)),
      };
      this.setCurrentUser(updatedUser);

      const newContract = this.addManagedContract({
        userId: user.id,
        programType: 'index_fund',
        planTitle: params.planTitle,
        accountPlanType: params.accountType,
        tierName: params.tierName,
        currency: 'EUR',
        principalAmount: params.principalEur,
        projectedFinalPayout: params.projectedFinalPayout,
        projectedProfit: params.projectedProfit,
        dailyRatePercent: params.dailyRatePercent,
        durationDays: params.durationDays,
        referenceCode: refCode,
      });

      this.addTransaction({
        userId: user.id,
        type: 'investment_buy',
        assetSymbol: `IDX-${params.accountType.toUpperCase()}`,
        assetName: `Index Funds Collective Commodities — ${params.planTitle}`,
        category: 'commodities',
        amount: params.usdCost,
        units: 1,
        pricePerUnit: params.usdCost,
        status: 'completed',
        paymentMethod: `EUR/USD Managed Clearing (@ ${params.eurToUsdRate})`,
        referenceCode: refCode,
        notes: `€${params.principalEur.toLocaleString()} at ${params.dailyRatePercent}% daily for ${params.durationDays} days.`,
      });

      return { success: true, user: updatedUser, contract: newContract };
    }

    const { data: contractData, error } = await supabase.rpc('execute_managed_contract', {
      p_account_type: params.accountType,
      p_tier_name: params.tierName,
      p_plan_title: params.planTitle,
      p_principal_eur: params.principalEur,
      p_usd_cost: params.usdCost,
      p_projected_payout: params.projectedFinalPayout,
      p_projected_profit: params.projectedProfit,
      p_daily_rate: params.dailyRatePercent,
      p_duration_days: params.durationDays,
    });

    if (error || !contractData) {
      return { success: false, error: error?.message || 'Managed contract allocation failed.' };
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    return {
      success: true,
      user: profileRow ? mapProfileRowToUser(profileRow as Record<string, unknown>) : user,
      contract: mapContractRow(contractData as Record<string, unknown>),
    };
  },

  async submitAdvisoryInquiry(message: string): Promise<{ success: boolean; error?: string }> {
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      return { success: false, error: 'Please enter a brief outline of your advisory inquiry.' };
    }

    if (!isSupabaseConfigured || !supabase) {
      const current = this.getCurrentUser();
      if (current) {
        this.addAuditLog(current.email, 'ADVISORY_INQUIRY', trimmed.slice(0, 120));
      }
      return { success: true };
    }

    const token = await getAccessToken();
    if (!token) {
      return { success: false, error: 'Session expired. Please sign in again.' };
    }

    const res = await fetch('/api/support/advisory', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message: trimmed }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      return { success: false, error: errBody.error || 'Unable to submit inquiry.' };
    }
    return { success: true };
  },

  // ==========================================================================
  // ADMIN GOVERNANCE API WRAPPERS
  // ==========================================================================
  async fetchAdminDashboardData(): Promise<{
    users: User[];
    assets: AssetOpportunity[];
    transactions: Transaction[];
    announcements: AnnouncementItem[];
    auditLogs: AuditLogItem[];
    holdings: PortfolioHolding[];
    managedContracts: ManagedInvestmentContract[];
    warning?: string;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        users: this.getUsers(),
        assets: this.getAssets(),
        transactions: this.getTransactions(),
        announcements: this.getAnnouncements(),
        auditLogs: this.getAuditLogs(),
        holdings: this.getHoldings(),
        managedContracts: this.getManagedContracts(),
      };
    }

    const token = await getAccessToken();
    if (!token) {
      throw new Error('Authentication required for governance console.');
    }

    const res = await fetch('/api/admin/data', {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      const payload = (await res.json()) as {
        profiles: Record<string, unknown>[];
        assets: AssetOpportunity[];
        transactions: Record<string, unknown>[];
        announcements: Record<string, unknown>[];
        auditLogs: Record<string, unknown>[];
        holdings?: Record<string, unknown>[];
        managedContracts?: Record<string, unknown>[];
        serviceRoleConfigured?: boolean;
      };

      return {
        users: (payload.profiles || []).map(mapProfileRowToUser),
        assets: payload.assets && payload.assets.length > 0 ? payload.assets : INITIAL_ASSETS,
        transactions: (payload.transactions || []).map(mapTransactionRow),
        announcements: (payload.announcements || []).map(mapAnnouncementRow),
        auditLogs: (payload.auditLogs || []).map(mapAuditRow),
        holdings: (payload.holdings || []).map(mapHoldingRow),
        managedContracts: (payload.managedContracts || []).map(mapContractRow),
        warning:
          payload.serviceRoleConfigured === false
            ? 'Connected via Authenticated Supabase RLS/RPC mode. All balance edits, ROI credits, deposit/withdrawal authorizations, history & date changes, holdings, and contracts are active. (Add SUPABASE_SERVICE_ROLE_KEY in .env to also create/delete accounts or reset passwords from Admin.)'
            : undefined,
      };
    }

    // Fallback: direct RLS-authenticated Supabase queries (permitted when profiles.role = 'admin')
    const [profilesRes, assetsRes, txRes, ancRes, auditRes, holdingsRes, contractsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('assets').select('*').order('id', { ascending: true }),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(300),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(150),
      supabase.from('portfolio_holdings').select('*').order('last_updated', { ascending: false }),
      supabase.from('managed_contracts').select('*').order('start_date', { ascending: false }),
    ]);

    if (profilesRes.error) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || profilesRes.error.message || 'Failed to fetch governance ledger.');
    }

    const rawAssets = assetsRes.data || [];
    return {
      users: (profilesRes.data || []).map((r) => mapProfileRowToUser(r as Record<string, unknown>)),
      assets: rawAssets.length > 0 ? rawAssets.map((r) => mapAssetRow(r as Record<string, unknown>)) : INITIAL_ASSETS,
      transactions: (txRes.data || []).map((r) => mapTransactionRow(r as Record<string, unknown>)),
      announcements: (ancRes.data || []).map((r) => mapAnnouncementRow(r as Record<string, unknown>)),
      auditLogs: (auditRes.data || []).map((r) => mapAuditRow(r as Record<string, unknown>)),
      holdings: (holdingsRes.data || []).map((r) => mapHoldingRow(r as Record<string, unknown>)),
      managedContracts: (contractsRes.data || []).map((r) => mapContractRow(r as Record<string, unknown>)),
    };
  },

  async fetchUserFullAccountAdmin(userId: string): Promise<{
    user: User;
    holdings: PortfolioHolding[];
    transactions: Transaction[];
    managedContracts: ManagedInvestmentContract[];
    notifications: NotificationItem[];
  }> {
    if (!isSupabaseConfigured || !supabase) {
      const target = this.getUsers().find((u) => u.id === userId);
      if (!target) {
        throw new Error('Investor account not found.');
      }
      return {
        user: target,
        holdings: this.getHoldings(userId),
        transactions: this.getTransactions(userId),
        managedContracts: this.getManagedContracts(userId),
        notifications: this.getNotifications(userId),
      };
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token || ''}` },
    });

    if (res.ok) {
      const payload = (await res.json()) as {
        profile: Record<string, unknown>;
        holdings: Record<string, unknown>[];
        transactions: Record<string, unknown>[];
        managedContracts: Record<string, unknown>[];
        notifications: Record<string, unknown>[];
      };

      return {
        user: mapProfileRowToUser(payload.profile),
        holdings: (payload.holdings || []).map(mapHoldingRow),
        transactions: (payload.transactions || []).map(mapTransactionRow),
        managedContracts: (payload.managedContracts || []).map(mapContractRow),
        notifications: (payload.notifications || []).map(mapNotificationRow),
      };
    }

    // RLS fallback for admin inspection
    const [profileRes, holdingsRes, txRes, contractsRes, notifRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('portfolio_holdings').select('*').eq('user_id', userId).order('current_value', { ascending: false }),
      supabase.from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      supabase.from('managed_contracts').select('*').eq('user_id', userId).order('start_date', { ascending: false }),
      supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    ]);

    if (profileRes.error || !profileRes.data) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || profileRes.error?.message || 'Failed to fetch user account dossier.');
    }

    return {
      user: mapProfileRowToUser(profileRes.data as Record<string, unknown>),
      holdings: (holdingsRes.data || []).map((r) => mapHoldingRow(r as Record<string, unknown>)),
      transactions: (txRes.data || []).map((r) => mapTransactionRow(r as Record<string, unknown>)),
      managedContracts: (contractsRes.data || []).map((r) => mapContractRow(r as Record<string, unknown>)),
      notifications: (notifRes.data || []).map((r) => mapNotificationRow(r as Record<string, unknown>)),
    };
  },

  async adminUpdateUserAccount(
    userId: string,
    patch: Partial<{
      fullName: string;
      phone: string;
      country: string;
      role: 'user' | 'admin';
      isVerified: boolean;
      kycStatus: User['kycStatus'];
      kycDocumentType: string | null;
      twoFactorEnabled: boolean;
      referralCode: string | null;
      availableCash: number;
      createdAt: string;
    }>
  ): Promise<User> {
    if (!isSupabaseConfigured || !supabase) {
      const users = this.getUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx < 0) throw new Error('User not found.');

      const nextUser: User = {
        ...users[idx],
        ...(patch.fullName !== undefined ? { fullName: patch.fullName } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.country !== undefined ? { country: patch.country } : {}),
        ...(patch.role !== undefined ? { role: patch.role } : {}),
        ...(patch.isVerified !== undefined ? { isVerified: patch.isVerified } : {}),
        ...(patch.kycStatus !== undefined ? { kycStatus: patch.kycStatus } : {}),
        ...(patch.kycDocumentType !== undefined
          ? { kycDocumentType: patch.kycDocumentType || undefined }
          : {}),
        ...(patch.twoFactorEnabled !== undefined ? { twoFactorEnabled: patch.twoFactorEnabled } : {}),
        ...(patch.referralCode !== undefined ? { referralCode: patch.referralCode || undefined } : {}),
        ...(patch.availableCash !== undefined ? { availableCash: Number(patch.availableCash.toFixed(2)) } : {}),
        ...(patch.createdAt !== undefined ? { createdAt: patch.createdAt } : {}),
      };

      users[idx] = nextUser;
      this.saveUsers(users);
      const current = this.getCurrentUser();
      if (current && current.id === userId) {
        this.setCurrentUser(nextUser);
      }
      this.addAuditLog(
        current?.email || 'admin@kronbergcapital.com',
        'ADMIN_USER_ACCOUNT_EDIT',
        `Updated account ${nextUser.email} (Balance: $${nextUser.availableCash.toLocaleString()})`
      );
      return nextUser;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(patch),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to update investor account.');
    }

    const payload = (await res.json()) as { profile: Record<string, unknown> };
    return mapProfileRowToUser(payload.profile);
  },

  async adminCreateTransaction(
    userId: string,
    payload: {
      type: Transaction['type'];
      assetSymbol?: string;
      assetName: string;
      category?: Transaction['category'];
      amount: number;
      units?: number | null;
      pricePerUnit?: number | null;
      status: Transaction['status'];
      paymentMethod: string;
      referenceCode?: string;
      timestamp?: string;
      notes?: string;
      applyToBalance?: boolean;
    }
  ): Promise<Transaction> {
    if (!isSupabaseConfigured || !supabase) {
      const fullTx: Transaction = {
        id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId,
        type: payload.type,
        assetSymbol: payload.assetSymbol || undefined,
        assetName: payload.assetName,
        category: payload.category,
        amount: Number(payload.amount.toFixed(2)),
        units: payload.units ?? undefined,
        pricePerUnit: payload.pricePerUnit ?? undefined,
        status: payload.status,
        paymentMethod: payload.paymentMethod || 'Institutional Admin Ledger',
        referenceCode: payload.referenceCode?.trim() || `ADM-${Date.now().toString().slice(-6)}`,
        timestamp: payload.timestamp || new Date().toISOString(),
        notes: payload.notes || undefined,
      };
      const txs = this.getTransactions();
      txs.unshift(fullTx);
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(txs));

      if (payload.applyToBalance && payload.status === 'completed') {
        const users = this.getUsers();
        const uIdx = users.findIndex((u) => u.id === userId);
        if (uIdx >= 0) {
          const delta =
            payload.type === 'deposit' || payload.type === 'dividend' || payload.type === 'investment_sell'
              ? payload.amount
              : -payload.amount;
          users[uIdx] = {
            ...users[uIdx],
            availableCash: Math.max(0, Number((users[uIdx].availableCash + delta).toFixed(2))),
          };
          this.saveUsers(users);
          const cur = this.getCurrentUser();
          if (cur && cur.id === userId) this.setCurrentUser(users[uIdx]);
        }
      }

      this.addAuditLog(
        this.getCurrentUser()?.email || 'admin@kronbergcapital.com',
        'ADMIN_TX_CREATED',
        `Created ${fullTx.type} (${fullTx.referenceCode}) $${fullTx.amount.toLocaleString()}`
      );
      return fullTx;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ userId, ...payload }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to create transaction.');
    }

    const data = (await res.json()) as { transaction: Record<string, unknown> };
    return mapTransactionRow(data.transaction);
  },

  async adminUpdateTransaction(
    txId: string,
    patch: Partial<{
      type: Transaction['type'];
      assetSymbol: string | null;
      assetName: string;
      category: Transaction['category'] | null;
      amount: number;
      units: number | null;
      pricePerUnit: number | null;
      status: Transaction['status'];
      paymentMethod: string;
      referenceCode: string;
      timestamp: string;
      notes: string | null;
    }>
  ): Promise<Transaction> {
    if (!isSupabaseConfigured || !supabase) {
      const txs = this.getTransactions();
      const idx = txs.findIndex((t) => t.id === txId);
      if (idx < 0) throw new Error('Transaction not found.');

      const updated: Transaction = {
        ...txs[idx],
        ...(patch.type !== undefined ? { type: patch.type } : {}),
        ...(patch.assetSymbol !== undefined ? { assetSymbol: patch.assetSymbol || undefined } : {}),
        ...(patch.assetName !== undefined ? { assetName: patch.assetName } : {}),
        ...(patch.category !== undefined ? { category: patch.category || undefined } : {}),
        ...(patch.amount !== undefined ? { amount: Number(patch.amount.toFixed(2)) } : {}),
        ...(patch.units !== undefined ? { units: patch.units ?? undefined } : {}),
        ...(patch.pricePerUnit !== undefined ? { pricePerUnit: patch.pricePerUnit ?? undefined } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.paymentMethod !== undefined ? { paymentMethod: patch.paymentMethod } : {}),
        ...(patch.referenceCode !== undefined ? { referenceCode: patch.referenceCode } : {}),
        ...(patch.timestamp !== undefined ? { timestamp: patch.timestamp } : {}),
        ...(patch.notes !== undefined ? { notes: patch.notes || undefined } : {}),
      };
      txs[idx] = updated;
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(txs));
      this.addAuditLog(
        this.getCurrentUser()?.email || 'admin@kronbergcapital.com',
        'ADMIN_TX_EDITED',
        `Modified transaction ${updated.referenceCode} ($${updated.amount.toLocaleString()})`
      );
      return updated;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/transactions/${encodeURIComponent(txId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(patch),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to update transaction.');
    }

    const data = (await res.json()) as { transaction: Record<string, unknown> };
    return mapTransactionRow(data.transaction);
  },

  async adminDeleteTransaction(txId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const next = this.getTransactions().filter((t) => t.id !== txId);
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(next));
      this.addAuditLog(
        this.getCurrentUser()?.email || 'admin@kronbergcapital.com',
        'ADMIN_TX_DELETED',
        `Deleted transaction ${txId}`
      );
      return;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/transactions/${encodeURIComponent(txId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token || ''}` },
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to delete transaction.');
    }
  },

  async adminUpsertHolding(
    userId: string,
    payload: {
      assetId: string;
      units: number;
      avgBuyPrice: number;
      currentPrice?: number;
      totalInvested?: number;
      currentValue?: number;
      unrealizedPnL?: number;
      unrealizedPnLPercent?: number;
      lastUpdated?: string;
    }
  ): Promise<PortfolioHolding> {
    if (!isSupabaseConfigured || !supabase) {
      const asset = this.getAssets().find((a) => a.id === payload.assetId);
      if (!asset) throw new Error('Asset not found.');
      const holdings = this.getHoldings();
      const idx = holdings.findIndex((h) => h.userId === userId && h.assetId === payload.assetId);
      const totalInvested = payload.totalInvested ?? Number((payload.units * payload.avgBuyPrice).toFixed(2));
      let currentPrice = payload.currentPrice ?? asset.price;
      let currentValue = payload.currentValue ?? Number((payload.units * currentPrice).toFixed(2));
      if (payload.currentValue === undefined && payload.unrealizedPnLPercent !== undefined) {
        const targetPnl = Number((totalInvested * (payload.unrealizedPnLPercent / 100)).toFixed(2));
        currentValue = Math.max(0, Number((totalInvested + targetPnl).toFixed(2)));
        if (payload.units > 0) currentPrice = Number((currentValue / payload.units).toFixed(4));
      } else if (payload.currentValue === undefined && payload.unrealizedPnL !== undefined) {
        currentValue = Math.max(0, Number((totalInvested + payload.unrealizedPnL).toFixed(2)));
        if (payload.units > 0) currentPrice = Number((currentValue / payload.units).toFixed(4));
      }
      const unrealizedPnL = Number((currentValue - totalInvested).toFixed(2));
      const unrealizedPnLPercent = totalInvested > 0 ? Number(((unrealizedPnL / totalInvested) * 100).toFixed(4)) : 0;

      const record: PortfolioHolding = {
        id: idx >= 0 ? holdings[idx].id : `hld-${Date.now()}`,
        userId,
        assetId: asset.id,
        assetSymbol: asset.symbol,
        assetName: asset.name,
        category: asset.category,
        units: payload.units,
        avgBuyPrice: payload.avgBuyPrice,
        currentPrice,
        totalInvested,
        currentValue,
        unrealizedPnL,
        unrealizedPnLPercent,
        lastUpdated: payload.lastUpdated || new Date().toISOString(),
      };
      if (idx >= 0) holdings[idx] = record;
      else holdings.unshift(record);
      this.saveHoldings(holdings);
      return record;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/holdings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ userId, ...payload }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to save portfolio holding.');
    }

    const data = (await res.json()) as { holding: Record<string, unknown> };
    return mapHoldingRow(data.holding);
  },

  async adminUpdateHolding(
    holdingId: string,
    patch: {
      units?: number;
      avgBuyPrice?: number;
      currentPrice?: number;
      totalInvested?: number;
      currentValue?: number;
      unrealizedPnL?: number;
      unrealizedPnLPercent?: number;
      lastUpdated?: string;
    }
  ): Promise<PortfolioHolding> {
    if (!isSupabaseConfigured || !supabase) {
      const holdings = this.getHoldings();
      const idx = holdings.findIndex((h) => h.id === holdingId);
      if (idx < 0) throw new Error('Holding not found.');
      const cur = holdings[idx];
      const units = patch.units ?? cur.units;
      const avgBuyPrice = patch.avgBuyPrice ?? cur.avgBuyPrice;
      const totalInvested = patch.totalInvested ?? Number((units * avgBuyPrice).toFixed(2));
      let currentPrice = patch.currentPrice ?? cur.currentPrice;
      let currentValue = patch.currentValue ?? Number((units * currentPrice).toFixed(2));
      if (patch.currentValue === undefined && patch.unrealizedPnLPercent !== undefined) {
        const targetPnl = Number((totalInvested * (patch.unrealizedPnLPercent / 100)).toFixed(2));
        currentValue = Math.max(0, Number((totalInvested + targetPnl).toFixed(2)));
        if (units > 0) currentPrice = Number((currentValue / units).toFixed(4));
      } else if (patch.currentValue === undefined && patch.unrealizedPnL !== undefined) {
        currentValue = Math.max(0, Number((totalInvested + patch.unrealizedPnL).toFixed(2)));
        if (units > 0) currentPrice = Number((currentValue / units).toFixed(4));
      }
      const unrealizedPnL = Number((currentValue - totalInvested).toFixed(2));
      const unrealizedPnLPercent = totalInvested > 0 ? Number(((unrealizedPnL / totalInvested) * 100).toFixed(4)) : 0;

      const updated: PortfolioHolding = {
        ...cur,
        units,
        avgBuyPrice,
        currentPrice,
        totalInvested,
        currentValue,
        unrealizedPnL,
        unrealizedPnLPercent,
        lastUpdated: patch.lastUpdated || new Date().toISOString(),
      };
      holdings[idx] = updated;
      this.saveHoldings(holdings);
      return updated;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/holdings/${encodeURIComponent(holdingId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(patch),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to update holding.');
    }

    const data = (await res.json()) as { holding: Record<string, unknown> };
    return mapHoldingRow(data.holding);
  },

  async adminDeleteHolding(holdingId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const next = this.getHoldings().filter((h) => h.id !== holdingId);
      this.saveHoldings(next);
      return;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/holdings/${encodeURIComponent(holdingId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token || ''}` },
    });
    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to delete holding.');
    }
  },

  async adminCreateManagedContract(
    userId: string,
    payload: {
      accountPlanType: IndexFundAccountType;
      tierName: string;
      planTitle: string;
      principalAmount: number;
      dailyRatePercent: number;
      durationDays: number;
      projectedFinalPayout?: number;
      projectedProfit?: number;
      startDate?: string;
      maturityDate?: string;
      status?: 'active' | 'matured';
      referenceCode?: string;
    }
  ): Promise<ManagedInvestmentContract> {
    if (!isSupabaseConfigured || !supabase) {
      const start = payload.startDate ? new Date(payload.startDate) : new Date();
      const maturity = payload.maturityDate
        ? new Date(payload.maturityDate)
        : new Date(start.getTime() + payload.durationDays * 24 * 60 * 60 * 1000);
      const projectedProfit =
        payload.projectedProfit ??
        Number((payload.principalAmount * (payload.dailyRatePercent / 100) * payload.durationDays).toFixed(2));
      const projectedFinalPayout =
        payload.projectedFinalPayout ?? Number((payload.principalAmount + projectedProfit).toFixed(2));

      const record: ManagedInvestmentContract = {
        id: `mng-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId,
        programType: 'index_fund',
        planTitle: payload.planTitle,
        accountPlanType: payload.accountPlanType,
        tierName: payload.tierName,
        currency: 'EUR',
        principalAmount: Number(payload.principalAmount.toFixed(2)),
        projectedFinalPayout,
        projectedProfit,
        dailyRatePercent: payload.dailyRatePercent,
        durationDays: payload.durationDays,
        startDate: start.toISOString(),
        maturityDate: maturity.toISOString(),
        status: payload.status || 'active',
        referenceCode:
          payload.referenceCode?.trim() || `IDX-${Date.now().toString().slice(-6)}-${payload.accountPlanType.toUpperCase()}`,
      };
      const contracts = this.getManagedContracts();
      contracts.unshift(record);
      localStorage.setItem(MANAGED_CONTRACTS_KEY, JSON.stringify(contracts));
      return record;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/contracts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ userId, ...payload }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to create Index Fund contract.');
    }

    const data = (await res.json()) as { contract: Record<string, unknown> };
    return mapContractRow(data.contract);
  },

  async adminUpdateManagedContract(
    contractId: string,
    patch: Partial<Omit<ManagedInvestmentContract, 'id' | 'userId' | 'programType' | 'currency'>>
  ): Promise<ManagedInvestmentContract> {
    if (!isSupabaseConfigured || !supabase) {
      const contracts = this.getManagedContracts();
      const idx = contracts.findIndex((c) => c.id === contractId);
      if (idx < 0) throw new Error('Contract not found.');
      const updated: ManagedInvestmentContract = {
        ...contracts[idx],
        ...patch,
      };
      contracts[idx] = updated;
      localStorage.setItem(MANAGED_CONTRACTS_KEY, JSON.stringify(contracts));
      return updated;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/contracts/${encodeURIComponent(contractId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(patch),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to update Index Fund contract.');
    }

    const data = (await res.json()) as { contract: Record<string, unknown> };
    return mapContractRow(data.contract);
  },

  async adminDeleteManagedContract(contractId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const next = this.getManagedContracts().filter((c) => c.id !== contractId);
      localStorage.setItem(MANAGED_CONTRACTS_KEY, JSON.stringify(next));
      return;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/contracts/${encodeURIComponent(contractId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token || ''}` },
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to delete contract.');
    }
  },

  async adminSendNotification(
    userId: string,
    title: string,
    message: string,
    type: NotificationItem['type'] = 'announcement'
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const existing = this.getNotifications(userId);
      const raw = localStorage.getItem(NOTIFICATIONS_KEY);
      const all: NotificationItem[] = raw ? JSON.parse(raw) : existing;
      all.unshift({
        id: `notif-${Date.now()}`,
        userId,
        title,
        message,
        type,
        timestamp: new Date().toISOString(),
        read: false,
      });
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(all));
      return;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ userId, title, message, type }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to send notification.');
    }
  },

  async adminRevalueAsset(assetId: string, newPrice: number): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      this.updateAssetPrice(assetId, newPrice);
      return;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/assets/revalue', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ assetId, newPrice }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to revalue asset.');
    }
  },

  async adminUpdateTransactionStatus(txId: string, status: 'completed' | 'rejected'): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      this.updateTransactionStatus(txId, status);
      return;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/transactions/status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ txId, status }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to update transaction status.');
    }
  },

  async adminCreateAnnouncement(item: Omit<AnnouncementItem, 'id' | 'createdAt'>): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      this.addAnnouncement(item);
      return;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(item),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to publish announcement.');
    }
  },

  async adminCreateUserAccount(payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    country?: string;
    role: 'user' | 'admin';
    availableCash: number;
    seedDemoPortfolio?: boolean;
  }): Promise<User> {
    if (!isSupabaseConfigured || !supabase) {
      const users = this.getUsers();
      const email = payload.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === email)) {
        throw new Error('An account with this email already exists.');
      }
      const newUser: User = {
        id: `usr-${Date.now()}`,
        fullName: payload.fullName.trim(),
        email,
        phone: payload.phone?.trim() || '',
        country: payload.country?.trim() || 'United Kingdom',
        role: payload.role,
        isVerified: true,
        kycStatus: 'verified',
        twoFactorEnabled: false,
        createdAt: new Date().toISOString(),
        availableCash: Number(payload.availableCash.toFixed(2)),
      };
      users.push(newUser);
      this.saveUsers(users);

      if (payload.seedDemoPortfolio) {
        const allHoldings = this.getHoldings();
        const seededHoldings: PortfolioHolding[] = DEFAULT_HOLDINGS.map((h, idx) => ({
          ...h,
          id: `hld-${Date.now()}-${idx}`,
          userId: newUser.id,
          lastUpdated: new Date().toISOString(),
        }));
        this.saveHoldings([...allHoldings, ...seededHoldings]);

        const existingTxs = this.getTransactions();
        const seededTxs: Transaction[] = DEFAULT_TRANSACTIONS.slice(0, 2).map((tx, idx) => ({
          ...tx,
          id: `tx-${Date.now()}-${idx}`,
          userId: newUser.id,
          referenceCode: `KCG-DEMO-${Math.floor(100000 + Math.random() * 900000)}`,
        }));
        localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify([...seededTxs, ...existingTxs]));

        const existingContracts = this.getManagedContracts();
        const seededContract: ManagedInvestmentContract = {
          id: `mfc-${Date.now()}`,
          userId: newUser.id,
          programType: 'index_fund',
          planTitle: 'Personal Account — Tier 2',
          accountPlanType: 'personal',
          tierName: 'Tier 2',
          currency: 'EUR',
          principalAmount: 3000,
          projectedFinalPayout: 3735,
          projectedProfit: 735,
          dailyRatePercent: 3.5,
          durationDays: 7,
          startDate: new Date(Date.now() - 86400000 * 2).toISOString(),
          maturityDate: new Date(Date.now() + 86400000 * 5).toISOString(),
          status: 'active',
          referenceCode: `KCG-IDX-${Math.floor(100000 + Math.random() * 900000)}`,
        };
        localStorage.setItem(MANAGED_CONTRACTS_KEY, JSON.stringify([seededContract, ...existingContracts]));
      }

      this.addAuditLog(
        this.getCurrentUser()?.email || 'admin@kronbergcapital.com',
        'ADMIN_USER_CREATED',
        `Provisioned ${payload.role.toUpperCase()} account ${email}`
      );
      return newUser;
    }

    const token = await getAccessToken();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to create investor account.');
    }

    const body = (await res.json()) as { profile: Record<string, unknown> };
    return mapProfileRowToUser(body.profile);
  },

  async adminUpdateUserPassword(userId: string, password: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      this.addAuditLog(
        this.getCurrentUser()?.email || 'admin@kronbergcapital.com',
        'ADMIN_PASSWORD_RESET',
        `Updated local preview password for account ${userId}`
      );
      return;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`,
      },
      body: JSON.stringify({ password }),
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to update investor password.');
    }
  },

  async adminDeleteUserAccount(userId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const next = this.getUsers().filter((u) => u.id !== userId);
      this.saveUsers(next);
      return;
    }

    const token = await getAccessToken();
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token || ''}` },
    });

    if (!res.ok) {
      const errBody = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Failed to delete investor account.');
    }
  },
};

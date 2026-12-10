import React, { useState, useEffect } from 'react';
import {
  Shield,
  AlertCircle,
  Search,
  Plus,
  RefreshCw,
  Sliders,
  Check,
  X,
  Edit3,
  Trash2,
  Send,
  Layers,
  Wallet,
  Briefcase,
  History,
  Eye,
  EyeOff,
  UserPlus,
  KeyRound,
  Clock,
} from 'lucide-react';
import {
  User,
  AssetOpportunity,
  Transaction,
  AnnouncementItem,
  AuditLogItem,
  KycStatus,
  PortfolioHolding,
  ManagedInvestmentContract,
  IndexFundAccountType,
  NotificationItem,
} from '../types';
import { storage } from '../services/storage';
import { auth } from '../services/auth';
import { useTranslation } from '../services/i18n';
import { INDEX_FUND_TIERS } from '../services/managedFundsData';

interface AdminDashboardProps {
  currentUser: User;
  onNavigateHome: () => void;
  onCurrentUserUpdated?: (user: User) => void;
}

const EUR_TO_USD_RATE = 1.08;

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

function toIsoFromLocal(localValue: string): string {
  const d = new Date(localValue);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  onNavigateHome,
  onCurrentUserUpdated,
}) => {
  const { tr } = useTranslation();
  const [activeTab, setActiveTab] = useState<'users' | 'assets' | 'transactions' | 'announcements' | 'audit'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [assets, setAssets] = useState<AssetOpportunity[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [allHoldings, setAllHoldings] = useState<PortfolioHolding[]>([]);
  const [allContracts, setAllContracts] = useState<ManagedInvestmentContract[]>([]);
  const [searchUser, setSearchUser] = useState<string>('');
  const [quickSelectUserId, setQuickSelectUserId] = useState<string>('');

  // Asset price edit state
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [newAssetPrice, setNewAssetPrice] = useState<string>('');

  // Announcement state
  const [newAncTitle, setNewAncTitle] = useState<string>('');
  const [newAncContent, setNewAncContent] = useState<string>('');
  const [newAncCategory, setNewAncCategory] = useState<string>('Market Intelligence');
  const [ancSuccessMsg, setAncSuccessMsg] = useState<string | null>(null);

  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminWarning, setAdminWarning] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);

  // Selected User Account Inspector / Editor Modal
  const [managedUser, setManagedUser] = useState<User | null>(null);
  const [userSubTab, setUserSubTab] = useState<'account' | 'transactions' | 'holdings' | 'contracts'>('account');
  const [userHoldings, setUserHoldings] = useState<PortfolioHolding[]>([]);
  const [userTransactions, setUserTransactions] = useState<Transaction[]>([]);
  const [userContracts, setUserContracts] = useState<ManagedInvestmentContract[]>([]);
  const [userModalBusy, setUserModalBusy] = useState<boolean>(false);

  // Account edit fields
  const [editFullName, setEditFullName] = useState<string>('');
  const [editEmail, setEditEmail] = useState<string>('');
  const [editAvatar, setEditAvatar] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editCountry, setEditCountry] = useState<string>('');
  const [editRole, setEditRole] = useState<'user' | 'admin'>('user');
  const [editKycStatus, setEditKycStatus] = useState<KycStatus>('unsubmitted');
  const [editKycDocumentType, setEditKycDocumentType] = useState<string>('');
  const [editKycSubmittedAt, setEditKycSubmittedAt] = useState<string>('');
  const [editIsVerified, setEditIsVerified] = useState<boolean>(false);
  const [editTwoFactor, setEditTwoFactor] = useState<boolean>(false);
  const [editCash, setEditCash] = useState<string>('0');
  const [targetTotalBalance, setTargetTotalBalance] = useState<string>('');
  const [editReferral, setEditReferral] = useState<string>('');
  const [editCreatedAt, setEditCreatedAt] = useState<string>('');

  // Quick ROI / Profit Credit state
  const [roiCreditMode, setRoiCreditMode] = useState<'dollar' | 'percent'>('dollar');
  const [roiCreditValue, setRoiCreditValue] = useState<string>('1500');
  const [roiCreditLabel, setRoiCreditLabel] = useState<string>('Institutional ROI Yield Distribution');
  const [roiCreditDate, setRoiCreditDate] = useState<string>(() => toDateTimeLocal(new Date().toISOString()));

  // Send Notification to User
  const [notifTitle, setNotifTitle] = useState<string>('');
  const [notifMessage, setNotifMessage] = useState<string>('');
  const [notifType, setNotifType] = useState<NotificationItem['type']>('announcement');

  // Direct Password Reset & Account Deletion Confirmation inside Dossier
  const [resetPwdValue, setResetPwdValue] = useState<string>('');
  const [showResetPwd, setShowResetPwd] = useState<boolean>(false);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<boolean>(false);

  // Create / Edit Transaction Modal (shared across global & per-user view)
  const [txModalOpen, setTxModalOpen] = useState<boolean>(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txUserId, setTxUserId] = useState<string>('');
  const [txType, setTxType] = useState<Transaction['type']>('deposit');
  const [txAssetSymbol, setTxAssetSymbol] = useState<string>('');
  const [txAssetName, setTxAssetName] = useState<string>('Institutional Wire Settlement');
  const [txAmount, setTxAmount] = useState<string>('10000');
  const [txUnits, setTxUnits] = useState<string>('');
  const [txPricePerUnit, setTxPricePerUnit] = useState<string>('');
  const [txStatus, setTxStatus] = useState<Transaction['status']>('completed');
  const [txMethod, setTxMethod] = useState<string>('CHAPS / SWIFT Interbank');
  const [txRefCode, setTxRefCode] = useState<string>('');
  const [txTimestamp, setTxTimestamp] = useState<string>('');
  const [txNotes, setTxNotes] = useState<string>('');
  const [txApplyBalance, setTxApplyBalance] = useState<boolean>(false);

  // Holding Create / Edit state (including direct ROI % & Profit $)
  const [holdingAssetId, setHoldingAssetId] = useState<string>('');
  const [holdingUnits, setHoldingUnits] = useState<string>('10');
  const [holdingAvgPrice, setHoldingAvgPrice] = useState<string>('1000');
  const [holdingCurrentPrice, setHoldingCurrentPrice] = useState<string>('1100');
  const [holdingProfitUsd, setHoldingProfitUsd] = useState<string>('1000');
  const [holdingRoiPct, setHoldingRoiPct] = useState<string>('10');
  const [holdingLastUpdated, setHoldingLastUpdated] = useState<string>('');
  const [editingHoldingId, setEditingHoldingId] = useState<string | null>(null);

  // Contract Create / Edit state
  const [editingContractId, setEditingContractId] = useState<string | null>(null);
  const [cPlanType, setCPlanType] = useState<IndexFundAccountType>('personal');
  const [cTierName, setCTierName] = useState<string>('Tier 1');
  const [cPlanTitle, setCPlanTitle] = useState<string>('Personal Account — Tier 1');
  const [cPrincipal, setCPrincipal] = useState<string>('500');
  const [cDailyRate, setCDailyRate] = useState<string>('3');
  const [cTotalRoiPct, setCTotalRoiPct] = useState<string>('21');
  const [cDuration, setCDuration] = useState<string>('7');
  const [cProjectedProfit, setCProjectedProfit] = useState<string>('105');
  const [cProjectedPayout, setCProjectedPayout] = useState<string>('605');
  const [cStartDate, setCStartDate] = useState<string>('');
  const [cMaturityDate, setCMaturityDate] = useState<string>('');
  const [cStatus, setCStatus] = useState<'active' | 'matured'>('active');
  const [cRefCode, setCRefCode] = useState<string>('');

  // Create Investor Account Modal state
  const [createUserModalOpen, setCreateUserModalOpen] = useState<boolean>(false);
  const [newAccName, setNewAccName] = useState<string>('');
  const [newAccEmail, setNewAccEmail] = useState<string>('');
  const [newAccPassword, setNewAccPassword] = useState<string>('');
  const [showNewAccPassword, setShowNewAccPassword] = useState<boolean>(false);
  const [newAccPhone, setNewAccPhone] = useState<string>('');
  const [newAccCountry, setNewAccCountry] = useState<string>('United Kingdom');
  const [newAccRole, setNewAccRole] = useState<'user' | 'admin'>('user');
  const [newAccCash, setNewAccCash] = useState<string>('0');
  const [newAccSeedDemo, setNewAccSeedDemo] = useState<boolean>(true);
  const [createUserBusy, setCreateUserBusy] = useState<boolean>(false);

  const flashSuccess = (msg: string) => {
    setAdminSuccess(msg);
    setTimeout(() => setAdminSuccess(null), 4000);
  };

  const loadAllData = async () => {
    setAdminError(null);
    try {
      const data = await storage.fetchAdminDashboardData();
      setUsers(data.users);
      setAssets(data.assets);
      setTransactions(data.transactions);
      setAnnouncements(data.announcements);
      setAuditLogs(data.auditLogs);
      setAllHoldings(data.holdings);
      setAllContracts(data.managedContracts);
      setAdminWarning(data.warning || null);
      if (!holdingAssetId && data.assets.length > 0) {
        setHoldingAssetId(data.assets[0].id);
      }
      if (!quickSelectUserId && data.users.length > 0) {
        const preferred = data.users.find((u) => u.id !== currentUser.id) || data.users[0];
        setQuickSelectUserId(preferred.id);
      }
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to synchronize governance ledger.');
    }
  };

  useEffect(() => {
    if (currentUser.role === 'admin') {
      void loadAllData();
    }
  }, [currentUser.role]);

  const computeUserTotals = (
    targetCash: number,
    holdingsList: PortfolioHolding[],
    contractsList: ManagedInvestmentContract[]
  ) => {
    const holdingsValue = holdingsList.reduce((sum, h) => sum + h.currentValue, 0);
    const holdingsInvested = holdingsList.reduce((sum, h) => sum + h.totalInvested, 0);
    const holdingsPnL = holdingsValue - holdingsInvested;
    const holdingsRoiPct = holdingsInvested > 0 ? (holdingsPnL / holdingsInvested) * 100 : 0;
    const activeContractsEur = contractsList
      .filter((c) => c.status === 'active')
      .reduce((sum, c) => sum + c.principalAmount, 0);
    const activeContractsUsd = Number((activeContractsEur * EUR_TO_USD_RATE).toFixed(2));
    const totalBalance = Number((targetCash + holdingsValue + activeContractsUsd).toFixed(2));
    const projectedIndexProfitEur = contractsList.reduce((sum, c) => sum + c.projectedProfit, 0);
    return {
      holdingsValue,
      holdingsInvested,
      holdingsPnL,
      holdingsRoiPct,
      activeContractsEur,
      activeContractsUsd,
      totalBalance,
      projectedIndexProfitEur,
    };
  };

  const openManageUserModal = async (targetUser: User, subTab: 'account' | 'transactions' | 'holdings' | 'contracts' = 'account') => {
    setAdminError(null);
    setUserSubTab(subTab);
    setQuickSelectUserId(targetUser.id);
    setManagedUser(targetUser);
    setEditFullName(targetUser.fullName);
    setEditEmail(targetUser.email);
    setEditAvatar(targetUser.avatar || '');
    setEditPhone(targetUser.phone);
    setEditCountry(targetUser.country);
    setEditRole(targetUser.role);
    setEditKycStatus(targetUser.kycStatus);
    setEditKycDocumentType(targetUser.kycDocumentType || '');
    setEditKycSubmittedAt(toDateTimeLocal(targetUser.kycSubmittedAt || ''));
    setEditIsVerified(targetUser.isVerified);
    setEditTwoFactor(targetUser.twoFactorEnabled);
    setEditCash(targetUser.availableCash.toString());
    const initTotals = computeUserTotals(
      targetUser.availableCash,
      allHoldings.filter((h) => h.userId === targetUser.id),
      allContracts.filter((c) => c.userId === targetUser.id)
    );
    setTargetTotalBalance(initTotals.totalBalance.toFixed(2));
    setEditReferral(targetUser.referralCode || '');
    setEditCreatedAt(toDateTimeLocal(targetUser.createdAt));
    setRoiCreditDate(toDateTimeLocal(new Date().toISOString()));
    setEditingHoldingId(null);
    setEditingContractId(null);
    setHoldingLastUpdated(toDateTimeLocal(new Date().toISOString()));
    setCStartDate(toDateTimeLocal(new Date().toISOString()));
    setCMaturityDate(toDateTimeLocal(new Date(Date.now() + 7 * 86400000).toISOString()));
    setResetPwdValue('');
    setShowResetPwd(false);
    setConfirmDeleteUser(false);

    setUserModalBusy(true);
    try {
      const dossier = await storage.fetchUserFullAccountAdmin(targetUser.id);
      setManagedUser(dossier.user);
      setEditCash(dossier.user.availableCash.toString());
      setUserHoldings(dossier.holdings);
      setUserTransactions(dossier.transactions);
      setUserContracts(dossier.managedContracts);
      const totals = computeUserTotals(dossier.user.availableCash, dossier.holdings, dossier.managedContracts);
      setTargetTotalBalance(totals.totalBalance.toFixed(2));
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to load user account dossier.');
    } finally {
      setUserModalBusy(false);
    }
  };

  const refreshManagedUserDossier = async (userId: string) => {
    const dossier = await storage.fetchUserFullAccountAdmin(userId);
    setManagedUser(dossier.user);
    if (dossier.user.id === currentUser.id && onCurrentUserUpdated) {
      onCurrentUserUpdated(dossier.user);
    }
    setEditFullName(dossier.user.fullName);
    setEditEmail(dossier.user.email);
    setEditAvatar(dossier.user.avatar || '');
    setEditPhone(dossier.user.phone);
    setEditCountry(dossier.user.country);
    setEditRole(dossier.user.role);
    setEditKycStatus(dossier.user.kycStatus);
    setEditKycDocumentType(dossier.user.kycDocumentType || '');
    setEditKycSubmittedAt(toDateTimeLocal(dossier.user.kycSubmittedAt || ''));
    setEditIsVerified(dossier.user.isVerified);
    setEditTwoFactor(dossier.user.twoFactorEnabled);
    setEditCash(dossier.user.availableCash.toString());
    const totals = computeUserTotals(dossier.user.availableCash, dossier.holdings, dossier.managedContracts);
    setTargetTotalBalance(totals.totalBalance.toFixed(2));
    setEditReferral(dossier.user.referralCode || '');
    setEditCreatedAt(toDateTimeLocal(dossier.user.createdAt));
    setUserHoldings(dossier.holdings);
    setUserTransactions(dossier.transactions);
    setUserContracts(dossier.managedContracts);
    await loadAllData();
  };

  if (currentUser.role !== 'admin') {
    return (
      <div className="py-20 bg-[#EEE9DF] dark:bg-[#1B2632] text-center max-w-lg mx-auto px-4 space-y-4">
        <Shield className="w-12 h-12 text-rose-600 dark:text-rose-400 mx-auto" />
        <h2 className="text-2xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
          {tr('Access Restricted: Administrator Credentials Required')}
        </h2>
        <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
          {tr('This account does not have the administrator role. Administrator access must be assigned by the system owner.')}
        </p>
        <button
          onClick={onNavigateHome}
          className="px-5 py-2.5 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
        >
          {tr('Return Home')}
        </button>
      </div>
    );
  }

  // KYC Quick Decision
  const handleKycDecision = async (userId: string, decision: KycStatus) => {
    setAdminError(null);
    try {
      await auth.updateKycStatus(userId, decision);
      await loadAllData();
      flashSuccess(`KYC status updated to ${decision.toUpperCase()}.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to update KYC decision.');
    }
  };

  // Save Full User Account Edits
  const handleSaveUserAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser) return;
    setAdminError(null);
    const parsedCash = Number(editCash);
    if (!Number.isFinite(parsedCash) || parsedCash < 0) {
      setAdminError('Available cash must be a valid non-negative number.');
      return;
    }

    setUserModalBusy(true);
    try {
      await storage.adminUpdateUserAccount(managedUser.id, {
        fullName: editFullName.trim(),
        email: editEmail.trim().toLowerCase(),
        avatar: editAvatar.trim() || null,
        phone: editPhone.trim(),
        country: editCountry.trim(),
        role: editRole,
        kycStatus: editKycStatus,
        kycDocumentType: editKycDocumentType.trim() || null,
        kycSubmittedAt: editKycSubmittedAt ? toIsoFromLocal(editKycSubmittedAt) : null,
        isVerified: editIsVerified,
        twoFactorEnabled: editTwoFactor,
        availableCash: parsedCash,
        referralCode: editReferral.trim() || null,
        createdAt: editCreatedAt ? toIsoFromLocal(editCreatedAt) : managedUser.createdAt,
      });
      await refreshManagedUserDossier(managedUser.id);
      flashSuccess(`Account updated for ${editFullName}.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save user account changes.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Apply Exact Target Total Balance ($ USD)
  const handleApplyTargetTotalBalance = async () => {
    if (!managedUser) return;
    setAdminError(null);
    const target = Number(targetTotalBalance);
    if (!Number.isFinite(target) || target < 0) {
      setAdminError('Target Total Balance must be a valid non-negative amount.');
      return;
    }
    const totals = computeUserTotals(Number(editCash) || 0, userHoldings, userContracts);
    const lockedAssetsUsd = totals.holdingsValue + totals.activeContractsUsd;
    if (target < lockedAssetsUsd) {
      setAdminError(
        `Target Total ($${target.toLocaleString()}) is below current Holdings + Index Principal ($${lockedAssetsUsd.toLocaleString()}). Reduce holdings/contracts first or set Total >= $${lockedAssetsUsd.toLocaleString()}.`
      );
      return;
    }
    const nextCash = Number((target - lockedAssetsUsd).toFixed(2));
    setEditCash(nextCash.toFixed(2));
    setUserModalBusy(true);
    try {
      await storage.adminUpdateUserAccount(managedUser.id, { availableCash: nextCash });
      await refreshManagedUserDossier(managedUser.id);
      flashSuccess(`Total Portfolio Balance set to $${target.toLocaleString()} (Cash Reserve adjusted to $${nextCash.toLocaleString()}).`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to apply target total balance.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Quick Credit ROI / Profit to Investor Cash Balance & Dated Transaction History
  const handleCreditRoiAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser) return;
    setAdminError(null);
    const val = Number(roiCreditValue);
    if (!Number.isFinite(val) || val <= 0) {
      setAdminError('ROI / profit adjustment value must be greater than zero.');
      return;
    }

    const totals = computeUserTotals(managedUser.availableCash, userHoldings, userContracts);
    const basePortfolio = totals.totalBalance;
    const creditUsd =
      roiCreditMode === 'percent' ? Number((basePortfolio * (val / 100)).toFixed(2)) : Number(val.toFixed(2));

    if (creditUsd <= 0) {
      setAdminError('Calculated ROI credit must be greater than $0.00.');
      return;
    }

    setUserModalBusy(true);
    try {
      await storage.adminCreateTransaction(managedUser.id, {
        type: 'dividend',
        assetSymbol: 'KCG-ROI',
        assetName: roiCreditLabel.trim() || 'Institutional ROI Yield Distribution',
        amount: creditUsd,
        status: 'completed',
        paymentMethod: 'Kronberg Yield Settlement Desk',
        referenceCode: `ROI-${Date.now().toString().slice(-6)}`,
        timestamp: roiCreditDate ? toIsoFromLocal(roiCreditDate) : new Date().toISOString(),
        notes:
          roiCreditMode === 'percent'
            ? `${val}% ROI distribution applied across $${basePortfolio.toLocaleString()} portfolio`
            : 'Direct admin ROI / profit distribution',
        applyToBalance: true,
      });
      await refreshManagedUserDossier(managedUser.id);
      flashSuccess(`Credited $${creditUsd.toLocaleString()} ROI profit to ${managedUser.fullName}'s balance & history.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to credit ROI distribution.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Send Custom User Notification
  const handleSendUserNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser || !notifTitle.trim() || !notifMessage.trim()) return;
    setAdminError(null);
    setUserModalBusy(true);
    try {
      await storage.adminSendNotification(managedUser.id, notifTitle.trim(), notifMessage.trim(), notifType);
      setNotifTitle('');
      setNotifMessage('');
      flashSuccess(`Notification dispatched to ${managedUser.email}.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to send notification.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Open Create / Edit Transaction Modal
  const openCreateTxModal = (targetUserId?: string) => {
    setEditingTx(null);
    setTxUserId(targetUserId || users[0]?.id || '');
    setTxType('deposit');
    setTxAssetSymbol('');
    setTxAssetName('Institutional Wire Settlement');
    setTxAmount('10000');
    setTxUnits('');
    setTxPricePerUnit('');
    setTxStatus('completed');
    setTxMethod('CHAPS / SWIFT Interbank');
    setTxRefCode(`ADM-${Date.now().toString().slice(-6)}`);
    setTxTimestamp(toDateTimeLocal(new Date().toISOString()));
    setTxNotes('');
    setTxApplyBalance(true);
    setTxModalOpen(true);
  };

  const openEditTxModal = (tx: Transaction) => {
    setEditingTx(tx);
    setTxUserId(tx.userId);
    setTxType(tx.type);
    setTxAssetSymbol(tx.assetSymbol || '');
    setTxAssetName(tx.assetName);
    setTxAmount(tx.amount.toString());
    setTxUnits(tx.units !== undefined ? tx.units.toString() : '');
    setTxPricePerUnit(tx.pricePerUnit !== undefined ? tx.pricePerUnit.toString() : '');
    setTxStatus(tx.status);
    setTxMethod(tx.paymentMethod);
    setTxRefCode(tx.referenceCode);
    setTxTimestamp(toDateTimeLocal(tx.timestamp));
    setTxNotes(tx.notes || '');
    setTxApplyBalance(false);
    setTxModalOpen(true);
  };

  const handleSaveTransactionModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    const amountNum = Number(txAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setAdminError('Transaction amount must be positive.');
      return;
    }

    const isoTime = txTimestamp ? toIsoFromLocal(txTimestamp) : new Date().toISOString();
    const unitsNum = txUnits.trim() !== '' ? Number(txUnits) : null;
    const priceNum = txPricePerUnit.trim() !== '' ? Number(txPricePerUnit) : null;

    try {
      if (editingTx) {
        await storage.adminUpdateTransaction(editingTx.id, {
          type: txType,
          assetSymbol: txAssetSymbol.trim() || null,
          assetName: txAssetName.trim(),
          amount: amountNum,
          units: unitsNum,
          pricePerUnit: priceNum,
          status: txStatus,
          paymentMethod: txMethod.trim(),
          referenceCode: txRefCode.trim(),
          timestamp: isoTime,
          notes: txNotes.trim() || null,
        });
        flashSuccess(`Transaction ${txRefCode} updated.`);
      } else {
        await storage.adminCreateTransaction(txUserId, {
          type: txType,
          assetSymbol: txAssetSymbol.trim() || undefined,
          assetName: txAssetName.trim(),
          amount: amountNum,
          units: unitsNum,
          pricePerUnit: priceNum,
          status: txStatus,
          paymentMethod: txMethod.trim(),
          referenceCode: txRefCode.trim(),
          timestamp: isoTime,
          notes: txNotes.trim() || undefined,
          applyToBalance: txApplyBalance,
        });
        flashSuccess(`Transaction ${txRefCode} created.`);
      }

      setTxModalOpen(false);
      if (managedUser) {
        await refreshManagedUserDossier(managedUser.id);
      } else {
        await loadAllData();
      }
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save transaction.');
    }
  };

  const handleDeleteTransaction = async (txId: string) => {
    setAdminError(null);
    try {
      await storage.adminDeleteTransaction(txId);
      if (managedUser) {
        await refreshManagedUserDossier(managedUser.id);
      } else {
        await loadAllData();
      }
      flashSuccess('Transaction deleted from ledger.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to delete transaction.');
    }
  };

  // Holding ROI / Profit sync helpers
  const syncHoldingFromPrices = (uStr: string, avgStr: string, curStr: string) => {
    const u = Number(uStr);
    const avg = Number(avgStr);
    const cur = Number(curStr);
    if (Number.isFinite(u) && u > 0 && Number.isFinite(avg) && avg > 0 && Number.isFinite(cur) && cur > 0) {
      const inv = u * avg;
      const val = u * cur;
      const pnl = val - inv;
      const pct = inv > 0 ? (pnl / inv) * 100 : 0;
      setHoldingProfitUsd(pnl.toFixed(2));
      setHoldingRoiPct(pct.toFixed(2));
    }
  };

  const syncHoldingFromRoiPct = (pctStr: string) => {
    setHoldingRoiPct(pctStr);
    const u = Number(holdingUnits);
    const avg = Number(holdingAvgPrice);
    const pct = Number(pctStr);
    if (Number.isFinite(u) && u > 0 && Number.isFinite(avg) && avg > 0 && Number.isFinite(pct)) {
      const inv = u * avg;
      const pnl = inv * (pct / 100);
      const val = Math.max(0, inv + pnl);
      setHoldingProfitUsd(pnl.toFixed(2));
      setHoldingCurrentPrice((val / u).toFixed(4));
    }
  };

  const syncHoldingFromProfitUsd = (profitStr: string) => {
    setHoldingProfitUsd(profitStr);
    const u = Number(holdingUnits);
    const avg = Number(holdingAvgPrice);
    const pnl = Number(profitStr);
    if (Number.isFinite(u) && u > 0 && Number.isFinite(avg) && avg > 0 && Number.isFinite(pnl)) {
      const inv = u * avg;
      const val = Math.max(0, inv + pnl);
      const pct = inv > 0 ? (pnl / inv) * 100 : 0;
      setHoldingRoiPct(pct.toFixed(2));
      setHoldingCurrentPrice((val / u).toFixed(4));
    }
  };

  // Holding Save / Delete
  const handleSaveHolding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser) return;
    setAdminError(null);
    const units = Number(holdingUnits);
    const avgPrice = Number(holdingAvgPrice);
    const curPrice = Number(holdingCurrentPrice);
    if (!Number.isFinite(units) || units < 0 || !Number.isFinite(avgPrice) || avgPrice <= 0 || !Number.isFinite(curPrice) || curPrice <= 0) {
      setAdminError('Holding units and prices must be valid numbers.');
      return;
    }

    const totalInvested = Number((units * avgPrice).toFixed(2));
    const currentValue = Number((units * curPrice).toFixed(2));
    const lastUpdatedIso = holdingLastUpdated ? toIsoFromLocal(holdingLastUpdated) : new Date().toISOString();

    setUserModalBusy(true);
    try {
      if (editingHoldingId) {
        await storage.adminUpdateHolding(editingHoldingId, {
          units,
          avgBuyPrice: avgPrice,
          currentPrice: curPrice,
          totalInvested,
          currentValue,
          lastUpdated: lastUpdatedIso,
        });
        setEditingHoldingId(null);
        flashSuccess('Portfolio holding & ROI updated.');
      } else {
        await storage.adminUpsertHolding(managedUser.id, {
          assetId: holdingAssetId,
          units,
          avgBuyPrice: avgPrice,
          currentPrice: curPrice,
          totalInvested,
          currentValue,
          lastUpdated: lastUpdatedIso,
        });
        flashSuccess('Portfolio holding saved.');
      }
      await refreshManagedUserDossier(managedUser.id);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save holding.');
    } finally {
      setUserModalBusy(false);
    }
  };

  const handleDeleteHolding = async (holdingId: string) => {
    if (!managedUser) return;
    setAdminError(null);
    setUserModalBusy(true);
    try {
      await storage.adminDeleteHolding(holdingId);
      await refreshManagedUserDossier(managedUser.id);
      flashSuccess('Portfolio holding removed.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to delete holding.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Contract Save / Delete + ROI calculation helpers
  const syncContractFromRate = (principalStr: string, rateStr: string, daysStr: string) => {
    const p = Number(principalStr);
    const r = Number(rateStr);
    const d = Math.round(Number(daysStr));
    if (Number.isFinite(p) && p > 0 && Number.isFinite(r) && r >= 0 && Number.isFinite(d) && d > 0) {
      const totalRoi = r * d;
      const profit = Number((p * (totalRoi / 100)).toFixed(2));
      setCTotalRoiPct(totalRoi.toFixed(2));
      setCProjectedProfit(profit.toFixed(2));
      setCProjectedPayout((p + profit).toFixed(2));
    }
  };

  const syncContractFromTotalRoi = (totalRoiStr: string) => {
    setCTotalRoiPct(totalRoiStr);
    const p = Number(cPrincipal);
    const d = Math.round(Number(cDuration));
    const totalRoi = Number(totalRoiStr);
    if (Number.isFinite(p) && p > 0 && Number.isFinite(d) && d > 0 && Number.isFinite(totalRoi)) {
      const daily = totalRoi / d;
      const profit = Number((p * (totalRoi / 100)).toFixed(2));
      setCDailyRate(daily.toFixed(4));
      setCProjectedProfit(profit.toFixed(2));
      setCProjectedPayout((p + profit).toFixed(2));
    }
  };

  const handleApplyTierPreset = (tierId: string) => {
    const tier = INDEX_FUND_TIERS.find((t) => t.id === tierId);
    if (!tier) return;
    setCPlanType(tier.accountType);
    setCTierName(tier.tierName);
    setCPlanTitle(`${tier.accountLabel} — ${tier.tierName}`);
    setCPrincipal(tier.investment.toString());
    setCDailyRate(tier.dailyRatePercent.toString());
    setCDuration(tier.durationDays.toString());
    const totalRoi = Number((tier.dailyRatePercent * tier.durationDays).toFixed(2));
    setCTotalRoiPct(totalRoi.toString());
    const profit = Number((tier.investment * (tier.dailyRatePercent / 100) * tier.durationDays).toFixed(2));
    setCProjectedProfit(profit.toString());
    setCProjectedPayout(Number((tier.investment + profit).toFixed(2)).toString());
    const start = new Date();
    setCStartDate(toDateTimeLocal(start.toISOString()));
    setCMaturityDate(toDateTimeLocal(new Date(start.getTime() + tier.durationDays * 86400000).toISOString()));
  };

  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser) return;
    setAdminError(null);
    const principal = Number(cPrincipal);
    const rate = Number(cDailyRate);
    const days = Math.round(Number(cDuration));
    const profit = Number(cProjectedProfit);
    const payout = Number(cProjectedPayout);
    if (!Number.isFinite(principal) || principal <= 0 || !Number.isFinite(rate) || !Number.isFinite(days) || days <= 0) {
      setAdminError('Contract principal, daily rate, and duration must be valid positive numbers.');
      return;
    }

    const startIso = cStartDate ? toIsoFromLocal(cStartDate) : new Date().toISOString();
    const matIso = cMaturityDate
      ? toIsoFromLocal(cMaturityDate)
      : new Date(new Date(startIso).getTime() + days * 86400000).toISOString();

    setUserModalBusy(true);
    try {
      if (editingContractId) {
        await storage.adminUpdateManagedContract(editingContractId, {
          accountPlanType: cPlanType,
          tierName: cTierName.trim(),
          planTitle: cPlanTitle.trim(),
          principalAmount: principal,
          dailyRatePercent: rate,
          durationDays: days,
          projectedProfit: profit,
          projectedFinalPayout: payout,
          startDate: startIso,
          maturityDate: matIso,
          status: cStatus,
          referenceCode: cRefCode.trim(),
        });
        setEditingContractId(null);
        flashSuccess('Index Fund contract updated.');
      } else {
        await storage.adminCreateManagedContract(managedUser.id, {
          accountPlanType: cPlanType,
          tierName: cTierName.trim(),
          planTitle: cPlanTitle.trim(),
          principalAmount: principal,
          dailyRatePercent: rate,
          durationDays: days,
          projectedProfit: profit,
          projectedFinalPayout: payout,
          startDate: startIso,
          maturityDate: matIso,
          status: cStatus,
          referenceCode: cRefCode.trim() || undefined,
        });
        flashSuccess('Index Fund contract created.');
      }
      await refreshManagedUserDossier(managedUser.id);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save Index Fund contract.');
    } finally {
      setUserModalBusy(false);
    }
  };

  const handleDeleteContract = async (contractId: string) => {
    if (!managedUser) return;
    setAdminError(null);
    setUserModalBusy(true);
    try {
      await storage.adminDeleteManagedContract(contractId);
      await refreshManagedUserDossier(managedUser.id);
      flashSuccess('Index Fund contract deleted.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to delete contract.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Asset Price Update
  const handleSaveAssetPrice = async (assetId: string) => {
    const val = parseFloat(newAssetPrice);
    if (!val || val <= 0) return;
    setAdminError(null);
    try {
      await storage.adminRevalueAsset(assetId, val);
      setEditingAssetId(null);
      setNewAssetPrice('');
      await loadAllData();
      flashSuccess('Asset NAV revalued across investor portfolios.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to revalue asset.');
    }
  };

  // Authorize & Grant or Decline Pending Deposit / Withdrawal Request
  const handleTxStatusUpdate = async (txId: string, status: 'completed' | 'rejected') => {
    setAdminError(null);
    try {
      await storage.adminUpdateTransactionStatus(txId, status);
      if (managedUser) {
        await refreshManagedUserDossier(managedUser.id);
      } else {
        await loadAllData();
      }
      flashSuccess(
        status === 'completed'
          ? 'Request authorized, granted, and settled onto investor balance.'
          : 'Pending request declined.'
      );
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to authorize or update transaction.');
    }
  };

  // Direct Admin Password Reset for Investor Account
  const handleAdminResetUserPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managedUser) return;
    if (resetPwdValue.length < 8) {
      setAdminError('New password must be at least 8 characters long.');
      return;
    }
    setAdminError(null);
    setUserModalBusy(true);
    try {
      await storage.adminUpdateUserPassword(managedUser.id, resetPwdValue);
      setResetPwdValue('');
      flashSuccess(`Password updated for ${managedUser.email}.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to update investor password.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Direct Admin Account Deletion
  const handleAdminDeleteUser = async () => {
    if (!managedUser || managedUser.id === currentUser.id) return;
    setAdminError(null);
    setUserModalBusy(true);
    try {
      const deletedEmail = managedUser.email;
      await storage.adminDeleteUserAccount(managedUser.id);
      setManagedUser(null);
      setConfirmDeleteUser(false);
      await loadAllData();
      flashSuccess(`Account ${deletedEmail} permanently removed.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to delete investor account.');
    } finally {
      setUserModalBusy(false);
    }
  };

  // Create Announcement
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAncTitle || !newAncContent) return;
    setAdminError(null);

    try {
      await storage.adminCreateAnnouncement({
        title: newAncTitle,
        content: newAncContent,
        category: newAncCategory,
        priority: 'high',
      });

      setNewAncTitle('');
      setNewAncContent('');
      setAncSuccessMsg('Announcement published to all institutional investor dashboards.');
      setTimeout(() => setAncSuccessMsg(null), 3000);
      await loadAllData();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to publish announcement.');
    }
  };

  const handleCreateUserAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    const cash = parseFloat(newAccCash);
    if (!newAccName.trim() || !newAccEmail.trim() || newAccPassword.length < 8 || Number.isNaN(cash) || cash < 0) {
      setAdminError('Name, valid email, 8+ char password, and non-negative cash balance are required.');
      return;
    }

    setCreateUserBusy(true);
    try {
      await storage.adminCreateUserAccount({
        fullName: newAccName.trim(),
        email: newAccEmail.trim().toLowerCase(),
        password: newAccPassword,
        phone: newAccPhone.trim(),
        country: newAccCountry.trim() || 'United Kingdom',
        role: newAccRole,
        availableCash: cash,
        seedDemoPortfolio: newAccSeedDemo,
      });
      setCreateUserModalOpen(false);
      setNewAccName('');
      setNewAccEmail('');
      setNewAccPassword('');
      setNewAccPhone('');
      await loadAllData();
      flashSuccess('New account created and provisioned.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setCreateUserBusy(false);
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(searchUser.toLowerCase()) ||
      u.email.toLowerCase().includes(searchUser.toLowerCase()) ||
      u.country.toLowerCase().includes(searchUser.toLowerCase())
  );

  const pendingKycCount = users.filter((u) => u.kycStatus === 'pending').length;
  const pendingRequests = transactions.filter((t) => t.status === 'pending');
  const totalUserCash = users.reduce((sum, u) => sum + u.availableCash, 0);
  const totalIndexPrincipalEur = allContracts.reduce((sum, c) => sum + c.principalAmount, 0);

  return (
    <div className="py-8 bg-[#EEE9DF] dark:bg-[#1B2632] text-[#1B2632] dark:text-[#EEE9DF] min-h-[calc(100vh-80px)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FFB162] to-[#D97F43] flex items-center justify-center text-[#1B2632] font-bold shadow-lg">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                  {tr('Executive Governance & Administration Console')}
                </h1>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#A35139]/15 dark:bg-[#A35139]/35 text-[#A35139] dark:text-[#FFB162] font-bold border border-[#A35139]/40">
                  ADMIN CLEARANCE
                </span>
              </div>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-0.5">
                Full account oversight, balance digits, transaction manipulation, contract dates, and NAV revaluation
              </p>
            </div>
          </div>

          <button
            onClick={loadAllData}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/30 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
            <span>{tr('Sync Ledger')}</span>
          </button>
        </div>

        {adminError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800/50 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="min-w-0 break-words">{adminError}</span>
          </div>
        )}

        {adminWarning && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/50 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="min-w-0 break-words">{adminWarning}</span>
          </div>
        )}

        {adminSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800/50 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span className="min-w-0 break-words">{adminSuccess}</span>
          </div>
        )}

        {/* Quick Investor Account Selector Bar — Always Visible */}
        <div className="w-full min-w-0 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#1B2632] via-[#2C3B4D] to-[#37495F] text-[#EEE9DF] border border-[#FFB162]/40 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#FFB162] block">
              Direct Multi-Account Control ({users.length} Registered Accounts)
            </span>
            <h2 className="break-words text-base sm:text-lg font-display font-bold text-[#EEE9DF]">
              Select Any Investor Account to Edit Balance, Total Balance, ROI, Holdings & History Dates
            </h2>
          </div>

          <div className="w-full min-w-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:w-[460px] lg:flex-none">
            <select
              value={quickSelectUserId}
              onChange={(e) => setQuickSelectUserId(e.target.value)}
              className="w-full min-w-0 max-w-full flex-1 px-3 py-2.5 rounded-xl bg-[#141D26] border border-[#FFB162]/40 text-xs text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
            >
              {users.length === 0 ? (
                <option value="">No accounts loaded — click Sync Ledger</option>
              ) : (
                users.map((u) => {
                  const uTotals = computeUserTotals(
                    u.availableCash,
                    allHoldings.filter((h) => h.userId === u.id),
                    allContracts.filter((c) => c.userId === u.id)
                  );
                  return (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.email}) — Total: ${uTotals.totalBalance.toLocaleString()} [{u.role.toUpperCase()}]
                    </option>
                  );
                })
              )}
            </select>
            <button
              type="button"
              disabled={users.length === 0}
              onClick={() => {
                const target = users.find((u) => u.id === quickSelectUserId) || users[0];
                if (target) void openManageUserModal(target, 'account');
              }}
              className="w-full min-w-0 sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Edit Selected Account</span>
            </button>
          </div>
        </div>

        {/* Dedicated Pending Deposit & Withdrawal Authorization Queue */}
        {pendingRequests.length > 0 && (
          <div className="p-5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-600/50 space-y-4 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-display font-bold text-amber-950 dark:text-amber-200">
                    Pending Treasury Authorization Queue ({pendingRequests.length})
                  </h3>
                  <p className="text-xs text-amber-800 dark:text-amber-300/90">
                    Authorize &amp; Grant to settle funds directly onto investor cash balances, or Decline to reject.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('transactions')}
                className="text-xs font-semibold text-amber-800 dark:text-amber-300 underline self-start sm:self-auto cursor-pointer"
              >
                Open Full Ledger
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl bg-[#FAF7F2] dark:bg-[#141D26] border border-amber-200 dark:border-amber-700/40">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-amber-200/80 dark:border-amber-800/40 bg-amber-100/60 dark:bg-[#1B2632]">
                  <tr>
                    <th className="py-2.5 px-3">Ref</th>
                    <th className="py-2.5 px-3">Investor</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Method / Details</th>
                    <th className="py-2.5 px-3">Requested Date</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-right">Authorization Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
                  {pendingRequests.map((tx) => {
                    const owner = users.find((u) => u.id === tx.userId);
                    return (
                      <tr key={tx.id} className="hover:bg-amber-50/70 dark:hover:bg-[#2C3B4D]/40 transition-colors">
                        <td className="py-3 px-3 font-mono font-semibold text-[#A35139] dark:text-[#FFB162]">
                          {tx.referenceCode}
                        </td>
                        <td className="py-3 px-3">
                          {owner ? (
                            <button
                              type="button"
                              onClick={() => void openManageUserModal(owner, 'transactions')}
                              className="text-left hover:underline cursor-pointer"
                            >
                              <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] block">{owner.fullName}</span>
                              <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{owner.email}</span>
                            </button>
                          ) : (
                            <span className="font-mono text-[11px]">{tx.userId}</span>
                          )}
                        </td>
                        <td className="py-3 px-3 capitalize font-semibold">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                              tx.type === 'deposit'
                                ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {tx.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 max-w-xs truncate text-[#2C3B4D] dark:text-[#C9C1B1]">
                          {tx.paymentMethod}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                          {new Date(tx.timestamp).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                          ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleTxStatusUpdate(tx.id, 'completed')}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1 cursor-pointer shadow-sm"
                          >
                            <Check className="w-3 h-3" />
                            <span>Authorize &amp; Grant</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTxStatusUpdate(tx.id, 'rejected')}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/70 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700/50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Decline</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Executive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-1">
            <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
              Aggregated Investor Cash
            </span>
            <p className="text-2xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
              ${totalUserCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <span className="text-xs text-emerald-700 dark:text-emerald-400">
              {allHoldings.length} Custodial Holdings
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-1">
            <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
              Registered Investor Accounts
            </span>
            <p className="text-2xl font-bold font-tabular text-[#A35139] dark:text-[#FFB162]">
              {users.length} Active Accounts
            </p>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
              {pendingKycCount} Pending KYC Review
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-1">
            <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
              Managed Index Contracts
            </span>
            <p className="text-2xl font-bold font-tabular text-amber-700 dark:text-amber-400">
              €{totalIndexPrincipalEur.toLocaleString()}
            </p>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
              {allContracts.length} Active / Matured Mandates
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-1">
            <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 uppercase tracking-wider block">
              Ledger Transactions
            </span>
            <p className="text-2xl font-bold font-tabular text-[#1B2632] dark:text-[#EEE9DF]">
              {transactions.length} Entries
            </p>
            <span className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{assets.length} Listed Assets</span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 overflow-x-auto py-2 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 text-xs font-medium scrollbar-none">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'users'
                ? 'bg-[#1B2632] text-white dark:bg-[#2C3B4D] dark:text-[#FFB162] font-semibold border border-[#1B2632] dark:border-[#FFB162]/50'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Investor Directory & Account Editor')} ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('assets')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'assets'
                ? 'bg-[#1B2632] text-white dark:bg-[#2C3B4D] dark:text-[#FFB162] font-semibold border border-[#1B2632] dark:border-[#FFB162]/50'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Asset Revaluation & Offerings')} ({assets.length})
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'transactions'
                ? 'bg-[#1B2632] text-white dark:bg-[#2C3B4D] dark:text-[#FFB162] font-semibold border border-[#1B2632] dark:border-[#FFB162]/50'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Transactions Manipulation & Clearing')} ({transactions.length})
          </button>
          <button
            onClick={() => setActiveTab('announcements')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'announcements'
                ? 'bg-[#1B2632] text-white dark:bg-[#2C3B4D] dark:text-[#FFB162] font-semibold border border-[#1B2632] dark:border-[#FFB162]/50'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Broadcasts & Content')}
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'audit'
                ? 'bg-[#1B2632] text-white dark:bg-[#2C3B4D] dark:text-[#FFB162] font-semibold border border-[#1B2632] dark:border-[#FFB162]/50'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {tr('Audit Logs')} ({auditLogs.length})
          </button>
        </div>

        {/* ================================================================ */}
        {/* TAB 1: INVESTOR DIRECTORY & FULL ACCOUNT MANAGER                  */}
        {/* ================================================================ */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-display font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  Registered Investor Accounts & Governance Control
                </h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  Click any investor row or "Manage / Edit" to modify Cash Balance, Total Balance, ROI %, Holdings, Index Fund Contracts, and Transaction History Dates.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-72">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by name, email, or country..."
                    value={searchUser}
                    onChange={(e) => setSearchUser(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF] focus:outline-none focus:border-[#FFB162]"
                  />
                </div>
                <button
                  onClick={() => {
                    setAdminError(null);
                    setCreateUserModalOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Investor Account</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 shadow-sm dark:shadow-none">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-[#141D26]">
                  <tr>
                    <th className="py-3.5 px-4">Manage & Investor</th>
                    <th className="py-3.5 px-4">Contact & Country</th>
                    <th className="py-3.5 px-4">Role & KYC</th>
                    <th className="py-3.5 px-4 text-right">Cash Reserve</th>
                    <th className="py-3.5 px-4 text-right">Total Balance & ROI</th>
                    <th className="py-3.5 px-4 text-right">Compliance Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 px-4 text-center text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                        No investor accounts matched your search. Click &ldquo;Sync Ledger&rdquo; above to refresh registered accounts.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const uHoldings = allHoldings.filter((h) => h.userId === u.id);
                      const uContracts = allContracts.filter((c) => c.userId === u.id);
                      const uTotals = computeUserTotals(u.availableCash, uHoldings, uContracts);
                      return (
                        <tr
                          key={u.id}
                          onClick={() => openManageUserModal(u, 'account')}
                          className="hover:bg-[#E5DFD3] dark:hover:bg-[#37495F]/60 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void openManageUserModal(u, 'account');
                                }}
                                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632] hover:brightness-110 inline-flex items-center gap-1 cursor-pointer shrink-0 shadow-sm"
                              >
                                <Sliders className="w-3 h-3" />
                                <span>Manage</span>
                              </button>
                              <div>
                                <span className="font-semibold text-[#1B2632] dark:text-[#EEE9DF] block">
                                  {u.fullName}
                                  {u.id === currentUser.id && (
                                    <span className="ml-1.5 text-[10px] font-mono text-[#A35139] dark:text-[#FFB162]">
                                      (You)
                                    </span>
                                  )}
                                </span>
                                <span className="text-[10px] font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                                  Joined {new Date(u.createdAt).toLocaleDateString()} · {uHoldings.length} Hold · {uContracts.length} Index
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#2C3B4D] dark:text-[#C9C1B1]">
                            <span className="block">{u.email}</span>
                            <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                              {u.country} {u.phone ? `· ${u.phone}` : ''}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 space-y-1">
                            <span className="font-mono uppercase text-[10px] px-2 py-0.5 rounded bg-[#FFB162]/15 text-[#A35139] dark:text-[#FFB162] font-semibold mr-1.5">
                              {u.role}
                            </span>
                            <span
                              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                                u.kycStatus === 'verified'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40'
                                  : u.kycStatus === 'pending'
                                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40'
                                  : 'bg-slate-100 dark:bg-slate-800 text-[#2C3B4D] dark:text-[#C9C1B1]'
                              }`}
                            >
                              {u.kycStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                            ${u.availableCash.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-right font-tabular">
                            <span className="font-bold text-[#A35139] dark:text-[#FFB162] block">
                              ${uTotals.totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                            <span
                              className={`text-[10px] font-mono ${
                                uTotals.holdingsRoiPct >= 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              Holdings ROI: {uTotals.holdingsRoiPct >= 0 ? '+' : ''}
                              {uTotals.holdingsRoiPct.toFixed(2)}%
                            </span>
                          </td>
                          <td
                            className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => openManageUserModal(u, 'transactions')}
                              className="px-2 py-1 rounded text-[10px] font-semibold bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
                            >
                              History
                            </button>
                            <button
                              type="button"
                              onClick={() => handleKycDecision(u.id, 'verified')}
                              className="px-2 py-1 rounded text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/80 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/50 cursor-pointer"
                            >
                              KYC OK
                            </button>
                            <button
                              type="button"
                              onClick={() => handleKycDecision(u.id, 'rejected')}
                              className="px-2 py-1 rounded text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/80 hover:bg-rose-100 dark:hover:bg-rose-800 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700/50 cursor-pointer"
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: ASSET REVALUATION & CATALOG                                */}
        {/* ================================================================ */}
        {activeTab === 'assets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-display font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  Multi-Asset Offerings & NAV Revaluation
                </h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  Adjust asset valuations. All investor holdings recalculate immediately.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 shadow-sm dark:shadow-none">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-[#141D26]">
                  <tr>
                    <th className="py-3.5 px-4">Symbol</th>
                    <th className="py-3.5 px-4">Asset Name</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4 text-right">Current NAV</th>
                    <th className="py-3.5 px-4 text-right">Min Ticket</th>
                    <th className="py-3.5 px-4 text-right">Yield Target</th>
                    <th className="py-3.5 px-4 text-right">Price Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
                  {assets.map((asset) => (
                    <tr key={asset.id} className="hover:bg-[#E5DFD3] dark:hover:bg-[#37495F]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#A35139] dark:text-[#FFB162]">
                        {asset.symbol}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#1B2632] dark:text-[#EEE9DF]">{asset.name}</td>
                      <td className="py-3.5 px-4 capitalize text-[11px] text-[#2C3B4D] dark:text-[#C9C1B1]">
                        {asset.category.replace('_', ' ')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                        ${asset.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-right font-tabular text-[#2C3B4D] dark:text-[#C9C1B1]">
                        ${asset.minInvestment.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right text-[#A35139] dark:text-[#FFB162] font-medium">
                        {asset.historicalYield || asset.riskLevel}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {editingAssetId === asset.id ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <input
                              type="number"
                              step="0.01"
                              value={newAssetPrice}
                              onChange={(e) => setNewAssetPrice(e.target.value)}
                              placeholder={asset.price.toString()}
                              className="w-24 px-2 py-1 rounded bg-[#E5DFD3] dark:bg-[#141D26] border border-[#FFB162] text-xs font-tabular text-[#1B2632] dark:text-[#EEE9DF]"
                            />
                            <button
                              onClick={() => handleSaveAssetPrice(asset.id)}
                              className="p-1.5 rounded bg-emerald-600 text-white cursor-pointer"
                              title="Save New Valuation"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingAssetId(null)}
                              className="p-1.5 rounded bg-slate-600 text-white cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingAssetId(asset.id);
                              setNewAssetPrice(asset.price.toString());
                            }}
                            className="px-2.5 py-1 text-[11px] rounded bg-[#FFB162]/15 text-[#A35139] dark:text-[#FFB162] hover:bg-[#FFB162] hover:text-[#1B2632] font-semibold transition-colors cursor-pointer"
                          >
                            {tr('Revalue NAV')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: TRANSACTIONS MANIPULATION & CLEARING                       */}
        {/* ================================================================ */}
        {activeTab === 'transactions' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-display font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
                  Institutional Settlement, Transaction Editor & Clearing Queue
                </h3>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                  Create transactions, edit numeric digits, change timestamps/dates, update statuses, or remove ledger rows.
                </p>
              </div>
              <button
                onClick={() => openCreateTxModal()}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 inline-flex items-center gap-1.5 cursor-pointer self-start"
              >
                <Plus className="w-4 h-4" />
                <span>{tr('Create Transaction')}</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 shadow-sm dark:shadow-none">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-[#141D26]">
                  <tr>
                    <th className="py-3.5 px-4">Ref Code</th>
                    <th className="py-3.5 px-4">Date / Time</th>
                    <th className="py-3.5 px-4">Investor</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Asset / Purpose</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
                  {transactions.map((tx) => {
                    const owner = users.find((u) => u.id === tx.userId);
                    return (
                      <tr key={tx.id} className="hover:bg-[#E5DFD3] dark:hover:bg-[#37495F]/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-semibold text-[#A35139] dark:text-[#FFB162]">
                          {tx.referenceCode}
                        </td>
                        <td className="py-3.5 px-4 text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 whitespace-nowrap">
                          {new Date(tx.timestamp).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-[#2C3B4D] dark:text-[#C9C1B1]">
                          {owner ? owner.email : tx.userId}
                        </td>
                        <td className="py-3.5 px-4 capitalize text-[#1B2632] dark:text-[#EEE9DF]">
                          {tx.type.replace('_', ' ')}
                        </td>
                        <td className="py-3.5 px-4 text-[#1B2632] dark:text-[#EEE9DF] truncate max-w-xs">
                          {tx.assetName}
                        </td>
                        <td className="py-3.5 px-4 text-right font-tabular font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                          ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-bold ${
                              tx.status === 'completed'
                                ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                                : tx.status === 'pending'
                                ? 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-400'
                                : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                          {tx.status === 'pending' && (
                            <>
                              <button
                                onClick={() => void handleTxStatusUpdate(tx.id, 'completed')}
                                className="px-2 py-1 rounded text-[10px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                              >
                                Authorize &amp; Grant
                              </button>
                              <button
                                onClick={() => void handleTxStatusUpdate(tx.id, 'rejected')}
                                className="px-2 py-1 rounded text-[10px] font-semibold bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700/50 cursor-pointer"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => openEditTxModal(tx)}
                            className="px-2 py-1 rounded text-[10px] font-semibold bg-[#FFB162]/15 text-[#A35139] dark:text-[#FFB162] hover:bg-[#FFB162] hover:text-[#1B2632] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteTransaction(tx.id)}
                            className="p-1 rounded text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/60 cursor-pointer inline-flex items-center"
                            title="Delete Transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: ANNOUNCEMENTS PUBLISHER                                    */}
        {/* ================================================================ */}
        {activeTab === 'announcements' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 space-y-4">
              <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                Broadcast Platform Announcement
              </h3>
              <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">
                Publish official quarterly filings, new asset offerings or macro stewardship updates.
              </p>

              {ancSuccessMsg && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
                  {ancSuccessMsg}
                </p>
              )}

              <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Q4 Real Estate Capital Distribution Schedule"
                    value={newAncTitle}
                    onChange={(e) => setNewAncTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Category</label>
                  <select
                    value={newAncCategory}
                    onChange={(e) => setNewAncCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                  >
                    <option value="Market Intelligence">Market Intelligence</option>
                    <option value="Asset Expansion">Asset Expansion</option>
                    <option value="Regulatory Notice">Regulatory Notice</option>
                    <option value="Quarterly Distribution">Quarterly Distribution</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1]">Content / Executive Summary</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Provide detailed institutional context..."
                    value={newAncContent}
                    onChange={(e) => setNewAncContent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#EEE9DF] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-xs text-[#1B2632] dark:text-[#EEE9DF]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer shadow-md"
                >
                  Publish Announcement
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <h3 className="font-display font-semibold text-lg text-[#1B2632] dark:text-[#EEE9DF]">
                Existing Active Announcements
              </h3>
              <div className="space-y-3">
                {announcements.map((anc) => (
                  <div
                    key={anc.id}
                    className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/20 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px] text-[#A35139] dark:text-[#FFB162] font-mono">
                      <span>{anc.category}</span>
                      <span>{new Date(anc.createdAt).toLocaleDateString()}</span>
                    </div>
                    <h4 className="font-semibold text-sm text-[#1B2632] dark:text-[#EEE9DF]">{anc.title}</h4>
                    <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">{anc.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 5: AUDIT LOGS                                                 */}
        {/* ================================================================ */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <h3 className="text-lg font-display font-semibold text-[#1B2632] dark:text-[#EEE9DF]">
              Forensic Security & Transaction Audit Trail
            </h3>

            <div className="overflow-x-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 shadow-sm dark:shadow-none">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-[#141D26]">
                  <tr>
                    <th className="py-3.5 px-4">Timestamp</th>
                    <th className="py-3.5 px-4">Actor</th>
                    <th className="py-3.5 px-4">Event Action</th>
                    <th className="py-3.5 px-4">IP Address / Node</th>
                    <th className="py-3.5 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15 font-mono text-[11px]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#E5DFD3] dark:hover:bg-[#37495F]/60 transition-colors">
                      <td className="py-3 px-4 text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-[#A35139] dark:text-[#FFB162] font-semibold">
                        {log.actorEmail}
                      </td>
                      <td className="py-3 px-4 text-[#1B2632] dark:text-[#EEE9DF]">{log.action}</td>
                      <td className="py-3 px-4 text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">{log.ipAddress}</td>
                      <td className="py-3 px-4 text-[#1B2632] dark:text-[#EEE9DF] max-w-sm truncate">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* FULL USER ACCOUNT DOSSIER & MANIPULATION MODAL                       */}
      {/* ==================================================================== */}
      {managedUser && (() => {
        const liveTotals = computeUserTotals(Number(editCash) || 0, userHoldings, userContracts);
        return (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-6 bg-[#1B2632]/80 dark:bg-[#141D26]/90 backdrop-blur-md overflow-y-auto overscroll-contain">
          <div className="max-w-5xl w-full max-h-[calc(100dvh-1.5rem)] sm:max-h-[92vh] flex flex-col rounded-3xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/35 text-[#1B2632] dark:text-[#EEE9DF] shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#E5DFD3] dark:bg-[#141D26]">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-mono uppercase text-[#A35139] dark:text-[#FFB162] block">
                  Complete Account Governance Dossier
                </span>
                <h2 className="break-words text-lg sm:text-xl font-display font-bold">
                  {managedUser.fullName} · <span className="break-all font-mono text-sm">{managedUser.email}</span>
                </h2>
              </div>
              <div className="w-full min-w-0 sm:w-auto flex items-center gap-2">
                <select
                  value={managedUser.id}
                  onChange={(e) => {
                    const nextUser = users.find((u) => u.id === e.target.value);
                    if (nextUser) void openManageUserModal(nextUser, userSubTab);
                  }}
                  className="w-full min-w-0 sm:w-auto px-3 py-1.5 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-xs sm:max-w-[230px]"
                  title="Switch to another investor account"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      Switch: {u.fullName} ({u.email})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setManagedUser(null)}
                  className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Live Financial Summary Strip */}
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 sm:grid-cols-4 gap-2.5 px-5 sm:px-6 py-3 bg-[#E5DFD3]/60 dark:bg-[#141D26]/70 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 text-xs">
              <div className="min-w-0 p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">Cash Reserve</span>
                <span className="break-all font-bold font-tabular text-sm">${(Number(editCash) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="min-w-0 p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">Holdings & ROI</span>
                <span className="break-all font-bold font-tabular text-sm">${liveTotals.holdingsValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className={`ml-1.5 break-all text-[10px] font-mono ${liveTotals.holdingsRoiPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  ({liveTotals.holdingsRoiPct >= 0 ? '+' : ''}{liveTotals.holdingsRoiPct.toFixed(2)}%)
                </span>
              </div>
              <div className="min-w-0 p-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                <span className="text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">Index Principal</span>
                <span className="font-bold font-tabular text-sm">€{liveTotals.activeContractsEur.toLocaleString()}</span>
                <span className="ml-1 text-[10px] text-slate-500">(${liveTotals.activeContractsUsd.toLocaleString()})</span>
              </div>
              <div className="min-w-0 p-2.5 rounded-xl bg-[#FFB162]/15 border border-[#FFB162]/40">
                <span className="text-[10px] uppercase font-semibold text-[#A35139] dark:text-[#FFB162] block">Total Portfolio Balance</span>
                <span className="break-all font-bold font-tabular text-sm text-[#A35139] dark:text-[#FFB162]">
                  ${liveTotals.totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Sub-Tab Selector */}
            <div className="flex items-center gap-2 px-5 sm:px-6 py-3 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 overflow-x-auto text-xs font-semibold">
              <button
                onClick={() => setUserSubTab('account')}
                className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  userSubTab === 'account'
                    ? 'bg-[#FFB162] text-[#1B2632]'
                    : 'bg-[#E5DFD3] dark:bg-[#141D26] text-[#2C3B4D] dark:text-[#C9C1B1]'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Account, Balance & ROI</span>
              </button>
              <button
                onClick={() => setUserSubTab('transactions')}
                className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  userSubTab === 'transactions'
                    ? 'bg-[#FFB162] text-[#1B2632]'
                    : 'bg-[#E5DFD3] dark:bg-[#141D26] text-[#2C3B4D] dark:text-[#C9C1B1]'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Transactions & Dates ({userTransactions.length})</span>
              </button>
              <button
                onClick={() => setUserSubTab('holdings')}
                className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  userSubTab === 'holdings'
                    ? 'bg-[#FFB162] text-[#1B2632]'
                    : 'bg-[#E5DFD3] dark:bg-[#141D26] text-[#2C3B4D] dark:text-[#C9C1B1]'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Holdings & ROI ({userHoldings.length})</span>
              </button>
              <button
                onClick={() => setUserSubTab('contracts')}
                className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  userSubTab === 'contracts'
                    ? 'bg-[#FFB162] text-[#1B2632]'
                    : 'bg-[#E5DFD3] dark:bg-[#141D26] text-[#2C3B4D] dark:text-[#C9C1B1]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Index Fund Contracts ({userContracts.length})</span>
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {userModalBusy && (
                <p className="text-xs font-mono text-[#A35139] dark:text-[#FFB162]">
                  Synchronizing account state...
                </p>
              )}

              {/* SUB-TAB A: ACCOUNT, BALANCES, TOTAL BALANCE, ROI & NOTIFICATIONS */}
              {userSubTab === 'account' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveUserAccount}
                    className="lg:col-span-7 p-5 rounded-2xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-4 text-xs"
                  >
                    <h4 className="font-display font-bold text-sm">
                      Edit Account Identity, Cash Reserve, Total Balance & Dates
                    </h4>

                    {/* Set Exact Total Balance Helper */}
                    <div className="p-3.5 rounded-xl bg-[#FFB162]/10 border border-[#FFB162]/40 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="font-semibold text-[#A35139] dark:text-[#FFB162]">
                          Set Exact Total Portfolio Balance ($ USD)
                        </label>
                        <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                          Auto-adjusts Cash Reserve
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={targetTotalBalance}
                          onChange={(e) => setTargetTotalBalance(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#FFB162]/40 text-sm font-mono font-bold"
                        />
                        <button
                          type="button"
                          disabled={userModalBusy}
                          onClick={handleApplyTargetTotalBalance}
                          className="px-3.5 py-2 rounded-xl font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          Apply Total Balance
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#FFB162]/35 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="font-semibold text-[#A35139] dark:text-[#FFB162]">
                          Cash Reserve Balance ($ USD Digits)
                        </label>
                        <div className="flex max-w-full flex-wrap justify-end gap-1">
                          {[1000, 10000, 50000, -1000].map((delta) => (
                            <button
                              key={delta}
                              type="button"
                              onClick={() => {
                                const cur = Number(editCash) || 0;
                                setEditCash(Math.max(0, cur + delta).toFixed(2));
                              }}
                              className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#FFB162]/20 text-[#A35139] dark:text-[#FFB162] cursor-pointer"
                            >
                              {delta > 0 ? `+$${delta.toLocaleString()}` : `-$${Math.abs(delta).toLocaleString()}`}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={editCash}
                        onChange={(e) => setEditCash(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/30 text-sm font-mono font-bold"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Full Legal Name</label>
                        <input
                          type="text"
                          required
                          value={editFullName}
                          onChange={(e) => setEditFullName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Login Email</label>
                        <input
                          type="email"
                          required
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Avatar URL</label>
                        <input
                          type="url"
                          value={editAvatar}
                          onChange={(e) => setEditAvatar(e.target.value)}
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Phone</label>
                        <input
                          type="text"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Country</label>
                        <input
                          type="text"
                          required
                          value={editCountry}
                          onChange={(e) => setEditCountry(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Account Created Date</label>
                        <input
                          type="datetime-local"
                          value={editCreatedAt}
                          onChange={(e) => setEditCreatedAt(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Role</label>
                        <select
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value as 'user' | 'admin')}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        >
                          <option value="user">Investor (user)</option>
                          <option value="admin">Administrator (admin)</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">KYC Status</label>
                        <select
                          value={editKycStatus}
                          onChange={(e) => setEditKycStatus(e.target.value as KycStatus)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        >
                          <option value="unsubmitted">unsubmitted</option>
                          <option value="pending">pending</option>
                          <option value="verified">verified</option>
                          <option value="rejected">rejected</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Referral Code</label>
                        <input
                          type="text"
                          value={editReferral}
                          onChange={(e) => setEditReferral(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">KYC Document Type</label>
                        <input
                          type="text"
                          value={editKycDocumentType}
                          onChange={(e) => setEditKycDocumentType(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">KYC Submitted Date</label>
                        <input
                          type="datetime-local"
                          value={editKycSubmittedAt}
                          onChange={(e) => setEditKycSubmittedAt(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-6 pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editIsVerified}
                          onChange={(e) => setEditIsVerified(e.target.checked)}
                          className="accent-[#FFB162]"
                        />
                        <span>Email / Account Verified</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editTwoFactor}
                          onChange={(e) => setEditTwoFactor(e.target.checked)}
                          className="accent-[#FFB162]"
                        />
                        <span>2FA Enabled</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={userModalBusy}
                      className="w-full py-2.5 rounded-xl font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer disabled:opacity-50"
                    >
                      Save Account Modifications
                    </button>
                  </form>

                  {/* Right Column: ROI / Profit Credit + Direct Notification */}
                  <div className="lg:col-span-5 space-y-5">
                    <form
                      onSubmit={handleCreditRoiAdjustment}
                      className="p-5 rounded-2xl bg-[#E5DFD3] dark:bg-[#141D26] border border-emerald-500/30 space-y-3 text-xs"
                    >
                      <h4 className="font-display font-bold text-sm text-emerald-700 dark:text-emerald-400">
                        Credit ROI / Profit to Balance & History
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRoiCreditMode('dollar')}
                          className={`py-1.5 rounded-lg font-semibold cursor-pointer border ${
                            roiCreditMode === 'dollar'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-[#FAF7F2] dark:bg-[#2C3B4D] border-[#C9C1B1] dark:border-[#FFB162]/25'
                          }`}
                        >
                          Fixed $ Amount
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoiCreditMode('percent')}
                          className={`py-1.5 rounded-lg font-semibold cursor-pointer border ${
                            roiCreditMode === 'percent'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-[#FAF7F2] dark:bg-[#2C3B4D] border-[#C9C1B1] dark:border-[#FFB162]/25'
                          }`}
                        >
                          % of Total Portfolio
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                            {roiCreditMode === 'dollar' ? 'ROI Profit ($ USD)' : 'ROI Rate (%)'}
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            required
                            value={roiCreditValue}
                            onChange={(e) => setRoiCreditValue(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono font-bold"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">History Date & Time</label>
                          <input
                            type="datetime-local"
                            required
                            value={roiCreditDate}
                            onChange={(e) => setRoiCreditDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Transaction Description</label>
                        <input
                          type="text"
                          required
                          value={roiCreditLabel}
                          onChange={(e) => setRoiCreditLabel(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={userModalBusy}
                        className="w-full py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
                      >
                        Credit ROI to Balance & Ledger
                      </button>
                    </form>

                    {/* Send Custom Notification */}
                    <form
                      onSubmit={handleSendUserNotification}
                      className="p-5 rounded-2xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-3 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Send className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                        <h4 className="font-display font-bold text-sm">Send Direct Account Alert</h4>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Category</label>
                        <select
                          value={notifType}
                          onChange={(e) => setNotifType(e.target.value as NotificationItem['type'])}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        >
                          <option value="announcement">Executive Notice</option>
                          <option value="transaction">Transaction Update</option>
                          <option value="kyc">KYC Compliance</option>
                          <option value="security">Security Alert</option>
                          <option value="market">Market Desk</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Alert Title</label>
                        <input
                          type="text"
                          required
                          value={notifTitle}
                          onChange={(e) => setNotifTitle(e.target.value)}
                          placeholder="e.g. Wire Settlement Credited"
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Message</label>
                        <textarea
                          rows={2}
                          required
                          value={notifMessage}
                          onChange={(e) => setNotifMessage(e.target.value)}
                          placeholder="Details displayed inside investor dashboard..."
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={userModalBusy}
                        className="w-full py-2.5 rounded-xl font-semibold text-white bg-[#1B2632] dark:bg-[#37495F] border border-[#FFB162]/40 hover:brightness-110 cursor-pointer"
                      >
                        Dispatch Alert to User
                      </button>
                    </form>
                    {/* Direct Password Reset & Account Removal */}
                    <div className="p-5 rounded-2xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-4 text-xs">
                      <form onSubmit={handleAdminResetUserPassword} className="space-y-3">
                        <div className="flex items-center gap-2">
                          <KeyRound className="w-4 h-4 text-[#A35139] dark:text-[#FFB162]" />
                          <h4 className="font-display font-bold text-sm">Reset Investor Password</h4>
                        </div>
                        <div className="relative">
                          <input
                            type={showResetPwd ? 'text' : 'password'}
                            minLength={8}
                            required
                            placeholder="New password (min 8 chars)"
                            value={resetPwdValue}
                            onChange={(e) => setResetPwdValue(e.target.value)}
                            className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                          />
                          <button
                            type="button"
                            onClick={() => setShowResetPwd((v) => !v)}
                            aria-label={showResetPwd ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                          >
                            {showResetPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <button
                          type="submit"
                          disabled={userModalBusy}
                          className="w-full py-2 rounded-xl font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer disabled:opacity-50"
                        >
                          Update Investor Password
                        </button>
                      </form>

                      <div className="pt-3 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-rose-700 dark:text-rose-400">Remove Account</span>
                          {managedUser.id === currentUser.id ? (
                            <span className="text-[10px] font-mono text-slate-500">Cannot delete active session</span>
                          ) : !confirmDeleteUser ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUser(true)}
                              className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700/50 hover:bg-rose-100 cursor-pointer"
                            >
                              Delete Account
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={userModalBusy}
                                onClick={() => void handleAdminDeleteUser()}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 text-white hover:bg-rose-500 cursor-pointer disabled:opacity-50"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUser(false)}
                                className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-200 dark:bg-white/10 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB B: PER-USER TRANSACTIONS */}
              {userSubTab === 'transactions' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-sm">
                      User Transaction History ({userTransactions.length})
                    </h4>
                    <button
                      onClick={() => openCreateTxModal(managedUser.id)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Transaction</span>
                    </button>
                  </div>

                  {userTransactions.some((t) => t.status === 'pending') && (
                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/50 space-y-2 text-xs">
                      <span className="font-semibold text-amber-900 dark:text-amber-200 block">
                        Pending Deposit / Withdrawal Authorizations for {managedUser.fullName}
                      </span>
                      <div className="space-y-2">
                        {userTransactions
                          .filter((t) => t.status === 'pending')
                          .map((ptx) => (
                            <div
                              key={ptx.id}
                              className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#FAF7F2] dark:bg-[#141D26] border border-amber-200 dark:border-amber-700/40"
                            >
                              <div>
                                <span className="font-mono font-semibold text-[#A35139] dark:text-[#FFB162] mr-2">
                                  {ptx.referenceCode}
                                </span>
                                <span className="capitalize font-semibold mr-2">{ptx.type.replace('_', ' ')}</span>
                                <span className="font-tabular font-bold">
                                  ${ptx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                                <span className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 ml-2">
                                  ({ptx.paymentMethod})
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleTxStatusUpdate(ptx.id, 'completed')}
                                  className="px-2.5 py-1 rounded text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                >
                                  Authorize &amp; Grant
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleTxStatusUpdate(ptx.id, 'rejected')}
                                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700/50 cursor-pointer"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {userTransactions.length === 0 ? (
                    <p className="text-xs text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 p-4 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26]">
                      No transactions recorded for this account yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#E5DFD3] dark:bg-[#141D26] text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                          <tr>
                            <th className="py-3 px-3">Ref</th>
                            <th className="py-3 px-3">Date / Time</th>
                            <th className="py-3 px-3">Type</th>
                            <th className="py-3 px-3">Description</th>
                            <th className="py-3 px-3 text-right">Amount</th>
                            <th className="py-3 px-3">Status</th>
                            <th className="py-3 px-3 text-right">Manipulate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
                          {userTransactions.map((tx) => (
                            <tr key={tx.id}>
                              <td className="py-3 px-3 font-mono text-[#A35139] dark:text-[#FFB162]">
                                {tx.referenceCode}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                                {new Date(tx.timestamp).toLocaleString()}
                              </td>
                              <td className="py-3 px-3 capitalize">{tx.type.replace('_', ' ')}</td>
                              <td className="py-3 px-3 max-w-xs truncate">{tx.assetName}</td>
                              <td className="py-3 px-3 text-right font-tabular font-bold">
                                ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-3 uppercase font-mono text-[10px]">{tx.status}</td>
                              <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                                {tx.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => void handleTxStatusUpdate(tx.id, 'completed')}
                                      className="px-2 py-1 rounded text-[10px] font-bold bg-emerald-600 text-white cursor-pointer"
                                    >
                                      Grant
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleTxStatusUpdate(tx.id, 'rejected')}
                                      className="px-2 py-1 rounded text-[10px] font-semibold bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-700/50 cursor-pointer"
                                    >
                                      Decline
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => openEditTxModal(tx)}
                                  className="px-2 py-1 rounded text-[10px] font-semibold bg-[#FFB162]/20 text-[#A35139] dark:text-[#FFB162] cursor-pointer"
                                >
                                  Edit Digits/Date
                                </button>
                                <button
                                  onClick={() => handleDeleteTransaction(tx.id)}
                                  className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* SUB-TAB C: PER-USER HOLDINGS & ROI */}
              {userSubTab === 'holdings' && (
                <div className="space-y-5 text-xs">
                  <form
                    onSubmit={handleSaveHolding}
                    className="p-4 rounded-2xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-3"
                  >
                    <h4 className="font-display font-bold text-sm">
                      {editingHoldingId ? 'Edit Existing Holding, Profit ($) & ROI (%)' : 'Assign / Upsert Portfolio Holding & ROI'}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Asset</label>
                        <select
                          disabled={Boolean(editingHoldingId)}
                          value={holdingAssetId}
                          onChange={(e) => {
                            setHoldingAssetId(e.target.value);
                            const matched = assets.find((a) => a.id === e.target.value);
                            if (matched) {
                              const pStr = matched.price.toString();
                              setHoldingAvgPrice(pStr);
                              setHoldingCurrentPrice(pStr);
                              syncHoldingFromPrices(holdingUnits, pStr, pStr);
                            }
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 disabled:opacity-60"
                        >
                          {assets.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.symbol} — {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Units</label>
                        <input
                          type="number"
                          step="0.0001"
                          required
                          value={holdingUnits}
                          onChange={(e) => {
                            setHoldingUnits(e.target.value);
                            syncHoldingFromPrices(e.target.value, holdingAvgPrice, holdingCurrentPrice);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Avg Entry ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={holdingAvgPrice}
                          onChange={(e) => {
                            setHoldingAvgPrice(e.target.value);
                            syncHoldingFromPrices(holdingUnits, e.target.value, holdingCurrentPrice);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Current NAV ($)</label>
                        <input
                          type="number"
                          step="0.0001"
                          required
                          value={holdingCurrentPrice}
                          onChange={(e) => {
                            setHoldingCurrentPrice(e.target.value);
                            syncHoldingFromPrices(holdingUnits, holdingAvgPrice, e.target.value);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                    </div>

                    {/* Direct ROI % & Profit ($) Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#FFB162]/30">
                      <div className="space-y-1">
                        <label className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Set ROI (%) Directly
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={holdingRoiPct}
                          onChange={(e) => syncHoldingFromRoiPct(e.target.value)}
                          placeholder="e.g. 24.5"
                          className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-emerald-500/40 font-mono font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-[#A35139] dark:text-[#FFB162]">
                          Set Profit / Unrealized P&L ($ USD)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={holdingProfitUsd}
                          onChange={(e) => syncHoldingFromProfitUsd(e.target.value)}
                          placeholder="e.g. 5000"
                          className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#FFB162]/40 font-mono font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Resulting Position Value</label>
                        <div className="px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 font-mono font-bold">
                          ${((Number(holdingUnits) || 0) * (Number(holdingCurrentPrice) || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 block">Last Updated Date</label>
                        <input
                          type="datetime-local"
                          value={holdingLastUpdated}
                          onChange={(e) => setHoldingLastUpdated(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="flex gap-2">
                        {editingHoldingId && (
                          <button
                            type="button"
                            onClick={() => setEditingHoldingId(null)}
                            className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-white/10 cursor-pointer"
                          >
                            Cancel Edit
                          </button>
                        )}
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
                        >
                          {editingHoldingId ? 'Save Holding & ROI Changes' : 'Save / Assign Holding'}
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="overflow-x-auto rounded-2xl border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#E5DFD3] dark:bg-[#141D26] text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                        <tr>
                          <th className="py-3 px-3">Asset</th>
                          <th className="py-3 px-3 text-right">Units</th>
                          <th className="py-3 px-3 text-right">Avg Buy</th>
                          <th className="py-3 px-3 text-right">NAV</th>
                          <th className="py-3 px-3 text-right">Valuation</th>
                          <th className="py-3 px-3 text-right">Profit & ROI</th>
                          <th className="py-3 px-3">Updated</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
                        {userHoldings.map((h) => (
                          <tr key={h.id}>
                            <td className="py-3 px-3 font-semibold">
                              <span className="font-mono text-[#A35139] dark:text-[#FFB162] mr-1.5">
                                {h.assetSymbol}
                              </span>
                              {h.assetName}
                            </td>
                            <td className="py-3 px-3 text-right font-tabular">{h.units}</td>
                            <td className="py-3 px-3 text-right font-tabular">${h.avgBuyPrice.toLocaleString()}</td>
                            <td className="py-3 px-3 text-right font-tabular">${h.currentPrice.toLocaleString()}</td>
                            <td className="py-3 px-3 text-right font-tabular font-bold">
                              ${h.currentValue.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right font-tabular">
                              <span className={h.unrealizedPnL >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
                                {h.unrealizedPnL >= 0 ? '+' : ''}${h.unrealizedPnL.toLocaleString()} ({h.unrealizedPnLPercent.toFixed(2)}%)
                              </span>
                            </td>
                            <td className="py-3 px-3 text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                              {new Date(h.lastUpdated).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={() => {
                                  setEditingHoldingId(h.id);
                                  setHoldingAssetId(h.assetId);
                                  setHoldingUnits(h.units.toString());
                                  setHoldingAvgPrice(h.avgBuyPrice.toString());
                                  setHoldingCurrentPrice(h.currentPrice.toString());
                                  setHoldingProfitUsd(h.unrealizedPnL.toFixed(2));
                                  setHoldingRoiPct(h.unrealizedPnLPercent.toFixed(2));
                                  setHoldingLastUpdated(toDateTimeLocal(h.lastUpdated));
                                }}
                                className="px-2 py-1 rounded text-[10px] font-semibold bg-[#FFB162]/20 text-[#A35139] dark:text-[#FFB162] cursor-pointer"
                              >
                                Edit ROI
                              </button>
                              <button
                                onClick={() => handleDeleteHolding(h.id)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SUB-TAB D: PER-USER MANAGED INDEX FUND CONTRACTS */}
              {userSubTab === 'contracts' && (
                <div className="space-y-5 text-xs">
                  <form
                    onSubmit={handleSaveContract}
                    className="p-4 rounded-2xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1]/60 dark:border-[#FFB162]/20 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display font-bold text-sm">
                        {editingContractId ? 'Edit Index Fund Contract, ROI & Dates' : 'Create / Inject Index Fund Contract'}
                      </h4>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) handleApplyTierPreset(e.target.value);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 text-[11px]"
                      >
                        <option value="">Autofill from Index Fund Tier Preset...</option>
                        {INDEX_FUND_TIERS.map((tier) => (
                          <option key={tier.id} value={tier.id}>
                            {tier.accountLabel} · {tier.tierName} (€{tier.investment.toLocaleString()}, {tier.dailyRatePercent}% / {tier.durationDays}d)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Account Plan</label>
                        <select
                          value={cPlanType}
                          onChange={(e) => setCPlanType(e.target.value as IndexFundAccountType)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        >
                          <option value="personal">personal</option>
                          <option value="joint">joint</option>
                          <option value="family">family</option>
                          <option value="retirement">retirement</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Tier Name</label>
                        <input
                          type="text"
                          required
                          value={cTierName}
                          onChange={(e) => setCTierName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Plan Display Title</label>
                        <input
                          type="text"
                          required
                          value={cPlanTitle}
                          onChange={(e) => setCPlanTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Principal (€)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={cPrincipal}
                          onChange={(e) => {
                            setCPrincipal(e.target.value);
                            syncContractFromRate(e.target.value, cDailyRate, cDuration);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Daily ROI (%)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={cDailyRate}
                          onChange={(e) => {
                            setCDailyRate(e.target.value);
                            syncContractFromRate(cPrincipal, e.target.value, cDuration);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-emerald-700 dark:text-emerald-400">Total ROI (%)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={cTotalRoiPct}
                          onChange={(e) => syncContractFromTotalRoi(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-emerald-500/40 font-mono font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Days</label>
                        <input
                          type="number"
                          required
                          value={cDuration}
                          onChange={(e) => {
                            setCDuration(e.target.value);
                            syncContractFromRate(cPrincipal, cDailyRate, e.target.value);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Profit (€)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={cProjectedProfit}
                          onChange={(e) => {
                            setCProjectedProfit(e.target.value);
                            const p = Number(cPrincipal);
                            const prof = Number(e.target.value);
                            if (Number.isFinite(p) && p > 0 && Number.isFinite(prof)) {
                              setCProjectedPayout((p + prof).toFixed(2));
                              setCTotalRoiPct(((prof / p) * 100).toFixed(2));
                            }
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Final Payout (€)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={cProjectedPayout}
                          onChange={(e) => setCProjectedPayout(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Start Date</label>
                        <input
                          type="datetime-local"
                          value={cStartDate}
                          onChange={(e) => setCStartDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Maturity Date</label>
                        <input
                          type="datetime-local"
                          value={cMaturityDate}
                          onChange={(e) => setCMaturityDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Status</label>
                        <select
                          value={cStatus}
                          onChange={(e) => setCStatus(e.target.value as 'active' | 'matured')}
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                        >
                          <option value="active">active</option>
                          <option value="matured">matured</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Reference Code</label>
                        <input
                          type="text"
                          value={cRefCode}
                          onChange={(e) => setCRefCode(e.target.value)}
                          placeholder="Auto-generated if blank"
                          className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      {editingContractId && (
                        <button
                          type="button"
                          onClick={() => setEditingContractId(null)}
                          className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-white/10 cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
                      >
                        {editingContractId ? 'Save Contract Changes' : 'Create Index Fund Contract'}
                      </button>
                    </div>
                  </form>

                  <div className="overflow-x-auto rounded-2xl border border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#E5DFD3] dark:bg-[#141D26] text-[10px] uppercase text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                        <tr>
                          <th className="py-3 px-3">Ref</th>
                          <th className="py-3 px-3">Plan & Tier</th>
                          <th className="py-3 px-3 text-right">Principal</th>
                          <th className="py-3 px-3 text-right">ROI / Payout</th>
                          <th className="py-3 px-3">Dates</th>
                          <th className="py-3 px-3">Status</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1B2632]/10 dark:divide-[#FFB162]/15">
                        {userContracts.map((c) => (
                          <tr key={c.id}>
                            <td className="py-3 px-3 font-mono text-[#A35139] dark:text-[#FFB162]">
                              {c.referenceCode}
                            </td>
                            <td className="py-3 px-3 font-semibold">{c.planTitle}</td>
                            <td className="py-3 px-3 text-right font-tabular">€{c.principalAmount.toLocaleString()}</td>
                            <td className="py-3 px-3 text-right font-tabular font-bold text-emerald-600 dark:text-emerald-400">
                              €{c.projectedFinalPayout.toLocaleString()} ({c.dailyRatePercent}%/d)
                            </td>
                            <td className="py-3 px-3 text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                              {new Date(c.startDate).toLocaleDateString()} →{' '}
                              {new Date(c.maturityDate).toLocaleDateString()}
                            </td>
                            <td className="py-3 px-3 uppercase font-mono text-[10px]">{c.status}</td>
                            <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={() => {
                                  setEditingContractId(c.id);
                                  setCPlanType(c.accountPlanType);
                                  setCTierName(c.tierName);
                                  setCPlanTitle(c.planTitle);
                                  setCPrincipal(c.principalAmount.toString());
                                  setCDailyRate(c.dailyRatePercent.toString());
                                  setCTotalRoiPct(
                                    c.principalAmount > 0
                                      ? ((c.projectedProfit / c.principalAmount) * 100).toFixed(2)
                                      : (c.dailyRatePercent * c.durationDays).toFixed(2)
                                  );
                                  setCDuration(c.durationDays.toString());
                                  setCProjectedProfit(c.projectedProfit.toString());
                                  setCProjectedPayout(c.projectedFinalPayout.toString());
                                  setCStartDate(toDateTimeLocal(c.startDate));
                                  setCMaturityDate(toDateTimeLocal(c.maturityDate));
                                  setCStatus(c.status);
                                  setCRefCode(c.referenceCode);
                                }}
                                className="px-2 py-1 rounded text-[10px] font-semibold bg-[#FFB162]/20 text-[#A35139] dark:text-[#FFB162] cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteContract(c.id)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        );
      })()}

      {/* ==================================================================== */}
      {/* CREATE / EDIT TRANSACTION MODAL (DIGITS, TYPE, STATUS, CUSTOM DATE)   */}
      {/* ==================================================================== */}
      {txModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center p-4 bg-[#1B2632]/80 dark:bg-[#141D26]/90 backdrop-blur-md overflow-y-auto overscroll-contain">
          <form
            onSubmit={handleSaveTransactionModal}
            className="max-w-xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6 rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/35 text-[#1B2632] dark:text-[#EEE9DF] space-y-4 shadow-2xl text-xs overscroll-contain"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-display font-bold">
                {editingTx ? `Edit Transaction (${editingTx.referenceCode})` : 'Create / Inject Ledger Transaction'}
              </h3>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editingTx && (
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Target Investor Account</label>
                <select
                  required
                  value={txUserId}
                  onChange={(e) => setTxUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.email}) — ${u.availableCash.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Type</label>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as Transaction['type'])}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                >
                  <option value="deposit">deposit</option>
                  <option value="withdrawal">withdrawal</option>
                  <option value="investment_buy">investment_buy</option>
                  <option value="investment_sell">investment_sell</option>
                  <option value="dividend">dividend</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Status</label>
                <select
                  value={txStatus}
                  onChange={(e) => setTxStatus(e.target.value as Transaction['status'])}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                >
                  <option value="completed">completed</option>
                  <option value="pending">pending</option>
                  <option value="rejected">rejected</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Reference Code</label>
                <input
                  type="text"
                  required
                  value={txRefCode}
                  onChange={(e) => setTxRefCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Asset / Transaction Description</label>
                <input
                  type="text"
                  required
                  value={txAssetName}
                  onChange={(e) => setTxAssetName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Symbol (Optional)</label>
                <input
                  type="text"
                  value={txAssetSymbol}
                  onChange={(e) => setTxAssetSymbol(e.target.value)}
                  placeholder="e.g. XAU/USD"
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-semibold">Amount ($ USD Digits)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#FFB162] font-mono font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Units (Optional)</label>
                <input
                  type="number"
                  step="0.0001"
                  value={txUnits}
                  onChange={(e) => setTxUnits(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Price / Unit (Optional)</label>
                <input
                  type="number"
                  step="0.01"
                  value={txPricePerUnit}
                  onChange={(e) => setTxPricePerUnit(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-semibold">Transaction Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={txTimestamp}
                  onChange={(e) => setTxTimestamp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#FFB162]/50 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Settlement Method</label>
                <input
                  type="text"
                  required
                  value={txMethod}
                  onChange={(e) => setTxMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Notes (Optional)</label>
              <input
                type="text"
                value={txNotes}
                onChange={(e) => setTxNotes(e.target.value)}
                placeholder="Clearing note or institutional memo..."
                className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
              />
            </div>

            {!editingTx && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={txApplyBalance}
                  onChange={(e) => setTxApplyBalance(e.target.checked)}
                  className="accent-[#FFB162]"
                />
                <span>Also credit/debit this amount on user's Available Cash Reserve (when completed)</span>
              </label>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer"
              >
                {editingTx ? 'Save Transaction Changes' : 'Create Transaction'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================== */}
      {/* CREATE INVESTOR / ADMIN ACCOUNT MODAL                              */}
      {/* ================================================================== */}
      {createUserModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto overscroll-contain">
          <form
            onSubmit={handleCreateUserAccount}
            className="max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/35 p-5 sm:p-6 shadow-2xl space-y-4 text-xs overscroll-contain"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/20">
              <h3 className="text-base font-display font-bold text-[#1B2632] dark:text-[#EEE9DF]">
                Create Investor / Admin Account
              </h3>
              <button
                type="button"
                onClick={() => setCreateUserModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#37495F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Full Legal Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Demo Investor"
                value={newAccName}
                onChange={(e) => setNewAccName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Email Address</label>
              <input
                type="email"
                required
                placeholder="demo@kronbergcapital.com"
                value={newAccEmail}
                onChange={(e) => setNewAccEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Password (Min 8 chars)</label>
              <div className="relative">
                <input
                  type={showNewAccPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="Enter initial password"
                  value={newAccPassword}
                  onChange={(e) => setNewAccPassword(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowNewAccPassword((v) => !v)}
                  aria-label={showNewAccPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#1B2632] dark:hover:text-[#EEE9DF] cursor-pointer"
                >
                  {showNewAccPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Role</label>
                <select
                  value={newAccRole}
                  onChange={(e) => setNewAccRole(e.target.value as 'user' | 'admin')}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                >
                  <option value="user">Investor (user)</option>
                  <option value="admin">Administrator (admin)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Starting Cash ($ USD)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={newAccCash}
                  onChange={(e) => setNewAccCash(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Country</label>
                <input
                  type="text"
                  value={newAccCountry}
                  onChange={(e) => setNewAccCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">Phone (Optional)</label>
                <input
                  type="text"
                  value={newAccPhone}
                  onChange={(e) => setNewAccPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newAccSeedDemo}
                onChange={(e) => setNewAccSeedDemo(e.target.checked)}
                className="accent-[#FFB162]"
              />
              <span>Seed demo holdings, transactions, and active Index Fund contract</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCreateUserModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold bg-[#E5DFD3] dark:bg-[#141D26] border border-[#C9C1B1] dark:border-[#FFB162]/25 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createUserBusy}
                className="flex-1 py-2.5 rounded-xl font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] cursor-pointer disabled:opacity-50"
              >
                {createUserBusy ? 'Provisioning...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

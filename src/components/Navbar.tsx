import crestImage from '../assets/images/kronberg_crest_emblem_1796172451052.jpg';
import React, { useState } from 'react';
import {
  Globe,
  Sun,
  Moon,
  Shield,
  User as UserIcon,
  LogOut,
  SlidersHorizontal,
  ChevronDown,
  Sparkles,
  Lock,
} from 'lucide-react';
import { useTranslation, languageNames } from '../services/i18n';
import { auth } from '../services/auth';
import { isNeonConfigured as isSupabaseConfigured } from '../lib/auth-client';
import { SupportedLanguage, User } from '../types';

interface NavbarProps {
  currentUser: User | null;
  onNavigate: (view: 'home' | 'markets' | 'categories' | 'dashboard' | 'admin' | 'tools' | 'news' | 'managed') => void;
  currentView: string;
  onOpenAuth: (initialTab: 'login' | 'register') => void;
  onUserChange: (user: User | null) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onNavigate,
  currentView,
  onOpenAuth,
  onUserChange,
  isDarkMode,
  onToggleTheme,
}) => {
  const { t, currentLang, changeLanguage, languageList } = useTranslation();
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleRoleQuickSwitch = (role: 'user' | 'admin') => {
    const updated = auth.switchRole(role);
    onUserChange(updated);
    if (role === 'admin') {
      onNavigate('admin');
    } else {
      onNavigate('dashboard');
    }
    setShowUserMenu(false);
  };

  const handleLogout = async () => {
    await auth.logout();
    onUserChange(null);
    onNavigate('home');
    setShowUserMenu(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full backdrop-blur-xl border-b border-[#C9C1B1]/75 dark:border-[#FFB162]/20 bg-[#EEE9DF]/95 dark:bg-[#1B2632]/95 text-[#1B2632] dark:text-[#EEE9DF] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Official Kronberg Emblem Logo */}
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 text-left focus:outline-none group shrink-0 cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/50 shadow-md shadow-[#1B2632]/20 shrink-0 transition-transform group-hover:scale-105">
            <img
              src={crestImage}
              alt="Kronberg Capital Group Crest"
              className="w-full h-full object-cover scale-110"
              referrerPolicy="no-referrer"
            />
          </div>
          <span className="font-display text-lg sm:text-xl tracking-wider font-bold gold-gradient-text whitespace-nowrap shrink-0">
            KRONBERG
          </span>
        </button>

        {/* Zone 2: Navigation Links (Single-line whitespace-nowrap) */}
        <nav className="hidden md:flex items-center gap-4 lg:gap-5 text-xs lg:text-sm font-medium">
          <button
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 cursor-pointer ${
              currentView === 'home'
                ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {t.nav.home}
          </button>
          <button
            onClick={() => onNavigate('categories')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 cursor-pointer ${
              currentView === 'categories'
                ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {t.nav.opportunities}
          </button>
          <button
            onClick={() => onNavigate('markets')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 cursor-pointer ${
              currentView === 'markets'
                ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {t.nav.markets}
          </button>
          <button
            onClick={() => onNavigate('tools')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 cursor-pointer ${
              currentView === 'tools'
                ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {t.nav.tools}
          </button>
          <button
            onClick={() => onNavigate('news')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 flex items-center gap-1.5 cursor-pointer ${
              currentView === 'news'
                ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block" />
            <span>{t.nav.news || 'Intelligence'}</span>
          </button>
          <button
            onClick={() => onNavigate('managed')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 flex items-center gap-1.5 cursor-pointer ${
              currentView === 'managed'
                ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
            }`}
          >
            {!currentUser && <Lock className="w-3 h-3 text-[#A35139] dark:text-[#FFB162]" />}
            <span>{t.nav.managed || 'Index Funds'}</span>
          </button>
          {currentUser && (
            <button
              onClick={() => onNavigate('dashboard')}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 cursor-pointer ${
                currentView === 'dashboard'
                  ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                  : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
              }`}
            >
              {t.nav.dashboard}
            </button>
          )}
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => onNavigate('admin')}
              className={`whitespace-nowrap shrink-0 transition-colors py-1 flex items-center gap-1.5 cursor-pointer ${
                currentView === 'admin'
                  ? 'text-[#A35139] dark:text-[#FFB162] font-semibold border-b-2 border-[#FFB162]'
                  : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
              {t.nav.admin}
            </button>
          )}
        </nav>

        {/* Zone 3: Actions & Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/25 transition-all cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Select Language"
            >
              <Globe className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
              <span className="uppercase">{currentLang}</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {showLangMenu && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 shadow-2xl py-2 z-50 backdrop-blur-2xl">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-[#C9C1B1] border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15 uppercase tracking-wider sticky top-0 bg-[#FAF7F2] dark:bg-[#2C3B4D]">
                  Supported Languages ({languageList.length})
                </div>
                <div className="max-h-64 overflow-y-auto overscroll-contain divide-y divide-[#1B2632]/5 dark:divide-[#FFB162]/10">
                  {languageList.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        changeLanguage(lang.code as SupportedLanguage);
                        setShowLangMenu(false);
                      }}
                      className={`w-full px-3 py-2 text-xs flex items-center justify-between text-left hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] transition-colors cursor-pointer ${
                        currentLang === lang.code
                          ? 'text-[#A35139] dark:text-[#FFB162] font-semibold bg-[#E5DFD3] dark:bg-[#37495F]/70'
                          : 'text-[#1B2632] dark:text-[#EEE9DF]'
                      }`}
                    >
                      <span className="truncate pr-2">{lang.native}</span>
                      <span className="text-[10px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-mono uppercase shrink-0">{lang.code}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Explicit Light / Dark Mode Switch */}
          <button
            onClick={onToggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/30 transition-all cursor-pointer whitespace-nowrap shrink-0"
            aria-label="Toggle Light/Dark Mode"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDarkMode ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#FFB162]" />
                <span className="hidden lg:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#1B2632]" />
                <span className="hidden lg:inline">Dark</span>
              </>
            )}
          </button>

          {/* User Auth / Profile */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#C9C1B1] dark:border-[#FFB162]/35 hover:border-[#FFB162] bg-[#FAF7F2] dark:bg-[#2C3B4D] text-xs font-medium text-[#1B2632] dark:text-[#EEE9DF] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <div className="w-6 h-6 rounded-full bg-[#FFB162] flex items-center justify-center text-[11px] font-bold text-[#1B2632] shrink-0">
                  {currentUser.fullName.charAt(0)}
                </div>
                <span className="hidden sm:inline font-sans truncate max-w-[110px]">
                  {currentUser.fullName}
                </span>
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-[#FFB162]/20 text-[#A35139] dark:text-[#FFB162]">
                  {currentUser.role}
                </span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#FAF7F2] dark:bg-[#2C3B4D] border border-[#C9C1B1] dark:border-[#FFB162]/30 shadow-2xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                    <p className="text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] truncate">{currentUser.fullName}</p>
                    <p className="text-[11px] text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 truncate">{currentUser.email}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#A35139] dark:text-[#FFB162] font-mono tabular-nums">
                      <Sparkles className="w-3 h-3" />
                      <span>Cash: ${currentUser.availableCash.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        onNavigate('dashboard');
                        setShowUserMenu(false);
                      }}
                      className="w-full px-4 py-2 text-xs flex items-center gap-2 text-left text-[#1B2632] dark:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
                      <span>{t.nav.dashboard}</span>
                    </button>
                    {currentUser.role === 'admin' && (
                      <button
                        onClick={() => {
                          onNavigate('admin');
                          setShowUserMenu(false);
                        }}
                        className="w-full px-4 py-2 text-xs flex items-center gap-2 text-left text-[#1B2632] dark:text-[#EEE9DF] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#A35139] dark:text-[#FFB162]" />
                        <span>{t.nav.admin}</span>
                      </button>
                    )}
                  </div>

                  {/* Switch Role Simulator (Local Preview Mode only) */}
                  {!isSupabaseConfigured && (
                    <div className="px-4 py-2 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 bg-[#E5DFD3] dark:bg-[#141D26]/60">
                      <p className="text-[10px] uppercase tracking-wider text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80 font-semibold mb-1.5">
                        Switch Demo Role
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRoleQuickSwitch('user')}
                          className={`flex-1 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                            currentUser.role === 'user'
                              ? 'bg-[#FFB162] text-[#1B2632] border-[#FFB162] font-semibold'
                              : 'bg-transparent text-[#1B2632] dark:text-[#EEE9DF] border-[#C9C1B1] dark:border-[#FFB162]/25 hover:border-[#FFB162]'
                          }`}
                        >
                          Investor
                        </button>
                        <button
                          onClick={() => handleRoleQuickSwitch('admin')}
                          className={`flex-1 py-1 rounded text-[11px] font-medium border cursor-pointer ${
                            currentUser.role === 'admin'
                              ? 'bg-[#FFB162] text-[#1B2632] border-[#FFB162] font-semibold'
                              : 'bg-transparent text-[#1B2632] dark:text-[#EEE9DF] border-[#C9C1B1] dark:border-[#FFB162]/25 hover:border-[#FFB162]'
                          }`}
                        >
                          Admin
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-1 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15">
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-xs flex items-center gap-2 text-left text-red-600 dark:text-red-400 hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t.nav.logout}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3 py-2 text-xs font-semibold text-[#1B2632] dark:text-[#EEE9DF] hover:text-[#A35139] dark:hover:text-[#FFB162] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.login}
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="px-3.5 py-2 text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 rounded-lg shadow-md shadow-[#FFB162]/20 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.register}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav className="md:hidden border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/15 px-4 py-2 flex items-center gap-5 overflow-x-auto no-scrollbar text-xs font-medium">
        <button
          onClick={() => onNavigate('home')}
          className={`whitespace-nowrap shrink-0 ${currentView === 'home' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
        >
          {t.nav.home}
        </button>
        <button
          onClick={() => onNavigate('categories')}
          className={`whitespace-nowrap shrink-0 ${currentView === 'categories' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
        >
          {t.nav.opportunities}
        </button>
        <button
          onClick={() => onNavigate('markets')}
          className={`whitespace-nowrap shrink-0 ${currentView === 'markets' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
        >
          {t.nav.markets}
        </button>
        <button
          onClick={() => onNavigate('tools')}
          className={`whitespace-nowrap shrink-0 ${currentView === 'tools' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
        >
          {t.nav.tools}
        </button>
        <button
          onClick={() => onNavigate('news')}
          className={`whitespace-nowrap shrink-0 ${currentView === 'news' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
        >
          {t.nav.news || 'Intelligence'}
        </button>
        <button
          onClick={() => onNavigate('managed')}
          className={`whitespace-nowrap shrink-0 flex items-center gap-1 ${currentView === 'managed' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
        >
          {!currentUser && <Lock className="w-3 h-3 text-[#A35139] dark:text-[#FFB162]" />}
          <span>{t.nav.managed || 'Index Funds'}</span>
        </button>
        {currentUser && (
          <button
            onClick={() => onNavigate('dashboard')}
            className={`whitespace-nowrap shrink-0 ${currentView === 'dashboard' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
          >
            {t.nav.dashboard}
          </button>
        )}
        {currentUser?.role === 'admin' && (
          <button
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap shrink-0 flex items-center gap-1 ${currentView === 'admin' ? 'text-[#A35139] dark:text-[#FFB162] font-semibold' : 'text-[#2C3B4D] dark:text-[#C9C1B1]'}`}
          >
            <Shield className="w-3 h-3 text-[#A35139] dark:text-[#FFB162]" />
            <span>{t.nav.admin}</span>
          </button>
        )}
      </nav>
    </header>
  );
};

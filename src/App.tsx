import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { MarketOverview } from './components/MarketOverview';
import { InvestmentCategoriesSection } from './components/InvestmentCategoriesSection';
import { UserDashboard } from './components/UserDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminAccessGate } from './components/AdminAccessGate';
import { FinancialTools } from './components/FinancialTools';
import { Footer } from './components/Footer';
import { AssetTradeModal } from './components/AssetTradeModal';
import { ProspectusModal } from './components/ProspectusModal';
import { AuthModal } from './components/AuthModal';
import { NewsTerminal } from './components/NewsTerminal';
import { ManagedInvestmentsPage } from './components/ManagedInvestmentsPage';
import { User, AssetOpportunity } from './types';
import { storage } from './services/storage';
import { auth } from './services/auth';
import { INITIAL_ASSETS } from './services/marketData';
import { isNeonConfigured } from './lib/auth-client';

const THEME_STORAGE_KEY = 'kronberg_theme_preference';
type AppView = 'home' | 'categories' | 'markets' | 'dashboard' | 'admin' | 'tools' | 'news' | 'managed';

function viewFromPathname(): AppView {
  if (window.location.pathname.replace(/\/$/, '') === '/admin') return 'admin';
  if (window.location.pathname.replace(/\/$/, '') === '/dashboard') return 'dashboard';
  return 'home';
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    isNeonConfigured ? null : auth.getCurrentUser()
  );
  const [currentView, setCurrentView] = useState<AppView>(() => viewFromPathname());
  const [assets, setAssets] = useState<AssetOpportunity[]>(() =>
    isNeonConfigured ? INITIAL_ASSETS : storage.getAssets()
  );
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark';
    } catch {
      return false;
    }
  });

  // Modals state
  const [tradeAsset, setTradeAsset] = useState<AssetOpportunity | null>(null);
  const [prospectusAsset, setProspectusAsset] = useState<AssetOpportunity | null>(null);
  const [authModalConfig, setAuthModalConfig] = useState<{
    isOpen: boolean;
    initialTab: 'login' | 'register' | 'resetPassword';
  }>({
    isOpen: false,
    initialTab: 'login',
  });

  const refreshAssets = useCallback(async () => {
    const latest = await storage.fetchAssets();
    setAssets(latest);
  }, []);

  // Hydrate Neon session & asset catalog on mount + subscribe to auth state changes
  useEffect(() => {
    let active = true;

    if (new URLSearchParams(window.location.search).has('token')) {
      setAuthModalConfig({ isOpen: true, initialTab: 'resetPassword' });
    }

    void refreshAssets();

    if (isNeonConfigured) {
      void auth.getCurrentSessionUser().then((user) => {
        if (active && user) {
          setCurrentUser(user);
        }
      });

      const unsubscribe = auth.initAuthListener(
        (user) => {
          if (active) {
            setCurrentUser(user);
          }
        },
        () => {
          if (active) {
            setAuthModalConfig({ isOpen: true, initialTab: 'resetPassword' });
          }
        }
      );

      return () => {
        active = false;
        unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [refreshAssets]);

  // Sync Dark / Light Mode state to <html>, <body>, and localStorage
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.remove('bg-[#EEE9DF]', 'bg-white', 'text-[#1B2632]');
      document.body.classList.add('bg-[#1B2632]', 'text-[#EEE9DF]');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('bg-[#1B2632]', 'text-[#EEE9DF]', 'text-white');
      document.body.classList.add('bg-[#EEE9DF]', 'text-[#1B2632]');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode((prev) => !prev);
  };

  const handleOpenAuth = (initialTab: 'login' | 'register' | 'resetPassword' = 'login') => {
    setAuthModalConfig({ isOpen: true, initialTab });
  };

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    const nextView = user.role === 'admin' ? 'admin' : 'dashboard';
    setCurrentView(nextView);
    window.history.replaceState({}, '', nextView === 'admin' ? '/admin' : '/dashboard');
    void refreshAssets();
  };

  useEffect(() => {
    const handlePopState = () => setCurrentView(viewFromPathname());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToView = (view: AppView) => {
    setCurrentView(view);
    const path = view === 'admin' ? '/admin' : view === 'dashboard' ? '/dashboard' : '/';
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTradeSuccess = async () => {
    const updated = await auth.getCurrentSessionUser();
    if (updated) {
      setCurrentUser(updated);
    }
    await refreshAssets();
  };

  const handleTradeBySymbol = (symbol: string) => {
    const matched = assets.find((a) => a.symbol.toUpperCase() === symbol.toUpperCase());
    if (matched) {
      setTradeAsset(matched);
    } else {
      const loose = assets.find(
        (a) =>
          a.symbol.toLowerCase().includes(symbol.toLowerCase()) ||
          a.name.toLowerCase().includes(symbol.toLowerCase())
      );
      if (loose) {
        setTradeAsset(loose);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans transition-colors duration-200 bg-[#EEE9DF] text-[#1B2632] dark:bg-[#1B2632] dark:text-[#EEE9DF]">
      {/* Global Navigation Bar */}
      <Navbar
        currentUser={currentUser}
        onNavigate={(view) => {
          navigateToView(view as AppView);
          if ((view === 'dashboard' || view === 'admin') && isNeonConfigured) {
            void auth.getCurrentSessionUser().then((fresh) => {
              if (fresh) setCurrentUser(fresh);
            });
          }
        }}
        currentView={currentView}
        onOpenAuth={handleOpenAuth}
        onUserChange={setCurrentUser}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
      />

      {/* Main View Port */}
      <main className="flex-1">
        <div key={currentView} className="animate-fade-up">
        {/* VIEW 1: HOME (ABOUT KRONBERG CAPITAL GROUP) */}
        {currentView === 'home' && (
          <>
            <Hero
              onGetStarted={() => {
                if (currentUser) {
                  setCurrentView('dashboard');
                } else {
                  handleOpenAuth('register');
                }
              }}
              onExplore={() => {
                setCurrentView('categories');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            <AboutSection
              onExploreOpportunities={() => {
                setCurrentView('categories');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenManaged={() => {
                setCurrentView('managed');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenAuth={(tab) => handleOpenAuth(tab)}
              isSignedIn={!!currentUser}
            />
          </>
        )}

        {/* VIEW 2: CATEGORIES */}
        {currentView === 'categories' && (
          <InvestmentCategoriesSection
            assets={assets}
            onSelectAsset={(asset) => setProspectusAsset(asset)}
            onTradeAsset={(asset) => setTradeAsset(asset)}
          />
        )}

        {/* VIEW 3: MARKETS */}
        {currentView === 'markets' && (
          <MarketOverview
            assets={assets}
            onSelectAsset={(asset) => setProspectusAsset(asset)}
            onTradeAsset={(asset) => setTradeAsset(asset)}
          />
        )}

        {/* VIEW 4: TOOLS & CALCULATORS */}
        {currentView === 'tools' && (
          <FinancialTools
            assets={assets}
            onTradeAsset={(asset) => setTradeAsset(asset)}
          />
        )}

        {/* VIEW 5: USER DASHBOARD */}
        {currentView === 'dashboard' && currentUser && (
          <UserDashboard
            user={currentUser}
            onTradeAsset={(asset) => setTradeAsset(asset)}
            onSelectAsset={(asset) => setProspectusAsset(asset)}
            onUserUpdate={setCurrentUser}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleTheme}
            onExploreAssets={() => {
              setCurrentView('categories');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* VIEW 6: ADMINISTRATOR BACKEND */}
        {currentView === 'admin' && currentUser?.role === 'admin' && (
          <AdminAccessGate>
            <AdminDashboard
              currentUser={currentUser}
              onNavigateHome={() => navigateToView('home')}
              onCurrentUserUpdated={(updated) => setCurrentUser(updated)}
            />
          </AdminAccessGate>
        )}

        {currentView === 'admin' && (!currentUser || currentUser.role !== 'admin') && (
          <section className="py-20 px-5 text-center">
            <h1 className="text-2xl font-bold mb-3">Administrator Sign In</h1>
            <p className="text-sm mb-5">Sign in with an administrator account to continue.</p>
            {!currentUser && (
              <button
                onClick={() => handleOpenAuth('login')}
                className="px-5 py-3 rounded-lg font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43]"
              >
                Sign In
              </button>
            )}
          </section>
        )}

        {/* VIEW 7: REALTIME NEWS & INTELLIGENCE TERMINAL */}
        {currentView === 'news' && (
          <NewsTerminal
            onTradeAsset={handleTradeBySymbol}
            onSelectCategory={() => {
              setCurrentView('categories');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* VIEW 8: EXCLUSIVE MANAGED COMMODITIES & INDEX FUNDS */}
        {currentView === 'managed' && (
          <ManagedInvestmentsPage
            user={currentUser}
            onOpenAuth={(tab) => handleOpenAuth(tab)}
            onUserUpdate={(updated) => setCurrentUser(updated)}
            onNavigateDashboard={() => {
              setCurrentView('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        </div>
      </main>

      {/* Global Institutional Footer */}
      <Footer
        onNavigate={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        isDarkMode={isDarkMode}
        onSetTheme={(dark) => setIsDarkMode(dark)}
      />

      {/* MODAL: ASSET TRADE SIMULATOR */}
      {tradeAsset && (
        <AssetTradeModal
          asset={tradeAsset}
          user={currentUser}
          onClose={() => setTradeAsset(null)}
          onSuccess={() => {
            void handleTradeSuccess();
          }}
          onOpenAuth={() => handleOpenAuth('login')}
        />
      )}

      {/* MODAL: OFFICIAL PROSPECTUS */}
      {prospectusAsset && (
        <ProspectusModal
          asset={prospectusAsset}
          onClose={() => setProspectusAsset(null)}
          onTrade={() => {
            const target = prospectusAsset;
            setProspectusAsset(null);
            setTradeAsset(target);
          }}
        />
      )}

      {/* MODAL: AUTHENTICATION */}
      {authModalConfig.isOpen && (
        <AuthModal
          initialTab={authModalConfig.initialTab}
          onClose={() => setAuthModalConfig({ isOpen: false, initialTab: 'login' })}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}

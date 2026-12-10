import crestImage from '../assets/images/kronberg_crest_emblem_1796172451052.jpg';
import React, { useState } from 'react';
import { ShieldCheck, Check, Sun, Moon } from 'lucide-react';
import { useTranslation } from '../services/i18n';
import { SupportedLanguage } from '../types';

interface FooterProps {
  onNavigate: (view: any) => void;
  isDarkMode?: boolean;
  onSetTheme?: (dark: boolean) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  isDarkMode = true,
  onSetTheme,
}) => {
  const { t, tr, currentLang, changeLanguage, languageList } = useTranslation();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setSubscribed(true);
    setNewsletterEmail('');
    setTimeout(() => setSubscribed(false), 4000);
  };

  return (
    <footer className="bg-[#141D26] text-[#C9C1B1] border-t border-[#FFB162]/25 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Brand & Mission (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/50 shadow-md shrink-0">
                <img
                  src={crestImage}
                  alt="Kronberg Capital Group Crest"
                  className="w-full h-full object-cover scale-110"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <span className="font-display text-lg tracking-wider font-bold gold-gradient-text-on-navy block leading-tight">
                  KRONBERG
                </span>
                <span className="text-[9px] tracking-[0.25em] text-[#C9C1B1]/80 block font-sans uppercase">
                  Capital Group
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#C9C1B1] font-light">
              {tr('Established in 2008, Kronberg Capital Group is a diversified international investment enterprise spanning real estate, timber, precious metals, global equities, foreign exchange, cryptocurrency, and agricultural markets.')}
            </p>

            {/* Newsletter */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-[#EEE9DF] block mb-2">
                {tr('Subscribe to Institutional Market Intelligence')}
              </span>
              {subscribed ? (
                <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-700/50 text-xs text-emerald-300 flex items-center gap-2">
                  <Check className="w-3.5 h-3.5" />
                  <span>Subscription confirmed. Quarterly outlook dispatched.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex min-w-0 gap-2">
                  <input
                    type="email"
                    required
                    placeholder="investor@familyoffice.com"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-[#1B2632] border border-[#FFB162]/30 text-xs text-[#EEE9DF] placeholder-[#2C3B4D]/55 dark:placeholder-[#C9C1B1]/60 focus:outline-none focus:border-[#FFB162]"
                  />
                  <button
                    type="submit"
                    className="shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 cursor-pointer whitespace-nowrap"
                  >
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Asset Categories (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FFB162] font-mono">
              {tr('Specialized Asset Classes')}
            </span>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="hover:text-[#EEE9DF] transition-colors cursor-pointer"
                >
                  {t.categories.stocks}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="hover:text-[#EEE9DF] transition-colors cursor-pointer"
                >
                  {t.categories.real_estate}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="hover:text-[#EEE9DF] transition-colors cursor-pointer"
                >
                  {t.categories.cannabis}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="hover:text-[#EEE9DF] transition-colors cursor-pointer"
                >
                  {t.categories.crypto}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="hover:text-[#EEE9DF] transition-colors cursor-pointer"
                >
                  {t.categories.forex}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="hover:text-[#EEE9DF] transition-colors cursor-pointer"
                >
                  {t.categories.timber}
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="hover:text-[#EEE9DF] transition-colors cursor-pointer"
                >
                  {t.categories.commodities}
                </button>
              </li>
            </ul>
          </div>

          {/* Quick Platform Links (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FFB162] font-mono">
              {t.nav.opportunities}
            </span>
            <ul className="space-y-2 text-xs">
              <li>
                <button onClick={() => onNavigate('managed')} className="hover:text-[#EEE9DF] transition-colors text-left cursor-pointer">
                  {tr('Index Funds (Collective Commodities)')}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('news')} className="hover:text-[#EEE9DF] transition-colors flex items-center gap-1.5 text-left cursor-pointer">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>{tr('Market Intelligence & News')}</span>
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('markets')} className="hover:text-[#EEE9DF] transition-colors cursor-pointer">
                  {t.nav.markets}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('tools')} className="hover:text-[#EEE9DF] transition-colors cursor-pointer">
                  {t.nav.tools}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('dashboard')} className="hover:text-[#EEE9DF] transition-colors cursor-pointer">
                  {t.nav.dashboard}
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('admin')} className="hover:text-[#EEE9DF] transition-colors cursor-pointer">
                  {t.nav.admin}
                </button>
              </li>
            </ul>
          </div>

          {/* Multilingual Selector, Appearance Mode & Hubs (3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FFB162] font-mono block">
              {tr('Global Financial Hubs')}
            </span>
            <div className="text-xs space-y-1.5 text-[#C9C1B1]">
              <p><strong className="text-[#EEE9DF]">London:</strong> 30 St Mary Axe, City of London EC3A 8EP</p>
              <p><strong className="text-[#EEE9DF]">Zurich:</strong> Bahnhofstrasse 45, 8001 Zürich, Switzerland</p>
              <p><strong className="text-[#EEE9DF]">Singapore:</strong> Marina Bay Financial Centre Tower 2</p>
            </div>

            {onSetTheme && (
              <div className="pt-1">
                <span className="text-[11px] text-[#C9C1B1]/80 block mb-1.5">Display Theme</span>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#1B2632] border border-[#FFB162]/25">
                  <button
                    type="button"
                    onClick={() => onSetTheme(false)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      !isDarkMode
                        ? 'bg-[#FAF7F2] text-[#1B2632] font-semibold'
                        : 'text-[#C9C1B1] hover:text-[#EEE9DF]'
                    }`}
                  >
                    <Sun className="w-3 h-3" />
                    <span>Light Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTheme(true)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isDarkMode
                        ? 'bg-[#FFB162] text-[#1B2632] font-semibold'
                        : 'text-[#C9C1B1] hover:text-[#EEE9DF]'
                    }`}
                  >
                    <Moon className="w-3 h-3" />
                    <span>Dark Mode</span>
                  </button>
                </div>
              </div>
            )}

            <div>
              <span className="text-[11px] text-[#C9C1B1]/80 block mb-1.5">Language Selection</span>
              <div className="flex flex-wrap gap-1.5">
                {languageList.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => changeLanguage(lang.code as SupportedLanguage)}
                    className={`px-2 py-1 rounded text-[10px] font-mono uppercase transition-colors cursor-pointer ${
                      currentLang === lang.code
                        ? 'bg-[#FFB162] text-[#1B2632] font-bold'
                        : 'bg-[#1B2632] text-[#C9C1B1] hover:text-[#EEE9DF] border border-[#FFB162]/20'
                    }`}
                  >
                    {lang.code}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Regulatory & Institutional Legal Disclosures */}
        <div className="pt-8 border-t border-[#FFB162]/20 space-y-4 text-[11px] leading-relaxed text-[#C9C1B1]/80">
          <div className="p-4 rounded-xl bg-[#1B2632] border border-[#FFB162]/20 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FFB162]">
              <ShieldCheck className="w-4 h-4" />
              <span>{t.compliance.riskTitle}</span>
            </div>
            <p className="text-[#C9C1B1]">{t.compliance.riskText}</p>
            <p className="text-[#C9C1B1]">{t.compliance.regulatoryNotice}</p>
            <p className="text-[10px] text-[#C9C1B1]/80">{t.compliance.cannabisNotice}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <p>© {new Date().getFullYear()} {t.compliance.allRightsReserved}</p>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="hover:text-[#EEE9DF] cursor-pointer">{tr('Privacy Policy')}</span>
              <span>·</span>
              <span className="hover:text-[#EEE9DF] cursor-pointer">{tr('Terms of Custody')}</span>
              <span>·</span>
              <span className="hover:text-[#EEE9DF] cursor-pointer">{tr('Regulatory Audit')}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

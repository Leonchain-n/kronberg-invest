import React, { useState, useEffect } from 'react';
import { ArrowRight, ShieldCheck, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { useTranslation } from '../services/i18n';
import boardroomPhoto from '../assets/images/hero_wealth_management_1796173459248.jpg';
import zurichPhoto from '../assets/images/zurich_commercial_tower_1796174576368.jpg';
import bullionPhoto from '../assets/images/silver_platinum_bars_1796174577445.jpg';
import londonPhoto from '../assets/images/london_canalside_financial_1796174579061.jpg';
import forestryPhoto from '../assets/images/nordic_pine_forestry_1796174577019.jpg';
import equityPhoto from '../assets/images/semiconductor_cleanroom_1796174578470.jpg';
import crestSeal from '../assets/images/kronberg_official_seal_1796172451993.jpg';


interface HeroProps {
  onGetStarted: () => void;
  onExplore: () => void;
}

const HERO_SHOWCASE_SCENES = [
  {
    id: 'boardroom',
    label: 'London Salon',
    badge: 'SEC / FCA / FINMA',
    title: 'Institutional Multi-Asset Reserve',
    image: boardroomPhoto,
    caption: 'Private client advisory salon overlooking London’s financial core.',
  },
  {
    id: 'zurich_tower',
    label: 'Zurich District',
    badge: 'CORE REAL ESTATE',
    title: 'European Commercial Properties',
    image: zurichPhoto,
    caption: 'Income-yielding prime commercial landmarks in Zurich and gateway European hubs.',
  },
  {
    id: 'bullion',
    label: 'Bullion & Silver',
    badge: 'LBMA 999.9',
    title: 'Allocated Gold & Silver Vaults',
    image: bullionPhoto,
    caption: 'Audited physical fine bullion bars and industrial electrification metals.',
  },
  {
    id: 'london_dusk',
    label: 'Thames Liquidity',
    badge: 'CLS INTERBANK',
    title: 'Sovereign Currency & Markets',
    image: londonPhoto,
    caption: 'Continuous multi-currency clearing and macro execution across London and Zurich.',
  },
  {
    id: 'forestry',
    label: 'Nordic Forestry',
    badge: 'FSC ARTICLE 9',
    title: 'Sustainable Timberland Estates',
    image: forestryPhoto,
    caption: 'Managed Scandinavian pine estates compounding biological lumber and carbon value.',
  },
  {
    id: 'semiconductor',
    label: 'Tech Compute',
    badge: 'GLOBAL EQUITIES',
    title: 'High-Conviction Equity Leaders',
    image: equityPhoto,
    caption: 'Direct institutional clearing across flagship semiconductor and global enterprise leaders.',
  },
];

export const Hero: React.FC<HeroProps> = ({ onGetStarted, onExplore }) => {
  const { t, tr } = useTranslation();
  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const activeScene = HERO_SHOWCASE_SCENES[sceneIdx];

  useEffect(() => {
    if (isHovered || lightboxOpen) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % HERO_SHOWCASE_SCENES.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [isHovered, lightboxOpen]);

  const cycleScene = (dir: -1 | 1) => {
    setSceneIdx((prev) => (prev + dir + HERO_SHOWCASE_SCENES.length) % HERO_SHOWCASE_SCENES.length);
  };

  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-24 bg-[#EEE9DF] dark:bg-[#1B2632] text-[#1B2632] dark:text-[#EEE9DF] transition-colors duration-200">
      {/* Subtle animated atmospheric radial glow */}
      <div className="animate-glow-slow absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-[#FFB162]/20 via-[#A35139]/12 to-[#1B2632]/10 dark:from-[#FFB162]/18 dark:via-[#A35139]/12 dark:to-[#2C3B4D]/35 blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Left Column: Editorial Proposition */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-8 animate-fade-up">
            {/* Editorial Kicker */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] sm:text-xs font-medium tracking-widest text-[#A35139] dark:text-[#FFB162] uppercase font-sans">
              <span>{tr('Kronberg Capital Group')}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span>{tr('Established 2008 · Multi-Asset Standard')}</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-[#1B2632] dark:text-[#EEE9DF] tracking-tight leading-[1.12] [text-wrap:balance]">
              <span className="gold-gradient-text block">
                {t.hero.headline}
              </span>
            </h1>

            {/* Supporting Prose */}
            <p className="text-base sm:text-lg text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed max-w-2xl font-light">
              {t.hero.supporting}
            </p>

            {/* CTA Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 pt-2">
              <button
                onClick={onGetStarted}
                className="w-full sm:w-auto justify-center px-7 py-3.5 rounded-lg text-sm font-semibold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 shadow-lg shadow-[#FFB162]/25 transition-all flex items-center gap-2 group whitespace-nowrap cursor-pointer active:scale-[0.99]"
              >
                <span>{t.hero.getStarted}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                onClick={onExplore}
                className="w-full sm:w-auto px-6 py-3.5 rounded-lg text-sm font-semibold text-[#1B2632] dark:text-[#EEE9DF] bg-[#FAF7F2] dark:bg-[#2C3B4D] hover:bg-[#DDD6C7] dark:hover:bg-[#37495F] border border-[#C9C1B1] dark:border-[#FFB162]/35 hover:border-[#FFB162] transition-all whitespace-nowrap cursor-pointer active:scale-[0.99]"
              >
                {t.hero.explore}
              </button>
            </div>

            {/* Institutional Trust Metrics */}
            <div className="pt-6 border-t border-[#C9C1B1]/75 dark:border-[#FFB162]/20 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <p className="text-lg font-bold font-tabular whitespace-nowrap text-[#1B2632] dark:text-[#EEE9DF]">
                  {t.hero.aumMetric}
                </p>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1 font-sans">
                  {t.hero.aumDesc}
                </p>
              </div>
              <div>
                <p className="text-lg font-bold font-tabular whitespace-nowrap text-[#A35139] dark:text-[#FFB162]">
                  {t.hero.custodyMetric}
                </p>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1 font-sans">
                  {t.hero.custodyDesc}
                </p>
              </div>
              <div>
                <p className="text-lg font-bold font-tabular whitespace-nowrap text-[#1B2632] dark:text-[#EEE9DF]">
                  {t.hero.clientsMetric}
                </p>
                <p className="text-xs text-[#2C3B4D] dark:text-[#C9C1B1] mt-1 font-sans">
                  {t.hero.clientsDesc}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Auto-Interchanging Photography Showcase (Zero micro-thumbnail cluster) */}
          <div
            className="lg:col-span-5 relative flex flex-col animate-fade-in"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <div
              className="relative rounded-2xl overflow-hidden border border-[#C9C1B1] dark:border-[#FFB162]/30 shadow-2xl shadow-[#1B2632]/20 dark:shadow-black/60 group flex-1 min-h-[440px] sm:min-h-[500px] bg-[#141D26] cursor-pointer"
              onClick={() => setLightboxOpen(true)}
            >
              {/* Smooth Crossfading Stacked Photographs with Subtle Ken Burns Motion */}
              {HERO_SHOWCASE_SCENES.map((scene, idx) => {
                const isActive = idx === sceneIdx;
                return (
                  <img
                    key={scene.id}
                    src={scene.image}
                    alt={scene.title}
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${
                      isActive ? 'opacity-100 animate-kenburns' : 'opacity-0 pointer-events-none'
                    }`}
                    referrerPolicy="no-referrer"
                  />
                );
              })}

              <div className="absolute inset-0 bg-gradient-to-t from-[#141D26] via-[#1B2632]/30 to-transparent pointer-events-none" />

              {/* Top-left Official Crest Seal */}
              <div className="absolute top-4 left-4 rounded-xl overflow-hidden bg-[#1B2632]/95 border border-[#FFB162]/55 shadow-xl w-32 sm:w-36 aspect-[3/2] z-10">
                <img
                  src={crestSeal}
                  alt="Kronberg Capital Group Official Crest"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Top-right Controls */}
              <div className="absolute top-4 right-4 flex items-center gap-1.5 z-10">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    cycleScene(-1);
                  }}
                  className="p-2 rounded-lg bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] transition-colors cursor-pointer"
                  title="Previous Scene"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    cycleScene(1);
                  }}
                  className="p-2 rounded-lg bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] transition-colors cursor-pointer"
                  title="Next Scene"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxOpen(true);
                  }}
                  className="p-2 rounded-lg bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/45 text-[#FFB162] transition-colors cursor-pointer"
                  title="Enlarge Photo"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>

              {/* Floating Overlay Card with Smooth Indicator Bars */}
              <div className="absolute bottom-5 left-5 right-5 p-4 rounded-xl bg-[#1B2632]/90 backdrop-blur-md border border-[#FFB162]/35 text-xs text-[#EEE9DF] z-10 transition-all duration-500">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#FFB162]/20">
                  <span className="font-semibold text-[#EEE9DF] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#FFB162]" />
                    {tr(activeScene.title)}
                  </span>
                  <span className="text-[10px] uppercase font-mono text-[#FFB162] tracking-wider">
                    {activeScene.badge}
                  </span>
                </div>
                <p className="text-[11px] text-[#C9C1B1] leading-relaxed mb-3">
                  {tr(activeScene.caption)}
                </p>
                <div className="grid grid-cols-3 gap-2 text-center mb-3">
                  <div className="p-2 rounded bg-[#141D26]/85 border border-[#FFB162]/15">
                    <span className="text-[10px] text-[#C9C1B1] block">{tr('Equities & Forex')}</span>
                    <span className="font-tabular font-semibold text-[#EEE9DF]">{tr('Direct Clearing')}</span>
                  </div>
                  <div className="p-2 rounded bg-[#141D26]/85 border border-[#FFB162]/15">
                    <span className="text-[10px] text-[#C9C1B1] block">{tr('Real Estate & Timber')}</span>
                    <span className="font-tabular font-semibold text-[#FFB162]">{tr('Audited Deeds')}</span>
                  </div>
                  <div className="p-2 rounded bg-[#141D26]/85 border border-[#FFB162]/15">
                    <span className="text-[10px] text-[#C9C1B1] block">{tr('Physical Gold')}</span>
                    <span className="font-tabular font-semibold text-[#EEE9DF]">{tr('LBMA 999.9')}</span>
                  </div>
                </div>

                {/* Minimal Progress Indicator Bars */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 flex-1">
                    {HERO_SHOWCASE_SCENES.map((scene, idx) => (
                      <button
                        key={scene.id}
                        type="button"
                        aria-label={`View ${scene.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSceneIdx(idx);
                        }}
                        className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                          idx === sceneIdx ? 'flex-[2] bg-[#FFB162]' : 'flex-1 bg-[#EEE9DF]/25 hover:bg-[#EEE9DF]/50'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-[#C9C1B1] shrink-0">
                    {sceneIdx + 1} / {HERO_SHOWCASE_SCENES.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Photo Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#141D26]/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-[#141D26]/85 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={activeScene.image}
              alt={activeScene.title}
              className="w-full max-h-[75vh] object-contain bg-[#141D26]"
            />
            <div className="p-4 border-t border-[#FFB162]/20 flex items-center justify-between gap-4 text-[#EEE9DF]">
              <div>
                <span className="text-[11px] font-mono text-[#FFB162] uppercase">{activeScene.badge}</span>
                <h3 className="font-display font-bold text-base">{activeScene.title}</h3>
                <p className="text-xs text-[#C9C1B1] mt-0.5">{activeScene.caption}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => cycleScene(-1)}
                  className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => cycleScene(1)}
                  className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

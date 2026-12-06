import React, { useState, useEffect } from 'react';
import { ArrowRight, Compass, Target, Eye, Maximize2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '../services/i18n';

interface AboutSectionProps {
  onExploreOpportunities: () => void;
  onOpenManaged: () => void;
  onOpenAuth: (tab: 'login' | 'register') => void;
  isSignedIn: boolean;
}

interface JourneyMilestone {
  year: string;
  title: string;
  description: string;
  image: string;
  imageLabel: string;
}

const JOURNEY_MILESTONES: JourneyMilestone[] = [
  {
    year: '2008',
    title: 'The Foundation',
    image: '/src/assets/images/nordic_pine_forestry_1796174577019.jpg',
    imageLabel: 'Nordic Timber & Real Estate Origins',
    description:
      "Kronberg's journey began with investments in real estate and timber. These foundational sectors provided the starting point for the company's approach to asset ownership, resource management, capital allocation and sustainable value creation.",
  },
  {
    year: '2012',
    title: 'Expansion into Precious Metals',
    image: '/src/assets/images/silver_platinum_bars_1796174577445.jpg',
    imageLabel: 'Allocated Bullion & Silver Bars',
    description:
      'Recognizing the enduring significance of tangible assets and commodities in global financial markets, the company broadened its investment interests to include gold and other precious metals. This represented an important step towards a more diversified investment portfolio.',
  },
  {
    year: '2014',
    title: 'Entry into Global Equity Markets',
    image: '/src/assets/images/equities_london_exchange_1796173914271.jpg',
    imageLabel: 'London & Global Listed Equities',
    description:
      'As international financial markets continued to evolve, Kronberg expanded its investment activities into publicly traded equities and stock markets, exploring opportunities across established corporations, emerging businesses and major market sectors.',
  },
  {
    year: '2015',
    title: 'Foreign Exchange Markets',
    image: '/src/assets/images/forex_zurich_currency_desk_1796173913001.jpg',
    imageLabel: 'Zurich Interbank FX Desk',
    description:
      'The company further broadened its market participation through foreign exchange (FOREX), opening exposure to international currency markets and the opportunities presented by global economic movements, monetary policies and currency valuations.',
  },
  {
    year: '2018',
    title: 'Agricultural and Cannabis-Related Markets',
    image: '/src/assets/images/renewable_solar_agritech_1796174579360.jpg',
    imageLabel: 'Regulated Agri-Bio Glasshouse Estates',
    description:
      "With the expansion of regulated cannabis markets in several jurisdictions, Kronberg began exploring opportunities connected to the cannabis industry, alongside agricultural commodities and related commercial sectors. The company's approach recognizes the importance of operating within applicable legal and regulatory frameworks.",
  },
  {
    year: '2020',
    title: 'Digital Assets and Cryptocurrency',
    image: '/src/assets/images/digital_custody_vault_1796173198905.jpg',
    imageLabel: 'Air-Gapped Swiss Digital Custody',
    description:
      "The rapid development of blockchain technology and the growing recognition of digital assets marked another significant chapter in the company's evolution. Kronberg expanded its investment interests into cryptocurrency markets, including established digital assets and emerging blockchain-related opportunities.",
  },
  {
    year: '2022–Present',
    title: 'A Diversified Investment Approach',
    image: '/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.56.20_6f6cfc02.jpeg',
    imageLabel: 'Global Multi-Asset Committee',
    description:
      "Today, Kronberg Capital Group's investment philosophy encompasses a broad range of traditional and emerging asset classes, including real estate, timber, precious metals, equities, foreign exchange, cryptocurrency, agricultural commodities and other carefully evaluated market opportunities.",
  },
];

interface SectorPhotoItem {
  id: string;
  title: string;
  sector: string;
  yearLink: string;
  image: string;
  caption: string;
}

const SECTOR_GALLERY: SectorPhotoItem[] = [
  {
    id: 'team',
    title: 'Executive Investment Committee',
    sector: 'Global Governance · Est. 2008',
    yearLink: '2022–Present',
    image: '/assets/aistudio/WhatsApp_Image_2026-11-27_at_13.56.20_6f6cfc02.jpeg',
    caption: 'Cross-functional portfolio leadership aligning real-world asset allocation with disciplined risk management.',
  },
  {
    id: 'timber',
    title: 'Sustainable Timber & Forestry',
    sector: 'FSC Commercial Sylviculture',
    yearLink: '2008',
    image: '/src/assets/images/category_timberland_1796173463846.jpg',
    caption: 'Natural Pacific Northwest and Nordic evergreen estates compounding timber value and verified carbon offsets.',
  },
  {
    id: 'real_estate',
    title: 'Prime European Real Estate',
    sector: 'Commercial & Mixed-Use Towers',
    yearLink: '2008',
    image: '/src/assets/images/category_real_estate_1796173461337.jpg',
    caption: 'Gateway commercial towers and urban residential developments across London, Zurich, and global hubs.',
  },
  {
    id: 'commodities',
    title: 'Allocated Bullion & Copper',
    sector: 'LBMA Gold, Silver & Copper',
    yearLink: '2012',
    image: '/src/assets/images/category_commodities_1796173461937.jpg',
    caption: 'Individually numbered physical 999.9 gold bullion, silver bars, and industrial electrification metals.',
  },
  {
    id: 'trading_desk',
    title: 'Equities & FX Trading Desk',
    sector: 'Global Markets Execution',
    yearLink: '2014',
    image: '/assets/aistudio/WhatsApp_Image_2026-11-27_at_17.45.01_7cb92b42.jpeg',
    caption: 'Institutional multi-asset monitoring across blue-chip global equities and sovereign FX liquidity pairs.',
  },
  {
    id: 'energy',
    title: 'Energy & Maritime Reserves',
    sector: 'Brent Crude · Natural Gas',
    yearLink: '2015',
    image: '/src/assets/images/energy_crude_infrastructure_1796173916738.jpg',
    caption: 'Managed global energy futures and terminal infrastructure hedged against inflationary cycles.',
  },
  {
    id: 'cannabis',
    title: 'Licensed Medical Cultivation',
    sector: 'EU-GMP Pharmaceutical Facilities',
    yearLink: '2018',
    image: '/src/assets/images/category_cannabis_1796173463785.jpg',
    caption: 'Fully permitted sterile cultivation facilities supplying licensed European medical distributors.',
  },
  {
    id: 'legacy_salon',
    title: 'Private Family & Institutional Advisory',
    sector: 'Multi-Generational Custody',
    yearLink: '2020',
    image: '/src/assets/images/family_legacy_wealth_1796173914952.jpg',
    caption: 'Long-horizon capital preservation designed for endowments, trusts, and private family offices.',
  },
];

export const AboutSection: React.FC<AboutSectionProps> = ({
  onExploreOpportunities,
  onOpenManaged,
  onOpenAuth,
  isSignedIn,
}) => {
  const { tr } = useTranslation();
  const [selectedYear, setSelectedYear] = useState<string>(JOURNEY_MILESTONES[0].year);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState<number>(0);
  const [isGalleryHovered, setIsGalleryHovered] = useState<boolean>(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (isGalleryHovered || lightboxIdx !== null) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setSelectedPhotoIdx((prev) => (prev + 1) % SECTOR_GALLERY.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isGalleryHovered, lightboxIdx]);

  const handleSelectMilestone = (year: string) => {
    setSelectedYear(year);
    const matchingGalleryIdx = SECTOR_GALLERY.findIndex((item) => item.yearLink === year);
    if (matchingGalleryIdx >= 0) {
      setSelectedPhotoIdx(matchingGalleryIdx);
    }
  };

  return (
    <section
      id="about-kronberg"
      className="py-16 sm:py-24 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 bg-[#E5DFD3] dark:bg-[#141D26] text-[#1B2632] dark:text-[#EEE9DF] transition-colors duration-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 1. ABOUT KRONBERG CAPITAL GROUP — INTRODUCTORY PROSE & AUTO-INTERCHANGING GALLERY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#A35139] dark:text-[#FFB162]">
              {tr('About Kronberg Capital Group')}
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance leading-tight">
              {tr('Building Value. Creating Opportunities. Investing in Tomorrow.')}
            </h2>
            <p className="text-xs font-mono text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
              {tr('Established 2008 · Multi-Asset Institutional Enterprise')}
            </p>
            <div className="space-y-4 text-sm sm:text-base text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed pt-2">
              <p className="text-[#1B2632] dark:text-[#EEE9DF] font-medium">
                {tr("Established in 2008, Kronberg Capital Group traces its origins to the traditional industries of real estate and timber, where the foundations of its investment philosophy were first developed. What began as a focused venture into property development, real estate opportunities, timber resources and related commodities gradually evolved into a diversified investment enterprise with interests spanning multiple sectors of the global economy.")}
              </p>
              <p>
                {tr("Our journey has been shaped by an enduring commitment to identifying valuable opportunities, adapting to changing market conditions and exploring emerging industries with long-term potential.")}
              </p>
            </div>
          </div>

          <div
            className="lg:col-span-7"
            onMouseEnter={() => setIsGalleryHovered(true)}
            onMouseLeave={() => setIsGalleryHovered(false)}
          >
            {/* Clean Auto-Interchanging Photography Spotlight (Zero micro-thumbnail line) */}
            <div className="rounded-2xl bg-[#FAF7F2] dark:bg-[#1B2632] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 overflow-hidden shadow-xl">
              <div
                className="relative h-80 sm:h-96 overflow-hidden group cursor-pointer bg-[#141D26]"
                onClick={() => setLightboxIdx(selectedPhotoIdx)}
              >
                {SECTOR_GALLERY.map((photo, idx) => {
                  const isActive = idx === selectedPhotoIdx;
                  return (
                    <img
                      key={photo.id}
                      src={photo.image}
                      alt={photo.title}
                      className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 ease-out ${
                        isActive ? 'opacity-100 animate-kenburns' : 'opacity-0 pointer-events-none'
                      }`}
                    />
                  );
                })}
                <div className="absolute inset-0 bg-gradient-to-t from-[#141D26] via-[#1B2632]/25 to-transparent" />
                <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-10">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPhotoIdx((selectedPhotoIdx - 1 + SECTOR_GALLERY.length) % SECTOR_GALLERY.length);
                    }}
                    className="p-2 rounded-xl bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] transition-colors cursor-pointer"
                    title="Previous Photograph"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPhotoIdx((selectedPhotoIdx + 1) % SECTOR_GALLERY.length);
                    }}
                    className="p-2 rounded-xl bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/35 text-[#EEE9DF] hover:text-[#FFB162] transition-colors cursor-pointer"
                    title="Next Photograph"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIdx(selectedPhotoIdx);
                    }}
                    className="p-2 rounded-xl bg-[#1B2632]/85 hover:bg-[#1B2632] border border-[#FFB162]/40 text-[#FFB162] transition-colors cursor-pointer"
                    title="Enlarge Photograph"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="absolute bottom-4 left-5 right-5 text-[#EEE9DF] z-10 space-y-2.5">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#FFB162] block">
                      {SECTOR_GALLERY[selectedPhotoIdx].sector}
                    </span>
                    <h3 className="text-lg sm:text-xl font-display font-bold">
                      {SECTOR_GALLERY[selectedPhotoIdx].title}
                    </h3>
                    <p className="text-xs text-[#C9C1B1] mt-0.5 line-clamp-2">
                      {SECTOR_GALLERY[selectedPhotoIdx].caption}
                    </p>
                  </div>

                  {/* Minimal Progress Indicator Bars */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-1.5 flex-1">
                      {SECTOR_GALLERY.map((photo, idx) => (
                        <button
                          key={photo.id}
                          type="button"
                          aria-label={`View ${photo.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPhotoIdx(idx);
                            setSelectedYear(photo.yearLink);
                          }}
                          className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                            idx === selectedPhotoIdx
                              ? 'flex-[2] bg-[#FFB162]'
                              : 'flex-1 bg-[#EEE9DF]/25 hover:bg-[#EEE9DF]/50'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-mono text-[#C9C1B1] shrink-0">
                      {selectedPhotoIdx + 1} / {SECTOR_GALLERY.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. OUR JOURNEY (2008 – PRESENT) — PHOTO-ILLUSTRATED TIMELINE */}
        <div className="space-y-8 pt-12 border-t border-[#C9C1B1]/75 dark:border-[#FFB162]/20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#A35139] dark:text-[#FFB162] block">
                {tr('Institutional Heritage')}
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {tr('Our Journey')}
              </h3>
            </div>

            {/* Interactive Timeline Year Selector */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#FAF7F2] dark:bg-[#1B2632] border border-[#C9C1B1] dark:border-[#FFB162]/25">
              {JOURNEY_MILESTONES.map((m) => (
                <button
                  key={m.year}
                  onClick={() => handleSelectMilestone(m.year)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                    selectedYear === m.year
                      ? 'bg-gradient-to-r from-[#FFB162] to-[#D97F43] text-[#1B2632] font-bold'
                      : 'text-[#2C3B4D] dark:text-[#C9C1B1] hover:text-[#1B2632] dark:hover:text-[#EEE9DF]'
                  }`}
                >
                  {tr(m.year)}
                </button>
              ))}
            </div>
          </div>

          {/* Milestones Timeline List with Distinct Natural Sector Photography */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {JOURNEY_MILESTONES.map((item, idx) => {
              const isHighlighted = selectedYear === item.year;
              const isSpanning = idx === JOURNEY_MILESTONES.length - 1;
              return (
                <div
                  key={item.year}
                  onClick={() => handleSelectMilestone(item.year)}
                  className={`card-interactive rounded-2xl border overflow-hidden cursor-pointer flex flex-col justify-between group ${
                    isSpanning ? 'md:col-span-2 lg:col-span-3 lg:grid lg:grid-cols-12' : ''
                  } ${
                    isHighlighted
                      ? 'bg-[#FAF7F2] dark:bg-[#2C3B4D] border-[#FFB162] shadow-lg shadow-[#1B2632]/10'
                      : 'bg-[#FAF7F2] dark:bg-[#1B2632] border-[#C9C1B1]/75 dark:border-[#FFB162]/20 hover:border-[#FFB162]/60'
                  }`}
                >
                  <div className={`relative overflow-hidden bg-[#141D26] ${isSpanning ? 'h-48 lg:h-full lg:col-span-4' : 'h-36'}`}>
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/90 via-[#1B2632]/20 to-transparent" />
                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#1B2632]/90 border border-[#FFB162]/40 text-[#FFB162] font-bold">
                        {tr(item.year)}
                      </span>
                      <span className="text-[10px] text-[#EEE9DF]/90 truncate max-w-[180px]">
                        {tr(item.imageLabel)}
                      </span>
                    </div>
                  </div>

                  <div className={`p-6 space-y-3 flex flex-col justify-between ${isSpanning ? 'lg:col-span-8' : ''}`}>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-[#A35139] dark:text-[#FFB162] font-bold">
                          {tr(item.year)}
                        </span>
                        <span className="text-[#2C3B4D]/75 dark:text-[#C9C1B1]/80">
                          0{idx + 1}
                        </span>
                      </div>
                      <h4 className="text-base sm:text-lg font-bold tracking-tight">
                        {tr(item.year)} – {tr(item.title)}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                        {tr(item.description)}
                      </p>
                    </div>

                    {isSpanning && (
                      <p className="text-xs sm:text-sm text-[#1B2632] dark:text-[#EEE9DF] pt-4 border-t border-[#C9C1B1]/60 dark:border-[#FFB162]/20 leading-relaxed">
                        {tr("Our continued evolution reflects a belief that successful investment management requires research, adaptability, disciplined risk assessment and a forward-looking understanding of global markets.")}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. OUR INVESTMENT PHILOSOPHY — WITH INTELLIGENCE ROOM PHOTOGRAPHY */}
        <div className="card-interactive rounded-2xl overflow-hidden bg-[#FAF7F2] dark:bg-[#1B2632] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-md">
          <div className="lg:col-span-5 relative min-h-[260px] bg-[#141D26] overflow-hidden group">
            <img
              src="/src/assets/images/news_intelligence_briefing_1796173915604.jpg"
              alt="Kronberg Macro Research and Investment Strategy Room"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/90 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-[#EEE9DF]">
              <div className="flex items-center gap-2 text-xs font-mono text-[#FFB162] uppercase tracking-wider">
                <Compass className="w-4 h-4" />
                <span>{tr('Strategic Approach')}</span>
              </div>
              <p className="font-display text-lg font-bold mt-1">
                {tr('Research-Led Multi-Asset Discipline')}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 space-y-4 text-sm sm:text-base text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed flex flex-col justify-center">
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1B2632] dark:text-[#EEE9DF]">
              {tr('Our Investment Philosophy')}
            </h3>
            <p className="text-[#1B2632] dark:text-[#EEE9DF] font-medium">
              {tr("At Kronberg Capital Group, we believe that meaningful financial growth begins with informed decisions and a clear understanding of the opportunities and risks within every market.")}
            </p>
            <p>
              {tr("Our investment approach emphasizes diversification, market research, technical and fundamental analysis, strategic asset allocation and continuous evaluation of changing economic conditions.")}
            </p>
            <p>
              {tr("By maintaining exposure to different industries and asset classes, we seek to identify opportunities across varying market cycles while remaining conscious of the risks associated with financial markets.")}
            </p>
          </div>
        </div>

        {/* 4. OUR VISION & OUR MISSION — PHOTO-BACKED DUAL CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card-interactive rounded-2xl overflow-hidden bg-[#FAF7F2] dark:bg-[#1B2632] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 flex flex-col group shadow-sm">
            <div className="relative h-48 overflow-hidden bg-[#141D26]">
              <img
                src="/src/assets/images/london_canalside_financial_1796174579061.jpg"
                alt="London Global Financial Skyline Vision"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/85 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-6 flex items-center gap-2 text-xs font-mono text-[#FFB162] uppercase tracking-wider">
                <Eye className="w-4 h-4" />
                <span>{tr('Long-Term Direction')}</span>
              </div>
            </div>
            <div className="p-8 space-y-3">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">{tr('Our Vision')}</h3>
              <p className="text-sm text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                {tr("To become a respected international investment organization recognized for strategic thinking, responsible investment practices, innovation and a lasting contribution to the global financial landscape.")}
              </p>
            </div>
          </div>

          <div className="card-interactive rounded-2xl overflow-hidden bg-[#FAF7F2] dark:bg-[#1B2632] border border-[#C9C1B1]/75 dark:border-[#FFB162]/25 flex flex-col group shadow-sm">
            <div className="relative h-48 overflow-hidden bg-[#141D26]">
              <img
                src="/src/assets/images/zurich_commercial_tower_1796174576368.jpg"
                alt="Zurich Financial District Operational Headquarters"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141D26]/85 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-6 flex items-center gap-2 text-xs font-mono text-[#FFB162] uppercase tracking-wider">
                <Target className="w-4 h-4" />
                <span>{tr('Operational Standard')}</span>
              </div>
            </div>
            <div className="p-8 space-y-3">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">{tr('Our Mission')}</h3>
              <p className="text-sm text-[#2C3B4D] dark:text-[#C9C1B1] leading-relaxed">
                {tr("To identify promising investment opportunities, apply disciplined financial strategies and create a professional investment environment built around transparency, accountability and sustainable long-term value.")}
              </p>
            </div>
          </div>
        </div>

        {/* 5. CLOSING BRAND SIGNATURE WITH OFFICIAL CREST & ACTIONS */}
        <div className="rounded-2xl p-8 sm:p-12 bg-gradient-to-br from-[#1B2632] via-[#2C3B4D] to-[#141D26] border border-[#FFB162]/40 text-[#EEE9DF] flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 max-w-3xl">
            <div className="w-44 aspect-[3/2] rounded-xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/50 shadow-xl shrink-0">
              <img
                src="/src/assets/images/kronberg_official_seal_1796172451993.jpg"
                alt="Kronberg Capital Group Official Gold Crest"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="space-y-2">
              <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#FFB162] block">
                Kronberg Capital Group
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight gold-gradient-text-on-navy">
                {tr('Rooted in Experience. Driven by Opportunity. Focused on the Future.')}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!isSignedIn ? (
              <button
                onClick={() => onOpenAuth('register')}
                className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-[0.99]"
              >
                <span>{tr('Open Investor Account')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onOpenManaged}
                className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-[#1B2632] bg-gradient-to-r from-[#FFB162] to-[#D97F43] hover:brightness-110 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-[0.99]"
              >
                <span>{tr('Access Index Funds')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onExploreOpportunities}
              className="px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold text-[#EEE9DF] bg-[#2C3B4D] border border-[#FFB162]/40 hover:border-[#FFB162] transition-all cursor-pointer whitespace-nowrap active:scale-[0.99]"
            >
              {tr('Explore Asset Classes')}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Photo Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#141D26]/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl overflow-hidden bg-[#1B2632] border border-[#FFB162]/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxIdx(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-[#141D26]/80 text-[#EEE9DF] hover:text-[#FFB162] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={SECTOR_GALLERY[lightboxIdx].image}
              alt={SECTOR_GALLERY[lightboxIdx].title}
              className="w-full max-h-[72vh] object-contain bg-[#141D26]"
            />
            <div className="p-4 border-t border-[#FFB162]/20 flex items-center justify-between gap-4 text-[#EEE9DF]">
              <div>
                <span className="text-[11px] font-mono text-[#FFB162] uppercase">{SECTOR_GALLERY[lightboxIdx].sector}</span>
                <h4 className="font-display font-bold text-base">{SECTOR_GALLERY[lightboxIdx].title}</h4>
                <p className="text-xs text-[#C9C1B1] mt-0.5">{SECTOR_GALLERY[lightboxIdx].caption}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setLightboxIdx((lightboxIdx - 1 + SECTOR_GALLERY.length) % SECTOR_GALLERY.length)}
                  className="p-2 rounded-lg bg-[#2C3B4D] hover:bg-[#37495F] text-[#EEE9DF] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % SECTOR_GALLERY.length)}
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

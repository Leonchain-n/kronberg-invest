import { useState, useEffect } from 'react';
import { SupportedLanguage } from '../types';

export interface TranslationDict {
  nav: {
    home: string;
    about: string;
    opportunities: string;
    markets: string;
    howItWorks: string;
    contact: string;
    tools: string;
    login: string;
    register: string;
    dashboard: string;
    admin: string;
    logout: string;
    news?: string;
    managed?: string;
    searchPlaceholder: string;
  };
  hero: {
    headline: string;
    supporting: string;
    getStarted: string;
    explore: string;
    aumMetric: string;
    aumDesc: string;
    custodyMetric: string;
    custodyDesc: string;
    clientsMetric: string;
    clientsDesc: string;
  };
  categories: {
    title: string;
    subtitle: string;
    stocks: string;
    real_estate: string;
    cannabis: string;
    crypto: string;
    forex: string;
    timber: string;
    commodities: string;
    viewAsset: string;
    investNow: string;
    minInvest: string;
    risk: string;
    yield: string;
  };
  dashboard: {
    portfolioValue: string;
    totalInvested: string;
    availableCash: string;
    unrealizedPnL: string;
    realizedPnL: string;
    allocation: string;
    performance: string;
    holdings: string;
    transactions: string;
    deposit: string;
    withdraw: string;
    kycStatus: string;
    kycVerify: string;
    security: string;
    downloadStatement: string;
    units: string;
    avgPrice: string;
    currentPrice: string;
    totalReturn: string;
    action: string;
    buyMore: string;
  };
  admin: {
    title: string;
    subtitle: string;
    registeredUsers: string;
    pendingKyc: string;
    aumTotal: string;
    txQueue: string;
    approve: string;
    reject: string;
    editAsset: string;
    newAnnouncement: string;
    auditLogs: string;
    userManagement: string;
  };
  compliance: {
    riskTitle: string;
    riskText: string;
    regulatoryNotice: string;
    cannabisNotice: string;
    allRightsReserved: string;
  };
}

export const translations: Record<SupportedLanguage, TranslationDict> = {
  en: {
    nav: {
      home: 'Home',
      about: 'About Us',
      opportunities: 'Opportunities',
      markets: 'Markets',
      howItWorks: 'How It Works',
      contact: 'Contact',
      tools: 'Calculators',
      login: 'Sign In',
      register: 'Open Account',
      dashboard: 'Portfolio',
      admin: 'Administrator',
      logout: 'Sign Out',
      searchPlaceholder: 'Search equities, real estate, commodities...',
    },
    hero: {
      headline: 'Build Wealth. Invest Beyond Boundaries.',
      supporting: 'Discover diversified investment opportunities across global financial markets and real-world assets. Access a smarter approach to investing with a platform designed around transparency, innovation and long-term growth.',
      getStarted: 'Begin Investing',
      explore: 'Explore Opportunities',
      aumMetric: '$4.85 Billion',
      aumDesc: 'Institutional Assets Under Custody',
      custodyMetric: '100% Segregated',
      custodyDesc: 'Tier-1 Regulated Custodian Vaults',
      clientsMetric: '142 Countries',
      clientsDesc: 'Global Accredited Investors',
    },
    categories: {
      title: 'Institutional Asset Classes',
      subtitle: 'Engineered for capital preservation, uncorrelated diversification and sustainable alpha generation.',
      stocks: 'Stocks & Equities',
      real_estate: 'Prime Real Estate',
      cannabis: 'Licensed Cannabis',
      crypto: 'Digital Assets & Crypto',
      forex: 'Foreign Exchange',
      timber: 'Sustainable Timberland',
      commodities: 'Natural Resources',
      viewAsset: 'Review Prospectus',
      investNow: 'Allocate Capital',
      minInvest: 'Minimum Ticket',
      risk: 'Risk Profile',
      yield: 'Targeted Annual Yield',
    },
    dashboard: {
      portfolioValue: 'Total Portfolio Valuation',
      totalInvested: 'Total Capital Deployed',
      availableCash: 'Liquidity & Cash Reserve',
      unrealizedPnL: 'Unrealized P&L',
      realizedPnL: 'Realized Gains',
      allocation: 'Asset Allocation Matrix',
      performance: 'Performance Trajectory',
      holdings: 'Active Holdings',
      transactions: 'Ledger & Transactions',
      deposit: 'Deposit Funds',
      withdraw: 'Request Redemption',
      kycStatus: 'Verification Status',
      kycVerify: 'Complete Institutional KYC',
      security: 'Security & 2FA',
      downloadStatement: 'Export Statement (PDF/CSV)',
      units: 'Positions / Units',
      avgPrice: 'Entry Price',
      currentPrice: 'Market Valuation',
      totalReturn: 'Net Return',
      action: 'Execution',
      buyMore: 'Increase Position',
    },
    admin: {
      title: 'Enterprise Management Console',
      subtitle: 'Executive governance, asset oversight, compliance approvals and audit surveillance.',
      registeredUsers: 'Registered Investors',
      pendingKyc: 'Pending KYC Submissions',
      aumTotal: 'Aggregated Platform AUM',
      txQueue: 'Pending Transaction Queue',
      approve: 'Approve & Settle',
      reject: 'Reject Submission',
      editAsset: 'Rebalance Asset Valuation',
      newAnnouncement: 'Broadcast Announcement',
      auditLogs: 'Forensic Audit Logs',
      userManagement: 'Investor Directory',
    },
    compliance: {
      riskTitle: 'Institutional Risk Disclosure',
      riskText: 'Capital at risk. Past performance provides no guarantee of future returns. Asset values fluctuate and investors may recover less than originally subscribed. Multi-asset investments are intended exclusively for accredited and qualified investors.',
      regulatoryNotice: 'Kronberg Capital Group operates in accordance with applicable securities commissions and prudential financial market regulations. All client deposits are maintained in segregated institutional trust accounts.',
      cannabisNotice: 'Cannabis investments are restricted strictly to fully licensed, medically compliant operators in jurisdictions where adult-use or medicinal cannabis is officially legalized by national regulatory authorities.',
      allRightsReserved: 'Kronberg Capital Group. All rights reserved.',
    },
  },

  fr: {
    nav: {
      home: 'Accueil',
      about: 'À Propos',
      opportunities: 'Opportunités',
      markets: 'Marchés',
      howItWorks: 'Comment ça marche',
      contact: 'Contact',
      tools: 'Calculatrices',
      login: 'Connexion',
      register: 'Ouvrir un Compte',
      dashboard: 'Portefeuille',
      admin: 'Administration',
      logout: 'Déconnexion',
      searchPlaceholder: 'Rechercher actions, immobilier, matières...',
    },
    hero: {
      headline: 'Bâtir la Richesse. Investir Sans Frontières.',
      supporting: 'Découvrez des opportunités d’investissement diversifiées sur les marchés financiers mondiaux et les actifs réels. Une approche rigoureuse orientée sur la transparence et la croissance pérenne.',
      getStarted: 'Commencer à Investir',
      explore: 'Explorer les Actifs',
      aumMetric: '4,85 Milliards $',
      aumDesc: 'Actifs sous gestion institutionnelle',
      custodyMetric: '100% Ségrégé',
      custodyDesc: 'Comptes de dépôt de premier rang',
      clientsMetric: '142 Pays',
      clientsDesc: 'Investisseurs qualifiés mondiaux',
    },
    categories: {
      title: 'Classes d’Actifs Institutionnelles',
      subtitle: 'Conçues pour la préservation du capital et une diversification décorrélée.',
      stocks: 'Actions & Titres Mondiaux',
      real_estate: 'Immobilier de Prestige',
      cannabis: 'Cannabis Thérapeutique Homologué',
      crypto: 'Actifs Numériques & Crypto',
      forex: 'Marché des Changes (Forex)',
      timber: 'Sylviculture Durable & Bois',
      commodities: 'Ressources Naturelles & Métaux',
      viewAsset: 'Consulter le Prospectus',
      investNow: 'Allouer le Capital',
      minInvest: 'Ticket Minimum',
      risk: 'Profil de Risque',
      yield: 'Rendement Cible Annuel',
    },
    dashboard: {
      portfolioValue: 'Valorisation Totale du Portefeuille',
      totalInvested: 'Capital Engagé',
      availableCash: 'Liquidités Disponibles',
      unrealizedPnL: 'Plus-value Latente',
      realizedPnL: 'Gains Réalisés',
      allocation: 'Allocation d’Actifs',
      performance: 'Trajectoire de Performance',
      holdings: 'Positions Détenues',
      transactions: 'Historique des Opérations',
      deposit: 'Créditer le Compte',
      withdraw: 'Demander un Rachat',
      kycStatus: 'Statut de Vérification',
      kycVerify: 'Compléter la Vérification KYC',
      security: 'Sécurité & Double Facteur',
      downloadStatement: 'Exporter le Relevé (PDF/CSV)',
      units: 'Titres Détenus',
      avgPrice: 'Prix d’Achat Moyen',
      currentPrice: 'Cours Actuel',
      totalReturn: 'Rendement Net',
      action: 'Opération',
      buyMore: 'Augmenter la Position',
    },
    admin: {
      title: 'Console de Gestion Entreprise',
      subtitle: 'Gouvernance, conformité KYC, gestion d’actifs et audit de sécurité.',
      registeredUsers: 'Investisseurs Inscrits',
      pendingKyc: 'Dossiers KYC en Attente',
      aumTotal: 'AUM Global de la Plateforme',
      txQueue: 'Transactions en Attente',
      approve: 'Valider et Régler',
      reject: 'Rejeter le Dossier',
      editAsset: 'Ajuster les Cotations',
      newAnnouncement: 'Publier un Communiqué',
      auditLogs: 'Journal d’Audit Forensique',
      userManagement: 'Annuaire des Investisseurs',
    },
    compliance: {
      riskTitle: 'Avertissement sur les Risques Financiers',
      riskText: 'Le capital investi comporte des risques de perte. Les performances passées ne préjugent pas des performances futures.',
      regulatoryNotice: 'Kronberg Capital Group opère conformément aux réglementations financières internationales. Les avoirs des clients sont ségrégués.',
      cannabisNotice: 'Les investissements dans l’industrie du cannabis sont réservés aux opérateurs détenant toutes les licences requises dans les juridictions autorisées.',
      allRightsReserved: 'Kronberg Capital Group. Tous droits réservés.',
    },
  },

  es: {
    nav: {
      home: 'Inicio',
      about: 'Nosotros',
      opportunities: 'Oportunidades',
      markets: 'Mercados',
      howItWorks: 'Cómo Funciona',
      contact: 'Contacto',
      tools: 'Calculadoras',
      login: 'Iniciar Sesión',
      register: 'Crear Cuenta',
      dashboard: 'Portafolio',
      admin: 'Administración',
      logout: 'Cerrar Sesión',
      searchPlaceholder: 'Buscar acciones, inmuebles, materias primas...',
    },
    hero: {
      headline: 'Construya Riqueza. Invierta Sin Fronteras.',
      supporting: 'Descubra oportunidades diversificadas en mercados financieros globales y activos tangibles de alto rendimiento con total transparencia e innovación.',
      getStarted: 'Comenzar a Invertir',
      explore: 'Explorar Oportunidades',
      aumMetric: '$4.85 Mil Millones',
      aumDesc: 'Activos Institucionales en Custodia',
      custodyMetric: '100% Segregado',
      custodyDesc: 'Bóvedas de Custodia Regulada',
      clientsMetric: '142 Países',
      clientsDesc: 'Inversionistas Acreditados',
    },
    categories: {
      title: 'Clases de Activos Institucionales',
      subtitle: 'Estructuradas para la preservación patrimonial y diversificación no correlacionada.',
      stocks: 'Acciones y Renta Variable',
      real_estate: 'Bienes Raíces de Lujo',
      cannabis: 'Industria de Cannabis Legal',
      crypto: 'Criptomonedas y Activos Digitales',
      forex: 'Mercado de Divisas (Forex)',
      timber: 'Maderas Sostenibles y Silvicultura',
      commodities: 'Recursos Naturales y Metales',
      viewAsset: 'Ver Folleto',
      investNow: 'Asignar Capital',
      minInvest: 'Inversión Mínima',
      risk: 'Perfil de Riesgo',
      yield: 'Rendimiento Anual Objetivo',
    },
    dashboard: {
      portfolioValue: 'Valor Total del Portafolio',
      totalInvested: 'Capital Total Invertido',
      availableCash: 'Liquidez y Efectivo',
      unrealizedPnL: 'P&L No Realizado',
      realizedPnL: 'Ganancias Realizadas',
      allocation: 'Distribución de Activos',
      performance: 'Rendimiento Histórico',
      holdings: 'Posiciones Activas',
      transactions: 'Libro de Transacciones',
      deposit: 'Depositar Fondos',
      withdraw: 'Solicitar Retiro',
      kycStatus: 'Estado de Verificación',
      kycVerify: 'Completar Verificación KYC',
      security: 'Seguridad y 2FA',
      downloadStatement: 'Exportar Extracto (PDF/CSV)',
      units: 'Unidades',
      avgPrice: 'Precio de Compra',
      currentPrice: 'Precio de Mercado',
      totalReturn: 'Retorno Neto',
      action: 'Operación',
      buyMore: 'Aumentar Posición',
    },
    admin: {
      title: 'Panel de Administración Global',
      subtitle: 'Supervisión de inversores, revisión de cumplimiento y gestión de activos.',
      registeredUsers: 'Usuarios Registrados',
      pendingKyc: 'Verificaciones Pendientes',
      aumTotal: 'AUM Global de la Plataforma',
      txQueue: 'Cola de Transacciones',
      approve: 'Aprobar y Liquidar',
      reject: 'Rechazar Solicitud',
      editAsset: 'Ajustar Valoración',
      newAnnouncement: 'Publicar Anuncio',
      auditLogs: 'Registro de Auditoría',
      userManagement: 'Directorio de Inversores',
    },
    compliance: {
      riskTitle: 'Advertencia sobre Riesgos',
      riskText: 'Su capital está sujeto a riesgo. Los rendimientos pasados no aseguran resultados futuros.',
      regulatoryNotice: 'Kronberg Capital Group opera en estricta conformidad con las directrices de los organismos reguladores correspondientes.',
      cannabisNotice: 'Las inversiones en cannabis están restringidas a entidades autorizadas en jurisdicciones legales.',
      allRightsReserved: 'Kronberg Capital Group. Todos los derechos reservados.',
    },
  },

  de: {
    nav: {
      home: 'Startseite',
      about: 'Über uns',
      opportunities: 'Anlagemöglichkeiten',
      markets: 'Märkte',
      howItWorks: 'Funktionsweise',
      contact: 'Kontakt',
      tools: 'Rechner',
      login: 'Anmelden',
      register: 'Konto eröffnen',
      dashboard: 'Portfolio',
      admin: 'Administrator',
      logout: 'Abmelden',
      searchPlaceholder: 'Aktien, Immobilien, Rohstoffe durchsuchen...',
    },
    hero: {
      headline: 'Vermögen aufbauen. Grenzenlos investieren.',
      supporting: 'Entdecken Sie diversifizierte Anlagemöglichkeiten an globalen Finanzmärkten und Sachwerten. Höchste Transparenz, Innovation und nachhaltiges Wachstum.',
      getStarted: 'Investition starten',
      explore: 'Möglichkeiten erkunden',
      aumMetric: '4,85 Mrd. USD',
      aumDesc: 'Institutionelle verwaltete Vermögen',
      custodyMetric: '100% Segregiert',
      custodyDesc: 'Regulierte Tier-1 Depotverwahrung',
      clientsMetric: '142 Länder',
      clientsDesc: 'Akkreditierte globale Investoren',
    },
    categories: {
      title: 'Institutionelle Anlageklassen',
      subtitle: 'Entwickelt für Kapitalschutz, unkorrelierte Diversifikation und langfristiges Alpha.',
      stocks: 'Aktien & Wertpapiere',
      real_estate: 'Prime Immobilien',
      cannabis: 'Lizenzierte Cannabis-Wirtschaft',
      crypto: 'Digitale Vermögenswerte & Krypto',
      forex: 'Devisenhandel (Forex)',
      timber: 'Nachhaltige Forstwirtschaft',
      commodities: 'Rohstoffe & Edelmetalle',
      viewAsset: 'Prospekt ansehen',
      investNow: 'Kapital anlegen',
      minInvest: 'Mindestanlage',
      risk: 'Risikoprofil',
      yield: 'Zielrendite p.a.',
    },
    dashboard: {
      portfolioValue: 'Gesamtwert des Portfolios',
      totalInvested: 'Investiertes Gesamtkapital',
      availableCash: 'Verfügbare Liquidität',
      unrealizedPnL: 'Unrealisierter G&V',
      realizedPnL: 'Realisierte Gewinne',
      allocation: 'Vermögensallokation',
      performance: 'Wertentwicklung',
      holdings: 'Aktive Positionen',
      transactions: 'Transaktionsprotokoll',
      deposit: 'Einzahlung tätigen',
      withdraw: 'Auszahlung anfordern',
      kycStatus: 'Verifizierungsstatus',
      kycVerify: 'KYC-Prüfung abschließen',
      security: 'Sicherheit & 2FA',
      downloadStatement: 'Kontoauszug herunterladen',
      units: 'Anteile',
      avgPrice: 'Einstandskurs',
      currentPrice: 'Marktpreis',
      totalReturn: 'Gesamtrendite',
      action: 'Aktion',
      buyMore: 'Position aufstocken',
    },
    admin: {
      title: 'Enterprise Management Konsole',
      subtitle: 'Compliance-Prüfung, Marktstammdaten, Transaktionsfreigaben und Audit-Logs.',
      registeredUsers: 'Registrierte Anleger',
      pendingKyc: 'Ausstehende KYC-Prüfungen',
      aumTotal: 'Gesamtes Plattform-AUM',
      txQueue: 'Transaktionswarteschlange',
      approve: 'Freigeben & Abrechnen',
      reject: 'Ablehnen',
      editAsset: 'Bewertung anpassen',
      newAnnouncement: 'Mitteilung veröffentlichen',
      auditLogs: 'Audit-Protokolle',
      userManagement: 'Investoren-Verzeichnis',
    },
    compliance: {
      riskTitle: 'Risikohinweis für Anleger',
      riskText: 'Kapitalanlagen sind mit Risiken verbunden. Vergangene Wertentwicklungen sind keine Garantie für die Zukunft.',
      regulatoryNotice: 'Kronberg Capital Group erfüllt sämtliche regulatorische Vorgaben der zuständigen Aufsichtsbehörden.',
      cannabisNotice: 'Cannabis-Investitionen beschränken sich strikt auf behördlich zugelassene Betreiber in legalisierten Rechtsräumen.',
      allRightsReserved: 'Kronberg Capital Group. Alle Rechte vorbehalten.',
    },
  },

  pt: {
    nav: {
      home: 'Início',
      about: 'Sobre Nós',
      opportunities: 'Oportunidades',
      markets: 'Mercados',
      howItWorks: 'Como Funciona',
      contact: 'Contato',
      tools: 'Calculadoras',
      login: 'Entrar',
      register: 'Abrir Conta',
      dashboard: 'Portfólio',
      admin: 'Administração',
      logout: 'Sair',
      searchPlaceholder: 'Pesquisar ações, imóveis, commodities...',
    },
    hero: {
      headline: 'Construa Patrimônio. Invista Sem Fronteiras.',
      supporting: 'Descubra oportunidades diversificadas em mercados financeiros globais e ativos da economia real com segurança e inovação.',
      getStarted: 'Começar a Investir',
      explore: 'Explorar Oportunidades',
      aumMetric: '$4,85 Bilhões',
      aumDesc: 'Ativos sob Custódia Institucional',
      custodyMetric: '100% Segregado',
      custodyDesc: 'Custódia em Bancos Tier-1',
      clientsMetric: '142 Países',
      clientsDesc: 'Investidores Globais Qualificados',
    },
    categories: {
      title: 'Classes de Ativos Institucionais',
      subtitle: 'Estruturadas para preservação de patrimônio e retorno descorrelacionado.',
      stocks: 'Ações Globais',
      real_estate: 'Imóveis de Alto Padrão',
      cannabis: 'Cannabis Medicinal Licenciada',
      crypto: 'Criptoativos & Moedas Digitais',
      forex: 'Câmbio Internacional (Forex)',
      timber: 'Florestas Sustentáveis & Madeira',
      commodities: 'Recursos Naturais & Minérios',
      viewAsset: 'Ver Prospecto',
      investNow: 'Alocar Capital',
      minInvest: 'Aporte Mínimo',
      risk: 'Perfil de Risco',
      yield: 'Meta de Rendimento Anual',
    },
    dashboard: {
      portfolioValue: 'Valor Total do Portfólio',
      totalInvested: 'Capital Total Investido',
      availableCash: 'Liquidez Disponível',
      unrealizedPnL: 'P&L Não Realizado',
      realizedPnL: 'Ganhos Realizados',
      allocation: 'Alocação de Ativos',
      performance: 'Histórico de Rendimento',
      holdings: 'Posições Ativas',
      transactions: 'Histórico de Transações',
      deposit: 'Depositar Fundos',
      withdraw: 'Solicitar Resgate',
      kycStatus: 'Status de Verificação',
      kycVerify: 'Completar Verificação KYC',
      security: 'Segurança & 2FA',
      downloadStatement: 'Exportar Extrato (PDF/CSV)',
      units: 'Cotas/Unidades',
      avgPrice: 'Preço Médio',
      currentPrice: 'Preço de Mercado',
      totalReturn: 'Retorno Líquido',
      action: 'Operação',
      buyMore: 'Aumentar Posição',
    },
    admin: {
      title: 'Painel Corporativo de Gestão',
      subtitle: 'Controle de investidores, aprovação KYC e monitoramento de transações.',
      registeredUsers: 'Investidores Registrados',
      pendingKyc: 'KYCs Pendentes',
      aumTotal: 'AUM Global da Plataforma',
      txQueue: 'Fila de Transações',
      approve: 'Aprovar e Liquidar',
      reject: 'Rejeitar Solicitação',
      editAsset: 'Ajustar Cotação de Ativos',
      newAnnouncement: 'Publicar Comunicado',
      auditLogs: 'Registros de Auditoria',
      userManagement: 'Diretório de Usuários',
    },
    compliance: {
      riskTitle: 'Declaração de Risco Institucional',
      riskText: 'Investimentos envolvem risco de perda de capital. Rentabilidade passada não representa garantia de retorno futuro.',
      regulatoryNotice: 'A Kronberg Capital Group cumpre com rigor os regulamentos dos mercados financeiros.',
      cannabisNotice: 'Investimentos em cannabis são restritos a empresas licenciadas em jurisdições devidamente autorizadas.',
      allRightsReserved: 'Kronberg Capital Group. Todos os direitos reservados.',
    },
  },

  ar: {
    nav: {
      home: 'الرئيسية',
      about: 'من نحن',
      opportunities: 'الفرص الاستثمارية',
      markets: 'الأسواق',
      howItWorks: 'آلية العمل',
      contact: 'اتصل بنا',
      tools: 'الحاسبات المالية',
      login: 'تسجيل الدخول',
      register: 'فتح حساب',
      dashboard: 'المحفظة',
      admin: 'الإدارة',
      logout: 'تسجيل الخروج',
      searchPlaceholder: 'ابحث عن الأسهم، العقارات، السلع...',
    },
    hero: {
      headline: 'ابنِ ثروتك. استثمر بلا حدود.',
      supporting: 'اكتشف فرصاً استثمارية متنوعة عبر الأسواق المالية العالمية والأصول الحقيقية الملموسة. نهج متقدم مبني على الشفافية والأمان والنمو طويل الأجل.',
      getStarted: 'ابدأ الاستثمار',
      explore: 'استكشف الفرص',
      aumMetric: '4.85 مليار دولار',
      aumDesc: 'أصول مؤسسية تحت الحفظ',
      custodyMetric: '100% منفصلة',
      custodyDesc: 'خزائن حفظ مؤمنة ومرخصة',
      clientsMetric: '142 دولة',
      clientsDesc: 'مستثمرون مؤهلون عالمياً',
    },
    categories: {
      title: 'فئات الأصول المؤسسية',
      subtitle: 'مصممة لحفظ رأس المال وتحقيق تنويع استثماري متميز.',
      stocks: 'الأسهم والشركات العالمية',
      real_estate: 'العقارات الفاخرة',
      cannabis: 'صناعة القنب الطبية المرخصة',
      crypto: 'الأصول الرقمية والعملات المشفرة',
      forex: 'سوق العملات الأجنبية (فوركس)',
      timber: 'الغابات المستدامة والأخشاب',
      commodities: 'الموارد الطبيعية والمعادن',
      viewAsset: 'الاطلاع على النشرة',
      investNow: 'تخصيص رأس المال',
      minInvest: 'الحد الأدنى للاستثمار',
      risk: 'مستوى المخاطر',
      yield: 'العائد السنوي المستهدف',
    },
    dashboard: {
      portfolioValue: 'القيمة الإجمالية للمحفظة',
      totalInvested: 'إجمالي رأس المال المستثمر',
      availableCash: 'السيولة النقدية المتاحة',
      unrealizedPnL: 'الأرباح غير المحققة',
      realizedPnL: 'الأرباح المحققة',
      allocation: 'توزيع الأصول',
      performance: 'مسار الأداء',
      holdings: 'الأصول المملوكة',
      transactions: 'سجل العمليات',
      deposit: 'إيداع أموال',
      withdraw: 'طلب سحب',
      kycStatus: 'حالة التحقق',
      kycVerify: 'إكمال التحقق المؤسسي KYC',
      security: 'الأمان والتحقق الثنائي',
      downloadStatement: 'تصدير كشف الحساب (PDF/CSV)',
      units: 'الوحدات / الأسهم',
      avgPrice: 'سعر الشراء',
      currentPrice: 'سعر السوق',
      totalReturn: 'صافي العائد',
      action: 'إجراء',
      buyMore: 'زيادة المركز',
    },
    admin: {
      title: 'لوحة التحكم المؤسسية',
      subtitle: 'الحوكمة، التحقق من المستثمرين، إدارة الأصول ومراقبة العمليات.',
      registeredUsers: 'المستثمرون المسجلون',
      pendingKyc: 'طلبات التحقق المعلقة',
      aumTotal: 'إجمالي الأصول المدارة',
      txQueue: 'قائمة المعاملات المعلقة',
      approve: 'موافقة وتسوية',
      reject: 'رفض الطلب',
      editAsset: 'تعديل التقييم',
      newAnnouncement: 'نشر إعلان رسمي',
      auditLogs: 'سجلات التدقيق الجنائي',
      userManagement: 'دليل المستثمرين',
    },
    compliance: {
      riskTitle: 'إفصاح المخاطر المالية',
      riskText: 'الاستثمار ينطوي على مخاطر تقلب رأس المال. الأداء السابق لا يضمن العوائد المستقبلية.',
      regulatoryNotice: 'تعمل كرونبيرغ كابيتال جروب وفق أعلى المعايير التنظيمية والرقابية المعتمدة عالمياً.',
      cannabisNotice: 'تقتصر استثمارات القنب فقط على المشغلين المرخصين بالكامل في الدول التي تقر الاستخدام قانونياً.',
      allRightsReserved: 'كرونبيرغ كابيتال جروب. جميع الحقوق محفوظة.',
    },
  },

  zh: {
    nav: {
      home: '首页',
      about: '关于我们',
      opportunities: '投资机遇',
      markets: '全球市场',
      howItWorks: '运作机制',
      contact: '联系我们',
      tools: '财富计算器',
      login: '登录',
      register: '开立账户',
      dashboard: '投资组合',
      admin: '管理后台',
      logout: '安全退出',
      searchPlaceholder: '搜索股票、地产、大宗商品...',
    },
    hero: {
      headline: '构建财富 · 跨越投资边界',
      supporting: '探索跨越全球金融市场与实物资产的多元化投资机遇。依托透明度、创新与长期稳健增长，赋能智慧财富管理。',
      getStarted: '开启投资',
      explore: '探索机遇',
      aumMetric: '48.5 亿美元',
      aumDesc: '机构托管资产规模',
      custodyMetric: '100% 隔离托管',
      custodyDesc: '一级合规信托账户',
      clientsMetric: '142 个国家',
      clientsDesc: '全球高净值与合格投资人',
    },
    categories: {
      title: '机构级多元资产类别',
      subtitle: '专为资本保值、低相关性分散与可持续超额收益设计。',
      stocks: '全球股票与股权',
      real_estate: '高阶核心地产',
      cannabis: '合规许可大麻产业',
      crypto: '数字资产与加密货币',
      forex: '外汇市场 (Forex)',
      timber: '可持续林业与木材',
      commodities: '自然资源与贵金属',
      viewAsset: '查看招募说明',
      investNow: '配置资本',
      minInvest: '最低起投额',
      risk: '风险等级',
      yield: '目标年化收益',
    },
    dashboard: {
      portfolioValue: '投资组合总资产',
      totalInvested: '累计投资本金',
      availableCash: '可用现金流动性',
      unrealizedPnL: '未实现盈亏',
      realizedPnL: '已实现收益',
      allocation: '资产配置矩阵',
      performance: '收益走势分析',
      holdings: '当前持仓标的',
      transactions: '资金往来明细',
      deposit: '存入资金',
      withdraw: '申请赎回',
      kycStatus: '身份合规状态',
      kycVerify: '完成机构级 KYC 认证',
      security: '账户安全与双重认证',
      downloadStatement: '导出账户账单 (PDF/CSV)',
      units: '持仓份额',
      avgPrice: '持仓均价',
      currentPrice: '当前市价',
      totalReturn: '净收益率',
      action: '操作',
      buyMore: '追加持仓',
    },
    admin: {
      title: '企业级资产管理控制台',
      subtitle: '投资者准入、合规审查、资产估值与交易结算中心。',
      registeredUsers: '注册投资人',
      pendingKyc: '待审核 KYC 申请',
      aumTotal: '平台总托管资产 AUM',
      txQueue: '待审批资金流水',
      approve: '审批并结算',
      reject: '驳回申请',
      editAsset: '调整标的估值',
      newAnnouncement: '发布官方公告',
      auditLogs: '安全审计日志',
      userManagement: '投资人名册',
    },
    compliance: {
      riskTitle: '投资风险提示',
      riskText: '资本投资存在市场波动风险。过往业绩不代表未来收益表现。多元资产投资面向专业及合格投资机构。',
      regulatoryNotice: 'Kronberg Capital Group 严格遵循国际金融监管规范，所有客户资产均受独立银行信托隔离保护。',
      cannabisNotice: '大麻相关投资仅限于在当地法律明确许可合法经营的国家和地区的持牌实体。',
      allRightsReserved: 'Kronberg Capital Group. 版权所有。',
    },
  },

  it: {
    nav: {
      home: 'Home',
      about: 'Chi Siamo',
      opportunities: 'Opportunità',
      markets: 'Mercati',
      howItWorks: 'Come Funziona',
      contact: 'Contatti',
      tools: 'Calcolatori',
      login: 'Accedi',
      register: 'Apri Conto',
      dashboard: 'Portafoglio',
      admin: 'Amministrazione',
      logout: 'Disconnetti',
      searchPlaceholder: 'Cerca azioni, immobili, materie prime...',
    },
    hero: {
      headline: 'Costruisci Ricchezza. Investi Oltre i Confini.',
      supporting: 'Scopri opportunità di investimento diversificate nei mercati finanziari globali e negli asset reali con la massima trasparenza e innovazione.',
      getStarted: 'Inizia ad Investire',
      explore: 'Esplora Opportunità',
      aumMetric: '$4,85 Miliardi',
      aumDesc: 'Asset in Custodia Istituzionale',
      custodyMetric: '100% Segregati',
      custodyDesc: 'Caveau di Custodia Regolamentati Tier-1',
      clientsMetric: '142 Paesi',
      clientsDesc: 'Investitori Istituzionali Globali',
    },
    categories: {
      title: 'Classi di Attività Istituzionali',
      subtitle: 'Progettate per la preservazione del capitale e una diversificazione decorrelata.',
      stocks: 'Azioni ed Equities Globali',
      real_estate: 'Immobiliare di Pregio',
      cannabis: 'Cannabis Terapeutica Autorizzata',
      crypto: 'Asset Digitali & Criptovalute',
      forex: 'Mercato dei Cambi (Forex)',
      timber: 'Foreste Sostenibili & Legname',
      commodities: 'Risorse Naturali & Metalli',
      viewAsset: 'Visualizza Prospetto',
      investNow: 'Alloca Capitale',
      minInvest: 'Importo Minimo',
      risk: 'Profilo di Rischio',
      yield: 'Rendimento Annuo Obiettivo',
    },
    dashboard: {
      portfolioValue: 'Valutazione Totale Portafoglio',
      totalInvested: 'Capitale Complessivo Investito',
      availableCash: 'Liquidità Disponibile',
      unrealizedPnL: 'P&L Non Realizzato',
      realizedPnL: 'Guadagni Realizzati',
      allocation: 'Allocazione del Capitale',
      performance: 'Andamento Storico',
      holdings: 'Posizioni Aperte',
      transactions: 'Registro Operazioni',
      deposit: 'Deposita Fondi',
      withdraw: 'Richiedi Riscatto',
      kycStatus: 'Stato di Verifica',
      kycVerify: 'Completa Verifica KYC',
      security: 'Sicurezza & 2FA',
      downloadStatement: 'Esporta Estratto Conto (PDF/CSV)',
      units: 'Quote / Titoli',
      avgPrice: 'Prezzo Medio di Carico',
      currentPrice: 'Prezzo di Mercato',
      totalReturn: 'Rendimento Netto',
      action: 'Azione',
      buyMore: 'Incrementa Quota',
    },
    admin: {
      title: 'Console di Gestione Aziendale',
      subtitle: 'Governance istituzionale, approvazione KYC, gestione asset e registri di audit.',
      registeredUsers: 'Investitori Registrati',
      pendingKyc: 'Verifiche KYC in Attesa',
      aumTotal: 'AUM Globale della Piattaforma',
      txQueue: 'Coda Transazioni in Sospeso',
      approve: 'Approva e Salda',
      reject: 'Rifiuta Richiesta',
      editAsset: 'Aggiorna Quotazione',
      newAnnouncement: 'Pubblica Comunicato',
      auditLogs: 'Registri di Audit Forense',
      userManagement: 'Elenco Investitori',
    },
    compliance: {
      riskTitle: 'Informativa sul Rischio',
      riskText: 'Il capitale investito è soggetto a rischio. I rendimenti passati non costituiscono garanzia di performance future.',
      regulatoryNotice: 'Kronberg Capital Group opera in piena conformità con le direttive degli organismi di vigilanza finanziaria.',
      cannabisNotice: 'Gli investimenti nel settore della cannabis sono limitati a operatori regolarmente autorizzati nelle giurisdizioni legali.',
      allRightsReserved: 'Kronberg Capital Group. Tutti i diritti riservati.',
    },
  },

  ru: {
    nav: {
      home: 'Главная',
      about: 'О компании',
      opportunities: 'Инвестиции',
      markets: 'Рынки',
      howItWorks: 'Как это работает',
      contact: 'Контакты',
      tools: 'Калькуляторы',
      login: 'Вход',
      register: 'Открыть счет',
      dashboard: 'Портфель',
      admin: 'Администрирование',
      logout: 'Выйти',
      searchPlaceholder: 'Поиск акций, недвижимости, сырья...',
    },
    hero: {
      headline: 'Создавайте капитал. Инвестируйте без границ.',
      supporting: 'Откройте диверсифицированные инвестиционные возможности на глобальных финансовых рынках и в реальных активах. Разумный подход на принципах прозрачности, инноваций и долгосрочного роста.',
      getStarted: 'Начать инвестировать',
      explore: 'Изучить возможности',
      aumMetric: '$4.85 Млрд',
      aumDesc: 'Активы под институциональным управлением',
      custodyMetric: '100% Сегрегировано',
      custodyDesc: 'Регулируемые депозитарные хранилища Tier-1',
      clientsMetric: '142 Страны',
      clientsDesc: 'Глобальные квалифицированные инвесторы',
    },
    categories: {
      title: 'Институциональные классы активов',
      subtitle: 'Разработаны для сохранения капитала, некоррелированной диверсификации и устойчивой доходности.',
      stocks: 'Акции и ценные бумаги',
      real_estate: 'Элитная недвижимость',
      cannabis: 'Лицензированный каннабис',
      crypto: 'Цифровые активы и крипто',
      forex: 'Валютный рынок (Forex)',
      timber: 'Устойчивое лесопользование',
      commodities: 'Природные ресурсы и металлы',
      viewAsset: 'Изучить проспект',
      investNow: 'Разместить капитал',
      minInvest: 'Мин. инвестиция',
      risk: 'Профиль риска',
      yield: 'Целевая годовая доходность',
    },
    dashboard: {
      portfolioValue: 'Общая оценка портфеля',
      totalInvested: 'Инвестированный капитал',
      availableCash: 'Доступная ликвидность',
      unrealizedPnL: 'Нереализованный P&L',
      realizedPnL: 'Реализованная прибыль',
      allocation: 'Матрица распределения активов',
      performance: 'Динамика доходности',
      holdings: 'Активные позиции',
      transactions: 'Реестр транзакций',
      deposit: 'Пополнить баланс',
      withdraw: 'Запросить вывод',
      kycStatus: 'Статус верификации',
      kycVerify: 'Пройти институциональный KYC',
      security: 'Безопасность и 2FA',
      downloadStatement: 'Экспорт выписки (PDF/CSV)',
      units: 'Единицы / Доли',
      avgPrice: 'Цена покупки',
      currentPrice: 'Рыночная цена',
      totalReturn: 'Чистая доходность',
      action: 'Операция',
      buyMore: 'Увеличить позицию',
    },
    admin: {
      title: 'Консоль корпоративного управления',
      subtitle: 'Институциональный надзор, комплаенс KYC, котировки и аудит безопасности.',
      registeredUsers: 'Зарегистрированные инвесторы',
      pendingKyc: 'Заявки KYC на рассмотрении',
      aumTotal: 'Совокупный AUM платформы',
      txQueue: 'Очередь транзакций',
      approve: 'Одобрить и провести',
      reject: 'Отклонить заявку',
      editAsset: 'Скорректировать оценку',
      newAnnouncement: 'Опубликовать объявление',
      auditLogs: 'Журнал криминалистического аудита',
      userManagement: 'Каталог инвесторов',
    },
    compliance: {
      riskTitle: 'Предупреждение об институциональных рисках',
      riskText: 'Капитал подвержен рискам. Прошлые результаты не гарантируют доходность в будущем. Стоимость активов колеблется.',
      regulatoryNotice: 'Kronberg Capital Group действует в полном соответствии с требованиями регуляторов финансовых рынков. Все клиентские средства хранятся на сегрегированных счетах.',
      cannabisNotice: 'Инвестиции в индустрию каннабиса доступны исключительно в полностью лицензированных юрисдикциях в соответствии с законодательством.',
      allRightsReserved: 'Kronberg Capital Group. Все права защищены.',
    },
  },

  uk: {
    nav: {
      home: 'Головна',
      about: 'Про нас',
      opportunities: 'Інвестиції',
      markets: 'Ринки',
      howItWorks: 'Як це працює',
      contact: 'Контакти',
      tools: 'Калькулятори',
      login: 'Увійти',
      register: 'Відкрити рахунок',
      dashboard: 'Портфель',
      admin: 'Адміністрування',
      logout: 'Вийти',
      searchPlaceholder: 'Пошук акцій, нерухомості, сировини...',
    },
    hero: {
      headline: 'Створюйте капітал. Інвестуйте без кордонів.',
      supporting: 'Відкрийте диверсифіковані інвестиційні можливості на світових фінансових ринках і в реальних активах. Інтелектуальний підхід, заснований на прозорості, інноваціях та довгостроковому зростанні.',
      getStarted: 'Почати інвестувати',
      explore: 'Дослідити можливості',
      aumMetric: '$4.85 Млрд',
      aumDesc: 'Активи під інституційним управлінням',
      custodyMetric: '100% Сегреговано',
      custodyDesc: 'Регульовані депозитарні сховища Tier-1',
      clientsMetric: '142 Країни',
      clientsDesc: 'Глобальні акредитовані інвестори',
    },
    categories: {
      title: 'Інституційні класи активів',
      subtitle: 'Створено для збереження капіталу, некорельованої диверсифікації та стабільної прибутковості.',
      stocks: 'Акції та цінні папери',
      real_estate: 'Елітна нерухомість',
      cannabis: 'Ліцензований канабіс',
      crypto: 'Цифрові активи та крипто',
      forex: 'Валютний ринок (Forex)',
      timber: 'Стале лісове господарство',
      commodities: 'Природні ресурси та метали',
      viewAsset: 'Ознайомитися з проспектом',
      investNow: 'Розподілити капітал',
      minInvest: 'Мін. інвестиція',
      risk: 'Профіль ризику',
      yield: 'Цільова річна прибутковість',
    },
    dashboard: {
      portfolioValue: 'Загальна оцінка портфеля',
      totalInvested: 'Інвестований капітал',
      availableCash: 'Доступна ліквідність',
      unrealizedPnL: 'Нереалізований P&L',
      realizedPnL: 'Реалізований прибуток',
      allocation: 'Матриця розподілу активів',
      performance: 'Динаміка прибутковості',
      holdings: 'Активні позиції',
      transactions: 'Реєстр транзакцій',
      deposit: 'Поповнити рахунок',
      withdraw: 'Запит на виведення',
      kycStatus: 'Статус верифікації',
      kycVerify: 'Пройти інституційний KYC',
      security: 'Безпека та 2FA',
      downloadStatement: 'Експорт виписки (PDF/CSV)',
      units: 'Частки / Одиниці',
      avgPrice: 'Ціна купівлі',
      currentPrice: 'Ринкова ціна',
      totalReturn: 'Чистий дохід',
      action: 'Операція',
      buyMore: 'Збільшити позицію',
    },
    admin: {
      title: 'Консоль корпоративного управління',
      subtitle: 'Інституційний нагляд, комплаєнс KYC, котирування та аудит безпеки.',
      registeredUsers: 'Зареєстровані інвестори',
      pendingKyc: 'Заявки KYC на розгляді',
      aumTotal: 'Сукупний AUM платформи',
      txQueue: 'Черга транзакцій',
      approve: 'Схвалити та розрахувати',
      reject: 'Відхилити заявку',
      editAsset: 'Скоригувати оцінку',
      newAnnouncement: 'Опублікувати повідомлення',
      auditLogs: 'Журнал судового аудиту',
      userManagement: 'Каталог інвесторів',
    },
    compliance: {
      riskTitle: 'Попередження про інституційні ризики',
      riskText: 'Капітал піддається ризику. Минулі результати не гарантують майбутніх прибутків. Вартість активів коливається.',
      regulatoryNotice: 'Kronberg Capital Group діє відповідно до чинних регуляторних вимог фінансових ринків. Клієнтські кошти сегреговані.',
      cannabisNotice: 'Інвестиції в канабіс обмежені виключно повністю ліцензованими підприємствами в юрисдикціях із законним статусом.',
      allRightsReserved: 'Kronberg Capital Group. Усі права захищено.',
    },
  },
};

export const languageNames: Record<SupportedLanguage, { name: string; native: string; dir: 'ltr' | 'rtl' }> = {
  en: { name: 'English', native: 'English', dir: 'ltr' },
  fr: { name: 'French', native: 'Français', dir: 'ltr' },
  es: { name: 'Spanish', native: 'Español', dir: 'ltr' },
  de: { name: 'German', native: 'Deutsch', dir: 'ltr' },
  pt: { name: 'Portuguese', native: 'Português', dir: 'ltr' },
  ar: { name: 'Arabic', native: 'العربية', dir: 'rtl' },
  zh: { name: 'Chinese', native: '中文', dir: 'ltr' },
  it: { name: 'Italian', native: 'Italiano', dir: 'ltr' },
  ru: { name: 'Russian', native: 'Русский', dir: 'ltr' },
  uk: { name: 'Ukrainian', native: 'Українська', dir: 'ltr' },
};

const STORAGE_KEY = 'aureus_language';

const languageListeners = new Set<(lang: SupportedLanguage) => void>();

export function getInitialLanguage(): SupportedLanguage {
  const saved = localStorage.getItem(STORAGE_KEY) as SupportedLanguage | null;
  if (saved && translations[saved]) {
    return saved;
  }
  return 'en';
}

export function setLanguagePreference(lang: SupportedLanguage) {
  localStorage.setItem(STORAGE_KEY, lang);
  const dir = languageNames[lang]?.dir || 'ltr';
  document.documentElement.dir = dir;
  document.documentElement.lang = lang;
  languageListeners.forEach((fn) => fn(lang));
}

import { tr as dictionaryTr } from './dictionary';

export function useTranslation() {
  const [currentLang, setCurrentLangState] = useState<SupportedLanguage>(getInitialLanguage);

  useEffect(() => {
    const handler = (newLang: SupportedLanguage) => {
      setCurrentLangState(newLang);
    };
    languageListeners.add(handler);

    // Ensure document direction and lang attribute match
    const dir = languageNames[currentLang]?.dir || 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = currentLang;

    return () => {
      languageListeners.delete(handler);
    };
  }, [currentLang]);

  const changeLanguage = (lang: SupportedLanguage) => {
    setCurrentLangState(lang);
    setLanguagePreference(lang);
  };

  const t = translations[currentLang] || translations.en;
  const tr = (text: string) => dictionaryTr(text, currentLang);

  return {
    t,
    tr,
    currentLang,
    changeLanguage,
    isRTL: (languageNames[currentLang]?.dir || 'ltr') === 'rtl',
    languageList: Object.entries(languageNames).map(([code, meta]) => ({
      code: code as SupportedLanguage,
      ...meta,
    })),
  };
}

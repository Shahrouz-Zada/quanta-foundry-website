// =============================================================================
// Quanta Foundry — Navigation Data
// =============================================================================

import { NavItem, FooterSection } from '@/types';

export const mainNavItems: NavItem[] = [
  { label: 'Focus Areas', href: '/focus-areas' },
  { label: 'Courses', href: '/courses' },
  { label: 'Community', href: '/community' },
  { label: 'Insights', href: '/insights' },
  { label: 'For Partners', href: '/companies' },
  { label: 'About', href: '/about' },
];

export const footerSections: FooterSection[] = [
  {
    title: 'Focus Areas',
    links: [
      { label: 'Applied AI & ML', href: '/focus-areas#applied-ai-ml' },
      { label: 'Quantitative Finance', href: '/focus-areas#quantitative-finance' },
      { label: 'Quantum Software', href: '/focus-areas#quantum-software' },
      { label: 'All Domains', href: '/focus-areas' },
    ],
  },
  {
    title: 'Organization',
    links: [
      { label: 'About Us', href: '/about' },
      { label: 'For Partners', href: '/companies' },
      { label: 'Workspace Q', href: '/workspace-q' },
      { label: 'Contact', href: '/companies#contact' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Courses', href: '/courses' },
      { label: 'Insights & Research', href: '/insights' },
      { label: 'Community', href: '/community' },
      { label: 'Reading Club', href: '/reading-club' },
      { label: 'Q Builders', href: '/builders' },
      { label: 'Privacy Policy', href: '/privacy' },
    ],
  },
];

// ── French ─────────────────────────────────────────────────────────────────────

export const mainNavItemsFr: NavItem[] = [
  { label: 'Domaines', href: '/focus-areas' },
  { label: 'Cours', href: '/courses' },
  { label: 'Communauté', href: '/community' },
  { label: 'Analyses', href: '/insights' },
  { label: 'Partenaires', href: '/companies' },
  { label: 'À propos', href: '/about' },
];

export const footerSectionsFr: FooterSection[] = [
  {
    title: 'Domaines',
    links: [
      { label: 'IA appliquée et ML', href: '/focus-areas#applied-ai-ml' },
      { label: 'Finance quantitative', href: '/focus-areas#quantitative-finance' },
      { label: 'Logiciel quantique', href: '/focus-areas#quantum-software' },
      { label: 'Tous les domaines', href: '/focus-areas' },
    ],
  },
  {
    title: 'Organisation',
    links: [
      { label: 'Qui sommes-nous', href: '/about' },
      { label: 'Partenaires', href: '/companies' },
      { label: 'Workspace Q', href: '/workspace-q' },
      { label: 'Contact', href: '/companies#contact' },
    ],
  },
  {
    title: 'Ressources',
    links: [
      { label: 'Cours', href: '/courses' },
      { label: 'Analyses et recherche', href: '/insights' },
      { label: 'Communauté', href: '/community' },
      { label: 'Club de lecture', href: '/reading-club' },
      { label: 'Q Builders', href: '/builders' },
      { label: 'Politique de confidentialité', href: '/privacy' },
    ],
  },
];

export const navigationByLang = {
  en: { main: mainNavItems, footer: footerSections },
  fr: { main: mainNavItemsFr, footer: footerSectionsFr },
} as const;

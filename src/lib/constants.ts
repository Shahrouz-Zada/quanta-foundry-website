// =============================================================================
// Quanta Foundry — Site Constants
// =============================================================================

export const SITE_NAME = 'Quanta Foundry';
export const SITE_URL = 'https://www.quantafoundry.com';
export const SITE_DESCRIPTION =
  'An independent applied research and project-based learning community bridging academia and industry through Applied AI, Quantitative Finance, and Quantum Software.';
export const SITE_TAGLINE =
  'Where Deep Tech Meets Applied Learning';

export const CONTACT_EMAIL = 'contact@quantafoundry.com';
export const CONTACT_LOCATION = 'Paris, France';

// Formspree form IDs — replace with real IDs after creating forms at formspree.io
export const FORMSPREE_IDS = {
  studentApplication: 'xpwdqkbr', // placeholder
  workspaceQ: 'xpwdqkbr',         // placeholder
  corporateInquiry: 'xpwdqkbs',   // placeholder
  newsletter: 'xpwdqkbt',         // placeholder
  readingClub: 'xpwdqkbu',        // placeholder
  generalContact: 'xpwdqkbv',     // placeholder
} as const;

// Social links — update with real URLs
export const SOCIAL_LINKS = {
  linkedIn: 'https://linkedin.com/company/quanta-foundry',
  twitter: 'https://twitter.com/quantafoundry',
  github: 'https://github.com/quanta-foundry',
} as const;

// Category display labels
export const CATEGORY_LABELS: Record<string, string> = {
  'ai-ml': 'AI & Machine Learning',
  'quantitative-finance': 'Quantitative Finance',
  'quantum-software': 'Quantum Software',
  'neuroscience-markets': 'Neuroscience & Markets',
  'complex-systems': 'Complex Systems',
  research: 'Research',
} as const;

export const CATEGORY_LABELS_FR: Record<string, string> = {
  'ai-ml': 'IA et apprentissage automatique',
  'quantitative-finance': 'Finance quantitative',
  'quantum-software': 'Logiciel quantique',
  'neuroscience-markets': 'Neurosciences et marchés',
  'complex-systems': 'Systèmes complexes',
  research: 'Recherche',
} as const;

/** A category's label in the visitor's language. */
export function categoryLabel(category: string, lang: 'en' | 'fr' = 'en'): string {
  return (lang === 'fr' ? CATEGORY_LABELS_FR : CATEGORY_LABELS)[category] || category;
}

// Collaboration types for corporate inquiry form
export const COLLABORATION_TYPES = [
  'Propose a Use Case',
  'Workspace Q Project',
  'Reading Club Contribution',
  'Technical Workshop',
  'Research or Institutional Collaboration',
  'General Inquiry',
] as const;

export const COLLABORATION_TYPES_FR: Record<string, string> = {
  'Propose a Use Case': 'Proposer un cas d’usage',
  'Workspace Q Project': 'Projet Workspace Q',
  'Reading Club Contribution': 'Contribution au club de lecture',
  'Technical Workshop': 'Atelier technique',
  'Research or Institutional Collaboration': 'Collaboration de recherche ou institutionnelle',
  'General Inquiry': 'Demande générale',
};

// Topic interests for reading club
export const TOPIC_INTERESTS = [
  'AI & Machine Learning',
  'Quantitative Finance',
  'Neuroscience & Markets',
  'Behavioral Finance',
  'Complex Systems',
  'Deep-Tech Methods',
] as const;

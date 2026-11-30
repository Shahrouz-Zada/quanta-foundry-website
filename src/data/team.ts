// =============================================================================
// Quanta Foundry — Team / Founder Data
// Future CMS collection: 'team'
// =============================================================================

import { TeamMember } from '@/types';

export const teamMembers: TeamMember[] = [
  {
    id: 'founder',
    name: 'Shahrouz Jafarzadeh',
    role: 'Founder & Director',
    bio: 'Shahrouz is a researcher, educator, and quantitative finance practitioner working at the intersection of applied mathematics, artificial intelligence, and financial modeling. He holds advanced degrees in mathematics and a Doctorate in Business Administration focused on quantitative finance, with research interests including market antifragility, regime detection, machine learning, and applied risk modeling. Before founding Quanta Foundry, he gained experience across higher education, financial markets, and applied technology projects, including roles involving quantitative analysis, financial operations, Python-based analytics, and teaching in business and engineering education. His teaching work covers Python, data analysis, machine learning, financial modeling, and quantitative methods. Quanta Foundry was created from the conviction that motivated students, researchers, and technical professionals need a complementary space where rigorous reading, applied experimentation, and project-based collaboration can connect advanced ideas to practical technical work.',
    shortBio:
      'Researcher and educator bridging applied mathematics, AI, and quantitative finance, with experience across higher education, financial markets, and applied technology projects.',
    credentials: [
      'Applied Mathematics',
      'Quantitative Finance',
      'AI & Machine Learning',
      'Higher Education',
      'Project-Based Learning',
      'Founder, Quanta Foundry',
    ],
    imageUrl: '/images/founder.png',
    isFounder: true,
    order: 1,
  },
];

export const founder = teamMembers.find((m) => m.isFounder)!;

// ── French ─────────────────────────────────────────────────────────────────────

const founderFr: TeamMember = {
  ...founder,
  role: 'Fondateur et directeur',
  bio: 'Shahrouz est chercheur, enseignant et praticien de la finance quantitative, à la croisée des mathématiques appliquées, de l’intelligence artificielle et de la modélisation financière. Il est titulaire de diplômes avancés en mathématiques et d’un doctorat en administration des affaires (DBA) centré sur la finance quantitative ; ses recherches portent notamment sur l’antifragilité des marchés, la détection de régimes, l’apprentissage automatique et la modélisation appliquée des risques. Avant de fonder Quanta Foundry, il a travaillé dans l’enseignement supérieur, sur les marchés financiers et dans des projets technologiques appliqués, avec des fonctions mêlant analyse quantitative, opérations financières, analytique en Python et enseignement en école de commerce et d’ingénieurs. Il enseigne Python, l’analyse de données, l’apprentissage automatique, la modélisation financière et les méthodes quantitatives. Quanta Foundry est née d’une conviction : les étudiants, chercheurs et professionnels motivés ont besoin d’un espace complémentaire où lecture exigeante, expérimentation appliquée et collaboration par projets relient les idées avancées au travail technique concret.',
  shortBio:
    'Chercheur et enseignant entre mathématiques appliquées, IA et finance quantitative, avec une expérience dans l’enseignement supérieur, sur les marchés financiers et dans des projets technologiques appliqués.',
  credentials: [
    'Mathématiques appliquées',
    'Finance quantitative',
    'IA et apprentissage automatique',
    'Enseignement supérieur',
    'Apprentissage par projets',
    'Fondateur, Quanta Foundry',
  ],
};

export const founderByLang = { en: founder, fr: founderFr } as const;

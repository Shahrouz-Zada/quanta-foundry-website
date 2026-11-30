// =============================================================================
// Quanta Foundry — Focus Areas, French version (same ids, slugs and order as
// ../focusAreas.ts). Technical names (VQE, QAOA, CVaR, Basel III/IV…) are kept.
// =============================================================================

import type { FocusArea } from '@/types';

const participation = 'Modes de participation';

export const focusAreasFr: FocusArea[] = [
  {
    id: 'applied-ai-ml',
    slug: 'applied-ai-machine-learning',
    title: 'IA appliquée et apprentissage automatique',
    shortTitle: 'IA appliquée et ML',
    description:
      'Des méthodes d’IA appliquée pour la prédiction, l’automatisation, l’analyse intelligente de documents, l’aide à la décision et la modélisation métier, explorées à travers des lectures, des notebooks, des jeux de données et des projets.',
    tags: ['Modélisation prédictive', 'NLP et LLM', 'Vision par ordinateur', 'MLOps'],
    longDescription:
      'Ce domaine explore comment l’IA appliquée et l’apprentissage automatique peuvent servir la prédiction, l’automatisation, l’analyse intelligente de documents, l’aide à la décision et la modélisation propre à un métier. À travers des projets Workspace Q, des discussions de lecture et des cas d’usage de partenaires sélectionnés, les contributeurs explorent des jeux de données, construisent des prototypes de chaînes de traitement, évaluent des modèles et documentent des résultats concrets.',
    icon: 'Brain',
    status: 'active',
    engagementModel: {
      durationLabel: 'Cycle de projet',
      duration: '8 à 12 semaines',
      commitmentLabel: 'Format',
      commitment: 'Collaboration technique à temps partiel',
      deliveryLabel: 'Modalités',
      delivery: 'Hybride, Paris et à distance',
      teamScaleLabel: 'Taille des équipes',
      teamScale: 'Petites équipes de projet sélectionnées',
    },
    technicalTracks: [
      {
        title: 'Fondamentaux de l’apprentissage automatique pour les systèmes appliqués',
        description: 'Des bases statistiques et mathématiques solides pour les systèmes de ML modernes.',
        topics: [
          'Apprentissage supervisé et non supervisé',
          'Théorie de l’apprentissage statistique et compromis biais-variance',
          'Ingénierie des variables et réduction de dimension',
          'Sélection de modèles, validation croisée et métriques d’évaluation',
        ],
        phase: 'Phase 1',
      },
      {
        title: 'Deep learning et architectures neuronales',
        description: 'Conception et entraînement de réseaux de neurones profonds pour des données structurées et non structurées.',
        topics: [
          'Fondamentaux des réseaux de neurones et rétropropagation',
          'CNN, RNN, LSTM et mécanismes d’attention',
          'Transformers et grands modèles de langage',
          'Entraînement, évaluation et optimisation des modèles',
        ],
        phase: 'Phase 2',
      },
      {
        title: 'NLP, LLM, vision par ordinateur et IA appliquée',
        description: 'Les modèles de pointe appliqués à des tâches réelles de langage naturel et de vision.',
        topics: [
          'Classification de texte, reconnaissance d’entités et analyse de sentiment',
          'Segmentation d’images, détection d’objets et modèles génératifs',
          'Apprentissage par transfert et ajustement de modèles de fondation',
          'MLOps : CI/CD pour le ML, suivi des modèles et détection de dérive',
        ],
        phase: 'Phase 3',
      },
      {
        title: 'Sprint appliqué en entreprise',
        description:
          'Un travail ciblé sur un problème métier réel ou simulé, pour produire un prototype, un rapport technique et une feuille de route de déploiement.',
        topics: [
          'Cadrage du problème et stratégie de données',
          'Développement d’une chaîne ML de bout en bout',
          'Communication avec les parties prenantes et présentation technique',
          'Déploiement, documentation et transmission',
        ],
        phase: 'Phase 4',
      },
    ],
    outcomes: [
      'Concevoir des prototypes de chaînes d’IA, de la préparation des données à l’évaluation des modèles',
      'Évaluer et choisir les modèles adaptés à des problèmes industriels complexes',
      'Appliquer le deep learning au NLP, à la vision et aux données structurées',
      'Comprendre les enjeux de déploiement, de suivi et de reproductibilité des systèmes d’IA appliquée',
      'Présenter des résultats techniques avec clarté à des interlocuteurs métier ou de recherche',
    ],
    requirements: [
      'Une bonne pratique de la programmation en Python',
      'Des notions d’algèbre linéaire, de probabilités et de statistiques',
      'Un intérêt pour l’IA appliquée, les systèmes de données ou la modélisation quantitative',
      'Une disponibilité pour une collaboration structurée sur projet',
    ],
    statusLabel: participation,
    statusText: 'Projets Workspace Q + cas d’usage partenaires',
    ctas: [
      {
        target: 'Partenaires :',
        description: 'Proposez un cas d’usage, un jeu de données ou un défi technique en IA appliquée pour une future collaboration dans Workspace Q.',
        buttonText: 'Proposer un cas d’usage',
        buttonLink: '/companies',
      },
      {
        target: 'Contributeurs sélectionnés :',
        description: 'Candidatez pour rejoindre Workspace Q et participer à des travaux techniques par projets.',
        buttonText: 'Entrer dans Workspace Q',
        buttonLink: '/workspace-q',
      },
    ],
    accentColor: '#4A90E2',
  },
  {
    id: 'quantitative-finance',
    slug: 'quantitative-finance',
    title: 'Finance quantitative et analyse des risques',
    shortTitle: 'Finance quantitative et analyse des risques',
    description:
      'Des méthodes quantitatives pour l’analyse de marché, la modélisation des risques, la recherche en gestion de portefeuille, les tests de résistance et les systèmes d’aide à la décision financière, explorées par des simulations, des études de cas et de la recherche appliquée.',
    tags: ['Modélisation des risques', 'Séries temporelles', 'Analyse de portefeuille', 'Simulation de marché'],
    longDescription:
      'Ce domaine explore les méthodes quantitatives pour l’analyse de marché, la modélisation des risques, la recherche en gestion de portefeuille, les tests de résistance et les systèmes d’aide à la décision financière. À travers des projets Workspace Q, des discussions de lecture, des simulations et des cas d’usage de partenaires sélectionnés, les contributeurs testent des modèles sur des données financières réalistes et traduisent la recherche quantitative en notes techniques, prototypes et rapports d’analyse.',
    icon: 'TrendingUp',
    status: 'active',
    engagementModel: {
      durationLabel: 'Cycle de projet',
      duration: '8 à 10 semaines',
      commitmentLabel: 'Format',
      commitment: 'Collaboration technique à temps partiel',
      deliveryLabel: 'Modalités',
      delivery: 'Hybride, Paris et à distance',
      teamScaleLabel: 'Taille des équipes',
      teamScale: 'Petites équipes de projet sélectionnées',
    },
    technicalTracks: [
      {
        title: 'Modélisation statistique des systèmes financiers',
        description:
          'Les méthodes statistiques et probabilistes utilisées pour modéliser les séries temporelles financières, l’incertitude et le comportement des marchés.',
        topics: [
          'Analyse des séries temporelles et processus stochastiques',
          'Modélisation de la volatilité et estimation du risque',
          'Méthodes de simulation de Monte Carlo',
          'Inférence bayésienne pour la modélisation financière',
        ],
        phase: 'Phase 1',
      },
      {
        title: 'Microstructure de marché et analyse de l’exécution',
        description:
          'Analyse quantitative des carnets d’ordres, de la dynamique d’exécution, des coûts de transaction et de la structure des marchés.',
        topics: [
          'Microstructure de marché et dynamique du carnet d’ordres',
          'Analyse de l’exécution et des coûts de transaction',
          'Modèles factoriels et recherche de stratégies systématiques',
          'Cadres de backtesting et attribution de performance',
        ],
        phase: 'Phase 2',
      },
      {
        title: 'Modélisation des risques et analyse de portefeuille',
        description:
          'Des outils quantitatifs pour la mesure des risques, les tests de résistance, la recherche en allocation et l’analyse de portefeuille.',
        topics: [
          'Value-at-Risk, expected shortfall, CVaR et tests de résistance',
          'Optimisation moyenne-variance et modèle de Black-Litterman',
          'Modélisation du risque de crédit et valorisation des dérivés',
          'Notions de risque réglementaire, Bâle III/IV et exigences en risque de marché',
        ],
        phase: 'Phase 3',
      },
      {
        title: 'Sprint appliqué de simulation de marché',
        description:
          'Un travail ciblé sur des données de marché réalistes pour construire des prototypes d’analyse, tester des hypothèses et présenter des résultats de recherche.',
        topics: [
          'Conception de recherche sur données de marché historiques ou simulées',
          'Scénarios de construction de portefeuille et de gestion des risques',
          'Analyse et attribution de performance',
          'Rapport technique final et présentation aux parties prenantes',
        ],
        phase: 'Phase 4',
      },
    ],
    outcomes: [
      'Construire des prototypes d’analyse quantitative pour l’étude des marchés et des risques',
      'Backtester et évaluer de façon rigoureuse des idées de recherche systématique',
      'Concevoir des prototypes d’analyse de portefeuille et de risques',
      'Appliquer des méthodes stochastiques et statistiques à des données financières',
      'Présenter des résultats quantitatifs à des interlocuteurs métier, recherche ou risques',
    ],
    requirements: [
      'Une solide formation quantitative en mathématiques, physique, ingénierie, finance ou domaine proche',
      'Une expérience de programmation en Python ou R',
      'Une compréhension de base des marchés et instruments financiers',
      'Des notions de statistiques, de probabilités ou d’analyse de séries temporelles',
      'Une disponibilité pour une collaboration structurée sur projet',
    ],
    statusLabel: participation,
    statusText: 'Projets Workspace Q + cas d’usage partenaires',
    ctas: [
      {
        target: 'Partenaires :',
        description: 'Proposez un cas d’usage en finance quantitative, analyse des risques ou recherche de marché pour une future collaboration dans Workspace Q.',
        buttonText: 'Proposer un cas d’usage',
        buttonLink: '/companies',
      },
      {
        target: 'Contributeurs sélectionnés :',
        description: 'Candidatez pour rejoindre Workspace Q et participer à des travaux de recherche quantitative par projets.',
        buttonText: 'Entrer dans Workspace Q',
        buttonLink: '/workspace-q',
      },
    ],
    accentColor: '#4A90E2',
  },
  {
    id: 'quantum-software',
    slug: 'quantum-software-engineering',
    title: 'Logiciel quantique et algorithmes hybrides',
    shortTitle: 'Logiciel quantique',
    description:
      'Un futur parcours exploratoire sur la programmation quantique, les algorithmes hybrides quantique-classique, l’optimisation et leurs applications possibles en IA, en finance et en calcul scientifique.',
    tags: ['Programmation quantique', 'Algorithmes variationnels', 'Modèles hybrides', 'Optimisation'],
    longDescription:
      'Ce futur parcours explore le logiciel quantique, les méthodes hybrides quantique-classique, les chaînes d’optimisation et leurs applications possibles en IA, en finance et en calcul scientifique. L’accent est d’abord mis sur les simulations, la culture technique, des notebooks prototypes et des notes de recherche exploratoires, et non sur des promesses de déploiement en production.',
    icon: 'Atom',
    status: 'coming-soon',
    engagementModel: {
      durationLabel: 'Cycle exploratoire',
      duration: '6 à 8 semaines',
      commitmentLabel: 'Format',
      commitment: 'Collaboration technique exploratoire',
      deliveryLabel: 'Modalités',
      delivery: 'À distance d’abord, sessions à Paris en option',
      teamScaleLabel: 'Taille des équipes',
      teamScale: 'Petits groupes de recherche sélectionnés',
    },
    technicalTracks: [
      {
        title: 'Fondamentaux du logiciel quantique',
        description:
          'Les bases de l’information quantique, des circuits et de la mesure, et les limites actuelles du calcul quantique.',
        topics: [
          'Qubits, superposition, intrication et mesure',
          'Circuits quantiques et modèles de calcul',
          'Simulateurs quantiques et plateformes quantiques accessibles dans le cloud',
          'Panorama du matériel actuel et limites pratiques',
        ],
        phase: 'Phase 1',
      },
      {
        title: 'Algorithmes quantiques et prototypage de circuits',
        description: 'Mise en œuvre, au stade de prototype, d’algorithmes quantiques fondamentaux et de chaînes fondées sur des circuits.',
        topics: [
          'Recherche de Grover et amplification d’amplitude',
          'Transformée de Fourier quantique et principes d’estimation de phase',
          'Solveur propre variationnel quantique, VQE',
          'Algorithme d’optimisation approchée quantique, QAOA',
        ],
        phase: 'Phase 2',
      },
      {
        title: 'Modèles hybrides quantique-classique',
        description: 'Un travail exploratoire sur les modèles hybrides quantique-classique et leur rôle possible dans les futurs systèmes d’IA.',
        topics: [
          'Noyaux quantiques et machines à vecteurs de support',
          'Circuits quantiques paramétrés',
          'Modèles génératifs quantiques, niveau exploratoire',
          'Architectures hybrides classique-quantique',
        ],
        phase: 'Phase 3',
      },
      {
        title: 'Cas d’usage exploratoires et notes de recherche',
        description:
          'Une première exploration des domaines où le logiciel quantique pourrait devenir utile : optimisation, simulation, IA et recherche financière.',
        topics: [
          'Notions d’optimisation et de recherche en portefeuille',
          'Exemples de simulation et de chimie computationnelle',
          'Études de faisabilité orientées IA et finance',
          'Notes techniques, bancs d’essai et synthèses de recherche',
        ],
        phase: 'Phase 4',
      },
    ],
    outcomes: [
      'Comprendre les bases du logiciel quantique et les limites du matériel actuel',
      'Construire et tester des circuits quantiques simples avec des outils Python',
      'Explorer des algorithmes hybrides quantique-classique au stade de prototype',
      'Évaluer où les méthodes quantiques peuvent, ou non, apporter une valeur pratique',
      'Produire des notes techniques, des notebooks prototypes et des synthèses de faisabilité',
    ],
    requirements: [
      'Un vif intérêt pour le calcul quantique, l’IA, l’optimisation ou la modélisation mathématique',
      'Une bonne pratique de Python',
      'De l’aisance en algèbre linéaire et en probabilités, ou la volonté de s’y préparer',
      'Aucune formation préalable en physique quantique n’est requise',
      'Une disponibilité pour une collaboration exploratoire structurée',
    ],
    statusLabel: participation,
    statusText: 'Futur parcours',
    ctas: [
      {
        target: 'Partenaires :',
        description: 'Manifestez votre intérêt pour de futures discussions exploratoires sur le logiciel quantique, les algorithmes hybrides, l’optimisation ou le calcul scientifique.',
        buttonText: 'Manifester son intérêt',
        buttonLink: '/companies',
      },
      {
        target: 'Contributeurs sélectionnés :',
        description: 'Candidatez pour rejoindre Workspace Q et participer aux premières lectures, notebooks et activités de recherche exploratoires sur le logiciel quantique.',
        buttonText: 'Entrer dans Workspace Q',
        buttonLink: '/workspace-q',
      },
    ],
    accentColor: '#D4AF37',
  },
];

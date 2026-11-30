// =============================================================================
// Quanta Foundry — Workspace Q landing page data, French text (by id).
// Product names (Google Colab, Kaggle…) and links come from ../workspace.ts.
// =============================================================================

import type { WorkspaceQCourse, WorkspaceQTool } from '@/types';

const toolsFr: Record<string, string> = {
  colab: 'Des notebooks Jupyter dans le cloud, avec un accès gratuit à des GPU et TPU.',
  kaggle: 'Trouvez des jeux de données, participez à des défis de ML et lancez des notebooks dans le cloud.',
  antigravity: 'Un environnement de développement collaboratif et des outils d’assistance IA avancés.',
  'faculties-ai': 'Une plateforme d’IA avancée pour la recherche académique et l’analyse intelligente de données.',
  streamlit: 'Créez et déployez en quelques minutes des applications de données interactives et des démos de ML.',
  jupyter: 'Les instructions pour installer en local Python, Conda et Jupyter Lab.',
  overleaf: 'Un éditeur LaTeX collaboratif en ligne pour rédiger des articles de recherche professionnels.',
};

const toolNamesFr: Record<string, string> = {
  jupyter: 'Guide d’installation de Jupyter',
};

const coursesFr: Record<string, { title: string; cohort: string; description: string }> = {
  'applied-ai': {
    title: 'IA appliquée et apprentissage automatique',
    cohort: 'Automne 2026',
    description: 'Des concepts fondamentaux du ML jusqu’au déploiement de systèmes d’IA prêts pour la production, avec des sujets de projet concrets.',
  },
  'quant-finance': {
    title: 'Finance quantitative et stratégies fondées sur les données',
    cohort: 'Automne 2026',
    description: 'Méthodes quantitatives, backtesting algorithmique, modélisation des risques et projets d’optimisation de portefeuille.',
  },
};

const resourcesFr: Record<string, { title: string; description: string; content?: string }> = {
  'ai-brief-1': {
    title: 'Sujet de projet : modèle de prédiction de l’attrition client',
    description: 'Concevez et déployez une chaîne de classification de bout en bout pour identifier l’attrition client, avec des modèles à base d’arbres et des outils d’explicabilité (SHAP/LIME).',
  },
  'ai-brief-2': {
    title: 'Sujet de projet : ajuster un transformer pour l’analyse de sentiment',
    description: 'Ajustez un modèle de langage de type BERT sur des jeux d’avis propriétaires, optimisez les hyperparamètres et construisez une API d’inférence simple.',
  },
  'ai-rubric': {
    title: 'Grille d’évaluation du projet final d’IA appliquée',
    description: 'Critères de notation centrés sur la modularité du code, la rigueur de l’évaluation, l’ingénierie des variables et les métriques de déploiement.',
  },
  'ai-slides-1': {
    title: 'Diapositives du cours : semaine 1 — fondamentaux du deep learning',
    description: 'Introduction aux réseaux de neurones, à la rétropropagation et aux techniques d’optimisation de l’entraînement (Adam, Dropout, Batch Norm).',
  },
  'ai-reading-1': {
    title: 'Lecture : Attention Is All You Need (Vaswani et al.)',
    description: 'L’article fondateur de l’architecture transformer. Incontournable pour comprendre les LLM modernes.',
  },
  'ai-template-1': {
    title: 'Modèle de code : dépôt de départ MLOps',
    description: 'Un dépôt GitHub de départ avec Dockerfiles, workflows GitHub Actions, configuration DVC et cadre de tests Pytest déjà prêts.',
  },
  'ai-dataset-1': {
    title: 'Jeu de données : activité des clients d’un site e-commerce (nettoyé)',
    description: 'Parcours de navigation et conversions anonymisés, plus de 100 000 lignes, adaptés aux tâches de classification.',
  },
  'ai-faq-1': {
    title: 'FAQ : résoudre les problèmes de mémoire CUDA avec PyTorch',
    description: 'Les pièges courants de l’entraînement sur GPU et les stratégies pour optimiser l’utilisation de la VRAM.',
    content:
      'Si vous rencontrez des erreurs « CUDA out of memory » :\n1. Réduisez la taille des lots (par exemple de 32 à 16 ou 8).\n2. Placez les boucles de validation dans « with torch.no_grad(): ».\n3. Videz le cache avec « torch.cuda.empty_cache() » à la fin des époques.\n4. Utilisez l’accumulation de gradients pour simuler des lots plus grands sur de petits GPU.',
  },
  'quant-brief-1': {
    title: 'Sujet de projet : backtest d’une stratégie d’arbitrage statistique',
    description: 'Construisez un modèle de pairs trading à l’aide de tests de cointégration, concevez des signaux d’entrée et de sortie avec des filtres de Kalman et évaluez les indicateurs de performance (Sharpe, drawdown maximal).',
  },
  'quant-brief-2': {
    title: 'Sujet de projet : optimiseur de portefeuille moyenne-variance',
    description: 'Implémentez un optimiseur de Markowitz classique et comparez ses performances hors échantillon à celles du modèle de Black-Litterman avec des vues d’analystes.',
  },
  'quant-rubric': {
    title: 'Critères d’évaluation du projet final de finance quantitative',
    description: 'Grille de notation qui privilégie la cohérence du backtest, la modélisation des coûts de transaction, les hypothèses de levier et les mesures de risque.',
  },
  'quant-slides-1': {
    title: 'Diapositives du cours : semaine 2 — séries temporelles stochastiques',
    description: 'Analyse des séries temporelles : modèles ARMA/GARCH, tests de racine unitaire et bases du calcul stochastique.',
  },
  'quant-reading-1': {
    title: 'Lecture : A Practitioner’s Guide to Black-Litterman',
    description: 'Une présentation mathématique de la combinaison des données historiques et de vues actives pour construire des pondérations stables.',
  },
  'quant-template-1': {
    title: 'Modèle de code : boucle de backtesting de départ',
    description: 'Un fichier Python de départ qui montre comment construire une boucle de backtesting événementielle, sans biais d’anticipation.',
  },
  'quant-dataset-1': {
    title: 'Jeu de données : cours horaires historiques d’actions et de cryptomonnaies',
    description: 'Un ensemble de fichiers CSV avec 5 ans de données OHLCV pour les principaux actifs, ajustées des opérations sur titres.',
  },
  'quant-faq-1': {
    title: 'FAQ : éviter les biais d’anticipation et du survivant',
    description: 'Les règles de méthode essentielles pour que vos résultats de backtest reflètent des conditions de trading réalistes.',
    content:
      'Pour garantir l’intégrité d’un backtest financier :\n1. Décalez toujours vos signaux (par exemple, calculez le signal en t avec l’information disponible jusqu’en t-1 et exécutez en t).\n2. Intégrez des frais de transaction réalistes (glissement et commissions du courtier).\n3. Gardez les actifs radiés de la cote dans votre univers historique pour éviter le biais du survivant.\n4. Évitez le surapprentissage en validant hors échantillon.',
  },
};

export function localizeTools(tools: WorkspaceQTool[], lang: 'en' | 'fr'): WorkspaceQTool[] {
  if (lang !== 'fr') return tools;
  return tools.map((t) => ({ ...t, name: toolNamesFr[t.id] ?? t.name, description: toolsFr[t.id] ?? t.description }));
}

export function localizeCourses(courses: WorkspaceQCourse[], lang: 'en' | 'fr'): WorkspaceQCourse[] {
  if (lang !== 'fr') return courses;
  return courses.map((c) => ({
    ...c,
    ...(coursesFr[c.id] ?? {}),
    resources: c.resources.map((r) => ({ ...r, ...(resourcesFr[r.id] ?? {}) })),
  }));
}

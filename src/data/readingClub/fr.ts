// =============================================================================
// Quanta Foundry — Reading Club, French text.
// Only the text that is shown on the site is here, by track / module / session
// id; everything else (dates, links, readings' titles) comes from tracks.ts and
// sessions.ts. When you add a track or session there, add its French text here
// (otherwise the English text is shown on the French site).
// =============================================================================

import type { ReadingTrack } from './tracks';
import type { ReadingClubSession } from './sessions';

type TrackText = Partial<
  Pick<ReadingTrack, 'title' | 'shortTitle' | 'subtitle' | 'badge' | 'ctaLabel' | 'description' | 'longDescription' | 'prerequisites' | 'plannedThemes'>
> & {
  format?: Partial<ReadingTrack['format']>;
  modules?: Record<string, { title: string; description?: string }>;
};

type SessionText = Partial<Pick<ReadingClubSession, 'title' | 'theme' | 'discussionQuestions' | 'miniProject'>> & { time?: string };

const biweekly = { cadence: 'Toutes les deux semaines', duration: '90 min par séance', location: 'En ligne (Zoom)' };

export const tracksFr: Record<string, TrackText> = {
  'quant-finance': {
    title: 'Régimes de marché, risque et ML appliqué à la finance',
    shortTitle: 'Finance quantitative',
    subtitle: 'Saison 1 — à venir',
    badge: 'Actif — saison 1',
    ctaLabel: 'Recevoir les actualités',
    description:
      'Un groupe de lecture technique, toutes les deux semaines, qui explore comment les marchés financiers changent de régime, comment le risque se comporte sous tension et comment l’apprentissage automatique peut soutenir la recherche quantitative.',
    longDescription:
      'Ce parcours va des fondements statistiques des séries temporelles financières jusqu’à l’apprentissage automatique appliqué à la détection de régimes, aux tests de résistance et au backtesting. Chaque séance associe une lecture accessible et un article de référence, un notebook Python reproductible et une discussion structurée. À la fin de la saison 1, les participants auront acquis une connaissance pratique de la modélisation quantitative des risques et de la finance attentive aux régimes, ancrée dans du vrai code et de vrais articles.',
    prerequisites: [
      'Une pratique de base de Python (numpy, pandas)',
      'De la curiosité pour les marchés financiers, sans diplôme de finance requis',
      'L’envie de lire un article et de travailler sur un notebook toutes les deux semaines',
    ],
    format: { ...biweekly, cohortSize: '25–30 participants' },
    modules: {
      'qf-m1': { title: 'Module 1 — Fondamentaux', description: 'Propriétés statistiques des rendements financiers et dynamique de la volatilité.' },
      'qf-m2': { title: 'Module 2 — Régimes de marché', description: 'Détecter et modéliser les états structurels des marchés financiers.' },
      'qf-m3': { title: 'Module 3 — Risque, tension et antifragilité', description: 'Mesure du risque extrême, tests de résistance et conception de systèmes résistants aux crises.' },
      'qf-m4': { title: 'Module 4 — Apprentissage automatique pour la finance', description: 'ML appliqué aux séries temporelles financières, backtesting et projet final.' },
    },
  },
  'applied-ai': {
    title: 'IA appliquée et apprentissage automatique',
    shortTitle: 'IA appliquée',
    subtitle: 'Actif',
    badge: 'Actif',
    ctaLabel: 'Recevoir les actualités',
    description:
      'Un parcours de lecture sur les fondements et les frontières de l’IA appliquée : des transformers et lois d’échelle au déploiement, à la sûreté et aux systèmes de ML réels.',
    longDescription:
      'Ce parcours explore les articles majeurs de l’IA et leurs applications concrètes : modèles de langage, vision par ordinateur, apprentissage par renforcement et sûreté de l’IA. Les séances associent théorie fondamentale et démonstrations de code, pour une compréhension rigoureuse mais pratique des systèmes d’IA modernes.',
    prerequisites: [
      'Une bonne pratique de Python',
      'Des notions d’algèbre linéaire et de probabilités',
      'L’envie de comprendre comment fonctionnent vraiment les systèmes d’IA modernes',
    ],
    format: { ...biweekly, cohortSize: 'À préciser' },
    plannedThemes: [
      'L’architecture transformer et le mécanisme d’attention (fondamentaux)',
      'Lois d’échelle et capacités émergentes des grands modèles de langage',
      'Apprentissage par renforcement à partir de retours humains (RLHF)',
      'Sûreté de l’IA, alignement et méthodes de red-teaming',
      'Modèles multimodaux : vision-langage et au-delà',
      'Déploiement, optimisation de l’inférence et systèmes de ML en production',
      'Agents, usage d’outils et frontière des modèles de raisonnement',
    ],
  },
  'neuroscience-markets': {
    title: 'Neurosciences, prise de décision et marchés',
    shortTitle: 'Neurosciences et marchés',
    subtitle: 'Bientôt',
    badge: 'Bientôt',
    ctaLabel: 'Manifester son intérêt',
    description:
      'Comment les sciences cognitives, l’économie comportementale et les neurosciences éclairent la prise de décision financière, la dynamique des marchés et le comportement des investisseurs.',
    longDescription:
      'Ce parcours se situera au croisement des neurosciences, de l’économie comportementale et des marchés financiers : comment la prise de décision humaine façonne la dynamique des prix, et comment la recherche en sciences cognitives peut améliorer nos modèles de marché et de risque.',
    prerequisites: [
      'Ouvert à tous les profils',
      'De la curiosité pour le comportement humain et les marchés financiers',
      'Aucun diplôme de neurosciences ou de finance requis',
    ],
    format: { ...biweekly, cohortSize: 'À préciser' },
    plannedThemes: [
      'Théorie des perspectives, aversion aux pertes : pourquoi les humains ne sont pas des agents rationnels',
      'Attention, charge cognitive et traitement de l’information par les marchés',
      'Contagion émotionnelle et dynamiques sociales lors des krachs',
      'Neuroéconomie : ce que l’imagerie cérébrale révèle des décisions financières',
      'Biais comportementaux dans la construction de portefeuille et le trading',
      'Les « esprits animaux » : Keynes, Shiller et le rôle des récits sur les marchés',
      'Décider dans l’incertitude : Kahneman, Tversky et au-delà',
    ],
  },
  'quantum-software': {
    title: 'Logiciel quantique et algorithmes hybrides',
    shortTitle: 'Logiciel quantique',
    subtitle: 'Bientôt',
    badge: 'Bientôt',
    ctaLabel: 'Manifester son intérêt',
    description:
      'Lire la frontière du calcul quantique : des algorithmes variationnels et de la correction d’erreurs quantiques aux applications à court terme en optimisation et en simulation.',
    longDescription:
      'Un futur parcours pour les participants intéressés par le calcul quantique : fondements théoriques et applications pratiques à court terme des algorithmes quantiques, avec un accent sur les méthodes hybrides classique-quantique utiles à l’optimisation, à la simulation et à la finance.',
    prerequisites: [
      'De l’algèbre linéaire (à l’aise avec les matrices et les valeurs propres)',
      'Une première expérience de programmation (Python de préférence)',
      'De la curiosité pour la mécanique quantique et le calcul',
    ],
    format: { ...biweekly, cohortSize: 'À préciser' },
    plannedThemes: [
      'Qubits, superposition et bases des circuits quantiques',
      'Algorithmes quantiques : Grover, Shor et leur faisabilité réelle',
      'Solveur propre variationnel quantique (VQE) et applications à court terme',
      'Correction d’erreurs quantiques : vers le calcul tolérant aux fautes',
      'Optimisation quantique : QAOA et optimisation de portefeuille',
      'Simulation quantique pour la science des matériaux et la découverte de médicaments',
      'Le débat sur l’avantage quantique : où allons-nous vraiment ?',
    ],
  },
};

export const sessionsFr: Record<string, SessionText> = {
  'qf-s1': {
    title: 'Qu’est-ce qui distingue les marchés financiers des séries temporelles ordinaires ?',
    theme: 'Rendements, log-rendements, non-normalité, queues épaisses, regroupement de la volatilité et effets de levier.',
    discussionQuestions: [
      'Pourquoi les rendements financiers sont-ils difficiles à modéliser avec les outils statistiques classiques ?',
      'Pourquoi l’hypothèse de normalité échoue-t-elle, et pourquoi les praticiens l’utilisent-ils encore ?',
      'Quels faits stylisés comptent le plus pour la gestion des risques, et lesquels pour la recherche d’alpha ?',
    ],
    miniProject:
      'Refaites l’analyse des faits stylisés sur une autre classe d’actifs (crypto, matières premières ou devises) et comparez. Les mêmes faits stylisés se vérifient-ils ?',
  },
  'qf-s2': {
    title: 'Regroupement de la volatilité et intuition du GARCH',
    theme: 'La volatilité n’est pas constante. Les périodes calmes et agitées se regroupent dans le temps.',
    discussionQuestions: [
      'À quoi ressemble visuellement le « regroupement de la volatilité » ? Comment l’expliqueriez-vous à un dirigeant non spécialiste ?',
      'La volatilité est-elle plus facile à prévoir que les rendements ? Pourquoi ?',
      'Pourquoi les modèles de risque s’intéressent-ils davantage à la volatilité qu’à la direction des prix ?',
    ],
    miniProject:
      'Ajustez un GARCH(1,1) sur les rendements de cryptomonnaies (BTC/ETH). Le regroupement de la volatilité est-il plus ou moins marqué que sur les actions ? Qu’en déduire pour la gestion des risques crypto ?',
  },
  'qf-s3': {
    title: 'Régimes de marché : des étiquettes haussier/baissier aux états latents',
    theme: 'Haussier, baissier, crise, reprise : des états réels du marché ou des récits construits après coup ?',
    discussionQuestions: [
      'Les régimes sont-ils de vrais états structurels, ou des histoires que l’on impose après coup ?',
      'Peut-on détecter un régime avant qu’il soit évident ? À partir de quand est-ce « assez tôt » ?',
      'Quelles variables doivent définir un régime : rendements, volatilité, drawdowns, volumes, données macro, ou tout cela ?',
    ],
    miniProject:
      'Définissez votre propre classification en 3 régimes pour un marché hors États-Unis (DAX, Nikkei, BOVESPA). Comparez vos régimes avec les dates officielles de récession.',
  },
  'qf-s4': {
    title: 'Modèles de Markov cachés pour la détection de régimes',
    theme: 'États latents, probabilités de transition et distributions de rendements dépendantes de l’état.',
    discussionQuestions: [
      'Que représente vraiment l’« état caché » ? Une réalité du marché ou un artefact mathématique ?',
      'Comment juger si les régimes d’un HMM ont un sens, économiquement et pas seulement statistiquement ?',
      'Les régimes d’un HMM servent-ils au trading, à la gestion des risques, ou seulement à l’interprétation ?',
    ],
    miniProject:
      'Appliquez des HMM à deux marchés corrélés (par exemple S&P 500 et DAX). Entrent-ils et sortent-ils des régimes au même moment ? Quelles conséquences pour des portefeuilles diversifiés à l’international ?',
  },
  'qf-s5': {
    title: 'Détection de ruptures et transitions de crise',
    theme: 'Ruptures structurelles soudaines, changements de régime et détection des crises en temps réel.',
  },
  'qf-s6': {
    title: 'Risque de baisse : VaR, expected shortfall et cadre réglementaire',
    theme: 'Mesure du risque extrême, exigences de Bâle III/IV, et pourquoi l’écart-type ne suffit pas.',
  },
  'qf-s7': {
    title: 'Tests de résistance et analyse de scénarios',
    theme: 'Que se passe-t-il dans des conditions de marché extrêmes mais plausibles ? Scénarios historiques et hypothétiques.',
  },
  'qf-s8': {
    title: 'Antifragilité, convexité et systèmes résistants aux crises',
    theme: 'Fragilité, robustesse et antifragilité. Gains non linéaires. La convexité comme principe de conception.',
  },
  'qf-s9': {
    title: 'Pourquoi l’apprentissage automatique en finance est difficile',
    theme: 'Faible rapport signal sur bruit, non-stationnarité, surapprentissage, fuite de données, biais du survivant.',
  },
  'qf-s10': {
    title: 'Backtesting, surapprentissage et ratio de Sharpe dégonflé',
    theme: 'Conception des backtests, correction des tests multiples, biais de sélection des stratégies et fausses découvertes.',
  },
  'qf-s11': {
    title: 'Ingénierie des variables pour les séries temporelles financières',
    theme: 'Construire des variables utiles aux modèles de ML à partir des données OHLCV, des signaux du carnet d’ordres et de variables macro.',
  },
  'qf-s12': {
    title: 'Projet final — tableau de bord des risques attentif aux régimes',
    theme: 'Les participants présentent leur projet de détection de régimes ou de modélisation des risques. Relecture ouverte entre pairs et discussion.',
  },
};

/** A track with its text in `lang` (falls back to English for anything missing). */
export function localizeTrack(track: ReadingTrack, lang: 'en' | 'fr'): ReadingTrack {
  if (lang !== 'fr') return track;
  const fr = tracksFr[track.id];
  if (!fr) return track;
  const { modules, format, ...text } = fr;
  return {
    ...track,
    ...text,
    format: { ...track.format, ...format },
    modules: track.modules.map((m) => ({ ...m, ...(modules?.[m.id] ?? {}) })),
  };
}

/** A session with its text in `lang`. Readings keep their original titles. */
export function localizeSession(session: ReadingClubSession, lang: 'en' | 'fr'): ReadingClubSession {
  if (lang !== 'fr') return session;
  const fr = sessionsFr[session.id];
  return fr ? { ...session, ...fr, time: session.time?.replace('CET', 'heure de Paris') } : session;
}

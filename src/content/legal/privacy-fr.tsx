import { CONTACT_EMAIL } from '@/lib/constants';

/**
 * Politique de confidentialité, texte français. Traduction du texte anglais
 * (privacy-en.tsx) : les deux doivent rester alignés. Texte juridique, à
 * faire relire avant publication.
 */
export default function PrivacyFr() {
  return (
    <>
      <h2>1. Introduction</h2>
      <p>
        Quanta Foundry (« nous ») s’engage à protéger vos données personnelles et à respecter votre vie privée. La présente politique de confidentialité explique comment nous collectons, utilisons, conservons et protégeons vos informations personnelles lorsque vous utilisez notre site (quantafoundry.com) et les services associés, dont Workspace Q.
      </p>
      <p>
        Cette politique respecte le Règlement général sur la protection des données (RGPD), règlement (UE) 2016/679, ainsi que le droit français applicable en matière de protection des données.
      </p>

      <h2>2. Responsable du traitement</h2>
      <p>
        Le responsable du traitement de vos données personnelles est :<br />
        <strong>Quanta Foundry</strong><br />
        Paris, France<br />
        E-mail : <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>

      <h2>3. Données collectées</h2>
      <p>Nous collectons différentes catégories de données selon la façon dont vous utilisez notre plateforme :</p>

      <h3>3a. Mesure d’audience du site (Vercel Web Analytics)</h3>
      <p>
        Notre site utilise <strong>Vercel Web Analytics</strong>, un outil de mesure d’audience respectueux de la vie privée. Il collecte des données agrégées et anonymisées sur les pages vues, les sources de trafic, la région géographique (au niveau du pays) et le type d’appareil.
      </p>
      <ul>
        <li>Vercel Web Analytics n’utilise <strong>pas</strong> de cookies de suivi.</li>
        <li>Il ne collecte pas d’identifiants personnels tels que noms, adresses e-mail ou identifiants d’appareil persistants.</li>
        <li>Les données sont agrégées et ne permettent pas d’identifier un visiteur individuel.</li>
        <li>Bien qu’il n’utilise pas de cookies, nous le mentionnons ici par souci de transparence.</li>
        <li>Les données sont conservées par Vercel conformément à ses conditions de traitement des données. Voir la <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">politique de confidentialité de Vercel</a>.</li>
      </ul>

      <h3>3b. Données d’inscription à Workspace Q</h3>
      <p>
        Lorsque vous vous inscrivez à Workspace Q, nous collectons les données personnelles suivantes :
      </p>
      <ul>
        <li><strong>Nom complet</strong> : pour vous identifier au sein de la communauté</li>
        <li><strong>Adresse e-mail</strong> : pour gérer votre accès et vous envoyer des communications utiles</li>
        <li><strong>Rattachement</strong> : école, organisation ou statut indépendant</li>
        <li><strong>URL de profil LinkedIn ou GitHub</strong> : facultative, pour comprendre votre parcours professionnel</li>
        <li><strong>Principal domaine d’intérêt</strong> : pour vous orienter vers les ressources et activités pertinentes</li>
        <li><strong>Courte motivation</strong> : pour comprendre vos objectifs et adapter l’expérience</li>
        <li><strong>Preuve du consentement RGPD</strong> : date et heure de votre consentement explicite</li>
        <li><strong>Date d’inscription</strong> : date et heure de votre inscription</li>
      </ul>
      <p>
        Ces données sont conservées de façon sécurisée dans <strong>Airtable</strong>, un service de base de données en ligne (voir la section 9). Elles ne sont accessibles qu’aux administrateurs de Quanta Foundry et ne sont jamais rendues publiques.
      </p>

      <h3>3c. Données des formulaires de contact et de candidature</h3>
      <ul>
        <li><strong>Données d’identité :</strong> nom, fonction</li>
        <li><strong>Coordonnées :</strong> adresse e-mail</li>
        <li><strong>Données professionnelles :</strong> nom de l’entreprise, fonction, parcours</li>
        <li><strong>Données de candidature :</strong> lettres de motivation, préférences de programme</li>
      </ul>

      <h3>3d. Assistant conversationnel IA</h3>
      <p>
        Notre site propose un assistant conversationnel fondé sur OpenAI. Les conversations ne sont <strong>pas conservées</strong> au-delà de ce qui est techniquement nécessaire pour générer une réponse en temps réel. Nous n’utilisons pas vos conversations pour entraîner des modèles d’IA.
      </p>

      <h2>4. Finalités de la collecte</h2>
      <ul>
        <li>Gérer l’accès à Workspace Q et suivre les inscriptions des participants</li>
        <li>Comprendre les intérêts des participants et adapter l’expérience Workspace Q</li>
        <li>Informer les participants des activités et actualités de Quanta Foundry qui les concernent</li>
        <li>Traiter les candidatures, demandes et messages envoyés via les formulaires de contact, et y répondre</li>
        <li>Suivre les performances et la fréquentation générales du site (via une mesure d’audience anonymisée)</li>
        <li>Respecter nos obligations légales</li>
      </ul>

      <h2>5. Qui peut accéder à vos données</h2>
      <ul>
        <li><strong>Les administrateurs de Quanta Foundry uniquement</strong> : accès complet aux inscriptions Workspace Q dans Airtable</li>
        <li><strong>Les enseignants et animateurs de programme</strong> : peuvent accéder aux listes de participants (nom, rattachement, intérêt) pour gérer les promotions</li>
        <li><strong>Les sous-traitants</strong> : limités aux services listés à la section 9 (Airtable, Vercel, OpenAI), chacun dans le cadre d’accords de traitement des données appropriés</li>
        <li>Vos données ne sont <strong>jamais vendues, affichées publiquement ni partagées</strong> avec des tiers à des fins commerciales</li>
      </ul>

      <h2>6. Base légale du traitement</h2>
      <p>Conformément à l’article 6 du RGPD, nous traitons vos données sur les fondements suivants :</p>
      <ul>
        <li><strong>Consentement (art. 6, § 1, a) :</strong> lorsque vous donnez explicitement votre consentement via notre formulaire d’inscription ou d’autres formulaires (par exemple la case RGPD de l’inscription à Workspace Q).</li>
        <li><strong>Intérêt légitime (art. 6, § 1, f) :</strong> pour répondre à vos demandes et améliorer nos services.</li>
        <li><strong>Obligation légale (art. 6, § 1, c) :</strong> lorsque la loi l’exige.</li>
      </ul>

      <h2>7. Durée de conservation</h2>
      <ul>
        <li><strong>Données d’inscription à Workspace Q :</strong> conservées pendant la durée de votre participation et jusqu’à 24 mois après votre dernière activité, sauf demande de suppression anticipée</li>
        <li><strong>Données de contact et de candidature :</strong> conservées jusqu’à 12 mois après le dernier échange</li>
        <li><strong>Données de mesure d’audience :</strong> agrégées et anonymisées, conservées par Vercel selon ses conditions standard</li>
        <li><strong>Conversations avec l’assistant IA :</strong> non conservées au-delà du traitement en temps réel</li>
      </ul>

      <h2>8. Vos droits</h2>
      <p>Le RGPD vous donne les droits suivants :</p>
      <ul>
        <li><strong>Droit d’accès :</strong> obtenir une copie de vos données personnelles.</li>
        <li><strong>Droit de rectification :</strong> faire corriger des données inexactes.</li>
        <li><strong>Droit à l’effacement :</strong> obtenir la suppression de vos données (« droit à l’oubli »).</li>
        <li><strong>Droit à la portabilité :</strong> recevoir vos données dans un format structuré et lisible par machine.</li>
        <li><strong>Droit d’opposition :</strong> vous opposer à un traitement fondé sur l’intérêt légitime.</li>
        <li><strong>Droit de retirer votre consentement :</strong> à tout moment, sans remettre en cause la licéité du traitement antérieur.</li>
      </ul>
      <p>
        Pour exercer ces droits, écrivez-nous à <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        Nous vous répondrons sous 30 jours. Vous pouvez également introduire une réclamation auprès de l’autorité française de protection des données (<a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">CNIL</a>).
      </p>

      <h2 id="ai-chat">9. Services tiers</h2>
      <p>Nous faisons appel aux services tiers suivants, susceptibles de traiter vos données :</p>
      <ul>
        <li>
          <strong>Airtable (Formagrid Inc.) :</strong> nous utilisons Airtable pour conserver les inscriptions à Workspace Q. Les données peuvent être hébergées sur des serveurs aux États-Unis. Airtable est conforme au RGPD et propose des clauses contractuelles types (CCT). Voir la <a href="https://airtable.com/privacy" target="_blank" rel="noopener noreferrer">politique de confidentialité d’Airtable</a>.
        </li>
        <li>
          <strong>Vercel Inc. :</strong> hébergement du site et réseau de diffusion. Vercel Web Analytics collecte des données de trafic anonymisées, sans cookies. Voir la <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">politique de confidentialité de Vercel</a>.
        </li>
        <li>
          <strong>OpenAI :</strong> fait fonctionner notre assistant conversationnel IA. Nous ne conservons pas les conversations au-delà du traitement en temps réel. Voir la <a href="https://openai.com/policies/privacy-policy" target="_blank" rel="noopener noreferrer">politique de confidentialité d’OpenAI</a>.
        </li>
        <li>
          <strong>Google Fonts :</strong> polices de caractères chargées depuis les serveurs de Google. Un minimum de données techniques (adresse IP) est transmis à Google. Voir les <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">règles de confidentialité de Google</a>.
        </li>
      </ul>

      <h2>10. Cookies</h2>
      <p>
        Notre site n’utilise pas de cookies de suivi ni de cookies publicitaires. Vercel Web Analytics fonctionne sans cookies. Lorsque vous choisissez une langue, un cookie fonctionnel (<code>qf-lang</code>) mémorise votre choix pendant un an. La connexion à Workspace Q utilise un cookie de session strictement nécessaire. Nous pouvons aussi utiliser le stockage du navigateur (par exemple le localStorage) pour mémoriser des préférences d’affichage sur votre appareil ; ces données ne sont pas transmises à nos serveurs.
      </p>

      <h2>11. Sécurité des données</h2>
      <p>
        Nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos données personnelles, notamment le chiffrement HTTPS, des contrôles d’accès dans Airtable (par rôle, réservés aux administrateurs) et des revues de sécurité régulières. Nous ne conservons ni mots de passe ni données de paiement.
      </p>

      <h2>12. Transferts internationaux</h2>
      <p>
        Certains de nos prestataires (Airtable, Vercel, OpenAI) peuvent traiter des données en dehors de l’Espace économique européen (EEE). Dans ce cas, nous veillons à ce que des garanties appropriées soient en place, telles que les clauses contractuelles types (CCT) approuvées par la Commission européenne.
      </p>

      <h2>13. Modifications de cette politique</h2>
      <p>
        Nous pouvons mettre à jour cette politique de confidentialité. En cas de modification importante, nous publierons la nouvelle version sur notre site avec une date de « dernière mise à jour » révisée.
      </p>

      <h2>14. Contact</h2>
      <p>
        Pour toute question sur cette politique, pour demander l’accès à vos données ou leur suppression, ou pour signaler un problème de protection des données, contactez-nous à :<br />
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><br />
        Quanta Foundry, Paris, France
      </p>
    </>
  );
}

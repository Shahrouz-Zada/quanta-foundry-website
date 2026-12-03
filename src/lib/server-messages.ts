// =============================================================================
// French versions of the messages the server sends back (refusals, checks,
// "something went wrong"). The server writes them in English; before a
// message leaves an action or upload route it goes through
// localizeError() (lib/server-messages-server.ts), which uses this table.
//
// When you add a message in English on the server, add its French here
// (a test lists any message without a French version).
// =============================================================================

import type { SiteLang } from '@/lib/lang';

export const SERVER_MESSAGES_FR: Record<string, string> = {
  // ── General ────────────────────────────────────────────────────────────────
  'Something went wrong. Please try again.': 'Une erreur s’est produite. Veuillez réessayer.',
  'Something went wrong.': 'Une erreur s’est produite.',
  'Something went wrong while saving. Please try again.': 'Une erreur s’est produite pendant l’enregistrement. Veuillez réessayer.',
  'Invalid input.': 'Saisie non valide.',
  'Invalid item id.': 'Identifiant d’élément non valide.',
  'This item no longer exists. Refresh the page.': 'Cet élément n’existe plus. Actualisez la page.',
  'That was already saved. Refresh the page.': 'C’était déjà enregistré. Actualisez la page.',
  'You don’t have permission to do this.': 'Vous n’avez pas l’autorisation de faire cela.',
  'You don’t have permission to see this.': 'Vous n’avez pas l’autorisation de voir ceci.',
  'Please sign in first.': 'Connectez-vous d’abord.',
  'Please sign in again.': 'Veuillez vous reconnecter.',
  'Please enter a name.': 'Veuillez saisir un nom.',
  'Please enter a title.': 'Veuillez saisir un titre.',
  'That name is too long.': 'Ce nom est trop long.',
  'That title is too long.': 'Ce titre est trop long.',
  'That text is too long.': 'Ce texte est trop long.',
  'That description is too long.': 'Cette description est trop longue.',
  'Please choose a valid date.': 'Veuillez choisir une date valide.',
  'Please pick a date.': 'Veuillez choisir une date.',
  'Please pick a valid date.': 'Veuillez choisir une date valide.',
  'Please pick a date that is not in the past.': 'Veuillez choisir une date qui n’est pas passée.',
  'Unknown type.': 'Type inconnu.',

  // ── Classes, joining, students ─────────────────────────────────────────────
  'Only administrators can create classes.': 'Seuls les administrateurs peuvent créer des classes.',
  'Please enter a class name (at least 3 characters).': 'Veuillez saisir un nom de classe (au moins 3 caractères).',
  'Could not create a unique class.': 'Impossible de créer une classe unique.',
  'Could not generate a unique pass code.': 'Impossible de générer un code d’accès unique.',
  'The class to copy from no longer exists.': 'La classe à copier n’existe plus.',
  'Please enter your full name (first and last name).': 'Veuillez saisir vos prénom et nom.',
  'Please enter the pass code your instructor gave you.': 'Veuillez saisir le code d’accès donné par votre enseignant.',
  'That pass code isn’t right. Check it with your instructor and try again.': 'Ce code d’accès n’est pas correct. Vérifiez-le auprès de votre enseignant et réessayez.',
  'This pass code has expired. Please ask your instructor for a new one.': 'Ce code d’accès a expiré. Demandez-en un nouveau à votre enseignant.',
  'Too many wrong codes. Please wait 15 minutes, then try again.': 'Trop de codes erronés. Patientez 15 minutes, puis réessayez.',
  'Only students can be removed here.': 'Seuls les étudiants peuvent être retirés ici.',
  'This class no longer exists.': 'Cette classe n’existe plus.',

  // ── Teams and audit pairings ───────────────────────────────────────────────
  'Please enter a team name.': 'Veuillez saisir un nom d’équipe.',
  'This team no longer exists. Refresh the page.': 'Cette équipe n’existe plus. Actualisez la page.',
  'Only students of this class can be put in a team.': 'Seuls les étudiants de cette classe peuvent être placés dans une équipe.',
  'This team still has files. Delete them first, so no student work is lost by accident.': 'Cette équipe a encore des fichiers. Supprimez-les d’abord, pour ne perdre aucun travail d’étudiant par erreur.',
  'This team has activity answers, so it can’t be deleted (its work would be lost). Rename it instead.': 'Cette équipe a des réponses à des activités : elle ne peut pas être supprimée (son travail serait perdu). Renommez-la plutôt.',
  'This team has discussion messages, so it can’t be deleted (they would be lost). Rename it instead.': 'Cette équipe a des messages de discussion : elle ne peut pas être supprimée (ils seraient perdus). Renommez-la plutôt.',
  'This team has marks, so it can’t be deleted (they would be lost). Rename it instead.': 'Cette équipe a des notes : elle ne peut pas être supprimée (elles seraient perdues). Renommez-la plutôt.',
  'A team can’t audit itself. Pick two different teams.': 'Une équipe ne peut pas s’auditer elle-même. Choisissez deux équipes différentes.',
  'Create at least two teams first.': 'Créez d’abord au moins deux équipes.',
  'This pairing was already removed. Refresh the page.': 'Ce binôme d’audit a déjà été supprimé. Actualisez la page.',
  'You are not in a team yet.': 'Vous n’êtes pas encore dans une équipe.',

  // ── Files and uploads ──────────────────────────────────────────────────────
  'File storage is not connected yet.': 'Le stockage des fichiers n’est pas encore connecté.',
  'File storage is not connected.': 'Le stockage des fichiers n’est pas connecté.',
  'Files can be up to 20 MB.': 'Les fichiers peuvent faire jusqu’à 20 Mo.',
  'Materials can be up to 100 MB.': 'Les supports peuvent faire jusqu’à 100 Mo.',
  'Not enough space left. Delete some files first.': 'Il ne reste pas assez d’espace. Supprimez d’abord quelques fichiers.',
  'This space is full. Delete some files first.': 'Cet espace est plein. Supprimez d’abord quelques fichiers.',
  'Invalid file location.': 'Emplacement de fichier non valide.',
  'Invalid file address.': 'Adresse de fichier non valide.',
  'Invalid upload request.': 'Demande d’envoi non valide.',
  'The upload could not start. Please try again.': 'L’envoi n’a pas pu démarrer. Veuillez réessayer.',
  'The upload didn’t finish. Please try again.': 'L’envoi ne s’est pas terminé. Veuillez réessayer.',
  'This upload has expired. Please upload the file again.': 'Cet envoi a expiré. Veuillez envoyer le fichier à nouveau.',
  'That upload was already saved.': 'Cet envoi est déjà enregistré.',
  'Too many uploads at once. Wait a few minutes and try again.': 'Trop d’envois en même temps. Patientez quelques minutes et réessayez.',
  'Upload failed.': 'L’envoi a échoué.',
  'Only students in this class can upload files here.': 'Seuls les étudiants de cette classe peuvent envoyer des fichiers ici.',
  'This file no longer exists. Refresh the page.': 'Ce fichier n’existe plus. Actualisez la page.',
  'This file is no longer available.': 'Ce fichier n’est plus disponible.',
  'This file could not be loaded. Please try again.': 'Ce fichier n’a pas pu être chargé. Veuillez réessayer.',
  'Could not load this file right now. Please try the Download button.': 'Impossible de charger ce fichier pour le moment. Essayez le bouton Télécharger.',
  'This file is attached to an activity. Remove it from the activity first, so submitted work is not lost.': 'Ce fichier est joint à une activité. Retirez-le d’abord de l’activité, pour que le travail rendu ne soit pas perdu.',
  'That sharing option isn’t available here.': 'Cette option de partage n’est pas disponible ici.',
  'You can’t change who sees this file.': 'Vous ne pouvez pas changer qui voit ce fichier.',
  'You can’t delete this file.': 'Vous ne pouvez pas supprimer ce fichier.',
  'You can’t rename this file.': 'Vous ne pouvez pas renommer ce fichier.',
  'You can’t upload a new version of this file.': 'Vous ne pouvez pas envoyer une nouvelle version de ce fichier.',
  'Sign in to download your work.': 'Connectez-vous pour télécharger votre travail.',
  'Sign in to open this file.': 'Connectez-vous pour ouvrir ce fichier.',
  'Sign in to open this material.': 'Connectez-vous pour ouvrir ce support.',

  // ── Sessions, materials, tools ─────────────────────────────────────────────
  'Session number must be a whole number.': 'Le numéro de séance doit être un nombre entier.',
  'That session no longer exists. Refresh the page.': 'Cette séance n’existe plus. Actualisez la page.',
  'This session still has materials. Delete them or move them to another session first.': 'Cette séance a encore des supports. Supprimez-les ou déplacez-les d’abord vers une autre séance.',
  'This session still has activities. Delete them or move them to another session first.': 'Cette séance a encore des activités. Supprimez-les ou déplacez-les d’abord vers une autre séance.',
  'This material no longer exists. Refresh the page.': 'Ce support n’existe plus. Actualisez la page.',
  'That material is not part of this class.': 'Ce support ne fait pas partie de cette classe.',
  'This material can only be viewed in the workspace.': 'Ce support ne peut être consulté que dans Workspace Q.',
  'You can’t upload a new version of this material.': 'Vous ne pouvez pas envoyer une nouvelle version de ce support.',
  'Only the instructor of this class can upload materials.': 'Seul l’enseignant de cette classe peut envoyer des supports.',
  'A link stays a link, and a file stays a file.': 'Un lien reste un lien et un fichier reste un fichier.',
  'A class can list up to 30 tools.': 'Une classe peut proposer jusqu’à 30 outils.',
  'This tool no longer exists. Refresh the page.': 'Cet outil n’existe plus. Actualisez la page.',
  'Please enter a web address starting with https://': 'Veuillez saisir une adresse web commençant par https://',
  'Paste the notebook’s address on GitHub, like https://github.com/owner/repo/blob/main/notebook.ipynb': 'Collez l’adresse du notebook sur GitHub, par exemple https://github.com/owner/repo/blob/main/notebook.ipynb',
  'That interactive session is not part of this class.': 'Cette séance interactive ne fait pas partie de cette classe.',

  // ── Activities ─────────────────────────────────────────────────────────────
  'This activity no longer exists.': 'Cette activité n’existe plus.',
  'This activity no longer exists. Refresh the page.': 'Cette activité n’existe plus. Actualisez la page.',
  'The instructions are too long.': 'Les consignes sont trop longues.',
  'The due time must be after the opening time.': 'L’échéance doit être postérieure à l’ouverture.',
  'Please check the questions.': 'Veuillez vérifier les questions.',
  'Students have already answered, so “team or individual” can no longer change.': 'Des étudiants ont déjà répondu : « en équipe ou individuel » ne peut plus être modifié.',
  'Students have already answered this activity, so it can’t be deleted. Untick “Published” to hide it instead.': 'Des étudiants ont déjà répondu à cette activité : elle ne peut pas être supprimée. Décochez « Publiée » pour la masquer.',
  'This activity has marks, so it can’t be deleted. Untick “Published” to hide it instead.': 'Cette activité a des notes : elle ne peut pas être supprimée. Décochez « Publiée » pour la masquer.',
  'Only students of this class can answer this activity.': 'Seuls les étudiants de cette classe peuvent répondre à cette activité.',
  'This activity is not open yet.': 'Cette activité n’est pas encore ouverte.',
  'The deadline has passed; answers can no longer change.': 'La date limite est passée : les réponses ne peuvent plus être modifiées.',
  'This is a team activity and you are not in a team yet. Ask your instructor.': 'C’est une activité d’équipe et vous n’êtes pas encore dans une équipe. Demandez à votre enseignant.',
  'Results are shown, so answers can no longer change.': 'Les résultats sont affichés : les réponses ne peuvent plus être modifiées.',
  'Marks are released, so answers can no longer change.': 'Les notes sont publiées : les réponses ne peuvent plus être modifiées.',
  'Some answers are missing or not valid yet.': 'Certaines réponses manquent ou ne sont pas encore valides.',
  'This activity does not take files.': 'Cette activité n’accepte pas de fichiers.',
  'You can only attach your own files (or your team’s, for a team activity).': 'Vous ne pouvez joindre que vos propres fichiers (ou ceux de votre équipe, pour une activité d’équipe).',
  'This version no longer exists.': 'Cette version n’existe plus.',
  'Set a due time first, or choose “Show to students now”.': 'Fixez d’abord une échéance, ou choisissez « Montrer aux étudiants maintenant ».',
  'Every question needs a text.': 'Chaque question doit avoir un texte.',
  'A question is too long.': 'Une question est trop longue.',
  'A choice field needs at least two options.': 'Un champ à choix doit avoir au moins deux options.',
  'The minimum is above the maximum.': 'Le minimum est supérieur au maximum.',
  'Every option needs a text.': 'Chaque option doit avoir un texte.',
  'An option is too long.': 'Une option est trop longue.',
  'A quiz question needs at least two options.': 'Une question de quiz doit avoir au moins deux options.',
  'Add at least one quiz question.': 'Ajoutez au moins une question de quiz.',
  'Two questions have the same id.': 'Deux questions ont le même identifiant.',
  'A card sort needs at least two categories.': 'Un tri de cartes doit avoir au moins deux catégories.',
  'Add at least one card.': 'Ajoutez au moins une carte.',
  'Two categories have the same id.': 'Deux catégories ont le même identifiant.',

  // ── Grading ────────────────────────────────────────────────────────────────
  'This activity isn’t graded.': 'Cette activité n’est pas notée.',
  'This activity isn’t graded. Turn on grading in its settings first.': 'Cette activité n’est pas notée. Activez d’abord la notation dans ses paramètres.',
  'Marks have already been given for this activity. Clear them before turning grading off.': 'Des notes ont déjà été attribuées pour cette activité. Effacez-les avant de désactiver la notation.',
  'Only students of this class can prepare a project page.': 'Seuls les étudiants de cette classe peuvent préparer une page de projet.',
  'Choose images (PNG, JPG, GIF or WebP) from your team’s Files.': 'Choisissez des images (PNG, JPG, GIF ou WebP) dans les Fichiers de votre équipe.',
  'Images can be up to 8 MB each.': 'Les images peuvent faire jusqu’à 8 Mo chacune.',
  'Save the project page first.': 'Enregistrez d’abord la page du projet.',
  'The page is not complete yet.': 'La page n’est pas encore complète.',
  'Give the project a title.': 'Donnez un titre au projet.',
  'Write the one-line pitch.': 'Écrivez la phrase d’accroche.',
  'Describe the problem and what you built.': 'Décrivez le problème et ce que vous avez construit.',
  'Add at least one link (demo, live app or code) or an image.': 'Ajoutez au moins un lien (démo, application en ligne ou code) ou une image.',
  'At least one member must choose to be named on the page.': 'Au moins un membre doit accepter d’être nommé sur la page.',
  'Enter the address of your LinkedIn profile (linkedin.com/in/…).': 'Saisissez l’adresse de votre profil LinkedIn (linkedin.com/in/…).',
  'The note can be up to 1000 characters.': 'La note peut faire jusqu’à 1000 caractères.',
  'This project page no longer exists. Refresh the page.': 'Cette page de projet n’existe plus. Actualisez la page.',
  'The message can be up to 2000 characters.': 'Le message peut faire jusqu’à 2000 caractères.',
  'Tell the team what to change.': 'Indiquez à l’équipe ce qu’il faut modifier.',
  'Nobody in the team has agreed to be named yet: the page can’t be published.': 'Personne dans l’équipe n’a encore accepté d’être nommé : la page ne peut pas être publiée.',
  'File storage is not connected, so the images can’t be published.': 'Le stockage de fichiers n’est pas connecté : les images ne peuvent pas être publiées.',
  'Publish the page before featuring it.': 'Publiez la page avant de la mettre en avant.',
  'Sign in first.': 'Connectez-vous d’abord.',
  'This team is not on the board. Refresh the page.': 'Cette équipe n’est pas sur le tableau. Actualisez la page.',
  'This student is not in that team. Refresh the page.': 'Cet étudiant n’est pas dans cette équipe. Actualisez la page.',
  'This point no longer exists. Refresh the page.': 'Ce point n’existe plus. Actualisez la page.',
  'This student is not on the board. Refresh the page.': 'Cet étudiant n’est pas sur le tableau. Actualisez la page.',
  'Nobody to pick: the team has no student present.': 'Personne à désigner : aucun étudiant de l’équipe n’est présent.',
  'Choose an individual quiz of this class.': 'Choisissez un quiz individuel de cette classe.',
  'Some values are out of range. Points go from 0 to 20.': 'Certaines valeurs sont hors limites. Les points vont de 0 à 20.',
  'Invalid date.': 'Date non valide.',
  'Invalid think time.': 'Temps de réflexion non valide.',
  'This file is already attached to another question.': 'Ce fichier est déjà joint à une autre question.',
  'Enter a mark between 0 and 20.': 'Saisissez une note entre 0 et 20.',
  'Enter a mark between 0 and 20, e.g. 14.5.': 'Saisissez une note entre 0 et 20, par exemple 14,5.',
  'Invalid team or student.': 'Équipe ou étudiant non valide.',
  'This student is no longer in the class. Refresh the page.': 'Cet étudiant n’est plus dans la classe. Actualisez la page.',
  'Someone in the list is no longer in this team. Refresh the page.': 'Une personne de la liste n’est plus dans cette équipe. Actualisez la page.',
  'An adjusted mark is for a student who doesn’t receive this mark.': 'Une note individuelle concerne un étudiant qui ne reçoit pas cette note.',
  'A student has two adjusted marks.': 'Un étudiant a deux notes individuelles.',
  'Adjusted marks must be between 0 and 20.': 'Les notes individuelles doivent être entre 0 et 20.',
  'Give a short reason for each adjusted mark (the student sees it).': 'Donnez une courte raison pour chaque note individuelle (l’étudiant la voit).',
  'Every level needs a name, e.g. “Good”.': 'Chaque niveau doit avoir un nom, par exemple « Bien ».',
  'A level name is too long.': 'Un nom de niveau est trop long.',
  'Points can’t be negative.': 'Les points ne peuvent pas être négatifs.',
  'At most 100 points per level.': '100 points au maximum par niveau.',
  'A level description is too long.': 'Une description de niveau est trop longue.',
  'Every criterion needs a title, e.g. “Analysis”.': 'Chaque critère doit avoir un titre, par exemple « Analyse ».',
  'A criterion title is too long.': 'Un titre de critère est trop long.',
  'A criterion needs at least two levels.': 'Un critère doit avoir au moins deux niveaux.',
  'Add at least one criterion, or mark out of 20 directly.': 'Ajoutez au moins un critère, ou notez directement sur 20.',
  'The rubric’s highest levels must be worth more than 0 points.': 'Les niveaux les plus élevés de la grille doivent valoir plus de 0 point.',
  'Two criteria have the same id.': 'Deux critères ont le même identifiant.',

  // ── Discussions ────────────────────────────────────────────────────────────
  'Write a message first.': 'Écrivez d’abord un message.',
  'You’re sending messages very fast. Wait a moment and try again.': 'Vous envoyez des messages très vite. Patientez un instant et réessayez.',
  'This conversation isn’t available to you. Refresh the page.': 'Cette conversation ne vous est pas accessible. Actualisez la page.',
  'This message no longer exists. Refresh the page.': 'Ce message n’existe plus. Actualisez la page.',
  'You can only delete your own messages.': 'Vous ne pouvez supprimer que vos propres messages.',

  // ── Privacy ────────────────────────────────────────────────────────────────
  'Choose a date from tomorrow on. To delete now, use “Delete student data now”.': 'Choisissez une date à partir de demain. Pour supprimer tout de suite, utilisez « Supprimer les données des étudiants maintenant ».',
  'Choose a date within the next five years.': 'Choisissez une date dans les cinq prochaines années.',
  'This class’s student data was already deleted.': 'Les données des étudiants de cette classe ont déjà été supprimées.',
  'Type the class name exactly to confirm.': 'Saisissez exactement le nom de la classe pour confirmer.',
  'Type DELETE to confirm.': 'Saisissez SUPPRIMER pour confirmer.',
  'This account was already deleted.': 'Ce compte a déjà été supprimé.',
  'Instructor and administrator accounts can’t be deleted here, because classes depend on them.': 'Les comptes enseignant et administrateur ne peuvent pas être supprimés ici, car des classes en dépendent.',

  // ── Courses admin ──────────────────────────────────────────────────────────
  'That course no longer exists.': 'Ce cours n’existe plus.',
  'That session label is too long.': 'Ce libellé de séance est trop long.',
  'Only administrators can upload course files.': 'Seuls les administrateurs peuvent envoyer des fichiers de cours.',
  'Forbidden: only administrators can manage courses.': 'Accès refusé : seuls les administrateurs peuvent gérer les cours.',
};

/** Messages with a number or a name in them: English pattern → French. */
const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Please enter a valid (.+)\.$/, (m) => `Veuillez saisir ${LABELS_FR[m[1]] ?? `une valeur valide (${m[1]})`}.`],
  [/^This activity takes up to (\d+) files\.$/, (m) => `Cette activité accepte jusqu’à ${m[1]} fichiers.`],
  [/^Enter a result between 0 and (\d+)\.$/, (m) => `Saisissez un résultat entre 0 et ${m[1]}.`],
  [/^This question takes up to (\d+) files\.$/, (m) => `Cette question accepte jusqu’à ${m[1]} fichiers.`],
  [/^The title can be up to (\d+) characters\.$/, (m) => `Le titre peut faire jusqu’à ${m[1]} caractères.`],
  [/^The one-line pitch can be up to (\d+) characters\.$/, (m) => `La phrase d’accroche peut faire jusqu’à ${m[1]} caractères.`],
  [/^The description can be up to (\d+) characters\.$/, (m) => `La description peut faire jusqu’à ${m[1]} caractères.`],
  [/^Up to (\d+) tools or topics\.$/, (m) => `Jusqu’à ${m[1]} outils ou thèmes.`],
  [/^Up to (\d+) images\.$/, (m) => `Jusqu’à ${m[1]} images.`],
  [/^Messages can be up to (\d+) characters\.$/, (m) => `Les messages peuvent faire jusqu’à ${m[1]} caractères.`],
  [/^The comment is too long \(at most (\d+) characters\)\.$/, (m) => `Le commentaire est trop long (${m[1]} caractères au maximum).`],
  [/^A reason is too long \(at most (\d+) characters\)\.$/, (m) => `Une raison est trop longue (${m[1]} caractères au maximum).`],
  [/^At most (\d+) criteria\.$/, (m) => `${m[1]} critères au maximum.`],
  [/^At most (\d+) levels per criterion\.$/, (m) => `${m[1]} niveaux au maximum par critère.`],
  [/^Question (\d+): tick the right answer\.$/, (m) => `Question ${m[1]} : cochez la bonne réponse.`],
  [/^Question (\d+): two options have the same id\.$/, (m) => `Question ${m[1]} : deux options ont le même identifiant.`],
];

/** Labels used in "Please enter a valid …" messages. */
const LABELS_FR: Record<string, string> = {
  'opening time': 'une heure d’ouverture valide',
  'due time': 'une échéance valide',
  'release time': 'une heure de mise à disposition valide',
  date: 'une date valide',
  'date and time': 'une date et une heure valides',
};

/** The message in `lang`; unknown messages are returned as they are. */
export function translateServerMessage(message: string, lang: SiteLang): string {
  if (lang !== 'fr' || !message) return message;
  const exact = SERVER_MESSAGES_FR[message];
  if (exact) return exact;
  for (const [re, fr] of PATTERNS) {
    const m = message.match(re);
    if (m) return fr(m);
  }
  return message;
}

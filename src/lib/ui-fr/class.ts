// French for tx('…') texts. Class page (staff), materials, pass code, teams, class settings, data retention.
// Keys are the English text exactly as written in the components; {placeholders} must match.
// A French speaker can correct any value here without touching the layout.

export const classFr: Record<string, string> = {
  'Remove {name}':
    'Retirer {name}',
  'Name, e.g. Google Colab':
    'Nom, par exemple Google Colab',
  'Tool name':
    'Nom de l’outil',
  'Tool address':
    'Adresse de l’outil',
  'Add tool':
    'Ajouter un outil',
  'Slide deck':
    'Diapositives',
  'Pre-read':
    'Lecture préalable',
  'Document':
    'Document',
  'Saving…':
    'Enregistrement…',
  'LINK':
    'LIEN',
  'Staff only':
    'Équipe pédagogique uniquement',
  'Students from {date}':
    'Étudiants à partir du {date}',
  'Upload a new version':
    'Téléverser une nouvelle version',
  'New version':
    'Nouvelle version',
  'Edit {title}':
    'Modifier {title}',
  'Delete {title}':
    'Supprimer {title}',
  'Delete this material and all its versions? Students lose access at once.':
    'Supprimer ce support et toutes ses versions ? Les étudiants n’y ont plus accès immédiatement.',
  'Hide earlier versions':
    'Masquer les versions précédentes',
  '1 earlier version':
    '1 version précédente',
  '{n} earlier versions':
    '{n} versions précédentes',
  'Unnamed':
    'Sans nom',
  'Type':
    'Type',
  'Language':
    'Langue',
  'English and French':
    'Anglais et français',
  'English':
    'Anglais',
  'French':
    'Français',
  'Who can see it':
    'Qui peut le voir',
  'Students (and staff)':
    'Étudiants (et équipe pédagogique)',
  'Course materials (no session)':
    'Supports du cours (sans séance)',
  'Students get it from (Paris time)':
    'Disponible pour les étudiants à partir de (heure de Paris)',
  'Leave empty to follow the session’s release time.':
    'Laissez vide pour suivre l’heure de mise à disposition de la séance.',
  'Students can download it':
    'Les étudiants peuvent le télécharger',
  'Web address':
    'Adresse web',
  'Notebook on GitHub, for Open in Colab (optional)':
    'Notebook sur GitHub, pour « Ouvrir dans Colab » (facultatif)',
  'Link for notebooks: a long secret address that':
    'Lien pour les notebooks : une longue adresse secrète que',
  'can read without signing in. Works only while the dataset is for students and released. Anyone with the link can download it.':
    'peut lire sans connexion. Fonctionne seulement tant que le jeu de données est destiné aux étudiants et mis à disposition. Toute personne ayant le lien peut le télécharger.',
  'Pass code & students':
    'Code d’accès et étudiants',
  'File storage is not connected yet (STUDENT_FILES_READ_WRITE_TOKEN), so materials can’t be uploaded. Links, sessions and tools work.':
    'Le stockage de fichiers n’est pas encore connecté (STUDENT_FILES_READ_WRITE_TOKEN) : les supports ne peuvent pas être téléversés. Les liens, les séances et les outils fonctionnent.',
  'Add session':
    'Ajouter une séance',
  'Edit session {n}':
    'Modifier la séance {n}',
  'Delete session {n}':
    'Supprimer la séance {n}',
  'Delete this session?':
    'Supprimer cette séance ?',
  'Drop materials here or':
    'Déposez des supports ici ou',
  'choose files':
    'choisissez des fichiers',
  'For':
    'Pour',
  'Who can see the new materials':
    'Qui peut voir les nouveaux supports',
  'Students':
    'Étudiants',
  'Add a link':
    'Ajouter un lien',
  'Choose material files':
    'Choisir des fichiers de supports',
  'File storage is not connected yet, so uploads are switched off.':
    'Le stockage de fichiers n’est pas encore connecté : les envois sont désactivés.',
  'Added':
    'Ajouté',
  'Link title':
    'Titre du lien',
  'Link address':
    'Adresse du lien',
  'Add link':
    'Ajouter le lien',
  'e.g. Framing a prediction problem':
    'par exemple Formuler un problème de prédiction',
  'Date and time (Paris)':
    'Date et heure (Paris)',
  'Room':
    'Salle',
  'Materials released at (Paris)':
    'Supports disponibles à partir de (Paris)',
  'Students see this session’s materials from the release time. Leave it empty to show them as soon as they are uploaded.':
    'Les étudiants voient les supports de cette séance à partir de cette heure. Laissez vide pour les montrer dès leur téléversement.',
  'Interactive session (optional)':
    'Séance interactive (facultatif)',
  'None':
    'Aucune',
  'Save session':
    'Enregistrer la séance',
  'joined {date}':
    'inscrit le {date}',
  'Remove {name} from this class? Their files stay; you can still see and delete them.':
    'Retirer {name} de cette classe ? Ses fichiers restent ; vous pouvez toujours les voir et les supprimer.',
  'Remove':
    'Retirer',
  'Pass code':
    'Code d’accès',
  'Students can join':
    'Les étudiants peuvent rejoindre',
  'Expired':
    'Expiré',
  'Joining is off':
    'Inscriptions fermées',
  'Students open':
    'Les étudiants ouvrent',
  'choose':
    'choisissent',
  'Join a class':
    'Rejoindre une classe',
  'sign in with Google and enter their full name and this code.':
    'se connectent avec Google et saisissent leurs prénom et nom et ce code.',
  'Copied':
    'Copié',
  'Copy code':
    'Copier le code',
  'Copy join link':
    'Copier le lien d’inscription',
  'Show full screen':
    'Afficher en plein écran',
  'This class has no pass code, so nobody can join with one. Make a code to let students join.':
    'Cette classe n’a pas de code d’accès : personne ne peut la rejoindre avec un code. Créez un code pour permettre aux étudiants de la rejoindre.',
  'Last day the code works':
    'Dernier jour de validité du code',
  'Leave empty for no expiry. The code stops working at the end of that day (UTC).':
    'Laissez vide pour un code sans expiration. Le code cesse de fonctionner à la fin de ce jour (UTC).',
  'New code':
    'Nouveau code',
  'Make a new code':
    'Créer un nouveau code',
  'Make a code':
    'Créer un code',
  'Turn joining off':
    'Fermer les inscriptions',
  'The current code stops working immediately. Students already in the class stay in.':
    'Le code actuel cesse de fonctionner immédiatement. Les étudiants déjà inscrits restent dans la classe.',
  'Close':
    'Fermer',
  'Join at quantafoundry.com/workspace-q → Join a class':
    'Inscrivez-vous sur quantafoundry.com/workspace-q → Rejoindre une classe',
  'Create a class':
    'Créer une classe',
  'Class name':
    'Nom de la classe',
  'e.g. DSML · MSc 2027 · Group A':
    'par exemple DSML · MSc 2027 · Groupe A',
  'Copy the course from':
    'Copier le cours de',
  'Copied: sessions, tools, materials with their files, and activities (as drafts, to publish when you are ready). Not copied: dates, students, teams and their work.':
    'Copiés : les séances, les outils, les documents avec leurs fichiers, et les activités (en brouillon, à publier quand vous êtes prêt). Non copiés : les dates, les étudiants, les équipes et leur travail.',
  'The class was created, but not everything could be copied.':
    'La classe a été créée, mais tout n’a pas pu être copié.',
  'These files were not copied (file storage not connected, or a copy failed): {files}. Upload them again in the new class.':
    'Ces fichiers n’ont pas été copiés (stockage de fichiers non connecté, ou échec de la copie) : {files}. Déposez-les à nouveau dans la nouvelle classe.',
  'The copy stopped part way: check the materials and activities of the new class.':
    'La copie s’est arrêtée en cours de route : vérifiez les documents et les activités de la nouvelle classe.',
  'Open the new class':
    'Ouvrir la nouvelle classe',
  'Start empty':
    'Partir de zéro',
  'Creating…':
    'Création…',
  'Create class':
    'Créer la classe',
  'Student data':
    'Données des étudiants',
  'On the date you choose, everything students added to this class is deleted: their enrolments, teams, files, answers and discussions, and the class activity log. Your sessions, materials and activities stay, so you can teach the class again. Students see this date and can download their work before it.':
    'À la date que vous choisissez, tout ce que les étudiants ont ajouté à cette classe est supprimé : leurs inscriptions, équipes, fichiers, réponses et discussions, ainsi que le journal d’activité de la classe. Vos séances, supports et activités sont conservés, pour que vous puissiez enseigner à nouveau ce cours. Les étudiants voient cette date et peuvent télécharger leur travail avant.',
  'Student data was deleted on {date}. Joining is closed; set a new pass code to start a new group.':
    'Les données des étudiants ont été supprimées le {date}. Les inscriptions sont fermées ; créez un nouveau code d’accès pour accueillir un nouveau groupe.',
  'No deletion date yet. Please set one: students are told their data is kept until this date.':
    'Pas encore de date de suppression. Merci d’en fixer une : les étudiants sont informés que leurs données sont conservées jusqu’à cette date.',
  'Student data will be deleted on {date} (in {n} days).':
    'Les données des étudiants seront supprimées le {date} (dans {n} jour(s)).',
  'The deletion date has passed; the data is deleted at the next nightly run.':
    'La date de suppression est passée ; les données sont supprimées lors du prochain traitement nocturne.',
  'Delete student data on':
    'Supprimer les données des étudiants le',
  'Save date':
    'Enregistrer la date',
  'Clear':
    'Effacer',
  'Delete student data now…':
    'Supprimer les données des étudiants maintenant…',
  'Deleted: {list}.':
    'Supprimé : {list}.',
  '{n} student':
    '{n} étudiant',
  '{n} students':
    '{n} étudiants',
  '{n} file':
    '{n} fichier',
  '{n} files':
    '{n} fichiers',
  '{n} answer':
    '{n} réponse',
  '{n} answers':
    '{n} réponses',
  '{n} conversation':
    '{n} conversation',
  '{n} conversations':
    '{n} conversations',
  '{n} team':
    '{n} équipe',
  '{n} teams':
    '{n} équipes',
  'This deletes the data of {n} student now and can’t be undone. Type the class name to confirm:':
    'Cela supprime maintenant les données de {n} étudiant, de façon définitive. Saisissez le nom de la classe pour confirmer :',
  'This deletes the data of {n} students now and can’t be undone. Type the class name to confirm:':
    'Cela supprime maintenant les données de {n} étudiants, de façon définitive. Saisissez le nom de la classe pour confirmer :',
  'Delete now':
    'Supprimer maintenant',
  'Class':
    'Classe',
  'Material':
    'Support',
  'Discussion':
    'Discussion',
  'Files':
    'Fichiers',
  'This class isn’t yours':
    'Cette classe n’est pas la vôtre',
  ', which isn’t enrolled in this class. If that’s the wrong account, sign out and sign in again with the right one.':
    ', qui n’est pas inscrit dans cette classe. Si ce n’est pas le bon compte, déconnectez-vous et reconnectez-vous avec le bon.',
  'Class settings':
    'Paramètres de la classe',
  'Instructors only':
    'Réservé aux enseignants',
  'This page is for the instructor of this class. If you are the instructor, sign out and sign in with the account that runs this class.':
    'Cette page est réservée à l’enseignant de cette classe. Si c’est vous, déconnectez-vous et reconnectez-vous avec le compte qui gère cette classe.',
  '1 student':
    '1 étudiant',
  'give students the pass code, then put them in teams.':
    'donnez le code d’accès aux étudiants, puis répartissez-les en équipes.',
  'Class page':
    'Page de la classe',
  'Class files':
    'Fichiers de la classe',
  'about {size}':
    'environ {size}',
  'no files':
    'aucun fichier',
  'Download the class’s work':
    'Télécharger le travail de la classe',
  'ZIP files with one folder per team, or per student for individual activities: their answers, the links they gave (clickable) and the files they handed in, plus a table of who submitted and when.':
    'Des fichiers ZIP avec un dossier par équipe, ou par étudiant pour les activités individuelles : leurs réponses, les liens donnés (cliquables) et les fichiers rendus, ainsi qu’un tableau indiquant qui a rendu et quand.',
  'All activities':
    'Toutes les activités',
  'Everything in Files':
    'Tout le contenu de Fichiers',
  'Each activity also has its own download on its Answers tab. Large downloads can take a few minutes: keep the page open.':
    'Chaque activité a aussi son propre téléchargement dans son onglet Réponses. Un gros téléchargement peut prendre quelques minutes : gardez la page ouverte.',
  'Download before {date}, when the class’s student data is deleted.':
    'Téléchargez avant le {date}, date de suppression des données des étudiants de la classe.',
  '1 not joined yet':
    '1 pas encore inscrit',
  '{n} not joined yet':
    '{n} pas encore inscrits',
  'Students who haven’t joined yet':
    'Étudiants pas encore inscrits',
  'Add students by name to put them in a team and on the live board, even before they join Workspace Q. When one of them joins, link their account here: their attendance, points and lead turns move to it, so they can see them.':
    'Ajoutez des étudiants par leur nom pour les placer dans une équipe et sur le tableau en direct, même avant qu’ils ne rejoignent Workspace Q. Quand l’un d’eux s’inscrit, reliez son compte ici : sa présence, ses points et ses tours de responsable y sont transférés, pour qu’il puisse les consulter.',
  '1 student added.':
    '1 étudiant ajouté.',
  '{n} students added.':
    '{n} étudiants ajoutés.',
  'Already in this class, so not added: {names}. Add an initial to tell two people apart.':
    'Déjà dans la classe, donc non ajoutés : {names}. Ajoutez une initiale pour distinguer deux personnes.',
  'Names, one per line':
    'Noms, un par ligne',
  'One student per line, for example:':
    'Un étudiant par ligne, par exemple :',
  'An email is optional: it only helps suggest the right account later. You can paste a column from a spreadsheet.':
    'L’e-mail est facultatif : il sert seulement à proposer le bon compte plus tard. Vous pouvez coller une colonne d’un tableur.',
  'Team for these students':
    'Équipe de ces étudiants',
  'No team yet':
    'Pas encore d’équipe',
  'Add':
    'Ajouter',
  'No students added by name.':
    'Aucun étudiant ajouté par son nom.',
  'These names appear on the live board like everyone else’s; personal points stay visible to staff only. They are deleted with the class’s other student data.':
    'Ces noms apparaissent sur le tableau en direct comme ceux des autres ; les points personnels restent visibles par l’équipe pédagogique uniquement. Ils sont supprimés avec les autres données étudiantes de la classe.',
  'Email (optional)':
    'E-mail (facultatif)',
  'Probably {name}, who joined: link their account?':
    'Sans doute {name}, qui s’est inscrit : relier son compte ?',
  'Team of {name}':
    'Équipe de {name}',
  'Nobody has joined this class yet.':
    'Personne n’a encore rejoint cette classe.',
  'Link to an account':
    'Relier à un compte',
  'Student who joined':
    'Étudiant inscrit',
  'Choose…':
    'Choisir…',
  'suggested':
    'suggéré',
  'Link “{guest}” to {name} ({email})? Their attendance, points and lead turns move to this account. This can’t be undone.':
    'Relier « {guest} » à {name} ({email}) ? Sa présence, ses points et ses tours de responsable seront transférés sur ce compte. Cette action est définitive.',
  'Linked to {name}. They stay in their team, {team}.':
    'Relié à {name}. Cet étudiant reste dans son équipe, {team}.',
  'Linked to {name}. They joined {team}.':
    'Relié à {name}. Cet étudiant rejoint l’équipe {team}.',
  'Linked to {name}.':
    'Relié à {name}.',
  'Remove “{name}”? Their points stay with their team, without a name.':
    'Retirer « {name} » ? Ses points restent acquis à son équipe, sans nom.',
  'Name of the link':
    'Nom du lien',
  'Open link':
    'Ouvrir le lien',
  'Edit the link':
    'Modifier le lien',
  'Delete this link? Nothing changes on the website itself.':
    'Supprimer ce lien ? Rien ne change sur le site lui-même.',
  'Add a link (GitHub, website, demo…)':
    'Ajouter un lien (GitHub, site web, démo…)',
  'Name (optional)':
    'Nom (facultatif)',
  'Secure https:// addresses only. Opens in a new tab; Workspace Q never visits the site. Shared with the same people as files here (see “Who can see them”).':
    'Adresses sécurisées https:// uniquement. S’ouvre dans un nouvel onglet ; Workspace Q ne consulte jamais le site. Partagé avec les mêmes personnes que les fichiers ici (voir « Qui peut les voir »).',
  'Link added.':
    'Lien ajouté.',
};

// The release manager: store texts, privacy policy, screenshots brief and the How-To note.
import { TOOLCHAIN as T, SOURCES, CHECKED } from './rules.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function privacyPolicy(b, today) {
  const fr = b.lang === 'fr', who = esc(b.company || b.appName), mail = esc(b.email), app = esc(b.appName);
  const sections = fr ? [
    ['Qui est responsable', `${who}${b.address ? `, ${esc(b.address)}` : ''}. Contact : ${mail}.`],
    ['Données dans l’app', 'L’app ne crée pas de compte, ne contient ni publicité ni outil de suivi, et n’envoie rien à un serveur de l’éditeur. Les favoris, la liste personnelle et les fiches saisies dans l’app restent sur votre téléphone ; un export n’a lieu que si vous le demandez, à l’endroit que vous choisissez.'],
    ['Quand vous nous écrivez', `Une demande part de votre propre application e-mail, à votre initiative. Nous utilisons votre message et votre adresse pour vous répondre, puis nous les conservons le temps nécessaire au suivi de la demande. Vous pouvez demander leur accès, leur correction ou leur suppression à ${mail}, et saisir la CNIL.`],
    ['Suppression', 'Désinstaller l’app efface les données qu’elle garde sur le téléphone.'],
  ] : [
    ['Who is responsible', `${who}${b.address ? `, ${esc(b.address)}` : ''}. Contact: ${mail}.`],
    ['Data in the app', 'The app has no account, no advertising and no tracking, and sends nothing to a server of the publisher. Favourites, your personal list and the entries you type in the app stay on your phone; a file is exported only when you ask, to the place you choose.'],
    ['When you write to us', `A request leaves from your own e-mail app, when you decide. We use your message and address to answer you and keep them as long as the request needs. You can ask to see, correct or delete them at ${mail}, and complain to your data protection authority.`],
    ['Deletion', 'Uninstalling the app erases the data it keeps on the phone.'],
  ];
  return `<!doctype html>\n<html lang="${b.lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${fr ? 'Politique de confidentialité' : 'Privacy policy'} · ${app}</title>\n<style>body{font:16px/1.6 system-ui,sans-serif;max-width:640px;margin:auto;padding:24px}</style>\n<h1>${fr ? 'Politique de confidentialité' : 'Privacy policy'}: ${app}</h1>\n<p>${fr ? 'Mise à jour' : 'Updated'}: ${today}</p>\n${sections.map(([h, p]) => `<h2>${h}</h2>\n<p>${p}</p>`).join('\n')}\n</html>\n`;
}

export function listingFiles(b, today) {
  const fr = b.lang === 'fr', f = [];
  const add = (path, data) => f.push({ path, data });
  add('store/privacy-policy.html', privacyPolicy(b, today));
  if (b.platforms.includes('android')) {
    add('store/google-play/title.txt', `${b.appName}\n`);
    add('store/google-play/short-description.txt', `${b.shortDesc}\n`);
    add('store/google-play/full-description.txt', `${b.description}\n`);
    add('store/google-play/forms.md', fr ? `# Réponses préparées (à vérifier avant de déclarer)

- **Sécurité des données** : aucune donnée collectée ni partagée par l’app. Les e-mails partent de l’app e-mail de la personne, à sa demande.
- **Suppression de compte** : sans objet, l’app ne crée pas de compte.
- **Publicité** : non.
- **Accès à l’app** : tout est accessible sans identifiant.
- **Public cible** : adultes, sauf si votre activité vise des enfants (règles supplémentaires).
- **Classification du contenu** : répondez au questionnaire ; l’app n’a ni violence, ni jeu d’argent, ni contenu publié par les utilisateurs.
- **Politique de confidentialité** : ${b.privacyUrl || 'à publier puis coller ici'}
- **E-mail de contact** : ${b.email}
` : `# Prepared answers (check them before you declare)

- **Data safety**: the app collects and shares no data. E-mails leave from the person's own e-mail app, when they choose.
- **Account deletion**: not applicable, the app creates no account.
- **Ads**: no.
- **App access**: everything is open without a login.
- **Target audience**: adults, unless your business is aimed at children (extra rules).
- **Content rating**: answer the questionnaire; the app has no violence, gambling or user-posted content.
- **Privacy policy**: ${b.privacyUrl || 'publish it, then paste the address here'}
- **Contact e-mail**: ${b.email}
`);
  }
  if (b.platforms.includes('ios')) {
    add('store/app-store/name.txt', `${b.appName}\n`);
    add('store/app-store/subtitle.txt', `${b.subtitle || b.sector.slice(0, 30)}\n`);
    add('store/app-store/keywords.txt', `${b.keywords}\n`);
    add('store/app-store/description.txt', `${b.description}\n`);
    add('store/app-store/forms.md', fr ? `# Réponses préparées (à vérifier avant de déclarer)

- **Confidentialité de l’app** : « Données non collectées ».
- **Suivi (ATT)** : aucun.
- **Chiffrement** : aucun chiffrement propre (ITSAppUsesNonExemptEncryption = NO, déjà réglé).
- **Classification par âge** : aucun contenu sensible, sauf selon votre activité.
- **URL d’assistance** : ${b.supportUrl || 'à créer'}
- **URL de politique de confidentialité** : ${b.privacyUrl || 'à publier'}

## Note pour App Review

Application de ${b.company || b.appName} (${b.sector}). Aucun compte n’est nécessaire. Fonctions : catalogue avec recherche et favoris, demande préparée par e-mail, liste personnelle hors ligne. Contact : ${b.email}${b.phone ? `, ${b.phone}` : ''}.
` : `# Prepared answers (check them before you declare)

- **App Privacy**: "Data Not Collected".
- **Tracking (ATT)**: none.
- **Encryption**: no own encryption (ITSAppUsesNonExemptEncryption = NO, already set).
- **Age rating**: no sensitive content, unless your business brings some.
- **Support URL**: ${b.supportUrl || 'to create'}
- **Privacy policy URL**: ${b.privacyUrl || 'to publish'}

## Note for App Review

App of ${b.company || b.appName} (${b.sector}). No account needed. Features: catalogue with search and favourites, request prepared as an e-mail, offline personal list. Contact: ${b.email}${b.phone ? `, ${b.phone}` : ''}.
`);
  }
  return f;
}

export function howTo(b, checks, today) {
  const fr = b.lang === 'fr', android = b.platforms.includes('android'), ios = b.platforms.includes('ios');
  const open = (levels) => checks.filter((c) => levels.includes(c.level));
  const lines = (list) => (list.length ? list.map((c) => `- [ ] ${c.text}${c.source ? `\n      ${c.source}` : ''}`).join('\n') : fr ? '- Rien.' : '- Nothing.');
  const n = (() => { let i = 0; return () => ++i; })();
  const out = [`# ${fr ? 'À LIRE : terminer et publier' : 'READ ME: finish and publish'} · ${b.appName}`, '',
    fr ? `Préparé par Xp3rt_Dev le ${today}. Règles relevées sur les pages officielles le ${CHECKED}.` : `Prepared by Xp3rt_Dev on ${today}. Rules read on the official pages on ${CHECKED}.`, '',
    `## ${n()}. ${fr ? 'À corriger avant l’envoi' : 'Fix before submitting'}`, '', lines(open(['hold'])), '',
    `## ${n()}. ${fr ? 'Risques en revue' : 'Review risks'}`, '', lines(open(['warn'])), '',
    `## ${n()}. ${fr ? 'Publier la politique de confidentialité' : 'Publish the privacy policy'}`, '',
    fr ? 'Relisez `store/privacy-policy.html`, mettez-la en ligne (votre site, GitHub Pages…), puis remettez son adresse https dans Xp3rt_Dev et générez à nouveau : l’app l’affichera.' : 'Read `store/privacy-policy.html`, put it online (your site, GitHub Pages…), then enter its https address in Xp3rt_Dev and generate again: the app will link to it.', ''];
  if (android) out.push(`## ${n()}. Android · Google Play`, '', ...(fr ? [
    `1. Installez Android Studio (il apporte le JDK et le SDK ${T.compileSdk}.${T.compileMinor}). Ouvrez le dossier \`android/\`, lancez l’app sur un téléphone ou un émulateur.`,
    '2. Testez chaque écran, la rotation et le texte agrandi.' + (b.screens.length ? ' Vos fiches restent sur le téléphone : « Exporter CSV » en fait une copie, « Importer CSV » la restaure.' : ''),
    '3. Créez votre clé d’envoi (commande dans `android/keystore.properties.example`), copiez le fichier en `keystore.properties`. **Sauvegardez la clé et ses mots de passe.**',
    '4. Lancez `test-and-build.sh` (ou `.bat`) : tests, analyse, puis `app-release.aab`.',
    '5. Play Console : créez l’app, activez Play App Signing, collez les textes de `store/google-play/`, ajoutez `store/graphics/play-icon-512.png`, `feature-graphic-1024x500.png` et vos captures.',
    b.account === 'personal' ? '6. Test fermé : 12 testeurs inscrits 14 jours d’affilée, puis « Demander la production ».' : '6. Test interne ou fermé, puis mise en production.',
    '7. Pour chaque mise à jour : augmentez le numéro de version (`versionCode`).',
  ] : [
    `1. Install Android Studio (it brings the JDK and SDK ${T.compileSdk}.${T.compileMinor}). Open the \`android/\` folder and run the app on a phone or emulator.`,
    '2. Try every screen, rotation and large text.' + (b.screens.length ? ' Your entries stay on the phone: “Export CSV” makes a copy, “Import CSV” restores it.' : ''),
    '3. Create your upload key (command in `android/keystore.properties.example`) and copy that file to `keystore.properties`. **Back up the key and passwords.**',
    '4. Run `test-and-build.sh` (or `.bat`): tests, lint, then `app-release.aab`.',
    '5. Play Console: create the app, turn on Play App Signing, paste the texts from `store/google-play/`, add `store/graphics/play-icon-512.png`, `feature-graphic-1024x500.png` and your screenshots.',
    b.account === 'personal' ? '6. Closed test: 12 testers opted in for 14 days in a row, then "Apply for production".' : '6. Internal or closed test, then production.',
    '7. For every update: raise the version code (`versionCode`).',
  ]), '');
  if (ios) out.push(`## ${n()}. iOS · App Store`, '', ...(fr ? [
    `1. Il faut un Mac avec Xcode ${T.xcode} ou plus (${T.xcodeFrom2027} à partir d’avril 2027). Ouvrez \`ios/StoreApp.xcodeproj\`. Sans Mac : le workflow GitHub joint compile et teste l’app, sans pouvoir la signer.`,
    '2. Choisissez votre équipe dans Signing & Capabilities, lancez sur votre iPhone, testez chaque écran.',
    '3. `./test.sh` lance les tests ; `TEAM=VOTRE_ID ./archive.sh` produit le fichier à envoyer.',
    '4. App Store Connect : créez l’app avec le même identifiant, envoyez la version, testez-la avec TestFlight.',
    '5. Collez les textes de `store/app-store/`, ajoutez vos captures, répondez avec `forms.md`, puis soumettez.',
  ] : [
    `1. You need a Mac with Xcode ${T.xcode} or later (${T.xcodeFrom2027} from April 2027). Open \`ios/StoreApp.xcodeproj\`. No Mac: the GitHub workflow included builds and tests the app, but cannot sign it.`,
    '2. Pick your team under Signing & Capabilities, run it on your iPhone and try every screen.',
    '3. `./test.sh` runs the tests; `TEAM=YOUR_ID ./archive.sh` makes the file to upload.',
    '4. App Store Connect: create the app with the same bundle ID, upload the build and try it in TestFlight.',
    '5. Paste the texts from `store/app-store/`, add your screenshots, answer with `forms.md`, then submit.',
  ]), '');
  out.push(`## ${n()}. ${fr ? 'Ce que vous seul pouvez faire' : 'What only you can do'}`, '', lines(open(['todo'])), '',
    fr ? 'La décision de publier appartient à Google et à Apple : ce dossier prépare la demande, il ne garantit pas son acceptation.' : 'Google and Apple decide what gets published: this pack prepares the submission, it cannot promise approval.', '',
    `${fr ? 'Pages officielles' : 'Official pages'}:`, ...Object.values(SOURCES).map((u) => `- ${u}`), '');
  return out.join('\n');
}

export function ciWorkflow(b) {
  const jobs = [];
  if (b.platforms.includes('android')) jobs.push(`  android:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-java@v5
        with: { distribution: temurin, java-version: '${T.jdk}' }
      - run: ./test-and-build.sh
        working-directory: android
      - uses: actions/upload-artifact@v4
        with: { name: android-bundle, path: android/app/build/outputs/bundle/release/*.aab }`);
  if (b.platforms.includes('ios')) jobs.push(`  ios:
    runs-on: macos-26
    steps:
      - uses: actions/checkout@v5
      - run: ./test.sh
        working-directory: ios`);
  return `name: test and build\non: [push, workflow_dispatch]\npermissions:\n  contents: read\njobs:\n${jobs.join('\n')}\n`;
}

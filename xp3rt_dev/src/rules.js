import { screenErrors } from './records.js';
import { customErrors } from './custom.js';

// Store rules Xp3rt_Dev checks. Read on the official pages on the date below; stores change them often.
export const CHECKED = '2026-12-30';
export const TOOLCHAIN = { agp: '9.5.0', gradle: '9.6.0', kotlin: '2.4.21', composeBom: '2026.12.00', activity: '1.13.1', compileSdk: 37, compileMinor: 1, targetSdk: 36, minSdk: 26, jdk: 17, iosTarget: '16.0', xcode: 26, xcodeFrom2027: 27 };
export const SOURCES = {
  target: 'https://support.google.com/googleplay/android-developer/answer/11926878',
  testing: 'https://support.google.com/googleplay/android-developer/answer/14151465',
  account: 'https://support.google.com/googleplay/android-developer/answer/6112435',
  bundle: 'https://support.google.com/googleplay/android-developer/answer/113469',
  pages: 'https://developer.android.com/guide/practices/page-sizes',
  verification: 'https://developer.android.com/developer-verification',
  dataSafety: 'https://support.google.com/googleplay/android-developer/answer/10787469',
  userData: 'https://support.google.com/googleplay/android-developer/answer/10144311',
  assets: 'https://support.google.com/googleplay/android-developer/answer/9866151',
  upcoming: 'https://developer.apple.com/news/upcoming-requirements/',
  submitting: 'https://developer.apple.com/app-store/submitting/',
  review: 'https://developer.apple.com/app-store/review/guidelines/',
  shots: 'https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications',
  enroll: 'https://developer.apple.com/support/enrollment/',
};

const JAVA_WORDS = new Set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null fun val var object typealias when in is as'.split(' '));
export const validBundleId = (id) => /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/.test(id) && id.length <= 100 && !id.split('.').some((p) => JAVA_WORDS.has(p));
const isUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname.includes('.') && !/(^|\.)example\.(com|org|net)$/.test(x.hostname); } catch { return false; } };
const utf8 = (s) => new TextEncoder().encode(s).length;

// level: stop = nothing is generated · hold = fix before submitting · warn = review risk · todo = only you can do it · ok
export function preflight(b, today = new Date().toISOString().slice(0, 10)) {
  const out = [];
  const add = (level, store, id, en, fr, src) => out.push({ level, store, id, text: b.lang === 'fr' ? fr : en, source: SOURCES[src] || null });
  const test = (ok, level, store, id, en, fr, src) => add(ok ? 'ok' : level, store, id, en, fr, src);
  const android = b.platforms.includes('android'), ios = b.platforms.includes('ios');
  const screens = b.screens || [], custom = b.custom || [];
  screenErrors(screens).forEach(([en, fr]) => add('stop', 'both', 'screens', en, fr));
  customErrors(custom).forEach(([en, fr]) => add('stop', 'android', 'own-code', en, fr));
  if (ios && (screens.length || custom.length)) add('warn', 'ios', 'android-only', 'Your own screens and code are built into the Android app only: the iOS app does not have them, so do not describe them in its listing', 'Vos écrans et votre code sont construits dans l’app Android seulement : l’app iOS ne les a pas, ne les décrivez pas dans sa fiche');
  if (custom.length) add('todo', 'android', 'own-code-review', 'Your own code is in the app: read it, test every path of it on a phone, and answer the store forms for what it really does', 'Votre code est dans l’app : relisez-le, testez tous ses chemins sur un téléphone et répondez aux formulaires selon ce qu’il fait réellement', 'dataSafety');
  const all = [b.appName, b.shortDesc, b.subtitle, b.description, b.sector, b.goal, ...b.services.flatMap((s) => [s.title, s.detail]), ...b.faq.flatMap((f) => [f.q, f.a]), ...screens.flatMap((s) => [s.title, ...s.fields.map((f) => f.name)])].join(' \n ');

  test(b.appName.length >= 2 && b.appName.length <= 30, 'stop', 'both', 'name', 'App name: 2 to 30 characters', 'Nom de l’app : 2 à 30 caractères', 'review');
  test(validBundleId(b.bundleId) && !b.bundleId.startsWith('com.example'), 'stop', 'both', 'bundle-id', 'App ID in your own domain, lowercase letters and digits (fr.mybusiness.app)', 'Identifiant sur votre domaine, minuscules et chiffres (fr.monentreprise.app)', 'bundle');
  test(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email), 'stop', 'both', 'email', 'A contact e-mail you read', 'Un e-mail de contact que vous lisez', 'review');
  test(isUrl(b.privacyUrl), 'hold', 'both', 'privacy-url', 'Public https address of your privacy policy (publish store/privacy-policy.html)', 'Adresse https publique de votre politique de confidentialité (publiez store/privacy-policy.html)', ios ? 'review' : 'userData');
  if (ios) test(isUrl(b.supportUrl), 'hold', 'ios', 'support-url', 'Public https support page with a way to reach you (guideline 1.5)', 'Page d’assistance https publique avec un moyen de vous joindre (règle 1.5)', 'review');
  test(!/lorem ipsum|\bTODO\b|\bTBD\b|your (company|text|business) here|votre texte ici/i.test(all), 'hold', 'both', 'placeholder', 'No placeholder or temporary text (guideline 2.1)', 'Aucun texte provisoire ou de remplissage (règle 2.1)', 'review');
  test(b.description.length >= 80 && b.description.length <= 4000, 'hold', 'both', 'description', 'Description: 80 to 4000 characters, matching what the app really does (2.3)', 'Description : 80 à 4000 caractères, fidèle à l’app (2.3)', 'review');
  if (android) test(b.shortDesc.length > 0 && b.shortDesc.length <= 80, 'hold', 'android', 'short-desc', 'Google Play short description: 1 to 80 characters', 'Description courte Google Play : 1 à 80 caractères', 'assets');
  if (ios) {
    test((b.subtitle || '').length <= 30, 'hold', 'ios', 'subtitle', 'App Store subtitle: 30 characters at most', 'Sous-titre App Store : 30 caractères maximum', 'submitting');
    test(utf8(b.keywords) <= 100, 'hold', 'ios', 'keywords', 'App Store keywords: 100 bytes at most', 'Mots-clés App Store : 100 octets maximum', 'submitting');
    test(!/\b(android|google play)\b/i.test(all), 'warn', 'ios', 'other-platform', 'Do not mention other platforms in an App Store app or listing', 'Ne citez pas d’autres plateformes dans l’app ou la fiche App Store', 'review');
  }
  const useful = (b.modules.includes('catalogue') && b.services.length >= 3 ? 1 : 0) + ['request', 'planner'].filter((m) => b.modules.includes(m)).length + (android ? Math.min(2, screens.length) : 0);
  test(useful >= 2, 'warn', 'both', 'minimum-function', 'Enough real features to be more than a brochure (guideline 4.2): at least two of catalogue with 3+ entries, request, planner, your own screens', 'Assez de vraies fonctions pour dépasser la plaquette (règle 4.2) : au moins deux parmi catalogue de 3+ fiches, demande, liste, vos écrans', 'review');
  test(!/\b(subscri|unlock|premium|abonnement|débloqu)/i.test(all), 'warn', 'both', 'payments', 'Selling digital content or unlocking features needs in-app purchase (3.1.1); this generator adds none', 'Vendre du contenu numérique ou débloquer des fonctions impose l’achat intégré (3.1.1) ; ce générateur n’en ajoute aucun', 'review');
  test(!/\b(casino|betting|paris sportifs|crypto|loan|crédit|prêt|medical|médical|diagnosis of|health|santé|children|enfants|kids|dating|rencontre|vpn|cbd|alcool|alcohol|tobacco|tabac)\b/i.test(all), 'warn', 'both', 'regulated', 'Your sector may have extra store rules (health, money, children, gambling, age-restricted): read them before submitting', 'Votre secteur peut avoir des règles en plus (santé, argent, enfants, jeux, âge) : lisez-les avant l’envoi', 'review');

  if (android) {
    add('ok', 'android', 'target-api', 'Targets Android 16 (API 36), required since 31 August 2026', 'Cible Android 16 (API 36), exigé depuis le 31 août 2026', 'target');
    add('ok', 'android', 'aab', 'Release build is an Android App Bundle (.aab)', 'La version finale est un Android App Bundle (.aab)', 'bundle');
    add('ok', 'android', '16kb', 'No native code of its own, and the AndroidX libraries suit 16 KB memory pages (rule from 1 February 2027)', 'Pas de code natif propre, et les bibliothèques AndroidX conviennent aux pages de 16 Ko (règle du 1er février 2027)', 'pages');
    add('todo', 'android', 'play-account', 'Open a Play Console account (US$25 once, age 18+) and verify your identity', 'Ouvrez un compte Play Console (25 US$ une fois, 18 ans+) et vérifiez votre identité', 'account');
    add('todo', 'android', 'verification', 'Check the app shows as registered (Android developer verification)', 'Vérifiez que l’app apparaît enregistrée (vérification des développeurs Android)', 'verification');
    if (b.account === 'personal') add('todo', 'android', 'closed-test', 'Personal account created after 13 November 2023: closed test with 12+ testers opted in for 14 days in a row, then apply for production', 'Compte personnel créé après le 13 novembre 2023 : test fermé avec 12 testeurs ou plus pendant 14 jours d’affilée, puis demande de mise en production', 'testing');
    add('todo', 'android', 'data-safety', 'Fill in Data safety, content rating, target audience and ads forms (answers prepared in store/google-play)', 'Remplissez Sécurité des données, classification, public cible et publicité (réponses préparées dans store/google-play)', 'dataSafety');
    add('todo', 'android', 'play-shots', 'Capture 2 to 8 phone screenshots from your app (320–3840 px, longest side at most 2.3× the shortest)', 'Faites 2 à 8 captures d’écran téléphone (320–3840 px, grand côté ≤ 2,3× le petit)', 'assets');
  }
  if (ios) {
    add('ok', 'ios', 'privacy-manifest', 'Privacy manifest included (UserDefaults, reason CA92.1)', 'Manifeste de confidentialité inclus (UserDefaults, motif CA92.1)', 'upcoming');
    add('ok', 'ios', 'ios-target', `Targets iOS ${TOOLCHAIN.iosTarget}+ (today’s floor is 13, April 2027 asks for 15)`, `Cible iOS ${TOOLCHAIN.iosTarget}+ (plancher actuel 13, 15 à partir d’avril 2027)`, 'submitting');
    if (today >= '2027-04-01') add('warn', 'ios', 'sdk-2027', 'Since April 2027 uploads must be built with Xcode 27 and the iOS 27 SDK', 'Depuis avril 2027, les envois doivent être compilés avec Xcode 27 et le SDK iOS 27', 'submitting');
    else add('todo', 'ios', 'sdk', 'Build with Xcode 26 or later (iOS 26 SDK). From April 2027: Xcode 27', 'Compilez avec Xcode 26 ou plus (SDK iOS 26). À partir d’avril 2027 : Xcode 27', 'submitting');
    add('todo', 'ios', 'apple-account', b.account === 'organization' ? 'Join the Apple Developer Program (US$99 a year); organisations need a D-U-N-S number' : 'Join the Apple Developer Program (US$99 a year); your legal name is shown as the seller', b.account === 'organization' ? 'Adhérez à l’Apple Developer Program (99 US$ par an) ; une organisation doit avoir un numéro D-U-N-S' : 'Adhérez à l’Apple Developer Program (99 US$ par an) ; votre nom légal apparaît comme vendeur', 'enroll');
    add('todo', 'ios', 'dsa', 'Declare your EU trader status (Digital Services Act)', 'Déclarez votre statut de professionnel dans l’UE (Digital Services Act)', 'upcoming');
    add('todo', 'ios', 'apple-forms', 'Answer App Privacy and the age rating questions (answers prepared in store/app-store)', 'Répondez à Confidentialité de l’app et à la classification par âge (réponses préparées dans store/app-store)', 'upcoming');
    add('todo', 'ios', 'apple-shots', 'Capture at least one iPhone screenshot at 1179×2556 or 1206×2622', 'Faites au moins une capture iPhone en 1179×2556 ou 1206×2622', 'shots');
  }
  const age = (Date.parse(today) - Date.parse(CHECKED)) / 864e5;
  if (age > 90) add('warn', 'both', 'rules-age', `These rules were read on ${CHECKED}: check the official pages again`, `Règles relevées le ${CHECKED} : revérifiez les pages officielles`);
  return out;
}

export const count = (checks) => checks.reduce((n, c) => ((n[c.level] = (n[c.level] || 0) + 1), n), { stop: 0, hold: 0, warn: 0, todo: 0, ok: 0 });

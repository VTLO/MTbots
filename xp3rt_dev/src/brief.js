// The project brief: what the user tells Xp3rt_Dev about their business and app.
import { normalizeScreens } from './records.js';
import { normalizeCustom } from './custom.js';
export const MODULES = {
  catalogue: ['Services or products with search and favourites', 'Services ou produits avec recherche et favoris'],
  request: ['Request builder that opens a ready e-mail', 'Demande guidée qui prépare un e-mail'],
  planner: ['Personal checklist and notes kept on the phone', 'Liste et notes personnelles gardées sur le téléphone'],
  faq: ['Questions and answers', 'Questions et réponses'],
};

export const EXAMPLE = {
  lang: 'en', appName: 'Atelier Rivet', bundleId: 'fr.atelierrivet.app', company: 'Atelier Rivet', account: 'personal',
  sector: 'Bike repair workshop', goal: 'Let customers see services and prices, prepare a repair request and follow a maintenance checklist',
  email: 'contact@atelier-rivet.fr', phone: '+33 4 00 00 00 00', address: '12 rue des Lilas, 38000 Grenoble', website: '',
  privacyUrl: '', supportUrl: '', color: '#1f4b99', version: '1.0.0', build: 1,
  shortDesc: 'Repair services, prices and requests from your local bike workshop',
  description: 'Atelier Rivet puts the workshop in your pocket. Browse repair services and prices, keep your favourites, prepare a repair request in a few taps and keep a maintenance checklist for your bike. No account needed.',
  keywords: 'bike,repair,workshop,maintenance,cycle,grenoble',
  platforms: ['android', 'ios'],
  modules: ['catalogue', 'request', 'planner', 'faq'],
  services: [
    { title: 'Full service', detail: 'Brakes, gears, wheels and safety check', price: '69 €' },
    { title: 'Puncture repair', detail: 'Inner tube replaced while you wait', price: '12 €' },
    { title: 'E-bike diagnosis', detail: 'Battery, motor and wiring report', price: '35 €' },
  ],
  faq: [{ q: 'Do I need an appointment?', a: 'No for punctures. Send a request for a full service.' }],
  tasks: ['Check tyre pressure', 'Oil the chain', 'Test both brakes'],
  screens: [{ title: 'Repairs', fields: [{ name: 'Customer', type: 'TEXT', required: true }, { name: 'Day', type: 'DATE', required: true }, { name: 'Hours', type: 'NUMBER' }, { name: 'Rate', type: 'MONEY' }, { name: 'Total', type: 'CALC', formula: 'Hours * Rate' }, { name: 'Paid', type: 'YESNO' }] }],
};

const str = (v, max = 4000) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max);
const list = (v) => (Array.isArray(v) ? v : []);

export function normalize(raw = {}) {
  const b = {};
  for (const k of ['appName', 'bundleId', 'company', 'sector', 'goal', 'email', 'phone', 'address', 'website', 'privacyUrl', 'supportUrl', 'shortDesc', 'subtitle', 'keywords']) b[k] = str(raw[k], 300).replace(/\s*\n\s*/g, ' ');
  b.description = str(raw.description, 6000);
  b.lang = raw.lang === 'fr' ? 'fr' : 'en';
  b.account = raw.account === 'organization' ? 'organization' : 'personal';
  b.color = /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : '#1f4b99';
  b.version = /^\d+(\.\d+){0,2}$/.test(raw.version) ? raw.version : '1.0.0';
  b.build = Math.max(1, Math.floor(+raw.build || 1));
  b.platforms = ['android', 'ios'].filter((p) => (raw.platforms || ['android', 'ios']).includes(p));
  if (!b.platforms.length) b.platforms = ['android', 'ios'];
  b.modules = Object.keys(MODULES).filter((m) => (raw.modules || Object.keys(MODULES)).includes(m));
  b.services = list(raw.services).map((s) => ({ title: str(s.title, 80), detail: str(s.detail, 300), price: str(s.price, 30) })).filter((s) => s.title).slice(0, 100);
  b.faq = list(raw.faq).map((s) => ({ q: str(s.q, 200), a: str(s.a, 800) })).filter((s) => s.q && s.a).slice(0, 50);
  b.tasks = list(raw.tasks).map((t) => str(t, 120)).filter(Boolean).slice(0, 50);
  b.screens = normalizeScreens(raw.screens);
  b.custom = normalizeCustom(raw.custom);
  return b;
}

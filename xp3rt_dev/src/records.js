// The user's own screens: a short text description becomes a typed data model.
export const SCREEN_LIMITS = { screens: 6, fields: 12, choices: 12, name: 30 };
const TYPES = {
  text: 'TEXT', texte: 'TEXT', long: 'LONG', 'long text': 'LONG', 'texte long': 'LONG', number: 'NUMBER', nombre: 'NUMBER',
  money: 'MONEY', price: 'MONEY', prix: 'MONEY', montant: 'MONEY', date: 'DATE', yesno: 'YESNO', 'yes/no': 'YESNO', 'oui/non': 'YESNO',
  phone: 'PHONE', 'téléphone': 'PHONE', telephone: 'PHONE', email: 'EMAIL', 'e-mail': 'EMAIL',
};
const clean = (s) => String(s ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim();

// "# Title" then one field per line: "Name*: type" · "Name: choice(a, b)" · "Name: = Qty * Price"
export function parseScreens(text) {
  const out = [];
  for (const line of String(text || '').split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith('#')) { out.push({ title: line.replace(/^#+/, '').trim(), fields: [] }); continue; }
    if (!out.length) out.push({ title: '', fields: [] });
    const at = line.indexOf(':');
    let name = (at < 0 ? line : line.slice(0, at)).trim();
    const spec = at < 0 ? '' : line.slice(at + 1).trim();
    const required = name.endsWith('*');
    if (required) name = name.slice(0, -1).trim();
    const choice = /^(?:choice|choix)\s*\((.*)\)$/i.exec(spec);
    if (spec.startsWith('=')) out.at(-1).fields.push({ name, type: 'CALC', formula: spec.slice(1).trim() });
    else if (choice) out.at(-1).fields.push({ name, type: 'CHOICE', required, choices: choice[1].split(',').map((c) => c.trim()).filter(Boolean) });
    else out.at(-1).fields.push({ name, type: spec ? TYPES[spec.toLowerCase()] || `?${spec}` : 'TEXT', required });
  }
  return out;
}

export function normalizeScreens(raw) {
  const list = typeof raw === 'string' ? parseScreens(raw) : Array.isArray(raw) ? raw : [];
  return list.slice(0, 20).map((s) => ({
    title: clean(s?.title).slice(0, 80),
    fields: (Array.isArray(s?.fields) ? s.fields : []).slice(0, 40).map((f) => {
      const type = String(f?.type || 'TEXT'), x = { name: clean(f?.name).slice(0, 80), type, required: !!f?.required };
      if (type === 'CHOICE') x.choices = [...new Set((f.choices || []).map(clean).filter(Boolean))];
      if (type === 'CALC') x.formula = clean(f.formula).slice(0, 200);
      return x;
    }),
  }));
}

const KINDS = ['TEXT', 'LONG', 'NUMBER', 'MONEY', 'DATE', 'YESNO', 'CHOICE', 'PHONE', 'EMAIL', 'CALC'];
export const toScreenText = (screens) => (screens || []).map((s) => [`# ${s.title}`, ...s.fields.map((f) => {
  const star = f.required ? '*' : '';
  if (f.type === 'CALC') return `${f.name}: = ${f.formula}`;
  if (f.type === 'CHOICE') return `${f.name}${star}: choice(${f.choices.join(', ')})`;
  return `${f.name}${star}: ${f.type.startsWith('?') ? f.type.slice(1) : f.type.toLowerCase()}`;
})].join('\n')).join('\n\n');

// Formula to reverse Polish notation. It may only use numeric fields written above it.
export function compile(formula, fields, self) {
  const usable = fields.slice(0, self).map((f, i) => ({ name: f.name.toLowerCase(), i, ok: ['NUMBER', 'MONEY', 'CALC'].includes(f.type) }))
    .filter((f) => f.ok && f.name).sort((a, b) => b.name.length - a.name.length);
  const out = [], ops = [], rank = { '+': 1, '-': 1, '*': 2, '/': 2, neg: 3 };
  let rest = formula.trim(), value = true; // value: a number, field or "(" is expected next
  while (rest) {
    const num = /^\d+([.,]\d+)?/.exec(rest);
    const field = usable.find((f) => rest.toLowerCase().startsWith(f.name) && !/[\p{L}\p{N}]/u.test(rest[f.name.length] || ''));
    const c = rest[0];
    let used = 1;
    if (value && field) { out.push(`f${field.i}`); used = field.name.length; value = false; }
    else if (value && num) { out.push(`n${num[0].replace(',', '.')}`); used = num[0].length; value = false; }
    else if (value && c === '(') ops.push(c);
    else if (value && c === '-') ops.push('neg');
    else if (!value && '+-*/'.includes(c)) {
      while (ops.length && ops.at(-1) !== '(' && rank[ops.at(-1)] >= rank[c]) out.push(ops.pop());
      ops.push(c); value = true;
    } else if (!value && c === ')') {
      while (ops.length && ops.at(-1) !== '(') out.push(ops.pop());
      if (!ops.pop()) return null;
    } else return null;
    rest = rest.slice(used).trim();
  }
  if (value || ops.includes('(')) return null;
  return out.concat(ops.reverse());
}

export function screenErrors(screens) {
  const out = [], L = SCREEN_LIMITS, add = (en, fr) => out.push([en, fr]);
  const repeated = (list) => list.map((x) => x.toLowerCase()).find((x, i, all) => all.indexOf(x) !== i);
  if (screens.length > L.screens) add(`${L.screens} screens at most`, `${L.screens} écrans au maximum`);
  if (repeated(screens.map((s) => s.title))) add('Two screens have the same title', 'Deux écrans portent le même titre');
  for (const s of screens) {
    const t = s.title || '?';
    if (!s.title || s.title.length > L.name) add(`Screen "${t}": title of 1 to ${L.name} characters, on a line starting with #`, `Écran « ${t} » : titre de 1 à ${L.name} caractères, sur une ligne commençant par #`);
    if (!s.fields.length || s.fields.length > L.fields) add(`Screen "${t}": 1 to ${L.fields} fields`, `Écran « ${t} » : 1 à ${L.fields} champs`);
    else if (s.fields.every((f) => f.type === 'CALC')) add(`Screen "${t}": at least one field to type in`, `Écran « ${t} » : au moins un champ à saisir`);
    if (repeated(s.fields.map((f) => f.name))) add(`Screen "${t}": two fields have the same name`, `Écran « ${t} » : deux champs portent le même nom`);
    s.fields.forEach((f, i) => {
      const n = `${t} · ${f.name || '?'}`;
      if (!f.name || f.name.length > L.name) add(`${n}: field name of 1 to ${L.name} characters`, `${n} : nom de champ de 1 à ${L.name} caractères`);
      if (!KINDS.includes(f.type)) add(`${n}: unknown type "${f.type.slice(1)}" (text, long, number, money, date, yesno, choice(a, b), phone, email, = formula)`, `${n} : type inconnu « ${f.type.slice(1)} » (texte, long, nombre, prix, date, oui/non, choix(a, b), téléphone, email, = formule)`);
      if (f.type === 'CHOICE' && (f.choices.length < 2 || f.choices.length > L.choices || f.choices.some((c) => c.length > L.name))) add(`${n}: 2 to ${L.choices} choices of ${L.name} characters at most`, `${n} : 2 à ${L.choices} choix de ${L.name} caractères maximum`);
      if (f.type === 'CALC' && !compile(f.formula, s.fields, i)) add(`${n}: formula may use numbers, + - * / ( ) and number fields written above it`, `${n} : la formule accepte nombres, + - * / ( ) et les champs chiffrés écrits au-dessus`);
    });
  }
  return out;
}

export const STARTERS = [
  ['Bookings', 'Réservations', '# Bookings\nClient*: text\nPhone: phone\nDay*: date\nService: choice(Cut, Colour, Care)\nPrice: money\nPaid: yesno', '# Rendez-vous\nClient*: texte\nTéléphone: téléphone\nJour*: date\nPrestation: choix(Coupe, Couleur, Soin)\nPrix: prix\nPayé: oui/non'],
  ['Stock', 'Stock', '# Stock\nItem*: text\nCategory: choice(Product, Supply, Tool)\nQuantity*: number\nUnit price: money\nValue: = Quantity * Unit price\nReorder: yesno', '# Stock\nArticle*: texte\nCatégorie: choix(Produit, Fourniture, Outil)\nQuantité*: nombre\nPrix unitaire: prix\nValeur: = Quantité * Prix unitaire\nÀ commander: oui/non'],
  ['Quotes and jobs', 'Devis et chantiers', '# Quotes\nClient*: text\nJob: long\nDay: date\nHours: number\nHourly rate: money\nParts: money\nTotal: = Hours * Hourly rate + Parts\nStatus: choice(Draft, Sent, Accepted, Paid)', '# Devis\nClient*: texte\nTravaux: long\nJour: date\nHeures: nombre\nTaux horaire: prix\nPièces: prix\nTotal: = Heures * Taux horaire + Pièces\nÉtat: choix(Brouillon, Envoyé, Accepté, Payé)'],
  ['Expenses', 'Dépenses', '# Expenses\nWhat*: text\nDay*: date\nAmount*: money\nKind: choice(Fuel, Supplies, Meals, Other)\nReceipt kept: yesno', '# Dépenses\nObjet*: texte\nJour*: date\nMontant*: prix\nNature: choix(Carburant, Fournitures, Repas, Autre)\nJustificatif: oui/non'],
  ['Training log', 'Suivi d’entraînement', '# Sessions\nDay*: date\nActivity*: text\nMinutes: number\nDistance km: number\nPace: = Minutes / Distance km\nNotes: long', '# Séances\nJour*: date\nActivité*: texte\nMinutes: nombre\nDistance km: nombre\nAllure: = Minutes / Distance km\nNotes: long'],
];

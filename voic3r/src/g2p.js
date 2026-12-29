/* Voic3r — text to phonemes, French (rules) and English (CMU dictionary + rules). © VTLO · MIT. */
(function (root) {
'use strict';
const V = root.Voic3r = root.Voic3r || {};

/* ------------------------------------------------------------------ numbers */
const FR_U = ['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize','dix-sept','dix-huit','dix-neuf'];
const FR_T = ['', '', 'vingt','trente','quarante','cinquante','soixante','soixante','quatre-vingt','quatre-vingt'];
const EN_U = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const EN_T = ['', '', 'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function frNum(n) {
  if (n < 20) return FR_U[n];
  if (n < 100) { const t = Math.floor(n / 10); let u = n % 10; if (t === 7 || t === 9) u += 10; if (!u) return FR_T[t] + (t === 8 ? 's' : ''); return FR_T[t] + ((u === 1 || u === 11) && t < 8 ? ' et ' : ' ') + FR_U[u]; }
  if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return (h > 1 ? FR_U[h] + ' ' : '') + 'cent' + (r ? ' ' + frNum(r) : h > 1 ? 's' : ''); }
  if (n < 1e6) { const k = Math.floor(n / 1000), r = n % 1000; return (k > 1 ? frNum(k) + ' ' : '') + 'mille' + (r ? ' ' + frNum(r) : ''); }
  const m = Math.floor(n / 1e6), r = n % 1e6; return frNum(m) + ' million' + (m > 1 ? 's' : '') + (r ? ' ' + frNum(r) : '');
}
function enNum(n) {
  if (n < 20) return EN_U[n];
  if (n < 100) return EN_T[Math.floor(n / 10)] + (n % 10 ? ' ' + EN_U[n % 10] : '');
  if (n < 1000) return EN_U[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + enNum(n % 100) : '');
  if (n < 1e6) return enNum(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + enNum(n % 1000) : '');
  return enNum(Math.floor(n / 1e6)) + ' million' + (n % 1e6 ? ' ' + enNum(n % 1e6) : '');
}
const num = (s, lang) => {
  const [a, b] = s.split(/[.,]/), say = lang === 'fr' ? frNum : enNum;
  const whole = a.length > 9 || (a.length > 1 && a[0] === '0') ? [...a].map(d => say(+d)).join(' ') : say(+a);
  return b == null ? whole : whole + (lang === 'fr' ? ' virgule ' : ' point ') + [...b].map(d => say(+d)).join(' ');
};

/* ------------------------------------------------------------------- French */
const FR_EXC = {
  'les':'l e','des':'d e','mes':'m e','tes':'t e','ses':'s e','ces':'s e','est':'E','et':'e','es':'E',
  'le':'l @','de':'d @','je':'Z @','te':'t @','me':'m @','se':'s @','ne':'n @','ce':'s @','que':'k @',
  'un':'9~','une':'y n','femme':'f a m','monsieur':'m @ s j 2','messieurs':'m e s j 2','fils':'f i s','temps':'t a~',
  'corps':'k O R','doigt':'d w a','vingt':'v e~','sept':'s E t','huit':'H i t','six':'s i s','dix':'d i s','cinq':'s e~ k',
  'neuf':'n 9 f','second':'s @ g o~','automne':'o t O n','oignon':'O J o~','ville':'v i l','mille':'m i l','tranquille':'t R a~ k i l',
  'pays':'p e i','eu':'y','eus':'y','eut':'y','hier':'j E R','fier':'f j E R','mer':'m E R','ver':'v E R','hiver':'i v E R',
  'aujourd':'o Z u R d','hui':'H i','clef':'k l e','nerf':'n E R','porc':'p O R','tabac':'t a b a','estomac':'E s t O m a',
  'plus':'p l y','tous':'t u s','sens':'s a~ s','ours':'u R s','mars':'m a R s','bus':'b y s','os':'O s',
  'alors':'a l O R','trop':'t R o','beaucoup':'b o k u','examen':'E g z a m e~','second':'s @ g o~',
  'bonjour':'b o~ Z u R','voici':'v w a s i','très':'t R E','avec':'a v E k','sud':'s y d','net':'n E t','web':'w E b'
};
const VOW = 'aeiouyàâäéèêëîïôöùûü';
const isV = c => c !== undefined && c !== '' && VOW.includes(c);
function frWord(w) {
  if (FR_EXC[w]) return FR_EXC[w].split(' ');
  if (w.length === 1) { const n = { a:'a', y:'i', à:'a', c:'s e', d:'d e', j:'Z i', l:'E l', m:'E m', n:'E n', s:'E s', t:'t e' }[w]; if (n) return n.split(' '); }
  /* Silent endings. */
  let s = w;
  if (/[^aeiouéè]ent$/.test(s) && s.length > 5 && !/(ment|vient|tient)$/.test(s)) s = s.slice(0, -2);   // 3rd person plural
  if (s.length > 2 && /[sxz]$/.test(s) && !/(ez)$/.test(s)) s = s.slice(0, -1);
  if (/er$/.test(s) && s.length > 3) s = s.slice(0, -2) + 'é';
  else if (/ez$/.test(s)) s = s.slice(0, -2) + 'é';
  else if (/et$/.test(s) && s.length > 2) s = s.slice(0, -2) + 'è';
  else if (/ied$/.test(s)) s = s.slice(0, -1);
  if (s.length > 2 && /[td]$/.test(s)) s = s.slice(0, -1);
  else if (/(ng|mp)$/.test(s)) s = s.slice(0, -1);
  const out = [];
  let i = 0;
  const at = k => s[k] || '';
  const nasal = k => !isV(at(k)) && at(k) !== 'n' && at(k) !== 'm' && at(k) !== 'h';   // the n/m at k-1 nasalises
  const rest = () => s.slice(i);
  const put = (p, n) => { out.push(...p.split(' ')); i += n; };
  while (i < s.length) {
    const c = s[i], r = rest(), prev = at(i - 1), next = at(i + 1);
    let m;
    if (r === 'e' && s.length > 2) { i++; continue; }                                     // final mute e
    if (r.startsWith('eau')) put('o', 3);
    else if (r.startsWith('au')) put('o', 2);
    else if (r.startsWith('oeu') || r.startsWith('œu')) put(at(i + (c === 'œ' ? 2 : 3)) === 'r' ? '9' : '2', c === 'œ' ? 2 : 3);
    else if (r.startsWith('oin') && nasal(i + 3)) put('w e~', 3);
    else if (r.startsWith('oi') || r.startsWith('oî')) put('w a', 2);
    else if (/^o[uûù]/.test(r)) put(isV(at(i + 2)) && at(i + 2) !== 'e' ? 'w' : 'u', 2);
    else if (r.startsWith('eu')) put(at(i + 2) === 'r' || at(i + 2) === 'f' || at(i + 2) === 'v' ? '9' : '2', 2);
    else if ((m = /^(ain|ein|aim|eim)/.exec(r)) && nasal(i + 3)) put('e~', 3);
    else if (/^(ai|aî|ei)/.test(r)) { if (/^aill/.test(r)) put('a j', 4); else if (/^ail$/.test(r)) put('a j', 3); else if (/^eill/.test(r)) put('E j', 4); else if (/^eil$/.test(r)) put('E j', 3); else put('E', 2); }
    else if (/^ay/.test(r) && isV(at(i + 2))) { put('E j', 2); }
    else if (/^oy/.test(r) && isV(at(i + 2))) { put('w a j', 2); }
    else if (/^uy/.test(r) && isV(at(i + 2))) { put('H i j', 2); }
    else if (/^(ueil|euil)(l)?/.test(r)) put('9 j', /^(ueill|euill)/.test(r) ? 5 : 4);
    else if (/^(an|am|en|em)/.test(r) && nasal(i + 2)) { if (next === 'n' && c === 'e' && (prev === 'i' || prev === 'é' || prev === 'y')) put('e~', 2); else put('a~', 2); }
    else if (/^(on|om)/.test(r) && nasal(i + 2)) put('o~', 2);
    else if (/^(in|im|yn|ym|în)/.test(r) && nasal(i + 2)) put('e~', 2);
    else if (/^(un|um)/.test(r) && nasal(i + 2)) put('9~', 2);
    else if (r.startsWith('ill') && i > 0) { if (isV(prev)) put('j', 3); else put('i j', 3); }
    else if (c === 'c' && next === 'h') put('S', 2);
    else if (c === 'p' && next === 'h') put('f', 2);
    else if (c === 't' && next === 'h') put('t', 2);
    else if (c === 'g' && next === 'n') put('J', 2);
    else if (c === 'q') put('k', next === 'u' ? 2 : 1);
    else if (c === 'g' && next === 'u' && isV(at(i + 2))) put('g', 2);
    else if (c === 'g') put('eiyéèê'.includes(next) && next ? 'Z' : 'g', next === 'e' && 'aoâô'.includes(at(i + 2)) && at(i + 2) ? 2 : next === 'g' ? 2 : 1);
    else if (c === 'c') { if (next === 'c' && 'eiéè'.includes(at(i + 2))) put('k s', 2); else put('eiyéèê'.includes(next) && next ? 's' : 'k', next === 'c' || next === 'k' ? 2 : 1); }
    else if (c === 'ç') put('s', 1);
    else if (r.startsWith('tion') && prev !== 's') put('s j o~', 4);
    else if (c === 's') { if (next === 's') put('s', 2); else if (next === 'c' && 'eiéè'.includes(at(i + 2))) put('s', 2); else put(isV(prev) && isV(next) ? 'z' : 's', 1); }
    else if (c === 'x') { if (i === 1 && prev === 'e' && isV(next)) put('g z', 1); else put('k s', 1); }
    else if (c === 'j') put('Z', 1);
    else if (c === 'h') i++;
    else if (c === 'r') put('R', next === 'r' ? 2 : 1);
    else if ('bdfklmnptvz'.includes(c)) put(c, next === c ? 2 : 1);
    else if (c === 'w') put('w', 1);
    else if (c === 'é') put('e', 1);
    else if ('èêë'.includes(c)) put('E', 1);
    else if (c === 'e') {
      const n2 = at(i + 2);
      if (next && !isV(next) && (n2 === next || (n2 && !isV(n2) && !'rlh'.includes(n2)) || (i + 2 >= s.length && 'lrcfstb'.includes(next)))) put('E', 1);
      else if (i === 0 && next === 'x') put('E', 1);
      else put('@', 1);
    }
    else if ('aàâä'.includes(c)) put('a', 1);
    else if ('iîïy'.includes(c)) { if (isV(next) && i + 1 < s.length && !(next === 'e' && i + 2 >= s.length)) put(i > 1 && 'lr'.includes(at(i - 1)) && !isV(at(i - 2)) ? 'i j' : 'j', 1); else put('i', 1); }
    else if ('oô'.includes(c)) put(c === 'ô' || i + 1 >= s.length || (next === 's' && isV(at(i + 2))) ? 'o' : 'O', 1);
    else if ('uûùü'.includes(c)) put(isV(next) && !(next === 'e' && i + 2 >= s.length) ? 'H' : 'y', 1);
    else i++;
  }
  return out;
}
/* Liaison: a silent final consonant sounds before a vowel after these words. */
const LIAISON = { les:'z', des:'z', mes:'z', tes:'z', ses:'z', ces:'z', nos:'z', vos:'z', nous:'z', vous:'z', ils:'z', elles:'z', aux:'z', deux:'z', trois:'z', six:'z', dix:'z', très:'z', un:'n', mon:'n', ton:'n', son:'n', on:'n', en:'n', petit:'t', grand:'t', est:'t' };

/* ------------------------------------------------------------------ English */
const ARPA = { AA:'A', AE:'{', AH:'V', AO:'O', AW:'aU', AY:'aI', B:'b', CH:'tS', D:'d', DH:'D', EH:'E', ER:'3r', EY:'eI', F:'f', G:'g', HH:'h', IH:'I', IY:'i', JH:'dZ', K:'k', L:'l', M:'m', N:'n', NG:'N', OW:'oU', OY:'OI', P:'p', R:'r', S:'s', SH:'S', T:'t', TH:'T', UH:'U', UW:'u', V:'v', W:'w', Y:'j', Z:'z', ZH:'Z' };
let dict = null;
V.setDictionary = text => { dict = new Map(); for (const line of text.split('\n')) { const i = line.indexOf(' '); dict.set(line.slice(0, i), line.slice(i + 1)); } };
V.hasDictionary = () => !!dict;
const EN_RULES = [['tion','S V n'],['sion','Z V n'],['ough','O'],['igh','aI'],['tch','tS'],['ch','tS'],['sh','S'],['th','T'],['ph','f'],['wh','w'],['ck','k'],['ng','N'],['qu','k w'],['ee','i'],['ea','i'],['oo','u'],['ou','aU'],['ow','oU'],['oi','OI'],['oy','OI'],['ai','eI'],['ay','eI'],['au','O'],['aw','O'],['er','3r'],['ir','3r'],['ur','3r'],['ar','A r'],['or','O r']];
const EN_ONE = { a:'{', b:'b', c:'k', d:'d', e:'E', f:'f', g:'g', h:'h', i:'I', j:'dZ', k:'k', l:'l', m:'m', n:'n', o:'A', p:'p', q:'k', r:'r', s:'s', t:'t', u:'V', v:'v', w:'w', x:'k s', y:'i', z:'z' };
function enWord(w) {
  const hit = dict && (dict.get(w) || dict.get(w.replace(/'/g, '')));
  if (hit) return hit.split(' ').map(a => a.endsWith('0') && a.startsWith('AH') ? '@' : ARPA[a.replace(/\d/, '')]);
  const out = [];
  let s = w.replace(/'/g, '');
  const magic = /^(.*[aiou])([b-df-hj-np-tv-z])e$/.exec(s);
  if (magic) { const v = magic[1].slice(-1); out.push(...enWord(magic[1].slice(0, -1)).filter(Boolean), ...{ a:['eI'], i:['aI'], o:['oU'], u:['u'] }[v], ...EN_ONE[magic[2]].split(' ')); return out; }
  for (let i = 0; i < s.length;) {
    const r = EN_RULES.find(x => s.startsWith(x[0], i));
    if (r) { out.push(...r[1].split(' ')); i += r[0].length; continue; }
    if (s[i] !== s[i - 1] && !(s[i] === 'e' && i === s.length - 1 && i > 1)) out.push(...(EN_ONE[s[i]] || '').split(' ').filter(Boolean));
    i++;
  }
  return out;
}

/* ----------------------------------------------------------------- sentence */
/** text → [{ p, word, stress, last }] ; p === '_' is a pause, `end` on it is the punctuation. */
V.phonemize = function (text, lang) {
  const fr = lang === 'fr';
  const clean = String(text).toLowerCase().replace(/[’‘]/g, "'").replace(/\d+(?:[.,]\d+)?/g, m => ` ${num(m, lang)} `)
    .replace(/%/g, fr ? ' pour cent ' : ' percent ').replace(/&/g, fr ? ' et ' : ' and ').replace(/€/g, fr ? ' euros ' : ' euros ').replace(/@/g, fr ? ' arobase ' : ' at ');
  const tokens = clean.match(/[a-zàâäçéèêëîïôöùûüœæ']+|[.,;:!?…]+/g) || [];
  const out = [{ p:'_', end:'start' }];
  let wi = 0, carry = null;
  for (let t = 0; t < tokens.length; t++) {
    const tok = tokens[t];
    if (/^[.,;:!?…]/.test(tok)) { if (out[out.length - 1].p !== '_') out.push({ p:'_', end:tok[0] }); carry = null; continue; }
    const parts = fr ? tok.split("'").filter(Boolean) : [tok.replace(/^'+|'+$/g, '')];
    let phones = [];
    parts.forEach((part, k) => {
      if (fr && k < parts.length - 1 && part.length <= 2) phones.push(...({ l:['l'], d:['d'], j:['Z'], c:['s'], s:['s'], n:['n'], m:['m'], t:['t'], qu:['k'] }[part] || frWord(part)));
      else phones.push(...(fr ? frWord(part.replace('œ', 'oe').replace('æ', 'e')) : enWord(part)));
    });
    phones = phones.filter(Boolean);
    if (!phones.length) continue;
    if (carry && /^[aiueEoO@29y]/.test(phones[0]) && !tok.startsWith('h')) out.push({ p:carry, word:wi, liaison:true });
    carry = fr ? LIAISON[tok] || null : null;
    phones.forEach((p, i) => out.push({ p, word:wi, first:i === 0, last:i === phones.length - 1 }));
    wi++;
  }
  if (out[out.length - 1].p !== '_') out.push({ p:'_', end:'.' });
  return out;
};
})(typeof globalThis !== 'undefined' ? globalThis : window);

// The user's own Kotlin: size limits and a cautious text scan. A scan cannot prove code is safe.
export const CODE_LIMITS = { blocks: 3, lines: 200, chars: 8000, width: 120, title: 24 };

const IMPORTS = /^(androidx\.compose\.|java\.(time|util|math|text)\.|kotlin\.(math|collections|random|text|ranges|sequences)\.)/;
const BANNED = [
  ['starting programs or native code', /\b(Runtime|ProcessBuilder|loadLibrary|exitProcess|external\s+fun)\b|\bSystem\s*\./],
  ['loading classes or reflection', /\b(ClassLoader|DexClassLoader|javaClass|forName|reflect)\b|::\s*class\s*\.\s*java\b|\bClass\s*[.<]/],
  ['network or web access', /\b(Socket|ServerSocket|HttpURLConnection|HttpClient|URL|URI|okhttp3?|WebView|JavascriptInterface|LocalUriHandler|openUri)\b/],
  ['phone services or other apps', /\b(LocalContext|LocalView|LocalClipboard\w*|LocalActivity|getSystemService|contentResolver|startActivity|sendBroadcast|AndroidView|viewinterop)\b/],
  ['threads or outside storage', /\b(Thread|Executors|GlobalScope|File|FileWriter|FileOutputStream|getExternal\w*)\b/],
  ['outside libraries under java.util', /\bjava\.util\.(concurrent|jar|zip|logging|prefs)\b/],
];
export const ENTRY = /@Composable\s+fun\s+([A-Z][A-Za-z0-9_]*)\s*\(\s*\)/;

export const normalizeCustom = (raw) => (Array.isArray(raw) ? raw : []).map((b) => ({
  title: String(b?.title ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, 80),
  code: String(b?.code ?? '').replace(/\r\n?/g, '\n').replace(/\s+$/, '').slice(0, 100000),
})).filter((b) => b.code).slice(0, 10);

export function codeProblems(code) {
  const out = [], L = CODE_LIMITS, add = (en, fr) => out.push([en, fr]);
  const lines = code.split('\n');
  if (lines.length > L.lines) add(`${lines.length} lines, ${L.lines} at most`, `${lines.length} lignes, ${L.lines} au maximum`);
  if (code.length > L.chars) add(`${code.length} characters, ${L.chars} at most`, `${code.length} caractères, ${L.chars} au maximum`);
  const wide = lines.findIndex((l) => l.length > L.width);
  if (wide >= 0) add(`line ${wide + 1} is longer than ${L.width} characters`, `la ligne ${wide + 1} dépasse ${L.width} caractères`);
  const hidden = lines.findIndex((l) => /[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/u.test(l.replace(/\t/g, '')));
  if (hidden >= 0) add(`line ${hidden + 1} holds an invisible or control character`, `la ligne ${hidden + 1} contient un caractère invisible ou de contrôle`);
  if (code.includes('`')) add('backtick names are not accepted', 'les noms entre accents graves sont refusés');
  if (/^\s*package\s/m.test(code)) add('remove the "package" line', 'retirez la ligne « package »');
  for (const m of code.matchAll(/^\s*import\s+([^\n;]+)/gm)) if (!IMPORTS.test(m[1].trim()) || /\s+as\s+/.test(m[1])) add(`import not accepted: ${m[1].trim()}`, `import refusé : ${m[1].trim()}`);
  for (const m of code.matchAll(/\b(java|javax|android|androidx|dalvik|sun|kotlin|kotlinx)\s*\.\s*[A-Za-z_][\w.]*/g)) if (!IMPORTS.test(m[0].replace(/\s/g, ''))) { add(`not accepted: ${m[0]}`, `refusé : ${m[0]}`); break; }
  for (const [what, re] of BANNED) { const m = re.exec(code); if (m) add(`${what} is not accepted ("${m[0]}")`, `refusé (« ${m[0]} ») : ${what}`); }
  if (!ENTRY.test(code)) add('it needs a screen to show: @Composable fun MyTool()', 'il faut un écran à afficher : @Composable fun MonOutil()');
  return out;
}

export function customErrors(blocks) {
  const out = [], L = CODE_LIMITS;
  if (blocks.length > L.blocks) out.push([`${L.blocks} code blocks at most`, `${L.blocks} blocs de code au maximum`]);
  blocks.slice(0, L.blocks).forEach((b, i) => {
    if (!b.title || b.title.length > L.title) out.push([`Code block ${i + 1}: a title of 1 to ${L.title} characters`, `Bloc ${i + 1} : un titre de 1 à ${L.title} caractères`]);
    for (const [en, fr] of codeProblems(b.code)) out.push([`Code block ${i + 1}: ${en}`, `Bloc ${i + 1} : ${fr}`]);
  });
  return out;
}

export const CODE_SAMPLE = `import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun TipTool() {
    var amount by remember { mutableStateOf("") }
    val total = amount.replace(',', '.').toDoubleOrNull() ?: 0.0
    Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        OutlinedTextField(amount, { amount = it }, label = { Text("Amount") })
        Text("With 10 %: " + "%.2f".format(total * 1.1))
    }
}`;

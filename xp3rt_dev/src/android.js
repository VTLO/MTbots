// The Android engineer: a native Kotlin + Jetpack Compose project, no third-party library.
import { TOOLCHAIN as T } from './rules.js';
import { APP_WORDS } from './strings.js';
import { rgb, inkOn, initials, mark } from './icon.js';
import { sheetsKotlin, records, recordStore, recordScreens, recordTest } from './android-records.js';
import { ENTRY } from './custom.js';
import { GRADLEW, GRADLEW_BAT, WRAPPER_JAR } from './vendor/wrapper.js';

export const kt = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t')}"`;
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/^([@?])/, '\\$1');
export const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const argb = (c) => `0xFF${hex(c).slice(1)}`;

export async function androidProject(b) {
  const w = APP_WORDS[b.lang], color = rgb(b.color), ink = inkOn(color);
  const pkg = b.bundleId, dir = `app/src/main/java/${pkg.replace(/\./g, '/')}`, testDir = `app/src/test/java/${pkg.replace(/\./g, '/')}`;
  const has = (m) => b.modules.includes(m);
  const sheets = b.screens.length > 0, work = sheets || b.custom.length > 0;
  const catalogue = has('catalogue') && (b.services.length > 0 || !work);
  const tabs = ['home', ...(catalogue ? ['catalogue'] : []), ...['request', 'planner'].filter(has), ...(work ? ['work'] : []), 'info'];
  // Material allows five tabs: past that, the personal list moves into "My tools".
  const listInWork = tabs.length > 5;
  if (listInWork) tabs.splice(tabs.indexOf('planner'), 1);
  const custom = b.custom.map((c, i) => ({ title: c.title, pkg: `${pkg}.custom${i + 1}`, path: `custom${i + 1}/Custom${i + 1}.kt`, fn: ENTRY.exec(c.code)[1], code: c.code }));
  const f = [];
  const add = (path, data, exec) => f.push({ path, data, exec });

  add('gradlew', unb64(GRADLEW), true);
  add('gradlew.bat', unb64(GRADLEW_BAT));
  add('gradle/wrapper/gradle-wrapper.jar', unb64(WRAPPER_JAR));
  add('gradle/wrapper/gradle-wrapper.properties', `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-${T.gradle}-bin.zip
distributionSha256Sum=bbaeb2fef8710818cf0e261201dab964c572f92b942812df0c3620d62a529a01
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`);
  add('settings.gradle.kts', `pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); mavenCentral() }
}
rootProject.name = ${kt(b.bundleId.split('.').pop())}
include(":app")
`);
  add('build.gradle.kts', `plugins {
    id("com.android.application") version "${T.agp}" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "${T.kotlin}" apply false
}
`);
  add('gradle.properties', 'org.gradle.jvmargs=-Xmx2g -Dfile.encoding=UTF-8\nandroid.useAndroidX=true\n');
  add('.gitignore', 'build/\n.gradle/\nlocal.properties\nkeystore.properties\n*.jks\n*.keystore\n');
  add('keystore.properties.example', '# Copy to keystore.properties (never publish it) after creating your upload key:\n# keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000\nstoreFile=upload.jks\nstorePassword=\nkeyAlias=upload\nkeyPassword=\n');
  add('app/build.gradle.kts', `import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

val keys = Properties().apply {
    val file = rootProject.file("keystore.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

android {
    namespace = ${kt(pkg)}
    compileSdk {
        version = release(${T.compileSdk}) { minorApiLevel = ${T.compileMinor} }
    }

    defaultConfig {
        applicationId = ${kt(pkg)}
        minSdk = ${T.minSdk}
        targetSdk = ${T.targetSdk}
        versionCode = ${b.build}
        versionName = ${kt(b.version)}
    }
    signingConfigs {
        if (keys.isNotEmpty()) create("upload") {
            storeFile = rootProject.file(keys.getProperty("storeFile"))
            storePassword = keys.getProperty("storePassword")
            keyAlias = keys.getProperty("keyAlias")
            keyPassword = keys.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("upload")
        }
    }
    buildFeatures { compose = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_${T.jdk}
        targetCompatibility = JavaVersion.VERSION_${T.jdk}
    }
}

dependencies {
    val bom = platform("androidx.compose:compose-bom:${T.composeBom}")
    implementation(bom)
    implementation("androidx.activity:activity-compose:${T.activity}")
    implementation("androidx.compose.material3:material3")
    testImplementation("junit:junit:4.13.2")
}
`);
  add('app/src/main/AndroidManifest.xml', `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">
        <activity android:name=".MainActivity" android:exported="true" android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`);
  add('app/src/main/res/values/strings.xml', `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="app_name">${xml(b.appName)}</string>\n</resources>\n`);
  add('app/src/main/res/values/colors.xml', `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="brand">${hex(color)}</color>\n</resources>\n`);
  add('app/src/main/res/values/styles.xml', `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <style name="AppTheme" parent="android:Theme.Material.Light.NoActionBar" />\n</resources>\n`);
  add('app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml', `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/brand" />
    <foreground android:drawable="@drawable/ic_mark" />
    <monochrome android:drawable="@drawable/ic_mark" />
</adaptive-icon>
`);
  const text = initials(b.appName);
  add('app/src/main/res/drawable-nodpi/ic_mark.png', await mark({ w: 432, h: 432, text, ink, unit: text.length > 1 ? 18 : 28 }));

  add(`${dir}/Content.kt`, `package ${pkg}

// Your business content. Edit these lines to update the app, then raise versionCode.
data class Service(val title: String, val detail: String, val price: String)
data class Question(val q: String, val a: String)

object Content {
    const val NAME = ${kt(b.appName)}
    const val COMPANY = ${kt(b.company || b.appName)}
    const val INTRO = ${kt(b.shortDesc || b.goal)}
    const val ABOUT = ${kt(b.description)}
    const val EMAIL = ${kt(b.email)}
    const val PHONE = ${kt(b.phone)}
    const val ADDRESS = ${kt(b.address)}
    const val WEBSITE = ${kt(b.website)}
    const val PRIVACY_URL = ${kt(b.privacyUrl)}
    val services = listOf<Service>(
${b.services.map((s) => `        Service(${kt(s.title)}, ${kt(s.detail)}, ${kt(s.price)}),`).join('\n')}
    )
    val faq = listOf<Question>(
${has('faq') ? b.faq.map((s) => `        Question(${kt(s.q)}, ${kt(s.a)}),`).join('\n') : ''}
    )
    val tasks = listOf<String>(
${b.tasks.map((t) => `        ${kt(t)},`).join('\n')}
    )
${sheets ? `${sheetsKotlin(b, kt)}\n` : ''}}

object Words {
${Object.entries(w).map(([k, v]) => `    const val ${k.toUpperCase()} = ${kt(v)}`).join('\n')}
}
`);
  add(`${dir}/Logic.kt`, `package ${pkg}

import java.text.Normalizer

// Plain Kotlin, tested on your computer without a phone.
object Logic {
    private fun fold(s: String) = Normalizer.normalize(s, Normalizer.Form.NFD).replace(Regex("\\\\p{Mn}+"), "").lowercase()

    fun search(all: List<Service>, query: String, favourites: Set<String>, onlyFavourites: Boolean): List<Service> {
        val q = fold(query.trim())
        return all.filter { (!onlyFavourites || it.title in favourites) && fold(it.title + " " + it.detail).contains(q) }
    }

    fun canSend(name: String, need: String) = name.isNotBlank() && need.isNotBlank()

    fun requestBody(name: String, service: String, need: String, wanted: String) =
        listOf(need.trim(), service, wanted.trim(), name.trim()).filter { it.isNotBlank() }.joinToString("\\n\\n")
}
`);
  const label = { work: 'WORK', home: 'HOME', catalogue: 'CATALOGUE', request: 'REQUEST', planner: 'PLANNER', info: 'INFO' };
  const symbol = { work: '▦', home: '⌂', catalogue: '☰', request: '✉', planner: '✓', info: 'ℹ' };
  const screen = { home: 'HomeScreen { current = it }', catalogue: 'CatalogueScreen(store)', request: 'RequestScreen()', planner: 'PlannerScreen(store)', info: 'InfoScreen()', work: 'WorkScreen(store)' };
  add(`${dir}/MainActivity.kt`, `package ${pkg}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

private val Brand = Color(${argb(color)})
private val OnBrand = Color(${argb(ink)})

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = lightColorScheme(primary = Brand, onPrimary = OnBrand)) { AppRoot() }
        }
    }
}

private val tabs = listOf(
${tabs.map((t) => `    Triple("${t}", Words.${label[t]}, "${symbol[t]}"),`).join('\n')}
)

@androidx.compose.runtime.Composable
fun AppRoot() {
    var current by rememberSaveable { mutableStateOf("home") }
    val context = LocalContext.current
    val store = remember { Store(context) }
    BackHandler(enabled = current != "home") { current = "home" }
    Scaffold(
        bottomBar = {
            NavigationBar {
                tabs.forEach { (id, title, icon) ->
                    NavigationBarItem(selected = current == id, onClick = { current = id }, icon = { Text(icon) }, label = { Text(title) })
                }
            }
        }
    ) { padding ->
        Box(Modifier.padding(padding)) {
            when (current) {
${tabs.filter((t) => t !== 'home').map((t) => `                "${t}" -> ${screen[t]}`).join('\n')}
                else -> ${screen.home}
            }
        }
    }
}
`);
  add(`${dir}/Store.kt`, `package ${pkg}

import android.content.Context

// Favourites and the personal list stay on the phone.
class Store(context: Context) {
    private val prefs = context.getSharedPreferences("app", Context.MODE_PRIVATE)

    var favourites: Set<String>
        get() = prefs.getStringSet("favourites", emptySet())!!.toSet()
        set(value) = prefs.edit().putStringSet("favourites", value).apply()

    var tasks: List<Pair<String, Boolean>>
        get() = prefs.getString("tasks", null)?.split("\\n")?.filter { it.length > 1 }?.map { it.drop(1) to (it[0] == '1') }
            ?: Content.tasks.map { it to false }
        set(value) = prefs.edit().putString("tasks", value.joinToString("\\n") { (if (it.second) "1" else "0") + it.first }).apply()
}
`);
  add(`${dir}/Screens.kt`, `package ${pkg}

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

private fun Context.open(action: String, uri: String) {
    try {
        startActivity(Intent(action, Uri.parse(uri)))
    } catch (e: ActivityNotFoundException) {
        Toast.makeText(this, Words.NOMAIL + " " + Content.EMAIL, Toast.LENGTH_LONG).show()
    }
}

@Composable
private fun Page(title: String, content: @Composable () -> Unit) {
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(title, style = MaterialTheme.typography.headlineMedium)
        content()
    }
}

@Composable
private fun Entry(content: @Composable () -> Unit) {
    Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) { content() } }
}

@Composable
fun HomeScreen(go: (String) -> Unit) = Page(Content.NAME) {
    Text(Content.INTRO, style = MaterialTheme.typography.titleMedium)
    Text(Content.ABOUT)
${catalogue ? '    Button(onClick = { go("catalogue") }, modifier = Modifier.fillMaxWidth()) { Text(Words.CATALOGUE) }\n' : ''}${has('request') ? '    OutlinedButton(onClick = { go("request") }, modifier = Modifier.fillMaxWidth()) { Text(Words.REQUEST) }\n' : ''}${work ? '    Button(onClick = { go("work") }, modifier = Modifier.fillMaxWidth()) { Text(Words.WORK) }\n' : ''}${sheets ? `    val context = LocalContext.current
    val records = remember { RecordStore(context) }
    Content.sheets.forEach { sheet ->
        val rows = records.load(sheet)
        val day = sheet.fields.indexOfFirst { it.kind == Kind.DATE }
        val money = sheet.fields.indices.firstOrNull { sheet.fields[it].kind == Kind.MONEY || sheet.fields[it].kind == Kind.CALC }
        Entry {
            Text(sheet.title + ": " + rows.size, style = MaterialTheme.typography.titleMedium)
            if (money != null) Text(sheet.fields[money].name + " \\u2211 " + Records.plain(Records.total(sheet, rows, money)))
            if (day >= 0) Text(Words.TODAY + ": " + rows.count { it[day] == java.time.LocalDate.now().toString() })
        }
    }
` : ''}}

@Composable
fun CatalogueScreen(store: Store) = Page(Words.CATALOGUE) {
    var query by rememberSaveable { mutableStateOf("") }
    var only by rememberSaveable { mutableStateOf(false) }
    var favourites by remember { mutableStateOf(store.favourites) }
    OutlinedTextField(query, { query = it }, label = { Text(Words.SEARCH) }, modifier = Modifier.fillMaxWidth(), singleLine = true)
    FilterChip(selected = only, onClick = { only = !only }, label = { Text(Words.FAVOURITES) })
    val found = Logic.search(Content.services, query, favourites, only)
    if (found.isEmpty()) Text(Words.EMPTY)
    found.forEach { service ->
        val fav = service.title in favourites
        Entry {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(service.title, style = MaterialTheme.typography.titleMedium)
                    Text(service.detail)
                    Text(service.price, color = MaterialTheme.colorScheme.primary)
                }
                TextButton(
                    onClick = {
                        favourites = if (fav) favourites - service.title else favourites + service.title
                        store.favourites = favourites
                    },
                    modifier = Modifier.semantics { contentDescription = if (fav) Words.DELFAV else Words.ADDFAV }
                ) { Text(if (fav) "★" else "☆", style = MaterialTheme.typography.headlineSmall) }
            }
        }
    }
}

@Composable
fun RequestScreen() = Page(Words.REQUEST) {
    val context = LocalContext.current
    var name by rememberSaveable { mutableStateOf("") }
    var service by rememberSaveable { mutableStateOf("") }
    var need by rememberSaveable { mutableStateOf("") }
    var wanted by rememberSaveable { mutableStateOf("") }
    var tried by rememberSaveable { mutableStateOf(false) }
    OutlinedTextField(name, { name = it }, label = { Text(Words.YOURNAME) }, modifier = Modifier.fillMaxWidth(), singleLine = true)
    if (Content.services.isNotEmpty()) {
        Text(Words.ABOUT)
        (Content.services.map { it.title } + Words.OTHER).forEach { title ->
            FilterChip(selected = service == title, onClick = { service = if (service == title) "" else title }, label = { Text(title) })
        }
    }
    OutlinedTextField(need, { need = it }, label = { Text(Words.WHAT) }, modifier = Modifier.fillMaxWidth(), minLines = 3)
    OutlinedTextField(wanted, { wanted = it }, label = { Text(Words.WHEN) }, modifier = Modifier.fillMaxWidth())
    if (tried && !Logic.canSend(name, need)) Text(Words.NEEDNAME, color = MaterialTheme.colorScheme.error)
    Button(
        onClick = {
            tried = true
            if (Logic.canSend(name, need)) {
                val subject = Content.NAME + " - " + name.trim()
                val body = Logic.requestBody(name, service, need, wanted)
                context.open(Intent.ACTION_SENDTO, "mailto:" + Content.EMAIL + "?subject=" + Uri.encode(subject) + "&body=" + Uri.encode(body))
            }
        },
        modifier = Modifier.fillMaxWidth()
    ) { Text(Words.SEND) }
}

@Composable
fun PlannerScreen(store: Store) = Page(Words.PLANNER) {
    var tasks by remember { mutableStateOf(store.tasks) }
    var draft by rememberSaveable { mutableStateOf("") }
    fun save(next: List<Pair<String, Boolean>>) { tasks = next; store.tasks = next }
    OutlinedTextField(draft, { draft = it.replace("\\n", " ") }, label = { Text(Words.NEWITEM) }, modifier = Modifier.fillMaxWidth(), singleLine = true)
    Button(onClick = { if (draft.isNotBlank()) { save(tasks + (draft.trim() to false)); draft = "" } }) { Text(Words.ADD) }
    if (tasks.isEmpty()) Text(Words.EMPTY)
    tasks.forEachIndexed { i, task ->
        Entry {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Checkbox(task.second, { done -> save(tasks.mapIndexed { j, t -> if (i == j) t.first to done else t }) })
                Text(task.first, Modifier.weight(1f))
                TextButton(onClick = { save(tasks.filterIndexed { j, _ -> j != i }) }) { Text(Words.REMOVE) }
            }
        }
    }
}

@Composable
fun InfoScreen() = Page(Words.INFO) {
    val context = LocalContext.current
    Entry {
        Text(Content.COMPANY, style = MaterialTheme.typography.titleMedium)
        if (Content.ADDRESS.isNotEmpty()) Text(Content.ADDRESS, Modifier.clickable { context.open(Intent.ACTION_VIEW, "geo:0,0?q=" + Uri.encode(Content.ADDRESS)) })
        if (Content.PHONE.isNotEmpty()) TextButton(onClick = { context.open(Intent.ACTION_DIAL, "tel:" + Uri.encode(Content.PHONE)) }) { Text(Words.CALL + " " + Content.PHONE) }
        TextButton(onClick = { context.open(Intent.ACTION_SENDTO, "mailto:" + Content.EMAIL) }) { Text(Words.MAIL) }
        if (Content.WEBSITE.startsWith("https://")) TextButton(onClick = { context.open(Intent.ACTION_VIEW, Content.WEBSITE) }) { Text(Words.SITE) }
    }
    if (Content.faq.isNotEmpty()) Text(Words.FAQ, style = MaterialTheme.typography.titleLarge)
    Content.faq.forEach { item -> Entry { Text(item.q, style = MaterialTheme.typography.titleMedium); Text(item.a) } }
    Text(Words.PRIVACY, style = MaterialTheme.typography.titleLarge)
    Text(Words.PRIVACYTEXT)
    if (Content.PRIVACY_URL.startsWith("https://")) TextButton(onClick = { context.open(Intent.ACTION_VIEW, Content.PRIVACY_URL) }) { Text(Words.POLICY) }
}
`);
  if (work) {
    add(`${dir}/Work.kt`, `package ${pkg}

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

// "My tools": your own screens, then your own code.
@Composable
fun WorkScreen(store: Store) {
    var open by rememberSaveable { mutableStateOf("") }
    val close = { open = "" }
    when (open) {
${[...b.screens.map((_, i) => `        "s${i}" -> SheetScreen(Content.sheets[${i}], close)`),
  ...custom.map((c, i) => `        "c${i}" -> Tool(close) { ${c.pkg}.${c.fn}() }`),
  ...(listInWork ? ['        "list" -> Tool(close) { PlannerScreen(store) }'] : [])].join('\n')}
        else -> Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(Words.WORK, style = MaterialTheme.typography.headlineMedium)
${[...b.screens.map((s, i) => [`s${i}`, kt(s.title)]), ...custom.map((c, i) => [`c${i}`, kt(c.title)]), ...(listInWork ? [['list', 'Words.PLANNER']] : [])]
  .map(([id, title]) => `            Button(onClick = { open = "${id}" }, modifier = Modifier.fillMaxWidth()) { Text(${title}) }`).join('\n')}
        }
    }
}

@Composable
private fun Tool(close: () -> Unit, content: @Composable () -> Unit) {
    BackHandler(onBack = close)
    Column {
        TextButton(onClick = close) { Text("\\u2039 " + Words.WORK) }
        content()
    }
}
`);
  }
  if (sheets) {
    add(`${dir}/Records.kt`, records(pkg));
    add(`${dir}/RecordStore.kt`, recordStore(pkg));
    add(`${dir}/RecordScreens.kt`, recordScreens(pkg));
    add(`${testDir}/RecordsTest.kt`, recordTest(pkg));
  }
  for (const c of custom) add(`${dir}/${c.path}`, `// Your own code, added as you pasted it. If the build fails here, fix or remove this block.\npackage ${c.pkg}\n\n${c.code}\n`);

  add(`${testDir}/LogicTest.kt`, `package ${pkg}

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LogicTest {
    private val list = listOf(Service("Révision", "freins", "1"), Service("Pneu", "chambre", "2"))

    @Test fun searchIgnoresAccentsAndCase() = assertEquals(listOf(list[0]), Logic.search(list, "REVISION", emptySet(), false))

    @Test fun favouritesFilter() = assertEquals(listOf(list[1]), Logic.search(list, "", setOf("Pneu"), true))

    @Test fun requestNeedsNameAndNeed() {
        assertFalse(Logic.canSend("", "x"))
        assertTrue(Logic.canSend("a", "b"))
        assertEquals("b\\n\\na", Logic.requestBody("a", "", "b", " "))
    }
}
`);
  add('test-and-build.sh', `#!/bin/sh
# Needs JDK ${T.jdk}+ and the Android SDK (Android Studio installs both).
set -e
cd "$(dirname "$0")"
./gradlew testDebugUnitTest lintRelease bundleRelease
echo "Bundle: app/build/outputs/bundle/release/app-release.aab"
[ -f keystore.properties ] || echo "Not signed yet: fill keystore.properties before uploading to Google Play."
`, true);
  add('test-and-build.bat', `@echo off\r\ncd /d "%~dp0"\r\ncall gradlew.bat testDebugUnitTest lintRelease bundleRelease || exit /b 1\r\necho Bundle: app\\build\\outputs\\bundle\\release\\app-release.aab\r\nif not exist keystore.properties echo Not signed yet: fill keystore.properties before uploading to Google Play.\r\n`);
  return f;
}

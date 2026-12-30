// Kotlin for the user's own screens: pure rules (tested without a phone), storage and Compose UI.
import { compile } from './records.js';
import { createHash } from './hash.js';

export const sheetId = (title) => `${title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)}-${createHash(title)}`;

export const sheetsKotlin = (b, kt) => `    val sheets = listOf<Sheet>(
${b.screens.map((s) => `        Sheet(${kt(sheetId(s.title))}, ${kt(s.title)}, listOf(
${s.fields.map((f, i) => `            Field(${[kt(f.name), `Kind.${f.type}`, String(!!f.required && f.type !== 'CALC' && f.type !== 'YESNO'),
    `listOf(${(f.choices || []).map(kt).join(', ')})`, `listOf(${(f.type === 'CALC' ? compile(f.formula, s.fields, i) : []).map(kt).join(', ')})`].join(', ')}),`).join('\n')}
        )),`).join('\n')}
    )`;

export const records = (pkg) => `package ${pkg}

import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import java.text.Normalizer
import java.time.LocalDate

enum class Kind { TEXT, LONG, NUMBER, MONEY, DATE, YESNO, CHOICE, PHONE, EMAIL, CALC }
data class Field(val name: String, val kind: Kind, val required: Boolean, val choices: List<String>, val formula: List<String>)
data class Sheet(val id: String, val title: String, val fields: List<Field>)
enum class Problem { REQUIRED, NUMBER, DATE, EMAIL }

// A row is one text value per field. Calculated fields are never stored: they are worked out when shown.
object Records {
    private val numberShape = Regex("-?\\\\d{1,12}([.]\\\\d{1,6})?")
    private val emailShape = Regex("[^ @]+@[^ @]+[.][^ @]+")

    fun number(text: String): BigDecimal? {
        val t = text.trim().replace(" ", "").replace(',', '.')
        return if (numberShape.matches(t)) BigDecimal(t) else null
    }

    fun date(text: String): LocalDate? = runCatching { LocalDate.parse(text.trim()) }.getOrNull()

    fun problem(field: Field, value: String): Problem? {
        val v = value.trim()
        if (field.kind == Kind.CALC) return null
        if (v.isEmpty()) return if (field.required) Problem.REQUIRED else null
        return when (field.kind) {
            Kind.NUMBER, Kind.MONEY -> if (number(v) == null) Problem.NUMBER else null
            Kind.DATE -> if (date(v) == null) Problem.DATE else null
            Kind.EMAIL -> if (emailShape.matches(v)) null else Problem.EMAIL
            else -> null
        }
    }

    fun calculate(sheet: Sheet, row: List<String>, index: Int): BigDecimal? {
        val stack = ArrayList<BigDecimal>()
        for (token in sheet.fields[index].formula) {
            when {
                token.startsWith("n") -> stack.add(BigDecimal(token.drop(1)))
                token.startsWith("f") -> stack.add(amount(sheet, row, token.drop(1).toInt()) ?: return null)
                token == "neg" -> stack.add(stack.removeAt(stack.lastIndex).negate())
                else -> {
                    val b = stack.removeAt(stack.lastIndex)
                    val a = stack.removeAt(stack.lastIndex)
                    stack.add(
                        when (token) {
                            "+" -> a.add(b)
                            "-" -> a.subtract(b)
                            "*" -> a.multiply(b, MathContext.DECIMAL64)
                            else -> if (b.signum() == 0) return null else a.divide(b, MathContext.DECIMAL64)
                        }
                    )
                }
            }
        }
        return stack.lastOrNull()
    }

    fun amount(sheet: Sheet, row: List<String>, index: Int): BigDecimal? =
        if (sheet.fields[index].kind == Kind.CALC) calculate(sheet, row, index) else number(row.getOrElse(index) { "" })

    fun show(sheet: Sheet, row: List<String>, index: Int): String {
        val raw = row.getOrElse(index) { "" }
        return when (sheet.fields[index].kind) {
            Kind.CALC -> calculate(sheet, row, index)?.let { plain(it) } ?: ""
            Kind.MONEY -> number(raw)?.setScale(2, RoundingMode.HALF_UP)?.toPlainString() ?: raw
            Kind.YESNO -> if (raw == "1") "\\u2713" else "\\u2014"
            else -> raw
        }
    }

    fun plain(n: BigDecimal): String = n.setScale(2, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString()

    fun summed(sheet: Sheet): List<Int> =
        sheet.fields.indices.filter { sheet.fields[it].kind in listOf(Kind.NUMBER, Kind.MONEY, Kind.CALC) }

    fun total(sheet: Sheet, rows: List<List<String>>, index: Int): BigDecimal =
        rows.fold(BigDecimal.ZERO) { sum, row -> sum.add(amount(sheet, row, index) ?: BigDecimal.ZERO) }

    private fun fold(s: String) =
        Normalizer.normalize(s, Normalizer.Form.NFD).replace(Regex("\\\\p{Mn}+"), "").lowercase()

    // Positions of the rows to show. sortBy -1 means newest first.
    fun view(sheet: Sheet, rows: List<List<String>>, query: String, sortBy: Int): List<Int> {
        val q = fold(query.trim())
        val found = rows.indices.filter { i ->
            q.isEmpty() || sheet.fields.indices.any { fold(show(sheet, rows[i], it)).contains(q) }
        }
        if (sortBy !in sheet.fields.indices) return found.reversed()
        return when (sheet.fields[sortBy].kind) {
            Kind.NUMBER, Kind.MONEY, Kind.CALC -> found.sortedByDescending { amount(sheet, rows[it], sortBy) ?: BigDecimal.ZERO }
            Kind.DATE -> found.sortedByDescending { rows[it].getOrElse(sortBy) { "" } }
            else -> found.sortedBy { fold(rows[it].getOrElse(sortBy) { "" }) }
        }
    }

    // CSV is both the storage format and the export. A leading quote stops spreadsheets running a cell as a formula.
    private fun risky(s: String) = s.trimStart('\\'').let { it.isNotEmpty() && it[0] in "=+-@\\t\\r" && number(it) == null }
    private fun guard(s: String) = if (risky(s)) "'$s" else s
    private fun unguard(s: String) = if (s.startsWith("'") && risky(s)) s.drop(1) else s
    private fun cell(s: String) = "\\"" + guard(s).replace("\\"", "\\"\\"") + "\\""
    private fun stored(sheet: Sheet) = sheet.fields.indices.filter { sheet.fields[it].kind != Kind.CALC }

    fun toCsv(sheet: Sheet, rows: List<List<String>>): String {
        val head = sheet.fields.map { cell(it.name) }.joinToString(",")
        val body = rows.map { row ->
            sheet.fields.indices.joinToString(",") { i ->
                cell(if (sheet.fields[i].kind == Kind.CALC) show(sheet, row, i) else row.getOrElse(i) { "" })
            }
        }
        return (listOf(head) + body).joinToString("\\r\\n") + "\\r\\n"
    }

    fun parseCsv(text: String): List<List<String>> {
        val out = ArrayList<List<String>>()
        var line = ArrayList<String>()
        val value = StringBuilder()
        var quoted = false
        var i = 0
        val source = text.removePrefix("\\uFEFF")
        // Spreadsheets in some countries separate with ";": the first line tells which.
        val sep = if (source.lineSequence().firstOrNull().orEmpty().let { ";" in it && "," !in it }) ';' else ','
        while (i < source.length) {
            val c = source[i]
            if (quoted) {
                if (c != '"') value.append(c)
                else if (source.getOrNull(i + 1) == '"') { value.append('"'); i++ }
                else quoted = false
            } else if (c == '"' && value.isEmpty()) quoted = true
            else if (c == sep) { line.add(value.toString()); value.clear() }
            else if (c == '\\n') { line.add(value.toString()); value.clear(); out.add(line); line = ArrayList() }
            else if (c != '\\r') value.append(c)
            i++
        }
        if (value.isNotEmpty() || line.isNotEmpty()) { line.add(value.toString()); out.add(line) }
        return out
    }

    // Columns are matched by field name, so data survives fields added or moved in a later version.
    fun fromCsv(sheet: Sheet, text: String): List<List<String>> {
        val lines = parseCsv(text)
        val head = lines.firstOrNull() ?: return emptyList()
        val at = sheet.fields.map { f -> head.indexOfFirst { unguard(it).trim().equals(f.name, ignoreCase = true) } }
        if (stored(sheet).none { at[it] >= 0 }) return emptyList()
        return lines.drop(1).map { line ->
            sheet.fields.indices.map { i ->
                if (sheet.fields[i].kind == Kind.CALC || at[i] < 0) "" else unguard(line.getOrElse(at[i]) { "" })
            }
        }.filter { row -> row.any { it.isNotEmpty() } }
    }
}
`;

export const recordStore = (pkg) => `package ${pkg}

import android.content.Context
import android.util.AtomicFile
import java.io.File

// One file per screen, written atomically so a crash cannot leave half a file.
class RecordStore(context: Context) {
    private val dir = context.filesDir
    private fun file(sheet: Sheet) = AtomicFile(File(dir, "records-" + sheet.id + ".csv"))

    fun load(sheet: Sheet): List<List<String>> =
        runCatching { Records.fromCsv(sheet, file(sheet).readFully().decodeToString()) }.getOrDefault(emptyList())

    fun save(sheet: Sheet, rows: List<List<String>>): Boolean = runCatching {
        val target = file(sheet)
        val out = target.startWrite()
        try {
            out.write(Records.toCsv(sheet, rows).encodeToByteArray())
            target.finishWrite(out)
        } catch (e: Exception) {
            target.failWrite(out)
            throw e
        }
    }.isSuccess
}
`;

export const recordScreens = (pkg) => `package ${pkg}

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.time.LocalDate

private const val CLOSED = -2
private const val NEW = -1

@Composable
fun SheetScreen(sheet: Sheet, back: () -> Unit) {
    val context = LocalContext.current
    val store = remember { RecordStore(context) }
    var rows by remember(sheet.id) { mutableStateOf(store.load(sheet)) }
    var editing by rememberSaveable(sheet.id) { mutableStateOf(CLOSED) }
    var query by rememberSaveable(sheet.id) { mutableStateOf("") }
    var sortBy by rememberSaveable(sheet.id) { mutableStateOf(-1) }

    fun say(text: String) = Toast.makeText(context, text, Toast.LENGTH_LONG).show()
    fun save(next: List<List<String>>) { if (store.save(sheet, next)) rows = next else say(Words.SAVEFAILED) }

    val export = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { uri ->
        if (uri != null) {
            val done = runCatching {
                context.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(Records.toCsv(sheet, rows).encodeToByteArray()) }
            }.isSuccess
            say(if (done) Words.SAVED else Words.SAVEFAILED)
        }
    }
    val import = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            val found = runCatching {
                context.contentResolver.openInputStream(uri)!!.use { Records.fromCsv(sheet, it.readBytes().decodeToString()) }
            }.getOrDefault(emptyList())
            val fresh = found.filter { it !in rows }
            if (fresh.isNotEmpty()) save(rows + fresh)
            say(Words.IMPORTED + " " + fresh.size)
        }
    }

    BackHandler { if (editing != CLOSED) editing = CLOSED else back() }

    if (editing != CLOSED) {
        Editor(
            sheet = sheet,
            start = rows.getOrNull(editing) ?: sheet.fields.map { "" },
            isNew = editing == NEW,
            cancel = { editing = CLOSED },
            delete = { save(rows.filterIndexed { i, _ -> i != editing }); editing = CLOSED },
            done = { values ->
                save(if (editing == NEW) rows + listOf(values) else rows.mapIndexed { i, r -> if (i == editing) values else r })
                editing = CLOSED
            }
        )
        return
    }

    val shown = Records.view(sheet, rows, query, sortBy)
    LazyColumn(
        Modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                TextButton(onClick = back) { Text("\\u2039 " + Words.WORK) }
                Text(sheet.title, style = MaterialTheme.typography.headlineMedium)
                Button(onClick = { editing = NEW }, modifier = Modifier.fillMaxWidth()) { Text(Words.ADD) }
                OutlinedTextField(query, { query = it }, label = { Text(Words.FIND) }, modifier = Modifier.fillMaxWidth(), singleLine = true)
                Text(Words.SORT)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(selected = sortBy == -1, onClick = { sortBy = -1 }, label = { Text(Words.NEWEST) })
                    FilterChip(selected = sortBy == 0, onClick = { sortBy = 0 }, label = { Text(sheet.fields[0].name) })
                    val day = sheet.fields.indexOfFirst { it.kind == Kind.DATE }
                    if (day > 0) FilterChip(selected = sortBy == day, onClick = { sortBy = day }, label = { Text(sheet.fields[day].name) })
                }
                Text(shown.size.toString() + " / " + rows.size)
                Records.summed(sheet).forEach { i ->
                    val visible = shown.map { rows[it] }
                    Text(sheet.fields[i].name + " \\u2211 " + Records.plain(Records.total(sheet, visible, i)), color = MaterialTheme.colorScheme.primary)
                }
                if (shown.isEmpty()) Text(Words.EMPTY)
            }
        }
        items(shown) { index ->
            val row = rows.getOrNull(index) ?: return@items
            Card(Modifier.fillMaxWidth().clickable { editing = index }) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(Records.show(sheet, row, 0), style = MaterialTheme.typography.titleMedium)
                    sheet.fields.indices.drop(1).forEach { i ->
                        val value = Records.show(sheet, row, i)
                        if (value.isNotEmpty()) Text(sheet.fields[i].name + ": " + value)
                    }
                }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { export.launch(sheet.id + "-" + LocalDate.now() + ".csv") }) { Text(Words.EXPORTCSV) }
                OutlinedButton(onClick = { import.launch(arrayOf("text/*", "application/octet-stream")) }) { Text(Words.IMPORTCSV) }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Editor(
    sheet: Sheet,
    start: List<String>,
    isNew: Boolean,
    cancel: () -> Unit,
    delete: () -> Unit,
    done: (List<String>) -> Unit,
) {
    val context = LocalContext.current
    var values by rememberSaveable { mutableStateOf(ArrayList(start)) }
    var tried by rememberSaveable { mutableStateOf(false) }
    var confirm by rememberSaveable { mutableStateOf(false) }
    var picking by rememberSaveable { mutableStateOf(-1) }
    fun set(i: Int, v: String) { values = ArrayList(values).also { it[i] = v } }
    fun open(action: String, uri: String) {
        runCatching { context.startActivity(Intent(action, Uri.parse(uri))) }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(sheet.title, style = MaterialTheme.typography.headlineMedium)
        sheet.fields.forEachIndexed { i, field ->
            val label = field.name + if (field.required) " *" else ""
            val problem = if (tried) Records.problem(field, values[i]) else null
            when (field.kind) {
                Kind.CALC -> Text(field.name + ": " + Records.show(sheet, values, i), style = MaterialTheme.typography.titleMedium)
                Kind.YESNO -> Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(label, Modifier.weight(1f))
                    Switch(values[i] == "1", { set(i, if (it) "1" else "") })
                }
                Kind.CHOICE -> Column {
                    Text(label)
                    field.choices.forEach { choice ->
                        FilterChip(selected = values[i] == choice, onClick = { set(i, if (values[i] == choice) "" else choice) }, label = { Text(choice) })
                    }
                }
                Kind.DATE -> Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(label + ": " + values[i], Modifier.weight(1f))
                    TextButton(onClick = { set(i, LocalDate.now().toString()) }) { Text(Words.TODAY) }
                    TextButton(onClick = { picking = i }) { Text(Words.PICK) }
                }
                else -> OutlinedTextField(
                    value = values[i],
                    onValueChange = { set(i, it.take(if (field.kind == Kind.LONG) 2000 else 200)) },
                    label = { Text(label) },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = field.kind != Kind.LONG,
                    minLines = if (field.kind == Kind.LONG) 3 else 1,
                    isError = problem != null,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = when (field.kind) {
                            Kind.NUMBER, Kind.MONEY -> KeyboardType.Decimal
                            Kind.PHONE -> KeyboardType.Phone
                            Kind.EMAIL -> KeyboardType.Email
                            else -> KeyboardType.Text
                        }
                    )
                )
            }
            if (problem != null) {
                val why = when (problem) {
                    Problem.REQUIRED -> Words.REQUIRED
                    Problem.NUMBER -> Words.BADNUMBER
                    Problem.DATE -> Words.BADDATE
                    Problem.EMAIL -> Words.BADEMAIL
                }
                Text(field.name + ": " + why, color = MaterialTheme.colorScheme.error)
            }
            if (field.kind == Kind.PHONE && values[i].isNotBlank()) {
                TextButton(onClick = { open(Intent.ACTION_DIAL, "tel:" + Uri.encode(values[i])) }) { Text(Words.CALL) }
            }
            if (field.kind == Kind.EMAIL && values[i].isNotBlank()) {
                TextButton(onClick = { open(Intent.ACTION_SENDTO, "mailto:" + Uri.encode(values[i], "@")) }) { Text(Words.MAIL) }
            }
        }
        Button(
            onClick = {
                tried = true
                if (sheet.fields.indices.all { Records.problem(sheet.fields[it], values[it]) == null }) done(values.map { it.trim() })
            },
            modifier = Modifier.fillMaxWidth()
        ) { Text(Words.SAVE) }
        OutlinedButton(onClick = cancel, modifier = Modifier.fillMaxWidth()) { Text(Words.CANCEL) }
        if (!isNew) TextButton(onClick = { confirm = true }) { Text(Words.REMOVE, color = MaterialTheme.colorScheme.error) }
    }

    if (confirm) AlertDialog(
        onDismissRequest = { confirm = false },
        title = { Text(Words.CONFIRMDELETE) },
        confirmButton = { TextButton(onClick = { confirm = false; delete() }) { Text(Words.REMOVE) } },
        dismissButton = { TextButton(onClick = { confirm = false }) { Text(Words.CANCEL) } }
    )

    if (picking >= 0) {
        val state = rememberDatePickerState()
        DatePickerDialog(
            onDismissRequest = { picking = -1 },
            confirmButton = {
                TextButton(onClick = {
                    state.selectedDateMillis?.let { set(picking, LocalDate.ofEpochDay(it / 86_400_000).toString()) }
                    picking = -1
                }) { Text("OK") }
            }
        ) { DatePicker(state) }
    }
}
`;

export const recordTest = (pkg) => `package ${pkg}

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.math.BigDecimal

class RecordsTest {
    private val sheet = Sheet(
        "t", "T",
        listOf(
            Field("Item", Kind.TEXT, true, emptyList(), emptyList()),
            Field("Qty", Kind.NUMBER, false, emptyList(), emptyList()),
            Field("Price", Kind.MONEY, false, emptyList(), emptyList()),
            Field("Total", Kind.CALC, false, emptyList(), listOf("f1", "f2", "*")),
        )
    )

    @Test fun calculatesAndSkipsMissingValues() {
        assertEquals("7.5", Records.show(sheet, listOf("a", "3", "2,5", ""), 3))
        assertNull(Records.calculate(sheet, listOf("a", "", "2", ""), 3))
    }

    @Test fun totals() =
        assertEquals(0, BigDecimal("5").compareTo(Records.total(sheet, listOf(listOf("a", "1", "2", ""), listOf("b", "1", "3", "")), 3)))

    @Test fun checksWhatIsTyped() {
        assertEquals(Problem.REQUIRED, Records.problem(sheet.fields[0], " "))
        assertEquals(Problem.NUMBER, Records.problem(sheet.fields[1], "x"))
        assertNull(Records.problem(sheet.fields[2], "1 200,50"))
    }

    @Test fun csvKeepsEveryValueAndDisarmsFormulas() {
        val rows = listOf(listOf("=1+1", "-2", "3", ""), listOf("a,\\"b\\"\\nc", "", "", ""), listOf("'@x", "", "", ""))
        val text = Records.toCsv(sheet, rows)
        assertEquals(true, text.contains("\\"'=1+1\\""))
        assertEquals(rows, Records.fromCsv(sheet, text))
    }

    @Test fun importMatchesColumnsByName() =
        assertEquals(listOf(listOf("x", "4", "", "")), Records.fromCsv(sheet, "qty;item\\n4;x\\n"))

    @Test fun newestFirstAndSearch() {
        val rows = listOf(listOf("Écrou", "1", "1", ""), listOf("vis", "2", "1", ""))
        assertEquals(listOf(1, 0), Records.view(sheet, rows, "", -1))
        assertEquals(listOf(0), Records.view(sheet, rows, "ecrou", -1))
    }
}
`;

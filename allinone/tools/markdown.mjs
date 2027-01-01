// Small Markdown → HTML for the bot READMEs shown as guides: headings, lists, tables, code, bold, links. Images are dropped.
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const BASE = 'https://github.com/VTLO/MTbots/tree/main/';

export function markdown(text, dir = '') {
  const inline = (s) => s.split(/(`[^`]+`)/).map((p) => (p.startsWith('`') && p.endsWith('`') && p.length > 1 ? `<code>${esc(p.slice(1, -1))}</code>`
    : esc(p).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => (url.startsWith('#') ? label : `<a href="${/^https?:/.test(url) ? url : BASE + (dir ? `${dir}/` : '') + url}" target="_blank" rel="noopener">${label}</a>`)))).join('');
  const lines = text.replace(/<picture>[\s\S]*?<\/picture>/g, '').replace(/<[^>\n]+>/g, (t) => (/^<\/?(p|a|img|br|sub|sup|details|summary|div|h\d)\b/i.test(t) ? '' : t)).split('\n');
  const out = [];
  let list = '', table = false, code = null;
  const close = () => { if (list) out.push(`</${list}>`); list = ''; if (table) out.push('</table>'); table = false; };
  for (const line of lines) {
    if (code !== null) { if (/^\s*```/.test(line)) { out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`); code = null; } else code.push(line); continue; }
    if (/^\s*```/.test(line)) { close(); code = []; continue; }
    const h = /^(#{1,4})\s+(.*)/.exec(line), li = /^\s*([-*]|\d+\.)\s+(.*)/.exec(line);
    if (h) { close(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); } else if (li) {
      const tag = /\d/.test(li[1]) ? 'ol' : 'ul';
      if (list !== tag) { close(); out.push(`<${tag}>`); list = tag; }
      out.push(`<li>${inline(li[2])}</li>`);
    } else if (/^\s*\|/.test(line)) {
      if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) continue;
      if (!table) { close(); out.push('<table>'); table = true; }
      out.push(`<tr>${line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => `<td>${inline(c.trim())}</td>`).join('')}</tr>`);
    } else if (!line.trim()) close();
    else { close(); const t = inline(line.replace(/^>\s?/, '')); if (t.trim()) out.push(`<p>${t}</p>`); }
  }
  close();
  return out.join('\n');
}

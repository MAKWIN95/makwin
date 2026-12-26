// The guides are written in a small, strict Markdown (only by us, never by users) and turned into
// HTML here. It knows headings, paragraphs, lists, check lists, tables, quotes, bold, italics,
// code, links and the tools written as {{nombre}}. Everything is escaped first.

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function linea(text: string): string {
  return esc(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+|\/[^)\s]*)\)/g, (_, words: string, to: string) =>
      to.startsWith('/') ? `<a href="${to}">${words}</a>` : `<a href="${to}" target="_blank" rel="noopener">${words}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
}

/** The address of a heading inside the page: «¿PDF, web o las dos cosas?» → «pdf-web-o-las-dos-cosas». */
export function ancla(text: string): string {
  return text
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export interface Apartado { id: string; titulo: string }

export function aHtml(source: string, tools: Record<string, string> = {}): { html: string; apartados: Apartado[] } {
  const lines = source.trim().split('\n');
  const out: string[] = [];
  const apartados: Apartado[] = [];
  let i = 0;
  const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const tool = line.match(/^\{\{([a-z-]+)\}\}$/);
    if (tool) {
      if (!(tool[1] in tools)) throw new Error(`Herramienta desconocida: ${tool[1]}`);
      out.push(tools[tool[1]]);
      i++;
      continue;
    }
    const heading = line.match(/^(##|###) (.+)$/);
    if (heading) {
      const id = ancla(heading[2]);
      if (heading[1] === '##') {
        apartados.push({ id, titulo: heading[2] });
        out.push(`<h2 id="${id}">${linea(heading[2])}</h2>`);
      } else out.push(`<h3>${linea(heading[2])}</h3>`);
      i++;
      continue;
    }
    if (line.startsWith('|')) {
      const rows: string[] = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      const wrong = body.find((row) => row.length !== head.length);
      if (wrong) throw new Error(`Tabla descuadrada: ${wrong.join(' | ')}`);
      // On a phone each row stands on its own and every cell says which column it is.
      out.push(`<div class="tabla${body.every((r) => r.length > 2 && r.slice(1).every((c) => /^(?:[\d.]+ €|\$[\d,]+)$/.test(c))) ? ' cifras' : ''}"><table><thead><tr>${head.map((c) => `<th scope="col">${linea(c)}</th>`).join('')}</tr></thead><tbody>${body
        .map((row) => `<tr>${row.map((c, n) => (n === 0 ? `<th scope="row">${linea(c)}</th>` : `<td data-de="${esc(head[n].replace(/\*/g, ''))}">${linea(c)}</td>`)).join('')}</tr>`)
        .join('')}</tbody></table></div>`);
      continue;
    }
    if (line.startsWith('>')) {
      const quoted: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) quoted.push(lines[i++].replace(/^> ?/, ''));
      const paragraphs = quoted.join('\n').split(/\n\s*\n/);
      out.push(`<blockquote>${paragraphs.map((p) => `<p>${p.split('\n').map(linea).join('<br />')}</p>`).join('')}</blockquote>`);
      continue;
    }
    if (/^- \[ \] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^- \[ \] /.test(lines[i])) items.push(lines[i++].slice(6));
      out.push(`<ul class="repaso">${items.map((item) => `<li><label><input type="checkbox" /><span>${linea(item)}</span></label></li>`).join('')}</ul>`);
      continue;
    }
    if (/^- /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^- /.test(lines[i])) items.push(lines[i++].slice(2));
      out.push(`<ul>${items.map((item) => `<li>${linea(item)}</li>`).join('')}</ul>`);
      continue;
    }
    if (/^\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\d+\. /, ''));
      out.push(`<ol>${items.map((item) => `<li>${linea(item)}</li>`).join('')}</ol>`);
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||>|- |\d+\. |\{\{)/.test(lines[i])) paragraph.push(lines[i++]);
    out.push(`<p>${linea(paragraph.join(' '))}</p>`);
  }
  return { html: out.join('\n'), apartados };
}

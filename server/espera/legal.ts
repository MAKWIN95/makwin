// The four legal pages while the site is closed (v1.1.40). The waiting room lets people make
// an account, and making one means accepting the terms and the privacy policy, so these
// must be readable without the early-access password. Same words as the site's own pages
// (client/lib/legal-texts.ts), plain HTML with the waiting room's look, no script at all.

import { LEGAL_DOCS, LEGAL_TEXTS, LEGAL_UPDATED, type LegalBlock, type LegalDoc } from '../../client/lib/legal-texts';

export const LEGAL_PATHS = new Set(LEGAL_DOCS.map((doc) => `/${doc}`));

export type LegalOwner = { name: string; taxId: string; address: string; email: string };

const esc = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function filled(text: string, owner: LegalOwner): string {
  return text
    .split(/(\{name\}|\{taxId\}|\{address\}|\{email\})/)
    .map((part) => {
      const key = part.match(/^\{(name|taxId|address|email)\}$/)?.[1] as keyof LegalOwner | undefined;
      if (!key) return esc(part);
      const value = owner[key];
      if (!value) return '<em>pendiente</em>';
      return key === 'email' ? `<a href="mailto:${esc(value)}">${esc(value)}</a>` : esc(value);
    })
    .join('');
}

function block(b: LegalBlock, owner: LegalOwner): string {
  if ('h' in b) return `<h2${b.id ? ` id="${esc(b.id)}"` : ''}>${esc(b.h)}</h2>`;
  if ('p' in b) return `<p>${filled(b.p, owner)}</p>`;
  if ('ul' in b) {
    const items = b.ul
      // A tax id or address not given yet is left out rather than shown as missing.
      .filter((item) => !(item.includes('{taxId}') && !owner.taxId) && !(item.includes('{address}') && !owner.address))
      .map((item) => `<li>${filled(item, owner)}</li>`)
      .join('');
    return `<ul>${items}</ul>`;
  }
  const head = b.table.head.map((cell) => `<th>${esc(cell)}</th>`).join('');
  const rows = b.table.rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('');
  return `<div class="legal-table"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

/** In Spanish, or in English for everybody who does not read Spanish. */
export function paginaLegal(doc: LegalDoc, owner: LegalOwner, lengua: 'es' | 'en' = 'es'): string {
  const texts = LEGAL_TEXTS[lengua], en = lengua === 'en';
  const text = texts[doc];
  const updated = new Date(`${LEGAL_UPDATED}T12:00:00Z`).toLocaleDateString(en ? 'en-US' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
  const nav = LEGAL_DOCS.map((d) => `<a href="/${d}"${d === doc ? ' aria-current="page"' : ''}>${esc(texts[d].short)}</a>`).join('');
  return `<!doctype html>
<html lang="${lengua}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(text.title)} · makwin</title>
<meta name="robots" content="noindex" />
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48" />
<link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml" />
<link rel="stylesheet" href="/espera/espera.css" />
<script src="/theme-boot.js"></script>
</head>
<body>
<main class="legal">
  <a class="legal-back" href="/">← ${en ? 'Back' : 'Volver'}</a>
  <nav class="legal-nav" aria-label="${en ? 'Legal texts' : 'Textos legales'}">${nav}</nav>
  <h1>${esc(text.title)}</h1>
  <p class="legal-date">${en ? 'Updated' : 'Actualizado el'} ${esc(updated)}</p>
  <p class="legal-intro">${filled(text.intro, owner)}</p>
  ${text.blocks.map((b) => block(b, owner)).join('\n  ')}
</main>
</body>
</html>`;
}

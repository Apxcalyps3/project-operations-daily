/**
 * cramSheetExport.js
 * Generates compact, ink-friendly printable/downloadable HTML cram sheets
 * from Flashcards using renderMathFormulaToHtml (pure white background, crisp black text).
 */

import { MATH_FORMULA_EXPORT_CSS, renderMathFormulaToHtml } from './mathFormulaParser.js';
import { APP_RELEASE_VERSION } from '../../shared/releaseNotes.js';

export function buildCramSheetHtml({ cards = [], title = 'CIE Cram Sheet', subtitle = '' } = {}) {
  const groups = ['OPRE', 'OPMA', 'ERGO']
    .map((course) => ({ course, items: cards.filter((c) => c.course === course) }))
    .filter((g) => g.items.length > 0);

  const sectionsHtml = groups
    .map(
      (g) => `
    <section class="group">
      <h2>${renderMathFormulaToHtml(g.course)} (${g.items.length})</h2>
      <div class="grid">
        ${g.items
          .map(
            (c) => `
        <article class="card">
          <div class="meta-line">${renderMathFormulaToHtml(c.subtopic || c.course)} · ${renderMathFormulaToHtml(c.kind || 'CARD')}</div>
          <div class="front">${renderMathFormulaToHtml(c.front)}</div>
          <div class="back">${renderMathFormulaToHtml(c.back)}</div>
          ${c.note ? `<div class="note">${renderMathFormulaToHtml(c.note)}</div>` : ''}
        </article>`
          )
          .join('')}
      </div>
    </section>`
    )
    .join('\n');

  const safeTitle = String(title).replace(/[<>]/g, '');
  const safeSub = String(subtitle).replace(/[<>]/g, '');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Operations Daily — ${safeTitle}</title>
<style>
  @page { margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    margin: 18px;
    background: #ffffff;
    color: #111111;
    line-height: 1.38;
  }
  header { border-bottom: 2px solid #111111; padding-bottom: 8px; margin-bottom: 12px; }
  h1 { font-size: 1.08rem; margin: 0 0 3px; letter-spacing: 0.05em; }
  .sub { font-size: 0.74rem; color: #374151; margin: 0; }
  h2 {
    font-size: 0.85rem;
    letter-spacing: 0.08em;
    border-bottom: 1px solid #111111;
    padding-bottom: 2px;
    margin: 14px 0 8px;
    break-after: avoid;
  }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
  .card {
    border: 1px solid #9ca3af;
    border-radius: 4px;
    padding: 7px 9px;
    break-inside: avoid;
    page-break-inside: avoid;
    background: #ffffff;
  }
  .meta-line { font-size: 0.62rem; color: #4b5563; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2px; }
  .front { font-weight: 700; font-size: 0.78rem; color: #111111; margin-bottom: 3px; }
  .back { font-size: 0.74rem; color: #111111; line-height: 1.65; overflow-wrap: anywhere; }
  .note { font-size: 0.66rem; color: #374151; margin-top: 3px; border-top: 1px dashed #d1d5db; padding-top: 2px; }
  ${MATH_FORMULA_EXPORT_CSS}
  @media print {
    body { margin: 0; }
    .no-print { display: none !important; }
  }
  @media (max-width: 640px) {
    .grid { grid-template-columns: 1fr; }
  }
</style>
</head>
<body>
  <header>
    <h1>OPERATIONS DAILY — ${safeTitle.toUpperCase()}</h1>
    <p class="sub">POD.VER.${APP_RELEASE_VERSION} · ${cards.length} cards · ${safeSub || 'Ink-friendly offline review sheet'} · ${new Date().toISOString().slice(0, 10)}</p>
  </header>
  ${sectionsHtml || '<p>No cards matched this cram sheet selection.</p>'}
</body>
</html>`;
}

export function downloadCramSheetHtml(options) {
  const html = buildCramSheetHtml(options);
  const slug = String(options?.scope || 'due').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `operations-daily-cram-sheet-${slug}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function printCramSheet(options) {
  const html = buildCramSheetHtml(options);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } finally {
      setTimeout(() => iframe.remove(), 1200);
    }
  }, 150);
}

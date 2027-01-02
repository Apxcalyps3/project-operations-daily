import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MathFormula from '../common/MathFormula';
import { MATH_FORMULA_EXPORT_CSS, renderMathFormulaToHtml } from '../../utils/mathFormulaParser';
import { DownloadIcon, FormulaIcon } from '../common/PodIcons';
import { FORMULA_BANK } from '../../services/formulaBank';
import { getFormulaSubtopic, normalizeFormulaCourse } from '../../services/flashcardEngine';
import { ACTIVE_QUIZ_EVENT, getActiveOngoingQuiz } from '../../services/quiz/quizSessionStore';
import { APP_RELEASE_VERSION } from '../../../shared/releaseNotes';
import {
  Z_CRITICAL_TABLE,
  Z_CUMULATIVE_TABLE,
  T_TABLE,
  CHI2_TABLE,
  F_TABLE_005,
  SPC_CONSTANTS_TABLE,
  TVM_RATES,
  getTvmFactorTable,
  linearInterpolate,
} from '../../services/examReferenceTables';

const COURSE_TABS = ['ALL', 'OPRE', 'OPMA', 'ERGO'];
const TABLE_TABS = [
  { id: 'Z', label: 'Z-TABLE' },
  { id: 'T', label: 't-TABLE' },
  { id: 'CHI2', label: 'χ²-TABLE' },
  { id: 'F', label: 'F-TABLE (α=.05)' },
  { id: 'SPC', label: 'SPC CONSTANTS' },
  { id: 'TVM', label: 'TVM FACTORS' },
];

const renderSafeTopic = (str) => renderMathFormulaToHtml(str);

const escapeCsvCell = (value) => {
  const s = String(value ?? '').replace(/\{([^}]*)\}/g, '($1)');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const getActiveLookupTables = (activeTable, tvmRate) => {
  switch (activeTable) {
    case 'Z':
      return {
        slug: 'z',
        title: 'Standard Normal (Z) Lookup Tables',
        tables: [
          { caption: 'STANDARD NORMAL CRITICAL VALUES (Z)', table: Z_CRITICAL_TABLE },
          { caption: 'CUMULATIVE NORMAL REFERENCE Φ(z) = P(Z ≤ z)', table: Z_CUMULATIVE_TABLE },
        ],
      };
    case 'T':
      return {
        slug: 't',
        title: "Student's t Critical Values",
        tables: [
          { caption: "STUDENT'S t CRITICAL VALUES (TWO-TAILED α; HALVE α FOR ONE-TAILED)", table: T_TABLE },
        ],
      };
    case 'CHI2':
      return {
        slug: 'chi2',
        title: 'Chi-Square (χ²) Critical Values',
        tables: [
          { caption: 'CHI-SQUARE (χ²) UPPER-TAIL CRITICAL VALUES', table: CHI2_TABLE },
        ],
      };
    case 'F':
      return {
        slug: 'f-005',
        title: 'F-Distribution Critical Values (α = 0.05)',
        tables: [
          { caption: 'F-DISTRIBUTION CRITICAL VALUES (α = 0.05)', table: F_TABLE_005 },
        ],
      };
    case 'SPC':
      return {
        slug: 'spc-constants',
        title: 'SPC Control Chart Constants',
        tables: [
          { caption: 'SPC CONTROL CHART CONSTANTS (X̄–R, X̄–s, σ̂ = R̄ / d₂)', table: SPC_CONSTANTS_TABLE },
        ],
      };
    case 'TVM':
      return {
        slug: `tvm-${tvmRate}pct`,
        title: `Discrete Compounding Factors (i = ${tvmRate}%)`,
        tables: [
          { caption: `DISCRETE COMPOUNDING FACTORS — i = ${tvmRate}%`, table: getTvmFactorTable(tvmRate) },
        ],
      };
    default:
      return {
        slug: 'z',
        title: 'Standard Normal (Z) Lookup Tables',
        tables: [
          { caption: 'STANDARD NORMAL CRITICAL VALUES (Z)', table: Z_CRITICAL_TABLE },
          { caption: 'CUMULATIVE NORMAL REFERENCE Φ(z) = P(Z ≤ z)', table: Z_CUMULATIVE_TABLE },
        ],
      };
  }
};

const buildLookupTablesHtmlDocument = (title, tableEntries) => {
  const sectionsHtml = tableEntries
    .map(
      ({ caption, table }) => `
    <section class="tbl-section">
      <h2>${renderSafeTopic(caption)}</h2>
      <table>
        <thead>
          <tr>${table.headers.map((h) => `<th>${renderMathFormulaToHtml(h)}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${table.rows
            .map(
              (row) => `<tr>${row.map((cell) => `<td>${renderSafeTopic(cell)}</td>`).join('')}</tr>`
            )
            .join('\n          ')}
        </tbody>
      </table>
    </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Operations Daily — ${renderSafeTopic(title).replace(/<[^>]+>/g, '')}</title>
<style>
  body { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; margin: 22px; color: #111; background: #fff; line-height: 1.4; }
  h1 { font-size: 1.2rem; margin: 0 0 4px; letter-spacing: 0.05em; color: #111; }
  .meta { font-size: 0.78rem; color: #333; margin-bottom: 16px; }
  .tbl-section { margin: 18px 0; break-inside: avoid; }
  h2 { font-size: 0.88rem; margin: 0 0 8px; padding-bottom: 3px; border-bottom: 2px solid #111; color: #111; letter-spacing: 0.06em; }
  table { width: 100%; border-collapse: collapse; font-size: 0.8rem; background: #fff; color: #111; }
  th, td { border: 1px solid #333; padding: 5px 8px; text-align: center; background: #fff; color: #111; }
  th { font-weight: 800; background: #f3f4f6; }
  tbody tr:nth-child(even) td { background: #fafafa; }
  ${MATH_FORMULA_EXPORT_CSS}
  @media print { body { margin: 10mm; } th { background: #efefef !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <h1>OPERATIONS DAILY — ${renderSafeTopic(title)}</h1>
  <div class="meta">POD.VER.${APP_RELEASE_VERSION} · Exported ${new Date().toISOString().slice(0, 10)}</div>
  ${sectionsHtml}
</body>
</html>`;
};

const LookupTableView = ({ table, query, caption }) => {
  const q = String(query || '').trim().toLowerCase();
  const rows = q
    ? table.rows.filter((r) => r.some((cell) => String(cell).toLowerCase().includes(q)))
    : table.rows;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {caption && (
        <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--neon)' }}>
          {caption}
        </div>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table className="exam-ref-table">
          <thead>
            <tr>
              {table.headers.map((h) => (
                <th key={h}><MathFormula text={h} /></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={table.headers.length} style={{ textAlign: 'center', color: 'var(--text-dim)' }}>
                  No matching rows
                </td>
              </tr>
            ) : (
              rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>{cell}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const FormulaSheetButton = () => {
  const [open, setOpen] = useState(false);
  const [ongoingQuiz, setOngoingQuiz] = useState(() => getActiveOngoingQuiz());
  const [modalTab, setModalTab] = useState('FORMULAS'); // 'FORMULAS' | 'TABLES'
  const [activeTable, setActiveTable] = useState('Z');
  const [tvmRate, setTvmRate] = useState(10);
  const [tableQuery, setTableQuery] = useState('');
  const [interpOpen, setInterpOpen] = useState(false);
  const [interpX1, setInterpX1] = useState('');
  const [interpY1, setInterpY1] = useState('');
  const [interpX2, setInterpX2] = useState('');
  const [interpY2, setInterpY2] = useState('');
  const [interpX, setInterpX] = useState('');
  const [course, setCourse] = useState('ALL');
  const [subtopic, setSubtopic] = useState('ALL');
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);

  const quizOngoing = Boolean(ongoingQuiz);
  const allowTablesOnly = Boolean(quizOngoing && ongoingQuiz?.config?.allowReferenceTables);
  const isLocked = quizOngoing && !allowTablesOnly;
  const effectiveTab = allowTablesOnly ? 'TABLES' : modalTab;

  useEffect(() => {
    const sync = () => {
      const q = getActiveOngoingQuiz();
      setOngoingQuiz(q);
      if (q && !q.config?.allowReferenceTables) {
        setOpen(false);
      } else if (q && q.config?.allowReferenceTables) {
        setModalTab('TABLES');
      }
    };
    sync();
    window.addEventListener(ACTIVE_QUIZ_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ACTIVE_QUIZ_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const normalizedFormulas = useMemo(
    () =>
      FORMULA_BANK.map((item) => ({
        ...item,
        courseKey: normalizeFormulaCourse(item.course),
        subtopicKey: getFormulaSubtopic(item),
      })),
    []
  );

  const availableSubtopics = useMemo(() => {
    const inCourse =
      course === 'ALL'
        ? normalizedFormulas
        : normalizedFormulas.filter((item) => item.courseKey === course);
    return Array.from(new Set(inCourse.map((item) => item.subtopicKey).filter(Boolean))).sort(
      (a, b) => a.localeCompare(b)
    );
  }, [course, normalizedFormulas]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return normalizedFormulas.filter((item) => {
      if (course !== 'ALL' && item.courseKey !== course) return false;
      if (subtopic !== 'ALL' && item.subtopicKey !== subtopic) return false;
      if (!q) return true;
      return `${item.topic} ${item.formula} ${item.note || ''} ${item.courseKey} ${item.subtopicKey}`
        .toLowerCase()
        .includes(q);
    });
  }, [course, normalizedFormulas, query, subtopic]);

  const handleDownloadHtml = () => {
    const groups = ['OPRE', 'OPMA', 'ERGO']
      .map((key) => ({ key, items: filtered.filter((it) => it.courseKey === key) }))
      .filter((g) => g.items.length > 0);
    const label = course === 'ALL' ? 'all' : course.toLowerCase();
    const sectionsHtml = groups
      .map(
        (g) => `
      <section class="group">
        <h2>${renderSafeTopic(g.key)}</h2>
        <div class="grid">
          ${g.items
            .map(
              (it) => `
          <article class="card">
            <div class="topic">${renderSafeTopic(it.topic)}</div>
            <div class="expr">${renderMathFormulaToHtml(it.formula)}</div>
            ${it.note ? `<div class="note">${renderSafeTopic(it.note)}</div>` : ''}
          </article>`
            )
            .join('')}
        </div>
      </section>`
      )
      .join('\n');

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Operations Daily — Formula Cheat Sheet (${renderSafeTopic(course).replace(/<[^>]+>/g, '')})</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; margin: 24px; color: #111; background: #fff; line-height: 1.45; }
  h1 { font-size: 1.25rem; margin: 0 0 4px; letter-spacing: 0.06em; }
  .meta { font-size: 0.8rem; color: #4b5563; margin-bottom: 18px; }
  h2 { font-size: 0.95rem; border-bottom: 2px solid #043628; padding-bottom: 4px; margin: 20px 0 10px; color: #043628; letter-spacing: 0.08em; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 10px; }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; break-inside: avoid; }
  .topic { font-weight: 700; font-size: 0.84rem; margin-bottom: 4px; }
  .expr { font-weight: 700; font-size: 0.94rem; color: #065f46; text-transform: none; overflow-wrap: anywhere; line-height: 2.05; }
  .note { font-size: 0.76rem; color: #475569; margin-top: 5px; }
  ${MATH_FORMULA_EXPORT_CSS}
  @media print { body { margin: 10mm; } .grid { grid-template-columns: repeat(2, 1fr); } }
</style>
</head>
<body>
  <h1>OPERATIONS DAILY — FORMULA CHEAT SHEET (${renderSafeTopic(course)})</h1>
  <div class="meta">POD.VER.${APP_RELEASE_VERSION} · ${filtered.length} formulas · Exported ${new Date().toISOString().slice(0, 10)}</div>
  ${sectionsHtml || '<p>No matching formulas.</p>'}
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `operations-daily-formula-sheet-${label}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTableCsv = () => {
    const { slug, tables } = getActiveLookupTables(activeTable, tvmRate);
    const csvBlocks = tables.map(({ caption, table }) => {
      const headerLine = table.headers.map(escapeCsvCell).join(',');
      const rowLines = table.rows.map((row) => row.map(escapeCsvCell).join(','));
      return [escapeCsvCell(caption), headerLine, ...rowLines].join('\n');
    });
    const csv = `\uFEFF${csvBlocks.join('\n\n')}\n`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `operations-daily-${slug}-table.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllTablesHtml = () => {
    const allEntries = [
      ...getActiveLookupTables('Z', tvmRate).tables,
      ...getActiveLookupTables('T', tvmRate).tables,
      ...getActiveLookupTables('CHI2', tvmRate).tables,
      ...getActiveLookupTables('F', tvmRate).tables,
      ...getActiveLookupTables('SPC', tvmRate).tables,
      ...getActiveLookupTables('TVM', tvmRate).tables,
    ];
    const html = buildLookupTablesHtmlDocument('ALL EXAM LOOKUP TABLES', allEntries);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'operations-daily-lookup-tables.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintActiveTable = () => {
    const { title, tables } = getActiveLookupTables(activeTable, tvmRate);
    const html = buildLookupTablesHtmlDocument(title, tables);
    try {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        iframe.remove();
        window.print();
        return;
      }
      doc.open();
      doc.write(html);
      doc.close();
      const cleanup = () => {
        window.setTimeout(() => {
          iframe.remove();
        }, 500);
      };
      iframe.contentWindow.focus();
      iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });
      window.setTimeout(() => {
        try {
          iframe.contentWindow.print();
        } catch {
          window.print();
        }
        window.setTimeout(() => iframe.remove(), 4000);
      }, 60);
    } catch {
      window.print();
    }
  };

  return (
    <>
      <button
        type="button"
        className="top-help-btn"
        onClick={() => {
          if (isLocked) return;
          if (allowTablesOnly) setModalTab('TABLES');
          setOpen(true);
        }}
        disabled={isLocked}
        aria-disabled={isLocked}
        aria-label={
          isLocked
            ? 'Formula Cheat Sheet locked during active Quizzer session'
            : allowTablesOnly
              ? 'Open Exam Reference Tables (open-table quiz mode)'
              : 'Open Formula Cheat Sheet & Reference Tables'
        }
        title={
          isLocked
            ? 'Formula Cheat Sheet is locked during an active Quizzer session'
            : allowTablesOnly
              ? 'Lookup Tables enabled (Formulas remain locked)'
              : 'Formula Cheat Sheet & Reference Tables'
        }
        style={isLocked ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
      >
        <FormulaIcon className="top-help-svg" />
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={allowTablesOnly ? 'Exam Reference Lookup Tables' : 'Formula Cheat Sheet & Reference Tables'}
            className="formula-sheet-backdrop"
            onClick={() => setOpen(false)}
          >
            <div
              className="retro-window formula-sheet-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="retro-window-header formula-sheet-header"
                style={{ justifyContent: 'space-between', gap: '10px' }}
              >
                <div
                  className="window-title formula-sheet-title"
                  style={{
                    flex: '1 1 160px',
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span className="formula-sheet-title-full">
                    {allowTablesOnly ? 'EXAM LOOKUP TABLES (FORMULAS LOCKED)' : `FORMULA CHEAT SHEET — POD.VER.${APP_RELEASE_VERSION}`}
                  </span>
                  <span className="formula-sheet-title-short">
                    {allowTablesOnly ? 'LOOKUP TABLES' : 'FORMULA SHEET'}
                  </span>
                </div>
                <div
                  style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0 }}
                  className="formula-sheet-no-print"
                >
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={effectiveTab === 'TABLES' ? handleDownloadTableCsv : handleDownloadHtml}
                    aria-label={
                      effectiveTab === 'TABLES'
                        ? 'Download active lookup table as CSV'
                        : 'Download Formula Cheat Sheet as HTML'
                    }
                    style={{ fontSize: '0.7rem', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    <DownloadIcon /> DOWNLOAD
                  </button>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={effectiveTab === 'TABLES' ? handlePrintActiveTable : () => window.print()}
                    aria-label={effectiveTab === 'TABLES' ? 'Print active lookup table' : 'Print current sheet'}
                    style={{ fontSize: '0.7rem', padding: '4px 10px' }}
                  >
                    PRINT
                  </button>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => setOpen(false)}
                    aria-label="Close Formula Cheat Sheet"
                    style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="formula-sheet-controls formula-sheet-no-print">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div className="visual-filter-bar" role="tablist" aria-label="Sheet mode">
                    {!allowTablesOnly && (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={effectiveTab === 'FORMULAS'}
                        onClick={() => setModalTab('FORMULAS')}
                        className={`visual-filter-chip ${effectiveTab === 'FORMULAS' ? 'is-active' : ''}`}
                        style={effectiveTab === 'FORMULAS' ? { background: 'var(--neon)', color: 'var(--on-neon)' } : undefined}
                      >
                        FORMULAS ({normalizedFormulas.length})
                      </button>
                    )}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveTab === 'TABLES'}
                      onClick={() => setModalTab('TABLES')}
                      className={`visual-filter-chip ${effectiveTab === 'TABLES' ? 'is-active' : ''}`}
                      style={effectiveTab === 'TABLES' ? { background: 'var(--neon)', color: 'var(--on-neon)' } : undefined}
                    >
                      LOOKUP TABLES
                    </button>
                  </div>
                  {allowTablesOnly && (
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#f59e0b', letterSpacing: '0.06em' }}>
                      OPEN-TABLE QUIZ MODE · FORMULAS HIDDEN
                    </span>
                  )}
                </div>

                {effectiveTab === 'FORMULAS' ? (
                  <>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div className="visual-filter-bar" role="tablist" aria-label="Formula course filter">
                        {COURSE_TABS.map((tab) => {
                          const active = course === tab;
                          return (
                            <button
                              key={tab}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => {
                                setCourse(tab);
                                setSubtopic('ALL');
                              }}
                              className={`visual-filter-chip ${active ? 'is-active' : ''}`}
                              style={
                                active
                                  ? { background: 'var(--neon)', color: 'var(--on-neon)' }
                                  : undefined
                              }
                            >
                              {tab}
                            </button>
                          );
                        })}
                      </div>
                      <select
                        value={subtopic}
                        onChange={(e) => setSubtopic(e.target.value)}
                        aria-label="Filter formulas by subtopic"
                        className="pill-select"
                        style={{ fontSize: '0.72rem', padding: '4px 28px 4px 10px', minHeight: '30px' }}
                      >
                        <option value="ALL">ALL TOPICS</option>
                        {availableSubtopics.map((topic) => (
                          <option key={topic} value={topic}>{topic.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>

                    <input
                      ref={searchRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search formula, topic, or note..."
                      aria-label="Search formulas"
                      className="pill-input"
                      style={{ width: '100%', fontSize: '0.82rem', padding: '7px 12px' }}
                    />

                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', letterSpacing: '0.08em' }}>
                      SHOWING {filtered.length} OF {normalizedFormulas.length} FORMULAS
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div className="visual-filter-bar" role="tablist" aria-label="Lookup table selector">
                        {TABLE_TABS.map((t) => {
                          const active = activeTable === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setActiveTable(t.id)}
                              className={`visual-filter-chip ${active ? 'is-active' : ''}`}
                              style={active ? { background: 'var(--neon)', color: 'var(--on-neon)' } : undefined}
                            >
                              {t.label}
                            </button>
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                        {activeTable === 'TVM' && (
                          <select
                            value={tvmRate}
                            onChange={(e) => setTvmRate(Number(e.target.value))}
                            aria-label="Select TVM interest rate"
                            className="pill-select"
                            style={{ fontSize: '0.72rem', padding: '4px 28px 4px 10px', minHeight: '30px' }}
                          >
                            {TVM_RATES.map((r) => (
                              <option key={r} value={r}>i = {r}%</option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          className="pill-btn"
                          onClick={handleDownloadAllTablesHtml}
                          aria-label="Download all lookup tables as HTML"
                          style={{ fontSize: '0.7rem', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                        >
                          <DownloadIcon /> ALL TABLES (.HTML)
                        </button>
                      </div>
                    </div>
                    <input
                      ref={searchRef}
                      type="search"
                      value={tableQuery}
                      onChange={(e) => setTableQuery(e.target.value)}
                      placeholder="Filter rows (e.g., 95%, df=10, n=5)..."
                      aria-label="Filter lookup table rows"
                      className="pill-input"
                      style={{ width: '100%', fontSize: '0.82rem', padding: '7px 12px' }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                        <button
                          type="button"
                          className="pill-btn"
                          aria-expanded={interpOpen}
                          onClick={() => setInterpOpen((prev) => !prev)}
                          style={{
                            fontSize: '0.7rem',
                            padding: '4px 10px',
                            background: interpOpen ? 'var(--neon)' : undefined,
                            color: interpOpen ? 'var(--on-neon)' : undefined,
                          }}
                        >
                          {interpOpen ? '▾ LINEAR INTERPOLATION' : '▸ LINEAR INTERPOLATION'}
                        </button>
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-dim)', letterSpacing: '0.06em' }}>
                          FOR t, χ², F, AND TVM TABLE ROWS
                        </span>
                      </div>
                      {interpOpen && (() => {
                        const allFilled = [interpX1, interpY1, interpX2, interpY2, interpX].every((v) => String(v).trim() !== '');
                        const interpRes = allFilled ? linearInterpolate(interpX1, interpY1, interpX2, interpY2, interpX) : null;
                        return (
                          <div
                            className="solver-info-box"
                            style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px 12px' }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                              <span style={{ fontSize: '0.76rem' }}>
                                <MathFormula text="y = y_1 + \frac{x − x_1}{x_2 − x_1} (y_2 − y_1)" />
                              </span>
                              <button
                                type="button"
                                className="pill-btn"
                                style={{ fontSize: '0.66rem', padding: '2px 8px' }}
                                onClick={() => {
                                  setInterpX1('');
                                  setInterpY1('');
                                  setInterpX2('');
                                  setInterpY2('');
                                  setInterpX('');
                                }}
                              >
                                CLEAR
                              </button>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(72px, 1fr))', gap: '6px' }}>
                              {[
                                ['x₁', interpX1, setInterpX1],
                                ['y₁', interpY1, setInterpY1],
                                ['x₂', interpX2, setInterpX2],
                                ['y₂', interpY2, setInterpY2],
                                ['x', interpX, setInterpX],
                              ].map(([lbl, val, setter]) => (
                                <label key={lbl} style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.7rem', fontWeight: 700 }}>
                                  <span>{lbl}</span>
                                  <input
                                    type="number"
                                    step="any"
                                    className="pill-input"
                                    style={{ width: '100%', padding: '4px 6px', fontSize: '0.78rem' }}
                                    value={val}
                                    onChange={(e) => setter(e.target.value)}
                                    placeholder={lbl}
                                  />
                                </label>
                              ))}
                            </div>
                            {interpRes && interpRes.error && (
                              <div style={{ fontSize: '0.72rem', color: '#f59e0b', fontWeight: 700 }}>
                                {interpRes.error}
                              </div>
                            )}
                            {interpRes && !interpRes.error && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.74rem' }}>
                                <div>
                                  <strong>y = <span style={{ color: 'var(--neon)' }}>{Number(interpRes.y.toFixed(6))}</span></strong>
                                  {interpRes.isExtrapolation && (
                                    <span style={{ marginLeft: '8px', color: '#f59e0b', fontWeight: 700 }}>
                                      (EXTRAPOLATION: x outside [x₁, x₂])
                                    </span>
                                  )}
                                </div>
                                <div style={{ color: 'var(--text-dim)', fontFamily: 'monospace', fontSize: '0.7rem', wordBreak: 'break-word' }}>
                                  {interpRes.stepText}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </>
                )}
              </div>

              {effectiveTab === 'FORMULAS' ? (
                <div className="formula-sheet-list">
                  {filtered.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-dim)' }}>
                      NO MATCHING FORMULAS
                    </div>
                  ) : (
                    filtered.map((item) => (
                      <article key={item.id} className="formula-sheet-item">
                        <div className="formula-sheet-item-head">
                          <span className="formula-sheet-topic">
                            <MathFormula text={item.topic} />
                          </span>
                          <span className="formula-sheet-course">{item.courseKey}</span>
                        </div>
                        <div className="formula-sheet-expr">
                          <MathFormula text={item.formula} />
                        </div>
                        {item.note && (
                          <div className="formula-sheet-note">
                            <MathFormula text={item.note} />
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              ) : (
                <div className="formula-sheet-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {activeTable === 'Z' && (
                    <>
                      <LookupTableView
                        table={Z_CRITICAL_TABLE}
                        query={tableQuery}
                        caption="STANDARD NORMAL CRITICAL VALUES (Z)"
                      />
                      <LookupTableView
                        table={Z_CUMULATIVE_TABLE}
                        query={tableQuery}
                        caption="CUMULATIVE NORMAL REFERENCE Φ(z) = P(Z ≤ z)"
                      />
                    </>
                  )}
                  {activeTable === 'T' && (
                    <LookupTableView
                      table={T_TABLE}
                      query={tableQuery}
                      caption="STUDENT'S t CRITICAL VALUES (TWO-TAILED α; HALVE α FOR ONE-TAILED)"
                    />
                  )}
                  {activeTable === 'CHI2' && (
                    <LookupTableView
                      table={CHI2_TABLE}
                      query={tableQuery}
                      caption="CHI-SQUARE (χ²) UPPER-TAIL CRITICAL VALUES"
                    />
                  )}
                  {activeTable === 'F' && (
                    <LookupTableView
                      table={F_TABLE_005}
                      query={tableQuery}
                      caption="F-DISTRIBUTION CRITICAL VALUES (α = 0.05)"
                    />
                  )}
                  {activeTable === 'SPC' && (
                    <LookupTableView
                      table={SPC_CONSTANTS_TABLE}
                      query={tableQuery}
                      caption="SPC CONTROL CHART CONSTANTS (X̄–R, X̄–s, σ̂ = R̄ / d₂)"
                    />
                  )}
                  {activeTable === 'TVM' && (
                    <LookupTableView
                      table={getTvmFactorTable(tvmRate)}
                      query={tableQuery}
                      caption={`DISCRETE COMPOUNDING FACTORS — i = ${tvmRate}%`}
                    />
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default FormulaSheetButton;

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Parses CSV, TSV (Excel/Sheets), or whitespace-delimited matrix text into rows of strings.
 */
export function parseCsvMatrix(rawText = '') {
  const lines = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return lines
    .map((line) => {
      if (line.includes('\t')) return line.split('\t').map((c) => c.trim());
      if (line.includes(',')) return line.split(',').map((c) => c.trim());
      if (line.includes(';')) return line.split(';').map((c) => c.trim());
      return line.split(/\s+/).map((c) => c.trim());
    })
    .filter((row) => row.length > 0);
}

/**
 * Reusable PASTE CSV button + inline fallback modal when clipboard permission is unavailable/denied.
 */
const CsvPasteButton = ({
  onApply,
  label = 'PASTE CSV',
  title = 'Paste CSV / TSV matrix data from clipboard or inline box',
  modalTitle = 'PASTE CSV / TABLE DATA',
  placeholder = 'Paste rows from Excel, Sheets, or CSV (e.g.\n10, 20, 30\n15, 25, 35)',
  className = 'retro-btn retro-btn--sm',
  style = {},
}) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [hint, setHint] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const readClipboardDirect = async () => {
    if (!navigator?.clipboard?.readText) return null;
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Clipboard read timed out')), 1200)
    );
    return Promise.race([navigator.clipboard.readText(), timeout]);
  };

  const handleOpenAndTryClipboard = async () => {
    setHint('');
    let permissionState = 'prompt';
    try {
      if (navigator?.permissions?.query) {
        const status = await navigator.permissions.query({ name: 'clipboard-read' });
        permissionState = status?.state || 'prompt';
      }
    } catch {
      permissionState = 'unavailable';
    }

    if (permissionState === 'granted') {
      try {
        const text = await readClipboardDirect();
        if (text && text.trim()) {
          const rows = parseCsvMatrix(text);
          if (rows.length > 0) {
            onApply?.(text, rows);
            return;
          }
        }
        setDraft(text || '');
        setHint('Clipboard was empty — paste your CSV/TSV rows below.');
      } catch {
        setHint('Clipboard read failed — paste your CSV/TSV rows manually below (Ctrl+V).');
      }
    } else {
      setHint('Paste your CSV/TSV rows below (Ctrl+V), or click "TRY CLIPBOARD".');
    }
    setOpen(true);
  };

  const handleTryClipboardFromModal = async () => {
    setHint('');
    if (!navigator?.clipboard?.readText) {
      setHint('Clipboard API unavailable in this browser — paste manually with Ctrl+V.');
      return;
    }
    try {
      const text = await readClipboardDirect();
      if (text && text.trim()) {
        setDraft(text);
        setHint('Loaded from clipboard — review and click APPLY DATA.');
      } else {
        setHint('Clipboard is empty — paste manually with Ctrl+V.');
      }
    } catch {
      setHint('Clipboard permission denied or unavailable — paste manually with Ctrl+V.');
    }
  };

  const handleApplyDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setHint('Please paste at least one row before applying.');
      return;
    }
    const rows = parseCsvMatrix(trimmed);
    if (!rows.length) {
      setHint('Could not parse any rows from input.');
      return;
    }
    onApply?.(trimmed, rows);
    setOpen(false);
    setDraft('');
    setHint('');
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpenAndTryClipboard}
        title={title}
        className={className}
        style={style}
      >
        {label}
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={modalTitle}
            onClick={() => setOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 9999,
            }}
          >
            <div
              className="retro-window"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(540px, 94vw)', height: 'auto', maxHeight: '85vh' }}
            >
              <div className="retro-window-header" style={{ justifyContent: 'space-between', gap: '8px' }}>
                <span className="window-title">{modalTitle}</span>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => setOpen(false)}
                  aria-label="Close paste modal"
                  style={{ padding: '2px 10px', fontSize: '0.8rem' }}
                >
                  ×
                </button>
              </div>
              <div className="retro-window-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '14px' }}>
                {hint && (
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>{hint}</div>
                )}
                <textarea
                  rows={7}
                  value={draft}
                  autoFocus
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (hint) setHint('');
                  }}
                  placeholder={placeholder}
                  aria-label="CSV or TSV table data input"
                  className="pill-input"
                  style={{ width: '100%', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', padding: '10px', resize: 'vertical' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={handleTryClipboardFromModal}
                    style={{ padding: '6px 12px', fontSize: '0.72rem' }}
                  >
                    TRY CLIPBOARD
                  </button>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" className="pill-btn" onClick={() => setOpen(false)} style={{ padding: '6px 14px', fontSize: '0.76rem' }}>
                      CANCEL
                    </button>
                    <button
                      type="button"
                      className="retro-btn retro-btn--primary"
                      onClick={handleApplyDraft}
                      style={{ padding: '6px 16px', fontSize: '0.76rem' }}
                    >
                      APPLY DATA
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default CsvPasteButton;

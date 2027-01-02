import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SOLVER_ROUTE_MAP, SOLVER_LABEL_MAP, getSolverCourse } from '../../services/solverRoutes';
import { VISUAL_MODULE_META } from '../../services/visual/visualModulesRegistry';
import { CHALLENGE_TRACK_SLUGS } from '../../services/challengeRoutes';
import { REFERENCES_CATALOG } from '../../services/referencesCatalog';

const STATIC_ITEMS = [
  ['HOME', '/'],
  ['SOLVERS HUB', '/solver'],
  ['VISUALS HUB', '/visuals'],
  ['FLASHCARDS', '/flashcards'],
  ['DAILY CHALLENGES', '/challenge'],
  ['CHALLENGE STATS', '/challenge/stats'],
  ['CHALLENGE LEADERBOARD', '/challenge/leaderboard'],
  ['BUILT-IN QUIZZER', '/quizzer'],
  ['ACHIEVEMENTS', '/achievements'],
  ['HISTORY — SOLVERS', '/history/solvers'],
  ['HISTORY — CHALLENGES', '/history/challenges'],
  ['SETTINGS — THEME', '/settings/theme'],
  ['SETTINGS — ACCOUNT', '/settings/account'],
  ['SETTINGS — REFERENCES', '/settings/references'],
  ['SETTINGS — REVIEW / FEEDBACK', '/settings/review'],
  ['SETTINGS — ABOUT', '/settings/about'],
].map(([label, to]) => ({ kind: 'PAGE', label, to }));

function buildItems() {
  const solvers = Object.keys(SOLVER_ROUTE_MAP).map((type) => ({
    kind: 'SOLVER',
    label: `${SOLVER_LABEL_MAP[type] || type} (${getSolverCourse(type)})`,
    to: SOLVER_ROUTE_MAP[type],
  }));
  const visuals = Object.values(VISUAL_MODULE_META).map((m) => ({
    kind: 'VISUAL',
    label: m.title,
    to: `/visuals/${m.slug}`,
  }));
  const challenges = Object.entries(CHALLENGE_TRACK_SLUGS).map(([track, slug]) => ({
    kind: 'CHALLENGE',
    label: `DAILY ${track.replace(/_/g, ' ')}`,
    to: `/challenge/${slug}`,
  }));
  const refs = REFERENCES_CATALOG.map((r) => ({
    kind: 'REFERENCE',
    label: r.title,
    url: r.url,
  }));
  return [...STATIC_ITEMS, ...solvers, ...visuals, ...challenges, ...refs];
}

const CommandPalette = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const items = useMemo(() => buildItems(), []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery('');
        setActive(0);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = q
      ? items.filter((it) => `${it.kind} ${it.label}`.toLowerCase().includes(q))
      : items.filter((it) => it.kind === 'PAGE' || it.kind === 'SOLVER');
    return pool.slice(0, 40);
  }, [items, query]);

  const choose = (it) => {
    setOpen(false);
    if (it.url) window.open(it.url, '_blank', 'noopener,noreferrer');
    else navigate(it.to);
  };

  const onInputKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      choose(results[active]);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={() => setOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483000,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        paddingTop: '12vh',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="retro-window"
        style={{ width: 'min(620px, 92vw)', maxHeight: '70vh', display: 'flex', flexDirection: 'column' }}
      >
        <div className="retro-window-header">
          <div className="window-title">COMMAND PALETTE — CTRL+K</div>
        </div>
        <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px', minHeight: 0 }}>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKey}
            placeholder="SEARCH SOLVERS, VISUALS, CHALLENGES, REFERENCES, SETTINGS..."
            aria-label="Search the app"
            className="pill-input"
            style={{ width: '100%' }}
          />
          <ul role="listbox" style={{ listStyle: 'none', margin: 0, padding: 0, overflowY: 'auto' }}>
            {results.length === 0 && (
              <li style={{ padding: '10px', color: 'var(--text-dim)' }}>NO MATCHES</li>
            )}
            {results.map((it, i) => (
              <li
                key={`${it.kind}-${it.label}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(it)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '8px 10px',
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  background: i === active ? 'var(--neon)' : 'transparent',
                  color: i === active ? 'var(--on-neon)' : 'var(--text-main)',
                }}
              >
                <span>{it.label}</span>
                <span style={{ opacity: 0.75, fontSize: '0.7rem' }}>{it.kind}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;

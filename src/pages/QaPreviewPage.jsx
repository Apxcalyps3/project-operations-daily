import React, { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';

const VIEWPORTS = [
  { id: 'phone', label: 'Phone (390×844)', width: 390, height: 844 },
  { id: 'tablet', label: 'Tablet (768×1024)', width: 768, height: 1024 },
  { id: 'desktop', label: 'Desktop (1280×800)', width: 1280, height: 800 },
];

const QUICK_ROUTES = [
  { label: 'Home (#/)', hash: '/' },
  { label: 'Solver (#/solver)', hash: '/solver' },
  { label: 'Flashcards (#/flashcards)', hash: '/flashcards' },
  { label: 'Quizzer (#/quizzer)', hash: '/quizzer' },
  { label: '2D Opt (#/visuals/optimization-2d)', hash: '/visuals/optimization-2d' },
  { label: 'Achievements (#/achievements)', hash: '/achievements' },
  { label: 'Challenge History (#/history/challenges)', hash: '/history/challenges' },
  { label: 'Account (#/settings/account)', hash: '/settings/account' },
];

const QaPreviewPage = () => {
  const isEmbedded = useMemo(() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  const [viewportId, setViewportId] = useState('desktop');
  const [routeHash, setRouteHash] = useState('/');

  if (isEmbedded) {
    return <Navigate to="/" replace />;
  }

  const vp = VIEWPORTS.find((v) => v.id === viewportId) || VIEWPORTS[2];
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const iframeSrc = `${baseUrl}#${routeHash}`;

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '12px',
        padding: '10px 12px 24px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: 'min(1280px, 100%)',
          padding: '8px 12px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          boxSizing: 'border-box',
          border: '1.5px solid var(--border-panel)',
          borderRadius: '8px',
          background: 'var(--bg-panel)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--neon)', marginRight: '4px' }}>
            QA VIEWPORT:
          </span>
          {VIEWPORTS.map((item) => {
            const active = item.id === viewportId;
            return (
              <button
                key={item.id}
                type="button"
                className="pill-btn"
                aria-pressed={active}
                onClick={() => setViewportId(item.id)}
                style={{
                  fontSize: '0.72rem',
                  padding: '4px 10px',
                  background: active ? 'var(--neon)' : 'transparent',
                  color: active ? 'var(--on-neon)' : 'var(--text-main)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: 'var(--text-dim)' }}>
          ROUTE:
          <select
            aria-label="Select QA preview route"
            value={routeHash}
            onChange={(e) => setRouteHash(e.target.value)}
            className="retro-select"
            style={{ fontSize: '0.74rem', padding: '4px 32px 4px 8px' }}
          >
            {QUICK_ROUTES.map((r) => (
              <option key={r.hash} value={r.hash}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        style={{
          width: '100%',
          overflowX: 'auto',
          paddingBottom: '12px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            minWidth: '100%',
            width: 'max-content',
            display: 'flex',
            justifyContent: 'center',
            padding: '0 4px',
            boxSizing: 'border-box',
          }}
        >
          <iframe
            key={iframeSrc}
            src={iframeSrc}
            title={`Operations Daily QA Preview — ${vp.label} — ${routeHash}`}
            style={{
              width: `${vp.width}px`,
              height: `${vp.height}px`,
              maxWidth: 'none',
              border: '2px solid var(--neon)',
              borderRadius: '8px',
              background: 'var(--bg-primary)',
              flexShrink: 0,
              boxSizing: 'border-box',
              boxShadow: '0 8px 28px rgba(0,0,0,0.35)',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default QaPreviewPage;

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';

const VIEWPORTS = [
  { id: 'phone', label: 'Phone', width: 390, height: 844 },
  { id: 'tablet', label: 'Tablet', width: 768, height: 1024 },
  { id: 'desktop', label: 'Desktop', width: 1280, height: 800 },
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
  const [rotated, setRotated] = useState(false);
  const [routeHash, setRouteHash] = useState('/');
  const [iframeSrcPath, setIframeSrcPath] = useState('/');
  const iframeRef = useRef(null);
  const frameWrapRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window !== 'undefined' ? Math.max(320, window.innerWidth - 36) : 1280
  );

  useEffect(() => {
    const el = frameWrapRef.current;
    if (!el) return undefined;
    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setContainerWidth(next - 8);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const iframeSrc = `${baseUrl}#${iframeSrcPath}`;

  useEffect(() => {
    if (isEmbedded) return undefined;
    const iframe = iframeRef.current;
    if (!iframe) return undefined;
    let cw = null;
    const syncFromIframe = () => {
      try {
        const raw = iframe.contentWindow?.location?.hash || '#/';
        const normalized = raw.replace(/^#/, '') || '/';
        setRouteHash((prev) => (prev === normalized ? prev : normalized));
      } catch {
        // cross-origin guard
      }
    };
    const attach = () => {
      try {
        if (cw) cw.removeEventListener('hashchange', syncFromIframe);
        cw = iframe.contentWindow;
        cw?.addEventListener('hashchange', syncFromIframe);
        syncFromIframe();
      } catch {
        // ignore
      }
    };
    iframe.addEventListener('load', attach);
    attach();
    const timer = window.setInterval(syncFromIframe, 300);
    return () => {
      window.clearInterval(timer);
      iframe.removeEventListener('load', attach);
      try {
        cw?.removeEventListener('hashchange', syncFromIframe);
      } catch {
        // ignore
      }
    };
  }, [iframeSrc, isEmbedded]);

  if (isEmbedded) {
    return <Navigate to="/" replace />;
  }

  const vp = VIEWPORTS.find((v) => v.id === viewportId) || VIEWPORTS[2];
  const isLandscape = rotated && viewportId !== 'desktop';
  const effW = isLandscape ? vp.height : vp.width;
  const effH = isLandscape ? vp.width : vp.height;
  const scale =
    containerWidth > 0 && effW + 4 > containerWidth
      ? Math.max(0.35, containerWidth / (effW + 4))
      : 1;

  const routeOptions = QUICK_ROUTES.some((r) => r.hash === routeHash)
    ? QUICK_ROUTES
    : [...QUICK_ROUTES, { label: `Current (#${routeHash})`, hash: routeHash }];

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
            const labelW = active && isLandscape ? item.height : item.width;
            const labelH = active && isLandscape ? item.width : item.height;
            return (
              <button
                key={item.id}
                type="button"
                className="pill-btn"
                aria-pressed={active}
                onClick={() => {
                  setViewportId(item.id);
                  if (item.id === 'desktop') setRotated(false);
                }}
                style={{
                  fontSize: '0.72rem',
                  padding: '4px 10px',
                  background: active ? 'var(--neon)' : 'transparent',
                  color: active ? 'var(--on-neon)' : 'var(--text-main)',
                }}
              >
                {item.label} ({labelW}×{labelH})
              </button>
            );
          })}
          <button
            type="button"
            className="pill-btn"
            disabled={viewportId === 'desktop'}
            aria-pressed={isLandscape}
            aria-label="Rotate preview orientation between portrait and landscape"
            onClick={() => setRotated((r) => !r)}
            style={{
              fontSize: '0.72rem',
              padding: '4px 10px',
              opacity: viewportId === 'desktop' ? 0.45 : 1,
              cursor: viewportId === 'desktop' ? 'not-allowed' : 'pointer',
              background: isLandscape ? 'var(--neon)' : 'transparent',
              color: isLandscape ? 'var(--on-neon)' : 'var(--text-main)',
            }}
          >
            ROTATE ↻
          </button>
          {scale < 0.999 && (
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                padding: '2px 8px',
                borderRadius: '999px',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-dim)',
              }}
            >
              SCALE: {Math.round(scale * 100)}%
            </span>
          )}
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: 'var(--text-dim)' }}>
          ROUTE:
          <select
            aria-label="Select QA preview route"
            value={routeHash}
            onChange={(e) => {
              setRouteHash(e.target.value);
              setIframeSrcPath(e.target.value);
            }}
            className="retro-select"
            style={{ fontSize: '0.74rem', padding: '4px 32px 4px 8px' }}
          >
            {routeOptions.map((r) => (
              <option key={r.hash} value={r.hash}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        ref={frameWrapRef}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          overflow: 'hidden',
          paddingBottom: '12px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: `${Math.ceil((effW + 4) * scale)}px`,
            height: `${Math.ceil((effH + 4) * scale)}px`,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            flexShrink: 0,
          }}
        >
          <iframe
            ref={iframeRef}
            key={iframeSrc}
            src={iframeSrc}
            title={`Operations Daily QA Preview — ${vp.label} (${effW}×${effH}) — ${routeHash}`}
            style={{
              width: `${effW}px`,
              height: `${effH}px`,
              maxWidth: 'none',
              border: '2px solid var(--neon)',
              borderRadius: '8px',
              background: 'var(--bg-primary)',
              flexShrink: 0,
              boxSizing: 'border-box',
              transform: `scale(${scale})`,
              transformOrigin: 'top center',
              boxShadow: '0 8px 28px rgba(0,0,0,0.35)',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default QaPreviewPage;

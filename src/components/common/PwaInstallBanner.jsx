import React from 'react';
import { usePwaInstall } from '../../hooks/usePwaInstall';

const PwaInstallBanner = () => {
  const { canInstall, isIosSafari, isStandalone, isDismissed, promptInstall, dismissBanner } =
    usePwaInstall();

  if (isStandalone || isDismissed || (!canInstall && !isIosSafari)) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Install Operations Daily App"
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 'max(14px, env(safe-area-inset-bottom))',
        transform: 'translateX(-50%)',
        zIndex: 1200,
        width: 'min(94vw, 520px)',
        background: 'var(--surface-floating)',
        border: '1px solid var(--neon)',
        boxShadow: 'var(--dialog-shadow), var(--glow-shadow)',
        borderRadius: '6px',
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        color: 'var(--text-main)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        <img
          src="/pwa-192x192.png"
          alt="Operations Daily"
          width="36"
          height="36"
          style={{
            borderRadius: '6px',
            border: '1px solid var(--border-subtle)',
            flexShrink: 0,
          }}
        />
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '0.78rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              color: 'var(--text-main)',
            }}
          >
            INSTALL OPS DAILY APP
          </div>
          <div
            style={{
              fontSize: '0.72rem',
              color: 'var(--text-dim)',
              lineHeight: 1.35,
              marginTop: '2px',
            }}
          >
            {canInstall
              ? 'Save to your home screen for quick, offline-ready access.'
              : 'Tap Share in Safari, then choose "Add to Home Screen".'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        {canInstall && (
          <button
            type="button"
            className="retro-btn"
            onClick={promptInstall}
            style={{
              padding: '6px 10px',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              borderColor: 'var(--neon)',
              whiteSpace: 'nowrap',
            }}
          >
            INSTALL
          </button>
        )}
        <button
          type="button"
          onClick={dismissBanner}
          aria-label="Dismiss install prompt"
          style={{
            background: 'transparent',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-dim)',
            borderRadius: '4px',
            padding: '5px 8px',
            fontSize: '0.75rem',
            cursor: 'pointer',
            lineHeight: 1,
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
};

export default PwaInstallBanner;

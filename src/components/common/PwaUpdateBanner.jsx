import React, { useEffect, useState } from 'react';
import { RefreshIcon } from './PodIcons';
import {
  subscribePwaUpdate,
  getPwaUpdateState,
  applyPwaUpdate,
} from '../../services/pwaUpdateService';
import {
  ACTIVE_QUIZ_EVENT,
  getActiveOngoingQuiz,
} from '../../services/quiz/quizSessionStore';

const PwaUpdateBanner = () => {
  const [updateAvailable, setUpdateAvailable] = useState(
    () => getPwaUpdateState().updateAvailable
  );
  const [dismissed, setDismissed] = useState(false);
  const [ongoingQuiz, setOngoingQuiz] = useState(() => getActiveOngoingQuiz());

  useEffect(() => {
    const unsubscribe = subscribePwaUpdate((state) => {
      setUpdateAvailable(state.updateAvailable);
    });
    const syncQuiz = () => setOngoingQuiz(getActiveOngoingQuiz());
    syncQuiz();
    window.addEventListener(ACTIVE_QUIZ_EVENT, syncQuiz);
    window.addEventListener('storage', syncQuiz);
    return () => {
      unsubscribe();
      window.removeEventListener(ACTIVE_QUIZ_EVENT, syncQuiz);
      window.removeEventListener('storage', syncQuiz);
    };
  }, []);

  if (!updateAvailable || dismissed || Boolean(ongoingQuiz)) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="New version available"
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 'max(14px, env(safe-area-inset-bottom))',
        transform: 'translateX(-50%)',
        zIndex: 1210,
        width: 'min(94vw, 460px)',
        background: 'var(--surface-floating)',
        border: '1px solid var(--neon)',
        boxShadow: 'var(--dialog-shadow), var(--glow-shadow)',
        borderRadius: '6px',
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        color: 'var(--text-main)',
      }}
    >
      <div
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '0.76rem',
          fontWeight: 800,
          letterSpacing: '0.09em',
          color: 'var(--text-main)',
          minWidth: 0,
        }}
      >
        NEW VERSION AVAILABLE
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        <button
          type="button"
          className="retro-btn retro-btn--primary retro-btn--sm"
          onClick={applyPwaUpdate}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            fontSize: '0.72rem',
            fontWeight: 800,
            letterSpacing: '0.08em',
            whiteSpace: 'nowrap',
          }}
        >
          <RefreshIcon /> REFRESH
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss update banner"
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
          ×
        </button>
      </div>
    </div>
  );
};

export default PwaUpdateBanner;

import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { RetroButton } from '../common/ui';

/**
 * SolverLockedModal
 * Pop-up shown whenever a user attempts to open a Solver or Visual while an ongoing quiz is active.
 * - mode: 'solver' | 'visual' | 'flashcards'
 * - Click mode (from hub): dismissible via Close, Escape, or backdrop click.
 * - Blocking mode (direct URL guard): routes secondary button back to /solver, /visuals, or /.
 */
const SolverLockedModal = ({
  open,
  mode = 'solver',
  itemTitle = '',
  solverTitle = '',
  ongoingQuiz = null,
  blocking = false,
  onClose,
}) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!open || blocking) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, blocking, onClose]);

  if (!open) return null;

  const isVisual = mode === 'visual';
  const isFlashcards = mode === 'flashcards';
  const resolvedTitle = itemTitle || solverTitle;
  const headerTitle = isFlashcards
    ? 'FLASHCARDS LOCKED'
    : isVisual
      ? 'VISUAL LOCKED'
      : 'SOLVER LOCKED';
  const hubRoute = isFlashcards ? '/' : isVisual ? '/visuals' : '/solver';
  const hubLabel = isFlashcards
    ? 'BACK TO HOME'
    : isVisual
      ? 'BACK TO VISUALS HUB'
      : 'BACK TO SOLVER HUB';
  const copyText = isFlashcards
    ? 'Flashcards are chained and locked while you have an active ongoing quiz to protect quiz integrity. Complete or abandon your quiz to unlock Flashcards.'
    : isVisual
      ? 'Visuals are chained and locked while you have an active ongoing quiz to protect quiz integrity. Complete or abandon your quiz to unlock all visuals.'
      : 'Solvers are chained and locked while you have an active ongoing quiz to protect quiz integrity. Complete or abandon your quiz to unlock all solvers.';

  const totalItems = Array.isArray(ongoingQuiz?.items) ? ongoingQuiz.items.length : 0;
  const answeredCount = ongoingQuiz?.userAnswers
    ? Object.values(ongoingQuiz.userAnswers).filter((v) => String(v ?? '').trim() !== '').length
    : 0;
  const quizName = ongoingQuiz?.name || 'Active Quiz';

  const handleReturnToQuiz = () => {
    if (onClose) onClose();
    navigate('/quizzer');
  };

  const handleSecondary = () => {
    if (blocking) {
      navigate(hubRoute, { replace: true });
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <div
      className="solver-locked-backdrop"
      role="presentation"
      onClick={(e) => {
        if (!blocking && e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        className="retro-window-dialog solver-locked-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="solver-locked-modal-title"
      >
        <div className="retro-window-header solver-locked-header">
          <div className="window-dots">
            <span className="window-dot solver-locked-dot" />
            <span className="window-dot solver-locked-dot" />
            <span className="window-dot solver-locked-dot" />
          </div>
          <div className="window-title" id="solver-locked-modal-title">
            {headerTitle}
          </div>
        </div>

        <div className="retro-window-body solver-locked-body">
          <div className="solver-locked-emblem" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              <circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none" />
            </svg>
          </div>

          <div className="solver-locked-heading">
            {resolvedTitle
              ? `"${resolvedTitle}" IS CURRENTLY LOCKED`
              : isFlashcards
                ? 'FLASHCARDS ARE CURRENTLY LOCKED'
                : isVisual
                  ? 'ALL VISUALS ARE CURRENTLY LOCKED'
                  : 'ALL SOLVERS ARE CURRENTLY LOCKED'}
          </div>

          <p className="solver-locked-copy">{copyText}</p>

          <div className="solver-locked-meta">
            <div className="solver-locked-meta-row">
              <span>ACTIVE QUIZ</span>
              <strong>{quizName}</strong>
            </div>
            {totalItems > 0 && (
              <div className="solver-locked-meta-row">
                <span>PROGRESS</span>
                <strong>
                  {answeredCount} / {totalItems} ANSWERED
                </strong>
              </div>
            )}
          </div>

          <div className="solver-locked-actions">
            <RetroButton variant="primary" onClick={handleReturnToQuiz}>
              RETURN TO QUIZ →
            </RetroButton>
            <RetroButton variant="secondary" onClick={handleSecondary}>
              {blocking ? hubLabel : 'CLOSE'}
            </RetroButton>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SolverLockedModal;

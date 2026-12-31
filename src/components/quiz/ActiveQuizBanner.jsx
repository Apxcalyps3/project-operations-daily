import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  getActiveOngoingQuiz,
  ACTIVE_QUIZ_EVENT,
  formatDuration,
} from '../../services/quiz/quizSessionStore';

/**
 * ActiveQuizBanner
 * Warns users when they visit Solver or Visuals pages while a quiz is still ONGOING.
 */
const ActiveQuizBanner = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [ongoingQuiz, setOngoingQuiz] = useState(() => getActiveOngoingQuiz());
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const sync = () => setOngoingQuiz(getActiveOngoingQuiz());
    sync();
    window.addEventListener(ACTIVE_QUIZ_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ACTIVE_QUIZ_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [location.pathname]);

  const isCountdown =
    ongoingQuiz?.config?.timerMode === 'COUNTDOWN' &&
    Number(ongoingQuiz?.config?.timeLimitSeconds) > 0;

  useEffect(() => {
    if (!isCountdown) return undefined;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [isCountdown]);

  const path = location.pathname || '';
  const isSolverOrVisual = path.startsWith('/solver') || path.startsWith('/visuals');
  if (!ongoingQuiz || !isSolverOrVisual) return null;

  const answeredCount = Object.values(ongoingQuiz.userAnswers || {}).filter(
    (v) => String(v ?? '').trim().length > 0
  ).length;
  const totalCount = ongoingQuiz.items?.length || 0;
  const remaining = isCountdown
    ? Math.max(
        0,
        Number(ongoingQuiz.config.timeLimitSeconds) -
          Math.floor((nowMs - (ongoingQuiz.startedAtMs || nowMs)) / 1000)
      )
    : null;
  const showCountdown = isCountdown && !ongoingQuiz.config?.hideTimer;

  return (
    <div
      role="alert"
      style={{
        width: '100%',
        maxWidth: '1060px',
        margin: '0 auto 14px',
        padding: '10px 16px',
        borderRadius: '10px',
        border: '1.5px solid var(--warning-border, #f59e0b)',
        backgroundColor: 'var(--surface-floating, rgba(4, 10, 6, 0.94))',
        boxShadow: '0 0 16px rgba(245, 158, 11, 0.2)',
        color: 'var(--text-main)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '10px',
        fontSize: '0.82rem',
        fontWeight: 700,
        letterSpacing: '0.05em',
        boxSizing: 'border-box',
      }}
    >
      <span>
        ⚠ QUIZ IN PROGRESS ({answeredCount}/{totalCount} answered
        {showCountdown ? ` · ⏳ ${formatDuration(remaining)} LEFT` : ''}) — Plug-to-Solver &amp; Visuals are locked until you mark your quiz as done.
      </span>
      <button
        type="button"
        onClick={() => navigate('/quizzer')}
        className="retro-btn"
        style={{
          padding: '6px 14px',
          fontSize: '0.76rem',
          fontWeight: 800,
          letterSpacing: '0.08em',
          whiteSpace: 'nowrap',
        }}
      >
        RETURN TO QUIZ →
      </button>
    </div>
  );
};

export default ActiveQuizBanner;

import { EditIcon } from '../common/PodIcons';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MathText from '../common/MathText';
import { formatDuration } from '../../services/quiz/quizSessionStore';
import {
  exportQuizToText,
  exportQuizToJSON,
} from '../../services/quiz/quizAlarmService';
import ShareModal from '../share/ShareModal';
import { formatCourseLabel } from '../../services/solverRoutes';

const QuizReviewView = ({ quiz, onSaveToHistory, onRename, onNewQuiz }) => {
  const navigate = useNavigate();
  const grading = quiz.grading || { score: 0, total: 0, percentage: 0, resultsById: {} };
  const items = quiz.items || [];
  const timestamps = quiz.timestamps || [];
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [shareOpen, setShareOpen] = useState(false);

  const displayName = quiz.name || `${quiz.config?.testType || 'MIXED'} Quiz`;
  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && typeof onRename === 'function') onRename(trimmed);
    setEditingName(false);
  };

  const handleOpenSolver = (item) => {
    if (!item?.solverPayload?.route) return;
    navigate(item.solverPayload.route, { state: item.solverPayload.state || {} });
  };

  const handleOpenVisual = (item) => {
    if (!item?.visualPayload?.route) return;
    navigate(item.visualPayload.route, { state: item.visualPayload.state || {} });
  };

  return (
    <div className="quiz-shell">
      {/* Score Summary */}
      <div className="retro-window quiz-window">
        <div className="retro-window-header">
          <div className="window-dots">
            <span className="window-dot" />
            <span className="window-dot" />
            <span className="window-dot" />
          </div>
          <div className="window-title">QUIZ COMPLETED — RESULTS &amp; SOLUTIONS</div>
        </div>
        <div
          className="retro-window-body"
          style={{
            padding: 'clamp(16px, 2.2vw, 24px)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div style={{ flex: '1 1 280px' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)', display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <span>✓ COMPLETED · {String(quiz.config?.testType || '').replace(/_/g, ' ')}</span>
              {quiz.savedToHistory && (
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    backgroundColor: 'rgba(104, 166, 127, 0.2)',
                    color: 'var(--neon)',
                    border: '1px solid var(--neon)',
                  }}
                >
                  ✓ AUTO-SAVED TO HISTORY
                </span>
              )}
              {quiz.timedOut && (
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    backgroundColor: 'rgba(245, 158, 11, 0.2)',
                    color: '#f59e0b',
                    border: '1px solid #f59e0b',
                  }}
                >
                  ⏱ TIME EXPIRED (AUTO-SUBMITTED)
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginTop: '8px', minWidth: 0, maxWidth: '100%' }}>
              {editingName ? (
                <>
                  <input
                    type="text"
                    maxLength={80}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                    autoFocus
                    className="pill-input quiz-input"
                    aria-label="Rename quiz"
                    style={{ width: '280px', maxWidth: '100%', minHeight: '40px', padding: '6px 10px' }}
                  />
                  <button type="button" onClick={commitRename} className="retro-btn" style={{ padding: '6px 12px', fontSize: '0.74rem', fontWeight: 800 }}>
                    SAVE
                  </button>
                  <button type="button" onClick={() => setEditingName(false)} className="pill-btn" style={{ padding: '6px 10px', fontSize: '0.74rem' }}>
                    CANCEL
                  </button>
                </>
              ) : (
                <>
                  <div
                    title={displayName}
                    style={{
                      maxWidth: '100%',
                      overflowX: 'auto',
                      whiteSpace: 'nowrap',
                      scrollbarWidth: 'thin',
                      paddingBottom: '2px',
                      fontSize: 'clamp(1.1rem, 1.5vw, 1.35rem)',
                      fontWeight: 900,
                      color: 'var(--text-main)',
                    }}
                  >
                    {displayName}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(displayName);
                      setEditingName(true);
                    }}
                    className="pill-btn quiz-no-print"
                    style={{ padding: '3px 9px', fontSize: '0.7rem', fontWeight: 700 }}
                  >
                    <EditIcon /> RENAME
                  </button>
                </>
              )}
            </div>

            <div style={{ fontSize: 'clamp(1.8rem, 3.6vw, 2.4rem)', fontWeight: 900, color: 'var(--text-main)', marginTop: '6px' }}>
              {grading.score} / {grading.total} ({grading.percentage}%)
            </div>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-dim)', marginTop: '4px' }}>
              Topics: {(quiz.config?.topicIds || []).join(', ')}
              {quiz.elapsedSeconds > 0 ? ` · Time: ${formatDuration(quiz.elapsedSeconds)}` : ''}
              {quiz.config?.timerMode === 'COUNTDOWN' && quiz.config?.timeLimitSeconds > 0
                ? ` / ${formatDuration(quiz.config.timeLimitSeconds)} limit`
                : ''}
            </div>

            {timestamps.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                {timestamps.map((ts) => (
                  <span
                    key={ts.id}
                    style={{
                      padding: '3px 9px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      border: '1px solid var(--border-panel, #333333)',
                      backgroundColor: 'var(--surface-highlight)',
                      color: 'var(--text-dim)',
                    }}
                  >
                    ⏱ {formatDuration(ts.elapsedSeconds)} — {ts.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="quiz-no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {!quiz.savedToHistory && (
              <button
                type="button"
                onClick={onSaveToHistory}
                className="retro-btn"
                style={{ padding: '10px 16px', fontSize: '0.8rem', fontWeight: 800 }}
              >
                SAVE TO HISTORY
              </button>
            )}
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="retro-btn"
              style={{ padding: '10px 14px', fontSize: '0.78rem', fontWeight: 800 }}
            >
              SHARE ↗
            </button>
            <button
              type="button"
              onClick={() => exportQuizToText(quiz, { includeSolutions: true })}
              className="retro-btn"
              style={{ padding: '10px 14px', fontSize: '0.78rem', fontWeight: 800 }}
            >
              ⬇ EXPORT .TXT
            </button>
            <button
              type="button"
              onClick={() => exportQuizToJSON(quiz, { includeSolutions: true })}
              className="pill-btn"
              style={{ padding: '10px 14px', fontSize: '0.78rem', fontWeight: 700 }}
            >
              ⬇ EXPORT JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="pill-btn"
              style={{ padding: '10px 14px', fontSize: '0.78rem', fontWeight: 700 }}
            >
              🖨 PRINT / PDF
            </button>
            <button
              type="button"
              onClick={() => navigate('/history/quizzes')}
              className="pill-btn"
              style={{ padding: '10px 14px', fontSize: '0.78rem', fontWeight: 700 }}
            >
              QUIZ HISTORY
            </button>
            <button
              type="button"
              onClick={onNewQuiz}
              className="pill-btn"
              style={{ padding: '10px 14px', fontSize: '0.78rem', fontWeight: 700 }}
            >
              + NEW QUIZ
            </button>
          </div>
        </div>
      </div>

      {/* Item Reviews */}
      {items.map((item) => {
        const res = grading.resultsById?.[item.id] || {};
        const isCorrect = Boolean(res.isCorrect);
        return (
          <div key={item.id} className="retro-window quiz-window">
            <div className="retro-window-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="window-dots">
                  <span className="window-dot" />
                  <span className="window-dot" />
                  <span className="window-dot" />
                </div>
                <span className="window-title">
                  ITEM {item.index} · {formatCourseLabel(item.course)} · {item.topicLabel.toUpperCase()}
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  color: isCorrect ? 'var(--neon)' : '#ef4444',
                }}
              >
                {isCorrect ? '✓ CORRECT' : '✗ INCORRECT'}
              </span>
            </div>

            <div className="retro-window-body" style={{ padding: 'clamp(14px, 2vw, 22px)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <pre className="quiz-prompt">
                <MathText text={item.prompt} />
              </pre>

              {/* Answer Comparison */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    border: `1.5px solid ${isCorrect ? 'var(--neon)' : '#ef4444'}`,
                    backgroundColor: isCorrect ? 'rgba(104, 166, 127, 0.14)' : 'rgba(239, 68, 68, 0.12)',
                    fontSize: 'clamp(0.92rem, 1.15vw, 1.04rem)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-dim)' }}>
                    YOUR ANSWER
                  </div>
                  <div style={{ fontWeight: 800, marginTop: '3px', color: 'var(--text-main)' }}>
                    <MathText text={res.userAnswerDisplay || 'No answer'} />
                  </div>
                </div>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--neon)',
                    backgroundColor: 'rgba(104, 166, 127, 0.14)',
                    fontSize: 'clamp(0.92rem, 1.15vw, 1.04rem)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-dim)' }}>
                    CORRECT ANSWER
                  </div>
                  <div style={{ fontWeight: 800, marginTop: '3px', color: 'var(--neon)' }}>
                    <MathText text={res.correctAnswerDisplay || item.displayAnswer} />
                  </div>
                </div>
              </div>

              {/* Complete Step-by-Step Solution */}
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-panel, #333333)',
                  backgroundColor: 'var(--surface-highlight)',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--neon)', marginBottom: '8px' }}>
                  COMPLETE SOLUTION
                </div>
                <ol className="quiz-solution-list">
                  {(item.solutionSteps || []).map((step, sIdx) => (
                    <li key={sIdx}>
                      <MathText text={step} />
                    </li>
                  ))}
                </ol>
                {res.toleranceNote && (
                  <div style={{ marginTop: '8px', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                    {res.toleranceNote}
                  </div>
                )}
              </div>

              {/* Unlocked Plug-to-Solver & Plug-to-Visual Actions */}
              <div className="quiz-no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '6px' }}>
                {item.solverPayload?.route && (
                  <button
                    type="button"
                    onClick={() => handleOpenSolver(item)}
                    className="retro-btn"
                    style={{ padding: '8px 15px', fontSize: '0.78rem', fontWeight: 800 }}
                  >
                    OPEN IN SOLVER →
                  </button>
                )}
                {item.visualPayload?.route && (
                  <button
                    type="button"
                    onClick={() => handleOpenVisual(item)}
                    className="pill-btn"
                    style={{ padding: '8px 15px', fontSize: '0.78rem', fontWeight: 800 }}
                  >
                    OPEN IN VISUAL →
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        kind="QUIZ"
        sourceData={{ quiz }}
      />
    </div>
  );
};

export default QuizReviewView;

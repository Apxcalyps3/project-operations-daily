import { EditIcon } from '../common/PodIcons';
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import MathText from '../common/MathText';
import {
  getQuizHistory,
  fetchQuizHistoryFromCloud,
  renameQuizRecord,
  deleteQuizRecord,
  clearQuizHistory,
} from '../../services/api';
import { TrashIcon } from '../common/RetroIcons';
import { exportHistoryToJSON } from '../../services/exportService';
import CourseFilterBar from '../common/CourseFilterBar';
import {
  formatDuration,
} from '../../services/quiz/quizSessionStore';
import {
  exportQuizToText,
  exportQuizToJSON,
} from '../../services/quiz/quizAlarmService';
import ShareModal from '../share/ShareModal';
import { formatCourseLabel } from '../../services/solverRoutes';

function formatDate(iso) {
  if (!iso) return 'Unknown date';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return String(iso);
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const QuizHistoryList = () => {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [testTypeFilter, setTestTypeFilter] = useState('ALL');
  const [confirmClear, setConfirmClear] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [shareQuiz, setShareQuiz] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [pinnedIds, setPinnedIds] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('pod_pinned_quiz_history') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const togglePin = (e, id) => {
    e.stopPropagation();
    const key = String(id);
    setPinnedIds((prev) => {
      const next = prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key];
      try {
        localStorage.setItem('pod_pinned_quiz_history', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleSelect = (e, id) => {
    e.stopPropagation();
    const key = String(id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleBulkExport = () => {
    const items = history.filter((rec) => selectedIds.has(String(rec.id)));
    if (!items.length) return;
    exportHistoryToJSON(items, `quiz_history_selected_${items.length}`);
  };

  const handleBulkDelete = () => {
    let latest = history;
    for (const id of selectedIds) {
      latest = deleteQuizRecord(id);
    }
    setHistory(latest);
    setSelectedIds(new Set());
  };

  useEffect(() => {
    let active = true;
    setHistory(getQuizHistory());
    fetchQuizHistoryFromCloud().then((records) => {
      if (active && Array.isArray(records)) {
        setHistory(records);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((rec) => {
      const tt = String(rec.config?.testType || 'MIXED').toUpperCase();
      if (testTypeFilter !== 'ALL' && tt !== testTypeFilter) return false;
      if (courseFilter !== 'ALL') {
        const hasCourse = (rec.items || []).some((it) => {
          const c = String(it.course || '').toUpperCase();
          const norm = c === 'OR1' || c === 'OR2' ? 'OPRE' : c === 'OM' ? 'OPMA' : c;
          return norm === courseFilter;
        });
        if (!hasCourse) return false;
      }
      if (dateFilter) {
        const dt = String(rec.completedAt || rec.savedAt || '');
        if (!dt.includes(dateFilter)) return false;
      }
      if (!q) return true;
      const topics = (rec.config?.topicIds || []).join(' ').toLowerCase();
      const name = String(rec.name || '').toLowerCase();
      return name.includes(q) || tt.toLowerCase().includes(q) || topics.includes(q);
    });
  }, [history, searchQuery, testTypeFilter, courseFilter, dateFilter]);

  const handleStartRename = (e, rec) => {
    e.stopPropagation();
    setEditingId(rec.id);
    setDraftName(rec.name || `${rec.config?.testType || 'MIXED'} Quiz`);
  };

  const handleCommitRename = (e, id) => {
    if (e && e.stopPropagation) e.stopPropagation();
    const trimmed = draftName.trim();
    if (trimmed) {
      const next = renameQuizRecord(id, trimmed);
      setHistory(next);
    }
    setEditingId(null);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    const next = deleteQuizRecord(id);
    setHistory(next);
    if (expandedId === id) setExpandedId(null);
  };

  const handleClearAll = () => {
    clearQuizHistory();
    setHistory([]);
    setExpandedId(null);
    setConfirmClear(false);
  };

  return (
    <div className="quiz-shell">
      <div className="retro-window quiz-window">
        <div className="retro-window-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="window-dots">
              <span className="window-dot" />
              <span className="window-dot" />
              <span className="window-dot" />
            </div>
            <span className="window-title">QUIZ HISTORY ({filtered.length})</span>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear((v) => !v)}
              className="pill-btn"
              style={{ fontSize: '0.72rem', padding: '4px 10px' }}
            >
              {confirmClear ? 'CANCEL CLEAR' : 'CLEAR ALL'}
            </button>
          )}
        </div>

        <div className="retro-window-body" style={{ padding: 'clamp(14px, 2vw, 20px)', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {confirmClear && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '12px 14px', borderRadius: '8px', backgroundColor: 'var(--error-bg)', border: '1.5px solid var(--error-border)', fontSize: '0.86rem' }}>
              <span>Delete all saved quizzes from history?</span>
              <button type="button" onClick={handleClearAll} className="retro-btn" style={{ padding: '6px 12px', fontSize: '0.76rem' }}>
                CONFIRM DELETE
              </button>
            </div>
          )}

          {/* Filters */}
          <CourseFilterBar
            compact
            value={courseFilter}
            onChange={setCourseFilter}
            options={[
              { id: 'ALL', label: 'ALL' },
              { id: 'OPRE', label: 'OPRE' },
              { id: 'OPMA', label: 'OPMA' },
              { id: 'ERGO', label: 'ERGO' },
            ]}
            ariaLabel="Quiz history course filter"
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or topic (e.g. Midterm, LP, QT)..."
              className="pill-input quiz-input"
              style={{ flex: '1 1 220px', minHeight: '42px', padding: '8px 12px' }}
            />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter quiz history by date"
              className="pill-input"
              style={{ padding: '8px 10px', fontSize: '0.8rem', minHeight: '42px' }}
            />
            <select
              value={testTypeFilter}
              onChange={(e) => setTestTypeFilter(e.target.value)}
              className="pill-select"
              aria-label="Filter by test type"
              style={{ padding: '9px 32px 9px 12px', fontSize: '0.82rem', fontWeight: 700, minHeight: '42px' }}
            >
              <option value="ALL">ALL TEST TYPES</option>
              <option value="MULTIPLE_CHOICE">MULTIPLE CHOICE</option>
              <option value="PROBLEM_SOLVING">PROBLEM SOLVING</option>
              <option value="IDENTIFICATION">IDENTIFICATION</option>
              <option value="TRUE_FALSE">TRUE / FALSE</option>
              <option value="MIXED">MIXED</option>
            </select>
            {selectedIds.size > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleBulkExport}
                  className="retro-btn"
                  style={{ padding: '8px 12px', fontSize: '0.74rem', fontWeight: 800, minHeight: '42px' }}
                >
                  EXPORT SELECTED ({selectedIds.size})
                </button>
                <button
                  type="button"
                  onClick={handleBulkDelete}
                  className="retro-btn"
                  style={{
                    padding: '8px 12px',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    minHeight: '42px',
                    color: 'var(--error-text)',
                    borderColor: 'var(--error-border)',
                    backgroundColor: 'var(--error-bg)',
                  }}
                >
                  DELETE SELECTED ({selectedIds.size})
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => navigate('/quizzer')}
              className="retro-btn"
              style={{ padding: '9px 14px', fontSize: '0.78rem', fontWeight: 800, minHeight: '42px' }}
            >
              + NEW QUIZ
            </button>
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-dim)', fontSize: '0.94rem' }}>
              No saved quizzes yet. Complete a quiz in the Built-In Quizzer and it will auto-save here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {[...filtered]
                .sort((a, b) => Number(pinnedIds.includes(String(b.id))) - Number(pinnedIds.includes(String(a.id))))
                .map((rec) => {
                const isOpen = expandedId === rec.id;
                const isPinned = pinnedIds.includes(String(rec.id));
                const isChecked = selectedIds.has(String(rec.id));
                const g = rec.grading || { score: 0, total: rec.items?.length || 0, percentage: 0, resultsById: {} };
                const timestamps = rec.timestamps || [];
                return (
                  <div
                    key={rec.id}
                    style={{
                      borderRadius: '10px',
                      border: `1px solid ${isPinned ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                      backgroundColor: 'var(--surface-highlight)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      onClick={() => {
                        if (editingId === rec.id) return;
                        setExpandedId(isOpen ? null : rec.id);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (editingId === rec.id) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setExpandedId(isOpen ? null : rec.id);
                        }
                      }}
                      style={{
                        padding: '14px 16px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 240px', minWidth: 0 }}>
                        {editingId === rec.id ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              maxLength={80}
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                                if (e.key === 'Enter') handleCommitRename(e, rec.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="pill-input quiz-input"
                              aria-label="Rename saved quiz"
                              style={{ flex: '1 1 180px', maxWidth: '340px', minHeight: '38px', padding: '5px 10px' }}
                            />
                            <button type="button" onClick={(e) => handleCommitRename(e, rec.id)} className="retro-btn" style={{ padding: '5px 10px', fontSize: '0.72rem', fontWeight: 800 }}>
                              SAVE
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingId(null);
                              }}
                              className="pill-btn"
                              style={{ padding: '5px 9px', fontSize: '0.72rem' }}
                            >
                              CANCEL
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onClick={(e) => toggleSelect(e, rec.id)}
                              onChange={() => {}}
                              aria-label={`Select ${rec.name || 'quiz'} for bulk action`}
                              style={{ cursor: 'pointer', accentColor: 'var(--neon)', flexShrink: 0 }}
                            />
                            <button
                              type="button"
                              onClick={(e) => togglePin(e, rec.id)}
                              aria-label={isPinned ? 'Unpin quiz record' : 'Pin quiz record to top'}
                              aria-pressed={isPinned}
                              title={isPinned ? 'Unpin quiz' : 'Pin quiz to top'}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: isPinned ? 'var(--neon)' : 'var(--text-dim)',
                                cursor: 'pointer',
                                fontSize: '0.95rem',
                                padding: '0 2px',
                                lineHeight: 1,
                                flexShrink: 0,
                              }}
                            >
                              {isPinned ? '★' : '☆'}
                            </button>
                            <span style={{ fontSize: '1.02rem', fontWeight: 900, color: 'var(--text-main)' }}>
                              {rec.name || `${rec.config?.testType || 'MIXED'} Quiz`}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleStartRename(e, rec)}
                              className="pill-btn"
                              style={{ padding: '2px 8px', fontSize: '0.68rem', fontWeight: 700 }}
                            >
                              <EditIcon /> RENAME
                            </button>
                          </div>
                        )}
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dim)' }}>
                          {rec.config?.testType || 'MIXED'} · {(rec.config?.topicIds || []).join(', ')}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>
                          {formatDate(rec.completedAt || rec.savedAt)}
                          {rec.elapsedSeconds > 0 ? ` · Time: ${formatDuration(rec.elapsedSeconds)}` : ''}
                          {rec.config?.timerMode === 'COUNTDOWN' && rec.config?.timeLimitSeconds > 0
                            ? ` / ${formatDuration(rec.config.timeLimitSeconds)}`
                            : ''}
                          {rec.timedOut ? ' · ⏱ Time expired' : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '5px 11px',
                            borderRadius: '999px',
                            fontSize: '0.82rem',
                            fontWeight: 900,
                            backgroundColor: 'rgba(104, 166, 127, 0.18)',
                            color: 'var(--neon)',
                            border: '1px solid var(--neon)',
                          }}
                        >
                          {g.score}/{g.total} ({g.percentage}%)
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShareQuiz(rec);
                          }}
                          className="retro-btn retro-btn--sm"
                          style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                        >
                          SHARE ↗
                        </button>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--text-dim)' }}>
                          {isOpen ? '▲ HIDE' : '▼ REVIEW'}
                        </span>
                        <button
                          type="button"
                          aria-label="Delete quiz record"
                          onClick={(e) => handleDelete(e, rec.id)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-dim)',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'flex',
                          }}
                        >
                          <TrashIcon size={16} />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div
                        style={{
                          padding: '14px 16px 18px',
                          borderTop: '1px solid var(--border-panel, #333333)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '14px',
                        }}
                      >
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                          <button
                            type="button"
                            onClick={() => exportQuizToText(rec, { includeSolutions: true })}
                            className="retro-btn"
                            style={{ padding: '6px 12px', fontSize: '0.74rem', fontWeight: 800 }}
                          >
                            ⬇ EXPORT .TXT
                          </button>
                          <button
                            type="button"
                            onClick={() => exportQuizToJSON(rec, { includeSolutions: true })}
                            className="pill-btn"
                            style={{ padding: '6px 12px', fontSize: '0.74rem', fontWeight: 700 }}
                          >
                            ⬇ EXPORT JSON
                          </button>
                        </div>

                        {timestamps.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {timestamps.map((ts) => (
                              <span
                                key={ts.id}
                                style={{
                                  padding: '3px 9px',
                                  borderRadius: '999px',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  border: '1px solid var(--border-panel, #333333)',
                                  backgroundColor: 'rgba(0,0,0,0.2)',
                                  color: 'var(--text-dim)',
                                }}
                              >
                                ⏱ {formatDuration(ts.elapsedSeconds)} — {ts.label}
                              </span>
                            ))}
                          </div>
                        )}

                        {(rec.items || []).map((item) => {
                          const r = g.resultsById?.[item.id] || {};
                          return (
                            <div
                              key={item.id}
                              style={{
                                padding: '14px',
                                borderRadius: '8px',
                                border: '1px solid var(--border-panel, #333333)',
                                backgroundColor: 'rgba(0,0,0,0.2)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '10px',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', fontWeight: 800 }}>
                                <span style={{ color: 'var(--text-dim)' }}>
                                  ITEM {item.index} · {formatCourseLabel(item.course)} · {item.topicLabel}
                                </span>
                                <span style={{ color: r.isCorrect ? 'var(--neon)' : '#ef4444' }}>
                                  {r.isCorrect ? '✓ CORRECT' : '✗ INCORRECT'}
                                </span>
                              </div>
                              <pre className="quiz-prompt">
                                <MathText text={item.prompt} />
                              </pre>
                              <div style={{ fontSize: '0.92rem', display: 'flex', flexWrap: 'wrap', gap: '18px' }}>
                                <span>
                                  <strong>Your Answer:</strong> <MathText text={r.userAnswerDisplay || 'No answer'} />
                                </span>
                                <span style={{ color: 'var(--neon)' }}>
                                  <strong>Correct:</strong> <MathText text={r.correctAnswerDisplay || item.displayAnswer} />
                                </span>
                              </div>
                              <ol className="quiz-solution-list" style={{ color: 'var(--text-dim)' }}>
                                {(item.solutionSteps || []).map((step, idx) => (
                                  <li key={idx}>
                                    <MathText text={step} />
                                  </li>
                                ))}
                              </ol>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '4px' }}>
                                {item.solverPayload?.route && (
                                  <button
                                    type="button"
                                    onClick={() => navigate(item.solverPayload.route, { state: item.solverPayload.state || {} })}
                                    className="retro-btn"
                                    style={{ padding: '6px 13px', fontSize: '0.74rem', fontWeight: 800 }}
                                  >
                                    OPEN IN SOLVER →
                                  </button>
                                )}
                                {item.visualPayload?.route && (
                                  <button
                                    type="button"
                                    onClick={() => navigate(item.visualPayload.route, { state: item.visualPayload.state || {} })}
                                    className="pill-btn"
                                    style={{ padding: '6px 13px', fontSize: '0.74rem', fontWeight: 800 }}
                                  >
                                    OPEN IN VISUAL →
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <ShareModal
        isOpen={Boolean(shareQuiz)}
        onClose={() => setShareQuiz(null)}
        kind="QUIZ"
        sourceData={shareQuiz ? { quiz: shareQuiz } : null}
      />
    </div>
  );
};

export default QuizHistoryList;

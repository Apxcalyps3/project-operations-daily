import React, { useMemo, useState } from 'react';
import {
  QUIZ_COURSES,
  QUIZ_TEST_TYPES,
  QUIZ_CONTENT_FOCUSES,
  QUIZ_TOPICS,
  getTopicsByCourse,
} from '../../services/quiz/quizTopicsRegistry';
import {
  computeQuizDiagnostics,
  buildMissedItemsQuiz,
  getWeakestTopicIds,
} from '../../services/quiz/quizDiagnosticsService';

const ITEM_PRESETS = [5, 10, 20, 50, 100, 200];
const TIMER_PRESETS = [
  { label: '15m', hours: 0, minutes: 15 },
  { label: '30m', hours: 0, minutes: 30 },
  { label: '1h', hours: 1, minutes: 0 },
  { label: '2h', hours: 2, minutes: 0 },
  { label: '6h', hours: 6, minutes: 0 },
  { label: '12h', hours: 12, minutes: 0 },
];

const QuizSetupPanel = ({ onGenerate, onStartCustomQuiz }) => {
  const [quizName, setQuizName] = useState('');
  const [selectedTopics, setSelectedTopics] = useState(() => ['LP', 'IP', 'QT', 'IC', 'ST']);
  const [testType, setTestType] = useState('MIXED');
  const [contentFocus, setContentFocus] = useState('MIXED');
  const [itemCount, setItemCount] = useState(10);
  const [timerMode, setTimerMode] = useState('UNTIMED'); // 'UNTIMED' | 'COUNTDOWN'
  const [timerHours, setTimerHours] = useState(0);
  const [timerMinutes, setTimerMinutes] = useState(30);
  const [showStopwatch, setShowStopwatch] = useState(false);
  const [hideTimer, setHideTimer] = useState(false);
  const [allowReferenceTables, setAllowReferenceTables] = useState(false);
  const [showReadiness, setShowReadiness] = useState(false);
  const [readinessCourse, setReadinessCourse] = useState('ALL');
  const [errorMsg, setErrorMsg] = useState('');

  const diagnostics = useMemo(() => computeQuizDiagnostics(), []);
  const weakestIds = useMemo(() => getWeakestTopicIds(diagnostics, 5), [diagnostics]);
  const readinessRows = useMemo(() => {
    if (readinessCourse === 'ALL') return diagnostics.topics;
    return diagnostics.topics.filter((t) => t.course === readinessCourse);
  }, [diagnostics.topics, readinessCourse]);

  const toggleTopic = (id) => {
    setErrorMsg('');
    setSelectedTopics((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const toggleCourseAll = (courseId) => {
    setErrorMsg('');
    const courseIds = getTopicsByCourse(courseId).map((t) => t.id);
    const allSelected = courseIds.every((id) => selectedTopics.includes(id));
    if (allSelected) {
      setSelectedTopics((prev) => prev.filter((id) => !courseIds.includes(id)));
    } else {
      setSelectedTopics((prev) => [...new Set([...prev, ...courseIds])]);
    }
  };

  const selectAllTopics = () => {
    setErrorMsg('');
    setSelectedTopics(QUIZ_TOPICS.map((t) => t.id));
  };

  const clearAllTopics = () => {
    setSelectedTopics([]);
  };

  const handleHoursChange = (raw) => {
    setErrorMsg('');
    const h = Math.max(0, Math.min(12, Math.floor(Number(raw) || 0)));
    setTimerHours(h);
    if (h === 12) setTimerMinutes(0);
  };

  const handleMinutesChange = (raw) => {
    setErrorMsg('');
    if (Number(timerHours) === 12) {
      setTimerMinutes(0);
      return;
    }
    const m = Math.max(0, Math.min(59, Math.floor(Number(raw) || 0)));
    setTimerMinutes(m);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedTopics.length === 0) {
      setErrorMsg('Select at least one topic to generate a quiz.');
      return;
    }
    const clamped = Math.max(1, Math.min(200, Math.round(Number(itemCount) || 10)));
    const totalSeconds =
      timerMode === 'COUNTDOWN'
        ? Math.min(12 * 3600, Math.floor(Number(timerHours) || 0) * 3600 + Math.floor(Number(timerMinutes) || 0) * 60)
        : 0;
    if (timerMode === 'COUNTDOWN' && totalSeconds < 60) {
      setErrorMsg('Set a timer between 1 minute and 12 hours.');
      return;
    }
    try {
      setErrorMsg('');
      onGenerate({
        name: quizName,
        topicIds: selectedTopics,
        testType,
        contentFocus,
        itemCount: clamped,
        showStopwatch: timerMode === 'UNTIMED' ? showStopwatch : false,
        hideTimer: timerMode === 'COUNTDOWN' ? hideTimer : false,
        allowReferenceTables,
        timerMode,
        timeLimitSeconds: totalSeconds,
      });
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to generate quiz.');
    }
  };

  const applyCieMockPreset = () => {
    setErrorMsg('');
    setQuizName('CIE 150-Item Mock Exam');
    setSelectedTopics(QUIZ_TOPICS.map((t) => t.id));
    setTestType('MULTIPLE_CHOICE');
    setContentFocus('MIXED');
    setItemCount(150);
    setTimerMode('COUNTDOWN');
    setTimerHours(3);
    setTimerMinutes(0);
  };

  const handleRetryMissed = () => {
    if (diagnostics.missedItems.length === 0) return;
    try {
      const retryQuiz = buildMissedItemsQuiz(diagnostics.missedItems, { allowReferenceTables });
      if (typeof onStartCustomQuiz === 'function') onStartCustomQuiz(retryQuiz);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to build Retry Missed Items drill.');
    }
  };

  const handleDrillWeakest = () => {
    if (weakestIds.length === 0) return;
    setErrorMsg('');
    setQuizName(`Weakest ${weakestIds.length} Topics Drill`);
    setSelectedTopics(weakestIds);
    setTestType('MIXED');
    setContentFocus('MIXED');
    setItemCount(Math.max(10, Math.min(50, weakestIds.length * 5)));
    setTimerMode('UNTIMED');
    setShowStopwatch(true);
  };

  return (
    <form onSubmit={handleSubmit} className="quiz-shell">
      <div className="retro-window quiz-window">
        <div className="retro-window-header">
          <div className="window-dots">
            <span className="window-dot" />
            <span className="window-dot" />
            <span className="window-dot" />
          </div>
          <div className="window-title">BUILT-IN QUIZZER — SETUP</div>
        </div>

        <div className="retro-window-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* Quiz Name */}
          <section>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)' }}>
                QUIZ NAME (OPTIONAL)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  onClick={applyCieMockPreset}
                  className="pill-btn"
                  style={{
                    fontSize: '0.72rem',
                    padding: '5px 12px',
                    fontWeight: 800,
                    backgroundColor: 'var(--neon)',
                    color: 'var(--on-neon)',
                  }}
                >
                  CIE 150-ITEM MOCK PRESET (3H)
                </button>
                <button
                  type="button"
                  onClick={handleRetryMissed}
                  disabled={diagnostics.missedItems.length === 0}
                  className="pill-btn"
                  title={
                    diagnostics.missedItems.length === 0
                      ? 'No missed items in Quiz History yet'
                      : `Launch drill with ${Math.min(30, diagnostics.missedItems.length)} missed items`
                  }
                  style={{
                    fontSize: '0.72rem',
                    padding: '5px 12px',
                    fontWeight: 800,
                    opacity: diagnostics.missedItems.length === 0 ? 0.48 : 1,
                    cursor: diagnostics.missedItems.length === 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  RETRY MISSED ITEMS ({diagnostics.missedItems.length})
                </button>
                <button
                  type="button"
                  onClick={handleDrillWeakest}
                  disabled={weakestIds.length === 0}
                  className="pill-btn"
                  title={
                    weakestIds.length === 0
                      ? 'Complete a quiz to unlock weakest-topic drills'
                      : `Select lowest ${weakestIds.length} accuracy topic(s)`
                  }
                  style={{
                    fontSize: '0.72rem',
                    padding: '5px 12px',
                    fontWeight: 800,
                    opacity: weakestIds.length === 0 ? 0.48 : 1,
                    cursor: weakestIds.length === 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  DRILL WEAKEST {weakestIds.length > 0 ? weakestIds.length : 5} TOPICS
                </button>
                <button
                  type="button"
                  onClick={() => setShowReadiness((v) => !v)}
                  className="pill-btn"
                  style={{ fontSize: '0.72rem', padding: '5px 12px', fontWeight: 700 }}
                >
                  {showReadiness ? 'HIDE READINESS ▲' : 'CIE READINESS ▼'}
                </button>
              </div>
            </div>

            {showReadiness && (
              <div className="readiness-panel" role="region" aria-label="CIE Readiness Breakdown">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--neon)', letterSpacing: '0.08em' }}>
                    CIE READINESS BREAKDOWN — {diagnostics.totalAttempts} ATTEMPTS · {diagnostics.overallAccuracyPct}% OVERALL
                  </div>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {['ALL', 'OPRE', 'OPMA', 'ERGO'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setReadinessCourse(c)}
                        className="pill-btn"
                        style={{
                          fontSize: '0.66rem',
                          padding: '3px 8px',
                          background: readinessCourse === c ? 'var(--neon)' : 'transparent',
                          color: readinessCourse === c ? 'var(--on-neon)' : 'var(--text-main)',
                        }}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                {readinessRows.length === 0 ? (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', padding: '8px 0' }}>
                    No quiz attempts recorded for this filter yet. Complete a quiz to populate per-topic accuracy and pacing stats.
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="exam-ref-table">
                      <thead>
                        <tr>
                          <th>Topic</th>
                          <th>Course</th>
                          <th>Accuracy</th>
                          <th>Avg Time</th>
                          <th>Items</th>
                        </tr>
                      </thead>
                      <tbody>
                        {readinessRows.map((row) => (
                          <tr key={row.topicId}>
                            <td style={{ textAlign: 'left', fontWeight: 700 }}>{row.label}</td>
                            <td>{row.course}</td>
                            <td style={{ fontWeight: 800, color: row.accuracyPct >= 75 ? 'var(--neon)' : row.accuracyPct >= 50 ? '#f59e0b' : '#ef4444' }}>
                              {row.accuracyPct}%
                            </td>
                            <td>{row.avgSecondsPerItem !== null ? `${row.avgSecondsPerItem}s/item` : '—'}</td>
                            <td>{row.correct}/{row.attempts}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
            <input
              type="text"
              maxLength={80}
              value={quizName}
              onChange={(e) => setQuizName(e.target.value)}
              placeholder="Optional custom name (e.g. Midterm Prep, OPRE Drill)"
              className="pill-input quiz-input"
              aria-label="Quiz name"
              style={{ maxWidth: '520px' }}
            />
          </section>

          {/* Topics */}
          <section>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)' }}>
                1. SELECT TOPICS ({selectedTopics.length} / {QUIZ_TOPICS.length} SELECTED)
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={selectAllTopics} className="pill-btn" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>
                  SELECT ALL
                </button>
                <button type="button" onClick={clearAllTopics} className="pill-btn" style={{ fontSize: '0.72rem', padding: '4px 10px' }}>
                  CLEAR ALL
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {QUIZ_COURSES.map((course) => {
                const topics = getTopicsByCourse(course.id);
                const allSelected = topics.every((t) => selectedTopics.includes(t.id));
                return (
                  <div
                    key={course.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-panel, #333333)',
                      backgroundColor: 'var(--surface-highlight)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-main)' }}>
                        {course.label} — {course.fullLabel} ({topics.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCourseAll(course.id)}
                        className="pill-btn"
                        style={{ fontSize: '0.7rem', padding: '3px 9px' }}
                      >
                        {allSelected ? 'CLEAR' : 'SELECT ALL'}
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {topics.map((t) => {
                        const active = selectedTopics.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleTopic(t.id)}
                            aria-pressed={active}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '999px',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: `1.5px solid ${active ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                              backgroundColor: active ? 'var(--neon)' : 'transparent',
                              color: active ? 'var(--on-neon)' : 'var(--text-main)',
                              transition: 'all 0.12s ease',
                            }}
                          >
                            {active ? '✓ ' : ''}{t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Test Type */}
          <section>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)', marginBottom: '10px' }}>
              2. SELECT TEST TYPE
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
              {QUIZ_TEST_TYPES.map((tt) => {
                const active = testType === tt.id;
                return (
                  <button
                    key={tt.id}
                    type="button"
                    onClick={() => setTestType(tt.id)}
                    aria-pressed={active}
                    style={{
                      textAlign: 'left',
                      padding: '12px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      border: `1.5px solid ${active ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                      backgroundColor: active ? 'rgba(104, 166, 127, 0.18)' : 'var(--surface-highlight)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <div style={{ fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.07em', color: active ? 'var(--neon)' : 'var(--text-main)' }}>
                      {active ? '● ' : '○ '}{tt.label}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '4px', lineHeight: 1.35 }}>
                      {tt.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Question Focus */}
          <section>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)', marginBottom: '10px' }}>
              3. QUESTION FOCUS
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
              {QUIZ_CONTENT_FOCUSES.map((cf) => {
                const active = contentFocus === cf.id;
                return (
                  <button
                    key={cf.id}
                    type="button"
                    onClick={() => setContentFocus(cf.id)}
                    aria-pressed={active}
                    style={{
                      textAlign: 'left',
                      padding: '12px',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      border: `1.5px solid ${active ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                      backgroundColor: active ? 'rgba(104, 166, 127, 0.18)' : 'var(--surface-highlight)',
                      color: 'var(--text-main)',
                    }}
                  >
                    <div style={{ fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.07em', color: active ? 'var(--neon)' : 'var(--text-main)' }}>
                      {active ? '● ' : '○ '}{cf.label}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', marginTop: '4px', lineHeight: 1.35 }}>
                      {cf.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Number of Items */}
          <section>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)', marginBottom: '10px' }}>
              4. NUMBER OF ITEMS (1–200)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              {ITEM_PRESETS.map((n) => {
                const active = Number(itemCount) === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setItemCount(n)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      border: `1.5px solid ${active ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                      backgroundColor: active ? 'var(--neon)' : 'var(--surface-highlight)',
                      color: active ? 'var(--on-neon)' : 'var(--text-main)',
                    }}
                  >
                    {n}
                  </button>
                );
              })}
              <input
                type="number"
                min={1}
                max={200}
                value={itemCount}
                onChange={(e) => setItemCount(e.target.value)}
                className="pill-input"
                aria-label="Custom number of items"
                style={{ width: '92px', textAlign: 'center', fontWeight: 800, padding: '8px 10px' }}
              />
            </div>
          </section>

          {/* Timer Settings */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)' }}>
              5. TIMER SETTINGS (OPTIONAL, UP TO 12 HOURS)
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {[
                { id: 'UNTIMED', label: 'UNTIMED' },
                { id: 'COUNTDOWN', label: 'COUNTDOWN TIMER (UP TO 12 HRS)' },
              ].map((opt) => {
                const active = timerMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setTimerMode(opt.id);
                    }}
                    aria-pressed={active}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      letterSpacing: '0.07em',
                      cursor: 'pointer',
                      border: `1.5px solid ${active ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                      backgroundColor: active ? 'rgba(104, 166, 127, 0.2)' : 'var(--surface-highlight)',
                      color: active ? 'var(--neon)' : 'var(--text-main)',
                    }}
                  >
                    {active ? '● ' : '○ '}{opt.label}
                  </button>
                );
              })}
            </div>

            {timerMode === 'UNTIMED' ? (
              <label
                style={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-panel, #333333)',
                  backgroundColor: 'var(--surface-highlight)',
                }}
              >
                <input
                  type="checkbox"
                  checked={showStopwatch}
                  onChange={(e) => setShowStopwatch(e.target.checked)}
                />
                Show elapsed stopwatch
              </label>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-panel, #333333)',
                  backgroundColor: 'var(--surface-highlight)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.8rem', fontWeight: 700 }}>
                    <input type="checkbox" checked={hideTimer} onChange={(e) => setHideTimer(e.target.checked)} /> Hide countdown timer
                  </label>
                  {TIMER_PRESETS.map((p) => {
                    const active = Number(timerHours) === p.hours && Number(timerMinutes) === p.minutes;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          setTimerHours(p.hours);
                          setTimerMinutes(p.minutes);
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontWeight: 800,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          border: `1.5px solid ${active ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                          backgroundColor: active ? 'var(--neon)' : 'transparent',
                          color: active ? 'var(--on-neon)' : 'var(--text-main)',
                        }}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    Hours (0–12):
                    <input
                      type="number"
                      min={0}
                      max={12}
                      value={timerHours}
                      onChange={(e) => handleHoursChange(e.target.value)}
                      className="pill-input"
                      aria-label="Timer hours"
                      style={{ width: '70px', textAlign: 'center', fontWeight: 800, padding: '6px 8px' }}
                    />
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    Minutes (0–59):
                    <input
                      type="number"
                      min={0}
                      max={Number(timerHours) === 12 ? 0 : 59}
                      disabled={Number(timerHours) === 12}
                      value={timerMinutes}
                      onChange={(e) => handleMinutesChange(e.target.value)}
                      className="pill-input"
                      aria-label="Timer minutes"
                      style={{ width: '70px', textAlign: 'center', fontWeight: 800, padding: '6px 8px' }}
                    />
                  </label>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                    Quiz auto-submits when the timer reaches 00:00.
                  </span>
                </div>
              </div>
            )}
            <label
              style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: 'var(--text-main)',
                cursor: 'pointer',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-panel, #333333)',
                backgroundColor: 'var(--surface-highlight)',
              }}
            >
              <input
                type="checkbox"
                checked={allowReferenceTables}
                onChange={(e) => setAllowReferenceTables(e.target.checked)}
              />
              ALLOW REFERENCE TABLES (Open-table mode: Z, t, χ², F, SPC &amp; TVM only — formulas stay locked)
            </label>
          </section>

          {errorMsg && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--error-bg)', color: 'var(--error-text)', border: '1px solid var(--error-border)', fontSize: '0.82rem', fontWeight: 700 }}>
              {errorMsg}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '6px' }}>
            <button
              type="submit"
              disabled={selectedTopics.length === 0}
              className="retro-btn"
              style={{
                padding: '12px 26px',
                fontSize: '0.9rem',
                fontWeight: 800,
                letterSpacing: '0.1em',
                opacity: selectedTopics.length === 0 ? 0.5 : 1,
                cursor: selectedTopics.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              GENERATE QUIZ →
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

export default QuizSetupPanel;

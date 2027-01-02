import { BellIcon, BellOffIcon, DownloadIcon, EditIcon } from '../common/PodIcons';
import React, { useState, useEffect, useRef } from 'react';
import MathText from '../common/MathText';
import { formatDuration } from '../../services/quiz/quizSessionStore';
import {
  playAlarmChime,
  unlockAudioContext,
  getAlarmVolume,
  setAlarmVolume,
  exportQuizToText,
  exportQuizToJSON,
} from '../../services/quiz/quizAlarmService';
import { formatCourseLabel } from '../../services/solverRoutes';

const ALARM_QUICK_PRESETS = [
  { label: '5m left', seconds: 300 },
  { label: '15m left', seconds: 900 },
  { label: '30m left', seconds: 1800 },
  { label: '1h left', seconds: 3600 },
  { label: '2h left', seconds: 7200 },
];

const QuizRunnerView = ({
  quiz,
  onAnswerChange,
  onToggleFlag,
  onMarkDone,
  onRename,
  onAbandon,
  onUpdateAlarmQueue,
  onUpdateTimestamps,
  onToggleAlarm,
}) => {
  const isCountdown =
    quiz.config?.timerMode === 'COUNTDOWN' && Number(quiz.config?.timeLimitSeconds) > 0;
  const showTimerUi = isCountdown ? !quiz.config?.hideTimer : Boolean(quiz.config?.showStopwatch);
  const [timerVisible, setTimerVisible] = useState(showTimerUi);
  const timeLimitSeconds = isCountdown ? Number(quiz.config.timeLimitSeconds) : 0;
  const alarmEnabled = quiz.alarmEnabled !== false;

  const [startMs] = useState(() => quiz.startedAtMs || Date.now() - (quiz.elapsedSeconds || 0) * 1000);
  const [elapsed, setElapsed] = useState(() => Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [alarmToast, setAlarmToast] = useState(null);
  const [alarmVolume, setAlarmVolumeState] = useState(() => getAlarmVolume());
  const [showQueueTools, setShowQueueTools] = useState(true);
  const [showNavigator, setShowNavigator] = useState(true);
  const [currentItemId, setCurrentItemId] = useState(() => quiz.items?.[0]?.id || null);
  const [newAlarmMin, setNewAlarmMin] = useState(15);
  const [newAlarmLabel, setNewAlarmLabel] = useState('');
  const [tsNote, setTsNote] = useState('');

  const autoSubmittedRef = useRef(false);
  const triggeredIdsRef = useRef(new Set());
  const alarmQueueRef = useRef(quiz.alarmQueue || []);
  const alarmEnabledRef = useRef(alarmEnabled);
  const idSeqRef = useRef(0);

  useEffect(() => {
    alarmQueueRef.current = quiz.alarmQueue || [];
  }, [quiz.alarmQueue]);

  useEffect(() => {
    alarmEnabledRef.current = alarmEnabled;
  }, [alarmEnabled]);

  useEffect(() => {
    autoSubmittedRef.current = false;
    triggeredIdsRef.current = new Set(
      (quiz.alarmQueue || []).filter((a) => a.triggered).map((a) => a.id)
    );
  }, [quiz.id, quiz.alarmQueue]);

  const items = quiz.items || [];
  const answers = quiz.userAnswers || {};
  const flaggedSet = new Set(Array.isArray(quiz.flaggedItemIds) ? quiz.flaggedItemIds : []);
  const flaggedCount = flaggedSet.size;
  const unansweredItems = items.filter((it) => String(answers[it.id] ?? '').trim().length === 0);
  const answeredCount = items.length - unansweredItems.length;
  const unansweredCount = unansweredItems.length;
  const answerPct = items.length > 0 ? Math.round((answeredCount / items.length) * 100) : 0;
  const targetPaceMin = 1.2;
  const actualPaceMin = answeredCount > 0 ? elapsed / 60 / answeredCount : null;
  const paceStatus =
    actualPaceMin === null
      ? 'WAITING'
      : actualPaceMin <= targetPaceMin * 0.9
        ? 'AHEAD'
        : actualPaceMin <= targetPaceMin * 1.1
          ? 'ON PACE'
          : 'BEHIND';
  const paceColor =
    paceStatus === 'AHEAD'
      ? 'var(--neon)'
      : paceStatus === 'ON PACE'
        ? '#f59e0b'
        : paceStatus === 'BEHIND'
          ? '#ef4444'
          : 'var(--text-dim)';
  const remaining = isCountdown ? Math.max(0, timeLimitSeconds - elapsed) : null;
  const timePct = isCountdown ? Math.max(0, Math.min(100, (remaining / timeLimitSeconds) * 100)) : 100;

  const alarmQueue = quiz.alarmQueue || [];
  const timestamps = quiz.timestamps || [];

  useEffect(() => {
    const effectiveStartMs = quiz.startedAtMs || startMs;
    const tick = () => {
      const nextElapsed = Math.max(0, Math.floor((Date.now() - effectiveStartMs) / 1000));
      setElapsed(nextElapsed);

      if (isCountdown) {
        const nextRemaining = Math.max(0, timeLimitSeconds - nextElapsed);
        // Check queued alarm checkpoints
        const qList = alarmQueueRef.current;
        let changed = false;
        const updatedQueue = qList.map((entry) => {
          if (entry.triggered || triggeredIdsRef.current.has(entry.id)) return entry;
          if (nextRemaining <= Number(entry.triggerRemainingSeconds) && nextRemaining > 0) {
            triggeredIdsRef.current.add(entry.id);
            changed = true;
            if (alarmEnabledRef.current) {
              playAlarmChime(nextRemaining <= 300 ? 'warning' : 'checkpoint');
            }
            setAlarmToast({
              label: entry.label || `${formatDuration(entry.triggerRemainingSeconds)} remaining`,
              at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            });
            return { ...entry, triggered: true, triggeredAt: new Date().toISOString() };
          }
          return entry;
        });
        if (changed && typeof onUpdateAlarmQueue === 'function') {
          onUpdateAlarmQueue(updatedQueue);
        }

        if (nextElapsed >= timeLimitSeconds && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          if (alarmEnabledRef.current) playAlarmChime('finish');
          onMarkDone(timeLimitSeconds, { timedOut: true });
        }
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [quiz.id, quiz.startedAtMs, startMs, isCountdown, timeLimitSeconds, onMarkDone, onUpdateAlarmQueue]);

  const displayName = quiz.name || `${quiz.config?.testType || 'MIXED'} Quiz`;
  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && typeof onRename === 'function') onRename(trimmed);
    setEditingName(false);
  };

  const handleFinishClick = () => {
    if (unansweredCount > 0) {
      setConfirmFinish(true);
    } else {
      if (alarmEnabled) playAlarmChime('finish');
      onMarkDone(elapsed);
    }
  };

  const scrollToItem = (itemId) => {
    setCurrentItemId(itemId);
    const el = document.getElementById(itemId);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleAddAlarm = (secondsRemaining, customLabel) => {
    if (!isCountdown || typeof onUpdateAlarmQueue !== 'function') return;
    const sec = Math.max(60, Math.min(timeLimitSeconds - 1, Math.round(Number(secondsRemaining) || 0)));
    if (!Number.isFinite(sec) || sec <= 0 || sec >= timeLimitSeconds) return;
    idSeqRef.current += 1;
    const entry = {
      id: `alm_${quiz.id}_${sec}_${idSeqRef.current}`,
      triggerRemainingSeconds: sec,
      label: String(customLabel || `${formatDuration(sec)} left`).trim().slice(0, 60),
      triggered: remaining !== null && remaining <= sec,
    };
    const next = [...alarmQueue, entry].sort(
      (a, b) => b.triggerRemainingSeconds - a.triggerRemainingSeconds
    );
    onUpdateAlarmQueue(next);
    setNewAlarmLabel('');
  };

  const handleRemoveAlarm = (id) => {
    if (typeof onUpdateAlarmQueue !== 'function') return;
    onUpdateAlarmQueue(alarmQueue.filter((a) => a.id !== id));
  };

  const handleMarkTimestamp = () => {
    if (typeof onUpdateTimestamps !== 'function') return;
    const entry = {
      id: `ts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      elapsedSeconds: elapsed,
      remainingSeconds: isCountdown ? remaining : null,
      label: tsNote.trim().slice(0, 60) || `Checkpoint #${timestamps.length + 1} (${answeredCount}/${items.length} done)`,
      recordedAt: new Date().toISOString(),
    };
    onUpdateTimestamps([...timestamps, entry]);
    setTsNote('');
  };

  const handleRemoveTimestamp = (id) => {
    if (typeof onUpdateTimestamps !== 'function') return;
    onUpdateTimestamps(timestamps.filter((t) => t.id !== id));
  };

  const countdownColor =
    remaining !== null && remaining <= 60
      ? '#ef4444'
      : remaining !== null && remaining <= 300
        ? '#f59e0b'
        : 'var(--neon)';

  return (
    <div className="quiz-shell">
      {/* Maximized Timer, Progress & Timestamp Queue Card */}
      <div className="retro-window quiz-window">
        <div className="retro-window-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <div className="window-dots">
              <span className="window-dot" />
              <span className="window-dot" />
              <span className="window-dot" />
            </div>
            <span className="window-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {displayName.toUpperCase()} — {String(quiz.config?.testType || '').replace(/_/g, ' ')}
            </span>
          </div>
          <span
            style={{
              padding: '2px 10px',
              borderRadius: '999px',
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              backgroundColor: 'rgba(245, 158, 11, 0.2)',
              color: '#f59e0b',
              border: '1px solid #f59e0b',
            }}
          >
            ● ONGOING
          </span>
        </div>

        <div className="retro-window-body quiz-timer-hero">
          {/* Name & Controls Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', flex: '1 1 220px', minWidth: 0, maxWidth: '100%' }}>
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
                    style={{ maxWidth: '340px', minHeight: '38px', padding: '6px 10px' }}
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
                  <span
                    title={displayName}
                    style={{
                      display: 'inline-block',
                      maxWidth: '100%',
                      overflowX: 'auto',
                      whiteSpace: 'nowrap',
                      scrollbarWidth: 'thin',
                      paddingBottom: '2px',
                      fontSize: 'clamp(1.02rem, 1.4vw, 1.2rem)',
                      fontWeight: 900,
                      color: 'var(--text-main)',
                    }}
                  >
                    {displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(displayName);
                      setEditingName(true);
                    }}
                    className="pill-btn"
                    style={{ padding: '3px 9px', fontSize: '0.7rem', fontWeight: 700 }}
                  >
                    <EditIcon /> RENAME
                  </button>
                </>
              )}
            </div>

            <div className="quiz-no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  unlockAudioContext();
                  if (onToggleAlarm) onToggleAlarm(!alarmEnabled);
                }}
                className="pill-btn"
                style={{
                  padding: '6px 11px',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  borderColor: alarmEnabled ? 'var(--neon)' : 'var(--border-panel, #333333)',
                  color: alarmEnabled ? 'var(--neon)' : 'var(--text-dim)',
                }}
              >
                {alarmEnabled ? (
                  <>
                    <BellIcon /> ALARM ON
                  </>
                ) : (
                  <>
                    <BellOffIcon /> ALARM OFF
                  </>
                )}
              </button>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: 'var(--text-dim)',
                  letterSpacing: '0.06em',
                }}
                title={`Alarm volume: ${Math.round(alarmVolume * 100)}%`}
              >
                VOL
                <input
                  type="range"
                  min="0.2"
                  max="1"
                  step="0.05"
                  value={alarmVolume}
                  aria-label="Quiz alarm volume"
                  onChange={(e) => {
                    unlockAudioContext();
                    const next = setAlarmVolume(e.target.value);
                    setAlarmVolumeState(next);
                  }}
                  style={{ width: '72px', accentColor: 'var(--neon)', cursor: 'pointer' }}
                />
                <span style={{ minWidth: '30px', textAlign: 'right' }}>
                  {Math.round(alarmVolume * 100)}%
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  unlockAudioContext();
                  playAlarmChime('checkpoint');
                }}
                className="pill-btn"
                style={{ padding: '6px 10px', fontSize: '0.72rem', fontWeight: 700 }}
                title="Preview alarm chime volume"
              >
                TEST ALARM
              </button>
              <button
                type="button"
                onClick={() => exportQuizToText(quiz, { includeSolutions: false })}
                className="pill-btn"
                style={{ padding: '6px 10px', fontSize: '0.72rem', fontWeight: 700 }}
                title="Export blank quiz sheet (no answers revealed)"
              >
                <DownloadIcon /> EXPORT .TXT
              </button>
              <button
                type="button"
                onClick={() => exportQuizToJSON(quiz, { includeSolutions: false })}
                className="pill-btn"
                style={{ padding: '6px 10px', fontSize: '0.72rem', fontWeight: 700 }}
                title="Export blank quiz JSON (no answers revealed)"
              >
                <DownloadIcon /> JSON
              </button>
            </div>
          </div>

          {/* Live Alarm Toast */}
          {alarmToast && (
            <div className="quiz-alarm-toast" role="status">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <BellIcon /> ALARM: {alarmToast.label} ({alarmToast.at})
              </span>
              <button type="button" className="pill-btn" onClick={() => setAlarmToast(null)} style={{ padding: '4px 10px', fontSize: '0.72rem' }}>
                DISMISS
              </button>
            </div>
          )}

          {/* Hero Timer & Progress Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
            {timerVisible && <div style={{ flex: '1 1 260px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--text-dim)', marginBottom: '2px' }}>
                {isCountdown ? 'TIME REMAINING' : 'ELAPSED TIME'}
              </div>
              <div className="quiz-timer-display" style={{ color: isCountdown ? countdownColor : 'var(--neon)' }}>
                {formatDuration(isCountdown ? remaining : elapsed)}
              </div>
              {isCountdown && (
                <div className="quiz-timer-bar-track" style={{ marginTop: '8px' }}>
                  <div
                    className="quiz-timer-bar-fill"
                    style={{ width: `${timePct}%`, backgroundColor: countdownColor }}
                  />
                </div>
              )}
            </div>}

            <div style={{ flex: '1 1 240px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-main)' }}>
                <span>PROGRESS</span>
                <span style={{ color: unansweredCount === 0 ? 'var(--neon)' : 'var(--text-main)' }}>
                  {answeredCount} / {items.length} ({answerPct}%)
                </span>
              </div>
              <div className="quiz-timer-bar-track">
                <div
                  className="quiz-timer-bar-fill"
                  style={{ width: `${answerPct}%`, backgroundColor: 'var(--neon)' }}
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>
                  🔒 Solutions, Solver &amp; Visual unlock after marking done
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setTimerVisible((v) => !v)}
                    className="pill-btn"
                    style={{ fontSize: '0.74rem', padding: '5px 11px', fontWeight: 800 }}
                  >
                    {timerVisible ? 'HIDE TIMER' : isCountdown ? 'SHOW TIMER' : 'SHOW STOPWATCH'}
                  </button>
                  {unansweredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToItem(unansweredItems[0].id)}
                    className="pill-btn"
                    style={{ fontSize: '0.74rem', padding: '5px 11px', fontWeight: 800 }}
                  >
                    NEXT UNANSWERED ↓
                  </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Timestamp Queue & Alarm Scheduler */}
          <div
            className="quiz-no-print"
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid var(--border-panel, #333333)',
              backgroundColor: 'var(--surface-highlight)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.09em', color: 'var(--neon)' }}>
                ⏱ TIMESTAMP QUEUE &amp; ALARM CHECKPOINTS ({timestamps.length} logged{isCountdown ? ` · ${alarmQueue.length} alarms` : ''})
              </span>
              <button
                type="button"
                onClick={() => setShowQueueTools((v) => !v)}
                className="pill-btn"
                style={{ fontSize: '0.7rem', padding: '3px 9px' }}
              >
                {showQueueTools ? 'HIDE' : 'SHOW'}
              </button>
            </div>

            {showQueueTools && (
              <>
                {/* Log Timestamp */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    maxLength={60}
                    value={tsNote}
                    onChange={(e) => setTsNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleMarkTimestamp();
                      }
                    }}
                    placeholder="Optional note (e.g. Finished OR I section)"
                    className="pill-input"
                    style={{ flex: '1 1 210px', minHeight: '38px', padding: '7px 12px', fontSize: 'max(14px, 0.86rem)' }}
                  />
                  <button
                    type="button"
                    onClick={handleMarkTimestamp}
                    className="retro-btn"
                    style={{ padding: '8px 14px', fontSize: '0.74rem', fontWeight: 800 }}
                  >
                    + MARK TIMESTAMP
                  </button>
                </div>

                {/* Scheduled Alarm Queue (Countdown mode) */}
                {isCountdown && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '6px', borderTop: '1px dashed var(--border-panel, #333333)' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-dim)', marginRight: '4px' }}>
                        QUEUE ALARM:
                      </span>
                      {ALARM_QUICK_PRESETS.filter((p) => p.seconds < timeLimitSeconds).map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => handleAddAlarm(p.seconds, p.label)}
                          className="pill-btn"
                          style={{ padding: '4px 9px', fontSize: '0.7rem', fontWeight: 700 }}
                        >
                          + {p.label}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, Math.floor((timeLimitSeconds - 1) / 60))}
                        value={newAlarmMin}
                        onChange={(e) => setNewAlarmMin(e.target.value)}
                        aria-label="Alarm minutes remaining"
                        className="pill-input"
                        style={{ width: '68px', textAlign: 'center', padding: '4px 6px', fontSize: '0.8rem' }}
                      />
                      <input
                        type="text"
                        maxLength={40}
                        value={newAlarmLabel}
                        onChange={(e) => setNewAlarmLabel(e.target.value)}
                        placeholder="Label"
                        className="pill-input"
                        style={{ width: '120px', padding: '4px 8px', fontSize: '0.78rem' }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleAddAlarm(
                            Math.max(1, Number(newAlarmMin) || 1) * 60,
                            newAlarmLabel || `${newAlarmMin}m remaining`
                          )
                        }
                        className="pill-btn"
                        style={{ padding: '4px 10px', fontSize: '0.7rem', fontWeight: 800, borderColor: 'var(--neon)', color: 'var(--neon)' }}
                      >
                        + ADD MIN
                      </button>
                    </div>

                    {alarmQueue.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {alarmQueue.map((alm) => (
                          <span
                            key={alm.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              border: `1px solid ${alm.triggered ? 'var(--neon)' : '#f59e0b'}`,
                              backgroundColor: alm.triggered ? 'rgba(104, 166, 127, 0.16)' : 'rgba(245, 158, 11, 0.12)',
                              color: alm.triggered ? 'var(--neon)' : 'var(--text-main)',
                            }}
                          >
                            {alm.triggered ? '✓' : <BellIcon />} {formatDuration(alm.triggerRemainingSeconds)} left · {alm.label}
                            <button
                              type="button"
                              onClick={() => handleRemoveAlarm(alm.id)}
                              aria-label="Remove alarm"
                              style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontWeight: 900, padding: 0 }}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Recorded Timestamp Log */}
                {timestamps.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '6px', borderTop: '1px dashed var(--border-panel, #333333)' }}>
                    {timestamps.map((ts) => (
                      <span
                        key={ts.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          border: '1px solid var(--border-panel, #333333)',
                          backgroundColor: 'rgba(0,0,0,0.2)',
                          color: 'var(--text-main)',
                        }}
                      >
                        ⏱ {formatDuration(ts.elapsedSeconds)}
                        {ts.remainingSeconds !== null && ts.remainingSeconds !== undefined
                          ? ` (${formatDuration(ts.remainingSeconds)} left)`
                          : ''} — {ts.label}
                        <button
                          type="button"
                          onClick={() => handleRemoveTimestamp(ts.id)}
                          aria-label="Remove timestamp"
                          style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontWeight: 900, padding: 0 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Live Pace Indicator & Question Navigator Grid (1–150+) */}
      <div className="retro-window quiz-window quiz-no-print">
        <div className="retro-window-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="window-title">
              PACE &amp; NAVIGATOR ({answeredCount}/{items.length} DONE · {flaggedCount} FLAGGED)
            </span>
            <span
              className="quiz-pace-pill"
              style={{ borderColor: paceColor, color: paceColor }}
            >
              PACE: {actualPaceMin !== null ? `${actualPaceMin.toFixed(2)}m` : '—'} / {targetPaceMin.toFixed(1)}m TARGET · {paceStatus}
            </span>
          </div>
          <button
            type="button"
            className="pill-btn"
            onClick={() => setShowNavigator((v) => !v)}
            style={{ fontSize: '0.68rem', padding: '3px 9px' }}
          >
            {showNavigator ? 'HIDE GRID ▲' : 'SHOW GRID ▼'}
          </button>
        </div>
        {showNavigator && (
          <div className="retro-window-body" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="quiz-nav-legend">
              <span><i className="quiz-nav-dot is-current" /> Current</span>
              <span><i className="quiz-nav-dot is-answered" /> Answered ({answeredCount})</span>
              <span><i className="quiz-nav-dot is-flagged" /> Flagged ({flaggedCount})</span>
              <span><i className="quiz-nav-dot" /> Unanswered ({unansweredCount})</span>
            </div>
            <div className="quiz-nav-grid" role="navigation" aria-label="Question navigator">
              {items.map((it) => {
                const isAns = String(answers[it.id] ?? '').trim().length > 0;
                const isFlag = flaggedSet.has(it.id);
                const isCur = currentItemId === it.id;
                const cls = `quiz-nav-cell${isAns ? ' is-answered' : ''}${isFlag ? ' is-flagged' : ''}${isCur ? ' is-current' : ''}`;
                return (
                  <button
                    key={it.id}
                    type="button"
                    className={cls}
                    onClick={() => scrollToItem(it.id)}
                    aria-label={`Jump to item ${it.index}${isFlag ? ' (flagged)' : ''}${isAns ? ' (answered)' : ''}`}
                    title={`Item ${it.index}: ${it.topicLabel}${isFlag ? ' • Flagged' : ''}${isAns ? ' • Answered' : ''}`}
                  >
                    {it.index}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Quiz Items */}
      {items.map((item) => {
        const val = answers[item.id] ?? '';
        const hasAnswer = String(val).trim().length > 0;
        const isFlagged = flaggedSet.has(item.id);
        return (
          <div
            key={item.id}
            id={item.id}
            onClick={() => setCurrentItemId(item.id)}
            className="retro-window quiz-window"
          >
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof onToggleFlag === 'function') onToggleFlag(item.id);
                  }}
                  aria-pressed={isFlagged}
                  className={`quiz-flag-btn${isFlagged ? ' is-flagged' : ''}`}
                >
                  {isFlagged ? '⚑ FLAGGED' : '⚐ FLAG'}
                </button>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', color: hasAnswer ? 'var(--neon)' : 'var(--text-dim)' }}>
                  {hasAnswer ? '✓ ANSWERED' : item.itemType.replace('_', ' ')}
                </span>
              </div>
            </div>

            <div className="retro-window-body" style={{ padding: 'clamp(14px, 2vw, 22px)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <pre className="quiz-prompt">
                <MathText text={item.prompt} />
              </pre>

              {/* Input Controls */}
              {item.itemType === 'MULTIPLE_CHOICE' && (
                <div className="quiz-choices-grid">
                  {(item.choices || []).map((choice) => {
                    const selected = val === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => onAnswerChange(item.id, choice.id)}
                        className="quiz-choice-btn"
                        style={{
                          border: `1.5px solid ${selected ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                          backgroundColor: selected ? 'var(--neon)' : 'var(--surface-highlight)',
                          color: selected ? 'var(--on-neon)' : 'var(--text-main)',
                        }}
                      >
                        <strong>{choice.label}.</strong> <MathText text={choice.text} />
                      </button>
                    );
                  })}
                </div>
              )}

              {item.itemType === 'TRUE_FALSE' && (
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {['TRUE', 'FALSE'].map((opt) => {
                    const selected = String(val).toUpperCase() === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onAnswerChange(item.id, opt)}
                        className="quiz-choice-btn"
                        style={{
                          minWidth: '150px',
                          textAlign: 'center',
                          fontWeight: 800,
                          letterSpacing: '0.08em',
                          border: `1.5px solid ${selected ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
                          backgroundColor: selected ? 'var(--neon)' : 'var(--surface-highlight)',
                          color: selected ? 'var(--on-neon)' : 'var(--text-main)',
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {item.itemType === 'PROBLEM_SOLVING' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '420px' }}>
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => onAnswerChange(item.id, e.target.value)}
                    placeholder="Enter number or fraction (e.g. 12.5 or 25/2)"
                    className="pill-input quiz-input"
                  />
                  {item.unit && (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Unit: {item.unit}</span>
                  )}
                </div>
              )}

              {item.itemType === 'IDENTIFICATION' && (
                <div style={{ maxWidth: '520px' }}>
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => onAnswerChange(item.id, e.target.value)}
                    placeholder="Type your answer..."
                    className="pill-input quiz-input"
                  />
                </div>
              )}

              {/* Locked Action Footer */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                  paddingTop: '10px',
                  borderTop: '1px dashed var(--border-panel, #333333)',
                }}
              >
                <button
                  type="button"
                  disabled
                  title="Mark quiz as done to unlock Solver"
                  style={{
                    padding: '7px 13px',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    border: '1px solid var(--border-panel, #333333)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-dim)',
                    cursor: 'not-allowed',
                    opacity: 0.65,
                  }}
                >
                  🔒 PLUG TO SOLVER
                </button>
                <button
                  type="button"
                  disabled
                  title="Mark quiz as done to unlock Visual"
                  style={{
                    padding: '7px 13px',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    border: '1px solid var(--border-panel, #333333)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-dim)',
                    cursor: 'not-allowed',
                    opacity: 0.65,
                  }}
                >
                  🔒 PLUG TO VISUAL
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {/* Bottom Action Bar */}
      <div
        className="quiz-no-print"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          padding: '10px 0 28px',
        }}
      >
        <button
          type="button"
          onClick={() => setConfirmAbandon(true)}
          className="pill-btn"
          style={{ padding: '11px 18px', fontSize: '0.82rem', fontWeight: 700 }}
        >
          ABANDON QUIZ
        </button>

        <button
          type="button"
          onClick={handleFinishClick}
          className="retro-btn"
          style={{ padding: '13px 26px', fontSize: '0.94rem', fontWeight: 800, letterSpacing: '0.09em' }}
        >
          ✓ MARK AS DONE &amp; REVEAL SOLUTIONS
        </button>
      </div>

      {/* Emphasized Incomplete Quiz Warning Modal */}
      {confirmFinish && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div className="retro-window-compact quiz-incomplete-modal">
            <div className="retro-window-header" style={{ backgroundColor: 'rgba(245, 158, 11, 0.22)' }}>
              <div className="window-title" style={{ color: '#fbbf24', fontWeight: 900 }}>
                ⚠ INCOMPLETE QUIZ WARNING
              </div>
            </div>
            <div className="retro-window-body" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: '1.5px solid #ef4444',
                  backgroundColor: 'rgba(239, 68, 68, 0.14)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#fbbf24' }}>
                  {unansweredCount} OF {items.length} ITEMS UNANSWERED
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-main)', marginTop: '4px' }}>
                  Completion: <strong>{answerPct}%</strong> — Skipped items will be graded as <strong>INCORRECT (0 pts)</strong>.
                </div>
                <div className="quiz-timer-bar-track" style={{ marginTop: '10px' }}>
                  <div className="quiz-timer-bar-fill" style={{ width: `${answerPct}%`, backgroundColor: '#f59e0b' }} />
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text-dim)', marginBottom: '6px' }}>
                  JUMP TO UNANSWERED ITEMS:
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {unansweredItems.slice(0, 12).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className="pill-btn"
                      onClick={() => {
                        setConfirmFinish(false);
                        scrollToItem(u.id);
                      }}
                      style={{
                        padding: '5px 10px',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        borderColor: '#f59e0b',
                        color: '#fbbf24',
                      }}
                    >
                      #{u.index}
                    </button>
                  ))}
                  {unansweredItems.length > 12 && (
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-dim)', alignSelf: 'center' }}>
                      +{unansweredItems.length - 12} more
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '10px', paddingTop: '6px' }}>
                <button
                  type="button"
                  className="retro-btn"
                  style={{ flex: '1 1 180px', padding: '11px 16px', fontWeight: 900 }}
                  onClick={() => setConfirmFinish(false)}
                >
                  ← GO BACK &amp; COMPLETE
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmFinish(false);
                    if (alarmEnabled) playAlarmChime('finish');
                    onMarkDone(elapsed);
                  }}
                  style={{
                    flex: '1 1 180px',
                    padding: '11px 16px',
                    borderRadius: '8px',
                    fontWeight: 900,
                    fontSize: '0.82rem',
                    letterSpacing: '0.06em',
                    cursor: 'pointer',
                    border: '1.5px solid #ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.24)',
                    color: '#fecaca',
                  }}
                >
                  SUBMIT INCOMPLETE ANYWAY
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Abandon Confirmation */}
      {confirmAbandon && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div className="retro-window-compact" style={{ maxWidth: '420px', width: '100%' }}>
            <div className="retro-window-header">
              <div className="window-title">ABANDON QUIZ?</div>
            </div>
            <div className="retro-window-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.5, color: 'var(--text-main)' }}>
                Are you sure you want to abandon this ongoing quiz? Your answers will not be saved.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="pill-btn" onClick={() => setConfirmAbandon(false)}>
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAbandon(false);
                    onAbandon();
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontWeight: 900,
                    fontSize: '0.82rem',
                    letterSpacing: '0.06em',
                    cursor: 'pointer',
                    border: '1.5px solid #ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.22)',
                    color: 'var(--error-text, #fca5a5)',
                  }}
                >
                  ABANDON
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizRunnerView;

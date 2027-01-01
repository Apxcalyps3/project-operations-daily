import { DownloadIcon } from '../common/PodIcons';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  RetroWindow,
  RetroButton,
  RetroChip,
  RetroMetricCard,
} from '../common/ui';
import {
  LOCAL_DATA_RESTORED_EVENT,
  getLocalDataSummary,
  exportBackupToFile,
  parseAndValidateBackup,
  restoreLocalBackup,
  clearAllLocalBackupData,
} from '../../services/localBackupService';
import { getActiveOngoingQuiz, ACTIVE_QUIZ_EVENT } from '../../services/quiz/quizSessionStore';
import { evaluateAchievements } from '../../services/achievements/achievementEngine';
import { ACHIEVEMENTS_UPDATED_EVENT } from '../../services/achievements/achievementStore';
import { NOTIF_EVENT } from '../../services/notificationService';
import { CHALLENGE_UPDATED_EVENT } from '../../services/api';

function formatBackupDate(iso) {
  if (!iso) return 'Unknown date';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'Unknown date';
  return dt.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const LocalBackupPanel = () => {
  const [summary, setSummary] = useState(() => getLocalDataSummary());
  const [ongoingQuiz, setOngoingQuiz] = useState(() => getActiveOngoingQuiz());
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error' | 'warning', text }
  const [pendingBackup, setPendingBackup] = useState(null); // validated backup object
  const [restoreMode, setRestoreMode] = useState('MERGE'); // 'MERGE' | 'REPLACE'
  const [includePrefs, setIncludePrefs] = useState(true);
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [clearStep, setClearStep] = useState('idle'); // 'idle' | 'confirm'
  const [clearKeepPrefs, setClearKeepPrefs] = useState(true);
  const fileInputRef = useRef(null);

  const refreshStats = useCallback(() => {
    setSummary(getLocalDataSummary());
    setOngoingQuiz(getActiveOngoingQuiz());
  }, []);

  useEffect(() => {
    refreshStats();
    const onUpdate = () => refreshStats();
    window.addEventListener(LOCAL_DATA_RESTORED_EVENT, onUpdate);
    window.addEventListener(ACHIEVEMENTS_UPDATED_EVENT, onUpdate);
    window.addEventListener(NOTIF_EVENT, onUpdate);
    window.addEventListener(CHALLENGE_UPDATED_EVENT, onUpdate);
    window.addEventListener(ACTIVE_QUIZ_EVENT, onUpdate);
    window.addEventListener('storage', onUpdate);
    return () => {
      window.removeEventListener(LOCAL_DATA_RESTORED_EVENT, onUpdate);
      window.removeEventListener(ACHIEVEMENTS_UPDATED_EVENT, onUpdate);
      window.removeEventListener(NOTIF_EVENT, onUpdate);
      window.removeEventListener(CHALLENGE_UPDATED_EVENT, onUpdate);
      window.removeEventListener(ACTIVE_QUIZ_EVENT, onUpdate);
      window.removeEventListener('storage', onUpdate);
    };
  }, [refreshStats]);

  const handleExport = () => {
    try {
      const res = exportBackupToFile();
      refreshStats();
      setStatusMessage({
        type: 'success',
        text: `BACKUP EXPORTED: ${res.filename} (${(res.sizeBytes / 1024).toFixed(1)} KB) AT ${new Date().toLocaleTimeString()}.`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'FAILED TO EXPORT LOCAL BACKUP. PLEASE TRY AGAIN.',
      });
    }
  };

  const processSelectedFile = (file) => {
    if (!file) return;
    setStatusMessage(null);
    setPendingBackup(null);
    setReplaceConfirmed(false);

    if (file.size > 15 * 1024 * 1024) {
      setStatusMessage({
        type: 'error',
        text: 'FILE IS TOO LARGE (MAX 15 MB).',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const res = parseAndValidateBackup(text);
      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: res.error || 'INVALID BACKUP FILE.',
        });
        return;
      }
      setPendingBackup(res.backup);
      setRestoreMode('MERGE');
      setIncludePrefs(true);
      setReplaceConfirmed(false);
    };
    reader.onerror = () => {
      setStatusMessage({
        type: 'error',
        text: 'UNABLE TO READ THE SELECTED FILE.',
      });
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    processSelectedFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    processSelectedFile(file);
  };

  const handleConfirmRestore = () => {
    if (!pendingBackup) return;
    if (ongoingQuiz) {
      setStatusMessage({
        type: 'warning',
        text: 'FINISH OR ABANDON YOUR ACTIVE ONGOING QUIZ BEFORE RESTORING LOCAL DATA.',
      });
      return;
    }
    if (restoreMode === 'REPLACE' && !replaceConfirmed) {
      setStatusMessage({
        type: 'warning',
        text: 'PLEASE CONFIRM THAT YOU WANT TO REPLACE ALL CURRENT LOCAL DATA.',
      });
      return;
    }

    const res = restoreLocalBackup(pendingBackup, {
      mode: restoreMode,
      includePreferences: includePrefs,
    });

    if (!res.ok) {
      setStatusMessage({
        type: 'error',
        text: res.error || 'RESTORE FAILED.',
      });
      return;
    }

    // Re-evaluate achievements immediately from restored local stores
    try {
      evaluateAchievements({ trigger: 'LOCAL_BACKUP_RESTORED' });
    } catch {
      // ignore if evaluation unavailable
    }

    setPendingBackup(null);
    setReplaceConfirmed(false);
    refreshStats();
    setStatusMessage({
      type: 'success',
      text: `${res.mode === 'REPLACE' ? 'FULL REPLACE' : 'MERGE'} RESTORE COMPLETE AT ${new Date(res.restoredAt).toLocaleTimeString()} — ${res.summary.solvers} SOLVERS · ${res.summary.challenges} CHALLENGES · ${res.summary.visuals} VISUALS · ${res.summary.quizzes} QUIZZES · ${res.summary.achievements} BADGES.`,
    });
  };

  const handleConfirmClear = () => {
    if (ongoingQuiz) {
      setStatusMessage({
        type: 'warning',
        text: 'FINISH OR ABANDON YOUR ACTIVE ONGOING QUIZ BEFORE CLEARING LOCAL DATA.',
      });
      setClearStep('idle');
      return;
    }
    const res = clearAllLocalBackupData({ preservePreferences: clearKeepPrefs });
    if (!res.ok) {
      setStatusMessage({ type: 'error', text: res.error || 'FAILED TO CLEAR LOCAL DATA.' });
      setClearStep('idle');
      return;
    }
    setPendingBackup(null);
    setClearStep('idle');
    refreshStats();
    setStatusMessage({
      type: 'success',
      text: `CLEARED ${res.removedCount} LOCAL DATA STORE${res.removedCount === 1 ? '' : 'S'}. SESSION SIGN-IN KEYS WERE PRESERVED.`,
    });
  };

  return (
    <RetroWindow
      title="LOCAL BACKUP & RESTORE"
      autoHeight
      rightSlot={<RetroChip as="span">PORTABLE .JSON</RetroChip>}
      style={{ width: '100%' }}
      bodyStyle={{ gap: '18px' }}
    >
      <div style={{ fontSize: '0.86rem', lineHeight: 1.55, color: 'var(--text-dim)' }}>
        Export, transfer, or restore your local browser data without signing in. Session authentication tokens (<code>sb-*</code>) are strictly excluded from all backups.
      </div>

      {/* Live Local Data Overview */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div
          style={{
            fontSize: '0.74rem',
            fontWeight: 800,
            letterSpacing: '0.14em',
            color: 'var(--text-dim)',
            textTransform: 'uppercase',
          }}
        >
          STORED ON THIS DEVICE
        </div>
        <div className="local-backup-metrics-grid">
          <RetroMetricCard label="SOLVERS" value={String(summary.solvers)} subtext="Saved solutions" />
          <RetroMetricCard label="CHALLENGES" value={String(summary.challenges)} subtext="Daily tracks solved" />
          <RetroMetricCard label="VISUALS" value={String(summary.visuals)} subtext="Saved diagrams" />
          <RetroMetricCard label="QUIZZES" value={String(summary.quizzes)} subtext="Quiz history" />
          <RetroMetricCard label="ACHIEVEMENTS" value={String(summary.achievements)} subtext="Unlocked badges" />
          <RetroMetricCard
            label="STORAGE SIZE"
            value={`${summary.sizeKB} KB`}
            subtext={`${summary.totalKeys} active key${summary.totalKeys === 1 ? '' : 's'}`}
          />
        </div>
      </div>

      {/* Ongoing Quiz Safety Warning */}
      {ongoingQuiz && (
        <div className="status-banner-warning" role="alert" style={{ fontSize: '0.8rem', padding: '10px 14px', textAlign: 'left' }}>
          ACTIVE QUIZ DETECTED (&ldquo;{ongoingQuiz.name || 'Ongoing Quiz'}&rdquo;). Restore and Clear actions are locked until you finish or abandon the active quiz to prevent accidental loss or solution leaks.
        </div>
      )}

      {/* Export Action */}
      <div
        className="solver-card-subtle"
        style={{
          padding: '14px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '200px', flex: '1 1 240px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--text-main)' }}>
            EXPORT BACKUP SNAPSHOT
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', lineHeight: 1.45 }}>
            Downloads a checksum-verified <code>.json</code> file containing all history, streaks, quizzes, achievements, inbox cache, and preferences.
          </div>
        </div>
        <RetroButton variant="primary" onClick={handleExport}>
          EXPORT BACKUP (.JSON) <DownloadIcon />
        </RetroButton>
      </div>

      {/* Import & Drag-and-Drop Zone */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div
          style={{
            fontSize: '0.74rem',
            fontWeight: 800,
            letterSpacing: '0.14em',
            color: 'var(--text-dim)',
            textTransform: 'uppercase',
          }}
        >
          IMPORT &amp; RESTORE
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          aria-label="Upload local backup JSON file"
          style={{ display: 'none' }}
        />

        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          style={{
            backgroundColor: 'var(--bg-panel, #050a07)',
            border: `1.5px dashed ${isDragging ? 'var(--neon)' : 'var(--border-panel, #333333)'}`,
            borderRadius: '10px',
            padding: '18px 16px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
            boxShadow: isDragging ? '0 0 14px var(--neon-dim)' : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <div style={{ fontSize: '0.84rem', fontWeight: 700, letterSpacing: '0.1em', color: isDragging ? 'var(--neon)' : 'var(--text-main)' }}>
            DROP .JSON BACKUP FILE HERE OR CLICK TO BROWSE
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>
            Validates schema &amp; integrity checksum before modifying any local data.
          </div>
        </div>
      </div>

      {/* Pre-Restore Preview Card */}
      {pendingBackup && (
        <div
          style={{
            backgroundColor: 'var(--bg-panel, #050a07)',
            border: '1.5px solid var(--neon)',
            borderRadius: '10px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            boxShadow: '0 0 14px var(--neon-faint)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
            <div style={{ fontSize: '0.84rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--text-main)' }}>
              PRE-RESTORE PREVIEW
            </div>
            <RetroChip as="span" active>
              ✔ INTEGRITY VERIFIED
            </RetroChip>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
            <span>
              EXPORTED: <strong style={{ color: 'var(--text-main)' }}>{formatBackupDate(pendingBackup.exportedAt)}</strong>
            </span>
            <span>
              VERSION: <strong style={{ color: 'var(--text-main)' }}>v{pendingBackup.appVersion}</strong>
            </span>
            <span>
              CHECKSUM: <strong style={{ color: 'var(--text-main)', fontFamily: 'monospace' }}>{pendingBackup.checksum}</strong>
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))', gap: '8px' }}>
            <RetroMetricCard label="SOLVERS" value={String(pendingBackup.summary.solvers)} />
            <RetroMetricCard label="CHALLENGES" value={String(pendingBackup.summary.challenges)} />
            <RetroMetricCard label="VISUALS" value={String(pendingBackup.summary.visuals)} />
            <RetroMetricCard label="QUIZZES" value={String(pendingBackup.summary.quizzes)} />
            <RetroMetricCard label="BADGES" value={String(pendingBackup.summary.achievements)} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--text-dim)' }}>
              RESTORE MODE
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <RetroChip
                active={restoreMode === 'MERGE'}
                onClick={() => {
                  setRestoreMode('MERGE');
                  setReplaceConfirmed(false);
                }}
              >
                MERGE WITH CURRENT (RECOMMENDED)
              </RetroChip>
              <RetroChip
                active={restoreMode === 'REPLACE'}
                onClick={() => setRestoreMode('REPLACE')}
              >
                REPLACE ALL LOCAL DATA
              </RetroChip>
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)', lineHeight: 1.45 }}>
              {restoreMode === 'MERGE'
                ? 'Deduplicates history records, unions solved Daily Challenge dates per track, and unions unlocked Achievements without losing current progress.'
                : 'Overwrites all allowlisted local data stores on this device with the backup snapshot. Supabase login sessions remain untouched.'}
            </div>
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: 'var(--text-main)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includePrefs}
              onChange={(e) => setIncludePrefs(e.target.checked)}
              style={{ accentColor: 'var(--neon)', width: '16px', height: '16px' }}
            />
            <span>Apply imported preferences (theme, number format, notifications)</span>
          </label>

          {restoreMode === 'REPLACE' && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#f59e0b', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={replaceConfirmed}
                onChange={(e) => setReplaceConfirmed(e.target.checked)}
                style={{ accentColor: '#f59e0b', width: '16px', height: '16px' }}
              />
              <span>I understand this will overwrite my current local records on this device.</span>
            </label>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <RetroButton
              variant={restoreMode === 'REPLACE' ? 'danger' : 'primary'}
              disabled={Boolean(ongoingQuiz) || (restoreMode === 'REPLACE' && !replaceConfirmed)}
              onClick={handleConfirmRestore}
            >
              CONFIRM RESTORE
            </RetroButton>
            <RetroButton
              variant="secondary"
              onClick={() => {
                setPendingBackup(null);
                setReplaceConfirmed(false);
              }}
            >
              CANCEL
            </RetroButton>
          </div>
        </div>
      )}

      {/* Status Feedback Banner */}
      {statusMessage && (
        <div
          className={
            statusMessage.type === 'error'
              ? 'status-banner-error'
              : statusMessage.type === 'warning'
                ? 'status-banner-warning'
                : 'status-banner-info'
          }
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          style={{ width: '100%', fontSize: '0.78rem', padding: '10px 14px', textAlign: 'left' }}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Reset Local Data (Danger Zone) */}
      <div
        className="solver-card-subtle"
        style={{
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: '200px', flex: '1 1 240px' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--text-main)' }}>
              CLEAR LOCAL DATA
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)', lineHeight: 1.45 }}>
              Wipe locally saved history, streaks, quizzes, and badges on a shared or public browser.
            </div>
          </div>

          {clearStep === 'idle' ? (
            <RetroButton
              variant="danger"
              size="sm"
              disabled={Boolean(ongoingQuiz)}
              onClick={() => {
                setStatusMessage(null);
                setClearStep('confirm');
              }}
            >
              CLEAR LOCAL DATA
            </RetroButton>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <RetroButton variant="danger" size="sm" onClick={handleConfirmClear}>
                CONFIRM WIPE
              </RetroButton>
              <RetroButton variant="secondary" size="sm" onClick={() => setClearStep('idle')}>
                CANCEL
              </RetroButton>
            </div>
          )}
        </div>

        {clearStep === 'confirm' && (
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.76rem', color: 'var(--text-dim)', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={clearKeepPrefs}
              onChange={(e) => setClearKeepPrefs(e.target.checked)}
              style={{ accentColor: 'var(--neon)', width: '15px', height: '15px' }}
            />
            <span>Keep theme &amp; number display preferences</span>
          </label>
        )}
      </div>
    </RetroWindow>
  );
};

export default LocalBackupPanel;

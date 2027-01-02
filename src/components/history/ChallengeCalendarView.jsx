import React, { useState, useEffect, useMemo } from 'react';
import CalendarSection from './CalendarSection';
import ChallengeDetailModal from './ChallengeDetailModal';
import StreakBanner from '../challenge/StreakBanner';
import CourseFilterBar, { useCourseFilter } from '../common/CourseFilterBar';

import { computeAllChallengeStreaks, COURSE_TRACKS } from '../../services/streakService';

const CHALLENGE_HISTORY_COURSE_OPTIONS = [
  { id: 'OPRE', label: `OPRE (${COURSE_TRACKS.OPRE.length})` },
  { id: 'OPMA', label: `OPMA (${COURSE_TRACKS.OPMA.length})` },
  { id: 'ERGO', label: `ERGO (${COURSE_TRACKS.ERGO.length})` },
];
import {
  getChallengeModelForDate,
  isAccessibleChallengeDate,
  CHALLENGE_KEYS,
} from '../../services/dailyChallengesService';
import {
  getChallengeHistory,
  fetchAllChallengeHistoryFromCloud,
  deleteChallengeRecord,
} from '../../services/api';
import { exportHistoryToJSON } from '../../services/exportService';
import { TrashIcon } from '../common/RetroIcons';

/* ─────────────────────────────────────────────────
   ChallengeCalendarView
   4 Side-by-Side Challenge Calendars:
   DAILY LP · DAILY IP · DAILY SA · DAILY SP
   Strictly bounded from August 2026 to Today.
   Performs a single batched cloud sync for all 4 tracks.
───────────────────────────────────────────────── */
const ChallengeCalendarView = () => {
  const [course, setCourse] = useCourseFilter({ includeAll: false });
  const [inspectModal, setInspectModal] = useState(null); // { track, dateKey, record, model }
  const [logSearch, setLogSearch] = useState('');
  const [logDate, setLogDate] = useState('');
  const [selectedKeys, setSelectedKeys] = useState(() => new Set());
  const [pinnedKeys, setPinnedKeys] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('pod_pinned_challenge_history') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [solvedByTrack, setSolvedByTrack] = useState(() => ({
    LP: getChallengeHistory('LP'),
    IP: getChallengeHistory('IP'),
    SA: getChallengeHistory('SA'),
    SP: getChallengeHistory('SP'),
    OR2_DP: getChallengeHistory('OR2_DP'),
    OR2_ST: getChallengeHistory('OR2_ST'),
    OR2_DG: getChallengeHistory('OR2_DG'),
    OR2_NL: getChallengeHistory('OR2_NL'),
    OM_ST: getChallengeHistory('OM_ST'),
    OM_FL: getChallengeHistory('OM_FL'),
    OM_LY: getChallengeHistory('OM_LY'),
    OM_FC: getChallengeHistory('OM_FC'),
    OM_CB: getChallengeHistory('OM_CB'),
    OM_EE: getChallengeHistory('OM_EE'),
    OM_LQ: getChallengeHistory('OM_LQ'),
    ERGO_PE: getChallengeHistory('ERGO_PE'),
    ERGO_CE: getChallengeHistory('ERGO_CE'),
    ERGO_MS: getChallengeHistory('ERGO_MS'),
    ERGO_TS: getChallengeHistory('ERGO_TS'),
    ERGO_BE: getChallengeHistory('ERGO_BE'),
  }));

  useEffect(() => {
    let active = true;
    fetchAllChallengeHistoryFromCloud().then((allData) => {
      if (active && allData) {
        setSolvedByTrack(allData);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const streaks = useMemo(() => computeAllChallengeStreaks(solvedByTrack), [solvedByTrack]);

  const archiveRows = useMemo(() => {
    const allowedTracks = COURSE_TRACKS[course] || [];
    const rows = [];
    for (const track of allowedTracks) {
      const map = solvedByTrack[track] || {};
      for (const [dateKey, rec] of Object.entries(map)) {
        if (!rec || typeof rec !== 'object') continue;
        rows.push({
          rowKey: `${track}::${dateKey}`,
          track,
          dateKey,
          solvedAt: rec.solvedAt || '',
          isLiveSolve: Boolean(rec.isLiveSolve),
          record: rec,
        });
      }
    }
    rows.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    const q = logSearch.trim().toLowerCase();
    return rows.filter((row) => {
      if (logDate && row.dateKey !== logDate) return false;
      if (!q) return true;
      return `${row.track} ${row.dateKey} ${row.isLiveSolve ? 'live' : 'archive'}`.toLowerCase().includes(q);
    });
  }, [course, solvedByTrack, logSearch, logDate]);

  const togglePinRow = (e, rowKey) => {
    e.stopPropagation();
    setPinnedKeys((prev) => {
      const next = prev.includes(rowKey) ? prev.filter((x) => x !== rowKey) : [...prev, rowKey];
      try {
        localStorage.setItem('pod_pinned_challenge_history', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleSelectRow = (e, rowKey) => {
    e.stopPropagation();
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(rowKey)) next.delete(rowKey);
      else next.add(rowKey);
      return next;
    });
  };

  const handleBulkExportChallenges = () => {
    const picked = [];
    for (const key of selectedKeys) {
      const [track, dateKey] = key.split('::');
      const rec = solvedByTrack[track]?.[dateKey];
      if (rec) picked.push({ track, dateKey, ...rec });
    }
    if (!picked.length) return;
    exportHistoryToJSON(picked, `challenge_history_selected_${picked.length}`);
  };

  const handleBulkDeleteChallenges = () => {
    const nextState = { ...solvedByTrack };
    for (const key of selectedKeys) {
      const [track, dateKey] = key.split('::');
      nextState[track] = { ...deleteChallengeRecord(track, dateKey) };
    }
    setSolvedByTrack(nextState);
    setSelectedKeys(new Set());
  };

  const handleDeleteChallengeRow = (e, row) => {
    e.stopPropagation();
    const updatedTrack = deleteChallengeRecord(row.track, row.dateKey);
    setSolvedByTrack((prev) => ({ ...prev, [row.track]: { ...updatedTrack } }));
    setSelectedKeys((prev) => {
      if (!prev.has(row.rowKey)) return prev;
      const next = new Set(prev);
      next.delete(row.rowKey);
      return next;
    });
  };

  const handleInspectChallenge = (track, dateKey, record, model) => {
    if (!isAccessibleChallengeDate(dateKey)) {
      return;
    }
    const finalModel = record?.model || model || getChallengeModelForDate(track, dateKey);
    setInspectModal({
      track,
      dateKey,
      record,
      model: finalModel,
    });
  };

  return (
    <div className="retro-window" style={{ maxWidth: '1220px', width: '100%' }}>
      <div className="retro-window-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div className="window-title" style={{ minWidth: 0, flex: '1 1 auto' }}>
          {course === 'ERGO'
            ? 'ERGONOMICS & MOTION STUDY CHALLENGE HISTORY'
            : course === 'OPMA'
            ? 'OPERATIONS MANAGEMENT CHALLENGE HISTORY'
            : 'OPERATIONS RESEARCH CHALLENGE HISTORY'}
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-dim)', letterSpacing: '0.1em', fontWeight: 700, flexShrink: 0 }}>
          ARCHIVE RANGE: AUG 2026 — TODAY
        </div>
      </div>

      <div
        className="retro-window-body"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          padding: '20px 18px 24px',
          maxHeight: 'none',
        }}
      >
        {/* Streak Summary Banner */}
        <StreakBanner streaks={streaks} variant="full" />

        {/* Course Filter Chips (OPRE | OPMA | ERGO) */}
        <CourseFilterBar
          value={course}
          onChange={setCourse}
          options={CHALLENGE_HISTORY_COURSE_OPTIONS}
          ariaLabel="Challenge history course filter"
        />

        {/* Cognitive Legend Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            padding: '10px 14px',
            borderRadius: '6px',
            backgroundColor: 'var(--surface-subtle)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.76rem',
            letterSpacing: '0.08em',
            fontWeight: 700,
            color: 'var(--text-main)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '3px',
                border: '2px solid var(--neon)',
                backgroundColor: 'var(--surface-highlight)',
                boxShadow: 'var(--glow-shadow)',
              }}
            />
            TODAY (ACTIVE · SOLVER LOCKED)
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '3px',
                border: '1px solid var(--success-border)',
                backgroundColor: 'var(--success-bg)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.62rem',
                color: 'var(--success-text)',
              }}
            >
              ✔
            </span>
            SOLVED
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '3px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'transparent',
              }}
            />
            PAST ARCHIVE (SOLVER READY)
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', opacity: 0.85 }}>
            <span
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '3px',
                border: '1px dashed var(--border-subtle)',
                backgroundColor: 'transparent',
              }}
            />
            FUTURE (LOCKED)
          </span>
        </div>

        {/* 4 Calendars Side-by-Side */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))',
            gap: '20px',
            justifyItems: 'center',
          }}
        >
          {course === 'ERGO' ? (
            <>
              <CalendarSection
                title="DAILY PHYSICAL ERGONOMICS"
                storageKey={CHALLENGE_KEYS.ERGO_PE}
                track="ERGO_PE"
                solvedDates={solvedByTrack.ERGO_PE}
                trackStreak={streaks.byTrack.ERGO_PE}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY COGNITIVE ERGONOMICS"
                storageKey={CHALLENGE_KEYS.ERGO_CE}
                track="ERGO_CE"
                solvedDates={solvedByTrack.ERGO_CE}
                trackStreak={streaks.byTrack.ERGO_CE}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY MOTION STUDY"
                storageKey={CHALLENGE_KEYS.ERGO_MS}
                track="ERGO_MS"
                solvedDates={solvedByTrack.ERGO_MS}
                trackStreak={streaks.byTrack.ERGO_MS}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY TIME STUDY"
                storageKey={CHALLENGE_KEYS.ERGO_TS}
                track="ERGO_TS"
                solvedDates={solvedByTrack.ERGO_TS}
                trackStreak={streaks.byTrack.ERGO_TS}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY BOSH & ISO"
                storageKey={CHALLENGE_KEYS.ERGO_BE}
                track="ERGO_BE"
                solvedDates={solvedByTrack.ERGO_BE}
                trackStreak={streaks.byTrack.ERGO_BE}
                onInspectChallenge={handleInspectChallenge}
              />
            </>
          ) : course === 'OPMA' ? (
            <>
              <CalendarSection
                title="DAILY SCHEDULING THEORY"
                storageKey={CHALLENGE_KEYS.OM_ST}
                track="OM_ST"
                solvedDates={solvedByTrack.OM_ST}
                trackStreak={streaks.byTrack.OM_ST}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY FACILITY LOCATION"
                storageKey={CHALLENGE_KEYS.OM_FL}
                track="OM_FL"
                solvedDates={solvedByTrack.OM_FL}
                trackStreak={streaks.byTrack.OM_FL}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY FACILITY LAYOUT"
                storageKey={CHALLENGE_KEYS.OM_LY}
                track="OM_LY"
                solvedDates={solvedByTrack.OM_LY}
                trackStreak={streaks.byTrack.OM_LY}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY FORECASTING & PLANNING"
                storageKey={CHALLENGE_KEYS.OM_FC}
                track="OM_FC"
                solvedDates={solvedByTrack.OM_FC}
                trackStreak={streaks.byTrack.OM_FC}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY COST–BENEFIT ANALYSIS"
                storageKey={CHALLENGE_KEYS.OM_CB}
                track="OM_CB"
                solvedDates={solvedByTrack.OM_CB}
                trackStreak={streaks.byTrack.OM_CB}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY ENGINEERING ECONOMY"
                storageKey={CHALLENGE_KEYS.OM_EE}
                track="OM_EE"
                solvedDates={solvedByTrack.OM_EE}
                trackStreak={streaks.byTrack.OM_EE}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY LEAN & QUALITY"
                storageKey={CHALLENGE_KEYS.OM_LQ}
                track="OM_LQ"
                solvedDates={solvedByTrack.OM_LQ}
                trackStreak={streaks.byTrack.OM_LQ}
                onInspectChallenge={handleInspectChallenge}
              />
            </>
          ) : (
            <>
              <CalendarSection
                title="DAILY LINEAR PROGRAMMING"
                storageKey={CHALLENGE_KEYS.LP}
                track="LP"
                solvedDates={solvedByTrack.LP}
                trackStreak={streaks.byTrack.LP}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY INTEGER PROGRAMMING"
                storageKey={CHALLENGE_KEYS.IP}
                track="IP"
                solvedDates={solvedByTrack.IP}
                trackStreak={streaks.byTrack.IP}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY SENSITIVITY ANALYSIS"
                storageKey={CHALLENGE_KEYS.SA}
                track="SA"
                solvedDates={solvedByTrack.SA}
                trackStreak={streaks.byTrack.SA}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY SPECIAL MODELS"
                storageKey={CHALLENGE_KEYS.SP}
                track="SP"
                solvedDates={solvedByTrack.SP}
                trackStreak={streaks.byTrack.SP}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY DYNAMIC & GOAL"
                storageKey={CHALLENGE_KEYS.OR2_DP}
                track="OR2_DP"
                solvedDates={solvedByTrack.OR2_DP}
                trackStreak={streaks.byTrack.OR2_DP}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY QUEUEING & MARKOV"
                storageKey={CHALLENGE_KEYS.OR2_ST}
                track="OR2_ST"
                solvedDates={solvedByTrack.OR2_ST}
                trackStreak={streaks.byTrack.OR2_ST}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY INVENTORY, DECISION & GAME"
                storageKey={CHALLENGE_KEYS.OR2_DG}
                track="OR2_DG"
                solvedDates={solvedByTrack.OR2_DG}
                trackStreak={streaks.byTrack.OR2_DG}
                onInspectChallenge={handleInspectChallenge}
              />
              <CalendarSection
                title="DAILY NONLINEAR PROGRAMMING"
                storageKey={CHALLENGE_KEYS.OR2_NL}
                track="OR2_NL"
                solvedDates={solvedByTrack.OR2_NL}
                trackStreak={streaks.byTrack.OR2_NL}
                onInspectChallenge={handleInspectChallenge}
              />
            </>
          )}
        </div>

        {/* Searchable, Pinnable Solved Challenge Archive Log (#37) */}
        <div
          style={{
            marginTop: '6px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--neon)' }}>
              SOLVED CHALLENGE LOG ({archiveRows.length})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search track or date..."
                aria-label="Search solved challenge log"
                className="pill-input"
                style={{ fontSize: '0.78rem', padding: '5px 10px', minWidth: '170px' }}
              />
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                aria-label="Filter solved challenges by date"
                className="pill-input"
                style={{ fontSize: '0.78rem', padding: '5px 8px' }}
              />
              {selectedKeys.size > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleBulkExportChallenges}
                    className="retro-btn retro-btn--sm"
                    style={{ fontSize: '0.72rem', padding: '4px 10px' }}
                  >
                    EXPORT SELECTED ({selectedKeys.size})
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDeleteChallenges}
                    className="retro-btn retro-btn--sm"
                    style={{
                      fontSize: '0.72rem',
                      padding: '4px 10px',
                      color: 'var(--error-text)',
                      borderColor: 'var(--error-border)',
                      backgroundColor: 'var(--error-bg)',
                    }}
                  >
                    DELETE SELECTED ({selectedKeys.size})
                  </button>
                </>
              )}
            </div>
          </div>

          {archiveRows.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-dim)', textAlign: 'center', padding: '14px 0' }}>
              No solved challenge records match the current filter.
            </div>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[...archiveRows]
                .sort((a, b) => Number(pinnedKeys.includes(b.rowKey)) - Number(pinnedKeys.includes(a.rowKey)))
                .slice(0, 60)
                .map((row) => {
                  const isPinned = pinnedKeys.includes(row.rowKey);
                  const isChecked = selectedKeys.has(row.rowKey);
                  return (
                    <li
                      key={row.rowKey}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleInspectChallenge(row.track, row.dateKey, row.record, row.record?.model)}
                      onKeyDown={(e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleInspectChallenge(row.track, row.dateKey, row.record, row.record?.model);
                        }
                      }}
                      className="history-item"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px 12px',
                        padding: '7px 12px',
                        borderRadius: '6px',
                        border: `1px solid ${isPinned ? 'var(--neon)' : 'var(--border-subtle)'}`,
                        backgroundColor: 'var(--surface-subtle)',
                        cursor: 'pointer',
                        fontSize: '0.82rem',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onClick={(e) => toggleSelectRow(e, row.rowKey)}
                        onChange={() => {}}
                        aria-label={`Select ${row.track} ${row.dateKey}`}
                        style={{ cursor: 'pointer', accentColor: 'var(--neon)', flexShrink: 0 }}
                      />
                      <button
                        type="button"
                        onClick={(e) => togglePinRow(e, row.rowKey)}
                        aria-label={isPinned ? 'Unpin challenge record' : 'Pin challenge record'}
                        aria-pressed={isPinned}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: isPinned ? 'var(--neon)' : 'var(--text-dim)',
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          padding: '0 2px',
                          lineHeight: 1,
                        }}
                      >
                        {isPinned ? '★' : '☆'}
                      </button>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          backgroundColor: 'var(--neon)',
                          color: 'var(--bg-panel)',
                          padding: '2px 7px',
                          borderRadius: '3px',
                        }}
                      >
                        {row.track}
                      </span>
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{row.dateKey}</span>
                      <span style={{ fontSize: '0.70rem', color: 'var(--text-dim)', flex: 1 }}>
                        {row.isLiveSolve ? 'LIVE SOLVE' : 'ARCHIVE SOLVE'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteChallengeRow(e, row)}
                        aria-label={`Delete ${row.track} ${row.dateKey}`}
                        className="row-del-btn"
                        style={{ background: 'transparent', padding: '3px', borderRadius: '4px', cursor: 'pointer', display: 'flex' }}
                      >
                        <TrashIcon size={13} />
                      </button>
                    </li>
                  );
                })}
            </ul>
          )}
        </div>
      </div>

      {/* Interactive Modal for Viewing Current or Past Challenge */}
      {inspectModal && (
        <ChallengeDetailModal
          track={inspectModal.track}
          dateKey={inspectModal.dateKey}
          record={inspectModal.record}
          model={inspectModal.model}
          onClose={() => setInspectModal(null)}
        />
      )}
    </div>
  );
};

export default ChallengeCalendarView;

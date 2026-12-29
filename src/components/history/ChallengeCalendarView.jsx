import React, { useState, useEffect, useMemo } from 'react';
import CalendarSection from './CalendarSection';
import ChallengeDetailModal from './ChallengeDetailModal';
import StreakBanner from '../challenge/StreakBanner';
import CourseFilterBar, { useCourseFilter } from '../common/CourseFilterBar';

import { computeAllChallengeStreaks, COURSE_TRACKS } from '../../services/streakService';

const CHALLENGE_HISTORY_COURSE_OPTIONS = [
  { id: 'OR1', label: `OR I (${COURSE_TRACKS.OR1.length})` },
  { id: 'OR2', label: `OR II (${COURSE_TRACKS.OR2.length})` },
  { id: 'OM', label: `OM (${COURSE_TRACKS.OM.length})` },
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
} from '../../services/api';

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
            : course === 'OM'
            ? 'OPERATIONS MANAGEMENT CHALLENGE HISTORY'
            : course === 'OR2'
            ? 'OPERATIONS RESEARCH II CHALLENGE HISTORY'
            : 'OPERATIONS RESEARCH I CHALLENGE HISTORY'}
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

        {/* Course Filter Chips (OR I | OR II | OM) */}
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
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', opacity: 0.55 }}>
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
          ) : course === 'OM' ? (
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
                title="DAILY LEAN & QUALITY"
                storageKey={CHALLENGE_KEYS.OM_LQ}
                track="OM_LQ"
                solvedDates={solvedByTrack.OM_LQ}
                trackStreak={streaks.byTrack.OM_LQ}
                onInspectChallenge={handleInspectChallenge}
              />
            </>
          ) : course === 'OR2' ? (
            <>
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
            </>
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

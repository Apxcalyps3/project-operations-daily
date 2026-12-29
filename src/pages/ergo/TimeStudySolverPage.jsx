import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import TimeStudyResults from '../../components/solver/ergo/TimeStudyResults';
import { RetroChip, RetroField, RetroInput, RetroSelect } from '../../components/common/ui';
import {
  solveStandardTime,
  solveWorkSampling,
  solveLearningCurve,
  solveWestinghouseRating,
  WESTINGHOUSE_TABLES,
} from '../../services/ergo/timeStudyEngine';
import { generateRandomTimeStudyProblem, generateRandomWestinghouseProblem } from '../../services/ergoProblemGenerators';
import { saveSolveRecord } from '../../services/api';
import { getDayKey, isPastDailyDate } from '../../services/dailyChallengesService';
import { checkMatchesERGOCurrentDailyProblem } from '../../services/ergoDailyChallengesService';

const fieldStyle = { minWidth: '140px', flex: '1 1 155px' };
const DEFAULT_WH = { observedTime: '1.45', skillCode: 'C1', effortCode: 'C2', conditionCode: 'D', consistencyCode: 'C', allowancePct: '15', allowanceMethod: 'STANDARD' };

const TimeStudySolverPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState('STANDARD_TIME');
  const [st, setSt] = useState({ observations: '1.24, 1.18, 1.21, 1.26, 1.16', ratingPct: '105', allowancePct: '15', allowanceMethod: 'STANDARD', zValue: '1.96', accuracyPct: '5' });
  const [ws, setWs] = useState({ pEstimate: '0.25', zValue: '1.96', marginError: '0.03', observedCount: '62', totalObservations: '250' });
  const [lc, setLc] = useState({ firstUnitTime: '120', learningRatePct: '80', targetUnit: '10' });
  const [wh, setWh] = useState(DEFAULT_WH);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const executeSolve = (runMode, rawPayload, archiveKey = null) => {
    setErrorMsg('');
    if (!(archiveKey && isPastDailyDate(archiveKey))) {
      const lock = checkMatchesERGOCurrentDailyProblem('TS', rawPayload, getDayKey());
      if (lock?.isMatch) {
        setErrorMsg(lock.message);
        return;
      }
    }
    const res =
      runMode === 'WORK_SAMPLING' ? solveWorkSampling(rawPayload)
        : runMode === 'LEARNING_CURVE' ? solveLearningCurve(rawPayload)
          : runMode === 'WESTINGHOUSE' ? solveWestinghouseRating(rawPayload)
            : solveStandardTime(rawPayload);
    if (res?.error) {
      setErrorMsg(res.error);
      return;
    }
    setResults(res);
    const summary =
      runMode === 'WORK_SAMPLING' ? `Work Sampling n = ${res.requiredSampleSize}`
        : runMode === 'LEARNING_CURVE' ? `Learning Curve T${res.targetUnit} = ${res.unitTime}`
          : runMode === 'WESTINGHOUSE' ? `Westinghouse PR = ${res.ratingPct}% | ST = ${res.standardTime}`
            : `Standard Time = ${res.standardTime} min`;
    saveSolveRecord('TS', {
      title: `TIME STUDY (${runMode})`,
      method: runMode,
      summary,
      model: rawPayload,
    });
  };

  useEffect(() => {
    const m = location.state?.model;
    if (!m || typeof m !== 'object') return;
    const mm = String(m.mode || 'STANDARD_TIME').toUpperCase();
    const shouldAutoRun = Boolean(location.state?.autoRun);
    const validArchive = isPastDailyDate(location.state?.archiveDateKey) ? location.state.archiveDateKey : null;
    setMode(mm);
    if (mm === 'WORK_SAMPLING') setWs({ pEstimate: String(m.pEstimate ?? 0.25), zValue: String(m.zValue ?? 1.96), marginError: String(m.marginError ?? 0.03), observedCount: String(m.observedCount ?? ''), totalObservations: String(m.totalObservations ?? '') });
    else if (mm === 'LEARNING_CURVE') setLc({ firstUnitTime: String(m.firstUnitTime ?? 120), learningRatePct: String(m.learningRatePct ?? 80), targetUnit: String(m.targetUnit ?? 10) });
    else if (mm === 'WESTINGHOUSE') setWh((p) => ({ ...p, ...m }));
    else setSt({ observations: Array.isArray(m.observations) ? m.observations.join(', ') : String(m.observations ?? '1.2, 1.25'), ratingPct: String(m.ratingPct ?? 100), allowancePct: String(m.allowancePct ?? 15), allowanceMethod: m.allowanceMethod || 'STANDARD', zValue: String(m.zValue ?? 1.96), accuracyPct: String(m.accuracyPct ?? 5) });
    setResults(null);
    setErrorMsg('');
    if (shouldAutoRun && validArchive) {
      executeSolve(mm, { mode: mm, ...m }, validArchive);
    }
  }, [location.state]);

  const handleRandom = () => {
    setErrorMsg('');
    if (mode === 'WORK_SAMPLING') { const r = generateRandomTimeStudyProblem('WORK_SAMPLING'); setWs({ pEstimate: r.pEstimate, zValue: r.zValue, marginError: r.marginError, observedCount: r.observedCount, totalObservations: r.totalObservations }); }
    else if (mode === 'LEARNING_CURVE') { const r = generateRandomTimeStudyProblem('LEARNING_CURVE'); setLc({ firstUnitTime: r.firstUnitTime, learningRatePct: r.learningRatePct, targetUnit: r.targetUnit }); }
    else if (mode === 'WESTINGHOUSE') setWh(generateRandomWestinghouseProblem());
    else { const r = generateRandomTimeStudyProblem('STANDARD_TIME'); setSt({ observations: r.observations.join(', '), ratingPct: r.ratingPct, allowancePct: r.allowancePct, allowanceMethod: r.allowanceMethod, zValue: r.zValue, accuracyPct: r.accuracyPct }); }
  };

  const handleReset = () => {
    setSt({ observations: '1.24, 1.18, 1.21, 1.26, 1.16', ratingPct: '105', allowancePct: '15', allowanceMethod: 'STANDARD', zValue: '1.96', accuracyPct: '5' });
    setWs({ pEstimate: '0.25', zValue: '1.96', marginError: '0.03', observedCount: '62', totalObservations: '250' });
    setLc({ firstUnitTime: '120', learningRatePct: '80', targetUnit: '10' });
    setWh(DEFAULT_WH);
    setResults(null);
    setErrorMsg('');
  };

  const handleSolve = () => {
    const payload =
      mode === 'WORK_SAMPLING' ? { mode: 'WORK_SAMPLING', ...ws }
        : mode === 'LEARNING_CURVE' ? { mode: 'LEARNING_CURVE', ...lc }
          : mode === 'WESTINGHOUSE' ? { mode: 'WESTINGHOUSE', ...wh }
            : { mode: 'STANDARD_TIME', ...st };
    executeSolve(mode, payload);
  };

  const openInVisual = () => {
    navigate('/visuals/work-study-chart', {
      state: { visualRecord: { id: `ts-${Date.now()}`, moduleId: 'work-study-chart', config: { mode: 'LEARNING_CURVE', ...lc } } },
    });
  };

  return (
    <OR2SolverPageShell
      title="TIME STUDY & WORK MEASUREMENT"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={handleSolve}
      solveLabel="COMPUTE WORK MEASUREMENT"
      errorMsg={errorMsg}
      toolbarLeft={
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'STANDARD_TIME', label: 'STANDARD TIME' },
            { id: 'WESTINGHOUSE', label: 'WESTINGHOUSE RATING' },
            { id: 'WORK_SAMPLING', label: 'WORK SAMPLING' },
            { id: 'LEARNING_CURVE', label: "WRIGHT'S LEARNING CURVE" },
          ].map((t) => (
            <RetroChip key={t.id} active={mode === t.id} onClick={() => { setMode(t.id); setResults(null); setErrorMsg(''); }}>
              {t.label}
            </RetroChip>
          ))}
        </div>
      }
      resultsView={results && <TimeStudyResults results={results} onReset={() => setResults(null)} onOpenVisual={openInVisual} />}
    >
      {mode === 'STANDARD_TIME' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="OBSERVED READINGS (comma-separated)" style={{ ...fieldStyle, flex: '2 1 260px' }}><RetroInput type="text" value={st.observations} onChange={(e) => setSt({ ...st, observations: e.target.value })} /></RetroField>
          <RetroField label="RATING PR (%)" style={fieldStyle}><RetroInput type="number" value={st.ratingPct} onChange={(e) => setSt({ ...st, ratingPct: e.target.value })} /></RetroField>
          <RetroField label="ALLOWANCE A (%)" style={fieldStyle}><RetroInput type="number" value={st.allowancePct} onChange={(e) => setSt({ ...st, allowancePct: e.target.value })} /></RetroField>
          <RetroField label="FORMULA" style={fieldStyle}>
            <RetroSelect value={st.allowanceMethod} onChange={(e) => setSt({ ...st, allowanceMethod: e.target.value })}>
              <option value="STANDARD">Standard: NT × (1 + A)</option>
              <option value="ALLOWANCE_FACTOR">Factor: NT / (1 − A)</option>
            </RetroSelect>
          </RetroField>
        </div>
      )}
      {mode === 'WESTINGHOUSE' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="OBSERVED TIME OT (min)" style={fieldStyle}><RetroInput type="number" step="0.01" value={wh.observedTime} onChange={(e) => setWh({ ...wh, observedTime: e.target.value })} /></RetroField>
          <RetroField label="SKILL" style={fieldStyle}>
            <RetroSelect value={wh.skillCode} onChange={(e) => setWh({ ...wh, skillCode: e.target.value })}>
              {Object.entries(WESTINGHOUSE_TABLES.skill).map(([k, v]) => <option key={k} value={k}>{v.label} ({v.val >= 0 ? '+' : ''}{v.val})</option>)}
            </RetroSelect>
          </RetroField>
          <RetroField label="EFFORT" style={fieldStyle}>
            <RetroSelect value={wh.effortCode} onChange={(e) => setWh({ ...wh, effortCode: e.target.value })}>
              {Object.entries(WESTINGHOUSE_TABLES.effort).map(([k, v]) => <option key={k} value={k}>{v.label} ({v.val >= 0 ? '+' : ''}{v.val})</option>)}
            </RetroSelect>
          </RetroField>
          <RetroField label="CONDITIONS" style={fieldStyle}>
            <RetroSelect value={wh.conditionCode} onChange={(e) => setWh({ ...wh, conditionCode: e.target.value })}>
              {Object.entries(WESTINGHOUSE_TABLES.conditions).map(([k, v]) => <option key={k} value={k}>{v.label} ({v.val >= 0 ? '+' : ''}{v.val})</option>)}
            </RetroSelect>
          </RetroField>
          <RetroField label="CONSISTENCY" style={fieldStyle}>
            <RetroSelect value={wh.consistencyCode} onChange={(e) => setWh({ ...wh, consistencyCode: e.target.value })}>
              {Object.entries(WESTINGHOUSE_TABLES.consistency).map(([k, v]) => <option key={k} value={k}>{v.label} ({v.val >= 0 ? '+' : ''}{v.val})</option>)}
            </RetroSelect>
          </RetroField>
          <RetroField label="ALLOWANCE %" style={fieldStyle}><RetroInput type="number" value={wh.allowancePct} onChange={(e) => setWh({ ...wh, allowancePct: e.target.value })} /></RetroField>
          <RetroField label="FORMULA" style={fieldStyle}>
            <RetroSelect value={wh.allowanceMethod} onChange={(e) => setWh({ ...wh, allowanceMethod: e.target.value })}>
              <option value="STANDARD">Standard: NT × (1 + A)</option>
              <option value="ALLOWANCE_FACTOR">Factor: NT / (1 − A)</option>
            </RetroSelect>
          </RetroField>
        </div>
      )}
      {mode === 'WORK_SAMPLING' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="ESTIMATED p" style={fieldStyle}><RetroInput type="number" step="0.01" value={ws.pEstimate} onChange={(e) => setWs({ ...ws, pEstimate: e.target.value })} /></RetroField>
          <RetroField label="z-VALUE" style={fieldStyle}><RetroInput type="number" step="0.01" value={ws.zValue} onChange={(e) => setWs({ ...ws, zValue: e.target.value })} /></RetroField>
          <RetroField label="MARGIN OF ERROR e" style={fieldStyle}><RetroInput type="number" step="0.005" value={ws.marginError} onChange={(e) => setWs({ ...ws, marginError: e.target.value })} /></RetroField>
          <RetroField label="OBSERVED HITS (k)" style={fieldStyle}><RetroInput type="number" value={ws.observedCount} onChange={(e) => setWs({ ...ws, observedCount: e.target.value })} /></RetroField>
          <RetroField label="TOTAL OBS (N)" style={fieldStyle}><RetroInput type="number" value={ws.totalObservations} onChange={(e) => setWs({ ...ws, totalObservations: e.target.value })} /></RetroField>
        </div>
      )}
      {mode === 'LEARNING_CURVE' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="FIRST UNIT TIME T₁" style={fieldStyle}><RetroInput type="number" step="0.1" value={lc.firstUnitTime} onChange={(e) => setLc({ ...lc, firstUnitTime: e.target.value })} /></RetroField>
          <RetroField label="LEARNING RATE (%)" style={fieldStyle}><RetroInput type="number" step="1" value={lc.learningRatePct} onChange={(e) => setLc({ ...lc, learningRatePct: e.target.value })} /></RetroField>
          <RetroField label="TARGET UNIT (n)" style={fieldStyle}><RetroInput type="number" min="1" value={lc.targetUnit} onChange={(e) => setLc({ ...lc, targetUnit: e.target.value })} /></RetroField>
        </div>
      )}
    </OR2SolverPageShell>
  );
};

export default TimeStudySolverPage;

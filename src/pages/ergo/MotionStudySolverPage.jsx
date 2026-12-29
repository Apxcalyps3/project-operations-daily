import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import MotionStudyResults from '../../components/solver/ergo/MotionStudyResults';
import { RetroButton, RetroChip, RetroField, RetroInput, RetroSelect } from '../../components/common/ui';
import { solvePMTS, solveTwoHandBalance, solveManMachine } from '../../services/ergo/motionStudyEngine';
import { generateRandomMotionStudyProblem, generateRandomManMachineProblem } from '../../services/ergoProblemGenerators';
import { saveSolveRecord } from '../../services/api';
import { getDayKey, isPastDailyDate } from '../../services/dailyChallengesService';
import { checkMatchesERGOCurrentDailyProblem } from '../../services/ergoDailyChallengesService';

const DEFAULT_PMTS = [
  { code: 'R14B', description: 'Reach to part', tmu: '14.4' },
  { code: 'G1A', description: 'Grasp part', tmu: '2.0' },
  { code: 'M12B', description: 'Move to fixture', tmu: '13.4' },
  { code: 'P1SE', description: 'Position part', tmu: '5.6' },
  { code: 'RL1', description: 'Release load', tmu: '2.0' },
];
const DEFAULT_TWO_HAND = [
  { id: '1', leftDesc: 'Reach & grasp housing', leftTime: '1.8', leftType: 'WORK', rightDesc: 'Wait', rightTime: '1.8', rightType: 'IDLE' },
  { id: '2', leftDesc: 'Hold housing', leftTime: '2.2', leftType: 'IDLE', rightDesc: 'Insert bolt', rightTime: '2.2', rightType: 'WORK' },
  { id: '3', leftDesc: 'Move assembly', leftTime: '1.5', leftType: 'WORK', rightDesc: 'Move to bin', rightTime: '1.5', rightType: 'WORK' },
  { id: '4', leftDesc: 'Release', leftTime: '0.5', leftType: 'WORK', rightDesc: 'Grasp next bolt', rightTime: '0.5', rightType: 'WORK' },
];
const DEFAULT_MM = { loadUnloadMin: '1.5', machineRunMin: '5.0', walkMin: '0.5', numMachines: '0', operatorRateHr: '12', machineRateHr: '18' };
const fieldStyle = { minWidth: '140px', flex: '1 1 155px' };

const MotionStudySolverPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState('PMTS');
  const [system, setSystem] = useState('MTM1');
  const [allowancePct, setAllowancePct] = useState('15');
  const [pmtsElements, setPmtsElements] = useState(DEFAULT_PMTS);
  const [twoHandElements, setTwoHandElements] = useState(DEFAULT_TWO_HAND);
  const [mm, setMm] = useState(DEFAULT_MM);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const executeSolve = (runMode, rawPayload, archiveKey = null) => {
    setErrorMsg('');
    if (!(archiveKey && isPastDailyDate(archiveKey))) {
      const lock = checkMatchesERGOCurrentDailyProblem('MS', rawPayload, getDayKey());
      if (lock?.isMatch) {
        setErrorMsg(lock.message);
        return;
      }
    }
    const res =
      runMode === 'TWO_HAND' ? solveTwoHandBalance(rawPayload)
        : runMode === 'MAN_MACHINE' ? solveManMachine(rawPayload)
          : solvePMTS(rawPayload);
    if (res?.error) {
      setErrorMsg(res.error);
      return;
    }
    setResults(res);
    const summary =
      runMode === 'TWO_HAND' ? `Two-Hand Eff = ${res.balanceEfficiencyPct}%`
        : runMode === 'MAN_MACHINE' ? `Man–Machine N* = ${res.optimalN}`
          : `${res.system} = ${res.totalTmu} TMU (${res.stdSeconds} s)`;
    saveSolveRecord('MS', {
      title: `MOTION STUDY (${runMode})`,
      method: runMode,
      summary,
      model: rawPayload,
    });
  };

  useEffect(() => {
    const m = location.state?.model;
    if (!m || typeof m !== 'object') return;
    const mmode = String(m.mode || 'PMTS').toUpperCase();
    const shouldAutoRun = Boolean(location.state?.autoRun);
    const validArchive = isPastDailyDate(location.state?.archiveDateKey) ? location.state.archiveDateKey : null;
    setMode(mmode);
    if (mmode === 'TWO_HAND' && Array.isArray(m.elements)) setTwoHandElements(m.elements.map((e, i) => ({ ...e, id: e.id || String(i + 1) })));
    else if (mmode === 'MAN_MACHINE') setMm((p) => ({ ...p, ...m }));
    else if (mmode === 'PMTS') {
      if (m.system) setSystem(m.system);
      if (m.allowancePct !== undefined) setAllowancePct(String(m.allowancePct));
      if (Array.isArray(m.elements)) setPmtsElements(m.elements);
    }
    setResults(null);
    setErrorMsg('');
    if (shouldAutoRun && validArchive) {
      executeSolve(mmode, { mode: mmode, ...m }, validArchive);
    }
  }, [location.state]);

  const handleRandom = () => {
    setErrorMsg('');
    if (mode === 'TWO_HAND') setTwoHandElements(generateRandomMotionStudyProblem('TWO_HAND').elements);
    else if (mode === 'MAN_MACHINE') setMm(generateRandomManMachineProblem());
    else {
      const r = generateRandomMotionStudyProblem('PMTS');
      setSystem(r.system || 'MTM1');
      setAllowancePct(String(r.allowancePct));
      setPmtsElements(r.elements);
    }
  };

  const handleReset = () => {
    setSystem('MTM1');
    setAllowancePct('15');
    setPmtsElements(DEFAULT_PMTS);
    setTwoHandElements(DEFAULT_TWO_HAND);
    setMm(DEFAULT_MM);
    setResults(null);
    setErrorMsg('');
  };

  const handleSolve = () => {
    const payload =
      mode === 'TWO_HAND' ? { mode: 'TWO_HAND', elements: twoHandElements }
        : mode === 'MAN_MACHINE' ? { mode: 'MAN_MACHINE', ...mm }
          : { mode: 'PMTS', system, allowancePct, elements: pmtsElements };
    executeSolve(mode, payload);
  };

  const openInVisual = () => {
    navigate('/visuals/work-study-chart', {
      state: { visualRecord: { id: `ms-${Date.now()}`, moduleId: 'work-study-chart', config: { mode: 'TWO_HAND', elements: twoHandElements } } },
    });
  };

  return (
    <OR2SolverPageShell
      title="MOTION STUDY — MTM-1 / MOST, TWO-HAND & WORKER–MACHINE"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={handleSolve}
      solveLabel="ANALYZE MOTION"
      errorMsg={errorMsg}
      toolbarLeft={
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'PMTS', label: 'PMTS (MTM-1 / MOST)' },
            { id: 'TWO_HAND', label: 'TWO-HANDED BALANCE' },
            { id: 'MAN_MACHINE', label: 'WORKER–MACHINE (N*)' },
          ].map((t) => (
            <RetroChip key={t.id} active={mode === t.id} onClick={() => { setMode(t.id); setResults(null); setErrorMsg(''); }}>
              {t.label}
            </RetroChip>
          ))}
        </div>
      }
      resultsView={results && <MotionStudyResults results={results} onReset={() => setResults(null)} onOpenVisual={openInVisual} />}
    >
      {mode === 'PMTS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <RetroField label="SYSTEM" style={{ minWidth: '180px' }}>
              <RetroSelect value={system} onChange={(e) => setSystem(e.target.value)}>
                <option value="MTM1">MTM-1 (TMU)</option>
                <option value="MOST">MOST (Index × 10 TMU)</option>
              </RetroSelect>
            </RetroField>
            <RetroField label="ALLOWANCE %" style={{ width: '120px' }}><RetroInput type="number" min="0" value={allowancePct} onChange={(e) => setAllowancePct(e.target.value)} /></RetroField>
          </div>
          {pmtsElements.map((el, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <RetroInput value={el.code} onChange={(e) => setPmtsElements((p) => p.map((x, i) => (i === idx ? { ...x, code: e.target.value } : x)))} placeholder="Code" style={{ width: '90px' }} />
              <RetroInput value={el.description} onChange={(e) => setPmtsElements((p) => p.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))} placeholder="Description" style={{ flex: '1 1 180px' }} />
              <RetroInput type="number" step="0.1" value={el.tmu} onChange={(e) => setPmtsElements((p) => p.map((x, i) => (i === idx ? { ...x, tmu: e.target.value } : x)))} placeholder={system === 'MOST' ? 'Idx' : 'TMU'} style={{ width: '90px' }} />
            </div>
          ))}
          <RetroButton size="sm" style={{ alignSelf: 'flex-start' }} onClick={() => setPmtsElements((p) => [...p, { code: `E${p.length + 1}`, description: 'Motion', tmu: '5' }])}>
            + ADD ELEMENT
          </RetroButton>
        </div>
      )}
      {mode === 'TWO_HAND' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {twoHandElements.map((el, idx) => (
            <div key={el.id || idx} style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
              <RetroInput value={el.leftDesc} onChange={(e) => setTwoHandElements((p) => p.map((x, i) => (i === idx ? { ...x, leftDesc: e.target.value } : x)))} placeholder="Left Hand" style={{ flex: '1 1 140px' }} />
              <RetroInput type="number" step="0.1" value={el.leftTime} onChange={(e) => setTwoHandElements((p) => p.map((x, i) => (i === idx ? { ...x, leftTime: e.target.value } : x)))} style={{ width: '74px' }} />
              <RetroSelect value={el.leftType} onChange={(e) => setTwoHandElements((p) => p.map((x, i) => (i === idx ? { ...x, leftType: e.target.value } : x)))}>
                <option value="WORK">L:WORK</option>
                <option value="IDLE">L:IDLE</option>
              </RetroSelect>
              <RetroInput value={el.rightDesc} onChange={(e) => setTwoHandElements((p) => p.map((x, i) => (i === idx ? { ...x, rightDesc: e.target.value } : x)))} placeholder="Right Hand" style={{ flex: '1 1 140px' }} />
              <RetroInput type="number" step="0.1" value={el.rightTime} onChange={(e) => setTwoHandElements((p) => p.map((x, i) => (i === idx ? { ...x, rightTime: e.target.value } : x)))} style={{ width: '74px' }} />
              <RetroSelect value={el.rightType} onChange={(e) => setTwoHandElements((p) => p.map((x, i) => (i === idx ? { ...x, rightType: e.target.value } : x)))}>
                <option value="WORK">R:WORK</option>
                <option value="IDLE">R:IDLE</option>
              </RetroSelect>
            </div>
          ))}
        </div>
      )}
      {mode === 'MAN_MACHINE' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="LOAD / UNLOAD L (min)" style={fieldStyle}><RetroInput type="number" step="0.1" value={mm.loadUnloadMin} onChange={(e) => setMm({ ...mm, loadUnloadMin: e.target.value })} /></RetroField>
          <RetroField label="MACHINE RUN M (min)" style={fieldStyle}><RetroInput type="number" step="0.1" value={mm.machineRunMin} onChange={(e) => setMm({ ...mm, machineRunMin: e.target.value })} /></RetroField>
          <RetroField label="WALK TIME W (min)" style={fieldStyle}><RetroInput type="number" step="0.1" value={mm.walkMin} onChange={(e) => setMm({ ...mm, walkMin: e.target.value })} /></RetroField>
          <RetroField label="MACHINES (0 = Auto N*)" style={fieldStyle}><RetroInput type="number" min="0" value={mm.numMachines} onChange={(e) => setMm({ ...mm, numMachines: e.target.value })} /></RetroField>
          <RetroField label="OPERATOR RATE ($/hr)" style={fieldStyle}><RetroInput type="number" value={mm.operatorRateHr} onChange={(e) => setMm({ ...mm, operatorRateHr: e.target.value })} /></RetroField>
          <RetroField label="MACHINE RATE ($/hr)" style={fieldStyle}><RetroInput type="number" value={mm.machineRateHr} onChange={(e) => setMm({ ...mm, machineRateHr: e.target.value })} /></RetroField>
        </div>
      )}
    </OR2SolverPageShell>
  );
};

export default MotionStudySolverPage;

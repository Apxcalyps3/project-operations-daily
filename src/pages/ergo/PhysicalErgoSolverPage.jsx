import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import PhysicalErgoResults from '../../components/solver/ergo/PhysicalErgoResults';
import { RetroButton, RetroChip, RetroField, RetroInput, RetroSelect } from '../../components/common/ui';
import {
  solveNioshLifting,
  solveMetabolicRest,
  solveCompositeLifting,
  solveL5S1Biomechanics,
  solveRulaReba,
  solveAnthropometry,
} from '../../services/ergo/physicalErgoEngine';
import { generateRandomPhysicalErgoProblem, generateRandomAnthropometryProblem } from '../../services/ergoProblemGenerators';
import { saveSolveRecord } from '../../services/api';
import { getDayKey, isPastDailyDate } from '../../services/dailyChallengesService';
import { checkMatchesERGOCurrentDailyProblem } from '../../services/ergoDailyChallengesService';

const DEFAULT_NIOSH = { units: 'METRIC', loadWeight: '18', horizontalH: '35', verticalV: '70', travelD: '40', asymmetryA: '30', frequencyF: '2', durationCategory: 'MODERATE', coupling: 'FAIR' };
const DEFAULT_META = { taskEnergyKcalMin: '7.2', maxAcceptableKcalMin: '5.0', basalKcalMin: '1.5', shiftMinutes: '480' };
const DEFAULT_CLI_TASKS = [
  { name: 'Task A', loadWeight: '14', horizontalH: '30', verticalV: '70', travelD: '35', asymmetryA: '15', frequencyF: '1', durationCategory: 'MODERATE', coupling: 'GOOD' },
  { name: 'Task B', loadWeight: '12', horizontalH: '40', verticalV: '60', travelD: '45', asymmetryA: '30', frequencyF: '2', durationCategory: 'MODERATE', coupling: 'FAIR' },
  { name: 'Task C', loadWeight: '10', horizontalH: '35', verticalV: '85', travelD: '30', asymmetryA: '0', frequencyF: '1.5', durationCategory: 'MODERATE', coupling: 'FAIR' },
];
const DEFAULT_L5S1 = { bodyMassKg: '75', loadMassKg: '15', torsoAngleDeg: '35', loadMomentArmCm: '45', torsoMomentArmCm: '22', erectorSpinaeArmCm: '5' };
const DEFAULT_RULA = { tool: 'RULA', upperArm: '2', lowerArm: '2', wrist: '2', wristTwist: '1', neck: '2', trunk: '3', legs: '1', forceLoad: '1', muscleActivity: '1', coupling: '0' };
const DEFAULT_ANTHRO = { mean: '170', stdDev: '7.2', percentile: '95', designType: 'CLEARANCE', lowPct: '5', highPct: '95', unit: 'cm' };

const fieldStyle = { minWidth: '140px', flex: '1 1 155px' };

const PhysicalErgoSolverPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState('NIOSH');
  const [niosh, setNiosh] = useState(DEFAULT_NIOSH);
  const [meta, setMeta] = useState(DEFAULT_META);
  const [cliTasks, setCliTasks] = useState(DEFAULT_CLI_TASKS);
  const [l5s1, setL5s1] = useState(DEFAULT_L5S1);
  const [rula, setRula] = useState(DEFAULT_RULA);
  const [anthro, setAnthro] = useState(DEFAULT_ANTHRO);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const executeSolve = (runMode, rawPayload, archiveKey = null) => {
    setErrorMsg('');
    if (!(archiveKey && isPastDailyDate(archiveKey))) {
      const lock = checkMatchesERGOCurrentDailyProblem('PE', rawPayload, getDayKey());
      if (lock?.isMatch) {
        setErrorMsg(lock.message);
        return;
      }
    }

    const res =
      runMode === 'METABOLIC' ? solveMetabolicRest(rawPayload)
        : runMode === 'CLI' ? solveCompositeLifting({ units: rawPayload.units || 'METRIC', tasks: rawPayload.tasks || [] })
          : runMode === 'L5S1' ? solveL5S1Biomechanics(rawPayload)
            : runMode === 'RULA_REBA' ? solveRulaReba(rawPayload)
              : runMode === 'ANTHROPOMETRY' ? solveAnthropometry(rawPayload)
                : solveNioshLifting(rawPayload);

    if (res?.error) {
      setErrorMsg(res.error);
      return;
    }
    setResults(res);

    const summary =
      runMode === 'METABOLIC' ? `Metabolic Rest Allowance: ${res.restAllowancePct}%`
        : runMode === 'CLI' ? `Composite Lifting Index: CLI = ${res.cli}`
          : runMode === 'L5S1' ? `L5/S1 Compression = ${Math.round(res.compressionN)} N`
            : runMode === 'RULA_REBA' ? `${res.tool} Score = ${res.finalScore}/${res.maxScore}`
              : runMode === 'ANTHROPOMETRY' ? `Anthropometry P${res.percentile} = ${res.value} ${res.unit}`
                : `NIOSH RWL = ${res.rwl} ${res.massUnit} | LI = ${res.li ?? '∞'}`;
    saveSolveRecord('PE', {
      title: `PHYSICAL ERGONOMICS (${runMode})`,
      method: runMode,
      summary,
      model: rawPayload,
    });
  };

  useEffect(() => {
    const m = location.state?.model;
    if (!m || typeof m !== 'object') return;
    const mm = String(m.mode || 'NIOSH').toUpperCase();
    const shouldAutoRun = Boolean(location.state?.autoRun);
    const validArchive = isPastDailyDate(location.state?.archiveDateKey) ? location.state.archiveDateKey : null;
    setMode(mm);
    if (mm === 'METABOLIC') setMeta((p) => ({ ...p, ...m }));
    else if (mm === 'CLI' && Array.isArray(m.tasks)) setCliTasks(m.tasks);
    else if (mm === 'L5S1') setL5s1((p) => ({ ...p, ...m }));
    else if (mm === 'RULA_REBA') setRula((p) => ({ ...p, ...m }));
    else if (mm === 'ANTHROPOMETRY') setAnthro((p) => ({ ...p, ...m }));
    else setNiosh((p) => ({ ...p, ...m }));
    setResults(null);
    setErrorMsg('');
    if (shouldAutoRun && validArchive) {
      executeSolve(mm, { mode: mm, ...m }, validArchive);
    }
  }, [location.state]);

  const handleRandom = () => {
    setErrorMsg('');
    if (mode === 'METABOLIC') {
      const r = generateRandomPhysicalErgoProblem('METABOLIC');
      setMeta({ ...DEFAULT_META, ...r });
    } else if (mode === 'ANTHROPOMETRY') {
      setAnthro({ ...DEFAULT_ANTHRO, ...generateRandomAnthropometryProblem() });
    } else if (mode === 'L5S1') {
      setL5s1({ bodyMassKg: '72', loadMassKg: String([10, 15, 20, 25][Math.floor(Math.random() * 4)]), torsoAngleDeg: String([20, 35, 45, 55][Math.floor(Math.random() * 4)]), loadMomentArmCm: '45', torsoMomentArmCm: '22', erectorSpinaeArmCm: '5' });
    } else if (mode === 'RULA_REBA') {
      setRula({ ...rula, upperArm: String(1 + Math.floor(Math.random() * 5)), neck: String(1 + Math.floor(Math.random() * 4)), trunk: String(1 + Math.floor(Math.random() * 4)), forceLoad: String(Math.floor(Math.random() * 3)) });
    } else if (mode === 'CLI') {
      setCliTasks(DEFAULT_CLI_TASKS.map((t) => ({ ...t, loadWeight: String(8 + Math.floor(Math.random() * 10)) })));
    } else {
      const r = generateRandomPhysicalErgoProblem('NIOSH');
      setNiosh({ ...DEFAULT_NIOSH, ...r });
    }
  };

  const handleReset = () => {
    setNiosh(DEFAULT_NIOSH);
    setMeta(DEFAULT_META);
    setCliTasks(DEFAULT_CLI_TASKS);
    setL5s1(DEFAULT_L5S1);
    setRula(DEFAULT_RULA);
    setAnthro(DEFAULT_ANTHRO);
    setResults(null);
    setErrorMsg('');
  };

  const handleSolve = () => {
    const payload =
      mode === 'METABOLIC' ? { mode: 'METABOLIC', ...meta }
        : mode === 'CLI' ? { mode: 'CLI', units: niosh.units, tasks: cliTasks }
          : mode === 'L5S1' ? { mode: 'L5S1', ...l5s1 }
            : mode === 'RULA_REBA' ? { mode: 'RULA_REBA', ...rula }
              : mode === 'ANTHROPOMETRY' ? { mode: 'ANTHROPOMETRY', ...anthro }
                : { mode: 'NIOSH', ...niosh };
    executeSolve(mode, payload);
  };

  const openInVisual = () => {
    if (mode === 'ANTHROPOMETRY') {
      navigate('/visuals/nasa-tlx', {
        state: { visualRecord: { id: `pe-a-${Date.now()}`, moduleId: 'nasa-tlx', config: { mode: 'ANTHROPOMETRY', ...anthro } } },
      });
      return;
    }
    navigate('/visuals/niosh-lifting', {
      state: { visualRecord: { id: `pe-${Date.now()}`, moduleId: 'niosh-lifting', config: { ...niosh } } },
    });
  };

  return (
    <OR2SolverPageShell
      title="PHYSICAL ERGONOMICS — NIOSH, CLI, L5/S1, RULA/REBA & ANTHROPOMETRY"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={handleSolve}
      solveLabel="ANALYZE ERGONOMICS"
      errorMsg={errorMsg}
      toolbarLeft={
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'NIOSH', label: 'NIOSH RWL / LI' },
            { id: 'CLI', label: 'COMPOSITE LI' },
            { id: 'L5S1', label: 'L5/S1 BIOMECHANICS' },
            { id: 'RULA_REBA', label: 'RULA / REBA' },
            { id: 'ANTHROPOMETRY', label: 'ANTHROPOMETRY' },
            { id: 'METABOLIC', label: 'METABOLIC REST' },
          ].map((t) => (
            <RetroChip key={t.id} active={mode === t.id} onClick={() => { setMode(t.id); setResults(null); setErrorMsg(''); }}>
              {t.label}
            </RetroChip>
          ))}
        </div>
      }
      resultsView={
        results && (
          <PhysicalErgoResults
            results={results}
            onReset={() => setResults(null)}
            onOpenVisual={openInVisual}
            sharePayload={{
              solverType: 'PE',
              title: `Physical Ergonomics (${mode})`,
              model:
                mode === 'METABOLIC'
                  ? { mode: 'METABOLIC', ...meta }
                  : mode === 'CLI'
                    ? { mode: 'CLI', units: niosh.units, tasks: cliTasks }
                    : mode === 'L5S1'
                      ? { mode: 'L5S1', ...l5s1 }
                      : mode === 'RULA_REBA'
                        ? { mode: 'RULA_REBA', ...rula }
                        : mode === 'ANTHROPOMETRY'
                          ? { mode: 'ANTHROPOMETRY', ...anthro }
                          : { mode: 'NIOSH', ...niosh },
            }}
          />
        )
      }
    >
      {mode === 'NIOSH' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="UNITS" style={fieldStyle}>
            <RetroSelect value={niosh.units} onChange={(e) => setNiosh({ ...niosh, units: e.target.value })}>
              <option value="METRIC">Metric (kg, cm)</option>
              <option value="US">US Customary (lb, in)</option>
            </RetroSelect>
          </RetroField>
          <RetroField label={`LOAD WEIGHT (${niosh.units === 'US' ? 'lb' : 'kg'})`} style={fieldStyle}><RetroInput type="number" step="0.1" value={niosh.loadWeight} onChange={(e) => setNiosh({ ...niosh, loadWeight: e.target.value })} /></RetroField>
          <RetroField label={`HORIZONTAL H (${niosh.units === 'US' ? 'in' : 'cm'})`} style={fieldStyle}><RetroInput type="number" step="0.5" value={niosh.horizontalH} onChange={(e) => setNiosh({ ...niosh, horizontalH: e.target.value })} /></RetroField>
          <RetroField label={`VERTICAL V (${niosh.units === 'US' ? 'in' : 'cm'})`} style={fieldStyle}><RetroInput type="number" step="0.5" value={niosh.verticalV} onChange={(e) => setNiosh({ ...niosh, verticalV: e.target.value })} /></RetroField>
          <RetroField label={`TRAVEL D (${niosh.units === 'US' ? 'in' : 'cm'})`} style={fieldStyle}><RetroInput type="number" step="0.5" value={niosh.travelD} onChange={(e) => setNiosh({ ...niosh, travelD: e.target.value })} /></RetroField>
          <RetroField label="ASYMMETRY A (deg)" style={fieldStyle}><RetroInput type="number" min="0" max="135" value={niosh.asymmetryA} onChange={(e) => setNiosh({ ...niosh, asymmetryA: e.target.value })} /></RetroField>
          <RetroField label="FREQUENCY F (lifts/min)" style={fieldStyle}><RetroInput type="number" step="0.1" min="0" value={niosh.frequencyF} onChange={(e) => setNiosh({ ...niosh, frequencyF: e.target.value })} /></RetroField>
          <RetroField label="DURATION" style={fieldStyle}>
            <RetroSelect value={niosh.durationCategory} onChange={(e) => setNiosh({ ...niosh, durationCategory: e.target.value })}>
              <option value="SHORT">Short (≤ 1 hr)</option>
              <option value="MODERATE">Moderate (1–2 hrs)</option>
              <option value="LONG">Long (2–8 hrs)</option>
            </RetroSelect>
          </RetroField>
          <RetroField label="COUPLING" style={fieldStyle}>
            <RetroSelect value={niosh.coupling} onChange={(e) => setNiosh({ ...niosh, coupling: e.target.value })}>
              <option value="GOOD">Good</option>
              <option value="FAIR">Fair</option>
              <option value="POOR">Poor</option>
            </RetroSelect>
          </RetroField>
        </div>
      )}

      {mode === 'CLI' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {cliTasks.map((t, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <RetroField label="TASK" style={{ flex: '1 1 110px' }}><RetroInput value={t.name} onChange={(e) => setCliTasks((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))} /></RetroField>
              <RetroField label="LOAD" style={{ width: '78px' }}><RetroInput type="number" value={t.loadWeight} onChange={(e) => setCliTasks((p) => p.map((x, i) => (i === idx ? { ...x, loadWeight: e.target.value } : x)))} /></RetroField>
              <RetroField label="H" style={{ width: '70px' }}><RetroInput type="number" value={t.horizontalH} onChange={(e) => setCliTasks((p) => p.map((x, i) => (i === idx ? { ...x, horizontalH: e.target.value } : x)))} /></RetroField>
              <RetroField label="V" style={{ width: '70px' }}><RetroInput type="number" value={t.verticalV} onChange={(e) => setCliTasks((p) => p.map((x, i) => (i === idx ? { ...x, verticalV: e.target.value } : x)))} /></RetroField>
              <RetroField label="D" style={{ width: '70px' }}><RetroInput type="number" value={t.travelD} onChange={(e) => setCliTasks((p) => p.map((x, i) => (i === idx ? { ...x, travelD: e.target.value } : x)))} /></RetroField>
              <RetroField label="A°" style={{ width: '68px' }}><RetroInput type="number" value={t.asymmetryA} onChange={(e) => setCliTasks((p) => p.map((x, i) => (i === idx ? { ...x, asymmetryA: e.target.value } : x)))} /></RetroField>
              <RetroField label="F/min" style={{ width: '76px' }}><RetroInput type="number" step="0.5" value={t.frequencyF} onChange={(e) => setCliTasks((p) => p.map((x, i) => (i === idx ? { ...x, frequencyF: e.target.value } : x)))} /></RetroField>
            </div>
          ))}
          <RetroButton size="sm" style={{ alignSelf: 'flex-start' }} onClick={() => setCliTasks((p) => [...p, { name: `Task ${String.fromCharCode(65 + p.length)}`, loadWeight: '10', horizontalH: '35', verticalV: '70', travelD: '30', asymmetryA: '15', frequencyF: '1', durationCategory: 'MODERATE', coupling: 'FAIR' }])}>
            + ADD SUBTASK
          </RetroButton>
        </div>
      )}

      {mode === 'L5S1' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="BODY MASS (kg)" style={fieldStyle}><RetroInput type="number" value={l5s1.bodyMassKg} onChange={(e) => setL5s1({ ...l5s1, bodyMassKg: e.target.value })} /></RetroField>
          <RetroField label="LOAD MASS (kg)" style={fieldStyle}><RetroInput type="number" value={l5s1.loadMassKg} onChange={(e) => setL5s1({ ...l5s1, loadMassKg: e.target.value })} /></RetroField>
          <RetroField label="TORSO ANGLE θ (deg)" style={fieldStyle}><RetroInput type="number" min="0" max="90" value={l5s1.torsoAngleDeg} onChange={(e) => setL5s1({ ...l5s1, torsoAngleDeg: e.target.value })} /></RetroField>
          <RetroField label="LOAD ARM (cm)" style={fieldStyle}><RetroInput type="number" value={l5s1.loadMomentArmCm} onChange={(e) => setL5s1({ ...l5s1, loadMomentArmCm: e.target.value })} /></RetroField>
          <RetroField label="TORSO COM ARM (cm)" style={fieldStyle}><RetroInput type="number" value={l5s1.torsoMomentArmCm} onChange={(e) => setL5s1({ ...l5s1, torsoMomentArmCm: e.target.value })} /></RetroField>
          <RetroField label="MUSCLE ARM (cm)" style={fieldStyle}><RetroInput type="number" step="0.5" value={l5s1.erectorSpinaeArmCm} onChange={(e) => setL5s1({ ...l5s1, erectorSpinaeArmCm: e.target.value })} /></RetroField>
        </div>
      )}

      {mode === 'RULA_REBA' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="ASSESSMENT TOOL" style={fieldStyle}>
            <RetroSelect value={rula.tool} onChange={(e) => setRula({ ...rula, tool: e.target.value })}>
              <option value="RULA">RULA (1–7)</option>
              <option value="REBA">REBA (1–15)</option>
            </RetroSelect>
          </RetroField>
          <RetroField label="UPPER ARM (1–6)" style={fieldStyle}><RetroInput type="number" min="1" max="6" value={rula.upperArm} onChange={(e) => setRula({ ...rula, upperArm: e.target.value })} /></RetroField>
          <RetroField label="LOWER ARM (1–3)" style={fieldStyle}><RetroInput type="number" min="1" max="3" value={rula.lowerArm} onChange={(e) => setRula({ ...rula, lowerArm: e.target.value })} /></RetroField>
          <RetroField label="WRIST (1–4)" style={fieldStyle}><RetroInput type="number" min="1" max="4" value={rula.wrist} onChange={(e) => setRula({ ...rula, wrist: e.target.value })} /></RetroField>
          <RetroField label="NECK (1–6)" style={fieldStyle}><RetroInput type="number" min="1" max="6" value={rula.neck} onChange={(e) => setRula({ ...rula, neck: e.target.value })} /></RetroField>
          <RetroField label="TRUNK (1–6)" style={fieldStyle}><RetroInput type="number" min="1" max="6" value={rula.trunk} onChange={(e) => setRula({ ...rula, trunk: e.target.value })} /></RetroField>
          <RetroField label="LEGS (1–4)" style={fieldStyle}><RetroInput type="number" min="1" max="4" value={rula.legs} onChange={(e) => setRula({ ...rula, legs: e.target.value })} /></RetroField>
          <RetroField label="FORCE / LOAD (0–3)" style={fieldStyle}><RetroInput type="number" min="0" max="3" value={rula.forceLoad} onChange={(e) => setRula({ ...rula, forceLoad: e.target.value })} /></RetroField>
          <RetroField label={rula.tool === 'REBA' ? 'ACTIVITY (0–3)' : 'MUSCLE USE (0–1)'} style={fieldStyle}><RetroInput type="number" min="0" max="3" value={rula.muscleActivity} onChange={(e) => setRula({ ...rula, muscleActivity: e.target.value })} /></RetroField>
          {rula.tool === 'REBA' && <RetroField label="COUPLING (0–3)" style={fieldStyle}><RetroInput type="number" min="0" max="3" value={rula.coupling} onChange={(e) => setRula({ ...rula, coupling: e.target.value })} /></RetroField>}
        </div>
      )}

      {mode === 'ANTHROPOMETRY' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="MEAN μ" style={fieldStyle}><RetroInput type="number" step="0.1" value={anthro.mean} onChange={(e) => setAnthro({ ...anthro, mean: e.target.value })} /></RetroField>
          <RetroField label="STD DEV σ" style={fieldStyle}><RetroInput type="number" step="0.1" value={anthro.stdDev} onChange={(e) => setAnthro({ ...anthro, stdDev: e.target.value })} /></RetroField>
          <RetroField label="TARGET PERCENTILE" style={fieldStyle}><RetroInput type="number" min="1" max="99" value={anthro.percentile} onChange={(e) => setAnthro({ ...anthro, percentile: e.target.value })} /></RetroField>
          <RetroField label="DESIGN STRATEGY" style={fieldStyle}>
            <RetroSelect value={anthro.designType} onChange={(e) => setAnthro({ ...anthro, designType: e.target.value })}>
              <option value="CLEARANCE">Clearance (P95)</option>
              <option value="REACH">Reach (P5)</option>
              <option value="ADJUSTABLE">Adjustable Range</option>
            </RetroSelect>
          </RetroField>
          <RetroField label="LOW % / HIGH %" style={fieldStyle}>
            <div style={{ display: 'flex', gap: '6px' }}>
              <RetroInput type="number" min="1" max="50" value={anthro.lowPct} onChange={(e) => setAnthro({ ...anthro, lowPct: e.target.value })} />
              <RetroInput type="number" min="50" max="99" value={anthro.highPct} onChange={(e) => setAnthro({ ...anthro, highPct: e.target.value })} />
            </div>
          </RetroField>
          <RetroField label="UNIT" style={{ width: '90px' }}><RetroInput value={anthro.unit} onChange={(e) => setAnthro({ ...anthro, unit: e.target.value })} /></RetroField>
        </div>
      )}

      {mode === 'METABOLIC' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="TASK ENERGY E (kcal/min)" style={fieldStyle}><RetroInput type="number" step="0.1" value={meta.taskEnergyKcalMin} onChange={(e) => setMeta({ ...meta, taskEnergyKcalMin: e.target.value })} /></RetroField>
          <RetroField label="MAX ACCEPTABLE Eₘₐₓ (kcal/min)" style={fieldStyle}><RetroInput type="number" step="0.1" value={meta.maxAcceptableKcalMin} onChange={(e) => setMeta({ ...meta, maxAcceptableKcalMin: e.target.value })} /></RetroField>
          <RetroField label="BASAL E₀ (kcal/min)" style={fieldStyle}><RetroInput type="number" step="0.1" value={meta.basalKcalMin} onChange={(e) => setMeta({ ...meta, basalKcalMin: e.target.value })} /></RetroField>
          <RetroField label="SHIFT MINUTES" style={fieldStyle}><RetroInput type="number" value={meta.shiftMinutes} onChange={(e) => setMeta({ ...meta, shiftMinutes: e.target.value })} /></RetroField>
        </div>
      )}
    </OR2SolverPageShell>
  );
};

export default PhysicalErgoSolverPage;

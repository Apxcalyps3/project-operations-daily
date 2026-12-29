import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import CognitiveErgoResults from '../../components/solver/ergo/CognitiveErgoResults';
import { RetroButton, RetroChip, RetroField, RetroInput, RetroSelect } from '../../components/common/ui';
import {
  solveFittsLaw,
  solveHickHyman,
  solveSignalDetection,
  solveNasaTlx,
  solveTherp,
  solvePsychophysics,
  NASA_TLX_DIMENSIONS,
} from '../../services/ergo/cognitiveErgoEngine';
import { generateRandomCognitiveErgoProblem, generateRandomNasaTlxProblem } from '../../services/ergoProblemGenerators';
import { saveSolveRecord } from '../../services/api';
import { getDayKey, isPastDailyDate } from '../../services/dailyChallengesService';
import { checkMatchesERGOCurrentDailyProblem } from '../../services/ergoDailyChallengesService';

const fieldStyle = { minWidth: '140px', flex: '1 1 155px' };
const DEFAULT_TLX = {
  modeType: 'WEIGHTED',
  ratings: { mental: '75', physical: '30', temporal: '65', performance: '40', effort: '70', frustration: '50' },
  weights: { mental: '4', physical: '1', temporal: '3', performance: '2', effort: '3', frustration: '2' },
};
const DEFAULT_THERP = {
  structure: 'SERIES',
  recoveryFactor: '1.0',
  hepTasks: [
    { name: 'Read Gauge', hep: '0.01' },
    { name: 'Select Valve', hep: '0.005' },
    { name: 'Verify Setpoint', hep: '0.02' },
  ],
};
const DEFAULT_PSYCHO = { subMode: 'WEBER', baseIntensity: '100', weberK: '0.02', stevensK: '1.0', stevensN: '0.67', viewingDistMm: '600', visualAngleArcMin: '18', charHeightMm: '' };

const CognitiveErgoSolverPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState('FITTS');
  const [fitts, setFitts] = useState({ aMs: '100', bMs: '150', distanceD: '320', targetWidthW: '40' });
  const [hick, setHick] = useState({ aMs: '200', bMs: '155', numChoices: '8', probsText: '' });
  const [sdt, setSdt] = useState({ hits: '42', misses: '8', falseAlarms: '6', correctRejections: '44' });
  const [tlx, setTlx] = useState(DEFAULT_TLX);
  const [therp, setTherp] = useState(DEFAULT_THERP);
  const [psycho, setPsycho] = useState(DEFAULT_PSYCHO);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const executeSolve = (runMode, rawPayload, archiveKey = null) => {
    setErrorMsg('');
    if (!(archiveKey && isPastDailyDate(archiveKey))) {
      const lock = checkMatchesERGOCurrentDailyProblem('CE', rawPayload, getDayKey());
      if (lock?.isMatch) {
        setErrorMsg(lock.message);
        return;
      }
    }
    const res =
      runMode === 'HICK' ? solveHickHyman(rawPayload)
        : runMode === 'SDT' ? solveSignalDetection(rawPayload)
          : runMode === 'NASA_TLX' ? solveNasaTlx(rawPayload)
            : runMode === 'THERP' ? solveTherp(rawPayload)
              : runMode === 'PSYCHOPHYSICS' ? solvePsychophysics(rawPayload)
                : solveFittsLaw(rawPayload);
    if (res?.error) {
      setErrorMsg(res.error);
      return;
    }
    setResults(res);
    const summary =
      runMode === 'HICK' ? `Hick RT = ${res.rtMs} ms`
        : runMode === 'SDT' ? `SDT d′ = ${res.dPrime}`
          : runMode === 'NASA_TLX' ? `NASA-TLX (${res.modeType}) = ${res.activeScore}`
            : runMode === 'THERP' ? `THERP R = ${(res.netReliability * 100).toFixed(2)}%`
              : runMode === 'PSYCHOPHYSICS' ? `Psychophysics (${res.subMode})`
                : `Fitts MT = ${res.mtMs} ms`;
    saveSolveRecord('CE', {
      title: `COGNITIVE ERGONOMICS (${runMode})`,
      method: runMode,
      summary,
      model: rawPayload,
    });
  };

  useEffect(() => {
    const m = location.state?.model;
    if (!m || typeof m !== 'object') return;
    const mm = String(m.mode || 'FITTS').toUpperCase();
    const shouldAutoRun = Boolean(location.state?.autoRun);
    const validArchive = isPastDailyDate(location.state?.archiveDateKey) ? location.state.archiveDateKey : null;
    setMode(mm);
    if (mm === 'HICK') setHick((prev) => ({ ...prev, aMs: String(m.aMs ?? prev.aMs), bMs: String(m.bMs ?? prev.bMs), numChoices: String(m.numChoices ?? prev.numChoices) }));
    else if (mm === 'SDT') setSdt({ hits: String(m.hits ?? 42), misses: String(m.misses ?? 8), falseAlarms: String(m.falseAlarms ?? 6), correctRejections: String(m.correctRejections ?? 44) });
    else if (mm === 'NASA_TLX') setTlx((p) => ({ ...p, ...m }));
    else if (mm === 'THERP') setTherp((p) => ({ ...p, ...m }));
    else if (mm === 'PSYCHOPHYSICS') setPsycho((p) => ({ ...p, ...m }));
    else setFitts({ aMs: String(m.aMs ?? 100), bMs: String(m.bMs ?? 150), distanceD: String(m.distanceD ?? 320), targetWidthW: String(m.targetWidthW ?? 40) });
    setResults(null);
    setErrorMsg('');
    if (shouldAutoRun && validArchive) {
      executeSolve(mm, { mode: mm, ...m }, validArchive);
    }
  }, [location.state]);

  const handleRandom = () => {
    setErrorMsg('');
    if (mode === 'HICK') { const r = generateRandomCognitiveErgoProblem('HICK'); setHick({ aMs: r.aMs, bMs: r.bMs, numChoices: r.numChoices, probsText: '' }); }
    else if (mode === 'SDT') { const r = generateRandomCognitiveErgoProblem('SDT'); setSdt({ hits: r.hits, misses: r.misses, falseAlarms: r.falseAlarms, correctRejections: r.correctRejections }); }
    else if (mode === 'NASA_TLX') setTlx(generateRandomNasaTlxProblem());
    else if (mode === 'THERP') setTherp({ ...DEFAULT_THERP, hepTasks: [{ name: 'Step 1', hep: '0.01' }, { name: 'Step 2', hep: String([0.005, 0.015, 0.03][Math.floor(Math.random() * 3)]) }] });
    else if (mode === 'PSYCHOPHYSICS') setPsycho({ ...psycho, baseIntensity: String([50, 100, 200][Math.floor(Math.random() * 3)]) });
    else { const r = generateRandomCognitiveErgoProblem('FITTS'); setFitts({ aMs: r.aMs, bMs: r.bMs, distanceD: r.distanceD, targetWidthW: r.targetWidthW }); }
  };

  const handleReset = () => {
    setFitts({ aMs: '100', bMs: '150', distanceD: '320', targetWidthW: '40' });
    setHick({ aMs: '200', bMs: '155', numChoices: '8', probsText: '' });
    setSdt({ hits: '42', misses: '8', falseAlarms: '6', correctRejections: '44' });
    setTlx(DEFAULT_TLX);
    setTherp(DEFAULT_THERP);
    setPsycho(DEFAULT_PSYCHO);
    setResults(null);
    setErrorMsg('');
  };

  const handleSolve = () => {
    let payload;
    if (mode === 'HICK') {
      const probabilities = hick.probsText.trim() ? hick.probsText.split(/[,\s]+/).map(Number).filter((v) => Number.isFinite(v) && v > 0) : null;
      payload = { mode: 'HICK', aMs: hick.aMs, bMs: hick.bMs, numChoices: hick.numChoices, probabilities };
    } else if (mode === 'SDT') {
      payload = { mode: 'SDT', ...sdt };
    } else if (mode === 'NASA_TLX') {
      payload = { mode: 'NASA_TLX', ...tlx };
    } else if (mode === 'THERP') {
      payload = { mode: 'THERP', ...therp };
    } else if (mode === 'PSYCHOPHYSICS') {
      payload = { mode: 'PSYCHOPHYSICS', ...psycho };
    } else {
      payload = { mode: 'FITTS', ...fitts };
    }
    executeSolve(mode, payload);
  };

  const openInVisual = () => {
    if (mode === 'NASA_TLX') {
      navigate('/visuals/nasa-tlx', {
        state: { visualRecord: { id: `ce-tlx-${Date.now()}`, moduleId: 'nasa-tlx', config: { mode: 'NASA_TLX', ...tlx } } },
      });
      return;
    }
    navigate('/visuals/cognitive-curve', {
      state: { visualRecord: { id: `ce-${Date.now()}`, moduleId: 'cognitive-curve', config: mode === 'HICK' ? { mode: 'HICK', ...hick } : { mode: 'FITTS', ...fitts } } },
    });
  };

  return (
    <OR2SolverPageShell
      title="COGNITIVE ERGONOMICS — FITTS, HICK, SDT, NASA-TLX, THERP & PSYCHOPHYSICS"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={handleSolve}
      solveLabel="ANALYZE COGNITIVE MODEL"
      errorMsg={errorMsg}
      toolbarLeft={
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'FITTS', label: "FITTS'S LAW" },
            { id: 'HICK', label: 'HICK–HYMAN' },
            { id: 'SDT', label: 'SIGNAL DETECTION' },
            { id: 'NASA_TLX', label: 'NASA-TLX' },
            { id: 'THERP', label: 'THERP (HRA)' },
            { id: 'PSYCHOPHYSICS', label: 'PSYCHOPHYSICS' },
          ].map((t) => (
            <RetroChip key={t.id} active={mode === t.id} onClick={() => { setMode(t.id); setResults(null); setErrorMsg(''); }}>
              {t.label}
            </RetroChip>
          ))}
        </div>
      }
      resultsView={results && <CognitiveErgoResults results={results} onReset={() => setResults(null)} onOpenVisual={openInVisual} />}
    >
      {mode === 'FITTS' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="INTERCEPT a (ms)" style={fieldStyle}><RetroInput type="number" value={fitts.aMs} onChange={(e) => setFitts({ ...fitts, aMs: e.target.value })} /></RetroField>
          <RetroField label="SLOPE b (ms/bit)" style={fieldStyle}><RetroInput type="number" value={fitts.bMs} onChange={(e) => setFitts({ ...fitts, bMs: e.target.value })} /></RetroField>
          <RetroField label="DISTANCE D" style={fieldStyle}><RetroInput type="number" value={fitts.distanceD} onChange={(e) => setFitts({ ...fitts, distanceD: e.target.value })} /></RetroField>
          <RetroField label="TARGET WIDTH W" style={fieldStyle}><RetroInput type="number" value={fitts.targetWidthW} onChange={(e) => setFitts({ ...fitts, targetWidthW: e.target.value })} /></RetroField>
        </div>
      )}
      {mode === 'HICK' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="INTERCEPT a (ms)" style={fieldStyle}><RetroInput type="number" value={hick.aMs} onChange={(e) => setHick({ ...hick, aMs: e.target.value })} /></RetroField>
          <RetroField label="SLOPE b (ms/bit)" style={fieldStyle}><RetroInput type="number" value={hick.bMs} onChange={(e) => setHick({ ...hick, bMs: e.target.value })} /></RetroField>
          <RetroField label="CHOICES (n)" style={fieldStyle}><RetroInput type="number" min="1" value={hick.numChoices} onChange={(e) => setHick({ ...hick, numChoices: e.target.value })} /></RetroField>
          <RetroField label="UNEQUAL PROBS (optional)" style={{ ...fieldStyle, flex: '2 1 220px' }}><RetroInput type="text" placeholder="e.g. 0.5, 0.25, 0.25" value={hick.probsText} onChange={(e) => setHick({ ...hick, probsText: e.target.value })} /></RetroField>
        </div>
      )}
      {mode === 'SDT' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="HITS" style={fieldStyle}><RetroInput type="number" min="0" value={sdt.hits} onChange={(e) => setSdt({ ...sdt, hits: e.target.value })} /></RetroField>
          <RetroField label="MISSES" style={fieldStyle}><RetroInput type="number" min="0" value={sdt.misses} onChange={(e) => setSdt({ ...sdt, misses: e.target.value })} /></RetroField>
          <RetroField label="FALSE ALARMS" style={fieldStyle}><RetroInput type="number" min="0" value={sdt.falseAlarms} onChange={(e) => setSdt({ ...sdt, falseAlarms: e.target.value })} /></RetroField>
          <RetroField label="CORRECT REJECTIONS" style={fieldStyle}><RetroInput type="number" min="0" value={sdt.correctRejections} onChange={(e) => setSdt({ ...sdt, correctRejections: e.target.value })} /></RetroField>
        </div>
      )}
      {mode === 'NASA_TLX' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <RetroField label="SCORING MODE" style={{ maxWidth: '280px' }}>
            <RetroSelect value={tlx.modeType} onChange={(e) => setTlx({ ...tlx, modeType: e.target.value })}>
              <option value="WEIGHTED">Weighted 15-Pair TLX</option>
              <option value="RAW">Raw TLX (Unweighted Mean)</option>
            </RetroSelect>
          </RetroField>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            {NASA_TLX_DIMENSIONS.map((d) => (
              <div key={d.key} className="solver-card-subtle" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span className="retro-field-label">{d.label}</span>
                <RetroInput type="number" min="0" max="100" value={tlx.ratings[d.key]} onChange={(e) => setTlx((p) => ({ ...p, ratings: { ...p.ratings, [d.key]: e.target.value } }))} placeholder="0–100" />
                {tlx.modeType === 'WEIGHTED' && (
                  <RetroInput type="number" min="0" max="5" value={tlx.weights[d.key]} onChange={(e) => setTlx((p) => ({ ...p, weights: { ...p.weights, [d.key]: e.target.value } }))} placeholder="Weight (0–5)" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {mode === 'THERP' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <RetroField label="SYSTEM STRUCTURE" style={fieldStyle}>
              <RetroSelect value={therp.structure} onChange={(e) => setTherp({ ...therp, structure: e.target.value })}>
                <option value="SERIES">Series (Sequential)</option>
                <option value="PARALLEL">Parallel (Redundant)</option>
              </RetroSelect>
            </RetroField>
            <RetroField label="RECOVERY FACTOR (0–1)" style={fieldStyle}><RetroInput type="number" step="0.05" min="0" max="1" value={therp.recoveryFactor} onChange={(e) => setTherp({ ...therp, recoveryFactor: e.target.value })} /></RetroField>
          </div>
          {therp.hepTasks.map((t, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <RetroInput value={t.name} onChange={(e) => setTherp((p) => ({ ...p, hepTasks: p.hepTasks.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) }))} placeholder="Task name" style={{ flex: '1 1 200px' }} />
              <RetroInput type="number" step="0.001" min="0" max="1" value={t.hep} onChange={(e) => setTherp((p) => ({ ...p, hepTasks: p.hepTasks.map((x, i) => (i === idx ? { ...x, hep: e.target.value } : x)) }))} placeholder="HEP (0–1)" style={{ width: '120px' }} />
            </div>
          ))}
          <RetroButton size="sm" style={{ alignSelf: 'flex-start' }} onClick={() => setTherp((p) => ({ ...p, hepTasks: [...p.hepTasks, { name: `Step ${p.hepTasks.length + 1}`, hep: '0.01' }] }))}>
            + ADD TASK
          </RetroButton>
        </div>
      )}
      {mode === 'PSYCHOPHYSICS' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="MODEL" style={fieldStyle}>
            <RetroSelect value={psycho.subMode} onChange={(e) => setPsycho({ ...psycho, subMode: e.target.value })}>
              <option value="WEBER">Weber–Fechner Law (JND)</option>
              <option value="STEVENS">Stevens&apos;s Power Law</option>
              <option value="VISUAL_ANGLE">Visual Angle / Legibility</option>
            </RetroSelect>
          </RetroField>
          {psycho.subMode === 'WEBER' && (
            <>
              <RetroField label="BASE INTENSITY (I)" style={fieldStyle}><RetroInput type="number" value={psycho.baseIntensity} onChange={(e) => setPsycho({ ...psycho, baseIntensity: e.target.value })} /></RetroField>
              <RetroField label="WEBER FRACTION (k)" style={fieldStyle}><RetroInput type="number" step="0.005" value={psycho.weberK} onChange={(e) => setPsycho({ ...psycho, weberK: e.target.value })} /></RetroField>
            </>
          )}
          {psycho.subMode === 'STEVENS' && (
            <>
              <RetroField label="INTENSITY (I)" style={fieldStyle}><RetroInput type="number" value={psycho.baseIntensity} onChange={(e) => setPsycho({ ...psycho, baseIntensity: e.target.value })} /></RetroField>
              <RetroField label="CONSTANT (k)" style={fieldStyle}><RetroInput type="number" step="0.1" value={psycho.stevensK} onChange={(e) => setPsycho({ ...psycho, stevensK: e.target.value })} /></RetroField>
              <RetroField label="EXPONENT (n)" style={fieldStyle}><RetroInput type="number" step="0.05" value={psycho.stevensN} onChange={(e) => setPsycho({ ...psycho, stevensN: e.target.value })} /></RetroField>
            </>
          )}
          {psycho.subMode === 'VISUAL_ANGLE' && (
            <>
              <RetroField label="VIEWING DISTANCE (mm)" style={fieldStyle}><RetroInput type="number" value={psycho.viewingDistMm} onChange={(e) => setPsycho({ ...psycho, viewingDistMm: e.target.value })} /></RetroField>
              <RetroField label="VISUAL ANGLE (arcmin)" style={fieldStyle}><RetroInput type="number" value={psycho.visualAngleArcMin} onChange={(e) => setPsycho({ ...psycho, visualAngleArcMin: e.target.value })} /></RetroField>
              <RetroField label="CHAR HEIGHT (mm, opt)" style={fieldStyle}><RetroInput type="number" step="0.1" placeholder="Auto from angle" value={psycho.charHeightMm} onChange={(e) => setPsycho({ ...psycho, charHeightMm: e.target.value })} /></RetroField>
            </>
          )}
        </div>
      )}
    </OR2SolverPageShell>
  );
};

export default CognitiveErgoSolverPage;

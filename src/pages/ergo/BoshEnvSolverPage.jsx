import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import BoshEnvResults from '../../components/solver/ergo/BoshEnvResults';
import { RetroButton, RetroChip, RetroField, RetroInput, RetroSelect } from '../../components/common/ui';
import {
  solveNoiseExposure,
  solveHeatStressWBGT,
  solveIlluminationLumen,
  solveVibrationExposure,
  solveBoshSafetyMetrics,
} from '../../services/ergo/boshEnvEngine';
import { generateRandomBoshEnvProblem } from '../../services/ergoProblemGenerators';
import { saveSolveRecord } from '../../services/api';
import { getDayKey, isPastDailyDate } from '../../services/dailyChallengesService';
import { checkMatchesERGOCurrentDailyProblem } from '../../services/ergoDailyChallengesService';

const DEFAULT_NOISE = {
  exchangeRateDb: '5',
  criterionDb: '90',
  intervals: [
    { label: 'Press Line', splDb: '92', hours: '3' },
    { label: 'Assembly', splDb: '86', hours: '3' },
    { label: 'Packing', splDb: '82', hours: '2' },
  ],
  splSources: '88, 88, 85',
  refSplDb: '96',
  refDistM: '1',
  targetDistM: '4',
  nrrDb: '25',
};

const DEFAULT_WBGT = { setting: 'INDOOR', tnwC: '26', tgC: '32', taC: '30', metabolicClass: 'MODERATE' };
const DEFAULT_LUMEN = { targetLux: '500', areaM2: '120', lampsPerLuminaire: '2', lumensPerLamp: '3200', cu: '0.65', mf: '0.80', intensityCd: '1200', distanceM: '2.0' };
const DEFAULT_VIB = { vibrationType: 'HAV', rmsAccel: '3.6', exposureHours: '4' };
const DEFAULT_SAFETY = {
  disablingInjuries: '4',
  lostWorkdays: '42',
  totalManHours: '500000',
  recordableCases: '9',
  dartCases: '5',
  chemicals: [
    { name: 'Toluene', conc: '25', tlv: '50' },
    { name: 'Acetone', conc: '120', tlv: '250' },
  ],
};

const fieldStyle = { minWidth: '145px', flex: '1 1 160px' };

const BoshEnvSolverPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState('NOISE');
  const [noise, setNoise] = useState(DEFAULT_NOISE);
  const [wbgt, setWbgt] = useState(DEFAULT_WBGT);
  const [lumen, setLumen] = useState(DEFAULT_LUMEN);
  const [vib, setVib] = useState(DEFAULT_VIB);
  const [safety, setSafety] = useState(DEFAULT_SAFETY);
  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const executeSolve = (runMode, rawPayload, archiveKey = null) => {
    setErrorMsg('');
    if (!(archiveKey && isPastDailyDate(archiveKey))) {
      const lock = checkMatchesERGOCurrentDailyProblem('BE', rawPayload, getDayKey());
      if (lock?.isMatch) {
        setErrorMsg(lock.message);
        return;
      }
    }

    const res =
      runMode === 'WBGT'
        ? solveHeatStressWBGT(rawPayload)
        : runMode === 'LUMEN'
          ? solveIlluminationLumen(rawPayload)
          : runMode === 'VIBRATION'
            ? solveVibrationExposure(rawPayload)
            : runMode === 'SAFETY'
              ? solveBoshSafetyMetrics(rawPayload)
              : solveNoiseExposure(rawPayload);

    if (res?.error) {
      setErrorMsg(res.error);
      return;
    }
    setResults(res);

    const summary =
      runMode === 'WBGT'
        ? `WBGT = ${res.wbgt} °C (${res.setting})`
        : runMode === 'LUMEN'
          ? `Lumen Method: ${res.requiredLuminaires} luminaires`
          : runMode === 'VIBRATION'
            ? `${res.vibrationType} A(8) = ${res.a8} m/s²`
            : runMode === 'SAFETY'
              ? `BOSH FR = ${res.fr} | TRIR = ${res.trir}`
              : `Noise TWA = ${res.twaDb} dBA | Dose = ${res.dosePct}%`;
    saveSolveRecord('BE', {
      title: `BOSH / ISO ENVIRONMENT (${runMode})`,
      method: runMode,
      summary,
      model: rawPayload,
    });
  };

  useEffect(() => {
    const m = location.state?.model;
    if (!m || typeof m !== 'object') return;
    const mm = String(m.mode || 'NOISE').toUpperCase();
    const shouldAutoRun = Boolean(location.state?.autoRun);
    const validArchive = isPastDailyDate(location.state?.archiveDateKey) ? location.state.archiveDateKey : null;
    setMode(mm);
    if (mm === 'WBGT') setWbgt((p) => ({ ...p, ...m }));
    else if (mm === 'LUMEN') setLumen((p) => ({ ...p, ...m }));
    else if (mm === 'VIBRATION') setVib((p) => ({ ...p, ...m }));
    else if (mm === 'SAFETY') setSafety((p) => ({ ...p, ...m }));
    else setNoise((p) => ({ ...p, ...m }));
    setResults(null);
    setErrorMsg('');
    if (shouldAutoRun && validArchive) {
      executeSolve(mm, { mode: mm, ...m }, validArchive);
    }
  }, [location.state]);

  const handleRandom = () => {
    const r = generateRandomBoshEnvProblem(mode);
    if (mode === 'WBGT') setWbgt(r);
    else if (mode === 'LUMEN') setLumen(r);
    else if (mode === 'VIBRATION') setVib(r);
    else if (mode === 'SAFETY') setSafety(r);
    else setNoise(r);
    setErrorMsg('');
  };

  const handleReset = () => {
    if (mode === 'WBGT') setWbgt(DEFAULT_WBGT);
    else if (mode === 'LUMEN') setLumen(DEFAULT_LUMEN);
    else if (mode === 'VIBRATION') setVib(DEFAULT_VIB);
    else if (mode === 'SAFETY') setSafety(DEFAULT_SAFETY);
    else setNoise(DEFAULT_NOISE);
    setResults(null);
    setErrorMsg('');
  };

  const handleSolve = () => {
    const payload =
      mode === 'WBGT'
        ? { mode: 'WBGT', ...wbgt }
        : mode === 'LUMEN'
          ? { mode: 'LUMEN', ...lumen }
          : mode === 'VIBRATION'
            ? { mode: 'VIBRATION', ...vib }
            : mode === 'SAFETY'
              ? { mode: 'SAFETY', ...safety }
              : { mode: 'NOISE', ...noise };
    executeSolve(mode, payload);
  };

  const openInVisual = () => {
    navigate('/visuals/bosh-env', {
      state: {
        visualRecord: {
          id: `be-${Date.now()}`,
          moduleId: 'bosh-env',
          config: mode === 'WBGT' ? { mode: 'WBGT', ...wbgt } : { mode: 'NOISE', ...noise },
        },
      },
    });
  };

  return (
    <OR2SolverPageShell
      title="ENVIRONMENTAL ERGONOMICS & BOSH / ISO"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={handleSolve}
      solveLabel="ANALYZE BOSH / ISO"
      errorMsg={errorMsg}
      toolbarLeft={
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'NOISE', label: 'NOISE (dB / TWA)' },
            { id: 'WBGT', label: 'HEAT STRESS (WBGT)' },
            { id: 'LUMEN', label: 'ILLUMINATION (LUMEN)' },
            { id: 'VIBRATION', label: 'VIBRATION A(8)' },
            { id: 'SAFETY', label: 'BOSH SAFETY METRICS' },
          ].map((t) => (
            <RetroChip key={t.id} active={mode === t.id} onClick={() => { setMode(t.id); setResults(null); setErrorMsg(''); }}>
              {t.label}
            </RetroChip>
          ))}
        </div>
      }
      resultsView={
        results && (
          <BoshEnvResults
            results={results}
            onReset={() => setResults(null)}
            onOpenVisual={openInVisual}
            sharePayload={{
              solverType: 'BE',
              title: `Environmental Ergo & BOSH (${mode})`,
              model:
                mode === 'WBGT'
                  ? { mode: 'WBGT', ...wbgt }
                  : mode === 'LUMEN'
                    ? { mode: 'LUMEN', ...lumen }
                    : mode === 'VIBRATION'
                      ? { mode: 'VIBRATION', ...vib }
                      : mode === 'SAFETY'
                        ? { mode: 'SAFETY', ...safety }
                        : { mode: 'NOISE', ...noise },
            }}
          />
        )
      }
    >
      {mode === 'NOISE' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <RetroField label="EXCHANGE RATE" style={fieldStyle}>
              <RetroSelect value={noise.exchangeRateDb} onChange={(e) => setNoise({ ...noise, exchangeRateDb: e.target.value })}>
                <option value="5">5 dB (OSHA / DOLE OSHS)</option>
                <option value="3">3 dB (ISO 1999 / NIOSH)</option>
              </RetroSelect>
            </RetroField>
            <RetroField label="CRITERION LEVEL (dBA)" style={fieldStyle}>
              <RetroSelect value={noise.criterionDb} onChange={(e) => setNoise({ ...noise, criterionDb: e.target.value })}>
                <option value="90">90 dBA (OSHA / OSHS PEL)</option>
                <option value="85">85 dBA (NIOSH REL)</option>
              </RetroSelect>
            </RetroField>
            <RetroField label="NRR RATING (dB)" style={fieldStyle}>
              <RetroInput type="number" value={noise.nrrDb} onChange={(e) => setNoise({ ...noise, nrrDb: e.target.value })} />
            </RetroField>
            <RetroField label="CONCURRENT SOURCES (dB)" style={{ ...fieldStyle, flex: '1.5 1 200px' }}>
              <RetroInput type="text" value={noise.splSources} onChange={(e) => setNoise({ ...noise, splSources: e.target.value })} placeholder="e.g. 88, 88, 85" />
            </RetroField>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <RetroField label="REF SPL (dBA)" style={fieldStyle}><RetroInput type="number" value={noise.refSplDb} onChange={(e) => setNoise({ ...noise, refSplDb: e.target.value })} /></RetroField>
            <RetroField label="REF DIST d₁ (m)" style={fieldStyle}><RetroInput type="number" step="0.5" value={noise.refDistM} onChange={(e) => setNoise({ ...noise, refDistM: e.target.value })} /></RetroField>
            <RetroField label="TARGET DIST d₂ (m)" style={fieldStyle}><RetroInput type="number" step="0.5" value={noise.targetDistM} onChange={(e) => setNoise({ ...noise, targetDistM: e.target.value })} /></RetroField>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span className="retro-field-label">EXPOSURE INTERVALS</span>
            {noise.intervals.map((it, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <RetroInput value={it.label} onChange={(e) => setNoise((p) => ({ ...p, intervals: p.intervals.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) }))} placeholder="Zone" style={{ flex: '1 1 150px' }} />
                <RetroInput type="number" value={it.splDb} onChange={(e) => setNoise((p) => ({ ...p, intervals: p.intervals.map((x, i) => (i === idx ? { ...x, splDb: e.target.value } : x)) }))} placeholder="dBA" style={{ width: '95px' }} />
                <RetroInput type="number" step="0.5" value={it.hours} onChange={(e) => setNoise((p) => ({ ...p, intervals: p.intervals.map((x, i) => (i === idx ? { ...x, hours: e.target.value } : x)) }))} placeholder="Hours" style={{ width: '95px' }} />
              </div>
            ))}
            <RetroButton size="sm" style={{ alignSelf: 'flex-start' }} onClick={() => setNoise((p) => ({ ...p, intervals: [...p.intervals, { label: `Zone ${p.intervals.length + 1}`, splDb: '85', hours: '1' }] }))}>
              + ADD INTERVAL
            </RetroButton>
          </div>
        </div>
      )}

      {mode === 'WBGT' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="SETTING" style={fieldStyle}>
            <RetroSelect value={wbgt.setting} onChange={(e) => setWbgt({ ...wbgt, setting: e.target.value })}>
              <option value="INDOOR">Indoor (no solar load)</option>
              <option value="OUTDOOR">Outdoor (with solar load)</option>
            </RetroSelect>
          </RetroField>
          <RetroField label="WET-BULB Tnw (°C)" style={fieldStyle}><RetroInput type="number" step="0.5" value={wbgt.tnwC} onChange={(e) => setWbgt({ ...wbgt, tnwC: e.target.value })} /></RetroField>
          <RetroField label="GLOBE TEMP Tg (°C)" style={fieldStyle}><RetroInput type="number" step="0.5" value={wbgt.tgC} onChange={(e) => setWbgt({ ...wbgt, tgC: e.target.value })} /></RetroField>
          {wbgt.setting === 'OUTDOOR' && (
            <RetroField label="AIR TEMP Ta (°C)" style={fieldStyle}><RetroInput type="number" step="0.5" value={wbgt.taC} onChange={(e) => setWbgt({ ...wbgt, taC: e.target.value })} /></RetroField>
          )}
          <RetroField label="METABOLIC CLASS" style={fieldStyle}>
            <RetroSelect value={wbgt.metabolicClass} onChange={(e) => setWbgt({ ...wbgt, metabolicClass: e.target.value })}>
              <option value="LIGHT">Light</option>
              <option value="MODERATE">Moderate</option>
              <option value="HEAVY">Heavy</option>
              <option value="VERY_HEAVY">Very Heavy</option>
            </RetroSelect>
          </RetroField>
        </div>
      )}

      {mode === 'LUMEN' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="TARGET ILLUMINANCE (lux)" style={fieldStyle}><RetroInput type="number" value={lumen.targetLux} onChange={(e) => setLumen({ ...lumen, targetLux: e.target.value })} /></RetroField>
          <RetroField label="AREA A (m²)" style={fieldStyle}><RetroInput type="number" value={lumen.areaM2} onChange={(e) => setLumen({ ...lumen, areaM2: e.target.value })} /></RetroField>
          <RetroField label="LAMPS / LUMINAIRE (n)" style={fieldStyle}><RetroInput type="number" min="1" value={lumen.lampsPerLuminaire} onChange={(e) => setLumen({ ...lumen, lampsPerLuminaire: e.target.value })} /></RetroField>
          <RetroField label="LUMENS / LAMP (Φ)" style={fieldStyle}><RetroInput type="number" value={lumen.lumensPerLamp} onChange={(e) => setLumen({ ...lumen, lumensPerLamp: e.target.value })} /></RetroField>
          <RetroField label="UTILIZATION COEFF (CU)" style={fieldStyle}><RetroInput type="number" step="0.05" value={lumen.cu} onChange={(e) => setLumen({ ...lumen, cu: e.target.value })} /></RetroField>
          <RetroField label="MAINTENANCE FACTOR (MF)" style={fieldStyle}><RetroInput type="number" step="0.05" value={lumen.mf} onChange={(e) => setLumen({ ...lumen, mf: e.target.value })} /></RetroField>
          <RetroField label="POINT INTENSITY I (cd)" style={fieldStyle}><RetroInput type="number" value={lumen.intensityCd} onChange={(e) => setLumen({ ...lumen, intensityCd: e.target.value })} /></RetroField>
          <RetroField label="DISTANCE d (m)" style={fieldStyle}><RetroInput type="number" step="0.1" value={lumen.distanceM} onChange={(e) => setLumen({ ...lumen, distanceM: e.target.value })} /></RetroField>
        </div>
      )}

      {mode === 'VIBRATION' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <RetroField label="VIBRATION TYPE" style={fieldStyle}>
            <RetroSelect value={vib.vibrationType} onChange={(e) => setVib({ ...vib, vibrationType: e.target.value })}>
              <option value="HAV">Hand-Arm (ISO 5349)</option>
              <option value="WBV">Whole-Body (ISO 2631)</option>
            </RetroSelect>
          </RetroField>
          <RetroField label="RMS ACCEL aᵥ (m/s²)" style={fieldStyle}><RetroInput type="number" step="0.1" value={vib.rmsAccel} onChange={(e) => setVib({ ...vib, rmsAccel: e.target.value })} /></RetroField>
          <RetroField label="EXPOSURE TIME T (hr)" style={fieldStyle}><RetroInput type="number" step="0.5" value={vib.exposureHours} onChange={(e) => setVib({ ...vib, exposureHours: e.target.value })} /></RetroField>
        </div>
      )}

      {mode === 'SAFETY' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <RetroField label="DISABLING INJURIES" style={fieldStyle}><RetroInput type="number" min="0" value={safety.disablingInjuries} onChange={(e) => setSafety({ ...safety, disablingInjuries: e.target.value })} /></RetroField>
            <RetroField label="LOST WORKDAYS" style={fieldStyle}><RetroInput type="number" min="0" value={safety.lostWorkdays} onChange={(e) => setSafety({ ...safety, lostWorkdays: e.target.value })} /></RetroField>
            <RetroField label="TOTAL MAN-HOURS" style={fieldStyle}><RetroInput type="number" min="1" value={safety.totalManHours} onChange={(e) => setSafety({ ...safety, totalManHours: e.target.value })} /></RetroField>
            <RetroField label="OSHA RECORDABLES" style={fieldStyle}><RetroInput type="number" min="0" value={safety.recordableCases} onChange={(e) => setSafety({ ...safety, recordableCases: e.target.value })} /></RetroField>
            <RetroField label="OSHA DART CASES" style={fieldStyle}><RetroInput type="number" min="0" value={safety.dartCases} onChange={(e) => setSafety({ ...safety, dartCases: e.target.value })} /></RetroField>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span className="retro-field-label">AIRBORNE CHEMICAL MIXTURE (Σ Cᵢ / TLVᵢ ≤ 1)</span>
            {safety.chemicals.map((c, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <RetroInput value={c.name} onChange={(e) => setSafety((p) => ({ ...p, chemicals: p.chemicals.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) }))} placeholder="Chemical" style={{ flex: '1 1 150px' }} />
                <RetroInput type="number" value={c.conc} onChange={(e) => setSafety((p) => ({ ...p, chemicals: p.chemicals.map((x, i) => (i === idx ? { ...x, conc: e.target.value } : x)) }))} placeholder="Conc" style={{ width: '100px' }} />
                <RetroInput type="number" value={c.tlv} onChange={(e) => setSafety((p) => ({ ...p, chemicals: p.chemicals.map((x, i) => (i === idx ? { ...x, tlv: e.target.value } : x)) }))} placeholder="TLV" style={{ width: '100px' }} />
              </div>
            ))}
            <RetroButton size="sm" style={{ alignSelf: 'flex-start' }} onClick={() => setSafety((p) => ({ ...p, chemicals: [...p.chemicals, { name: `Agent ${p.chemicals.length + 1}`, conc: '10', tlv: '50' }] }))}>
              + ADD CHEMICAL
            </RetroButton>
          </div>
        </div>
      )}
    </OR2SolverPageShell>
  );
};

export default BoshEnvSolverPage;

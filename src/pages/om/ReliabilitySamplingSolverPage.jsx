import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import ReliabilitySamplingResults from '../../components/solver/om/ReliabilitySamplingResults';
import CsvPasteButton from '../../components/common/CsvPasteModal';
import { buildSolverShareUrl, copyShareUrl, readSolverStateFromSearch } from '../../utils/solverUrlState';
import {
  runReliabilitySampling,
  generateRandomRelProblem,
} from '../../services/om/reliabilitySamplingEngine';
import { saveSolveRecord } from '../../services/api';

const MODES = [
  ['SYSTEM_RELIABILITY', 'SYSTEM RELIABILITY'],
  ['EXPONENTIAL_AVAILABILITY', 'EXPONENTIAL & AVAILABILITY'],
  ['ACCEPTANCE_SAMPLING', 'ACCEPTANCE SAMPLING'],
];

const TOPOLOGIES = [
  ['SERIES', 'Series'],
  ['PARALLEL', 'Parallel'],
  ['SERIES_PARALLEL', 'Series-Parallel Stages'],
  ['K_OUT_OF_N', 'k-out-of-n Redundancy'],
  ['STANDBY', 'Cold Standby'],
];

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
  gap: '12px',
};
const fieldStyle = {
  fontWeight: 700,
  fontSize: '0.8rem',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: '6px',
  height: '100%',
};

const parseNumbers = (text) =>
  String(text ?? '')
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

const parseStages = (text) =>
  String(text ?? '')
    .split(/[|;\n]+/)
    .map((grp) => parseNumbers(grp))
    .filter((g) => g.length > 0);

export default function ReliabilitySamplingSolverPage({ initialMode = 'SYSTEM_RELIABILITY' }) {
  const location = useLocation();
  const [mode, setMode] = useState(initialMode);

  // System Reliability
  const [topology, setTopology] = useState('SERIES');
  const [relListText, setRelListText] = useState('0.95, 0.92, 0.98');
  const [stagesText, setStagesText] = useState('0.90, 0.90 | 0.95 | 0.85, 0.85');
  const [nVal, setNVal] = useState('4');
  const [kVal, setKVal] = useState('2');
  const [unitR, setUnitR] = useState('0.9');
  const [backups, setBackups] = useState('1');

  // Exponential & Availability
  const [lambda, setLambda] = useState('0.002');
  const [time, setTime] = useState('100');
  const [mttr, setMttr] = useState('8');
  const [targetR, setTargetR] = useState('0.9');

  // Acceptance Sampling
  const [lotSize, setLotSize] = useState('1000');
  const [sampleSize, setSampleSize] = useState('80');
  const [acceptNum, setAcceptNum] = useState('2');
  const [aqlPct, setAqlPct] = useState('1.5');
  const [ltpdPct, setLtpdPct] = useState('7.0');
  const [samplingMethod, setSamplingMethod] = useState('BINOMIAL');

  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [lastPayload, setLastPayload] = useState(null);
  const [shareHint, setShareHint] = useState('');

  useEffect(() => {
    const incoming = location.state?.model || readSolverStateFromSearch(location.search);
    if (!incoming) return;
    if (incoming.mode) setMode(String(incoming.mode).toUpperCase());
    const inp = incoming.input || incoming;
    if (inp.topology) setTopology(String(inp.topology).toUpperCase());
    if (Array.isArray(inp.reliabilities)) setRelListText(inp.reliabilities.join(', '));
    if (Array.isArray(inp.stages)) setStagesText(inp.stages.map((g) => g.join(', ')).join(' | '));
    if (inp.n !== undefined) setNVal(String(inp.n));
    if (inp.k !== undefined) setKVal(String(inp.k));
    if (inp.unitR !== undefined) setUnitR(String(inp.unitR));
    if (inp.backups !== undefined) setBackups(String(inp.backups));
    if (inp.lambda !== undefined) setLambda(String(inp.lambda));
    if (inp.time !== undefined) setTime(String(inp.time));
    if (inp.mttr !== undefined) setMttr(String(inp.mttr));
    if (inp.targetR !== undefined) setTargetR(String(inp.targetR));
    if (inp.lotSize !== undefined) setLotSize(String(inp.lotSize));
    if (inp.sampleSize !== undefined) setSampleSize(String(inp.sampleSize));
    if (inp.acceptNum !== undefined) setAcceptNum(String(inp.acceptNum));
    if (inp.aqlPct !== undefined) setAqlPct(String(inp.aqlPct));
    if (inp.ltpdPct !== undefined) setLtpdPct(String(inp.ltpdPct));
    if (inp.method) setSamplingMethod(String(inp.method).toUpperCase());
  }, [location.search, location.state]);

  const buildInput = () => {
    if (mode === 'EXPONENTIAL_AVAILABILITY') {
      return {
        lambda: Number(lambda),
        time: Number(time),
        mttr: Number(mttr),
        targetR: Number(targetR),
      };
    }
    if (mode === 'ACCEPTANCE_SAMPLING') {
      return {
        lotSize: Number(lotSize),
        sampleSize: Number(sampleSize),
        acceptNum: Number(acceptNum),
        aqlPct: Number(aqlPct),
        ltpdPct: Number(ltpdPct),
        method: samplingMethod,
      };
    }
    return {
      topology,
      reliabilities: parseNumbers(relListText),
      stages: parseStages(stagesText),
      n: Number(nVal),
      k: Number(kVal),
      unitR: Number(unitR),
      lambda: Number(lambda),
      time: Number(time),
      backups: Number(backups),
    };
  };

  const handleSolve = () => {
    setError('');
    try {
      const input = buildInput();
      const out = runReliabilitySampling(mode, input);
      setResults(out);
      setLastPayload({ mode, input });
      saveSolveRecord({
        type: 'REL',
        description: out.title,
        details: { method: mode, summary: out.summary, input },
      });
    } catch (err) {
      setResults(null);
      setError(err?.message || 'Unable to evaluate reliability / sampling model.');
    }
  };

  const handleRandom = () => {
    const sample = generateRandomRelProblem(mode);
    setError('');
    setResults(null);
    if (sample.topology) setTopology(sample.topology);
    if (Array.isArray(sample.reliabilities)) setRelListText(sample.reliabilities.join(', '));
    if (sample.n !== undefined) setNVal(String(sample.n));
    if (sample.k !== undefined) setKVal(String(sample.k));
    if (sample.unitR !== undefined) setUnitR(String(sample.unitR));
    if (sample.backups !== undefined) setBackups(String(sample.backups));
    if (sample.lambda !== undefined) setLambda(String(sample.lambda));
    if (sample.time !== undefined) setTime(String(sample.time));
    if (sample.mttr !== undefined) setMttr(String(sample.mttr));
    if (sample.targetR !== undefined) setTargetR(String(sample.targetR));
    if (sample.lotSize !== undefined) setLotSize(String(sample.lotSize));
    if (sample.sampleSize !== undefined) setSampleSize(String(sample.sampleSize));
    if (sample.acceptNum !== undefined) setAcceptNum(String(sample.acceptNum));
    if (sample.aqlPct !== undefined) setAqlPct(String(sample.aqlPct));
    if (sample.ltpdPct !== undefined) setLtpdPct(String(sample.ltpdPct));
    if (sample.method) setSamplingMethod(sample.method);
  };

  const handleReset = () => {
    setError('');
    setResults(null);
    setTopology('SERIES');
    setRelListText('0.95, 0.92, 0.98');
    setStagesText('0.90, 0.90 | 0.95 | 0.85, 0.85');
    setNVal('4');
    setKVal('2');
    setUnitR('0.9');
    setBackups('1');
    setLambda('0.002');
    setTime('100');
    setMttr('8');
    setTargetR('0.9');
    setLotSize('1000');
    setSampleSize('80');
    setAcceptNum('2');
    setAqlPct('1.5');
    setLtpdPct('7.0');
    setSamplingMethod('BINOMIAL');
  };

  const handleShare = async () => {
    const url = buildSolverShareUrl(location.pathname, lastPayload || { mode, input: buildInput() });
    const ok = await copyShareUrl(url);
    setShareHint(ok ? '✓ LINK COPIED' : 'COPY FAILED');
    setTimeout(() => setShareHint(''), 2000);
  };

  return (
    <OR2SolverPageShell
      title="RELIABILITY & ACCEPTANCE SAMPLING"
      backTo="/solver"
      backLabel="RETURN TO SOLVER SELECTION"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      toolbarLeft={
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }} role="tablist" aria-label="Reliability and sampling mode">
            {MODES.map(([id, label]) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMode(id);
                    setResults(null);
                    setError('');
                  }}
                  className="pill-button"
                  style={{
                    fontSize: '0.72rem',
                    padding: '5px 11px',
                    fontWeight: 800,
                    background: active ? 'var(--neon)' : 'transparent',
                    color: active ? 'var(--on-neon)' : 'var(--text-main)',
                    borderColor: active ? 'var(--neon)' : 'var(--border-subtle)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleShare}
            className="pill-button"
            style={{ fontSize: '0.74rem', padding: '5px 12px' }}
          >
            {shareHint || 'COPY SHARE LINK'}
          </button>
        </div>
      }
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={handleSolve}
      errorMsg={error}
      resultsView={<ReliabilitySamplingResults results={results} />}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {mode === 'SYSTEM_RELIABILITY' && (
          <>
            <label style={fieldStyle}>
              TOPOLOGY
              <select className="pill-select" value={topology} onChange={(e) => setTopology(e.target.value)}>
                {TOPOLOGIES.map(([id, lbl]) => (
                  <option key={id} value={id}>{lbl}</option>
                ))}
              </select>
            </label>

            {(topology === 'SERIES' || topology === 'PARALLEL') && (
              <label style={fieldStyle}>
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span>COMPONENT RELIABILITIES (0–1, COMMA-SEPARATED)</span>
                  <CsvPasteButton
                    label="PASTE CSV"
                    onPaste={(text) => {
                      const nums = parseNumbers(text).filter((v) => Number.isFinite(v) && v >= 0 && v <= 1);
                      if (nums.length > 0) setRelListText(nums.join(', '));
                    }}
                  />
                </span>
                <input
                  className="pill-input"
                  value={relListText}
                  onChange={(e) => setRelListText(e.target.value)}
                  placeholder="e.g. 0.95, 0.92, 0.98"
                />
              </label>
            )}

            {topology === 'SERIES_PARALLEL' && (
              <label style={fieldStyle}>
                PARALLEL STAGES IN SERIES (SEPARATE STAGES WITH | )
                <input
                  className="pill-input"
                  value={stagesText}
                  onChange={(e) => setStagesText(e.target.value)}
                  placeholder="e.g. 0.90, 0.90 | 0.95 | 0.85, 0.85"
                />
              </label>
            )}

            {topology === 'K_OUT_OF_N' && (
              <div style={gridStyle}>
                <label style={fieldStyle}>
                  TOTAL UNITS (n)
                  <input type="number" className="pill-input" value={nVal} onChange={(e) => setNVal(e.target.value)} />
                </label>
                <label style={fieldStyle}>
                  REQUIRED WORKING (k)
                  <input type="number" className="pill-input" value={kVal} onChange={(e) => setKVal(e.target.value)} />
                </label>
                <label style={fieldStyle}>
                  UNIT RELIABILITY (R)
                  <input type="number" step="0.01" className="pill-input" value={unitR} onChange={(e) => setUnitR(e.target.value)} />
                </label>
              </div>
            )}

            {topology === 'STANDBY' && (
              <div style={gridStyle}>
                <label style={fieldStyle}>
                  FAILURE RATE (λ)
                  <input type="number" step="0.0005" className="pill-input" value={lambda} onChange={(e) => setLambda(e.target.value)} />
                </label>
                <label style={fieldStyle}>
                  MISSION TIME (t)
                  <input type="number" className="pill-input" value={time} onChange={(e) => setTime(e.target.value)} />
                </label>
                <label style={fieldStyle}>
                  STANDBY BACKUPS (m)
                  <input type="number" className="pill-input" value={backups} onChange={(e) => setBackups(e.target.value)} />
                </label>
              </div>
            )}
          </>
        )}

        {mode === 'EXPONENTIAL_AVAILABILITY' && (
          <div style={gridStyle}>
            <label style={fieldStyle}>
              FAILURE RATE (λ)
              <input type="number" step="0.0005" className="pill-input" value={lambda} onChange={(e) => setLambda(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              MISSION TIME (t)
              <input type="number" className="pill-input" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              MEAN TIME TO REPAIR (MTTR)
              <input type="number" className="pill-input" value={mttr} onChange={(e) => setMttr(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              TARGET RELIABILITY (R*)
              <input type="number" step="0.01" className="pill-input" value={targetR} onChange={(e) => setTargetR(e.target.value)} />
            </label>
          </div>
        )}

        {mode === 'ACCEPTANCE_SAMPLING' && (
          <div style={gridStyle}>
            <label style={fieldStyle}>
              LOT SIZE (N)
              <input type="number" className="pill-input" value={lotSize} onChange={(e) => setLotSize(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              SAMPLE SIZE (n)
              <input type="number" className="pill-input" value={sampleSize} onChange={(e) => setSampleSize(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              ACCEPTANCE NUMBER (c)
              <input type="number" className="pill-input" value={acceptNum} onChange={(e) => setAcceptNum(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              AQL (%)
              <input type="number" step="0.1" className="pill-input" value={aqlPct} onChange={(e) => setAqlPct(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              LTPD (%)
              <input type="number" step="0.1" className="pill-input" value={ltpdPct} onChange={(e) => setLtpdPct(e.target.value)} />
            </label>
            <label style={fieldStyle}>
              DISTRIBUTION
              <select className="pill-select" value={samplingMethod} onChange={(e) => setSamplingMethod(e.target.value)}>
                <option value="BINOMIAL">Binomial (Exact)</option>
                <option value="POISSON">Poisson Approximation</option>
              </select>
            </label>
          </div>
        )}
      </div>
    </OR2SolverPageShell>
  );
}

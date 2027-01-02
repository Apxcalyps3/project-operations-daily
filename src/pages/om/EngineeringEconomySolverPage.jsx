import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import EngineeringEconomyResults from '../../components/solver/om/EngineeringEconomyResults';
import CsvPasteButton from '../../components/common/CsvPasteModal';
import { buildSolverShareUrl, copyShareUrl, readSolverStateFromSearch } from '../../utils/solverUrlState';
import {
  runEngineeringEconomy,
  generateRandomEEProblem,
} from '../../services/om/engineeringEconomyEngine';
import { saveSolveRecord } from '../../services/api';

const MODES = [
  ['TVM', 'TIME VALUE OF MONEY & EQUIVALENCE'],
  ['PROJECT', 'PROJECT EVALUATION (PW / AW / FW / IRR / B/C)'],
  ['DEPRECIATION', 'DEPRECIATION SCHEDULES (SL / DDB / SYD / MACRS)'],
  ['BREAKEVEN', 'BREAK-EVEN (CVP) & REPLACEMENT (EUAC)'],
];

const fieldBoxStyle = { fontWeight: 700, fontSize: '0.8rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '6px', height: '100%' };
const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' };

const parseNumbers = (text) =>
  String(text ?? '')
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

export default function EngineeringEconomySolverPage({ initialMode = 'TVM' }) {
  const location = useLocation();
  const [mode, setMode] = useState(initialMode);

  // TVM
  const [principal, setPrincipal] = useState('10000');
  const [annualSeries, setAnnualSeries] = useState('1500');
  const [gradient, setGradient] = useState('250');
  const [ratePct, setRatePct] = useState('8');
  const [nPeriods, setNPeriods] = useState('5');
  const [compoundingPerYear, setCompoundingPerYear] = useState('1');
  const [continuous, setContinuous] = useState(false);

  // Project Eval
  const [marrPct, setMarrPct] = useState('10');
  const [cashFlowsText, setCashFlowsText] = useState('-50000, 15000, 18000, 20000, 22000, 16000');

  // Depreciation
  const [cost, setCost] = useState('100000');
  const [salvage, setSalvage] = useState('10000');
  const [life, setLife] = useState('5');
  const [depMethod, setDepMethod] = useState('SL');
  const [dbFactor, setDbFactor] = useState('2');

  // Break-Even & Replacement
  const [fixedCost, setFixedCost] = useState('40000');
  const [pricePerUnit, setPricePerUnit] = useState('50');
  const [varCostPerUnit, setVarCostPerUnit] = useState('30');
  const [targetUnits, setTargetUnits] = useState('3000');
  const [defCost, setDefCost] = useState('18000');
  const [defSalvage, setDefSalvage] = useState('3000');
  const [defAnnualCost, setDefAnnualCost] = useState('6500');
  const [defLife, setDefLife] = useState('4');
  const [chaCost, setChaCost] = useState('42000');
  const [chaSalvage, setChaSalvage] = useState('8000');
  const [chaAnnualCost, setChaAnnualCost] = useState('3200');
  const [chaLife, setChaLife] = useState('6');

  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [lastPayload, setLastPayload] = useState(null);
  const [shareHint, setShareHint] = useState('');

  useEffect(() => {
    const incoming = location.state?.model || readSolverStateFromSearch(location.search);
    if (!incoming) return;
    if (incoming.mode) setMode(String(incoming.mode).toUpperCase());
    const inp = incoming.input || incoming;
    if (inp.principal !== undefined) setPrincipal(String(inp.principal));
    if (inp.annualSeries !== undefined) setAnnualSeries(String(inp.annualSeries));
    if (inp.gradient !== undefined) setGradient(String(inp.gradient));
    if (inp.ratePct !== undefined) setRatePct(String(inp.ratePct));
    if (inp.n !== undefined) setNPeriods(String(inp.n));
    if (inp.compoundingPerYear !== undefined) setCompoundingPerYear(String(inp.compoundingPerYear));
    if (typeof inp.continuous === 'boolean') setContinuous(inp.continuous);
    if (inp.marrPct !== undefined) setMarrPct(String(inp.marrPct));
    if (Array.isArray(inp.cashFlows)) setCashFlowsText(inp.cashFlows.join(', '));
    else if (typeof inp.cashFlowsText === 'string') setCashFlowsText(inp.cashFlowsText);
    if (inp.cost !== undefined) setCost(String(inp.cost));
    if (inp.salvage !== undefined) setSalvage(String(inp.salvage));
    if (inp.life !== undefined) setLife(String(inp.life));
    if (inp.depMethod) setDepMethod(String(inp.depMethod));
    if (inp.dbFactor !== undefined) setDbFactor(String(inp.dbFactor));
    if (inp.fixedCost !== undefined) setFixedCost(String(inp.fixedCost));
    if (inp.pricePerUnit !== undefined) setPricePerUnit(String(inp.pricePerUnit));
    if (inp.varCostPerUnit !== undefined) setVarCostPerUnit(String(inp.varCostPerUnit));
    if (inp.targetUnits !== undefined) setTargetUnits(String(inp.targetUnits));
  }, [location.state, location.search]);

  const buildPayload = () => {
    if (mode === 'TVM') {
      return {
        principal: Number(principal),
        annualSeries: Number(annualSeries),
        gradient: Number(gradient),
        ratePct: Number(ratePct),
        n: Number(nPeriods),
        compoundingPerYear: Number(compoundingPerYear),
        continuous,
      };
    }
    if (mode === 'PROJECT') {
      return { marrPct: Number(marrPct), cashFlows: parseNumbers(cashFlowsText) };
    }
    if (mode === 'DEPRECIATION') {
      return {
        cost: Number(cost),
        salvage: Number(salvage),
        life: Number(life),
        depMethod,
        dbFactor: Number(dbFactor),
      };
    }
    return {
      fixedCost: Number(fixedCost),
      pricePerUnit: Number(pricePerUnit),
      varCostPerUnit: Number(varCostPerUnit),
      targetUnits: Number(targetUnits),
      ratePct: Number(ratePct),
      defCost: Number(defCost),
      defSalvage: Number(defSalvage),
      defAnnualCost: Number(defAnnualCost),
      defLife: Number(defLife),
      chaCost: Number(chaCost),
      chaSalvage: Number(chaSalvage),
      chaAnnualCost: Number(chaAnnualCost),
      chaLife: Number(chaLife),
    };
  };

  const handleSolve = () => {
    try {
      const payload = buildPayload();
      const res = runEngineeringEconomy(mode, payload);
      setResults(res);
      setLastPayload({ mode, input: payload });
      setError('');
      saveSolveRecord('EE', {
        title: res.title || `ENGINEERING ECONOMY (${mode})`,
        method: mode,
        model: { mode, input: payload },
      });
    } catch (err) {
      setResults(null);
      setError(err?.message || 'Unable to compute Engineering Economy solution.');
    }
  };

  const handleRandom = () => {
    const p = generateRandomEEProblem(mode);
    setResults(null);
    setError('');
    if (mode === 'TVM') {
      setPrincipal(String(p.principal));
      setAnnualSeries(String(p.annualSeries));
      setGradient(String(p.gradient));
      setRatePct(String(p.ratePct));
      setNPeriods(String(p.n));
      setCompoundingPerYear(String(p.compoundingPerYear));
      setContinuous(false);
    } else if (mode === 'PROJECT') {
      setMarrPct(String(p.marrPct));
      setCashFlowsText(p.cashFlows.join(', '));
    } else if (mode === 'DEPRECIATION') {
      setCost(String(p.cost));
      setSalvage(String(p.salvage));
      setLife(String(p.life));
      setDepMethod(p.depMethod);
      setDbFactor(String(p.dbFactor));
    } else {
      setFixedCost(String(p.fixedCost));
      setPricePerUnit(String(p.pricePerUnit));
      setVarCostPerUnit(String(p.varCostPerUnit));
      setTargetUnits(String(p.targetUnits));
      setRatePct(String(p.ratePct));
      setDefCost(String(p.defCost));
      setDefSalvage(String(p.defSalvage));
      setDefAnnualCost(String(p.defAnnualCost));
      setDefLife(String(p.defLife));
      setChaCost(String(p.chaCost));
      setChaSalvage(String(p.chaSalvage));
      setChaAnnualCost(String(p.chaAnnualCost));
      setChaLife(String(p.chaLife));
    }
  };

  const handleReset = () => {
    setResults(null);
    setError('');
    if (mode === 'PROJECT') setCashFlowsText('');
  };

  const handleCopyShareLink = async () => {
    const url = buildSolverShareUrl('/solver/om/engineering-economy', { mode, input: buildPayload() });
    const ok = await copyShareUrl(url);
    setShareHint(ok ? 'Share link copied!' : 'Could not copy link.');
    setTimeout(() => setShareHint(''), 2500);
  };

  const handlePasteCashFlows = (rawText) => {
    const nums = parseNumbers(rawText).filter((v) => Number.isFinite(v));
    if (nums.length < 2) {
      setError('Provide at least 2 numeric cash flows (Year 0, Year 1, ...).');
      return;
    }
    setMode('PROJECT');
    setCashFlowsText(nums.join(', '));
    setError('');
    setShareHint(`Pasted ${nums.length} cash flows.`);
    setTimeout(() => setShareHint(''), 2500);
  };

  const numField = (label, value, setter, placeholder = '') => (
    <label className="solver-info-box" style={fieldBoxStyle}>
      <span>{label}</span>
      <input
        type="number"
        step="any"
        className="pill-input"
        style={{ width: '100%' }}
        value={value}
        onChange={(e) => setter(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );

  return (
    <OR2SolverPageShell
      title="ENGINEERING ECONOMY SOLVER"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={handleSolve}
      errorMsg={error}
      toolbarLeft={
        <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>
          ANALYSIS MODE
          <select
            className="pill-select"
            style={{ marginLeft: 8 }}
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setResults(null);
              setError('');
            }}
          >
            {MODES.map(([id, label]) => (
              <option value={id} key={id}>{label}</option>
            ))}
          </select>
        </label>
      }
      resultsView={
        <EngineeringEconomyResults
          results={results}
          onReset={() => setResults(null)}
          sharePayload={
            lastPayload
              ? { solverType: 'EE', title: results?.title || 'ENGINEERING ECONOMY', model: lastPayload }
              : null
          }
        />
      }
    >
      <p style={{ color: 'var(--text-dim)', margin: 0, fontSize: '0.88rem' }}>
        17th CIE Engineering Economy: TVM equivalence factors, PW/AW/FW/IRR/B/C project evaluation,
        SL/DDB/SYD/MACRS depreciation schedules, and CVP break-even &amp; EUAC replacement analysis.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        {mode === 'PROJECT' && (
          <CsvPasteButton
            onApply={handlePasteCashFlows}
            modalTitle="PASTE CASH FLOW SERIES (CSV)"
            placeholder={'Year 0 through Year N cash flows:\n-50000, 15000, 18000, 20000, 22000, 16000'}
            className="pill-btn"
            style={{ fontSize: '0.72rem', padding: '4px 10px' }}
          />
        )}
        <button
          type="button"
          className="pill-btn"
          style={{ fontSize: '0.72rem', padding: '4px 10px' }}
          onClick={handleCopyShareLink}
        >
          COPY SHARE LINK
        </button>
        {shareHint && (
          <span role="status" style={{ fontSize: '0.74rem', color: 'var(--neon)', fontWeight: 700 }}>
            ✓ {shareHint}
          </span>
        )}
      </div>

      {mode === 'TVM' && (
        <div style={gridStyle}>
          {numField('PRINCIPAL / SINGLE AMOUNT (P or F)', principal, setPrincipal, '10000')}
          {numField('UNIFORM ANNUAL SERIES (A)', annualSeries, setAnnualSeries, '0')}
          {numField('ARITHMETIC GRADIENT (G)', gradient, setGradient, '0')}
          {numField('NOMINAL ANNUAL RATE (%)', ratePct, setRatePct, '8')}
          {numField('NUMBER OF YEARS (n)', nPeriods, setNPeriods, '5')}
          {!continuous && numField('COMPOUNDING / YEAR (m)', compoundingPerYear, setCompoundingPerYear, '1')}
          <label className="solver-info-box" style={{ ...fieldBoxStyle, flexDirection: 'row', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={continuous} onChange={(e) => setContinuous(e.target.checked)} />
            <span>CONTINUOUS COMPOUNDING (eʳ − 1)</span>
          </label>
        </div>
      )}

      {mode === 'PROJECT' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={gridStyle}>
            {numField('MARR (%)', marrPct, setMarrPct, '10')}
          </div>
          <label className="solver-info-box" style={fieldBoxStyle}>
            <span>CASH FLOWS (YEAR 0, YEAR 1, ..., YEAR N)</span>
            <textarea
              className="pill-input"
              rows={2}
              style={{ width: '100%', fontFamily: 'var(--font-mono)' }}
              value={cashFlowsText}
              onChange={(e) => setCashFlowsText(e.target.value)}
              placeholder="-50000, 15000, 18000, 20000, 22000, 16000"
            />
          </label>
        </div>
      )}

      {mode === 'DEPRECIATION' && (
        <div style={gridStyle}>
          <label className="solver-info-box" style={fieldBoxStyle}>
            <span>METHOD</span>
            <select className="pill-select" value={depMethod} onChange={(e) => setDepMethod(e.target.value)}>
              <option value="SL">Straight-Line (SL)</option>
              <option value="DDB">Declining Balance / DDB</option>
              <option value="SYD">Sum-of-the-Years&apos;-Digits (SYD)</option>
              <option value="MACRS">MACRS (GDS 3/5/7/10-yr)</option>
            </select>
          </label>
          {numField('FIRST COST (B)', cost, setCost, '100000')}
          {numField('SALVAGE VALUE (S)', salvage, setSalvage, '10000')}
          {numField(depMethod === 'MACRS' ? 'RECOVERY CLASS (3, 5, 7, 10)' : 'USEFUL LIFE (N YEARS)', life, setLife, '5')}
          {depMethod === 'DDB' && numField('DB FACTOR (2 = DDB, 1.5 = 150%)', dbFactor, setDbFactor, '2')}
        </div>
      )}

      {mode === 'BREAKEVEN' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={gridStyle}>
            {numField('FIXED COST (FC)', fixedCost, setFixedCost, '40000')}
            {numField('UNIT PRICE (P)', pricePerUnit, setPricePerUnit, '50')}
            {numField('VARIABLE COST / UNIT (v)', varCostPerUnit, setVarCostPerUnit, '30')}
            {numField('TARGET VOLUME (Q)', targetUnits, setTargetUnits, '3000')}
            {numField('MARR (%) FOR EUAC', ratePct, setRatePct, '10')}
          </div>
          <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--neon)', letterSpacing: '0.1em' }}>
            REPLACEMENT ANALYSIS (DEFENDER VS. CHALLENGER)
          </div>
          <div style={gridStyle}>
            {numField('DEFENDER MV / COST', defCost, setDefCost)}
            {numField('DEFENDER SALVAGE', defSalvage, setDefSalvage)}
            {numField('DEFENDER ANNUAL O&M', defAnnualCost, setDefAnnualCost)}
            {numField('DEFENDER LIFE (YRS)', defLife, setDefLife)}
            {numField('CHALLENGER COST', chaCost, setChaCost)}
            {numField('CHALLENGER SALVAGE', chaSalvage, setChaSalvage)}
            {numField('CHALLENGER ANNUAL O&M', chaAnnualCost, setChaAnnualCost)}
            {numField('CHALLENGER LIFE (YRS)', chaLife, setChaLife)}
          </div>
        </div>
      )}
    </OR2SolverPageShell>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import NonlinearProgrammingResults from '../../components/solver/or2/NonlinearProgrammingResults';
import MathFormula from '../../components/common/MathFormula';
import { TrashIcon } from '../../components/common/RetroIcons';
import {
  solveParabolic1D,
  solveParabolic2DKKT,
  solveLagrangeQuadratic,
  solveGoldenSection,
  solveNewton1D,
  solveUnconstrained2D,
  solveSteepestDescent,
} from '../../services/or2/nonlinearProgrammingEngine';
import { generateRandomNLPProblem } from '../../services/or2ProblemGenerators';
import { saveSolveRecord } from '../../services/api';
import { checkMatchesCurrentDailyProblem, isPastDailyDate } from '../../services/dailyChallengesService';
import {
  buildSolverShareUrl,
  copyShareUrl,
  readSolverStateFromSearch,
} from '../../utils/solverUrlState';

const NLP_MODES = [
  {
    id: 'LINE_SEARCH_1D',
    label: '1D LINE SEARCH',
    methods: [
      { id: 'GOLDEN_SECTION', label: 'GOLDEN SECTION SEARCH' },
      { id: 'NEWTON_1D', label: "NEWTON'S METHOD (1D OPT)" },
      { id: 'PARABOLIC_1D', label: '1D PARABOLIC VERTEX' },
    ],
  },
  {
    id: 'UNCONSTRAINED_ND',
    label: 'MULTIVARIABLE UNCONSTRAINED',
    methods: [
      { id: 'UNCONSTRAINED_HESSIAN', label: 'STATIONARY POINTS & HESSIAN TEST' },
      { id: 'STEEPEST_DESCENT', label: 'STEEPEST ASCENT / DESCENT' },
    ],
  },
  {
    id: 'CONSTRAINED_NLP',
    label: 'CONSTRAINED OPTIMIZATION',
    methods: [
      { id: 'PARABOLIC_2D_KKT', label: 'KKT CONDITIONS (INEQUALITY)' },
      { id: 'LAGRANGE', label: 'LAGRANGE MULTIPLIERS (EQUALITY)' },
    ],
  },
];

function getModeForMethod(methodId) {
  const m = String(methodId || '').toUpperCase();
  for (const mode of NLP_MODES) {
    if (mode.methods.some((it) => it.id === m)) return mode.id;
  }
  return 'CONSTRAINED_NLP';
}

const DEFAULT_NLP = (() => {
  const candidate = generateRandomNLPProblem('PARABOLIC_2D_KKT');
  const todayKey = new Date().toISOString().slice(0, 10);
  if (checkMatchesCurrentDailyProblem('NLP', candidate, todayKey)?.isMatch) {
    return { ...candidate, d: String(Number(candidate.d) + 3), e: String(Number(candidate.e) + 2) };
  }
  return candidate;
})();

const NonlinearProgrammingSolverPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const verifiedArchiveDateKeyRef = useRef(null);

  const [nlpMode, setNlpMode] = useState('CONSTRAINED_NLP');
  const [method, setMethod] = useState('PARABOLIC_2D_KKT');
  const [isMax, setIsMax] = useState(true);

  // Quadratic / Parabolic parameters
  const [a, setA] = useState(DEFAULT_NLP.a);
  const [b, setB] = useState(DEFAULT_NLP.b);
  const [c, setC] = useState(DEFAULT_NLP.c);
  const [d, setD] = useState(DEFAULT_NLP.d);
  const [eCoeff, setECoeff] = useState(DEFAULT_NLP.e);
  const [k, setK] = useState(DEFAULT_NLP.k);
  const [nonNegative, setNonNegative] = useState(true);
  const [constraints, setConstraints] = useState(DEFAULT_NLP.constraints);

  // Bounds / Golden Section / Lagrange
  const [lowerBound, setLowerBound] = useState('0');
  const [upperBound, setUpperBound] = useState('5');
  const [tolerance, setTolerance] = useState('0.01');
  const [maxIterations, setMaxIterations] = useState('25');
  const [coeffs, setCoeffs] = useState(['0', '-1', '6', '2']); // c3, c2, c1, c0 (Golden Section)
  const [newtonCoeffs, setNewtonCoeffs] = useState(['0', '0', '-1', '6', '2']); // c4..c0 (Newton 1D)
  const [x0, setX0] = useState('1');
  const [x1Init, setX1Init] = useState('0');
  const [x2Init, setX2Init] = useState('0');
  const [pEq, setPEq] = useState('1');
  const [qEq, setQEq] = useState('1');
  const [rEq, setREq] = useState('6');

  const [results, setResults] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [shareMsg, setShareMsg] = useState('');

  const buildModel = (mOverride = method) => ({
    method: mOverride,
    isMax,
    a,
    b,
    c,
    d,
    e: eCoeff,
    k,
    nonNegative,
    constraints,
    lowerBound,
    upperBound,
    tolerance,
    maxIterations,
    coeffs: mOverride === 'NEWTON_1D' ? newtonCoeffs : coeffs,
    x0,
    x1Init,
    x2Init,
    p: pEq,
    q: qEq,
    r: rEq,
  });

  const applyModelState = (m) => {
    if (!m || typeof m !== 'object') return;
    if (m.method) {
      const mId = String(m.method).toUpperCase();
      setMethod(mId);
      setNlpMode(getModeForMethod(mId));
    }
    if (m.isMax !== undefined) setIsMax(Boolean(m.isMax));
    if (m.a !== undefined) setA(String(m.a));
    if (m.b !== undefined) setB(String(m.b));
    if (m.c !== undefined) setC(String(m.c));
    if (m.d !== undefined) setD(String(m.d));
    if (m.e !== undefined) setECoeff(String(m.e));
    if (m.k !== undefined) setK(String(m.k));
    if (m.nonNegative !== undefined) setNonNegative(Boolean(m.nonNegative));
    if (Array.isArray(m.constraints)) setConstraints(m.constraints);
    if (m.lowerBound !== undefined) setLowerBound(String(m.lowerBound));
    if (m.upperBound !== undefined) setUpperBound(String(m.upperBound));
    if (m.tolerance !== undefined) setTolerance(String(m.tolerance));
    if (m.maxIterations !== undefined) setMaxIterations(String(m.maxIterations));
    if (Array.isArray(m.coeffs)) {
      if (String(m.method || '').toUpperCase() === 'NEWTON_1D' || m.coeffs.length === 5) {
        setNewtonCoeffs(m.coeffs.map(String));
      } else {
        setCoeffs(m.coeffs.map(String));
      }
    }
    if (m.x0 !== undefined) setX0(String(m.x0));
    if (m.x1Init !== undefined) setX1Init(String(m.x1Init));
    if (m.x2Init !== undefined) setX2Init(String(m.x2Init));
    if (m.p !== undefined) setPEq(String(m.p));
    if (m.q !== undefined) setQEq(String(m.q));
    if (m.r !== undefined) setREq(String(m.r));
  };

  const executeSolve = (payload, archiveDateKey = verifiedArchiveDateKeyRef.current) => {
    setErrorMsg(null);
    setResults(null);

    const lockout = checkMatchesCurrentDailyProblem('NLP', payload, { verifiedArchiveDateKey: archiveDateKey });
    if (lockout.isMatch) {
      setErrorMsg(lockout.message);
      return;
    }

    let res;
    if (payload.method === 'PARABOLIC_1D') {
      res = solveParabolic1D(payload);
    } else if (payload.method === 'LAGRANGE') {
      res = solveLagrangeQuadratic(payload);
    } else if (payload.method === 'GOLDEN_SECTION') {
      res = solveGoldenSection(payload);
    } else if (payload.method === 'NEWTON_1D') {
      res = solveNewton1D(payload);
    } else if (payload.method === 'UNCONSTRAINED_HESSIAN') {
      res = solveUnconstrained2D(payload);
    } else if (payload.method === 'STEEPEST_DESCENT') {
      res = solveSteepestDescent(payload);
    } else {
      res = solveParabolic2DKKT(payload);
    }

    if (res.error) {
      setErrorMsg(res.error);
      return;
    }
    setResults(res);
    saveSolveRecord('NLP', {
      title: `NONLINEAR PROGRAMMING (${payload.method})`,
      method: payload.method,
      optimalZ: res.optimalZ,
      model: payload,
    });
  };

  // Hydrate shared state from URL query parameters (?state=...)
  useEffect(() => {
    const urlState = readSolverStateFromSearch(location.search);
    if (urlState) {
      applyModelState(urlState);
    }
  }, [location.search]);

  useEffect(() => {
    if (location.state?.model) {
      const m = location.state.model;
      const shouldAutoRun = Boolean(location.state.autoRun);
      const validArchive = isPastDailyDate(location.state.archiveDateKey) ? location.state.archiveDateKey : null;
      verifiedArchiveDateKeyRef.current = validArchive;

      applyModelState(m);

      if (shouldAutoRun && validArchive) {
        executeSolve(m, validArchive);
      }
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleModeChange = (nextMode) => {
    setNlpMode(nextMode);
    setErrorMsg(null);
    const modeObj = NLP_MODES.find((m) => m.id === nextMode);
    if (modeObj && !modeObj.methods.some((it) => it.id === method)) {
      const firstMethod = modeObj.methods[0].id;
      setMethod(firstMethod);
      if (firstMethod === 'NEWTON_1D') setTolerance('0.0001');
      if (firstMethod === 'GOLDEN_SECTION') setTolerance('0.01');
      if (firstMethod === 'STEEPEST_DESCENT') setTolerance('0.001');
    }
  };

  const handleCopyShareLink = async () => {
    const url = buildSolverShareUrl('/solver/or-2/nonlinear-programming', buildModel());
    const ok = await copyShareUrl(url);
    setShareMsg(ok ? 'Share link copied!' : 'Could not copy link.');
    setTimeout(() => setShareMsg(''), 2500);
  };

  const handleRandom = () => {
    verifiedArchiveDateKeyRef.current = null;
    setErrorMsg(null);
    const pr = generateRandomNLPProblem(method);
    applyModelState(pr);
  };

  const handleReset = () => {
    verifiedArchiveDateKeyRef.current = null;
    setErrorMsg(null);
    setResults(null);
  };

  const currentModeObj = NLP_MODES.find((m) => m.id === nlpMode) || NLP_MODES[2];

  return (
    <OR2SolverPageShell
      title="NONLINEAR PROGRAMMING (NLP)"
      hasResults={Boolean(results)}
      onClearResults={() => setResults(null)}
      onRandom={handleRandom}
      onReset={handleReset}
      onSolve={() => executeSolve(buildModel())}
      errorMsg={errorMsg}
      toolbarLeft={
        <>
          <select
            value={nlpMode}
            onChange={(e) => handleModeChange(e.target.value)}
            className="pill-select"
            aria-label="NLP Mode"
          >
            {NLP_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            value={method}
            onChange={(e) => {
              const nextM = e.target.value;
              setMethod(nextM);
              setErrorMsg(null);
              if (nextM === 'NEWTON_1D') setTolerance('0.0001');
              else if (nextM === 'GOLDEN_SECTION') setTolerance('0.01');
              else if (nextM === 'STEEPEST_DESCENT') setTolerance('0.001');
            }}
            className="pill-select"
            aria-label="NLP Method"
          >
            {currentModeObj.methods.map((it) => (
              <option key={it.id} value={it.id}>
                {it.label}
              </option>
            ))}
          </select>
          <select
            value={isMax ? 'MAX' : 'MIN'}
            onChange={(e) => setIsMax(e.target.value === 'MAX')}
            className="pill-select"
            aria-label="Optimization Sense"
          >
            <option value="MAX">MAXIMIZE</option>
            <option value="MIN">MINIMIZE</option>
          </select>
        </>
      }
      resultsView={<NonlinearProgrammingResults results={results} onReset={() => setResults(null)} />}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="pill-btn"
          style={{ fontSize: '0.72rem', padding: '4px 10px' }}
          onClick={handleCopyShareLink}
        >
          COPY SHARE LINK
        </button>
        {shareMsg && (
          <span style={{ fontSize: '0.74rem', color: 'var(--neon)', fontWeight: 700 }}>
            {shareMsg}
          </span>
        )}
      </div>

      {method === 'PARABOLIC_1D' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="solver-info-box">
            <MathFormula text="f(x) = a·x^{2} + b·x + c  ;  x^{*} = −\frac{b}{2a}" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '12px' }}>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.78rem' }}>a (x²)</label><input type="text" value={a} onChange={(e) => setA(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.78rem' }}>b (x)</label><input type="text" value={b} onChange={(e) => setB(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.78rem' }}>c (CONST)</label><input type="text" value={c} onChange={(e) => setC(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.78rem' }}>LOWER BOUND (OPT)</label><input type="text" value={lowerBound} onChange={(e) => setLowerBound(e.target.value)} className="pill-input" placeholder="-∞" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.78rem' }}>UPPER BOUND (OPT)</label><input type="text" value={upperBound} onChange={(e) => setUpperBound(e.target.value)} className="pill-input" placeholder="+∞" /></div>
          </div>
        </div>
      )}

      {method === 'NEWTON_1D' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="solver-info-box">
            <MathFormula text="f(x) = c_4 x^{4} + c_3 x^{3} + c_2 x^{2} + c_1 x + c_0  ;  x_{k+1} = x_k − \frac{f'(x_k)}{f''(x_k)}" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 135px), 1fr))', gap: '10px' }}>
            {['c₄ (x⁴)', 'c₃ (x³)', 'c₂ (x²)', 'c₁ (x)', 'c₀ (const)'].map((lbl, idx) => (
              <div key={lbl} className="solver-info-box">
                <label style={{ fontWeight: 700, fontSize: '0.76rem' }}>{lbl}</label>
                <input
                  type="number"
                  step="any"
                  value={newtonCoeffs[idx]}
                  onChange={(e) => setNewtonCoeffs((p) => p.map((v, i) => (i === idx ? e.target.value : v)))}
                  className="pill-input"
                />
              </div>
            ))}
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>INITIAL (x₀)</label><input type="number" step="any" value={x0} onChange={(e) => setX0(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>TOLERANCE (ε)</label><input type="number" step="0.0001" value={tolerance} onChange={(e) => setTolerance(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>MAX ITERS</label><input type="number" min="1" max="40" value={maxIterations} onChange={(e) => setMaxIterations(e.target.value)} className="pill-input" /></div>
          </div>
        </div>
      )}

      {(method === 'PARABOLIC_2D_KKT' || method === 'LAGRANGE' || method === 'UNCONSTRAINED_HESSIAN' || method === 'STEEPEST_DESCENT') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="solver-info-box">
            {method === 'UNCONSTRAINED_HESSIAN' && (
              <MathFormula text="f(x_1, x_2) = a x_1^{2} + b x_2^{2} + c x_1 x_2 + d x_1 + e x_2 + k  ;  ∇f = 0,  det(H) = 4ab − c^{2}" />
            )}
            {method === 'STEEPEST_DESCENT' && (
              <MathFormula text="f(x_1, x_2) = a x_1^{2} + b x_2^{2} + c x_1 x_2 + d x_1 + e x_2 + k  ;  x^{(k+1)} = x^{(k)} ± t_k^{*} ∇f(x^{(k)})" />
            )}
            {method === 'LAGRANGE' && (
              <MathFormula text="L(x_1, x_2, λ) = f(x_1, x_2) − λ(p x_1 + q x_2 − r)  ;  ∇L = 0" />
            )}
            {method === 'PARABOLIC_2D_KKT' && (
              <MathFormula text="f(x_1, x_2) = a x_1^{2} + b x_2^{2} + c x_1 x_2 + d x_1 + e x_2 + k  ;  ∇f(x*) = ∑ λ_i ∇g_i(x*)" />
            )}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 135px), 1fr))', gap: '10px' }}>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>a (x₁²)</label><input type="text" value={a} onChange={(e) => setA(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>b (x₂²)</label><input type="text" value={b} onChange={(e) => setB(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>c (x₁x₂)</label><input type="text" value={c} onChange={(e) => setC(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>d (x₁)</label><input type="text" value={d} onChange={(e) => setD(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>e (x₂)</label><input type="text" value={eCoeff} onChange={(e) => setECoeff(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>k (CONST)</label><input type="text" value={k} onChange={(e) => setK(e.target.value)} className="pill-input" /></div>
          </div>

          {method === 'STEEPEST_DESCENT' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))', gap: '10px' }}>
              <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>START x₁⁽⁰⁾</label><input type="number" step="any" value={x1Init} onChange={(e) => setX1Init(e.target.value)} className="pill-input" /></div>
              <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>START x₂⁽⁰⁾</label><input type="number" step="any" value={x2Init} onChange={(e) => setX2Init(e.target.value)} className="pill-input" /></div>
              <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>TOLERANCE (ε)</label><input type="number" step="0.001" value={tolerance} onChange={(e) => setTolerance(e.target.value)} className="pill-input" /></div>
              <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>MAX ITERS</label><input type="number" min="1" max="40" value={maxIterations} onChange={(e) => setMaxIterations(e.target.value)} className="pill-input" /></div>
            </div>
          )}

          {method === 'LAGRANGE' && (
            <div className="solver-info-box">
              <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>EQUALITY CONSTRAINT: p·x₁ + q·x₂ = r</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                <input type="text" value={pEq} onChange={(e) => setPEq(e.target.value)} className="pill-input" style={{ width: '74px', textAlign: 'center' }} /> <span>x₁ +</span>
                <input type="text" value={qEq} onChange={(e) => setQEq(e.target.value)} className="pill-input" style={{ width: '74px', textAlign: 'center' }} /> <span>x₂ =</span>
                <input type="text" value={rEq} onChange={(e) => setREq(e.target.value)} className="pill-input" style={{ width: '74px', textAlign: 'center' }} />
              </div>
            </div>
          )}

          {method === 'PARABOLIC_2D_KKT' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', fontWeight: 700 }}>
                  <input type="checkbox" checked={nonNegative} onChange={(e) => setNonNegative(e.target.checked)} />
                  ENFORCE x₁, x₂ ≥ 0
                </label>
                <button
                  type="button"
                  className="pill-button"
                  style={{ fontSize: '0.78rem', padding: '5px 12px' }}
                  onClick={() => constraints.length < 5 && setConstraints((p) => [...p, { coefficients: ['1', '1'], relation: '<=', rhs: '4' }])}
                >
                  + ADD CONSTRAINT
                </button>
              </div>
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead><tr><th>x₁ COEFF</th><th>x₂ COEFF</th><th>REL</th><th>RHS</th><th>DEL</th></tr></thead>
                  <tbody>
                    {constraints.map((con, idx) => (
                      <tr key={idx}>
                        <td><input type="text" value={con.coefficients[0]} onChange={(e) => setConstraints((p) => p.map((x, i) => i === idx ? { ...x, coefficients: [e.target.value, x.coefficients[1]] } : x))} className="pill-input" style={{ width: '75px', textAlign: 'center' }} /></td>
                        <td><input type="text" value={con.coefficients[1]} onChange={(e) => setConstraints((p) => p.map((x, i) => i === idx ? { ...x, coefficients: [x.coefficients[0], e.target.value] } : x))} className="pill-input" style={{ width: '75px', textAlign: 'center' }} /></td>
                        <td>
                          <select value={con.relation} onChange={(e) => setConstraints((p) => p.map((x, i) => i === idx ? { ...x, relation: e.target.value } : x))} className="pill-select">
                            <option value="<=">≤</option>
                            <option value=">=">≥</option>
                            <option value="=">=</option>
                          </select>
                        </td>
                        <td><input type="text" value={con.rhs} onChange={(e) => setConstraints((p) => p.map((x, i) => i === idx ? { ...x, rhs: e.target.value } : x))} className="pill-input" style={{ width: '75px', textAlign: 'center' }} /></td>
                        <td><button type="button" className="row-del-btn" onClick={() => setConstraints((p) => p.filter((_, i) => i !== idx))}><TrashIcon size={13} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {method === 'GOLDEN_SECTION' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="solver-info-box">
            <MathFormula text="f(x) = c_3 x^{3} + c_2 x^{2} + c_1 x + c_0  ;  φ = \frac{\sqrt{5} − 1}{2} ≈ 0.61803" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '10px' }}>
            {['c₃ (x³)', 'c₂ (x²)', 'c₁ (x)', 'c₀ (const)'].map((lbl, idx) => (
              <div key={lbl} className="solver-info-box">
                <label style={{ fontWeight: 700, fontSize: '0.76rem' }}>{lbl}</label>
                <input type="number" step="any" value={coeffs[idx]} onChange={(e) => setCoeffs((p) => p.map((v, i) => i === idx ? e.target.value : v))} className="pill-input" />
              </div>
            ))}
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>LOWER (a)</label><input type="number" step="any" value={lowerBound} onChange={(e) => setLowerBound(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>UPPER (b)</label><input type="number" step="any" value={upperBound} onChange={(e) => setUpperBound(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>TOLERANCE (ε)</label><input type="number" step="0.001" value={tolerance} onChange={(e) => setTolerance(e.target.value)} className="pill-input" /></div>
            <div className="solver-info-box"><label style={{ fontWeight: 700, fontSize: '0.76rem' }}>MAX ITERS</label><input type="number" min="1" max="40" value={maxIterations} onChange={(e) => setMaxIterations(e.target.value)} className="pill-input" /></div>
          </div>
        </div>
      )}
    </OR2SolverPageShell>
  );
};

export default NonlinearProgrammingSolverPage;

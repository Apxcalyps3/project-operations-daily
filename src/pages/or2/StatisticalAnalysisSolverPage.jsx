import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import StatisticalAnalysisResults from '../../components/solver/or2/StatisticalAnalysisResults';
import {
  runStatisticalAnalysis,
  generateRandomStatProblem,
} from '../../services/or2/statisticalAnalysisEngine';
import { saveSolveRecord } from '../../services/api';
import CsvPasteButton from '../../components/common/CsvPasteModal';
import MathFormula from '../../components/common/MathFormula';
import { buildSolverShareUrl, copyShareUrl, readSolverStateFromSearch } from '../../utils/solverUrlState';

const MODES = [
  ['DESCRIPTIVE', 'DESCRIPTIVE STATS & CIs'],
  ['COMBINATORICS', 'COMBINATORICS & COUNTING'],
  ['BAYES', "PROBABILITY & BAYES' THEOREM"],
  ['DISTRIBUTION', 'PROBABILITY DISTRIBUTIONS'],
  ['HYPOTHESIS', 'HYPOTHESIS TESTING'],
  ['CORRELATION', 'CORRELATION & REGRESSION'],
  ['NONPARAMETRIC', 'NONPARAMETRIC TESTS'],
  ['FITTING', 'DISTRIBUTION FITTING TESTS'],
];

const DEFAULT_BAYES_HYPOTHESES = [
  { name: 'Supplier A', prior: '0.5', likelihood: '0.02' },
  { name: 'Supplier B', prior: '0.3', likelihood: '0.04' },
  { name: 'Supplier C', prior: '0.2', likelihood: '0.05' },
];

const DISTRIBUTIONS = [
  ['normal', 'Normal (μ, σ)'],
  ['t', "Student's t (df)"],
  ['chisquare', 'Chi-Square (df)'],
  ['exponential', 'Exponential (λ)'],
  ['uniform', 'Uniform (a, b)'],
  ['binomial', 'Binomial (n, p)'],
  ['poisson', 'Poisson (λ)'],
  ['geometric', 'Geometric (p)'],
  ['hypergeometric', 'Hypergeometric (N, K, n)'],
];

const HYPOTHESIS_TESTS = [
  ['ONE_SAMPLE_T', 'One-Sample t-Test'],
  ['ONE_SAMPLE_Z', 'One-Sample Z-Test'],
  ['TWO_SAMPLE_T', 'Two-Sample t-Test'],
  ['PAIRED_T', 'Paired-Samples t-Test'],
  ['ONE_PROP_Z', 'One-Proportion Z-Test'],
  ['TWO_PROP_Z', 'Two-Proportion Z-Test'],
  ['CHI_GOF', 'χ² Goodness-of-Fit'],
  ['CHI_INDEPENDENCE', 'χ² Test of Independence'],
];

const NONPARAMETRIC_TESTS = [
  ['SIGN', 'Sign Test'],
  ['WILCOXON', 'Wilcoxon Signed-Rank'],
  ['MANN_WHITNEY', 'Mann–Whitney U'],
  ['KRUSKAL_WALLIS', 'Kruskal–Wallis H'],
];

const parseNumbers = (text) =>
  String(text ?? '')
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

const parseMatrix = (text) =>
  String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => parseNumbers(line));

const fieldBoxStyle = { fontWeight: 700, fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '6px' };
const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px' };

export default function StatisticalAnalysisSolverPage({ initialMode = 'DESCRIPTIVE' }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [data, setData] = useState('12, 15, 18, 22, 24, 25, 29, 31');
  const [data2, setData2] = useState('10, 14, 15, 19, 20, 22, 24, 27');
  const [yData, setYData] = useState('25, 31, 36, 44, 48, 51, 57, 63');
  const [confidence, setConfidence] = useState('0.95');
  const [alpha, setAlpha] = useState('0.05');
  const [tail, setTail] = useState('TWO_TAILED');

  // Distribution fields
  const [distribution, setDistribution] = useState('normal');
  const [x, setX] = useState('1.96');
  const [x2, setX2] = useState('');
  const [mu, setMu] = useState('0');
  const [sd, setSd] = useState('1');
  const [df, setDf] = useState('10');
  const [aBound, setABound] = useState('0');
  const [bBound, setBBound] = useState('10');
  const [trials, setTrials] = useState('10');
  const [probability, setProbability] = useState('0.5');
  const [rate, setRate] = useState('2');
  const [popSize, setPopSize] = useState('50');
  const [popSuccess, setPopSuccess] = useState('20');

  // Hypothesis fields
  const [hypTest, setHypTest] = useState('ONE_SAMPLE_T');
  const [mu0, setMu0] = useState('20');
  const [sigmaKnown, setSigmaKnown] = useState('5');
  const [equalVariance, setEqualVariance] = useState(false);
  const [successes, setSuccesses] = useState('32');
  const [propTrials, setPropTrials] = useState('50');
  const [successes2, setSuccesses2] = useState('24');
  const [propTrials2, setPropTrials2] = useState('50');
  const [p0, setP0] = useState('0.5');
  const [observedText, setObservedText] = useState('25, 30, 20, 25');
  const [expectedText, setExpectedText] = useState('25, 25, 25, 25');
  const [contingencyText, setContingencyText] = useState('10, 20\n30, 40');

  // Regression fields
  const [xMatrixText, setXMatrixText] = useState('');
  const [predictX0, setPredictX0] = useState('');

  // Nonparametric fields
  const [npTest, setNpTest] = useState('WILCOXON');
  const [hypMedian, setHypMedian] = useState('20');
  const [groupsText, setGroupsText] = useState('12, 15, 18\n20, 22, 25\n14, 17, 19');

  // Distribution fitting fields
  const [fitDist, setFitDist] = useState('auto');
  const [bins, setBins] = useState('5');

  // Combinatorics fields
  const [combRule, setCombRule] = useState('COMBINATION');
  const [combN, setCombN] = useState('10');
  const [combR, setCombR] = useState('3');
  const [stagesText, setStagesText] = useState('4, 3, 2');

  // Bayes / Conditional fields
  const [bayesSubMode, setBayesSubMode] = useState('BAYES_TABLE');
  const [pA, setPA] = useState('0.2');
  const [pB, setPB] = useState('0.15');
  const [pAandB, setPAandB] = useState('0.06');
  const [hypotheses, setHypotheses] = useState(DEFAULT_BAYES_HYPOTHESES);

  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [lastPayload, setLastPayload] = useState(null);

  const executeSolve = (targetMode, payload) => {
    try {
      const res = runStatisticalAnalysis(targetMode, payload);
      setResults(res);
      setLastPayload({ mode: targetMode, input: payload });
      setError('');
      saveSolveRecord('STAT', {
        title: res.title || `STATISTICAL ANALYSIS (${targetMode})`,
        method: targetMode,
        model: { mode: targetMode, input: payload },
      });
    } catch (err) {
      setResults(null);
      setError(err?.message || 'Unable to compute statistical analysis.');
    }
  };

  const [shareMsg, setShareMsg] = useState('');

  // Hydrate shared state from URL query parameters (?state=... or ?mode=...&data=...) (#36)
  useEffect(() => {
    const urlState = readSolverStateFromSearch(location.search);
    if (urlState) {
      if (urlState.mode) setMode(String(urlState.mode).toUpperCase());
      if (typeof urlState.data === 'string') setData(urlState.data);
      if (typeof urlState.data2 === 'string') setData2(urlState.data2);
      if (typeof urlState.yData === 'string') setYData(urlState.yData);
      if (typeof urlState.confidence === 'string') setConfidence(urlState.confidence);
      if (typeof urlState.alpha === 'string') setAlpha(urlState.alpha);
      if (urlState.combRule) setCombRule(String(urlState.combRule));
      if (urlState.combN !== undefined) setCombN(String(urlState.combN));
      if (urlState.combR !== undefined) setCombR(String(urlState.combR));
      if (typeof urlState.stagesText === 'string') setStagesText(urlState.stagesText);
      if (urlState.bayesSubMode) setBayesSubMode(String(urlState.bayesSubMode));
      if (urlState.pA !== undefined) setPA(String(urlState.pA));
      if (urlState.pB !== undefined) setPB(String(urlState.pB));
      if (urlState.pAandB !== undefined) setPAandB(String(urlState.pAandB));
      if (Array.isArray(urlState.hypotheses)) setHypotheses(urlState.hypotheses);
      return;
    }
    const params = new URLSearchParams(location.search || '');
    const qMode = params.get('mode');
    const qData = params.get('data');
    if (qMode) setMode(String(qMode).toUpperCase());
    if (qData) setData(qData);
  }, [location.search]);

  const handlePasteCsv = (rawText) => {
    const nums = String(rawText || '')
      .split(/[\s,;\t\r\n]+/)
      .map((t) => t.trim())
      .filter((t) => t !== '' && Number.isFinite(Number(t)));
    if (!nums.length) {
      setError('Input does not contain numeric CSV values.');
      return;
    }
    setData(nums.join(', '));
    setError('');
    setShareMsg(`Pasted ${nums.length} value(s) from CSV.`);
    setTimeout(() => setShareMsg(''), 2500);
  };

  const handleCopyShareLink = async () => {
    const url = buildSolverShareUrl('/solver/or-2/statistical-analysis', {
      mode,
      data,
      data2,
      yData,
      confidence,
      alpha,
      combRule,
      combN,
      combR,
      stagesText,
      bayesSubMode,
      pA,
      pB,
      pAandB,
      hypotheses,
    });
    const ok = await copyShareUrl(url);
    setShareMsg(ok ? 'Share link copied!' : 'Could not copy link.');
    setTimeout(() => setShareMsg(''), 2500);
  };

  useEffect(() => {
    const incoming = location.state?.model;
    if (!incoming) return;
    const targetMode = String(incoming.mode || initialMode).toUpperCase();
    const inp = incoming.input || incoming;
    setMode(targetMode);
    if (Array.isArray(inp.data)) setData(inp.data.join(', '));
    if (Array.isArray(inp.data2)) setData2(inp.data2.join(', '));
    if (Array.isArray(inp.xData)) setData(inp.xData.join(', '));
    if (Array.isArray(inp.yData)) setYData(inp.yData.join(', '));
    if (inp.confidence !== undefined) setConfidence(String(inp.confidence));
    if (inp.alpha !== undefined) setAlpha(String(inp.alpha));
    if (inp.distribution) {
      if (targetMode === 'FITTING') setFitDist(inp.distribution);
      else setDistribution(inp.distribution);
    }
    if (inp.x !== undefined) setX(String(inp.x));
    if (inp.mean !== undefined) setMu(String(inp.mean));
    if (inp.sd !== undefined) setSd(String(inp.sd));
    if (inp.df !== undefined) setDf(String(inp.df));
    if (inp.trials !== undefined) setTrials(String(inp.trials));
    if (inp.probability !== undefined) setProbability(String(inp.probability));
    if (inp.rate !== undefined) setRate(String(inp.rate));
    if (inp.mu0 !== undefined) setMu0(String(inp.mu0));
    if (inp.bins !== undefined) setBins(String(inp.bins));
    if (inp.rule) setCombRule(String(inp.rule));
    if (inp.n !== undefined) setCombN(String(inp.n));
    if (inp.r !== undefined) setCombR(String(inp.r));
    if (Array.isArray(inp.stages)) setStagesText(inp.stages.join(', '));
    if (inp.subMode) setBayesSubMode(String(inp.subMode));
    if (inp.pA !== undefined) setPA(String(inp.pA));
    if (inp.pB !== undefined) setPB(String(inp.pB));
    if (inp.pAandB !== undefined) setPAandB(String(inp.pAandB));
    if (Array.isArray(inp.hypotheses)) {
      setHypotheses(
        inp.hypotheses.map((h) => ({
          name: String(h.name ?? ''),
          prior: String(h.prior ?? ''),
          likelihood: String(h.likelihood ?? ''),
        }))
      );
    }
    if (location.state?.autoRun) {
      executeSolve(targetMode, inp);
    }
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSolve = () => {
    let payload = {};
    if (mode === 'DESCRIPTIVE') {
      payload = { data: parseNumbers(data), confidence: Number(confidence) };
    } else if (mode === 'COMBINATORICS') {
      payload = {
        rule: combRule,
        n: Number(combN),
        r: Number(combR),
        stages: parseNumbers(stagesText),
      };
    } else if (mode === 'BAYES') {
      payload =
        bayesSubMode === 'CONDITIONAL'
          ? { subMode: 'CONDITIONAL', pA: Number(pA), pB: Number(pB), pAandB: Number(pAandB) }
          : {
              subMode: 'BAYES_TABLE',
              hypotheses: hypotheses.map((h) => ({
                name: h.name,
                prior: Number(h.prior),
                likelihood: Number(h.likelihood),
              })),
            };
    } else if (mode === 'DISTRIBUTION') {
      payload = {
        distribution,
        x: Number(x),
        x2: x2.trim() === '' ? null : Number(x2),
        mean: Number(mu),
        sd: Number(sd),
        df: Number(df),
        a: Number(aBound),
        b: Number(bBound),
        trials: Number(trials),
        probability: Number(probability),
        rate: Number(rate),
        popSize: Number(popSize),
        popSuccess: Number(popSuccess),
      };
    } else if (mode === 'HYPOTHESIS') {
      payload = {
        test: hypTest,
        data: parseNumbers(data),
        data2: parseNumbers(data2),
        mu0: Number(mu0),
        sigma: Number(sigmaKnown),
        alpha: Number(alpha),
        tail,
        equalVariance,
        successes: Number(successes),
        trials: Number(propTrials),
        successes2: Number(successes2),
        trials2: Number(propTrials2),
        p0: Number(p0),
        observed: parseNumbers(observedText),
        expected: expectedText.trim() ? parseNumbers(expectedText) : [],
        contingency: parseMatrix(contingencyText),
      };
    } else if (mode === 'CORRELATION') {
      payload = {
        xData: parseNumbers(data),
        yData: parseNumbers(yData),
        xMatrix: xMatrixText.trim() ? parseMatrix(xMatrixText) : null,
        x0: predictX0.trim() === '' ? null : Number(predictX0),
        alpha: Number(alpha),
      };
    } else if (mode === 'NONPARAMETRIC') {
      payload = {
        test: npTest,
        data: parseNumbers(data),
        data2: parseNumbers(data2),
        groups: parseMatrix(groupsText),
        hypothesizedMedian: Number(hypMedian),
        alpha: Number(alpha),
        tail,
      };
    } else if (mode === 'FITTING') {
      payload = {
        data: parseNumbers(data),
        distribution: fitDist,
        bins: Number(bins),
        alpha: Number(alpha),
      };
    }
    executeSolve(mode, payload);
  };

  const handleRandom = () => {
    const p = generateRandomStatProblem(mode);
    setResults(null);
    setError('');
    if (mode === 'DESCRIPTIVE') {
      setData(p.data.join(', '));
      setConfidence(String(p.confidence));
    } else if (mode === 'COMBINATORICS') {
      setCombRule(p.rule);
      if (p.n !== undefined) setCombN(String(p.n));
      if (p.r !== undefined) setCombR(String(p.r));
      if (Array.isArray(p.stages)) setStagesText(p.stages.join(', '));
    } else if (mode === 'BAYES') {
      setBayesSubMode(p.subMode || 'BAYES_TABLE');
      if (Array.isArray(p.hypotheses)) {
        setHypotheses(
          p.hypotheses.map((h) => ({
            name: String(h.name),
            prior: String(h.prior),
            likelihood: String(h.likelihood),
          }))
        );
      }
    } else if (mode === 'DISTRIBUTION') {
      setDistribution(p.distribution);
      setX(String(p.x));
      if (p.mean !== undefined) setMu(String(p.mean));
      if (p.sd !== undefined) setSd(String(p.sd));
      if (p.df !== undefined) setDf(String(p.df));
      if (p.a !== undefined) setABound(String(p.a));
      if (p.b !== undefined) setBBound(String(p.b));
      if (p.trials !== undefined) setTrials(String(p.trials));
      if (p.probability !== undefined) setProbability(String(p.probability));
      if (p.rate !== undefined) setRate(String(p.rate));
      if (p.popSize !== undefined) setPopSize(String(p.popSize));
      if (p.popSuccess !== undefined) setPopSuccess(String(p.popSuccess));
    } else if (mode === 'HYPOTHESIS') {
      setHypTest(p.test);
      setData(p.data.join(', '));
      setMu0(String(p.mu0));
      setAlpha(String(p.alpha));
      setTail(p.tail);
    } else if (mode === 'CORRELATION') {
      setData(p.xData.join(', '));
      setYData(p.yData.join(', '));
      setXMatrixText('');
    } else if (mode === 'NONPARAMETRIC') {
      setNpTest(p.test);
      setData(p.data.join(', '));
      setHypMedian(String(p.hypothesizedMedian));
    } else if (mode === 'FITTING') {
      setData(p.data.join(', '));
      setFitDist(p.distribution);
      setBins(String(p.bins));
    }
  };

  const handleReset = () => {
    setResults(null);
    setError('');
    setData('');
    setData2('');
    setYData('');
    setXMatrixText('');
    setPredictX0('');
    setX2('');
  };

  const renderInput = (label, value, setter, placeholder = '', type = 'text') => (
    <label className="solver-info-box" style={fieldBoxStyle}>
      <span>{label}</span>
      <input
        type={type}
        className="pill-input"
        style={{ width: '100%' }}
        value={value}
        onChange={(e) => setter(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );

  const renderTextarea = (label, value, setter, placeholder = '', rows = 3) => (
    <label className="solver-info-box" style={fieldBoxStyle}>
      <span>{label}</span>
      <textarea
        className="pill-input"
        style={{ width: '100%', minHeight: '72px', fontFamily: 'monospace', resize: 'vertical' }}
        rows={rows}
        value={value}
        onChange={(e) => setter(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );

  return (
    <OR2SolverPageShell
      title="STATISTICAL ANALYSIS SOLVER"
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
        <StatisticalAnalysisResults
          results={results}
          onReset={() => setResults(null)}
          sharePayload={
            lastPayload
              ? { solverType: 'STAT', title: results?.title || 'STATISTICAL ANALYSIS', model: lastPayload }
              : null
          }
        />
      }
    >
      <p style={{ color: 'var(--text-dim)', margin: 0, fontSize: '0.88rem' }}>
        Descriptive inference, discrete &amp; continuous probability models, exact hypothesis tests,
        simple &amp; multiple OLS regression, nonparametric tests, and distribution fitting (χ², K–S, Anderson–Darling).
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        <CsvPasteButton
          onApply={handlePasteCsv}
          modalTitle="PASTE STATISTICAL CSV DATA"
          placeholder={'Paste numeric observations (CSV, TSV, spaces, or lines):\n12, 15, 18, 22, 24, 25, 29, 31'}
          className="pill-btn"
          style={{ fontSize: '0.72rem', padding: '4px 10px' }}
        />
        <button
          type="button"
          className="pill-btn"
          style={{ fontSize: '0.72rem', padding: '4px 10px' }}
          onClick={handleCopyShareLink}
        >
          COPY SHARE LINK
        </button>
        {shareMsg && (
          <span style={{ fontSize: '0.74rem', color: 'var(--neon)', fontWeight: 700 }}>{shareMsg}</span>
        )}
      </div>

      {mode === 'DESCRIPTIVE' && (
        <div style={gridStyle}>
          {renderTextarea('SAMPLE OBSERVATIONS', data, setData, 'Comma or space separated values', 2)}
          {renderInput('CONFIDENCE LEVEL (e.g. 0.95)', confidence, setConfidence, '0.95')}
        </div>
      )}

      {mode === 'COMBINATORICS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="solver-info-box">
            {combRule === 'PERMUTATION' && (
              <MathFormula text="nPr = \frac{n!}{(n − r)!}  ;  Ordered job sequencing / workstation assignment" />
            )}
            {combRule === 'COMBINATION' && (
              <MathFormula text="nCr = \frac{n!}{r!(n − r)!}  ;  Lot acceptance sampling without replacement" />
            )}
            {combRule === 'FUNDAMENTAL_COUNTING' && (
              <MathFormula text="Total = m_1 · m_2 · … · m_k  ;  Product configuration / assembly routing" />
            )}
          </div>
          <div style={gridStyle}>
            <label className="solver-info-box" style={fieldBoxStyle}>
              <span>COUNTING RULE</span>
              <select className="pill-select" value={combRule} onChange={(e) => setCombRule(e.target.value)}>
                <option value="COMBINATION">Combinations — nCr (Lot Sampling)</option>
                <option value="PERMUTATION">Permutations — nPr (Job Sequencing)</option>
                <option value="FUNDAMENTAL_COUNTING">Fundamental Counting (Stage Routing)</option>
              </select>
            </label>
            {combRule === 'FUNDAMENTAL_COUNTING' ? (
              renderInput('STAGE CHOICE COUNTS (COMMA-SEPARATED)', stagesText, setStagesText, 'e.g. 4, 3, 2')
            ) : (
              <>
                {renderInput('TOTAL ITEMS (n)', combN, setCombN, 'e.g. 10', 'number')}
                {renderInput('SELECTED ITEMS (r)', combR, setCombR, 'e.g. 3', 'number')}
              </>
            )}
          </div>
        </div>
      )}

      {mode === 'BAYES' && (() => {
        const priorTotal = hypotheses.reduce((s, h) => s + (Number(h.prior) || 0), 0);
        const priorOk = Math.abs(priorTotal - 1) <= 1e-3;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="solver-info-box">
              {bayesSubMode === 'BAYES_TABLE' ? (
                <MathFormula text="P(A_i | B) = \frac{P(A_i)·P(B | A_i)}{∑ P(A_j)·P(B | A_j)}  ;  Inspection / Decision Analysis Updating" />
              ) : (
                <MathFormula text="P(A | B) = \frac{P(A ∩ B)}{P(B)}  ;  Independent iff P(A ∩ B) = P(A)·P(B)" />
              )}
            </div>
            <div style={gridStyle}>
              <label className="solver-info-box" style={fieldBoxStyle}>
                <span>PROBABILITY MODE</span>
                <select className="pill-select" value={bayesSubMode} onChange={(e) => setBayesSubMode(e.target.value)}>
                  <option value="BAYES_TABLE">Bayes&apos; Posterior Updating Table</option>
                  <option value="CONDITIONAL">Conditional Probability &amp; Independence</option>
                </select>
              </label>
            </div>
            {bayesSubMode === 'CONDITIONAL' ? (
              <div style={gridStyle}>
                {renderInput('P(A)', pA, setPA, 'e.g. 0.2')}
                {renderInput('P(B)', pB, setPB, 'e.g. 0.15')}
                {renderInput('JOINT P(A ∩ B)', pAandB, setPAandB, 'e.g. 0.06')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: priorOk ? 'var(--neon)' : '#f59e0b' }}>
                    SUM OF PRIORS ∑ P(Aᵢ) = {priorTotal.toFixed(4)} {priorOk ? '✓' : '(must equal 1.0)'}
                  </span>
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ fontSize: '0.72rem', padding: '4px 10px' }}
                    onClick={() =>
                      hypotheses.length < 5 &&
                      setHypotheses((prev) => [...prev, { name: `State ${prev.length + 1}`, prior: '0', likelihood: '0.05' }])
                    }
                  >
                    + ADD STATE
                  </button>
                </div>
                <div className="solver-table-wrapper">
                  <table className="solver-table-full">
                    <thead>
                      <tr>
                        <th>STATE / HYPOTHESIS (Aᵢ)</th>
                        <th>PRIOR P(Aᵢ)</th>
                        <th>LIKELIHOOD P(B|Aᵢ)</th>
                        <th>REMOVE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hypotheses.map((h, idx) => (
                        <tr key={idx}>
                          <td>
                            <input
                              type="text"
                              className="pill-input"
                              style={{ width: '100%', minWidth: '120px' }}
                              value={h.name}
                              onChange={(e) =>
                                setHypotheses((prev) => prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)))
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="any"
                              className="pill-input"
                              style={{ width: '90px', textAlign: 'center' }}
                              value={h.prior}
                              onChange={(e) =>
                                setHypotheses((prev) => prev.map((row, i) => (i === idx ? { ...row, prior: e.target.value } : row)))
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="any"
                              className="pill-input"
                              style={{ width: '90px', textAlign: 'center' }}
                              value={h.likelihood}
                              onChange={(e) =>
                                setHypotheses((prev) => prev.map((row, i) => (i === idx ? { ...row, likelihood: e.target.value } : row)))
                              }
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="pill-btn"
                              style={{ fontSize: '0.7rem', padding: '2px 8px' }}
                              disabled={hypotheses.length <= 2}
                              onClick={() => setHypotheses((prev) => prev.filter((_, i) => i !== idx))}
                            >
                              ×
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {mode === 'DISTRIBUTION' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={gridStyle}>
            <label className="solver-info-box" style={fieldBoxStyle}>
              <span>DISTRIBUTION</span>
              <select className="pill-select" value={distribution} onChange={(e) => setDistribution(e.target.value)}>
                {DISTRIBUTIONS.map(([id, label]) => (
                  <option value={id} key={id}>{label}</option>
                ))}
              </select>
            </label>
            {renderInput('VALUE (x)', x, setX, 'e.g. 1.96')}
            {renderInput('INTERVAL UPPER x₂ (OPTIONAL)', x2, setX2, 'Leave blank if single point')}
          </div>
          <div style={gridStyle}>
            {distribution === 'normal' && (
              <>
                {renderInput('MEAN (μ)', mu, setMu)}
                {renderInput('STD. DEVIATION (σ)', sd, setSd)}
              </>
            )}
            {(distribution === 't' || distribution === 'chisquare') && renderInput('DEGREES OF FREEDOM (df)', df, setDf)}
            {(distribution === 'exponential' || distribution === 'poisson') && renderInput('RATE (λ)', rate, setRate)}
            {distribution === 'uniform' && (
              <>
                {renderInput('LOWER BOUND (a)', aBound, setABound)}
                {renderInput('UPPER BOUND (b)', bBound, setBBound)}
              </>
            )}
            {distribution === 'binomial' && (
              <>
                {renderInput('TRIALS (n)', trials, setTrials)}
                {renderInput('PROBABILITY (p)', probability, setProbability)}
              </>
            )}
            {distribution === 'geometric' && renderInput('SUCCESS PROBABILITY (p)', probability, setProbability)}
            {distribution === 'hypergeometric' && (
              <>
                {renderInput('POPULATION SIZE (N)', popSize, setPopSize)}
                {renderInput('POPULATION SUCCESSES (K)', popSuccess, setPopSuccess)}
                {renderInput('SAMPLE DRAWS (n)', trials, setTrials)}
              </>
            )}
          </div>
        </div>
      )}

      {mode === 'HYPOTHESIS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={gridStyle}>
            <label className="solver-info-box" style={fieldBoxStyle}>
              <span>TEST TYPE</span>
              <select className="pill-select" value={hypTest} onChange={(e) => setHypTest(e.target.value)}>
                {HYPOTHESIS_TESTS.map(([id, label]) => (
                  <option value={id} key={id}>{label}</option>
                ))}
              </select>
            </label>
            {renderInput('SIGNIFICANCE LEVEL (α)', alpha, setAlpha, '0.05')}
            {!hypTest.startsWith('CHI') && (
              <label className="solver-info-box" style={fieldBoxStyle}>
                <span>TAIL</span>
                <select className="pill-select" value={tail} onChange={(e) => setTail(e.target.value)}>
                  <option value="TWO_TAILED">Two-Tailed (≠)</option>
                  <option value="LEFT_TAILED">Left-Tailed (&lt;)</option>
                  <option value="RIGHT_TAILED">Right-Tailed (&gt;)</option>
                </select>
              </label>
            )}
          </div>
          {['ONE_SAMPLE_T', 'ONE_SAMPLE_Z', 'TWO_SAMPLE_T', 'PAIRED_T'].includes(hypTest) && (
            <div style={gridStyle}>
              {renderTextarea('SAMPLE 1 OBSERVATIONS', data, setData, 'Comma or space separated', 2)}
              {['TWO_SAMPLE_T', 'PAIRED_T'].includes(hypTest) &&
                renderTextarea('SAMPLE 2 OBSERVATIONS', data2, setData2, 'Comma or space separated', 2)}
              {renderInput('NULL HYPOTHESIS (μ₀ / Δ₀)', mu0, setMu0)}
              {hypTest === 'ONE_SAMPLE_Z' && renderInput('KNOWN POP. σ', sigmaKnown, setSigmaKnown)}
              {hypTest === 'TWO_SAMPLE_T' && (
                <label className="solver-info-box" style={{ ...fieldBoxStyle, flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                  <input type="checkbox" checked={equalVariance} onChange={(e) => setEqualVariance(e.target.checked)} />
                  <span>Assume equal variances (Pooled t)</span>
                </label>
              )}
            </div>
          )}
          {['ONE_PROP_Z', 'TWO_PROP_Z'].includes(hypTest) && (
            <div style={gridStyle}>
              {renderInput('SUCCESSES (x₁)', successes, setSuccesses)}
              {renderInput('TRIALS (n₁)', propTrials, setPropTrials)}
              {hypTest === 'ONE_PROP_Z' && renderInput('NULL PROPORTION (p₀)', p0, setP0)}
              {hypTest === 'TWO_PROP_Z' && (
                <>
                  {renderInput('SUCCESSES (x₂)', successes2, setSuccesses2)}
                  {renderInput('TRIALS (n₂)', propTrials2, setPropTrials2)}
                </>
              )}
            </div>
          )}
          {hypTest === 'CHI_GOF' && (
            <div style={gridStyle}>
              {renderInput('OBSERVED COUNTS', observedText, setObservedText, 'e.g. 25, 30, 20, 25')}
              {renderInput('EXPECTED COUNTS (OPTIONAL)', expectedText, setExpectedText, 'Leave blank for uniform')}
            </div>
          )}
          {hypTest === 'CHI_INDEPENDENCE' &&
            renderTextarea('CONTINGENCY TABLE (ONE ROW PER LINE)', contingencyText, setContingencyText, '10, 20\n30, 40', 3)}
        </div>
      )}

      {mode === 'CORRELATION' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={gridStyle}>
            {renderTextarea('X OBSERVATIONS (SIMPLE)', data, setData, 'e.g. 12, 15, 18, 22', 2)}
            {renderTextarea('Y OBSERVATIONS', yData, setYData, 'Same count as X', 2)}
            {renderInput('PREDICT AT x₀ (OPTIONAL)', predictX0, setPredictX0, 'For CI & PI')}
            {renderInput('SIGNIFICANCE LEVEL (α)', alpha, setAlpha, '0.05')}
          </div>
          {renderTextarea(
            'OPTIONAL MULTIPLE REGRESSION PREDICTOR MATRIX (2–4 COLS, ONE ROW PER OBSERVATION)',
            xMatrixText,
            setXMatrixText,
            'Leave blank for Simple Regression, or enter rows like:\n1, 10\n2, 12\n3, 15',
            3
          )}
        </div>
      )}

      {mode === 'NONPARAMETRIC' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={gridStyle}>
            <label className="solver-info-box" style={fieldBoxStyle}>
              <span>NONPARAMETRIC TEST</span>
              <select className="pill-select" value={npTest} onChange={(e) => setNpTest(e.target.value)}>
                {NONPARAMETRIC_TESTS.map(([id, label]) => (
                  <option value={id} key={id}>{label}</option>
                ))}
              </select>
            </label>
            {renderInput('SIGNIFICANCE LEVEL (α)', alpha, setAlpha, '0.05')}
            {npTest !== 'KRUSKAL_WALLIS' && (
              <label className="solver-info-box" style={fieldBoxStyle}>
                <span>TAIL</span>
                <select className="pill-select" value={tail} onChange={(e) => setTail(e.target.value)}>
                  <option value="TWO_TAILED">Two-Tailed (≠)</option>
                  <option value="LEFT_TAILED">Left-Tailed (&lt;)</option>
                  <option value="RIGHT_TAILED">Right-Tailed (&gt;)</option>
                </select>
              </label>
            )}
          </div>
          {['SIGN', 'WILCOXON'].includes(npTest) && (
            <div style={gridStyle}>
              {renderTextarea('OBSERVATIONS', data, setData, 'Comma or space separated', 2)}
              {renderInput('HYPOTHESIZED MEDIAN (M₀)', hypMedian, setHypMedian)}
            </div>
          )}
          {npTest === 'MANN_WHITNEY' && (
            <div style={gridStyle}>
              {renderTextarea('SAMPLE 1', data, setData, 'Comma or space separated', 2)}
              {renderTextarea('SAMPLE 2', data2, setData2, 'Comma or space separated', 2)}
            </div>
          )}
          {npTest === 'KRUSKAL_WALLIS' &&
            renderTextarea('GROUPS (ONE GROUP PER LINE)', groupsText, setGroupsText, '12, 15, 18\n20, 22, 25', 3)}
        </div>
      )}

      {mode === 'FITTING' && (
        <div style={gridStyle}>
          {renderTextarea('RAW OBSERVATIONS (n ≥ 4)', data, setData, 'Comma or space separated', 2)}
          <label className="solver-info-box" style={fieldBoxStyle}>
            <span>CANDIDATE DISTRIBUTION</span>
            <select className="pill-select" value={fitDist} onChange={(e) => setFitDist(e.target.value)}>
              <option value="auto">Auto Best-Fit (Compare All)</option>
              <option value="normal">Normal</option>
              <option value="exponential">Exponential</option>
              <option value="uniform">Uniform</option>
              <option value="lognormal">Log-Normal (x &gt; 0)</option>
            </select>
          </label>
          {renderInput('HISTOGRAM BINS (3–20)', bins, setBins, '5')}
          {renderInput('SIGNIFICANCE LEVEL (α)', alpha, setAlpha, '0.05')}
        </div>
      )}
    </OR2SolverPageShell>
  );
}

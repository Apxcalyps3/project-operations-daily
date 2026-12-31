import React, { useState } from 'react';
import OR2SolverPageShell from '../../components/solver/or2/OR2SolverPageShell';
import StatisticalAnalysisResults from '../../components/solver/or2/StatisticalAnalysisResults';
import { runStatisticalAnalysis } from '../../services/or2/statisticalAnalysisEngine';

const MODES = [
  ['DESCRIPTIVE', 'DESCRIPTIVE STATS & CIs'], ['DISTRIBUTION', 'PROBABILITY DISTRIBUTIONS'],
  ['HYPOTHESIS', 'HYPOTHESIS TESTING'], ['CORRELATION', 'CORRELATION & REGRESSION'],
  ['NONPARAMETRIC', 'NONPARAMETRIC TESTS'], ['FITTING', 'DISTRIBUTION FITTING TESTS'],
];
const inputStyle = { width: '100%', marginTop: 8 };
const splitValues = (text) => text.split(/[\s,;]+/).filter(Boolean).map(Number);

export default function StatisticalAnalysisSolverPage({ initialMode = 'DESCRIPTIVE' }) {
  const [mode, setMode] = useState(initialMode);
  const [data, setData] = useState('4, 5, 6, 7, 8, 9');
  const [yData, setYData] = useState('8, 10, 11, 13, 15, 16');
  const [distribution, setDistribution] = useState('normal');
  const [x, setX] = useState('1.5');
  const [mu, setMu] = useState('0');
  const [sd, setSd] = useState('1');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const reset = () => { setResults(null); setError(''); setData(''); setYData(''); };
  const randomize = () => {
    const values = Array.from({ length: 8 }, () => Math.floor(Math.random() * 30) + 10);
    setData(values.join(', ')); setYData(values.map((value, i) => value * 1.5 + (i % 2)).join(', '));
    setX(String((Math.random() * 3).toFixed(2))); setResults(null); setError('');
  };
  const solve = () => {
    try {
      const values = splitValues(data);
      const input = mode === 'DISTRIBUTION'
        ? { distribution, x: Number(x), mean: Number(mu), sd: Number(sd), trials: 10, probability: 0.5, rate: 1 }
        : mode === 'CORRELATION'
          ? { xData: values, yData: splitValues(yData) }
          : { data: values, mu0: Number(mu), hypothesizedMedian: Number(mu), distribution: mode === 'FITTING' ? 'auto' : 'normal' };
      setResults(runStatisticalAnalysis(mode, input)); setError('');
    } catch (err) { setResults(null); setError(err.message); }
  };
  const field = (label, value, setter, placeholder = '') => <label className="solver-info-box" style={{ fontWeight: 700, fontSize: '0.8rem' }}>{label}<input className="pill-input" style={inputStyle} value={value} onChange={(event) => setter(event.target.value)} placeholder={placeholder} /></label>;

  return <OR2SolverPageShell
    title="STATISTICAL ANALYSIS SOLVER"
    hasResults={Boolean(results)}
    onClearResults={() => setResults(null)}
    onRandom={randomize}
    onReset={reset}
    onSolve={solve}
    errorMsg={error}
    toolbarLeft={<label style={{ fontSize: '0.82rem', fontWeight: 700 }}>ANALYSIS MODE <select className="pill-select" style={{ marginLeft: 8 }} value={mode} onChange={(event) => { setMode(event.target.value); setResults(null); setError(''); }}>{MODES.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>}
    resultsView={<StatisticalAnalysisResults results={results} onReset={() => setResults(null)} />}
  >
    <p style={{ color: 'var(--text-dim)' }}>Descriptive inference, probability models, hypothesis tests, regression, nonparametric methods, and goodness-of-fit tests.</p>
    {mode === 'DISTRIBUTION' ? <div className="solver-grid">
      <label className="solver-info-box" style={{ fontWeight: 700, fontSize: '0.8rem' }}>DISTRIBUTION<select className="pill-select" style={inputStyle} value={distribution} onChange={(event) => setDistribution(event.target.value)}><option value="normal">Normal</option><option value="binomial">Binomial</option><option value="poisson">Poisson</option><option value="exponential">Exponential</option></select></label>
      {field('VALUE (x)', x, setX)}{field('MEAN (μ)', mu, setMu)}{field('STANDARD DEVIATION (σ)', sd, setSd)}
    </div> : <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 14 }}>
      {field('OBSERVATIONS', data, setData, 'Comma or space separated values')}
      {mode === 'CORRELATION' && field('Y OBSERVATIONS', yData, setYData, 'Same number of values as X')}
      {(mode === 'HYPOTHESIS' || mode === 'NONPARAMETRIC') && field(mode === 'HYPOTHESIS' ? 'NULL HYPOTHESIS MEAN (μ₀)' : 'HYPOTHESIZED MEDIAN', mu, setMu)}
    </div>}
  </OR2SolverPageShell>;
}

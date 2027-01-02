import React from 'react';
import MathText from '../../common/MathText';
import OR2ResultsShell from '../or2/OR2ResultsShell';

export default function EngineeringEconomyResults({ results, onReset, sharePayload }) {
  if (!results) return null;

  return (
    <OR2ResultsShell
      title={results.title || 'ENGINEERING ECONOMY RESULTS'}
      onReset={onReset}
      sharePayload={sharePayload}
    >
      {/* KPI Metrics Grid */}
      {Array.isArray(results.metrics) && results.metrics.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
            gap: '10px',
          }}
        >
          {results.metrics.map((m) => (
            <div
              key={m.label}
              className="solver-info-box"
              style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '10px 12px' }}
            >
              <span style={{ fontSize: '0.68rem', color: 'var(--text-dim)', fontWeight: 700, letterSpacing: '0.08em' }}>
                {m.label}
              </span>
              <span style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--neon)' }}>
                <MathText text={String(m.value ?? 'N/A')} />
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Compound Interest Factors Table (TVM) */}
      {Array.isArray(results.factors) && results.factors.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="retro-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>FACTOR</th>
                <th>FORMULA</th>
                <th style={{ textAlign: 'right' }}>VALUE</th>
              </tr>
            </thead>
            <tbody>
              {results.factors.map((f) => (
                <tr key={f.symbol}>
                  <td style={{ fontWeight: 700 }}><MathText text={f.symbol} /></td>
                  <td><MathText text={f.formula} /></td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{f.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Schedule / Comparison Table (PROJECT, DEPRECIATION, BREAKEVEN) */}
      {results.table && Array.isArray(results.table.rows) && results.table.rows.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="retro-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                {results.table.columns.map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.table.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} style={{ fontFamily: cIdx > 0 ? 'var(--font-mono)' : 'inherit' }}>
                      <MathText text={String(cell)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Step-by-Step Derivations */}
      {Array.isArray(results.steps) && results.steps.length > 0 && (
        <div className="solver-info-box" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 14px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--neon)', letterSpacing: '0.1em' }}>
            STEP-BY-STEP DERIVATION
          </div>
          <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.84rem', lineHeight: 1.5 }}>
            {results.steps.map((step, idx) => (
              <li key={idx}><MathText text={step} /></li>
            ))}
          </ol>
        </div>
      )}
    </OR2ResultsShell>
  );
}

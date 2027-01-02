import React from 'react';
import OR2ResultsShell from '../or2/OR2ResultsShell';
import MathFormula from '../../common/MathFormula';

export default function ReliabilitySamplingResults({ results }) {
  if (!results) return null;

  return (
    <OR2ResultsShell
      title={results.title || 'RELIABILITY & ACCEPTANCE SAMPLING RESULTS'}
      summaryTitle="KEY RESULTS"
      summary={
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
            {results.summary}
          </div>
          {Array.isArray(results.metrics) && results.metrics.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '8px' }}>
              {results.metrics.map((m, idx) => (
                <div key={idx} className="solver-card-subtle" style={{ padding: '10px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', fontWeight: 700, letterSpacing: '0.08em' }}>
                    {m.label}
                  </div>
                  <div style={{ fontSize: '1.05rem', color: 'var(--neon)', fontWeight: 900, marginTop: '4px' }}>
                    {m.value}
                  </div>
                </div>
              ))}
            </div>
          )}
          {results.table && (
            <div style={{ overflowX: 'auto', marginTop: '4px' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--neon)', marginBottom: '6px' }}>
                {results.table.title}
              </div>
              <table className="exam-ref-table">
                <thead>
                  <tr>
                    {results.table.headers.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.table.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      }
      results={{ steps: results.steps || [] }}
      renderStep={(step, idx) => (
        <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--neon)', letterSpacing: '0.06em' }}>
            {step.title}
          </div>
          {step.formula && (
            <div className="solver-card-subtle" style={{ padding: '10px 14px', overflowX: 'auto' }}>
              <MathFormula text={step.formula} />
            </div>
          )}
          <div style={{ fontSize: '0.84rem', color: 'var(--text-main)', lineHeight: 1.55 }}>
            {step.detail}
          </div>
        </div>
      )}
    />
  );
}

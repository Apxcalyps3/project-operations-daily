import React, { useMemo } from 'react';
import MathText from '../../common/MathText';
import OR2ResultsShell from '../or2/OR2ResultsShell';
import { exportModelToJSON } from '../../../services/exportService';

const renderMetricsGrid = (metrics) => {
  if (!Array.isArray(metrics) || metrics.length === 0) return null;
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
        gap: '10px',
      }}
    >
      {metrics.map((m) => (
        <div
          key={m.label}
          className="solver-info-box"
          style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '10px 12px' }}
        >
          <span
            style={{
              fontSize: '0.68rem',
              color: 'var(--text-dim)',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            {m.label}
          </span>
          <span style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--neon)' }}>
            <MathText text={String(m.value ?? 'N/A')} />
          </span>
        </div>
      ))}
    </div>
  );
};

export default function EngineeringEconomyResults({ results, onReset, sharePayload }) {
  const structuredResults = useMemo(() => {
    if (!results) return null;

    const steps = [];
    const hasMetrics = Array.isArray(results.metrics) && results.metrics.length > 0;
    const hasFactors = Array.isArray(results.factors) && results.factors.length > 0;
    const hasTable =
      results.table && Array.isArray(results.table.rows) && results.table.rows.length > 0;
    const hasDerivation = Array.isArray(results.steps) && results.steps.length > 0;

    if (hasMetrics) {
      steps.push({
        type: 'SUMMARY',
        title: `${steps.length + 1}. SUMMARY & KEY METRICS`,
        description: results.title || 'ENGINEERING ECONOMY RESULTS',
        metrics: results.metrics,
      });
    }

    if (hasFactors) {
      steps.push({
        type: 'FACTORS',
        title: `${steps.length + 1}. COMPOUND INTEREST FACTORS`,
        description: 'Standard discrete/effective compounding equivalence factors.',
        factors: results.factors,
      });
    }

    if (hasTable) {
      steps.push({
        type: 'TABLE',
        title: `${steps.length + 1}. CASH FLOW / SCHEDULE TABLE`,
        description:
          results.mode === 'DEPRECIATION'
            ? 'Period-by-period depreciation and book value schedule.'
            : results.mode === 'PROJECT'
              ? 'Discounted cash flow and cumulative payback schedule.'
              : 'Alternative comparison and EUAC breakdown.',
        table: results.table,
      });
    }

    steps.push({
      type: 'DERIVATION',
      title: `${steps.length + 1}. STEP-BY-STEP DERIVATION & FINAL ANSWER`,
      description: results.title || 'Final computed results and equations.',
      derivation: hasDerivation ? results.steps : [],
      metrics: results.metrics || [],
    });

    return {
      ...results,
      steps,
    };
  }, [results]);

  if (!structuredResults) return null;

  return (
    <OR2ResultsShell
      results={structuredResults}
      onReset={onReset}
      onExportJSON={() => exportModelToJSON(results, 'engineering_economy')}
      sharePayload={sharePayload}
      preserveProseDecimals
      renderStep={(step) => {
        if (step.type === 'SUMMARY') {
          return renderMetricsGrid(step.metrics);
        }

        if (step.type === 'FACTORS') {
          return (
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
                  {step.factors.map((f) => (
                    <tr key={f.symbol}>
                      <td style={{ fontWeight: 700 }}>
                        <MathText text={f.symbol} />
                      </td>
                      <td>
                        <MathText text={f.formula} />
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                        {f.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (step.type === 'TABLE') {
          return (
            <div style={{ overflowX: 'auto' }}>
              <table className="retro-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    {step.table.columns.map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {step.table.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          style={{ fontFamily: cIdx > 0 ? 'var(--font-mono)' : 'inherit' }}
                        >
                          <MathText text={String(cell)} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Array.isArray(step.derivation) && step.derivation.length > 0 && (
              <div
                className="solver-info-box"
                style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 14px' }}
              >
                <div
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: 'var(--neon)',
                    letterSpacing: '0.1em',
                  }}
                >
                  STEP-BY-STEP DERIVATION
                </div>
                <ol
                  style={{
                    margin: 0,
                    paddingLeft: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: '0.84rem',
                    lineHeight: 1.5,
                  }}
                >
                  {step.derivation.map((line, idx) => (
                    <li key={idx}>
                      <MathText text={line} />
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {renderMetricsGrid(step.metrics)}
          </div>
        );
      }}
    />
  );
}

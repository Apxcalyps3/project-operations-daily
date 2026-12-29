import React from 'react';
import OR2ResultsShell from '../or2/OR2ResultsShell';
import MathText from '../../common/MathText';
import { FractionValue } from '../SimplexTableau';
import { RetroButton, RetroChip, RetroMetricCard } from '../../common/ui';
import { exportModelToJSON, exportCognitiveErgoToCSV } from '../../../services/exportService';

const CognitiveErgoResults = ({ results, onReset, onOpenVisual }) => {
  const canOpenVisual = results?.mode === 'FITTS' || results?.mode === 'HICK' || results?.mode === 'NASA_TLX';
  return (
    <OR2ResultsShell
      results={results}
      onReset={onReset}
      onExportJSON={() => exportModelToJSON(results, 'cognitive_ergonomics')}
      onExportCSV={() => exportCognitiveErgoToCSV(results, 'cognitive_ergonomics')}
      preserveProseDecimals
      renderStep={(step) => {
        if (step.type === 'GIVEN') {
          return (
            <div className="solver-table-wrapper">
              <table className="solver-table-full">
                <thead><tr><th>PARAMETER</th><th>VALUE</th></tr></thead>
                <tbody>
                  {(step.rows || []).map((row) => (
                    <tr key={row.param}>
                      <td style={{ fontWeight: 700 }}><MathText text={row.param} /></td>
                      <td><MathText text={String(row.value)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (step.type === 'COMPUTATION') {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  {Array.isArray(step.tableHeaders) ? (
                    <>
                      <thead><tr>{step.tableHeaders.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                      <tbody>
                        {(step.tableRows || []).map((row, i) => (
                          <tr key={i}>{row.map((cell, ci) => <td key={ci} style={ci === row.length - 1 ? { fontWeight: 800 } : undefined}><MathText text={String(cell)} /></td>)}</tr>
                        ))}
                      </tbody>
                    </>
                  ) : (
                    <>
                      <thead><tr><th>TERM</th><th>DESCRIPTION</th><th>FORMULA</th><th>VALUE</th></tr></thead>
                      <tbody>
                        {(step.rows || []).map((row) => (
                          <tr key={row.code}>
                            <td style={{ fontWeight: 800 }}><MathText text={row.code} /></td>
                            <td><MathText text={row.label} /></td>
                            <td><MathText text={row.formula} /></td>
                            <td style={{ fontWeight: 800 }}>
                              {typeof row.value === 'number' ? <FractionValue value={row.value} /> : <MathText text={String(row.value)} />}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </>
                  )}
                </table>
              </div>
              {Array.isArray(step.equations) && step.equations.length > 0 && (
                <div className="solver-info-box">
                  {step.equations.map((eq, idx) => <div key={idx} style={{ fontWeight: 700, fontSize: '0.88rem' }}><MathText text={eq} /></div>)}
                </div>
              )}
            </div>
          );
        }

        const tone = step.riskCode === 'HIGH' ? 'danger' : step.riskCode === 'ELEVATED' ? 'warning' : 'neutral';
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {(step.biasLabel || step.band) && <RetroChip as="span" tone={tone}>{step.biasLabel || step.band}</RetroChip>}
              {canOpenVisual && onOpenVisual && (
                <RetroButton variant="secondary" size="sm" onClick={onOpenVisual}>
                  {results.mode === 'NASA_TLX' ? 'OPEN NASA-TLX VISUAL →' : 'OPEN RESPONSE CURVE →'}
                </RetroButton>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
              {(step.metrics || []).map((m) => (
                <RetroMetricCard key={m.label} label={m.label} value={m.value} primary={Boolean(m.primary)} tone={m.tone || 'neutral'} />
              ))}
            </div>
          </div>
        );
      }}
    />
  );
};

export default CognitiveErgoResults;

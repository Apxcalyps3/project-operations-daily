import React from 'react';
import OR2ResultsShell from '../or2/OR2ResultsShell';
import MathText from '../../common/MathText';
import { RetroButton, RetroMetricCard } from '../../common/ui';
import { exportModelToJSON, exportTimeStudyToCSV } from '../../../services/exportService';

const TimeStudyResults = ({ results, onReset, onOpenVisual }) => {
  return (
    <OR2ResultsShell
      results={results}
      onReset={onReset}
      onExportJSON={() => exportModelToJSON(results, 'time_study')}
      onExportCSV={() => exportTimeStudyToCSV(results, 'time_study')}
      preserveProseDecimals
      renderStep={(step) => {
        if (step.type === 'GIVEN') {
          return (
            <div className="solver-table-wrapper">
              <table className="solver-table-full">
                <thead>
                  <tr>
                    <th>PARAMETER</th>
                    <th>VALUE</th>
                  </tr>
                </thead>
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
                  <thead>
                    <tr>
                      <th>TERM</th>
                      <th>DESCRIPTION</th>
                      <th>FORMULA</th>
                      <th>VALUE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(step.rows || []).map((row) => (
                      <tr key={row.code}>
                        <td style={{ fontWeight: 800 }}><MathText text={row.code} /></td>
                        <td><MathText text={row.label} /></td>
                        <td><MathText text={row.formula} /></td>
                        <td style={{ fontWeight: 800 }}><MathText text={String(row.value)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {Array.isArray(step.equations) && step.equations.length > 0 && (
                <div className="solver-info-box">
                  {step.equations.map((eq, idx) => (
                    <div key={idx} style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      <MathText text={eq} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        }

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {results.mode === 'LEARNING_CURVE' && onOpenVisual && (
              <div>
                <RetroButton variant="secondary" size="sm" onClick={onOpenVisual}>
                  OPEN LEARNING CURVE VISUAL →
                </RetroButton>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
              {(step.metrics || []).map((m) => (
                <RetroMetricCard
                  key={m.label}
                  label={m.label}
                  value={m.value}
                  primary={Boolean(m.primary)}
                  tone={m.tone || 'neutral'}
                />
              ))}
            </div>
          </div>
        );
      }}
    />
  );
};

export default TimeStudyResults;

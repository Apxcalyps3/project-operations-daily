import React from 'react';
import OR2ResultsShell from '../or2/OR2ResultsShell';
import MathText from '../../common/MathText';
import { RetroButton, RetroChip, RetroMetricCard } from '../../common/ui';
import { exportModelToJSON, exportBoshEnvToCSV } from '../../../services/exportService';

const BoshEnvResults = ({ results, onReset, onOpenVisual, sharePayload = null }) => {
  const canOpenVisual = results?.mode === 'NOISE' || results?.mode === 'WBGT';

  return (
    <OR2ResultsShell
      results={results}
      onReset={onReset}
      sharePayload={sharePayload}
      onExportJSON={() => exportModelToJSON(results, 'bosh_env_ergonomics')}
      onExportCSV={() => exportBoshEnvToCSV(results, 'bosh_env_ergonomics')}
      preserveProseDecimals
      renderStep={(step) => {
        if (step.type === 'GIVEN') {
          if (Array.isArray(step.tableHeaders) && Array.isArray(step.tableRows)) {
            return (
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead>
                    <tr>{step.tableHeaders.map((h) => <th key={h}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {step.tableRows.map((row, idx) => (
                      <tr key={idx}>
                        {row.map((cell, ci) => <td key={ci} style={ci === 1 ? { fontWeight: 700 } : undefined}><MathText text={String(cell)} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          return (
            <div className="solver-table-wrapper">
              <table className="solver-table-full">
                <thead>
                  <tr><th>PARAMETER</th><th>VALUE</th></tr>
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
                  {Array.isArray(step.tableHeaders) ? (
                    <>
                      <thead>
                        <tr>{step.tableHeaders.map((h) => <th key={h}>{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {(step.tableRows || []).map((row, idx) => (
                          <tr key={idx}>
                            {row.map((cell, ci) => <td key={ci} style={ci === row.length - 1 ? { fontWeight: 800 } : undefined}><MathText text={String(cell)} /></td>)}
                          </tr>
                        ))}
                      </tbody>
                    </>
                  ) : (
                    <>
                      <thead>
                        <tr><th>TERM</th><th>DESCRIPTION</th><th>FORMULA</th><th>VALUE</th></tr>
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
                    </>
                  )}
                </table>
              </div>
              {Array.isArray(step.equations) && step.equations.length > 0 && (
                <div className="solver-info-box">
                  {step.equations.map((eq, idx) => (
                    <div key={idx} style={{ fontWeight: 700, fontSize: '0.88rem' }}><MathText text={eq} /></div>
                  ))}
                </div>
              )}
            </div>
          );
        }

        const tone = step.riskCode === 'HIGH' ? 'danger' : step.riskCode === 'ELEVATED' ? 'warning' : 'success';
        const statusLabel = step.statusText || step.regimen;

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {statusLabel && <RetroChip as="span" tone={tone}>{statusLabel}</RetroChip>}
              {canOpenVisual && onOpenVisual && (
                <RetroButton variant="secondary" size="sm" onClick={onOpenVisual}>
                  OPEN IN VISUAL →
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

export default BoshEnvResults;

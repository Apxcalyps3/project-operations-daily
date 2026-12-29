import React from 'react';
import OR2ResultsShell from '../or2/OR2ResultsShell';
import MathText from '../../common/MathText';
import { FractionValue } from '../SimplexTableau';
import { RetroButton, RetroChip, RetroMetricCard } from '../../common/ui';
import { exportModelToJSON, exportMotionStudyToCSV } from '../../../services/exportService';

const MotionStudyResults = ({ results, onReset, onOpenVisual }) => {
  return (
    <OR2ResultsShell
      results={results}
      onReset={onReset}
      onExportJSON={() => exportModelToJSON(results, 'motion_study')}
      onExportCSV={() => exportMotionStudyToCSV(results, 'motion_study')}
      preserveProseDecimals
      renderStep={(step) => {
        if (step.type === 'GIVEN') {
          if (results.mode === 'PMTS') {
            return (
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead><tr><th>#</th><th>CODE</th><th>DESCRIPTION</th><th>{step.system === 'MOST' ? 'INDEX' : 'TMU'}</th><th>TMU</th></tr></thead>
                  <tbody>
                    {(step.elements || []).map((el) => (
                      <tr key={el.idx}>
                        <td>{el.idx}</td><td style={{ fontWeight: 800 }}>{el.code}</td><td>{el.description}</td>
                        <td><FractionValue value={el.rawValue} /></td><td style={{ fontWeight: 800 }}><FractionValue value={el.tmu} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          if (results.mode === 'MAN_MACHINE') {
            return (
              <div className="solver-table-wrapper">
                <table className="solver-table-full">
                  <thead><tr><th>PARAMETER</th><th>VALUE</th></tr></thead>
                  <tbody>
                    {(step.rows || []).map((row) => (
                      <tr key={row.param}><td style={{ fontWeight: 700 }}><MathText text={row.param} /></td><td><MathText text={String(row.value)} /></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          return (
            <div className="solver-table-wrapper">
              <table className="solver-table-full">
                <thead><tr><th>STEP</th><th>LEFT HAND</th><th>L TIME</th><th>L TYPE</th><th>RIGHT HAND</th><th>R TIME</th><th>R TYPE</th><th>CTRL</th></tr></thead>
                <tbody>
                  {(step.elements || []).map((el) => (
                    <tr key={el.idx}>
                      <td>{el.idx}</td><td>{el.leftDesc}</td><td><FractionValue value={el.leftTime} /></td>
                      <td><RetroChip as="span" tone={el.leftType === 'IDLE' ? 'warning' : 'success'}>{el.leftType}</RetroChip></td>
                      <td>{el.rightDesc}</td><td><FractionValue value={el.rightTime} /></td>
                      <td><RetroChip as="span" tone={el.rightType === 'IDLE' ? 'warning' : 'success'}>{el.rightType}</RetroChip></td>
                      <td style={{ fontWeight: 800 }}><FractionValue value={el.stepDur} /></td>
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
                  {step.equations.map((eq, idx) => <div key={idx} style={{ fontWeight: 700, fontSize: '0.88rem' }}><MathText text={eq} /></div>)}
                </div>
              )}
            </div>
          );
        }

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {results.mode === 'TWO_HAND' && onOpenVisual && (
              <div><RetroButton variant="secondary" size="sm" onClick={onOpenVisual}>OPEN TWO-HAND CHART →</RetroButton></div>
            )}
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

export default MotionStudyResults;

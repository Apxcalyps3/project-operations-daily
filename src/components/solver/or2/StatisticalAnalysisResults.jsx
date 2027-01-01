import React from 'react';
import OR2ResultsShell from './OR2ResultsShell';
import RetroMetricCard from '../../common/ui/RetroMetricCard';
import MathText from '../../common/MathText';
import { exportModelToJSON } from '../../../services/exportService';

function renderKeyValueTable(rows = []) {
  return (
    <div className="solver-table-wrapper">
      <table className="solver-table-full">
        <thead>
          <tr>
            <th>METRIC</th>
            <th>VALUE</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value], idx) => (
            <tr key={`${label}-${idx}`}>
              <td><MathText text={label} /></td>
              <td style={{ fontWeight: 700, fontFamily: 'monospace' }}><MathText text={String(value)} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderCustomTable(table) {
  if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return null;
  return (
    <div className="solver-table-wrapper">
      <table className="solver-table-full">
        <thead>
          <tr>
            {table.headers.map((h, i) => (
              <th key={`${h}-${i}`}><MathText text={h} /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => (
                <td key={cIdx} style={{ fontFamily: cIdx === 0 ? 'inherit' : 'monospace' }}>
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

export default function StatisticalAnalysisResults({ results, onReset, sharePayload = null }) {
  if (!results) return null;

  const metricCards = Array.isArray(results.metrics) ? results.metrics : [];

  const handleExportCSV = () => {
    const lines = ['Section,Metric,Value'];
    (results.steps || []).forEach((s) => {
      if (Array.isArray(s.rows)) {
        s.rows.forEach(([k, v]) => {
          lines.push(`"${s.title}","${String(k).replace(/"/g, '""')}","${String(v).replace(/"/g, '""')}"`);
        });
      }
      if (s.table?.rows) {
        lines.push(`"${s.table.title}","${s.table.headers.join(' | ')}",""`);
        s.table.rows.forEach((r) => {
          lines.push(`"${s.table.title}","${String(r[0]).replace(/"/g, '""')}","${r.slice(1).join(' | ').replace(/"/g, '""')}"`);
        });
      }
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statistical_analysis_${String(results.mode || 'result').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <OR2ResultsShell
      results={results}
      onReset={onReset}
      onExportJSON={() => exportModelToJSON(results, `stat_${String(results.mode || 'result').toLowerCase()}`)}
      onExportCSV={handleExportCSV}
      preserveProseDecimals
      sharePayload={sharePayload}
      renderStep={(step, _idx, isFinal) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {isFinal && metricCards.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '12px',
              }}
            >
              {metricCards.map((m, i) => (
                <RetroMetricCard
                  key={`${m.label}-${i}`}
                  label={m.label}
                  value={m.value}
                  primary={Boolean(m.primary)}
                  tone={m.tone || 'neutral'}
                />
              ))}
            </div>
          )}

          {step.type === 'CUSTOM_TABLE'
            ? renderCustomTable(step.table)
            : Array.isArray(step.rows) && step.rows.length > 0
              ? renderKeyValueTable(step.rows)
              : null}

          {isFinal && results.conclusion && (
            <div className="solver-info-box" style={{ fontWeight: 700 }}>
              <strong>INTERPRETATION:</strong> <MathText text={results.conclusion} />
            </div>
          )}
        </div>
      )}
    />
  );
}

import React from 'react';

export default function StatisticalAnalysisResults({ results, onReset }) {
  if (!results) return null;
  return <section className="retro-window" style={{ marginTop: 20 }}>
    <header className="retro-window-header"><strong>STATISTICAL ANALYSIS RESULTS</strong><button type="button" onClick={onReset}>RESET</button></header>
    <div className="retro-window-body">
      <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>{Object.entries(results).map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`).join('\n')}</pre>
    </div>
  </section>;
}

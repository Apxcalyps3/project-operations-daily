import React, { useState, useMemo } from 'react';
import VisualEditorLayout from '../VisualEditorLayout';
import DiagramCanvas from '../DiagramCanvas';
import { RetroSelect } from '../../common/ui';
import { solveNioshLifting } from '../../../services/ergo/physicalErgoEngine';

const DEFAULT_CFG = {
  units: 'METRIC',
  loadWeight: 18,
  horizontalH: 35,
  verticalV: 70,
  travelD: 40,
  asymmetryA: 30,
  frequencyF: 2,
  durationCategory: 'MODERATE',
  coupling: 'FAIR',
};

const NioshLiftingVisual = () => {
  const [cfg, setCfg] = useState(DEFAULT_CFG);
  const [importError, setImportError] = useState('');

  const res = useMemo(() => solveNioshLifting(cfg), [cfg]);

  const handleImportConfig = (imported) => {
    setImportError('');
    const c = imported?.kind === 'VISUAL_CONFIG' ? imported.config : imported?.payload;
    if (!c || typeof c !== 'object') {
      setImportError('Invalid NIOSH visual config.');
      return;
    }
    setCfg((prev) => ({
      ...prev,
      units: c.units || prev.units,
      loadWeight: Number(c.loadWeight ?? prev.loadWeight),
      horizontalH: Number(c.horizontalH ?? prev.horizontalH),
      verticalV: Number(c.verticalV ?? prev.verticalV),
      travelD: Number(c.travelD ?? prev.travelD),
      asymmetryA: Number(c.asymmetryA ?? prev.asymmetryA),
      frequencyF: Number(c.frequencyF ?? prev.frequencyF),
      durationCategory: c.durationCategory || prev.durationCategory,
      coupling: c.coupling || prev.coupling,
    }));
  };

  const renderSvg = () => {
    const W = 820;
    const H = 430;
    if (res?.error) {
      return (
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
          <text x={W / 2} y={H / 2} textAnchor="middle" fill="#ef4444" fontSize="18" fontWeight="700">
            {res.error}
          </text>
        </svg>
      );
    }
    const entries = Object.entries(res.multipliers);
    const barW = 72;
    const gap = 28;
    const baseY = 276;
    const chartH = 186;
    const startX = 68;
    const liVal = res.li ?? 4;
    const gaugeColor = res.riskCode === 'HIGH' ? '#ef4444' : res.riskCode === 'ELEVATED' ? '#f59e0b' : 'var(--viz-optimal)';
    const liPct = Math.min(1, liVal / 4);

    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <text x={startX} y={38} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
          NIOSH Lifting Multipliers (0.00 – 1.00) &amp; Lifting Index Gauge
        </text>
        <text x={startX} y={60} fill="var(--text-dim)" fontSize="13">
          RWL = {res.rwl} {res.massUnit} · Load = {res.loadWeight} {res.massUnit} · LI = {res.li ?? '∞'} ({res.riskCode})
        </text>

        {/* Reference 1.0 line */}
        <line x1={startX - 10} y1={baseY - chartH} x2={startX + entries.length * (barW + gap)} y2={baseY - chartH} stroke="var(--viz-grid-major)" strokeDasharray="6 4" />
        <line x1={startX - 10} y1={baseY} x2={startX + entries.length * (barW + gap)} y2={baseY} stroke="var(--viz-axis)" strokeWidth="2" />

        {entries.map(([key, val], idx) => {
          const x = startX + idx * (barW + gap);
          const h = Math.max(2, Math.min(1, val) * chartH);
          const color = val < 0.6 ? 'var(--viz-critical)' : val < 0.85 ? 'var(--viz-warning)' : 'var(--viz-series-1)';
          return (
            <g key={key}>
              <rect x={x} y={baseY - h} width={barW} height={h} rx="6" fill={color} fillOpacity="0.72" stroke={color} strokeWidth="2" />
              <text x={x + barW / 2} y={baseY - h - 8} textAnchor="middle" fill="var(--viz-axis)" fontSize="14" fontWeight="800">
                {val.toFixed(3)}
              </text>
              <text x={x + barW / 2} y={baseY + 22} textAnchor="middle" fill="var(--viz-axis)" fontSize="14" fontWeight="800">
                {key}
              </text>
            </g>
          );
        })}

        {/* LI Risk Gauge */}
        <g transform={`translate(${startX}, 356)`}>
          <text x={0} y={-8} fill="var(--viz-axis)" fontSize="13" fontWeight="800">
            LIFTING INDEX RISK GAUGE (0 → 4.0+)
          </text>
          <rect x={0} y={0} width={660} height={22} rx="11" fill="var(--viz-surface)" stroke="var(--viz-grid-major)" />
          <rect x={0} y={0} width={165} height={22} rx="11" fill="rgba(74,222,128,0.28)" />
          <rect x={165} y={0} width={330} height={22} fill="rgba(245,158,11,0.28)" />
          <rect x={495} y={0} width={165} height={22} rx="11" fill="rgba(239,68,68,0.32)" />
          <circle cx={liPct * 660} cy={11} r={12} fill={gaugeColor} stroke="var(--viz-bg)" strokeWidth="3" />
          <text x={82} y={40} textAnchor="middle" fill="var(--viz-series-1)" fontSize="11" fontWeight="700">SAFE (≤ 1.0)</text>
          <text x={330} y={40} textAnchor="middle" fill="var(--viz-warning)" fontSize="11" fontWeight="700">ELEVATED (1.0 – 3.0)</text>
          <text x={577} y={40} textAnchor="middle" fill="var(--viz-critical)" fontSize="11" fontWeight="700">HIGH RISK (&gt; 3.0)</text>
        </g>
      </svg>
    );
  };

  const inpStyle = { width: '100%' };
  return (
    <VisualEditorLayout
      controlsTitle="NIOSH PARAMETERS"
      errorMsg={importError}
      onReset={() => setCfg(DEFAULT_CFG)}
      controlsContent={
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
          <label>Load ({cfg.units === 'US' ? 'lb' : 'kg'})<input type="number" className="pill-input" style={inpStyle} value={cfg.loadWeight} onChange={(e) => setCfg({ ...cfg, loadWeight: Number(e.target.value) })} /></label>
          <label>Horizontal H ({cfg.units === 'US' ? 'in' : 'cm'})<input type="number" className="pill-input" style={inpStyle} value={cfg.horizontalH} onChange={(e) => setCfg({ ...cfg, horizontalH: Number(e.target.value) })} /></label>
          <label>Vertical V ({cfg.units === 'US' ? 'in' : 'cm'})<input type="number" className="pill-input" style={inpStyle} value={cfg.verticalV} onChange={(e) => setCfg({ ...cfg, verticalV: Number(e.target.value) })} /></label>
          <label>Travel D ({cfg.units === 'US' ? 'in' : 'cm'})<input type="number" className="pill-input" style={inpStyle} value={cfg.travelD} onChange={(e) => setCfg({ ...cfg, travelD: Number(e.target.value) })} /></label>
          <label>Asymmetry A (°)<input type="number" min="0" max="135" className="pill-input" style={inpStyle} value={cfg.asymmetryA} onChange={(e) => setCfg({ ...cfg, asymmetryA: Number(e.target.value) })} /></label>
          <label>Frequency F (/min)<input type="number" step="0.5" min="0" className="pill-input" style={inpStyle} value={cfg.frequencyF} onChange={(e) => setCfg({ ...cfg, frequencyF: Number(e.target.value) })} /></label>
          <label>Duration
            <RetroSelect style={inpStyle} value={cfg.durationCategory} onChange={(e) => setCfg({ ...cfg, durationCategory: e.target.value })}>
              <option value="SHORT">Short (≤ 1h)</option>
              <option value="MODERATE">Moderate (1–2h)</option>
              <option value="LONG">Long (2–8h)</option>
            </RetroSelect>
          </label>
          <label>Coupling
            <RetroSelect style={inpStyle} value={cfg.coupling} onChange={(e) => setCfg({ ...cfg, coupling: e.target.value })}>
              <option value="GOOD">Good</option>
              <option value="FAIR">Fair</option>
              <option value="POOR">Poor</option>
            </RetroSelect>
          </label>
        </div>
      }
      canvasContent={
        <DiagramCanvas
          moduleId="niosh-lifting"
          title="NIOSH LIFTING RISK & MULTIPLIER BREAKDOWN"
          exportPrefix="niosh_lifting"
          viewBoxWidth={820}
          viewBoxHeight={430}
          configData={cfg}
          metrics={
            res?.error
              ? []
              : [
                  { label: 'RWL', value: `${res.rwl} ${res.massUnit}` },
                  { label: 'LI', value: `${res.li ?? '∞'}` },
                  { label: 'RISK', value: res.riskCode },
                ]
          }
          onImportConfig={handleImportConfig}
          onImportError={setImportError}
        >
          {renderSvg()}
        </DiagramCanvas>
      }
    />
  );
};

export default NioshLiftingVisual;

import React, { useState, useMemo } from 'react';
import VisualEditorLayout from '../VisualEditorLayout';
import DiagramCanvas from '../DiagramCanvas';
import { RetroChip, RetroField, RetroInput, RetroSelect } from '../../common/ui';
import { solveNoiseExposure, solveHeatStressWBGT } from '../../../services/ergo/boshEnvEngine';

const DEFAULT_INTERVALS = [
  { label: 'Press Line', splDb: 92, hours: 3 },
  { label: 'Assembly', splDb: 86, hours: 3 },
  { label: 'Packing', splDb: 82, hours: 2 },
];

const BoshEnvVisual = () => {
  const [mode, setMode] = useState('NOISE');
  const [exchangeRateDb, setExchangeRateDb] = useState(5);
  const [criterionDb, setCriterionDb] = useState(90);
  const [intervals, setIntervals] = useState(DEFAULT_INTERVALS);
  const [setting, setSetting] = useState('INDOOR');
  const [tnwC, setTnwC] = useState(26);
  const [tgC, setTgC] = useState(32);
  const [taC, setTaC] = useState(30);
  const [metabolicClass, setMetabolicClass] = useState('MODERATE');
  const [importError, setImportError] = useState('');

  const noiseRes = useMemo(() => solveNoiseExposure({ exchangeRateDb, criterionDb, intervals }), [exchangeRateDb, criterionDb, intervals]);
  const wbgtRes = useMemo(() => solveHeatStressWBGT({ setting, tnwC, tgC, taC, metabolicClass }), [setting, tnwC, tgC, taC, metabolicClass]);

  const cfg = mode === 'WBGT'
    ? { mode: 'WBGT', setting, tnwC, tgC, taC, metabolicClass }
    : { mode: 'NOISE', exchangeRateDb, criterionDb, intervals };

  const handleImportConfig = (imported) => {
    setImportError('');
    const c = imported?.kind === 'VISUAL_CONFIG' ? imported.config : imported?.payload;
    if (!c || typeof c !== 'object') {
      setImportError('Invalid BOSH / ISO visual config.');
      return;
    }
    if (c.mode === 'WBGT') {
      setMode('WBGT');
      if (c.setting) setSetting(c.setting);
      if (c.tnwC !== undefined) setTnwC(Number(c.tnwC));
      if (c.tgC !== undefined) setTgC(Number(c.tgC));
      if (c.taC !== undefined) setTaC(Number(c.taC));
      if (c.metabolicClass) setMetabolicClass(c.metabolicClass);
    } else {
      setMode('NOISE');
      if (c.exchangeRateDb !== undefined) setExchangeRateDb(Number(c.exchangeRateDb));
      if (c.criterionDb !== undefined) setCriterionDb(Number(c.criterionDb));
      if (Array.isArray(c.intervals)) setIntervals(c.intervals.map((it) => ({ ...it, splDb: Number(it.splDb), hours: Number(it.hours) })));
    }
  };

  const renderSvg = () => {
    const W = 820;
    const H = 430;
    const startX = 70;

    if (mode === 'WBGT') {
      const lim = wbgtRes.limits;
      const minT = 20;
      const maxT = 36;
      const sx = (t) => ((Math.max(minT, Math.min(maxT, t)) - minT) / (maxT - minT)) * 660;
      const gColor = wbgtRes.riskCode === 'HIGH' ? 'var(--viz-critical)' : wbgtRes.riskCode === 'ELEVATED' ? 'var(--viz-warning)' : 'var(--viz-series-1)';

      return (
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
          <text x={startX} y={40} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
            ISO 7243 Heat Stress — WBGT Gauge ({setting})
          </text>
          <text x={startX} y={62} fill="var(--text-dim)" fontSize="13">
            WBGT = {wbgtRes.wbgt} °C · Class: {metabolicClass} · {wbgtRes.regimen}
          </text>

          <g transform={`translate(${startX}, 150)`}>
            <rect x={0} y={0} width={660} height={44} rx="10" fill="var(--viz-surface)" stroke="var(--viz-grid-major)" />
            <rect x={0} y={0} width={sx(lim.cont)} height={44} rx="10" fill="rgba(74,222,128,0.34)" />
            <rect x={sx(lim.cont)} y={0} width={Math.max(2, sx(lim.r75) - sx(lim.cont))} height={44} fill="rgba(251,191,36,0.34)" />
            <rect x={sx(lim.r75)} y={0} width={Math.max(2, sx(lim.r50) - sx(lim.r75))} height={44} fill="rgba(245,158,11,0.45)" />
            <rect x={sx(lim.r50)} y={0} width={Math.max(2, sx(lim.r25) - sx(lim.r50))} height={44} fill="rgba(239,68,68,0.38)" />
            <rect x={sx(lim.r25)} y={0} width={Math.max(2, 660 - sx(lim.r25))} height={44} rx="10" fill="rgba(185,28,28,0.52)" />
            <circle cx={sx(wbgtRes.wbgt)} cy={22} r={16} fill={gColor} stroke="var(--viz-bg)" strokeWidth="3.5" />
            <text x={sx(wbgtRes.wbgt)} y={-16} textAnchor="middle" fill={gColor} fontSize="15" fontWeight="900">{wbgtRes.wbgt} °C</text>

            <text x={sx(lim.cont) / 2} y={70} textAnchor="middle" fill="var(--viz-series-1)" fontSize="11" fontWeight="700">100% (≤{lim.cont}°)</text>
            <text x={sx(lim.r75)} y={88} textAnchor="middle" fill="var(--viz-warning)" fontSize="11" fontWeight="700">75/25 ({lim.r75}°)</text>
            <text x={sx(lim.r50)} y={70} textAnchor="middle" fill="var(--viz-warning)" fontSize="11" fontWeight="700">50/50 ({lim.r50}°)</text>
            <text x={sx(lim.r25)} y={88} textAnchor="middle" fill="var(--viz-critical)" fontSize="11" fontWeight="700">25/75 ({lim.r25}°)</text>
            <text x={630} y={70} textAnchor="end" fill="var(--viz-critical)" fontSize="11" fontWeight="700">STOP WORK</text>
          </g>

          <text x={startX} y={320} fill="var(--viz-axis)" fontSize="14" fontWeight="800">
            RECOMMENDED REGIMEN: {wbgtRes.regimen}
          </text>
          <text x={startX} y={346} fill="var(--text-dim)" fontSize="12">
            Formula: {setting === 'OUTDOOR' ? 'WBGT = 0.7 Tnw + 0.2 Tg + 0.1 Ta' : 'WBGT = 0.7 Tnw + 0.3 Tg'}
          </text>
        </svg>
      );
    }

    const baseY = 278;
    const chartH = 186;
    const plotW = 660;
    const minDb = 70;
    const maxDb = 110;
    const sy = (db) => baseY - ((Math.max(minDb, Math.min(maxDb, db)) - minDb) / (maxDb - minDb)) * chartH;
    const totalHrs = Math.max(1, noiseRes.intervals.reduce((acc, e) => acc + e.hours, 0));
    let curX = startX;

    return (
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <text x={startX} y={36} fill="var(--viz-axis)" fontSize="18" fontWeight="800">
          Noise Exposure Timeline (dBA) &amp; 8-hr Dose Gauge
        </text>
        <text x={startX} y={56} fill="var(--text-dim)" fontSize="13">
          8-hr TWA = {noiseRes.twaDb} dBA · Total Dose = {noiseRes.dosePct}% · ER = {exchangeRateDb} dB
        </text>

        <line x1={startX} y1={baseY} x2={startX + plotW} y2={baseY} stroke="var(--viz-axis)" strokeWidth="2" />
        <line x1={startX} y1={sy(85)} x2={startX + plotW} y2={sy(85)} stroke="var(--viz-warning)" strokeDasharray="6 4" strokeWidth="1.8" />
        <text x={startX + plotW + 6} y={sy(85) + 4} fill="var(--viz-warning)" fontSize="11" fontWeight="700">85 AL</text>
        <line x1={startX} y1={sy(90)} x2={startX + plotW} y2={sy(90)} stroke="var(--viz-critical)" strokeDasharray="6 4" strokeWidth="1.8" />
        <text x={startX + plotW + 6} y={sy(90) + 4} fill="var(--viz-critical)" fontSize="11" fontWeight="700">90 PEL</text>

        {noiseRes.intervals.map((it) => {
          const w = Math.max(30, (it.hours / totalHrs) * plotW);
          const y = sy(it.splDb);
          const col = it.splDb >= 90 ? 'var(--viz-critical)' : it.splDb >= 85 ? 'var(--viz-warning)' : 'var(--viz-series-1)';
          const x = curX;
          curX += w;
          return (
            <g key={it.idx}>
              <rect x={x + 2} y={y} width={Math.max(4, w - 4)} height={baseY - y} rx="4" fill={col} fillOpacity="0.68" stroke={col} strokeWidth="2" />
              <text x={x + w / 2} y={y - 7} textAnchor="middle" fill="var(--viz-axis)" stroke="var(--viz-bg)" strokeWidth="4" paintOrder="stroke" fontSize="12" fontWeight="800">{it.splDb} dB</text>
              <text x={x + w / 2} y={baseY + 18} textAnchor="middle" fill="var(--viz-axis)" fontSize="11" fontWeight="700">{it.label}</text>
              <text x={x + w / 2} y={baseY + 34} textAnchor="middle" fill="var(--text-dim)" fontSize="10">{it.hours}h · {it.partialDosePct}%</text>
            </g>
          );
        })}

        <g transform={`translate(${startX}, 356)`}>
          <text x={0} y={-8} fill="var(--viz-axis)" fontSize="12" fontWeight="800">8-HR NOISE DOSE GAUGE (0 → 150%+)</text>
          <rect x={0} y={0} width={660} height={22} rx="11" fill="var(--viz-surface)" stroke="var(--viz-grid-major)" />
          <rect x={0} y={0} width={220} height={22} rx="11" fill="rgba(74,222,128,0.28)" />
          <rect x={220} y={0} width={220} height={22} fill="rgba(245,158,11,0.28)" />
          <rect x={440} y={0} width={220} height={22} rx="11" fill="rgba(239,68,68,0.34)" />
          <circle cx={Math.min(1, noiseRes.dosePct / 150) * 660} cy={11} r={12} fill={noiseRes.riskCode === 'HIGH' ? 'var(--viz-critical)' : noiseRes.riskCode === 'ELEVATED' ? 'var(--viz-warning)' : 'var(--viz-series-1)'} stroke="var(--viz-bg)" strokeWidth="3" />
          <text x={110} y={40} textAnchor="middle" fill="var(--viz-series-1)" fontSize="11" fontWeight="700">SAFE (&lt;50%)</text>
          <text x={330} y={40} textAnchor="middle" fill="var(--viz-warning)" fontSize="11" fontWeight="700">ACTION (50–99%)</text>
          <text x={550} y={40} textAnchor="middle" fill="var(--viz-critical)" fontSize="11" fontWeight="700">EXCEEDS (≥100%)</text>
        </g>
      </svg>
    );
  };

  return (
    <VisualEditorLayout
      controlsTitle={mode === 'WBGT' ? 'WBGT HEAT PARAMS' : 'NOISE DOSE PARAMS'}
      errorMsg={importError}
      controlsContent={
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.82rem' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <RetroChip active={mode === 'NOISE'} onClick={() => setMode('NOISE')}>NOISE</RetroChip>
            <RetroChip active={mode === 'WBGT'} onClick={() => setMode('WBGT')}>WBGT</RetroChip>
          </div>
          {mode === 'NOISE' ? (
            <>
              <RetroField label="EXCHANGE RATE">
                <RetroSelect value={exchangeRateDb} onChange={(e) => setExchangeRateDb(Number(e.target.value))}>
                  <option value={5}>5 dB (OSHA / OSHS)</option>
                  <option value={3}>3 dB (ISO / NIOSH)</option>
                </RetroSelect>
              </RetroField>
              <RetroField label="CRITERION (dBA)">
                <RetroSelect value={criterionDb} onChange={(e) => setCriterionDb(Number(e.target.value))}>
                  <option value={90}>90 dBA</option>
                  <option value={85}>85 dBA</option>
                </RetroSelect>
              </RetroField>
              {intervals.map((it, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '6px' }}>
                  <RetroInput type="number" value={it.splDb} onChange={(e) => setIntervals((p) => p.map((x, i) => (i === idx ? { ...x, splDb: Number(e.target.value) } : x)))} />
                  <RetroInput type="number" step="0.5" value={it.hours} onChange={(e) => setIntervals((p) => p.map((x, i) => (i === idx ? { ...x, hours: Number(e.target.value) } : x)))} style={{ width: '70px' }} />
                </div>
              ))}
            </>
          ) : (
            <>
              <RetroField label="SETTING">
                <RetroSelect value={setting} onChange={(e) => setSetting(e.target.value)}>
                  <option value="INDOOR">Indoor</option>
                  <option value="OUTDOOR">Outdoor</option>
                </RetroSelect>
              </RetroField>
              <RetroField label="WET-BULB Tnw (°C)"><RetroInput type="number" step="0.5" value={tnwC} onChange={(e) => setTnwC(Number(e.target.value))} /></RetroField>
              <RetroField label="GLOBE Tg (°C)"><RetroInput type="number" step="0.5" value={tgC} onChange={(e) => setTgC(Number(e.target.value))} /></RetroField>
              {setting === 'OUTDOOR' && <RetroField label="AIR Ta (°C)"><RetroInput type="number" step="0.5" value={taC} onChange={(e) => setTaC(Number(e.target.value))} /></RetroField>}
              <RetroField label="METABOLIC CLASS">
                <RetroSelect value={metabolicClass} onChange={(e) => setMetabolicClass(e.target.value)}>
                  <option value="LIGHT">Light</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="HEAVY">Heavy</option>
                  <option value="VERY_HEAVY">Very Heavy</option>
                </RetroSelect>
              </RetroField>
            </>
          )}
        </div>
      }
      canvasContent={
        <DiagramCanvas
          moduleId="bosh-env"
          title={mode === 'WBGT' ? 'ISO 7243 WBGT HEAT STRESS' : 'NOISE DOSE & 8-HR TWA'}
          exportPrefix="bosh_env_visual"
          viewBoxWidth={820}
          viewBoxHeight={430}
          configData={cfg}
          metrics={
            mode === 'WBGT'
              ? [{ label: 'WBGT', value: `${wbgtRes.wbgt} °C` }, { label: 'RISK', value: wbgtRes.riskCode }]
              : [{ label: 'TWA', value: `${noiseRes.twaDb} dBA` }, { label: 'DOSE', value: `${noiseRes.dosePct}%` }]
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

export default BoshEnvVisual;

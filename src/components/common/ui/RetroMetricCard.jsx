import React from 'react';
import MathText from '../MathText';

/**
 * RetroMetricCard
 * Unified KPI display card with opaque backdrop and #333333 resting border.
 * Reserve primary={true} (--neon border/value) for a single headline metric only.
 * Pass onClick to render as an accessible interactive navigation button.
 */
const RetroMetricCard = ({
  label,
  value,
  subtext = null,
  primary = false,
  tone = 'neutral',
  className = '',
  style,
  onClick = null,
}) => {
  const toneClass =
    tone === 'warning'
      ? 'retro-metric-card--warning'
      : tone === 'danger'
        ? 'retro-metric-card--danger'
        : tone === 'success'
          ? 'retro-metric-card--success'
          : primary
            ? 'retro-metric-card--primary'
            : '';

  const isInteractive = typeof onClick === 'function';
  const classes = [
    'retro-metric-card',
    toneClass,
    isInteractive ? 'retro-metric-card--interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const labelNode = typeof label === 'string' ? <MathText text={label} /> : label;

  const inner = (
    <>
      {label && (
        isInteractive ? (
          <span className="retro-metric-label-row">
            <span className="retro-metric-label">{labelNode}</span>
            <span className="retro-metric-arrow" aria-hidden="true">→</span>
          </span>
        ) : (
          <span className="retro-metric-label">{labelNode}</span>
        )
      )}
      <span className="retro-metric-value">{value}</span>
      {subtext && <span className="retro-metric-subtext">{subtext}</span>}
    </>
  );

  if (isInteractive) {
    return (
      <button type="button" onClick={onClick} className={classes} style={style}>
        {inner}
      </button>
    );
  }

  return (
    <div className={classes} style={style}>
      {inner}
    </div>
  );
};

export default RetroMetricCard;

import React from 'react';

/**
 * RetroChip
 * Unified filter tab, topic pill, and status badge primitive.
 * Opaque backdrop over the perspective grid; #333333 idle border -> --neon active/hover.
 */
const RetroChip = ({
  active = false,
  as = 'button',
  tone = 'neutral',
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  const toneClass =
    tone === 'success'
      ? 'retro-chip--success'
      : tone === 'warning'
        ? 'retro-chip--warning'
        : tone === 'danger'
          ? 'retro-chip--danger'
          : '';

  const classes = [
    'retro-chip',
    active ? 'is-active' : '',
    toneClass,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (as === 'span') {
    return (
      <span className={classes} {...rest}>
        {children}
      </span>
    );
  }

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
};

export default RetroChip;

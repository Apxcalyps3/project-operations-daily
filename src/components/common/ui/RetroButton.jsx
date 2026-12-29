import React from 'react';

/**
 * RetroButton
 * Unified button primitive (replaces ad-hoc .retro-btn / .pill-btn / .pill-button styling).
 * Resting border uses neutral --border-panel (#333333 in dark theme), lighting up to --neon on hover/focus/active.
 */
const RetroButton = ({
  variant = 'secondary',
  size = 'md',
  active = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  const classes = [
    'retro-btn',
    variant === 'primary' ? 'retro-btn--primary' : '',
    variant === 'danger' ? 'retro-btn--danger' : '',
    variant === 'active' || active ? 'is-active' : '',
    size === 'sm' ? 'retro-btn--sm' : '',
    size === 'lg' ? 'retro-btn--lg' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
};

export default RetroButton;

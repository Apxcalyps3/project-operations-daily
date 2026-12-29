import React from 'react';

/**
 * RetroWindow
 * Canonical Canva-aligned window chrome (3 dots + uppercase title + optional rightSlot).
 * Supports auto-height content mode (default, zero empty voids), fixed hub mode, compact, and dialog.
 */
const RetroWindow = ({
  title,
  rightSlot = null,
  autoHeight = true,
  compact = false,
  dialog = false,
  className = '',
  bodyClassName = '',
  style,
  bodyStyle,
  children,
}) => {
  const baseClass = dialog
    ? 'retro-window-dialog'
    : compact
      ? 'retro-window-compact'
      : 'retro-window';

  const classes = [
    baseClass,
    !dialog && !compact && autoHeight ? 'retro-window--auto' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} style={style}>
      {(title || rightSlot) && (
        <div className="retro-window-header">
          {title && <div className="window-title">{title}</div>}
          {rightSlot && <div className="retro-window-header-right">{rightSlot}</div>}
        </div>
      )}
      <div className={`retro-window-body ${bodyClassName}`.trim()} style={bodyStyle}>
        {children}
      </div>
    </div>
  );
};

export default RetroWindow;

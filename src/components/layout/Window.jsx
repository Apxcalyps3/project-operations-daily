import React from 'react';

/**
 * Window component that displays:
 * 1. A pure scripted vector retro window card (title + svgIcon), matching Image 1 & 2, OR
 * 2. An image asset (iconSrc) as backward-compatible fallback.
 * 3. Optional 'comingSoon' diagonal watermark overlay matching PDF & GUI mockups.
 */
const Window = ({
  iconSrc,
  title,
  svgIcon,
  onClick,
  altText = 'Window Icon',
  className = '',
  comingSoon = false,
  locked = false,
  badge = null,
}) => {
  const handleClick = (e) => {
    if (onClick) {
      onClick(e);
    }
  };

  // Structured retro window card is used when title or svgIcon is provided
  const isScripted = Boolean(title || svgIcon);
  const accessibleLabel = locked
    ? `${title || altText} (Locked — Quiz in Progress)`
    : comingSoon
      ? `${title || altText} (Coming Soon)`
      : (title || altText);

  const comingSoonOverlay = comingSoon ? (
    <div className="window-coming-soon-overlay" aria-hidden="true">
      <div className="window-coming-soon-label">COMING SOON</div>
    </div>
  ) : null;

  const lockedOverlay = locked ? (
    <div className="window-locked-overlay" aria-hidden="true">
      <svg
        className="window-locked-chains"
        viewBox="0 0 240 180"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Diagonal chain strand 1 (top-left to bottom-right) */}
        <g transform="translate(120 90) rotate(34)">
          {[-130, -104, -78, -52, -26, 0, 26, 52, 78, 104, 130].map((cx, i) =>
            i % 2 === 0 ? (
              <g key={`c1-${cx}`}>
                <rect x={cx - 16} y={-7.5} width={32} height={15} rx={7.5} className="chain-link-bg" />
                <rect x={cx - 16} y={-7.5} width={32} height={15} rx={7.5} className="chain-link" />
              </g>
            ) : (
              <g key={`c1-${cx}`}>
                <line x1={cx - 13} y1={0} x2={cx + 13} y2={0} className="chain-link-bar-bg" />
                <line x1={cx - 13} y1={0} x2={cx + 13} y2={0} className="chain-link-bar" />
              </g>
            )
          )}
        </g>
        {/* Diagonal chain strand 2 (top-right to bottom-left) */}
        <g transform="translate(120 90) rotate(-34)">
          {[-130, -104, -78, -52, -26, 0, 26, 52, 78, 104, 130].map((cx, i) =>
            i % 2 === 0 ? (
              <g key={`c2-${cx}`}>
                <rect x={cx - 16} y={-7.5} width={32} height={15} rx={7.5} className="chain-link-bg" />
                <rect x={cx - 16} y={-7.5} width={32} height={15} rx={7.5} className="chain-link" />
              </g>
            ) : (
              <g key={`c2-${cx}`}>
                <line x1={cx - 13} y1={0} x2={cx + 13} y2={0} className="chain-link-bar-bg" />
                <line x1={cx - 13} y1={0} x2={cx + 13} y2={0} className="chain-link-bar" />
              </g>
            )
          )}
        </g>
      </svg>
      <div className="window-locked-padlock">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="11" width="16" height="10" rx="2.2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          <circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      </div>
    </div>
  ) : null;

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick(e);
        }
      }}
      className={`window-card relative cursor-pointer select-none transition-all duration-300 hover:scale-105 active:scale-95 group ${comingSoon ? 'window-card-coming-soon' : ''} ${locked ? 'window-card-locked' : ''} ${className}`}
      aria-label={accessibleLabel}
    >
      {isScripted ? (
        /* Render structured scripted retro window card (Matching Image 1 & 2) */
        <div className="scripted-window-card">
          {/* Header Bar with 3 green dots and title */}
          <div className="scripted-window-header">
            <div className="scripted-window-dots">
              <span className="scripted-window-dot" />
              <span className="scripted-window-dot" />
              <span className="scripted-window-dot" />
            </div>
            <div className="scripted-window-title">
              {title || altText}
            </div>
          </div>

          {/* Window Body with embedded Symbol (Image icon or Vector SVG) */}
          <div className="scripted-window-body">
            <div className="scripted-window-icon">
              {iconSrc ? (
                <img
                  src={iconSrc}
                  alt={title || altText}
                  className="w-full h-full object-contain select-none pointer-events-none block transition-all duration-300"
                  loading="eager"
                  draggable={false}
                />
              ) : (
                svgIcon
              )}
            </div>

            {lockedOverlay || comingSoonOverlay}

            {!comingSoon && !locked && badge && (
              <span className={`window-track-badge is-${badge.tone || 'active'}`}>
                {badge.label}
              </span>
            )}
          </div>
        </div>
      ) : (
        /* Image fallback */
        <div className="relative w-full h-full overflow-hidden rounded-[14px] flex items-center justify-center">
          <img
            src={iconSrc}
            alt={altText}
            className="w-full h-full object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.8)] group-hover:drop-shadow-[0_0_25px_rgba(74,222,128,0.55)] transition-all duration-300 block"
            loading="eager"
          />

          {comingSoonOverlay}
        </div>
      )}
    </div>
  );
};

export default Window;

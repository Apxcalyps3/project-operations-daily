import React from 'react';

/**
 * PodIcons — crisp monochrome inline SVG icons (stroke = currentColor).
 * Replace Unicode glyphs (⤓ ⤒ ✎ ↻ ⏮ ⏭ 🔔) that render as tofu boxes on fonts without coverage.
 */
const base = {
  className: 'pod-icon',
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
  focusable: 'false',
};

export const DownloadIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M8 2v8M4.5 6.8 8 10.3l3.5-3.5M2.5 13.5h11" />
  </svg>
);

export const UploadIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M8 10.5v-8M4.5 5.7 8 2.2l3.5 3.5M2.5 13.5h11" />
  </svg>
);

export const EditIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M10.8 2.7a1.5 1.5 0 0 1 2.1 2.1L5.4 12.3 2.5 13l.7-2.9z" />
  </svg>
);

export const RefreshIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3" />
  </svg>
);

export const FirstIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M3.5 3v10M12.5 3.5 6.5 8l6 4.5z" />
  </svg>
);

export const LastIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M12.5 3v10M3.5 3.5 9.5 8l-6 4.5z" />
  </svg>
);

export const BellIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M4 11V7a4 4 0 0 1 8 0v4l1.3 1.5H2.7zM6.6 14a1.5 1.5 0 0 0 2.8 0" />
  </svg>
);

export const BellOffIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M4 11V7a4 4 0 0 1 6.7-2.9M12 7.5V11l1.3 1.5H5.5M6.6 14a1.5 1.5 0 0 0 2.8 0M2.2 2.2l11.6 11.6" />
  </svg>
);

export const ArrowRightIcon = (props) => (
  <svg {...base} {...props}>
    <path d="M2.5 8h11M9.5 4l4 4-4 4" />
  </svg>
);

export const FormulaIcon = (props) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <path d="M18 4.5H6.5L13 12l-6.5 7.5H18" />
  </svg>
);

export const FlashcardsIcon = (props) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth={3.2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <rect x="7" y="13" width="38" height="28" rx="4" />
    <path d="M17 49h34a4 4 0 0 0 4-4V23" />
    <path d="M15 24h22M15 32h14" />
  </svg>
);

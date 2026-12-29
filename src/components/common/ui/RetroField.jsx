import React from 'react';

/**
 * RetroInput
 * Single-border opaque input (#333333 resting -> --neon focus, iOS-safe >=16px on mobile).
 */
export const RetroInput = ({ className = '', ...rest }) => (
  <input className={`retro-field-input ${className}`.trim()} {...rest} />
);

/**
 * RetroSelect
 * Single-arrow opaque select (appearance: none + single crisp SVG chevron).
 */
export const RetroSelect = ({ className = '', children, ...rest }) => (
  <select className={`retro-field-select ${className}`.trim()} {...rest}>
    {children}
  </select>
);

/**
 * RetroField
 * Optional label + hint wrapper for RetroInput / RetroSelect or custom form controls.
 */
const RetroField = ({ label, hint, className = '', style, children }) => (
  <label className={`retro-field ${className}`.trim()} style={style}>
    {label && <span className="retro-field-label">{label}</span>}
    {children}
    {hint && <span className="retro-field-hint">{hint}</span>}
  </label>
);

export default RetroField;

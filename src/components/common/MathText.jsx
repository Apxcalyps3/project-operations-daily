import React from 'react';
import { tokenizeMathText } from '../../services/mathFormatting';

/**
 * MathText
 * Renders plain math/prose strings with clean HTML <sub> and <sup> elements
 * via tokenizeMathText(), keeping exports/strings pure while eliminating raw `_` and `^`.
 */
// Math symbols (Greek letters, f(x)-style function notation) must keep their case
// even when an ancestor applies `text-transform: uppercase` (e.g. rho -> capital Rho).
const MATH_SYMBOL_RE = /([\u0370-\u03FF\u1F00-\u1FFF]+|\b[a-zA-Z]\([a-zA-Z]\))/g;

const renderSymbols = (value, keyPrefix) =>
  String(value)
    .split(MATH_SYMBOL_RE)
    .map((part, i) =>
      i % 2 === 1 ? (
        <span key={`${keyPrefix}-${i}`} className="math-sym">
          {part}
        </span>
      ) : (
        part
      )
    );

const MathText = ({ text, children, className, style }) => {
  const content = text !== undefined ? text : children;
  if (content === null || content === undefined || content === '') return null;
  if (typeof content !== 'string') return content;

  const tokens = tokenizeMathText(content);
  const rendered = tokens.map((tok, idx) => {
    if (tok.type === 'sub') return <sub key={idx}>{tok.value}</sub>;
    if (tok.type === 'sup') return <sup key={idx}>{tok.value}</sup>;
    return <React.Fragment key={idx}>{renderSymbols(tok.value, idx)}</React.Fragment>;
  });

  if (className || style) {
    return (
      <span className={className} style={style}>
        {rendered}
      </span>
    );
  }
  return <>{rendered}</>;
};

export default MathText;

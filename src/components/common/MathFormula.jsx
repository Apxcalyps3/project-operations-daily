import React from 'react';
import { parseMathFormula } from '../../utils/mathFormulaParser';

const MATH_SYMBOL_RE = /([\u0370-\u03FF\u1F00-\u1FFF]+|\b[a-zA-Z]\([a-zA-Z0-9*]+\))/g;

const renderTextSymbols = (value, keyPrefix) =>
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

const renderAstNodes = (nodes, keyPrefix = 'n') =>
  nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (node.type === 'text') {
      return <React.Fragment key={key}>{renderTextSymbols(node.value, key)}</React.Fragment>;
    }
    if (node.type === 'frac') {
      return (
        <span key={key} className="mf-frac">
          <span className="mf-num">{renderAstNodes(node.num, `${key}-n`)}</span>
          <span className="mf-den">{renderAstNodes(node.den, `${key}-d`)}</span>
        </span>
      );
    }
    if (node.type === 'sqrt') {
      return (
        <span key={key} className="mf-sqrt">
          <span className="mf-rad" aria-hidden="true">√</span>
          <span className="mf-sqrt-body">{renderAstNodes(node.body, `${key}-r`)}</span>
        </span>
      );
    }
    if (node.type === 'sup') {
      return (
        <sup key={key} className="mf-sup">
          {renderAstNodes(node.children, `${key}-p`)}
        </sup>
      );
    }
    if (node.type === 'sub') {
      return (
        <sub key={key} className="mf-sub">
          {renderAstNodes(node.children, `${key}-b`)}
        </sub>
      );
    }
    return null;
  });

/**
 * MathFormula
 * Lightweight zero-dependency component rendering stacked fractions, radicals,
 * superscripts, and subscripts cleanly across Dark Theme, Light Theme, and Flat Mode.
 */
const MathFormula = ({ text, children, className = '', style }) => {
  const content = text !== undefined ? text : children;
  if (content === null || content === undefined || content === '') return null;
  if (typeof content !== 'string') return content;

  const nodes = parseMathFormula(content);
  return (
    <span className={`mf-root${className ? ` ${className}` : ''}`} style={style}>
      {renderAstNodes(nodes)}
    </span>
  );
};

export default MathFormula;

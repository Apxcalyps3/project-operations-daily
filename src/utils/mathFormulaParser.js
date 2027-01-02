/**
 * mathFormulaParser.js
 * Zero-dependency recursive math formula parser & HTML serializer supporting:
 *   - Stacked fractions: \frac{num}{den} (nested supported)
 *   - Square roots: \sqrt{body} (nested supported)
 *   - Superscripts: ^{...} or ^x
 *   - Subscripts: _{...} or _x
 * Preserves Greek letters and f(x)-style symbols against CSS uppercase transforms,
 * while leaving inline notation slashes (M/M/1, B/C, F/P, L5/S1) untouched.
 */

const MATH_SYMBOL_RE = /([\u0370-\u03FF\u1F00-\u1FFF]+|\b[a-zA-Z]\([a-zA-Z0-9*]+\))/g;

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function readBracedGroup(src, startIdx) {
  if (src[startIdx] !== '{') return null;
  let depth = 0;
  for (let i = startIdx; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content: src.slice(startIdx + 1, i), end: i + 1 };
      }
    }
  }
  return null; // unbalanced
}

function readSingleToken(src, startIdx) {
  if (startIdx >= src.length) return null;
  if (src[startIdx] === '{') {
    return readBracedGroup(src, startIdx);
  }
  // Read a single alphanumeric, Greek, sign, or prime character
  const ch = src[startIdx];
  return { content: ch, end: startIdx + 1 };
}

function pushText(nodes, str) {
  if (!str) return;
  const last = nodes[nodes.length - 1];
  if (last && last.type === 'text') {
    last.value += str;
  } else {
    nodes.push({ type: 'text', value: str });
  }
}

/**
 * Parses a formula string into an AST node array.
 */
export function parseMathFormula(input) {
  const src = String(input ?? '');
  const nodes = [];
  let i = 0;

  while (i < src.length) {
    if (src.startsWith('\\frac', i)) {
      const next = src[i + 5];
      if (!next || next === '{' || next === ' ') {
        let pos = i + 5;
        while (src[pos] === ' ') pos += 1;
        const num = readBracedGroup(src, pos);
        if (num) {
          let denPos = num.end;
          while (src[denPos] === ' ') denPos += 1;
          const den = readBracedGroup(src, denPos);
          if (den) {
            nodes.push({
              type: 'frac',
              num: parseMathFormula(num.content),
              den: parseMathFormula(den.content),
            });
            i = den.end;
            continue;
          }
        }
      }
    }

    if (src.startsWith('\\sqrt', i)) {
      let pos = i + 5;
      while (src[pos] === ' ') pos += 1;
      const body = readBracedGroup(src, pos);
      if (body) {
        nodes.push({
          type: 'sqrt',
          body: parseMathFormula(body.content),
        });
        i = body.end;
        continue;
      }
    }

    const ch = src[i];
    if (ch === '^') {
      const tok = readSingleToken(src, i + 1);
      if (tok) {
        nodes.push({
          type: 'sup',
          children: parseMathFormula(tok.content),
        });
        i = tok.end;
        continue;
      }
    }

    if (ch === '_') {
      const tok = readSingleToken(src, i + 1);
      if (tok) {
        nodes.push({
          type: 'sub',
          children: parseMathFormula(tok.content),
        });
        i = tok.end;
        continue;
      }
    }

    pushText(nodes, ch);
    i += 1;
  }

  return nodes;
}

function renderTextToHtml(text) {
  return String(text)
    .split(MATH_SYMBOL_RE)
    .map((part, idx) =>
      idx % 2 === 1 ? `<span class="math-sym">${escapeHtml(part)}</span>` : escapeHtml(part)
    )
    .join('');
}

function renderNodesToHtml(nodes) {
  return nodes
    .map((node) => {
      if (node.type === 'text') return renderTextToHtml(node.value);
      if (node.type === 'frac') {
        return `<span class="mf-frac"><span class="mf-num">${renderNodesToHtml(node.num)}</span><span class="mf-den">${renderNodesToHtml(node.den)}</span></span>`;
      }
      if (node.type === 'sqrt') {
        return `<span class="mf-sqrt"><span class="mf-rad" aria-hidden="true">√</span><span class="mf-sqrt-body">${renderNodesToHtml(node.body)}</span></span>`;
      }
      if (node.type === 'sup') {
        return `<sup class="mf-sup">${renderNodesToHtml(node.children)}</sup>`;
      }
      if (node.type === 'sub') {
        return `<sub class="mf-sub">${renderNodesToHtml(node.children)}</sub>`;
      }
      return '';
    })
    .join('');
}

/**
 * Renders a formula string directly to safe semantic HTML.
 */
export function renderMathFormulaToHtml(input) {
  if (input === null || input === undefined || input === '') return '';
  return `<span class="mf-root">${renderNodesToHtml(parseMathFormula(input))}</span>`;
}

/**
 * Validates balanced braces and verifies zero raw ^, _, \frac, or \sqrt leak into HTML.
 */
export function validateMathSyntax(input) {
  const src = String(input ?? '');
  const errors = [];
  let depth = 0;
  for (let i = 0; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth < 0) {
        errors.push(`Unmatched closing brace at index ${i}`);
        depth = 0;
      }
    }
  }
  if (depth !== 0) errors.push(`Unclosed brace (depth=${depth})`);

  const html = renderMathFormulaToHtml(src);
  const textOnly = html.replace(/<[^>]+>/g, '');
  if (textOnly.includes('^')) errors.push('Raw "^" leaked into rendered output');
  if (textOnly.includes('_')) errors.push('Raw "_" leaked into rendered output');
  if (textOnly.includes('\\frac')) errors.push('Unparsed "\\frac" leaked into rendered output');
  if (textOnly.includes('\\sqrt')) errors.push('Unparsed "\\sqrt" leaked into rendered output');

  return { ok: errors.length === 0, errors, html, textOnly };
}

export const MATH_FORMULA_EXPORT_CSS = `
.mf-root { display: inline; line-height: 1.9; vertical-align: middle; }
.mf-frac { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; vertical-align: middle; margin: 0 0.14em; line-height: 1.15; font-size: 0.9em; }
.mf-num { display: block; padding: 0 0.22em 0.08em; border-bottom: 1.3px solid currentColor; text-align: center; white-space: nowrap; }
.mf-den { display: block; padding: 0.08em 0.22em 0; text-align: center; white-space: nowrap; }
.mf-sqrt { display: inline-flex; align-items: stretch; vertical-align: middle; margin: 0 0.06em; }
.mf-rad { font-size: 1.12em; line-height: 1; padding-right: 0.04em; transform: translateY(0.05em); }
.mf-sqrt-body { display: inline-block; border-top: 1.3px solid currentColor; padding: 0.06em 0.16em 0; line-height: 1.25; }
.mf-sup { font-size: 0.72em; line-height: 0; vertical-align: super; }
.mf-sub { font-size: 0.72em; line-height: 0; vertical-align: sub; }
.math-sym { text-transform: none; }
`.trim();

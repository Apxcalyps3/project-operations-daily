/**
 * quizAlarmService.js
 * Synthesizes retro Web Audio API alarm chimes (zero external assets)
 * and provides quiz export helpers (.json, .txt, and printable HTML/PDF).
 */

import { tokenizeMathText } from '../mathFormatting.js';
import { formatDuration } from './quizSessionStore.js';

const SUB_MAP = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ',
  l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ',
  s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

const SUP_MAP = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  n: 'ⁿ', i: 'ⁱ',
};

function toUnicodeMap(str, map) {
  return String(str || '')
    .split('')
    .map((ch) => map[ch] || map[ch.toLowerCase()] || ch)
    .join('');
}

export function formatMathPlainText(text) {
  if (!text) return '';
  return tokenizeMathText(String(text))
    .map((tok) => {
      if (tok.type === 'sub') return toUnicodeMap(tok.value, SUB_MAP);
      if (tok.type === 'sup') return toUnicodeMap(tok.value, SUP_MAP);
      return tok.value;
    })
    .join('');
}

let audioCtx = null;
function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(ctx, freq, startOffset, duration, gainLevel = 0.14, type = 'square') {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainLevel, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

/**
 * Plays a short retro chime for quiz alarms.
 * kind: 'checkpoint' | 'warning' | 'finish'
 */
export function playAlarmChime(kind = 'checkpoint') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (kind === 'finish') {
      playTone(ctx, 880, 0.0, 0.16, 0.15, 'triangle');
      playTone(ctx, 659, 0.18, 0.16, 0.15, 'triangle');
      playTone(ctx, 988, 0.36, 0.28, 0.16, 'triangle');
      playTone(ctx, 1175, 0.68, 0.42, 0.14, 'triangle');
    } else if (kind === 'warning') {
      playTone(ctx, 520, 0.0, 0.18, 0.15, 'sawtooth');
      playTone(ctx, 440, 0.22, 0.22, 0.15, 'sawtooth');
    } else {
      playTone(ctx, 660, 0.0, 0.14, 0.13, 'sine');
      playTone(ctx, 880, 0.16, 0.24, 0.14, 'sine');
    }
    return true;
  } catch {
    return false;
  }
}

function sanitizeFilename(name) {
  return String(name || 'operations-daily-quiz')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'operations-daily-quiz';
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildQuizTextExport(quiz, { includeSolutions = true } = {}) {
  if (!quiz) return '';
  const allowSolutions = Boolean(includeSolutions && quiz.status === 'COMPLETED');
  const lines = [];
  const title = quiz.name || `${quiz.config?.testType || 'MIXED'} Quiz`;

  lines.push('================================================================');
  lines.push(`OPERATIONS DAILY v6.0.0 — ${title}`);
  lines.push('================================================================');
  lines.push(`Test Type: ${quiz.config?.testType || 'MIXED'}`);
  lines.push(`Topics: ${(quiz.config?.topicIds || []).join(', ')}`);
  lines.push(`Items: ${quiz.items?.length || 0}`);
  lines.push(`Status: ${quiz.status}`);
  if (quiz.config?.timerMode === 'COUNTDOWN' && quiz.config?.timeLimitSeconds > 0) {
    lines.push(`Time Limit: ${formatDuration(quiz.config.timeLimitSeconds)}`);
  }
  if (quiz.elapsedSeconds > 0) {
    lines.push(`Elapsed Time: ${formatDuration(quiz.elapsedSeconds)}${quiz.timedOut ? ' (Time Expired / Auto-Submitted)' : ''}`);
  }
  if (allowSolutions && quiz.grading) {
    lines.push(`Score: ${quiz.grading.score} / ${quiz.grading.total} (${quiz.grading.percentage}%)`);
  }
  if (Array.isArray(quiz.timestamps) && quiz.timestamps.length > 0) {
    lines.push('');
    lines.push('Recorded Timestamps:');
    for (const ts of quiz.timestamps) {
      const rem = ts.remainingSeconds !== null && ts.remainingSeconds !== undefined
        ? ` (${formatDuration(ts.remainingSeconds)} left)`
        : '';
      lines.push(`  • [${formatDuration(ts.elapsedSeconds)}${rem}] ${ts.label || 'Checkpoint'}`);
    }
  }
  lines.push('');

  for (const item of quiz.items || []) {
    lines.push('----------------------------------------------------------------');
    lines.push(`ITEM ${item.index} [${item.course} · ${item.topicLabel}] (${item.itemType.replace(/_/g, ' ')})`);
    lines.push(formatMathPlainText(item.prompt));
    lines.push('');

    if (item.itemType === 'MULTIPLE_CHOICE' && Array.isArray(item.choices)) {
      for (const ch of item.choices) {
        lines.push(`  ${ch.label}. ${formatMathPlainText(ch.text)}`);
      }
      lines.push('');
    } else if (item.itemType === 'TRUE_FALSE') {
      lines.push('  [ ] TRUE    [ ] FALSE');
      lines.push('');
    } else {
      lines.push('  Answer: ___________________________');
      lines.push('');
    }

    if (allowSolutions) {
      const r = quiz.grading?.resultsById?.[item.id] || {};
      lines.push(`  Your Answer:    ${formatMathPlainText(r.userAnswerDisplay || 'No answer')}`);
      lines.push(`  Correct Answer: ${formatMathPlainText(r.correctAnswerDisplay || item.displayAnswer)}`);
      lines.push(`  Result:         ${r.isCorrect ? 'CORRECT' : 'INCORRECT'}`);
      lines.push('  Complete Solution:');
      (item.solutionSteps || []).forEach((step, idx) => {
        lines.push(`    ${idx + 1}. ${formatMathPlainText(step)}`);
      });
      lines.push('');
    }
  }

  return lines.join('\n');
}

export function exportQuizToText(quiz, options = { includeSolutions: true }) {
  const txt = buildQuizTextExport(quiz, options);
  const suffix = options?.includeSolutions && quiz?.status === 'COMPLETED' ? '-solutions' : '-sheet';
  triggerDownload(txt, `${sanitizeFilename(quiz?.name)}${suffix}.txt`, 'text/plain;charset=utf-8');
}

export function exportQuizToJSON(quiz, { includeSolutions = true } = {}) {
  const allowSolutions = Boolean(includeSolutions && quiz?.status === 'COMPLETED');
  const payload = allowSolutions
    ? quiz
    : {
        id: quiz.id,
        name: quiz.name,
        status: quiz.status,
        config: quiz.config,
        createdAt: quiz.createdAt,
        items: (quiz.items || []).map((it) => ({
          id: it.id,
          index: it.index,
          course: it.course,
          topicId: it.topicId,
          topicLabel: it.topicLabel,
          itemType: it.itemType,
          prompt: it.prompt,
          choices: it.choices,
          unit: it.unit,
        })),
      };
  const suffix = allowSolutions ? '-full' : '-blank';
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${sanitizeFilename(quiz?.name)}${suffix}.json`,
    'application/json;charset=utf-8'
  );
}

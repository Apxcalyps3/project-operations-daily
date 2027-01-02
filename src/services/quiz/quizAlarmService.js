/**
 * quizAlarmService.js
 * Synthesizes retro Web Audio API alarm chimes (zero external assets)
 * and provides quiz export helpers (.json, .txt, and printable HTML/PDF).
 */

import { tokenizeMathText } from '../mathFormatting.js';
import { formatDuration } from './quizSessionStore.js';
import { APP_RELEASE_VERSION } from '../../../shared/releaseNotes.js';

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

const ALARM_VOLUME_STORAGE_KEY = 'pod_quiz_alarm_volume';
const DEFAULT_ALARM_VOLUME = 0.85;
const MIN_ALARM_VOLUME = 0.2;
const MAX_ALARM_VOLUME = 1.0;

export function getAlarmVolume() {
  try {
    const raw = localStorage.getItem(ALARM_VOLUME_STORAGE_KEY);
    if (raw === null) return DEFAULT_ALARM_VOLUME;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_ALARM_VOLUME;
    return Math.min(MAX_ALARM_VOLUME, Math.max(MIN_ALARM_VOLUME, parsed));
  } catch {
    return DEFAULT_ALARM_VOLUME;
  }
}

export function setAlarmVolume(volume) {
  const num = Number(volume);
  const clamped = Number.isFinite(num)
    ? Math.min(MAX_ALARM_VOLUME, Math.max(MIN_ALARM_VOLUME, num))
    : DEFAULT_ALARM_VOLUME;
  try {
    localStorage.setItem(ALARM_VOLUME_STORAGE_KEY, String(clamped));
  } catch {
    // ignore storage errors
  }
  if (masterGain && audioCtx) {
    masterGain.gain.setValueAtTime(clamped, audioCtx.currentTime);
  }
  return clamped;
}

let audioCtx = null;
let masterCompressor = null;
let masterGain = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
    masterCompressor = audioCtx.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
    masterCompressor.knee.setValueAtTime(12, audioCtx.currentTime);
    masterCompressor.ratio.setValueAtTime(8, audioCtx.currentTime);
    masterCompressor.attack.setValueAtTime(0.005, audioCtx.currentTime);
    masterCompressor.release.setValueAtTime(0.12, audioCtx.currentTime);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(getAlarmVolume(), audioCtx.currentTime);

    masterCompressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  if (masterGain) {
    masterGain.gain.setValueAtTime(getAlarmVolume(), audioCtx.currentTime);
  }
  return audioCtx;
}

/**
 * Unlocks Web Audio on user gesture (required by iOS Safari & mobile Chrome).
 */
export function unlockAudioContext() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // Silent micro-buffer prime for strict iOS Safari policies
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    return true;
  } catch {
    return false;
  }
}

function playHarmonicTone(ctx, freq, startOffset, duration, gainLevel = 0.55, type = 'triangle', overtoneType = 'square') {
  const start = ctx.currentTime + startOffset;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(gainLevel, start + 0.015);
  env.gain.setValueAtTime(gainLevel * 0.9, start + Math.max(0.02, duration * 0.72));
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  const oscMain = ctx.createOscillator();
  oscMain.type = type;
  oscMain.frequency.setValueAtTime(freq, start);

  const oscHarmonic = ctx.createOscillator();
  const harmonicGain = ctx.createGain();
  oscHarmonic.type = overtoneType;
  oscHarmonic.frequency.setValueAtTime(freq * 2, start);
  harmonicGain.gain.setValueAtTime(0.28, start);

  oscMain.connect(env);
  oscHarmonic.connect(harmonicGain);
  harmonicGain.connect(env);
  env.connect(masterCompressor || ctx.destination);

  oscMain.start(start);
  oscHarmonic.start(start);
  oscMain.stop(start + duration + 0.03);
  oscHarmonic.stop(start + duration + 0.03);
}

/**
 * Plays a loud, clear retro alarm chime for quiz timers.
 * kind: 'checkpoint' | 'warning' | 'finish'
 */
export function playAlarmChime(kind = 'checkpoint') {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      if (kind === 'finish') {
        navigator.vibrate([250, 120, 250, 120, 350]);
      } else if (kind === 'warning') {
        navigator.vibrate([200, 100, 200, 100, 200]);
      } else {
        navigator.vibrate([200, 100, 200]);
      }
    }

    const ctx = getAudioContext();
    if (!ctx) return false;

    if (kind === 'finish') {
      // 2-cycle completion fanfare so time-up is unmistakable
      const cycleOffsets = [0, 0.92];
      cycleOffsets.forEach((base) => {
        playHarmonicTone(ctx, 880, base + 0.0, 0.16, 0.65, 'square', 'triangle');
        playHarmonicTone(ctx, 1109, base + 0.17, 0.16, 0.65, 'square', 'triangle');
        playHarmonicTone(ctx, 1319, base + 0.34, 0.22, 0.7, 'square', 'triangle');
        playHarmonicTone(ctx, 1760, base + 0.58, 0.28, 0.72, 'triangle', 'square');
      });
    } else if (kind === 'warning') {
      // Urgent 3-pulse alert
      const pulseOffsets = [0, 0.36, 0.72];
      pulseOffsets.forEach((base) => {
        playHarmonicTone(ctx, 660, base, 0.14, 0.62, 'sawtooth', 'square');
        playHarmonicTone(ctx, 990, base + 0.15, 0.16, 0.62, 'sawtooth', 'square');
      });
    } else {
      // Crisp 2-pulse double chime
      const pulseOffsets = [0, 0.44];
      pulseOffsets.forEach((base) => {
        playHarmonicTone(ctx, 880, base, 0.14, 0.58, 'triangle', 'sine');
        playHarmonicTone(ctx, 1175, base + 0.15, 0.22, 0.6, 'triangle', 'square');
      });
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
  lines.push(`OPERATIONS DAILY v${APP_RELEASE_VERSION} — ${title}`);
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

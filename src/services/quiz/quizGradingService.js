/**
 * quizGradingService.js
 * Grades completed quizzes across all 4 item formats:
 * - MULTIPLE_CHOICE (exact choiceId match)
 * - TRUE_FALSE ('TRUE' / 'FALSE' match)
 * - PROBLEM_SOLVING (decimal or fraction numeric parse with tolerance)
 * - IDENTIFICATION (normalized case-insensitive alias match)
 */

export function parseNumericAnswer(raw) {
  if (raw === null || raw === undefined) return NaN;
  const cleaned = String(raw)
    .trim()
    .replace(/,/g, '')
    .replace(/\$/g, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '');
  if (!cleaned) return NaN;

  // Handle fraction form "a/b"
  const fracMatch = cleaned.match(/^([+-]?\d*\.?\d+)\/([+-]?\d*\.?\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return NaN;
    return num / den;
  }

  const val = Number(cleaned);
  return Number.isFinite(val) ? val : NaN;
}

export function normalizeTextAnswer(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[’'`′]/g, "'")
    .replace(/[–—−]/g, '-')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9+\-*/=<>.%\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|a|an)\s+/i, '');
}

function gradeItem(item, rawAnswer) {
  const userAnswer = rawAnswer === null || rawAnswer === undefined ? '' : String(rawAnswer).trim();
  const isAnswered = userAnswer.length > 0;

  if (item.itemType === 'MULTIPLE_CHOICE') {
    const isCorrect = isAnswered && userAnswer === item.correctChoiceId;
    const chosen = (item.choices || []).find((c) => c.id === userAnswer);
    return {
      isAnswered,
      isCorrect,
      userAnswer,
      userAnswerDisplay: chosen ? `${chosen.label}. ${chosen.text}` : 'No answer',
      correctAnswerDisplay: item.displayAnswer,
    };
  }

  if (item.itemType === 'TRUE_FALSE') {
    const normalized = userAnswer.toUpperCase();
    const expected = item.correctBoolean ? 'TRUE' : 'FALSE';
    const isCorrect = normalized === expected;
    return {
      isAnswered,
      isCorrect,
      userAnswer: normalized,
      userAnswerDisplay: isAnswered ? normalized : 'No answer',
      correctAnswerDisplay: expected,
    };
  }

  if (item.itemType === 'PROBLEM_SOLVING') {
    const parsed = parseNumericAnswer(userAnswer);
    const target = Number(item.canonicalNumeric);
    const tolerance = Math.max(0.01, Math.abs(target) * 0.005);
    const isCorrect = Number.isFinite(parsed) && Number.isFinite(target) && Math.abs(parsed - target) <= tolerance;
    return {
      isAnswered,
      isCorrect,
      userAnswer,
      userAnswerDisplay: isAnswered ? userAnswer : 'No answer',
      correctAnswerDisplay: item.displayAnswer,
      toleranceNote: `Accepted tolerance: ±${tolerance.toFixed(3)}`,
    };
  }

  // IDENTIFICATION
  const normUser = normalizeTextAnswer(userAnswer);
  const compact = (s) => s.replace(/[\s-]+/g, '');
  const normUserCompact = compact(normUser);
  const accepted = Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers : [item.displayAnswer];
  const isCorrect =
    isAnswered &&
    accepted.some((ans) => {
      const normAns = normalizeTextAnswer(ans);
      if (!normAns) return false;
      return (
        normUser === normAns ||
        normUserCompact === compact(normAns) ||
        normUser.replace(/'/g, '') === normAns.replace(/'/g, '') ||
        compact(normUser.replace(/'/g, '')) === compact(normAns.replace(/'/g, ''))
      );
    });

  return {
    isAnswered,
    isCorrect,
    userAnswer,
    userAnswerDisplay: isAnswered ? userAnswer : 'No answer',
    correctAnswerDisplay: item.displayAnswer,
  };
}

export function gradeQuiz(quiz, userAnswers = {}, elapsedSeconds = 0, options = {}) {
  const items = Array.isArray(quiz?.items) ? quiz.items : [];
  const resultsById = {};
  let score = 0;

  for (const item of items) {
    const res = gradeItem(item, userAnswers[item.id]);
    resultsById[item.id] = res;
    if (res.isCorrect) score += 1;
  }

  const total = items.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  return {
    ...quiz,
    status: 'COMPLETED',
    completedAt: new Date().toISOString(),
    elapsedSeconds: Number(elapsedSeconds || quiz?.elapsedSeconds || 0),
    timedOut: Boolean(options?.timedOut),
    userAnswers: { ...userAnswers },
    grading: {
      score,
      total,
      percentage,
      resultsById,
    },
  };
}

export const APP_RELEASE_VERSION = '8.0.0';

export const CURRENT_RELEASE = {
  version: APP_RELEASE_VERSION,
  sendEmail: false,
  title: 'Nonlinear Programming Expansion, Probability & Combinatorics, and Linear Interpolation',
  summary:
    'Project Operations Daily v8.0.0 expands OPRE Nonlinear Programming into 3 pure-OR modes (7 solvers), adds IE/OR-grounded Combinatorics & Bayes’ Theorem inside Statistical Analysis (STAT), introduces a compact Linear Interpolation helper inside the Σ Lookup Tables modal, and syncs all CIE study banks (141 formulas, 240 flashcards, 271 conceptual quiz items).',
  highlights: [
    'Nonlinear Programming (NLP · OPRE) — 3 Modes / 7 Solvers: 1D Line Search (Golden Section Search with decision traces, Newton’s Method for 1D optimization, 1D Parabolic Vertex), Multivariable Unconstrained (Stationary Points & Hessian Determinant Test, Steepest Ascent/Descent with exact quadratic line search), and Constrained Optimization (KKT Conditions with complementary slackness, Lagrange Multipliers with Bordered Hessian), plus share links & CSV iteration exports.',
    'Probability, Combinatorics & Distributions (STAT · OPRE): Added Combinatorics & Counting (Permutations nPr, Combinations nCr, Fundamental Counting Principle with BigInt factorial steps) and Probability & Bayes’ Theorem (Conditional Probability independence check & Bayes’ Posterior Updating Table for supplier defects, machine diagnostics, and decision analysis), alongside 5 core distributions (Binomial, Poisson, Hypergeometric, Normal, Exponential) with interval probabilities.',
    'Lookup Tables Linear Interpolation Helper: Added a compact collapsible LINEAR INTERPOLATION calculator inside the Σ modal’s Lookup Tables tab (for t, χ², F, and TVM rows) with live step substitution and extrapolation alerts.',
    'Expanded CIE Study Banks & Verification: 32 Solvers, 21 Daily Challenge Tracks (5 NLP variants), 25 Visuals, 141 Formulas (Σ), 240 Flashcards (141 formulas + 99 concepts; 91 OPRE, 102 OPMA, 47 ERGO), and 31 Quizzer Topics (271 conceptual items + expanded NLP & STAT computational pools), verified by verify_v8.mjs.',
    'PWA Cache Upgrade: Service Worker cache bumped to pod-pwa-v8.0.0 so legacy v7.0.0 caches purge automatically on activation.',
  ],
  actionLabel: 'VIEW ACHIEVEMENTS →',
  actionRoute: '/achievements',
};

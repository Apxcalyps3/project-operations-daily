export const APP_RELEASE_VERSION = '7.0.0';

export const CURRENT_RELEASE = {
  version: APP_RELEASE_VERSION,
  sendEmail: false,
  title: 'Statistical Analysis (STAT), Quizzer Fixes & Open-Source References',
  summary:
    'Project Operations Daily v7.0.0 introduces the unified Statistical Analysis (STAT) solver under OPRE (6 modes including Distribution Fitting Tests), fixes Built-In Quizzer topic integrity, multi-model Queueing Theory pools, and timer visibility controls, improves mobile 4–5 column hub layouts, and expands References with free/open-source alternatives.',
  highlights: [
    'Statistical Analysis (STAT · OPRE): 6-mode engine covering Descriptive Stats & CIs, Probability Distributions (Normal, t, χ², Exponential, Uniform, Binomial, Poisson, Geometric, Hypergeometric), Hypothesis Testing, Correlation & Regression (Simple & Multiple OLS), Nonparametric Tests (Sign, Wilcoxon, Mann–Whitney, Kruskal–Wallis), and Distribution Fitting Tests (χ² GoF, K–S, Anderson–Darling, Auto Best-Fit).',
    'Built-In Quizzer Fixes (#19, #22, #23, #24): strict topic-header invariant enforcement across all 31 topics, multi-model Queueing Theory generation (M/M/1, M/M/s, M/M/1/K, M/M/s/K, M/D/1, M/G/1, M/Ek/1, G/G/c), expanded STAT conceptual & computational pools, and full stopwatch/countdown visibility controls with live mid-quiz Show/Hide toggle.',
    'Mobile Hub Layout Fix (#21): responsive 4- and 5-column mobile grid cards with hidden window dots, legible 2-line wrapped titles, and balanced icon scaling.',
    'References Expansion (#20): added free & open-source alternatives (JASP, jamovi, R & RStudio, OpenSolver, Google OR-Tools, PuLP/SciPy, JaamSim, GNU Octave) plus open statistics textbooks.',
    'Ergonomics & Motion Study (ERGO) + BOSH / ISO: 5 new Solvers (Physical, Cognitive, Motion Study, Time Study, Environmental/BOSH), 5 seeded Daily Challenges, 5 interactive Visuals, 19 Formula Spotlight equations, and 10 authoritative references.',
    'Achievement System: 32 badges across 7 categories & 4 rarity tiers with XP tracking, retroactive history backfill, instant unlock toasts, NotificationBell alerts, and Supabase cloud sync.',
    'Send & Share System: Share any Solver, Visual, or Quiz via short link + QR code (with offline fallback) or send directly to another operator’s Shared Inbox with full anti-cheat lockout enforcement.',
    'Local Backup & Restore: Export, preview, merge, replace, or clear all local device data as a checksum-verified portable .json snapshot (strictly excluding auth tokens).',
    'Enhanced Anti-Cheat: Active quizzes now lock both Solvers and Visuals with chained overlays & route guards, and Visuals enforce active Daily Challenge input lockout.',
  ],
  actionLabel: 'VIEW ACHIEVEMENTS →',
  actionRoute: '/achievements',
};

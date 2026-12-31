export const APP_RELEASE_VERSION = '7.0.0';

export const CURRENT_RELEASE = {
  version: APP_RELEASE_VERSION,
  sendEmail: false,
  title: 'Statistical Analysis, Quizzer fixes & Open References',
  summary:
    'Project Operations Daily v7.0.0 adds a six-mode Statistical Analysis solver and quiz topic, alongside quiz reliability, timer visibility, responsive hub, and open software reference updates.',
  highlights: [
    'Statistical Analysis: descriptive statistics and confidence intervals, probability distributions, hypothesis testing, correlation and regression, nonparametric tests, and distribution fitting.',
    'Ergonomics & Motion Study (ERGO) + BOSH / ISO: 5 new Solvers (Physical, Cognitive, Motion Study, Time Study, Environmental/BOSH), 5 seeded Daily Challenges, 5 interactive Visuals, 19 Formula Spotlight equations, and 10 authoritative references.',
    'Achievement System: 32 badges across 7 categories & 4 rarity tiers with XP tracking, retroactive history backfill, instant unlock toasts, NotificationBell alerts, and Supabase cloud sync.',
    'Send & Share System: Share any Solver, Visual, or Quiz via short link + QR code (with offline fallback) or send directly to another operator’s Shared Inbox with full anti-cheat lockout enforcement.',
    'Local Backup & Restore: Export, preview, merge, replace, or clear all local device data as a checksum-verified portable .json snapshot (strictly excluding auth tokens).',
    'Enhanced Anti-Cheat: Active quizzes now lock both Solvers and Visuals with chained overlays & route guards, and Visuals enforce active Daily Challenge input lockout.',
  ],
  actionLabel: 'VIEW ACHIEVEMENTS →',
  actionRoute: '/achievements',
};

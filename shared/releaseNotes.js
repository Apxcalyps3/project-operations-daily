export const APP_RELEASE_VERSION = '6.0.0';

export const CURRENT_RELEASE = {
  version: APP_RELEASE_VERSION,
  sendEmail: false,
  title: 'Quizzer, ERGO + BOSH/ISO, Achievements & Send & Share',
  summary:
    'Project Operations Daily v6.0.0 introduces the Built-In Quizzer (29 topics, up to 200 items, 12-hour timer), full Ergonomics & Motion Study (ERGO) + BOSH / ISO curriculum, a 32-badge Achievement System with XP & cloud sync, and dual-mode Send & Share (links, QR codes, and direct user-to-user inbox).',
  highlights: [
    'Built-In Quizzer: 29 topics across OR I, OR II, OM & ERGO, 5 test types, 1–200 items, 12-hour countdown timer with audio alarms & timestamp queue, ongoing lockout, auto-saved Quiz History, and .TXT/JSON/PDF export.',
    'Ergonomics & Motion Study (ERGO) + BOSH / ISO: 5 new Solvers (Physical, Cognitive, Motion Study, Time Study, Environmental/BOSH), 5 seeded Daily Challenges, 5 interactive Visuals, 19 Formula Spotlight equations, and 10 authoritative references.',
    'Achievement System: 32 badges across 7 categories & 4 rarity tiers with XP tracking, retroactive history backfill, instant unlock toasts, NotificationBell alerts, and Supabase cloud sync.',
    'Send & Share System: Share any Solver, Visual, or Quiz via short link + QR code (with offline fallback) or send directly to another operator’s Shared Inbox with full anti-cheat lockout enforcement.',
    'Local Backup & Restore: Export, preview, merge, replace, or clear all local device data as a checksum-verified portable .json snapshot (strictly excluding auth tokens).',
    'Enhanced Anti-Cheat: Active quizzes now lock both Solvers and Visuals with chained overlays & route guards, and Visuals enforce active Daily Challenge input lockout.',
  ],
  actionLabel: 'VIEW ACHIEVEMENTS →',
  actionRoute: '/achievements',
};

# Operations Daily (v7.0.0)

An educational and professional Operations Research, Operations Management, and Ergonomics suite (**OPRE**, **OPMA**, and **ERGO**) engineered with dual high-contrast **Dark Retro-Cyberpunk** and **Light Terminal** themes, exact rational arithmetic, installable **Android & iOS PWA** support with offline-ready client-side solvers, a Built-In Quizzer, deterministic local-time Daily Challenges with stats & global leaderboards, and optional Google Cloud Sync via Supabase (Auth + Postgres + RLS).

---

## Install as an App (PWA — Android & iOS)

Operations Daily can be installed directly to your home screen as a standalone app with offline access to client-side solvers, Visual Studio, and the Built-In Quizzer:

* **Android / Desktop (Chrome, Edge):** Tap the in-app **INSTALL** button when prompted, or open your browser menu and select **Install app / Add to Home screen**.
* **iOS / iPadOS (Safari):** Tap the **Share** button (`↑`), then choose **Add to Home Screen** → **Add**.
* **Icons & Branding:** Browser favicons, Apple Touch icon, and Android maskable icons are generated directly from the official `OD` monogram (`src/assets/logo-main.png`) via `node scripts/generate-pwa-icons.mjs`.
* **Offline Strategy:** `public/sw.js` uses network-first caching for HTML navigations and stale-while-revalidate for static assets while bypassing `/api/*` and Supabase requests so auth, leaderboards, and cloud sync stay fresh.

---

## Core Modules

### 1. Home Hub & Multi-Course Taxonomy (`OPRE`, `OPMA`, `ERGO`)
* **OPRE — Operations Research (18 Solvers · 8 Daily Tracks · 8 Visuals):** Combines all deterministic and stochastic Operations Research modules (Linear Programming, Integer Programming, Sensitivity Analysis, Transportation, Assignment, Shortest Route, Network Flow, Project Scheduling PERT/CPM & Crashing, Dynamic Programming, Queueing Theory, Markov Chains, Inventory Control, Decision Theory, Game Theory, Goal Programming, Nonlinear/Parabolic Programming, AHP & Pairwise Comparison, and **Statistical Analysis**).
* **OPMA — Operations Management (7 Solvers · 6 Daily Tracks · 13 Visuals):** Production, operations, lean, and quality suite covering Scheduling Theory, Facility Location, Facility Layout & Line Balancing, Forecasting & Aggregate Planning, Cost–Benefit Analysis, Lean / Total Productive Maintenance & Quality, and Six Sigma Statistics & DOE.
* **ERGO — Ergonomics & Motion Study (5 Solvers · 5 Daily Tracks · 5 Visuals):** Physical Ergonomics (NIOSH lifting & metabolic rest), Cognitive Ergonomics (Fitts, Hick–Hyman & SDT), Motion Study (MTM-1 / MOST & two-handed balance), Time Study & Work Measurement, and Environmental Ergonomics & BOSH / ISO.
* **Backwards Compatibility:** Legacy course links, saved history entries, challenge track IDs (`LP`, `OR2_DP`, `OM_ST`, etc.), and Supabase records are preserved seamlessly—legacy `OR1`/`OR2` map to `OPRE` and `OM` maps to `OPMA`.

### 2. Optimization, Operations & Ergonomics Solvers (30 Modules)
All solvers follow the **`Given > Solution Steps > Final Answer`** structure with exact rational arithmetic, JSON/CSV export, and model reload from History.

* **OPRE (Operations Research):** LP (Big M, Dual Simplex, Duality), IP (Cutting Plane, Branch & Bound), Sensitivity Analysis (with 100% Rule), Transportation (NWCR, Least Cost, VAM, Stepping Stone), Assignment (Hungarian), Shortest Route (Dijkstra), Network Flow (Max Flow / Min Cut), Project Scheduling (PERT/CPM & Crashing), Dynamic Programming (Backward & Forward), Queueing Theory ($M/M/1$ to $G/G/c$), Markov Chains, Inventory Control (EOQ/EPQ/Discounts/ROP), Decision Theory, Game Theory, Goal Programming, Nonlinear Programming (1D/2D KKT, Lagrange, Golden-Section), AHP & Pairwise Comparison, and **Statistical Analysis (`STAT`)** (Descriptive Stats & CIs, Probability Distributions, Hypothesis Testing, Simple & Multiple OLS Regression, Nonparametric Tests, and Distribution Fitting Tests: $\chi^2$ GoF, K–S, Anderson–Darling, Auto Best-Fit).
* **OPMA (Operations Management):** Scheduling Theory (`SPT`, `EDD`, `WSPT`, `LPT`, `Moore–Hodgson`, `Johnson's Rule`), Facility Location, Facility Layout & Line Balancing (`CRAFT`, `RPW`), Forecasting & Aggregate Planning, Cost–Benefit Analysis (`NPV`, `IRR`, `BCR`, Payback), Lean / TPM & Quality (`OEE`, `TEEP`, `Weibull`, `SMED`, `Cp`/`Cpk`, `SPC`), and Six Sigma & DOE ($t$-Tests, One-Way ANOVA, Gage R&R, $2^2$/$2^3$ Factorial).
* **ERGO (Ergonomics & Motion Study):** Physical Ergonomics, Cognitive Ergonomics, Motion Study, Time Study & Work Measurement, and Environmental Ergonomics & BOSH / ISO.

### 3. Built-In Quizzer (`/quizzer`)
* Supports **Multiple Choice**, **Problem Solving**, **Identification**, **True / False**, and **Mixed** quizzes across all **30 curriculum topics** (18 `OPRE` including `STAT`, 7 `OPMA`, 5 `ERGO`; 1–200 items, up to 12h countdown timer) with strict topic-header integrity, multi-model Queueing Theory coverage (`M/M/1` to `G/G/c`), and stopwatch/countdown hide toggles.
* **Upgraded Timer Alarm System:** Louder dual-oscillator harmonic Web Audio chimes routed through a `DynamicsCompressorNode` master bus (zero external audio files), multi-pulse `checkpoint` / `warning` / `finish` alerts, mobile vibration (`navigator.vibrate`), iOS Safari audio unlocking, persistent **alarm volume slider (20%–100%)**, and a **TEST ALARM** button.
* **Exports & Integrity:** Blank or completed `.txt` and `.json` exports, timestamp checkpoints, and active-quiz solver/visual lockout protection.

### 4. Daily Challenge Suite, Local-Time Rotation & Leaderboards (`/challenge`)
* **19 Seeded Daily Tracks:** 8 `OPRE`, 6 `OPMA`, and 5 `ERGO` tracks deterministically seeded by calendar date (`YYYY-MM-DD`) starting from **August 2026**.
* **Local-Time Midnight Rollover:** Daily Challenges rotate automatically at **00:00 in the user's local timezone** (with reactive midnight rollover when a tab stays open), displaying the detected local timezone badge next to the live countdown. Email reset reminders also default to the browser's detected local IANA timezone instead of `UTC`.
* **Streaks, Stats & Leaderboards:** Live-day streak tracking across all 19 tracks (excluding Archive Practice Mode), personal stats (`/challenge/stats`), and global leaderboards (`/challenge/leaderboard`) backed by Supabase Postgres.

### 5. Visuals Studio (`/visuals` — 25 Unique Interactive Modules; one diagram is cross-listed under two course chips, so chip counts sum to 26)
* Interactive SVG/diagram studio covering `OPRE`, `OPMA`, and `ERGO` with theme-resolved `EXPORT SVG`, 2× `EXPORT PNG`, `EXPORT JSON`, and `IMPORT JSON`.

### 6. History, Achievements, Sharing & Cloud Sync
* **History (`/history`):** Filterable by `ALL | OPRE | OPMA | ERGO` across Solver, Challenge, Visuals, Quizzer, and Shared Inbox tabs.
* **Achievements (`/achievements`):** 32 achievements across 7 categories with 3-course mastery targets (`OPRE`, `OPMA`, `ERGO`).
* **Send & Share (`/share`), Local Backup & Supabase Sync:** Optional Google OAuth (PKCE) cloud sync with strict Row Level Security (RLS), plus local backup/restore.

### 7. Settings, Notifications & Quick Guide
* **Theme:** Instant **Dark Theme** and **Light Theme** switching with dynamic PWA `theme-color` syncing.
* **Number Display:** System-wide toggle between **Exact Fractions** and **Rounded Decimals** (`0`–`6` decimal places).
* **Review & References:** SUS feedback QR code, in-app Bug Report / Recommendation form (GitHub issues integration), and curated reference catalog (`OPRE`, `OPMA`, `ERGO`, `VISUALS`).

---

## Local Development

```bash
npm install
npm run dev
```

Regenerate brand favicons & PWA icons from `src/assets/logo-main.png`:

```bash
node scripts/generate-pwa-icons.mjs
```

Build & lint verification:

```bash
npm run lint
npm run build
npm run preview
```

---

## Deployment Checklist (GitHub, Supabase & Vercel)

1. Connect the GitHub repository to Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. `vercel.json` serves `/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` and `/manifest.webmanifest` with `application/manifest+json`.
3. Configure environment variables in Vercel (Production):
   * `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` (client config — see `.env.example`)
   * `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (server-only secret for `api/` routes)
   * `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `UNSUBSCRIBE_SECRET`, and `APP_PUBLIC_URL` (for Daily Reset Reminders & Site/Release Update Emails)
4. Configure Google Cloud Console OAuth 2.0 Web Client and Supabase Auth URL Configuration with your production domain.

## v7.0.0

Adds the six-mode Statistical Analysis solver and quiz topic, queueing model quiz coverage, timer visibility controls, responsive solver hub layouts, and open software references (Issues #19–#24).


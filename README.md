# Operations Daily (`POD.VER.8.0.0`)

**Live App:** [https://operations-daily.vercel.app](https://operations-daily.vercel.app)

An educational and professional **Operations Research (`OPRE`)**, **Operations Management (`OPMA`, including Engineering Economy)**, **Ergonomics (`ERGO`)**, and **17th CIE Exam Review** suite engineered with **Dark Theme**, **Light Theme**, and **Flat Mode** (reduced motion & glow), exact rational arithmetic, installable **Android & iOS PWA** support with offline-ready client-side solvers, a Built-In Quizzer, deterministic local-time Daily Challenges with stats & global leaderboards, and optional Google Cloud Sync via Supabase (Auth + Postgres + RLS).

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
* **OPMA — Operations Management (9 Solvers · 8 Daily Tracks · 13 Visuals):** Production, operations, engineering economy, reliability & acceptance sampling, lean, and quality suite covering Scheduling Theory, Facility Location, Facility Layout & Line Balancing, Forecasting & Aggregate Planning, Cost–Benefit Analysis, **Engineering Economy**, Lean / Total Productive Maintenance & Quality, **System Reliability & Acceptance Sampling**, and Six Sigma Statistics & DOE.
* **ERGO — Ergonomics & Motion Study (5 Solvers · 5 Daily Tracks · 5 Visuals):** Physical Ergonomics (NIOSH lifting & metabolic rest), Cognitive Ergonomics (Fitts, Hick–Hyman & SDT), Motion Study (MTM-1 / MOST & two-handed balance), Time Study & Work Measurement, and Environmental Ergonomics & BOSH / ISO.
* **Backwards Compatibility:** Legacy course links, saved history entries, challenge track IDs (`LP`, `OR2_DP`, `OM_ST`, etc.), and Supabase records are preserved seamlessly—legacy `OR1`/`OR2` map to `OPRE` and `OM` maps to `OPMA`.

### 2. Optimization, Operations & Ergonomics Solvers (32 Modules)
All solvers follow the **`Given > Solution Steps > Final Answer`** structure with exact rational arithmetic, JSON/CSV export, and model reload from History.

* **OPRE (Operations Research):** LP (Big M, Dual Simplex, Duality), IP (Cutting Plane, Branch & Bound), Sensitivity Analysis (with 100% Rule), Transportation (NWCR, Least Cost, VAM, Stepping Stone), Assignment (Hungarian), Shortest Route (Dijkstra), Network Flow (Max Flow / Min Cut), Project Scheduling (PERT/CPM & Crashing), Dynamic Programming (Backward & Forward), Queueing Theory ($M/M/1$ to $G/G/c$), Markov Chains, Inventory Control (EOQ/EPQ/Discounts/ROP), Decision Theory, Game Theory, Goal Programming, **Nonlinear Programming (`NLP`)** (3 modes / 7 solvers: 1D Line Search [Golden Section Search, Newton's Method, Parabolic Vertex], Multivariable Unconstrained [Stationary Points & Hessian Test, Steepest Ascent/Descent], Constrained Optimization [KKT Conditions, Lagrange Multipliers & Bordered Hessian]), AHP & Pairwise Comparison, and **Statistical Analysis (`STAT`)** (8 modes: Descriptive Stats & CIs, Combinatorics & Counting [`nPr`, `nCr`, Fundamental Counting], Conditional Probability & Bayes' Theorem, Probability Distributions [incl. Binomial, Poisson, Hypergeometric, Normal, Exponential with interval probabilities], Hypothesis Testing, Simple & Multiple OLS Regression, Nonparametric Tests, and Distribution Fitting Tests: $\chi^2$ GoF, K–S, Anderson–Darling, Auto Best-Fit).
* **OPMA (Operations Management):** Scheduling Theory (`SPT`, `EDD`, `WSPT`, `LPT`, `Moore–Hodgson`, `Johnson's Rule`), Facility Location, Facility Layout & Line Balancing (`CRAFT`, `RPW`), Forecasting & Aggregate Planning, Cost–Benefit Analysis (`NPV`, `IRR`, `BCR`, Payback), **Engineering Economy (`EE`)** (TVM equivalence factors, PW/AW/FW/IRR/B/C/Payback, SL/DDB/SYD/MACRS depreciation, CVP break-even & Defender vs. Challenger EUAC), Lean / TPM & Quality (`OEE`, `TEEP`, `Weibull`, `SMED`, `Cp`/`Cpk`, `SPC`), **System Reliability & Acceptance Sampling (`REL`)** (Series, Parallel, Series-Parallel, `k`-out-of-`n`, Cold Standby, `MTTF`/`MTBF`/`MTTR`/Availability, Binomial & Poisson OC Curve, `α`/`β`, `AOQ`/`AOQL`, `ATI`), and Six Sigma & DOE ($t$-Tests, One-Way ANOVA, Gage R&R, $2^2$/$2^3$ Factorial).
* **ERGO (Ergonomics & Motion Study):** Physical Ergonomics, Cognitive Ergonomics, Motion Study, Time Study & Work Measurement, and Environmental Ergonomics & BOSH / ISO.

### 3. Built-In Quizzer (`/quizzer`)
* Supports **Multiple Choice**, **Problem Solving**, **Identification**, **True / False**, and **Mixed** quizzes across all **31 curriculum topics** (18 `OPRE` including `STAT`, 8 `OPMA` including `EE`, 5 `ERGO`; 1–200 items, up to 12h countdown timer) — including a **150-Item CIE Weighted Mock Exam Preset** (`3H`), jumpable **1–150+ Question Navigator Grid** (Answered/Flagged/Current/Unanswered), **live `1.2 min/item` pace indicator**, **CIE Readiness Breakdown** with **`RETRY MISSED ITEMS`** and **`DRILL WEAKEST 5 TOPICS`** presets, and an optional **`ALLOW REFERENCE TABLES`** toggle (open-table lookup mode keeping formulas hidden).
* **Upgraded Timer Alarm System:** Louder dual-oscillator harmonic Web Audio chimes routed through a `DynamicsCompressorNode` master bus (zero external audio files), multi-pulse `checkpoint` / `warning` / `finish` alerts, mobile vibration (`navigator.vibrate`), iOS Safari audio unlocking, persistent **alarm volume slider (20%–100%)**, and a **TEST ALARM** button.
* **Exports & Integrity:** Blank or completed `.txt` and `.json` exports, timestamp checkpoints, and active-quiz solver/visual lockout protection.

### 4. Daily Challenge Suite, Local-Time Rotation & Leaderboards (`/challenge`)
* **21 Seeded Daily Tracks:** 8 `OPRE`, 8 `OPMA` (including **Daily Engineering Economy `OM_EE`** and **Daily Reliability & Sampling `OM_REL`**), and 5 `ERGO` tracks deterministically seeded by calendar date (`YYYY-MM-DD`) starting from **August 2026**.
* **Local-Time Midnight Rollover:** Daily Challenges rotate automatically at **00:00 in the user's local timezone** (with reactive midnight rollover when a tab stays open), displaying the detected local timezone badge next to the live countdown. Email reset reminders also default to the browser's detected local IANA timezone instead of `UTC`.
* **Streaks, Stats & Leaderboards:** Live-day streak tracking across all 21 tracks (excluding Archive Practice Mode), personal stats (`/challenge/stats`), and global leaderboards (`/challenge/leaderboard`) backed by Supabase Postgres.

### 5. Visuals Studio (`/visuals` — 25 Unique Interactive Modules; one diagram is cross-listed under two course chips, so chip counts sum to 26)
* Interactive SVG/diagram studio covering `OPRE`, `OPMA`, and `ERGO` with theme-resolved `EXPORT SVG`, 2× `EXPORT PNG`, `EXPORT JSON`, and `IMPORT JSON`.

### 6. Flashcards (`/flashcards`) & Formula Cheat Sheet (`Σ` Header Button)
* **Flashcards Hub (`#/flashcards`):** 6th Home hub card balancing the desktop grid (`3×2`) with **240 spaced-repetition cards** (`141` formulas + `99` CIE conceptual terminologies; `91 OPRE`, `102 OPMA`, `47 ERGO`) covering Optimization/NLP, Probability/Bayes, Quality/Lean, Production/Methods, Engineering Economy, Reliability/Sampling, and Ergonomics/OSH. Includes 3D flip animations (`Space`/`Enter` + click), `FRONT: TERM` / `FRONT: DESC` toggle, card type filter (`ALL TYPES`/`FORMULAS`/`TERMINOLOGIES`), subtopic filter, directional `←`/`→` slide navigation, `1`/`2`/`3` recall ratings (`Again`/`Good`/`Easy`) persisted in `localStorage`, and an ink-friendly **`CRAM SHEET`** print/HTML export (`DUE ONLY` / `CURRENT FILTER` / `WEAK TOPICS`).
* **Formula Cheat Sheet & Exam Lookup Tables Modal (`Σ`):** Accessible next to the Quick Guide (`?`) button with **141 CIE-aligned formulas** rendered with `<MathFormula>` plus a **Lookup Tables** tab (`Z`, `t`, `χ²`, `F`, `SPC` constants, discrete `TVM` factors for `5%–15%`, and a compact collapsible **`LINEAR INTERPOLATION`** helper). Searchable, course-tabbed (`ALL`/`OPRE`/`OPMA`/`ERGO`), and subtopic-filterable with `PRINT` and standalone `.html` **`DOWNLOAD`** export.

### 7. History, Achievements, Sharing & Cloud Sync
* **History (`/history`):** Filterable by `ALL | OPRE | OPMA | ERGO` across Solver (including `STATISTICAL ANALYSIS` filter chip & method badges), Challenge, Visuals, Quizzer, and Shared Inbox tabs.
* **Achievements (`/achievements`):** 32 achievements across 7 categories with 3-course mastery targets (`OPRE`, `OPMA`, `ERGO`).
* **Send & Share (`/share`), Local Backup & Supabase Sync:** Optional Google OAuth (PKCE) cloud sync with strict Row Level Security (RLS), plus local backup/restore.

### 8. Settings, Navigation, Shortcuts & Quick Guide
* **Theme & Layout:** Instant **Dark Theme** and **Light Theme** switching with **Flat Mode** (Reduced Motion & Glow toggle), default **`AUTO`** hub grid (`AUTO | 1 | 2 | 3 | 4 | 5`), and dynamic PWA `theme-color` syncing.
* **Global Command Palette & Quick Start:** Press **`Ctrl+K` / `Cmd+K`** to jump to any solver, visual, challenge, flashcard deck, reference, or setting; press **`Esc`** to close modals; pin favorite solvers and launch sample problems from `#/solver`.
* **Number Display:** System-wide toggle between **Exact Fractions** and **Rounded Decimals** (`0`–`6` decimal places).
* **Review, About & References:** SUS Evaluation Form QR code, in-app Bug Report / Recommendation form (GitHub issues integration with honeypot + 60s cooldown), **Direct Email Fallback** (`project.operations.daily@gmail.com` with `mailto:` and 1-click copy), **Settings → About** repository & contact links, and a curated **83-entry Reference Catalog** (`OPRE`, `OPMA`, `ERGO`, `VISUALS`) including free Engineering Economy, Technical Reference, Flashcard, and Timed Mock Exam resources.

---

## Contact & Support

* **Live App:** [https://operations-daily.vercel.app](https://operations-daily.vercel.app)
* **GitHub Repository:** [https://github.com/project-operationsresearch/project-operations-daily](https://github.com/project-operationsresearch/project-operations-daily)
* **Support Email:** [project.operations.daily@gmail.com](mailto:project.operations.daily@gmail.com) (also available as a direct fallback under **Settings → Review** and **Settings → About**)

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

## v8.0.0 (`POD.VER.8.0.0`)

Includes **32 Solvers**, **21 Daily Challenge Tracks**, **25 Visuals**, **141 Formulas (`Σ`)**, **240 Flashcards** (`141` formulas + `99` CIE concepts; `91 OPRE`, `102 OPMA`, `47 ERGO`), **31 Quizzer Topics** (**271 conceptual items**: `115` ID + `80` T/F + `76` MCQ, plus computational pools and a **150-Item CIE Weighted Mock Exam Preset**), **Interactive Exam Lookup Tables** (`Z`, `t`, `χ²`, `F`, `SPC`, `TVM` + collapsible **`LINEAR INTERPOLATION`** helper), and **83 References**.

### Highlights in v8.0.0
* **Nonlinear Programming (`NLP · OPRE`) Expansion:** Organized into 3 pure-OR modes / 7 solvers — **1D Line Search** (Golden Section Search with decision traces, Newton's Method for 1D optimization, 1D Parabolic Vertex), **Multivariable Unconstrained** (Stationary Points & Hessian Determinant Test, Steepest Ascent/Descent with exact quadratic line search), and **Constrained Optimization** (KKT Conditions with complementary slackness, Lagrange Multipliers with Bordered Hessian) — plus `COPY SHARE LINK` (`?state=`), CSV iteration exports, 5 NLP daily challenge variants, 5 formulas, 5 concept flashcards, and Quizzer coverage.
* **Probability, Combinatorics & Distributions (`STAT · OPRE`):** Added IE/OR-grounded **Combinatorics & Counting** (`nPr`, `nCr`, Fundamental Counting Principle with BigInt factorial steps) and **Probability & Bayes' Theorem** (Conditional Probability independence test + Bayes' Posterior Updating Table for supplier defects, machine diagnostics, and decision analysis), alongside Binomial, Poisson, Hypergeometric, Normal, and Exponential distributions with interval probabilities.
* **Lookup Tables Linear Interpolation Helper:** Compact collapsible **`LINEAR INTERPOLATION`** calculator inside the `Σ` modal's Lookup Tables tab (`x₁, y₁, x₂, y₂, x → y`) for interpolating between `t`, `χ²`, `F`, and `TVM` rows, with step substitution and extrapolation warning.
* **PWA Cache & Release Verification:** Service Worker bumped to `pod-pwa-v8.0.0` (auto-purging `v7.0.0` caches), live inventory counts synced in **Settings → About**, and automated verification suite updated to `verify_v8.mjs`.

## v7.0.0 (`POD.VER.7.0.0`)

Includes **32 Solvers**, **21 Daily Challenge Tracks**, **25 Visuals**, **131 Formulas (`Σ`)**, **220 Flashcards** (`131` formulas + `89` CIE concepts), **31 Quizzer Topics** (with a **150-Item CIE Weighted Mock Exam Preset**, Navigator Grid, Flagging, Live Pace & Weak-Area Drills), **Interactive Exam Lookup Tables** (`Z`, `t`, `χ²`, `F`, `SPC`, `TVM`), and **83 References**.

Adds the six-mode Statistical Analysis solver and quiz topic, Engineering Economy solver and daily track, queueing model quiz coverage, timer visibility controls, responsive solver hub layouts, open software & CIE review references (Issues #19–#24, #31–#34), the **Flashcards Hub** (`#/flashcards`, 220 cards with `FRONT: TERM` / `FRONT: DESC` toggle, type & subtopic filters), **Formula Cheat Sheet Modal** (`Σ`, 131 formulas with `<MathFormula>` stacked typesetting, subtopic filter, Print & HTML Download), **`Ctrl+K` Command Palette**, **Flat Mode** (Reduced Motion & Glow), default **`AUTO`** hub grid (`AUTO | 1 | 2 | 3 | 4 | 5`), solver & visual favorites, CSV paste fallback, shareable URL state, full History search/pin/bulk actions, **Settings → Review** direct email fallback & **Settings → About** repository/contact links, and monochrome inline SVG UI/accessibility polish.


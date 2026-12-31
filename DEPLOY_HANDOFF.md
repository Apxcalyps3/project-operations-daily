# DEPLOY_HANDOFF.md — Project Operations Daily v7.0.0

## 1. Deployment Target
- **Platform:** Vercel (`https://operations-daily.vercel.app`, project `pod-8231/operations-daily`)
- **Repository / Branch:** `https://github.com/Apxcalyps3/project-operations-daily` — branch `main`
  - v7.0.0 work is planned inside a cloned `project-operations-daily-v7.0.0/` folder copied from `project-operations-daily-v6.0.0/` (preserving Git history/remotes while keeping `v6.0.0` untouched as a snapshot)
- **Framework:** React `19.2.8` + Vite `8.4.2` (`react-router-dom` `7.18.7` with `HashRouter`, Tailwind CSS `4.3.3`)
- **Build Command:** `npm run build` (`vite build`)
- **Output Directory:** `dist`

## 2. Current State
- **Completed:**
  - Full v7.0.0 implementation plan drafted and refined covering GitHub Issues `#19`–`#24`, Distribution Fitting Tests, pre-launch function & UI bug-sweep, `README.md` update, folder clone (`v6.0.0` → `v7.0.0`), and localhost manual verification lifecycle.
- **Uncommitted:**
  - None yet — planning phase only. `project-operations-daily-v6.0.0` is untouched at commit `55ff739` (`fix: strictly scope quizzer questions to selected topics (Fixes #18)`).
- **Pending File Edits** (to be executed inside cloned `project-operations-daily-v7.0.0/`):
  - Clone `project-operations-daily-v6.0.0/` → `project-operations-daily-v7.0.0/`
  - `[NEW]` `src/services/or2/statisticalAnalysisEngine.js` — 6 modes: Descriptive Stats & CIs, Probability Distributions, Hypothesis Testing, Correlation & Regression, Nonparametric Tests, Distribution Fitting Tests ($\chi^2$ GoF, K–S, Anderson–Darling, Auto Best-Fit)
  - `[NEW]` `src/pages/or2/StatisticalAnalysisSolverPage.jsx`
  - `[NEW]` `src/components/solver/or2/StatisticalAnalysisResults.jsx`
  - `[MODIFY]` `src/services/solverRoutes.js` — register `STAT` (`/solver/or-2/statistical-analysis`) under `OPRE`
  - `[MODIFY]` `src/pages/SolverPage.jsx` — add `STAT` solver card under `OPRE`
  - `[MODIFY]` `src/App.jsx` — add lazy-loaded route `/solver/or-2/statistical-analysis`
  - `[MODIFY]` `src/components/common/RetroIcons.jsx` — add `StatAnalysisIcon`
  - `[MODIFY]` `src/services/formulaBank.js` — add `STAT` formulas (including distribution fitting tests)
  - `[MODIFY]` `src/services/quiz/quizTopicsRegistry.js` — register `STAT` topic under `OPRE`
  - `[MODIFY]` `src/services/quiz/quizGeneratorService.js` — Issue `#19` strict topic-header invariant, Issue `#23` multi-model Queueing Theory generation (`M/M/1`, `M/M/s`, `M/M/1/K`, `M/M/s/K`, `M/D/1`, `M/G/1`, `M/Ek/1`, `G/G/c`), and Issue `#22` `case 'STAT':`
  - `[MODIFY]` `src/services/quiz/quizConceptualBank.js` — audit existing topic labels (Issue `#19`), expand `QT` coverage (Issue `#23`), add `STAT` conceptual pool (Issue `#22`)
  - `[MODIFY]` `src/components/quiz/QuizSetupPanel.jsx` — add Hide Timer option for countdown quizzes (Issue `#24`)
  - `[MODIFY]` `src/components/quiz/QuizRunnerView.jsx` — respect `showStopwatch` and countdown timer visibility toggle (Issue `#24`)
  - `[MODIFY]` `src/components/quiz/ActiveQuizBanner.jsx` — respect hidden stopwatch/timer state (Issue `#24`)
  - `[MODIFY]` `src/assets/styles/global.css` — mobile media queries for `[data-hub-cols='4']` and `[data-hub-cols='5']` (Issue `#21`)
  - `[MODIFY]` `src/services/referencesCatalog.js` — deduplicate `OPRE` entries, add free/open-source software alternatives (JASP, jamovi, R & RStudio, OpenSolver, Google OR-Tools, PuLP/SciPy, JaamSim, GNU Octave) and statistics textbooks (Issue `#20`)
  - `[MODIFY]` `package.json`, `metadata.json`, and app version strings (`6.0.0` → `7.0.0` / `POD.VER.7.0.0`)
  - `[MODIFY]` `README.md` — update to v7.0.0 (30 solvers, 6-mode `STAT` module, changelog for Issues `#19`–`#24`)

## 3. Execution Steps
Run in Windows PowerShell from the workspace root (`c:\Users\Brian Ocampo\OneDrive\Personal Backup\Desktop\Operations Daily`):

1. **Clone v6.0.0 to v7.0.0** (preserving Git history/remotes):
   ```powershell
   Copy-Item -Path ".\project-operations-daily-v6.0.0" -Destination ".\project-operations-daily-v7.0.0" -Recurse
   Set-Location ".\project-operations-daily-v7.0.0"
   ```
2. **Apply all pending v7.0.0 edits** listed in Section 2 inside `project-operations-daily-v7.0.0/`.
3. **Lint and build:**
   ```powershell
   npm run lint
   npm run build
   ```
4. **Automated engine & Quizzer verification:**
   - Run Node ESM verification against all 6 `statisticalAnalysisEngine.js` modes using textbook datasets (assert accuracy within `1e-4`).
   - Run `generateQuiz` across all 30 topics × 5 test types × 4 content focuses (verify 0 runtime errors, 0 `NaN`/`Infinity`, 100% topic-header match for Issue `#19`, multi-model coverage for `QT` Issue `#23`, and `STAT` coverage Issue `#22`).
5. **Start localhost server for manual verification** (leave running until after GitHub merge AND Vercel deploy):
   ```powershell
   npm run dev
   ```
6. **Commit, push, and merge to `main`** (after user approval of manual verification):
   ```powershell
   git status
   git add -A
   git commit -m "feat: release v7.0.0 with Statistical Analysis (STAT) and fixes for #19-#24"
   git push origin main
   ```
   - Or push a feature branch (`feat/v7.0.0`) and merge the PR into `main` to trigger Vercel auto-deploy.
   - If auto-deploy is not triggered, deploy manually:
   ```powershell
   vercel --prod
   ```
7. **Teardown localhost:**
   - Only after the final GitHub merge is complete and v7.0.0 is confirmed live on Vercel, stop the running `npm run dev` background process.

## 4. Environment Variables
> Exact `.env` contents were intentionally not read. Verify against `.env.example` and Vercel Project Settings before deploying; never commit `.env.local`.

Expected variable **names** only (based on project dependencies):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- Any server/API environment variables used by `api/` (`nodemailer` SMTP / GitHub issue submission credentials) configured in Vercel Project Settings

## 5. Post-Deploy Verification
Base URL: `https://operations-daily.vercel.app`

- **Solver Hub (`/#/solver`):** Confirm 30 solvers total (18 `OPRE`, 7 `OPMA`, 5 `ERGO`) including `STATISTICAL ANALYSIS`. In mobile viewports (`375×812` and `414×896`) across Dark, Light, and Matrix themes, switch Hub Columns to `4` and `5` and confirm titles and icons are legible with tight, balanced spacing (Issue `#21`).
- **Statistical Analysis (`/#/solver/or-2/statistical-analysis`):** Smoke-test all 6 modes (Descriptive & CIs, Probability Distributions, Hypothesis Testing, Correlation & Regression, Nonparametric Tests, Distribution Fitting Tests) with random and custom inputs (Issue `#22`).
- **Built-In Quizzer (`/#/quizzer`):**
  - Generate single-topic quizzes for `Queueing Theory` (confirm multi-model questions beyond `M/M/c` and 100% matching topic headers — Issues `#19`, `#23`) and `Statistical Analysis` (Issue `#22`).
  - Uncheck stopwatch display on an untimed quiz and enable Hide Timer on a countdown quiz; confirm timer UI is hidden while countdown, alarms, and auto-submit still operate (Issue `#24`).
- **References (Settings → References):** Filter by `SOFTWARES & WEBAPPS` and verify JASP, jamovi, R & RStudio, OpenSolver, Google OR-Tools, PuLP/SciPy, JaamSim, and GNU Octave appear with working links (Issue `#20`).
- **Version Check (`/#/settings/review`):** Confirm app version displays `POD.VER.7.0.0`.
- **Other Core Pages:** Quick smoke check of Home, Visuals, Daily Challenge, and History for console/UI regressions.

## 6. Blockers & Stop Conditions
- **Do NOT shut down the localhost dev server** until the user approves manual verification, the final GitHub merge to `main` is complete, and the v7.0.0 deployment is confirmed live on Vercel.
- **Pause and ask the user before:**
  - Pushing or merging to `main`, or closing GitHub issues `#19`, `#20`, `#21`, `#22`, `#23`, `#24`.
  - Running `vercel --prod` manually if GitHub auto-deploy does not trigger or Vercel CLI authentication is missing.
  - Adding/changing any Vercel environment variables or Supabase schema.
- **Known Risks / Re-plan Triggers:**
  - Copying `project-operations-daily-v6.0.0/` includes `node_modules/` and `.env.local`; confirm `.env.local` stays gitignored and check whether `project-operations-daily-v7.0.0` is intended to share the exact same Git remote.
  - Note: Open PR/Issue `#4` (`Install Vercel Web Analytics integration`) exists separately on GitHub; do not silently merge or overwrite unrelated changes.
  - Re-plan if `npm run lint`, `npm run build`, or existing solver engines reveal unrelated pre-existing failures.

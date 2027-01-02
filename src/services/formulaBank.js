/**
 * formulaBank.js
 * Curated Operations Research (OPRE), Operations Management (OPMA), and Ergonomics (ERGO)
 * formula bank for the Home Screen terminal strip with non-repeating rotation.
 */

export const LAST_FORMULA_STORAGE_KEY = 'op_daily_last_formula_id';

export const FORMULA_BANK = [
  { id: 'stat-confidence-interval', course: 'OPRE · OPERATIONS RESEARCH', topic: 'Mean Confidence Interval', formula: 'x̄ ± z(α/2) · s / √n', note: 'Estimates a population mean with a confidence level.', solverRoute: '/solver/or-2/statistical-analysis' },
  { id: 'stat-chi-square', course: 'OPRE · OPERATIONS RESEARCH', topic: 'Chi-Square Goodness of Fit', formula: 'χ² = ∑ (Oᵢ − Eᵢ)² / Eᵢ', note: 'Compares observed category counts with a fitted distribution.', solverRoute: '/solver/or-2/statistical-analysis' },
  // ── Operations Research (OPRE) ──
  {
    id: 'lp-strong-duality',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Simplex Strong Duality',
    formula: 'cᵀx* = bᵀy*',
    note: 'At optimality, primal and dual objective values match with zero duality gap.',
    solverRoute: '/solver/lp',
  },
  {
    id: 'sa-100-rule',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Sensitivity 100% Rule',
    formula: '∑ (|Δᵢ| / Allowableᵢ) ≤ 1',
    note: 'Simultaneous RHS or objective changes preserve the current basis while their ratio sum stays ≤ 100%.',
    solverRoute: '/solver/sensitivity',
  },
  {
    id: 'ip-gomory-cut',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Gomory Fractional Cut',
    formula: '∑ (aᵢⱼ − ⌊aᵢⱼ⌋) xⱼ ≥ bᵢ − ⌊bᵢ⌋',
    note: 'Separates fractional LP relaxation optima while keeping every feasible integer point intact.',
    solverRoute: '/solver/ip',
  },
  {
    id: 'tp-stepping-stone',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Transportation Optimality',
    formula: '∑ sᵢ = ∑ dⱼ  ;  eᵢⱼ = cᵢⱼ − uᵢ − vⱼ ≥ 0',
    note: 'Balanced rim flows are optimal once all non-basic closed-path cost evaluators eᵢⱼ are non-negative.',
    solverRoute: '/solver/special/transportation',
  },
  {
    id: 'as-hungarian-optimality',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Assignment (Hungarian Method)',
    formula: 'min ∑∑ cᵢⱼxᵢⱼ  ;  ∑ⱼ xᵢⱼ = 1,  ∑ᵢ xᵢⱼ = 1',
    note: 'Row and column reductions expose zero-cost independent assignments in O(n³) time.',
    solverRoute: '/solver/special/assignment',
  },
  {
    id: 'sr-dijkstra-relax',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Shortest Route (Dijkstra Relaxation)',
    formula: 'd(v) = min[ d(v),  d(u) + w(u, v) ]  (w ≥ 0)',
    note: 'Permanently labels the nearest unsettled node and relaxes outgoing edges until the sink is reached.',
    solverRoute: '/solver/special/shortest-route',
  },
  {
    id: 'nf-max-flow-min-cut',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Max-Flow Min-Cut Theorem',
    formula: 'max |f| = min c(S, T)',
    note: 'Maximum source-to-sink throughput equals the capacity of the tightest separating cut.',
    solverRoute: '/solver/special/network-flow',
  },
  {
    id: 'ps-pert-expected',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'PERT Expected Time & Variance',
    formula: 'tₑ = (a + 4m + b) / 6  ;  σ² = ((b − a) / 6)²',
    note: 'Beta-weighted 3-time estimate captures uncertainty across critical path project activities.',
    solverRoute: '/solver/special/project-scheduling',
  },
  {
    id: 'ps-cpm-crashing',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'CPM Project Crashing Slope',
    formula: 'Slope = (C(crash) − C(normal)) / (T(normal) − T(crash))',
    note: 'Compress active critical path bottlenecks with minimum marginal direct cost per period saved.',
    solverRoute: '/solver/special/project-scheduling',
  },

  // ── Operations Research (OPRE — Stochastic & Decision) ──
  {
    id: 'dp-bellman-backward',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Bellman Backward Recursion',
    formula: 'fₙ(s) = opt { c(s, x) + fₙ₊₁(x) }',
    note: 'Resolves sequential decisions from terminal stage N back to origin stage 1 via optimal substructure.',
    solverRoute: '/solver/or-2/dynamic-programming',
  },
  {
    id: 'dp-bellman-forward',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Bellman Forward Recursion',
    formula: 'fₙ(s) = opt { c(x, s) + fₙ₋₁(x) }',
    note: 'Propagates cumulative optimal states forward from origin stage 1 through terminal stage N.',
    solverRoute: '/solver/or-2/dynamic-programming',
  },
  {
    id: 'qt-littles-law',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: "Little's Law",
    formula: 'Lₛ = λ · Wₛ  ;  Lq = λ · Wq',
    note: 'Relates steady-state system inventory to effective arrival rate and mean sojourn time across queues.',
    solverRoute: '/solver/or-2/queueing',
  },
  {
    id: 'qt-md1',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'M/D/1 Deterministic Queue',
    formula: 'Lq = ρ² / [2(1 − ρ)]',
    note: 'Eliminating service variance cuts expected single-server queue length in half vs. M/M/1.',
    solverRoute: '/solver/or-2/queueing',
  },
  {
    id: 'qt-mg1-pk',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Pollaczek–Khinchine (M/G/1)',
    formula: 'Lq = (λ²σ² + ρ²) / [2(1 − ρ)]',
    note: 'Exact expected queue size increases linearly with service-time variance σ².',
    solverRoute: '/solver/or-2/queueing',
  },
  {
    id: 'qt-ggc-kingman',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Kingman / Allen–Cunneen (G/G/c)',
    formula: 'Wq ≈ [(Cₐ² + Cₛ²) / 2] · Wq(M/M/c)',
    note: 'Scales base M/M/c wait time by combined arrival and service squared coefficients of variation.',
    solverRoute: '/solver/or-2/queueing',
  },
  {
    id: 'mc-steady-state',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Markov Steady-State Equilibrium',
    formula: 'π P = π  ;  ∑ πᵢ = 1',
    note: 'Long-run state probabilities stabilize at the normalized left eigenvector of transition matrix P.',
    solverRoute: '/solver/or-2/markov-chains',
  },
  {
    id: 'ic-eoq-epq',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Economic Order & Production Quantity',
    formula: 'EOQ = √(2DK / h)  ;  EPQ = √(2DK / [h(1 − D/p)])',
    note: 'Balances fixed setup or ordering cost against per-unit holding cost over demand cycle length.',
    solverRoute: '/solver/or-2/inventory',
  },
  {
    id: 'dt-evpi',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Expected Value of Perfect Information',
    formula: 'EVPI = EVwPI − maxᵢ EMVᵢ',
    note: 'Upper bound on what a rational decision maker should pay for an error-free state forecast.',
    solverRoute: '/solver/or-2/decision-theory',
  },
  {
    id: 'gt-minimax',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Zero-Sum Minimax Equilibrium',
    formula: 'maxᵢ minⱼ aᵢⱼ ≤ v* ≤ minⱼ maxᵢ aᵢⱼ',
    note: 'Equalities indicate a pure saddle point; strict gaps require mixed-strategy LP / graphical play.',
    solverRoute: '/solver/or-2/game-theory',
  },
  {
    id: 'gp-deviational-goal',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Goal Programming Deviations',
    formula: '∑ aᵢⱼxⱼ + dᵢ⁻ − dᵢ⁺ = bᵢ  ;  dᵢ⁻ · dᵢ⁺ = 0',
    note: 'Balances competing targets by minimizing weighted or preemptive under- and over-achievement deviations.',
    solverRoute: '/solver/or-2/goal-programming',
  },
  {
    id: 'nlp-kkt-lagrange',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Lagrange & KKT Stationarity',
    formula: '∇f(x*) = ∑ λᵢ∇gᵢ(x*)  ;  λᵢgᵢ(x*) = 0',
    note: 'Complementary slackness ties binding constraint multipliers to stationary gradient optimality.',
    solverRoute: '/solver/or-2/nonlinear-programming',
  },
  {
    id: 'ahp-consistency-ratio',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'AHP Consistency Ratio (Saaty)',
    formula: 'CI = (λₘₐₓ − n) / (n − 1)  ;  CR = CI / RI < 0.10',
    note: 'Accepts pairwise comparison matrices when CR stays below 0.10, confirming transitive judgment consistency.',
    solverRoute: '/solver/ahp',
  },

  // ── Operations Management (17) ──
  {
    id: 'st-spt-wspt',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Single-Machine SPT & WSPT',
    formula: 'Sort by non-decreasing pᵢ (SPT) or pᵢ / wᵢ (WSPT)',
    note: 'Minimizes mean flow time F̄ (SPT) and weighted mean flow time ∑ wᵢFᵢ (WSPT) on one machine.',
    solverRoute: '/solver/om/scheduling-theory',
  },
  {
    id: 'st-johnsons-rule',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: "Johnson's 2-Machine Flow Shop",
    formula: 'min(t₁, t₂) on M₁ → Front  ;  on M₂ → Back',
    note: 'Constructs a permutation schedule that minimizes total makespan Cₘₐₓ across two serial machines.',
    solverRoute: '/solver/om/scheduling-theory',
  },
  {
    id: 'st-critical-ratio',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Critical Ratio Dispatching (CR)',
    formula: 'CRⱼ(t) = (dⱼ − t) / pⱼ  (dispatch smallest CR)',
    note: 'Dynamically prioritizes jobs furthest behind schedule (CR < 1) relative to remaining processing time.',
    solverRoute: '/solver/om/scheduling-theory',
  },
  {
    id: 'fl-centroid',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Center of Gravity (Centroid)',
    formula: 'x* = ∑(wᵢxᵢ) / ∑wᵢ  ;  y* = ∑(wᵢyᵢ) / ∑wᵢ',
    note: 'Locates a continuous hub by weighting facility coordinates proportionally to shipment volume.',
    solverRoute: '/solver/om/facility-location',
  },
  {
    id: 'fl-rectilinear-median',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Rectilinear (L₁) Weighted Median',
    formula: 'x*, y* at smallest coord where ∑ wᵢ ≥ (∑ W) / 2',
    note: 'Separates horizontal and vertical aisle travel to minimize grid-distance material flow cost.',
    solverRoute: '/solver/om/facility-location',
  },
  {
    id: 'ly-rpw-efficiency',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Line Balancing RPW Efficiency',
    formula: 'η = [∑ tᵢ / (N · C)] × 100%  ;  Delay = 100% − η',
    note: 'Evaluates workstation utilization against cycle time C after precedence-ranked task assignment.',
    solverRoute: '/solver/om/facility-layout',
  },
  {
    id: 'fc-exp-smoothing',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Exponential Smoothing & Tracking Signal',
    formula: 'Fₜ₊₁ = αAₜ + (1 − α)Fₜ  ;  TS = CFE / MAD',
    note: 'Weights recent demand exponentially while monitoring cumulative forecast bias against control limits.',
    solverRoute: '/solver/om/forecasting',
  },
  {
    id: 'cb-npv-bcr',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Net Present Value & Benefit–Cost Ratio',
    formula: 'BCR = [PV(B) − PV(D)] / [I₀ + PV(OM) − PV(S)] ≥ 1',
    note: 'Accepts projects whose discounted net benefits outweigh net lifecycle investment and operating costs.',
    solverRoute: '/solver/om/cost-benefit',
  },
  {
    id: 'lq-oee',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Overall Equipment Effectiveness (OEE)',
    formula: 'OEE = Availability × Performance × Quality',
    note: 'Captures Six Big Losses by multiplying scheduled uptime, run speed efficiency, and first-pass quality.',
    solverRoute: '/solver/om/lean-quality',
  },
  {
    id: 'lq-takt-time',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Lean Takt Time',
    formula: 'Takt = Available Production Time / Customer Demand',
    note: 'Sets the heartbeat production pace required to synchronize manufacturing output with customer pull.',
    solverRoute: '/solver/om/lean-quality',
  },
  {
    id: 'lq-kanban',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Kanban Container Sizing',
    formula: 'N = ⌈ D · L · (1 + S) / C ⌉',
    note: 'Determines the minimum pull-loop containers needed to cover lead-time demand plus safety buffer.',
    solverRoute: '/solver/om/lean-quality',
  },
  {
    id: 'lq-cpk',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Process Capability Index (Cₚₖ)',
    formula: 'Cₚₖ = min[ (USL − μ)/(3σ),  (μ − LSL)/(3σ) ]',
    note: 'Measures both process centering and spread relative to the nearest engineering specification limit.',
    solverRoute: '/solver/om/lean-quality',
  },
  {
    id: 'lq-spc-limits',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'SPC Control Limits (X̄–R / 3σ)',
    formula: 'UCL, LCL = CL ± 3σ  ;  X̄: X̄̄ ± A₂R̄',
    note: 'Separates common-cause process noise from assignable special-cause shifts beyond ±3σ bounds.',
    solverRoute: '/solver/om/lean-quality',
  },
  {
    id: 'ss-anova-f',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'One-Way ANOVA F-Statistic',
    formula: 'F = MS(between) / MS(within) = [SS(B)/(k−1)] / [SS(W)/(N−k)]',
    note: 'Tests equality of 3+ group means; large F with p < α rejects H₀ and confirms a significant factor effect.',
    solverRoute: '/solver/om/six-sigma',
  },
  {
    id: 'ss-gage-rr',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Gage R&R Measurement Variation (%GRR)',
    formula: 'GRR = √(EV² + AV²)  ;  %GRR = 100·(GRR / TV) < 10%',
    note: 'Combines repeatability (EV) and reproducibility (AV); AIAG requires %GRR < 10% for an acceptable measurement system.',
    solverRoute: '/solver/om/six-sigma',
  },
  {
    id: 'ss-doe-effect',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: '2ᵏ Factorial DOE Main Effect',
    formula: 'Effect(A) = ȳ(A+) − ȳ(A−)  ;  ŷ = b₀ + ∑ bᵢxᵢ',
    note: 'Contrasts high (+1) and low (−1) factor averages to quantify main effects and two-way interactions.',
    solverRoute: '/solver/om/six-sigma',
  },
  {
    id: 'tpm-weibull',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Weibull Reliability Function',
    formula: 'R(t) = exp( −(t / η)ᵝ )',
    note: 'Shape β < 1 models infant mortality, β ≈ 1 random failure, and β > 1 wear-out guiding preventive maintenance intervals.',
    solverRoute: '/solver/om/lean-quality',
  },
  // ── Ergonomics & Motion Study (8) ──
  {
    id: 'ergo-niosh-rwl',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Revised NIOSH Lifting Equation',
    formula: 'RWL = LC · HM · VM · DM · AM · FM · CM  ;  LI = Load / RWL',
    note: 'Recommended Weight Limit uses LC = 23 kg (51 lb); LI ≤ 1.0 indicates nominal risk while LI > 3.0 signals high risk.',
    solverRoute: '/solver/ergo/physical',
  },
  {
    id: 'ergo-murrell-rest',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: "Murrell's Rest Allowance",
    formula: 'R = [ (E − Eₘₐₓ) / (E − E₀) ] × 100%',
    note: 'Balances heavy physical work energy E against sustainable aerobic capacity Eₘₐₓ and basal metabolism E₀.',
    solverRoute: '/solver/ergo/physical',
  },
  {
    id: 'ergo-fitts-law',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: "Fitts's Law (Shannon Form)",
    formula: 'MT = a + b · log₂(D / W + 1)',
    note: 'Predicts rapid aimed movement time from target distance D and target width W via Index of Difficulty in bits.',
    solverRoute: '/solver/ergo/cognitive',
  },
  {
    id: 'ergo-hick-hyman',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Hick–Hyman Choice Reaction Time',
    formula: 'RT = a + b · H  ;  H = −∑ pᵢ log₂(pᵢ)',
    note: 'Reaction time grows linearly with stimulus entropy H; for n equal choices H = log₂(n) bits.',
    solverRoute: '/solver/ergo/cognitive',
  },
  {
    id: 'ergo-sdt-dprime',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Signal Detection Sensitivity (d′)',
    formula: 'd′ = z(H) − z(FA)  ;  c = −½[z(H) + z(FA)]',
    note: 'Separates true perceptual sensitivity d′ from operator response bias criterion c.',
    solverRoute: '/solver/ergo/cognitive',
  },
  {
    id: 'ergo-mtm1-tmu',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'MTM-1 TMU Conversion',
    formula: '1 TMU = 0.036 s = 0.0006 min  ;  ST = NT · (1 + A)',
    note: 'Standardizes predetermined motion elements into universal Time Measurement Units before applying allowances.',
    solverRoute: '/solver/ergo/motion-study',
  },
  {
    id: 'ergo-standard-time',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Normal & Standard Time',
    formula: 'NT = OT · (PR / 100)  ;  ST = NT · (1 + A)  or  NT / (1 − A)',
    note: 'Normalizes observed stopwatch readings with performance rating PR and personal, fatigue, and delay allowances.',
    solverRoute: '/solver/ergo/time-study',
  },
  {
    id: 'ergo-wright-learning',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: "Wright's Learning Curve",
    formula: 'Tₙ = T₁ · nᵇ  ;  b = ln(r) / ln(2)',
    note: 'Models repeatable task improvement where each doubling of cumulative output reduces unit time by learning rate r.',
    solverRoute: '/solver/ergo/time-study',
  },
  {
    id: 'ergo-nasa-tlx',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'NASA-TLX Weighted Workload',
    formula: 'TLX = (Σ rᵢ · wᵢ) / 15',
    note: 'Aggregates Mental, Physical, Temporal, Performance, Effort, and Frustration subscales across 15 pairwise comparisons.',
    solverRoute: '/solver/ergo/cognitive',
  },
  {
    id: 'ergo-anthropometry',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Anthropometric Percentile',
    formula: 'X(p) = μ + z(p) · σ',
    note: 'Sizes clearance to P95, reach to P5, and adjustable workstation ranges to [P5, P95].',
    solverRoute: '/solver/ergo/physical',
  },
  {
    id: 'ergo-l5s1-moment',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'L5/S1 Static Moment & Compression',
    formula: 'M = Wᵘ · rᵘ + Wˡ · rˡ  ;  Fᶜ = M / rᵐ + W cos θ',
    note: 'Compares lower-back disc compression against NIOSH Action Limit (3,400 N) and MPL (6,400 N).',
    solverRoute: '/solver/ergo/physical',
  },
  {
    id: 'ergo-therp-series',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'THERP Series Reliability',
    formula: 'R = ∏ (1 − HEPᵢ)',
    note: 'Estimates human-machine reliability across sequential operator tasks.',
    solverRoute: '/solver/ergo/cognitive',
  },
  {
    id: 'ergo-weber-fechner',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Weber–Fechner Law (JND)',
    formula: 'ΔI / I = k',
    note: 'Just-noticeable stimulus difference scales proportionally with background intensity I.',
    solverRoute: '/solver/ergo/cognitive',
  },
  {
    id: 'ergo-man-machine',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Worker–Machine Optimal Ratio',
    formula: 'N* = (L + M) / (L + W)',
    note: 'Balances load/unload L, machine run M, and walk W times to minimize unit cost.',
    solverRoute: '/solver/ergo/motion-study',
  },
  {
    id: 'ergo-noise-twa',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Decibel Addition & Noise Dose',
    formula: 'SPL = 10 log₁₀ Σ antilog(Lᵢ / 10)  ;  D = 100 Σ (Cᵢ / Tᵢ)',
    note: 'Evaluates concurrent sound sources and 8-hr compliance using 3 dB (ISO/NIOSH) or 5 dB (OSHA/OSHS) exchange rates.',
    solverRoute: '/solver/ergo/bosh-env',
  },
  {
    id: 'ergo-wbgt',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'WBGT Heat Stress (ISO 7243)',
    formula: 'WBGTᵢₙ = 0.7 Tnw + 0.3 Tg  ;  WBGTₒᵤₜ = 0.7 Tnw + 0.2 Tg + 0.1 Ta',
    note: 'Determines safe work–rest cycles across light, moderate, heavy, and very heavy metabolic loads.',
    solverRoute: '/solver/ergo/bosh-env',
  },
  {
    id: 'ergo-lumen-method',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Lumen Method (ISO 8995-1)',
    formula: 'N = ⌈(E · A) / (n · Φ · CU · MF)⌉',
    note: 'Calculates required luminaires to achieve target work-plane illuminance E (lux).',
    solverRoute: '/solver/ergo/bosh-env',
  },
  {
    id: 'ergo-vibration-a8',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Daily Vibration Exposure A(8)',
    formula: 'A(8) = aᵥ √(T / 8)',
    note: 'Compares 8-hr normalized HAV (ISO 5349) and WBV (ISO 2631) vibration against EAV and ELV limits.',
    solverRoute: '/solver/ergo/bosh-env',
  },
  {
    id: 'ergo-bosh-fr-sr',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'BOSH Frequency & Severity Rates',
    formula: 'FR = (Injuries × 10⁶) / Man-Hours  ;  SR = (Lost Days × 10⁶) / Man-Hours',
    note: 'DOLE OSHS disabling injury tracking alongside OSHA TRIR/DART (per 200,000 hrs).',
    solverRoute: '/solver/ergo/bosh-env',
  },
  // ── 17th CIE IE/OR/OM/Ergo Additions ──
  // OPMA — Engineering Economics & Accounting
  {
    id: 'opma-econ-compound-amount',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Compound Amount Factor (F/P)',
    formula: 'F = P (1 + i)ⁿ',
    note: 'Single-payment future value of present sum P compounded over n periods at rate i.',
  },
  {
    id: 'opma-econ-present-worth',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Present Worth Factor (P/F)',
    formula: 'P = F / (1 + i)ⁿ = F (1 + i)⁻ⁿ',
    note: 'Discounts a future cash flow F back to present value over n compounding periods.',
  },
  {
    id: 'opma-econ-uniform-series',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Uniform Series Factors (P/A, A/P)',
    formula: 'P = A [(1 + i)ⁿ − 1] / [i(1 + i)ⁿ]  ;  A = P [i(1 + i)ⁿ] / [(1 + i)ⁿ − 1]',
    note: 'Converts between an equal end-of-period annuity A and its present worth P.',
  },
  {
    id: 'opma-econ-effective-rate',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Effective Annual Interest Rate',
    formula: 'i_eff = (1 + r / m)ᵐ − 1',
    note: 'True annual yield for nominal rate r compounded m times per year (continuous: eʳ − 1).',
  },
  {
    id: 'opma-econ-capitalized-cost',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Capitalized Cost (Perpetuity)',
    formula: 'P = A / i',
    note: 'Present worth of a perpetual uniform annual cost A at periodic interest rate i (n → ∞).',
  },
  {
    id: 'opma-econ-depreciation-sl-ddb',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Straight-Line & DDB Depreciation',
    formula: 'SL: dₜ = (B − S) / N  ;  DDB: dₜ = (2 / N) · BVₜ₋₁',
    note: 'SL allocates equal annual cost; DDB accelerates write-off at twice the SL rate without exceeding salvage S.',
  },
  {
    id: 'opma-econ-breakeven',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Break-Even Quantity (CVP)',
    formula: 'Q_BE = FC / (p − v)',
    note: 'Minimum units where revenue covers fixed cost FC and variable cost v per unit (p − v = contribution margin).',
  },
  {
    id: 'opma-acct-liquidity-turnover',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Current, Quick & Inventory Turnover Ratios',
    formula: 'CR = CA / CL  ;  QR = (CA − Inv) / CL  ;  IT = COGS / Avg Inv',
    note: 'Core CIE liquidity and inventory efficiency ratios from the balance sheet and income statement.',
  },
  // OPMA — Supply Chain & Logistics
  {
    id: 'opma-sc-newsvendor',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Newsvendor Critical Fractile',
    formula: 'F(Q*) = Cᵤ / (Cᵤ + Cₒ)',
    note: 'Optimal single-period order quantity balances underage cost Cᵤ against overage cost Cₒ.',
  },
  {
    id: 'opma-sc-safety-stock',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Safety Stock (Constant Lead Time)',
    formula: 'SS = z · σ_d · √L',
    note: 'Buffer inventory protecting against demand variability σ_d over lead time L at service factor z.',
  },
  {
    id: 'opma-sc-cash-to-cash',
    course: 'OPMA · OPERATIONS MANAGEMENT',
    topic: 'Cash-to-Cash Cycle Time & DOI',
    formula: 'C2C = DIO + DSO − DPO  ;  DOI = (Avg Inv / COGS) × 365',
    note: 'Measures days cash is tied up across inventory, receivables, and payables.',
  },
  // OPRE — System Simulation
  {
    id: 'opre-sim-inverse-transform',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Inverse Transform Sampling',
    formula: 'X = F⁻¹(U),  U ~ Uniform(0, 1)',
    note: 'Generates random variates from any invertible CDF F (e.g., Exponential: X = −(1/λ) ln(1 − U)).',
  },
  {
    id: 'opre-sim-lcg',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Linear Congruential Generator (LCG)',
    formula: 'Xₙ₊₁ = (a Xₙ + c) mod m  ;  Uₙ = Xₙ / m',
    note: 'Classic pseudorandom number recurrence parameterized by multiplier a, increment c, and modulus m.',
  },
  {
    id: 'opre-sim-replications',
    course: 'OPRE · OPERATIONS RESEARCH',
    topic: 'Simulation Replication Sample Size',
    formula: 'n = (z_{α/2} · s / h)²',
    note: 'Estimates independent replications needed to achieve confidence-interval half-width h.',
  },
  // ERGO — Safety & Risk Management
  {
    id: 'ergo-safety-osha-trir',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'OSHA Incidence Rate (TRIR)',
    formula: 'TRIR = (Recordable Cases × 200,000) / Total Hours Worked',
    note: 'Standardizes recordable injury/illness count per 100 full-time equivalent workers per year.',
  },
  {
    id: 'ergo-safety-fmea-rpn',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'FMEA Risk Priority Number (RPN)',
    formula: 'RPN = S × O × D',
    note: 'Prioritizes failure modes by Severity (S), Occurrence (O), and Detection (D), each scored 1–10.',
  },
  {
    id: 'ergo-safety-reliability',
    course: 'ERGONOMICS & MOTION STUDY',
    topic: 'Series & Parallel System Reliability',
    formula: 'Rₛ = ∏ Rᵢ  ;  Rₚ = 1 − ∏ (1 − Rᵢ)',
    note: 'Series systems fail if any component fails; parallel redundancy succeeds if at least one works.',
  },
];

function persistLastFormulaId(id) {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(LAST_FORMULA_STORAGE_KEY, id);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function getNextRandomFormula(excludeId = null) {
  const pool =
    excludeId && FORMULA_BANK.length > 1
      ? FORMULA_BANK.filter((item) => item.id !== excludeId)
      : FORMULA_BANK;
  const chosen = pool[Math.floor(Math.random() * pool.length)] || FORMULA_BANK[0];
  persistLastFormulaId(chosen.id);
  return chosen;
}

export function getInitialHomeFormula() {
  let lastId = null;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      lastId = window.sessionStorage.getItem(LAST_FORMULA_STORAGE_KEY);
    }
  } catch {
    lastId = null;
  }
  return getNextRandomFormula(lastId);
}

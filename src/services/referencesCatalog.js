/**
 * referencesCatalog.js
 * Curated directory of official textbooks, online optimization solvers,
 * and open academic/documentation resources for Operations Research (OPRE)
 * and Operations Management (OPMA).
 */

import { matchesSearchQuery, scoreSearchMatch } from './searchMatcher.js';

export const REFERENCE_CATEGORIES = [
  { id: 'ALL', label: 'ALL' },
  { id: 'BOOKS', label: 'REFERENCE BOOKS' },
  { id: 'SOLVERS', label: 'SOFTWARES & WEBAPPS' },
  { id: 'COURSES', label: 'OPEN COURSES & DOCS' },
];

export const REFERENCE_COURSES = [
  { id: 'ALL', label: 'ALL' },
  { id: 'OPRE', label: 'OPRE' },
  { id: 'OPMA', label: 'OPMA' },
  { id: 'ERGO', label: 'ERGO' },
  { id: 'VISUALS', label: 'VISUALS' },
];

export const REFERENCES_CATALOG = [
  { id: 'openstax-statistics', title: 'Introductory Statistics', authorOrOrg: 'OpenStax', category: 'BOOKS', courses: ['OPRE', 'OPMA'], summary: 'Free textbook covering descriptive statistics, probability, inference, correlation, and regression.', url: 'https://openstax.org/details/books/introductory-statistics', tags: ['Statistics', 'Probability', 'Regression'] },
  { id: 'openintro-statistics', title: 'OpenIntro Statistics', authorOrOrg: 'OpenIntro', category: 'BOOKS', courses: ['OPRE', 'OPMA'], summary: 'Free open textbook on statistical reasoning, inference, and regression.', url: 'https://www.openintro.org/book/os/', tags: ['Statistics', 'Inference', 'Open textbook'] },
  { id: 'jasp', title: 'JASP', authorOrOrg: 'JASP Team', category: 'SOLVERS', courses: ['OPRE', 'OPMA'], summary: 'Free, open-source statistical analysis software with a spreadsheet interface.', url: 'https://jasp-stats.org/', tags: ['Statistics', 'Bayesian', 'ANOVA', 'Regression'] },
  { id: 'jamovi', title: 'jamovi', authorOrOrg: 'jamovi project', category: 'SOLVERS', courses: ['OPRE', 'OPMA'], summary: 'Free and open statistical software built on R.', url: 'https://www.jamovi.org/', tags: ['Statistics', 'R', 'Open source'] },
  { id: 'r-rstudio', title: 'R & RStudio', authorOrOrg: 'R Project and Posit', category: 'SOLVERS', courses: ['OPRE', 'OPMA'], summary: 'Open-source language and IDE for statistical computing.', url: 'https://posit.co/download/rstudio-desktop/', tags: ['Statistics', 'Regression', 'Open source'] },
  { id: 'opensolver', title: 'OpenSolver', authorOrOrg: 'OpenSolver project', category: 'SOLVERS', courses: ['OPRE'], summary: 'Open-source optimization add-in for Excel.', url: 'https://opensolver.org/', tags: ['Optimization', 'Linear programming'] },
  { id: 'ortools', title: 'Google OR-Tools', authorOrOrg: 'Google', category: 'SOLVERS', courses: ['OPRE'], summary: 'Open-source optimization tools for routing, scheduling, and linear/integer programming.', url: 'https://developers.google.com/optimization', tags: ['Optimization', 'Routing', 'Scheduling'] },
  { id: 'pulp-scipy', title: 'PuLP / SciPy', authorOrOrg: 'COIN-OR and SciPy communities', category: 'SOLVERS', courses: ['OPRE'], summary: 'Open-source Python packages for optimization and scientific computing.', url: 'https://scipy.org/', tags: ['Optimization', 'Statistics', 'Python'] },
  { id: 'jaamsim', title: 'JaamSim', authorOrOrg: 'JaamSim project', category: 'SOLVERS', courses: ['OPRE', 'OPMA'], summary: 'Open-source discrete-event simulation software.', url: 'https://jaamsim.com/', tags: ['Simulation', 'Queueing'] },
  { id: 'octave', title: 'GNU Octave', authorOrOrg: 'GNU Project', category: 'SOLVERS', courses: ['OPRE'], summary: 'Open-source numerical computing environment.', url: 'https://octave.org/', tags: ['Numerical methods', 'Statistics'] },
  // ─── CIE REVIEW ADDITIONS (#31–#34) ───
  { id: 'mathalino-engineering-economy', title: 'MATHalino – Engineering Economy', authorOrOrg: 'MATHalino', category: 'COURSES', courses: ['OPMA'], summary: 'Free Philippine-focused engineering reviewer: cash flow diagrams, present economy, depreciation (incl. SOYD), depletion, bonds, nominal vs. effective rates, and worked forum problems.', url: 'https://mathalino.com/reviewer/engineering-economy/engineering-economy', tags: ['Engineering Economy', 'CIE Review', 'Depreciation', 'Free'] },
  { id: 'opscalculators-engineering-economics', title: 'OpsCalculators – Engineering Economics', authorOrOrg: 'OpsCalculators', category: 'SOLVERS', courses: ['OPMA'], summary: 'Free, no-sign-up suite of 6 calculators (NPV, IRR/MIRR, Payback/Discounted Payback, Annual Worth/EAC, Depreciation, Break-Even/CVP) with worked examples and charts.', url: 'https://opscalculators.com/engineering-economics/', tags: ['Engineering Economy', 'NPV', 'IRR', 'Break-even', 'Free'] },
  { id: 'tvm-calculator', title: 'TVM Calculator', authorOrOrg: 'BAII Plus Financial Calculator', category: 'SOLVERS', courses: ['OPMA'], summary: 'Free online time-value-of-money solver for PV, FV, PMT, N, I/Y with END/BEGIN annuities, mismatched P/Y and C/Y, cash-flow timelines, and amortization schedules.', url: 'https://baiiplusfinancialcalculator.com/tvmcalculator', tags: ['Financial Math', 'TVM', 'Annuity', 'Free'] },
  { id: 'engineering-toolbox', title: 'The Engineering ToolBox', authorOrOrg: 'The Engineering ToolBox', category: 'COURSES', courses: ['OPRE', 'OPMA', 'ERGO'], summary: 'Free reference library of formulas, property tables, unit conversions, and quick calculators for mechanics, thermodynamics, materials, and HVAC/piping (CIE Appendix I & II technical lookup).', url: 'https://www.engineeringtoolbox.com/', tags: ['Engineering', 'Formulas', 'Unit conversion', 'CIE Review', 'Free'] },
  { id: 'brainscape', title: 'Brainscape', authorOrOrg: 'Brainscape', category: 'SOLVERS', courses: ['OPRE', 'OPMA', 'ERGO'], summary: 'Web/mobile flashcards with 1–5 confidence-based spaced repetition, free unlimited deck creation, and link-sharing.', url: 'https://www.brainscape.com/', tags: ['Flashcards', 'Spaced repetition', 'Active recall'] },
  { id: 'anki', title: 'Anki', authorOrOrg: 'Anki (open source)', category: 'SOLVERS', courses: ['OPRE', 'OPMA', 'ERGO'], summary: 'Free open-source spaced-repetition flashcards on desktop/web/Android using the FSRS scheduling algorithm.', url: 'https://apps.ankiweb.net/', tags: ['Flashcards', 'Spaced repetition', 'FSRS', 'Open source'] },
  { id: 'remnote', title: 'RemNote', authorOrOrg: 'RemNote', category: 'SOLVERS', courses: ['OPRE', 'OPMA', 'ERGO'], summary: 'Note-taking app that turns notes into spaced-repetition flashcards for conceptual review (terminologies, ethics, information systems).', url: 'https://www.remnote.com/', tags: ['Flashcards', 'Notes', 'Spaced repetition'] },
  { id: 'knowt', title: 'Knowt', authorOrOrg: 'Knowt', category: 'SOLVERS', courses: ['OPRE', 'OPMA', 'ERGO'], summary: 'Free Quizlet alternative with flashcards, notes-to-cards, and practice tests.', url: 'https://knowt.com/', tags: ['Flashcards', 'Practice tests', 'Free'] },
  { id: 'goconqr-fe-industrial', title: 'GoConqr – FE Industrial & Systems', authorOrOrg: 'GoConqr', category: 'SOLVERS', courses: ['OPRE', 'OPMA', 'ERGO'], summary: 'Timed mock-exam practice for FE Industrial & Systems (CIE-adjacent). Free starter questions are available; the full question bank is a paid upgrade.', url: 'https://www.goconqr.com/', tags: ['Mock exam', 'Timed practice', 'FE Exam', 'Freemium'] },
  { id: 'ncees-exam-prep', title: 'NCEES Exam Prep – FE Industrial & Systems', authorOrOrg: 'NCEES', category: 'SOLVERS', courses: ['OPRE', 'OPMA', 'ERGO'], summary: 'Official paid timed computer-based-test (CBT) practice exams for the FE Industrial & Systems exam; closest simulation of exam-day conditions.', url: 'https://ncees.org/exams/study-materials/', tags: ['Mock exam', 'Timed practice', 'FE Exam', 'Paid'] },
  // ─── REFERENCE BOOKS ───
  {
    id: 'hillier-lieberman',
    title: 'Introduction to Operations Research',
    authorOrOrg: 'Frederick S. Hillier & Gerald J. Lieberman · McGraw-Hill',
    category: 'BOOKS',
    courses: ['OPRE'],
    summary:
      'Classic foundational textbook covering simplex LP, duality, sensitivity analysis, integer programming, network flows, dynamic programming, queueing theory, and Markov chains.',
    url: 'https://www.mheducation.com/highered/product/introduction-operations-research-hillier-lieberman/M9781260575873.html',
    tags: ['Simplex', 'LP/IP', 'Sensitivity', 'Dynamic Programming', 'Queueing', 'Markov'],
  },
  {
    id: 'taha-or',
    title: 'Operations Research: An Introduction',
    authorOrOrg: 'Hamdy A. Taha · Pearson',
    category: 'BOOKS',
    courses: ['OPRE'],
    summary:
      'Step-by-step coverage of Big-M, Dual Simplex, Transportation, Assignment, PERT/CPM, Goal Programming, Game Theory, Decision Analysis, and stochastic models.',
    url: 'https://www.pearson.com/en-us/subject-catalog/p/operations-research-an-introduction/P200000003373',
    tags: ['Big-M', 'Transportation', 'PERT/CPM', 'Goal Programming', 'Game Theory'],
  },
  {
    id: 'winston-or',
    title: 'Operations Research: Applications and Algorithms',
    authorOrOrg: 'Wayne L. Winston · Cengage',
    category: 'BOOKS',
    courses: ['OPRE'],
    summary:
      'Applied formulation and algorithmic reference spanning LP, Branch & Bound, Cutting Planes, Inventory models, Nonlinear Programming, KKT conditions, and queueing systems.',
    url: 'https://www.cengage.com/c/ebook-operations-research-applications-and-algorithms-4e-winston/9780357337769/',
    tags: ['Branch & Bound', 'Cutting Plane', 'Inventory', 'NLP', 'KKT'],
  },
  {
    id: 'heizer-render-munson',
    title: 'Operations Management: Sustainability and Supply Chain Management',
    authorOrOrg: 'Jay Heizer, Barry Render & Chuck Munson · Pearson',
    category: 'BOOKS',
    courses: ['OPMA'],
    summary:
      'Comprehensive OM text covering forecasting, facility location, process & assembly-line layout balancing, job scheduling, lean operations, TPM, and quality control.',
    url: 'https://www.pearson.com/en-us/subject-catalog/p/operations-management-sustainability-and-supply-chain-management/P200000009096',
    tags: ['Forecasting', 'Location', 'Layout', 'Scheduling', 'Lean', 'SPC'],
  },
  {
    id: 'stevenson-om',
    title: 'Operations Management',
    authorOrOrg: 'William J. Stevenson · McGraw-Hill',
    category: 'BOOKS',
    courses: ['OPMA'],
    summary:
      'Core production and operations management reference for aggregate planning, EOQ/EPQ inventory control, Johnson’s flow-shop rule, process capability (Cp/Cpk), and control charts.',
    url: 'https://www.mheducation.com/highered/product/operations-management-stevenson/M9781260238891.html',
    tags: ['Aggregate Planning', 'Scheduling', 'Capability', 'Kanban', 'OEE'],
  },
  {
    id: 'blank-tarquin',
    title: 'Engineering Economy',
    authorOrOrg: 'Leland Blank & Anthony Tarquin · McGraw-Hill',
    category: 'BOOKS',
    courses: ['OPMA'],
    summary:
      'Standard engineering economics reference for time-value-of-money, NPV/PW, Annual Worth, Rate of Return (IRR), Benefit–Cost Ratio (BCR), incremental ΔB/ΔC, and sensitivity analysis.',
    url: 'https://www.mheducation.com/highered/product/engineering-economy-blank-tarquin/M9781260083255.html',
    tags: ['NPV', 'IRR', 'BCR', 'Payback', 'Cost-Benefit'],
  },
  {
    id: 'boyd-vandenberghe',
    title: 'Convex Optimization (Open Edition)',
    authorOrOrg: 'Stephen Boyd & Lieven Vandenberghe · Stanford University',
    category: 'BOOKS',
    courses: ['OPRE'],
    summary:
      'Free open-access textbook on convex sets, quadratic & nonlinear optimization, Lagrangian duality, KKT optimality conditions, and interior-point methods.',
    url: 'https://web.stanford.edu/~boyd/cvxbook/',
    tags: ['Convexity', 'Lagrange', 'KKT', 'Nonlinear Programming', 'Open Access'],
  },
  {
    id: 'vanderbei-lp',
    title: 'Linear Programming: Foundations and Extensions',
    authorOrOrg: 'Robert J. Vanderbei · Princeton University',
    category: 'BOOKS',
    courses: ['OPRE'],
    summary:
      'Rigorous treatment of simplex geometry, primal-dual theory, sensitivity analysis, network simplex, and integer formulations hosted on the author’s Princeton book page.',
    url: 'https://vanderbei.princeton.edu/LPbook/',
    tags: ['Simplex', 'Duality', 'Sensitivity', 'Network Flow'],
  },
  {
    id: 'rother-shook-vsm',
    title: 'Learning to See',
    authorOrOrg: 'Mike Rother & John Shook · Lean Enterprise Institute',
    category: 'BOOKS',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Canonical Value Stream Mapping (VSM) workbook covering Takt time, Pacemaker, Heijunka, Supermarkets, and Current/Future-State mapping.',
    url: 'https://books.google.com/books?vid=ISBN9780966784305',
    tags: ['VSM', 'Takt Time', 'Heijunka', 'Supermarket', 'Lean'],
  },
  {
    id: 'tompkins-facilities-planning',
    title: 'Facilities Planning',
    authorOrOrg: 'James A. Tompkins, John A. White, Yavuz A. Bozer & J. M. A. Tanchoco · Wiley',
    category: 'BOOKS',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Industrial Engineering standard for Muther Activity Relationship (REL) Charts, Systematic Layout Planning (SLP), From–To charts, and CRAFT layout optimization.',
    url: 'https://www.wiley.com/en-us/Facilities+Planning%2C+4th+Edition-p-9780470444047',
    tags: ['REL Chart', 'SLP', 'CRAFT', 'From-To', 'Facility Layout'],
  },
  {
    id: 'hopp-spearman-factory-physics',
    title: 'Factory Physics',
    authorOrOrg: 'Wallace J. Hopp & Mark L. Spearman · Waveland Press',
    category: 'BOOKS',
    courses: ['OPRE', 'OPMA'],
    summary:
      'Connects queueing theory (Little’s Law, Kingman’s VUT equation) with WIP, lead time, bottlenecks, and Lean pull/CONWIP systems.',
    url: 'https://www.waveland.com/browse.php?t=608',
    tags: ['Factory Physics', 'Queueing', 'WIP', 'CONWIP', 'Lead Time'],
  },
  {
    id: 'montgomery-sqc',
    title: 'Introduction to Statistical Quality Control',
    authorOrOrg: 'Douglas C. Montgomery · Wiley',
    category: 'BOOKS',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Authoritative textbook covering Six Sigma DMAIC, SPC control charts (X̄–R, I–MR, p, c, u), process capability (Cp/Cpk, Pp/Ppk), Gage R&R measurement system analysis, ANOVA, and factorial DOE.',
    url: 'https://www.wiley.com/en-us/Introduction+to+Statistical+Quality+Control%2C+8th+Edition-p-9781119399308',
    tags: ['Six Sigma', 'SPC', 'I-MR', 'u-Chart', 'Gage R&R', 'ANOVA', 'DOE'],
  },
  {
    id: 'tague-quality-toolbox',
    title: 'The Quality Toolbox',
    authorOrOrg: 'Nancy R. Tague · ASQ Quality Press',
    category: 'BOOKS',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Comprehensive handbook covering both the 7 Basic QC Tools (Fishbone, Pareto, SPC, Histogram, Scatter, Check Sheet) and the New 7 Management & Planning Tools (Affinity, Relations Digraph, Tree, Matrix, Prioritization, PDPC, Activity Network).',
    url: 'https://books.google.com/books?vid=ISBN9780873896399',
    tags: ['New 7 QC', '7 QC Tools', 'Affinity', 'PDPC', 'Matrix', 'Fishbone'],
  },
  {
    id: 'mizuno-new-7-qc',
    title: 'Management for Quality Improvement: The 7 New QC Tools',
    authorOrOrg: 'Shigeru Mizuno · Productivity Press',
    category: 'BOOKS',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Foundational reference defining the Seven Management and Planning Tools—Affinity Diagrams, Interrelationship Digraphs, Tree Diagrams, Matrix & Prioritization Grids, PDPC, and Arrow Diagrams.',
    url: 'https://www.routledge.com/Management-for-Quality-Improvement-The-7-New-QC-Tools/Mizuno/p/book/9780915299294',
    tags: ['New 7 QC', 'Affinity', 'Relations', 'Tree', 'PDPC', 'Prioritization'],
  },
  {
    id: 'hyndman-fpp3',
    title: 'Forecasting: Principles and Practice (FPP3 — Open Edition)',
    authorOrOrg: 'Rob J. Hyndman & George Athanasopoulos · OTexts',
    category: 'BOOKS',
    courses: ['OPMA'],
    summary:
      'Free open-access textbook covering moving averages, single and Holt exponential smoothing, multiplicative seasonality, regression forecasting, and error/bias accuracy metrics (MAD, MSE, RMSE, MAPE).',
    url: 'https://otexts.com/fpp3/',
    tags: ['Forecasting', 'Exponential Smoothing', 'Seasonality', 'MAPE', 'Open Access'],
  },
  {
    id: 'pinedo-scheduling',
    title: 'Scheduling: Theory, Algorithms, and Systems',
    authorOrOrg: 'Michael L. Pinedo · Springer',
    category: 'BOOKS',
    courses: ['OPMA', 'OPRE'],
    summary:
      'Canonical textbook for deterministic and stochastic scheduling—SPT, EDD, WSPT, Moore–Hodgson minimum tardy jobs, Johnson’s flow-shop rule, and parallel-machine LPT heuristics.',
    url: 'https://books.google.com/books?vid=ISBN9783031059216',
    tags: ['Scheduling', 'SPT/EDD', 'Moore-Hodgson', 'Johnson Rule', 'LPT'],
  },
  {
    id: 'clemen-reilly-decisions',
    title: 'Making Hard Decisions',
    authorOrOrg: 'Robert T. Clemen & Terence Reilly · Cengage',
    category: 'BOOKS',
    courses: ['OPRE', 'VISUALS'],
    summary:
      'Standard decision-analysis reference covering decision trees, expected monetary value (EMV), expected opportunity loss (EOL), EVPI, and decision-making under risk and uncertainty.',
    url: 'https://www.cengage.com/c/making-hard-decisions-with-decisiontools-3e-clemen-reilly/9780538797573/',
    tags: ['Decision Tree', 'EMV', 'EVPI', 'Risk', 'Uncertainty'],
  },
  {
    id: 'ahuja-network-flows',
    title: 'Network Flows: Theory, Algorithms, and Applications',
    authorOrOrg: 'Ravindra K. Ahuja, Thomas L. Magnanti & James B. Orlin · Pearson',
    category: 'BOOKS',
    courses: ['OPRE', 'VISUALS'],
    summary:
      'Authoritative text on shortest paths (Dijkstra), maximum flow / minimum cut (Ford–Fulkerson & Edmonds–Karp), transportation, assignment, and minimum-cost network flow algorithms.',
    url: 'https://www.pearson.com/en-us/subject-catalog/p/network-flows-theory-algorithms-and-applications/P200000003715/9780136175490',
    tags: ['Network Flow', 'Dijkstra', 'Max Flow', 'Transportation', 'Assignment'],
  },
  {
    id: 'shortle-gross-queueing',
    title: 'Fundamentals of Queueing Theory',
    authorOrOrg: 'John F. Shortle, James M. Thompson, Donald Gross & Carl M. Harris · Wiley',
    category: 'BOOKS',
    courses: ['OPRE'],
    summary:
      'Comprehensive reference for Markovian (M/M/1, M/M/s, M/M/1/K, M/M/s/K), deterministic (M/D/1), Pollaczek–Khinchine (M/G/1), Erlang-k, and G/G/c queueing systems.',
    url: 'https://www.wiley.com/en-us/Fundamentals+of+Queueing+Theory%2C+5th+Edition-p-9781118943526',
    tags: ['Queueing', 'M/M/s', 'M/G/1', 'Erlang', 'G/G/c'],
  },
  {
    id: 'saaty-ahp',
    title: 'Decision Making for Leaders: The Analytic Hierarchy Process for Decisions in a Complex World',
    authorOrOrg: 'Thomas L. Saaty · RWS Publications',
    category: 'BOOKS',
    courses: ['OPRE', 'OPMA', 'VISUALS'],
    summary:
      'Definitive guide to the Analytic Hierarchy Process (AHP), Saaty 1–9 fundamental pairwise comparison scale, eigenvector priority derivation, consistency ratios (CR < 0.10), and hierarchy synthesis.',
    url: 'https://www.rwspublications.com/books/ahp/decision-making-for-leaders/',
    tags: ['AHP', 'Pairwise Comparison', 'Saaty Scale', 'Consistency Ratio', 'Prioritization'],
  },
  {
    id: 'nakajima-tpm',
    title: 'Introduction to TPM: Total Productive Maintenance',
    authorOrOrg: 'Seiichi Nakajima · Productivity Press / Routledge',
    category: 'BOOKS',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Foundational TPM reference introducing Overall Equipment Effectiveness (OEE), Six Big Losses, autonomous & preventive maintenance, SMED quick changeovers, and 5S workplace standardization.',
    url: 'https://www.routledge.com/search?kw=Nakajima+TPM',
    tags: ['TPM', 'OEE', 'Six Big Losses', 'SMED', '5S', 'Preventive Maintenance'],
  },
  {
    id: 'waters-niosh-1994',
    title: 'Applications Manual for the Revised NIOSH Lifting Equation',
    authorOrOrg: 'Thomas R. Waters, Vern Putz-Anderson & Arun Garg · NIOSH (DHHS Pub. 94-110)',
    category: 'BOOKS',
    courses: ['ERGO', 'VISUALS'],
    summary:
      'Official NIOSH ergonomic manual defining the Load Constant (23 kg / 51 lb), six task multipliers (HM, VM, DM, AM, FM, CM), Recommended Weight Limit (RWL), and Lifting Index (LI) risk bands.',
    url: 'https://www.cdc.gov/niosh/docs/94-110/',
    tags: ['NIOSH', 'RWL', 'Lifting Index', 'Physical Ergonomics', 'Manual Handling'],
  },
  {
    id: 'niebel-freivalds',
    title: "Methods, Standards, and Work Design",
    authorOrOrg: 'Benjamin W. Niebel & Andris Freivalds · McGraw-Hill',
    category: 'BOOKS',
    courses: ['ERGO', 'OPMA'],
    summary:
      'Classic industrial engineering textbook covering motion study, two-handed process charts, MTM-1/MOST predetermined motion times, stopwatch time study, allowances, work sampling, and learning curves.',
    url: 'https://www.mheducation.com/',
    tags: ['Motion Study', 'Time Study', 'MTM-1', 'Work Sampling', 'Learning Curve'],
  },
  {
    id: 'wickens-human-factors',
    title: 'An Introduction to Human Factors Engineering',
    authorOrOrg: 'Christopher D. Wickens, Justin G. Hollands, Simon Banbury & Raja Parasuraman · Routledge',
    category: 'BOOKS',
    courses: ['ERGO', 'VISUALS'],
    summary:
      "Authoritative text on cognitive ergonomics and human information processing including Signal Detection Theory (d′, β), Hick–Hyman Law, Fitts's Law, vigilance, and display/control compatibility.",
    url: 'https://www.routledge.com/An-Introduction-to-Human-Factors-Engineering/Wickens-Hollands-Banbury-Parasuraman/p/book/9780205796670',
    tags: ['Cognitive Ergonomics', 'Fitts Law', 'Hick-Hyman', 'Signal Detection', 'Human Factors'],
  },
  {
    id: 'groover-work-systems',
    title: 'Work Systems: The Methods, Measurement & Management of Work',
    authorOrOrg: 'Mikell P. Groover · Pearson',
    category: 'BOOKS',
    courses: ['ERGO', 'OPMA'],
    summary:
      'Practical engineering guide covering work systems, motion economy, predetermined time systems, direct time study, standard data, work sampling, and ergonomics workplace design.',
    url: 'https://www.pearson.com/',
    tags: ['Work Systems', 'MOST', 'Standard Time', 'Ergonomics', 'Methods Engineering'],
  },
  {
    id: 'sanders-mccormick',
    title: 'Human Factors in Engineering and Design',
    authorOrOrg: 'Mark S. Sanders & Ernest J. McCormick · McGraw-Hill',
    category: 'BOOKS',
    courses: ['ERGO'],
    summary:
      'Foundational reference covering anthropometry, biomechanics, physical workload, metabolic energy expenditure, human-machine displays, controls, and environmental ergonomics.',
    url: 'https://www.mheducation.com/',
    tags: ['Human Factors', 'Biomechanics', 'Metabolic Rest', 'Anthropometry', 'Ergonomics'],
  },
  {
    id: 'hart-staveland-nasa-tlx',
    title: 'Development of NASA-TLX (Task Load Index)',
    authorOrOrg: 'Sandra G. Hart & Lowell E. Staveland · Advances in Psychology (1988)',
    category: 'BOOKS',
    courses: ['ERGO'],
    summary:
      'Seminal methodology introducing the six-subscale subjective workload rating scale (Mental, Physical, Temporal, Performance, Effort, Frustration) and 15-pair weighting procedure.',
    url: 'https://humansystems.arc.nasa.gov/groups/tlx/',
    tags: ['NASA-TLX', 'Workload', 'Cognitive Ergonomics', 'Human Factors'],
  },
  {
    id: 'dole-bwc-oshs',
    title: 'Occupational Safety and Health Standards (OSHS) & BOSH Manual (RA 11058)',
    authorOrOrg: 'Department of Labor and Employment — Bureau of Working Conditions (Philippines)',
    category: 'BOOKS',
    courses: ['ERGO'],
    summary:
      'Philippine statutory workplace safety standards covering noise exposure limits, illumination, ventilation, industrial hygiene, chemical TLVs, and BOSH injury Frequency/Severity Rates.',
    url: 'https://bwc.dole.gov.ph/',
    tags: ['BOSH', 'DOLE', 'OSHS', 'RA 11058', 'Safety Metrics', 'TLV'],
  },
  {
    id: 'iso-11228',
    title: 'ISO 11228 (Parts 1–3): Ergonomics — Manual Handling',
    authorOrOrg: 'International Organization for Standardization (ISO)',
    category: 'BOOKS',
    courses: ['ERGO'],
    summary:
      'International standards for lifting and carrying (Part 1), pushing and pulling (Part 2), and handling of low loads at high frequency (Part 3).',
    url: 'https://www.iso.org/standard/76820.html',
    tags: ['ISO 11228', 'Manual Handling', 'NIOSH', 'Lifting', 'Ergonomics'],
  },
  {
    id: 'iso-7243-1999-8995',
    title: 'ISO 7243, ISO 1999 & ISO 8995-1: Heat Stress, Noise & Lighting',
    authorOrOrg: 'International Organization for Standardization (ISO)',
    category: 'BOOKS',
    courses: ['ERGO'],
    summary:
      'Core environmental ergonomics standards covering WBGT heat stress assessment (ISO 7243), occupational noise-induced hearing loss estimation (ISO 1999), and workplace lighting design (ISO 8995-1).',
    url: 'https://www.iso.org/standard/67188.html',
    tags: ['ISO 7243', 'WBGT', 'ISO 1999', 'Noise', 'ISO 8995-1', 'Lighting'],
  },
  {
    id: 'rula-reba-tools',
    title: 'RULA (1993) & REBA (2000) Postural Assessment Tools',
    authorOrOrg: 'Lynn McAtamney, E. Nigel Corlett & Sue Hignett · Applied Ergonomics',
    category: 'BOOKS',
    courses: ['ERGO'],
    summary:
      'Widely adopted observational screening methods for rapid upper-limb (RULA, 1–7) and entire-body (REBA, 1–15) musculoskeletal disorder risk evaluation.',
    url: 'https://www.sciencedirect.com/journal/applied-ergonomics',
    tags: ['RULA', 'REBA', 'Posture', 'MSD', 'Ergonomics'],
  },

  // ─── ONLINE SOLVERS & VISUALIZERS ───
  {
    id: 'phpsimplex',
    title: 'PHPSimplex',
    authorOrOrg: 'PHPSimplex · Web Optimization Tool',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE'],
    summary:
      'Interactive web solver for two-phase Simplex, Big-M, and 2-variable graphical linear programming with tableau-by-tableau verification.',
    url: 'https://www.phpsimplex.com/en/',
    tags: ['Simplex', 'Graphical LP', 'Two-Phase', 'Tableaus'],
  },
  {
    id: 'atozmath-or',
    title: 'ATOZMath — Operations Research',
    authorOrOrg: 'ATOZMath · Step-by-Step Calculators',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE'],
    summary:
      'Step-by-step online calculators covering Simplex, Dual Simplex, Transportation (NWCM/VAM), Assignment, Game Theory, PERT/CPM, and Queueing.',
    url: 'https://atozmath.com/default.aspx?q=or',
    tags: ['Simplex', 'Transportation', 'Assignment', 'Game Theory', 'PERT/CPM'],
  },
  {
    id: 'neos-server',
    title: 'NEOS Server',
    authorOrOrg: 'University of Wisconsin–Madison · Optimization Service',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE'],
    summary:
      'Free internet-based service for solving large-scale LP, MILP, nonlinear, and stochastic optimization problems with state-of-the-art academic and commercial solvers.',
    url: 'https://neos-server.org/neos/',
    tags: ['LP', 'MILP', 'NLP', 'AMPL', 'GAMS'],
  },
  {
    id: 'desmos',
    title: 'Desmos Graphing Calculator',
    authorOrOrg: 'Desmos · Interactive Geometry & Plotting',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE'],
    summary:
      'Fast browser-based graphing tool ideal for plotting 2D LP feasible regions, half-space inequalities, iso-profit lines, and parabolic/quadratic curves.',
    url: 'https://www.desmos.com/calculator',
    tags: ['Feasible Region', '2D Plotting', 'Inequalities', 'Parabolic'],
  },
  {
    id: 'wolframalpha',
    title: 'Wolfram|Alpha',
    authorOrOrg: 'Wolfram Research · Computational Knowledge Engine',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'OPRE', 'OPMA'],
    summary:
      'Symbolic and numeric computation engine for linear optimization, matrix powers, steady-state Markov eigenvectors, derivatives, Lagrange multipliers, and statistics.',
    url: 'https://www.wolframalpha.com/',
    tags: ['Calculus', 'Matrix', 'Lagrange', 'Eigenvalues', 'Statistics'],
  },
  {
    id: 'graph-online',
    title: 'Graph Online',
    authorOrOrg: 'Graph Online · Network & Graph Visualizer',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE'],
    summary:
      'Interactive browser canvas to construct directed/weighted graphs and visualize shortest paths, maximum flows, spanning trees, and stagecoach networks.',
    url: 'https://graphonline.top/en/',
    tags: ['Shortest Path', 'Dijkstra', 'Max Flow', 'Graphs', 'Stagecoach'],
  },
  {
    id: 'minitab',
    title: 'Minitab',
    authorOrOrg: 'Minitab · Statistical & Quality Software',
    category: 'SOLVERS',
    platform: 'DESKTOP',
    courses: ['OPMA', 'OPRE'],
    summary:
      'Industry-standard statistical and Six Sigma software for SPC control charts, process capability (Cp/Cpk), regression, time-series forecasting, and reliability analysis.',
    url: 'https://www.minitab.com/',
    tags: ['SPC', 'Capability', 'Six Sigma', 'Forecasting', 'Statistics'],
  },
  {
    id: 'pom-qm',
    title: 'POM-QM for Windows',
    authorOrOrg: 'Howard J. Weiss · Pearson Education',
    category: 'SOLVERS',
    platform: 'DESKTOP',
    courses: ['OPRE', 'OPRE', 'OPMA'],
    summary:
      'Classic academic decision-sciences and operations management software covering LP/IP, transportation, assignment, PERT/CPM, queueing, inventory, scheduling, layout, and forecasting.',
    url: 'https://www.pearson.com/en-us/subject-catalog/p/pom-qm-for-windows/P200000006019',
    tags: ['LP/IP', 'PERT/CPM', 'Queueing', 'Inventory', 'Scheduling'],
  },
  {
    id: 'warteschlangensimulator',
    title: 'Warteschlangensimulator',
    authorOrOrg: 'Alexander Herzog · Open-Source Queueing Simulator',
    category: 'SOLVERS',
    platform: 'DESKTOP',
    courses: ['OPRE'],
    summary:
      'Open-source queueing theory calculator and discrete-event simulator supporting M/M/1, M/M/s, M/G/1, G/G/c, Erlang distributions, and visual queueing network models.',
    url: 'https://a-herzog.github.io/Warteschlangensimulator/',
    tags: ['Queueing', 'M/M/s', 'Simulation', 'Erlang', 'Open Source'],
  },
  {
    id: 'emathhelp',
    title: 'eMathHelp',
    authorOrOrg: 'eMathHelp · Step-by-Step Math & LP Calculators',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE'],
    summary:
      'Free step-by-step web calculators for Simplex, Big-M, and Two-Phase linear programming alongside matrix algebra, derivatives, and multivariable optimization tools.',
    url: 'https://www.emathhelp.net/calculators/linear-programming/simplex-calculator/',
    tags: ['Simplex', 'Big-M', 'Two-Phase', 'Matrices', 'Calculus'],
  },
  {
    id: 'pmcalculators',
    title: 'PMCalculators',
    authorOrOrg: 'PMCalculators · Project Management Calculators',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'OPMA'],
    summary:
      'Online project management calculators for PERT three-point estimates, CPM critical path and float analysis, earned value metrics, and schedule variance.',
    url: 'https://www.pmcalculators.com/',
    tags: ['PERT/CPM', 'Critical Path', 'Project Scheduling', 'Float'],
  },
  {
    id: 'geogebra-3d',
    title: 'GeoGebra 3D Calculator',
    authorOrOrg: 'GeoGebra',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'OPRE', 'VISUALS'],
    summary:
      'Interactive 3D graphing calculator for plotting 3D LP polytopes, half-space planes, and 3D nonlinear optimization surfaces.',
    url: 'https://www.geogebra.org/3d',
    tags: ['3D Graphing', 'Polytope', 'NLP Surface', '3D Optimization'],
  },
  {
    id: 'visualgo',
    title: 'VisuAlgo',
    authorOrOrg: 'National University of Singapore',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'VISUALS'],
    summary:
      'Step-by-step interactive algorithm animations for Dijkstra’s Shortest Path, Max-Flow/Min-Cut, and graph traversals.',
    url: 'https://visualgo.net/',
    tags: ['Dijkstra', 'Max Flow', 'Min Cut', 'Graph Algorithms'],
  },
  {
    id: 'google-or-tools',
    title: 'Google OR-Tools',
    authorOrOrg: 'Google · Open-Source Optimization Suite',
    category: 'COURSES',
    courses: ['OPRE', 'OPRE', 'OPMA'],
    summary:
      'Open-source optimization library and guides for LP, MIP, Assignment, Network Flows, Routing, and CP-SAT Scheduling.',
    url: 'https://developers.google.com/optimization',
    tags: ['LP/MIP', 'Network Flows', 'Routing', 'CP-SAT', 'Scheduling'],
  },
  {
    id: 'diagrams-net',
    title: 'diagrams.net (draw.io)',
    authorOrOrg: 'JGraph · Free Open-Source Diagramming',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'OPMA', 'VISUALS'],
    summary:
      'Free browser diagram editor with built-in shape libraries for Value Stream Mapping, Flowcharts, Fishbone (Ishikawa), Decision Trees, and Facility Layouts.',
    url: 'https://app.diagrams.net/',
    tags: ['VSM', 'Fishbone', 'Decision Tree', 'Flowchart', 'Layout'],
  },
  {
    id: 'visual-paradigm-vsm',
    title: 'Visual Paradigm Online — VSM & Diagram Suite',
    authorOrOrg: 'Visual Paradigm',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Online Value Stream Mapping, PERT/CPM flowchart, Fishbone, and Lean diagramming templates.',
    url: 'https://online.visual-paradigm.com/diagrams/features/value-stream-mapping-software/',
    tags: ['VSM', 'PERT/CPM', 'Fishbone', 'Lean Templates'],
  },
  {
    id: 'mermaid-live',
    title: 'Mermaid Live Editor',
    authorOrOrg: 'Mermaid.js · Text-to-Diagram Visualizer',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'OPRE', 'OPMA', 'VISUALS'],
    summary:
      'Browser-based live renderer for Flowcharts, Gantt/PERT schedules, Markov state diagrams, and Decision Trees.',
    url: 'https://mermaid.live/',
    tags: ['Flowchart', 'Gantt', 'Markov', 'Decision Tree'],
  },
  {
    id: 'lucidchart',
    title: 'Lucidchart',
    authorOrOrg: 'Lucid Software · Process & QC Diagramming',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Collaborative web diagramming tool with templates for Value Stream Maps, Flowcharts, Fishbone/5 Whys, and SIPOC.',
    url: 'https://www.lucidchart.com/',
    tags: ['VSM', '5 Whys', 'Fishbone', 'SIPOC', 'Process Map'],
  },
  {
    id: 'qi-macros',
    title: 'QI Macros — 7 Basic QC Tools & Lean Templates',
    authorOrOrg: 'KnowWare International',
    category: 'SOLVERS',
    platform: 'DESKTOP',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Visual references and templates for Fishbone/Ishikawa diagrams, Pareto charts, SPC Control Charts, Histograms, Scatter plots, and Value Stream Maps.',
    url: 'https://www.qimacros.com/quality-tools/',
    tags: ['7 QC Tools', 'Fishbone', 'Pareto', 'Control Charts', 'VSM'],
  },
  {
    id: 'silverdecisions',
    title: 'SilverDecisions',
    authorOrOrg: 'SilverDecisions · Open-Source Decision Tree Tool',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'VISUALS'],
    summary:
      'Free open-source browser editor for building and solving decision trees with automatic rollback expected value (EMV) evaluation and sensitivity checks.',
    url: 'https://silverdecisions.pl/',
    tags: ['Decision Tree', 'EMV', 'Rollback', 'Open Source'],
  },
  {
    id: 'gambit-game-theory',
    title: 'Gambit',
    authorOrOrg: 'The Gambit Project · Open-Source Game Theory Software',
    category: 'SOLVERS',
    platform: 'DESKTOP',
    courses: ['OPRE'],
    summary:
      'Open-source software suite for analyzing finite normal-form and extensive-form games, iterated dominance reduction, saddle points, and mixed-strategy Nash equilibria.',
    url: 'https://www.gambit-project.org/',
    tags: ['Game Theory', 'Nash Equilibrium', 'Mixed Strategy', 'Dominance'],
  },
  {
    id: 'setosa-markov',
    title: 'Markov Chains — Explained Visually (Setosa)',
    authorOrOrg: 'Victor Powell & Lewis Lehe · Explained Visually',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPRE', 'VISUALS'],
    summary:
      'Interactive browser visualizer demonstrating Markov state transition matrices, live state-hopping animations, and convergence to steady-state distributions.',
    url: 'https://setosa.io/ev/markov-chains/',
    tags: ['Markov Chains', 'Transition Matrix', 'Steady State', 'Interactive'],
  },
  {
    id: 'miro',
    title: 'Miro',
    authorOrOrg: 'Miro · Collaborative Visual Workspace',
    category: 'SOLVERS',
    platform: 'WEB',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Online collaborative whiteboard featuring templates for Affinity Diagrams, Prioritization Matrices, Tree/PDPC contingency boards, Fishbone diagrams, and Value Stream Maps.',
    url: 'https://miro.com/',
    tags: ['Affinity', 'Prioritization', 'PDPC', 'VSM', 'Whiteboard'],
  },

  // ─── OPEN COURSES & LIBRARIES ───
  {
    id: 'mit-ocw-15053',
    title: 'MIT OCW 15.053 — Optimization Methods in Management Science',
    authorOrOrg: 'MIT OpenCourseWare · Prof. James Orlin',
    category: 'COURSES',
    courses: ['OPRE'],
    summary:
      'Complete open lecture notes, slides, and practice problems covering LP, duality, sensitivity analysis, network flows, integer programming, and dynamic programming.',
    url: 'https://ocw.mit.edu/courses/15-053-optimization-methods-in-management-science-spring-2013/',
    tags: ['Lecture Notes', 'LP', 'Duality', 'Network Flows', 'IP', 'DP'],
  },
  {
    id: 'scipy-optimize',
    title: 'SciPy scipy.optimize Documentation',
    authorOrOrg: 'SciPy Community · Scientific Python Reference',
    category: 'COURSES',
    courses: ['OPRE'],
    summary:
      'Official Python API reference for linprog (HiGHS), milp, linear_sum_assignment, minimize (SLSQP/trust-constr), and root/optimization solvers.',
    url: 'https://docs.scipy.org/doc/scipy/reference/optimize.html',
    tags: ['Python', 'linprog', 'MILP', 'Assignment', 'Nonlinear'],
  },
  {
    id: 'pulp-docs',
    title: 'PuLP — Linear Programming in Python',
    authorOrOrg: 'COIN-OR Foundation · Modeling Library Docs',
    category: 'COURSES',
    courses: ['OPRE'],
    summary:
      'Official documentation and modeling tutorials for formulating LP and integer optimization models in Python using CBC, GLPK, and HiGHS.',
    url: 'https://coin-or.github.io/pulp/',
    tags: ['Python', 'COIN-OR', 'LP Modeling', 'Integer Programming'],
  },
  {
    id: 'nist-pmc-quality-tools',
    title: 'NIST/SEMATECH — Process & Product Monitoring and Control',
    authorOrOrg: 'NIST · Statistical Quality Control Handbook (Ch. 6)',
    category: 'COURSES',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Open public-domain handbook chapter covering statistical process control (SPC) charts, process capability (Cp/Cpk), control-limit derivations, and quality monitoring tools.',
    url: 'https://www.itl.nist.gov/div898/handbook/pmc/pmc.htm',
    tags: ['SPC', 'Control Charts', 'Capability', 'Quality', 'NIST', 'Open Access'],
  },
  {
    id: 'lei-lean-lexicon',
    title: 'Lean Enterprise Institute — Lean Lexicon',
    authorOrOrg: 'Lean Enterprise Institute',
    category: 'COURSES',
    courses: ['OPMA', 'VISUALS'],
    summary:
      'Canonical glossary of Lean and VSM terminology (Takt Time, Kaizen Burst, Kanban, Heijunka, Supermarket, Lead Time, PCE).',
    url: 'https://books.google.com/books?vid=ISBN0966784367',
    tags: ['Lean Lexicon', 'Takt Time', 'Kanban', 'Heijunka', 'VSM'],
  },
  {
    id: 'nist-sematech-handbook',
    title: 'NIST/SEMATECH e-Handbook of Statistical Methods',
    authorOrOrg: 'NIST',
    category: 'COURSES',
    courses: ['OPMA', 'OPRE'],
    summary:
      'Public-domain engineering statistics reference covering SPC control charts, process capability, forecasting/smoothing, and experimental design.',
    url: 'https://www.itl.nist.gov/div898/handbook/',
    tags: ['SPC', 'Capability', 'Forecasting', 'Statistics', 'NIST'],
  },
  {
    id: 'mit-ocw-6041',
    title: 'MIT OCW 6.041 — Probabilistic Systems Analysis & Applied Probability',
    authorOrOrg: 'MIT OpenCourseWare',
    category: 'COURSES',
    courses: ['OPRE'],
    summary:
      'Open lectures and notes covering Markov chains, steady-state/absorbing states, Poisson processes, and queueing theory.',
    url: 'https://ocw.mit.edu/courses/6-041-probabilistic-systems-analysis-and-applied-probability-fall-2010/',
    tags: ['Markov Chains', 'Poisson', 'Queueing', 'MIT OCW'],
  },
  {
    id: 'simpy-docs',
    title: 'SimPy Documentation',
    authorOrOrg: 'SimPy Community · Python Discrete-Event Simulation',
    category: 'COURSES',
    courses: ['OPRE', 'OPMA', 'VISUALS'],
    summary:
      'Official documentation for building discrete-event queueing and manufacturing system simulations in Python.',
    url: 'https://simpy.readthedocs.io/',
    tags: ['Python', 'Discrete-Event', 'Queueing Sim', 'Simulation'],
  },
  {
    id: 'cvxpy-docs',
    title: 'CVXPY Documentation',
    authorOrOrg: 'Stanford CVX Group · Python Convex Optimization',
    category: 'COURSES',
    courses: ['OPRE'],
    summary:
      'Official documentation for modeling linear, quadratic, nonlinear convex, integer, and goal optimization problems in Python—complementing PuLP and SciPy.',
    url: 'https://www.cvxpy.org/',
    tags: ['Python', 'Convex Optimization', 'NLP', 'Quadratic', 'Modeling'],
  },
];

/**
 * Filters reference catalog entries by category, course, and search query.
 */
export const filterReferences = (
  catalog = REFERENCES_CATALOG,
  { category = 'ALL', course = 'ALL', query = '' } = {}
) => {
  const hasQuery = String(query || '').trim().length > 0;

  const getFields = (item) => {
    const platformLabel =
      item.platform === 'WEB' ? 'web app' : item.platform === 'DESKTOP' ? 'desktop' : '';
    return [
      item.title,
      item.authorOrOrg,
      item.summary,
      item.platform || '',
      platformLabel,
      ...(item.tags || []),
      ...(item.courses || []),
    ];
  };

  const matched = catalog.filter((item) => {
    if (category && category !== 'ALL' && item.category !== category) {
      return false;
    }
    if (course && course !== 'ALL' && !item.courses.includes(course)) {
      return false;
    }
    if (!hasQuery) return true;

    return matchesSearchQuery(getFields(item), query);
  });

  if (!hasQuery) return matched;

  return matched.sort(
    (a, b) => scoreSearchMatch(getFields(b), query) - scoreSearchMatch(getFields(a), query)
  );
};

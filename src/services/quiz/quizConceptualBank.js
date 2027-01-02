/**
 * quizConceptualBank.js
 * Curated Identification / Short-Answer, Conceptual True/False, and Conceptual
 * Multiple-Choice questions covering all 29 OR I, OR II, OM, and ERGO topics.
 * Clean Unicode subscripts/superscripts only (zero raw "_" or "^").
 */

export const IDENTIFICATION_BANK = [
  // ── OR I — LP (3) ──
  {
    topicId: 'LP',
    prompt: 'In Linear Programming, what is the set of all points satisfying every constraint and non-negativity restriction called?',
    acceptedAnswers: ['feasible region', 'feasible set', 'feasible solution space'],
    displayAnswer: 'Feasible Region',
    solutionSteps: [
      'Each inequality constraint defines a half-space in decision variable space.',
      'The intersection of all constraint half-spaces and non-negativity conditions forms the feasible region.',
      'If an LP has a finite optimal solution, it always occurs at least at one extreme (corner) point of the feasible region.',
    ],
  },
  {
    topicId: 'LP',
    prompt: 'What method introduces a large penalty coefficient M on artificial variables to handle ≥ and = constraints in the Simplex method?',
    acceptedAnswers: ['big m', 'big m method', 'big-m', 'big-m method'],
    displayAnswer: 'Big M Method',
    solutionSteps: [
      'Constraints with ≥ or = require artificial variables to construct an initial basic feasible solution.',
      'The Big M method penalizes each artificial variable by −M (maximization) or +M (minimization) in the objective function.',
      'This forces artificial variables out of the basis as the Simplex algorithm drives toward optimality.',
    ],
  },
  {
    topicId: 'LP',
    prompt: 'What variable is added to a less-than-or-equal (≤) constraint to convert it into an equality?',
    acceptedAnswers: ['slack variable', 'slack'],
    displayAnswer: 'Slack Variable',
    solutionSteps: [
      'A ≤ constraint states that resource usage cannot exceed availability.',
      'Adding a non-negative slack variable sᵢ transforms aᵢx ≤ bᵢ into aᵢx + sᵢ = bᵢ.',
      'Its optimal value measures the amount of unused resource.',
    ],
  },

  // ── OR I — IP (3) ──
  {
    topicId: 'IP',
    prompt: 'What exact algorithm solves Integer Programming problems by recursively solving LP relaxations and partitioning fractional variables into subproblems?',
    acceptedAnswers: ['branch and bound', 'branch-and-bound', 'branch and bound method'],
    displayAnswer: 'Branch and Bound',
    solutionSteps: [
      'Start by solving the continuous LP relaxation.',
      'If a required integer variable takes a fractional value xⱼ = v, branch into two subproblems: xⱼ ≤ ⌊v⌋ and xⱼ ≥ ⌈v⌉.',
      'Prune branches that are infeasible, integer-optimal, or worse than the best incumbent integer solution.',
    ],
  },
  {
    topicId: 'IP',
    prompt: 'What type of constraint added in Gomory’s method slices off the fractional LP optimum without removing any feasible integer solution?',
    acceptedAnswers: ['cutting plane', 'gomory cut', 'cut', 'cutting plane constraint'],
    displayAnswer: 'Cutting Plane (Gomory Cut)',
    solutionSteps: [
      'A cutting plane is a linear inequality generated from a fractional row in the optimal Simplex tableau.',
      'It excludes the current non-integer LP optimal point while preserving all valid integer solutions.',
    ],
  },
  {
    topicId: 'IP',
    prompt: 'In an IP model where all decision variables are restricted to either 0 or 1, what is this special class called?',
    acceptedAnswers: ['binary integer programming', '0-1 integer programming', 'binary ip', 'binary programming', 'zero-one programming'],
    displayAnswer: 'Binary (0–1) Integer Programming',
    solutionSteps: [
      'Binary variables model yes/no, go/no-go, or logical selection decisions.',
      'They are widely used for capital budgeting, facility opening, and assignment models.',
    ],
  },

  // ── OR I — SA (3) ──
  {
    topicId: 'SA',
    prompt: 'In Sensitivity Analysis, what term describes the rate of change in the optimal objective value Z per one-unit increase in a constraint’s RHS?',
    acceptedAnswers: ['shadow price', 'dual price', 'dual value'],
    displayAnswer: 'Shadow Price (Dual Price)',
    solutionSteps: [
      'The shadow price yᵢ* equals ∂Z* / ∂bᵢ within the RHS feasibility range.',
      'A non-binding constraint with positive slack always has a shadow price of 0.',
    ],
  },
  {
    topicId: 'SA',
    prompt: 'In LP Duality, the theorem stating that the optimal primal objective value equals the optimal dual objective value is called what?',
    acceptedAnswers: ['strong duality', 'strong duality theorem'],
    displayAnswer: 'Strong Duality Theorem',
    solutionSteps: [
      'Weak duality states that any feasible primal solution is bounded by any feasible dual solution.',
      'Strong duality guarantees that if both primal and dual are feasible, Z* = W* at optimality.',
    ],
  },
  {
    topicId: 'SA',
    prompt: 'What property states that if a constraint is non-binding (slack > 0), its corresponding dual variable must equal zero at optimality?',
    acceptedAnswers: ['complementary slackness', 'complementary slackness condition'],
    displayAnswer: 'Complementary Slackness',
    solutionSteps: [
      'Mathematically: sᵢ* · yᵢ* = 0 for all constraints i, and xⱼ* · (dual slackⱼ*) = 0 for all variables j.',
      'It links primal slack with dual optimality.',
    ],
  },

  // ── OR I — TP (3) ──
  {
    topicId: 'TP',
    prompt: 'Which initial feasible solution method for the Transportation Problem uses row and column cost penalties (difference between the two smallest costs)?',
    acceptedAnswers: ['vam', 'vogels approximation method', "vogel's approximation method", 'vogels method', "vogel's method"],
    displayAnswer: "Vogel's Approximation Method (VAM)",
    solutionSteps: [
      'Compute the penalty for each row and column as (second smallest cost − smallest cost).',
      'Allocate as much as possible to the lowest-cost cell in the row or column with the highest penalty.',
      'Repeat until all supply and demand are satisfied.',
    ],
  },
  {
    topicId: 'TP',
    prompt: 'How many basic allocations are required in a non-degenerate Transportation Problem with m sources and n destinations?',
    acceptedAnswers: ['m+n-1', 'm + n - 1'],
    displayAnswer: 'm + n − 1',
    solutionSteps: [
      'There are m supply constraints and n demand constraints, with one redundant due to total supply = total demand.',
      'Hence the number of independent constraints (and basic variables) is m + n − 1.',
    ],
  },
  {
    topicId: 'TP',
    prompt: 'When total supply does not equal total demand in a Transportation Problem, what is added to balance the model?',
    acceptedAnswers: ['dummy row or column', 'dummy source or destination', 'dummy', 'dummy variable'],
    displayAnswer: 'Dummy Source or Destination',
    solutionSteps: [
      'If total supply > total demand, add a dummy destination with demand equal to the excess supply and zero shipping cost.',
      'If total demand > total supply, add a dummy source with supply equal to the shortage.',
    ],
  },

  // ── OR I — AS (3) ──
  {
    topicId: 'AS',
    prompt: 'What classic optimization algorithm solves the Assignment Problem by performing row/column reductions and covering zeros with minimum lines?',
    acceptedAnswers: ['hungarian method', 'hungarian algorithm', 'hungarian'],
    displayAnswer: 'Hungarian Method',
    solutionSteps: [
      'Subtract row minima, then column minima.',
      'Draw the minimum number of lines to cover all zeros. If lines < n, adjust uncovered entries and repeat.',
      'Assign one unique zero per row and column.',
    ],
  },
  {
    topicId: 'AS',
    prompt: 'In an Assignment Problem, if the objective is to maximize profit instead of minimize cost, how do you convert the payoff matrix before applying the Hungarian Method?',
    acceptedAnswers: ['subtract from max', 'subtract from maximum', 'subtract each entry from the maximum value', 'opportunity loss matrix', 'regret matrix'],
    displayAnswer: 'Subtract each entry from the maximum value',
    solutionSteps: [
      'Find M = max(cᵢⱼ) across the entire payoff matrix.',
      'Replace every entry with (M − cᵢⱼ) to form an equivalent minimization matrix.',
    ],
  },
  {
    topicId: 'AS',
    prompt: 'What property is added when the number of agents does not equal the number of tasks in an Assignment Problem?',
    acceptedAnswers: ['dummy', 'dummy row or column', 'dummy agent or task', 'dummy row', 'dummy column'],
    displayAnswer: 'Dummy Row or Column',
    solutionSteps: [
      'The Hungarian Method requires a square n × n matrix.',
      'Add dummy rows or columns filled with zero costs to balance agents and tasks.',
    ],
  },

  // ── OR I — SR (3) ──
  {
    topicId: 'SR',
    prompt: 'Which classic algorithm finds the shortest path from a single source node to all other nodes in a network with non-negative edge weights?',
    acceptedAnswers: ['dijkstra', "dijkstra's algorithm", 'dijkstras algorithm', 'dijkstra algorithm'],
    displayAnswer: "Dijkstra's Algorithm",
    solutionSteps: [
      'Maintain tentative distances initialized to 0 at the source and ∞ elsewhere.',
      'Repeatedly permanently label the unvisited node with the smallest tentative distance and relax its outgoing arcs.',
    ],
  },
  {
    topicId: 'SR',
    prompt: 'Which shortest-path algorithm can handle negative edge weights and detect negative-weight cycles?',
    acceptedAnswers: ['bellman-ford', 'bellman ford', 'bellman-ford algorithm', 'bellman ford algorithm'],
    displayAnswer: 'Bellman–Ford Algorithm',
    solutionSteps: [
      'Bellman–Ford relaxes all edges |V| − 1 times, allowing negative edge weights.',
      'A further reduction on pass |V| detects a negative-weight cycle.',
    ],
  },
  {
    topicId: 'SR',
    prompt: 'In Dijkstra’s algorithm, updating d(v) = min[d(v), d(u) + w(u, v)] along an outgoing edge is called what?',
    acceptedAnswers: ['relaxation', 'edge relaxation', 'distance relaxation', 'relaxing'],
    displayAnswer: 'Edge Relaxation',
    solutionSteps: [
      'Relaxation checks whether routing through node u yields a shorter path to neighbor v.',
      'If so, v’s tentative distance and predecessor pointer are updated.',
    ],
  },

  // ── OR I — NF (3) ──
  {
    topicId: 'NF',
    prompt: 'In Maximum Flow problems, what theorem states that the maximum flow from source to sink equals the minimum capacity of any s–t cut?',
    acceptedAnswers: ['max flow min cut', 'max-flow min-cut', 'max-flow min-cut theorem', 'max flow min cut theorem'],
    displayAnswer: 'Max-Flow Min-Cut Theorem',
    solutionSteps: [
      'Any cut partitioning nodes into set S (containing source) and T (containing sink) upper-bounds the total flow.',
      'When no augmenting path remains in the residual network, the achieved flow equals the capacity of the minimum cut.',
    ],
  },
  {
    topicId: 'NF',
    prompt: 'In Ford–Fulkerson maximum flow iterations, what is a path from source to sink with positive remaining capacity called?',
    acceptedAnswers: ['augmenting path', 'residual path'],
    displayAnswer: 'Augmenting Path',
    solutionSteps: [
      'The bottleneck capacity Δ along an augmenting path is the minimum residual capacity on its arcs.',
      'Flow is pushed by Δ along forward arcs and subtracted along backward residual arcs.',
    ],
  },
  {
    topicId: 'NF',
    prompt: 'What is the network flow rule requiring that total inflow equals total outflow at every intermediate transshipment node?',
    acceptedAnswers: ['flow conservation', 'conservation of flow', 'node balance', 'flow balance'],
    displayAnswer: 'Flow Conservation',
    solutionSteps: [
      'Only the source generates net outflow and the sink absorbs net inflow.',
      'Every intermediate node satisfies ∑ inflow = ∑ outflow.',
    ],
  },

  // ── OR I — PS (3) ──
  {
    topicId: 'PS',
    prompt: 'In PERT/CPM, what is the sequence of zero-slack activities that determines the minimum total project duration?',
    acceptedAnswers: ['critical path', 'cp'],
    displayAnswer: 'Critical Path',
    solutionSteps: [
      'Total Slack (Float) = LS − ES = LF − EF.',
      'Any delay to an activity on the critical path (slack = 0) delays the entire project completion time.',
    ],
  },
  {
    topicId: 'PS',
    prompt: 'In PERT three-point estimation, what is the expected activity time formula using optimistic (a), most likely (m), and pessimistic (b) times?',
    acceptedAnswers: ['(a+4m+b)/6', '(a + 4m + b) / 6', '(a+4m+b) / 6'],
    displayAnswer: '(a + 4m + b) / 6',
    solutionSteps: [
      'PERT assumes a Beta distribution for activity durations.',
      'Expected time: tₑ = (a + 4m + b) / 6, and Variance: σ² = ((b − a) / 6)².',
    ],
  },
  {
    topicId: 'PS',
    prompt: 'What term refers to shortening a critical-path activity’s duration by spending additional direct cost to finish a project earlier?',
    acceptedAnswers: ['crashing', 'project crashing', 'cpm crashing', 'time-cost crashing'],
    displayAnswer: 'Project Crashing',
    solutionSteps: [
      'Crash slope = (Crash Cost − Normal Cost) / (Normal Time − Crash Time).',
      'Always crash the critical-path activity with the lowest marginal crash cost per period.',
    ],
  },

  // ── OR II — DP (3) ──
  {
    topicId: 'DP',
    prompt: 'What fundamental principle in Dynamic Programming states that an optimal policy has the property that remaining decisions must constitute an optimal policy regardless of how the current state was reached?',
    acceptedAnswers: ['principle of optimality', "bellman's principle of optimality", 'bellmans principle of optimality', 'bellman principle'],
    displayAnswer: "Bellman's Principle of Optimality",
    solutionSteps: [
      'This property enables breaking a multi-stage optimization problem into recursive subproblems.',
      'Forward or backward induction computes optimal value functions stage by stage.',
    ],
  },
  {
    topicId: 'DP',
    prompt: 'In Dynamic Programming, what term refers to the condition or configuration of the system at a given stage (e.g., remaining capacity or current city)?',
    acceptedAnswers: ['state', 'state variable'],
    displayAnswer: 'State (State Variable)',
    solutionSteps: [
      'A state summarizes all relevant past information needed to make optimal future decisions.',
      'The transition function maps (current state, decision) → next state.',
    ],
  },
  {
    topicId: 'DP',
    prompt: 'In Dynamic Programming, solving subproblems from the terminal stage N back to stage 1 is called what?',
    acceptedAnswers: ['backward recursion', 'backward induction', 'backward pass'],
    displayAnswer: 'Backward Recursion',
    solutionSteps: [
      'Backward recursion initializes boundary conditions at the final stage N and steps back to stage 1.',
      'The Bellman equation evaluates fₙ(s) = opt { c(s, x) + fₙ₊₁(x) }.',
    ],
  },

  // ── OR II — QT (3) ──
  {
    topicId: 'QT',
    prompt: 'In Queueing Theory, what fundamental law relates the average number of customers in the system (L), the effective arrival rate (λ(eff)), and the average time in the system (W)?',
    acceptedAnswers: ["little's law", 'littles law', 'little law', 'l = lambda w'],
    displayAnswer: "Little's Law (L = λW)",
    solutionSteps: [
      "Little's Law holds for virtually all steady-state queues: L = λ(eff) · W and Lq = λ(eff) · Wq.",
      'It requires no assumption of Markovian interarrival or service distributions.',
    ],
  },
  {
    topicId: 'QT',
    prompt: 'What standard shorthand notation specifies arrival distribution, service distribution, number of servers, and optional system capacity (e.g., M/M/s/K)?',
    acceptedAnswers: ["kendall's notation", 'kendalls notation', 'kendall notation', 'kendall-lee notation'],
    displayAnswer: "Kendall's Notation",
    solutionSteps: [
      'Format: A / B / s / K / N / D.',
      'M stands for Markovian (Poisson/Exponential), D for Deterministic, G for General.',
    ],
  },
  {
    topicId: 'QT',
    prompt: 'In an M/G/1 queue, what exact formula gives the average queue length Lq using arrival rate λ, traffic intensity ρ, and service-time variance σ²?',
    acceptedAnswers: ['pollaczek-khinchine', 'pollaczek khinchine', 'pollaczek-khinchine formula', 'p-k formula', 'pk formula'],
    displayAnswer: 'Pollaczek–Khinchine Formula',
    solutionSteps: [
      'Lq = (λ²σ² + ρ²) / [2(1 − ρ)].',
      'Reducing service variability σ² directly shrinks expected queue length.',
    ],
  },

  // ── OR II — MC (3) ──
  {
    topicId: 'MC',
    prompt: 'What property of a Markov chain states that the probability of the next state depends only on the current state, not on the full past history?',
    acceptedAnswers: ['markov property', 'memoryless property', 'memorylessness'],
    displayAnswer: 'Markov (Memoryless) Property',
    solutionSteps: [
      'Mathematically: P(Xₜ₊₁ = j | Xₜ = i, Xₜ₋₁, …, X₀) = P(Xₜ₊₁ = j | Xₜ = i) = Pᵢⱼ.',
      'This allows full characterization via a one-step transition probability matrix P.',
    ],
  },
  {
    topicId: 'MC',
    prompt: 'In an absorbing Markov chain, what is a state i with transition probability Pᵢᵢ = 1 called?',
    acceptedAnswers: ['absorbing state', 'absorbing'],
    displayAnswer: 'Absorbing State',
    solutionSteps: [
      'Once the process enters an absorbing state, it never leaves it.',
      'The fundamental matrix N = (I − Q)⁻¹ gives the expected number of visits to transient states before absorption.',
    ],
  },
  {
    topicId: 'MC',
    prompt: 'What equations express multi-step transition probabilities P⁽ᵐ⁺ⁿ⁾ = P⁽ᵐ⁾ · P⁽ⁿ⁾ in a discrete-time Markov chain?',
    acceptedAnswers: ['chapman-kolmogorov', 'chapman kolmogorov', 'chapman-kolmogorov equations'],
    displayAnswer: 'Chapman–Kolmogorov Equations',
    solutionSteps: [
      'They state that transitioning from state i to j in m + n steps sums over all intermediate states k.',
      'In matrix form, the n-step transition matrix equals Pⁿ.',
    ],
  },

  // ── OR II — IC (3) ──
  {
    topicId: 'IC',
    prompt: 'In the classic EOQ model, what is the balance condition that characterizes the optimal order quantity Q*?',
    acceptedAnswers: ['holding cost equals ordering cost', 'ordering cost equals holding cost', 'annual ordering cost = annual holding cost', 'ordering cost = holding cost'],
    displayAnswer: 'Annual Ordering Cost = Annual Holding Cost',
    solutionSteps: [
      'Total Cost TC(Q) = (D/Q)S + (Q/2)H.',
      'Setting dTC/dQ = 0 yields Q* = √(2DS/H), where annual ordering and holding costs are exactly equal.',
    ],
  },
  {
    topicId: 'IC',
    prompt: 'In Inventory Control, what inventory level triggers placing a new replenishment order (equal to expected lead-time demand plus safety stock)?',
    acceptedAnswers: ['reorder point', 'rop'],
    displayAnswer: 'Reorder Point (ROP)',
    solutionSteps: [
      'ROP = (d̄ × L) + SS, where d̄ is average demand per unit time and L is lead time.',
      'Safety stock SS = z · σ(L) guards against stockouts during lead time.',
    ],
  },
  {
    topicId: 'IC',
    prompt: 'Which inventory classification method groups items into high-value (A), moderate-value (B), and low-value (C) categories using the Pareto principle?',
    acceptedAnswers: ['abc analysis', 'abc classification', 'abc'],
    displayAnswer: 'ABC Analysis',
    solutionSteps: [
      'Items are ranked by annual dollar usage (Annual Demand × Unit Cost).',
      'Typically, A items represent ~70–80% of usage value from only ~15–20% of SKUs.',
    ],
  },

  // ── OR II — DA (3) ──
  {
    topicId: 'DA',
    prompt: 'In Decision Analysis, what metric equals the difference between the expected value with perfect information (EVwPI) and the best expected monetary value (EMV*)?',
    acceptedAnswers: ['evpi', 'expected value of perfect information'],
    displayAnswer: 'Expected Value of Perfect Information (EVPI)',
    solutionSteps: [
      'EVPI = EVwPI − max(EMV).',
      'It represents the maximum amount a rational decision maker would pay for a completely accurate forecast.',
    ],
  },
  {
    topicId: 'DA',
    prompt: 'Which decision criterion under uncertainty chooses the alternative that minimizes the maximum opportunity loss (regret)?',
    acceptedAnswers: ['minimax regret', 'savage', 'savage criterion', 'minimax regret criterion'],
    displayAnswer: 'Minimax Regret (Savage) Criterion',
    solutionSteps: [
      'Build the regret table by subtracting each payoff from the column maximum (best payoff in that state).',
      'Select the alternative with the smallest maximum regret across all states.',
    ],
  },
  {
    topicId: 'DA',
    prompt: 'Which decision criterion under uncertainty blends the best and worst payoffs of each alternative using a coefficient of realism α?',
    acceptedAnswers: ['hurwicz', 'hurwicz criterion', 'criterion of realism'],
    displayAnswer: 'Hurwicz Criterion (Criterion of Realism)',
    solutionSteps: [
      'H = α · (best payoff) + (1 − α) · (worst payoff), where 0 ≤ α ≤ 1.',
      'Setting α = 1 yields Maximax; α = 0 yields Maximin.',
    ],
  },

  // ── OR II — GT (3) ──
  {
    topicId: 'GT',
    prompt: 'In a two-person zero-sum game, what point is simultaneously the minimum of its row and the maximum of its column?',
    acceptedAnswers: ['saddle point', 'equilibrium point', 'pure strategy nash equilibrium'],
    displayAnswer: 'Saddle Point',
    solutionSteps: [
      'A saddle point exists whenever maximin (row player) equals minimax (column player).',
      'The game is stable with pure strategies and its value equals that saddle entry.',
    ],
  },
  {
    topicId: 'GT',
    prompt: 'What reduction technique eliminates a strategy row or column that is always worse than (or equal to) another available strategy?',
    acceptedAnswers: ['dominance', 'dominance rule', 'strict dominance', 'iterated dominance'],
    displayAnswer: 'Dominance Rule',
    solutionSteps: [
      'For the row player, drop any row whose entries are all ≤ another row.',
      'For the column player, drop any column whose entries are all ≥ another column.',
    ],
  },
  {
    topicId: 'GT',
    prompt: 'When no pure-strategy saddle point exists in a zero-sum game, what probability-weighted strategy profile must players use?',
    acceptedAnswers: ['mixed strategy', 'mixed strategies'],
    displayAnswer: 'Mixed Strategy',
    solutionSteps: [
      'Each player randomizes across active pure strategies so the opponent is indifferent between them.',
      'Optimal probabilities can be found graphically (2 × n or m × 2) or via Linear Programming.',
    ],
  },

  // ── OR II — GP (3) ──
  {
    topicId: 'GP',
    prompt: 'In Goal Programming, which variant solves goals strictly in ranked priority levels (P₁ ≫ P₂ ≫ P₃) without trading off higher-priority deviations?',
    acceptedAnswers: ['preemptive goal programming', 'preemptive', 'lexicographic goal programming', 'lexicographic'],
    displayAnswer: 'Preemptive (Lexicographic) Goal Programming',
    solutionSteps: [
      'Higher-priority goals are satisfied as closely as possible before optimizing lower-priority goals.',
      'Unlike weighted GP, no finite numeric weight can override a higher priority level.',
    ],
  },
  {
    topicId: 'GP',
    prompt: 'In Goal Programming, what are the non-negative variables dᵢ⁻ and dᵢ⁺ that measure underachievement and overachievement of a goal called?',
    acceptedAnswers: ['deviational variables', 'deviation variables', 'deviational'],
    displayAnswer: 'Deviational Variables',
    solutionSteps: [
      'Each soft goal takes the form fᵢ(x) + dᵢ⁻ − dᵢ⁺ = bᵢ.',
      'At optimality, at most one of dᵢ⁻ or dᵢ⁺ is positive (dᵢ⁻ · dᵢ⁺ = 0).',
    ],
  },
  {
    topicId: 'GP',
    prompt: 'Which Goal Programming variant combines all unwanted deviations into a single objective function using relative numerical penalty weights?',
    acceptedAnswers: ['weighted goal programming', 'archimedean goal programming', 'weighted gp', 'archimedean'],
    displayAnswer: 'Weighted (Archimedean) Goal Programming',
    solutionSteps: [
      'Weighted GP minimizes Z = ∑ (wᵢ⁻ dᵢ⁻ + wᵢ⁺ dᵢ⁺) simultaneously.',
      'Goals should share comparable units or be normalized before weighting.',
    ],
  },

  // ── OR II — NLP (3) ──
  {
    topicId: 'NLP',
    prompt: 'What first-order necessary conditions generalize Lagrange multipliers to constrained Nonlinear Programming problems with inequality constraints?',
    acceptedAnswers: ['kkt', 'kkt conditions', 'karush-kuhn-tucker', 'karush-kuhn-tucker conditions', 'kuhn-tucker conditions'],
    displayAnswer: 'Karush–Kuhn–Tucker (KKT) Conditions',
    solutionSteps: [
      'KKT requires stationarity, primal feasibility, dual feasibility (λᵢ ≥ 0), and complementary slackness (λᵢgᵢ(x) = 0).',
      'For convex programs, KKT conditions are both necessary and sufficient for global optimality.',
    ],
  },
  {
    topicId: 'NLP',
    prompt: 'What symmetric matrix of second-order partial derivatives is used to test convexity, concavity, and classify stationary points in NLP?',
    acceptedAnswers: ['hessian', 'hessian matrix'],
    displayAnswer: 'Hessian Matrix',
    solutionSteps: [
      'If the Hessian is positive definite everywhere, the function is strictly convex (unique minimum).',
      'If negative definite, it is strictly concave (unique maximum).',
    ],
  },
  {
    topicId: 'NLP',
    prompt: 'Which method converts an equality-constrained NLP into an unconstrained problem by adding λᵢ · gᵢ(x) terms to the objective?',
    acceptedAnswers: ['lagrange multipliers', 'lagrangian', 'method of lagrange multipliers', 'lagrange multiplier method'],
    displayAnswer: 'Method of Lagrange Multipliers',
    solutionSteps: [
      'Form L(x, λ) = f(x) − ∑ λᵢgᵢ(x) and solve ∇L = 0.',
      'Each multiplier λᵢ measures the marginal change in f* per unit relaxation of constraint i.',
    ],
  },
  {
    topicId: 'NLP',
    prompt: 'Which derivative-free 1D line search algorithm reduces a unimodal interval by the ratio φ = (√5 − 1)/2 ≈ 0.61803 per iteration?',
    acceptedAnswers: ['golden section', 'golden section search', 'golden-section search'],
    displayAnswer: 'Golden Section Search',
    solutionSteps: [
      'Golden Section Search places two interior probes x₁ = b − φ(b − a) and x₂ = a + φ(b − a).',
      'Because of the golden ratio property φ² = 1 − φ, one probe is reused in the next iteration.',
    ],
  },
  {
    topicId: 'NLP',
    prompt: "In 1D Nonlinear Programming, what iterative update formula does Newton's Method for optimization apply to locate a stationary point f'(x*) = 0?",
    acceptedAnswers: ["x_k - f'(x_k)/f''(x_k)", "x_{k+1} = x_k - f'(x_k)/f''(x_k)", "newton's method", 'newtons method'],
    displayAnswer: "xₖ₊₁ = xₖ − f'(xₖ) / f''(xₖ)",
    solutionSteps: [
      "Optimization applies Newton's step to the first derivative f'(x) = 0 rather than f(x) = 0.",
      "Convergence is quadratic near a non-degenerate optimum where f''(x*) ≠ 0.",
    ],
  },

  // ── OR II — AHP (3) ──
  {
    topicId: 'AHP',
    prompt: 'In the Analytic Hierarchy Process (AHP), what is the standard maximum acceptable threshold for the Consistency Ratio (CR)?',
    acceptedAnswers: ['0.10', '0.1', '10%'],
    displayAnswer: '0.10 (10%)',
    solutionSteps: [
      'CR = CI / RI, where CI = (λₘₐₓ − n) / (n − 1) and RI is Saaty’s Random Index.',
      'If CR ≤ 0.10, the pairwise comparison judgments are considered acceptably consistent.',
    ],
  },
  {
    topicId: 'AHP',
    prompt: 'Who developed the Analytic Hierarchy Process (AHP) and the 1–9 fundamental pairwise comparison scale?',
    acceptedAnswers: ['saaty', 'thomas saaty', 'thomas l saaty', 'thomas l. saaty'],
    displayAnswer: 'Thomas L. Saaty',
    solutionSteps: [
      'Saaty introduced AHP in the 1970s to structure multi-criteria decision making using reciprocal matrices.',
    ],
  },
  {
    topicId: 'AHP',
    prompt: 'In an AHP pairwise comparison matrix A, if criterion i is rated 5 times as important as criterion j (aᵢⱼ = 5), what must the reciprocal entry aⱼᵢ equal?',
    acceptedAnswers: ['1/5', '0.2', '0.20'],
    displayAnswer: '1/5 (0.20)',
    solutionSteps: [
      'Reciprocity requires aⱼᵢ = 1 / aᵢⱼ for every pair (i, j) and aᵢᵢ = 1 along the diagonal.',
    ],
  },

  // ── OM — ST (3) ──
  {
    topicId: 'ST',
    prompt: 'In single-machine scheduling, which dispatching rule minimizes the average flow time (mean completion time) and average number of jobs in the system?',
    acceptedAnswers: ['spt', 'shortest processing time', 'shortest processing time first'],
    displayAnswer: 'Shortest Processing Time (SPT)',
    solutionSteps: [
      'Sequencing jobs in ascending order of processing time pⱼ minimizes ∑Cⱼ and mean flow time.',
      'For weighted flow time, use WSPT (ascending pⱼ / wⱼ).',
    ],
  },
  {
    topicId: 'ST',
    prompt: 'Which optimal algorithm minimizes the makespan (Cₘₐₓ) for a two-machine flow shop?',
    acceptedAnswers: ["johnson's rule", 'johnsons rule', 'johnson algorithm', "johnson's algorithm"],
    displayAnswer: "Johnson's Rule",
    solutionSteps: [
      'Find the shortest processing time among all unscheduled jobs.',
      'If it is on Machine 1, schedule the job as early as possible; if on Machine 2, schedule it as late as possible.',
    ],
  },
  {
    topicId: 'ST',
    prompt: 'Which single-machine scheduling algorithm minimizes the total number of tardy (late) jobs?',
    acceptedAnswers: ['moore-hodgson', 'moore hodgson', "moore's algorithm", 'moores algorithm', 'moore-hodgson algorithm'],
    displayAnswer: "Moore–Hodgson Algorithm",
    solutionSteps: [
      'Schedule jobs in EDD order; whenever a job finishes late, remove the longest job scheduled so far and defer it to the end.',
    ],
  },

  // ── OM — FL (3) ──
  {
    topicId: 'FL',
    prompt: 'Which quantitative Facility Location method computes weighted-average (X*, Y*) coordinates to minimize weighted squared/Euclidean travel cost?',
    acceptedAnswers: ['center of gravity', 'center of gravity method', 'centroid method', 'cog'],
    displayAnswer: 'Center of Gravity Method',
    solutionSteps: [
      'X* = ∑(xᵢ · wᵢ) / ∑wᵢ and Y* = ∑(yᵢ · wᵢ) / ∑wᵢ.',
      'Weights wᵢ typically represent shipping volume or demand.',
    ],
  },
  {
    topicId: 'FL',
    prompt: 'Which qualitative/quantitative location method assigns importance weights to key factors and scores candidate sites on a common scale?',
    acceptedAnswers: ['factor rating', 'factor rating method', 'weighted factor rating'],
    displayAnswer: 'Factor Rating Method',
    solutionSteps: [
      'Each candidate’s composite score = ∑ (Factor Weight × Site Score).',
      'It integrates non-cost criteria such as labor climate, infrastructure, and proximity to markets.',
    ],
  },
  {
    topicId: 'FL',
    prompt: 'Which distance metric measures travel along orthogonal horizontal and vertical aisles as |x₁ − x₂| + |y₁ − y₂|?',
    acceptedAnswers: ['rectilinear', 'rectilinear distance', 'manhattan', 'manhattan distance', 'l1 distance'],
    displayAnswer: 'Rectilinear (Manhattan) Distance',
    solutionSteps: [
      'Optimal 1-facility location under rectilinear distance occurs at the weighted median of X and Y coordinates separately.',
    ],
  },

  // ── OM — LY (3) ──
  {
    topicId: 'LY',
    prompt: 'In Assembly Line Balancing, what is the maximum allowable time a product can spend at each workstation to meet target output?',
    acceptedAnswers: ['cycle time', 'ct'],
    displayAnswer: 'Cycle Time (CT)',
    solutionSteps: [
      'CT = Available Production Time / Required Output.',
      'Theoretical minimum number of workstations = ⌈∑tᵢ / CT⌉.',
    ],
  },
  {
    topicId: 'LY',
    prompt: 'Which line-balancing heuristic ranks tasks in descending order of the sum of their own time plus all following tasks’ times?',
    acceptedAnswers: ['rpw', 'ranked positional weight', 'helgeson-birnie', 'ranked positional weight method'],
    displayAnswer: 'Ranked Positional Weight (RPW)',
    solutionSteps: [
      'RPW prioritizes bottleneck chains early when assigning tasks to workstations without violating precedence.',
    ],
  },
  {
    topicId: 'LY',
    prompt: 'Which chart uses Muther’s vowel closeness ratings (A, E, I, O, U, X) to express preferred proximity between departments?',
    acceptedAnswers: ['rel chart', 'activity relationship chart', 'relationship chart', 'muther chart'],
    displayAnswer: 'Activity Relationship (REL) Chart',
    solutionSteps: [
      'A = Absolutely necessary, E = Especially important, I = Important, O = Ordinary, U = Unimportant, X = Undesirable.',
    ],
  },

  // ── OM — FC (3) ──
  {
    topicId: 'FC',
    prompt: 'Which forecasting accuracy metric computes the average absolute percentage error relative to actual demand?',
    acceptedAnswers: ['mape', 'mean absolute percentage error'],
    displayAnswer: 'MAPE (Mean Absolute Percentage Error)',
    solutionSteps: [
      'MAPE = (1/n) ∑ |(Actualₜ − Forecastₜ) / Actualₜ| × 100%.',
      'It expresses error as a scale-free percentage.',
    ],
  },
  {
    topicId: 'FC',
    prompt: 'What forecasting monitoring ratio equals Cumulative Forecast Error (CFE) divided by Mean Absolute Deviation (MAD)?',
    acceptedAnswers: ['tracking signal', 'ts'],
    displayAnswer: 'Tracking Signal (TS)',
    solutionSteps: [
      'TS = ∑(Actualₜ − Forecastₜ) / MAD.',
      'Values drifting beyond control limits (commonly ±4) signal persistent forecast bias.',
    ],
  },
  {
    topicId: 'FC',
    prompt: 'Which two-parameter exponential smoothing method forecasts series with a linear trend using smoothing constants α (level) and β (trend)?',
    acceptedAnswers: ['holt', "holt's method", 'holts method', "holt's linear trend", 'double exponential smoothing'],
    displayAnswer: "Holt's Linear Trend (Double Exponential Smoothing)",
    solutionSteps: [
      'Level Lₜ and Trend Tₜ are updated separately at each period; h-step forecast Fₜ₊ₕ = Lₜ + h·Tₜ.',
    ],
  },

  // ── OM — CB (3) ──
  {
    topicId: 'CB',
    prompt: 'In Cost–Benefit Analysis, what ratio compares the present value of benefits to the present value of costs (accept if ≥ 1.0)?',
    acceptedAnswers: ['bcr', 'benefit-cost ratio', 'benefit cost ratio', 'b/c ratio'],
    displayAnswer: 'Benefit–Cost Ratio (BCR)',
    solutionSteps: [
      'BCR = PV(Benefits) / PV(Costs).',
      'When comparing mutually exclusive alternatives, use incremental BCR (ΔB / ΔC).',
    ],
  },
  {
    topicId: 'CB',
    prompt: 'What discount rate makes the Net Present Value (NPV) of a project’s cash flows equal to zero?',
    acceptedAnswers: ['irr', 'internal rate of return'],
    displayAnswer: 'Internal Rate of Return (IRR)',
    solutionSteps: [
      'A standalone project is economically acceptable when IRR ≥ MARR (minimum attractive rate of return).',
    ],
  },
  {
    topicId: 'CB',
    prompt: 'In Cost–Benefit Analysis, what term describes unintended negative impacts or losses suffered by the public from a project?',
    acceptedAnswers: ['disbenefit', 'disbenefits'],
    displayAnswer: 'Disbenefits',
    solutionSteps: [
      'In conventional BCR, disbenefits are subtracted from benefits in the numerator: (B − D) / C.',
    ],
  },

  // ── OM — EE (4) ──
  {
    topicId: 'EE',
    prompt: 'In Engineering Economy, what acronym denotes the minimum acceptable rate of return a project must earn to be economically attractive?',
    acceptedAnswers: ['marr', 'minimum attractive rate of return'],
    displayAnswer: 'MARR (Minimum Attractive Rate of Return)',
    solutionSteps: [
      'Projects with IRR ≥ MARR (or PW ≥ 0 at MARR) are acceptable.',
    ],
  },
  {
    topicId: 'EE',
    prompt: 'What Engineering Economy cost represents money already spent that cannot be recovered and should be ignored in future decisions?',
    acceptedAnswers: ['sunk cost', 'sunk costs', 'sunk'],
    displayAnswer: 'Sunk Cost',
    solutionSteps: [
      'Only prospective (incremental) future cash flows affect replacement and investment choices.',
    ],
  },
  {
    topicId: 'EE',
    prompt: 'What method computes the uniform annual equivalent of owning and operating an asset over its economic service life (used in Defender vs. Challenger)?',
    acceptedAnswers: ['euac', 'equivalent uniform annual cost', 'aw', 'annual worth'],
    displayAnswer: 'EUAC (Equivalent Uniform Annual Cost)',
    solutionSteps: [
      'EUAC combines Capital Recovery (P − S)(A/P) + S·i with annual operating & maintenance costs.',
    ],
  },
  {
    topicId: 'EE',
    prompt: 'What IRS tax depreciation system assumes zero salvage value and applies half-year convention recovery percentages?',
    acceptedAnswers: ['macrs', 'modified accelerated cost recovery system'],
    displayAnswer: 'MACRS (Modified Accelerated Cost Recovery System)',
    solutionSteps: [
      'MACRS classifies assets into 3, 5, 7, 10, 15, or 20-year property classes with zero salvage.',
    ],
  },

  // ── OM — LQ (3 + Reliability/Sampling) ──
  {
    topicId: 'LQ',
    prompt: 'In Acceptance Sampling, what acronym represents the maximum acceptable percent defective that is considered a good lot (associated with Producer’s Risk α)?',
    acceptedAnswers: ['aql', 'acceptable quality level'],
    displayAnswer: 'AQL (Acceptable Quality Level)',
    solutionSteps: [
      'Producer’s risk α = 1 − P_a(AQL) is the probability of rejecting a good lot.',
    ],
  },
  {
    topicId: 'LQ',
    prompt: 'In System Reliability, what metric equals MTTF divided by (MTTF + MTTR) for a repairable component?',
    acceptedAnswers: ['availability', 'inherent availability', 'a'],
    displayAnswer: 'Inherent Availability (A)',
    solutionSteps: [
      'Higher reliability (MTTF) and faster repair (lower MTTR) both raise system availability.',
    ],
  },
  {
    topicId: 'LQ',
    prompt: 'In Total Productive Maintenance (TPM), what three factors are multiplied together to calculate Overall Equipment Effectiveness (OEE)?',
    acceptedAnswers: ['availability performance quality', 'availability, performance, quality', 'availability x performance x quality', 'availability * performance * quality'],
    displayAnswer: 'Availability × Performance × Quality',
    solutionSteps: [
      'OEE = Availability × Performance × Quality.',
      'World-class benchmark OEE is typically cited around 85%.',
    ],
  },
  {
    topicId: 'LQ',
    prompt: 'What Lean metric equals Available Production Time divided by Customer Demand, setting the heartbeat pace of production?',
    acceptedAnswers: ['takt time', 'takt'],
    displayAnswer: 'Takt Time',
    solutionSteps: [
      'Takt time synchronizes output rate directly with customer pull to prevent overproduction.',
    ],
  },
  {
    topicId: 'LQ',
    prompt: 'What Lean methodology targets reducing equipment changeover time from hours to less than 10 minutes (Single-Minute Exchange of Die)?',
    acceptedAnswers: ['smed', 'single minute exchange of die', 'single-minute exchange of die'],
    displayAnswer: 'SMED (Single-Minute Exchange of Die)',
    solutionSteps: [
      'Developed by Shigeo Shingo, SMED separates internal setups (machine stopped) from external setups (done while running).',
    ],
  },

  // ── OM — SS (3) ──
  {
    topicId: 'SS',
    prompt: 'In Six Sigma Measurement Systems Analysis (Gage R&R), what do the two Rs stand for?',
    acceptedAnswers: ['repeatability and reproducibility', 'repeatability & reproducibility'],
    displayAnswer: 'Repeatability and Reproducibility',
    solutionSteps: [
      'Repeatability is within-operator equipment variation (same operator, same part).',
      'Reproducibility is between-operator variation (different operators measuring the same part).',
    ],
  },
  {
    topicId: 'SS',
    prompt: 'What five-phase structured improvement roadmap is used in Six Sigma projects?',
    acceptedAnswers: ['dmaic', 'define measure analyze improve control'],
    displayAnswer: 'DMAIC',
    solutionSteps: [
      'Define → Measure → Analyze → Improve → Control anchors data-driven variation reduction.',
    ],
  },
  {
    topicId: 'SS',
    prompt: 'Which statistical test compares the means of three or more independent groups simultaneously using the F-ratio?',
    acceptedAnswers: ['anova', 'one-way anova', 'analysis of variance'],
    displayAnswer: 'One-Way ANOVA (Analysis of Variance)',
    solutionSteps: [
      'ANOVA computes F = MS(between) / MS(within) to avoid inflating Type I error across multiple pairwise t-tests.',
    ],
  },

  // ── ERGO — PE (6) ──
  {
    topicId: 'PE',
    prompt: 'In the Revised NIOSH Lifting Equation, what is the Load Constant (LC) in kilograms for metric units?',
    acceptedAnswers: ['23', '23 kg', '23kg'],
    displayAnswer: '23 kg',
    solutionSteps: [
      'Under ideal lifting conditions (all six multipliers = 1.0), RWL = LC.',
      'The Revised NIOSH Lifting Equation defines LC = 23 kg (51 lb in US customary units).',
    ],
  },
  {
    topicId: 'PE',
    prompt: 'What ratio in the Revised NIOSH Lifting Equation equals Load Weight divided by Recommended Weight Limit (RWL)?',
    acceptedAnswers: ['li', 'lifting index'],
    displayAnswer: 'Lifting Index (LI)',
    solutionSteps: [
      'LI = Load Weight / RWL.',
      'Values ≤ 1.0 indicate nominal risk, 1.0–3.0 elevated risk, and > 3.0 high risk requiring redesign.',
    ],
  },
  {
    topicId: 'PE',
    prompt: 'Which formula computes required rest allowance percentage from task energy expenditure E, maximum acceptable energy Eₘₐₓ, and basal metabolism E₀?',
    acceptedAnswers: ["murrell's formula", 'murrells formula', 'murrell', "murrell's rest allowance", 'rest allowance formula'],
    displayAnswer: "Murrell's Rest Allowance Formula",
    solutionSteps: [
      'R = (E − Eₘₐₓ) / (E − E₀) × 100%.',
      'It ensures average metabolic demand stays within sustainable aerobic capacity over the shift.',
    ],
  },
  {
    topicId: 'PE',
    prompt: 'What is the NIOSH Action Limit (AL) for static L5/S1 intervertebral disc compression force (in Newtons)?',
    acceptedAnswers: ['3400', '3400 n', '3,400 n', '3,400'],
    displayAnswer: '3,400 N',
    solutionSteps: [
      'NIOSH sets the Action Limit at 3,400 N and the Maximum Permissible Limit (MPL) at 6,400 N.',
    ],
  },
  {
    topicId: 'PE',
    prompt: 'In anthropometric workstation design, which percentile is used for clearance dimensions (e.g., doorway height or knee room)?',
    acceptedAnswers: ['95th', '95th percentile', 'p95', '95'],
    displayAnswer: '95th Percentile (P95)',
    solutionSteps: [
      'Clearance uses the upper extreme (P95) so most users fit comfortably; reach uses the lower extreme (P5).',
    ],
  },
  {
    topicId: 'PE',
    prompt: 'Which postural assessment tool scores upper-body tasks on a 1–7 scale (Action Levels 1–4) developed by McAtamney & Corlett (1993)?',
    acceptedAnswers: ['rula', 'rapid upper limb assessment'],
    displayAnswer: 'RULA (Rapid Upper Limb Assessment)',
    solutionSteps: [
      'RULA scores 1–7 for upper limbs; REBA scores 1–15 for whole-body postures.',
    ],
  },

  // ── ERGO — CE (5) ──
  {
    topicId: 'CE',
    prompt: 'Which ergonomic law predicts movement time MT = a + b · log₂(D/W + 1) to reach a target of width W at distance D?',
    acceptedAnswers: ["fitts's law", 'fitts law', 'fittss law'],
    displayAnswer: "Fitts's Law",
    solutionSteps: [
      'Index of Difficulty ID = log₂(D/W + 1) bits.',
      'Larger distances or smaller targets increase difficulty and movement time linearly with ID.',
    ],
  },
  {
    topicId: 'CE',
    prompt: 'Which law relates choice reaction time RT to the number of equally likely alternatives n via RT = a + b · log₂(n)?',
    acceptedAnswers: ['hick-hyman law', 'hick hyman law', "hick's law", 'hicks law'],
    displayAnswer: 'Hick–Hyman Law',
    solutionSteps: [
      'Information entropy H = −∑ pᵢ log₂(pᵢ) simplifies to log₂(n) when alternatives are equally likely.',
      'Each doubling of equally likely options adds a constant increment b to decision time.',
    ],
  },
  {
    topicId: 'CE',
    prompt: 'In Signal Detection Theory, what sensitivity metric equals z(Hit Rate) − z(False Alarm Rate)?',
    acceptedAnswers: ["d'", 'd prime', 'd-prime', 'd′'],
    displayAnswer: 'd′ (d-prime)',
    solutionSteps: [
      'd′ measures the separation between the signal+noise and noise-only distributions in standard deviation units.',
      'Higher d′ indicates better discrimination independent of response bias.',
    ],
  },
  {
    topicId: 'CE',
    prompt: 'Which subjective workload assessment averages or weights six 0–100 subscales (Mental, Physical, Temporal, Performance, Effort, Frustration)?',
    acceptedAnswers: ['nasa-tlx', 'nasa tlx', 'task load index'],
    displayAnswer: 'NASA-TLX (Task Load Index)',
    solutionSteps: [
      'Weighted NASA-TLX divides the weighted sum across 15 pairwise comparisons by 15.',
    ],
  },
  {
    topicId: 'CE',
    prompt: 'What acronym describes the human reliability analysis method that combines Human Error Probabilities (HEPs) and recovery factors?',
    acceptedAnswers: ['therp'],
    displayAnswer: 'THERP (Technique for Human Error Rate Prediction)',
    solutionSteps: [
      'In series, R = ∏(1 − HEPᵢ); recovery factors reduce residual net error probability.',
    ],
  },

  // ── ERGO — MS (4) ──
  {
    topicId: 'MS',
    prompt: 'In MTM-1, how many seconds equal 1 Time Measurement Unit (TMU)?',
    acceptedAnswers: ['0.036', '0.036 s', '0.036 seconds'],
    displayAnswer: '0.036 seconds',
    solutionSteps: [
      '1 TMU = 0.00001 hour = 0.0006 minute = 0.036 seconds.',
      'Conversely, 1 second ≈ 27.8 TMU.',
    ],
  },
  {
    topicId: 'MS',
    prompt: 'In Predetermined Motion Time Systems (PMTS), what does the acronym TMU stand for?',
    acceptedAnswers: ['time measurement unit', 'time measurement units'],
    displayAnswer: 'Time Measurement Unit',
    solutionSteps: [
      'TMU is the standardized time unit used by MTM-1 and MOST so motion elements can be summed cleanly before converting to seconds or minutes.',
    ],
  },
  {
    topicId: 'MS',
    prompt: 'In Motion Study, what chart compares the simultaneous activities and idle/hold times of the left and right hands?',
    acceptedAnswers: ['two-handed process chart', 'two handed process chart', 'left-hand right-hand chart', 'left right hand chart', 'simo chart', 'operation chart'],
    displayAnswer: 'Two-Handed (Left/Right-Hand) Process Chart',
    solutionSteps: [
      'Balance Efficiency = (Left Active + Right Active) / (2 × Cycle Time) × 100%.',
      'Eliminating hold/idle segments maximizes synchronized productivity.',
    ],
  },
  {
    topicId: 'MS',
    prompt: 'In synchronous Worker–Machine analysis, what formula gives the theoretical optimal number of machines N* per operator?',
    acceptedAnswers: ['(l+m)/(l+w)', 'l+m/l+w'],
    displayAnswer: 'N* = (L + M) / (L + W)',
    solutionSteps: [
      'L is load/unload time, M is automatic machine run time, and W is walking time between machines.',
    ],
  },

  // ── ERGO — TS (4) ──
  {
    topicId: 'TS',
    prompt: 'In Time Study, what is Observed Time multiplied by Performance Rating (PR / 100) called?',
    acceptedAnswers: ['normal time', 'nt', 'basic time'],
    displayAnswer: 'Normal Time (NT)',
    solutionSteps: [
      'NT = OT × (PR / 100).',
      'Standard Time then adds allowances via ST = NT × (1 + A) or ST = NT / (1 − A).',
    ],
  },
  {
    topicId: 'TS',
    prompt: 'Which work measurement technique estimates the proportion of time a worker or machine spends in a given state using random instantaneous observations?',
    acceptedAnswers: ['work sampling', 'ratio delay', 'activity sampling'],
    displayAnswer: 'Work Sampling',
    solutionSteps: [
      'Required observations: n = ⌈z² · p(1 − p) / e²⌉.',
      'It eliminates continuous stopwatch timing for long-cycle or indirect tasks.',
    ],
  },
  {
    topicId: 'TS',
    prompt: 'In Wright’s Learning Curve Tₙ = T₁ · nᵇ, what is the learning exponent b equal to?',
    acceptedAnswers: ['ln(r)/ln(2)', 'log(r)/log(2)', 'log2(r)'],
    displayAnswer: 'ln(r) / ln(2)',
    solutionSteps: [
      'Doubling cumulative units multiplies unit time by the learning rate r (e.g. 0.80 for an 80% curve).',
      'Solving 2ᵇ = r yields b = ln(r) / ln(2) ≈ −0.3219 for r = 0.80.',
    ],
  },
  {
    topicId: 'TS',
    prompt: 'Which four-factor performance rating system sums Skill, Effort, Conditions, and Consistency point adjustments onto 1.00?',
    acceptedAnswers: ['westinghouse', 'westinghouse system', 'westinghouse rating'],
    displayAnswer: 'Westinghouse Performance Rating System',
    solutionSteps: [
      'PR = 1 + (Skill + Effort + Conditions + Consistency); NT = OT × PR.',
    ],
  },

  // ── ERGO — BE (4) ──
  {
    topicId: 'BE',
    prompt: 'What exchange rate (in dB) is used by ISO 1999 and NIOSH for halving allowable noise exposure duration?',
    acceptedAnswers: ['3', '3 db', '3dba'],
    displayAnswer: '3 dB',
    solutionSteps: [
      'ISO/NIOSH use a 3 dB equal-energy exchange rate (85 dBA criterion); OSHA/DOLE OSHS use a 5 dB exchange rate (90 dBA criterion).',
    ],
  },
  {
    topicId: 'BE',
    prompt: 'What thermal stress index uses 0.7 Tnw + 0.3 Tg for indoor settings without solar load?',
    acceptedAnswers: ['wbgt', 'wet bulb globe temperature'],
    displayAnswer: 'WBGT (Wet-Bulb Globe Temperature)',
    solutionSteps: [
      'Outdoor WBGT adds a dry-bulb air term: 0.7 Tnw + 0.2 Tg + 0.1 Ta (ISO 7243).',
    ],
  },
  {
    topicId: 'BE',
    prompt: 'Which lighting design formula determines required luminaires using target lux, room area, lumens per lamp, CU, and MF?',
    acceptedAnswers: ['lumen method', 'lumen'],
    displayAnswer: 'Lumen Method',
    solutionSteps: [
      'N = ⌈(E · A) / (n · Φ · CU · MF)⌉ (ISO 8995-1).',
    ],
  },
  {
    topicId: 'BE',
    prompt: 'Under DOLE BOSH, per how many man-hours are Frequency Rate (FR) and Severity Rate (SR) calculated?',
    acceptedAnswers: ['1000000', '1,000,000', 'one million', '1 million'],
    displayAnswer: '1,000,000 man-hours',
    solutionSteps: [
      'OSHA TRIR/LTIR/DART use 200,000 man-hours, whereas DOLE BOSH FR and SR use 1,000,000 man-hours.',
    ],
  },
  { topicId: 'STAT', prompt: 'What does a confidence interval estimate?', acceptedAnswers: ['range of plausible population parameter values', 'population parameter range', 'interval estimate'], displayAnswer: 'A range of plausible population parameter values', solutionSteps: ['A confidence interval combines a point estimate with a margin of error.'] },
  { topicId: 'STAT', prompt: 'What theorem states that the sampling distribution of the sample mean approaches normality as sample size n grows large?', acceptedAnswers: ['central limit theorem', 'clt'], displayAnswer: 'Central Limit Theorem (CLT)', solutionSteps: ['Regardless of population shape (finite variance), x̄ is approximately Normal for large n.'] },
  { topicId: 'STAT', prompt: 'What type of error occurs when a true null hypothesis H₀ is incorrectly rejected?', acceptedAnswers: ['type i error', 'type 1 error', 'false positive', 'alpha error'], displayAnswer: 'Type I Error (α)', solutionSteps: ['Type I error = rejecting H₀ when H₀ is actually true; its probability is controlled by α.'] },
  { topicId: 'STAT', prompt: 'Which measure of spread equals the difference between the third quartile Q₃ and the first quartile Q₁?', acceptedAnswers: ['interquartile range', 'iqr'], displayAnswer: 'Interquartile Range (IQR)', solutionSteps: ['IQR = Q₃ − Q₁ captures the middle 50% of observations and resists outliers.'] },
  { topicId: 'STAT', prompt: 'What nonparametric test is the rank-based alternative to the independent two-sample t-test?', acceptedAnswers: ['mann-whitney u', 'mann whitney u', 'mann-whitney', 'wilcoxon rank-sum', 'wilcoxon rank sum'], displayAnswer: 'Mann–Whitney U Test', solutionSteps: ['Compares two independent samples using combined ranks rather than normality assumptions.'] },
  { topicId: 'STAT', prompt: 'What goodness-of-fit statistic uses a weighted squared distance between the empirical CDF and a fitted CDF, emphasizing tail behavior?', acceptedAnswers: ['anderson-darling', 'anderson darling', 'a^2', 'a2'], displayAnswer: 'Anderson–Darling Statistic (A²)', solutionSteps: ['Anderson–Darling places extra weight on the distribution tails compared with Kolmogorov–Smirnov.'] },
  { topicId: 'STAT', prompt: 'In simple linear regression, what symbol represents the proportion of variance in Y explained by X?', acceptedAnswers: ['r squared', 'r^2', 'r²', 'coefficient of determination'], displayAnswer: 'Coefficient of Determination (R²)', solutionSteps: ['R² = SSR / SST measures goodness of fit from 0 to 1.'] },
  { topicId: 'STAT', prompt: "What theorem updates prior probabilities of suppliers, machine states, or demand levels after observing new inspection or survey evidence?", acceptedAnswers: ['bayes theorem', "bayes' theorem", 'bayes rule', "bayes' rule", 'bayesian updating'], displayAnswer: "Bayes' Theorem", solutionSteps: ['P(Aᵢ | B) = [P(Aᵢ) · P(B | Aᵢ)] / ∑ P(Aⱼ) · P(B | Aⱼ).', 'Core to EVSI calculations in Decision Analysis and defect root-cause attribution.'] },
  { topicId: 'STAT', prompt: 'Which discrete probability distribution models the exact number of defectives when sampling n items WITHOUT replacement from a finite lot of size N containing K defectives?', acceptedAnswers: ['hypergeometric', 'hypergeometric distribution'], displayAnswer: 'Hypergeometric Distribution', solutionSteps: ['P(X = k) = C(K, k) · C(N − K, n − k) / C(N, n).', 'Use Binomial only when sampling with replacement or when n/N ≤ 0.05.'] },
  { topicId: 'QT', prompt: 'What single-server queue model has Poisson arrivals and constant (zero-variance) service times?', acceptedAnswers: ['m/d/1', 'md1'], displayAnswer: 'M/D/1', solutionSteps: ['D denotes deterministic service time (σ² = 0), cutting Lq in half compared with M/M/1.'] },
  { topicId: 'QT', prompt: 'What queueing model uses an Erlang-k service-time distribution with squared coefficient of variation Cs² = 1/k?', acceptedAnswers: ['m/ek/1', 'm/e_k/1', 'm/e/1', 'erlang'], displayAnswer: 'M/Eₖ/1', solutionSteps: ['As k increases, service variability drops from exponential (k=1) toward deterministic (k→∞).'] },
  { topicId: 'QT', prompt: 'What approximation formula estimates waiting time Wq in a general G/G/c queue using utilization ρ and variability terms Ca² and Cs²?', acceptedAnswers: ["kingman's formula", 'kingman formula', 'kingman approximation', 'allen-cunneen', 'vut equation'], displayAnswer: "Kingman's VUT / Allen–Cunneen Approximation", solutionSteps: ['Scales the base M/M/c waiting time by the variability factor (Ca² + Cs²) / 2.'] },
];

export const CONCEPTUAL_TF_BANK = [
  // ── OR I ──
  {
    topicId: 'LP',
    statement: 'If a Linear Programming problem has a unique optimal solution, that solution must lie at an extreme (corner) point of the feasible region.',
    correctBoolean: true,
    solutionSteps: [
      'By the Fundamental Theorem of LP, a bounded feasible region achieves its optimum at least at one vertex.',
      'If the optimal solution is unique, it can only be a corner point (never strictly in the interior or along an open edge).',
    ],
  },
  {
    topicId: 'LP',
    statement: 'Adding a new constraint to a maximization LP can strictly increase the optimal objective value Z*.',
    correctBoolean: false,
    solutionSteps: [
      'Adding a constraint can only shrink or leave unchanged the feasible region.',
      'Therefore, the optimal value of a maximization LP can only decrease or stay the same — it can never strictly increase.',
    ],
  },
  {
    topicId: 'IP',
    statement: 'For any maximization Integer Program, the optimal objective value of its LP relaxation is always less than or equal to the integer optimum.',
    correctBoolean: false,
    solutionSteps: [
      'The LP relaxation has a larger (relaxed) feasible region than the IP.',
      'Therefore, for maximization: Z*(LP relaxation) ≥ Z*(IP) (it provides an upper bound, not a lower bound).',
    ],
  },
  {
    topicId: 'IP',
    statement: 'Simply rounding the optimal continuous LP solution to the nearest integers always guarantees a feasible and optimal integer solution.',
    correctBoolean: false,
    solutionSteps: [
      'Rounding can easily violate tight constraints or miss the true integer optimum far from the LP vertex.',
      'Exact methods such as Branch & Bound or Cutting Planes are required.',
    ],
  },
  {
    topicId: 'SA',
    statement: 'A non-binding constraint with strictly positive slack always has a shadow price equal to zero.',
    correctBoolean: true,
    solutionSteps: [
      'By Complementary Slackness, sᵢ* · yᵢ* = 0.',
      'If slack sᵢ* > 0, adding a small extra unit of that unused resource provides zero marginal improvement, so yᵢ* = 0.',
    ],
  },
  {
    topicId: 'SA',
    statement: 'According to the 100% Rule, simultaneous RHS changes keep the current basis optimal whenever the sum of |Δbᵢ / Allowableᵢ| exceeds 1.0.',
    correctBoolean: false,
    solutionSteps: [
      'The 100% Rule guarantees basis stability only when ∑ (|Δᵢ| / Allowableᵢ) ≤ 1.0 (100%).',
    ],
  },
  {
    topicId: 'TP',
    statement: 'In a balanced Transportation Problem with 4 sources and 5 destinations, a non-degenerate basic feasible solution has 8 basic allocations.',
    correctBoolean: true,
    solutionSteps: [
      'Number of basic variables = m + n − 1 = 4 + 5 − 1 = 8.',
    ],
  },
  {
    topicId: 'TP',
    statement: 'The Northwest Corner Rule considers unit shipping costs when selecting cells for the initial basic feasible solution.',
    correctBoolean: false,
    solutionSteps: [
      'Northwest Corner ignores shipping costs completely and allocates strictly by upper-left position.',
      'VAM and Least Cost incorporate unit costs.',
    ],
  },
  {
    topicId: 'AS',
    statement: 'The Assignment Problem is a special case of the Transportation Problem where all supplies and demands equal 1.',
    correctBoolean: true,
    solutionSteps: [
      'Every agent has supply = 1 and every task has demand = 1.',
      'Because the constraint matrix is totally unimodular, LP solutions naturally yield 0–1 assignments.',
    ],
  },
  {
    topicId: 'AS',
    statement: 'Adding or subtracting a constant from every entry in a single row of a cost matrix changes the optimal assignment.',
    correctBoolean: false,
    solutionSteps: [
      'Every valid assignment picks exactly one entry per row, so shifting a row shifts all assignments by the exact same constant.',
    ],
  },
  {
    topicId: 'SR',
    statement: 'Dijkstra’s algorithm is guaranteed to find the correct shortest path even when the network contains negative-weight arcs.',
    correctBoolean: false,
    solutionSteps: [
      "Dijkstra's algorithm assumes all arc weights are non-negative (≥ 0).",
      'Negative arc weights require algorithms such as Bellman–Ford.',
    ],
  },
  {
    topicId: 'SR',
    statement: 'Once Dijkstra’s algorithm permanently labels a node (with non-negative weights), that node’s shortest distance never decreases.',
    correctBoolean: true,
    solutionSteps: [
      'Because remaining edges are non-negative, no path passing through unsettled nodes with larger labels can be shorter.',
    ],
  },
  {
    topicId: 'NF',
    statement: 'At maximum flow, the value of the flow from source to sink equals the capacity of the minimum s–t cut.',
    correctBoolean: true,
    solutionSteps: [
      'This is the exact statement of the Max-Flow Min-Cut Theorem.',
    ],
  },
  {
    topicId: 'NF',
    statement: 'An augmenting path can never push more flow than the largest individual arc capacity along that path.',
    correctBoolean: false,
    solutionSteps: [
      'Flow pushed along an augmenting path is limited by the MINIMUM (bottleneck) residual capacity along the path, not the maximum.',
    ],
  },
  {
    topicId: 'PS',
    statement: 'An activity with zero total slack always lies on a critical path.',
    correctBoolean: true,
    solutionSteps: [
      'Total Slack = LS − ES = LF − EF.',
      'Any activity with zero slack directly constrains total project duration and belongs to a critical path.',
    ],
  },
  {
    topicId: 'PS',
    statement: 'A project network can have only one critical path.',
    correctBoolean: false,
    solutionSteps: [
      'A project can have multiple parallel critical paths if two or more independent chains tie for the longest total duration.',
    ],
  },

  // ── OR II ──
  {
    topicId: 'DP',
    statement: 'Dynamic Programming guarantees optimal solutions only when each stage decision is evaluated completely independently of future stages.',
    correctBoolean: false,
    solutionSteps: [
      'Dynamic Programming explicitly accounts for how a current decision affects future stages via the Bellman recursion.',
      'Evaluating stages independently is a greedy heuristic, not DP.',
    ],
  },
  {
    topicId: 'DP',
    statement: 'In a properly formulated Dynamic Program, the state variable summarizes everything from prior stages needed to make optimal remaining decisions.',
    correctBoolean: true,
    solutionSteps: [
      'This Markovian state property is what allows stage-by-stage recursive decomposition.',
    ],
  },
  {
    topicId: 'QT',
    statement: 'An infinite-capacity M/M/1 queue achieves a finite steady-state solution if and only if λ < μ (utilization ρ < 1).',
    correctBoolean: true,
    solutionSteps: [
      'If ρ = λ/μ ≥ 1, customers arrive at least as fast as they can be served, so queue length grows without bound.',
    ],
  },
  {
    topicId: 'QT',
    statement: 'At the same utilization ρ < 1, an M/D/1 queue has twice the expected queue length Lq of an M/M/1 queue.',
    correctBoolean: false,
    solutionSteps: [
      'Eliminating service-time variance halves the queue length: Lq(M/D/1) = ½ Lq(M/M/1).',
    ],
  },
  {
    topicId: 'MC',
    statement: 'Every row of a Markov chain transition probability matrix must sum to 1.',
    correctBoolean: true,
    solutionSteps: [
      'Starting from any state i, the process must transition to some state j in the state space with total probability ∑ⱼ Pᵢⱼ = 1.',
    ],
  },
  {
    topicId: 'MC',
    statement: 'An absorbing Markov chain with at least one absorbing state can return indefinitely to every transient state.',
    correctBoolean: false,
    solutionSteps: [
      'Once absorbed, the chain never leaves the absorbing state; with probability 1, it leaves all transient states permanently.',
    ],
  },
  {
    topicId: 'IC',
    statement: 'In the basic EOQ model, doubling annual demand D doubles the optimal order quantity Q*.',
    correctBoolean: false,
    solutionSteps: [
      'Q* = √(2DS / H).',
      'Doubling D multiplies Q* by √2 ≈ 1.414, not by 2.',
    ],
  },
  {
    topicId: 'IC',
    statement: 'At the Economic Order Quantity Q*, annual ordering cost equals annual holding cost.',
    correctBoolean: true,
    solutionSteps: [
      '(D/Q*)S = (Q*/2)H holds identically when Q* = √(2DS/H).',
    ],
  },
  {
    topicId: 'DA',
    statement: 'The Expected Value of Perfect Information (EVPI) can never be negative.',
    correctBoolean: true,
    solutionSteps: [
      'EVPI = EVwPI − max(EMV). Since knowing the future before deciding is at least as good as choosing one fixed alternative, EVPI ≥ 0.',
    ],
  },
  {
    topicId: 'DA',
    statement: 'The Maximin criterion is an optimistic strategy that picks the alternative with the single highest possible payoff.',
    correctBoolean: false,
    solutionSteps: [
      'Maximin is pessimistic (chooses the best of the worst-case payoffs). Maximax is the optimistic criterion.',
    ],
  },
  {
    topicId: 'GT',
    statement: 'Every two-person zero-sum game with finite strategies has a saddle point in pure strategies.',
    correctBoolean: false,
    solutionSteps: [
      'Many zero-sum games (e.g., Matching Pennies) have maximin < minimax and require mixed strategies.',
    ],
  },
  {
    topicId: 'GT',
    statement: 'In any zero-sum game, the row player’s maximin value is always less than or equal to the column player’s minimax value.',
    correctBoolean: true,
    solutionSteps: [
      'By the minimax inequality, maxᵢ minⱼ aᵢⱼ ≤ v* ≤ minⱼ maxᵢ aᵢⱼ.',
    ],
  },
  {
    topicId: 'GP',
    statement: 'Goal Programming allows violating a target goal while penalizing the unwanted deviational variables (d⁻ or d⁺).',
    correctBoolean: true,
    solutionSteps: [
      'Goals are soft constraints with deviational variables d⁻ (underachievement) and d⁺ (overachievement).',
    ],
  },
  {
    topicId: 'GP',
    statement: 'In Preemptive Goal Programming, a sufficiently large improvement in a lower-priority goal P₂ can justify degrading a higher-priority goal P₁.',
    correctBoolean: false,
    solutionSteps: [
      'Priority levels are lexicographically ordered (P₁ ≫ P₂); no lower-priority gain can ever sacrifice a higher-priority goal.',
    ],
  },
  {
    topicId: 'NLP',
    statement: 'For a strictly convex minimization problem with convex constraints, the KKT conditions are both necessary and sufficient for a global optimum.',
    correctBoolean: true,
    solutionSteps: [
      'Convexity ensures any local stationary KKT point is also the unique global minimum.',
    ],
  },
  {
    topicId: 'NLP',
    statement: 'In Nonlinear Programming, the global optimum of a constrained problem always lies at a corner point of the feasible region.',
    correctBoolean: false,
    solutionSteps: [
      'Unlike LP, a nonlinear objective can reach its optimum in the interior of the feasible region or along a curved boundary.',
    ],
  },
  {
    topicId: 'NLP',
    statement: 'In 2D unconstrained optimization, a stationary point (∇f = 0) with Hessian determinant det(H) < 0 is classified as a saddle point.',
    correctBoolean: true,
    solutionSteps: [
      'det(H) < 0 means the Hessian is indefinite (eigenvalues of opposite sign), so f increases in one direction and decreases in another.',
    ],
  },
  {
    topicId: 'NLP',
    statement: 'In Steepest Ascent with exact 1D line search, consecutive search directions are orthogonal to each other.',
    correctBoolean: true,
    solutionSteps: [
      'Exact line search stops where the directional derivative vanishes: ∇f(xₖ₊₁) · dₖ = 0.',
    ],
  },
  {
    topicId: 'AHP',
    statement: 'In AHP, a Consistency Ratio (CR) of 0.25 indicates acceptably consistent pairwise comparisons.',
    correctBoolean: false,
    solutionSteps: [
      'Saaty’s standard threshold requires CR ≤ 0.10 (10%).',
      'A CR of 0.25 means judgments should be reviewed and revised.',
    ],
  },
  {
    topicId: 'AHP',
    statement: 'The diagonal entries of every valid AHP pairwise comparison matrix must equal 1.',
    correctBoolean: true,
    solutionSteps: [
      'Every criterion or alternative is equally important to itself, so aᵢᵢ = 1.',
    ],
  },

  // ── OM ──
  {
    topicId: 'ST',
    statement: 'Scheduling jobs using Earliest Due Date (EDD) on a single machine minimizes maximum lateness (Lₘₐₓ).',
    correctBoolean: true,
    solutionSteps: [
      "Jackson's Rule proves EDD (ascending due date dⱼ) minimizes Lₘₐₓ and maximum tardiness Tₘₐₓ.",
    ],
  },
  {
    topicId: 'ST',
    statement: 'A Critical Ratio (CR) greater than 1.0 indicates a job is already behind schedule.',
    correctBoolean: false,
    solutionSteps: [
      'CR = (Due Date − Current Time) / Remaining Processing Time. CR < 1.0 means behind schedule; CR > 1.0 means ahead of schedule.',
    ],
  },
  {
    topicId: 'FL',
    statement: 'In the Locational Break-Even method, a site with a higher fixed cost and lower variable cost is preferred at very high production volumes.',
    correctBoolean: true,
    solutionSteps: [
      'Total Cost TC = FC + VC × Q. As Q grows large, the lower slope (VC) dominates and produces lower total cost.',
    ],
  },
  {
    topicId: 'FL',
    statement: 'In the Factor Rating method, the site with the lowest weighted score is selected as optimal.',
    correctBoolean: false,
    solutionSteps: [
      'Higher factor scores indicate stronger desirability, so the site with the highest weighted total score wins.',
    ],
  },
  {
    topicId: 'LY',
    statement: 'Line efficiency equals the sum of all task times divided by (number of workstations × cycle time).',
    correctBoolean: true,
    solutionSteps: [
      'Efficiency = ∑tᵢ / (N(ws) × CT). Idle time is 1 − Efficiency.',
    ],
  },
  {
    topicId: 'LY',
    statement: 'A process (job-shop) layout groups dissimilar machines into dedicated U-shaped cells arranged strictly in product sequence.',
    correctBoolean: false,
    solutionSteps: [
      'Process layouts group similar machines by function; product or cellular layouts arrange machines in flow sequence.',
    ],
  },
  {
    topicId: 'FC',
    statement: 'In simple exponential smoothing, setting a higher smoothing constant α makes the forecast respond more slowly to recent demand changes.',
    correctBoolean: false,
    solutionSteps: [
      'Fₜ₊₁ = α Aₜ + (1 − α) Fₜ.',
      'A higher α places more weight on the latest actual demand Aₜ, making the forecast respond FASTER.',
    ],
  },
  {
    topicId: 'FC',
    statement: 'A moving average forecast with a larger window size n produces smoother forecasts that lag more during trend shifts.',
    correctBoolean: true,
    solutionSteps: [
      'Averaging more periods dampens random noise but responds more slowly to level or trend changes.',
    ],
  },
  {
    topicId: 'CB',
    statement: 'A project with a Net Present Value (NPV) greater than zero has a Benefit–Cost Ratio (BCR) greater than 1.0.',
    correctBoolean: true,
    solutionSteps: [
      'NPV = PV(B) − PV(C) > 0 implies PV(B) > PV(C), hence BCR = PV(B) / PV(C) > 1.0.',
    ],
  },
  {
    topicId: 'CB',
    statement: 'When comparing mutually exclusive alternatives, you should always choose the project with the highest standalone Benefit–Cost Ratio (BCR).',
    correctBoolean: false,
    solutionSteps: [
      'Standalone BCR ignores scale differences; always use incremental BCR (ΔB / ΔC) or highest NPV.',
    ],
  },
  {
    topicId: 'EE',
    statement: 'In Engineering Economy, the capitalized cost of a perpetual uniform annual payment A at interest rate i is A / i.',
    correctBoolean: true,
    solutionSteps: [
      'As n → ∞, (P/A, i, n) approaches 1 / i, so P = A / i.',
    ],
  },
  {
    topicId: 'EE',
    statement: 'Under Double-Declining Balance (DDB) depreciation, the straight-line salvage value is subtracted from cost basis in the Year 1 depreciation calculation.',
    correctBoolean: false,
    solutionSteps: [
      'DDB multiplies (2 / N) by beginning-of-year book value without subtracting salvage first, stopping only when BV reaches salvage.',
    ],
  },
  {
    topicId: 'EE',
    statement: 'An asset’s original historical book value—not its current market trade-in value—is the proper first cost of a Defender in replacement analysis.',
    correctBoolean: false,
    solutionSteps: [
      'Historical book value minus market value is a sunk cost; use current market trade-in value as the Defender investment.',
    ],
  },
  {
    topicId: 'LQ',
    statement: 'Adding a component in parallel generally increases system reliability compared to placing components in series.',
    correctBoolean: true,
    solutionSteps: [
      'Series R_s = ∏ R_i decreases with each added unit; Parallel R_p = 1 − ∏(1 − R_i) increases reliability via redundancy.',
    ],
  },
  {
    topicId: 'LQ',
    statement: 'In Lean/TPM, OEE includes planned downtime such as scheduled maintenance and holidays in its Availability denominator.',
    correctBoolean: false,
    solutionSteps: [
      'OEE uses Planned Production Time as the base for Availability (excluding scheduled downtime).',
      'TEEP (Total Effective Equipment Performance) is the metric that uses Total Calendar Time.',
    ],
  },
  {
    topicId: 'LQ',
    statement: 'In Statistical Process Control, a process with Cₚ = 1.50 and Cₚₖ = 0.60 is capable in spread but poorly centered.',
    correctBoolean: true,
    solutionSteps: [
      'Cₚ ignores centering while Cₚₖ penalizes off-center shifts toward the closer specification limit.',
    ],
  },
  {
    topicId: 'SS',
    statement: 'In Six Sigma Gage R&R, a %Study Var below 10% generally indicates an acceptable measurement system.',
    correctBoolean: true,
    solutionSteps: [
      'AIAG guidelines classify %GRR < 10% as acceptable, 10%–30% as marginally acceptable, and > 30% as unacceptable.',
    ],
  },
  {
    topicId: 'SS',
    statement: 'In hypothesis testing, rejecting the null hypothesis H₀ when it is actually true is called a Type II error (β).',
    correctBoolean: false,
    solutionSteps: [
      'Rejecting a true H₀ is a Type I error (α, false positive). Failing to reject a false H₀ is a Type II error (β).',
    ],
  },

  // ── ERGO ──
  {
    topicId: 'PE',
    statement: 'In the Revised NIOSH Lifting Equation, a Lifting Index (LI) greater than 3.0 indicates high risk requiring immediate redesign.',
    correctBoolean: true,
    solutionSteps: [
      'NIOSH defines LI ≤ 1.0 as nominal risk, 1.0 < LI ≤ 3.0 as elevated risk, and LI > 3.0 as high risk.',
    ],
  },
  {
    topicId: 'PE',
    statement: 'Increasing the horizontal distance H from the body in the NIOSH Lifting Equation increases the Recommended Weight Limit (RWL).',
    correctBoolean: false,
    solutionSteps: [
      'HM = min(1, 25 / H) in metric units.',
      'As horizontal reach H grows larger, HM decreases, reducing the safe RWL.',
    ],
  },
  {
    topicId: 'PE',
    statement: 'The NIOSH Maximum Permissible Limit (MPL) for L5/S1 disc compression is 6,400 N.',
    correctBoolean: true,
    solutionSteps: ['Action Limit = 3,400 N; Maximum Permissible Limit = 6,400 N.'],
  },
  {
    topicId: 'CE',
    statement: "According to Fitts's Law, doubling both distance D and target width W leaves the Index of Difficulty unchanged.",
    correctBoolean: true,
    solutionSteps: [
      'ID = log₂(D/W + 1). Scaling both D and W by 2 preserves the ratio D/W.',
    ],
  },
  {
    topicId: 'CE',
    statement: 'In Signal Detection Theory, a criterion c > 0 indicates a liberal observer who prefers False Alarms over Misses.',
    correctBoolean: false,
    solutionSteps: [
      'c = −0.5[z(H) + z(FA)]. Positive c indicates a conservative bias (avoiding False Alarms).',
    ],
  },
  {
    topicId: 'CE',
    statement: 'In Weber–Fechner Law, the Just-Noticeable Difference (ΔI) stays constant even as base stimulus intensity I increases.',
    correctBoolean: false,
    solutionSteps: ['ΔI = k · I, so the required detectable change grows proportionally with base intensity I.'],
  },
  {
    topicId: 'MS',
    statement: 'In MTM-1, 100 TMU equals exactly 3.6 seconds.',
    correctBoolean: true,
    solutionSteps: [
      'Since 1 TMU = 0.036 s, 100 TMU = 100 × 0.036 = 3.6 seconds.',
    ],
  },
  {
    topicId: 'MS',
    statement: 'In a Two-Handed Process Chart, holding a part statically counts as active productive work when maximizing balance efficiency.',
    correctBoolean: false,
    solutionSteps: [
      'Holding/waiting is treated as non-productive idle time; replacing hand holds with fixtures improves balance efficiency.',
    ],
  },
  {
    topicId: 'TS',
    statement: 'Using the Allowance Factor formula ST = NT / (1 − A) always yields a slightly higher Standard Time than ST = NT × (1 + A) for any 0 < A < 1.',
    correctBoolean: true,
    solutionSteps: [
      'By algebra, 1 / (1 − A) = 1 + A + A² + … > 1 + A for all 0 < A < 1.',
    ],
  },
  {
    topicId: 'TS',
    statement: "In Wright's 80% learning curve, unit 4 takes 80% as long as unit 1.",
    correctBoolean: false,
    solutionSteps: [
      'Each doubling reduces time to 80%: unit 2 = 80% of T₁, and unit 4 = 0.80 × 0.80 = 64% of T₁.',
    ],
  },
  {
    topicId: 'BE',
    statement: 'Doubling the distance from a point noise source in a free field reduces SPL by approximately 6 dB.',
    correctBoolean: true,
    solutionSteps: ['Inverse Square Law: ΔSPL = −20 log₁₀(2) ≈ −6.02 dB per doubling of distance.'],
  },
  {
    topicId: 'BE',
    statement: 'Adding two identical 85 dBA noise sources produces 170 dBA total sound pressure level.',
    correctBoolean: false,
    solutionSteps: ['Because decibels are logarithmic, two equal sources add +3 dB: 85 + 3 = 88 dBA.'],
  },
  {
    topicId: 'BE',
    statement: 'An airborne chemical mixture with ∑(Cᵢ / TLVᵢ) = 1.25 complies with threshold limit standards.',
    correctBoolean: false,
    solutionSteps: ['The additive mixture index must stay ≤ 1.0 to remain compliant.'],
  },
  {
    topicId: 'BE',
    statement: 'Under ISO 5349, the Hand-Arm Vibration daily Exposure Action Value (EAV) is 2.5 m/s².',
    correctBoolean: true,
    solutionSteps: ['HAV EAV = 2.5 m/s² and ELV = 5.0 m/s²; WBV EAV = 0.5 m/s² and ELV = 1.15 m/s².'],
  },
  { topicId: 'STAT', statement: 'A p-value is the probability, assuming the null hypothesis is true, of observing a result at least as extreme as the sample result.', correctBoolean: true, solutionSteps: ['The p-value is computed under the null model.'] },
  { topicId: 'STAT', statement: 'Adding a useless predictor variable to a multiple linear regression model can cause Adjusted R² to decrease even though ordinary R² never decreases.', correctBoolean: true, solutionSteps: ['Adjusted R² penalizes model complexity via (n − 1)/(n − k − 1).'] },
  { topicId: 'STAT', statement: 'In a queueing process with Poisson arrivals at rate λ, the interarrival time between consecutive arrivals follows an Exponential distribution with mean 1/λ.', correctBoolean: true, solutionSteps: ['Poisson count arrivals and Exponential interarrival times are mathematical duals (memoryless arrival process).'] },
  { topicId: 'STAT', statement: 'When sequencing r distinct jobs into ordered workstation slots, you should use Combinations (nCr) rather than Permutations (nPr).', correctBoolean: false, solutionSteps: ['Job assignment order matters, so Permutations (nPr) must be used; nCr applies only to unordered subsets such as lot inspection samples.'] },
  { topicId: 'STAT', statement: 'A Type II error (β) occurs when a true null hypothesis is rejected.', correctBoolean: false, solutionSteps: ['Rejecting a true H₀ is a Type I error (α). Failing to reject a false H₀ is a Type II error (β).'] },
  { topicId: 'STAT', statement: 'In a chi-square goodness-of-fit test with m bins and k estimated parameters, the degrees of freedom equal m − 1 − k.', correctBoolean: true, solutionSteps: ['One df is lost to the total-count constraint and k df are lost to estimated distribution parameters.'] },
  { topicId: 'STAT', statement: 'Spearman rank correlation ρ requires both variables to be normally distributed.', correctBoolean: false, solutionSteps: ['Spearman ρ is nonparametric and measures monotonic association on ranked data.'] },
  { topicId: 'STAT', statement: 'The Kolmogorov–Smirnov statistic D is the maximum vertical distance between the empirical CDF and the theoretical CDF.', correctBoolean: true, solutionSteps: ['D = max |Fₙ(x) − F₀(x)| across all sample points.'] },
  { topicId: 'STAT', statement: 'Kruskal–Wallis H is the nonparametric counterpart to one-way ANOVA for comparing two or more independent groups.', correctBoolean: true, solutionSteps: ['It tests whether group rank distributions differ using a chi-square approximation.'] },
  { topicId: 'QT', statement: 'In an M/Eₖ/1 queue, setting k = 1 reduces the model to an M/M/1 queue.', correctBoolean: true, solutionSteps: ['An Erlang-1 distribution is identically an exponential distribution (Cs² = 1/1 = 1).'] },
  { topicId: 'QT', statement: 'In a G/G/c queue, increasing arrival or service variability (Ca² or Cs²) reduces average queue waiting time Wq.', correctBoolean: false, solutionSteps: ['Under Kingman’s / Allen–Cunneen approximation, Wq scales directly with (Ca² + Cs²)/2, so higher variability increases waiting time.'] },
  { topicId: 'QT', statement: 'In a finite-capacity M/M/1/K queue, steady-state probabilities exist even when λ ≥ μ.', correctBoolean: true, solutionSteps: ['Arrivals are blocked once the system holds K customers, so the chain is finite and ergodic.'] },
];

export const CONCEPTUAL_MCQ_BANK = [
  // ── OR I — LP ──
  {
    topicId: 'LP',
    prompt: 'In the Simplex method for a maximization Linear Program, when is the current basic feasible solution confirmed optimal?',
    correctText: 'When all non-basic variables have non-negative (≥ 0) Zⱼ − Cⱼ row coefficients',
    distractors: [
      'When all RHS values equal zero',
      'When at least one artificial variable remains positive in the basis',
      'When all slack variables have strictly negative values',
    ],
    solutionSteps: [
      'In a maximization tableau (Z − C row form), negative reduced costs indicate potential objective improvement.',
      'Optimality is reached when no entering variable can increase Z (all Zⱼ − Cⱼ ≥ 0).',
    ],
  },
  {
    topicId: 'LP',
    prompt: 'Which condition occurs when the objective function of an LP can be improved indefinitely without violating any constraint?',
    correctText: 'Unboundedness',
    distractors: ['Infeasibility', 'Degeneracy', 'Multiple optimal solutions'],
    solutionSteps: [
      'In the Simplex tableau, unboundedness appears when an entering column has no strictly positive pivot entries (aᵢⱼ ≤ 0 for all rows i).',
    ],
  },

  // ── OR I — IP ──
  {
    topicId: 'IP',
    prompt: 'In Branch and Bound for a maximization IP, which node can be pruned immediately (fathomed by bound)?',
    correctText: 'A node whose LP relaxation upper bound is ≤ the best known integer incumbent solution',
    distractors: [
      'A node whose LP relaxation has fractional variables greater than the incumbent',
      'Any node with more than two constraints',
      'The root node whenever all variables are non-negative',
    ],
    solutionSteps: [
      'Because further branching can only tighten constraints and lower the LP bound, no descendant can beat the incumbent.',
    ],
  },
  {
    topicId: 'IP',
    prompt: 'What key property allows a Transportation or Assignment LP relaxation to automatically produce integer solutions?',
    correctText: 'Total unimodularity of the constraint matrix',
    distractors: ['Strong convexity of the objective', 'Big M penalty scaling', 'Quadratic separability'],
    solutionSteps: [
      'Every square submatrix of a totally unimodular matrix has determinant 0, +1, or −1, ensuring integral vertices for integer RHS values.',
    ],
  },

  // ── OR I — SA ──
  {
    topicId: 'SA',
    prompt: 'For a maximization LP, what does a non-basic decision variable’s reduced cost represent?',
    correctText: 'The minimum improvement needed in its objective coefficient before entering the basis',
    distractors: [
      'The exact amount of unused resource slack',
      'The maximum RHS increase keeping the basis feasible',
      'The total cost of adding one artificial variable',
    ],
    solutionSteps: [
      'Reduced cost indicates the immediate degradation in Z per unit forced into the solution for a currently zero non-basic variable.',
    ],
  },
  {
    topicId: 'SA',
    prompt: 'When a constraint’s RHS is increased beyond its upper allowable feasibility limit, what happens?',
    correctText: 'The current basis changes and the shadow price is no longer valid',
    distractors: [
      'The shadow price doubles automatically',
      'The primal problem becomes strictly unbounded',
      'All decision variables become integers',
    ],
    solutionSteps: [
      'Shadow prices are local marginal rates valid strictly within the constraint’s allowable RHS range.',
    ],
  },

  // ── OR I — TP ──
  {
    topicId: 'TP',
    prompt: 'Which Transportation Problem initial solution method generally yields the lowest starting cost (closest to optimal)?',
    correctText: "Vogel's Approximation Method (VAM)",
    distractors: ['Northwest Corner Rule', 'Least-Square Smoothing', 'Johnson’s Rule'],
    solutionSteps: [
      'VAM computes row/column opportunity penalties to avoid costly assignments early.',
    ],
  },
  {
    topicId: 'TP',
    prompt: 'What condition is known as degeneracy in a Transportation Problem?',
    correctText: 'Fewer than m + n − 1 basic allocations appear in the solution',
    distractors: [
      'Total supply exceeds total demand',
      'Unit costs contain negative numbers',
      'Two destinations share identical demand',
    ],
    solutionSteps: [
      'Degeneracy prevents completing unique closed stepping-stone loops until a zero-valued ε basic cell is placed.',
    ],
  },

  // ── OR I — AS ──
  {
    topicId: 'AS',
    prompt: 'In the Hungarian Method, after drawing the minimum number of lines to cover all zeros, when can an optimal assignment be made?',
    correctText: 'When the minimum number of covering lines equals n (the matrix dimension)',
    distractors: [
      'When every cell in the matrix equals zero',
      'When the covering lines equal n − 1',
      'When row sums equal column sums',
    ],
    solutionSteps: [
      'By Kőnig’s Theorem, the minimum line cover equals the maximum number of independent zeros (assignments).',
    ],
  },
  {
    topicId: 'AS',
    prompt: 'When an Assignment matrix requires further adjustment (lines < n), how is the smallest uncovered value k applied?',
    correctText: 'Subtract k from uncovered cells and add k to doubly covered (intersection) cells',
    distractors: [
      'Add k to every cell in the entire matrix',
      'Subtract k only from the diagonal entries',
      'Multiply all singly covered cells by k',
    ],
    solutionSteps: [
      'This transformation preserves existing zeros on singly covered lines while creating new zeros among uncovered cells.',
    ],
  },

  // ── OR I — SR ──
  {
    topicId: 'SR',
    prompt: 'Which data structure significantly speeds up Dijkstra’s algorithm on sparse networks?',
    correctText: 'A min-priority queue (binary heap)',
    distractors: ['A FIFO circular buffer', 'A dense adjacency matrix only', 'A LIFO stack'],
    solutionSteps: [
      'Extracting the unsettled vertex with the smallest tentative distance drops from O(V²) to O((V + E) log V) with a min-heap.',
    ],
  },
  {
    topicId: 'SR',
    prompt: 'Which algorithm computes shortest paths between ALL pairs of nodes simultaneously?',
    correctText: 'Floyd–Warshall algorithm',
    distractors: ['Kruskal’s algorithm', 'Prim’s algorithm', 'Ford–Fulkerson algorithm'],
    solutionSteps: [
      'Floyd–Warshall iteratively considers each node k as an intermediate stop across all (i, j) pairs in O(V³) time.',
    ],
  },

  // ── OR I — NF ──
  {
    topicId: 'NF',
    prompt: 'Why does the residual graph include backward arcs with capacity equal to the current forward flow?',
    correctText: 'To allow previously routed flow to be rerouted along better augmenting paths',
    distractors: [
      'To create negative-cost cycles for minimization',
      'To enforce minimum spanning tree connectivity',
      'To duplicate sink demand automatically',
    ],
    solutionSteps: [
      'Without backward residual arcs, greedy early path choices could block achieving the true global maximum flow.',
    ],
  },
  {
    topicId: 'NF',
    prompt: 'What is the capacity of an s–t cut (S, T) defined as?',
    correctText: 'Sum of capacities of arcs directed from S to T only',
    distractors: [
      'Sum of capacities of all arcs in the entire graph',
      'Sum of capacities directed from T back to S',
      'Minimum single arc capacity crossing the cut',
    ],
    solutionSteps: [
      'Only forward arcs leaving S and entering T limit net flow from source s ∈ S to sink t ∈ T.',
    ],
  },

  // ── OR I — PS ──
  {
    topicId: 'PS',
    prompt: 'In CPM scheduling, what does the backward pass compute for every activity?',
    correctText: 'Late Finish (LF) and Late Start (LS)',
    distractors: [
      'Early Start (ES) and Early Finish (EF)',
      'Expected time tₑ and Beta variance σ²',
      'Crash slope and indirect cost per day',
    ],
    solutionSteps: [
      'Starting from project completion time, the backward pass determines the latest times each activity can run without delaying the project.',
    ],
  },
  {
    topicId: 'PS',
    prompt: 'What is the difference between Total Float and Free Float of an activity?',
    correctText: 'Total Float protects project completion; Free Float protects the earliest start of immediate successors',
    distractors: [
      'Total Float applies only to dummy activities',
      'Free Float is always strictly greater than Total Float',
      'Total Float ignores predecessor relationships',
    ],
    solutionSteps: [
      'FF ≤ TF always; delaying within Free Float does not disturb any successor’s ES.',
    ],
  },

  // ── OR II — DP ──
  {
    topicId: 'DP',
    prompt: 'What computational obstacle occurs when the state space of a Dynamic Program grows exponentially with the number of state variables?',
    correctText: 'The curse of dimensionality',
    distractors: ['Shadow-price collapse', 'Complementarity failure', 'Erlang blocking'],
    solutionSteps: [
      'Adding dimensions multiplies table entries exponentially, motivating approximate DP or decomposition.',
    ],
  },
  {
    topicId: 'DP',
    prompt: 'In a deterministic stagecoach shortest-path problem solved via DP, each stage represents what?',
    correctText: 'A sequential decision step moving from one layer of nodes to the next',
    distractors: [
      'A random probability distribution over states',
      'A Lagrange multiplier iteration',
      'A single row reduction in the Hungarian table',
    ],
    solutionSteps: [
      'Decomposing the network into stages prevents re-evaluating overlapping subpaths.',
    ],
  },

  // ── OR II — QT ──
  {
    topicId: 'QT',
    prompt: 'In an M/M/s queueing system, what does the letter "M" indicate in Kendall’s notation?',
    correctText: 'Markovian (Poisson arrivals and exponential service times)',
    distractors: ['Multiple parallel servers', 'Minimum waiting discipline', 'Manual scheduling rule'],
    solutionSteps: [
      'Exponential inter-event times are memoryless (Markovian), yielding tractable birth–death equations.',
    ],
  },
  {
    topicId: 'QT',
    prompt: 'Which queueing effect explains why pooling two separate M/M/1 lines into one combined M/M/2 queue lowers average waiting time?',
    correctText: 'Statistical economies of scale (no server sits idle while another line has waiting customers)',
    distractors: [
      'Arrival rates become deterministic automatically',
      'Individual service rates double per server',
      'Customers switch to LIFO priority',
    ],
    solutionSteps: [
      'A shared single queue eliminates wasted server capacity caused by uneven random arrival bursts.',
    ],
  },

  // ── OR II — MC ──
  {
    topicId: 'MC',
    prompt: 'What condition guarantees that a finite discrete-time Markov chain has a unique steady-state distribution independent of the initial state?',
    correctText: 'The chain is ergodic (irreducible and aperiodic)',
    distractors: [
      'Every state is absorbing',
      'The matrix is strictly upper triangular',
      'All diagonal entries equal zero',
    ],
    solutionSteps: [
      'Irreducibility connects all states and aperiodicity removes cyclic oscillations so πPⁿ converges to a unique π.',
    ],
  },
  {
    topicId: 'MC',
    prompt: 'For an absorbing Markov chain written in canonical block form, what does the fundamental matrix N = (I − Q)⁻¹ measure?',
    correctText: 'Expected number of visits to transient state j starting from transient state i before absorption',
    distractors: [
      'Steady-state probabilities of recurrent states',
      'Variance of the Poisson arrival process',
      'Maximum throughput of the transition graph',
    ],
    solutionSteps: [
      'Row sums of N also give the expected total steps until absorption.',
    ],
  },

  // ── OR II — IC ──
  {
    topicId: 'IC',
    prompt: 'How does the Economic Production Quantity (EPQ) optimal batch size compare to EOQ for the same demand D, setup S, and holding cost H?',
    correctText: 'EPQ is larger than EOQ because inventory builds gradually at rate (p − d)',
    distractors: [
      'EPQ is smaller than EOQ because production stops immediately',
      'EPQ always equals exactly half of EOQ',
      'EPQ is independent of the production rate p',
    ],
    solutionSteps: [
      'Since peak inventory is Q(1 − d/p) < Q, effective holding cost drops and the optimal batch Q* increases.',
    ],
  },
  {
    topicId: 'IC',
    prompt: 'In the single-period Newsvendor model, the optimal service level (critical fractile) equals what ratio?',
    correctText: 'Cu / (Cu + Co), where Cu is underage cost and Co is overage cost',
    distractors: [
      'Co / Cu',
      '(Cu − Co) / (Cu + Co)',
      '√(2DS / H)',
    ],
    solutionSteps: [
      'Balancing expected marginal profit of selling one more unit against expected loss of unsold stock yields F(Q*) = Cu / (Cu + Co).',
    ],
  },

  // ── OR II — DA ──
  {
    topicId: 'DA',
    prompt: 'Which decision criterion under uncertainty assigns equal probability to every state of nature?',
    correctText: 'Laplace (Equal Likelihood) Criterion',
    distractors: ['Maximin Criterion', 'Minimax Regret Criterion', 'Hurwicz with α = 1'],
    solutionSteps: [
      'Laplace averages all state payoffs for each alternative when no prior probabilities are known.',
    ],
  },
  {
    topicId: 'DA',
    prompt: 'In a Decision Tree diagram, what shapes distinguish decision nodes from chance (state-of-nature) nodes?',
    correctText: 'Squares for decision nodes and circles for chance nodes',
    distractors: [
      'Circles for decision nodes and triangles for chance nodes',
      'Diamonds for decision nodes and hexagons for chance nodes',
      'Triangles for both nodes with dashed borders',
    ],
    solutionSteps: [
      'Backward induction chooses the best branch at square nodes and computes EMV at circle nodes.',
    ],
  },

  // ── OR II — GT ──
  {
    topicId: 'GT',
    prompt: 'What does it mean for a game to be "zero-sum"?',
    correctText: 'One player’s gain equals the other player’s exact loss (payoffs sum to zero)',
    distractors: [
      'Both players always earn positive profit',
      'All matrix entries must equal zero',
      'The game has zero Nash equilibria',
    ],
    solutionSteps: [
      'Purely competitive zero-sum interactions can be represented by a single payoff matrix for the row player.',
    ],
  },
  {
    topicId: 'GT',
    prompt: 'Which equilibrium concept generalizes saddle points to non-zero-sum games where no player gains by unilaterally changing strategy?',
    correctText: 'Nash Equilibrium',
    distractors: ['Pareto Frontier', 'Vogel Penalty', 'Bellman Optimum'],
    solutionSteps: [
      'At a Nash Equilibrium, every player’s chosen strategy is a best response to the others’ choices.',
    ],
  },

  // ── OR II — GP ──
  {
    topicId: 'GP',
    prompt: 'To achieve a "at least" profit goal (LHS ≥ target) in Goal Programming, which deviational variable is minimized?',
    correctText: 'd⁻ (negative / underachievement deviation)',
    distractors: [
      'd⁺ (positive / overachievement deviation)',
      'Both d⁻ and d⁺ equally',
      'Neither variable — convert to a hard equality',
    ],
    solutionSteps: [
      'Overachieving a profit target is desirable, so only shortfall d⁻ is penalized.',
    ],
  },
  {
    topicId: 'GP',
    prompt: 'What distinguishes hard system constraints from soft goals in a Goal Programming formulation?',
    correctText: 'Hard constraints must be satisfied strictly; soft goals include deviational variables that may be nonzero',
    distractors: [
      'Soft goals cannot contain decision variables',
      'Hard constraints have higher numeric weights only',
      'Soft goals are excluded from the objective function',
    ],
    solutionSteps: [
      'Resource or legal limits are modeled as hard constraints with no deviational variables.',
    ],
  },

  // ── OR II — NLP ──
  {
    topicId: 'NLP',
    prompt: 'In the KKT complementary slackness condition λᵢ · gᵢ(x*) = 0, if constraint i is strictly inactive (gᵢ(x*) < 0), what must λᵢ equal?',
    correctText: 'λᵢ = 0',
    distractors: ['λᵢ > 0', 'λᵢ = −1', 'λᵢ = gᵢ(x*)'],
    solutionSteps: [
      'Non-binding constraints exert no force on the optimal point, so their Lagrange multiplier must vanish.',
    ],
  },
  {
    topicId: 'NLP',
    prompt: 'Which optimization behavior characterizes a concave maximization problem?',
    correctText: 'Every local maximum is guaranteed to be a global maximum',
    distractors: [
      'The optimum always lies strictly on a constraint corner',
      'No stationary point can exist inside the feasible region',
      'KKT conditions never apply to concave functions',
    ],
    solutionSteps: [
      'Concavity prevents deceptive local peaks elsewhere in the convex feasible domain.',
    ],
  },
  {
    topicId: 'NLP',
    prompt: 'At a stationary point ∇f(x₁, x₂) = 0, if det(H) > 0 and H₁₁ = ∂²f/∂x₁² > 0, how is the point classified?',
    correctText: 'Local minimum (Hessian is positive definite)',
    distractors: [
      'Local maximum (Hessian is negative definite)',
      'Saddle point (Hessian is indefinite)',
      'Infeasible KKT boundary point',
    ],
    solutionSteps: [
      'Positive leading principal minors (D₁ > 0, D₂ > 0) establish strict convexity locally.',
    ],
  },
  {
    topicId: 'NLP',
    prompt: 'In Golden Section Search, why is the ratio φ = (√5 − 1)/2 ≈ 0.61803 used instead of 0.5?',
    correctText: 'It allows one interior function evaluation to be reused on the next iteration',
    distractors: [
      'It guarantees quadratic convergence like Newton’s method',
      'It removes the need for the objective to be unimodal',
      'It computes the exact Hessian inverse automatically',
    ],
    solutionSteps: [
      'Because φ² = 1 − φ, the surviving interior point sits at the exact golden ratio position in the new bracket.',
    ],
  },

  // ── OR II — AHP ──
  {
    topicId: 'AHP',
    prompt: 'What does Saaty’s Random Index (RI) represent in the AHP Consistency Ratio calculation?',
    correctText: 'The average Consistency Index of a large sample of randomly generated reciprocal matrices of size n',
    distractors: [
      'The largest possible eigenvalue of an n × n matrix',
      'The minimum acceptable priority weight of a criterion',
      'The total number of alternatives minus criteria',
    ],
    solutionSteps: [
      'Comparing CI against RI normalizes matrix consistency by dimension n.',
    ],
  },
  {
    topicId: 'AHP',
    prompt: 'What should a decision maker do if an AHP criteria matrix yields CR = 0.18?',
    correctText: 'Review and revise the inconsistent pairwise comparison judgments to reduce CR ≤ 0.10',
    distractors: [
      'Accept the weights immediately since CR < 0.50',
      'Delete half of the alternatives randomly',
      'Square every entry in the matrix to force consistency',
    ],
    solutionSteps: [
      'High CR indicates contradictory judgments (e.g., A > B, B > C, yet C > A).',
    ],
  },

  // ── OM — ST ──
  {
    topicId: 'ST',
    prompt: 'Which single-machine dispatching rule minimizes weighted mean flow time (∑ wⱼCⱼ)?',
    correctText: 'WSPT (Weighted Shortest Processing Time — ascending pⱼ / wⱼ)',
    distractors: [
      'LPT (Longest Processing Time)',
      'LIFO (Last In, First Out)',
      'EDD (Earliest Due Date)',
    ],
    solutionSteps: [
      'Smith’s Rule proves sorting by non-decreasing pⱼ / wⱼ ratio minimizes weighted flow time.',
    ],
  },
  {
    topicId: 'ST',
    prompt: 'In Johnson’s Rule for a two-machine flow shop, if the smallest remaining processing time belongs to Machine 2, where is that job placed?',
    correctText: 'As late as possible in the remaining sequence',
    distractors: [
      'As early as possible in the remaining sequence',
      'Always in the exact center slot',
      'Removed from the schedule as tardy',
    ],
    solutionSteps: [
      'Machine 1 minimums fill front slots to prevent starving Machine 2; Machine 2 minimums fill rear slots.',
    ],
  },

  // ── OM — FL ──
  {
    topicId: 'FL',
    prompt: 'Why is the Center of Gravity method sometimes adjusted before selecting a real-world warehouse site?',
    correctText: 'Calculated (X*, Y*) coordinates may fall on water, mountains, or areas lacking road access',
    distractors: [
      'It ignores shipment volume weights entirely',
      'It only works for strictly two destinations',
      'It minimizes fixed construction costs exclusively',
    ],
    solutionSteps: [
      'The centroid provides an ideal continuous anchor point that must be paired with practical site feasibility checks.',
    ],
  },
  {
    topicId: 'FL',
    prompt: 'Which location strategy minimizes the sum of weighted straight-line (Euclidean) distances iteratively when the centroid is not exact?',
    correctText: 'Weiszfeld’s iterative weighted-Euclidean procedure',
    distractors: ['Northwest Corner Rule', 'Two-Phase Simplex', 'Westinghouse Rating'],
    solutionSteps: [
      'The centroid minimizes squared Euclidean distance, whereas Weiszfeld minimizes true linear Euclidean distance.',
    ],
  },

  // ── OM — LY ──
  {
    topicId: 'LY',
    prompt: 'What is the main difference between a Product Layout and a Process Layout?',
    correctText: 'Product layouts organize resources around standardized flow; process layouts group similar functions',
    distractors: [
      'Product layouts have higher work-in-process inventory and lower speed',
      'Process layouts are used exclusively for continuous oil refining',
      'Process layouts never allow custom job routing',
    ],
    solutionSteps: [
      'Product layouts excel at high-volume, low-variety production; process layouts excel at high-variety, low-volume job shops.',
    ],
  },
  {
    topicId: 'LY',
    prompt: 'What does Balance Delay equal in an assembly line balancing problem?',
    correctText: '100% − Line Efficiency (%)',
    distractors: [
      'Cycle Time divided by total task time',
      'Number of stations multiplied by Takt Time',
      'Theoretical minimum workstations minus 1',
    ],
    solutionSteps: [
      'Balance delay captures the percentage of total paid workstation time spent idle.',
    ],
  },

  // ── OM — FC ──
  {
    topicId: 'FC',
    prompt: 'Which aggregate planning strategy keeps workforce and production rate constant while absorbing demand swings with inventory or backorders?',
    correctText: 'Level production strategy',
    distractors: ['Chase demand strategy', 'Subcontracting-only strategy', 'Dynamic lot-sizing'],
    solutionSteps: [
      'Level planning stabilizes labor costs and capacity utilization at the expense of higher holding or stockout costs.',
    ],
  },
  {
    topicId: 'FC',
    prompt: 'Why is RMSE (Root Mean Square Error) more sensitive to large forecast mistakes than MAD?',
    correctText: 'Squaring forecast errors penalizes large outliers disproportionately',
    distractors: [
      'RMSE ignores negative errors completely',
      'MAD uses percentage division by actual demand',
      'RMSE divides errors by the smoothing constant α',
    ],
    solutionSteps: [
      'An error twice as large contributes four times as much to MSE/RMSE, flagging severe misses quickly.',
    ],
  },

  // ── OM — CB ──
  {
    topicId: 'CB',
    prompt: 'Under the modified Benefit–Cost Ratio, where are annual operating & maintenance (O&M) costs placed?',
    correctText: 'Subtracted from annual benefits in the numerator: (B − D − O&M) / I',
    distractors: [
      'Multiplied by the discount rate inside the exponent',
      'Omitted entirely from economic comparison',
      'Added to salvage value in the denominator',
    ],
    solutionSteps: [
      'Conventional vs. modified BCR can differ numerically, though both yield the same accept/reject threshold (≥ 1.0).',
    ],
  },
  {
    topicId: 'CB',
    prompt: 'Which engineering economy metric ignores both the time value of money and cash flows occurring after the recovery threshold?',
    correctText: 'Simple Payback Period',
    distractors: ['Net Present Value (NPV)', 'Internal Rate of Return (IRR)', 'Equivalent Uniform Annual Worth'],
    solutionSteps: [
      'Simple payback measures raw recovery time only; pair it with NPV or discounted payback for lifecycle decisions.',
    ],
  },

  // ── OM — EE ──
  {
    topicId: 'EE',
    prompt: 'Which discrete compounding factor converts a uniform annual series A into a single present worth P at interest rate i over n periods?',
    correctText: '(P/A, i, n)',
    distractors: ['(A/P, i, n)', '(F/A, i, n)', '(P/F, i, n)'],
    solutionSteps: [
      'Standard Engineering Economy notation puts the desired quantity first: Find P given A → (P/A, i, n).',
    ],
  },
  {
    topicId: 'EE',
    prompt: 'What is the effective annual interest rate for nominal annual rate r compounded continuously?',
    correctText: 'eʳ − 1',
    distractors: ['(1 + r)ⁿ − 1', 'r / (1 − r)', '1 − e⁻ʳ'],
    solutionSteps: [
      'Taking m → ∞ in (1 + r/m)ᵐ − 1 yields i_eff = eʳ − 1.',
    ],
  },
  {
    topicId: 'EE',
    prompt: 'Which depreciation method allocates the largest depreciation deduction in Year 1 using declining fraction (N − t + 1) / [N(N + 1)/2]?',
    correctText: "Sum-of-the-Years'-Digits (SYD)",
    distractors: ['Straight-Line (SL)', 'Sinking Fund', 'Unit-of-Production'],
    solutionSteps: [
      'SYD uses a linearly declining fraction applied to (Cost − Salvage).',
    ],
  },

  // ── OM — LQ ──
  {
    topicId: 'LQ',
    prompt: 'In Acceptance Sampling, what is Consumer’s Risk (β)?',
    correctText: 'The probability of accepting a poor-quality lot at LTPD',
    distractors: [
      'The probability of rejecting a good lot at AQL',
      'The average fraction defective after 100% screening',
      'The minimum sample size required for zero defects',
    ],
    solutionSteps: [
      'β = P_a(LTPD) is read directly from the OC curve at the Lot Tolerance Percent Defective.',
    ],
  },
  {
    topicId: 'LQ',
    prompt: 'Which SPC control chart monitors the proportion (fraction) defective in samples of varying size nᵢ?',
    correctText: 'p-chart',
    distractors: ['c-chart', 'X̄–R chart', 'I–MR chart'],
    solutionSteps: [
      'p-charts track binomial fraction defective; c-charts track count of defects per fixed unit area/volume.',
    ],
  },
  {
    topicId: 'LQ',
    prompt: 'In Lean Manufacturing, what does the Japanese term "Muda" refer to?',
    correctText: 'Non-value-adding waste (e.g., overproduction, waiting, defects, excess motion)',
    distractors: ['Scheduled preventive maintenance', 'Visual workplace labeling', 'Standardized work pace'],
    solutionSteps: [
      'Eliminating Muda alongside Mura (unevenness) and Muri (overburden) drives Lean flow.',
    ],
  },

  // ── OM — SS ──
  {
    topicId: 'SS',
    prompt: 'In a 2ᵏ Factorial Design of Experiments (DOE), what is the primary advantage over One-Factor-at-a-Time (OFAT) testing?',
    correctText: 'Factorial DOE detects factor interactions efficiently using fewer total runs',
    distractors: [
      'Factorial DOE eliminates the need for randomization',
      'Factorial DOE only tests qualitative attributes',
      'Factorial DOE guarantees p-values below 0.05',
    ],
    solutionSteps: [
      'Testing factor combinations simultaneously reveals synergistic or antagonistic two-way and higher-order interactions.',
    ],
  },
  {
    topicId: 'SS',
    prompt: 'What p-value threshold typically leads to rejecting the null hypothesis H₀ at a 95% confidence level?',
    correctText: 'p < 0.05 (α = 0.05)',
    distractors: ['p > 0.95', 'p = 0.50 exactly', 'p > 0.10'],
    solutionSteps: [
      'When p < α, the observed data are sufficiently unlikely under H₀ to conclude a statistically significant effect.',
    ],
  },

  // ── ERGO — PE ──
  {
    topicId: 'PE',
    prompt: 'Which NIOSH Lifting Equation multiplier accounts for twisting of the torso relative to the sagittal plane?',
    correctText: 'Asymmetry Multiplier (AM)',
    distractors: ['Coupling Multiplier (CM)', 'Vertical Multiplier (VM)', 'Frequency Multiplier (FM)'],
    solutionSteps: [
      'AM = 1 − 0.0032A, penalizing asymmetric lifting angles A up to 135°.',
    ],
  },
  {
    topicId: 'PE',
    prompt: 'When designing a standing workstation’s reach envelope so that nearly all workers can reach controls comfortably, which percentile governs?',
    correctText: '5th Percentile (P5)',
    distractors: ['95th Percentile (P95)', '99th Percentile (P99)', '50th Percentile only'],
    solutionSteps: [
      'Design for reach uses the smallest users (P5); design for clearance uses the largest users (P95).',
    ],
  },

  // ── ERGO — CE ──
  {
    topicId: 'CE',
    prompt: 'In Signal Detection Theory, which matrix cell occurs when a defect is genuinely present and the inspector misses it?',
    correctText: 'Miss (False Negative)',
    distractors: ['Hit (True Positive)', 'False Alarm (Type I)', 'Correct Rejection'],
    solutionSteps: [
      'Signal present + "No" response = Miss; Signal absent + "Yes" response = False Alarm.',
    ],
  },
  {
    topicId: 'CE',
    prompt: 'According to the Hick–Hyman Law, organizing 16 flat menu buttons into 4 balanced groups of 4 buttons does what to choice reaction time?',
    correctText: 'Reduces decision time by lowering uncertainty per selection step',
    distractors: [
      'Doubles reaction time automatically',
      'Eliminates motor movement time completely',
      'Makes entropy negative',
    ],
    solutionSteps: [
      'Chunking reduces visual search load and keeps per-choice entropy lower.',
    ],
  },

  // ── ERGO — MS ──
  {
    topicId: 'MS',
    prompt: 'In Gilbreth’s motion economy principles, which class of Therbligs should be eliminated or minimized whenever possible?',
    correctText: 'Ineffective Therbligs (such as Search, Hold, Delay, and Unavoidable Rest)',
    distractors: [
      'Effective Therbligs (Grasp, Use, Assemble)',
      'Automated machine run cycles',
      'Quality inspection checklists',
    ],
    solutionSteps: [
      'Replacing hand "Hold" with jigs/fixtures and "Search" with shadow boards directly reduces wasted motion.',
    ],
  },
  {
    topicId: 'MS',
    prompt: 'In a Worker–Machine chart, assigning fewer machines than the theoretical ratio N* generally causes what outcome?',
    correctText: 'Higher machine utilization (minimal interference) but greater operator idle time',
    distractors: [
      'Zero operator idle time and massive machine backlog',
      'Elimination of load/unload time',
      'Guaranteed minimum unit cost in every case',
    ],
    solutionSteps: [
      'The optimal integer assignment compares total cost per unit at ⌊N*⌋ versus ⌈N*⌉.',
    ],
  },

  // ── ERGO — TS ──
  {
    topicId: 'TS',
    prompt: 'Why is a Performance Rating (PR) factor applied to Observed Time during a stopwatch time study?',
    correctText: 'To normalize the observed pace to what a qualified operator performs at standard normal pace',
    distractors: [
      'To add coffee breaks and personal delays',
      'To remove measurement outliers automatically',
      'To adjust stopwatch clock drift',
    ],
    solutionSteps: [
      'NT = OT × (PR / 100) removes differences between fast and slow observed workers before adding PFD allowances.',
    ],
  },
  {
    topicId: 'TS',
    prompt: 'Which component is NOT part of standard PFD (Personal, Fatigue, and Delay) allowances?',
    correctText: 'Performance speed rating adjustments',
    distractors: [
      'Personal needs (restroom, hydration)',
      'Basic and variable fatigue recovery',
      'Unavoidable minor workplace delays',
    ],
    solutionSteps: [
      'Performance rating adjusts OT → NT; PFD allowances adjust NT → ST.',
    ],
  },

  // ── ERGO — BE ──
  {
    topicId: 'BE',
    prompt: 'Under the hierarchy of occupational hazard controls, which level is the MOST effective at protecting workers?',
    correctText: 'Elimination (physically removing the hazard)',
    distractors: [
      'Personal Protective Equipment (PPE)',
      'Administrative work rotations',
      'Warning signs and safety posters',
    ],
    solutionSteps: [
      'Hierarchy from most to least effective: Elimination → Substitution → Engineering Controls → Administrative Controls → PPE.',
    ],
  },
  {
    topicId: 'BE',
    prompt: 'How do OSHA TRIR/LTIR/DART differ from DOLE BOSH Frequency Rate (FR) and Severity Rate (SR) in their base hours?',
    correctText: 'OSHA uses 200,000 man-hours while DOLE BOSH uses 1,000,000 man-hours',
    distractors: [
      'OSHA uses 10,000 man-hours while BOSH uses 100,000 man-hours',
      'Both always divide by total annual revenue',
      'BOSH excludes disabling injuries completely',
    ],
    solutionSteps: [
      '200,000 represents ~100 full-time workers/yr; 1,000,000 represents ~500 full-time workers/yr.',
    ],
  },
  { topicId: 'STAT', prompt: 'Which test compares observed categorical counts with expected counts?', correctText: 'Chi-square goodness-of-fit test', distractors: ['Paired t-test', 'Pearson correlation', 'Sign test'], solutionSteps: ['The chi-square goodness-of-fit test compares observed and expected category frequencies.'] },
  { topicId: 'STAT', prompt: 'Which distribution fitting test places the heaviest weight on deviations in the distribution tails?', correctText: 'Anderson–Darling test', distractors: ['Sign test', 'One-sample Z-test', 'Pearson correlation'], solutionSteps: ['Anderson–Darling weights tail mismatches more strongly than Kolmogorov–Smirnov or χ².'] },
  { topicId: 'STAT', prompt: 'If a company tests a new process and obtains p = 0.018 at α = 0.05, what is the correct decision?', correctText: 'Reject H₀', distractors: ['Fail to reject H₀', 'Increase sample size to prove H₀', 'Conclude Type II error occurred'], solutionSteps: ['Because p = 0.018 < α = 0.05, the result is statistically significant, so we reject H₀.'] },
  { topicId: 'STAT', prompt: 'Which nonparametric test compares medians of two paired (dependent) samples using ranked differences?', correctText: 'Wilcoxon signed-rank test', distractors: ['Kruskal–Wallis H test', 'Mann–Whitney U test', 'Chi-square independence test'], solutionSteps: ['Wilcoxon signed-rank operates on signed ranks of paired differences.'] },
  { topicId: 'STAT', prompt: 'Which condition is required to fit a Log-Normal distribution to raw observations?', correctText: 'All observations must be strictly positive (x > 0)', distractors: ['All observations must be integers', 'Sample size must be even', 'Mean must equal zero'], solutionSteps: ['The natural logarithm ln(x) is only defined for x > 0.'] },
  { topicId: 'STAT', prompt: 'When should a Welch two-sample t-test be preferred over a pooled t-test?', correctText: 'When the two independent groups may have unequal variances', distractors: ['When observations are paired', 'When data are categorical counts', 'When population σ is known exactly'], solutionSteps: ['Welch’s t-test adjusts degrees of freedom without assuming equal population variances.'] },
  { topicId: 'STAT', prompt: 'What does a Pearson correlation coefficient of r = −0.92 indicate?', correctText: 'A strong negative linear relationship between X and Y', distractors: ['No relationship between X and Y', 'X causes Y to increase sharply', '92% of Y values are negative'], solutionSteps: ['Magnitude 0.92 indicates strong linear association; negative sign indicates inverse slope.'] },
  { topicId: 'STAT', prompt: 'A QA engineer draws a sample of 5 circuit boards without replacement from a finite lot of 20 boards containing 4 defects. Which distribution gives the exact probability of finding 2 defects?', correctText: 'Hypergeometric distribution', distractors: ['Poisson distribution', 'Exponential distribution', 'Student’s t distribution'], solutionSteps: ['Finite lot size N = 20 with sampling without replacement requires the Hypergeometric distribution.'] },
  { topicId: 'STAT', prompt: 'In Bayes’ Theorem for supplier defect attribution, the denominator P(B) = ∑ P(Aᵢ) · P(B | Aᵢ) represents which rule?', correctText: 'Law of Total Probability', distractors: ['Central Limit Theorem', 'Complementary Slackness', 'Empirical Rule'], solutionSteps: ['The Law of Total Probability sums the joint defect probabilities across all mutually exclusive suppliers.'] },
  { topicId: 'QT', prompt: 'Compared with an M/M/1 queue at the same utilization ρ < 1, what is the expected queue length Lq of an M/D/1 queue?', correctText: 'Half as large (50%)', distractors: ['Twice as large (200%)', 'Identical', 'Zero for all ρ'], solutionSteps: ['Because deterministic service has Cs² = 0, Pollaczek–Khinchine gives Lq(M/D/1) = ρ² / [2(1 − ρ)].'] },
  { topicId: 'QT', prompt: 'Which queueing model uses the Pollaczek–Khinchine formula with arrival rate λ and service-time variance σ²?', correctText: 'M/G/1', distractors: ['M/M/s', 'M/M/1/K', 'G/G/c'], solutionSteps: ['M/G/1 handles Poisson arrivals with any general service distribution given mean and variance.'] },
  { topicId: 'QT', prompt: 'In an M/M/s/K finite-capacity queue, what happens to customers arriving when K customers are already in the system?', correctText: 'They are blocked/lost, reducing the effective arrival rate λ(eff) = λ(1 − P(K))', distractors: ['They wait in an overflow queue with no effect on λ', 'Service rate automatically doubles', 'The system becomes unstable'], solutionSteps: ['Blocking at capacity K lowers effective arrival rate by the factor (1 − P(K)).'] },
];

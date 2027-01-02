import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../components/layout/Navbar';
import Window from '../../components/layout/Window';
import CourseFilterBar, { useCourseFilter } from '../../components/common/CourseFilterBar';
import HubSearchBar, {
  HubSearchEmptyState,
  HUB_COURSE_LABELS,
  matchesHubQuery,
  scoreHubQuery,
} from '../../components/common/HubSearchBar';
import { getModulesForCourse } from '../../services/visual/visualModulesRegistry';
import SolverLockedModal from '../../components/quiz/SolverLockedModal';
import { getActiveOngoingQuiz, ACTIVE_QUIZ_EVENT } from '../../services/quiz/quizSessionStore';
import {
  Opt2DIcon,
  Opt3DIcon,
  PertCpmIcon,
  NetFlowIcon,
  DecTreeIcon,
  MarkovVizIcon,
  QueueSimIcon,
  FishboneIcon,
  WhyWhyIcon,
  RelChartIcon,
  LayoutVizIcon,
  VsmIcon,
  SpcChartIcon,
  ParetoChartIcon,
  QcStatsPlotIcon,
  AffinityRelationsIcon,
  TreePdpcIcon,
  MatrixPrioritizationIcon,
  SipocCtqIcon,
  TpmOeeIcon,
  NioshVizIcon,
  CognitiveCurveVizIcon,
  WorkCurveVizIcon,
  NasaTlxVizIcon,
  BoshEnvVizIcon,
} from '../../components/common/RetroIcons';

const VISUAL_MODULES = [
  { slug: 'optimization-2d', title: '2D OPTIMIZATION GRAPH', Icon: Opt2DIcon, courses: ['OPRE'], keywords: ['2D', 'LP', 'IP', 'NLP', 'Feasible Region', 'Graphical Method', 'Iso-Profit', 'Corner Points', 'Contour', 'OPRE'] },
  { slug: 'optimization-3d', title: '3D OPTIMIZATION GRAPH', Icon: Opt3DIcon, courses: ['OPRE'], keywords: ['3D', 'LP', 'NLP', 'Surface Plot', 'Polytope', 'Paraboloid', 'Optimization', 'OPRE'] },
  { slug: 'pert-cpm', title: 'PERT / CPM FLOWCHART', Icon: PertCpmIcon, courses: ['OPRE'], keywords: ['PERT', 'CPM', 'Activity Network', 'Critical Path', 'Arrow Diagram', 'AOA', 'AON', 'Float', 'Slack', 'Project', 'OPRE'] },
  { slug: 'network-flow', title: 'NETWORK FLOW DIAGRAM', Icon: NetFlowIcon, courses: ['OPRE'], keywords: ['Network Flow', 'Max Flow', 'Min Cut', 'Shortest Path', 'Dijkstra', 'Ford-Fulkerson', 'Graph', 'OPRE'] },
  { slug: 'decision-tree', title: 'DECISION TREE', Icon: DecTreeIcon, courses: ['OPRE'], keywords: ['Decision Tree', 'EMV', 'Rollback', 'Expected Value', 'EVPI', 'Chance Node', 'Decision Node', 'OPRE'] },
  { slug: 'markov-chain', title: 'MARKOV CHAIN DIAGRAM', Icon: MarkovVizIcon, courses: ['OPRE'], keywords: ['Markov', 'State Transition', 'Steady State', 'Directed Graph', 'Stochastic', 'OPRE'] },
  { slug: 'queueing-sim', title: 'QUEUEING SIMULATION', Icon: QueueSimIcon, courses: ['OPRE'], keywords: ['Queueing', 'Queuing', 'Simulation', 'M/M/1', 'M/M/s', 'Waiting Line', 'Utilization', 'OPRE'] },
  { slug: 'fishbone', title: 'FISHBONE DIAGRAM', Icon: FishboneIcon, courses: ['OPMA'], keywords: ['Fishbone', 'Ishikawa', 'Cause and Effect', '6M', 'Root Cause', '7 QC Tools', 'OPMA'] },
  { slug: 'why-why', title: 'WHY–WHY DIAGRAM', Icon: WhyWhyIcon, courses: ['OPMA'], keywords: ['Why-Why', '5 Whys', 'Root Cause', 'RCA', 'Problem Solving', 'OPMA'] },
  { slug: 'rel-chart', title: 'ACTIVITY REL CHART', Icon: RelChartIcon, courses: ['OPMA'], keywords: ['REL Chart', 'Activity Relationship', 'Muther', 'AEIOUX', 'Closeness Rating', 'Layout', 'OPMA'] },
  { slug: 'facility-layout', title: 'FACILITY BLOCK DIAGRAM', Icon: LayoutVizIcon, courses: ['OPMA'], keywords: ['Facility Layout', 'Block Diagram', 'Department Flow', 'From-To', 'Floor Plan', 'OPMA'] },
  { slug: 'vsm', title: 'VALUE STREAM MAPPING', Icon: VsmIcon, courses: ['OPMA'], keywords: ['VSM', 'Value Stream', 'Lean', 'Lead Time', 'Cycle Time', 'Takt Time', 'Kaizen', 'Process Map', 'OPMA'] },
  { slug: 'spc-chart', title: 'SPC CONTROL CHARTS', Icon: SpcChartIcon, courses: ['OPMA'], keywords: ['SPC', 'Control Chart', 'Xbar', 'X-bar', 'R-Chart', 'I-MR', 'p-Chart', 'c-Chart', 'u-Chart', 'UCL', 'LCL', 'Western Electric', '7 QC Tools', 'OPMA'] },
  { slug: 'pareto-chart', title: 'PARETO & CHECK SHEET', Icon: ParetoChartIcon, courses: ['OPMA'], keywords: ['Pareto', 'Check Sheet', '80/20', 'Vital Few', 'Cumulative', 'Defects', '7 QC Tools', 'OPMA'] },
  { slug: 'qc-stats-plot', title: 'HISTOGRAM & SCATTER PLOT', Icon: QcStatsPlotIcon, courses: ['OPMA'], keywords: ['Histogram', 'Scatter', 'Stratification', 'Regression', 'Pearson', 'Cp', 'Cpk', 'Distribution', '7 QC Tools', 'OPMA'] },
  { slug: 'affinity-relations', title: 'AFFINITY & RELATIONS', Icon: AffinityRelationsIcon, courses: ['OPMA'], keywords: ['Affinity', 'Relations Digraph', 'Interrelationship', 'New 7 QC', 'Key Drivers', 'Clusters', 'OPMA'] },
  { slug: 'tree-pdpc', title: 'TREE & PDPC DIAGRAM', Icon: TreePdpcIcon, courses: ['OPMA'], keywords: ['Tree Diagram', 'PDPC', 'Process Decision Program Chart', 'Contingency', 'Countermeasure', 'New 7 QC', 'OPMA'] },
  { slug: 'matrix-prioritization', title: 'MATRIX & PRIORITIZATION', Icon: MatrixPrioritizationIcon, courses: ['OPRE', 'OPMA'], keywords: ['Matrix', 'QFD', 'L-Matrix', 'Prioritization', 'AHP', 'Pairwise', 'Saaty', 'Consistency Ratio', 'New 7 QC', 'OPRE', 'OPMA'] },
  { slug: 'sipoc-ctq', title: 'SIPOC & CTQ TREE', Icon: SipocCtqIcon, courses: ['OPMA'], keywords: ['SIPOC', 'CTQ', 'Critical to Quality', 'Six Sigma', 'DMAIC', 'Suppliers', 'Inputs', 'Outputs', 'Customers', 'OPMA'] },
  { slug: 'tpm-oee', title: 'TPM OEE & 5S / SMED', Icon: TpmOeeIcon, courses: ['OPMA'], keywords: ['TPM', 'OEE', 'TEEP', 'Waterfall', 'Six Big Losses', 'SMED', 'Changeover', '5S', '5S Radar', 'Audit', 'OPMA'] },
  { slug: 'niosh-lifting', title: 'NIOSH LIFTING RISK', Icon: NioshVizIcon, courses: ['ERGO'], keywords: ['ERGO', 'NIOSH', 'RWL', 'Lifting Index', 'HM', 'VM', 'DM', 'AM', 'FM', 'CM', 'Physical Ergonomics'] },
  { slug: 'cognitive-curve', title: 'FITTS & HICK CURVE', Icon: CognitiveCurveVizIcon, courses: ['ERGO'], keywords: ['ERGO', 'Fitts', 'Hick', 'Hyman', 'Reaction Time', 'Movement Time', 'Cognitive Ergonomics'] },
  { slug: 'work-study-chart', title: 'MOTION & LEARNING CURVE', Icon: WorkCurveVizIcon, courses: ['ERGO'], keywords: ['ERGO', 'Learning Curve', 'Wright', 'Two-Handed', 'Motion Balance', 'Time Study'] },
  { slug: 'nasa-tlx', title: 'NASA-TLX & ANTHROPOMETRY', Icon: NasaTlxVizIcon, courses: ['ERGO'], keywords: ['ERGO', 'NASA-TLX', 'Workload', 'Anthropometry', 'Percentile', 'Bell Curve', 'P5', 'P95'] },
  { slug: 'bosh-env', title: 'BOSH / ISO NOISE & WBGT', Icon: BoshEnvVizIcon, courses: ['ERGO'], keywords: ['ERGO', 'BOSH', 'ISO', 'Noise', 'TWA', 'Dose', 'dBA', 'WBGT', 'Heat Stress'] },
];

const COURSE_FILTERS = [
  { id: 'ALL', label: `ALL (${VISUAL_MODULES.length})` },
  { id: 'OPRE', label: `OPRE (${getModulesForCourse('OPRE').length})` },
  { id: 'OPMA', label: `OPMA (${getModulesForCourse('OPMA').length})` },
  { id: 'ERGO', label: `ERGO (${getModulesForCourse('ERGO').length})` },
];

/**
 * VisualHubPage (/visuals)
 * Unified 25-card Visuals hub with course filter chips (ALL | OPRE | OPMA | ERGO).
 */
const VisualHubPage = () => {
  const navigate = useNavigate();
  const [activeCourse, setActiveCourse] = useCourseFilter({ includeAll: true });

  const [searchQuery, setSearchQuery] = useState('');
  const [ongoingQuiz, setOngoingQuiz] = useState(() => getActiveOngoingQuiz());
  const [lockedPromptTitle, setLockedPromptTitle] = useState(null);
  const [pinnedSlugs, setPinnedSlugs] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('pod_pinned_visuals') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const togglePin = (slug) => {
    setPinnedSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug];
      try {
        localStorage.setItem('pod_pinned_visuals', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const sync = () => setOngoingQuiz(getActiveOngoingQuiz());
    sync();
    window.addEventListener(ACTIVE_QUIZ_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ACTIVE_QUIZ_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const { visibleModules, resultSummary } = useMemo(() => {
    const courseScoped =
      activeCourse === 'ALL'
        ? VISUAL_MODULES
        : (() => {
            const allowedSlugs = new Set(getModulesForCourse(activeCourse));
            return VISUAL_MODULES.filter((m) => allowedSlugs.has(m.slug));
          })();

    if (!searchQuery.trim()) {
      return { visibleModules: courseScoped, resultSummary: '' };
    }

    const scopedMatches = courseScoped
      .filter((item) => matchesHubQuery(item, searchQuery))
      .sort((a, b) => scoreHubQuery(b, searchQuery) - scoreHubQuery(a, searchQuery));
    if (scopedMatches.length === 0 && activeCourse !== 'ALL') {
      const allMatches = VISUAL_MODULES.filter((item) => matchesHubQuery(item, searchQuery)).sort(
        (a, b) => scoreHubQuery(b, searchQuery) - scoreHubQuery(a, searchQuery)
      );
      if (allMatches.length > 0) {
        return {
          visibleModules: allMatches,
          resultSummary: `0 in ${HUB_COURSE_LABELS[activeCourse]} · Showing ${allMatches.length} match${allMatches.length === 1 ? '' : 'es'} across ALL courses`,
        };
      }
    }

    return {
      visibleModules: scopedMatches,
      resultSummary:
        scopedMatches.length > 0
          ? `${scopedMatches.length} match${scopedMatches.length === 1 ? '' : 'es'}`
          : '',
    };
  }, [activeCourse, searchQuery]);

  const handleOpenModule = (slug, title) => {
    if (ongoingQuiz) {
      setLockedPromptTitle(title);
      return;
    }
    if (slug === 'optimization-2d' && activeCourse === 'OPRE') {
      navigate(`/visuals/${slug}`, { state: { initialMode: 'LP' } });
      return;
    } else if (slug === 'optimization-3d' && activeCourse === 'OPRE') {
      navigate(`/visuals/${slug}`, { state: { initialMode: 'LP_3D' } });
      return;
    } else if (slug === 'matrix-prioritization' && activeCourse === 'OPRE') {
      navigate(`/visuals/${slug}`, { state: { initialMode: 'AHP_PAIRWISE' } });
      return;
    }
    navigate(`/visuals/${slug}`);
  };

  return (
    <div className="visual-hub-wrapper">
      <Navbar backTo="/" label="RETURN TO MAIN SYSTEM" />

      <CourseFilterBar
        value={activeCourse}
        onChange={setActiveCourse}
        options={COURSE_FILTERS}
        ariaLabel="Visuals course categories"
      />

      <div
        style={{
          fontSize: '0.68rem',
          fontWeight: 700,
          letterSpacing: '0.09em',
          color: 'var(--text-dim)',
          background: 'var(--surface-floating)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '999px',
          padding: '3px 12px',
          textAlign: 'center',
          backdropFilter: 'blur(6px)',
        }}
      >
        25 UNIQUE VISUALS · MATRIX &amp; PRIORITIZATION SHARED BY OPRE &amp; OPMA
      </div>

      <HubSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search visuals..."
        ariaLabel="Search visuals"
        resultSummary={resultSummary}
      />

      {visibleModules.length > 0 ? (
        <div className="visual-hub-grid">
          {[...visibleModules]
            .sort((a, b) => Number(pinnedSlugs.includes(b.slug)) - Number(pinnedSlugs.includes(a.slug)))
            .map(({ slug, title, Icon }) => {
              const pinned = pinnedSlugs.includes(slug);
              return (
                <div key={slug} style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '100%' }}>
                  <Window
                    title={title}
                    svgIcon={<Icon />}
                    onClick={() => handleOpenModule(slug, title)}
                    altText={title}
                    locked={Boolean(ongoingQuiz)}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin(slug);
                    }}
                    aria-label={pinned ? `Unpin ${title}` : `Pin ${title} to top`}
                    aria-pressed={pinned}
                    title={pinned ? 'Unpin favorite visual' : 'Pin visual to top'}
                    style={{
                      position: 'absolute',
                      top: '6px',
                      right: '8px',
                      zIndex: 4,
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      border: `1px solid ${pinned ? 'var(--neon)' : 'var(--border-subtle)'}`,
                      background: pinned ? 'var(--neon)' : 'var(--bg-panel)',
                      color: pinned ? 'var(--on-neon)' : 'var(--text-dim)',
                      fontSize: '0.75rem',
                      lineHeight: 1,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {pinned ? '★' : '☆'}
                  </button>
                </div>
              );
            })}
        </div>
      ) : (
        <HubSearchEmptyState
          entityLabel="VISUALS"
          query={searchQuery}
          onClear={() => setSearchQuery('')}
        />
      )}

      <SolverLockedModal
        open={Boolean(lockedPromptTitle && ongoingQuiz)}
        mode="visual"
        itemTitle={lockedPromptTitle || ''}
        ongoingQuiz={ongoingQuiz}
        onClose={() => setLockedPromptTitle(null)}
      />
    </div>
  );
};

export default VisualHubPage;

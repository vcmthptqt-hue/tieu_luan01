import { create } from 'zustand';
import essayGraphRaw from '../data/essay-graph.demo.json';
import { QUY_NHON_POIS } from '../data/quynhon-pois';
import { GraphDatasetSchema } from '../lib/schemas';
import { runAlgorithm, runComparisonBenchmark } from '../algorithms/benchmark';
import { runExpertInference } from '../knowledge/inferenceEngine';
import { buildMultiStopItinerary } from '../knowledge/itineraryPlanner';
import type { WeatherData } from '../providers/externalProviders';
import type {
  AlgorithmId,
  AlgorithmResult,
  BenchmarkRow,
  CostMetric,
  GraphDataset,
  GraphMode,
  HeuristicMode,
} from '../types/graph';
import type {
  ChatMessage,
  ItineraryResult,
  PlaceFrame,
  PoiCategory,
  RuleEvaluation,
} from '../types/knowledge';

export type SidebarTab = 'algorithm' | 'chatbot' | 'explore';
export type InspectorTab = 'trace' | 'compare' | 'rules' | 'pseudocode';
export type DrawerTab = 'overview' | 'ai' | 'reviews' | 'video';
export type BaseMapLayer = 'osm' | 'graph-only';

const ACADEMIC_GRAPH = GraphDatasetSchema.parse(essayGraphRaw) as GraphDataset;

function computeInitialResult(
  graph: GraphDataset,
  algorithm: AlgorithmId,
  startId: string,
  goalId: string,
  costMetric: CostMetric,
  heuristicMode: HeuristicMode
): AlgorithmResult {
  return runAlgorithm(algorithm, graph, startId, goalId, {
    costMetric,
    heuristicMode,
    recordTrace: true,
  });
}

const initialResult = computeInitialResult(
  ACADEMIC_GRAPH,
  'astar',
  ACADEMIC_GRAPH.defaultStart,
  ACADEMIC_GRAPH.defaultGoal,
  'distance',
  'essay'
);

interface QMapState {
  // Graphs
  academicGraph: GraphDataset;
  extendedGraph: GraphDataset | null;
  extendedGraphLoading: boolean;
  extendedGraphError: string | null;
  graphMode: GraphMode;

  // Algorithm configuration & trace (isolated from UI drawer/filter state)
  algorithm: AlgorithmId;
  startNodeId: string;
  goalNodeId: string;
  costMetric: CostMetric;
  heuristicMode: HeuristicMode;
  result: AlgorithmResult;
  stepIndex: number;
  isPlaying: boolean;
  speed: number;
  nodePickMode: 'start' | 'goal' | null;
  hoveredNodeId: string | null;

  // Comparison
  comparisonRows: BenchmarkRow[];
  comparisonResults: Record<AlgorithmId, AlgorithmResult> | null;
  highlightedCompareAlgo: AlgorithmId | null;
  showCompareOverlay: boolean;

  // Map & visual layers
  baseMapLayer: BaseMapLayer;
  showGraphLayer: boolean;
  showPoiLayer: boolean;
  showEdgeWeights: boolean;
  showNodeLabels: boolean;
  showHeuristic: boolean;
  showLegend: boolean;
  fitTrigger: number;
  userLocation: { lat: number; lng: number; isDemo: boolean } | null;
  weather: WeatherData | null;

  // Layout & UI
  sidebarOpen: boolean;
  sidebarTab: SidebarTab;
  inspectorOpen: boolean;
  inspectorHeight: number;
  inspectorTab: InspectorTab;
  presentationMode: boolean;
  reduceMotion: boolean;
  mobileSheetState: 'collapsed' | 'half' | 'expanded';

  // POI, Search, Filters & Right Drawer
  pois: PlaceFrame[];
  selectedRegion: string;
  selectedCategory: PoiCategory;
  selectedSubcategory: string | null;
  searchQuery: string;
  activeCollectionId: string | null;
  selectedPoiId: string | null;
  drawerTab: DrawerTab;

  // Knowledge, Chatbot & Itinerary
  messages: ChatMessage[];
  activeRules: RuleEvaluation[];
  activeItinerary: ItineraryResult | null;
  customStops: PlaceFrame[];

  // Actions
  loadExtendedGraph: () => Promise<void>;
  setGraphMode: (mode: GraphMode) => void;
  setAlgorithm: (algo: AlgorithmId) => void;
  setStartNode: (id: string) => void;
  setGoalNode: (id: string) => void;
  setRoutePointInExtended: (role: 'start' | 'goal', nodeId: string) => Promise<void>;
  swapStartGoal: () => void;
  setCostMetric: (metric: CostMetric) => void;
  setHeuristicMode: (mode: HeuristicMode) => void;
  setNodePickMode: (mode: 'start' | 'goal' | null) => void;
  handleGraphNodeClick: (id: string) => void;
  setHoveredNodeId: (id: string | null) => void;

  // Playback
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  nextStep: () => void;
  prevStep: () => void;
  resetTrace: () => void;
  replayTrace: () => void;
  jumpToEnd: () => void;
  seekStep: (index: number) => void;
  setSpeed: (speed: number) => void;

  // Comparison
  runComparison: () => void;
  setHighlightedCompareAlgo: (algo: AlgorithmId | null) => void;
  toggleCompareOverlay: () => void;
  resetComparison: () => void;

  // Map toggles
  setBaseMapLayer: (layer: BaseMapLayer) => void;
  toggleMapLayerFlag: (
    key:
      | 'showGraphLayer'
      | 'showPoiLayer'
      | 'showEdgeWeights'
      | 'showNodeLabels'
      | 'showHeuristic'
      | 'showLegend'
  ) => void;
  triggerFitBounds: () => void;
  setUserLocation: (loc: { lat: number; lng: number; isDemo: boolean } | null) => void;
  setWeather: (weather: WeatherData | null) => void;

  // Layout
  setSidebarOpen: (open: boolean) => void;
  setSidebarTab: (tab: SidebarTab) => void;
  setInspectorOpen: (open: boolean) => void;
  setInspectorHeight: (height: number) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  setPresentationMode: (active: boolean) => void;
  togglePresentationMode: () => void;
  toggleReduceMotion: () => void;
  setMobileSheetState: (state: 'collapsed' | 'half' | 'expanded') => void;

  // Filter / Drawer
  setSelectedRegion: (region: string) => void;
  setSelectedCategory: (cat: PoiCategory) => void;
  setSelectedSubcategory: (sub: string | null) => void;
  setSearchQuery: (q: string) => void;
  setActiveCollectionId: (id: string | null) => void;
  openPoiDrawer: (poiId: string, tab?: DrawerTab) => void;
  closePoiDrawer: () => void;
  setDrawerTab: (tab: DrawerTab) => void;

  // Chatbot & Itinerary
  sendChatMessage: (text: string) => void;
  clearChat: () => void;
  applyItineraryToMap: (itinerary: ItineraryResult) => void;
  addStopToItinerary: (poi: PlaceFrame) => void;
  removeStopFromItinerary: (poiId: string) => void;
  clearItinerary: () => void;
}

function getActiveDataset(state: Pick<QMapState, 'graphMode' | 'academicGraph' | 'extendedGraph'>): GraphDataset {
  if (state.graphMode === 'extended' && state.extendedGraph) {
    return state.extendedGraph;
  }
  return state.academicGraph;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  content:
    'Xin chào! Tôi là trợ lý du lịch QMap chạy ở chế độ suy diễn cục bộ dựa trên Khung tri thức (Frame) và hệ luật IF–THEN (không cần API key). Hãy hỏi về ẩm thực, ngân sách, lịch trình Quy Nhơn hoặc chọn câu hỏi gợi ý bên dưới.',
  timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  mode: 'local-rules',
};

export const useQMapStore = create<QMapState>((set, get) => ({
  academicGraph: ACADEMIC_GRAPH,
  extendedGraph: null,
  extendedGraphLoading: false,
  extendedGraphError: null,
  graphMode: 'academic',

  algorithm: 'astar',
  startNodeId: ACADEMIC_GRAPH.defaultStart,
  goalNodeId: ACADEMIC_GRAPH.defaultGoal,
  costMetric: 'distance',
  heuristicMode: 'essay',
  result: initialResult,
  stepIndex: 0,
  isPlaying: false,
  speed: 1,
  nodePickMode: null,
  hoveredNodeId: null,

  comparisonRows: [],
  comparisonResults: null,
  highlightedCompareAlgo: null,
  showCompareOverlay: false,

  baseMapLayer: 'osm',
  showGraphLayer: true,
  showPoiLayer: false, // Clean focus on academic 6-node graph initially
  showEdgeWeights: true,
  showNodeLabels: true,
  showHeuristic: true,
  showLegend: true,
  fitTrigger: 0,
  userLocation: null,
  weather: null,

  sidebarOpen: true,
  sidebarTab: 'algorithm',
  inspectorOpen: true,
  inspectorHeight: 228,
  inspectorTab: 'trace',
  presentationMode: false,
  reduceMotion: false,
  mobileSheetState: 'collapsed',

  pois: QUY_NHON_POIS,
  selectedRegion: 'Tất cả Quy Nhơn',
  selectedCategory: 'all',
  selectedSubcategory: null,
  searchQuery: '',
  activeCollectionId: null,
  selectedPoiId: null,
  drawerTab: 'overview',

  messages: [WELCOME_MESSAGE],
  activeRules: [],
  activeItinerary: null,
  customStops: [],

  loadExtendedGraph: async () => {
    const state = get();
    if (state.extendedGraph || state.extendedGraphLoading) return;
    set({ extendedGraphLoading: true, extendedGraphError: null });
    try {
      const base = import.meta.env.BASE_URL ?? '/';
      const url = `${base.endsWith('/') ? base : base + '/'}data/quynhon-graph.json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: unknown = await res.json();
      const parsed = GraphDatasetSchema.parse(json) as GraphDataset;
      set({ extendedGraph: parsed, extendedGraphLoading: false });
    } catch {
      set({
        extendedGraphLoading: false,
        extendedGraphError: 'Không tải được đồ thị Quy Nhơn mở rộng. Vui lòng thử lại.',
      });
    }
  },

  setGraphMode: (mode) => {
    const state = get();
    if (mode === 'extended' && !state.extendedGraph) {
      void get().loadExtendedGraph().then(() => {
        const loaded = get().extendedGraph;
        if (loaded) {
          const hMode: HeuristicMode = state.heuristicMode === 'essay' ? 'haversine' : state.heuristicMode;
          const result = computeInitialResult(
            loaded,
            state.algorithm,
            loaded.defaultStart,
            loaded.defaultGoal,
            state.costMetric,
            hMode
          );
          set({
            graphMode: 'extended',
            startNodeId: loaded.defaultStart,
            goalNodeId: loaded.defaultGoal,
            heuristicMode: hMode,
            result,
            stepIndex: 0,
            isPlaying: false,
            showPoiLayer: true,
            comparisonRows: [],
            comparisonResults: null,
            highlightedCompareAlgo: null,
            fitTrigger: get().fitTrigger + 1,
          });
        }
      });
      return;
    }

    const dataset = mode === 'extended' && state.extendedGraph ? state.extendedGraph : state.academicGraph;
    const hMode: HeuristicMode =
      mode === 'extended' && state.heuristicMode === 'essay'
        ? 'haversine'
        : mode === 'academic'
        ? 'essay'
        : state.heuristicMode;
    const result = computeInitialResult(
      dataset,
      state.algorithm,
      dataset.defaultStart,
      dataset.defaultGoal,
      state.costMetric,
      hMode
    );
    set({
      graphMode: mode,
      startNodeId: dataset.defaultStart,
      goalNodeId: dataset.defaultGoal,
      heuristicMode: hMode,
      result,
      stepIndex: 0,
      isPlaying: false,
      showPoiLayer: mode === 'extended',
      comparisonRows: [],
      comparisonResults: null,
      highlightedCompareAlgo: null,
      nodePickMode: null,
      fitTrigger: state.fitTrigger + 1,
    });
  },

  setAlgorithm: (algo) => {
    const state = get();
    const dataset = getActiveDataset(state);
    const result = computeInitialResult(
      dataset,
      algo,
      state.startNodeId,
      state.goalNodeId,
      state.costMetric,
      state.heuristicMode
    );
    set({
      algorithm: algo,
      result,
      stepIndex: 0,
      isPlaying: false,
      highlightedCompareAlgo: null,
      inspectorTab: state.inspectorTab === 'compare' ? 'trace' : state.inspectorTab,
    });
  },

  setStartNode: (id) => {
    const state = get();
    const dataset = getActiveDataset(state);
    const result = computeInitialResult(
      dataset,
      state.algorithm,
      id,
      state.goalNodeId,
      state.costMetric,
      state.heuristicMode
    );
    set({ startNodeId: id, result, stepIndex: 0, isPlaying: false, nodePickMode: null });
  },

  setGoalNode: (id) => {
    const state = get();
    const dataset = getActiveDataset(state);
    const result = computeInitialResult(
      dataset,
      state.algorithm,
      state.startNodeId,
      id,
      state.costMetric,
      state.heuristicMode
    );
    set({ goalNodeId: id, result, stepIndex: 0, isPlaying: false, nodePickMode: null });
  },

  setRoutePointInExtended: async (role, nodeId) => {
    if (!get().extendedGraph) {
      await get().loadExtendedGraph();
    }
    const loaded = get().extendedGraph;
    if (!loaded) return;
    const state = get();
    const startId = role === 'start' ? nodeId : state.graphMode === 'extended' ? state.startNodeId : loaded.defaultStart;
    const goalId = role === 'goal' ? nodeId : state.graphMode === 'extended' ? state.goalNodeId : loaded.defaultGoal;
    const hMode: HeuristicMode = state.heuristicMode === 'essay' ? 'haversine' : state.heuristicMode;
    const result = computeInitialResult(
      loaded,
      state.algorithm,
      startId,
      goalId,
      state.costMetric,
      hMode
    );
    set({
      graphMode: 'extended',
      startNodeId: startId,
      goalNodeId: goalId,
      heuristicMode: hMode,
      result,
      stepIndex: 0,
      isPlaying: false,
      showPoiLayer: true,
      showGraphLayer: true,
      nodePickMode: null,
      comparisonRows: [],
      comparisonResults: null,
      highlightedCompareAlgo: null,
      fitTrigger: get().fitTrigger + 1,
    });
  },

  swapStartGoal: () => {
    const state = get();
    const dataset = getActiveDataset(state);
    const newStart = state.goalNodeId;
    const newGoal = state.startNodeId;
    const result = computeInitialResult(
      dataset,
      state.algorithm,
      newStart,
      newGoal,
      state.costMetric,
      state.heuristicMode
    );
    set({
      startNodeId: newStart,
      goalNodeId: newGoal,
      result,
      stepIndex: 0,
      isPlaying: false,
    });
  },

  setCostMetric: (metric) => {
    const state = get();
    const dataset = getActiveDataset(state);
    const result = computeInitialResult(
      dataset,
      state.algorithm,
      state.startNodeId,
      state.goalNodeId,
      metric,
      state.heuristicMode
    );
    set({ costMetric: metric, result, stepIndex: 0, isPlaying: false });
  },

  setHeuristicMode: (mode) => {
    const state = get();
    const dataset = getActiveDataset(state);
    const result = computeInitialResult(
      dataset,
      state.algorithm,
      state.startNodeId,
      state.goalNodeId,
      state.costMetric,
      mode
    );
    set({ heuristicMode: mode, result, stepIndex: 0, isPlaying: false });
  },

  setNodePickMode: (mode) => set({ nodePickMode: mode }),

  handleGraphNodeClick: (id) => {
    const state = get();
    if (state.nodePickMode === 'start') {
      get().setStartNode(id);
    } else if (state.nodePickMode === 'goal') {
      get().setGoalNode(id);
    } else {
      set({ hoveredNodeId: id });
    }
  },

  setHoveredNodeId: (id) => set({ hoveredNodeId: id }),

  play: () => {
    const { stepIndex, result } = get();
    if (stepIndex >= result.snapshots.length - 1) {
      set({ stepIndex: 0, isPlaying: true });
    } else {
      set({ isPlaying: true });
    }
  },
  pause: () => set({ isPlaying: false }),
  togglePlay: () => {
    const { isPlaying } = get();
    if (isPlaying) get().pause();
    else get().play();
  },
  nextStep: () => {
    const { stepIndex, result } = get();
    const maxIdx = Math.max(0, result.snapshots.length - 1);
    set({ stepIndex: Math.min(maxIdx, stepIndex + 1), isPlaying: false });
  },
  prevStep: () => {
    const { stepIndex } = get();
    set({ stepIndex: Math.max(0, stepIndex - 1), isPlaying: false });
  },
  resetTrace: () => set({ stepIndex: 0, isPlaying: false }),
  replayTrace: () => set({ stepIndex: 0, isPlaying: true }),
  jumpToEnd: () => {
    const { result } = get();
    set({ stepIndex: Math.max(0, result.snapshots.length - 1), isPlaying: false });
  },
  seekStep: (index) => {
    const { result } = get();
    const clamped = Math.max(0, Math.min(result.snapshots.length - 1, index));
    set({ stepIndex: clamped, isPlaying: false });
  },
  setSpeed: (speed) => set({ speed }),

  runComparison: () => {
    const state = get();
    const dataset = getActiveDataset(state);
    const { rows, results } = runComparisonBenchmark(
      dataset,
      state.startNodeId,
      state.goalNodeId,
      {
        costMetric: state.costMetric,
        heuristicMode: state.heuristicMode,
      }
    );
    set({
      comparisonRows: rows,
      comparisonResults: results,
      inspectorOpen: true,
      inspectorTab: 'compare',
      isPlaying: false,
      mobileSheetState: state.mobileSheetState === 'collapsed' ? 'half' : state.mobileSheetState,
    });
  },
  setHighlightedCompareAlgo: (algo) => set({ highlightedCompareAlgo: algo }),
  toggleCompareOverlay: () => set((s) => ({ showCompareOverlay: !s.showCompareOverlay })),
  resetComparison: () =>
    set({
      comparisonRows: [],
      comparisonResults: null,
      highlightedCompareAlgo: null,
      showCompareOverlay: false,
    }),

  setBaseMapLayer: (layer) => set({ baseMapLayer: layer }),
  toggleMapLayerFlag: (key) => set((s) => ({ [key]: !s[key] })),
  triggerFitBounds: () => set((s) => ({ fitTrigger: s.fitTrigger + 1 })),
  setUserLocation: (loc) => set({ userLocation: loc }),
  setWeather: (weather) => set({ weather }),

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setSidebarTab: (tab) => set({ sidebarTab: tab }),
  setInspectorOpen: (open) => set({ inspectorOpen: open }),
  setInspectorHeight: (height) =>
    set({ inspectorHeight: Math.max(140, Math.min(440, height)) }),
  setInspectorTab: (tab) => set({ inspectorTab: tab, inspectorOpen: true }),
  setPresentationMode: (active) =>
    set({
      presentationMode: active,
      sidebarOpen: active ? true : get().sidebarOpen,
      inspectorOpen: active ? true : get().inspectorOpen,
      showPoiLayer: active ? false : get().graphMode === 'extended',
      fitTrigger: get().fitTrigger + 1,
    }),
  togglePresentationMode: () => {
    const next = !get().presentationMode;
    get().setPresentationMode(next);
  },
  toggleReduceMotion: () => {
    const next = !get().reduceMotion;
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('reduce-motion', next);
    }
    set({ reduceMotion: next });
  },
  setMobileSheetState: (state) => set({ mobileSheetState: state }),

  setSelectedRegion: (region) => set({ selectedRegion: region, activeCollectionId: null }),
  setSelectedCategory: (cat) =>
    set({ selectedCategory: cat, selectedSubcategory: null, activeCollectionId: null, showPoiLayer: true }),
  setSelectedSubcategory: (sub) => set({ selectedSubcategory: sub, showPoiLayer: true }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setActiveCollectionId: (id) => set({ activeCollectionId: id, showPoiLayer: true }),
  openPoiDrawer: (poiId, tab = 'overview') =>
    set({
      selectedPoiId: poiId,
      drawerTab: tab,
    }),
  closePoiDrawer: () => set({ selectedPoiId: null }),
  setDrawerTab: (tab) => set({ drawerTab: tab }),

  sendChatMessage: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const state = get();
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      mode: 'local-rules',
    };

    const runWithGraph = (graph: GraphDataset, userMsgAlreadyAdded: boolean) => {
      const inference = runExpertInference(
        trimmed,
        state.pois,
        graph,
        'N1',
        state.weather
          ? { isRainy: state.weather.isRainy, temperatureC: state.weather.temperatureC, description: state.weather.description }
          : null,
        state.customStops.map((s) => s.id)
      );
      const botMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        content: inference.summaryText,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        mode: 'local-rules',
        intent: inference.intent,
        firedRules: inference.firedRules,
        recommendedPois: inference.recommendedPois,
        itinerary: inference.itinerary,
        missingDataWarning: inference.missingDataWarning,
      };
      set((s) => ({
        messages: userMsgAlreadyAdded ? [...s.messages, botMsg] : [...s.messages, userMsg, botMsg],
        activeRules: inference.firedRules,
        inspectorTab: 'rules',
        inspectorOpen: true,
      }));
    };

    if (state.extendedGraph) {
      runWithGraph(state.extendedGraph, false);
    } else {
      set({ messages: [...state.messages, userMsg] });
      void get().loadExtendedGraph().then(() => {
        const loaded = get().extendedGraph;
        if (loaded) runWithGraph(loaded, true);
      });
    }
  },

  clearChat: () => set({ messages: [WELCOME_MESSAGE], activeRules: [] }),

  applyItineraryToMap: (itinerary) => {
    const state = get();
    const apply = () => {
      set({
        graphMode: 'extended',
        showPoiLayer: true,
        showGraphLayer: true,
        activeItinerary: itinerary,
        customStops: itinerary.stops,
        fitTrigger: get().fitTrigger + 1,
        mobileSheetState: 'collapsed',
      });
    };
    if (!state.extendedGraph) {
      void get().loadExtendedGraph().then(apply);
    } else {
      apply();
    }
  },

  addStopToItinerary: (poi) => {
    const state = get();
    const apply = (graph: GraphDataset) => {
      const exists = state.customStops.some((s) => s.id === poi.id);
      const nextStops = exists ? state.customStops : [...state.customStops, poi];
      const itin = buildMultiStopItinerary(graph, 'N1', nextStops);
      set({
        customStops: nextStops,
        activeItinerary: itin,
        graphMode: 'extended',
        showPoiLayer: true,
        fitTrigger: get().fitTrigger + 1,
      });
    };
    if (state.extendedGraph) apply(state.extendedGraph);
    else void get().loadExtendedGraph().then(() => {
      const g = get().extendedGraph;
      if (g) apply(g);
    });
  },

  removeStopFromItinerary: (poiId) => {
    const state = get();
    const nextStops = state.customStops.filter((s) => s.id !== poiId);
    if (nextStops.length === 0 || !state.extendedGraph) {
      set({ customStops: nextStops, activeItinerary: null });
      return;
    }
    const itin = buildMultiStopItinerary(state.extendedGraph, 'N1', nextStops);
    set({ customStops: nextStops, activeItinerary: itin });
  },

  clearItinerary: () => set({ customStops: [], activeItinerary: null }),
}));

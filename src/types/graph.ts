export type GraphMode = 'academic' | 'extended';
export type AlgorithmId = 'bfs' | 'dfs' | 'dijkstra' | 'astar';
export type CostMetric = 'distance' | 'duration';
export type HeuristicMode = 'essay' | 'haversine' | 'euclidean' | 'zero';

export type DataStatus = 'verified' | 'demo' | 'unavailable' | 'live';

export interface GraphNode {
  id: string;
  name: string;
  shortLabel?: string;
  latitude: number;
  longitude: number;
  /** Heuristic value in kilometers (distance) provided by dataset/essay */
  heuristic?: number;
  /** Optional linked POI identifier */
  linkedPoiId?: string;
  /** Schematic SVG coordinates (0-1000 x 0-560) for Graph Only clarity */
  x?: number;
  y?: number;
  description?: string;
  area?: string;
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  /** Distance in meters (internal canonical unit) */
  distanceMeters: number;
  /** Estimated duration in seconds (internal canonical unit) */
  estimatedDurationSeconds: number;
  directed: boolean;
  roadName?: string;
  geometry?: [number, number][];
  source: string;
}

export interface GraphDataset {
  id: string;
  mode: GraphMode;
  title: string;
  subtitle: string;
  dataStatus: DataStatus;
  sourceLabel: string;
  lastUpdated: string;
  defaultStart: string;
  defaultGoal: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export type TraceEventType =
  | 'INITIALIZE'
  | 'POP_CURRENT'
  | 'EXAMINE_EDGE'
  | 'DISCOVER_NODE'
  | 'RELAX_EDGE'
  | 'UPDATE_COST'
  | 'UPDATE_PARENT'
  | 'SKIP_EDGE'
  | 'MOVE_TO_CLOSED'
  | 'REOPEN_NODE'
  | 'GOAL_FOUND'
  | 'RECONSTRUCT_PATH'
  | 'COMPLETED'
  | 'NO_PATH';

export type NodeVisualStatus =
  | 'unvisited'
  | 'open'
  | 'closed'
  | 'current'
  | 'path';

export interface TraceSnapshot {
  stepIndex: number;
  /** Presentation group index (increments when a vertex is popped/expanded) */
  expansionStep: number;
  eventType: TraceEventType;
  currentVertex: string | null;
  activeEdge: { from: string; to: string; id?: string } | null;
  openList: string[];
  closedList: string[];
  gValues: Record<string, number>;
  hValues: Record<string, number>;
  fValues: Record<string, number>;
  parentMap: Record<string, string | null>;
  changedNodes: string[];
  expandedCount: number;
  discoveredCount: number;
  maxOpenSize: number;
  explanation: string;
  pseudocodeLine: number;
  path: string[];
  pathEdgeIds: string[];
  isGoalFound: boolean;
  isComplete: boolean;
  noPath: boolean;
}

export interface AlgorithmRunOptions {
  costMetric: CostMetric;
  heuristicMode: HeuristicMode;
  /** Max speed (m/s) used when converting haversine/euclidean distance to time heuristic */
  maxSpeedMps?: number;
  /** Whether to record full trace snapshots (false for pure speed benchmarks) */
  recordTrace?: boolean;
}

export interface AlgorithmResult {
  algorithm: AlgorithmId;
  found: boolean;
  path: string[];
  edgeIds: string[];
  /** Cost in canonical unit (meters for distance, seconds for duration) */
  totalCost: number;
  /** Total distance along found path in meters */
  totalDistanceMeters: number;
  /** Total estimated duration along found path in seconds */
  totalDurationSeconds: number;
  edgeCount: number;
  expandedCount: number;
  discoveredCount: number;
  maxOpenSize: number;
  stepCount: number;
  /** Execution duration measured with performance.now() without animation or UI */
  executionMs: number;
  isOptimalByWeight: boolean;
  heuristicWarning: string | null;
  snapshots: TraceSnapshot[];
  /** Summary of optimality for comparison table */
  optimalityNote: string;
}

export interface BenchmarkRow {
  algorithm: AlgorithmId;
  label: string;
  found: boolean;
  path: string[];
  edgeCount: number;
  totalCost: number;
  totalDistanceMeters: number;
  totalDurationSeconds: number;
  expandedCount: number;
  discoveredCount: number;
  stepCount: number;
  maxOpenSize: number;
  medianMs: number;
  isOptimalByWeight: boolean;
  optimalityNote: string;
  matchesDijkstra: boolean;
}

export interface HeuristicCheckResult {
  admissible: boolean;
  consistent: boolean;
  violations: string[];
  checkedEdges: number;
}

import type {
  AlgorithmResult,
  AlgorithmRunOptions,
  GraphDataset,
  TraceSnapshot,
} from '../types/graph';
import { formatCost } from '../lib/format';
import { buildAdjacencyList, computePathMetrics, getEdgeWeight } from './graphUtils';
import { reconstructPath } from './reconstructPath';

export function runBfs(
  dataset: GraphDataset,
  startId: string,
  goalId: string,
  options: AlgorithmRunOptions
): AlgorithmResult {
  const { costMetric, recordTrace = true } = options;
  const adj = buildAdjacencyList(dataset);
  const snapshots: TraceSnapshot[] = [];

  if (!adj.has(startId) || !adj.has(goalId)) {
    return {
      algorithm: 'bfs',
      found: false,
      path: [],
      edgeIds: [],
      totalCost: Infinity,
      totalDistanceMeters: Infinity,
      totalDurationSeconds: Infinity,
      edgeCount: 0,
      expandedCount: 0,
      discoveredCount: 0,
      maxOpenSize: 0,
      stepCount: 0,
      executionMs: 0,
      isOptimalByWeight: false,
      heuristicWarning: null,
      snapshots: [],
      optimalityNote: 'Đỉnh không tồn tại trong đồ thị.',
    };
  }

  const t0 = performance.now();

  const queue: string[] = [startId];
  const discovered = new Set<string>([startId]);
  const closed: string[] = [];
  const parentMap: Record<string, string | null> = {};
  const gValues: Record<string, number> = {};
  const hValues: Record<string, number> = {};
  const fValues: Record<string, number> = {};

  for (const node of dataset.nodes) {
    parentMap[node.id] = null;
    gValues[node.id] = Infinity;
    hValues[node.id] = Number.NaN;
    fValues[node.id] = Number.NaN;
  }
  gValues[startId] = 0;

  let expandedCount = 0;
  let maxOpenSize = queue.length;
  let stepIndex = 0;
  let expansionStep = 0;
  let found = false;

  const pushSnap = (
    partial: Omit<
      TraceSnapshot,
      | 'stepIndex'
      | 'expansionStep'
      | 'openList'
      | 'closedList'
      | 'gValues'
      | 'hValues'
      | 'fValues'
      | 'parentMap'
      | 'expandedCount'
      | 'discoveredCount'
      | 'maxOpenSize'
    >
  ) => {
    if (!recordTrace) return;
    snapshots.push({
      stepIndex: stepIndex++,
      expansionStep,
      openList: [...queue],
      closedList: [...closed],
      gValues: { ...gValues },
      hValues: { ...hValues },
      fValues: { ...fValues },
      parentMap: { ...parentMap },
      expandedCount,
      discoveredCount: discovered.size,
      maxOpenSize,
      ...partial,
    });
  };

  pushSnap({
    eventType: 'INITIALIZE',
    currentVertex: null,
    activeEdge: null,
    changedNodes: [startId],
    explanation: `Khởi tạo BFS với hàng đợi FIFO chứa đỉnh xuất phát ${startId}.`,
    pseudocodeLine: 1,
    path: [],
    pathEdgeIds: [],
    isGoalFound: false,
    isComplete: false,
    noPath: false,
  });

  while (queue.length > 0) {
    const u = queue.shift()!;
    expansionStep++;
    expandedCount++;
    closed.push(u);

    if (u === goalId) {
      found = true;
      const path = reconstructPath(parentMap, startId, goalId);
      const metrics = computePathMetrics(path, adj);
      const cost =
        costMetric === 'distance'
          ? metrics.totalDistanceMeters
          : metrics.totalDurationSeconds;
      pushSnap({
        eventType: 'GOAL_FOUND',
        currentVertex: u,
        activeEdge: null,
        changedNodes: path,
        explanation: `Lấy đỉnh ${u} từ đầu hàng đợi: đã đến đích ${goalId}! Đường đi ít cạnh nhất: ${path.join(
          ' → '
        )} (${path.length - 1} cạnh, chi phí ${formatCost(cost, costMetric)}).`,
        pseudocodeLine: 5,
        path,
        pathEdgeIds: metrics.edgeIds,
        isGoalFound: true,
        isComplete: true,
        noPath: false,
      });
      break;
    }

    const newlyDiscovered: string[] = [];
    const neighbors = adj.get(u) ?? [];
    for (const adjEdge of neighbors) {
      const v = adjEdge.to;
      if (!discovered.has(v)) {
        discovered.add(v);
        parentMap[v] = u;
        gValues[v] = gValues[u] + getEdgeWeight(adjEdge, costMetric);
        queue.push(v);
        newlyDiscovered.push(v);
        if (queue.length > maxOpenSize) maxOpenSize = queue.length;
      }
    }

    pushSnap({
      eventType: newlyDiscovered.length > 0 ? 'DISCOVER_NODE' : 'POP_CURRENT',
      currentVertex: u,
      activeEdge:
        newlyDiscovered.length > 0
          ? { from: u, to: newlyDiscovered[newlyDiscovered.length - 1] }
          : null,
      changedNodes: newlyDiscovered,
      explanation:
        newlyDiscovered.length > 0
          ? `Bước ${expansionStep}: Lấy ${u} từ đầu hàng đợi FIFO. Phát hiện và thêm vào cuối hàng đợi: ${newlyDiscovered.join(
              ', '
            )}.`
          : `Bước ${expansionStep}: Lấy ${u} từ hàng đợi FIFO. Tất cả đỉnh kề đều đã được phát hiện trước đó.`,
      pseudocodeLine: newlyDiscovered.length > 0 ? 7 : 4,
      path: [],
      pathEdgeIds: [],
      isGoalFound: false,
      isComplete: false,
      noPath: false,
    });
  }

  const executionMs = performance.now() - t0;
  const path = found ? reconstructPath(parentMap, startId, goalId) : [];
  const metrics = found
    ? computePathMetrics(path, adj)
    : { edgeIds: [], totalDistanceMeters: Infinity, totalDurationSeconds: Infinity };
  const totalCost =
    !found
      ? Infinity
      : costMetric === 'distance'
      ? metrics.totalDistanceMeters
      : metrics.totalDurationSeconds;

  if (!found) {
    pushSnap({
      eventType: 'NO_PATH',
      currentVertex: null,
      activeEdge: null,
      changedNodes: [],
      explanation: `Hàng đợi rỗng mà chưa gặp đích ${goalId}. Không tồn tại đường đi từ ${startId} đến ${goalId}.`,
      pseudocodeLine: 9,
      path: [],
      pathEdgeIds: [],
      isGoalFound: false,
      isComplete: true,
      noPath: true,
    });
  }

  return {
    algorithm: 'bfs',
    found,
    path,
    edgeIds: metrics.edgeIds,
    totalCost,
    totalDistanceMeters: metrics.totalDistanceMeters,
    totalDurationSeconds: metrics.totalDurationSeconds,
    edgeCount: found ? Math.max(0, path.length - 1) : 0,
    expandedCount,
    discoveredCount: discovered.size,
    maxOpenSize,
    stepCount: snapshots.length,
    executionMs,
    isOptimalByWeight: false,
    heuristicWarning: null,
    snapshots,
    optimalityNote: 'Tối ưu theo số cạnh, không bảo đảm tối ưu theo trọng số.',
  };
}

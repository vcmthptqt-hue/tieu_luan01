import type {
  AlgorithmResult,
  AlgorithmRunOptions,
  GraphDataset,
  TraceSnapshot,
} from '../types/graph';
import { formatCost } from '../lib/format';
import { buildAdjacencyList, computePathMetrics, getEdgeWeight } from './graphUtils';
import { reconstructPath } from './reconstructPath';

export function runDfs(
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
      algorithm: 'dfs',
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

  const stack: string[] = [startId];
  const visited = new Set<string>();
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
  let maxOpenSize = stack.length;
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
      // Display LIFO top-of-stack first for intuitive reading
      openList: [...stack].reverse(),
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
    explanation: `Khởi tạo DFS với ngăn xếp LIFO chứa đỉnh xuất phát ${startId}. Thứ tự duyệt hàng xóm theo bảng chữ cái.`,
    pseudocodeLine: 1,
    path: [],
    pathEdgeIds: [],
    isGoalFound: false,
    isComplete: false,
    noPath: false,
  });

  while (stack.length > 0) {
    const u = stack.pop()!;
    if (visited.has(u)) {
      continue;
    }
    visited.add(u);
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
        explanation: `Lấy đỉnh ${u} từ đỉnh ngăn xếp: đã đến đích ${goalId}! Đường đi tìm được: ${path.join(
          ' → '
        )} (${path.length - 1} cạnh, chi phí ${formatCost(
          cost,
          costMetric
        )}). Lưu ý DFS không bảo đảm tối ưu.`,
        pseudocodeLine: 5,
        path,
        pathEdgeIds: metrics.edgeIds,
        isGoalFound: true,
        isComplete: true,
        noPath: false,
      });
      break;
    }

    // Push neighbors in reverse alphabetical order so top-of-stack pops alphabetically first
    const neighbors = [...(adj.get(u) ?? [])].reverse();
    const pushed: string[] = [];
    for (const adjEdge of neighbors) {
      const v = adjEdge.to;
      if (!visited.has(v)) {
        if (!discovered.has(v)) {
          discovered.add(v);
        }
        parentMap[v] = u;
        gValues[v] = gValues[u] + getEdgeWeight(adjEdge, costMetric);
        stack.push(v);
        pushed.push(v);
        if (stack.length > maxOpenSize) maxOpenSize = stack.length;
      }
    }

    const displayPushed = [...pushed].reverse();
    pushSnap({
      eventType: displayPushed.length > 0 ? 'DISCOVER_NODE' : 'POP_CURRENT',
      currentVertex: u,
      activeEdge:
        displayPushed.length > 0 ? { from: u, to: displayPushed[0] } : null,
      changedNodes: displayPushed,
      explanation:
        displayPushed.length > 0
          ? `Bước ${expansionStep}: Lấy ${u} từ đỉnh ngăn xếp LIFO. Đẩy các đỉnh kề chưa thăm vào ngăn xếp: ${displayPushed.join(
              ', '
            )} (ưu tiên xét ${displayPushed[0]} trước).`
          : `Bước ${expansionStep}: Lấy ${u} từ đỉnh ngăn xếp LIFO. Không còn đỉnh kề chưa thăm, quay lui.`,
      pseudocodeLine: displayPushed.length > 0 ? 7 : 4,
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
      explanation: `Ngăn xếp rỗng mà chưa gặp đích ${goalId}. Không tồn tại đường đi từ ${startId} đến ${goalId}.`,
      pseudocodeLine: 9,
      path: [],
      pathEdgeIds: [],
      isGoalFound: false,
      isComplete: true,
      noPath: true,
    });
  }

  return {
    algorithm: 'dfs',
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
    optimalityNote: 'Không bảo đảm tối ưu theo số cạnh hay trọng số.',
  };
}

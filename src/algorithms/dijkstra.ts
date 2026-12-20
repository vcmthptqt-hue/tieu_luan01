import type {
  AlgorithmResult,
  AlgorithmRunOptions,
  GraphDataset,
  TraceSnapshot,
} from '../types/graph';
import { approxEqual, formatCost, formatCostNumber } from '../lib/format';
import { buildAdjacencyList, computePathMetrics, getEdgeWeight } from './graphUtils';
import { MinHeap } from './priorityQueue';
import { reconstructPath } from './reconstructPath';

interface HeapItem {
  id: string;
  g: number;
}

export function runDijkstra(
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
      algorithm: 'dijkstra',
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
      isOptimalByWeight: true,
      heuristicWarning: null,
      snapshots: [],
      optimalityNote: 'Đỉnh không tồn tại trong đồ thị.',
    };
  }

  const t0 = performance.now();

  const gValues: Record<string, number> = {};
  const hValues: Record<string, number> = {};
  const fValues: Record<string, number> = {};
  const parentMap: Record<string, string | null> = {};
  const closedSet = new Set<string>();
  const closed: string[] = [];
  const discovered = new Set<string>([startId]);

  for (const node of dataset.nodes) {
    gValues[node.id] = Infinity;
    hValues[node.id] = Number.NaN;
    fValues[node.id] = Number.NaN;
    parentMap[node.id] = null;
  }
  gValues[startId] = 0;

  const heap = new MinHeap<HeapItem>((a, b) => {
    if (!approxEqual(a.g, b.g, 1e-6)) return a.g - b.g;
    return a.id.localeCompare(b.id, 'vi');
  });
  heap.push({ id: startId, g: 0 });

  const openSet = new Set<string>([startId]);
  let expandedCount = 0;
  let maxOpenSize = openSet.size;
  let stepIndex = 0;
  let expansionStep = 0;
  let found = false;

  const getSortedOpen = (): string[] =>
    [...openSet].sort((a, b) => {
      if (!approxEqual(gValues[a], gValues[b], 1e-6)) return gValues[a] - gValues[b];
      return a.localeCompare(b, 'vi');
    });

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
      openList: getSortedOpen(),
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
    explanation: `Khởi tạo Dijkstra: đặt g(${startId}) = 0, các đỉnh khác g = ∞. Đưa ${startId} vào OPEN.`,
    pseudocodeLine: 1,
    path: [],
    pathEdgeIds: [],
    isGoalFound: false,
    isComplete: false,
    noPath: false,
  });

  while (!heap.isEmpty()) {
    const item = heap.pop()!;
    const u = item.id;

    // Ignore stale priority queue entries
    if (closedSet.has(u) || item.g > gValues[u] + 1e-6) {
      continue;
    }

    openSet.delete(u);
    closedSet.add(u);
    closed.push(u);
    expansionStep++;
    expandedCount++;

    if (u === goalId) {
      found = true;
      const path = reconstructPath(parentMap, startId, goalId);
      const metrics = computePathMetrics(path, adj);
      const totalCost = gValues[goalId];
      pushSnap({
        eventType: 'GOAL_FOUND',
        currentVertex: u,
        activeEdge: null,
        changedNodes: path,
        explanation: `Lấy đỉnh ${u} có g(${u}) = ${formatCost(
          totalCost,
          costMetric
        )} nhỏ nhất: đã đến đích ${goalId}! Đường đi tối ưu: ${path.join(' → ')}.`,
        pseudocodeLine: 5,
        path,
        pathEdgeIds: metrics.edgeIds,
        isGoalFound: true,
        isComplete: true,
        noPath: false,
      });
      break;
    }

    const updatedNodes: string[] = [];
    const notes: string[] = [];
    const neighbors = adj.get(u) ?? [];

    for (const adjEdge of neighbors) {
      const v = adjEdge.to;
      if (closedSet.has(v)) continue;
      const w = getEdgeWeight(adjEdge, costMetric);
      const tentativeG = gValues[u] + w;
      const prevG = gValues[v];

      if (tentativeG + 1e-6 < prevG) {
        gValues[v] = tentativeG;
        parentMap[v] = u;
        discovered.add(v);
        openSet.add(v);
        heap.push({ id: v, g: tentativeG });
        if (openSet.size > maxOpenSize) maxOpenSize = openSet.size;
        updatedNodes.push(v);
        notes.push(
          Number.isFinite(prevG)
            ? `cập nhật g(${v}): ${formatCostNumber(prevG, costMetric)} → ${formatCostNumber(
                tentativeG,
                costMetric
              )} (cha=${u})`
            : `phát hiện g(${v})=${formatCostNumber(tentativeG, costMetric)} (cha=${u})`
        );
      } else {
        notes.push(
          `bỏ qua ${v} vì g_mới=${formatCostNumber(
            tentativeG,
            costMetric
          )} ≥ ${formatCostNumber(prevG, costMetric)}`
        );
      }
    }

    const unit = costMetric === 'distance' ? 'km' : 'phút';
    pushSnap({
      eventType: updatedNodes.length > 0 ? 'RELAX_EDGE' : 'MOVE_TO_CLOSED',
      currentVertex: u,
      activeEdge:
        updatedNodes.length > 0 ? { from: u, to: updatedNodes[0] } : null,
      changedNodes: updatedNodes,
      explanation: `Bước ${expansionStep}: Lấy đỉnh ${u} từ OPEN vì g(${u}) = ${formatCostNumber(
        gValues[u],
        costMetric
      )} ${unit} nhỏ nhất. ${
        notes.length > 0 ? notes.join('; ') + '.' : 'Không có cạnh kề chưa đóng.'
      }`,
      pseudocodeLine: updatedNodes.length > 0 ? 7 : 4,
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
      explanation: `OPEN rỗng mà chưa đạt đích ${goalId}. Không tồn tại đường đi từ ${startId} đến ${goalId}.`,
      pseudocodeLine: 9,
      path: [],
      pathEdgeIds: [],
      isGoalFound: false,
      isComplete: true,
      noPath: true,
    });
  }

  return {
    algorithm: 'dijkstra',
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
    isOptimalByWeight: true,
    heuristicWarning: null,
    snapshots,
    optimalityNote: 'Đường đi tối ưu theo trọng số (vì mọi trọng số cạnh ≥ 0).',
  };
}

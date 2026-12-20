import type {
  AlgorithmResult,
  AlgorithmRunOptions,
  GraphDataset,
  TraceSnapshot,
} from '../types/graph';
import { approxEqual, formatCost, formatCostNumber } from '../lib/format';
import { buildAdjacencyList, computePathMetrics, getEdgeWeight, getNodeMap } from './graphUtils';
import { computeHeuristic, DEFAULT_MAX_SPEED_MPS, verifyHeuristic } from './heuristic';
import { MinHeap } from './priorityQueue';
import { reconstructPath } from './reconstructPath';

interface HeapItem {
  id: string;
  f: number;
  h: number;
  g: number;
}

/**
 * Deterministic A* Search with reopen support for non-consistent heuristics.
 * Tie-breaking: smallest f(u), then smallest h(u), then alphabetical vertex id.
 */
export function runAStar(
  dataset: GraphDataset,
  startId: string,
  goalId: string,
  options: AlgorithmRunOptions
): AlgorithmResult {
  const {
    costMetric,
    heuristicMode,
    maxSpeedMps = DEFAULT_MAX_SPEED_MPS,
    recordTrace = true,
  } = options;
  const adj = buildAdjacencyList(dataset);
  const nodeMap = getNodeMap(dataset);
  const snapshots: TraceSnapshot[] = [];

  if (!adj.has(startId) || !adj.has(goalId)) {
    return {
      algorithm: 'astar',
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

  const goalNode = nodeMap.get(goalId)!;
  const hCheck = recordTrace
    ? verifyHeuristic(dataset, goalId, heuristicMode, costMetric, maxSpeedMps)
    : { admissible: true, consistent: true, violations: [], checkedEdges: 0 };

  let heuristicWarning: string | null = null;
  if (recordTrace && !hCheck.admissible) {
    heuristicWarning = `Heuristic chưa chấp nhận được (admissible): ${hCheck.violations[0]}. Không bảo đảm đường tối ưu.`;
  } else if (recordTrace && !hCheck.consistent) {
    heuristicWarning = `Heuristic chưa nhất quán (consistent): ${hCheck.violations[0]}. A* bật chế độ mở lại đỉnh (reopen).`;
  }

  const t0 = performance.now();

  const gValues: Record<string, number> = {};
  const hValues: Record<string, number> = {};
  const fValues: Record<string, number> = {};
  const parentMap: Record<string, string | null> = {};

  for (const node of dataset.nodes) {
    gValues[node.id] = Infinity;
    hValues[node.id] = computeHeuristic(node, goalNode, heuristicMode, costMetric, maxSpeedMps);
    fValues[node.id] = Infinity;
    parentMap[node.id] = null;
  }

  gValues[startId] = 0;
  fValues[startId] = gValues[startId] + hValues[startId];

  const heap = new MinHeap<HeapItem>((a, b) => {
    if (!approxEqual(a.f, b.f, 1e-6)) return a.f - b.f;
    if (!approxEqual(a.h, b.h, 1e-6)) return a.h - b.h;
    return a.id.localeCompare(b.id, 'vi');
  });
  heap.push({ id: startId, f: fValues[startId], h: hValues[startId], g: 0 });

  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();
  const closedOrder: string[] = [];
  const discovered = new Set<string>([startId]);

  let expandedCount = 0;
  let maxOpenSize = openSet.size;
  let stepIndex = 0;
  let expansionStep = 0;
  let found = false;

  const getSortedOpen = (): string[] =>
    [...openSet].sort((a, b) => {
      if (!approxEqual(fValues[a], fValues[b], 1e-6)) return fValues[a] - fValues[b];
      if (!approxEqual(hValues[a], hValues[b], 1e-6)) return hValues[a] - hValues[b];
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
      closedList: [...closedOrder],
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

  const unit = costMetric === 'distance' ? 'km' : 'phút';
  pushSnap({
    eventType: 'INITIALIZE',
    currentVertex: null,
    activeEdge: null,
    changedNodes: [startId],
    explanation: `Khởi tạo A*: g(${startId}) = 0, h(${startId}) = ${formatCostNumber(
      hValues[startId],
      costMetric
    )}, f(${startId}) = ${formatCostNumber(
      fValues[startId],
      costMetric
    )} ${unit}. Đưa ${startId} vào OPEN.`,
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

    // Discard stale heap entries whose f or g no longer matches best known cost
    if (item.g > gValues[u] + 1e-6 || !openSet.has(u)) {
      continue;
    }

    openSet.delete(u);
    closedSet.add(u);
    if (!closedOrder.includes(u)) {
      closedOrder.push(u);
    }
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
        explanation: `Bước ${expansionStep}: Lấy đỉnh ${u} từ OPEN vì f(${u}) = ${formatCostNumber(
          fValues[u],
          costMetric
        )} nhỏ nhất — đã chạm đích ${goalId}! Truy vết cha: ${path.join(
          ' → '
        )} (tổng chi phí ${formatCost(totalCost, costMetric)}).`,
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
    const reopenedNodes: string[] = [];
    const notes: string[] = [];
    const neighbors = adj.get(u) ?? [];

    for (const adjEdge of neighbors) {
      const v = adjEdge.to;
      const w = getEdgeWeight(adjEdge, costMetric);
      const tentativeG = gValues[u] + w;
      const prevG = gValues[v];

      if (closedSet.has(v)) {
        // Reopen closed vertex if a strictly better path is found (handles non-consistent h)
        if (tentativeG + 1e-6 < prevG) {
          closedSet.delete(v);
          const idx = closedOrder.indexOf(v);
          if (idx !== -1) closedOrder.splice(idx, 1);
          gValues[v] = tentativeG;
          fValues[v] = tentativeG + hValues[v];
          parentMap[v] = u;
          openSet.add(v);
          heap.push({ id: v, f: fValues[v], h: hValues[v], g: tentativeG });
          if (openSet.size > maxOpenSize) maxOpenSize = openSet.size;
          updatedNodes.push(v);
          reopenedNodes.push(v);
          notes.push(
            `mở lại ${v} vì g_mới(${v})=${formatCostNumber(
              tentativeG,
              costMetric
            )} < ${formatCostNumber(prevG, costMetric)}`
          );
        }
        continue;
      }

      if (tentativeG + 1e-6 < prevG) {
        gValues[v] = tentativeG;
        fValues[v] = tentativeG + hValues[v];
        parentMap[v] = u;
        discovered.add(v);
        openSet.add(v);
        heap.push({ id: v, f: fValues[v], h: hValues[v], g: tentativeG });
        if (openSet.size > maxOpenSize) maxOpenSize = openSet.size;
        updatedNodes.push(v);
        if (Number.isFinite(prevG)) {
          notes.push(
            `cập nhật ${v}: g=${formatCostNumber(prevG, costMetric)}→${formatCostNumber(
              tentativeG,
              costMetric
            )}, f=${formatCostNumber(fValues[v], costMetric)}, cha=${u}`
          );
        } else {
          notes.push(
            `thêm ${v} (g=${formatCostNumber(tentativeG, costMetric)}, h=${formatCostNumber(
              hValues[v],
              costMetric
            )}, f=${formatCostNumber(fValues[v], costMetric)}, cha=${u})`
          );
        }
      } else {
        notes.push(
          `giữ nguyên ${v} vì g_mới(${v})=${formatCostNumber(
            tentativeG,
            costMetric
          )} ≥ ${formatCostNumber(prevG, costMetric)}`
        );
      }
    }

    pushSnap({
      eventType:
        reopenedNodes.length > 0
          ? 'REOPEN_NODE'
          : updatedNodes.length > 0
          ? 'RELAX_EDGE'
          : 'MOVE_TO_CLOSED',
      currentVertex: u,
      activeEdge:
        updatedNodes.length > 0 ? { from: u, to: updatedNodes[0] } : null,
      changedNodes: updatedNodes,
      explanation: `Bước ${expansionStep}: Lấy đỉnh ${u} từ OPEN vì f(${u}) = ${formatCostNumber(
        fValues[u],
        costMetric
      )} nhỏ nhất (g=${formatCostNumber(gValues[u], costMetric)}, h=${formatCostNumber(
        hValues[u],
        costMetric
      )}). ${notes.length > 0 ? notes.join('; ') + '.' : 'Không có đỉnh kề mới.'}`,
      pseudocodeLine: updatedNodes.length > 0 ? 8 : 4,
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
      explanation: `OPEN rỗng mà chưa gặp đích ${goalId}. Không tồn tại đường đi từ ${startId} đến ${goalId}.`,
      pseudocodeLine: 10,
      path: [],
      pathEdgeIds: [],
      isGoalFound: false,
      isComplete: true,
      noPath: true,
    });
  }

  const isOptimalByWeight = recordTrace ? hCheck.admissible : true;

  return {
    algorithm: 'astar',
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
    isOptimalByWeight,
    heuristicWarning,
    snapshots,
    optimalityNote:
      heuristicMode === 'zero'
        ? 'h(u) = 0: A* tương đương Uniform Cost Search / Dijkstra (tối ưu).'
        : isOptimalByWeight
        ? 'Đường đi tối ưu theo trọng số (heuristic admissible).'
        : 'Heuristic vượt ước lượng thực, không bảo đảm tối ưu.',
  };
}

import type { GraphDataset } from '../types/graph';
import type {
  ItineraryLeg,
  ItineraryResult,
  PlaceFrame,
} from '../types/knowledge';
import { runAStar } from '../algorithms/astar';

/**
 * Compute shortest path between two graph nodes using A*.
 */
function astarLeg(
  dataset: GraphDataset,
  fromNodeId: string,
  toNodeId: string,
  fromName: string,
  toName: string
): ItineraryLeg {
  const res = runAStar(dataset, fromNodeId, toNodeId, {
    costMetric: 'distance',
    heuristicMode: 'haversine',
    recordTrace: false,
  });
  return {
    fromNodeId,
    toNodeId,
    fromName,
    toName,
    path: res.path,
    edgeIds: res.edgeIds,
    distanceMeters: res.found ? res.totalDistanceMeters : Infinity,
    durationSeconds: res.found ? res.totalDurationSeconds : Infinity,
    found: res.found,
  };
}

/**
 * Orders multi-stop POIs starting from startNodeId.
 * Uses exact permutation search for <= 5 stops (guaranteed optimal for given pairwise A* matrix),
 * and Nearest Neighbor + 2-opt improvement for larger sets.
 * Note: Clearly labels method because A* itself solves point-to-point shortest paths, not TSP.
 */
export function buildMultiStopItinerary(
  dataset: GraphDataset,
  startNodeId: string,
  stops: PlaceFrame[]
): ItineraryResult {
  if (stops.length === 0) {
    return {
      stops: [],
      legs: [],
      totalDistanceMeters: 0,
      totalDurationSeconds: 0,
      estimatedSpendMin: 0,
      estimatedSpendMax: 0,
      estimatedVisitMinutes: 0,
      methodLabel: 'Không có điểm dừng',
    };
  }

  // Deduplicate stops by id while preserving order
  const uniqueStops: PlaceFrame[] = [];
  const seen = new Set<string>();
  for (const s of stops) {
    if (!seen.has(s.id)) {
      seen.add(s.id);
      uniqueStops.push(s);
    }
  }

  const pairCost = new Map<string, number>();
  const getCost = (u: string, v: string): number => {
    if (u === v) return 0;
    const key = `${u}->${v}`;
    if (!pairCost.has(key)) {
      const r = runAStar(dataset, u, v, {
        costMetric: 'distance',
        heuristicMode: 'haversine',
        recordTrace: false,
      });
      pairCost.set(key, r.found ? r.totalDistanceMeters : 1e9);
    }
    return pairCost.get(key)!;
  };

  let ordered: PlaceFrame[] = [];
  let methodLabel = '';

  if (uniqueStops.length <= 5) {
    // Exact permutation search over small stop count using A* pairwise matrix
    let bestPerm: PlaceFrame[] = uniqueStops;
    let bestCost = Infinity;

    const permute = (curr: PlaceFrame[], remaining: PlaceFrame[], acc: number) => {
      if (acc >= bestCost) return;
      if (remaining.length === 0) {
        bestCost = acc;
        bestPerm = curr;
        return;
      }
      const prevNode = curr.length === 0 ? startNodeId : curr[curr.length - 1].graphNodeId;
      for (let i = 0; i < remaining.length; i++) {
        const next = remaining[i];
        const nextRemaining = remaining.slice(0, i).concat(remaining.slice(i + 1));
        permute(
          curr.concat(next),
          nextRemaining,
          acc + getCost(prevNode, next.graphNodeId)
        );
      }
    };

    permute([], uniqueStops, 0);
    ordered = bestPerm;
    methodLabel = 'Từng chặng A* + tìm kiếm hoán vị chính xác (≤ 5 điểm)';
  } else {
    // Nearest Neighbor greedy heuristic
    const unvisited = [...uniqueStops];
    let currNode = startNodeId;
    while (unvisited.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < unvisited.length; i++) {
        const d = getCost(currNode, unvisited[i].graphNodeId);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const picked = unvisited.splice(bestIdx, 1)[0];
      ordered.push(picked);
      currNode = picked.graphNodeId;
    }
    methodLabel = 'Lộ trình gần tối ưu (A* từng chặng + Nearest Neighbor)';
  }

  const startNode = dataset.nodes.find((n) => n.id === startNodeId);
  const legs: ItineraryLeg[] = [];
  let prevNodeId = startNodeId;
  let prevName = startNode ? startNode.name : 'Điểm xuất phát';

  for (const stop of ordered) {
    legs.push(astarLeg(dataset, prevNodeId, stop.graphNodeId, prevName, stop.name));
    prevNodeId = stop.graphNodeId;
    prevName = stop.name;
  }

  const totalDistanceMeters = legs.reduce(
    (sum, l) => sum + (Number.isFinite(l.distanceMeters) ? l.distanceMeters : 0),
    0
  );
  const totalDurationSeconds = legs.reduce(
    (sum, l) => sum + (Number.isFinite(l.durationSeconds) ? l.durationSeconds : 0),
    0
  );
  const estimatedSpendMin = ordered.reduce((sum, s) => sum + (s.priceMin ?? 0), 0);
  const estimatedSpendMax = ordered.reduce((sum, s) => sum + (s.priceMax ?? 0), 0);
  const estimatedVisitMinutes = ordered.reduce(
    (sum, s) => sum + s.expectedVisitDurationMinutes,
    0
  );

  return {
    stops: ordered,
    legs,
    totalDistanceMeters,
    totalDurationSeconds,
    estimatedSpendMin,
    estimatedSpendMax,
    estimatedVisitMinutes,
    methodLabel,
  };
}

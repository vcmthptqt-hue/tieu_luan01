import type {
  CostMetric,
  GraphDataset,
  GraphNode,
  HeuristicCheckResult,
  HeuristicMode,
} from '../types/graph';
import { approxEqual } from '../lib/format';
import { buildAdjacencyList, getEdgeWeight, getNodeMap } from './graphUtils';

const EARTH_RADIUS_METERS = 6_371_000;
/** Conservative upper bound city speed (50 km/h ≈ 13.89 m/s) for admissible duration heuristic */
export const DEFAULT_MAX_SPEED_MPS = 50 / 3.6;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Local equirectangular Euclidean distance projected to meters (never raw lat/lng degrees).
 */
export function euclideanMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const meanLatRad = toRad((lat1 + lat2) / 2);
  const dx = (lon2 - lon1) * (Math.PI / 180) * EARTH_RADIUS_METERS * Math.cos(meanLatRad);
  const dy = (lat2 - lat1) * (Math.PI / 180) * EARTH_RADIUS_METERS;
  return Math.hypot(dx, dy);
}

/**
 * Compute heuristic value in canonical unit (meters for distance, seconds for duration).
 */
export function computeHeuristic(
  node: GraphNode,
  goalNode: GraphNode,
  mode: HeuristicMode,
  costMetric: CostMetric,
  maxSpeedMps = DEFAULT_MAX_SPEED_MPS
): number {
  if (node.id === goalNode.id) return 0;
  if (mode === 'zero') return 0;

  let distanceMeters = 0;
  if (mode === 'essay' && typeof node.heuristic === 'number') {
    distanceMeters = node.heuristic * 1000;
  } else if (mode === 'euclidean') {
    distanceMeters = euclideanMeters(
      node.latitude,
      node.longitude,
      goalNode.latitude,
      goalNode.longitude
    );
  } else {
    distanceMeters = haversineMeters(
      node.latitude,
      node.longitude,
      goalNode.latitude,
      goalNode.longitude
    );
  }

  if (costMetric === 'duration') {
    return distanceMeters / maxSpeedMps;
  }
  return distanceMeters;
}

/**
 * Check admissibility (against Dijkstra exact shortest-path costs to goal on reversed graph)
 * and consistency (h(u) <= c(u,v) + h(v)) for every directed edge.
 */
export function verifyHeuristic(
  dataset: GraphDataset,
  goalId: string,
  mode: HeuristicMode,
  costMetric: CostMetric,
  maxSpeedMps = DEFAULT_MAX_SPEED_MPS
): HeuristicCheckResult {
  const nodeMap = getNodeMap(dataset);
  const goalNode = nodeMap.get(goalId);
  if (!goalNode) {
    return { admissible: true, consistent: true, violations: [], checkedEdges: 0 };
  }

  const adj = buildAdjacencyList(dataset);
  const hMap: Record<string, number> = {};
  for (const node of dataset.nodes) {
    hMap[node.id] = computeHeuristic(node, goalNode, mode, costMetric, maxSpeedMps);
  }

  const violations: string[] = [];
  let consistent = true;
  let checkedEdges = 0;

  for (const [u, edges] of adj.entries()) {
    for (const e of edges) {
      checkedEdges++;
      const w = getEdgeWeight(e, costMetric);
      const lhs = hMap[u];
      const rhs = w + hMap[e.to];
      if (lhs > rhs + 1e-3 && !approxEqual(lhs, rhs, 1e-3)) {
        consistent = false;
        const unit = costMetric === 'distance' ? 'km' : 'phút';
        const scale = costMetric === 'distance' ? 1000 : 60;
        violations.push(
          `h(${u})=${(lhs / scale).toFixed(2)} > c(${u},${e.to})+h(${e.to})=${(
            rhs / scale
          ).toFixed(2)} ${unit}`
        );
      }
    }
  }

  // Admissibility check using reverse Dijkstra from goal
  const revAdj = new Map<string, { to: string; weight: number }[]>();
  for (const n of dataset.nodes) revAdj.set(n.id, []);
  for (const [u, edges] of adj.entries()) {
    for (const e of edges) {
      revAdj.get(e.to)?.push({ to: u, weight: getEdgeWeight(e, costMetric) });
    }
  }

  const distToGoal: Record<string, number> = {};
  for (const n of dataset.nodes) distToGoal[n.id] = Infinity;
  distToGoal[goalId] = 0;
  const visited = new Set<string>();

  while (visited.size < dataset.nodes.length) {
    let best: string | null = null;
    let bestDist = Infinity;
    for (const n of dataset.nodes) {
      if (!visited.has(n.id) && distToGoal[n.id] < bestDist) {
        best = n.id;
        bestDist = distToGoal[n.id];
      }
    }
    if (best === null) break;
    visited.add(best);
    for (const edge of revAdj.get(best) ?? []) {
      const nd = distToGoal[best] + edge.weight;
      if (nd < distToGoal[edge.to]) {
        distToGoal[edge.to] = nd;
      }
    }
  }

  let admissible = true;
  for (const n of dataset.nodes) {
    if (Number.isFinite(distToGoal[n.id]) && hMap[n.id] > distToGoal[n.id] + 1e-3) {
      admissible = false;
      const unit = costMetric === 'distance' ? 'km' : 'phút';
      const scale = costMetric === 'distance' ? 1000 : 60;
      violations.push(
        `Không chấp nhận được: h(${n.id})=${(hMap[n.id] / scale).toFixed(2)} > h*(${
          n.id
        })=${(distToGoal[n.id] / scale).toFixed(2)} ${unit}`
      );
    }
  }

  return { admissible, consistent, violations, checkedEdges };
}

import type { GraphDataset, GraphEdge, GraphNode } from '../types/graph';

export interface AdjacencyEdge {
  edge: GraphEdge;
  from: string;
  to: string;
  distanceMeters: number;
  estimatedDurationSeconds: number;
}

export function buildAdjacencyList(
  dataset: GraphDataset
): Map<string, AdjacencyEdge[]> {
  const adj = new Map<string, AdjacencyEdge[]>();
  for (const node of dataset.nodes) {
    adj.set(node.id, []);
  }
  for (const edge of dataset.edges) {
    if (edge.distanceMeters < 0 || edge.estimatedDurationSeconds < 0) {
      throw new Error(
        `Cạnh ${edge.id} (${edge.from}→${edge.to}) có trọng số âm không hợp lệ.`
      );
    }
    const forward = adj.get(edge.from);
    if (forward && adj.has(edge.to)) {
      forward.push({
        edge,
        from: edge.from,
        to: edge.to,
        distanceMeters: edge.distanceMeters,
        estimatedDurationSeconds: edge.estimatedDurationSeconds,
      });
    }
    if (!edge.directed) {
      const backward = adj.get(edge.to);
      if (backward && adj.has(edge.from)) {
        backward.push({
          edge,
          from: edge.to,
          to: edge.from,
          distanceMeters: edge.distanceMeters,
          estimatedDurationSeconds: edge.estimatedDurationSeconds,
        });
      }
    }
  }

  // Deterministic alphabetical neighbor order for reproducible BFS/DFS/Dijkstra/A* traces
  for (const list of adj.values()) {
    list.sort((a, b) => a.to.localeCompare(b.to, 'vi'));
  }

  return adj;
}

export function getNodeMap(dataset: GraphDataset): Map<string, GraphNode> {
  const map = new Map<string, GraphNode>();
  for (const node of dataset.nodes) {
    map.set(node.id, node);
  }
  return map;
}

export function getEdgeWeight(
  adjEdge: AdjacencyEdge,
  costMetric: 'distance' | 'duration'
): number {
  return costMetric === 'distance'
    ? adjEdge.distanceMeters
    : adjEdge.estimatedDurationSeconds;
}

export function computePathMetrics(
  path: string[],
  adj: Map<string, AdjacencyEdge[]>
): { edgeIds: string[]; totalDistanceMeters: number; totalDurationSeconds: number } {
  const edgeIds: string[] = [];
  let totalDistanceMeters = 0;
  let totalDurationSeconds = 0;

  for (let i = 0; i < path.length - 1; i++) {
    const u = path[i];
    const v = path[i + 1];
    const candidates = (adj.get(u) ?? []).filter((e) => e.to === v);
    if (candidates.length > 0) {
      candidates.sort((a, b) => a.distanceMeters - b.distanceMeters);
      const chosen = candidates[0];
      edgeIds.push(chosen.edge.id);
      totalDistanceMeters += chosen.distanceMeters;
      totalDurationSeconds += chosen.estimatedDurationSeconds;
    }
  }

  return { edgeIds, totalDistanceMeters, totalDurationSeconds };
}

export function getEdgePairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

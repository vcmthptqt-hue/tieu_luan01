import type {
  AlgorithmId,
  AlgorithmResult,
  AlgorithmRunOptions,
  BenchmarkRow,
  GraphDataset,
} from '../types/graph';
import { approxEqual } from '../lib/format';
import { runAStar } from './astar';
import { runBfs } from './bfs';
import { runDfs } from './dfs';
import { runDijkstra } from './dijkstra';
import { ALGORITHM_META } from './pseudocode';

export function runAlgorithm(
  algorithm: AlgorithmId,
  dataset: GraphDataset,
  startId: string,
  goalId: string,
  options: AlgorithmRunOptions
): AlgorithmResult {
  switch (algorithm) {
    case 'bfs':
      return runBfs(dataset, startId, goalId, options);
    case 'dfs':
      return runDfs(dataset, startId, goalId, options);
    case 'dijkstra':
      return runDijkstra(dataset, startId, goalId, options);
    case 'astar':
      return runAStar(dataset, startId, goalId, options);
  }
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Pure algorithm benchmark using performance.now() with trace recording disabled
 * so UI rendering, animation, and snapshot cloning do not pollute timings.
 */
export function runComparisonBenchmark(
  dataset: GraphDataset,
  startId: string,
  goalId: string,
  options: Omit<AlgorithmRunOptions, 'recordTrace'>,
  iterations?: number
): { rows: BenchmarkRow[]; results: Record<AlgorithmId, AlgorithmResult> } {
  const algos: AlgorithmId[] = ['bfs', 'dfs', 'dijkstra', 'astar'];
  const runs = iterations ?? (dataset.nodes.length <= 15 ? 45 : 15);

  const results = {} as Record<AlgorithmId, AlgorithmResult>;
  const medians = {} as Record<AlgorithmId, number>;

  for (const algo of algos) {
    // One full trace run for step counts, path, and overlay rendering
    results[algo] = runAlgorithm(algo, dataset, startId, goalId, {
      ...options,
      recordTrace: true,
    });

    // Pure timing runs (no trace allocation)
    const times: number[] = [];
    for (let i = 0; i < runs; i++) {
      const res = runAlgorithm(algo, dataset, startId, goalId, {
        ...options,
        recordTrace: false,
      });
      times.push(res.executionMs);
    }
    medians[algo] = median(times);
  }

  const dijkstraCost = results.dijkstra.found ? results.dijkstra.totalCost : Infinity;

  const rows: BenchmarkRow[] = algos.map((algo) => {
    const r = results[algo];
    const matchesDijkstra =
      !r.found && !results.dijkstra.found
        ? true
        : r.found &&
          results.dijkstra.found &&
          approxEqual(r.totalCost, dijkstraCost, 1e-3);
    return {
      algorithm: algo,
      label: ALGORITHM_META[algo].shortName,
      found: r.found,
      path: r.path,
      edgeCount: r.edgeCount,
      totalCost: r.totalCost,
      totalDistanceMeters: r.totalDistanceMeters,
      totalDurationSeconds: r.totalDurationSeconds,
      expandedCount: r.expandedCount,
      discoveredCount: r.discoveredCount,
      stepCount: r.stepCount,
      maxOpenSize: r.maxOpenSize,
      medianMs: medians[algo],
      isOptimalByWeight: r.isOptimalByWeight && matchesDijkstra,
      optimalityNote: r.optimalityNote,
      matchesDijkstra,
    };
  });

  return { rows, results };
}

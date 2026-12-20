import test from 'node:test';
import assert from 'node:assert/strict';
import essayGraphRaw from '../src/data/essay-graph.demo.json' with { type: 'json' };
import quynhonGraphRaw from '../public/data/quynhon-graph.json' with { type: 'json' };
import type { GraphDataset } from '../src/types/graph';
import { runBfs } from '../src/algorithms/bfs';
import { runDfs } from '../src/algorithms/dfs';
import { runDijkstra } from '../src/algorithms/dijkstra';
import { runAStar } from '../src/algorithms/astar';
import { verifyHeuristic } from '../src/algorithms/heuristic';
import { runComparisonBenchmark } from '../src/algorithms/benchmark';

const essayGraph = essayGraphRaw as GraphDataset;
const quynhonGraph = quynhonGraphRaw as GraphDataset;

test('Academic 6-node graph heuristic is admissible and consistent', () => {
  const check = verifyHeuristic(essayGraph, 'D', 'essay', 'distance');
  assert.equal(check.admissible, true, `Expected admissible, got: ${check.violations.join('; ')}`);
  assert.equal(check.consistent, true, `Expected consistent, got: ${check.violations.join('; ')}`);
  assert.equal(check.violations.length, 0);
});

test('A* finds optimal S -> C -> D (7.6 km) in 4 expansions on academic graph', () => {
  const res = runAStar(essayGraph, 'S', 'D', {
    costMetric: 'distance',
    heuristicMode: 'essay',
    recordTrace: true,
  });
  assert.equal(res.found, true);
  assert.deepEqual(res.path, ['S', 'C', 'D']);
  assert.equal(res.totalDistanceMeters, 7600);
  assert.equal(res.expandedCount, 4);
  assert.equal(res.isOptimalByWeight, true);
  assert.equal(res.heuristicWarning, null);

  // Verify trace step 2 matches popping A with f(A)=7.0
  const popA = res.snapshots.find((s) => s.currentVertex === 'A');
  assert.ok(popA);
  assert.equal(popA.fValues['A'], 7000);
  assert.equal(popA.gValues['C'], 3100);
  assert.equal(popA.parentMap['C'], 'S');
});

test('Dijkstra matches A* optimal cost (7.6 km) and expands >= A* nodes', () => {
  const d = runDijkstra(essayGraph, 'S', 'D', {
    costMetric: 'distance',
    heuristicMode: 'zero',
    recordTrace: true,
  });
  const a = runAStar(essayGraph, 'S', 'D', {
    costMetric: 'distance',
    heuristicMode: 'essay',
    recordTrace: true,
  });
  assert.equal(d.found, true);
  assert.equal(d.totalCost, a.totalCost);
  assert.deepEqual(d.path, ['S', 'C', 'D']);
  assert.ok(d.expandedCount >= a.expandedCount);
});

test('A* with h=0 equals Dijkstra cost on both academic and extended graphs', () => {
  for (const [g, s, t] of [
    [essayGraph, 'S', 'D'],
    [quynhonGraph, 'N1', 'N14'],
  ] as const) {
    const d = runDijkstra(g, s, t, { costMetric: 'distance', heuristicMode: 'zero' });
    const a0 = runAStar(g, s, t, { costMetric: 'distance', heuristicMode: 'zero' });
    assert.equal(a0.found, d.found);
    assert.equal(a0.totalCost, d.totalCost);
  }
});

test('BFS finds fewest hops and DFS avoids infinite loops', () => {
  const bfs = runBfs(essayGraph, 'S', 'D', { costMetric: 'distance', heuristicMode: 'zero' });
  const dfs = runDfs(essayGraph, 'S', 'D', { costMetric: 'distance', heuristicMode: 'zero' });
  assert.equal(bfs.found, true);
  assert.equal(bfs.edgeCount, 2);
  assert.equal(dfs.found, true);
  assert.equal(dfs.path[0], 'S');
  assert.equal(dfs.path[dfs.path.length - 1], 'D');
  assert.ok(dfs.totalDistanceMeters >= 7600);
});

test('Start equals Goal returns single-node zero-cost path for all algorithms', () => {
  const { rows } = runComparisonBenchmark(
    essayGraph,
    'S',
    'S',
    { costMetric: 'distance', heuristicMode: 'essay' },
    5
  );
  for (const row of rows) {
    assert.equal(row.found, true);
    assert.deepEqual(row.path, ['S']);
    assert.equal(row.totalCost, 0);
    assert.equal(row.edgeCount, 0);
  }
});

test('Handles disconnected graph with NO_PATH cleanly', () => {
  const disconnected: GraphDataset = {
    ...essayGraph,
    edges: essayGraph.edges.filter((e) => e.from !== 'D' && e.to !== 'D'),
  };
  for (const algo of [runBfs, runDfs, runDijkstra, runAStar]) {
    const res = algo(disconnected, 'S', 'D', {
      costMetric: 'distance',
      heuristicMode: 'haversine',
    });
    assert.equal(res.found, false);
    assert.deepEqual(res.path, []);
    assert.equal(res.snapshots[res.snapshots.length - 1].noPath, true);
  }
});

test('Handles negative edge weights by throwing validation error', () => {
  const badGraph: GraphDataset = {
    ...essayGraph,
    edges: [
      { ...essayGraph.edges[0], distanceMeters: -500 },
      ...essayGraph.edges.slice(1),
    ],
  };
  assert.throws(() =>
    runDijkstra(badGraph, 'S', 'D', { costMetric: 'distance', heuristicMode: 'zero' })
  );
});

test('Benchmark comparison runs on directed extended Quy Nhơn graph', () => {
  const { rows } = runComparisonBenchmark(
    quynhonGraph,
    'N1',
    'N14',
    { costMetric: 'distance', heuristicMode: 'haversine' },
    5
  );
  assert.equal(rows.length, 4);
  const d = rows.find((r) => r.algorithm === 'dijkstra')!;
  const a = rows.find((r) => r.algorithm === 'astar')!;
  assert.equal(d.found, true);
  assert.equal(a.found, true);
  assert.equal(a.matchesDijkstra, true);
  assert.ok(a.medianMs >= 0);
});

test('A* reopen works when given an admissible but non-consistent heuristic', () => {
  // True distances to G: B->G=10, C->B=1 (11), A->B=0.5 (10.5), S->G=11.5
  // h(S)=0, h(C)=0, h(B)=0, h(A)=2.5 (admissible since 2.5 <= 10.5), h(G)=0
  // Edge C->B (1), S->C (1), S->A (1), A->B (0.5), B->G (10)
  // Pop S -> C(f=1), A(f=3.5); Pop C -> B(g=2, f=2); Pop B(CLOSED!) -> G(g=12, f=12);
  // Pop A(f=3.5 < 12) -> REOPEN B with g=1.5 < 2 -> update G to 11.5!
  const nonConsistent: GraphDataset = {
    id: 'nc',
    mode: 'academic',
    title: 'NC',
    subtitle: '',
    dataStatus: 'demo',
    sourceLabel: '',
    lastUpdated: '',
    defaultStart: 'S',
    defaultGoal: 'G',
    nodes: [
      { id: 'S', name: 'S', latitude: 0, longitude: 0, heuristic: 0 },
      { id: 'A', name: 'A', latitude: 0, longitude: 0, heuristic: 2.5 },
      { id: 'B', name: 'B', latitude: 0, longitude: 0, heuristic: 0 },
      { id: 'C', name: 'C', latitude: 0, longitude: 0, heuristic: 0 },
      { id: 'G', name: 'G', latitude: 0, longitude: 0, heuristic: 0 },
    ],
    edges: [
      { id: 'e1', from: 'S', to: 'A', distanceMeters: 1000, estimatedDurationSeconds: 100, directed: true, source: 't' },
      { id: 'e2', from: 'S', to: 'C', distanceMeters: 1000, estimatedDurationSeconds: 100, directed: true, source: 't' },
      { id: 'e3', from: 'C', to: 'B', distanceMeters: 1000, estimatedDurationSeconds: 100, directed: true, source: 't' },
      { id: 'e4', from: 'A', to: 'B', distanceMeters: 500, estimatedDurationSeconds: 50, directed: true, source: 't' },
      { id: 'e5', from: 'B', to: 'G', distanceMeters: 10000, estimatedDurationSeconds: 1000, directed: true, source: 't' },
    ],
  };
  const res = runAStar(nonConsistent, 'S', 'G', {
    costMetric: 'distance',
    heuristicMode: 'essay',
    recordTrace: true,
  });
  assert.equal(res.found, true);
  assert.ok(res.heuristicWarning !== null);
  assert.equal(res.totalDistanceMeters, 11500);
  assert.deepEqual(res.path, ['S', 'A', 'B', 'G']);
  assert.ok(res.snapshots.some((s) => s.eventType === 'REOPEN_NODE'));
});

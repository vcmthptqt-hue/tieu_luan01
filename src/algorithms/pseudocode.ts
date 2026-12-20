import type { AlgorithmId } from '../types/graph';

export const ALGORITHM_META: Record<
  AlgorithmId,
  {
    id: AlgorithmId;
    name: string;
    shortName: string;
    tagline: string;
    formula: string;
    dataStructure: string;
    color: string;
  }
> = {
  bfs: {
    id: 'bfs',
    name: 'BFS (Tìm kiếm theo chiều rộng)',
    shortName: 'BFS',
    tagline: 'Mở rộng từng lớp đỉnh bằng hàng đợi FIFO, tối ưu theo số cạnh.',
    formula: 'Queue FIFO — Pop(đầu hàng đợi)',
    dataStructure: 'Hàng đợi (FIFO)',
    color: '#0284C7',
  },
  dfs: {
    id: 'dfs',
    name: 'DFS (Tìm kiếm theo chiều sâu)',
    shortName: 'DFS',
    tagline: 'Đi sâu theo nhánh bằng ngăn xếp LIFO, quay lui khi gặp ngõ cụt.',
    formula: 'Stack LIFO — Pop(đỉnh ngăn xếp)',
    dataStructure: 'Ngăn xếp (LIFO)',
    color: '#9333EA',
  },
  dijkstra: {
    id: 'dijkstra',
    name: 'Dijkstra',
    shortName: 'Dijkstra',
    tagline: 'Ưu tiên mở rộng đỉnh có chi phí tích lũy g(u) nhỏ nhất.',
    formula: 'Ưu tiên min g(u) với c[u,v] ≥ 0',
    dataStructure: 'Min Heap theo g(u)',
    color: '#D97706',
  },
  astar: {
    id: 'astar',
    name: 'A* (A-Star)',
    shortName: 'A*',
    tagline: 'Ưu tiên mở rộng đỉnh có tổng chi phí ước lượng f(u) nhỏ nhất.',
    formula: 'f(u) = g(u) + h(u)',
    dataStructure: 'Min Heap theo f(u)',
    color: '#0E9AA7',
  },
};

export const ALGORITHM_PSEUDOCODE: Record<AlgorithmId, string[]> = {
  bfs: [
    'Queue ← [start]; Discovered ← {start}',
    'while Queue không rỗng:',
    '  u ← Queue.dequeue() // Lấy đầu hàng',
    '  CLOSED.append(u)',
    '  if u == goal: return TruyVếtCha(goal)',
    '  for mỗi v ∈ kề(u):',
    '    if v ∉ Discovered:',
    '      parent[v] ← u; Queue.enqueue(v)',
    'return Không tìm thấy đường đi',
  ],
  dfs: [
    'Stack ← [start]; Visited ← ∅',
    'while Stack không rỗng:',
    '  u ← Stack.pop() // Lấy đỉnh ngăn xếp',
    '  if u ∈ Visited: continue; Visited.add(u)',
    '  if u == goal: return TruyVếtCha(goal)',
    '  for mỗi v ∈ kề(u) (đảo thứ tự):',
    '    if v ∉ Visited:',
    '      parent[v] ← u; Stack.push(v)',
    'return Không tìm thấy đường đi',
  ],
  dijkstra: [
    'g[start] ← 0; OPEN ← MinHeap({start})',
    'while OPEN không rỗng:',
    '  u ← OPEN.popMinBy(g) // g(u) nhỏ nhất',
    '  if u ∈ CLOSED: continue; CLOSED.add(u)',
    '  if u == goal: return TruyVếtCha(goal)',
    '  for mỗi (u, v) với chi phí c[u,v]:',
    '    if g[u] + c[u,v] < g[v]:',
    '      g[v] ← g[u] + c[u,v]; parent[v] ← u; OPEN.push(v)',
    'return Không tìm thấy đường đi',
  ],
  astar: [
    'g[start] ← 0; f[start] ← h(start); OPEN ← {start}',
    'while OPEN không rỗng:',
    '  u ← OPEN.popMinBy(f) // f(u)=g(u)+h(u)',
    '  CLOSED.add(u)',
    '  if u == goal: return TruyVếtCha(goal)',
    '  for mỗi (u, v) với chi phí c[u,v]:',
    '    g_mới ← g[u] + c[u,v]',
    '    if g_mới < g[v]: // Kể cả reopen',
    '      g[v] ← g_mới; f[v] ← g_mới + h(v); parent[v] ← u',
    'return Không tìm thấy đường đi',
  ],
};

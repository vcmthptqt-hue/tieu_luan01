export function reconstructPath(
  parentMap: Record<string, string | null>,
  startId: string,
  goalId: string
): string[] {
  if (startId === goalId) return [startId];
  if (parentMap[goalId] === null || parentMap[goalId] === undefined) {
    return [];
  }
  const path: string[] = [];
  const seen = new Set<string>();
  let curr: string | null = goalId;
  while (curr !== null && curr !== undefined) {
    if (seen.has(curr)) return [];
    seen.add(curr);
    path.push(curr);
    if (curr === startId) break;
    curr = parentMap[curr] ?? null;
  }
  path.reverse();
  return path[0] === startId ? path : [];
}

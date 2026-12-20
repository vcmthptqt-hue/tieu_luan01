import { useMemo } from 'react';
import type {
  AlgorithmId,
  AlgorithmResult,
  CostMetric,
  GraphDataset,
  TraceSnapshot,
} from '../../types/graph';
import { ALGORITHM_META } from '../../algorithms/pseudocode';
import { formatCostNumber } from '../../lib/format';

interface GraphOnlyCanvasProps {
  dataset: GraphDataset;
  startNodeId: string;
  goalNodeId: string;
  costMetric: CostMetric;
  snapshot: TraceSnapshot | undefined;
  hoveredNodeId: string | null;
  presentationMode: boolean;
  showEdgeWeights: boolean;
  showNodeLabels: boolean;
  showHeuristic: boolean;
  highlightedCompareAlgo: AlgorithmId | null;
  showCompareOverlay: boolean;
  comparisonResults: Record<AlgorithmId, AlgorithmResult> | null;
  onNodeClick: (id: string) => void;
  onNodeHover: (id: string | null) => void;
}

const COMPARE_COLORS: Record<AlgorithmId, string> = {
  bfs: '#0284C7',
  dfs: '#9333EA',
  dijkstra: '#D97706',
  astar: '#0E9AA7',
};

export function GraphOnlyCanvas({
  dataset,
  startNodeId,
  goalNodeId,
  costMetric,
  snapshot,
  hoveredNodeId,
  presentationMode,
  showEdgeWeights,
  showNodeLabels,
  showHeuristic,
  highlightedCompareAlgo,
  showCompareOverlay,
  comparisonResults,
  onNodeClick,
  onNodeHover,
}: GraphOnlyCanvasProps) {
  const { nodePos, viewBox } = useMemo(() => {
    const pos = new Map<string, { x: number; y: number }>();
    const hasSchematic = dataset.nodes.every((n) => typeof n.x === 'number' && typeof n.y === 'number');
    if (hasSchematic) {
      for (const n of dataset.nodes) {
        pos.set(n.id, { x: n.x!, y: n.y! });
      }
      return { nodePos: pos, viewBox: '0 0 1000 580' };
    }
    const lats = dataset.nodes.map((n) => n.latitude);
    const lngs = dataset.nodes.map((n) => n.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padX = 110;
    const padY = 85;
    for (const n of dataset.nodes) {
      const x = padX + ((n.longitude - minLng) / Math.max(1e-6, maxLng - minLng)) * (1000 - padX * 2);
      const y = 580 - padY - ((n.latitude - minLat) / Math.max(1e-6, maxLat - minLat)) * (580 - padY * 2);
      pos.set(n.id, { x, y });
    }
    return { nodePos: pos, viewBox: '0 0 1000 580' };
  }, [dataset]);

  const openSet = useMemo(() => new Set(snapshot?.openList ?? []), [snapshot]);
  const closedSet = useMemo(() => new Set(snapshot?.closedList ?? []), [snapshot]);
  const pathSet = useMemo(() => new Set(snapshot?.path ?? []), [snapshot]);
  const pathEdgeSet = useMemo(() => new Set(snapshot?.pathEdgeIds ?? []), [snapshot]);
  const unit = costMetric === 'distance' ? 'km' : 'ph';
  const nodeR = presentationMode ? 32 : dataset.nodes.length <= 8 ? 26 : 19;

  return (
    <div
      data-testid="graph-only-canvas"
      className="w-full h-full qmap-graph-only-bg flex items-center justify-center p-2 md:p-4 overflow-hidden"
    >
      <svg
        viewBox={viewBox}
        className="w-full h-full max-w-[1100px] max-h-[680px] select-none"
        role="img"
        aria-label={`Đồ thị ${dataset.title}`}
      >
        <defs>
          <marker
            id="qmap-arrow-path"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284C7" />
          </marker>
          <marker
            id="qmap-arrow-directed"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
          <marker
            id="qmap-arrow-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#F97316" />
          </marker>
        </defs>

        {/* Base edges */}
        {dataset.edges.map((edge) => {
          const a = nodePos.get(edge.from);
          const b = nodePos.get(edge.to);
          if (!a || !b) return null;
          const isPath = pathEdgeSet.has(edge.id);
          const isActive =
            snapshot?.activeEdge &&
            ((snapshot.activeEdge.from === edge.from && snapshot.activeEdge.to === edge.to) ||
              (!edge.directed &&
                snapshot.activeEdge.from === edge.to &&
                snapshot.activeEdge.to === edge.from));
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2;
          const wVal =
            costMetric === 'distance'
              ? formatCostNumber(edge.distanceMeters, 'distance')
              : formatCostNumber(edge.estimatedDurationSeconds, 'duration');

          return (
            <g key={edge.id}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isPath ? '#0284C7' : isActive ? '#F97316' : '#94A3B8'}
                strokeWidth={isPath ? (presentationMode ? 7 : 5.5) : isActive ? 4.5 : 2.5}
                strokeDasharray={isActive && !isPath ? '8 6' : undefined}
                strokeLinecap="round"
                markerEnd={edge.directed ? (isActive ? 'url(#qmap-arrow-active)' : 'url(#qmap-arrow-directed)') : undefined}
                className={isActive && !isPath ? 'qmap-edge-dash-active' : undefined}
                opacity={isPath || isActive ? 1 : 0.72}
              />
              {showEdgeWeights && (
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x={-26}
                    y={-11}
                    width={52}
                    height={22}
                    rx={6}
                    fill={isPath ? '#E0F2FE' : isActive ? '#FFF7ED' : '#FFFFFF'}
                    stroke={isPath ? '#0284C7' : isActive ? '#F97316' : '#CBD5E1'}
                    strokeWidth={1}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono-data"
                    fontSize={presentationMode ? 12 : 11}
                    fontWeight={700}
                    fill={isPath ? '#0369A1' : isActive ? '#C2410C' : '#334155'}
                  >
                    {wVal} {unit}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Comparison overlay routes */}
        {comparisonResults &&
          (showCompareOverlay
            ? (['bfs', 'dfs', 'dijkstra', 'astar'] as AlgorithmId[])
            : highlightedCompareAlgo
            ? [highlightedCompareAlgo]
            : []
          ).map((algoId, idx) => {
            const res = comparisonResults[algoId];
            if (!res || !res.found || res.path.length < 2) return null;
            const offset = (idx - 1.5) * 4;
            const d = res.path
              .map((nid, i) => {
                const p = nodePos.get(nid);
                return p ? `${i === 0 ? 'M' : 'L'} ${p.x + offset} ${p.y + offset}` : '';
              })
              .join(' ');
            return (
              <path
                key={algoId}
                d={d}
                fill="none"
                stroke={COMPARE_COLORS[algoId]}
                strokeWidth={highlightedCompareAlgo === algoId ? 6 : 3.5}
                strokeDasharray={algoId === 'dfs' ? '10 6' : undefined}
                opacity={highlightedCompareAlgo && highlightedCompareAlgo !== algoId ? 0.25 : 0.85}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <title>{`${ALGORITHM_META[algoId].shortName}: ${res.path.join(' → ')}`}</title>
              </path>
            );
          })}

        {/* Animated directional result path */}
        {snapshot && snapshot.path.length >= 2 && (
          <path
            d={snapshot.path
              .map((nid, i) => {
                const p = nodePos.get(nid);
                return p ? `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}` : '';
              })
              .join(' ')}
            fill="none"
            stroke="#38BDF8"
            strokeWidth={presentationMode ? 4 : 3}
            strokeDasharray="10 10"
            strokeLinecap="round"
            className="qmap-route-flow"
            markerMid="url(#qmap-arrow-path)"
          />
        )}

        {/* Graph nodes */}
        {dataset.nodes.map((node) => {
          const p = nodePos.get(node.id);
          if (!p) return null;
          const isStart = node.id === startNodeId;
          const isGoal = node.id === goalNodeId;
          const isCurrent = snapshot?.currentVertex === node.id;
          const isOpen = openSet.has(node.id);
          const isClosed = closedSet.has(node.id);
          const isPath = pathSet.has(node.id);
          const isHovered = hoveredNodeId === node.id;

          let fill = '#FFFFFF';
          let stroke = '#CBD5E1';
          let textColor = '#0F172A';
          let dash: string | undefined;

          if (isStart) {
            fill = '#16A34A';
            stroke = '#15803D';
            textColor = '#FFFFFF';
          } else if (isGoal) {
            fill = '#E11D48';
            stroke = '#BE123C';
            textColor = '#FFFFFF';
          } else if (isCurrent) {
            fill = '#7C3AED';
            stroke = '#5B21B6';
            textColor = '#FFFFFF';
          } else if (isPath) {
            fill = '#0284C7';
            stroke = '#0369A1';
            textColor = '#FFFFFF';
          } else if (isOpen) {
            fill = '#FFFBEB';
            stroke = '#D97706';
            textColor = '#92400E';
            dash = '5 3';
          } else if (isClosed) {
            fill = '#64748B';
            stroke = '#475569';
            textColor = '#FFFFFF';
          }

          const gVal = snapshot?.gValues[node.id];
          const hVal = snapshot?.hValues[node.id];
          const fVal = snapshot?.fValues[node.id];
          const showF =
            showHeuristic &&
            typeof fVal === 'number' &&
            Number.isFinite(hVal) &&
            dataset.nodes.length <= 8;

          return (
            <g
              key={node.id}
              transform={`translate(${p.x}, ${p.y})`}
              className="cursor-pointer"
              onClick={() => onNodeClick(node.id)}
              onMouseEnter={() => onNodeHover(node.id)}
              onMouseLeave={() => onNodeHover(null)}
              role="button"
              tabIndex={0}
              aria-label={`Đỉnh ${node.id}: ${node.name}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNodeClick(node.id);
                }
              }}
            >
              {isCurrent && (
                <circle
                  r={nodeR + 8}
                  fill="none"
                  stroke="#7C3AED"
                  strokeWidth={3.5}
                  className="qmap-pulse-ring"
                />
              )}
              {isGoal && (
                <circle
                  r={nodeR + 5}
                  fill="none"
                  stroke="#E11D48"
                  strokeWidth={2}
                  opacity={0.7}
                />
              )}
              {isHovered && (
                <circle r={nodeR + 6} fill="none" stroke="#0E9AA7" strokeWidth={2.5} />
              )}
              <circle
                r={nodeR}
                fill={fill}
                stroke={stroke}
                strokeWidth={isOpen ? 3 : 2.5}
                strokeDasharray={dash}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={presentationMode ? 18 : dataset.nodes.length <= 8 ? 15 : 11}
                fontWeight={800}
                fill={textColor}
                className="font-mono-data"
              >
                {node.id}
              </text>

              {/* START / GOAL tag */}
              {(isStart || isGoal) && (
                <g transform={`translate(0, ${-nodeR - 14})`}>
                  <rect
                    x={-26}
                    y={-9}
                    width={52}
                    height={18}
                    rx={5}
                    fill={isStart ? '#16A34A' : '#E11D48'}
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={10}
                    fontWeight={800}
                    fill="#FFFFFF"
                    className="font-mono-data"
                  >
                    {isStart ? 'START' : 'GOAL'}
                  </text>
                </g>
              )}

              {/* Label & heuristic/g/f readout */}
              {showNodeLabels && (
                <text
                  y={nodeR + 16}
                  textAnchor="middle"
                  fontSize={presentationMode ? 13 : 11.5}
                  fontWeight={600}
                  fill="#0F172A"
                >
                  {node.shortLabel ?? node.name}
                </text>
              )}

              {showF && (
                <text
                  y={nodeR + 32}
                  textAnchor="middle"
                  fontSize={presentationMode ? 11.5 : 10.5}
                  fontWeight={600}
                  fill="#475569"
                  className="font-mono-data"
                >
                  {`g=${formatCostNumber(gVal ?? Infinity, costMetric)} h=${formatCostNumber(
                    hVal ?? 0,
                    costMetric
                  )} f=${formatCostNumber(fVal ?? Infinity, costMetric)}`}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

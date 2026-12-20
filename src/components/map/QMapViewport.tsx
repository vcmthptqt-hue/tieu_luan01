import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import {
  CloudRain,
  Compass,
  Layers,
  LocateFixed,
  Maximize,
  Minimize,
  Minus,
  Plus,
  Route,
  Sun,
  X,
} from 'lucide-react';
import { useQMapStore } from '../../stores/useQMapStore';
import { useFilteredPois } from '../../hooks/useFilteredPois';
import { CATEGORY_META } from '../../data/quynhon-pois';
import { TILE_PROVIDERS } from '../../providers/externalProviders';
import { ALGORITHM_META } from '../../algorithms/pseudocode';
import { cn, formatCostNumber, formatDistance, formatDuration } from '../../lib/format';
import type { AlgorithmId, GraphDataset } from '../../types/graph';
import type { PlaceFrame } from '../../types/knowledge';
import { GraphOnlyCanvas } from './GraphOnlyCanvas';

const QUY_NHON_CENTER: [number, number] = [13.782, 109.219];

const COMPARE_COLORS: Record<AlgorithmId, string> = {
  bfs: '#0284C7',
  dfs: '#9333EA',
  dijkstra: '#D97706',
  astar: '#0E9AA7',
};

const POI_GLYPHS: Record<string, string> = {
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  beach: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  cafe: '<path d="M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM6 2v3M10 2v3M14 2v3"/>',
  culture: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2 20 7H4z"/>',
  landscape: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
  experience: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  checkin: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  heritage: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2 20 7H4z"/>',
  stay: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
};

function createPoiIcon(category: string, isSelected: boolean, isDimmed: boolean) {
  const color = CATEGORY_META[category]?.color ?? '#0B4F6C';
  const glyph = POI_GLYPHS[category] ?? POI_GLYPHS.checkin;
  return L.divIcon({
    className: '',
    html: `<div class="qmap-poi-pin ${isSelected ? 'is-selected' : ''} ${
      isDimmed ? 'is-dimmed' : ''
    }" style="background:${color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
  });
}

function createClusterIcon(count: number) {
  const size = count >= 10 ? 42 : 36;
  return L.divIcon({
    className: '',
    html: `<div class="qmap-cluster-badge" style="width:${size}px;height:${size}px">${count}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createNodeIcon(
  id: string,
  status: 'start' | 'goal' | 'current' | 'path' | 'open' | 'closed' | 'unvisited',
  presentationMode: boolean,
  label: string,
  extraMeta?: string,
  isHovered?: boolean
) {
  const size = presentationMode ? 44 : 34;
  let bg = '#FFFFFF';
  let border = '#CBD5E1';
  let color = '#0F172A';
  let borderStyle = 'solid';
  let ringHtml = '';

  if (status === 'start') {
    bg = '#16A34A';
    border = '#15803D';
    color = '#FFFFFF';
    ringHtml = `<div style="position:absolute;top:-17px;left:50%;transform:translateX(-50%);background:#16A34A;color:#fff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:4px;font-family:JetBrains Mono,monospace;white-space:nowrap;">START</div>`;
  } else if (status === 'goal') {
    bg = '#E11D48';
    border = '#BE123C';
    color = '#FFFFFF';
    ringHtml = `<div style="position:absolute;inset:-5px;border:2px solid #E11D48;border-radius:9999px;opacity:.72;"></div><div style="position:absolute;top:-19px;left:50%;transform:translateX(-50%);background:#E11D48;color:#fff;font-size:9px;font-weight:800;padding:1px 5px;border-radius:4px;font-family:JetBrains Mono,monospace;white-space:nowrap;">GOAL</div>`;
  } else if (status === 'current') {
    bg = '#7C3AED';
    border = '#5B21B6';
    color = '#FFFFFF';
    ringHtml = `<div class="qmap-pulse-ring" style="position:absolute;inset:-7px;border:3px solid #7C3AED;border-radius:9999px;"></div>`;
  } else if (status === 'path') {
    bg = '#0284C7';
    border = '#0369A1';
    color = '#FFFFFF';
  } else if (status === 'open') {
    bg = '#FFFBEB';
    border = '#D97706';
    color = '#92400E';
    borderStyle = 'dashed';
  } else if (status === 'closed') {
    bg = '#64748B';
    border = '#475569';
    color = '#FFFFFF';
  }

  const hoverRing = isHovered
    ? `<div style="position:absolute;inset:-5px;border:2.5px solid #0E9AA7;border-radius:9999px;"></div>`
    : '';

  const showSubLabel = Boolean(label) && label !== id;
  const subText = showSubLabel ? label : '';
  const pillContent = [subText, extraMeta].filter(Boolean).join(' · ');

  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
      ${ringHtml}${hoverRing}
      <div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:3px ${borderStyle} ${border};color:${color};font-family:JetBrains Mono,monospace;font-weight:800;font-size:${
        presentationMode ? 15 : id.length > 2 ? 10 : 13
      }px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(15,23,42,.22);">${id}</div>
      ${
        pillContent
          ? `<div style="position:absolute;top:${size + 3}px;left:50%;transform:translateX(-50%);white-space:nowrap;background:rgba(255,255,255,.94);color:#0F172A;border:1px solid #CBD5E1;border-radius:5px;padding:0.5px 5px;font-size:${
              presentationMode ? 11 : 10
            }px;font-family:JetBrains Mono,monospace;font-weight:700;box-shadow:0 1px 4px rgba(15,23,42,.12);line-height:1.35;">${pillContent}</div>`
          : ''
      }
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function createStopBadgeIcon(order: number) {
  return L.divIcon({
    className: '',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#0E9AA7;color:#fff;border:2.5px solid #fff;font-family:JetBrains Mono,monospace;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(11,79,108,.35);">${order}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function MapController({
  dataset,
  fitTrigger,
  pois,
  onZoomChange,
}: {
  dataset: GraphDataset;
  fitTrigger: number;
  pois: PlaceFrame[];
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMap();

  useMapEvents({
    zoomend: () => onZoomChange(map.getZoom()),
    moveend: () => onZoomChange(map.getZoom()),
  });

  // Invalidate size whenever container resizes (Sidebar/Inspector toggle)
  useEffect(() => {
    const container = map.getContainer();
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [map]);

  // Fit bounds when graph mode or fitTrigger changes
  useEffect(() => {
    const points: [number, number][] = dataset.nodes.map((n) => [n.latitude, n.longitude]);
    if (points.length === 0 && pois.length > 0) {
      for (const p of pois) points.push([p.latitude, p.longitude]);
    }
    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: dataset.nodes.length <= 8 ? 15 : 13 });
    }
    onZoomChange(map.getZoom());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset.id, fitTrigger, map]);

  return null;
}

function CustomZoomControls({
  onFit,
  onLocate,
  isLocating,
}: {
  onFit: () => void;
  onLocate: () => void;
  isLocating: boolean;
}) {
  const map = useMap();
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        aria-label="Phóng to bản đồ"
        className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 hover:bg-slate-50 flex items-center justify-center"
      >
        <Plus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        aria-label="Thu nhỏ bản đồ"
        className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 hover:bg-slate-50 flex items-center justify-center"
      >
        <Minus className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onFit}
        aria-label="Căn vừa toàn bộ đồ thị"
        title="Căn vừa đồ thị"
        className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 hover:bg-slate-50 flex items-center justify-center"
      >
        <Compass className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onLocate}
        disabled={isLocating}
        aria-label="Vị trí của tôi"
        title="Vị trí của tôi"
        className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 hover:bg-slate-50 flex items-center justify-center disabled:opacity-50"
      >
        <LocateFixed className={cn('w-4 h-4', isLocating && 'animate-spin')} />
      </button>
    </div>
  );
}

/** Simple screen-space clustering so POIs merge smoothly when zoomed out without React 19 plugin breakage */
function ClusteredPois({
  pois,
  zoom,
  selectedPoiId,
  dimmed,
  onSelect,
}: {
  pois: PlaceFrame[];
  zoom: number;
  selectedPoiId: string | null;
  dimmed: boolean;
  onSelect: (id: string) => void;
}) {
  const map = useMap();

  const clusters = useMemo(() => {
    if (zoom >= 14 || pois.length <= 2) {
      return pois.map((poi) => ({
        key: poi.id,
        lat: poi.latitude,
        lng: poi.longitude,
        items: [poi],
      }));
    }
    const cellSize = zoom <= 11 ? 66 : zoom === 12 ? 54 : 44;
    const buckets = new Map<string, PlaceFrame[]>();
    for (const poi of pois) {
      const pt = map.latLngToContainerPoint([poi.latitude, poi.longitude]);
      const gx = Math.floor(pt.x / cellSize);
      const gy = Math.floor(pt.y / cellSize);
      const k = `${gx}:${gy}`;
      const list = buckets.get(k);
      if (list) list.push(poi);
      else buckets.set(k, [poi]);
    }
    return Array.from(buckets.entries()).map(([k, items]) => {
      const lat = items.reduce((s, p) => s + p.latitude, 0) / items.length;
      const lng = items.reduce((s, p) => s + p.longitude, 0) / items.length;
      return { key: k, lat, lng, items };
    });
  }, [map, pois, zoom]);

  return (
    <>
      {clusters.map((cl) => {
        if (cl.items.length === 1) {
          const poi = cl.items[0];
          return (
            <Marker
              key={poi.id}
              position={[poi.latitude, poi.longitude]}
              icon={createPoiIcon(poi.category, selectedPoiId === poi.id, dimmed)}
              eventHandlers={{ click: () => onSelect(poi.id) }}
            >
              <Tooltip direction="top" offset={[0, -32]}>
                <div className="text-[12px] font-semibold text-slate-900">{poi.name}</div>
                <div className="text-[11px] text-slate-500">
                  {poi.subcategory} · {poi.region}
                </div>
              </Tooltip>
            </Marker>
          );
        }
        return (
          <Marker
            key={`cluster-${cl.key}`}
            position={[cl.lat, cl.lng]}
            icon={createClusterIcon(cl.items.length)}
            eventHandlers={{
              click: () => map.flyTo([cl.lat, cl.lng], Math.min(16, zoom + 2), { duration: 0.4 }),
            }}
          >
            <Tooltip direction="top" offset={[0, -18]}>
              <div className="text-[11px] font-semibold text-slate-900">
                {cl.items.length} địa điểm (nhấn để phóng to)
              </div>
            </Tooltip>
          </Marker>
        );
      })}
    </>
  );
}

interface QMapViewportProps {
  onLocateMe: () => void;
  isLocating: boolean;
}

export function QMapViewport({ onLocateMe, isLocating }: QMapViewportProps) {
  const academicGraph = useQMapStore((s) => s.academicGraph);
  const extendedGraph = useQMapStore((s) => s.extendedGraph);
  const graphMode = useQMapStore((s) => s.graphMode);
  const startNodeId = useQMapStore((s) => s.startNodeId);
  const goalNodeId = useQMapStore((s) => s.goalNodeId);
  const costMetric = useQMapStore((s) => s.costMetric);
  const result = useQMapStore((s) => s.result);
  const stepIndex = useQMapStore((s) => s.stepIndex);
  const isPlaying = useQMapStore((s) => s.isPlaying);
  const hoveredNodeId = useQMapStore((s) => s.hoveredNodeId);
  const setHoveredNodeId = useQMapStore((s) => s.setHoveredNodeId);
  const handleGraphNodeClick = useQMapStore((s) => s.handleGraphNodeClick);
  const comparisonResults = useQMapStore((s) => s.comparisonResults);
  const highlightedCompareAlgo = useQMapStore((s) => s.highlightedCompareAlgo);
  const showCompareOverlay = useQMapStore((s) => s.showCompareOverlay);

  const baseMapLayer = useQMapStore((s) => s.baseMapLayer);
  const setBaseMapLayer = useQMapStore((s) => s.setBaseMapLayer);
  const showGraphLayer = useQMapStore((s) => s.showGraphLayer);
  const showPoiLayer = useQMapStore((s) => s.showPoiLayer);
  const showEdgeWeights = useQMapStore((s) => s.showEdgeWeights);
  const showNodeLabels = useQMapStore((s) => s.showNodeLabels);
  const showHeuristic = useQMapStore((s) => s.showHeuristic);
  const showLegend = useQMapStore((s) => s.showLegend);
  const toggleMapLayerFlag = useQMapStore((s) => s.toggleMapLayerFlag);
  const fitTrigger = useQMapStore((s) => s.fitTrigger);
  const triggerFitBounds = useQMapStore((s) => s.triggerFitBounds);
  const userLocation = useQMapStore((s) => s.userLocation);
  const weather = useQMapStore((s) => s.weather);
  const presentationMode = useQMapStore((s) => s.presentationMode);

  const selectedPoiId = useQMapStore((s) => s.selectedPoiId);
  const openPoiDrawer = useQMapStore((s) => s.openPoiDrawer);
  const activeItinerary = useQMapStore((s) => s.activeItinerary);
  const clearItinerary = useQMapStore((s) => s.clearItinerary);

  const filteredPois = useFilteredPois();
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tileOfflineFallback, setTileOfflineFallback] = useState(false);
  const [zoom, setZoom] = useState(13);
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const tileErrorCountRef = useRef(0);

  const activeDataset =
    graphMode === 'extended' && extendedGraph ? extendedGraph : academicGraph;
  const snapshot = result.snapshots[stepIndex];
  const nodeMap = useMemo(
    () => new Map(activeDataset.nodes.map((n) => [n.id, n])),
    [activeDataset]
  );

  const openSet = useMemo(() => new Set(snapshot?.openList ?? []), [snapshot]);
  const closedSet = useMemo(() => new Set(snapshot?.closedList ?? []), [snapshot]);
  const pathSet = useMemo(() => new Set(snapshot?.path ?? []), [snapshot]);
  const pathEdgeSet = useMemo(() => new Set(snapshot?.pathEdgeIds ?? []), [snapshot]);

  const activeTileProvider = TILE_PROVIDERS.find((p) => p.id === baseMapLayer) ?? TILE_PROVIDERS[0];
  const effectiveGraphOnly = baseMapLayer === 'graph-only' || tileOfflineFallback;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && mapWrapperRef.current) {
        await mapWrapperRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback ignored gracefully
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Build polyline points for itinerary legs
  const itineraryPaths = useMemo(() => {
    if (!activeItinerary || !extendedGraph) return [];
    const extMap = new Map(extendedGraph.nodes.map((n) => [n.id, n]));
    return activeItinerary.legs
      .filter((leg) => leg.found && leg.path.length >= 2)
      .map((leg) =>
        leg.path
          .map((nid) => extMap.get(nid))
          .filter((n): n is NonNullable<typeof n> => Boolean(n))
          .map((n): [number, number] => [n.latitude, n.longitude])
      );
  }, [activeItinerary, extendedGraph]);

  return (
    <div
      ref={mapWrapperRef}
      data-testid="qmap-viewport"
      className="relative flex-1 min-h-[260px] m-2 md:m-3 mb-1.5 rounded-2xl overflow-hidden border border-slate-200 bg-[#E8F1F5] shadow-xs"
    >
      {effectiveGraphOnly ? (
        <GraphOnlyCanvas
          dataset={activeDataset}
          startNodeId={startNodeId}
          goalNodeId={goalNodeId}
          costMetric={costMetric}
          snapshot={snapshot}
          hoveredNodeId={hoveredNodeId}
          presentationMode={presentationMode}
          showEdgeWeights={showEdgeWeights}
          showNodeLabels={showNodeLabels}
          showHeuristic={showHeuristic}
          highlightedCompareAlgo={highlightedCompareAlgo}
          showCompareOverlay={showCompareOverlay}
          comparisonResults={comparisonResults}
          onNodeClick={handleGraphNodeClick}
          onNodeHover={setHoveredNodeId}
        />
      ) : (
        <MapContainer
          center={QUY_NHON_CENTER}
          zoom={13}
          zoomControl={false}
          className="qmap-leaflet"
          scrollWheelZoom
        >
          <TileLayer
            url={activeTileProvider.url}
            attribution={activeTileProvider.attribution}
            maxZoom={activeTileProvider.maxZoom}
            eventHandlers={{
              tileload: () => {
                tileErrorCountRef.current = 0;
              },
              tileerror: () => {
                tileErrorCountRef.current += 1;
                if (tileErrorCountRef.current >= 6) {
                  setTileOfflineFallback(true);
                }
              },
            }}
          />

          <MapController
            dataset={activeDataset}
            fitTrigger={fitTrigger}
            pois={filteredPois}
            onZoomChange={setZoom}
          />

          {/* Graph Edges */}
          {showGraphLayer &&
            activeDataset.edges.map((edge) => {
              const a = nodeMap.get(edge.from);
              const b = nodeMap.get(edge.to);
              if (!a || !b) return null;
              const isPath = pathEdgeSet.has(edge.id);
              const isActive =
                snapshot?.activeEdge &&
                ((snapshot.activeEdge.from === edge.from && snapshot.activeEdge.to === edge.to) ||
                  (!edge.directed &&
                    snapshot.activeEdge.from === edge.to &&
                    snapshot.activeEdge.to === edge.from));
              const positions: [number, number][] = edge.geometry?.length
                ? edge.geometry
                : [
                    [a.latitude, a.longitude],
                    [b.latitude, b.longitude],
                  ];
              const wLabel =
                costMetric === 'distance'
                  ? `${formatCostNumber(edge.distanceMeters, 'distance')} km`
                  : `${formatCostNumber(edge.estimatedDurationSeconds, 'duration')} ph`;

              return (
                <Polyline
                  key={edge.id}
                  positions={positions}
                  pathOptions={{
                    color: isPath ? '#0284C7' : isActive ? '#F97316' : '#475569',
                    weight: isPath ? (presentationMode ? 7 : 5.5) : isActive ? 5 : 2.5,
                    opacity: isPath || isActive ? 0.95 : 0.62,
                    dashArray: isActive && !isPath ? '8 6' : edge.directed ? '6 4' : undefined,
                  }}
                >
                  {showEdgeWeights && (
                    <Tooltip
                      permanent={
                        isPath ||
                        Boolean(isActive) ||
                        (activeDataset.nodes.length <= 8 && zoom >= 14)
                      }
                      direction="center"
                      className="!bg-white/88 !border !border-slate-300/80 !text-slate-700 !font-mono-data !text-[9.5px] !font-bold !px-1 !py-0 !rounded !shadow-none !leading-tight"
                    >
                      {wLabel}
                      {edge.directed ? ' →' : ''}
                    </Tooltip>
                  )}
                </Polyline>
              );
            })}

          {/* Comparison route overlays */}
          {comparisonResults &&
            (showCompareOverlay
              ? (['bfs', 'dfs', 'dijkstra', 'astar'] as AlgorithmId[])
              : highlightedCompareAlgo
              ? [highlightedCompareAlgo]
              : []
            ).map((algoId) => {
              const res = comparisonResults[algoId];
              if (!res || !res.found || res.path.length < 2) return null;
              const pts = res.path
                .map((nid) => nodeMap.get(nid))
                .filter((n): n is NonNullable<typeof n> => Boolean(n))
                .map((n): [number, number] => [n.latitude, n.longitude]);
              return (
                <Polyline
                  key={`cmp-${algoId}`}
                  positions={pts}
                  pathOptions={{
                    color: COMPARE_COLORS[algoId],
                    weight: highlightedCompareAlgo === algoId ? 6.5 : 3.5,
                    opacity: highlightedCompareAlgo && highlightedCompareAlgo !== algoId ? 0.25 : 0.85,
                    dashArray: algoId === 'dfs' ? '9 6' : undefined,
                  }}
                >
                  <Tooltip sticky>
                    {ALGORITHM_META[algoId].shortName}: {res.path.join(' → ')}
                  </Tooltip>
                </Polyline>
              );
            })}

          {/* Multi-stop AI itinerary legs */}
          {itineraryPaths.map((pts, i) => (
            <Polyline
              key={`itin-${i}`}
              positions={pts}
              pathOptions={{
                color: '#0E9AA7',
                weight: 5,
                opacity: 0.9,
                dashArray: '10 6',
              }}
            />
          ))}

          {/* Numbered itinerary stop markers */}
          {activeItinerary?.stops.map((stop, idx) => (
            <Marker
              key={`stop-${stop.id}`}
              position={[stop.latitude, stop.longitude]}
              icon={createStopBadgeIcon(idx + 1)}
              eventHandlers={{ click: () => openPoiDrawer(stop.id, 'overview') }}
            >
              <Tooltip direction="top" offset={[0, -14]}>
                Điểm dừng {idx + 1}: {stop.name}
              </Tooltip>
            </Marker>
          ))}

          {/* POI Markers with zoom-aware clustering */}
          {showPoiLayer && !presentationMode && (
            <ClusteredPois
              pois={filteredPois}
              zoom={zoom}
              selectedPoiId={selectedPoiId}
              dimmed={isPlaying || stepIndex > 0}
              onSelect={(id) => openPoiDrawer(id, 'overview')}
            />
          )}

          {/* Graph Algorithm Nodes (never clustered) */}
          {showGraphLayer &&
            activeDataset.nodes.map((node) => {
              const isStart = node.id === startNodeId;
              const isGoal = node.id === goalNodeId;
              const isCurrent = snapshot?.currentVertex === node.id;
              const isPath = pathSet.has(node.id);
              const isOpen = openSet.has(node.id);
              const isClosed = closedSet.has(node.id);
              const status = isStart
                ? 'start'
                : isGoal
                ? 'goal'
                : isCurrent
                ? 'current'
                : isPath
                ? 'path'
                : isOpen
                ? 'open'
                : isClosed
                ? 'closed'
                : 'unvisited';

              const hVal = snapshot?.hValues[node.id];
              const fVal = snapshot?.fValues[node.id];
              const extraMeta =
                showHeuristic &&
                activeDataset.nodes.length <= 8 &&
                typeof hVal === 'number' &&
                Number.isFinite(hVal)
                  ? Number.isFinite(fVal)
                    ? `f=${formatCostNumber(fVal!, costMetric)}`
                    : `h=${formatCostNumber(hVal, costMetric)}`
                  : undefined;

              return (
                <Marker
                  key={node.id}
                  position={[node.latitude, node.longitude]}
                  icon={createNodeIcon(
                    node.id,
                    status,
                    presentationMode,
                    showNodeLabels && activeDataset.nodes.length <= 8 && !showHeuristic
                      ? node.shortLabel ?? node.id
                      : '',
                    extraMeta,
                    hoveredNodeId === node.id
                  )}
                  zIndexOffset={isStart || isGoal || isCurrent ? 900 : 500}
                  eventHandlers={{
                    click: () => handleGraphNodeClick(node.id),
                    mouseover: () => setHoveredNodeId(node.id),
                    mouseout: () => setHoveredNodeId(null),
                  }}
                >
                  <Tooltip direction="top" offset={[0, -22]}>
                    <div className="text-[12px] font-semibold text-slate-900">
                      {node.id} — {node.name}
                    </div>
                    {typeof hVal === 'number' && Number.isFinite(hVal) && (
                      <div className="text-[11px] font-mono-data text-slate-600">
                        g={formatCostNumber(snapshot?.gValues[node.id] ?? Infinity, costMetric)} · h=
                        {formatCostNumber(hVal, costMetric)} · f=
                        {formatCostNumber(fVal ?? Infinity, costMetric)}
                      </div>
                    )}
                  </Tooltip>
                </Marker>
              );
            })}

          {/* User GPS location */}
          {userLocation && (
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={8}
              pathOptions={{ color: '#FFFFFF', weight: 3, fillColor: '#2563EB', fillOpacity: 1 }}
            >
              <Tooltip>
                {userLocation.isDemo ? 'Vị trí demo (Quảng trường Quy Nhơn)' : 'Vị trí GPS của bạn'}
              </Tooltip>
            </CircleMarker>
          )}

          {/* Top-right Map Controls inside MapContainer so zoom hooks work cleanly */}
          <div className="leaflet-top leaflet-right !top-3 !right-3 pointer-events-auto">
            <CustomZoomControls
              onFit={triggerFitBounds}
              onLocate={onLocateMe}
              isLocating={isLocating}
            />
          </div>
        </MapContainer>
      )}

      {/* Top-left floating widgets: Weather + Dataset transparency + Active Itinerary banner */}
      <div className="pointer-events-none absolute top-3 left-3 z-[65] flex flex-col gap-2 max-w-[300px]">
        {weather && !presentationMode && (
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200 shadow-xs text-[12px] text-slate-700 w-fit">
            {weather.isRainy ? (
              <CloudRain className="w-4 h-4 text-[#0284C7]" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
            <span className="font-mono-data font-bold text-slate-900">
              {weather.temperatureC}°C
            </span>
            <span>{weather.description}</span>
          </div>
        )}

        {tileOfflineFallback && baseMapLayer !== 'graph-only' && (
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50/95 border border-amber-200 shadow-xs text-[11.5px] text-amber-800 w-fit">
            <span>Nền OSM ngoại tuyến · Đang dùng chế độ đồ thị</span>
            <button
              type="button"
              onClick={() => {
                tileErrorCountRef.current = 0;
                setTileOfflineFallback(false);
              }}
              className="underline font-semibold hover:text-amber-950"
            >
              Thử lại
            </button>
          </div>
        )}

        {activeItinerary && activeItinerary.stops.length > 0 && !presentationMode && (
          <div className="pointer-events-auto rounded-xl bg-white/95 border border-[#0E9AA7]/40 shadow-sm px-3 py-2 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-[#0B4F6C]">
                <Route className="w-4 h-4 text-[#0E9AA7]" />
                <span>Lộ trình ({activeItinerary.stops.length} điểm)</span>
              </div>
              <button
                type="button"
                onClick={clearItinerary}
                aria-label="Xóa lộ trình khỏi bản đồ"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-1 font-mono-data text-[11px] text-slate-600">
              {formatDistance(activeItinerary.totalDistanceMeters)} ·{' '}
              {formatDuration(activeItinerary.totalDurationSeconds)}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-right Layer switcher & Fullscreen (above attribution & mobile sheet) */}
      <div className="absolute bottom-16 md:bottom-7 right-3 z-[65] flex flex-col items-end gap-1.5">
        {layerMenuOpen && (
          <div className="w-56 rounded-xl bg-white border border-slate-200 shadow-lg p-3 space-y-2 text-[12px]">
            <div className="font-semibold text-slate-900 pb-1 border-b border-slate-100">
              Lớp bản đồ
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setBaseMapLayer('osm');
                  setTileOfflineFallback(false);
                }}
                className={cn(
                  'py-1.5 rounded-lg border text-[11px] font-semibold',
                  !effectiveGraphOnly
                    ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                )}
              >
                Bản đồ OSM
              </button>
              <button
                type="button"
                onClick={() => setBaseMapLayer('graph-only')}
                className={cn(
                  'py-1.5 rounded-lg border text-[11px] font-semibold',
                  effectiveGraphOnly
                    ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                )}
              >
                Chỉ đồ thị
              </button>
            </div>
            <div className="space-y-1.5 pt-1 border-t border-slate-100">
              {(
                [
                  ['showGraphLayer', 'Hiện đồ thị'],
                  ['showPoiLayer', 'Hiện địa điểm POI'],
                  ['showEdgeWeights', 'Hiện trọng số cạnh'],
                  ['showNodeLabels', 'Hiện nhãn đỉnh'],
                  ['showHeuristic', 'Hiện h(u) / f(u)'],
                  ['showLegend', 'Hiện chú giải'],
                ] as const
              ).map(([key, label]) => {
                const checked =
                  key === 'showGraphLayer'
                    ? showGraphLayer
                    : key === 'showPoiLayer'
                    ? showPoiLayer
                    : key === 'showEdgeWeights'
                    ? showEdgeWeights
                    : key === 'showNodeLabels'
                    ? showNodeLabels
                    : key === 'showHeuristic'
                    ? showHeuristic
                    : showLegend;
                return (
                  <label key={key} className="flex items-center gap-2 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMapLayerFlag(key)}
                      className="accent-[#0E9AA7] rounded"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLayerMenuOpen((v) => !v)}
            aria-label="Tùy chọn lớp bản đồ"
            title="Lớp bản đồ"
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 hover:bg-slate-50 flex items-center justify-center"
          >
            <Layers className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Phóng toàn màn hình bản đồ'}
            title="Toàn màn hình"
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-700 hover:bg-slate-50 flex items-center justify-center"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Bottom-left collapsible Legend */}
      {showLegend && (
        <div className="absolute bottom-3 left-3 z-[65] hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1 max-w-[440px] rounded-xl bg-white/94 border border-slate-200 shadow-xs px-3 py-1.5 text-[11px] font-medium text-slate-700">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Start
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48] ring-2 ring-[#E11D48]/30" /> Goal
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]" /> Current
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-[#D97706] bg-[#FFFBEB]" /> Open
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#64748B]" /> Closed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3.5 h-1 rounded-full bg-[#0284C7]" /> Path
          </span>
        </div>
      )}
    </div>
  );
}

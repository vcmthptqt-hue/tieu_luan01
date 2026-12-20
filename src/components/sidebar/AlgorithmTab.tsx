import {
  AlertTriangle,
  ArrowLeftRight,
  Crosshair,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scale,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { useQMapStore } from '../../stores/useQMapStore';
import { ALGORITHM_META } from '../../algorithms/pseudocode';
import type { AlgorithmId, CostMetric, HeuristicMode } from '../../types/graph';
import { cn, formatCost, formatDistance, formatDuration } from '../../lib/format';

const ALGOS: AlgorithmId[] = ['bfs', 'dfs', 'dijkstra', 'astar'];
const SPEEDS = [0.25, 0.5, 1, 2, 4];

export function AlgorithmTab() {
  const graphMode = useQMapStore((s) => s.graphMode);
  const academicGraph = useQMapStore((s) => s.academicGraph);
  const extendedGraph = useQMapStore((s) => s.extendedGraph);
  const setGraphMode = useQMapStore((s) => s.setGraphMode);
  const algorithm = useQMapStore((s) => s.algorithm);
  const setAlgorithm = useQMapStore((s) => s.setAlgorithm);
  const startNodeId = useQMapStore((s) => s.startNodeId);
  const goalNodeId = useQMapStore((s) => s.goalNodeId);
  const setStartNode = useQMapStore((s) => s.setStartNode);
  const setGoalNode = useQMapStore((s) => s.setGoalNode);
  const swapStartGoal = useQMapStore((s) => s.swapStartGoal);
  const nodePickMode = useQMapStore((s) => s.nodePickMode);
  const setNodePickMode = useQMapStore((s) => s.setNodePickMode);
  const costMetric = useQMapStore((s) => s.costMetric);
  const setCostMetric = useQMapStore((s) => s.setCostMetric);
  const heuristicMode = useQMapStore((s) => s.heuristicMode);
  const setHeuristicMode = useQMapStore((s) => s.setHeuristicMode);
  const result = useQMapStore((s) => s.result);
  const stepIndex = useQMapStore((s) => s.stepIndex);
  const isPlaying = useQMapStore((s) => s.isPlaying);
  const speed = useQMapStore((s) => s.speed);
  const togglePlay = useQMapStore((s) => s.togglePlay);
  const nextStep = useQMapStore((s) => s.nextStep);
  const prevStep = useQMapStore((s) => s.prevStep);
  const resetTrace = useQMapStore((s) => s.resetTrace);
  const replayTrace = useQMapStore((s) => s.replayTrace);
  const seekStep = useQMapStore((s) => s.seekStep);
  const setSpeed = useQMapStore((s) => s.setSpeed);
  const runComparison = useQMapStore((s) => s.runComparison);

  const activeGraph = graphMode === 'extended' && extendedGraph ? extendedGraph : academicGraph;
  const meta = ALGORITHM_META[algorithm];
  const maxStep = Math.max(0, result.snapshots.length - 1);
  const currentSnap = result.snapshots[stepIndex];

  return (
    <div className="space-y-4">
      {/* Graph mode switch */}
      <section>
        <div className="flex items-center justify-between mb-1.5">
          <h3 className="text-xs font-semibold text-slate-600">Chế độ đồ thị</h3>
          <span className="text-[11px] text-amber-700 font-medium">
            {activeGraph.dataStatus === 'demo' ? 'Dữ liệu minh họa' : 'Dữ liệu tiểu luận'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setGraphMode('academic')}
            className={cn(
              'py-1.5 px-2 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap',
              graphMode === 'academic'
                ? 'bg-white text-[#0B4F6C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            Tiểu luận (6 đỉnh)
          </button>
          <button
            type="button"
            onClick={() => setGraphMode('extended')}
            className={cn(
              'py-1.5 px-2 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap',
              graphMode === 'extended'
                ? 'bg-white text-[#0B4F6C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            Quy Nhơn (16 nút)
          </button>
        </div>
      </section>

      {/* Algorithm Selector & Formula */}
      <section>
        <h3 className="text-xs font-semibold text-slate-600 mb-1.5">Thuật toán tìm đường</h3>
        <div className="grid grid-cols-4 gap-1.5 mb-2.5">
          {ALGOS.map((id) => {
            const active = algorithm === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAlgorithm(id)}
                className={cn(
                  'py-2 rounded-lg border text-[12px] font-semibold transition-colors',
                  active
                    ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                )}
              >
                {ALGORITHM_META[id].shortName}
              </button>
            );
          })}
        </div>
        <div className="rounded-xl bg-[#F6F8FA] border border-slate-200 p-2.5">
          <p className="text-[12px] text-slate-700 leading-relaxed">{meta.tagline}</p>
          <div className="mt-1.5 font-mono-data text-[12px] font-semibold text-[#0B4F6C]">
            {meta.formula}
          </div>
        </div>
        {algorithm === 'astar' && result.heuristicWarning && (
          <div className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-800">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{result.heuristicWarning}</span>
          </div>
        )}
      </section>

      {/* Start & Goal selection */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-600">Điểm đi &amp; Điểm đến</h3>
          <button
            type="button"
            onClick={swapStartGoal}
            className="flex items-center gap-1 text-[11px] font-semibold text-[#0E9AA7] hover:text-[#0B4F6C]"
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span>Đảo chiều</span>
          </button>
        </div>

        {/* Start */}
        <div className="flex items-center gap-1.5">
          <label htmlFor="qmap-start-select" className="w-12 text-[11px] font-semibold text-[#16A34A] shrink-0">
            START
          </label>
          <select
            id="qmap-start-select"
            value={startNodeId}
            onChange={(e) => setStartNode(e.target.value)}
            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-900"
          >
            {activeGraph.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} — {n.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setNodePickMode(nodePickMode === 'start' ? null : 'start')}
            title="Chọn điểm xuất phát trên bản đồ"
            aria-label="Chọn điểm xuất phát trực tiếp trên bản đồ"
            className={cn(
              'w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors',
              nodePickMode === 'start'
                ? 'bg-[#16A34A] text-white border-[#16A34A]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-[#16A34A]'
            )}
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>

        {/* Goal */}
        <div className="flex items-center gap-1.5">
          <label htmlFor="qmap-goal-select" className="w-12 text-[11px] font-semibold text-[#E11D48] shrink-0">
            GOAL
          </label>
          <select
            id="qmap-goal-select"
            value={goalNodeId}
            onChange={(e) => setGoalNode(e.target.value)}
            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-900"
          >
            {activeGraph.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} — {n.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setNodePickMode(nodePickMode === 'goal' ? null : 'goal')}
            title="Chọn điểm đích trên bản đồ"
            aria-label="Chọn điểm đích trực tiếp trên bản đồ"
            className={cn(
              'w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors',
              nodePickMode === 'goal'
                ? 'bg-[#E11D48] text-white border-[#E11D48]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-[#E11D48]'
            )}
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>
        {nodePickMode && (
          <p className="text-[11px] text-[#0B4F6C] bg-[#EBF6F7] px-2.5 py-1.5 rounded-lg">
            Bấm trực tiếp vào một đỉnh trên bản đồ để đặt làm {nodePickMode === 'start' ? 'START' : 'GOAL'}.
          </p>
        )}
      </section>

      {/* Cost Function & Heuristic */}
      <section className="grid grid-cols-1 gap-2.5 pt-2 border-t border-slate-100">
        <div>
          <label htmlFor="qmap-cost-metric" className="block text-[11px] font-semibold text-slate-600 mb-1">
            Hàm chi phí c[u,v]
          </label>
          <select
            id="qmap-cost-metric"
            value={costMetric}
            onChange={(e) => setCostMetric(e.target.value as CostMetric)}
            className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-900"
          >
            <option value="distance">Quãng đường (km)</option>
            <option value="duration">Thời gian ước tính (phút)</option>
          </select>
        </div>

        {algorithm === 'astar' && (
          <div>
            <label htmlFor="qmap-heuristic-mode" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Hàm ước lượng h(u)
            </label>
            <select
              id="qmap-heuristic-mode"
              value={heuristicMode}
              onChange={(e) => setHeuristicMode(e.target.value as HeuristicMode)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[12px] text-slate-900"
            >
              {graphMode === 'academic' && (
                <option value="essay">Theo đồ thị học thuật (minh họa)</option>
              )}
              <option value="haversine">Haversine (đường chim bay)</option>
              <option value="euclidean">Euclidean (chiếu mét cục bộ)</option>
              <option value="zero">h(u) = 0 (tương đương Dijkstra)</option>
            </select>
          </div>
        )}
      </section>

      {/* Playback Controls */}
      <section className="pt-2.5 border-t border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-600">Điều khiển từng bước</h3>
          <span className="font-mono-data text-[12px] font-semibold text-[#0B4F6C]">
            Bước {stepIndex}/{maxStep}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={maxStep}
          value={stepIndex}
          onChange={(e) => seekStep(Number(e.target.value))}
          aria-label="Thanh tiến trình mô phỏng thuật toán"
          className="w-full accent-[#0E9AA7] cursor-pointer"
        />

        <div className="grid grid-cols-5 gap-1.5">
          <button
            type="button"
            onClick={resetTrace}
            title="Đặt lại (R)"
            aria-label="Đặt lại mô phỏng"
            className="h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={prevStep}
            disabled={stepIndex <= 0}
            title="Bước trước (←)"
            aria-label="Bước trước"
            className="h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center disabled:opacity-40"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            title={isPlaying ? 'Tạm dừng (Space)' : 'Chạy tự động (Space)'}
            aria-label={isPlaying ? 'Tạm dừng mô phỏng' : 'Chạy mô phỏng tự động'}
            className="h-9 rounded-lg bg-[#0E9AA7] text-white hover:bg-[#0B838E] flex items-center justify-center"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={nextStep}
            disabled={stepIndex >= maxStep}
            title="Bước tiếp (→)"
            aria-label="Bước tiếp"
            className="h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center disabled:opacity-40"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={replayTrace}
            title="Phát lại từ đầu"
            aria-label="Phát lại từ đầu"
            className="h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-500">Tốc độ</span>
          <div className="flex items-center gap-1">
            {SPEEDS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={cn(
                  'px-2 py-0.5 rounded-md font-mono-data text-[11px] font-semibold transition-colors',
                  speed === sp
                    ? 'bg-[#0B4F6C] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Compare Button */}
      <button
        type="button"
        onClick={runComparison}
        className="w-full h-10 rounded-xl bg-[#0B4F6C] text-white text-[13px] font-semibold hover:bg-[#083B52] transition-colors flex items-center justify-center gap-2"
      >
        <Scale className="w-4 h-4" />
        <span>So sánh 4 thuật toán</span>
      </button>

      {/* Quick Result Summary */}
      <section className="pt-2.5 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-slate-600">Kết quả nhanh</h3>
          <span
            className={cn(
              'text-[11px] font-semibold',
              result.found ? 'text-[#16A34A]' : 'text-[#E11D48]'
            )}
          >
            {result.found ? 'Tìm thấy đường' : 'Không có đường'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[12px]">
          <div>
            <div className="text-[11px] text-slate-500">Tổng chi phí</div>
            <div className="font-mono-data font-semibold text-slate-900">
              {result.found ? formatCost(result.totalCost, costMetric) : '∞'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Quãng đường / Thời gian</div>
            <div className="font-mono-data font-semibold text-slate-900">
              {result.found
                ? `${formatDistance(result.totalDistanceMeters)} · ${formatDuration(result.totalDurationSeconds)}`
                : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Đỉnh mở rộng (bước này)</div>
            <div className="font-mono-data font-semibold text-slate-900">
              {currentSnap?.expandedCount ?? 0} / {result.expandedCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Thời gian tính toán</div>
            <div className="font-mono-data font-semibold text-slate-900">
              {result.executionMs.toFixed(3)} ms
            </div>
          </div>
        </div>
        {result.found && (
          <div className="mt-2 pt-2 border-t border-slate-100 text-[12px]">
            <span className="text-slate-500">Tuyến: </span>
            <span className="font-mono-data font-semibold text-[#0284C7]">
              {result.path.join(' → ')}
            </span>
          </div>
        )}
      </section>
    </div>
  );
}

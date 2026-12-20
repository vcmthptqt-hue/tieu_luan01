import { GitBranch, Map as MapIcon, Scale } from 'lucide-react';
import { useQMapStore } from '../../stores/useQMapStore';
import { ALGORITHM_META } from '../../algorithms/pseudocode';
import type { AlgorithmId } from '../../types/graph';
import { cn } from '../../lib/format';

const ALGOS: AlgorithmId[] = ['bfs', 'dfs', 'dijkstra', 'astar'];

export function AlgorithmToolbar() {
  const algorithm = useQMapStore((s) => s.algorithm);
  const setAlgorithm = useQMapStore((s) => s.setAlgorithm);
  const graphMode = useQMapStore((s) => s.graphMode);
  const setGraphMode = useQMapStore((s) => s.setGraphMode);
  const extendedGraphLoading = useQMapStore((s) => s.extendedGraphLoading);
  const runComparison = useQMapStore((s) => s.runComparison);
  const result = useQMapStore((s) => s.result);
  const academicGraph = useQMapStore((s) => s.academicGraph);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 md:px-4 py-2 bg-[#F8FAFC] border-b border-slate-200 shrink-0">
      {/* Algorithm segmented tabs */}
      <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg shrink-0">
        {ALGOS.map((id) => {
          const active = algorithm === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setAlgorithm(id)}
              aria-pressed={active}
              className={cn(
                'px-2.5 md:px-3 py-1 rounded-md text-[12px] md:text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0',
                active
                  ? 'bg-white text-[#0B4F6C] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {ALGORITHM_META[id].shortName}
            </button>
          );
        })}
      </div>

      {/* Graph mode switch + dataset transparency notice */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setGraphMode('academic')}
            aria-pressed={graphMode === 'academic'}
            className={cn(
              'flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0',
              graphMode === 'academic'
                ? 'bg-white text-[#0B4F6C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <GitBranch className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">6 đỉnh</span>
            <span className="hidden sm:inline">Tiểu luận (6 đỉnh)</span>
          </button>
          <button
            type="button"
            onClick={() => setGraphMode('extended')}
            disabled={extendedGraphLoading}
            aria-pressed={graphMode === 'extended'}
            className={cn(
              'flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap shrink-0',
              graphMode === 'extended'
                ? 'bg-white text-[#0B4F6C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <MapIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">{extendedGraphLoading ? 'Tải...' : '16 nút'}</span>
            <span className="hidden sm:inline">{extendedGraphLoading ? 'Đang tải...' : 'Quy Nhơn mở rộng'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={runComparison}
          className="flex sm:hidden items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[12px] font-semibold text-[#0B4F6C] whitespace-nowrap shrink-0"
        >
          <Scale className="w-3.5 h-3.5" />
          <span>So sánh</span>
        </button>

        <span className="hidden xl:inline text-[11px] text-slate-500 whitespace-nowrap">
          {graphMode === 'academic'
            ? academicGraph.dataStatus === 'demo'
              ? 'Dữ liệu minh họa · S → D'
              : 'Dữ liệu tiểu luận · S → D'
            : 'Đồ thị đường minh họa · 16 nút'}
          {result.heuristicWarning ? ' · Cảnh báo heuristic' : ''}
        </span>
      </div>
    </div>
  );
}

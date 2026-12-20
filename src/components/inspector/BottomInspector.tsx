import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  Layers,
  ListChecks,
  RotateCcw,
  Scale,
  Table2,
} from 'lucide-react';
import { useQMapStore, type InspectorTab } from '../../stores/useQMapStore';
import { ALGORITHM_META, ALGORITHM_PSEUDOCODE } from '../../algorithms/pseudocode';
import { cn, formatCost, formatCostNumber, formatDistance, formatDuration } from '../../lib/format';
import { IF_THEN_RULES } from '../../knowledge/rules';

const TABS: { id: InspectorTab; label: string; icon: typeof Table2 }[] = [
  { id: 'trace', label: 'Trạng thái thuật toán', icon: Table2 },
  { id: 'compare', label: 'So sánh 4 thuật toán', icon: Scale },
  { id: 'rules', label: 'Luật IF–THEN', icon: ListChecks },
  { id: 'pseudocode', label: 'Mã giả', icon: Code2 },
];

export function BottomInspector() {
  const inspectorOpen = useQMapStore((s) => s.inspectorOpen);
  const setInspectorOpen = useQMapStore((s) => s.setInspectorOpen);
  const inspectorHeight = useQMapStore((s) => s.inspectorHeight);
  const inspectorTab = useQMapStore((s) => s.inspectorTab);
  const setInspectorTab = useQMapStore((s) => s.setInspectorTab);
  const presentationMode = useQMapStore((s) => s.presentationMode);

  const academicGraph = useQMapStore((s) => s.academicGraph);
  const extendedGraph = useQMapStore((s) => s.extendedGraph);
  const graphMode = useQMapStore((s) => s.graphMode);
  const algorithm = useQMapStore((s) => s.algorithm);
  const startNodeId = useQMapStore((s) => s.startNodeId);
  const goalNodeId = useQMapStore((s) => s.goalNodeId);
  const costMetric = useQMapStore((s) => s.costMetric);
  const result = useQMapStore((s) => s.result);
  const stepIndex = useQMapStore((s) => s.stepIndex);
  const hoveredNodeId = useQMapStore((s) => s.hoveredNodeId);
  const setHoveredNodeId = useQMapStore((s) => s.setHoveredNodeId);

  const comparisonRows = useQMapStore((s) => s.comparisonRows);
  const runComparison = useQMapStore((s) => s.runComparison);
  const highlightedCompareAlgo = useQMapStore((s) => s.highlightedCompareAlgo);
  const setHighlightedCompareAlgo = useQMapStore((s) => s.setHighlightedCompareAlgo);
  const showCompareOverlay = useQMapStore((s) => s.showCompareOverlay);
  const toggleCompareOverlay = useQMapStore((s) => s.toggleCompareOverlay);
  const resetComparison = useQMapStore((s) => s.resetComparison);
  const activeRules = useQMapStore((s) => s.activeRules);

  const activeDataset =
    graphMode === 'extended' && extendedGraph ? extendedGraph : academicGraph;
  const snapshot = result.snapshots[stepIndex];
  const openSet = new Set(snapshot?.openList ?? []);
  const closedSet = new Set(snapshot?.closedList ?? []);
  const pathSet = new Set(snapshot?.path ?? []);
  const changedSet = new Set(snapshot?.changedNodes ?? []);
  const unitLabel = costMetric === 'distance' ? 'km' : 'phút';

  const exportCsv = () => {
    if (comparisonRows.length === 0) return;
    const headers = [
      'Thuat toan',
      'Tim thay',
      'Duong di',
      'So canh',
      'Tong chi phi',
      'Quang duong (m)',
      'Thoi gian uoc tinh (s)',
      'So dinh mo rong',
      'Max OPEN',
      'Median (ms)',
      'Toi uu trong so',
    ];
    const rows = comparisonRows.map((r) => [
      r.label,
      r.found ? 'Co' : 'Khong',
      `"${r.path.join(' -> ')}"`,
      r.edgeCount,
      r.found ? formatCostNumber(r.totalCost, costMetric) : 'Infinity',
      Number.isFinite(r.totalDistanceMeters) ? Math.round(r.totalDistanceMeters) : 'Infinity',
      Number.isFinite(r.totalDurationSeconds) ? Math.round(r.totalDurationSeconds) : 'Infinity',
      r.expandedCount,
      r.maxOpenSize,
      r.medianMs.toFixed(4),
      r.isOptimalByWeight ? 'Co' : 'Khong',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qmap-so-sanh-${startNodeId}-${goalNodeId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const chartData = comparisonRows.map((r) => ({
    name: r.label,
    expanded: r.expandedCount,
    cost: r.found ? Number(formatCostNumber(r.totalCost, costMetric)) : 0,
    timeMs: Number(r.medianMs.toFixed(4)),
  }));

  const heightPx = inspectorOpen
    ? presentationMode
      ? Math.max(255, inspectorHeight)
      : inspectorHeight
    : 40;

  return (
    <section
      aria-label="Bảng phân tích thuật toán và luật suy diễn"
      style={{ height: heightPx }}
      className="hidden md:flex flex-col mx-2 md:mx-3 mb-2 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden shrink-0 transition-[height] duration-200"
    >
      {/* Tab header bar */}
      <div className="flex items-center justify-between px-2 border-b border-slate-200 h-10 bg-[#F8FAFC] shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar" role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = inspectorTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setInspectorTab(id)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'bg-white text-[#0B4F6C] shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {inspectorTab === 'compare' && comparisonRows.length > 0 && (
            <>
              <button
                type="button"
                onClick={toggleCompareOverlay}
                className={cn(
                  'flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors',
                  showCompareOverlay
                    ? 'bg-[#EBF6F7] text-[#0B4F6C] border-[#0E9AA7]'
                    : 'bg-white text-slate-600 border-slate-200'
                )}
              >
                <Layers className="w-3 h-3" />
                <span>Chồng tuyến</span>
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              >
                <Download className="w-3 h-3" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={resetComparison}
                aria-label="Xóa bảng so sánh"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            aria-label={inspectorOpen ? 'Thu gọn bảng phân tích' : 'Mở rộng bảng phân tích'}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
          >
            {inspectorOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Body content */}
      {inspectorOpen && (
        <div className="flex-1 min-h-0 overflow-auto panel-scroll p-3">
          {/* TAB A: TRACE STATE */}
          {inspectorTab === 'trace' && (
            <div className="space-y-2.5">
              {/* Human explanation */}
              <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-100">
                <p
                  className={cn(
                    'text-slate-800 leading-relaxed flex-1 min-w-[240px]',
                    presentationMode ? 'text-[15px] font-medium' : 'text-[13px]'
                  )}
                >
                  {snapshot?.explanation ?? 'Sẵn sàng mô phỏng thuật toán.'}
                </p>
                <div className="flex items-center gap-3 text-[11px] font-mono-data shrink-0">
                  <span className="text-[#D97706] font-semibold">
                    OPEN ({snapshot?.openList.length ?? 0}): [{snapshot?.openList.join(', ') || '∅'}]
                  </span>
                  <span className="text-[#475569] font-semibold">
                    CLOSED ({snapshot?.closedList.length ?? 0}): [{snapshot?.closedList.join(', ') || '∅'}]
                  </span>
                </div>
              </div>

              {/* Trace Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <th className="py-1.5 px-2.5">Đỉnh</th>
                      <th className="py-1.5 px-2.5 text-right">g(u) ({unitLabel})</th>
                      <th className="py-1.5 px-2.5 text-right">h(u) ({unitLabel})</th>
                      <th className="py-1.5 px-2.5 text-right">f(u) ({unitLabel})</th>
                      <th className="py-1.5 px-2.5 text-center">cha(u)</th>
                      <th className="py-1.5 px-2.5">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className={cn('divide-y divide-slate-100', presentationMode ? 'text-[14px]' : 'text-[12.5px]')}>
                    {activeDataset.nodes.map((node) => {
                      const g = snapshot?.gValues[node.id] ?? Infinity;
                      const h = snapshot?.hValues[node.id];
                      const f = snapshot?.fValues[node.id];
                      const parent = snapshot?.parentMap[node.id] ?? null;
                      const isCurrent = snapshot?.currentVertex === node.id;
                      const isChanged = changedSet.has(node.id);
                      const isHovered = hoveredNodeId === node.id;

                      let statusLabel = 'Chưa xét';
                      let statusColor = 'text-slate-400';
                      if (pathSet.has(node.id)) {
                        statusLabel = 'Đường đi';
                        statusColor = 'text-[#0284C7] font-semibold';
                      } else if (isCurrent) {
                        statusLabel = 'Đang xét (CURRENT)';
                        statusColor = 'text-[#7C3AED] font-semibold';
                      } else if (node.id === startNodeId) {
                        statusLabel = closedSet.has(node.id) ? 'START · CLOSED' : 'START · OPEN';
                        statusColor = 'text-[#16A34A] font-semibold';
                      } else if (node.id === goalNodeId) {
                        statusLabel = openSet.has(node.id) ? 'GOAL · OPEN' : 'GOAL';
                        statusColor = 'text-[#E11D48] font-semibold';
                      } else if (openSet.has(node.id)) {
                        statusLabel = 'OPEN';
                        statusColor = 'text-[#D97706] font-semibold';
                      } else if (closedSet.has(node.id)) {
                        statusLabel = 'CLOSED';
                        statusColor = 'text-slate-600 font-medium';
                      }

                      const showH = typeof h === 'number' && !Number.isNaN(h);
                      const showF = typeof f === 'number' && !Number.isNaN(f);

                      return (
                        <tr
                          key={node.id}
                          onMouseEnter={() => setHoveredNodeId(node.id)}
                          onMouseLeave={() => setHoveredNodeId(null)}
                          className={cn(
                            'transition-colors cursor-default',
                            isCurrent
                              ? 'bg-violet-50'
                              : isHovered
                              ? 'bg-[#EBF6F7]'
                              : isChanged
                              ? 'bg-amber-50/70'
                              : 'hover:bg-slate-50'
                          )}
                        >
                          <td className="py-1.5 px-2.5 font-semibold text-slate-900 whitespace-nowrap">
                            <span className="font-mono-data text-[#0B4F6C]">{node.id}</span>
                            <span className="text-slate-400 font-normal ml-1.5 text-[11px] hidden lg:inline">
                              {node.name}
                            </span>
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono-data tabular-nums">
                            {formatCostNumber(g, costMetric)}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono-data tabular-nums text-slate-600">
                            {showH ? formatCostNumber(h!, costMetric) : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono-data tabular-nums font-semibold text-slate-900">
                            {showF ? formatCostNumber(f!, costMetric) : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-center font-mono-data">
                            {parent ?? '—'}
                          </td>
                          <td className={cn('py-1.5 px-2.5 whitespace-nowrap', statusColor)}>
                            {statusLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB B: COMPARE 4 ALGORITHMS */}
          {inspectorTab === 'compare' && (
            <div className="space-y-3">
              {comparisonRows.length === 0 ? (
                <div className="py-6 flex flex-col items-center justify-center gap-2 text-center">
                  <p className="text-[13px] text-slate-600">
                    Chưa có kết quả so sánh cho cặp {startNodeId} → {goalNodeId}.
                  </p>
                  <button
                    type="button"
                    onClick={runComparison}
                    className="h-9 px-4 rounded-xl bg-[#0B4F6C] text-white text-[13px] font-semibold hover:bg-[#083B52]"
                  >
                    Chạy so sánh 4 thuật toán
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-7 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[12px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                          <th className="py-1.5 px-2">Thuật toán</th>
                          <th className="py-1.5 px-2">Đường đi</th>
                          <th className="py-1.5 px-2 text-right">Cạnh</th>
                          <th className="py-1.5 px-2 text-right">Chi phí</th>
                          <th className="py-1.5 px-2 text-right">Mở rộng</th>
                          <th className="py-1.5 px-2 text-right">Max OPEN</th>
                          <th className="py-1.5 px-2 text-right">Median ms</th>
                          <th className="py-1.5 px-2">Tối ưu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {comparisonRows.map((row) => {
                          const highlighted = highlightedCompareAlgo === row.algorithm;
                          return (
                            <tr
                              key={row.algorithm}
                              onClick={() =>
                                setHighlightedCompareAlgo(highlighted ? null : row.algorithm)
                              }
                              className={cn(
                                'cursor-pointer transition-colors',
                                highlighted ? 'bg-[#EBF6F7]' : 'hover:bg-slate-50'
                              )}
                            >
                              <td className="py-1.5 px-2 font-semibold text-[#0B4F6C] whitespace-nowrap">
                                {row.label}
                              </td>
                              <td className="py-1.5 px-2 font-mono-data text-[11px] whitespace-nowrap">
                                {row.found ? row.path.join(' → ') : 'Không có'}
                              </td>
                              <td className="py-1.5 px-2 text-right font-mono-data">{row.edgeCount}</td>
                              <td className="py-1.5 px-2 text-right font-mono-data font-semibold whitespace-nowrap">
                                {row.found ? formatCost(row.totalCost, costMetric) : '∞'}
                              </td>
                              <td className="py-1.5 px-2 text-right font-mono-data">
                                {row.expandedCount}
                              </td>
                              <td className="py-1.5 px-2 text-right font-mono-data">
                                {row.maxOpenSize}
                              </td>
                              <td className="py-1.5 px-2 text-right font-mono-data whitespace-nowrap">
                                {row.medianMs > 0 && row.medianMs < 0.01
                                  ? '< 0.01'
                                  : row.medianMs.toFixed(3)}
                              </td>
                              <td className="py-1.5 px-2 whitespace-nowrap">
                                <span
                                  className={cn(
                                    'text-[11px] font-semibold',
                                    row.matchesDijkstra ? 'text-[#16A34A]' : 'text-amber-700'
                                  )}
                                >
                                  {row.matchesDijkstra ? 'Đạt chuẩn Dijkstra' : 'Chưa tối ưu'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <p className="mt-2 text-[11px] text-slate-500 leading-relaxed">
                      Đo bằng <code className="font-mono-data">performance.now()</code> không tính animation/render UI (trung vị nhiều lần chạy). Đối chiếu tối ưu dựa trên kết quả Dijkstra với trọng số không âm. Nhấn vào từng dòng để làm nổi bật tuyến trên bản đồ.
                      {comparisonRows[0]?.found
                        ? ` Ví dụ quãng đường Dijkstra: ${formatDistance(
                            comparisonRows.find((r) => r.algorithm === 'dijkstra')?.totalDistanceMeters ?? 0
                          )} (${formatDuration(
                            comparisonRows.find((r) => r.algorithm === 'dijkstra')?.totalDurationSeconds ?? 0
                          )}).`
                        : ''}
                    </p>
                  </div>

                  {/* Bar Charts */}
                  <div className="lg:col-span-5 grid grid-cols-2 gap-2 h-[148px]">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-600 mb-1 text-center">
                        Số đỉnh mở rộng
                      </div>
                      <ResponsiveContainer width="100%" height={124}>
                        <BarChart data={chartData} margin={{ top: 4, right: 6, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                          <RechartsTooltip />
                          <Bar dataKey="expanded" name="Đỉnh mở rộng" fill="#0B4F6C" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-600 mb-1 text-center">
                        Tổng chi phí ({unitLabel})
                      </div>
                      <ResponsiveContainer width="100%" height={124}>
                        <BarChart data={chartData} margin={{ top: 4, right: 6, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <RechartsTooltip />
                          <Bar dataKey="cost" name={`Chi phí (${unitLabel})`} fill="#0E9AA7" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB C: IF-THEN RULES */}
          {inspectorTab === 'rules' && (
            <div className="overflow-x-auto">
              {activeRules.length === 0 ? (
                <div className="space-y-2">
                  <p className="text-[12px] text-slate-500">
                    Danh sách 10 luật suy diễn IF–THEN của hệ chuyên gia QMap. Hãy gửi câu hỏi ở tab <strong>Chatbot AI</strong> để xem các luật thực sự kích hoạt.
                  </p>
                  <table className="w-full text-left border-collapse text-[12px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <th className="py-1.5 px-2">Rule ID</th>
                        <th className="py-1.5 px-2">Loại</th>
                        <th className="py-1.5 px-2">Điều kiện</th>
                        <th className="py-1.5 px-2">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {IF_THEN_RULES.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-1.5 px-2 font-mono-data font-semibold text-[#0B4F6C] whitespace-nowrap">
                            {r.id}
                          </td>
                          <td className="py-1.5 px-2 whitespace-nowrap text-[11px] text-slate-600">
                            {r.type === 'hard' ? 'Ràng buộc cứng' : 'Ưu tiên mềm'}
                          </td>
                          <td className="py-1.5 px-2 text-slate-800">{r.conditionText}</td>
                          <td className="py-1.5 px-2 text-slate-600">{r.actionText}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <th className="py-1.5 px-2">Rule ID</th>
                      <th className="py-1.5 px-2">Điều kiện</th>
                      <th className="py-1.5 px-2">Đầu vào</th>
                      <th className="py-1.5 px-2">Kết quả</th>
                      <th className="py-1.5 px-2">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeRules.slice(0, 40).map((ev, i) => (
                      <tr key={`${ev.ruleId}-${i}`} className="hover:bg-slate-50">
                        <td className="py-1.5 px-2 font-mono-data font-semibold text-[#0B4F6C] whitespace-nowrap">
                          {ev.ruleId}
                        </td>
                        <td className="py-1.5 px-2 text-slate-700">{ev.conditionText}</td>
                        <td className="py-1.5 px-2 text-slate-600 whitespace-nowrap">{ev.inputValue}</td>
                        <td
                          className={cn(
                            'py-1.5 px-2 font-semibold whitespace-nowrap text-[11px]',
                            ev.status === 'triggered'
                              ? ev.action === 'exclude'
                                ? 'text-[#E11D48]'
                                : ev.action === 'warn'
                                ? 'text-amber-700'
                                : 'text-[#16A34A]'
                              : 'text-slate-400'
                          )}
                        >
                          {ev.status === 'triggered'
                            ? ev.action === 'exclude'
                              ? 'Loại trừ'
                              : ev.action === 'boost'
                              ? `Cộng +${ev.scoreDelta}đ`
                              : ev.action === 'warn'
                              ? 'Cảnh báo'
                              : 'Lưu ý'
                            : ev.status === 'not_met'
                            ? 'Giữ lại'
                            : 'Không áp dụng'}
                        </td>
                        <td className="py-1.5 px-2 text-slate-700">{ev.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB D: PSEUDOCODE */}
          {inspectorTab === 'pseudocode' && (
            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold text-[#0B4F6C]">
                Mã giả — {ALGORITHM_META[algorithm].name}
              </div>
              <pre className="rounded-xl bg-[#F6F8FA] border border-slate-200 p-3 font-mono-data text-[12px] leading-relaxed overflow-x-auto">
                {ALGORITHM_PSEUDOCODE[algorithm].map((line, idx) => {
                  const lineNo = idx + 1;
                  const active = snapshot?.pseudocodeLine === lineNo;
                  return (
                    <div
                      key={lineNo}
                      className={cn(
                        'px-2 py-0.5 rounded flex gap-3',
                        active ? 'bg-[#E0F2FE] text-[#0B4F6C] font-bold' : 'text-slate-700'
                      )}
                    >
                      <span className="text-slate-400 select-none w-4 text-right">{lineNo}</span>
                      <span>{line}</span>
                    </div>
                  );
                })}
              </pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

import { Bot, ChevronDown, ChevronUp, Compass, GitFork, Table2 } from 'lucide-react';
import { useState } from 'react';
import { useQMapStore } from '../../stores/useQMapStore';
import { cn, formatCostNumber } from '../../lib/format';
import { AlgorithmTab } from '../sidebar/AlgorithmTab';
import { ChatbotTab } from '../sidebar/ChatbotTab';
import { ExploreTab } from '../sidebar/ExploreTab';

type MobileTab = 'algorithm' | 'trace' | 'chatbot' | 'explore';

export function MobileBottomSheet() {
  const sheetState = useQMapStore((s) => s.mobileSheetState);
  const setSheetState = useQMapStore((s) => s.setMobileSheetState);
  const [tab, setTab] = useState<MobileTab>('algorithm');

  const result = useQMapStore((s) => s.result);
  const stepIndex = useQMapStore((s) => s.stepIndex);
  const costMetric = useQMapStore((s) => s.costMetric);
  const academicGraph = useQMapStore((s) => s.academicGraph);
  const extendedGraph = useQMapStore((s) => s.extendedGraph);
  const graphMode = useQMapStore((s) => s.graphMode);

  const activeDataset =
    graphMode === 'extended' && extendedGraph ? extendedGraph : academicGraph;
  const snapshot = result.snapshots[stepIndex];

  const heightClass =
    sheetState === 'collapsed'
      ? 'h-[60px]'
      : sheetState === 'half'
      ? 'h-[48dvh]'
      : 'h-[78dvh]';

  const cycleSheet = () => {
    setSheetState(
      sheetState === 'collapsed' ? 'half' : sheetState === 'half' ? 'expanded' : 'collapsed'
    );
  };

  return (
    <div
      className={cn(
        'md:hidden fixed inset-x-0 bottom-0 z-[70] bg-white border-t border-slate-200 rounded-t-2xl shadow-2xl flex flex-col transition-[height] duration-200 pb-[env(safe-area-inset-bottom)]',
        heightClass
      )}
    >
      {/* Drag / toggle handle bar */}
      <button
        type="button"
        onClick={cycleSheet}
        aria-label={sheetState === 'collapsed' ? 'Mở bảng điều khiển' : 'Thay đổi kích thước bảng'}
        className="w-full h-14 px-4 flex items-center justify-between shrink-0"
      >
        <div className="flex flex-col items-start">
          <div className="text-[13px] font-bold text-[#0B4F6C]">
            QMap · Bước {stepIndex}/{Math.max(0, result.snapshots.length - 1)}
          </div>
          <div className="text-[11px] text-slate-500 font-mono-data truncate max-w-[230px]">
            OPEN: [{snapshot?.openList.join(',') || '∅'}]
          </div>
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <span className="text-[11px] font-medium">
            {sheetState === 'collapsed' ? 'Mở rộng' : sheetState === 'half' ? 'Toàn bộ' : 'Thu gọn'}
          </span>
          {sheetState === 'expanded' ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </div>
      </button>

      {sheetState !== 'collapsed' && (
        <>
          <div className="grid grid-cols-4 border-y border-slate-200 bg-[#F8FAFC] shrink-0">
            {(
              [
                ['algorithm', 'Thuật toán', GitFork],
                ['trace', 'Trace', Table2],
                ['chatbot', 'AI', Bot],
                ['explore', 'Khám phá', Compass],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'py-2 flex items-center justify-center gap-1 text-[11px] font-semibold border-b-2',
                  tab === id
                    ? 'border-[#0E9AA7] text-[#0B4F6C]'
                    : 'border-transparent text-slate-500'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div
            className={cn(
              'flex-1 min-h-0 p-3.5',
              tab === 'chatbot' ? 'flex flex-col overflow-hidden' : 'overflow-y-auto panel-scroll'
            )}
          >
            {tab === 'algorithm' && <AlgorithmTab />}
            {tab === 'chatbot' && <ChatbotTab />}
            {tab === 'explore' && <ExploreTab />}
            {tab === 'trace' && (
              <div className="space-y-2.5 text-[12px]">
                <p className="text-slate-700 leading-relaxed">{snapshot?.explanation}</p>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <th className="py-1 px-2">Đỉnh</th>
                      <th className="py-1 px-2 text-right">g</th>
                      <th className="py-1 px-2 text-right">h</th>
                      <th className="py-1 px-2 text-right">f</th>
                      <th className="py-1 px-2 text-center">cha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-data">
                    {activeDataset.nodes.map((n) => (
                      <tr key={n.id}>
                        <td className="py-1 px-2 font-bold text-[#0B4F6C]">{n.id}</td>
                        <td className="py-1 px-2 text-right">
                          {formatCostNumber(snapshot?.gValues[n.id] ?? Infinity, costMetric)}
                        </td>
                        <td className="py-1 px-2 text-right">
                          {Number.isFinite(snapshot?.hValues[n.id])
                            ? formatCostNumber(snapshot!.hValues[n.id], costMetric)
                            : '—'}
                        </td>
                        <td className="py-1 px-2 text-right font-bold">
                          {Number.isFinite(snapshot?.fValues[n.id])
                            ? formatCostNumber(snapshot!.fValues[n.id], costMetric)
                            : '—'}
                        </td>
                        <td className="py-1 px-2 text-center">{snapshot?.parentMap[n.id] ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {tab !== 'chatbot' && (
              <div className="pt-4 mt-4 border-t border-slate-100 text-center text-[13px] font-medium text-[#64748B]">
                @it.48t
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

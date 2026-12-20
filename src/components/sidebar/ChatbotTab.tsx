import { useEffect, useRef, useState } from 'react';
import { Bot, Map as MapIcon, Send, Trash2 } from 'lucide-react';
import { useQMapStore } from '../../stores/useQMapStore';
import { cn, formatDistance, formatDuration, formatPriceRange, formatVnd } from '../../lib/format';

const QUICK_SUGGESTIONS = [
  'Ăn gì ở Quy Nhơn với 300.000 đồng?',
  'Lập lịch trình một ngày khám phá Quy Nhơn.',
  'Gợi ý quán hải sản phù hợp ngân sách 400k.',
  'Tôi muốn ngắm hoàng hôn và ăn đặc sản.',
  'Gợi ý lịch trình ít di chuyển.',
  'Tìm địa điểm văn hóa và lịch sử.',
];

export function ChatbotTab() {
  const messages = useQMapStore((s) => s.messages);
  const sendChatMessage = useQMapStore((s) => s.sendChatMessage);
  const clearChat = useQMapStore((s) => s.clearChat);
  const applyItineraryToMap = useQMapStore((s) => s.applyItineraryToMap);
  const openPoiDrawer = useQMapStore((s) => s.openPoiDrawer);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;
    sendChatMessage(input);
    setInput('');
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header status strip */}
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#EBF6F7] flex items-center justify-center text-[#0B4F6C] shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-slate-900 truncate">
              Trợ lý du lịch Quy Nhơn
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              Suy diễn cục bộ · Hệ luật IF–THEN
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={clearChat}
          title="Xóa hội thoại"
          aria-label="Xóa lịch sử hội thoại"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 min-h-0 overflow-y-auto panel-scroll space-y-3 pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex flex-col gap-1',
              msg.role === 'user' ? 'items-end' : 'items-start'
            )}
          >
            <div
              className={cn(
                'max-w-[95%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed',
                msg.role === 'user'
                  ? 'bg-[#0B4F6C] text-white rounded-br-sm'
                  : 'bg-[#F6F8FA] text-slate-800 border border-slate-200 rounded-bl-sm'
              )}
            >
              {msg.content}
            </div>

            {/* Explainable Recommendation Card */}
            {msg.role === 'assistant' && msg.intent && (
              <div className="w-full rounded-xl border border-slate-200 bg-white p-2.5 space-y-2 text-[12px]">
                <div className="text-[11px] font-semibold text-[#0B4F6C]">
                  Giải thích suy diễn (Explainable AI)
                </div>

                {/* Parsed slots */}
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-slate-600">
                  <div>
                    Ngân sách:{' '}
                    <span className="font-mono-data font-semibold text-slate-900">
                      {msg.intent.budgetVnd ? formatVnd(msg.intent.budgetVnd) : 'Không giới hạn'}
                    </span>
                  </div>
                  <div>
                    Thời gian:{' '}
                    <span className="font-mono-data font-semibold text-slate-900">
                      {msg.intent.durationHours ? `${msg.intent.durationHours} giờ` : 'Linh hoạt'}
                    </span>
                  </div>
                </div>

                {msg.intent.keywords.length > 0 && (
                  <div className="text-[11px] text-slate-600">
                    Sở thích: <span className="font-medium text-slate-900">{msg.intent.keywords.join(' · ')}</span>
                  </div>
                )}

                {msg.firedRules && (
                  <div className="text-[11px] text-slate-600">
                    Luật kích hoạt:{' '}
                    <span className="font-mono-data font-semibold text-[#0E9AA7]">
                      {[...new Set(msg.firedRules.filter((r) => r.status === 'triggered').map((r) => r.ruleId))].join(', ') || 'Chưa có'}
                    </span>
                  </div>
                )}

                {/* Recommended stops */}
                {msg.itinerary && msg.itinerary.stops.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-100 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-700">
                      Lộ trình đề xuất ({msg.itinerary.stops.length} điểm)
                    </div>
                    {msg.itinerary.stops.map((poi, idx) => (
                      <button
                        key={poi.id}
                        type="button"
                        onClick={() => openPoiDrawer(poi.id, 'overview')}
                        className="w-full flex items-start gap-2 text-left rounded-lg p-1.5 hover:bg-slate-50 transition-colors"
                      >
                        <span className="w-5 h-5 rounded-full bg-[#0E9AA7] text-white font-mono-data text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 truncate">{poi.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {formatPriceRange(poi.priceMin, poi.priceMax)} · {poi.openingHours}
                          </div>
                        </div>
                      </button>
                    ))}

                    <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                      <span>A* từng chặng:</span>
                      <span className="font-mono-data font-semibold text-slate-900">
                        {formatDistance(msg.itinerary.totalDistanceMeters)} · {formatDuration(msg.itinerary.totalDurationSeconds)}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {msg.itinerary.methodLabel}
                    </div>

                    <button
                      type="button"
                      onClick={() => applyItineraryToMap(msg.itinerary!)}
                      className="w-full h-8 rounded-lg bg-[#0E9AA7] text-white text-[12px] font-semibold hover:bg-[#0B838E] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MapIcon className="w-3.5 h-3.5" />
                      <span>Vẽ lên bản đồ</span>
                    </button>
                  </div>
                )}

                {msg.missingDataWarning && (
                  <p className="text-[10px] text-amber-700 bg-amber-50 px-2 py-1 rounded-md">
                    {msg.missingDataWarning}
                  </p>
                )}
              </div>
            )}

            <span className="text-[10px] text-slate-400 px-1 font-mono-data">
              {msg.timestamp}
            </span>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Quick suggestions */}
      <div className="pt-2 border-t border-slate-100 shrink-0">
        <div className="text-[11px] font-medium text-slate-500 mb-1.5">Gợi ý nhanh</div>
        <div className="flex flex-wrap gap-1.5 mb-2 max-h-20 overflow-y-auto panel-scroll">
          {QUICK_SUGGESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendChatMessage(q)}
              className="text-left text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-[#EBF6F7] hover:text-[#0B4F6C] transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-end gap-1.5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            rows={2}
            placeholder="Nhập nhu cầu du lịch, ngân sách..."
            aria-label="Nhập câu hỏi cho trợ lý du lịch QMap"
            className="flex-1 min-w-0 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E9AA7]"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Gửi câu hỏi"
            className="w-10 h-10 rounded-xl bg-[#0B4F6C] text-white hover:bg-[#083B52] disabled:opacity-40 flex items-center justify-center shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

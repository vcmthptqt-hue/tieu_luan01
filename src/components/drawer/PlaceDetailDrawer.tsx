import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flag,
  MapPin,
  Navigation,
  PlayCircle,
  PlusCircle,
  Star,
  Wallet,
  X,
} from 'lucide-react';
import { useQMapStore, type DrawerTab } from '../../stores/useQMapStore';
import { getFrameSlots } from '../../knowledge/frames';
import { CATEGORY_META } from '../../data/quynhon-pois';
import { cn, formatDuration, formatPriceRange } from '../../lib/format';
import { PlaceCoverArt } from '../ui/PlaceCoverArt';

const TABS: { id: DrawerTab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'ai', label: 'AI Phân tích' },
  { id: 'reviews', label: 'Đánh giá' },
  { id: 'video', label: 'Video' },
];

const ASPECT_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'food', label: 'Đồ ăn' },
  { id: 'price', label: 'Giá cả' },
  { id: 'space', label: 'Không gian' },
  { id: 'service', label: 'Phục vụ' },
  { id: 'experience', label: 'Trải nghiệm' },
] as const;

export function PlaceDetailDrawer() {
  const selectedPoiId = useQMapStore((s) => s.selectedPoiId);
  const closePoiDrawer = useQMapStore((s) => s.closePoiDrawer);
  const drawerTab = useQMapStore((s) => s.drawerTab);
  const setDrawerTab = useQMapStore((s) => s.setDrawerTab);
  const pois = useQMapStore((s) => s.pois);
  const setRoutePointInExtended = useQMapStore((s) => s.setRoutePointInExtended);
  const addStopToItinerary = useQMapStore((s) => s.addStopToItinerary);
  const reduceMotion = useQMapStore((s) => s.reduceMotion);

  const [frameExpanded, setFrameExpanded] = useState(false);
  const [reviewAspect, setReviewAspect] = useState<string>('all');
  const [videoPlatform, setVideoPlatform] = useState<'youtube' | 'tiktok'>('youtube');
  const drawerRef = useRef<HTMLElement>(null);

  const poi = useMemo(
    () => pois.find((p) => p.id === selectedPoiId) ?? null,
    [pois, selectedPoiId]
  );

  useEffect(() => {
    if (!poi || !drawerRef.current || reduceMotion) return;
    const tween = gsap.fromTo(
      drawerRef.current,
      { x: 40, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }
    );
    return () => {
      tween.kill();
    };
  }, [poi, reduceMotion]);

  if (!poi) return null;

  const cat = CATEGORY_META[poi.category];
  const frameSlots = getFrameSlots(poi);
  const filteredReviews =
    reviewAspect === 'all'
      ? poi.reviews
      : poi.reviews.filter((r) => r.aspect === reviewAspect);
  const filteredVideos = poi.videoSources.filter((v) => v.platform === videoPlatform);

  const handleSetAsRoutePoint = (role: 'start' | 'goal') => {
    void setRoutePointInExtended(role, poi.graphNodeId);
  };

  return (
    <aside
      ref={drawerRef}
      role="dialog"
      aria-label={`Chi tiết địa điểm ${poi.name}`}
      className="fixed md:absolute top-0 right-0 bottom-0 z-[75] w-full sm:w-[380px] bg-white border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Header Cover */}
      <div className="relative shrink-0">
        <PlaceCoverArt theme={poi.coverTheme} title={poi.name} className="w-full h-40" />
        <button
          type="button"
          onClick={closePoiDrawer}
          aria-label="Đóng chi tiết địa điểm"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-800 hover:bg-white shadow-sm flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="px-4 py-2.5 border-b border-slate-100">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-[16px] font-bold text-slate-900 leading-snug">{poi.name}</h2>
            <span className="text-[11px] font-medium text-amber-700 shrink-0 mt-0.5">
              {poi.dataStatus === 'demo' ? 'Demo' : poi.dataStatus}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[12px] text-slate-500">
            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: cat?.color }} />
            <span className="truncate">{poi.address}</span>
          </div>
        </div>
      </div>

      {/* 4 Tabs */}
      <div
        role="tablist"
        aria-label="Thông tin địa điểm"
        className="grid grid-cols-4 border-b border-slate-200 px-2 shrink-0 bg-[#F8FAFC]"
      >
        {TABS.map((tab) => {
          const active = drawerTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDrawerTab(tab.id)}
              className={cn(
                'py-2 text-[12px] font-semibold border-b-2 transition-colors whitespace-nowrap',
                active
                  ? 'border-[#0E9AA7] text-[#0B4F6C]'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto panel-scroll p-4 space-y-4">
        {drawerTab === 'overview' && (
          <>
            <p className="text-[13px] text-slate-700 leading-relaxed">{poi.description}</p>

            {/* Quick metadata */}
            <div className="grid grid-cols-1 gap-2 text-[12.5px] bg-[#F6F8FA] rounded-xl p-3 border border-slate-200">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0E9AA7] shrink-0" />
                <span className="text-slate-500 w-24 shrink-0">Giờ mở cửa</span>
                <span className="font-medium text-slate-900">{poi.openingHours}</span>
              </div>
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#0E9AA7] shrink-0" />
                <span className="text-slate-500 w-24 shrink-0">Khoảng giá</span>
                <span className="font-mono-data font-semibold text-slate-900">
                  {formatPriceRange(poi.priceMin, poi.priceMax)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-[#0E9AA7] shrink-0" />
                <span className="text-slate-500 w-24 shrink-0">Tọa độ / Nút</span>
                <span className="font-mono-data text-[11.5px] text-slate-900">
                  {poi.latitude.toFixed(4)}, {poi.longitude.toFixed(4)} ({poi.graphNodeId})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-slate-500 w-24 shrink-0">Thời lượng</span>
                <span className="text-slate-800">
                  {formatDuration(poi.expectedVisitDurationMinutes * 60)}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSetAsRoutePoint('start')}
                className="h-9 px-3 rounded-xl border border-[#16A34A] text-[#15803D] bg-green-50/60 hover:bg-green-50 text-[12px] font-semibold flex items-center justify-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Đặt điểm đi</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetAsRoutePoint('goal')}
                className="h-9 px-3 rounded-xl border border-[#E11D48] text-[#BE123C] bg-rose-50/60 hover:bg-rose-50 text-[12px] font-semibold flex items-center justify-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Đặt điểm đến</span>
              </button>
              <button
                type="button"
                onClick={() => addStopToItinerary(poi)}
                className="h-9 px-3 rounded-xl bg-[#0B4F6C] text-white hover:bg-[#083B52] text-[12px] font-semibold flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Thêm lịch trình</span>
              </button>
              <a
                href={poi.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-[12px] font-semibold flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Google Maps</span>
              </a>
            </div>

            {/* Knowledge Frame Accordion */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setFrameExpanded((v) => !v)}
                aria-expanded={frameExpanded}
                className="w-full flex items-center justify-between px-3 py-2.5 bg-[#F8FAFC] text-left text-[12.5px] font-semibold text-[#0B4F6C]"
              >
                <span>Khung tri thức — Knowledge Frame</span>
                {frameExpanded ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>
              {frameExpanded && (
                <div className="max-h-72 overflow-y-auto panel-scroll border-t border-slate-200">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                        <th className="py-1.5 px-2 font-semibold">Slot</th>
                        <th className="py-1.5 px-2 font-semibold">Filler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {frameSlots.map((row) => (
                        <tr key={row.slot}>
                          <td className="py-1.5 px-2 font-mono-data text-[#0B4F6C] align-top whitespace-nowrap">
                            {row.slot}
                            <div className="text-[9.5px] text-slate-400">
                              {row.inheritedFrom !== '—' ? `← ${row.inheritedFrom}` : ''}
                            </div>
                          </td>
                          <td className="py-1.5 px-2 text-slate-700 align-top">
                            <div>{row.filler}</div>
                            <div className="text-[9.5px] text-slate-400 mt-0.5">{row.source}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {drawerTab === 'ai' && (
          <div className="space-y-3.5 text-[13px]">
            <div className="text-[11px] font-medium text-slate-500 bg-[#F6F8FA] px-3 py-2 rounded-lg border border-slate-200">
              Tổng hợp theo luật và dữ liệu cục bộ (Demo Mode). Không tự suy diễn ngoài dữ liệu đã lưu.
            </div>

            {poi.foodSpecialties.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-600 mb-1.5">Đặc sản / Nên thử</h3>
                <div className="text-slate-800">{poi.foodSpecialties.join(' · ')}</div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-slate-600 mb-1.5">Điểm cộng</h3>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {poi.advantages.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-600 mb-1.5">Hạn chế / Lưu ý</h3>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {poi.disadvantages.concat(poi.notes).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-[12px]">
              <div>
                <div className="text-slate-500 text-[11px]">Giờ đẹp nhất</div>
                <div className="font-medium text-slate-900 mt-0.5">{poi.recommendedTime}</div>
              </div>
              <div>
                <div className="text-slate-500 text-[11px]">Phù hợp với</div>
                <div className="font-medium text-slate-900 mt-0.5">{poi.suitableFor.join(', ')}</div>
              </div>
            </div>
          </div>
        )}

        {drawerTab === 'reviews' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-[#F6F8FA] rounded-xl p-3 border border-slate-200">
              <div>
                <div className="flex items-center gap-1.5">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                  <span className="font-mono-data text-xl font-bold text-slate-900">
                    {poi.rating !== null ? poi.rating.toFixed(1) : '—'}
                  </span>
                  <span className="text-xs text-slate-500">/ 5</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {poi.reviewCount ?? 0} lượt tham khảo · {poi.reviewSource}
                </div>
              </div>
              <a
                href={poi.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold text-[#0E9AA7] hover:text-[#0B4F6C] flex items-center gap-1"
              >
                <span>Xem thật</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ASPECT_FILTERS.map((af) => (
                <button
                  key={af.id}
                  type="button"
                  onClick={() => setReviewAspect(af.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors',
                    reviewAspect === af.id
                      ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  )}
                >
                  {af.label}
                </button>
              ))}
            </div>

            {filteredReviews.length === 0 ? (
              <div className="text-center py-6 px-3 rounded-xl border border-dashed border-slate-200 text-[12px] text-slate-500 space-y-2">
                <p>Chưa có đánh giá chi tiết khớp mục này trong dữ liệu demo.</p>
                <a
                  href={poi.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0E9AA7] font-semibold hover:underline"
                >
                  Mở đánh giá trên Google Maps <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-slate-900">{rev.author}</span>
                      <span className="font-mono-data text-[11px] text-amber-600">
                        {rev.rating}.0 ★
                      </span>
                    </div>
                    <p className="text-[12.5px] text-slate-700 leading-relaxed">{rev.comment}</p>
                    <div className="text-[10.5px] text-slate-400">
                      {rev.date} · Nguồn: {rev.source}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {drawerTab === 'video' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setVideoPlatform('youtube')}
                className={cn(
                  'py-1.5 rounded-lg text-[12px] font-semibold transition-colors',
                  videoPlatform === 'youtube'
                    ? 'bg-white text-[#0B4F6C] shadow-xs'
                    : 'text-slate-600'
                )}
              >
                YouTube Shorts
              </button>
              <button
                type="button"
                onClick={() => setVideoPlatform('tiktok')}
                className={cn(
                  'py-1.5 rounded-lg text-[12px] font-semibold transition-colors',
                  videoPlatform === 'tiktok'
                    ? 'bg-white text-[#0B4F6C] shadow-xs'
                    : 'text-slate-600'
                )}
              >
                TikTok
              </button>
            </div>

            {filteredVideos.length === 0 ? (
              <div className="text-center py-6 px-3 rounded-xl border border-dashed border-slate-200 text-[12px] text-slate-500 space-y-2">
                <p>
                  QMap không tự bịa video ID. Nhấn bên dưới để tìm video review thật trên{' '}
                  {videoPlatform === 'youtube' ? 'YouTube Shorts' : 'TikTok'}.
                </p>
                <a
                  href={
                    videoPlatform === 'youtube'
                      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(
                          poi.name + ' Quy Nhơn shorts'
                        )}`
                      : `https://www.tiktok.com/search?q=${encodeURIComponent(
                          poi.name + ' Quy Nhơn'
                        )}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E9AA7] text-white text-[12px] font-semibold"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Tìm video {poi.name}</span>
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {filteredVideos.map((vid) => (
                  <a
                    key={vid.id}
                    href={vid.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative aspect-[9/16] rounded-xl overflow-hidden border border-slate-200 bg-slate-900 flex flex-col justify-end p-2.5"
                  >
                    <PlaceCoverArt
                      theme={poi.coverTheme}
                      className="absolute inset-0 w-full h-full opacity-90 group-hover:scale-105 transition-transform"
                    />
                    <div className="relative z-10 text-white space-y-1">
                      <PlayCircle className="w-8 h-8 text-white drop-shadow" />
                      <div className="text-[11.5px] font-semibold leading-snug line-clamp-2">
                        {vid.title}
                      </div>
                      <div className="text-[10px] text-white/80">{vid.channel}</div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

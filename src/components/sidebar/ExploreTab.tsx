import {
  Camera,
  Coffee,
  Landmark,
  MapPin,
  Route,
  Star,
  Sunrise,
  Sunset,
  Utensils,
  Waves,
  X,
} from 'lucide-react';
import { TRAVEL_COLLECTIONS } from '../../data/collections';
import { CATEGORY_META } from '../../data/quynhon-pois';
import { useFilteredPois } from '../../hooks/useFilteredPois';
import { useQMapStore } from '../../stores/useQMapStore';
import { cn, formatPriceRange } from '../../lib/format';

const ICON_MAP: Record<string, typeof Waves> = {
  Waves,
  Utensils,
  Sunset,
  Sunrise,
  Landmark,
  Coffee,
  Route,
  Camera,
};

export function ExploreTab() {
  const pois = useQMapStore((s) => s.pois);
  const activeCollectionId = useQMapStore((s) => s.activeCollectionId);
  const setActiveCollectionId = useQMapStore((s) => s.setActiveCollectionId);
  const openPoiDrawer = useQMapStore((s) => s.openPoiDrawer);
  const setGraphMode = useQMapStore((s) => s.setGraphMode);
  const graphMode = useQMapStore((s) => s.graphMode);
  const filteredPois = useFilteredPois();

  const handleCollectionClick = (id: string) => {
    if (graphMode !== 'extended') setGraphMode('extended');
    setActiveCollectionId(activeCollectionId === id ? null : id);
  };

  return (
    <div className="space-y-4">
      <section>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-slate-600">Khám phá theo hành trình</h3>
          {activeCollectionId && (
            <button
              type="button"
              onClick={() => setActiveCollectionId(null)}
              className="flex items-center gap-1 text-[11px] font-semibold text-[#0E9AA7] hover:text-[#0B4F6C]"
            >
              <X className="w-3 h-3" />
              <span>Bỏ lọc</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {TRAVEL_COLLECTIONS.map((col) => {
            const Icon = ICON_MAP[col.icon] ?? MapPin;
            const active = activeCollectionId === col.id;
            const realCount = col.poiIds.filter((pid) => pois.some((p) => p.id === pid)).length;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => handleCollectionClick(col.id)}
                className={cn(
                  'text-left rounded-xl border p-2.5 transition-colors flex flex-col justify-between gap-1.5',
                  active
                    ? 'border-[#0E9AA7] bg-[#EBF6F7]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                )}
              >
                <div className="flex items-center justify-between w-full">
                  <Icon
                    className={cn(
                      'w-4 h-4',
                      active ? 'text-[#0B4F6C]' : 'text-[#0E9AA7]'
                    )}
                  />
                  <span className="font-mono-data text-[10px] text-slate-500">
                    {realCount} điểm
                  </span>
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-slate-900 leading-snug">
                    {col.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    {col.durationLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold text-slate-600">
            Địa điểm phù hợp ({filteredPois.length})
          </h3>
          <span className="text-[11px] text-slate-400">Dữ liệu demo</span>
        </div>

        {filteredPois.length === 0 ? (
          <div className="text-center py-6 text-[12px] text-slate-500">
            Không có địa điểm nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredPois.map((poi) => {
              const cat = CATEGORY_META[poi.category];
              return (
                <button
                  key={poi.id}
                  type="button"
                  onClick={() => {
                    if (graphMode !== 'extended') setGraphMode('extended');
                    openPoiDrawer(poi.id, 'overview');
                  }}
                  className="w-full text-left rounded-xl border border-slate-200 bg-white hover:border-[#0E9AA7] p-2.5 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-slate-900 truncate">
                        {poi.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        <span style={{ color: cat?.color }} className="font-medium">
                          {poi.subcategory}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{poi.region}</span>
                      </div>
                    </div>
                    {poi.rating !== null && (
                      <div className="flex items-center gap-0.5 text-[11px] font-mono-data font-semibold text-slate-700 shrink-0">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{poi.rating.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">{formatPriceRange(poi.priceMin, poi.priceMax)}</span>
                    <span className="font-mono-data text-[#0B4F6C] shrink-0 ml-2">
                      {poi.graphNodeId}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

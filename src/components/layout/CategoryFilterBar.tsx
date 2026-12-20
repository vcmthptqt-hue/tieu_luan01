import { useMemo, useRef } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Compass,
  Hotel,
  Landmark,
  LayoutGrid,
  Mountain,
  Utensils,
  Waves,
} from 'lucide-react';
import { CATEGORY_META } from '../../data/quynhon-pois';
import { useQMapStore } from '../../stores/useQMapStore';
import type { PoiCategory } from '../../types/knowledge';
import { cn, normalizeVietnamese } from '../../lib/format';

const CATEGORY_ORDER: { id: PoiCategory; icon: typeof LayoutGrid }[] = [
  { id: 'all', icon: LayoutGrid },
  { id: 'food', icon: Utensils },
  { id: 'beach', icon: Waves },
  { id: 'culture', icon: Landmark },
  { id: 'cafe', icon: Coffee },
  { id: 'landscape', icon: Mountain },
  { id: 'experience', icon: Compass },
  { id: 'checkin', icon: Camera },
  { id: 'stay', icon: Hotel },
];

export function CategoryFilterBar() {
  const pois = useQMapStore((s) => s.pois);
  const selectedRegion = useQMapStore((s) => s.selectedRegion);
  const selectedCategory = useQMapStore((s) => s.selectedCategory);
  const selectedSubcategory = useQMapStore((s) => s.selectedSubcategory);
  const setSelectedCategory = useQMapStore((s) => s.setSelectedCategory);
  const setSelectedSubcategory = useQMapStore((s) => s.setSelectedSubcategory);
  const presentationMode = useQMapStore((s) => s.presentationMode);
  const scrollRef = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => {
    const regionPois =
      selectedRegion === 'Tất cả Quy Nhơn'
        ? pois
        : pois.filter((p) => p.region === selectedRegion);
    const map: Record<string, number> = { all: regionPois.length };
    for (const p of regionPois) {
      map[p.category] = (map[p.category] ?? 0) + 1;
    }
    return { map, regionPois };
  }, [pois, selectedRegion]);

  if (presentationMode) return null;

  const activeSubcategories = CATEGORY_META[selectedCategory]?.subcategories ?? [];

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="bg-white border-b border-slate-200 shrink-0">
      <div className="relative flex items-center gap-1 px-2 md:px-3 py-1.5">
        <button
          type="button"
          onClick={() => scrollBy(-180)}
          aria-label="Cuộn danh mục sang trái"
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollRef}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1 min-w-0"
          role="tablist"
          aria-label="Lọc danh mục địa điểm Quy Nhơn"
        >
          {CATEGORY_ORDER.map(({ id, icon: Icon }) => {
            const meta = CATEGORY_META[id];
            const count = counts.map[id] ?? 0;
            const active = selectedCategory === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(id)}
                className={cn(
                  'flex items-center gap-1.5 h-8 px-3 rounded-full border text-[12px] md:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-white'
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{meta.label}</span>
                <span
                  className={cn(
                    'font-mono-data text-[11px]',
                    active ? 'text-sky-100' : 'text-slate-400'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(180)}
          aria-label="Cuộn danh mục sang phải"
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Subcategory chips when a main category has subcategories */}
      {activeSubcategories.length > 0 && (
        <div className="flex items-center gap-1.5 px-3 pb-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedSubcategory(null)}
            className={cn(
              'h-7 px-2.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 border',
              selectedSubcategory === null
                ? 'bg-[#EBF6F7] text-[#0B4F6C] border-[#0E9AA7]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            )}
          >
            Tất cả {CATEGORY_META[selectedCategory]?.label}
          </button>
          {activeSubcategories.map((sub) => {
            const subNorm = normalizeVietnamese(sub);
            const count = counts.regionPois.filter((p) => {
              if (p.category !== selectedCategory) return false;
              return (
                normalizeVietnamese(p.subcategory) === subNorm ||
                p.tags.some((t) => normalizeVietnamese(t).includes(subNorm))
              );
            }).length;
            const active = selectedSubcategory === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubcategory(active ? null : sub)}
                className={cn(
                  'h-7 px-2.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 border',
                  active
                    ? 'bg-[#EBF6F7] text-[#0B4F6C] border-[#0E9AA7]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                )}
              >
                {sub}
                <span className="ml-1 font-mono-data text-[11px] text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

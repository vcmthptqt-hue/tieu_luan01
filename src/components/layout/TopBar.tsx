import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  PanelLeftOpen,
  Scale,
  Search,
  X,
} from 'lucide-react';
import { useQMapStore } from '../../stores/useQMapStore';
import { TOURISM_REGIONS } from '../../data/quynhon-pois';
import { cn, normalizeVietnamese } from '../../lib/format';
import { useFilteredPois } from '../../hooks/useFilteredPois';
import { QMapLogo } from '../ui/QMapLogo';

interface TopBarProps {
  onLocateMe: () => void;
  isLocating: boolean;
}

export function TopBar({ onLocateMe, isLocating }: TopBarProps) {
  const pois = useQMapStore((s) => s.pois);
  const selectedRegion = useQMapStore((s) => s.selectedRegion);
  const setSelectedRegion = useQMapStore((s) => s.setSelectedRegion);
  const searchQuery = useQMapStore((s) => s.searchQuery);
  const setSearchQuery = useQMapStore((s) => s.setSearchQuery);
  const openPoiDrawer = useQMapStore((s) => s.openPoiDrawer);
  const runComparison = useQMapStore((s) => s.runComparison);
  const presentationMode = useQMapStore((s) => s.presentationMode);
  const togglePresentationMode = useQMapStore((s) => s.togglePresentationMode);
  const sidebarOpen = useQMapStore((s) => s.sidebarOpen);
  const setSidebarOpen = useQMapStore((s) => s.setSidebarOpen);
  const setGraphMode = useQMapStore((s) => s.setGraphMode);
  const graphMode = useQMapStore((s) => s.graphMode);

  const filteredPois = useFilteredPois();

  const [regionOpen, setRegionOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [activeIdx, setActiveIdx] = useState(0);

  const regionRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 160);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (regionRef.current && !regionRef.current.contains(e.target as Node)) {
        setRegionOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { 'Tất cả Quy Nhơn': pois.length };
    for (const p of pois) {
      counts[p.region] = (counts[p.region] ?? 0) + 1;
    }
    return counts;
  }, [pois]);

  const suggestions = useMemo(() => {
    const q = normalizeVietnamese(debouncedQuery);
    if (!q) return pois.slice(0, 6);
    return pois
      .filter((p) => {
        const hay = normalizeVietnamese(
          [p.name, p.address, p.subcategory, p.region, ...p.foodSpecialties, ...p.tags].join(' ')
        );
        return hay.includes(q);
      })
      .slice(0, 7);
  }, [debouncedQuery, pois]);

  const handleSelectSuggestion = (poiId: string) => {
    if (graphMode !== 'extended') {
      setGraphMode('extended');
    }
    openPoiDrawer(poiId, 'overview');
    setSearchFocused(false);
  };

  return (
    <header className="relative z-40 flex items-center gap-2.5 px-3 md:px-4 h-14 md:h-[60px] bg-white border-b border-slate-200 shrink-0">
      {/* Sidebar expand button on desktop when collapsed */}
      {!sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Mở thanh điều khiển bên trái"
          className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shrink-0"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}

      {/* Compact brand on mobile */}
      <div className="flex md:hidden shrink-0">
        <QMapLogo compact showSubtitle={false} />
      </div>

      {/* Region Dropdown (hidden in presentation mode for clean projector focus) */}
      {!presentationMode && (
        <div ref={regionRef} className="relative hidden sm:block shrink-0">
          <button
            type="button"
            onClick={() => setRegionOpen((v) => !v)}
            aria-expanded={regionOpen}
            aria-haspopup="listbox"
            className={cn(
              'flex items-center gap-2 h-10 px-3 rounded-xl border text-left transition-colors whitespace-nowrap',
              regionOpen
                ? 'border-[#0E9AA7] bg-[#F0F9FA]'
                : 'border-slate-200 bg-white hover:border-slate-300'
            )}
          >
            <MapPin className="w-4 h-4 text-[#0E9AA7] shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] font-medium text-slate-500">Khu vực</div>
              <div className="text-[13px] font-semibold text-slate-900 flex items-center gap-1.5">
                <span className="max-w-[130px] truncate">{selectedRegion}</span>
                <span className="font-mono-data text-[11px] font-medium text-slate-500">
                  ({selectedRegion === 'Tất cả Quy Nhơn' ? filteredPois.length : regionCounts[selectedRegion] ?? 0})
                </span>
              </div>
            </div>
            <ChevronDown
              className={cn(
                'w-4 h-4 text-slate-400 transition-transform shrink-0',
                regionOpen && 'rotate-180'
              )}
            />
          </button>

          {regionOpen && (
            <div
              role="listbox"
              aria-label="Chọn khu vực du lịch Quy Nhơn"
              className="absolute left-0 mt-1.5 w-64 max-h-72 overflow-y-auto panel-scroll bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50"
            >
              {TOURISM_REGIONS.map((region) => {
                const count = regionCounts[region] ?? 0;
                const active = selectedRegion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedRegion(region);
                      if (graphMode !== 'extended') setGraphMode('extended');
                      setRegionOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between px-3 py-2 text-[13px] transition-colors text-left',
                      active
                        ? 'bg-[#EBF6F7] text-[#0B4F6C] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    )}
                  >
                    <span className="truncate">{region}</span>
                    <span className="font-mono-data text-xs text-slate-500 ml-2 shrink-0">
                      {count} điểm
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Search Bar */}
      {!presentationMode ? (
        <div ref={searchRef} className="relative flex-1 min-w-0">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveIdx(0);
              }}
              onKeyDown={(e) => {
                if (!searchFocused) return;
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveIdx((i) => Math.max(0, i - 1));
                } else if (e.key === 'Enter' && suggestions[activeIdx]) {
                  e.preventDefault();
                  handleSelectSuggestion(suggestions[activeIdx].id);
                } else if (e.key === 'Escape') {
                  setSearchFocused(false);
                }
              }}
              placeholder="Tìm địa điểm, món ăn, quán cafe, bãi biển..."
              aria-label="Tìm địa điểm, món ăn, quán cafe, bãi biển"
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-slate-50 border border-slate-200 text-[13px] md:text-[14px] text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0E9AA7] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 p-1 rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchFocused && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-80 overflow-y-auto panel-scroll z-50 py-1.5">
              <div className="px-3 py-1 text-[11px] font-medium text-slate-500">
                {debouncedQuery.trim()
                  ? `Kết quả tìm kiếm (${suggestions.length})`
                  : 'Gợi ý địa điểm Quy Nhơn'}
              </div>
              {suggestions.length === 0 ? (
                <div className="px-3 py-5 text-center text-[13px] text-slate-500">
                  Không tìm thấy địa điểm khớp &ldquo;{debouncedQuery}&rdquo;.
                </div>
              ) : (
                suggestions.map((poi, idx) => (
                  <button
                    key={poi.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => handleSelectSuggestion(poi.id)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors',
                      idx === activeIdx ? 'bg-[#F0F9FA]' : 'hover:bg-slate-50'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-slate-900 truncate">
                        {poi.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {poi.subcategory} · {poi.region}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono-data text-[#0B4F6C] shrink-0">
                      {poi.graphNodeId}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 min-w-0 flex items-center gap-3 px-2">
          <span className="text-sm font-semibold text-[#0B4F6C] whitespace-nowrap truncate">
            Chế độ thuyết trình — QMap Đồ thị & Thuật toán AI
          </span>
          <span className="hidden lg:inline text-xs text-slate-500 whitespace-nowrap">
            Space: Chạy/Dừng · ←/→: Bước · 1–4: Thuật toán · C: So sánh · Esc: Thoát
          </span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {!presentationMode && (
          <button
            type="button"
            onClick={onLocateMe}
            disabled={isLocating}
            aria-label="Xác định vị trí hiện tại (GPS)"
            title="Vị trí hiện tại (GPS)"
            className="flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-[#0E9AA7] hover:text-[#0B4F6C] transition-colors shrink-0 disabled:opacity-50"
          >
            <LocateFixed className={cn('w-4 h-4', isLocating && 'animate-spin')} />
          </button>
        )}

        <button
          type="button"
          onClick={runComparison}
          className="hidden sm:flex items-center gap-1.5 h-9 md:h-10 px-3 rounded-xl border border-slate-200 bg-white text-[13px] font-semibold text-[#0B4F6C] hover:bg-[#F0F9FA] hover:border-[#0E9AA7] transition-colors whitespace-nowrap shrink-0"
        >
          <Scale className="w-4 h-4 shrink-0" />
          <span className="hidden lg:inline">So sánh</span>
        </button>

        <button
          type="button"
          onClick={togglePresentationMode}
          aria-pressed={presentationMode}
          className={cn(
            'flex items-center gap-1.5 h-9 md:h-10 px-3 rounded-xl text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0',
            presentationMode
              ? 'bg-[#0B4F6C] text-white hover:bg-[#083B52]'
              : 'bg-[#0E9AA7] text-white hover:bg-[#0B838E]'
          )}
        >
          {presentationMode ? (
            <>
              <Minimize2 className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Thoát thuyết trình</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Chế độ thuyết trình</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}

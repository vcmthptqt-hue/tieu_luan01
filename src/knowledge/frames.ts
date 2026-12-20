import type { PlaceFrame } from '../types/knowledge';
import { formatPriceRange, formatDuration } from '../lib/format';

export interface FrameSlotRow {
  slot: string;
  filler: string;
  source: string;
  inheritedFrom: string;
}

export function getFrameSlots(frame: PlaceFrame): FrameSlotRow[] {
  const baseSource = frame.dataSource;
  const rows: FrameSlotRow[] = [
    { slot: 'frameType', filler: frame.frameType, source: 'Hệ khung tri thức', inheritedFrom: '—' },
    { slot: 'parentFrame', filler: frame.parentFrame ?? '—', source: 'Hệ khung tri thức', inheritedFrom: '—' },
    { slot: 'id', filler: frame.id, source: baseSource, inheritedFrom: 'Place' },
    { slot: 'name', filler: frame.name, source: baseSource, inheritedFrom: 'Place' },
    { slot: 'graphNodeId', filler: frame.graphNodeId, source: 'Ánh xạ đồ thị Quy Nhơn', inheritedFrom: 'Place' },
    { slot: 'category / subcategory', filler: `${frame.category} / ${frame.subcategory}`, source: baseSource, inheritedFrom: 'Place' },
    { slot: 'region', filler: frame.region, source: baseSource, inheritedFrom: 'Place' },
    { slot: 'coordinates', filler: `${frame.latitude.toFixed(4)}, ${frame.longitude.toFixed(4)}`, source: 'OpenStreetMap / Tham chiếu', inheritedFrom: 'Place' },
    { slot: 'address', filler: frame.address || 'Chưa có dữ liệu', source: baseSource, inheritedFrom: 'Place' },
    { slot: 'openingHours', filler: frame.openingHours || 'Chưa có dữ liệu', source: baseSource, inheritedFrom: 'Place' },
    { slot: 'priceRange', filler: formatPriceRange(frame.priceMin, frame.priceMax), source: baseSource, inheritedFrom: 'Place' },
    { slot: 'expectedVisitDuration', filler: formatDuration(frame.expectedVisitDurationMinutes * 60), source: baseSource, inheritedFrom: 'Place' },
    {
      slot: 'rating / reviewCount',
      filler:
        frame.rating !== null && frame.reviewCount !== null
          ? `${frame.rating.toFixed(1)} ★ (${frame.reviewCount} lượt)`
          : 'Chưa có dữ liệu',
      source: frame.reviewSource,
      inheritedFrom: 'Place',
    },
    { slot: 'indoorOutdoor', filler: frame.indoorOutdoor === 'indoor' ? 'Trong nhà' : frame.indoorOutdoor === 'outdoor' ? 'Ngoài trời' : 'Kết hợp', source: baseSource, inheritedFrom: 'Place' },
    { slot: 'recommendedTime', filler: frame.recommendedTime || 'Chưa có dữ liệu', source: baseSource, inheritedFrom: frame.frameType },
    {
      slot: 'foodSpecialties',
      filler: frame.foodSpecialties.length > 0 ? frame.foodSpecialties.join(', ') : 'Chưa có dữ liệu',
      source: baseSource,
      inheritedFrom: frame.frameType === 'Restaurant' || frame.frameType === 'Cafe' ? frame.frameType : 'Place',
    },
    { slot: 'suitableFor', filler: frame.suitableFor.join(', ') || 'Chưa có dữ liệu', source: baseSource, inheritedFrom: frame.frameType },
    { slot: 'accessibility', filler: frame.accessibility || 'Chưa có dữ liệu', source: baseSource, inheritedFrom: 'Place' },
    { slot: 'dataStatus', filler: frame.dataStatus === 'demo' ? 'Dữ liệu minh họa (demo)' : frame.dataStatus, source: 'Hệ thống', inheritedFrom: 'Place' },
  ];
  return rows;
}

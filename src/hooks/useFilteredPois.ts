import { useMemo } from 'react';
import { useQMapStore } from '../stores/useQMapStore';
import { TRAVEL_COLLECTIONS } from '../data/collections';
import { normalizeVietnamese } from '../lib/format';
import type { PlaceFrame } from '../types/knowledge';

export function useFilteredPois(): PlaceFrame[] {
  const pois = useQMapStore((s) => s.pois);
  const selectedRegion = useQMapStore((s) => s.selectedRegion);
  const selectedCategory = useQMapStore((s) => s.selectedCategory);
  const selectedSubcategory = useQMapStore((s) => s.selectedSubcategory);
  const searchQuery = useQMapStore((s) => s.searchQuery);
  const activeCollectionId = useQMapStore((s) => s.activeCollectionId);

  return useMemo(() => {
    const qNorm = normalizeVietnamese(searchQuery);
    const activeCol = activeCollectionId
      ? TRAVEL_COLLECTIONS.find((c) => c.id === activeCollectionId)
      : null;

    return pois.filter((poi) => {
      if (selectedRegion !== 'Tất cả Quy Nhơn' && poi.region !== selectedRegion) {
        return false;
      }
      if (activeCol && !activeCol.poiIds.includes(poi.id)) {
        return false;
      }
      if (selectedCategory !== 'all' && poi.category !== selectedCategory) {
        return false;
      }
      if (
        selectedSubcategory &&
        normalizeVietnamese(poi.subcategory) !== normalizeVietnamese(selectedSubcategory)
      ) {
        const tagMatch = poi.tags.some((t) =>
          normalizeVietnamese(t).includes(normalizeVietnamese(selectedSubcategory))
        );
        if (!tagMatch) return false;
      }
      if (qNorm.length > 0) {
        const haystack = normalizeVietnamese(
          [
            poi.name,
            poi.address,
            poi.region,
            poi.subcategory,
            ...poi.foodSpecialties,
            ...poi.tags,
          ].join(' ')
        );
        if (!haystack.includes(qNorm)) return false;
      }
      return true;
    });
  }, [pois, selectedRegion, selectedCategory, selectedSubcategory, searchQuery, activeCollectionId]);
}

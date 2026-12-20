import type { GraphDataset } from '../types/graph';
import type {
  ItineraryResult,
  ParsedIntent,
  PlaceFrame,
  RuleEvaluation,
} from '../types/knowledge';
import { formatDistance, formatVnd, normalizeVietnamese } from '../lib/format';
import { runAStar } from '../algorithms/astar';
import { parseUserIntent } from './intentParser';
import { buildMultiStopItinerary } from './itineraryPlanner';
import { IF_THEN_RULES } from './rules';

export interface WeatherContext {
  isRainy: boolean;
  temperatureC?: number;
  description?: string;
}

export interface InferenceResponse {
  intent: ParsedIntent;
  firedRules: RuleEvaluation[];
  recommendedPois: { poi: PlaceFrame; score: number; reasons: string[] }[];
  itinerary: ItineraryResult | undefined;
  summaryText: string;
  missingDataWarning: string | null;
}

export function runExpertInference(
  query: string,
  pois: PlaceFrame[],
  extendedGraph: GraphDataset,
  startNodeId = 'N1',
  weather?: WeatherContext | null,
  alreadySelectedIds: string[] = []
): InferenceResponse {
  const intent = parseUserIntent(query);
  const ruleLog: RuleEvaluation[] = [];
  const scored: { poi: PlaceFrame; score: number; reasons: string[] }[] = [];

  const distanceCache = new Map<string, number>();
  const getDistFromStart = (nodeId: string): number => {
    if (nodeId === startNodeId) return 0;
    if (!distanceCache.has(nodeId)) {
      const r = runAStar(extendedGraph, startNodeId, nodeId, {
        costMetric: 'distance',
        heuristicMode: 'haversine',
        recordTrace: false,
      });
      distanceCache.set(nodeId, r.found ? r.totalDistanceMeters : Infinity);
    }
    return distanceCache.get(nodeId)!;
  };

  let missingReviewCount = 0;
  let rainAffectedCount = 0;

  for (const poi of pois) {
    let score = 20;
    const reasons: string[] = [];
    let excluded = false;

    const tagsNorm = normalizeVietnamese(
      [poi.name, poi.subcategory, poi.region, ...poi.tags, ...poi.foodSpecialties].join(' ')
    );

    // R10: Duplicate prevention
    if (alreadySelectedIds.includes(poi.id)) {
      excluded = true;
      ruleLog.push({
        ruleId: 'R10',
        ruleName: 'Chống trùng lặp lịch trình',
        type: 'hard',
        conditionText: IF_THEN_RULES[9].conditionText,
        inputValue: poi.name,
        status: 'triggered',
        action: 'exclude',
        targetPoiName: poi.name,
        detail: `${poi.name} đã có trong lịch trình nên được bỏ qua.`,
        scoreDelta: -999,
      });
      continue;
    }

    // R01: Seafood
    if (intent.wantsSeafood) {
      if (tagsNorm.includes('hai san') || poi.subcategory.toLowerCase().includes('hải sản')) {
        score += 30;
        reasons.push('Phù hợp sở thích hải sản (R01)');
        ruleLog.push({
          ruleId: 'R01',
          ruleName: 'Ưu tiên hải sản',
          type: 'soft',
          conditionText: IF_THEN_RULES[0].conditionText,
          inputValue: 'Sở thích: hải sản',
          status: 'triggered',
          action: 'boost',
          targetPoiName: poi.name,
          detail: `Tăng +30 điểm cho ${poi.name} vì phục vụ/gần hải sản.`,
          scoreDelta: 30,
        });
      }
    }

    // Soft local food boost
    if (intent.wantsLocalFood && poi.category === 'food') {
      score += 24;
      reasons.push('Địa điểm ẩm thực/đặc sản bản địa');
    }
    if (intent.wantsCafe && poi.category === 'cafe') {
      score += 26;
      reasons.push('Phù hợp nhu cầu cafe thư giãn');
    }
    if (intent.wantsBeach && (poi.category === 'beach' || poi.category === 'experience')) {
      score += 22;
      reasons.push('Điểm biển đảo / trải nghiệm ven biển');
    }
    if (intent.wantsSunrise && tagsNorm.includes('binh minh')) {
      score += 24;
      reasons.push('Đẹp vào buổi bình minh');
    }

    // R02: Budget hard constraint
    if (intent.budgetVnd !== null) {
      const minCost = poi.priceMin ?? 0;
      if (minCost > intent.budgetVnd) {
        excluded = true;
        ruleLog.push({
          ruleId: 'R02',
          ruleName: 'Ràng buộc ngân sách',
          type: 'hard',
          conditionText: IF_THEN_RULES[1].conditionText,
          inputValue: `Ngân sách: ${formatVnd(intent.budgetVnd)}`,
          status: 'triggered',
          action: 'exclude',
          targetPoiName: poi.name,
          detail: `Loại ${poi.name} vì chi phí tối thiểu (${formatVnd(minCost)}) vượt ngân sách.`,
          scoreDelta: -100,
        });
      } else {
        score += 10;
        reasons.push(`Trong ngân sách (${formatVnd(minCost)}+)`);
        ruleLog.push({
          ruleId: 'R02',
          ruleName: 'Ràng buộc ngân sách',
          type: 'hard',
          conditionText: IF_THEN_RULES[1].conditionText,
          inputValue: `Ngân sách: ${formatVnd(intent.budgetVnd)}`,
          status: 'not_met',
          action: 'keep',
          targetPoiName: poi.name,
          detail: `Giữ ${poi.name}: chi phí tối thiểu ${formatVnd(minCost)} ≤ ngân sách.`,
          scoreDelta: 0,
        });
      }
    }

    // R03: Opening hours check
    if (
      intent.targetHour !== null &&
      poi.openHourNumeric !== null &&
      poi.closeHourNumeric !== null
    ) {
      const isOpen =
        intent.targetHour >= poi.openHourNumeric &&
        intent.targetHour <= poi.closeHourNumeric;
      if (!isOpen) {
        excluded = true;
        ruleLog.push({
          ruleId: 'R03',
          ruleName: 'Giờ mở cửa',
          type: 'hard',
          conditionText: IF_THEN_RULES[2].conditionText,
          inputValue: `Giờ đến: ${intent.targetHour}:00`,
          status: 'triggered',
          action: 'exclude',
          targetPoiName: poi.name,
          detail: `Loại ${poi.name} vì giờ mở cửa là ${poi.openingHours}.`,
          scoreDelta: -80,
        });
      }
    }

    // R04: Sunset preference
    if (intent.wantsSunset && tagsNorm.includes('hoang hon')) {
      score += 28;
      reasons.push('Phù hợp ngắm hoàng hôn (R04)');
      ruleLog.push({
        ruleId: 'R04',
        ruleName: 'Ngắm hoàng hôn',
        type: 'soft',
        conditionText: IF_THEN_RULES[3].conditionText,
        inputValue: 'Sở thích: hoàng hôn',
        status: 'triggered',
        action: 'boost',
        targetPoiName: poi.name,
        detail: `Tăng +28 điểm cho ${poi.name} vì phù hợp ngắm hoàng hôn.`,
        scoreDelta: 28,
      });
    }

    // R05: Low travel distance (real A* distance from startNodeId)
    const distMeters = getDistFromStart(poi.graphNodeId);
    if (intent.wantsLowTravel && Number.isFinite(distMeters)) {
      if (distMeters <= 3500) {
        score += 25;
        reasons.push(`Gần điểm xuất phát (${formatDistance(distMeters)}, R05)`);
        ruleLog.push({
          ruleId: 'R05',
          ruleName: 'Ưu tiên ít di chuyển',
          type: 'soft',
          conditionText: IF_THEN_RULES[4].conditionText,
          inputValue: `A* = ${formatDistance(distMeters)}`,
          status: 'triggered',
          action: 'boost',
          targetPoiName: poi.name,
          detail: `Tăng +25 điểm cho ${poi.name} vì khoảng cách A* chỉ ${formatDistance(distMeters)}.`,
          scoreDelta: 25,
        });
      } else {
        score -= 10;
      }
    }

    // R06: Visit duration constraint
    if (intent.durationHours !== null) {
      const availMinutes = intent.durationHours * 60;
      if (poi.expectedVisitDurationMinutes > availMinutes) {
        excluded = true;
        ruleLog.push({
          ruleId: 'R06',
          ruleName: 'Ràng buộc thời lượng',
          type: 'hard',
          conditionText: IF_THEN_RULES[5].conditionText,
          inputValue: `Thời gian có: ${intent.durationHours} giờ`,
          status: 'triggered',
          action: 'exclude',
          targetPoiName: poi.name,
          detail: `Loại ${poi.name} (cần ${poi.expectedVisitDurationMinutes} phút > ${availMinutes} phút).`,
          scoreDelta: -60,
        });
      }
    }

    // R07: Culture & heritage
    if (
      intent.wantsCulture &&
      (poi.category === 'culture' || poi.category === 'heritage' || tagsNorm.includes('van hoa'))
    ) {
      score += 26;
      reasons.push('Phù hợp sở thích văn hóa – lịch sử (R07)');
      ruleLog.push({
        ruleId: 'R07',
        ruleName: 'Văn hóa và lịch sử',
        type: 'soft',
        conditionText: IF_THEN_RULES[6].conditionText,
        inputValue: 'Sở thích: văn hóa & lịch sử',
        status: 'triggered',
        action: 'boost',
        targetPoiName: poi.name,
        detail: `Tăng +26 điểm cho ${poi.name} vì có yếu tố văn hóa/lịch sử.`,
        scoreDelta: 26,
      });
    }

    // R08: Missing verified review warning
    if (!poi.reviewCount || poi.reviews.length === 0) {
      missingReviewCount++;
    }

    // R09: Weather adaptation
    if (weather?.isRainy && poi.indoorOutdoor === 'outdoor') {
      score -= 20;
      rainAffectedCount++;
      reasons.push('Lưu ý: ngoài trời khi thời tiết mưa (R09)');
    }

    // Slight tie-breaker by rating
    if (poi.rating !== null) {
      score += Math.round((poi.rating - 4) * 10);
    }

    if (!excluded) {
      scored.push({
        poi,
        score,
        reasons: reasons.length > 0 ? reasons : ['Điểm gợi ý phù hợp tại Quy Nhơn'],
      });
    }
  }

  if (rainAffectedCount > 0 && weather?.isRainy) {
    ruleLog.push({
      ruleId: 'R09',
      ruleName: 'Thích ứng thời tiết xấu',
      type: 'soft',
      conditionText: IF_THEN_RULES[8].conditionText,
      inputValue: `Thời tiết: ${weather.description ?? 'Mưa'}`,
      status: 'triggered',
      action: 'warn',
      detail: `Giảm 20 điểm cho ${rainAffectedCount} địa điểm ngoài trời do thời tiết có mưa; ưu tiên điểm có mái che.`,
      scoreDelta: -20,
    });
  }

  if (missingReviewCount > 0) {
    ruleLog.push({
      ruleId: 'R08',
      ruleName: 'Thiếu dữ liệu đánh giá',
      type: 'soft',
      conditionText: IF_THEN_RULES[7].conditionText,
      inputValue: `${missingReviewCount} địa điểm thiếu review chi tiết`,
      status: 'triggered',
      action: 'info',
      detail: 'Một số địa điểm dùng dữ liệu minh họa hoặc chưa đủ nhận xét thật — cần tham khảo thêm Google Maps.',
      scoreDelta: 0,
    });
  }

  // Record non-applicable summary for rules not triggered at all so the table is transparent
  const loggedIds = new Set(ruleLog.map((r) => r.ruleId));
  for (const rDef of IF_THEN_RULES) {
    if (!loggedIds.has(rDef.id)) {
      ruleLog.push({
        ruleId: rDef.id,
        ruleName: rDef.name,
        type: rDef.type,
        conditionText: rDef.conditionText,
        inputValue: 'Không có điều kiện tương ứng trong truy vấn',
        status: 'not_applicable',
        action: 'info',
        detail: 'Chưa kích hoạt ở câu hỏi này.',
        scoreDelta: 0,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.poi.name.localeCompare(b.poi.name, 'vi'));

  // Select stops respecting budget cumulatively if budget is specified
  const targetStopCount = intent.wantsFullItinerary ? 4 : 3;
  const chosen: PlaceFrame[] = [];
  let remainingBudget = intent.budgetVnd ?? Infinity;
  let remainingMinutes = intent.durationHours ? intent.durationHours * 60 : Infinity;

  for (const item of scored) {
    if (chosen.length >= targetStopCount) break;
    const minPrice = item.poi.priceMin ?? 0;
    if (intent.budgetVnd !== null && minPrice > remainingBudget) {
      continue;
    }
    if (intent.durationHours !== null && item.poi.expectedVisitDurationMinutes > remainingMinutes) {
      continue;
    }
    chosen.push(item.poi);
    if (intent.budgetVnd !== null) remainingBudget -= minPrice;
    if (intent.durationHours !== null) remainingMinutes -= item.poi.expectedVisitDurationMinutes;
  }

  const topRecommendations = scored.slice(0, 5);
  const itinerary =
    chosen.length > 0
      ? buildMultiStopItinerary(extendedGraph, startNodeId, chosen)
      : undefined;

  const missingDataWarning =
    chosen.length === 0
      ? 'Không tìm thấy địa điểm thỏa mãn toàn bộ ràng buộc ngân sách / thời gian đã nhập.'
      : 'Dữ liệu giá cả, giờ mở cửa và đánh giá đang chạy ở Demo Mode (minh họa).';

  const summaryParts: string[] = [];
  if (chosen.length > 0) {
    summaryParts.push(
      `Dựa trên hệ luật IF–THEN và khung tri thức địa phương, QMap đề xuất ${chosen.length} điểm phù hợp:`
    );
    if (intent.budgetVnd !== null) {
      summaryParts.push(`Ngân sách mục tiêu: ${formatVnd(intent.budgetVnd)}.`);
    }
    if (intent.durationHours !== null) {
      summaryParts.push(`Thời lượng dự kiến: ${intent.durationHours} giờ.`);
    }
    if (itinerary) {
      summaryParts.push(
        `Tổng quãng đường di chuyển (A* từng chặng): ${formatDistance(
          itinerary.totalDistanceMeters
        )}.`
      );
    }
  } else {
    summaryParts.push(
      'Chưa tìm được địa điểm nào khớp toàn bộ ràng buộc cứng (ngân sách / giờ mở cửa). Hãy thử tăng ngân sách hoặc đổi khung giờ.'
    );
  }

  return {
    intent,
    firedRules: ruleLog,
    recommendedPois: topRecommendations,
    itinerary,
    summaryText: summaryParts.join(' '),
    missingDataWarning,
  };
}

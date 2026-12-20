import { normalizeVietnamese } from '../lib/format';
import type { ParsedIntent } from '../types/knowledge';

function parseBudget(textNorm: string): number | null {
  // Match patterns like "300.000", "300000", "500k", "1.2 trieu", "1,5 trieu", "300 nghin", "300 ngan"
  const trieuMatch = textNorm.match(/(\d+(?:[.,]\d+)?)\s*(?:trieu|tr)\b/);
  if (trieuMatch) {
    const val = parseFloat(trieuMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) return Math.round(val * 1_000_000);
  }
  const kMatch = textNorm.match(/(\d+(?:[.,]\d+)?)\s*(?:k|nghin|ngan)\b/);
  if (kMatch) {
    const val = parseFloat(kMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) return Math.round(val * 1_000);
  }
  const vndMatch = textNorm.match(/(\d{1,3}(?:[.,]\d{3})+|\d{5,7})\s*(?:dong|vnd|d)?\b/);
  if (vndMatch) {
    const digits = vndMatch[1].replace(/[.,]/g, '');
    const val = parseInt(digits, 10);
    if (Number.isFinite(val) && val >= 20_000) return val;
  }
  return null;
}

function parseDurationHours(textNorm: string): number | null {
  if (/1\s*ngay|mot\s*ngay|ca\s*ngay/.test(textNorm)) return 8;
  if (/nua\s*ngay|buoi\s*(?:sang|chieu|toi)/.test(textNorm)) return 4;
  const hourMatch = textNorm.match(/(\d+(?:[.,]\d+)?)\s*(?:gio|tieng|h)\b/);
  if (hourMatch) {
    const val = parseFloat(hourMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0 && val <= 24) return val;
  }
  return null;
}

function parseTargetHour(textNorm: string): number | null {
  const timeMatch = textNorm.match(/(?:luc|khoang|vao)\s*(\d{1,2})\s*(?:h|gio)/);
  if (timeMatch) {
    const h = parseInt(timeMatch[1], 10);
    if (h >= 0 && h <= 23) return h;
  }
  if (/hoang hon|chieu toi/.test(textNorm)) return 17;
  if (/binh minh|sang som/.test(textNorm)) return 6;
  if (/buoi sang/.test(textNorm)) return 8;
  if (/buoi trua/.test(textNorm)) return 12;
  if (/buoi toi|dem/.test(textNorm)) return 19;
  return null;
}

export function parseUserIntent(query: string): ParsedIntent {
  const norm = normalizeVietnamese(query);
  const budgetVnd = parseBudget(norm);
  const durationHours = parseDurationHours(norm);
  const targetHour = parseTargetHour(norm);

  const wantsSeafood = /hai san|oc|nhum|muc|tom hum|so diep/.test(norm);
  const wantsLocalFood =
    /an gi|an uong|dac san|food|bun ca|banh xeo|banh hoi|banh it|ngo van so|quan ngon/.test(
      norm
    );
  const wantsSunset = /hoang hon|chieu|sunset/.test(norm);
  const wantsSunrise = /binh minh|sang som|sunrise/.test(norm);
  const wantsCulture = /van hoa|lich su|thap doi|cham pa|di tich|han mac tu/.test(norm);
  const wantsCafe = /cafe|ca phe|coffee|chill|uong gi/.test(norm);
  const wantsBeach = /bien|dao|bai tam|ky co|hon kho|eo gio|lan bien|sup/.test(norm);
  const wantsLowTravel = /it di chuyen|gan trung tam|di gan|khong xa|tiet kiem thoi gian/.test(
    norm
  );
  const wantsNearMe = /gan vi tri|gan day|gan toi|xung quanh/.test(norm);
  const wantsFullItinerary = /lich trinh|ke hoach|1 ngay|mot ngay|kham pha|hanh trinh/.test(
    norm
  );

  const keywords: string[] = [];
  if (wantsSeafood) keywords.push('hải sản');
  if (wantsLocalFood) keywords.push('đặc sản');
  if (wantsSunset) keywords.push('hoàng hôn');
  if (wantsSunrise) keywords.push('bình minh');
  if (wantsCulture) keywords.push('văn hóa');
  if (wantsCafe) keywords.push('cafe');
  if (wantsBeach) keywords.push('biển đảo');
  if (wantsLowTravel) keywords.push('ít di chuyển');
  if (wantsNearMe) keywords.push('gần vị trí');

  return {
    rawQuery: query.trim(),
    budgetVnd,
    durationHours,
    wantsSeafood,
    wantsLocalFood,
    wantsSunset,
    wantsSunrise,
    wantsCulture,
    wantsCafe,
    wantsBeach,
    wantsLowTravel,
    wantsNearMe,
    wantsFullItinerary,
    targetHour,
    keywords,
  };
}

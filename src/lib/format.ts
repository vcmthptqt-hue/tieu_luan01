import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters)) return '∞';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatKm(meters: number): string {
  if (!Number.isFinite(meters)) return '∞';
  return `${(meters / 1000).toFixed(1)}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '∞';
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} phút`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
}

export function formatCost(value: number, metric: 'distance' | 'duration'): string {
  if (!Number.isFinite(value)) return '∞';
  if (metric === 'distance') {
    return `${(value / 1000).toFixed(1)} km`;
  }
  return `${(value / 60).toFixed(1)} phút`;
}

export function formatCostNumber(value: number, metric: 'distance' | 'duration'): string {
  if (!Number.isFinite(value)) return '∞';
  if (metric === 'distance') {
    return (value / 1000).toFixed(1);
  }
  return (value / 60).toFixed(1);
}

export function formatVnd(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return 'Miễn phí / Chưa rõ';
  if (amount === 0) return 'Miễn phí';
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

export function formatPriceRange(min: number | null, max: number | null): string {
  if (min === null && max === null) return 'Chưa có dữ liệu';
  if ((min === 0 || min === null) && max === 0) return 'Miễn phí';
  if (min === 0 && max !== null && max > 0) return `0 – ${formatVnd(max)}`;
  if (min !== null && max !== null) {
    if (min === max) return formatVnd(min);
    return `${formatVnd(min)} – ${formatVnd(max)}`;
  }
  return formatVnd(min ?? max);
}

export function approxEqual(a: number, b: number, eps = 1e-6): boolean {
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= eps;
}

export interface WeatherData {
  temperatureC: number;
  windSpeedKmh: number;
  weatherCode: number;
  description: string;
  isRainy: boolean;
  source: 'open-meteo' | 'unavailable';
  fetchedAt: string;
}

const WMO_LABELS: Record<number, { label: string; rainy: boolean }> = {
  0: { label: 'Trời quang', rainy: false },
  1: { label: 'Ít mây', rainy: false },
  2: { label: 'Có mây', rainy: false },
  3: { label: 'Nhiều mây', rainy: false },
  45: { label: 'Sương mù', rainy: false },
  48: { label: 'Sương mù', rainy: false },
  51: { label: 'Mưa phùn nhẹ', rainy: true },
  53: { label: 'Mưa phùn', rainy: true },
  61: { label: 'Mưa nhẹ', rainy: true },
  63: { label: 'Mưa vừa', rainy: true },
  65: { label: 'Mưa to', rainy: true },
  80: { label: 'Mưa rào', rainy: true },
  81: { label: 'Mưa rào vừa', rainy: true },
  95: { label: 'Giông bão', rainy: true },
};

export async function fetchQuyNhonWeather(
  lat = 13.782,
  lon = 109.219,
  timeoutMs = 5000
): Promise<WeatherData | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=Asia%2FBangkok`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number; wind_speed_10m?: number };
    };
    const curr = data.current;
    if (!curr || typeof curr.temperature_2m !== 'number') return null;
    const code = curr.weather_code ?? 0;
    const mapped = WMO_LABELS[code] ?? { label: 'Biến động', rainy: code >= 51 };
    return {
      temperatureC: Math.round(curr.temperature_2m),
      windSpeedKmh: Math.round(curr.wind_speed_10m ?? 0),
      weatherCode: code,
      description: mapped.label,
      isRainy: mapped.rainy,
      source: 'open-meteo',
      fetchedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface TileProviderConfig {
  id: 'osm' | 'graph-only';
  name: string;
  url: string;
  attribution: string;
  maxZoom: number;
}

export const TILE_PROVIDERS: TileProviderConfig[] = [
  {
    id: 'osm',
    name: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    maxZoom: 18,
  },
  {
    id: 'graph-only',
    name: 'Chỉ đồ thị (Offline)',
    url: '',
    attribution: 'Chế độ đồ thị cục bộ QMap (không cần Internet)',
    maxZoom: 18,
  },
];

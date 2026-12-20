import type { PlaceFrame } from '../../types/knowledge';

const THEME_PALETTES: Record<
  PlaceFrame['coverTheme'],
  { bg1: string; bg2: string; accent: string; horizon: string; label: string }
> = {
  'eo-gio': { bg1: '#0B4F6C', bg2: '#0E9AA7', accent: '#38BDF8', horizon: '#E0F2FE', label: 'Eo Gió · Nhơn Lý' },
  'ky-co': { bg1: '#0369A1', bg2: '#06B6D4', accent: '#FDE68A', horizon: '#ECFEFF', label: 'Kỳ Co · Biển Ngọc' },
  'hon-kho': { bg1: '#0C4A6E', bg2: '#14B8A6', accent: '#5EEAD4', horizon: '#F0FDFA', label: 'Hòn Khô · San Hô' },
  'ghenh-rang': { bg1: '#0B4F6C', bg2: '#0F766E', accent: '#99F6E4', horizon: '#CCFBF1', label: 'Ghềnh Ráng Tiên Sa' },
  'thap-doi': { bg1: '#7C2D12', bg2: '#B45309', accent: '#FCD34D', horizon: '#FEF3C7', label: 'Tháp Đôi Chăm Pa' },
  'pho-am-thuc': { bg1: '#9A3412', bg2: '#EA580C', accent: '#FDBA74', horizon: '#FFEDD5', label: 'Ẩm thực Quy Nhơn' },
  'hai-san': { bg1: '#0B4F6C', bg2: '#EA580C', accent: '#FDE68A', horizon: '#FFF7ED', label: 'Hải sản Xuân Diệu' },
  cafe: { bg1: '#451A03', bg2: '#92400E', accent: '#FCD34D', horizon: '#FEF3C7', label: 'Cafe ven biển' },
  'quang-truong': { bg1: '#0B4F6C', bg2: '#0284C7', accent: '#BAE6FD', horizon: '#F0F9FF', label: 'Trung tâm Quy Nhơn' },
  'lang-chai': { bg1: '#115E59', bg2: '#0284C7', accent: '#A5F3FC', horizon: '#ECFEFF', label: 'Làng chài ven biển' },
  'doi-cat': { bg1: '#92400E', bg2: '#D97706', accent: '#FDE68A', horizon: '#FFFBEB', label: 'Đồi cát Phương Mai' },
  'cau-thi-nai': { bg1: '#1E3A5F', bg2: '#D97706', accent: '#FDBA74', horizon: '#FEF3C7', label: 'Hoàng hôn Thị Nại' },
};

interface PlaceCoverArtProps {
  theme: PlaceFrame['coverTheme'];
  title?: string;
  className?: string;
}

export function PlaceCoverArt({ theme, title, className = 'w-full h-36' }: PlaceCoverArtProps) {
  const p = THEME_PALETTES[theme] ?? THEME_PALETTES['eo-gio'];
  const isArchitecture = theme === 'thap-doi';
  const isFood = theme === 'pho-am-thuc' || theme === 'hai-san';
  const isBridge = theme === 'cau-thi-nai';
  const isDunes = theme === 'doi-cat';

  return (
    <div className={`relative overflow-hidden select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 400 200"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id={`grad-${theme}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.bg1} />
            <stop offset="100%" stopColor={p.bg2} />
          </linearGradient>
        </defs>
        <rect width="400" height="200" fill={`url(#grad-${theme})`} />
        <circle cx="315" cy="58" r="34" fill={p.horizon} opacity="0.22" />
        <circle cx="315" cy="58" r="18" fill={p.horizon} opacity="0.45" />

        {isArchitecture ? (
          <g fill="rgba(255,255,255,0.22)">
            <path d="M145 200 V95 L165 65 L185 95 V200 Z" />
            <path d="M198 200 V82 L222 48 L246 82 V200 Z" />
            <path d="M0 168 Q120 148 240 165 T400 160 V200 H0 Z" fill="rgba(0,0,0,0.22)" />
          </g>
        ) : isBridge ? (
          <g>
            <path d="M0 132 H400" stroke="rgba(255,255,255,0.55)" strokeWidth="4" />
            <path d="M60 132 V200 M140 132 V200 M220 132 V200 M300 132 V200" stroke="rgba(255,255,255,0.3)" strokeWidth="5" />
            <path d="M0 156 Q100 142 200 156 T400 156 V200 H0 Z" fill="rgba(255,255,255,0.12)" />
          </g>
        ) : isDunes ? (
          <g>
            <path d="M0 140 Q120 90 250 135 T400 115 V200 H0 Z" fill="rgba(255,255,255,0.18)" />
            <path d="M0 168 Q140 120 270 160 T400 145 V200 H0 Z" fill="rgba(0,0,0,0.18)" />
          </g>
        ) : isFood ? (
          <g>
            <circle cx="290" cy="128" r="56" fill="rgba(255,255,255,0.14)" />
            <circle cx="290" cy="128" r="38" fill="rgba(255,255,255,0.18)" />
            <path d="M0 160 Q140 140 280 162 T400 152 V200 H0 Z" fill="rgba(0,0,0,0.22)" />
          </g>
        ) : (
          <g>
            <path d="M0 125 Q95 72 195 118 T400 96 V200 H0 Z" fill="rgba(0,0,0,0.16)" />
            <path d="M0 148 Q110 132 220 150 T400 140 V200 H0 Z" fill={p.accent} opacity="0.28" />
            <path d="M0 168 Q90 156 180 168 T360 166 T400 168 V200 H0 Z" fill="rgba(255,255,255,0.22)" />
          </g>
        )}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
      <div className="absolute bottom-2.5 left-3 right-3 text-white">
        <div className="text-[11px] font-medium text-white/80">{p.label}</div>
        {title && <div className="text-sm font-semibold truncate">{title}</div>}
      </div>
    </div>
  );
}

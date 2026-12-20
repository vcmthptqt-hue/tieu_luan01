interface QMapLogoProps {
  compact?: boolean;
  showSubtitle?: boolean;
}

export function QMapLogo({ compact = false, showSubtitle = true }: QMapLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill="#0B4F6C" />
        <path
          d="M12 45C18 39 25 49 32 43C39 37 46 47 52 41"
          stroke="#0E9AA7"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M18 28L32 16L45 27"
          stroke="#E0F2FE"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="3 3"
          opacity="0.72"
        />
        <circle cx="32" cy="27" r="14" stroke="#FFFFFF" strokeWidth="5.5" />
        <path d="M39 34L47 42" stroke="#0E9AA7" strokeWidth="5.5" strokeLinecap="round" />
        <circle cx="32" cy="27" r="5" fill="#0E9AA7" />
        <circle cx="18" cy="28" r="3" fill="#38BDF8" />
        <circle cx="45" cy="27" r="3" fill="#16A34A" />
      </svg>
      <div className="min-w-0 leading-none">
        <div
          className={
            compact
              ? 'text-xl font-extrabold tracking-tight'
              : 'text-[24px] font-extrabold tracking-tight'
          }
        >
          <span style={{ color: '#0E9AA7' }}>Q</span>
          <span style={{ color: '#0B4F6C' }}>Map</span>
        </div>
        {showSubtitle && !compact && (
          <div className="mt-1 text-[11px] font-medium text-slate-500 whitespace-nowrap">
            Quy Nhơn AI Map
          </div>
        )}
      </div>
    </div>
  );
}

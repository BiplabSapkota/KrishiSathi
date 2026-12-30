import React from 'react';

export const WeatherIllustration: React.FC<{ code?: number; size?: number; className?: string }> = ({
  code = 0,
  size = 76,
  className = '',
}) => {
  const isStorm = code >= 95;
  const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
  const isFog = code === 45 || code === 48;
  const isCloudy = code === 3;
  const isPartly = code === 1 || code === 2;

  if (isStorm) {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className={className}>
        <path
          d="M22 46h36a11 11 0 0 0 1-22 15 15 0 0 0-29-4A12 12 0 0 0 22 46Z"
          fill="#64748b"
        />
        <path d="M41 44l-8 14h8l-4 14 14-18h-8l5-10Z" fill="#f59e0b" />
        <line x1="25" y1="53" x2="21" y2="63" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        <line x1="56" y1="53" x2="52" y2="63" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (isRain) {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className={className}>
        <path
          d="M20 45h38a11 11 0 0 0 1-22 15 15 0 0 0-29-4A12 12 0 0 0 20 45Z"
          fill="#7ea3bd"
        />
        <line x1="26" y1="52" x2="22" y2="65" stroke="#2563eb" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="40" y1="52" x2="36" y2="68" stroke="#2563eb" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="54" y1="52" x2="50" y2="65" stroke="#2563eb" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (isFog || isCloudy) {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className={className}>
        <path
          d="M21 50h38a11 11 0 0 0 1-22 15 15 0 0 0-29-4A12 12 0 0 0 21 50Z"
          fill="#94a8b8"
        />
        {isFog && (
          <>
            <line x1="18" y1="58" x2="62" y2="58" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="24" y1="66" x2="56" y2="66" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}
      </svg>
    );
  }

  if (isPartly) {
    return (
      <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className={className}>
        <circle cx="51" cy="27" r="14" fill="#f59e0b" />
        <path
          d="M19 55h35a10 10 0 0 0 1-20 14 14 0 0 0-27-3A11 11 0 0 0 19 55Z"
          fill="#dbeafe"
          stroke="#93b4cc"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className={className}>
      <g stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round">
        <line x1="40" y1="10" x2="40" y2="17" />
        <line x1="40" y1="63" x2="40" y2="70" />
        <line x1="10" y1="40" x2="17" y2="40" />
        <line x1="63" y1="40" x2="70" y2="40" />
        <line x1="19" y1="19" x2="24" y2="24" />
        <line x1="56" y1="56" x2="61" y2="61" />
        <line x1="61" y1="19" x2="56" y2="24" />
        <line x1="24" y1="56" x2="19" y2="61" />
      </g>
      <circle cx="40" cy="40" r="16" fill="#fbbf24" />
      <circle cx="40" cy="40" r="11" fill="#fde68a" />
    </svg>
  );
};

export const HumidityRing: React.FC<{ value: number; label: string; size?: number }> = ({
  value,
  label,
  size = 92,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const r = 36;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - clamped / 100);
  const strokeColor = clamped >= 80 ? '#b45309' : clamped >= 40 ? '#1e6091' : '#d97706';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 92 92" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="46" cy="46" r={r} fill="none" stroke="#e5ebf0" strokeWidth="9" />
          <circle
            cx="46"
            cy="46"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold font-mono tabular-nums text-[#1d2820]">
            {clamped}%
          </span>
        </div>
      </div>
      <span className="text-xs font-medium text-[#4f5e53] mt-1">{label}</span>
    </div>
  );
};

export const VoiceWaveBars: React.FC<{ active: boolean; color?: string }> = ({
  active,
  color = '#6ee7b7',
}) => {
  const heights = [18, 32, 24, 38, 22, 30, 16];
  return (
    <div className="flex items-center justify-center gap-1.5 h-10" aria-hidden="true">
      {heights.map((h, idx) => (
        <span
          key={idx}
          className={`w-1.5 rounded-full transition-opacity duration-200 ${
            active ? 'sk-wave-bar opacity-100' : 'opacity-30'
          }`}
          style={{
            height: `${h}px`,
            backgroundColor: color,
            animationDelay: `${idx * 110}ms`,
          }}
        />
      ))}
    </div>
  );
};

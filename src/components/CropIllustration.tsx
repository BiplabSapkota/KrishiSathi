import React from 'react';

export const CropIllustration: React.FC<{ cropType: string; size?: number; className?: string }> = ({
  cropType,
  size = 56,
  className = '',
}) => {
  switch (cropType) {
    case 'tomato':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#fdf1ef" />
          <path d="M32 18c-3-6-9-6-10-2 4 0 8 2 10 5 2-3 6-5 10-5-1-4-7-4-10 2Z" fill="#2d7a42" />
          <circle cx="32" cy="36" r="16" fill="#d64531" />
          <ellipse cx="26" cy="30" rx="4" ry="6" transform="rotate(-20 26 30)" fill="#ea7a68" opacity="0.55" />
          <path d="M32 18l-4 7 4-3 4 3-4-7Z" fill="#1e5e30" />
        </svg>
      );
    case 'rice':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#f1f6e9" />
          <path d="M26 50C26 36 22 24 16 14" stroke="#4f852b" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M34 50C34 34 39 22 47 13" stroke="#6b9e34" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <ellipse cx="19" cy="20" rx="3.2" ry="5.5" transform="rotate(-35 19 20)" fill="#d6a72c" />
          <ellipse cx="23" cy="28" rx="3.2" ry="5.5" transform="rotate(-30 23 28)" fill="#e2b944" />
          <ellipse cx="44" cy="19" rx="3.2" ry="5.5" transform="rotate(35 44 19)" fill="#d6a72c" />
          <ellipse cx="39" cy="27" rx="3.2" ry="5.5" transform="rotate(30 39 27)" fill="#e2b944" />
        </svg>
      );
    case 'potato':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#f8f1e4" />
          <ellipse cx="32" cy="36" rx="17" ry="13" transform="rotate(-12 32 36)" fill="#c28e50" />
          <ellipse cx="28" cy="32" rx="8" ry="4" transform="rotate(-12 28 32)" fill="#dfb074" opacity="0.55" />
          <circle cx="24" cy="38" r="1.8" fill="#8b5e2a" />
          <circle cx="38" cy="34" r="1.8" fill="#8b5e2a" />
          <circle cx="34" cy="42" r="1.5" fill="#8b5e2a" />
        </svg>
      );
    case 'maize':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#fdf6df" />
          <ellipse cx="32" cy="30" rx="9" ry="17" fill="#e5b22a" />
          <path d="M23 30c-6 4-7 16-1 22 4-6 6-14 6-22h-5Z" fill="#3a813d" />
          <path d="M41 30c6 4 7 16 1 22-4-6-6-14-6-22h5Z" fill="#2e6d32" />
          <line x1="27" y1="22" x2="37" y2="22" stroke="#c98e12" strokeWidth="1.5" />
          <line x1="26" y1="28" x2="38" y2="28" stroke="#c98e12" strokeWidth="1.5" />
          <line x1="26" y1="34" x2="38" y2="34" stroke="#c98e12" strokeWidth="1.5" />
        </svg>
      );
    case 'cauliflower':
    case 'cabbage':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#edf6ef" />
          <path d="M16 40c-2-10 8-18 16-12 8-6 18 2 16 12-4 12-28 12-32 0Z" fill="#3a8a52" />
          <circle cx="32" cy="30" r="10" fill={cropType === 'cauliflower' ? '#f7f8f0' : '#73b868'} />
          <circle cx="25" cy="34" r="6" fill={cropType === 'cauliflower' ? '#eff2e6' : '#5ea354'} />
          <circle cx="39" cy="34" r="6" fill={cropType === 'cauliflower' ? '#eff2e6' : '#5ea354'} />
        </svg>
      );
    case 'wheat':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#f8f2e2" />
          <line x1="32" y1="50" x2="32" y2="14" stroke="#b68621" strokeWidth="2.8" strokeLinecap="round" />
          {[20, 27, 34, 41].map((y) => (
            <React.Fragment key={y}>
              <ellipse cx="26" cy={y} rx="3.2" ry="5.5" transform={`rotate(-32 26 ${y})`} fill="#dfb143" />
              <ellipse cx="38" cy={y} rx="3.2" ry="5.5" transform={`rotate(32 38 ${y})`} fill="#d3a02d" />
            </React.Fragment>
          ))}
        </svg>
      );
    case 'onion':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#f6eef5" />
          <path d="M32 14c-2 6-14 14-14 25a14 14 0 0 0 28 0c0-11-12-19-14-25Z" fill="#9c488e" />
          <path d="M32 16c-1 7-7 15-7 23a7 11 0 0 0 14 0c0-8-6-16-7-23Z" fill="#bb68ad" opacity="0.45" />
        </svg>
      );
    case 'chili':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#fdf1eb" />
          <path d="M32 18c-3-4-8-5-9-1" stroke="#2d7a42" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M29 20c-8 10-8 24 6 29 9-8 11-22 2-29h-8Z" fill="#d33b1f" />
          <ellipse cx="29" cy="31" rx="3" ry="6" fill="#ef8069" opacity="0.5" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect width="64" height="64" rx="16" fill="#ebf4ee" />
          <path d="M32 48V24" stroke="#1b6b44" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M32 32c-10 0-16-6-16-14 10 0 16 6 16 14Z" fill="#2c8c58" />
          <path d="M32 28c10 0 16-6 16-14-10 0-16 6-16 14Z" fill="#1b6b44" />
        </svg>
      );
  }
};

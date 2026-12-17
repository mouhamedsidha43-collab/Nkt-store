import {useId} from 'react';

interface CompanyLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyLogo({size = 'sm'}: CompanyLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `mrLogoBg_${uid}`;
  const goldGradId = `mrLogoGold_${uid}`;
  const glossGradId = `mrLogoGloss_${uid}`;

  const sizeClass =
    size === 'lg'
      ? 'h-16 w-16 rounded-2xl sm:h-18 sm:w-18'
      : size === 'md'
        ? 'h-11 w-11 rounded-xl'
        : 'h-9 w-9 rounded-xl';

  return (
    <svg
      viewBox="0 0 80 80"
      role="img"
      aria-label="شعار شركة موريتانيا للتطبيقات"
      className={`${sizeClass} shrink-0 shadow-[0_10px_22px_-8px_rgba(0,98,51,0.45)]`}
    >
      <defs>
        <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#004A26" />
          <stop offset="55%" stopColor="#006233" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FFC400" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={glossGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer Rounded App-Icon Badge */}
      <rect width="80" height="80" rx="20" fill={`url(#${bgGradId})`} />

      {/* Crisp Crimson & Gold Mauritanian Top Ribbon Accent */}
      <path
        d="M12 0 H68 C74.6 0 80 5.4 80 12 V13 H0 V12 C0 5.4 5.4 0 12 0 Z"
        fill="#D01C1F"
      />
      <rect y="12.5" width="80" height="2.2" fill="#FFC400" />

      {/* Subtle Top Gloss */}
      <rect
        x="2"
        y="15"
        width="76"
        height="26"
        rx="14"
        fill={`url(#${glossGradId})`}
      />

      {/* Sleek Smartphone / Storefront Frame */}
      <rect
        x="21"
        y="18"
        width="38"
        height="52"
        rx="8.5"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      <rect
        x="24.2"
        y="22.5"
        width="31.6"
        height="41"
        rx="5.5"
        fill="#062819"
      />

      {/* Mauritanian Golden Crescent & Star Inside Screen Header */}
      <path
        d="M40 25.5 L41.2 28.9 L44.8 28.9 L41.9 31 L43 34.4 L40 32.3 L37 34.4 L38.1 31 L35.2 28.9 L38.8 28.9 Z"
        fill={`url(#${goldGradId})`}
      />
      <path
        d="M30 33.8 A10.5 10.5 0 0 0 50 33.8 A11.5 7 0 0 1 30 33.8 Z"
        fill={`url(#${goldGradId})`}
      />

      {/* 2x2 App Store Grid Tiles Inside Smartphone Screen */}
      <rect x="28" y="42" width="10.5" height="9" rx="2.6" fill="#10B981" />
      <rect x="41.5" y="42" width="10.5" height="9" rx="2.6" fill={`url(#${goldGradId})`} />
      <rect x="28" y="53" width="10.5" height="7.5" rx="2.4" fill="#3B82F6" />
      <rect x="41.5" y="53" width="10.5" height="7.5" rx="2.4" fill="#EF4444" />

      {/* Home Indicator Bar */}
      <rect x="34.5" y="65.8" width="11" height="2" rx="1" fill="#006233" fillOpacity="0.45" />
    </svg>
  );
}

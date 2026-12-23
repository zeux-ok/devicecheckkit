interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 28, className = '' }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="dck-logo-stroke" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="dck-logo-wave" x1="16" y1="24" x2="32" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#0B1220" />
      <rect x="2" y="2" width="44" height="44" rx="12" stroke="url(#dck-logo-stroke)" strokeWidth="2" strokeOpacity="0.8" />
      <rect x="13" y="8" width="22" height="32" rx="4.5" stroke="#E2E8F0" strokeWidth="2.2" />
      <line x1="21" y1="12" x2="27" y2="12" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M17.5 24H19.8L21.8 18.2L24.5 29.8L26.8 21.8L28.4 24H30.5"
        stroke="url(#dck-logo-wave)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="36" r="1.4" fill="#10B981" />
    </svg>
  );
}

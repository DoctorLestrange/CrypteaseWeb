import { useId } from 'react';

interface ShieldLogoProps {
  theme: 'dark' | 'light';
  size?: number;
  className?: string;
}

export function ShieldLogo({ theme, size = 28, className = '' }: ShieldLogoProps) {
  const gradId = useId();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 131.2 131.2"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
    >
      <defs>
        {theme === 'dark' ? (
          <linearGradient id={gradId} x1="1.6" y1="65.6" x2="129.6" y2="65.6" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#002d46" />
            <stop offset=".21" stopColor="#00416a" />
            <stop offset=".39" stopColor="#004f83" />
            <stop offset=".5" stopColor="#00558c" />
            <stop offset=".7" stopColor="#08528c" />
            <stop offset="1" stopColor="#204d8c" />
          </linearGradient>
        ) : (
          <linearGradient id={gradId} x1="65.6" y1="1.6" x2="65.6" y2="129.6" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#0a84ff" />
            <stop offset="1" stopColor="#3056d3" />
          </linearGradient>
        )}
      </defs>
      <rect
        x="1.6"
        y="1.6"
        width="128"
        height="128"
        rx="20"
        ry="20"
        fill={`url(#${gradId})`}
        stroke="#ffffff"
        strokeOpacity="0.18"
        strokeWidth="3.2"
      />
      <path
        d="M65.6,13.22l42.61,15.98c0,46.16-15.98,72.8-42.61,88.78-26.63-15.98-42.61-42.61-42.61-88.78l42.61-15.98Z"
        fill="#ffffff"
        fillOpacity="0.12"
        stroke="#ffffff"
        strokeOpacity="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="5.76"
      />
      <rect x="45.71" y="57.43" width="39.77" height="31.49" rx="3.2" ry="3.2" fill="#ffffff" />
      <path
        d="M53.67,57.43v-10.74c0-11.93,23.86-11.93,23.86,0v10.74"
        fill="none"
        stroke="#ffffff"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="5.76"
      />
    </svg>
  );
}

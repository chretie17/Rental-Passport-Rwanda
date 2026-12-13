import { useId } from 'react';

// Decorative band after imigongo, the geometric cow-dung relief art of eastern Rwanda:
// nested chevrons and diamonds in black, white and red earth.
export default function Imigongo({ className = 'h-3 w-full', variant = 'chevron', dark }) {
  const id = `img-${useId().replace(/:/g, '')}`;
  const ink = dark ? '#f6f2ea' : '#1f1b17';
  const clay = '#a84c28';
  const bg = dark ? '#1f1b17' : '#f6f2ea';
  if (variant === 'diamond') {
    return (
      <svg className={className} aria-hidden="true" preserveAspectRatio="none">
        <defs>
          <pattern id={id} width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="32" height="32" fill={bg} />
            <path d="M16 1 31 16 16 31 1 16Z" fill="none" stroke={ink} strokeWidth="2.2" />
            <path d="M16 7 25 16 16 25 7 16Z" fill="none" stroke={clay} strokeWidth="2.2" />
            <path d="M16 12.5 19.5 16 16 19.5 12.5 16Z" fill={ink} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    );
  }
  return (
    <svg className={className} aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={id} width="16" height="12" patternUnits="userSpaceOnUse">
          <rect width="16" height="12" fill={bg} />
          <path d="M0 10 8 2 16 10" fill="none" stroke={ink} strokeWidth="2.4" />
          <path d="M4 12 8 8 12 12Z" fill={clay} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

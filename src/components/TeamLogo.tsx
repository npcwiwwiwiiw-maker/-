import type { TeamSpec } from '../data/types';

interface TeamLogoProps {
  motif: TeamSpec['logoMotif'];
  color: string;
  accent?: string;
  size?: number;
}

export function TeamLogo({ motif, color, accent = '#DCE4F0', size = 28 }: TeamLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <polygon
        points="16,2 28,8 28,22 16,30 4,22 4,8"
        fill="#080f24"
        stroke={color}
        strokeWidth="1.8"
      />
      {motif === 'crown' && (
        <path
          d="M8 21L9.5 11L13.5 15L16 9.5L18.5 15L22.5 11L24 21H8Z"
          fill={color}
          stroke={accent}
          strokeWidth="1"
        />
      )}
      {motif === 'prism' && (
        <g stroke={color} strokeWidth="1.6" fill={color} fillOpacity="0.3">
          <polygon points="16,7 24,16 16,25 8,16" />
          <line x1="16" y1="7" x2="16" y2="25" stroke={accent} />
        </g>
      )}
      {motif === 'horse' && (
        <path
          d="M11 22V14L15 9L20 10L22 14L19 16L17 22H11Z"
          fill={color}
          stroke={accent}
          strokeWidth="1"
        />
      )}
      {motif === 'wing' && (
        <path
          d="M7 18L16 10L25 14L19 16L23 20L15 19L10 23L12 18H7Z"
          fill={color}
        />
      )}
      {motif === 'crosshair' && (
        <g stroke={color} strokeWidth="1.8">
          <circle cx="16" cy="16" r="6" />
          <line x1="16" y1="7" x2="16" y2="25" />
          <line x1="7" y1="16" x2="25" y2="16" />
        </g>
      )}
      {motif === 'crest' && (
        <path
          d="M10 10H22V17L16 23L10 17V10Z"
          fill={color}
          fillOpacity="0.85"
          stroke={accent}
          strokeWidth="1.2"
        />
      )}
      {motif === 'bolt' && (
        <polygon points="18,7 10,17 15.5,17 14,25 22,14.5 16.5,14.5" fill={color} />
      )}
      {motif === 'laurel' && (
        <g stroke={color} strokeWidth="2" strokeLinecap="round">
          <path d="M12 22C8 19 8 13 12 9" />
          <path d="M20 22C24 19 24 13 20 9" />
          <circle cx="16" cy="16" r="2.2" fill={accent} stroke="none" />
        </g>
      )}
    </svg>
  );
}

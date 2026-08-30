import { type FC } from 'react'

/**
 * Refined wood-table background. Three layers stacked bottom-to-top:
 *   1. Wood grain pattern (low-contrast horizontal lines + plank seams)
 *   2. Soft warm top-down light (radial gradient)
 *   3. A few wood knots for organic detail
 *   4. Subtle paper-noise filter overlay for tactile texture
 *
 * The goal is "felt, not seen" — every layer is at very low opacity
 * so the wood reads as warmth and material, not as a wallpaper.
 */
export const HubScene: FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 1600 900"
    className={className}
    preserveAspectRatio="xMidYMid slice"
    aria-hidden
  >
    <defs>
      {/* Wood grain — gentle horizontal waves + plank seams */}
      <pattern id="wood-grain" patternUnits="userSpaceOnUse" width="320" height="100">
        <rect width="320" height="100" fill="#c89968" />
        <path
          d="M 0 22 Q 80 19 160 22 T 320 22"
          stroke="#8b5a2b"
          strokeWidth="0.6"
          fill="none"
          opacity="0.18"
        />
        <path
          d="M 0 48 Q 90 45 180 48 T 320 48"
          stroke="#6b3a1b"
          strokeWidth="0.5"
          fill="none"
          opacity="0.14"
        />
        <path
          d="M 0 76 Q 70 73 140 76 T 320 76"
          stroke="#8b5a2b"
          strokeWidth="0.4"
          fill="none"
          opacity="0.14"
        />
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="100"
          stroke="#5a3a1a"
          strokeWidth="0.5"
          opacity="0.2"
        />
      </pattern>

      {/* Top-down warm light */}
      <radialGradient id="top-light" cx="0.5" cy="-0.05" r="1.4">
        <stop offset="0%" stopColor="#fff5d8" stopOpacity="0.25" />
        <stop offset="55%" stopColor="#fff5d8" stopOpacity="0.05" />
        <stop offset="100%" stopColor="#fff5d8" stopOpacity="0" />
      </radialGradient>

      {/* Subtle paper noise — applied as a top layer */}
      <filter id="paper-noise" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
        <feColorMatrix
          values="0 0 0 0 0.4
                  0 0 0 0 0.3
                  0 0 0 0 0.15
                  0 0 0 0.06 0"
        />
      </filter>
    </defs>

    {/* 1. Wood base */}
    <rect width="1600" height="900" fill="url(#wood-grain)" />

    {/* 2. Top light */}
    <rect width="1600" height="900" fill="url(#top-light)" />

    {/* 3. Wood knots — three, deliberately placed off-center */}
    <g opacity="0.35">
      <g transform="translate(1180, 180)">
        <ellipse rx="14" ry="10" fill="none" stroke="#6b3a1b" strokeWidth="0.5" />
        <ellipse rx="9" ry="6" fill="none" stroke="#6b3a1b" strokeWidth="0.4" />
        <ellipse rx="5" ry="3" fill="none" stroke="#6b3a1b" strokeWidth="0.3" />
        <ellipse rx="2" ry="1.2" fill="#5a3a1a" opacity="0.6" />
      </g>
      <g transform="translate(280, 720)">
        <ellipse rx="18" ry="12" fill="none" stroke="#6b3a1b" strokeWidth="0.5" />
        <ellipse rx="11" ry="7" fill="none" stroke="#6b3a1b" strokeWidth="0.4" />
        <ellipse rx="5" ry="3" fill="none" stroke="#6b3a1b" strokeWidth="0.3" />
        <ellipse rx="2" ry="1.2" fill="#5a3a1a" opacity="0.6" />
      </g>
      <g transform="translate(1450, 760)">
        <ellipse rx="10" ry="7" fill="none" stroke="#6b3a1b" strokeWidth="0.4" />
        <ellipse rx="5" ry="3.5" fill="none" stroke="#6b3a1b" strokeWidth="0.3" />
        <ellipse rx="1.5" ry="1" fill="#5a3a1a" opacity="0.6" />
      </g>
    </g>

    {/* 4. Paper noise overlay — gives a tactile "printed on paper" feel */}
    <rect
      width="1600"
      height="900"
      filter="url(#paper-noise)"
      opacity="0.5"
    />
  </svg>
)

import { type FC } from 'react'

/**
 * Each illustration is a 200x200 SVG scene that depicts the game
 * with a "premium" feel: soft gradients, layered shadows, depth.
 * They are designed to look like small portraits of each game in
 * progress, not just icons.
 */

interface IllustrationProps {
  className?: string
}

// Shared defs reused across scenes
const Defs: FC<{ id: string }> = ({ id }) => (
  <defs>
    {/* Wood gradient — used by Renju/Checkers/UNO frames */}
    <linearGradient id={`wood-${id}`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#e8c170" />
      <stop offset="50%" stopColor="#d4a956" />
      <stop offset="100%" stopColor="#a87a3a" />
    </linearGradient>

    {/* Dark wood (table edges, dart cabinet) */}
    <linearGradient id={`woodDark-${id}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5a3a1a" />
      <stop offset="100%" stopColor="#3a2410" />
    </linearGradient>

    {/* Felt (green table) */}
    <radialGradient id={`felt-${id}`} cx="0.3" cy="0.3" r="1">
      <stop offset="0%" stopColor="#1a6a4a" />
      <stop offset="100%" stopColor="#0a3a26" />
    </radialGradient>

    {/* Black stone radial */}
    <radialGradient id={`stoneBlack-${id}`} cx="0.32" cy="0.3" r="0.85">
      <stop offset="0%" stopColor="#5a5a5a" />
      <stop offset="55%" stopColor="#1a1a1a" />
      <stop offset="100%" stopColor="#000" />
    </radialGradient>

    {/* White stone radial */}
    <radialGradient id={`stoneWhite-${id}`} cx="0.32" cy="0.3" r="0.85">
      <stop offset="0%" stopColor="#ffffff" />
      <stop offset="60%" stopColor="#f0ece0" />
      <stop offset="100%" stopColor="#a8a092" />
    </radialGradient>

    {/* Soft drop shadow for any element */}
    <filter id={`shadow-${id}`} x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.2" />
      <feOffset dx="0.5" dy="1.5" />
      <feComponentTransfer>
        <feFuncA type="linear" slope="0.45" />
      </feComponentTransfer>
      <feMerge>
        <feMergeNode />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>

    {/* Inner shadow for depth on boards */}
    <filter id={`innerShadow-${id}`} x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="2" />
      <feOffset dx="0" dy="1" result="offset" />
      <feFlood floodColor="#000" floodOpacity="0.25" />
      <feComposite in2="offset" operator="in" />
      <feMerge>
        <feMergeNode in="SourceGraphic" />
        <feMergeNode />
      </feMerge>
    </filter>
  </defs>
)

// ───────────────────── Renju (五子棋) ──────────────────────
export const RenjuIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="renju" />
    {/* Outer wood frame */}
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-renju)`} />
    {/* Inner board */}
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-renju)`} filter={`url(#innerShadow-renju)`} />
    {/* Wood grain (subtle horizontal lines) */}
    <g stroke="#a87a3a" strokeWidth="0.3" opacity="0.25">
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((i) => (
        <line key={i} x1="14" y1={20 + i * 10.5} x2="186" y2={20 + i * 10.5 + Math.sin(i) * 0.4} />
      ))}
    </g>
    {/* Grid (9x9 simplified for illustration) */}
    <g stroke="#3a1a04" strokeWidth="0.5" opacity="0.7">
      {Array.from({ length: 9 }).map((_, i) => {
        const p = 30 + i * 17.5
        return (
          <g key={i}>
            <line x1={p} y1="30" x2={p} y2="170" />
            <line x1="30" y1={p} x2="170" y2={p} />
          </g>
        )
      })}
    </g>
    {/* Star point */}
    <circle cx="100" cy="100" r="2" fill="#2a1a04" />
    {/* Stones in a "game in progress" pattern */}
    <g filter={`url(#shadow-renju)`}>
      <circle cx="65" cy="65" r="8" fill={`url(#stoneBlack-renju)`} />
      <circle cx="82.5" cy="82.5" r="8" fill={`url(#stoneWhite-renju)`} />
      <circle cx="100" cy="65" r="8" fill={`url(#stoneBlack-renju)`} />
      <circle cx="117.5" cy="82.5" r="8" fill={`url(#stoneWhite-renju)`} />
      <circle cx="82.5" cy="100" r="8" fill={`url(#stoneBlack-renju)`} />
      <circle cx="100" cy="100" r="8" fill={`url(#stoneWhite-renju)`} />
      <circle cx="117.5" cy="100" r="8" fill={`url(#stoneBlack-renju)`} />
    </g>
  </svg>
)

// ───────────────────── Othello (黑白棋) ────────────────────
export const OthelloIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="othello" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill="#2a4a30" />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#felt-othello)`} filter={`url(#innerShadow-othello)`} />
    {/* Grid (6x6 simplified) */}
    <g stroke="#0a2010" strokeWidth="0.6" opacity="0.5">
      {Array.from({ length: 7 }).map((_, i) => {
        const p = 32 + i * 22.7
        return (
          <g key={i}>
            <line x1={p} y1="32" x2={p} y2="168" />
            <line x1="32" y1={p} x2="168" y2={p} />
          </g>
        )
      })}
    </g>
    {/* Discs */}
    <g filter={`url(#shadow-othello)`}>
      {[
        { x: 54.7, y: 54.7, color: 'white' },
        { x: 77.4, y: 54.7, color: 'black' },
        { x: 100, y: 54.7, color: 'white' },
        { x: 54.7, y: 77.4, color: 'white' },
        { x: 77.4, y: 77.4, color: 'white' },
        { x: 100, y: 77.4, color: 'black' },
        { x: 122.7, y: 77.4, color: 'white' },
        { x: 77.4, y: 100, color: 'black' },
        { x: 100, y: 100, color: 'black' },
        { x: 122.7, y: 100, color: 'white' },
        { x: 100, y: 122.7, color: 'white' },
        { x: 122.7, y: 122.7, color: 'white' },
      ].map((d, i) => (
        <circle
          key={i}
          cx={d.x}
          cy={d.y}
          r="9"
          fill={d.color === 'black' ? `url(#stoneBlack-othello)` : `url(#stoneWhite-othello)`}
        />
      ))}
    </g>
  </svg>
)

// ─────────────────── Chinese Checkers (跳棋) ────────────────
export const CheckersIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="chk" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-chk)`} />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-chk)`} />

    {/* 6-pointed star (simplified) */}
    <g transform="translate(100, 100)">
      {[0, 60, 120, 180, 240, 300].map((rot) => (
        <polygon
          key={rot}
          points="0,-65 14,-22 56,-22 22,7 36,50 0,22 -36,50 -22,7 -56,-22 -14,-22"
          transform={`rotate(${rot})`}
          fill="#fff5dc"
          stroke="#6b3a1b"
          strokeWidth="0.6"
          opacity={rot % 120 === 0 ? 1 : 0.6}
        />
      ))}
    </g>

    {/* Pegs — colored dots in star points */}
    <g filter={`url(#shadow-chk)`}>
      {[
        // Top triangle
        [100, 50, '#e85a4f'], [85, 75, '#e85a4f'], [115, 75, '#e85a4f'], [70, 100, '#e85a4f'], [100, 100, '#e85a4f'], [130, 100, '#e85a4f'],
        // Bottom triangle (mirror)
        [100, 150, '#3a8fd6'], [85, 125, '#3a8fd6'], [115, 125, '#3a8fd6'], [70, 100, '#3a8fd6'], [100, 100, '#3a8fd6'], [130, 100, '#3a8fd6'],
      ].map(([cx, cy, color], i) => (
        <circle key={i} cx={cx as number} cy={cy as number} r="5.5" fill={color as string} />
      ))}
    </g>
  </svg>
)

// ─────────────────── Blackjack (21点) ──────────────────────
export const BlackjackIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="bj" />
    {/* Wood table edge */}
    <rect x="0" y="0" width="200" height="200" fill={`url(#woodDark-bj)`} />
    {/* Green felt area */}
    <rect x="10" y="10" width="180" height="180" rx="3" fill={`url(#felt-bj)`} />
    {/* Felt texture — subtle dots */}
    <g fill="#000" opacity="0.06">
      {Array.from({ length: 60 }).map((_, i) => {
        const x = (i * 37) % 180 + 10
        const y = ((i * 53) % 180) + 10
        return <circle key={i} cx={x} cy={y} r="0.6" />
      })}
    </g>

    {/* Two cards fanned out */}
    <g transform="translate(60, 50) rotate(-12)" filter={`url(#shadow-bj)`}>
      <rect width="50" height="70" rx="4" fill="#fafafa" stroke="#888" strokeWidth="0.5" />
      <text x="8" y="20" fontSize="14" fontWeight="bold" fill="#c0392b">A</text>
      <text x="25" y="55" fontSize="28" fontWeight="bold" fill="#c0392b" textAnchor="middle">♥</text>
    </g>
    <g transform="translate(90, 60) rotate(8)" filter={`url(#shadow-bj)`}>
      <rect width="50" height="70" rx="4" fill="#fafafa" stroke="#888" strokeWidth="0.5" />
      <text x="8" y="20" fontSize="14" fontWeight="bold" fill="#1a1a1a">K</text>
      <text x="25" y="55" fontSize="28" fontWeight="bold" fill="#1a1a1a" textAnchor="middle">♠</text>
    </g>

    {/* Chip stack */}
    <g transform="translate(135, 130)" filter={`url(#shadow-bj)`}>
      <ellipse cx="0" cy="22" rx="22" ry="6" fill="#b8941f" />
      <ellipse cx="0" cy="18" rx="22" ry="6" fill="#e8b923" />
      <ellipse cx="0" cy="14" rx="22" ry="6" fill="#f4cc4a" />
      <ellipse cx="0" cy="10" rx="22" ry="6" fill="#e8b923" />
      <ellipse cx="0" cy="6" rx="22" ry="6" fill="#f4cc4a" />
      <ellipse cx="0" cy="2" rx="22" ry="6" fill="#e8b923" />
      <ellipse cx="0" cy="-2" rx="22" ry="6" fill="#f4cc4a" />
    </g>
  </svg>
)

// ─────────────────── UNO ──────────────────────────────────
export const UnoIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="uno" />
    <rect x="0" y="0" width="200" height="200" fill={`url(#wood-uno)`} />

    {/* Four cards fanned out */}
    {[
      { rot: -28, x: 35, y: 65, color: '#e85a4f', text: '5', sym: '◀' },
      { rot: -10, x: 65, y: 50, color: '#f4cc4a', text: '+2', sym: '+2' },
      { rot: 8, x: 95, y: 45, color: '#3a8fd6', text: '3', sym: '●' },
      { rot: 26, x: 125, y: 55, color: '#5db85d', text: '7', sym: '◆' },
    ].map((c, i) => (
      <g key={i} transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`} filter={`url(#shadow-uno)`}>
        {/* Card back (white) */}
        <rect width="50" height="70" rx="5" fill="#fafafa" stroke="#222" strokeWidth="0.7" />
        {/* Inner border */}
        <rect x="4" y="4" width="42" height="62" rx="3" fill="none" stroke={c.color} strokeWidth="1.5" />
        {/* Center oval */}
        <ellipse cx="25" cy="35" rx="13" ry="18" fill={c.color} />
        <text x="25" y="42" fontSize="20" fontWeight="bold" fill="#fff" textAnchor="middle">
          {c.sym}
        </text>
        {/* Top-left number */}
        <text x="9" y="18" fontSize="10" fontWeight="bold" fill={c.color}>{c.text}</text>
        {/* Bottom-right number (rotated) */}
        <text x="41" y="65" fontSize="10" fontWeight="bold" fill={c.color} transform="rotate(180 41 65)">{c.text}</text>
      </g>
    ))}
  </svg>
)

// ─────────────────── Darts (飞镖) ─────────────────────────
export const DartsIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="darts" />
    {/* Wood wall */}
    <rect x="0" y="0" width="200" height="200" fill={`url(#woodDark-darts)`} />
    {/* Dartboard backplate (cabinet) */}
    <circle cx="100" cy="100" r="80" fill="#2a1a04" />
    <circle cx="100" cy="100" r="76" fill="#1a0e02" />

    {/* Bullseye — outer (green) */}
    <circle cx="100" cy="100" r="18" fill="#0a3a26" />
    {/* Bullseye — inner (red) */}
    <circle cx="100" cy="100" r="7" fill="#c0392b" />

    {/* Outer ring numbers area (slim) */}
    <circle cx="100" cy="100" r="38" fill="#fafafa" />
    <circle cx="100" cy="100" r="32" fill="#0a3a26" />

    {/* Segments (red/cream alternating) */}
    {Array.from({ length: 20 }).map((_, i) => {
      const angle = (i * 18 - 90) * (Math.PI / 180)
      const isRed = i % 2 === 0
      const x1 = 100 + Math.cos(angle) * 12
      const y1 = 100 + Math.sin(angle) * 12
      const x2 = 100 + Math.cos(angle) * 32
      const y2 = 100 + Math.sin(angle) * 32
      return (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={isRed ? '#c0392b' : '#1a1a1a'} strokeWidth="20" />
      )
    })}

    {/* Wireframe (radial dividers) */}
    {Array.from({ length: 20 }).map((_, i) => {
      const angle = (i * 18 - 90) * (Math.PI / 180)
      const x1 = 100 + Math.cos(angle) * 7
      const y1 = 100 + Math.sin(angle) * 7
      const x2 = 100 + Math.cos(angle) * 38
      const y2 = 100 + Math.sin(angle) * 38
      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#444" strokeWidth="0.4" />
    })}

    {/* Center crosshair (wires) */}
    {Array.from({ length: 4 }).map((_, i) => {
      const angle = i * 90
      return (
        <line
          key={i}
          x1="100"
          y1="100"
          x2={100 + Math.cos((angle * Math.PI) / 180) * 18}
          y2={100 + Math.sin((angle * Math.PI) / 180) * 18}
          stroke="#666"
          strokeWidth="0.3"
        />
      )
    })}

    {/* Two darts stuck */}
    {[
      { angle: -45, dist: 22 },
      { angle: 35, dist: 28 },
    ].map((d, i) => {
      const rad = (d.angle * Math.PI) / 180
      const x = 100 + Math.cos(rad) * d.dist
      const y = 100 + Math.sin(rad) * d.dist
      return (
        <g key={i} transform={`translate(${x}, ${y}) rotate(${-d.angle + 90})`}>
          {/* Tip (silver point) */}
          <polygon points="-2,0 8,-1 8,1" fill="#bbb" />
          {/* Barrel */}
          <rect x="6" y="-1.5" width="14" height="3" fill="#5a3a1a" stroke="#2a1a04" strokeWidth="0.3" />
          <rect x="6" y="-1.5" width="14" height="1" fill="#8a5a2a" />
          {/* Shaft */}
          <rect x="20" y="-0.8" width="8" height="1.6" fill="#888" />
          {/* Flight */}
          <polygon points="28,-5 38,-3 38,3 28,5" fill="#e85a4f" />
          <polygon points="28,-5 38,-3 38,0 28,0" fill="#f08070" />
        </g>
      )
    })}
  </svg>
)

// ─────────────────── Mosaic (记忆翻牌) ──────────────────────
export const MosaicIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="mosaic" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-mosaic)`} />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-mosaic)`} />
    {/* 4x4 grid of tiles, some revealed (colored) some face-down (cream) */}
    <g>
      {Array.from({ length: 4 }).flatMap((_, r) =>
        Array.from({ length: 4 }).map((_, c) => {
          const colors = ['#e85a4f', '#f4cc4a', '#3a8fd6', '#5db85d', '#b16cba', '#1a1a1a']
          const idx = r * 4 + c
          const revealed = [0, 4, 5, 7, 10, 11, 15].includes(idx)
          const color = revealed ? colors[idx % colors.length] : '#fff5dc'
          const x = 30 + c * 36
          const y = 30 + r * 36
          return (
            <g key={`${r}-${c}`} filter={revealed ? `url(#shadow-mosaic)` : undefined}>
              <rect x={x} y={y} width="32" height="32" rx="3" fill={color} stroke="#2a1a04" strokeWidth="0.6" />
              {revealed && (
                <circle cx={x + 16} cy={y + 16} r="5" fill="#fafafa" opacity="0.4" />
              )}
            </g>
          )
        })
      )}
    </g>
  </svg>
)

// ─────────────────── Backgammon (双陆棋) ────────────────────
export const BackgammonIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="bg" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-bg)`} />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-bg)`} />
    {/* 12-point top row + 12 bottom row (simplified 8 visible) */}
    <g>
      {Array.from({ length: 8 }).map((_, i) => {
        const x = 26 + i * 18
        const dark = i % 2 === 0
        return (
          <g key={`top-${i}`}>
            <polygon
              points={`${x},26 ${x + 16},26 ${x + 8},72`}
              fill={dark ? '#6b3a1b' : '#b88b5a'}
              stroke="#2a1a04"
              strokeWidth="0.4"
            />
            <polygon
              points={`${x},174 ${x + 16},174 ${x + 8},128`}
              fill={dark ? '#6b3a1b' : '#b88b5a'}
              stroke="#2a1a04"
              strokeWidth="0.4"
            />
          </g>
        )
      })}
    </g>
    {/* Bar in middle */}
    <rect x="98" y="26" width="4" height="148" fill="#1a0e04" />
    {/* Checkers — stacks of 2/5/3/5 in 4 quadrants */}
    {[
      { cx: 30, cy: 174 - 8, n: 5, color: '#e85a4f' },
      { cx: 100, cy: 174 - 8, n: 3, color: '#e85a4f' },
      { cx: 170, cy: 174 - 8, n: 5, color: '#e85a4f' },
      { cx: 30, cy: 26 + 8, n: 2, color: '#f5e6c8' },
      { cx: 100, cy: 26 + 8, n: 3, color: '#f5e6c8' },
      { cx: 170, cy: 26 + 8, n: 5, color: '#f5e6c8' },
    ].map((s, i) => (
      <g key={i} filter={`url(#shadow-bg)`}>
        {Array.from({ length: s.n }).map((_, j) => (
          <ellipse
            key={j}
            cx={s.cx}
            cy={s.cy + (s.color === '#e85a4f' ? -j * 4 : j * 4)}
            rx="6"
            ry="2.5"
            fill={s.color}
            stroke="#2a1a04"
            strokeWidth="0.3"
          />
        ))}
      </g>
    ))}
    {/* Dice in corner */}
    <g transform="translate(140, 145)" filter={`url(#shadow-bg)`}>
      <rect x="0" y="0" width="22" height="22" rx="3" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.5" />
      <circle cx="6" cy="6" r="1.5" fill="#c0392b" />
      <circle cx="16" cy="16" r="1.5" fill="#c0392b" />
      <circle cx="6" cy="16" r="1.5" fill="#c0392b" />
      <circle cx="16" cy="6" r="1.5" fill="#c0392b" />
    </g>
  </svg>
)

// ─────────────────── Hanafuda (花札) ────────────────────────
export const HanafudaIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="han" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#wood-han)`} />
    {/* 3 hanafuda cards fanned */}
    {[
      { rot: -22, x: 50, y: 60, month: 1, ribbon: '#2a6041' },
      { rot: 0, x: 90, y: 50, month: 3, ribbon: '#e89bb5' },
      { rot: 22, x: 130, y: 60, month: 9, ribbon: '#9b6dc4' },
    ].map((c, i) => (
      <g key={i} transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`} filter={`url(#shadow-han)`}>
        <rect x="-22" y="-32" width="44" height="64" rx="3" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.5" />
        {/* Top color band */}
        <rect x="-22" y="-32" width="44" height="20" rx="3" fill={c.ribbon} />
        <rect x="-22" y="-15" width="44" height="3" fill={c.ribbon} />
        {/* Tiny flower */}
        <g transform="translate(0, 6)">
          <circle cx="0" cy="0" r="4" fill={c.ribbon} />
          <circle cx="-3" cy="-3" r="3" fill={c.ribbon} opacity="0.7" />
          <circle cx="3" cy="-3" r="3" fill={c.ribbon} opacity="0.7" />
          <circle cx="0" cy="0" r="1.5" fill="#f4cc4a" />
        </g>
        {/* Kanji-ish label */}
        <text x="0" y="26" fontSize="7" fill="#2a1a04" textAnchor="middle" fontFamily="serif" fontWeight="bold">
          {c.month}月
        </text>
      </g>
    ))}
    {/* A few extra cards fanned behind */}
    {[
      { rot: -36, x: 30, y: 100, color: '#b89b5a' },
      { rot: 36, x: 170, y: 100, color: '#c84b31' },
    ].map((c, i) => (
      <g key={i} transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`} filter={`url(#shadow-han)`}>
        <rect x="-18" y="-26" width="36" height="52" rx="3" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.5" />
        <rect x="-18" y="-26" width="36" height="14" fill={c.color} />
      </g>
    ))}
  </svg>
)

// ─────────────────── Poker (德州扑克) ──────────────────────
export const PokerIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="pk" />
    <rect x="0" y="0" width="200" height="200" fill="#0a3a1a" />
    {/* Felt texture — tiny dots */}
    <g fill="#000" opacity="0.08">
      {Array.from({ length: 80 }).map((_, i) => {
        const x = (i * 37) % 200
        const y = ((i * 53) % 200)
        return <circle key={i} cx={x} cy={y} r="0.6" />
      })}
    </g>
    {/* Frame border */}
    <rect x="4" y="4" width="192" height="192" rx="3" fill="none" stroke="#4a2a0a" strokeWidth="1.5" />
    {/* 5 community cards */}
    <g filter={`url(#shadow-pk)`}>
      {[
        { rank: 'A', suit: '♠', color: '#0f172a' },
        { rank: 'K', suit: '♥', color: '#c0392b' },
        { rank: 'Q', suit: '♦', color: '#c0392b' },
        { rank: 'J', suit: '♣', color: '#0f172a' },
        { rank: '10', suit: '♠', color: '#0f172a' },
      ].map((c, i) => {
        const x = 36 + i * 26
        return (
          <g key={i} transform={`translate(${x}, 90)`}>
            <rect x="-12" y="-18" width="24" height="36" rx="2.5" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.4" />
            <text x="-7" y="-6" fontSize="6" fontWeight="bold" fill={c.color}>
              {c.rank}
            </text>
            <text x="0" y="8" fontSize="10" fontWeight="bold" fill={c.color} textAnchor="middle">
              {c.suit}
            </text>
          </g>
        )
      })}
    </g>
    {/* 2 hole cards at bottom */}
    <g transform="translate(70, 150) rotate(-6)" filter={`url(#shadow-pk)`}>
      <rect width="22" height="32" rx="2" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.4" />
      <text x="4" y="9" fontSize="6" fontWeight="bold" fill="#c0392b">A</text>
      <text x="11" y="22" fontSize="10" fontWeight="bold" fill="#c0392b" textAnchor="middle">♥</text>
    </g>
    <g transform="translate(110, 150) rotate(6)" filter={`url(#shadow-pk)`}>
      <rect width="22" height="32" rx="2" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.4" />
      <text x="4" y="9" fontSize="6" fontWeight="bold" fill="#c0392b">A</text>
      <text x="11" y="22" fontSize="10" fontWeight="bold" fill="#c0392b" textAnchor="middle">♥</text>
    </g>
    {/* Chip stack top-right */}
    <g transform="translate(160, 35)" filter={`url(#shadow-pk)`}>
      <ellipse cx="0" cy="14" rx="18" ry="5" fill="#b8941f" />
      <ellipse cx="0" cy="10" rx="18" ry="5" fill="#e8b923" />
      <ellipse cx="0" cy="6" rx="18" ry="5" fill="#f4cc4a" />
      <ellipse cx="0" cy="2" rx="18" ry="5" fill="#e8b923" />
      <ellipse cx="0" cy="-2" rx="18" ry="5" fill="#f4cc4a" />
    </g>
  </svg>
)

// ─────────────────── Mini Bowling (迷你保龄) ────────────────
export const MiniBowlingIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="mb" />
    <rect x="0" y="0" width="200" height="200" fill={`url(#woodDark-mb)`} />
    {/* Lane (lighter) */}
    <rect x="40" y="20" width="120" height="160" fill="#b88b5a" />
    {/* Lane edges */}
    <line x1="40" y1="20" x2="40" y2="180" stroke="#2a1a04" strokeWidth="1.5" />
    <line x1="160" y1="20" x2="160" y2="180" stroke="#2a1a04" strokeWidth="1.5" />
    {/* Center line */}
    <line x1="100" y1="20" x2="100" y2="180" stroke="#4a2a0a" strokeWidth="0.4" strokeDasharray="2 3" opacity="0.5" />
    {/* Arrows */}
    {Array.from({ length: 4 }).map((_, i) => {
      const y = 160 - i * 25
      return (
        <polygon
          key={i}
          points={`94,${y} 106,${y} 100,${y - 8}`}
          fill="#4a2a0a"
          opacity="0.35"
        />
      )
    })}
    {/* 6 pins in triangle (1-2-3) */}
    {[
      { x: 100, y: 50 },
      { x: 86, y: 65 },
      { x: 114, y: 65 },
      { x: 72, y: 80 },
      { x: 100, y: 80 },
      { x: 128, y: 80 },
    ].map((p, i) => (
      <g key={i} transform={`translate(${p.x}, ${p.y})`} filter={`url(#shadow-mb)`}>
        <ellipse cx="0" cy="3" rx="5" ry="7" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.5" />
        <ellipse cx="0" cy="-3" rx="3.5" ry="4" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.4" />
        <circle cx="0" cy="-7" r="2" fill="#e85a4f" />
      </g>
    ))}
    {/* Bowling ball at bottom */}
    <g transform="translate(100, 165)" filter={`url(#shadow-mb)`}>
      <circle cx="0" cy="0" r="9" fill="#3a8fd6" stroke="#0f172a" strokeWidth="0.6" />
      <circle cx="-2" cy="-1" r="1" fill="#1a1a1a" />
      <circle cx="2" cy="-1" r="1" fill="#1a1a1a" />
      <circle cx="0" cy="2" r="1" fill="#1a1a1a" />
    </g>
  </svg>
)

// ─────────────────── Pool (桌球) ───────────────────────────
export const PoolIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="pl" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-pl)`} />
    <rect x="14" y="40" width="172" height="130" rx="3" fill={`url(#felt-pl)`} filter={`url(#innerShadow-pl)`} />
    {/* 6 pockets */}
    {[
      { x: 14, y: 40 },
      { x: 100, y: 40 },
      { x: 186, y: 40 },
      { x: 14, y: 170 },
      { x: 100, y: 170 },
      { x: 186, y: 170 },
    ].map((p, i) => (
      <circle key={i} cx={p.x} cy={p.y} r="5" fill="#1a1a1a" />
    ))}
    {/* Cue ball */}
    <circle cx="60" cy="110" r="6" fill="#fafafa" stroke="#0f172a" strokeWidth="0.4" />
    {/* Racked balls */}
    {[
      [120, 90, 1], [132, 90, 8], [144, 90, 5], [156, 90, 11], [168, 90, 14],
      [126, 100, 9], [138, 100, 2], [150, 100, 12], [162, 100, 6],
      [132, 110, 4], [144, 110, 15], [156, 110, 7],
      [138, 120, 3], [150, 120, 10], [144, 130, 13],
    ].map(([x, y, n], i) => (
      <circle
        key={i}
        cx={x as number}
        cy={y as number}
        r="6"
        fill={n === 8 ? '#0f172a' : n === 11 || n === 15 || n === 1 || n === 9 ? '#fafafa' : n % 2 === 0 ? '#c0392b' : '#f4cc4a'}
        stroke="#0f172a"
        strokeWidth="0.3"
      />
    ))}
  </svg>
)

// ─────────────────── Domino (多米诺) ───────────────────────
export const DominoIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="dm" />
    <rect x="0" y="0" width="200" height="200" fill={`url(#wood-dm)`} />
    {/* 3 domino tiles fanned */}
    {[
      { rot: -18, x: 50, y: 80, a: 5, b: 3 },
      { rot: 0, x: 100, y: 65, a: 6, b: 6 },
      { rot: 18, x: 150, y: 80, a: 4, b: 2 },
    ].map((d, i) => {
      const dots = (n: number, cx: number, cy: number) => {
        const positions: Record<number, [number, number][]> = {
          1: [[cx, cy]],
          2: [[cx - 4, cy - 4], [cx + 4, cy + 4]],
          3: [[cx - 5, cy - 5], [cx, cy], [cx + 5, cy + 5]],
          4: [[cx - 4, cy - 4], [cx + 4, cy - 4], [cx - 4, cy + 4], [cx + 4, cy + 4]],
          5: [[cx - 4, cy - 4], [cx + 4, cy - 4], [cx, cy], [cx - 4, cy + 4], [cx + 4, cy + 4]],
          6: [[cx - 4, cy - 5], [cx + 4, cy - 5], [cx - 4, cy], [cx + 4, cy], [cx - 4, cy + 5], [cx + 4, cy + 5]],
        }
        return positions[n] || []
      }
      return (
        <g key={i} transform={`translate(${d.x}, ${d.y}) rotate(${d.rot})`} filter={`url(#shadow-dm)`}>
          <rect x="-20" y="-30" width="40" height="60" rx="3" fill="#fafafa" stroke="#2a1a04" strokeWidth="0.5" />
          <line x1="0" y1="-30" x2="0" y2="30" stroke="#2a1a04" strokeWidth="0.4" />
          {dots(d.a, -10, -15).map(([px, py], j) => (
            <circle key={`a${j}`} cx={px} cy={py} r="1.4" fill="#1a1a1a" />
          ))}
          {dots(d.b, 10, 15).map(([px, py], j) => (
            <circle key={`b${j}`} cx={px} cy={py} r="1.4" fill="#1a1a1a" />
          ))}
        </g>
      )
    })}
  </svg>
)

// ─────────────────── Mancala (播棋) ─────────────────────────
export const MancalaIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="mn" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-mn)`} />
    <rect x="14" y="50" width="172" height="110" rx="50" fill={`url(#wood-mn)`} />
    {/* 12 pits + 2 stores */}
    {Array.from({ length: 6 }).map((_, i) => {
      const x = 50 + i * 20
      return (
        <g key={`top-${i}`}>
          <ellipse cx={x} cy={70} rx="8" ry="10" fill="#1a0e04" />
          {Array.from({ length: 4 }).map((__, j) => (
            <circle key={j} cx={x} cy={70 + (j - 1.5) * 2.5} r="1.2" fill="#b89b5a" />
          ))}
        </g>
      )
    })}
    {Array.from({ length: 6 }).map((_, i) => {
      const x = 50 + i * 20
      return (
        <g key={`bot-${i}`}>
          <ellipse cx={x} cy={140} rx="8" ry="10" fill="#1a0e04" />
          {Array.from({ length: 4 }).map((__, j) => (
            <circle key={j} cx={x} cy={140 + (j - 1.5) * 2.5} r="1.2" fill="#b89b5a" />
          ))}
        </g>
      )
    })}
    {/* Stores */}
    <ellipse cx="30" cy="105" rx="10" ry="30" fill="#1a0e04" />
    <ellipse cx="170" cy="105" rx="10" ry="30" fill="#1a0e04" />
  </svg>
)

// ─────────────────── Connect-Six (六子棋) ───────────────────
export const ConnectSixIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="cs" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-cs)`} />
    <rect x="20" y="20" width="160" height="160" fill={`url(#wood-cs)`} filter={`url(#innerShadow-cs)`} />
    {/* 9x9 grid */}
    <g stroke="#2a1a04" strokeWidth="0.4" opacity="0.7">
      {Array.from({ length: 10 }).map((_, i) => {
        const p = 22 + i * 17.5
        return <g key={i}><line x1={p} y1="22" x2={p} y2="180" /><line x1="22" y1={p} x2="180" y2={p} /></g>
      })}
    </g>
    {/* A line of 6 black stones diagonally */}
    {Array.from({ length: 6 }).map((_, i) => (
      <circle key={i} cx={48 + i * 14} cy={134 - i * 14} r="5.5" fill={`url(#stoneBlack-cs)`} />
    ))}
    {/* A few white stones */}
    {[[100, 80], [110, 100], [80, 120]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="5.5" fill={`url(#stoneWhite-cs)`} />
    ))}
  </svg>
)

// ─────────────────── Dots & Boxes (点点连格) ─────────────────
export const DotsAndBoxesIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="db" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-db)`} />
    <rect x="20" y="20" width="160" height="160" fill={`url(#wood-db)`} />
    {/* 5x5 dots */}
    {Array.from({ length: 5 }).flatMap((_, r) =>
      Array.from({ length: 5 }).map((_, c) => {
        const x = 30 + c * 35
        const y = 30 + r * 35
        return <circle key={`${r}-${c}`} cx={x} cy={y} r="3" fill="#1a1a1a" />
      })
    )}
    {/* Some drawn lines */}
    {[
      [30, 65, 65, 65, '#c0392b'],
      [65, 65, 65, 100, '#c0392b'],
      [100, 65, 135, 65, '#0f172a'],
      [65, 100, 100, 100, '#0f172a'],
      [30, 30, 30, 65, '#c0392b'],
      [135, 30, 135, 65, '#0f172a'],
    ].map(([x1, y1, x2, y2, c], i) => (
      <line key={i} x1={x1 as number} y1={y1 as number} x2={x2 as number} y2={y2 as number} stroke={c as string} strokeWidth="3" strokeLinecap="round" />
    ))}
    {/* Claimed boxes */}
    <rect x="32" y="32" width="31" height="31" fill="#c0392b" opacity="0.25" />
  </svg>
)

// ─────────────────── Solitaire (克朗代克) ────────────────────
export const SolitaireIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="sl" />
    <rect x="0" y="0" width="200" height="200" fill="#0a3a1a" />
    {/* Stock pile */}
    <rect x="20" y="60" width="22" height="32" rx="2" fill="#1d4ed8" stroke="#0f172a" strokeWidth="0.4" />
    <rect x="22" y="62" width="18" height="28" rx="1" fill="#3a8fd6" />
    {/* Waste */}
    <rect x="50" y="60" width="22" height="32" rx="2" fill="#fafafa" stroke="#0f172a" strokeWidth="0.4" />
    <text x="61" y="80" fontSize="9" fontWeight="bold" fill="#c0392b" textAnchor="middle">Q</text>
    {/* Foundations */}
    {[110, 140, 170, 30].map((x, i) => (
      <rect key={i} x={x} y={60} width="22" height="32" rx="2" fill="none" stroke="#fafafa" strokeWidth="0.6" strokeDasharray="2 2" />
    ))}
    {/* Tableau (7 columns) */}
    {Array.from({ length: 7 }).map((_, c) => {
      const x = 20 + c * 26
      return (
        <g key={c}>
          {Array.from({ length: c + 1 }).map((__, r) => {
            const y = 110 + r * 8
            const show = r === c
            return (
              <g key={r}>
                <rect x={x} y={y} width="22" height="32" rx="2" fill={show ? '#fafafa' : '#1d4ed8'} stroke="#0f172a" strokeWidth="0.3" />
                {show && <text x={x + 5} y={y + 11} fontSize="6" fontWeight="bold" fill="#c0392b">A</text>}
              </g>
            )
          })}
        </g>
      )
    })}
  </svg>
)

// ─────────────────── Hearts (红心大战) ───────────────────────
export const HeartsIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="ht" />
    <rect x="0" y="0" width="200" height="200" fill="#0a3a1a" />
    {/* 4 cards fanned: A♥, K♥, Q♠, 7♣ */}
    {[
      { rot: -22, x: 50, y: 75, rank: 'A', suit: '♥', color: '#c0392b' },
      { rot: -8, x: 90, y: 60, rank: 'K', suit: '♥', color: '#c0392b' },
      { rot: 8, x: 130, y: 60, rank: 'Q', suit: '♠', color: '#0f172a' },
      { rot: 22, x: 170, y: 75, rank: '7', suit: '♣', color: '#0f172a' },
    ].map((c, i) => (
      <g key={i} transform={`translate(${c.x}, ${c.y}) rotate(${c.rot})`} filter={`url(#shadow-ht)`}>
        <rect x="-20" y="-30" width="40" height="60" rx="3" fill="#fafafa" stroke="#0f172a" strokeWidth="0.5" />
        <text x="-13" y="-18" fontSize="9" fontWeight="bold" fill={c.color}>{c.rank}</text>
        <text x="0" y="20" fontSize="22" fontWeight="bold" fill={c.color} textAnchor="middle">{c.suit}</text>
      </g>
    ))}
  </svg>
)

// ─────────────────── President (大富豪) ─────────────────────
export const PresidentIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="pr" />
    <rect x="0" y="0" width="200" height="200" fill="#0a3a1a" />
    {/* Pile of 4 cards fanned + 1 face-up top */}
    {[
      { rot: -16, y: 90, color: '#c0392b', rank: 'A' },
      { rot: -6, y: 80, color: '#f4cc4a', rank: 'K' },
      { rot: 6, y: 80, color: '#3a8fd6', rank: 'Q' },
      { rot: 16, y: 90, color: '#5db85d', rank: 'J' },
    ].map((c, i) => (
      <g key={i} transform={`translate(100, ${c.y}) rotate(${c.rot})`} filter={`url(#shadow-pr)`}>
        <rect x="-22" y="-32" width="44" height="64" rx="3" fill="#fafafa" stroke="#0f172a" strokeWidth="0.5" />
        <rect x="-22" y="-32" width="44" height="18" fill={c.color} opacity="0.3" />
        <text x="0" y="-20" fontSize="9" fontWeight="bold" fill={c.color} textAnchor="middle">{c.rank}</text>
        <text x="0" y="14" fontSize="20" fontWeight="bold" fill={c.color} textAnchor="middle">{['♠','♥','♦','♣'][i]}</text>
      </g>
    ))}
    {/* Center face-up "3" */}
    <g transform="translate(100, 50) rotate(-3)" filter={`url(#shadow-pr)`}>
      <rect x="-18" y="-26" width="36" height="52" rx="3" fill="#fafafa" stroke="#0f172a" strokeWidth="0.5" />
      <rect x="-18" y="-26" width="36" height="14" fill="#c0392b" opacity="0.3" />
      <text x="0" y="-14" fontSize="8" fontWeight="bold" fill="#c0392b" textAnchor="middle">3</text>
      <text x="0" y="14" fontSize="18" fontWeight="bold" fill="#c0392b" textAnchor="middle">♥</text>
    </g>
  </svg>
)

// ─────────────────── Chess (国际象棋) ────────────────────────
export const ChessIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="ci" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-ci)`} />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-ci)`} />
    {/* 8x8 board with two-tone squares */}
    {Array.from({ length: 8 }).flatMap((_, r) =>
      Array.from({ length: 8 }).map((_, c) => {
        const x = 14 + c * 21.5
        const y = 14 + r * 21.5
        const dark = (r + c) % 2 === 1
        return <rect key={`${r}-${c}`} x={x} y={y} width="21.5" height="21.5" fill={dark ? '#6b3a1b' : '#e8c170'} />
      })
    )}
    {/* Two kings + a knight */}
    <g filter={`url(#shadow-ci)`}>
      <text x="68" y="80" fontSize="22" fill="#0f172a" textAnchor="middle">♚</text>
      <text x="132" y="156" fontSize="22" fill="#fafafa" textAnchor="middle" stroke="#0f172a" strokeWidth="0.4">♔</text>
      <text x="111" y="115" fontSize="18" fill="#0f172a" textAnchor="middle">♞</text>
    </g>
  </svg>
)

// ─────────────────── Go (围棋) ─────────────────────────────
export const GoIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="g" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-g)`} />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-g)`} />
    {/* 9x9 grid */}
    <g stroke="#2a1a04" strokeWidth="0.4" opacity="0.6">
      {Array.from({ length: 9 }).map((_, i) => {
        const p = 30 + i * 17.5
        return <g key={i}><line x1={p} y1="30" x2={p} y2="170" /><line x1="30" y1={p} x2="170" y2={p} /></g>
      })}
    </g>
    {/* Stones in a game pattern */}
    {[
      { x: 65, y: 65, c: 'black' },
      { x: 100, y: 65, c: 'white' },
      { x: 135, y: 65, c: 'black' },
      { x: 65, y: 100, c: 'white' },
      { x: 100, y: 100, c: 'black' },
      { x: 135, y: 100, c: 'white' },
      { x: 82, y: 82, c: 'white' },
      { x: 117, y: 82, c: 'black' },
      { x: 82, y: 117, c: 'black' },
      { x: 117, y: 117, c: 'white' },
    ].map((s, i) => (
      <circle
        key={i}
        cx={s.x}
        cy={s.y}
        r="7"
        fill={s.c === 'black' ? `url(#stoneBlack-g)` : `url(#stoneWhite-g)`}
      />
    ))}
  </svg>
)

// ─────────────────── Xiangqi (中国象棋) ─────────────────────
export const XiangqiIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="xq" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-xq)`} />
    <rect x="20" y="20" width="160" height="160" fill={`url(#wood-xq)`} />
    {/* Grid lines */}
    <g stroke="#2a1a04" strokeWidth="0.4" opacity="0.7">
      {Array.from({ length: 9 }).map((_, i) => {
        const p = 20 + i * 20
        return <line key={`v${i}`} x1={p} y1="20" x2={p} y2="180" />
      })}
      {Array.from({ length: 11 }).map((_, i) => {
        const p = 20 + i * 16
        // skip the river gap
        const skip = p > 80 && p < 100
        return !skip && <line key={`h${i}`} x1="20" y1={p} x2="180" y2={p} />
      })}
    </g>
    {/* River text */}
    <text x="60" y="93" fontSize="6" fill="#2a1a04" textAnchor="middle">楚 河</text>
    <text x="140" y="93" fontSize="6" fill="#2a1a04" textAnchor="middle">汉 界</text>
    {/* Pieces */}
    {[
      { x: 60, y: 50, c: 'red' }, { x: 140, y: 50, c: 'red' },
      { x: 60, y: 70, c: 'red' }, { x: 140, y: 70, c: 'red' },
      { x: 60, y: 130, c: 'black' }, { x: 140, y: 130, c: 'black' },
      { x: 60, y: 150, c: 'black' }, { x: 140, y: 150, c: 'black' },
    ].map((p, i) => (
      <g key={i}>
        <circle cx={p.x} cy={p.y} r="7" fill="#fafafa" stroke={p.c === 'red' ? '#c0392b' : '#0f172a'} strokeWidth="0.6" />
        <text x={p.x} y={p.y + 3} fontSize="6" fontWeight="bold" fill={p.c} textAnchor="middle">{['車','馬','仕','帥','將','士','象','車'][i]}</text>
      </g>
    ))}
  </svg>
)

// ─────────────────── Shogi (将棋) ───────────────────────────
export const ShogiIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="sg" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-sg)`} />
    <rect x="20" y="20" width="160" height="160" fill={`url(#wood-sg)`} />
    {/* 9x9 grid */}
    <g stroke="#2a1a04" strokeWidth="0.3" opacity="0.7">
      {Array.from({ length: 10 }).map((_, i) => {
        const p = 22 + i * 17.78
        return <g key={i}><line x1={p} y1="22" x2={p} y2="178" /><line x1="22" y1={p} x2="178" y2={p} /></g>
      })}
    </g>
    {/* Pieces in 3-row starting position */}
    {[
      [40, 130], [57, 130], [75, 130], [92, 130], [110, 130], [127, 130], [145, 130], [162, 130], [180, 130],
      [57, 110], [127, 110],
      [57, 90], [127, 90],
    ].map(([x, y], i) => (
      <g key={i}>
        <polygon
          points={`${x},${y - 6} ${x - 5},${y} ${x + 5},${y} ${x + 5},${y + 6} ${x - 5},${y + 6}`}
          fill="#f1d9a6"
          stroke="#2a1a04"
          strokeWidth="0.4"
        />
      </g>
    ))}
  </svg>
)

// ─────────────────── Bowling (保龄球) ───────────────────────
export const BowlingIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="bw" />
    <rect x="0" y="0" width="200" height="200" fill={`url(#woodDark-bw)`} />
    <rect x="40" y="20" width="120" height="160" fill="#b88b5a" />
    <line x1="40" y1="20" x2="40" y2="180" stroke="#2a1a04" strokeWidth="1.5" />
    <line x1="160" y1="20" x2="160" y2="180" stroke="#2a1a04" strokeWidth="1.5" />
    {/* 10 pins triangle */}
    {[
      [100, 40],
      [88, 55], [112, 55],
      [76, 70], [100, 70], [124, 70],
      [64, 85], [88, 85], [112, 85], [136, 85],
    ].map(([x, y], i) => (
      <g key={i} transform={`translate(${x}, ${y})`} filter={`url(#shadow-bw)`}>
        <ellipse cx="0" cy="2" rx="4" ry="6" fill="#fafafa" stroke="#0f172a" strokeWidth="0.4" />
        <circle cx="0" cy="-4" r="2.5" fill="#fafafa" stroke="#0f172a" strokeWidth="0.3" />
        <circle cx="0" cy="-6.5" r="1.5" fill="#c0392b" />
      </g>
    ))}
    {/* Bowling ball */}
    <g transform="translate(100, 165)" filter={`url(#shadow-bw)`}>
      <circle cx="0" cy="0" r="9" fill="#c0392b" stroke="#0f172a" strokeWidth="0.5" />
      <circle cx="-2" cy="-1" r="1" fill="#1a1a1a" />
      <circle cx="2" cy="-1" r="1" fill="#1a1a1a" />
    </g>
  </svg>
)

// ─────────────────── Air Hockey (空气曲棍球) ─────────────────
export const AirHockeyIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="ah" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-ah)`} />
    <rect x="14" y="40" width="172" height="130" rx="50" fill={`url(#felt-ah)`} />
    {/* Center line */}
    <line x1="100" y1="40" x2="100" y2="170" stroke="#fafafa" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
    <circle cx="100" cy="105" r="14" fill="none" stroke="#fafafa" strokeWidth="1" opacity="0.5" />
    {/* Paddle 1 (red) */}
    <g transform="translate(40, 130)" filter={`url(#shadow-ah)`}>
      <ellipse cx="0" cy="0" rx="14" ry="6" fill="#c0392b" stroke="#0f172a" strokeWidth="0.4" />
    </g>
    {/* Paddle 2 (blue) */}
    <g transform="translate(160, 80)" filter={`url(#shadow-ah)`}>
      <ellipse cx="0" cy="0" rx="14" ry="6" fill="#3a8fd6" stroke="#0f172a" strokeWidth="0.4" />
    </g>
    {/* Puck */}
    <g transform="translate(110, 105)" filter={`url(#shadow-ah)`}>
      <circle cx="0" cy="0" r="5" fill="#1a1a1a" />
    </g>
  </svg>
)

// ─────────────────── Carrom (卡罗姆) ────────────────────────
export const CarromIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="cm" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-cm)`} />
    <rect x="20" y="20" width="160" height="160" fill="#d4a956" filter={`url(#innerShadow-cm)`} />
    {/* Center star */}
    <g transform="translate(100, 100)" stroke="#6b3a1b" strokeWidth="0.4" fill="none" opacity="0.6">
      <circle r="14" />
      {[0, 60, 120, 180, 240, 300].map((r) => (
        <line key={r} x1="0" y1="0" x2={Math.cos((r * Math.PI) / 180) * 14} y2={Math.sin((r * Math.PI) / 180) * 14} />
      ))}
    </g>
    {/* 4 corner pockets */}
    {[[25, 25], [175, 25], [25, 175], [175, 175]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="5" fill="#1a0e04" />
    ))}
    {/* Striker (large) */}
    <g transform="translate(60, 100)" filter={`url(#shadow-cm)`}>
      <circle cx="0" cy="0" r="9" fill="#fafafa" stroke="#0f172a" strokeWidth="0.4" />
    </g>
    {/* Pieces (small) - 1 queen (red) + 4 white + 4 black */}
    {[
      { x: 130, y: 80, c: '#0f172a' },
      { x: 145, y: 100, c: '#fafafa' },
      { x: 130, y: 120, c: '#0f172a' },
      { x: 145, y: 140, c: '#fafafa' },
      { x: 130, y: 160, c: '#0f172a' },
      { x: 115, y: 80, c: '#fafafa' },
      { x: 100, y: 70, c: '#0f172a' },
    ].map((p, i) => (
      <circle key={i} cx={p.x} cy={p.y} r="5" fill={p.c} stroke="#0f172a" strokeWidth="0.3" />
    ))}
    <circle cx="100" cy="80" r="5" fill="#c0392b" stroke="#0f172a" strokeWidth="0.3" />
  </svg>
)

// ─────────────────── Toy Tennis (玩具网球) ──────────────────
export const ToyTennisIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="tt" />
    <rect x="0" y="0" width="200" height="200" fill="#0a3a1a" />
    {/* Net */}
    <line x1="100" y1="20" x2="100" y2="180" stroke="#fafafa" strokeWidth="2" strokeDasharray="3 3" />
    {/* Court outline */}
    <rect x="20" y="20" width="160" height="160" fill="none" stroke="#fafafa" strokeWidth="1" opacity="0.3" />
    {/* Paddle 1 (top) */}
    <g transform="translate(70, 50) rotate(-30)" filter={`url(#shadow-tt)`}>
      <ellipse cx="0" cy="0" rx="14" ry="9" fill="#c0392b" stroke="#0f172a" strokeWidth="0.5" />
      <rect x="-2" y="-14" width="4" height="6" fill="#6b3a1b" />
    </g>
    {/* Paddle 2 (bottom) */}
    <g transform="translate(130, 150) rotate(30)" filter={`url(#shadow-tt)`}>
      <ellipse cx="0" cy="0" rx="14" ry="9" fill="#3a8fd6" stroke="#0f172a" strokeWidth="0.5" />
      <rect x="-2" y="8" width="4" height="6" fill="#6b3a1b" />
    </g>
    {/* Ball */}
    <g transform="translate(110, 100)" filter={`url(#shadow-tt)`}>
      <circle cx="0" cy="0" r="5" fill="#f4cc4a" stroke="#0f172a" strokeWidth="0.3" />
      <path d="M -3,-2 Q 0,0 3,-2" stroke="#fafafa" strokeWidth="0.4" fill="none" />
      <path d="M -3,2 Q 0,0 3,2" stroke="#fafafa" strokeWidth="0.4" fill="none" />
    </g>
  </svg>
)

// ─────────────────── Mini Soccer (桌面足球) ─────────────────
export const MiniSoccerIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="ms" />
    <rect x="0" y="0" width="200" height="200" fill="#0a3a1a" />
    {/* Field lines */}
    <rect x="20" y="20" width="160" height="160" fill="none" stroke="#fafafa" strokeWidth="0.8" opacity="0.5" />
    <line x1="100" y1="20" x2="100" y2="180" stroke="#fafafa" strokeWidth="0.6" opacity="0.5" />
    <circle cx="100" cy="100" r="14" fill="none" stroke="#fafafa" strokeWidth="0.6" opacity="0.5" />
    {/* Goals */}
    <rect x="20" y="80" width="6" height="40" fill="none" stroke="#fafafa" strokeWidth="0.6" opacity="0.5" />
    <rect x="174" y="80" width="6" height="40" fill="none" stroke="#fafafa" strokeWidth="0.6" opacity="0.5" />
    {/* 6 players (3v3) */}
    {[
      { x: 50, y: 60, c: '#c0392b' },
      { x: 50, y: 100, c: '#c0392b' },
      { x: 50, y: 140, c: '#c0392b' },
      { x: 150, y: 60, c: '#3a8fd6' },
      { x: 150, y: 100, c: '#3a8fd6' },
      { x: 150, y: 140, c: '#3a8fd6' },
    ].map((p, i) => (
      <g key={i} transform={`translate(${p.x}, ${p.y})`} filter={`url(#shadow-ms)`}>
        <circle cx="0" cy="0" r="6" fill={p.c} stroke="#0f172a" strokeWidth="0.4" />
      </g>
    ))}
    {/* Ball */}
    <g transform="translate(100, 100)" filter={`url(#shadow-ms)`}>
      <circle cx="0" cy="0" r="4" fill="#fafafa" stroke="#0f172a" strokeWidth="0.3" />
      <polygon points="0,-3 3,2 -3,2" fill="#0f172a" opacity="0.4" />
    </g>
  </svg>
)

// ─────────────────── Fishing (钓鱼) ─────────────────────────
export const FishingIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="fs" />
    <rect x="0" y="0" width="200" height="120" fill="#7ec0e8" />
    <rect x="0" y="120" width="200" height="80" fill="#3a78b8" />
    {/* Sun */}
    <circle cx="170" cy="35" r="14" fill="#f4cc4a" opacity="0.8" />
    {/* Fishing rod */}
    <line x1="40" y1="100" x2="180" y2="20" stroke="#6b3a1b" strokeWidth="2" strokeLinecap="round" />
    {/* Fishing line */}
    <line x1="180" y1="20" x2="150" y2="105" stroke="#fafafa" strokeWidth="0.4" />
    {/* Hook */}
    <g transform="translate(150, 105)">
      <line x1="0" y1="0" x2="0" y2="6" stroke="#0f172a" strokeWidth="0.6" />
      <path d="M 0,6 Q -3,9 0,12 Q 3,9 0,6" fill="none" stroke="#0f172a" strokeWidth="0.8" />
    </g>
    {/* Water ripples */}
    <g stroke="#fafafa" strokeWidth="0.4" fill="none" opacity="0.4">
      <path d="M 130,130 Q 150,128 170,130" />
      <path d="M 110,150 Q 130,148 150,150" />
      <path d="M 50,170 Q 70,168 90,170" />
    </g>
    {/* Fish */}
    <g transform="translate(80, 160)">
      <ellipse cx="0" cy="0" rx="10" ry="5" fill="#f4cc4a" stroke="#0f172a" strokeWidth="0.4" />
      <polygon points="-10,0 -16,-4 -16,4" fill="#f4cc4a" stroke="#0f172a" strokeWidth="0.4" />
      <circle cx="5" cy="-1" r="1" fill="#0f172a" />
    </g>
    {/* Bobber */}
    <circle cx="150" cy="105" r="3" fill="#c0392b" stroke="#0f172a" strokeWidth="0.4" />
    <circle cx="150" cy="103" r="3" fill="#fafafa" stroke="#0f172a" strokeWidth="0.4" />
  </svg>
)

// ─────────────────── Shooting (射击) ────────────────────────
export const ShootingIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="sh" />
    <rect x="0" y="0" width="200" height="200" fill="#4a2a0a" />
    {/* Target rings */}
    {Array.from({ length: 5 }).map((_, i) => {
      const r = 70 - i * 14
      const colors = ['#c0392b', '#fafafa', '#c0392b', '#fafafa', '#c0392b']
      return <circle key={i} cx="100" cy="100" r={r} fill={colors[i]} stroke="#0f172a" strokeWidth="0.3" />
    })}
    <circle cx="100" cy="100" r="14" fill="#f4cc4a" stroke="#0f172a" strokeWidth="0.4" />
    <circle cx="100" cy="100" r="6" fill="#c0392b" />
    {/* Crosshair overlay */}
    <line x1="100" y1="20" x2="100" y2="60" stroke="#1a1a1a" strokeWidth="0.6" opacity="0.6" />
    <line x1="100" y1="140" x2="100" y2="180" stroke="#1a1a1a" strokeWidth="0.6" opacity="0.6" />
    <line x1="20" y1="100" x2="60" y2="100" stroke="#1a1a1a" strokeWidth="0.6" opacity="0.6" />
    <line x1="140" y1="100" x2="180" y2="100" stroke="#1a1a1a" strokeWidth="0.6" opacity="0.6" />
    {/* Bullet holes */}
    <circle cx="78" cy="88" r="2" fill="#1a1a1a" />
    <circle cx="115" cy="110" r="2" fill="#1a1a1a" />
  </svg>
)

// ─────────────────── Toy Boxing (玩具拳击) ───────────────────
export const ToyBoxingIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="tb" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-tb)`} />
    <rect x="14" y="40" width="172" height="130" fill={`url(#wood-tb)`} />
    {/* Ropes */}
    <line x1="14" y1="60" x2="186" y2="60" stroke="#fafafa" strokeWidth="1" opacity="0.6" />
    <line x1="14" y1="150" x2="186" y2="150" stroke="#fafafa" strokeWidth="1" opacity="0.6" />
    {/* Boxer 1 (red) */}
    <g transform="translate(60, 110)" filter={`url(#shadow-tb)`}>
      <ellipse cx="0" cy="0" rx="14" ry="18" fill="#3a8fd6" stroke="#0f172a" strokeWidth="0.4" />
      <circle cx="0" cy="-14" r="8" fill="#f5e6c8" stroke="#0f172a" strokeWidth="0.4" />
      <circle cx="-14" cy="-2" r="6" fill="#c0392b" stroke="#0f172a" strokeWidth="0.4" />
      <circle cx="14" cy="-2" r="6" fill="#c0392b" stroke="#0f172a" strokeWidth="0.4" />
    </g>
    {/* Boxer 2 (blue) */}
    <g transform="translate(140, 110)" filter={`url(#shadow-tb)`}>
      <ellipse cx="0" cy="0" rx="14" ry="18" fill="#c0392b" stroke="#0f172a" strokeWidth="0.4" />
      <circle cx="0" cy="-14" r="8" fill="#f5e6c8" stroke="#0f172a" strokeWidth="0.4" />
      <circle cx="-14" cy="-2" r="6" fill="#3a8fd6" stroke="#0f172a" strokeWidth="0.4" />
      <circle cx="14" cy="-2" r="6" fill="#3a8fd6" stroke="#0f172a" strokeWidth="0.4" />
    </g>
  </svg>
)

// ─────────────────── Animal Chess (动物棋) ───────────────────
export const AnimalChessIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="ac" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-ac)`} />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-ac)`} />
    {/* 7x9 board cells */}
    {Array.from({ length: 9 }).flatMap((_, r) =>
      Array.from({ length: 7 }).map((_, c) => {
        const x = 14 + c * 24.5
        const y = 14 + r * 19
        const isWater = (r === 3 || r === 4 || r === 5) && c !== 0 && c !== 3 && c !== 6
        const isTrap = (r === 0 || r === 8) && (c === 2 || c === 4)
        const isDen = (r === 0 || r === 8) && c === 3
        let fill = '#e8c170'
        if (isWater) fill = '#6ea8d6'
        else if (isTrap) fill = '#c8a26a'
        else if (isDen) fill = '#4a3a2a'
        else if ((r + c) % 2 === 1) fill = '#d4a956'
        return <rect key={`${r}-${c}`} x={x} y={y} width="24.5" height="19" fill={fill} opacity={isWater ? 0.6 : 1} />
      })
    )}
    <g fontFamily='"Noto Serif SC", serif' fontSize="11" fontWeight="bold" textAnchor="middle">
      <text x="38" y="180" fill="#1a1410">狮</text>
      <text x="62" y="180" fill="#1a1410">虎</text>
      <text x="159" y="180" fill="#1a1410">象</text>
    </g>
    <g fontFamily='"Noto Serif SC", serif' fontSize="11" fontWeight="bold" textAnchor="middle">
      <text x="38" y="32" fill="#fafafa">狮</text>
      <text x="62" y="32" fill="#fafafa">虎</text>
      <text x="159" y="32" fill="#fafafa">象</text>
    </g>
    <text x="86" y="180" fontSize="14" fontFamily='"Noto Serif SC", serif' fill="#b23a48" textAnchor="middle" fontWeight="bold">营</text>
    <text x="86" y="32" fontSize="14" fontFamily='"Noto Serif SC", serif' fill="#b23a48" textAnchor="middle" fontWeight="bold">营</text>
  </svg>
)

// ─────────────────── Junqi (军棋) ────────────────────────────
export const JunqiIllustration: FC<IllustrationProps> = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} preserveAspectRatio="xMidYMid meet">
    <Defs id="jq" />
    <rect x="6" y="6" width="188" height="188" rx="4" fill={`url(#woodDark-jq)`} />
    <rect x="14" y="14" width="172" height="172" rx="2" fill={`url(#wood-jq)`} />
    {Array.from({ length: 4 }).flatMap((_, r) =>
      Array.from({ length: 6 }).map((_, c) => {
        const x = 14 + c * 28.6
        const y = 14 + r * 43
        const dark = (r + c) % 2 === 1
        return <rect key={`${r}-${c}`} x={x} y={y} width="28.6" height="43" fill={dark ? '#6b3a1b' : '#e8c170'} stroke="#2a1a04" strokeWidth="0.3" />
      })
    )}
    <g fontFamily='"Noto Serif SC", serif' fontSize="16" fontWeight="bold" textAnchor="middle">
      <text x="28" y="40" fill="#fafafa">旗</text>
      <text x="57" y="40" fill="#fafafa">雷</text>
      <text x="115" y="40" fill="#fafafa">工</text>
      <text x="144" y="40" fill="#fafafa">团</text>
      <text x="172" y="40" fill="#fafafa">师</text>
      <text x="201" y="40" fill="#fafafa">司</text>
    </g>
    <g fontFamily='"Noto Serif SC", serif' fontSize="16" fontWeight="bold" textAnchor="middle">
      <text x="86" y="85" fill="#fafafa">军</text>
      <text x="172" y="85" fill="#fafafa">司</text>
    </g>
    <g fontFamily='"Noto Serif SC", serif' fontSize="16" fontWeight="bold" textAnchor="middle">
      <text x="28" y="180" fill="#1a1410">司</text>
      <text x="57" y="180" fill="#1a1410">师</text>
      <text x="86" y="180" fill="#1a1410">团</text>
      <text x="115" y="180" fill="#1a1410">工</text>
      <text x="144" y="180" fill="#1a1410">雷</text>
      <text x="172" y="180" fill="#1a1410">旗</text>
    </g>
    <g fontFamily='"Noto Serif SC", serif' fontSize="16" fontWeight="bold" textAnchor="middle">
      <text x="28" y="135" fill="#1a1410">司</text>
      <text x="115" y="135" fill="#1a1410">团</text>
    </g>
  </svg>
)

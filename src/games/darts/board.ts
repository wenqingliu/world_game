import Phaser from 'phaser'
import type { DartScore } from './types'

/** Standard dartboard segment order, starting at the top going clockwise. */
export const SEGMENTS = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
]

export const R_OUTER = 200
export const R_DOUBLE_OUTER = 195
export const R_DOUBLE_INNER = 185
export const R_TRIPLE_OUTER = 125
export const R_TRIPLE_INNER = 112
export const R_BULL_OUTER = 15
export const R_BULL_INNER = 7

const SLICE_ANGLE = (Math.PI * 2) / 20

/**
 * Compute the score for a dart at world coordinates (x, y),
 * with the dartboard center at (cx, cy). Pure geometry; the dartboard
 * uses our R_* radii above.
 */
export function scoreDart(
  x: number,
  y: number,
  cx: number,
  cy: number,
): DartScore {
  const dx = x - cx
  const dy = y - cy
  const dist = Math.sqrt(dx * dx + dy * dy)

  if (dist > R_DOUBLE_OUTER) {
    return {
      value: 0,
      base: 0,
      multiplier: 1,
      isBull: false,
      isDouble: false,
      isTriple: false,
      isMiss: true,
    }
  }

  if (dist <= R_BULL_INNER) {
    return {
      value: 50,
      base: 50,
      multiplier: 1,
      isBull: true,
      isDouble: false,
      isTriple: false,
      isMiss: false,
    }
  }
  if (dist <= R_BULL_OUTER) {
    return {
      value: 25,
      base: 25,
      multiplier: 1,
      isBull: true,
      isDouble: false,
      isTriple: false,
      isMiss: false,
    }
  }

  let isDouble = false
  let isTriple = false
  if (dist >= R_TRIPLE_INNER && dist <= R_TRIPLE_OUTER) isTriple = true
  else if (dist >= R_DOUBLE_INNER && dist <= R_DOUBLE_OUTER) isDouble = true

  const multiplier: 1 | 2 | 3 = isDouble ? 2 : isTriple ? 3 : 1

  // Determine segment. 0 = 20 (top), going clockwise.
  let angle = Math.atan2(dy, dx) + Math.PI / 2
  if (angle < 0) angle += Math.PI * 2
  const segmentIndex = Math.floor(angle / SLICE_ANGLE) % 20
  const base = SEGMENTS[segmentIndex]!

  return {
    value: base * multiplier,
    base,
    multiplier,
    isBull: false,
    isDouble,
    isTriple,
    isMiss: false,
  }
}

/** Generate a random throw within the board, biased toward the bullseye. */
export function randomThrow(): { x: number; y: number; score: DartScore } {
  // Exponential falloff — most darts cluster near center, some scatter
  const u1 = Math.max(0.0001, Math.random())
  const r = Math.sqrt(-2 * Math.log(u1)) * 55
  const angle = Math.random() * Math.PI * 2
  const x = Math.cos(angle) * Math.min(r, R_DOUBLE_OUTER - 1)
  const y = Math.sin(angle) * Math.min(r, R_DOUBLE_OUTER - 1)
  return { x, y, score: scoreDart(x, y, 0, 0) }
}

/** Draw the dartboard into a Phaser Graphics object centered at (cx, cy). */
export function drawDartboard(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
): void {
  // Outer dark surround
  g.fillStyle(0x1a0e02, 1)
  g.fillCircle(cx, cy, R_OUTER + 4)
  g.lineStyle(2, 0x4a2a0a, 1)
  g.strokeCircle(cx, cy, R_OUTER + 4)

  // 20 slices
  for (let i = 0; i < 20; i++) {
    const startAngle = -Math.PI / 2 + i * SLICE_ANGLE
    const endAngle = startAngle + SLICE_ANGLE
    const singleColor = i % 2 === 0 ? 0xfafafa : 0x1a1a1a
    const ringColor = i % 2 === 0 ? 0xe85a4f : 0x5db85d

    // Single area (between triple inner and double inner)
    g.fillStyle(singleColor, 1)
    g.beginPath()
    g.moveTo(
      cx + Math.cos(startAngle) * R_BULL_OUTER,
      cy + Math.sin(startAngle) * R_BULL_OUTER,
    )
    g.arc(cx, cy, R_BULL_OUTER, startAngle, endAngle, false)
    g.lineTo(
      cx + Math.cos(endAngle) * R_DOUBLE_INNER,
      cy + Math.sin(endAngle) * R_DOUBLE_INNER,
    )
    g.arc(cx, cy, R_DOUBLE_INNER, endAngle, startAngle, true)
    g.closePath()
    g.fillPath()

    // Triple ring
    g.fillStyle(ringColor, 1)
    g.beginPath()
    g.moveTo(
      cx + Math.cos(startAngle) * R_TRIPLE_INNER,
      cy + Math.sin(startAngle) * R_TRIPLE_INNER,
    )
    g.arc(cx, cy, R_TRIPLE_INNER, startAngle, endAngle, false)
    g.lineTo(
      cx + Math.cos(endAngle) * R_TRIPLE_OUTER,
      cy + Math.sin(endAngle) * R_TRIPLE_OUTER,
    )
    g.arc(cx, cy, R_TRIPLE_OUTER, endAngle, startAngle, true)
    g.closePath()
    g.fillPath()

    // Double ring
    g.fillStyle(ringColor, 1)
    g.beginPath()
    g.moveTo(
      cx + Math.cos(startAngle) * R_DOUBLE_INNER,
      cy + Math.sin(startAngle) * R_DOUBLE_INNER,
    )
    g.arc(cx, cy, R_DOUBLE_INNER, startAngle, endAngle, false)
    g.lineTo(
      cx + Math.cos(endAngle) * R_DOUBLE_OUTER,
      cy + Math.sin(endAngle) * R_DOUBLE_OUTER,
    )
    g.arc(cx, cy, R_DOUBLE_OUTER, endAngle, startAngle, true)
    g.closePath()
    g.fillPath()
  }

  // Bullseye
  g.fillStyle(0x5db85d, 1)
  g.fillCircle(cx, cy, R_BULL_OUTER)
  g.fillStyle(0xe85a4f, 1)
  g.fillCircle(cx, cy, R_BULL_INNER)

  // Wire dividers
  g.lineStyle(0.8, 0x999999, 0.6)
  for (let i = 0; i < 20; i++) {
    const angle = -Math.PI / 2 + i * SLICE_ANGLE
    g.lineBetween(
      cx + Math.cos(angle) * R_BULL_OUTER,
      cy + Math.sin(angle) * R_BULL_OUTER,
      cx + Math.cos(angle) * R_OUTER,
      cy + Math.sin(angle) * R_OUTER,
    )
  }
  g.strokeCircle(cx, cy, R_DOUBLE_INNER)
  g.strokeCircle(cx, cy, R_DOUBLE_OUTER)
  g.strokeCircle(cx, cy, R_TRIPLE_INNER)
  g.strokeCircle(cx, cy, R_TRIPLE_OUTER)
}

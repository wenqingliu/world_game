import type { Tile } from './types'
import { canPlace, isDouble, tileValue } from './domino'

export interface ChainState {
  tiles: Tile[]
  leftEnd: number
  rightEnd: number
}

export type TileOrientation = 'match-a' | 'match-b'

/**
 * Greedy AI: prefer higher-value tiles (more likely to match),
 * prefer doubles (versatile), else first valid move.
 */
export function aiMove(
  hand: Tile[],
  chain: ChainState,
): { tile: Tile; side: 'left' | 'right'; orientation: TileOrientation } | null {
  const candidates: Array<{ tile: Tile; side: 'left' | 'right'; orientation: TileOrientation; score: number }> = []
  for (const t of hand) {
    const left = canPlace(t, chain.leftEnd)
    if (left) {
      candidates.push({ tile: t, side: 'left', orientation: left, score: tileValue(t) + (isDouble(t) ? 1 : 0) })
    }
    const right = canPlace(t, chain.rightEnd)
    if (right) {
      candidates.push({ tile: t, side: 'right', orientation: right, score: tileValue(t) + (isDouble(t) ? 1 : 0) })
    }
  }
  if (candidates.length === 0) return null
  candidates.sort((a, b) => b.score - a.score)
  return candidates[0]!
}

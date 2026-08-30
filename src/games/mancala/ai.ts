import type { MancalaState } from './types'
import { sow } from './mancala'

/**
 * Greedy AI: try each of AI's non-empty pits, simulate the move,
 * pick the one that maximizes AI store - player store.
 */
export function aiChoose(state: MancalaState): number {
  let best = -1
  let bestScore = -Infinity
  for (let p = 7; p <= 12; p++) {
    if (state.pits[p] === 0) continue
    const next = sow(state, p)
    const score = next.pits[13]! - next.pits[6]! + (next.lastCapture > 0 ? 3 : 0)
    if (score > bestScore) {
      bestScore = score
      best = p
    }
  }
  return best
}

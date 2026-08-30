import { type Card, type HanafudaState, handOf, scoreOf } from './types'

/**
 * Greedy AI: pick a hand card that maximizes captured points over the rest of the game.
 * Simple heuristic.
 */
export function aiPickHandCard(state: HanafudaState, monthMatches: Record<number, Card[]>): Card {
  const hand = handOf(state, 1)
  if (hand.length === 0) return hand[0]!
  // prefer playing a card that has matches on field
  const candidates = hand.filter((c) => (monthMatches[c.month]?.length ?? 0) > 0)
  if (candidates.length > 0) {
    // pick the one that maximizes combined points (card + matched)
    let best = candidates[0]!
    let bestScore = -1
    for (const c of candidates) {
      const matches = monthMatches[c.month] ?? []
      const total = c.points + matches.reduce((a, b) => a + b.points, 0)
      if (total > bestScore) {
        bestScore = total
        best = c
      }
    }
    return best
  }
  // no match — play the lowest-value card
  return [...hand].sort((a, b) => a.points - b.points)[0]!
}

export function aiPickFieldCard(matches: Card[]): Card {
  // pick the highest-value match
  if (matches.length === 0) return matches[0]!
  return [...matches].sort((a, b) => b.points - a.points)[0]!
}

export function aiHandScore(state: HanafudaState): number {
  return scoreOf(state.p1)
}

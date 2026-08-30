import { type BackgammonState, type Move, possibleMoves, applyMove } from './types'

/**
 * 1-ply greedy AI: prefers bear-off, then hitting, then advancing.
 */
export function aiMove(state: BackgammonState): Move | null {
  const moves = possibleMoves(state, state.current)
  if (moves.length === 0) return null
  const scored = moves.map((m) => {
    let score = 0
    if (m.to === 'off') {
      score += 100
    } else {
      // try a clone to detect hits
      const trial: BackgammonState = JSON.parse(JSON.stringify(state))
      applyMove(trial, m)
      const opp = state.current === 0 ? 1 : 0
      if (trial.bar[opp]! > (state.bar[opp] ?? 0)) score += 50
      if (typeof m.from === 'number') {
        const dest = m.to as number
        if (state.current === 0) score += (24 - dest) * 0.2
        else score += dest * 0.2
      }
    }
    score += m.die * 0.5
    return { m, score }
  })
  scored.sort((a, b) => b.score - a.score)
  // top-k random
  const top = scored.slice(0, Math.min(3, scored.length))
  return top[Math.floor(Math.random() * top.length)]!.m
}

import type { Board, PieceColor, Position } from './types'
import { getReachable, distToGoal, isJump } from './board'

/**
 * Greedy AI: for each of AI's pieces, look at every reachable cell'
 * (single steps + chain jumps), score the move by how much it reduces
 * the distance to the goal triangle, with a small bonus for jumps.
 * Pick the best.
 */
export function aiMove(
  board: Board,
  aiColor: PieceColor,
  goal: Position[],
): { from: Position; to: Position } | null {
  let bestMove: { from: Position; to: Position } | null = null
  let bestScore = -Infinity

  for (const [key, piece] of board) {
    if (piece !== aiColor) continue
    const from = { col: parseInt(key.split(',')[0]!, 10), row: parseInt(key.split(',')[1]!, 10) }
    const reachable = getReachable(from, board)

    for (const to of reachable) {
      const before = distToGoal(from, goal)
      const after = distToGoal(to, goal)
      const improvement = before - after
      const jumpBonus = isJump(from, to) ? 0.5 : 0
      const score = improvement + jumpBonus
      if (score > bestScore) {
        bestScore = score
        bestMove = { from, to }
      }
    }
  }

  return bestMove
}

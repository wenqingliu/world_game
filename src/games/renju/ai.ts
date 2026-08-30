import { BOARD_SIZE, type Board, type Stone } from './types'

const inBounds = (c: number, r: number) =>
  c >= 0 && c < BOARD_SIZE && r >= 0 && r < BOARD_SIZE

/**
 * Pattern scores — calibrated so a single open-four or two open-threes
 * beats almost any combination of lower patterns. This is the standard
 * "threat-space" heuristic used in classic gomoku engines.
 */
const SCORES = {
  WIN: 10_000_000,
  OPEN_FOUR: 100_000,   // _XXXX_  (unblockable — wins next move)
  FOUR: 10_000,         // OXXXX_ or _XXXXO
  OPEN_THREE: 5_000,    // _XXX_   (forces a four on next move)
  THREE: 500,           // OXXX_ or _XXXO
  OPEN_TWO: 200,        // _XX_
  TWO: 20,              // OXX_ or _XXO
  ONE: 1,
} as const

interface LineInfo {
  count: number
  openEnds: number
}

/**
 * Evaluate the line that would pass through (col,row) in direction (dc,dr)
 * IF a stone of `player` were placed there. Returns the contiguous run of
 * player stones (including the new one) and how many of the run's two ends'
 * are open (empty + not blocked by opponent or board edge).
 */
function evalDirection(
  board: Board,
  col: number,
  row: number,
  dc: number,
  dr: number,
  player: Stone,
): LineInfo {
  let count = 1 // hypothetical stone at (col,row)
  let openEnds = 0

  // forward
  let fOpen = false
  for (let k = 1; k < 5; k++) {
    const c = col + dc * k
    const r = row + dr * k
    if (!inBounds(c, r)) break
    const cell = board[c]?.[r]
    if (cell === player) count++
    else if (cell === null) { fOpen = true; break }
    else break // opponent blocks
  }

  // backward
  let bOpen = false
  for (let k = 1; k < 5; k++) {
    const c = col - dc * k
    const r = row - dr * k
    if (!inBounds(c, r)) break
    const cell = board[c]?.[r]
    if (cell === player) count++
    else if (cell === null) { bOpen = true; break }
    else break
  }

  if (fOpen) openEnds++
  if (bOpen) openEnds++

  return { count, openEnds }
}

function directionScore(info: LineInfo): number {
  const { count, openEnds } = info
  if (count >= 5) return SCORES.WIN
  if (count === 4 && openEnds === 2) return SCORES.OPEN_FOUR
  if (count === 4 && openEnds === 1) return SCORES.FOUR
  if (count === 3 && openEnds === 2) return SCORES.OPEN_THREE
  if (count === 3 && openEnds === 1) return SCORES.THREE
  if (count === 2 && openEnds === 2) return SCORES.OPEN_TWO
  if (count === 2 && openEnds === 1) return SCORES.TWO
  if (count === 1 && openEnds === 2) return SCORES.ONE
  return 0
}

/**
 * Score a placement at (col,row) for `player` against the CURRENT board
 * (the cell itself must be empty). Sums pattern scores across all 4
 * directions through that cell.
 */
export function evaluatePosition(
  board: Board,
  col: number,
  row: number,
  player: Stone,
): number {
  if (board[col]?.[row] !== null) return -1
  const dirs: Array<[number, number]> = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ]
  let total = 0
  for (const [dc, dr] of dirs) {
    const info = evalDirection(board, col, row, dc, dr, player)
    total += directionScore(info)
  }
  return total
}

/**
 * Find the best move for `aiPlayer` using a 1-ply max-attack-or-defend
 * strategy with center-bias tiebreak. Order of priority:
 *   1. Take an immediate win if available.
 *   2. Block an opponent immediate win.
 *   3. Otherwise pick the cell with max(offense, defense) — i.e. either
 *      the best attack move or the most critical block, whichever is
 *      more urgent. Center bias breaks ties.
 */
export function findBestMove(
  board: Board,
  aiPlayer: Stone,
  opponent: Stone,
): { col: number; row: number } | null {
  // 1. Immediate win
  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[c]?.[r] !== null) continue
      if (evaluatePosition(board, c, r, aiPlayer) >= SCORES.WIN) {
        return { col: c, row: r }
      }
    }
  }

  // 2. Block opponent immediate win
  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[c]?.[r] !== null) continue
      if (evaluatePosition(board, c, r, opponent) >= SCORES.WIN) {
        return { col: c, row: r }
      }
    }
  }

  // 3. Greedy max(offense, defense) with center-bias tiebreak
  const center = (BOARD_SIZE - 1) / 2
  let best: { col: number; row: number } | null = null
  let bestScore = -Infinity

  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[c]?.[r] !== null) continue
      const off = evaluatePosition(board, c, r, aiPlayer)
      const def = evaluatePosition(board, c, r, opponent)
      const score = Math.max(off, def)

      if (score > bestScore) {
        bestScore = score
        best = { col: c, row: r }
      } else if (score === bestScore && best) {
        const curDist = Math.abs(best.col - center) + Math.abs(best.row - center)
        const newDist = Math.abs(c - center) + Math.abs(r - center)
        if (newDist < curDist) best = { col: c, row: r }
      }
    }
  }

  return best
}

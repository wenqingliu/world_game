import { BOARD_SIZE, type Board, type Stone } from './types'

const inBounds = (c: number, r: number) =>
  c >= 0 && c < BOARD_SIZE && r >= 0 && r < BOARD_SIZE

const SCORES = {
  WIN: 10_000_000,
  OPEN_FIVE: 1_000_000, // unblockable
  FIVE: 100_000,        // XXXXX_ / _XXXXX
  OPEN_FOUR: 50_000,
  FOUR: 5_000,
  OPEN_THREE: 2_000,
  THREE: 200,
  OPEN_TWO: 100,
  TWO: 10,
  ONE: 1,
} as const

interface LineInfo {
  count: number
  openEnds: number
}

function evalDirection(
  board: Board,
  col: number,
  row: number,
  dc: number,
  dr: number,
  player: Stone,
): LineInfo {
  let count = 1
  let openEnds = 0
  let fOpen = false
  for (let k = 1; k < 6; k++) {
    const c = col + dc * k
    const r = row + dr * k
    if (!inBounds(c, r)) break
    const v = board[c]?.[r]
    if (v === player) count++
    else if (v === null) { fOpen = true; break }
    else break
  }
  let bOpen = false
  for (let k = 1; k < 6; k++) {
    const c = col - dc * k
    const r = row - dr * k
    if (!inBounds(c, r)) break
    const v = board[c]?.[r]
    if (v === player) count++
    else if (v === null) { bOpen = true; break }
    else break
  }
  if (fOpen) openEnds++
  if (bOpen) openEnds++
  return { count, openEnds }
}

function directionScore(info: LineInfo): number {
  const { count, openEnds } = info
  if (count >= 6) return SCORES.WIN
  if (count === 5 && openEnds === 2) return SCORES.OPEN_FIVE
  if (count === 5 && openEnds >= 1) return SCORES.FIVE
  if (count === 4 && openEnds === 2) return SCORES.OPEN_FOUR
  if (count === 4 && openEnds === 1) return SCORES.FOUR
  if (count === 3 && openEnds === 2) return SCORES.OPEN_THREE
  if (count === 3 && openEnds === 1) return SCORES.THREE
  if (count === 2 && openEnds === 2) return SCORES.OPEN_TWO
  if (count === 2 && openEnds === 1) return SCORES.TWO
  if (count === 1 && openEnds === 2) return SCORES.ONE
  return 0
}

export function evaluatePosition(
  board: Board,
  col: number,
  row: number,
  player: Stone,
): number {
  if (board[col]?.[row] !== null) return -1
  const dirs: Array<[number, number]> = [[1, 0], [0, 1], [1, 1], [1, -1]]
  let total = 0
  for (const [dc, dr] of dirs) {
    total += directionScore(evalDirection(board, col, row, dc, dr, player))
  }
  return total
}

const opponentOf = (s: Stone): Stone => (s === 'black' ? 'white' : 'black')

export function findBestMove(
  board: Board,
  player: Stone,
): { col: number; row: number } | null {
  let best: { col: number; row: number; score: number } | null = null
  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[c]?.[r] !== null) continue
      const off = evaluatePosition(board, c, r, player)
      const def = evaluatePosition(board, c, r, opponentOf(player))
      const score = Math.max(off, def)
      if (!best || score > best.score) {
        best = { col: c, row: r, score }
      } else if (score === best.score && best) {
        const curDist = Math.abs(best.col - 7) + Math.abs(best.row - 7)
        const newDist = Math.abs(c - 7) + Math.abs(r - 7)
        if (newDist < curDist) best = { col: c, row: r, score }
      }
    }
  }
  return best ? { col: best.col, row: best.row } : null
}

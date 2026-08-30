import { BOARD_SIZE, type Board, type Stone } from './types'

const inBounds = (c: number, r: number) =>
  c >= 0 && c < BOARD_SIZE && r >= 0 && r < BOARD_SIZE

// Classic Othello position weights — corners are huge, X-squares (diagonally
// adjacent to corners) are toxic. This table is the standard one taught
// in every Othello strategy guide.
const WEIGHTS: number[][] = [
  [100, -10, 8, 6, 6, 8, -10, 100],
  [-10, -20, -4, -3, -3, -4, -20, -10],
  [8, -4, 6, 4, 4, 6, -4, 8],
  [6, -3, 4, 0, 0, 4, -3, 6],
  [6, -3, 4, 0, 0, 4, -3, 6],
  [8, -4, 6, 4, 4, 6, -4, 8],
  [-10, -20, -4, -3, -3, -4, -20, -10],
  [100, -10, 8, 6, 6, 8, -10, 100],
]

const DIRS: Array<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
]

export interface Flip {
  col: number
  row: number
}

export interface Move {
  col: number
  row: number
  flips: Flip[]
}

export function getFlips(
  board: Board,
  col: number,
  row: number,
  player: Stone,
): Flip[] {
  if (board[col]?.[row] !== null) return []
  const opponent: Stone = player === 'black' ? 'white' : 'black'
  const flips: Flip[] = []

  for (const [dc, dr] of DIRS) {
    const lineFlips: Flip[] = []
    let c = col + dc
    let r = row + dr
    while (inBounds(c, r) && board[c]?.[r] === opponent) {
      lineFlips.push({ col: c, row: r })
      c += dc
      r += dr
    }
    if (
      lineFlips.length > 0 &&
      inBounds(c, r) &&
      board[c]?.[r] === player
    ) {
      flips.push(...lineFlips)
    }
  }

  return flips
}

export function getValidMoves(board: Board, player: Stone): Move[] {
  const moves: Move[] = []
  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      const flips = getFlips(board, c, r, player)
      if (flips.length > 0) {
        moves.push({ col: c, row: r, flips })
      }
    }
  }
  return moves
}

function evaluateBoard(board: Board, player: Stone): number {
  let score = 0
  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      const cell = board[c]?.[r]
      const w = WEIGHTS[c]![r]!
      if (cell === player) score += w
      else if (cell !== null) score -= w
    }
  }
  return score
}

const opponentOf = (s: Stone): Stone => (s === 'black' ? 'white' : 'black')

/**
 * 1-ply AI: for each legal move, simulate placement + flips, score the
 * resulting board with classical position weights + mobility + corner
 * bonus. Pick max. Plays a solid intermediate game.
 */
export function findBestMove(
  board: Board,
  player: Stone,
): { col: number; row: number } | null {
  const moves = getValidMoves(board, player)
  if (moves.length === 0) return null

  let bestMove: Move = moves[0]!
  let bestScore = -Infinity

  for (const move of moves) {
    // Simulate
    const sim: Board = board.map((row) => [...row])
    sim[move.col]![move.row] = player
    for (const flip of move.flips) {
      sim[flip.col]![flip.row] = player
    }

    // Static positional value
    let score = evaluateBoard(sim, player)

    // Mobility — prefer moves that limit opponent
    const opp = opponentOf(player)
    const myMoves = getValidMoves(sim, player).length
    const oppMoves = getValidMoves(sim, opp).length
    score += (myMoves - oppMoves) * 3

    // Corner bonus (small reinforcement of the weight table)
    if (
      (move.col === 0 || move.col === BOARD_SIZE - 1) &&
      (move.row === 0 || move.row === BOARD_SIZE - 1)
    ) {
      score += 40
    }

    // Edge preference (slight)
    if (
      move.col === 0 ||
      move.col === BOARD_SIZE - 1 ||
      move.row === 0 ||
      move.row === BOARD_SIZE - 1
    ) {
      score += 5
    }

    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
  }

  return { col: bestMove.col, row: bestMove.row }
}

/** Count discs of each color on the board. */
export function scoreBoard(board: Board): { black: number; white: number } {
  let black = 0
  let white = 0
  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      const cell = board[c]?.[r]
      if (cell === 'black') black++
      else if (cell === 'white') white++
    }
  }
  return { black, white }
}

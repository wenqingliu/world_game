import type { Board, Position } from './types'

export const BOARD_SIZE = 9
export const CELL = 56
export const BOARD_OFFSET_X = 64
export const BOARD_OFFSET_Y = 100

// Player 1 (red) starting triangle — top-left, apex at (0,0)
export const P1_START: Position[] = [
  { col: 0, row: 0 },
  { col: 0, row: 1 }, { col: 1, row: 1 },
  { col: 0, row: 2 }, { col: 1, row: 2 }, { col: 2, row: 2 },
  { col: 0, row: 3 }, { col: 1, row: 3 }, { col: 2, row: 3 }, { col: 3, row: 3 },
]

// Player 2 (blue) starting triangle — bottom-right, apex at (8,8)
export const P2_START: Position[] = [
  { col: 8, row: 8 },
  { col: 7, row: 7 }, { col: 8, row: 7 },
  { col: 6, row: 6 }, { col: 7, row: 6 }, { col: 8, row: 6 },
  { col: 5, row: 5 }, { col: 6, row: 5 }, { col: 7, row: 5 }, { col: 8, row: 5 },
]

// Goal triangle is the opponent's start'
export const P1_GOAL: Position[] = P2_START
export const P2_GOAL: Position[] = P1_START

const DIRS: Array<[number, number]> = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
]

export function posKey(p: Position): string {
  return `${p.col},${p.row}`
}

export function parseKey(key: string): Position {
  const [c, r] = key.split(',').map(Number)
  return { col: c!, row: r! }
}

export function isValid(p: Position): boolean {
  return p.col >= 0 && p.col < BOARD_SIZE && p.row >= 0 && p.row < BOARD_SIZE
}

export function isInTriangle(p: Position, triangle: Position[]): boolean {
  return triangle.some((t) => t.col === p.col && t.row === p.row)
}

export function createInitialBoard(): Board {
  const board: Board = new Map()
  for (const p of P1_START) board.set(posKey(p), 'red')
  for (const p of P2_START) board.set(posKey(p), 'blue')
  return board
}

/**
 * BFS over single steps + (chain) jumps. Returns all cells reachable from
 * `start` in any number of moves (excluding start itself).
 */
export function getReachable(
  start: Position,
  board: Board,
): Position[] {
  const visited = new Set<string>([posKey(start)])
  const reachable: Position[] = []
  const queue: Position[] = [start]

  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const [dc, dr] of DIRS) {
      // Single step
      const step: Position = { col: cur.col + dc, row: cur.row + dr }
      if (isValid(step) && !board.has(posKey(step)) && !visited.has(posKey(step))) {
        visited.add(posKey(step))
        reachable.push(step)
        queue.push(step)
      }
      // Jump over an adjacent piece to empty cell beyond
      const over: Position = { col: cur.col + dc, row: cur.row + dr }
      const land: Position = { col: cur.col + 2 * dc, row: cur.row + 2 * dr }
      if (
        isValid(over) && board.has(posKey(over)) &&
        isValid(land) && !board.has(posKey(land)) &&
        !visited.has(posKey(land))
      ) {
        visited.add(posKey(land))
        reachable.push(land)
        queue.push(land)
      }
    }
  }

  return reachable
}

export function distToGoal(pos: Position, goal: Position[]): number {
  let min = Infinity
  for (const g of goal) {
    const d = Math.abs(pos.col - g.col) + Math.abs(pos.row - g.row)
    if (d < min) min = d
  }
  return min
}

export function isJump(from: Position, to: Position): boolean {
  return Math.abs(to.col - from.col) + Math.abs(to.row - from.row) >= 2
}

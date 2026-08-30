/** Simplified Xiangqi (中国象棋) - basic piece movements */

export type PieceKind = 'K' | 'A' | 'E' | 'H' | 'R' | 'C' | 'P' // 将 士 相 马 车 炮 兵
export type Side = 'r' | 'b' // red / black
export type Piece = { kind: PieceKind; side: Side } | null

export const BOARD_COLS = 9
export const BOARD_ROWS = 10

export function createInitialBoard(): Piece[][] {
  const empty: Piece[][] = Array.from({ length: BOARD_ROWS }, () =>
    Array(BOARD_COLS).fill(null),
  )
  // Black (top, row 0-4)
  const backRow: PieceKind[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R']
  for (let c = 0; c < 9; c++) empty[0]![c] = { kind: backRow[c]!, side: 'b' }
  empty[2]![1] = { kind: 'C', side: 'b' }
  empty[2]![7] = { kind: 'C', side: 'b' }
  for (let c = 0; c < 9; c += 2) empty[3]![c] = { kind: 'P', side: 'b' }
  // Red (bottom, row 5-9)
  for (let c = 0; c < 9; c += 2) empty[6]![c] = { kind: 'P', side: 'r' }
  empty[7]![1] = { kind: 'C', side: 'r' }
  empty[7]![7] = { kind: 'C', side: 'r' }
  for (let c = 0; c < 9; c++) empty[9]![c] = { kind: backRow[c]!, side: 'r' }
  return empty
}

const DIRS: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const DIAG: Array<[number, number]> = [[1, 1], [1, -1], [-1, 1], [-1, -1]]

function inBoard(c: number, r: number): boolean {
  return c >= 0 && c < BOARD_COLS && r >= 0 && r < BOARD_ROWS
}

function getMoves(
  board: Piece[][],
  c: number,
  r: number,
): Array<[number, number]> {
  const piece = board[r]?.[c]
  if (!piece) return []
  const moves: Array<[number, number]> = []
  const opp: Side = piece.side === 'r' ? 'b' : 'r'
  const tryMove = (nc: number, nr: number) => {
    if (!inBoard(nc, nr)) return false
    const target = board[nr]?.[nc]
    if (target && target.side === piece.side) return false
    moves.push([nc, nr])
    return !target
  }
  switch (piece.kind) {
    case 'K': {
      // One step orthogonal, restricted to palace (3x3)
      const isRed = piece.side === 'r'
      const rMin = isRed ? 7 : 0
      const rMax = isRed ? 9 : 2
      for (const [dc, dr] of DIRS) {
        const nc = c + dc
        const nr = r + dr
        if (nc < 3 || nc > 5 || nr < rMin || nr > rMax) continue
        tryMove(nc, nr)
      }
      // Flying general: can capture opponent's general if on same file with no pieces between'
      for (let nr = 0; nr < BOARD_ROWS; nr++) {
        if (nr === r) continue
        const target = board[nr]?.[c]
        if (target && target.kind === 'K' && target.side === opp) {
          // Check no pieces between
          const minR = Math.min(nr, r)
          const maxR = Math.max(nr, r)
          let blocked = false
          for (let rr = minR + 1; rr < maxR; rr++) {
            if (board[rr]?.[c]) {
              blocked = true
              break
            }
          }
          if (!blocked) moves.push([c, nr])
        }
      }
      break
    }
    case 'A': {
      // Diagonal one step, restricted to palace
      const isRed = piece.side === 'r'
      const rMin = isRed ? 7 : 0
      const rMax = isRed ? 9 : 2
      for (const [dc, dr] of DIAG) {
        const nc = c + dc
        const nr = r + dr
        if (nc < 3 || nc > 5 || nr < rMin || nr > rMax) continue
        tryMove(nc, nr)
      }
      break
    }
    case 'E': {
      // Elephant: 2-step diagonal, blocked at midpoint, can't cross river'
      const isRed = piece.side === 'r'
      const mySide = isRed ? r >= 5 : r <= 4
      for (const [dc, dr] of DIAG) {
        const nc = c + dc * 2
        const nr = r + dr * 2
        const mc = c + dc
        const mr = r + dr
        if (!inBoard(nc, nr)) continue
        if (!mySide && (isRed ? nr < 5 : nr > 4)) continue
        if (board[mr]?.[mc]) continue
        tryMove(nc, nr)
      }
      break
    }
    case 'H': {
      // Horse: L-shape, blocked by leg
      const hops: Array<[number, number, number, number]> = [
        [2, 1, 1, 0], [-2, 1, -1, 0], [2, -1, 1, 0], [-2, -1, -1, 0],
        [1, 2, 0, 1], [-1, 2, 0, 1], [1, -2, 0, -1], [-1, -2, 0, -1],
      ]
      for (const [dc, dr, lc, lr] of hops) {
        if (board[r + lr]?.[c + lc]) continue
        tryMove(c + dc, r + dr)
      }
      break
    }
    case 'R': {
      for (const [dc, dr] of DIRS) {
        let nc = c + dc
        let nr = r + dr
        while (inBoard(nc, nr)) {
          if (!tryMove(nc, nr)) break
          nc += dc
          nr += dr
        }
      }
      break
    }
    case 'C': {
      // Cannon: moves like rook, but must jump to capture
      for (const [dc, dr] of DIRS) {
        let nc = c + dc
        let nr = r + dr
        let jumped = false
        while (inBoard(nc, nr)) {
          const target = board[nr]?.[nc]
          if (!jumped) {
            if (!target) {
              moves.push([nc, nr])
            } else {
              jumped = true
            }
          } else if (target) {
            if (target.side !== piece.side) moves.push([nc, nr])
            break
          }
          nc += dc
          nr += dr
        }
      }
      break
    }
    case 'P': {
      // Soldier: forward, after crossing river can also move sideways
      const isRed = piece.side === 'r'
      const crossed = isRed ? r <= 4 : r >= 5
      const forward: Array<[number, number]> = isRed ? [[0, -1]] : [[0, 1]]
      if (crossed) {
        forward.push([-1, 0], [1, 0])
      }
      for (const [dc, dr] of forward) {
        tryMove(c + dc, r + dr)
      }
      break
    }
  }
  return moves
}

export { getMoves, DIRS, inBoard }

import type { Piece, Side } from './types'

export const BOARD_SIZE = 9

export function createInitialBoard(): Piece[][] {
  const empty: Piece[][] = Array.from({ length: BOARD_SIZE }, () =>
    Array(BOARD_SIZE).fill(null),
  )
  // Back row (rank 0)
  empty[0]![0] = { kind: 'L', side: 'g', promoted: false }
  empty[0]![1] = { kind: 'N', side: 'g', promoted: false }
  empty[0]![2] = { kind: 'S', side: 'g', promoted: false }
  empty[0]![3] = { kind: 'G', side: 'g', promoted: false }
  empty[0]![4] = { kind: 'K', side: 'g', promoted: false }
  empty[0]![5] = { kind: 'G', side: 'g', promoted: false }
  empty[0]![6] = { kind: 'S', side: 'g', promoted: false }
  empty[0]![7] = { kind: 'N', side: 'g', promoted: false }
  empty[0]![8] = { kind: 'L', side: 'g', promoted: false }
  // Bishop and Rook (rank 1)
  empty[1]![1] = { kind: 'B', side: 'g', promoted: false }
  empty[1]![7] = { kind: 'R', side: 'g', promoted: false }
  // Pawns (rank 2)
  for (let c = 0; c < 9; c++) empty[2]![c] = { kind: 'P', side: 'g', promoted: false }
  // Sente (player) - mirror on bottom
  empty[8]![0] = { kind: 'L', side: 's', promoted: false }
  empty[8]![1] = { kind: 'N', side: 's', promoted: false }
  empty[8]![2] = { kind: 'S', side: 's', promoted: false }
  empty[8]![3] = { kind: 'G', side: 's', promoted: false }
  empty[8]![4] = { kind: 'K', side: 's', promoted: false }
  empty[8]![5] = { kind: 'G', side: 's', promoted: false }
  empty[8]![6] = { kind: 'S', side: 's', promoted: false }
  empty[8]![7] = { kind: 'N', side: 's', promoted: false }
  empty[8]![8] = { kind: 'L', side: 's', promoted: false }
  empty[7]![7] = { kind: 'B', side: 's', promoted: false }
  empty[7]![1] = { kind: 'R', side: 's', promoted: false }
  for (let c = 0; c < 9; c++) empty[6]![c] = { kind: 'P', side: 's', promoted: false }
  return empty
}

const DIRS: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const DIAG: Array<[number, number]> = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
// Direction sign: sente moves up (decreasing row), gote moves down (increasing row)
const FORWARD: Record<Side, number> = { s: -1, g: 1 }

function inBoard(c: number, r: number): boolean {
  return c >= 0 && c < BOARD_SIZE && r >= 0 && r < BOARD_SIZE
}

function isPromoteZone(side: Side, r: number): boolean {
  return side === 's' ? r <= 2 : r >= 6
}

function canPromote(piece: NonNullable<Piece>, fromR: number, toR: number): boolean {
  if (piece.promoted) return false
  if (piece.kind === 'K' || piece.kind === 'G') return false
  const side = piece.side
  return isPromoteZone(side, fromR) || isPromoteZone(side, toR)
}

export function getMoves(
  board: Piece[][],
  c: number,
  r: number,
): Array<[number, number, boolean]> {
  const piece = board[r]?.[c]
  if (!piece) return []
  const moves: Array<[number, number, boolean]> = []
  const f = FORWARD[piece.side]
  const tryMove = (nc: number, nr: number) => {
    if (!inBoard(nc, nr)) return false
    const target = board[nr]?.[nc]
    if (target && target.side === piece.side) return false
    moves.push([nc, nr, false])
    return !target
  }
  const tryPromoteMove = (nc: number, nr: number) => {
    if (!inBoard(nc, nr)) return false
    const target = board[nr]?.[nc]
    if (target && target.side === piece.side) return false
    const canProm = canPromote(piece, r, nr)
    moves.push([nc, nr, canProm])
    return !target
  }
  if (piece.promoted) {
    // Gold-like moves (for promoted pieces)
    const goldDirs = [...DIRS, [1, f] as [number, number], [-1, f] as [number, number]]
    for (const [dc, dr] of goldDirs) {
      tryMove(c + dc, r + dr)
    }
  } else {
    switch (piece.kind) {
      case 'K': {
        for (const [dc, dr] of [...DIRS, ...DIAG]) tryMove(c + dc, r + dr)
        break
      }
      case 'G': {
        for (const [dc, dr] of [...DIRS, [1, f] as [number, number], [-1, f] as [number, number]]) {
          tryMove(c + dc, r + dr)
        }
        break
      }
      case 'S': {
        for (const [dc, dr] of DIAG) tryPromoteMove(c + dc, r + dr)
        tryMove(c, r + f) // forward
        break
      }
      case 'N': {
        tryPromoteMove(c - 1, r + 2 * f)
        tryPromoteMove(c + 1, r + 2 * f)
        break
      }
      case 'L': {
        let nr = r + f
        while (inBoard(c, nr)) {
          if (!tryPromoteMove(c, nr)) break
          nr += f
        }
        break
      }
      case 'B': {
        for (const [dc, dr] of DIAG) {
          let nc = c + dc
          let nr = r + dr
          while (inBoard(nc, nr)) {
            if (!tryPromoteMove(nc, nr)) break
            nc += dc
            nr += dr
          }
        }
        break
      }
      case 'R': {
        for (const [dc, dr] of DIRS) {
          let nc = c + dc
          let nr = r + dr
          while (inBoard(nc, nr)) {
            if (!tryPromoteMove(nc, nr)) break
            nc += dc
            nr += dr
          }
        }
        break
      }
      case 'P': {
        tryPromoteMove(c, r + f)
        break
      }
    }
  }
  return moves
}

export { canPromote, isPromoteZone, inBoard }

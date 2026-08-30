import type { Board, StoneColor } from './types'

export const BOARD_SIZE = 9

export function createBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array<StoneColor>(BOARD_SIZE).fill(null),
  )
}

/** Return a copy of the board with the move applied and captures resolved. */
export function applyMove(
  board: Board,
  col: number,
  row: number,
  color: 'black' | 'white',
): { board: Board; captures: number; suicide: boolean } {
  if (board[col]?.[row] !== null) return { board, captures: 0, suicide: false }
  const newBoard: Board = board.map((r) => r.slice())
  newBoard[col]![row] = color
  const opp: 'black' | 'white' = color === 'black' ? 'white' : 'black'
  let captures = 0
  // Check opponent's groups adjacent to the new stone'
  const visited = new Set<string>()
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Array<[number, number]>) {
    const c = col + dc
    const r = row + dr
    if (c < 0 || c >= BOARD_SIZE || r < 0 || r >= BOARD_SIZE) continue
    if (newBoard[c]?.[r] !== opp) continue
    const key = `${c},${r}`
    if (visited.has(key)) continue
    const group: Array<[number, number]> = []
    const queue: Array<[number, number]> = [[c, r]]
    const seen = new Set<string>([key])
    while (queue.length > 0) {
      const [cc, rr] = queue.shift()!
      group.push([cc, rr])
      for (const [ddc, ddr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Array<[number, number]>) {
        const nc = cc + ddc
        const nr = rr + ddr
        if (nc < 0 || nc >= BOARD_SIZE || nr < 0 || nr >= BOARD_SIZE) continue
        const k = `${nc},${nr}`
        if (seen.has(k)) continue
        seen.add(k)
        if (newBoard[nc]?.[nr] === opp) queue.push([nc, nr])
      }
    }
    // Check if group has liberties
    let hasLiberty = false
    for (const [gc, gr] of group) {
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Array<[number, number]>) {
        const nc = gc + dc
        const nr = gr + dr
        if (nc < 0 || nc >= BOARD_SIZE || nr < 0 || nr >= BOARD_SIZE) continue
        if (newBoard[nc]?.[nr] === null) {
          hasLiberty = true
          break
        }
      }
      if (hasLiberty) break
    }
    if (!hasLiberty) {
      // Remove the group
      for (const [gc, gr] of group) {
        newBoard[gc]![gr] = null
        captures++
      }
    }
    for (const [gc, gr] of group) visited.add(`${gc},${gr}`)
  }
  // Check suicide (placed stone has no liberties)
  const myGroup: Array<[number, number]> = []
  const seen = new Set<string>([`${col},${row}`])
  const queue: Array<[number, number]> = [[col, row]]
  while (queue.length > 0) {
    const [cc, rr] = queue.shift()!
    myGroup.push([cc, rr])
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Array<[number, number]>) {
      const nc = cc + dc
      const nr = rr + dr
      if (nc < 0 || nc >= BOARD_SIZE || nr < 0 || nr >= BOARD_SIZE) continue
      const k = `${nc},${nr}`
      if (seen.has(k)) continue
      seen.add(k)
      if (newBoard[nc]?.[nr] === color) queue.push([nc, nr])
    }
  }
  let myHasLib = false
  for (const [gc, gr] of myGroup) {
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Array<[number, number]>) {
      const nc = gc + dc
      const nr = gr + dr
      if (nc < 0 || nc >= BOARD_SIZE || nr < 0 || nr >= BOARD_SIZE) continue
      if (newBoard[nc]?.[nr] === null) {
        myHasLib = true
        break
      }
    }
    if (myHasLib) break
  }
  if (!myHasLib) {
    // Undo and mark as suicide (illegal)
    return { board, captures: 0, suicide: true }
  }
  return { board: newBoard, captures, suicide: false }
}

/** Score = territory (empty regions surrounded by one color) + captures. */
export function scoreBoard(board: Board, captures: { black: number; white: number }): { black: number; white: number } {
  const scores = { black: captures.black, white: captures.white }
  const visited = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false))
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (visited[c]?.[r] || board[c]?.[r] !== null) continue
      // BFS empty region
      const region: Array<[number, number]> = []
      const queue: Array<[number, number]> = [[c, r]]
      const seen = new Set<string>([`${c},${r}`])
      visited[c]![r] = true
      let owner: StoneColor = null
      while (queue.length > 0) {
        const [cc, rr] = queue.shift()!
        region.push([cc, rr])
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as Array<[number, number]>) {
          const nc = cc + dc
          const nr = rr + dr
          if (nc < 0 || nc >= BOARD_SIZE || nr < 0 || nr >= BOARD_SIZE) continue
          const k = `${nc},${nr}`
          if (seen.has(k)) continue
          const v = board[nc]?.[nr]
          if (v === null) {
            seen.add(k)
            visited[nc]![nr] = true
            queue.push([nc, nr])
          } else if (owner === null) {
            owner = v
          } else if (owner !== v && owner !== null) {
            owner = 'mixed' as any
          }
        }
      }
      if (owner === 'black') scores.black += region.length
      else if (owner === 'white') scores.white += region.length
    }
  }
  return scores
}

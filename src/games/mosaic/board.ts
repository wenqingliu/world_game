import { type Tile, BOARD_ROWS, BOARD_COLS, COLORS } from './types'

/**
 * Mosaic / 记忆翻牌 — 双人对战
 * 36 格 = 18 对颜色；轮番翻两张，相同 → 记分并继续；不同 → 翻回换人。
 */
export function makeBoard(): Tile[] {
  const cells = BOARD_ROWS * BOARD_COLS
  const tiles: Tile[] = []
  const colorIds: number[] = []
  for (let i = 0; i < cells / 2; i++) {
    const c = COLORS[i % COLORS.length]!
    colorIds.push(c, c)
  }
  // shuffle
  for (let i = colorIds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[colorIds[i], colorIds[j]] = [colorIds[j]!, colorIds[i]!]
  }
  for (let i = 0; i < cells; i++) {
    tiles.push({
      id: i,
      row: Math.floor(i / BOARD_COLS),
      col: i % BOARD_COLS,
      color: colorIds[i]!,
      revealed: false,
    })
  }
  return tiles
}

export interface MemoryState {
  board: Tile[]
  firstPick: number | null
  secondPick: number | null
  /** which player currently has the turn (0 or 1) */
  current: 0 | 1
  scores: [number, number]
  /** who owns each matched pair (by tile id) */
  ownedBy: Record<number, 0 | 1>
  busy: boolean
  finished: boolean
  lockUntil: number
}

export function newMemoryState(): MemoryState {
  return {
    board: makeBoard(),
    firstPick: null,
    secondPick: null,
    current: 0,
    scores: [0, 0],
    ownedBy: {},
    busy: false,
    finished: false,
    lockUntil: 0,
  }
}

export function pickTile(state: MemoryState, tileId: number, now: number): {
  matched: boolean
  changedPlayer: boolean
  finished: boolean
} {
  if (state.finished || state.busy) return { matched: false, changedPlayer: false, finished: false }
  if (state.board[tileId]!.revealed) return { matched: false, changedPlayer: false, finished: false }
  if (state.firstPick === tileId) return { matched: false, changedPlayer: false, finished: false }

  const board = state.board
  if (state.firstPick === null) {
    state.firstPick = tileId
    board[tileId]!.revealed = true
    return { matched: false, changedPlayer: false, finished: false }
  }
  // second pick
  state.secondPick = tileId
  board[tileId]!.revealed = true
  const a = board[state.firstPick]!
  const b = board[tileId]!
  if (a.color === b.color) {
    state.scores[state.current]!++
    state.ownedBy[state.firstPick] = state.current
    state.ownedBy[tileId] = state.current
    state.firstPick = null
    state.secondPick = null
    if (Object.keys(state.ownedBy).length === board.length) {
      state.finished = true
      return { matched: true, changedPlayer: false, finished: true }
    }
    return { matched: true, changedPlayer: false, finished: false }
  }
  // mismatch — flip back, change player
  state.busy = true
  state.lockUntil = now + 700
  return { matched: false, changedPlayer: true, finished: false }
}

export function resolveMismatches(state: MemoryState, now: number) {
  if (!state.busy) return
  if (now < state.lockUntil) return
  if (state.firstPick === null || state.secondPick === null) return
  const a = state.board[state.firstPick]!
  const b = state.board[state.secondPick]!
  a.revealed = false
  b.revealed = false
  state.firstPick = null
  state.secondPick = null
  state.current = state.current === 0 ? 1 : 0
  state.busy = false
}

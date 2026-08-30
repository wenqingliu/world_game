export type GameMode = 'PvP' | 'PvAI'

export interface Tile {
  id: number
  row: number
  col: number
  color: number
  revealed: boolean
}

export const BOARD_ROWS = 6
export const BOARD_COLS = 6
export const TOTAL_PAIRS = 18
export const COLORS = [0xe85a4f, 0xf4cc4a, 0x3a8fd6, 0x5db85d, 0xb16cba, 0x1a1a1a, 0xfafafa, 0x6b3a1b, 0x00b8a9]

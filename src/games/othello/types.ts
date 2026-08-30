export const BOARD_SIZE = 8
export const CELL = 70

export type Stone = 'black' | 'white'
export type Cell = Stone | null
export type Board = Cell[][] // board[col][row]
export type GameMode = 'PvP' | 'PvAI'

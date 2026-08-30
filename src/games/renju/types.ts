export const BOARD_SIZE = 15
export const CELL = 40

export type Stone = 'black' | 'white'
export type Cell = Stone | null
export type Board = Cell[][] // board[col][row]
export type GameMode = 'PvP' | 'PvAI'

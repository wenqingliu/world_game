export type GameMode = 'PvP' | 'PvAI'
export type StoneColor = 'black' | 'white' | null

export type Board = StoneColor[][]

export interface GoState {
  board: Board
  current: 'black' | 'white'
  passes: number
  captures: { black: number; white: number }
  gameOver: boolean
  lastMove: { col: number; row: number } | null
}

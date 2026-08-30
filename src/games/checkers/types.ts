export type PieceColor = 'red' | 'blue'
export type GameMode = 'PvP' | 'PvAI'

export interface Position {
  col: number
  row: number
}

export type Board = Map<string, PieceColor>

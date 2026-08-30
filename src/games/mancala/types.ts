export type GameMode = 'PvP' | 'PvAI'
export type Side = 'p' | 'ai'

export interface MancalaState {
  /** 14 pits: 0-5 player, 6 player store, 7-12 AI, 13 AI store */
  pits: number[]
  current: Side
  gameOver: boolean
  lastCapture: number
}

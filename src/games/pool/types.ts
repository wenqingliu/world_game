export type GameMode = 'PvP' | 'PvAI'

export type BallKind = 'cue' | 'solid' | 'stripe' | 'eight'
export type BallNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15

export interface Ball {
  id: string
  kind: BallKind
  number: BallNumber
  color: number
  x: number
  y: number
  potted: boolean
}

export type PlayerType = 'solid' | 'stripe' | null // assigned after break

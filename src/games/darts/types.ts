export type GameMode = 'PvP' | 'PvAI'

export interface DartScore {
  /** Final score contributed to the round total. */
  value: number
  /** Base segment value (1-20 or 25/50 for bull). */
  base: number
  multiplier: 1 | 2 | 3
  isBull: boolean
  isDouble: boolean
  isTriple: boolean
  isMiss: boolean
}

export interface ThrowRecord {
  x: number
  y: number
  score: DartScore
}

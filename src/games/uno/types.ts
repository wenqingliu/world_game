export type UnoColor = 'red' | 'yellow' | 'green' | 'blue'
export type UnoSymbol =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4'

export interface UnoCard {
  color: UnoColor | null
  symbol: UnoSymbol
}

export type GameMode = 'PvP' | 'PvAI'
export type Direction = 'cw' | 'ccw'
export type GameState = 'idle' | 'playerTurn' | 'aiTurn' | 'choosingColor' | 'ended'

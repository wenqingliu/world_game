export type Suit = '♠' | '♥' | '♦' | '♣'
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
export type GameMode = 'PvP' | 'PvAI'

export interface Card {
  suit: Suit
  rank: Rank
  faceUp: boolean
}

export type Pile = Card[]

export interface KlondikeState {
  stock: Pile
  waste: Pile
  foundations: Pile[] // 4
  tableau: Pile[] // 7
}

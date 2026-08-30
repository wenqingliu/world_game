import type { Card, Suit, Rank } from './types'

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const RANKS: Rank[] = [
  'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K',
]

export function rankValue(r: Rank): number {
  if (r === 'A') return 14
  if (r === 'J') return 11
  if (r === 'Q') return 12
  if (r === 'K') return 13
  return parseInt(r, 10)
}

export function isRed(s: Suit): boolean {
  return s === '♥' || s === '♦'
}

export function createDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank })
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck
}

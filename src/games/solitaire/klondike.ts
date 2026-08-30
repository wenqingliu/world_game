import type { Card, Suit, Rank, Pile, KlondikeState } from './types'

const SUITS: Suit[] = ['♠', '♥', '♦', '♣']
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export function rankValue(r: Rank): number {
  if (r === 'A') return 1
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
      deck.push({ suit, rank, faceUp: false })
    }
  }
  // Shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck
}

export function deal(): KlondikeState {
  const deck = createDeck()
  const tableau: Pile[] = Array.from({ length: 7 }, () => [])
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = deck.shift()!
      // Only the last card in each column is face up
      tableau[col]!.push({ ...card, faceUp: row === col })
    }
  }
  // Rest is stock (all face down)
  const stock = deck.map((c) => ({ ...c, faceUp: false }))
  return {
    stock,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
  }
}

/** Can `card` legally go on top of `target` in a tableau column? */
export function canStackTableau(card: Card, target: Card | null): boolean {
  if (!target) return true // empty column accepts any card? — simplified: K only
  if (target.faceUp === false) return false
  // Must alternate color and be one less in rank
  if (isRed(target.suit) === isRed(card.suit)) return false
  return rankValue(target.rank) === rankValue(card.rank) + 1
}

/** Can `card` go on a foundation pile? Foundation builds up A-K by suit. */
export function canStackFoundation(card: Card, foundation: Pile): boolean {
  if (!card.faceUp) return false
  if (foundation.length === 0) return card.rank === 'A'
  const top = foundation[foundation.length - 1]!
  return top.suit === card.suit && rankValue(card.rank) === rankValue(top.rank) + 1
}

export function isWin(state: KlondikeState): boolean {
  return state.foundations.every((f) => f.length === 13)
}

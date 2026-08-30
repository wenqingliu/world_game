import type { Card, Rank, Suit } from './types'

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs']
const RANKS: Rank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
]

/** Build a fresh 52-card deck. */
export function createDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank })
    }
  }
  return deck
}

/** Fisher–Yates shuffle (non-mutating). */
export function shuffle<T>(array: T[]): T[] {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/**
 * Best hand value without busting. Aces count as 11 when possible,
 * else 1. J/Q/K = 10.
 */
export function handValue(cards: Card[]): number {
  let total = 0
  let aces = 0
  for (const card of cards) {
    if (card.rank === 'A') {
      aces++
      total += 11
    } else if (card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') {
      total += 10
    } else {
      total += parseInt(card.rank, 10)
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }
  return total
}

export function isBusted(cards: Card[]): boolean {
  return handValue(cards) > 21
}

export function isBlackjack(cards: Card[]): boolean {
  return cards.length === 2 && handValue(cards) === 21
}

/** Standard dealer rule: hit on 16 or less, stand on 17+. */
export function dealerShouldHit(hand: Card[]): boolean {
  return handValue(hand) < 17
}

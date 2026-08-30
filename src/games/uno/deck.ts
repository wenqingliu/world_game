import type { UnoCard, UnoColor, UnoSymbol } from './types'

const COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue']
const NUMBERS: UnoSymbol[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

/**
 * Simplified UNO deck: 4 colors × (1 zero + 2× 1-9 + 2× action) + 4 wild + 4 wild+4 = 76 cards.
 * Skips the "1 of each 0" duplication of the full 108-card deck to keep things small.
 */
export function createDeck(): UnoCard[] {
  const deck: UnoCard[] = []
  for (const color of COLORS) {
    deck.push({ color, symbol: '0' })
    for (const num of NUMBERS) {
      deck.push({ color, symbol: num })
      deck.push({ color, symbol: num })
    }
    for (const sym of ['skip', 'reverse', 'draw2'] as const) {
      deck.push({ color, symbol: sym })
      deck.push({ color, symbol: sym })
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ color: null, symbol: 'wild' })
    deck.push({ color: null, symbol: 'wild4' })
  }
  return deck
}

export function shuffle<T>(array: T[]): T[] {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/** Can `card` be played on `top` given the current active color? */
export function canPlay(
  card: UnoCard,
  top: UnoCard,
  activeColor: UnoColor | null,
): boolean {
  if (card.symbol === 'wild' || card.symbol === 'wild4') return true
  if (activeColor && card.color === activeColor) return true
  if (card.symbol === top.symbol) return true
  return false
}

export const COLOR_HEX: Record<UnoColor, number> = {
  red: 0xe85a4f,
  yellow: 0xf4cc4a,
  green: 0x5db85d,
  blue: 0x3a8fd6,
}

export const COLOR_HEX_STR: Record<UnoColor, string> = {
  red: '#e85a4f',
  yellow: '#f4cc4a',
  green: '#5db85d',
  blue: '#3a8fd6',
}

export function symbolLabel(symbol: UnoSymbol): string {
  switch (symbol) {
    case 'skip':
      return '⊘'
    case 'reverse':
      return '⇄'
    case 'draw2':
      return '+2'
    case 'wild':
      return 'W'
    case 'wild4':
      return '+4'
    default:
      return symbol
  }
}

export function isActionCard(symbol: UnoSymbol): boolean {
  return symbol === 'skip' || symbol === 'reverse' || symbol === 'draw2'
}

export function isWild(symbol: UnoSymbol): boolean {
  return symbol === 'wild' || symbol === 'wild4'
}

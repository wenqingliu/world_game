import type { UnoCard, UnoColor, UnoSymbol } from './types'
import { canPlay, isWild, isActionCard } from './deck'

const COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue']

export function findPlayable(
  hand: UnoCard[],
  top: UnoCard,
  activeColor: UnoColor | null,
): UnoCard[] {
  return hand.filter((c) => canPlay(c, top, activeColor))
}

/**
 * Simple AI: prefer action cards (skip/reverse/+2) and wild+4 when the
 * opponent has few cards left. Otherwise play the highest-value number
 * card. For wild cards, pick the color the AI holds most of.
 */
export function aiChoose(
  hand: UnoCard[],
  top: UnoCard,
  activeColor: UnoColor | null,
  opponentCount: number,
): { card: UnoCard; chosenColor?: UnoColor } | null {
  const playable = findPlayable(hand, top, activeColor)
  if (playable.length === 0) return null

  // 1. +4 if opponent is low on cards
  if (opponentCount <= 3) {
    const w4 = playable.find((c) => c.symbol === 'wild4')
    if (w4) return { card: w4, chosenColor: pickBestColor(hand) }
  }

  // 2. Action cards
  for (const sym of ['draw2', 'skip', 'reverse'] as UnoSymbol[]) {
    const c = playable.find((card) => card.symbol === sym)
    if (c) return { card: c }
  }

  // 3. Wild
  const wild = playable.find((c) => c.symbol === 'wild')
  if (wild) return { card: wild, chosenColor: pickBestColor(hand) }

  // 4. Highest number card
  const numbers = playable
    .filter((c) => !isWild(c.symbol) && !isActionCard(c.symbol))
    .map((c) => ({ card: c, val: parseInt(c.symbol, 10) }))
    .sort((a, b) => b.val - a.val)
  if (numbers.length > 0) return { card: numbers[0]!.card }

  return { card: playable[0]! }
}

function pickBestColor(hand: UnoCard[]): UnoColor {
  const counts: Record<UnoColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 }
  for (const c of hand) {
    if (c.color) counts[c.color]++
  }
  let best: UnoColor = 'red'
  let max = -1
  for (const c of COLORS) {
    if (counts[c] > max) {
      max = counts[c]
      best = c
    }
  }
  return best
}

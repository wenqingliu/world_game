export type GameMode = 'PvP' | 'PvAI'

export type Suit = 'S' | 'H' | 'D' | 'C'
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A'

export interface Card {
  suit: Suit
  rank: Rank
}

export const RANK_ORDER: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A']
export const SUITS: Suit[] = ['S', 'H', 'D', 'C']

export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' }
export const SUIT_COLOR: Record<Suit, string> = { S: '#0f172a', H: '#dc2626', D: '#dc2626', C: '#0f172a' }

export function rankValue(r: Rank): number {
  return RANK_ORDER.indexOf(r)
}

export function makeDeck(): Card[] {
  const deck: Card[] = []
  for (const s of SUITS) for (const r of RANK_ORDER) deck.push({ suit: s, rank: r })
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck
}

export type HandRank =
  | 'high-card' | 'pair' | 'two-pair' | 'three-kind' | 'straight'
  | 'flush' | 'full-house' | 'four-kind' | 'straight-flush'

export interface HandEval {
  rank: HandRank
  /** higher is better */
  strength: number
  best: Card[]
}

/** Evaluate best 5-card hand from 7 cards */
export function evaluateBest(cards: Card[]): HandEval {
  if (cards.length < 5) throw new Error('need 5+')
  let best: HandEval | null = null
  const n = cards.length
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++)
        for (let l = k + 1; l < n; l++)
          for (let m = l + 1; m < n; m++) {
            const hand = [cards[i]!, cards[j]!, cards[k]!, cards[l]!, cards[m]!]
            const ev = evaluate5(hand)
            if (!best || ev.strength > best.strength) best = ev
          }
  return best!
}

function evaluate5(cards: Card[]): HandEval {
  const ranks = cards.map((c) => rankValue(c.rank)).sort((a, b) => b - a)
  const suits = cards.map((c) => c.suit)
  const isFlush = suits.every((s) => s === suits[0])
  // straight detection
  const uniqueRanks = Array.from(new Set(ranks)).sort((a, b) => b - a)
  let isStraight = false
  let straightHigh = 0
  if (uniqueRanks.length === 5) {
    if (uniqueRanks[0]! - uniqueRanks[4]! === 4) {
      isStraight = true
      straightHigh = uniqueRanks[0]!
    } else if (uniqueRanks[0] === 12 && uniqueRanks[1] === 3 && uniqueRanks[2] === 2 && uniqueRanks[3] === 1 && uniqueRanks[4] === 0) {
      // wheel: A-2-3-4-5
      isStraight = true
      straightHigh = 3
    }
  }
  // count ranks
  const counts: Record<number, number> = {}
  for (const r of ranks) counts[r] = (counts[r] ?? 0) + 1
  const entries = Object.entries(counts).map(([r, c]) => [parseInt(r), c] as [number, number])
  entries.sort((a, b) => b[1] - a[1] || b[0] - a[0])

  if (isFlush && isStraight) {
    return { rank: 'straight-flush', strength: 8_000_000 + straightHigh, best: cards }
  }
  if (entries[0]![1] === 4) {
    return { rank: 'four-kind', strength: 7_000_000 + entries[0]![0] * 100 + entries[1]![0], best: cards }
  }
  if (entries[0]![1] === 3 && entries[1]![1] === 2) {
    return { rank: 'full-house', strength: 6_000_000 + entries[0]![0] * 100 + entries[1]![0], best: cards }
  }
  if (isFlush) {
    return { rank: 'flush', strength: 5_000_000 + ranks[0]! * 1_000_000 + ranks[1]! * 10_000 + ranks[2]! * 100 + ranks[3]! + ranks[4]! * 0.001, best: cards }
  }
  if (isStraight) {
    return { rank: 'straight', strength: 4_000_000 + straightHigh, best: cards }
  }
  if (entries[0]![1] === 3) {
    return { rank: 'three-kind', strength: 3_000_000 + entries[0]![0] * 1_000 + ranks.find((r) => r !== entries[0]![0])! * 10, best: cards }
  }
  if (entries[0]![1] === 2 && entries[1]![1] === 2) {
    return { rank: 'two-pair', strength: 2_000_000 + Math.max(entries[0]![0], entries[1]![0]) * 1_000 + Math.min(entries[0]![0], entries[1]![0]) * 10 + ranks.find((r) => r !== entries[0]![0] && r !== entries[1]![0])!, best: cards }
  }
  if (entries[0]![1] === 2) {
    return { rank: 'pair', strength: 1_000_000 + entries[0]![0] * 1_000 + ranks[0]! * 10 + ranks[1]!, best: cards }
  }
  return { rank: 'high-card', strength: ranks[0]! * 100_000 + ranks[1]! * 1_000 + ranks[2]! * 10 + ranks[3]!, best: cards }
}

export interface PokerState {
  deck: Card[]
  p0: Card[]
  p1: Card[]
  community: Card[]
  pot: number
  p0Chips: number
  p1Chips: number
  toCall: number
  street: 'preflop' | 'flop' | 'turn' | 'river' | 'showdown'
  folded: 0 | 1 | null
  finished: boolean
  winner: 0 | 1 | 'split' | null
  lastAction: string
}

export const STARTING_CHIPS = 1000
export const BLIND = 25

export function newState(): PokerState {
  const deck = makeDeck()
  const p0 = [deck.pop()!, deck.pop()!]
  const p1 = [deck.pop()!, deck.pop()!]
  return {
    deck,
    p0,
    p1,
    community: [],
    pot: BLIND * 2,
    p0Chips: STARTING_CHIPS - BLIND,
    p1Chips: STARTING_CHIPS - BLIND,
    toCall: BLIND,
    street: 'preflop',
    folded: null,
    finished: false,
    winner: null,
    lastAction: '下盲注',
  }
}

export function dealFlop(s: PokerState) {
  s.deck.pop() // burn
  for (let i = 0; i < 3; i++) s.community.push(s.deck.pop()!)
  s.street = 'flop'
  s.toCall = 0
}
export function dealTurn(s: PokerState) {
  s.deck.pop()
  s.community.push(s.deck.pop()!)
  s.street = 'turn'
  s.toCall = 0
}
export function dealRiver(s: PokerState) {
  s.deck.pop()
  s.community.push(s.deck.pop()!)
  s.street = 'river'
  s.toCall = 0
}

export function showdown(s: PokerState): 0 | 1 | 'split' {
  const a = evaluateBest([...s.p0, ...s.community])
  const b = evaluateBest([...s.p1, ...s.community])
  if (a.strength > b.strength) return 0
  if (b.strength > a.strength) return 1
  return 'split'
}

export function call(s: PokerState, p: 0 | 1) {
  const chips = p === 0 ? s.p0Chips : s.p1Chips
  const pay = Math.min(s.toCall, chips)
  s.pot += pay
  if (p === 0) s.p0Chips -= pay
  else s.p1Chips -= pay
  s.toCall = 0
  s.lastAction = `${p === 0 ? '你' : 'AI'} 跟注 ${pay}`
}
export function check(s: PokerState, _p: 0 | 1) {
  s.toCall = 0
}
export function fold(s: PokerState, p: 0 | 1) {
  s.folded = p
  s.finished = true
  s.winner = p === 0 ? 1 : 0
  s.lastAction = `${p === 0 ? '你' : 'AI'} 弃牌`
}
export function bet(s: PokerState, p: 0 | 1, amt: number) {
  const chips = p === 0 ? s.p0Chips : s.p1Chips
  const pay = Math.min(amt, chips)
  s.pot += pay
  if (p === 0) s.p0Chips -= pay
  else s.p1Chips -= pay
  s.toCall = pay
  s.lastAction = `${p === 0 ? '你' : 'AI'} 加注 ${pay}`
}

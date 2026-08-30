import { type PokerState, evaluateBest, rankValue } from './types'

/** Simple AI: preflop uses hand strength threshold; postflop uses hand + pot odds. */

const PREFLOP_STRONG = ['AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', 'AK', 'AQ', 'AJ', 'AT', 'KQ', 'KJ', 'QJ', 'JT', 'T9', '98', '87', '76']
const PREFLOP_OK = ['66', '55', '44', '33', '22', 'A9', 'A8', 'A7', 'A6', 'A5', 'A4', 'A3', 'A2', 'KT', 'QT', 'JT', 'T8', '97', '86', '75']

export function aiPreflopAction(s: PokerState): 'fold' | 'call' | 'bet' {
  const c = [...s.p1].sort((a, b) => rankValue(b.rank) - rankValue(a.rank))
  const key = c.map((x) => x.rank).join('')
  const suited = s.p1[0]!.suit === s.p1[1]!.suit
  const k1 = key
  const k2 = key[1]! + key[0]!
  if (PREFLOP_STRONG.includes(k1) || PREFLOP_STRONG.includes(k2)) return s.toCall > 0 ? 'call' : 'bet'
  if (suited && (PREFLOP_STRONG.includes(k1) || PREFLOP_OK.includes(k1))) return 'call'
  if (s.toCall === 0) return 'call' // check
  if (s.toCall <= 50) return 'call'
  if (PREFLOP_OK.includes(k1) || PREFLOP_OK.includes(k2)) return 'call'
  return 'fold'
}

export function aiPostflopAction(s: PokerState): 'fold' | 'call' | 'bet' {
  const ev = evaluateBest([...s.p1, ...s.community])
  const strength = ev.strength
  // simple buckets
  if (ev.rank === 'straight-flush' || ev.rank === 'four-kind' || ev.rank === 'full-house') {
    return 'bet'
  }
  if (ev.rank === 'flush' || ev.rank === 'straight' || ev.rank === 'three-kind') {
    return 'bet'
  }
  if (ev.rank === 'two-pair') {
    return s.toCall <= 100 ? 'call' : 'fold'
  }
  if (ev.rank === 'pair') {
    return s.toCall <= 50 ? 'call' : 'fold'
  }
  // high card
  if (s.toCall === 0) return 'call'
  if (s.toCall <= 25 && strength > 500_000) return 'call'
  return 'fold'
}

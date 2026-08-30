export type GameMode = 'PvP' | 'PvAI'

/** 花札: 12 个月 × 4 张 = 48 张 */
export type Month = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12

export type CardKind = 'bright' | 'animal' | 'ribbon' | 'plain'

export interface Card {
  id: number
  month: Month
  kind: CardKind
  /** 子牌: 0-3 of the 4 cards in that month */
  index: number
  /** 点数 (yaku 计分用) */
  points: number
}

export const MONTH_NAMES: Record<Month, string> = {
  1: '松', 2: '梅', 3: '樱', 4: '藤', 5: '菖蒲', 6: '牡丹',
  7: '萩', 8: '芒', 9: '菊', 10: '枫', 11: '柳', 12: '梅',
}

export function makeDeck(): Card[] {
  const deck: Card[] = []
  let id = 0
  for (let m = 1; m <= 12; m++) {
    for (let i = 0; i < 4; i++) {
      let kind: CardKind
      let points = 0
      if (i === 0) {
        // 光 (bright): 20
        kind = 'bright'
        points = 20
      } else if (i === 1) {
        // 種 (ribbon/poetry): 5
        kind = 'ribbon'
        points = 5
      } else if (i === 2 && (m === 3 || m === 5 || m === 7 || m === 8)) {
        // 短冊 (animal/poetry) for specific months
        kind = 'animal'
        points = 5
      } else if (i === 3 && (m === 6 || m === 7 || m === 9)) {
        kind = 'animal'
        points = 10
      } else {
        kind = 'plain'
        points = 1
      }
      // 猪 (11-3) 鹿 (10-3) 蝶 (9-3) 鶯 (3-3) are special animals worth 10
      if ((m === 3 && i === 3) || (m === 9 && i === 3) || (m === 10 && i === 3) || (m === 11 && i === 3)) {
        kind = 'animal'
        points = 10
      }
      deck.push({ id: id++, month: m as Month, kind, index: i, points })
    }
  }
  // shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck
}

export interface HanafudaState {
  deck: Card[]
  field: Card[] // open cards
  p0: Card[] // captured
  p1: Card[]
  turn: 0 | 1
  phase: 'draw' | 'match' | 'turn'
  log: string[]
  finished: boolean
  scores: [number, number]
  winner: 0 | 1 | null
}

export function newState(): HanafudaState {
  const deck = makeDeck()
  // 8 to each
  const p0 = deck.splice(0, 8)
  const p1 = deck.splice(0, 8)
  // 8 to field
  const field = deck.splice(0, 8)
  return {
    deck,
    field,
    p0,
    p1,
    turn: 0,
    phase: 'draw',
    log: ['游戏开始'],
    finished: false,
    scores: [0, 0],
    winner: null,
  }
}

export function handOf(state: HanafudaState, p: 0 | 1): Card[] {
  return p === 0 ? state.p0 : state.p1
}

export function captureOf(state: HanafudaState, p: 0 | 1): Card[] {
  return p === 0 ? state.p0 : state.p1
}

export function scoreOf(captured: Card[]): number {
  // 光: 5 pts for 3+ bright, 8 for 4, 10 for 5 (we have 4 max → 8)
  const brights = captured.filter((c) => c.kind === 'bright').length
  let s = 0
  if (brights >= 5) s += 10
  else if (brights >= 4) s += 8
  else if (brights >= 3) s += 5
  // 種: 5 each, all 4 + 2 poetry = 5 pts
  const ribbons = captured.filter((c) => c.kind === 'ribbon').length
  if (ribbons >= 5) s += 10
  else if (ribbons >= 4) s += 5
  // 猪鹿蝶: 5 pts
  const hasIno = captured.some((c) => c.month === 11 && c.index === 3)
  const hasShika = captured.some((c) => c.month === 10 && c.index === 3)
  const hasCho = captured.some((c) => c.month === 9 && c.index === 3)
  if (hasIno && hasShika && hasCho) s += 5
  // 短冊: 5 each, 4+1=5
  const animals = captured.filter((c) => c.kind === 'animal').length
  if (animals >= 5) s += 10
  else if (animals >= 4) s += 5
  // 紅葉: 2+1 = 5
  const momijiBright = captured.filter((c) => c.month === 10 && c.kind === 'bright').length
  if (momijiBright >= 2) s += 5
  // 桜: 2+1 = 5
  const sakuraBright = captured.filter((c) => c.month === 3 && c.kind === 'bright').length
  if (sakuraBright >= 2) s += 5
  // 雨: 2 ribbon from 6 + 2 (we approximate)
  return s
}

export function isFinished(state: HanafudaState): boolean {
  return state.deck.length === 0 && state.phase === 'turn'
}

export function startTurnDraw(state: HanafudaState): { drawn: Card; matches: Card[] } {
  const drawn = state.deck.shift()!
  const matches = state.field.filter((c) => c.month === drawn.month)
  return { drawn, matches }
}

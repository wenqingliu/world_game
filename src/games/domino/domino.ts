import type { Tile } from './types'

let tileCounter = 0
const nextId = () => `t${tileCounter++}`

/** Build a double-six set (28 tiles: 0-0 to 6-6). */
export function createSet(): Tile[] {
  const tiles: Tile[] = []
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      tiles.push({ a: i, b: j, id: nextId() })
    }
  }
  return tiles
}

export function shuffle<T>(arr: T[]): T[] {
  const r = [...arr]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j]!, r[i]!]
  }
  return r
}

export function tileValue(t: Tile): number {
  return t.a + t.b
}

export function isDouble(t: Tile): boolean {
  return t.a === t.b
}

/** Find the player who has the highest double. If none, returns null. */
export function findHighestDouble(hands: Tile[][]): { player: number; tile: Tile } | null {
  let best: { player: number; tile: Tile } | null = null
  for (let p = 0; p < hands.length; p++) {
    for (const t of hands[p]!) {
      if (isDouble(t) && (!best || t.a > best.tile.a)) {
        best = { player: p, tile: t }
      }
    }
  }
  return best
}

export function canPlace(
  tile: Tile,
  end: number,
): 'match-a' | 'match-b' | null {
  if (tile.a === end) return 'match-a'
  if (tile.b === end) return 'match-b'
  return null
}

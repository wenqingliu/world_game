import type { MancalaState, Side } from './types'

export function createBoard(): number[] {
  const pits = new Array(14).fill(0)
  for (let i = 0; i < 6; i++) pits[i] = 4
  for (let i = 7; i < 13; i++) pits[i] = 4
  return pits
}

export function initialState(): MancalaState {
  return {
    pits: createBoard(),
    current: 'p',
    gameOver: false,
    lastCapture: 0,
  }
}

function inOwnPit(idx: number, side: Side): boolean {
  if (side === 'p') return idx >= 0 && idx <= 5
  return idx >= 7 && idx <= 12
}

function ownStore(side: Side): number {
  return side === 'p' ? 6 : 13
}

function opponentStore(side: Side): number {
  return side === 'p' ? 13 : 6
}

/**
 * Pick a pit (must be on the player's side and non-empty) and sow its'
 * stones counter-clockwise, skipping the opponent's store. Returns the'
 * new state. If the last stone lands in the player's own empty pit, the'
 * opposite pit's stones are captured into the player's store.
 */
export function sow(state: MancalaState, pitIdx: number): MancalaState {
  if (state.gameOver) return state
  if (state.pits[pitIdx] === 0) return state
  if (!inOwnPit(pitIdx, state.current)) return state

  const pits = state.pits.slice()
  let stones = pits[pitIdx]!
  pits[pitIdx] = 0

  let pos = pitIdx
  const skip = opponentStore(state.current)
  while (stones > 0) {
    pos = (pos + 1) % 14
    if (pos === skip) continue
    pits[pos]!++
    stones--
  }

  let goAgain = false
  let captured = 0
  const store = ownStore(state.current)

  if (pos === store) {
    goAgain = true
  } else if (inOwnPit(pos, state.current) && pits[pos] === 1) {
    const opposite = 12 - pos
    captured = (pits[opposite] ?? 0) + 1
    pits[opposite] = 0
    pits[pos] = 0
    pits[store]! += captured
  }

  // End check
  const playerEmpty = pits.slice(0, 6).every((p) => p === 0)
  const aiEmpty = pits.slice(7, 13).every((p) => p === 0)
  let gameOver = false
  if (playerEmpty || aiEmpty) {
    gameOver = true
    // Sweep remaining stones
    if (playerEmpty) {
      for (let i = 7; i <= 12; i++) {
        pits[6]! += pits[i] ?? 0
        pits[i] = 0
      }
    } else {
      for (let i = 0; i <= 5; i++) {
        pits[13]! += pits[i] ?? 0
        pits[i] = 0
      }
    }
  }

  return {
    pits,
    current: goAgain ? state.current : state.current === 'p' ? 'ai' : 'p',
    gameOver,
    lastCapture: captured,
  }
}

export function getWinner(state: MancalaState): Side | 'tie' | null {
  if (!state.gameOver) return null
  if (state.pits[6]! > state.pits[13]!) return 'p'
  if (state.pits[6]! < state.pits[13]!) return 'ai'
  return 'tie'
}

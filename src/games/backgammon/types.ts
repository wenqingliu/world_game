export type GameMode = 'PvP' | 'PvAI'

/** Backgammon board has 24 triangles, plus 2 bars and 2 bear-off trays. */
export const NUM_POINTS = 24
export const NUM_CHECKERS = 15

export type Owner = 0 | 1

export interface BackgammonState {
  /** 24 points; each is either empty (0) or a player (0 or 1) with a positive count */
  points: number[] // counts per point
  owners: (Owner | null)[] // owner of each point's stack'
  bar: [number, number] // checkers on the bar
  borne: [number, number] // checkers borne off
  dice: [number, number]
  used: boolean[] // which die values have been consumed (always 4 entries for doubles)
  current: Owner
  finished: boolean
  winner: Owner | null
  lastRollAt: number
}

export function newState(): BackgammonState {
  const points = new Array(NUM_POINTS).fill(0)
  const owners: (Owner | null)[] = new Array(NUM_POINTS).fill(null)
  // standard opening:
  //   player 0: 2 on point 0, 5 on point 11, 3 on point 16, 5 on point 18
  //   player 1: 2 on point 23, 5 on point 12, 3 on point 7, 5 on point 5
  const set = (point: number, count: number, owner: Owner) => {
    points[point] = count
    owners[point] = owner
  }
  set(0, 2, 0)
  set(11, 5, 0)
  set(16, 3, 0)
  set(18, 5, 0)
  set(23, 2, 1)
  set(12, 5, 1)
  set(7, 3, 1)
  set(5, 5, 1)
  return {
    points,
    owners,
    bar: [0, 0],
    borne: [0, 0],
    dice: [0, 0],
    used: [false, false, false, false],
    current: 0,
    finished: false,
    winner: null,
    lastRollAt: 0,
  }
}

export function rollDice(): [number, number] {
  return [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]
}

export function usedMask(dice: [number, number]): boolean[] {
  if (dice[0] === dice[1]) return [false, false, false, false]
  return [false, false]
}

export function remainingDice(state: BackgammonState): number[] {
  const out: number[] = []
  const [a, b] = state.dice
  if (a === b) {
    for (let i = 0; i < 4; i++) if (!state.used[i]) out.push(a)
  } else {
    if (!state.used[0]) out.push(a)
    if (!state.used[1]) out.push(b)
  }
  return out
}

export function allDiceUsed(state: BackgammonState): boolean {
  return state.used.every(Boolean)
}

/** Distance from point p to bear-off for player o.
 *  Player 0 moves points 23 → 0; bears off going past 0.
 *  Player 1 moves points 0 → 23; bears off going past 23. */
export function distanceToBearOff(p: number, owner: Owner): number {
  if (owner === 0) return p + 1 // from p=0 need 1 step to bear off
  return 24 - p
}

export function canBearOff(state: BackgammonState, owner: Owner): boolean {
  // All checkers in home board (owner 0: points 0-5, owner 1: points 18-23)
  const start = owner === 0 ? 0 : 18
  const end = owner === 0 ? 5 : 23
  for (let i = start; i <= end; i++) {
    if (state.owners[i] === owner && state.points[i]! > 0) return true
  }
  // no checker outside home
  for (let i = 0; i < NUM_POINTS; i++) {
    if (i >= start && i <= end) continue
    if (state.owners[i] === owner) return false
  }
  return true
}

export interface Move {
  from: number | 'bar' // 0..23 or 'bar'
  to: number | 'off'
  die: number
}

export function possibleMoves(state: BackgammonState, owner: Owner): Move[] {
  if (state.bar[owner]! > 0) {
    return movesFromBar(state, owner)
  }
  return movesFromBoard(state, owner)
}

function movesFromBar(state: BackgammonState, owner: Owner): Move[] {
  const moves: Move[] = []
  const dice = remainingDice(state)
  for (const d of dice) {
    const enterPoint = owner === 0 ? 24 - d : d - 1
    if (canLandOn(state, enterPoint, owner)) moves.push({ from: 'bar', to: enterPoint, die: d })
  }
  return moves
}

function movesFromBoard(state: BackgammonState, owner: Owner): Move[] {
  const moves: Move[] = []
  const dice = remainingDice(state)
  const bearOff = canBearOff(state, owner)
  for (let p = 0; p < NUM_POINTS; p++) {
    if (state.owners[p] !== owner || state.points[p]! === 0) continue
    for (const d of dice) {
      const dest = owner === 0 ? p - d : p + d
      if (dest < 0) {
        // bear off candidate
        if (bearOff && (dest === -1 || !existsCheckerBehind(state, owner, p, d))) {
          moves.push({ from: p, to: 'off', die: d })
        }
      } else if (dest < NUM_POINTS) {
        if (canLandOn(state, dest, owner)) moves.push({ from: p, to: dest, die: d })
      }
    }
  }
  return moves
}

function existsCheckerBehind(state: BackgammonState, owner: Owner, p: number, d: number): boolean {
  if (owner === 0) {
    // bear off from point p with die d where d > p+1 means checker on lower-numbered point
    const need = d - (p + 1)
    if (need <= 0) return false
    for (let i = 0; i < p; i++) {
      if (state.owners[i] === owner && state.points[i]! > 0) return true
    }
    return false
  } else {
    const need = d - (24 - p)
    if (need <= 0) return false
    for (let i = p + 1; i < NUM_POINTS; i++) {
      if (state.owners[i] === owner && state.points[i]! > 0) return true
    }
    return false
  }
}

function canLandOn(state: BackgammonState, point: number, owner: Owner): boolean {
  if (point < 0 || point >= NUM_POINTS) return false
  const occ = state.owners[point]
  if (occ === null) return true
  if (occ === owner) return true
  return state.points[point]! === 1 // hit blot
}

export function applyMove(state: BackgammonState, m: Move): void {
  const owner = state.current
  if (m.from === 'bar') {
    state.bar[owner]!--
  } else {
    state.points[m.from]!--
    if (state.points[m.from] === 0) state.owners[m.from] = null
  }
  if (m.to === 'off') {
    state.borne[owner]!++
  } else {
    // hit?
    if (state.owners[m.to] !== null && state.owners[m.to] !== owner) {
      const opp = state.owners[m.to]!
      state.bar[opp]! += state.points[m.to]!
      state.points[m.to] = 0
    }
    state.owners[m.to] = owner
    state.points[m.to]!++
  }
  // mark die used
  const dice = state.dice
  if (dice[0] === dice[1]) {
    for (let i = 0; i < 4; i++) {
      if (!state.used[i] && dice[0] === m.die) {
        state.used[i] = true
        break
      }
    }
  } else {
    if (m.die === dice[0]) state.used[0] = true
    else if (m.die === dice[1]) state.used[1] = true
  }
  // win check
  if (state.borne[owner] === NUM_CHECKERS) {
    state.finished = true
    state.winner = owner
  }
}

export type GameMode = 'PvP' | 'PvAI'

export interface MiniBowlingState {
  pins: boolean[] // 6 pins: true = standing
  rolls: number // rolls used in this frame
  score: number
  totalScore: number
  frames: number // frames completed
  finished: boolean
  aim: number // -1..1
  power: number // 0..1
  ballX: number
  ballY: number
  ballVx: number
  ballVy: number
  rolling: boolean
  framePins: number[] // per-frame history (count of pins knocked)
}

export const FRAMES = 5

export function newState(): MiniBowlingState {
  return {
    pins: [true, true, true, true, true, true],
    rolls: 0,
    score: 0,
    totalScore: 0,
    frames: 0,
    finished: false,
    aim: 0,
    power: 0.6,
    ballX: 320,
    ballY: 660,
    ballVx: 0,
    ballVy: 0,
    rolling: false,
    framePins: [],
  }
}

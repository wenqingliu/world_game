import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import {
  type BackgammonState,
  newState,
  rollDice,
  allDiceUsed,
  possibleMoves,
  applyMove,
  type Move,
  NUM_POINTS,
} from './types'
import { aiMove } from './ai'
import { sound } from '../../audio/soundManager'
import {
  drawEditorialTopBar,
  showEditorialEndOverlay,
  EditorialChrome
} from '../shared/editorial'

const W = 640
const BOARD_X = 30
const BOARD_Y = 110
const BOARD_W = W - 60
const BOARD_H = 540
const POINT_W = (BOARD_W - 2 * 30) / 12
const POINT_H = (BOARD_H - 40) / 2
const CHECKER_R = 12

const P0_COLOR = 0xe85a4f
const P1_COLOR = 0xf5e6c8

export default class BackgammonScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private state!: BackgammonState
  private _chrome: EditorialChrome | null = null
  private diceText!: Phaser.GameObjects.Text
  private borneText!: Phaser.GameObjects.Text
  private _borneBar!: Phaser.GameObjects.Rectangle
  private aiTimer = 0
  private awaitingRoll = true
  private possibleFrom: number | 'bar' | null = null
  private highlightGfx: Phaser.GameObjects.Graphics | null = null

  constructor() {
    super('backgammon')
  }

  setMode(mode: GameMode) { this.mode = mode }

      protected defaultPlayers(): Player[] {
    if (this.mode === 'PvP') {
      return [
        { id: 'p1', name: '你(墨)', color: 0x1a1410 },
        { id: 'p2', name: '对手(朱)', color: 0xb23a48 },
      ]
    }
    return [
      { id: 'p1', name: '你', color: 0x111111 },
      { id: 'p2', name: 'AI', color: 0xfafafa },
    ]
  }

  protected onCreate() {
    this.state = newState()
    this.drawBoard()
    this.drawTopBar()
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.handleClick(p))
    this.refresh()
  }

  private drawBoard() {
    const g = this.add.graphics()
    // background
    g.fillStyle(0x4a2a0a, 1)
    g.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H)
    // bear-off trays (left/right)
    g.fillStyle(0x2a1808, 1)
    g.fillRect(BOARD_X, BOARD_Y, 30, BOARD_H)
    g.fillRect(BOARD_X + BOARD_W - 30, BOARD_Y, 30, BOARD_H)
    // bar in middle
    g.fillStyle(0x1a0e04, 1)
    g.fillRect(BOARD_X + BOARD_W / 2 - 12, BOARD_Y, 24, BOARD_H)
    // 24 points (12 upper, 12 lower)
    for (let i = 0; i < 12; i++) {
      const x = BOARD_X + 30 + i * POINT_W
      const dark = i % 2 === 0
      g.fillStyle(dark ? 0x6b3a1b : 0xb88b5a, 1)
      g.fillTriangle(x, BOARD_Y, x + POINT_W, BOARD_Y, x + POINT_W / 2, BOARD_Y + POINT_H)
      g.fillStyle(dark ? 0x6b3a1b : 0xb88b5a, 1)
      g.fillTriangle(x, BOARD_Y + BOARD_H, x + POINT_W, BOARD_Y + BOARD_H, x + POINT_W / 2, BOARD_Y + BOARD_H - POINT_H)
    }
    // home quadrants labels (upper = player 1, lower = player 0)
    this.add.text(BOARD_X + 30, BOARD_Y + 6, 'P1', { fontFamily: 'system-ui', fontSize: '10px', color: '#fafafa' })
    this.add.text(BOARD_X + BOARD_W - 50, BOARD_Y + BOARD_H - 16, 'P0', { fontFamily: 'system-ui', fontSize: '10px', color: '#fafafa' })
  }

  private pointXY(p: number): { x: number; y: number; dir: 1 | -1 } {
    // points 0-11 lower, 12-23 upper
    if (p < 12) {
      const i = 11 - p // display reversed
      return { x: BOARD_X + 30 + i * POINT_W + POINT_W / 2, y: BOARD_Y + BOARD_H, dir: -1 }
    }
    const i = p - 12
    return { x: BOARD_X + 30 + i * POINT_W + POINT_W / 2, y: BOARD_Y, dir: 1 }
  }

  private pointAt(px: number, py: number): number | null {
    for (let p = 0; p < NUM_POINTS; p++) {
      const { x, y, dir } = this.pointXY(p)
      if (dir === -1) {
        if (px >= x - POINT_W / 2 && px <= x + POINT_W / 2 && py >= y - POINT_H && py <= y) return p
      } else {
        if (px >= x - POINT_W / 2 && px <= x + POINT_W / 2 && py >= y && py <= y + POINT_H) return p
      }
    }
    return null
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '双陆棋',
      subtitle: '15 棋子 + 骰子，率先 bear off 者胜',
      tag: this.mode,

    })
    this.diceText = this.add.text(-1000, -1000, '').setVisible(false)
    this.borneText = this.add.text(-1000, -1000, '').setVisible(false)
    this._borneBar = this.add.rectangle(-1000, -1000, 1, 1, 0xffffff, 0).setVisible(false)
}

  private refresh() {
    const rolled = this.state.dice[0] > 0 && this.state.dice[1] > 0
    this.diceText.setText(rolled ? `${this.state.dice[0]} · ${this.state.dice[1]}` : '你· 你')
    this.borneText.setText(`P0 ${this.state.borne[0]}/15 · P1 ${this.state.borne[1]}/15`)
    this.drawCheckers()
    this.drawHighlights()
    if (this.state.finished) this.endGame()
  }

  private checkerLayer: Phaser.GameObjects.GameObject[] = []
  private drawCheckers() {
    for (const o of this.checkerLayer) o.destroy()
    this.checkerLayer = []
    // bar
    for (let p = 0; p < this.state.bar[0]; p++) {
      const c = this.add.circle(W / 2, BOARD_Y + BOARD_H - 30 - p * 26, CHECKER_R, P0_COLOR, 1)
      c.setStrokeStyle(1, 0x0f172a, 1)
      this.checkerLayer.push(c)
    }
    for (let p = 0; p < this.state.bar[1]; p++) {
      const c = this.add.circle(W / 2, BOARD_Y + 30 + p * 26, CHECKER_R, P1_COLOR, 1)
      c.setStrokeStyle(1, 0x0f172a, 1)
      this.checkerLayer.push(c)
    }
    // bear-off (off-board)
    for (let p = 0; p < this.state.borne[0]; p++) {
      const c = this.add.circle(BOARD_X + 15, BOARD_Y + BOARD_H - 30 - p * 26, CHECKER_R, P0_COLOR, 1)
      c.setStrokeStyle(1, 0x0f172a, 1)
      this.checkerLayer.push(c)
    }
    for (let p = 0; p < this.state.borne[1]; p++) {
      const c = this.add.circle(BOARD_X + BOARD_W - 15, BOARD_Y + 30 + p * 26, CHECKER_R, P1_COLOR, 1)
      c.setStrokeStyle(1, 0x0f172a, 1)
      this.checkerLayer.push(c)
    }
    for (let p = 0; p < NUM_POINTS; p++) {
      const n = this.state.points[p]!
      const o = this.state.owners[p]
      if (o === null || n === 0) continue
      const { x, y, dir } = this.pointXY(p)
      const color = o === 0 ? P0_COLOR : P1_COLOR
      for (let i = 0; i < Math.min(n, 12); i++) {
        const cy = y + dir * (i * 24 + 16)
        const c = this.add.circle(x, cy, CHECKER_R, color, 1)
        c.setStrokeStyle(1, 0x0f172a, 1)
        this.checkerLayer.push(c)
      }
    }
  }

  private drawHighlights() {
    if (this.highlightGfx) this.highlightGfx.destroy()
    if (this.possibleFrom === null) return
    const moves = possibleMoves(this.state, this.state.current)
    const validFrom = new Set(moves.map((m) => m.from))
    if (!validFrom.has(this.possibleFrom as any)) {
      this.possibleFrom = null
      return
    }
    this.highlightGfx = this.add.graphics()
    this.highlightGfx.lineStyle(2, 0xf4cc4a, 1)
    // highlight source
    if (this.possibleFrom === 'bar') {
      this.highlightGfx.strokeRect(W / 2 - 14, BOARD_Y, 28, BOARD_H)
    } else {
      const { x, y, dir } = this.pointXY(this.possibleFrom as number)
      this.highlightGfx.strokeRect(x - POINT_W / 2 + 2, y - (dir === -1 ? POINT_H : 0) + (dir === -1 ? 0 : 0), POINT_W - 4, POINT_H)
    }
    // highlight destinations
    for (const m of moves ) {
      if (m.from !== this.possibleFrom) continue
      if (m.to === 'off') {
        const tx = this.state.current === 0 ? BOARD_X + 15 : BOARD_X + BOARD_W - 15
        const ty = this.state.current === 0 ? BOARD_Y + BOARD_H - 30 : BOARD_Y + 30
        this.highlightGfx.strokeCircle(tx, ty, CHECKER_R + 3)
      } else {
        const { x, y } = this.pointXY(m.to as number)
        this.highlightGfx.strokeCircle(x, y, CHECKER_R + 3)
      }
    }
  }

  private handleClick(pointer: Phaser.Input.Pointer) {
    if (this.state.finished) return
    if (this.state.current !== 0) return
    if (this.awaitingRoll) {
      this.rollForCurrent()
      return
    }
    // 1) pick source
    if (this.possibleFrom === null) {
      // try from bar
      if (this.state.bar[0]! > 0 && pointer.x > W / 2 - 14 && pointer.x < W / 2 + 14) {
        this.possibleFrom = 'bar'
        sound.click()
        this.drawHighlights()
        return
      }
      const p = this.pointAt(pointer.x, pointer.y)
      if (p !== null && this.state.owners[p] === 0) {
        const moves = possibleMoves(this.state, 0)
        if (moves.some((m) => m.from === p)) {
          this.possibleFrom = p
          sound.click()
          this.drawHighlights()
        } else {
          sound.error()
        }
      }
      return
    }
    // 2) pick destination
    if (this.possibleFrom === 'bar') {
      // only point destination
      const p = this.pointAt(pointer.x, pointer.y)
      if (p === null) return
      const moves = possibleMoves(this.state, 0)
      const move = moves.find((m) => m.from === 'bar' && m.to === p)
      if (move) {
        applyMove(this.state, move)
        sound.place()
        this.possibleFrom = null
        this.afterMove()
        return
      }
    }
    // from a point
    if (typeof this.possibleFrom === 'number') {
      // bear off?
      if (pointer.x < BOARD_X + 30) {
        const m = possibleMoves(this.state, 0).find((mm) => mm.from === this.possibleFrom && mm.to === 'off')
        if (m) {
          applyMove(this.state, m)
          sound.place()
          this.possibleFrom = null
          this.afterMove()
          return
        }
      }
      if (pointer.x > BOARD_X + BOARD_W - 30) {
        const m = possibleMoves(this.state, 0).find((mm) => mm.from === this.possibleFrom && mm.to === 'off')
        if (m) {
          applyMove(this.state, m)
          sound.place()
          this.possibleFrom = null
          this.afterMove()
          return
        }
      }
      const p = this.pointAt(pointer.x, pointer.y)
      if (p === null) {
        this.possibleFrom = null
        this.drawHighlights()
        return
      }
      const moves = possibleMoves(this.state, 0)
      const move = moves.find((m) => m.from === this.possibleFrom && m.to === p)
      if (move) {
        applyMove(this.state, move)
        sound.place()
        this.possibleFrom = null
        this.afterMove()
        return
      } else {
        // switch to another of own points
        if (this.state.owners[p] === 0) {
          if (moves.some((m) => m.from === p)) {
            this.possibleFrom = p
            this.drawHighlights()
            return
          }
        }
        this.possibleFrom = null
        this.drawHighlights()
      }
    }
  }

  private rollForCurrent() {
    const d = rollDice()
    this.state.dice = d
    this.state.used = d[0] === d[1] ? [false, false, false, false] : [false, false]
    this.awaitingRoll = false
    sound.click()
    this.refresh()
  }

  private afterMove() {
    this.refresh()
    if (allDiceUsed(this.state)) {
      this.endTurn()
    }
  }

  private endTurn() {
    this.state.current = this.state.current === 0 ? 1 : 0
    this.awaitingRoll = true
    this.possibleFrom = null
    this.refresh()
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '双陆棋',
      cta: '点击再来一局',
    })
  }

  update(_time: number, delta: number) {
    if (this.state.finished) return
    if (this.state.current === 1 && this.mode === 'PvAI') {
      if (this.awaitingRoll) {
        this.aiTimer += delta
        if (this.aiTimer > 600) {
          this.aiTimer = 0
          this.rollForCurrent()
        }
      } else {
        this.aiTimer += delta
        if (this.aiTimer > 700) {
          this.aiTimer = 0
          const m: Move | null = aiMove(this.state)
          if (!m) {
            this.endTurn()
            return
          }
          applyMove(this.state, m)
          sound.place()
          this.possibleFrom = null
          this.refresh()
          if (allDiceUsed(this.state) || this.state.finished) {
            this.endTurn()
          }
        }
      }
    }
  }
}

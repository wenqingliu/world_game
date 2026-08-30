import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { type MiniBowlingState, newState, FRAMES } from './types'
import { sound } from '../../audio/soundManager'
import {
  drawEditorialTopBar,
  showEditorialEndOverlay,
  EditorialChrome
} from '../shared/editorial'

const W = 640
const BALL_R = 12
const PIN_R = 10

// 6-pin layout: 1-2-3 triangle pointing up
const PIN_LAYOUT = [
  { x: 0, y: 0 },
  { x: -22, y: 28 },
  { x: 22, y: 28 },
  { x: -44, y: 56 },
  { x: 0, y: 56 },
  { x: 44, y: 56 },
]

const PIN_BASE_X = 320
const PIN_BASE_Y = 180

const P0_COLOR = 0x1a1a1a

export default class MiniBowlingScene extends BaseScene {
  public mode: GameMode = 'PvP'

  private state!: MiniBowlingState
  private _chrome: EditorialChrome | null = null
  private ball!: Phaser.GameObjects.Arc
  private pinSprites: Phaser.GameObjects.Container[] = []
  private scoreText!: Phaser.GameObjects.Text
  private aimGfx!: Phaser.GameObjects.Graphics
  private powerBar!: Phaser.GameObjects.Rectangle
  private _powerBarBg!: Phaser.GameObjects.Rectangle
  private charging = false
  private chargeStart = 0

  constructor() {
    super('mini-bowling')
  }

  setMode(_mode: GameMode) { /* single player */ }

  protected defaultPlayers(): Player[] {
    return [{ id: 'p', name: '你', color: P0_COLOR }]
  }

  protected onCreate() {
    this.state = newState()
    this.drawLane()
    this.drawTopBar()
    this.drawPins()
    this.drawBall()
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.handleDown(p))
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.handleMove(p))
    this.input.on('pointerup', () => this.handleUp())
    this.refresh()
  }

  private drawLane() {
    const g = this.add.graphics()
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(40, 80, W - 80, 600)
    // lane edges
    g.lineStyle(2, 0x2a1808, 1)
    g.strokeRect(40, 80, W - 80, 600)
    // lane center line
    g.lineStyle(1, 0xb88b5a, 0.4)
    g.lineBetween(W / 2, 80, W / 2, 680)
    // arrow markers
    for (let i = 0; i < 4; i++) {
      const y = 600 - i * 100
      g.fillStyle(0x4a2a0a, 0.4)
      g.fillTriangle(W / 2 - 12, y, W / 2 + 12, y, W / 2, y - 16)
    }
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '迷你保龄',
      subtitle: '6 瓶 5 局，拖动瞄准击瓶',
      tag: '',
    })
    this.aimGfx = this.add.graphics().setVisible(false)
    this.scoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.powerBar = this.add.rectangle(-1000, -1000, 1, 1, 0xffffff, 0).setVisible(false)
    this._powerBarBg = this.add.rectangle(-1000, -1000, 1, 1, 0xffffff, 0).setVisible(false)
  }

  private drawPins() {
    for (const s of this.pinSprites) s.destroy()
    this.pinSprites = []
    for (let i = 0; i < PIN_LAYOUT.length; i++) {
      const p = PIN_LAYOUT[i]!
      const c = this.add.container(PIN_BASE_X + p.x, PIN_BASE_Y + p.y)
      const standing = this.state.pins[i]!
      const body = this.add.ellipse(0, 0, PIN_R * 1.4, PIN_R * 1.8, standing ? 0xfafafa : 0x9ca3af, standing ? 1 : 0.3)
      body.setStrokeStyle(1, 0x0f172a, 0.8)
      const neck = this.add.rectangle(0, -PIN_R, PIN_R * 0.4, PIN_R * 0.6, standing ? 0xfafafa : 0x9ca3af, standing ? 1 : 0.3)
      neck.setStrokeStyle(1, 0x0f172a, 0.8)
      const head = this.add.circle(0, -PIN_R - PIN_R * 0.6, PIN_R * 0.55, standing ? 0xe85a4f : 0x9ca3af, standing ? 1 : 0.3)
      head.setStrokeStyle(1, 0x0f172a, 0.8)
      c.add([body, neck, head])
      this.pinSprites.push(c)
    }
  }

  private drawBall() {
    this.ball = this.add.circle(this.state.ballX, this.state.ballY, BALL_R, 0xe85a4f, 1)
    this.ball.setStrokeStyle(2, 0x0f172a, 1)
    // holes
    for (let i = 0; i < 3; i++) {
      const h = this.add.circle(this.state.ballX - 4 + i * 4, this.state.ballY - 2, 1.5, 0x0f172a, 1)
      void h
    }
  }

  private refresh() {
    this.scoreText.setText(`第 $) {Math.min(this.state.frames + 1, FRAMES)} 局 · 共 ${this.state.totalScore} 瓶`)
    this.drawPins()
    this.ball.setPosition(this.state.ballX, this.state.ballY)
    this.aimGfx.clear()
    if (!this.state.rolling) {
      this.aimGfx.lineStyle(2, 0x3a8fd6, 0.7)
      const dx = Math.sin(this.state.aim) * 40
      this.aimGfx.lineBetween(this.state.ballX, this.state.ballY, this.state.ballX + dx, this.state.ballY - 40)
    }
    this.powerBar.setSize(this.state.power * 120, 8)
  }

  private handleDown(p: Phaser.Input.Pointer) {
    if (this.state.finished || this.state.rolling) return
    if (p.y < 100) return
    this.charging = true
    this.chargeStart = this.time.now
  }

  private handleMove(p: Phaser.Input.Pointer) {
    if (this.state.rolling) return
    // aim: 0 at center, -1 left, 1 right
    const off = (p.x - W / 2) / (W / 2)
    this.state.aim = Math.max(-0.6, Math.min(0.6, off))
    if (this.charging) {
      const dt = (this.time.now - this.chargeStart) / 1500
      this.state.power = Math.max(0.2, Math.min(1, dt))
    }
    this.refresh()
  }

  private handleUp() {
    if (this.state.rolling || !this.charging) return
    this.charging = false
    this.rollBall()
  }

  private rollBall() {
    this.state.rolling = true
    const baseSpeed = 700
    const speed = baseSpeed * this.state.power
    this.state.ballVx = Math.sin(this.state.aim) * speed
    this.state.ballVy = -Math.cos(this.state.aim) * speed
    sound.place()
  }

  update(_time: number, delta: number) {
    if (this.state.finished) return
    if (!this.state.rolling) return
    const dt = delta / 1000
    this.state.ballX += this.state.ballVx * dt
    this.state.ballY += this.state.ballVy * dt
    this.state.ballVx *= 0.99
    this.state.ballVy *= 0.99
    this.ball.setPosition(this.state.ballX, this.state.ballY)

    // pin collisions
    for (let i = 0; i < PIN_LAYOUT.length; i++) {
      if (!this.state.pins[i]) continue
      const p = PIN_LAYOUT[i]!
      const dx = (PIN_BASE_X + p.x) - this.state.ballX
      const dy = (PIN_BASE_Y + p.y) - this.state.ballY
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d < BALL_R + PIN_R) {
        this.state.pins[i] = false
        sound.win()
        this.state.score++
        // bounce
        const nx = dx / d
        const ny = dy / d
        const dot = this.state.ballVx * nx + this.state.ballVy * ny
        this.state.ballVx -= 2 * dot * nx * 0.4
        this.state.ballVy -= 2 * dot * ny * 0.4
      }
    }
    // ball off the lane (back wall)
    if (this.state.ballY < 80) this.state.ballVy = Math.abs(this.state.ballVy) * 0.3
    if (this.state.ballX < 50 || this.state.ballX > W - 50) this.state.ballVx = -this.state.ballVx * 0.4

    if (Math.abs(this.state.ballVx) < 5 && Math.abs(this.state.ballVy) < 5) {
      this.endRoll()
    }
  }

  private endRoll() {
    this.state.rolling = false
    this.state.rolls++
    this.state.framePins.push(this.state.score)
    // reset for next ball
    this.state.ballX = 320
    this.state.ballY = 660
    this.state.ballVx = 0
    this.state.ballVy = 0
    // frame advance
    const allDown = this.state.pins.every((p) => !p)
    if (allDown || this.state.rolls >= 2) {
      this.state.totalScore += this.state.score
      this.state.frames++
      this.state.rolls = 0
      this.state.score = 0
      // reset pins
      this.state.pins = [true, true, true, true, true, true]
      if (this.state.frames >= FRAMES) {
        this.state.finished = true
        this.refresh()
        this.endGame()
        return
      }
    }
    this.refresh()
  }

  private endGame() {
    sound.win()
    showEditorialEndOverlay(this, {
      title: `${this.state.totalScore} 瓶`,
      body: '5 局总分',
      caption: this.state.totalScore >= 25 ? 'Strike!' : this.state.totalScore >= 15 ? '不错' : '加油',
    })
  }
}

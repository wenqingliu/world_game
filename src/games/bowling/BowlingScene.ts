import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const LANE_W = 240
const LANE_H = 560
const LANE_X = (640 - LANE_W) / 2
const LANE_Y = 110
const PIN_R = 7
const BALL_R = 12
const PINS_PER_ROW = [1, 2, 3, 4] // 1+2+3+4 = 10

export default class BowlingScene extends BaseScene {
  public mode: GameMode = 'PvP' // single player practice

  private pins: MatterJS.BodyType[] = []
  private ball: MatterJS.BodyType | null = null
  private ballSprite: Phaser.GameObjects.Arc | null = null
  private pinSprites: Phaser.GameObjects.Arc[] = []
  private frame = 0
  private _frame2 = 0
  private score = 0
  private ballLaunched = false
  private ballSettled = false
  private isAiming = false
  private aimX = 0
  private power = 0
  private gameOver = false

  private _chrome: EditorialChrome | null = null
  private scoreText!: Phaser.GameObjects.Text
  private aimLine!: Phaser.GameObjects.Line
  private powerBar!: Phaser.GameObjects.Rectangle
  private powerBg!: Phaser.GameObjects.Rectangle
  private ballStart = { x: LANE_X + LANE_W / 2, y: LANE_Y + LANE_H - 50 }

  constructor() {
    super('bowling')
  }

  setMode(_mode: GameMode) {
    /* no-op: bowling is single-player */
  }

  protected defaultPlayers(): Player[] {
    return [{ id: 'p', name: '你', color: 0x111111 }]
  }

  protected onCreate() {
    this.drawLane()
    this.drawTopBar()
    this.setupPins()
    this.spawnBall()
    this.refreshUI()
    this.input.on('pointerdown', this.handleDown, this)
    this.input.on('pointerup', this.handleUp, this)
    this.input.on('pointermove', this.handleMove, this)
  }

  private drawLane() {
    const g = this.add.graphics()
    // Wood floor around
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(LANE_X - 30, LANE_Y, LANE_W + 60, LANE_H)
    // Lane
    g.fillStyle(0xe8c890, 1)
    g.fillRect(LANE_X, LANE_Y, LANE_W, LANE_H)
    // Gutters
    g.fillStyle(0x2a1a04, 1)
    g.fillRect(LANE_X - 8, LANE_Y, 8, LANE_H)
    g.fillRect(LANE_X + LANE_W, LANE_Y, 8, LANE_H)
    // Lane markings
    g.lineStyle(1, 0x8b5a2b, 0.6)
    for (let y = LANE_Y + 80; y < LANE_Y + LANE_H; y += 80) {
      g.lineBetween(LANE_X + 10, y, LANE_X + LANE_W - 10, y)
    }
    // Foul line
    g.lineStyle(2, 0xc0392b, 1)
    g.lineBetween(LANE_X, LANE_Y + LANE_H - 30, LANE_X + LANE_W, LANE_Y + LANE_H - 30)
    // Pin area (top of lane)
    g.fillStyle(0x4a2a0a, 0.3)
    g.fillRect(LANE_X, LANE_Y, LANE_W, 80)
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '保龄球',
      subtitle: '10 瓶制，物理击瓶',
      tag: '',

    })
    this.scoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aimLine = this.add.line(-1000, -1000, 0, 0, 1, 1, 0xffffff, 0).setVisible(false)
    this.powerBar = this.add.rectangle(-1000, -1000, 1, 1, 0xffffff, 0).setVisible(false)
    this.powerBg = this.add.rectangle(-1000, -1000, 1, 1, 0xffffff, 0).setVisible(false)
}

  private setupPins() {
    this.matter.world.setGravity(0, -0.001) // weak gravity for top-down with roll effect
    // Pin arrangement (4 rows, triangular)
    const cx = LANE_X + LANE_W / 2
    const pinY = LANE_Y + 60
    const spacing = 24
    for (let row = 0; row < 4; row++) {
      const count = PINS_PER_ROW[row]!
      const startX = cx - ((count - 1) * spacing) / 2
      for (let i = 0; i < count; i++) {
        const x = startX + i * spacing
        const y = pinY + row * spacing
        const body = this.matter.add.circle(x, y, PIN_R, {
          isStatic: true,
          label: 'pin',
        })
        // Set to be knockable (move it slightly to enable physics on first hit)
        this.pins.push(body)
        const sprite = this.add.circle(x, y, PIN_R, 0xfafafa, 1)
        sprite.setStrokeStyle(1.5, 0xc0392b, 0.9)
        sprite.setDepth(8)
        this.pinSprites.push(sprite)
      }
    }
  }

  private spawnBall() {
    const x = this.ballStart.x
    const y = this.ballStart.y
    this.ball = this.matter.add.circle(x, y, BALL_R, {
      label: 'ball',
      restitution: 0.3,
      friction: 0.05,
      frictionAir: 0.02,
      density: 0.005,
    })
    this.ballSprite = this.add.circle(x, y, BALL_R, 0x3a5fcd, 1)
    this.ballSprite.setStrokeStyle(2, 0x1a1a1a, 1)
    this.ballSprite.setDepth(9)
  }

  private handleDown(pointer: Phaser.Input.Pointer) {
    if (this.ballLaunched || this.gameOver) return
    this.isAiming = true
    this.aimX = pointer.x
    this.aimLine.setVisible(true)
    this.powerBg.setVisible(true)
    this.powerBar.setVisible(true)
  }

  private handleMove(pointer: Phaser.Input.Pointer) {
    if (!this.isAiming) return
    this.aimX = pointer.x
    // Power based on distance from start
    const dx = this.aimX - this.ballStart.x
    this.power = Math.min(Math.abs(dx) / 2, 100)
    this.powerBar.setSize(10, this.power * 2)
    this.aimLine.setTo(this.ballStart.x, this.ballStart.y, this.aimX, this.ballStart.y - 200)
  }

  private handleUp() {
    if (!this.isAiming) return
    this.isAiming = false
    this.aimLine.setVisible(false)
    this.powerBg.setVisible(false)
    this.powerBar.setVisible(false)
    if (this.power < 5) return
    if (!this.ball) return
    const dx = this.aimX - this.ballStart.x
    const dir = dx < 0 ? -1 : 1
    const force = this.power * 0.00015
    this.matter.body.setVelocity(this.ball, { x: dir * force * 100, y: -force * 100 })
    // Also set pins to be dynamic (can be knocked)
    for (const pin of this.pins ) {
      this.matter.body.setStatic(pin, false)
    }
    sound.click()
    this.ballLaunched = true
  }

  private checkBallSettled() {
    if (!this.ball) return
    const v = this.ball.velocity
    if (Math.abs(v.x) < 0.05 && Math.abs(v.y) < 0.05) {
      this.ballSettled = true
      this.countPins()
    } else {
      this.time.delayedCall(200, () => this.checkBallSettled())
    }
  }

  private countPins() {
    let standing = 0
    const initialCx = LANE_X + LANE_W / 2
    for (let i = 0; i < this.pins.length; i++) {
      const pin = this.pins[i]!
      const dx = pin.position.x - initialCx
      const dy = pin.position.y - (LANE_Y + 60 + Math.floor(i / 4) * 24)
      // Pin knocked if moved more than 8px
      if (Math.sqrt(dx * dx + dy * dy) < 8) standing++
    }
    this.score = 10 - standing
    sound.place()
    this.refreshUI()
    this.endFrame()
  }

  private endFrame() {
    this.frame++
    if (this.frame >= 2 || this.score === 10) {
      this.endGame()
      return
    }
    this.time.delayedCall(1000, () => {
      this.score = 0
      // Reset pins
      for (let i = 0; i < this.pins.length; i++) {
        const pin = this.pins[i]!
        const row = Math.floor(i / 4)
        const idx = i % 4
        const count = PINS_PER_ROW[row]!
        const spacing = 24
        const startX = LANE_X + LANE_W / 2 - ((count - 1) * spacing) / 2
        this.matter.body.setPosition(pin, { x: startX + idx * spacing, y: LANE_Y + 60 + row * spacing })
        this.matter.body.setVelocity(pin, { x: 0, y: 0 })
        this.matter.body.setAngle(pin, 0)
        this.matter.body.setStatic(pin, true)
        this.pinSprites[i]!.setPosition(startX + idx * spacing, LANE_Y + 60 + row * spacing)
        this.pinSprites[i]!.setRotation(0)
      }
      // Reset ball
      if (this.ball) {
        this.matter.body.setPosition(this.ball, { x: this.ballStart.x, y: this.ballStart.y })
        this.matter.body.setVelocity(this.ball, { x: 0, y: 0 })
      }
      this.ballLaunched = false
      this.ballSettled = false
      this.refreshUI()
    })
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '保龄球',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    this.scoreText.setText(`你${this.frame + 1} / 2 你 ·  $) {this.score} 分`)
  }

  update(_time: number, _delta: number) {
    if (this.ball && this.ballSprite) {
      this.ballSprite.setPosition(this.ball.position.x, this.ball.position.y)
      this.ballSprite.setRotation(this.ball.angle)
    }
    for (let i = 0; i < this.pins.length; i++) {
      const pin = this.pins[i]!
      const sprite = this.pinSprites[i]!
      sprite.setPosition(pin.position.x, pin.position.y)
      sprite.setRotation(pin.angle)
    }
    if (this.ballLaunched && !this.ballSettled) {
      this.checkBallSettled()
    }
  }
}

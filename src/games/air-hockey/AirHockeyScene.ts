import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const TABLE_X = 70
const TABLE_Y = 110
const TABLE_W = 500
const TABLE_H = 540
const PADDLE_R = 28
const PUCK_R = 12
const GOAL_W = 100
const MAX_SCORE = 7

export default class AirHockeyScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private puck: MatterJS.BodyType | null = null
  private playerPaddle: MatterJS.BodyType | null = null
  private aiPaddle: MatterJS.BodyType | null = null
  private puckSprite: Phaser.GameObjects.Arc | null = null
  private playerSprite: Phaser.GameObjects.Arc | null = null
  private aiSprite: Phaser.GameObjects.Arc | null = null
  private pScore = 0
  private aiScore = 0
  private gameOver = false
  private scored = false

  private _chrome: EditorialChrome | null = null
  private pScoreText!: Phaser.GameObjects.Text
  private aiScoreText!: Phaser.GameObjects.Text

  constructor() {
    super('air-hockey')
  }

  setMode(_mode: GameMode) {
    /* no-op: air hockey is single screen PvAI */
  }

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
    this.drawTable()
    this.drawTopBar()
    this.setupPhysics()
    this.resetPuck()
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.handleMove(p))
  }

  private drawTable() {
    const g = this.add.graphics()
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(TABLE_X - 16, TABLE_Y - 16, TABLE_W + 32, TABLE_H + 32)
    g.fillStyle(0x0a3a26, 1)
    g.fillRect(TABLE_X, TABLE_Y, TABLE_W, TABLE_H)
    g.fillStyle(0xffffff, 0.5)
    g.fillRect(TABLE_X, TABLE_Y, TABLE_W, 2)
    g.fillRect(TABLE_X, TABLE_Y + TABLE_H - 2, TABLE_W, 2)
    // Center line
    g.lineStyle(2, 0xc0392b, 0.6)
    g.lineBetween(TABLE_X, TABLE_Y + TABLE_H / 2, TABLE_X + TABLE_W, TABLE_Y + TABLE_H / 2)
    g.fillStyle(0x1a1a1a, 1)
    g.fillCircle(TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H / 2, 30)
    g.fillStyle(0xc0392b, 1)
    g.fillCircle(TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H / 2, 6)
    // Goals
    g.fillStyle(0x000000, 1)
    g.fillRect(TABLE_X - 8, TABLE_Y + TABLE_H / 2 - GOAL_W / 2, 16, GOAL_W)
    g.fillRect(TABLE_X + TABLE_W - 8, TABLE_Y + TABLE_H / 2 - GOAL_W / 2, 16, GOAL_W)
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '空气曲棍球',
      subtitle: '鼠标移动控制下方 paddle',
      tag: this.mode,

    })
    this.pScoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiScoreText = this.add.text(-1000, -1000, '').setVisible(false)
}

  private setupPhysics() {
    this.matter.world.setGravity(0, 0)
    // Table walls (sides)
    const wallOpts = { isStatic: true, restitution: 0.9, friction: 0, label: 'wall' }
    // Top (AI side) 你except goal
    this.matter.add.rectangle(
      TABLE_X + (TABLE_W - GOAL_W) / 2,
      TABLE_Y + 8,
      (TABLE_W - GOAL_W) / 2,
      16,
      wallOpts,
    )
    this.matter.add.rectangle(
      TABLE_X + TABLE_W - (TABLE_W - GOAL_W) / 2 / 2 - GOAL_W / 2,
      TABLE_Y + 8,
      (TABLE_W - GOAL_W) / 2,
      16,
      wallOpts,
    )
    // Bottom (player side)
    this.matter.add.rectangle(
      TABLE_X + (TABLE_W - GOAL_W) / 2 / 2 + (TABLE_W - GOAL_W) / 4,
      TABLE_Y + TABLE_H - 8,
      (TABLE_W - GOAL_W) / 2,
      16,
      wallOpts,
    )
    this.matter.add.rectangle(
      TABLE_X + TABLE_W - (TABLE_W - GOAL_W) / 2 / 2 - GOAL_W / 2,
      TABLE_Y + TABLE_H - 8,
      (TABLE_W - GOAL_W) / 2,
      16,
      wallOpts,
    )
    // Left / right walls
    this.matter.add.rectangle(TABLE_X + 8, TABLE_Y + TABLE_H / 2, 16, TABLE_H, wallOpts)
    this.matter.add.rectangle(TABLE_X + TABLE_W - 8, TABLE_Y + TABLE_H / 2, 16, TABLE_H, wallOpts)
    // Goal sensors
    this.matter.add.rectangle(
      TABLE_X - 4,
      TABLE_Y + TABLE_H / 2,
      16,
      GOAL_W,
      { isStatic: true, isSensor: true, label: 'goal-p' },
    )
    this.matter.add.rectangle(
      TABLE_X + TABLE_W + 4,
      TABLE_Y + TABLE_H / 2,
      16,
      GOAL_W,
      { isStatic: true, isSensor: true, label: 'goal-ai' },
    )
    // Paddles
    this.playerPaddle = this.matter.add.circle(
      TABLE_X + TABLE_W / 2,
      TABLE_Y + TABLE_H - 60,
      PADDLE_R,
      { isStatic: true, label: 'paddle-p', density: 0.01 },
    )
    this.aiPaddle = this.matter.add.circle(
      TABLE_X + TABLE_W / 2,
      TABLE_Y + 60,
      PADDLE_R,
      { isStatic: true, label: 'paddle-ai', density: 0.01 },
    )
    this.playerSprite = this.add.circle(0, 0, PADDLE_R, 0x3a8fd6, 1)
    this.playerSprite.setStrokeStyle(3, 0x1a1a1a, 1)
    this.playerSprite.setDepth(20)
    this.aiSprite = this.add.circle(0, 0, PADDLE_R, 0xe85a4f, 1)
    this.aiSprite.setStrokeStyle(3, 0x1a1a1a, 1)
    this.aiSprite.setDepth(20)
    // Collision
    this.matter.world.on('collisionstart', (event: { pairs: Array<{ bodyA: MatterJS.BodyType; bodyB: MatterJS.BodyType }> }) => {
      for (const pair of event.pairs) {
        const labels = [pair.bodyA.label, pair.bodyB.label]
        if (labels.includes('goal-ai')) this.handleScore('p')
        else if (labels.includes('goal-p')) this.handleScore('ai')
      }
    })
  }

  private resetPuck() {
    if (this.puck) this.matter.world.remove(this.puck)
    this.puck = this.matter.add.circle(TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H / 2, PUCK_R, {
      restitution: 0.7,
      friction: 0.02,
      frictionAir: 0.005,
      density: 0.001,
    })
    if (!this.puckSprite) {
      this.puckSprite = this.add.circle(0, 0, PUCK_R, 0x1a1a1a, 1)
      this.puckSprite.setStrokeStyle(2, 0xfafafa, 0.5)
      this.puckSprite.setDepth(15)
    }
    if (this.puck) this.matter.body.setVelocity(this.puck, { x: 0, y: 0 })
  }

  private handleScore(who: 'p' | 'ai') {
    if (this.scored) return
    this.scored = true
    if (who === 'p') this.pScore++
    else this.aiScore++
    sound.win()
    this.refreshUI()
    if (this.pScore >= MAX_SCORE || this.aiScore >= MAX_SCORE) {
      this.gameOver = true
      this.endGame()
      return
    }
    this.time.delayedCall(800, () => {
      this.scored = false
      this.resetPuck()
    })
  }

  private handleMove(pointer: Phaser.Input.Pointer) {
    if (this.gameOver || this.scored) return
    if (!this.playerPaddle) return
    // Clamp to player half
    const minY = TABLE_Y + TABLE_H / 2
    const maxY = TABLE_Y + TABLE_H - 16
    const minX = TABLE_X + 16
    const maxX = TABLE_X + TABLE_W - 16
    const x = Math.max(minX, Math.min(maxX, pointer.x))
    const y = Math.max(minY, Math.min(maxY, pointer.y))
    this.matter.body.setPosition(this.playerPaddle, { x, y })
    if (this.puck) {
      // Hit puck: if close to paddle, give it a push
      const dx = this.puck.position.x - x
      const dy = this.puck.position.y - y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < PADDLE_R + PUCK_R + 2) {
        const fx = (dx / dist) * 4
        const fy = (dy / dist) * 4
        this.matter.body.setVelocity(this.puck, { x: fx, y: fy })
        sound.place()
      }
    }
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '你赢了',
      body: '',
      caption: '空气曲棍球',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    this.pScoreText.setText(`你 $) {this.pScore}`)
    this.aiScoreText.setText(`AI: ${this.aiScore}`)
  }

  update() {
    if (this.puck && this.puckSprite) {
      this.puckSprite.setPosition(this.puck.position.x, this.puck.position.y)
    }
    if (this.playerPaddle && this.playerSprite) {
      this.playerSprite.setPosition(this.playerPaddle.position.x, this.playerPaddle.position.y)
    }
    // Simple AI: follow puck x with damping
    if (this.aiPaddle && this.puck && this.aiSprite && !this.gameOver) {
      const targetX = Math.max(
        TABLE_X + 16,
        Math.min(TABLE_X + TABLE_W - 16, this.puck.position.x),
      )
      const currentX = this.aiPaddle.position.x
      const newX = currentX + (targetX - currentX) * 0.15
      this.matter.body.setPosition(this.aiPaddle, { x: newX, y: TABLE_Y + 60 })
      // AI hit puck
      const dx = this.puck.position.x - newX
      const dy = this.puck.position.y - (TABLE_Y + 60)
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < PADDLE_R + PUCK_R + 2) {
        this.matter.body.setVelocity(this.puck, { x: (dx / dist) * 5, y: (dy / dist) * 5 })
      }
    }
    if (this.aiPaddle && this.aiSprite) {
      this.aiSprite.setPosition(this.aiPaddle.position.x, this.aiPaddle.position.y)
    }
  }
}

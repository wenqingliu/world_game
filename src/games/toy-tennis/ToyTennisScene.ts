import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const TABLE_W = 360
const TABLE_H = 480
const TABLE_X = (640 - TABLE_W) / 2
const TABLE_Y = 110
const PADDLE_W = 60
const PADDLE_H = 8
const BALL_R = 6

export default class ToyTennisScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private ball: MatterJS.BodyType | null = null
  private playerPaddle: MatterJS.BodyType | null = null
  private aiPaddle: MatterJS.BodyType | null = null
  private ballSprite: Phaser.GameObjects.Arc | null = null
  private playerSprite: Phaser.GameObjects.Rectangle | null = null
  private aiSprite: Phaser.GameObjects.Rectangle | null = null
  private pScore = 0
  private aiScore = 0
  private gameOver = false

  private _chrome: EditorialChrome | null = null
  private pScoreText!: Phaser.GameObjects.Text
  private aiScoreText!: Phaser.GameObjects.Text

  constructor() {
    super('toy-tennis')
  }

  setMode(_mode: GameMode) {
    /* toy tennis is single device */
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
    this.serve()
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.handleMove(p))
  }

  private drawTable() {
    const g = this.add.graphics()
    g.fillStyle(0x0a4a30, 1)
    g.fillRect(TABLE_X, TABLE_Y, TABLE_W, TABLE_H)
    g.lineStyle(2, 0xfafafa, 0.6)
    g.strokeRect(TABLE_X, TABLE_Y, TABLE_W, TABLE_H)
    // Net
    g.lineStyle(3, 0xfafafa, 1)
    g.lineBetween(TABLE_X, TABLE_Y + TABLE_H / 2, TABLE_X + TABLE_W, TABLE_Y + TABLE_H / 2)
    // Net posts
    g.fillStyle(0x8b5a2b, 1)
    g.fillRect(TABLE_X - 4, TABLE_Y + TABLE_H / 2 - 4, 4, 8)
    g.fillRect(TABLE_X + TABLE_W, TABLE_Y + TABLE_H / 2 - 4, 4, 8)
    g.lineStyle(1, 0xfafafa, 0.5)
    for (let i = 0; i < 8; i++) {
      const y = TABLE_Y + TABLE_H / 2 - 12 + i * 3
      g.lineBetween(TABLE_X, y, TABLE_X + TABLE_W, y)
    }
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '玩具网球',
      subtitle: '2 拍 1 球，过网得分',
      tag: this.mode,

    })
    this.pScoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiScoreText = this.add.text(-1000, -1000, '').setVisible(false)
}

  private setupPhysics() {
    this.matter.world.setGravity(0, 0)
    const wallOpts = { isStatic: true, restitution: 0.8, friction: 0, label: 'wall' }
    // Table walls
    this.matter.add.rectangle(TABLE_X + 4, TABLE_Y + TABLE_H / 2, 8, TABLE_H, wallOpts)
    this.matter.add.rectangle(TABLE_X + TABLE_W - 4, TABLE_Y + TABLE_H / 2, 8, TABLE_H, wallOpts)
    // Top and bottom walls
    this.matter.add.rectangle(TABLE_X + TABLE_W / 2, TABLE_Y + 4, TABLE_W, 8, wallOpts)
    this.matter.add.rectangle(TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H - 4, TABLE_W, 8, wallOpts)
    // Net (collision, but with reduced restitution)
    this.matter.add.rectangle(TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H / 2, TABLE_W, 4, {
      isStatic: true, restitution: 0.6, friction: 0, label: 'net',
    })
    // Paddles (kinematic - moved by code, can hit ball)
    this.playerPaddle = this.matter.add.rectangle(
      TABLE_X + TABLE_W / 2,
      TABLE_Y + TABLE_H - 30,
      PADDLE_W,
      PADDLE_H,
      { isStatic: true, label: 'paddle-p' },
    )
    this.aiPaddle = this.matter.add.rectangle(
      TABLE_X + TABLE_W / 2,
      TABLE_Y + 30,
      PADDLE_W,
      PADDLE_H,
      { isStatic: true, label: 'paddle-ai' },
    )
    this.playerSprite = this.add.rectangle(0, 0, PADDLE_W, PADDLE_H, 0x3a8fd6, 1)
    this.playerSprite.setStrokeStyle(2, 0x1a1a1a, 1)
    this.playerSprite.setDepth(20)
    this.aiSprite = this.add.rectangle(0, 0, PADDLE_W, PADDLE_H, 0xe85a4f, 1)
    this.aiSprite.setStrokeStyle(2, 0x1a1a1a, 1)
    this.aiSprite.setDepth(20)
  }

  private serve() {
    if (this.ball) this.matter.world.remove(this.ball)
    this.ball = this.matter.add.circle(TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H - 60, BALL_R, {
      restitution: 0.95,
      friction: 0,
      frictionAir: 0.01,
      density: 0.001,
    })
    if (!this.ballSprite) {
      this.ballSprite = this.add.circle(0, 0, BALL_R, 0xf4cc4a, 1)
      this.ballSprite.setStrokeStyle(1, 0x1a1a1a, 1)
      this.ballSprite.setDepth(15)
    }
    this.matter.body.setVelocity(this.ball, { x: (Math.random() - 0.5) * 3, y: -5 })
  }

  private handleMove(pointer: Phaser.Input.Pointer) {
    if (this.gameOver) return
    if (!this.playerPaddle) return
    const x = Math.max(
      TABLE_X + PADDLE_W / 2,
      Math.min(TABLE_X + TABLE_W - PADDLE_W / 2, pointer.x),
    )
    this.matter.body.setPosition(this.playerPaddle, { x, y: TABLE_Y + TABLE_H - 30 })
  }

  private checkScore() {
    if (!this.ball) return
    if (this.ball.position.y > TABLE_Y + TABLE_H - 8) {
      // AI scores (player missed)
      this.aiScore++
      sound.lose()
      this.refreshUI()
      if (this.aiScore >= 5) return this.endGame()
      this.time.delayedCall(800, () => this.serve())
    } else if (this.ball.position.y < TABLE_Y + 8) {
      // Player scores
      this.pScore++
      sound.win()
      this.refreshUI()
      if (this.pScore >= 5) return this.endGame()
      this.time.delayedCall(800, () => this.serve())
    }
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '你赢了',
      body: '',
      caption: '玩具网球',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    this.pScoreText.setText(`你 ${this.pScore}`)
    this.aiScoreText.setText(`AI: ${this.aiScore}`)
  }

  update() {
    if (this.ball && this.ballSprite) {
      this.ballSprite.setPosition(this.ball.position.x, this.ball.position.y)
      this.ballSprite.setRotation(this.ball.angle)
      this.checkScore()
    }
    if (this.playerPaddle && this.playerSprite) {
      this.playerSprite.setPosition(this.playerPaddle.position.x, this.playerPaddle.position.y)
      this.playerSprite.setRotation(this.playerPaddle.angle)
    }
    if (this.aiPaddle && this.ball && this.aiSprite && !this.gameOver) {
      // Simple AI: move to ball x
      const targetX = Math.max(
        TABLE_X + PADDLE_W / 2,
        Math.min(TABLE_X + TABLE_W - PADDLE_W / 2, this.ball.position.x),
      )
      const cur = this.aiPaddle.position.x
      const newX = cur + (targetX - cur) * 0.18
      this.matter.body.setPosition(this.aiPaddle, { x: newX, y: TABLE_Y + 30 })
    }
    if (this.aiPaddle && this.aiSprite) {
      this.aiSprite.setPosition(this.aiPaddle.position.x, this.aiPaddle.position.y)
    }
  }
}

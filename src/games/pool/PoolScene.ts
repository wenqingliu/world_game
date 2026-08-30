import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, Ball, BallNumber, BallKind, PlayerType } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

// Table dimensions (1.8:1)
const TABLE_W = 540
const TABLE_H = 300
const TABLE_X = (640 - TABLE_W) / 2
const TABLE_Y = 130
const CUSHION = 14
const BALL_R = 8
const POCKET_R = 16

const SOLID_COLORS: Record<number, number> = {
  1: 0xf4cc4a,
  2: 0x3a5fcd,
  3: 0xc0392b,
  4: 0x6b3a8a,
  5: 0xe67e22,
  6: 0x145a32,
  7: 0x6e2c1d,
}

const POCKETS: Array<[number, number]> = [
  [TABLE_X + 4, TABLE_Y + 4],
  [TABLE_X + TABLE_W / 2, TABLE_Y - 2],
  [TABLE_X + TABLE_W - 4, TABLE_Y + 4],
  [TABLE_X + 4, TABLE_Y + TABLE_H - 4],
  [TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H + 2],
  [TABLE_X + TABLE_W - 4, TABLE_Y + TABLE_H - 4],
]

type MB = MatterJS.BodyType

export default class PoolScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private balls: Ball[] = []
  private ballBodies = new Map<string, MB>()
  private currentPlayer: 'p' | 'ai' = 'p'
  private playerType: PlayerType = null
  private aiType: PlayerType = null
  private isAiming = false
  private aimStartX = 0
  private aimStartY = 0
  private aimX = 0
  private aimY = 0
  private ballsMoving = false
  private tableOpen = true
  private gameOver = false

  private aimLine!: Phaser.GameObjects.Line
  private powerBar!: Phaser.GameObjects.Rectangle
  private powerBg!: Phaser.GameObjects.Rectangle
  private chrome: EditorialChrome | null = null
  private pCountText!: Phaser.GameObjects.Text
  private aiCountText!: Phaser.GameObjects.Text
  private ballSprites = new Map<string, Phaser.GameObjects.Container>()

  constructor() {
    super('pool')
  }

  setMode(mode: GameMode) {
    this.mode = mode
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
    this.initBalls()
    this.drawBalls()
    this.drawTopBar()
    this.drawAimHelpers()
    this.setupInput()
    this.refreshUI()
  }

  // ─────────── Setup ─────────────────────────────────────────────────

  private drawTable() {
    const g = this.add.graphics()
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(TABLE_X - 16, TABLE_Y - 16, TABLE_W + 32, TABLE_H + 32)
    g.lineStyle(1, 0x4a2410, 1)
    g.strokeRect(TABLE_X - 16, TABLE_Y - 16, TABLE_W + 32, TABLE_H + 32)
    g.fillStyle(0x0a4a30, 1)
    g.fillRect(TABLE_X, TABLE_Y, TABLE_W, TABLE_H)
    g.fillStyle(0xffffff, 0.05)
    g.fillRect(TABLE_X, TABLE_Y, TABLE_W, TABLE_H * 0.4)
    g.lineStyle(2, 0x3a5a2a, 0.8)
    g.strokeRect(TABLE_X + 1, TABLE_Y + 1, TABLE_W - 2, TABLE_H - 2)
    g.lineStyle(1, 0xffffff, 0.3)
    g.lineBetween(TABLE_X + TABLE_W / 2, TABLE_Y + 10, TABLE_X + TABLE_W / 2, TABLE_Y + TABLE_H - 10)
    g.lineStyle(0.5, 0xffffff, 0.2)
    g.lineBetween(TABLE_X + TABLE_W * 0.25, TABLE_Y + 10, TABLE_X + TABLE_W * 0.25, TABLE_Y + TABLE_H - 10)
    this.setupMatterPhysics()
  }

  private setupMatterPhysics() {
    this.matter.world.setGravity(0, 0)
    const wallOpts = { isStatic: true, restitution: 0.85, friction: 0.1, label: 'wall' }
    this.matter.add.rectangle(
      TABLE_X + TABLE_W / 2,
      TABLE_Y + CUSHION / 2,
      TABLE_W,
      CUSHION,
      wallOpts,
    )
    this.matter.add.rectangle(
      TABLE_X + TABLE_W / 2,
      TABLE_Y + TABLE_H - CUSHION / 2,
      TABLE_W,
      CUSHION,
      wallOpts,
    )
    this.matter.add.rectangle(
      TABLE_X + CUSHION / 2,
      TABLE_Y + TABLE_H / 2,
      CUSHION,
      TABLE_H,
      wallOpts,
    )
    this.matter.add.rectangle(
      TABLE_X + TABLE_W - CUSHION / 2,
      TABLE_Y + TABLE_H / 2,
      CUSHION,
      TABLE_H,
      wallOpts,
    )

    for (const [px, py] of POCKETS) {
      this.matter.add.circle(px, py, POCKET_R, {
        isStatic: true,
        isSensor: true,
        label: 'pocket',
      })
      const pocketGfx = this.add.graphics()
      pocketGfx.fillStyle(0x000000, 1)
      pocketGfx.fillCircle(px, py, POCKET_R)
      pocketGfx.lineStyle(2, 0x000000, 1)
      pocketGfx.strokeCircle(px, py, POCKET_R)
    }

    this.matter.world.on('collisionstart', this.onCollisionStart, this)
  }

  private onCollisionStart(event: { pairs: Array<{ bodyA: MB; bodyB: MB }> }) {
    for (const pair of event.pairs) {
      const labels = [pair.bodyA.label, pair.bodyB.label]
      if (labels.includes('pocket')) {
        const ballBody = pair.bodyA.label === 'pocket' ? pair.bodyB : pair.bodyA
        this.potBall(ballBody.label)
      }
    }
  }

  private initBalls() {
    this.balls = []
    this.balls.push({
      id: 'cue',
      kind: 'cue',
      number: 0 as BallNumber,
      color: 0xfafafa,
      x: TABLE_X + TABLE_W * 0.25,
      y: TABLE_Y + TABLE_H / 2,
      potted: false,
    })
    const rackX = TABLE_X + TABLE_W * 0.72
    const rackY = TABLE_Y + TABLE_H / 2
    const rowSpacing = BALL_R * Math.sqrt(3)
    const colSpacing = BALL_R * 2
    const numbers: BallNumber[] = [
      1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15,
    ]
    let i = 0
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col <= row; col++) {
        const x = rackX + row * rowSpacing
        const y = rackY - (row * colSpacing) / 2 + col * colSpacing
        const num = numbers[i]!
        let kind: BallKind
        if (num === 8) kind = 'eight'
        else if (num >= 9) kind = 'stripe'
        else kind = 'solid'
        const color = SOLID_COLORS[num] ? 0x888888 : 0x888888
        this.balls.push({
          id: `b${num}`,
          kind,
          number: num,
          color,
          x,
          y,
          potted: false,
        })
        i++
      }
    }
  }

  private drawBalls() {
    for (const c of this.ballSprites.values()) c.destroy()
    this.ballSprites.clear()
    for (const b of this.ballBodies.values()) this.matter.world.remove(b)
    this.ballBodies.clear()

    for (const ball of this.balls) {
      if (ball.potted) continue
      const body = this.matter.add.circle(ball.x, ball.y, BALL_R, {
        label: ball.id,
        restitution: 0.92,
        friction: 0.05,
        frictionAir: 0.025,
        density: 0.0008,
      })
      this.ballBodies.set(ball.id, body)
      const sprite = this.makeBallSprite(ball)
      this.ballSprites.set(ball.id, sprite)
    }
  }

  private makeBallSprite(ball: Ball): Phaser.GameObjects.Container {
    const c = this.add.container(ball.x, ball.y)
    c.setDepth(20)
    const body = this.add.circle(0, 0, BALL_R, ball.color, 1)
    body.setStrokeStyle(0.5, 0x000000, 0.3)
    c.add(body)

    if (ball.kind === 'stripe') {
      const band = this.add.rectangle(0, 0, BALL_R * 2, BALL_R * 0.7, 0xfafafa, 1)
      band.setStrokeStyle(0.3, 0x000000, 0.2)
      c.add(band)
    } else if (ball.kind === 'cue') {
      const dot = this.add.circle(0, 0, 2, 0xc0392b, 1)
      c.add(dot)
    } else if (ball.kind === 'eight') {
      const inner = this.add.circle(0, 0, BALL_R * 0.6, 0xfafafa, 1)
      c.add(inner)
      const num = this.add.text(0, 0, '8', {
        fontFamily: 'Georgia, serif', fontSize: '8px',
        color: '#000',
        fontStyle: 'bold',
      })
      num.setOrigin(0.5)
      c.add(num)
    } else {
      const inner = this.add.circle(0, 0, BALL_R * 0.55, 0xfafafa, 1)
      c.add(inner)
      const num = this.add.text(0, 0, String(ball.number), {
        fontFamily: 'Georgia, serif', fontSize: '7px',
        color: '#000',
        fontStyle: 'bold',
      })
      num.setOrigin(0.5)
      c.add(num)
    }
    return c
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '桌球',
      subtitle: '8 球制，击球入袋',
      tag: this.mode,

    })

  
    this.pCountText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiCountText = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawAimHelpers() {
    this.powerBg = this.add.rectangle(320, 660, 200, 8, 0xe2e8f0, 1)
    this.powerBg.setDepth(40).setVisible(false)
    this.powerBar = this.add.rectangle(220, 660, 0, 8, 0xe85a4f, 1)
    this.powerBar.setOrigin(0, 0.5)
    this.powerBar.setDepth(41).setVisible(false)
    this.aimLine = this.add.line(0, 0, 0, 0, 0, 0, 0xffffff, 0.7)
    this.aimLine.setLineWidth(1.5)
    this.aimLine.setDepth(15)
    this.aimLine.setVisible(false)
  }

  private setupInput() {
    this.input.on('pointerdown', this.handlePointerDown, this)
    this.input.on('pointermove', this.handlePointerMove, this)
    this.input.on('pointerup', this.handlePointerUp, this)
  }

  // ─────────── Input ─────────────────────────────────────────────────

  private handlePointerDown(pointer: Phaser.Input.Pointer) {
    if (this.ballsMoving || this.gameOver) return
    if (this.currentPlayer !== 'p' && this.mode === 'PvAI') return
    const cueBody = this.ballBodies.get('cue')
    if (!cueBody) return
    this.isAiming = true
    this.aimStartX = cueBody.position.x
    this.aimStartY = cueBody.position.y
    this.aimX = pointer.x
    this.aimY = pointer.y
    this.aimLine.setVisible(true)
    this.powerBg.setVisible(true)
    this.powerBar.setVisible(true)
    this.updateAimLine()
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer) {
    if (!this.isAiming) return
    this.aimX = pointer.x
    this.aimY = pointer.y
    this.updateAimLine()
  }

  private handlePointerUp() {
    if (!this.isAiming) return
    this.isAiming = false
    this.aimLine.setVisible(false)
    this.powerBg.setVisible(false)
    this.powerBar.setVisible(false)
    const dx = this.aimX - this.aimStartX
    const dy = this.aimY - this.aimStartY
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < 8) return
    const cueBody = this.ballBodies.get('cue')
    if (!cueBody) return
    const power = Math.min(dist / 8, 30)
    const nx = -dx / dist
    const ny = -dy / dist
    this.matter.body.setVelocity(cueBody, { x: nx * power, y: ny * power })
    sound.click()
    this.ballsMoving = true
    this.refreshUI()
    this.time.delayedCall(200, () => this.startMotionCheck())
  }

  private updateAimLine() {
    const dx = this.aimX - this.aimStartX
    const dy = this.aimY - this.aimStartY
    const dist = Math.sqrt(dx * dx + dy * dy)
    const maxDist = 200
    const capped = Math.min(dist, maxDist)
    const nx = dist > 0 ? dx / dist : 0
    const ny = dist > 0 ? dy / dist : 0
    const endX = this.aimStartX + nx * capped
    const endY = this.aimStartY + ny * capped
    this.aimLine.setTo(this.aimStartX, this.aimStartY, endX, endY)
    const pct = capped / maxDist
    this.powerBar.setSize(200 * pct, 8)
  }

  // ─────────── Motion check ──────────────────────────────────────────

  private startMotionCheck() {
    this.checkIfStopped()
  }

  private checkIfStopped() {
    let allStopped = true
    for (const body of this.ballBodies.values()) {
      const v = body.velocity
      if (Math.abs(v.x) > 0.05 || Math.abs(v.y) > 0.05) {
        allStopped = false
        break
      }
    }
    if (allStopped) {
      this.ballsMoving = false
      this.afterShot()
    } else {
      this.time.delayedCall(150, () => this.checkIfStopped())
    }
  }

  // ─────────── Pocketing ─────────────────────────────────────────────

  private potBall(id: string) {
    const ball = this.balls.find((b) => b.id === id)
    if (!ball || ball.potted) return
    ball.potted = true

    const body = this.ballBodies.get(id)
    if (body) {
      this.matter.world.remove(body)
      this.ballBodies.delete(id)
    }
    const sprite = this.ballSprites.get(id)
    if (sprite) {
      sprite.destroy()
      this.ballSprites.delete(id)
    }
    sound.place()

    if (id === 'cue') {
      this.time.delayedCall(200, () => this.respotCueBall())
    } else if (id === 'b8') {
      const won = this.currentPlayer === 'p'
      this.endGame(won)
    } else {
      if (this.tableOpen) {
        this.tableOpen = false
        if (ball.kind === 'solid') {
          this.playerType = this.currentPlayer === 'p' ? 'solid' : 'stripe'
          this.aiType = this.currentPlayer === 'p' ? 'stripe' : 'solid'
        } else if (ball.kind === 'stripe') {
          this.playerType = this.currentPlayer === 'p' ? 'stripe' : 'solid'
          this.aiType = this.currentPlayer === 'p' ? 'solid' : 'stripe'
        }
      }
    }
  }

  private respotCueBall() {
    const x = TABLE_X + TABLE_W * 0.25
    const y = TABLE_Y + TABLE_H / 2
    this.balls[0]!.x = x
    this.balls[0]!.y = y
    this.balls[0]!.potted = false
    const body = this.matter.add.circle(x, y, BALL_R, {
      label: 'cue',
      restitution: 0.92,
      friction: 0.05,
      frictionAir: 0.025,
      density: 0.0008,
    })
    this.ballBodies.set('cue', body)
    const sprite = this.makeBallSprite(this.balls[0]!)
    this.ballSprites.set('cue', sprite)
  }

  private afterShot() {
    this.refreshUI()
    if (this.gameOver) return
    this.currentPlayer = this.currentPlayer === 'p' ? 'ai' : 'p'
    this.refreshUI()
    if (this.currentPlayer === 'ai' && this.mode === 'PvAI') {
      this.time.delayedCall(700, () => this.aiShoot())
    }
  }

  private aiShoot() {
    if (this.ballsMoving || this.gameOver) return
    const cueBody = this.ballBodies.get('cue')
    if (!cueBody) return

    const ownBalls = this.balls.filter(
      (b) =>
        !b.potted &&
        b.id !== 'cue' &&
        b.id !== 'b8' &&
        (this.tableOpen || this.ballMatchesType(b, this.aiType)),
    )
    const target = ownBalls[Math.floor(Math.random() * ownBalls.length)]
    if (!target) {
      const angle = Math.random() * Math.PI * 2
      this.matter.body.setVelocity(cueBody, {
        x: Math.cos(angle) * 12,
        y: Math.sin(angle) * 12,
      })
    } else {
      const targetBody = this.ballBodies.get(target.id)
      if (targetBody) {
        const dx = targetBody.position.x - cueBody.position.x
        const dy = targetBody.position.y - cueBody.position.y
        const noise = (Math.random() - 0.5) * 30
        const angle = Math.atan2(dy, dx) + (noise * Math.PI) / 180
        const power = 12 + Math.random() * 8
        this.matter.body.setVelocity(cueBody, {
          x: Math.cos(angle) * power,
          y: Math.sin(angle) * power,
        })
      }
    }
    sound.click()
    this.ballsMoving = true
    this.refreshUI()
    this.time.delayedCall(200, () => this.startMotionCheck())
  }

  private ballMatchesType(ball: Ball, type: PlayerType): boolean {
    if (type === 'solid') return ball.kind === 'solid'
    if (type === 'stripe') return ball.kind === 'stripe'
    return false
  }

  // ─────────── UI / end ─────────────────────────────────────────────

  private refreshUI() {
    if (this.gameOver) return
    if (this.ballsMoving) {
      this.chrome!.setStatus('球在滚动中你')
    } else if (this.tableOpen) {
      this.chrome!.setStatus(
        this.currentPlayer === 'p' ? '你的开你?· 击打 1-15 任一你' : 'AI 开球中你',
      )
    } else {
      const myType = this.currentPlayer === 'p' ? this.playerType : this.aiType
      const label = myType === 'solid' ? '纯色' : myType === 'stripe' ? '花色' : '你'
      this.chrome!.setStatus(
        this.currentPlayer === 'p' ? `你的回合 · ${label}` : 'AI 回合你',
      )
    }

    this.pCountText.setText(
      `你?· ${this.playerType === 'solid' ? '纯色' : this.playerType === 'stripe' ? '花色' : '未定'}`,
    )
    this.aiCountText.setText(
      `AI · ${this.aiType === 'solid' ? '纯色' : this.aiType === 'stripe' ? '花色' : '未定'}`,
    )
  }

  private endGame(_playerWon: boolean) {
    showEditorialEndOverlay(this, {
      title: '🎱 你赢了',
      body: '',
      caption: '桌球',
      cta: '点击再来一局',
    })
  }

  // ─────────── Update (sync sprites with physics) ───────────────────

  update() {
    for (const [id, sprite] of this.ballSprites) {
      const body = this.ballBodies.get(id)
      if (body) {
        sprite.setPosition(body.position.x, body.position.y)
        sprite.setRotation(body.angle)
      }
    }
    if (this.isAiming) this.updateAimLine()
  }
}

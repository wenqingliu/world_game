import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const BOARD_W = 500
const BOARD_H = 500
const BOARD_X = (640 - BOARD_W) / 2
const BOARD_Y = 130
const PIECE_R = 9
const STRIKER_R = 16
const POCKET_R = 22

type Piece = 'white' | 'black' | 'queen' | 'striker'
interface PieceState { x: number; y: number; alive: boolean; type: Piece }

export default class CarromScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private pieces: PieceState[] = []
  private pieceBodies: MatterJS.BodyType[] = []
  private pieceSprites: Phaser.GameObjects.Arc[] = []
  private pScore = 0
  private aiScore = 0
  private isAiming = false
  private aimX = 0
  private aimY = 0
  private gameOver = false
  private currentPlayer: 'p' | 'ai' = 'p'

  private chrome: EditorialChrome | null = null
  private pScoreText!: Phaser.GameObjects.Text
  private aiScoreText!: Phaser.GameObjects.Text

  constructor() {
    super('carrom')
  }

  setMode(_mode: GameMode) {
    /* carrom is single device PvAI */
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
    this.drawBoard()
    this.drawTopBar()
    this.setupPieces()
    this.input.on('pointerdown', this.handleDown, this)
    this.input.on('pointerup', this.handleUp, this)
    this.input.on('pointermove', this.handleMove, this)
  }

  private drawBoard() {
    const g = this.add.graphics()
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(BOARD_X - 12, BOARD_Y - 12, BOARD_W + 24, BOARD_H + 24)
    g.fillStyle(0xe8c170, 1)
    g.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H)
    // Center circle
    g.lineStyle(2, 0x8b5a2b, 0.8)
    g.strokeCircle(BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2, 40)
    g.strokeCircle(BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2, 60)
    // Diagonals from corners
    g.lineBetween(BOARD_X + 30, BOARD_Y + 30, BOARD_X + BOARD_W - 30, BOARD_Y + BOARD_H - 30)
    g.lineBetween(BOARD_X + BOARD_W - 30, BOARD_Y + 30, BOARD_X + 30, BOARD_Y + BOARD_H - 30)
    // Pockets (corners)
    g.fillStyle(0x1a0e02, 1)
    for (const [px, py] of [
      [BOARD_X + 12, BOARD_Y + 12],
      [BOARD_X + BOARD_W - 12, BOARD_Y + 12],
      [BOARD_X + 12, BOARD_Y + BOARD_H - 12],
      [BOARD_X + BOARD_W - 12, BOARD_Y + BOARD_H - 12],
    ] as Array<[number, number]>) {
      g.fillCircle(px, py, POCKET_R)
    }
    // Baselines for striker
    g.lineStyle(1, 0x8b5a2b, 0.6)
    g.lineBetween(BOARD_X + 20, BOARD_Y + BOARD_H - 50, BOARD_X + BOARD_W - 20, BOARD_Y + BOARD_H - 50)
    g.lineBetween(BOARD_X + 20, BOARD_Y + 50, BOARD_X + BOARD_W - 20, BOARD_Y + 50)
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '卡罗姆',
      subtitle: '弹指击子入袋，先 9 分者胜',
      tag: this.mode,

    })

  
    this.pScoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiScoreText = this.add.text(-1000, -1000, '').setVisible(false)}

  private setupPieces() {
    this.matter.world.setGravity(0, 0)
    // Walls
    const wallOpts = { isStatic: true, restitution: 0.9, friction: 0, label: 'wall' }
    this.matter.add.rectangle(BOARD_X + BOARD_W / 2, BOARD_Y + 4, BOARD_W, 8, wallOpts)
    this.matter.add.rectangle(BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H - 4, BOARD_W, 8, wallOpts)
    this.matter.add.rectangle(BOARD_X + 4, BOARD_Y + BOARD_H / 2, 8, BOARD_H, wallOpts)
    this.matter.add.rectangle(BOARD_X + BOARD_W - 4, BOARD_Y + BOARD_H / 2, 8, BOARD_H, wallOpts)
    // Pocket sensors
    for (const [px, py] of [
      [BOARD_X + 12, BOARD_Y + 12],
      [BOARD_X + BOARD_W - 12, BOARD_Y + 12],
      [BOARD_X + 12, BOARD_Y + BOARD_H - 12],
      [BOARD_X + BOARD_W - 12, BOARD_Y + BOARD_H - 12],
    ] as Array<[number, number]>) {
      this.matter.add.circle(px, py, POCKET_R - 4, {
        isStatic: true, isSensor: true, label: 'pocket',
      })
    }
    // Initial pieces: 6 white, 6 black, 1 queen in center
    const cx = BOARD_X + BOARD_W / 2
    const cy = BOARD_Y + BOARD_H / 2
    const offsets: Array<[number, number, Piece]> = [
      [0, 0, 'queen'],
      [0, -20, 'white'], [0, 20, 'white'],
      [-20, 0, 'white'], [20, 0, 'white'],
      [0, -40, 'black'], [0, 40, 'black'],
      [-40, 0, 'black'], [40, 0, 'black'],
      [-20, -20, 'white'], [20, -20, 'white'],
      [-20, 20, 'white'], [20, 20, 'white'],
      [-40, -40, 'black'], [40, -40, 'black'],
      [-40, 40, 'black'], [40, 40, 'black'],
    ]
    for (const [dx, dy, t] of offsets) {
      this.addPiece(cx + dx, cy + dy, t)
    }
    // Initial striker
    this.addStriker(cx, BOARD_Y + BOARD_H - 50)
    this.drawAllPieces()
    this.matter.world.on('collisionstart', (event: { pairs: Array<{ bodyA: MatterJS.BodyType; bodyB: MatterJS.BodyType }> }) => {
      for (const pair of event.pairs) {
        const labels = [pair.bodyA.label, pair.bodyB.label]
        if (labels.includes('pocket')) {
          const other = pair.bodyA.label === 'pocket' ? pair.bodyB : pair.bodyA
          this.pocketPiece(other.label as string)
        }
      }
    })
  }

  private addPiece(x: number, y: number, type: Piece) {
    const body = this.matter.add.circle(x, y, PIECE_R, {
      restitution: 0.5,
      friction: 0.05,
      frictionAir: 0.02,
      density: 0.005,
      label: type,
    })
    this.pieces.push({ x, y, alive: true, type })
    this.pieceBodies.push(body)
  }

  private addStriker(x: number, y: number) {
    const body = this.matter.add.circle(x, y, STRIKER_R, {
      restitution: 0.5,
      friction: 0.05,
      frictionAir: 0.03,
      density: 0.008,
      label: 'striker',
    })
    this.pieces.push({ x, y, alive: true, type: 'striker' })
    this.pieceBodies.push(body)
  }

  private drawAllPieces() {
    for (const s of this.pieceSprites) s.destroy()
    this.pieceSprites = []
    for (let i = 0; i < this.pieces.length; i++) {
      const piece = this.pieces[i]!
      if (!piece.alive) continue
      const body = this.pieceBodies[i]!
      const color = piece.type === 'white' ? 0xfafafa : piece.type === 'black' ? 0x1a1a1a : piece.type === 'queen' ? 0xe85a4f : 0x3a5fcd
      const sprite = this.add.circle(body.position.x, body.position.y, piece.type === 'striker' ? STRIKER_R : PIECE_R, color, 1)
      sprite.setStrokeStyle(piece.type === 'striker' ? 2 : 1, piece.type === 'white' ? 0xcccccc : 0x000000, 1)
      sprite.setDepth(15)
      this.pieceSprites.push(sprite)
    }
  }

  private pocketPiece(label: string) {
    const idx = this.pieces.findIndex((p, i) => p.type === label && this.pieceBodies[i]!.label === label && p.alive)
    if (idx === -1) return
    this.pieces[idx]!.alive = false
    this.matter.world.remove(this.pieceBodies[idx]!)
    if (label === 'white') this.pScore++
    else if (label === 'black') this.aiScore++
    else if (label === 'queen') {
      if (this.currentPlayer === 'p') this.pScore += 3
      else this.aiScore += 3
    } else if (label === 'striker') {
      // Penalty: opponent gets a point
      if (this.currentPlayer === 'p') this.aiScore++
      else this.pScore++
    }
    sound.place()
    this.refreshUI()
    this.drawAllPieces()
  }

  private handleDown(pointer: Phaser.Input.Pointer) {
    if (this.gameOver) return
    if (this.currentPlayer !== 'p') return
    this.isAiming = true
    this.aimX = pointer.x
    this.aimY = pointer.y
  }

  private handleMove(pointer: Phaser.Input.Pointer) {
    if (!this.isAiming) return
    this.aimX = pointer.x
    this.aimY = pointer.y
  }

  private handleUp(pointer: Phaser.Input.Pointer) {
    if (!this.isAiming) return
    this.isAiming = false
    const dx = pointer.x - this.aimX
    const dy = pointer.y - this.aimY
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < 8) return
    const strikerIdx = this.pieces.findIndex((p) => p.type === 'striker' && p.alive)
    if (strikerIdx === -1) return
    const strikerBody = this.pieceBodies[strikerIdx]!
    const force = Math.min(dist / 6, 15)
    const nx = dx / dist
    const ny = dy / dist
    this.matter.body.setVelocity(strikerBody, { x: nx * force, y: ny * force })
    sound.click()
    this.time.delayedCall(2500, () => this.aiTurn())
  }

  private aiTurn() {
    this.currentPlayer = 'ai'
    this.refreshUI()
    this.time.delayedCall(800, () => {
      const strikerIdx = this.pieces.findIndex((p) => p.type === 'striker' && p.alive)
      if (strikerIdx === -1) {
        this.addStriker(BOARD_X + BOARD_W / 2, BOARD_Y + 50)
        this.drawAllPieces()
      }
      const strikerBody = this.pieceBodies[this.pieces.findIndex((p) => p.type === 'striker' && p.alive)]!
      // Aim at center
      const targetX = BOARD_X + BOARD_W / 2 + (Math.random() - 0.5) * 60
      const targetY = BOARD_Y + BOARD_H / 2 + (Math.random() - 0.5) * 60
      const dx = targetX - strikerBody.position.x
      const dy = targetY - strikerBody.position.y
      const force = 6 + Math.random() * 4
      const dist = Math.sqrt(dx * dx + dy * dy)
      this.matter.body.setVelocity(strikerBody, { x: (dx / dist) * force, y: (dy / dist) * force })
      sound.click()
      this.time.delayedCall(2500, () => {
        this.currentPlayer = 'p'
        this.refreshUI()
      })
    })
  }

  private refreshUI() {
    this.pScoreText.setText(`你 $) {this.pScore}`)
    this.aiScoreText.setText(`AI: ${this.aiScore}`)
    if (this.currentPlayer === 'p') {
      this.chrome!.setStatus('你的回合 · 拖动发射 striker')
    } else {
      this.chrome!.setStatus('AI 回合你')
    }
  }

  update() {
    for (let i = 0; i < this.pieces.length; i++) {
      const piece = this.pieces[i]!
      if (!piece.alive) continue
      const body = this.pieceBodies[i]!
      const sprite = this.pieceSprites[i]
      if (sprite) {
        sprite.setPosition(body.position.x, body.position.y)
        sprite.setRotation(body.angle)
      }
    }
  }
}

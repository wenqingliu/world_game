import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import {
  BOARD_SIZE,
  CELL,
  type Stone,
  type Board,
  type GameMode,
} from './types'
import {
  findBestMove,
  getValidMoves,
  getFlips,
  scoreBoard,
} from './ai'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

// Layout 你?8x8 board with cell=70, pad=20 你?board is 530x530
const PAD = 20
const BOARD_W = (BOARD_SIZE - 1) * CELL + PAD * 2
const BOARD_OFFSET_X = Math.floor((640 - BOARD_W) / 2)
const BOARD_OFFSET_Y = 70

export default class OthelloScene extends BaseScene {
  public mode: GameMode = 'PvP'

  private board: Board = []
  private stoneContainers = new Map<string, Phaser.GameObjects.Container>()
  private validHintDots: Phaser.GameObjects.Arc[] = []
  private lastMoveMarker: Phaser.GameObjects.Container | null = null
  private hoverStone: Phaser.GameObjects.Arc | null = null
  private chrome: EditorialChrome | null = null
  private _p1Dot!: Phaser.GameObjects.Arc
  private _p2Dot!: Phaser.GameObjects.Arc
  private p1Label!: Phaser.GameObjects.Text
  private p2Label!: Phaser.GameObjects.Text
  private scoreText!: Phaser.GameObjects.Text
  private gameOver = false
  private isAIThinking = false

  constructor() {
    super('othello')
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
    this.board = Array.from({ length: BOARD_SIZE }, () =>
      Array<Stone | null>(BOARD_SIZE).fill(null),
    )
    // Initial 4 discs (center 2x2, diagonal)
    const mid = BOARD_SIZE / 2
    this.board[mid - 1]![mid - 1] = 'white'
    this.board[mid]![mid - 1] = 'black'
    this.board[mid - 1]![mid] = 'black'
    this.board[mid]![mid] = 'white'

    this.stoneContainers = new Map()
    this.validHintDots = []
    this.gameOver = false
    this.isAIThinking = false
    this.lastMoveMarker = null

    this.drawBoard()
    this.drawInitialDiscs()
    this.drawTopBar()
    this.setupHoverPreview()
    this.refreshStatus()
    this.showValidMoveHints()

    this.input.on('pointerdown', this.handleClick, this)
    this.input.on('pointermove', this.handlePointerMove, this)
  }

  // ─────────── Drawing ───────────────────────────────────────────────

  private drawBoard() {
    const g = this.add.graphics()
    const x0 = BOARD_OFFSET_X
    const y0 = BOARD_OFFSET_Y

    // Wood frame (outer)
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(x0 - 6, y0 - 6, BOARD_W + 12, BOARD_W + 12)
    g.lineStyle(1, 0x4a2410, 1)
    g.strokeRect(x0 - 6, y0 - 6, BOARD_W + 12, BOARD_W + 12)

    // Green felt
    g.fillStyle(0x0a4a30, 1)
    g.fillRect(x0, y0, BOARD_W, BOARD_W)
    // Subtle felt highlight (top-left ambient)
    g.fillStyle(0xffffff, 0.04)
    g.fillRect(x0, y0, BOARD_W, BOARD_W * 0.5)
    // Subtle shadow (bottom-right)
    g.fillStyle(0x000000, 0.12)
    g.fillRect(x0, y0 + BOARD_W * 0.5, BOARD_W, BOARD_W * 0.5)

    // Grid (thin black lines)
    g.lineStyle(0.8, 0x000000, 0.55)
    for (let i = 0; i < BOARD_SIZE; i++) {
      const p = PAD + i * CELL
      g.lineBetween(x0 + PAD, y0 + p, x0 + PAD + (BOARD_SIZE - 1) * CELL, y0 + p)
      g.lineBetween(x0 + p, y0 + PAD, x0 + p, y0 + PAD + (BOARD_SIZE - 1) * CELL)
    }

    // 4 center star points (small white dots in the 2x2 center)
    g.fillStyle(0xffffff, 0.6)
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        const c = (BOARD_SIZE / 2) - 1 + i
        const r = (BOARD_SIZE / 2) - 1 + j
        g.fillCircle(x0 + PAD + c * CELL, y0 + PAD + r * CELL, 2.5)
      }
    }
  }

  private drawInitialDiscs() {
    // 4 center discs (no animation)
    const mid = BOARD_SIZE / 2
    const positions: Array<[number, number, Stone]> = [
      [mid - 1, mid - 1, 'white'],
      [mid, mid - 1, 'black'],
      [mid - 1, mid, 'black'],
      [mid, mid, 'white'],
    ]
    for (const [c, r, p] of positions) {
      const container = this.drawDisc(c, r, p)
      this.stoneContainers.set(`${c},${r}`, container)
    }
  }

  private drawDisc(col: number, row: number, player: Stone): Phaser.GameObjects.Container {
    const x = BOARD_OFFSET_X + PAD + col * CELL
    const y = BOARD_OFFSET_Y + PAD + row * CELL
    const r = CELL * 0.42
    const fill = player === 'black' ? 0x111111 : 0xfafafa
    const stroke = player === 'black' ? 0x000000 : 0xc8c8c8
    const strokeAlpha = player === 'black' ? 0.7 : 0.55
    const hlAlpha = player === 'black' ? 0.12 : 0.3

    const container = this.add.container(x, y)
    container.setDepth(10)

    // Soft shadow
    const shadow = this.add.ellipse(1.5, 2.5, r * 2.05, r * 1.5, 0x000000, 0.28)
    container.add(shadow)

    // Body
    const body = this.add.circle(0, 0, r, fill, 1)
    body.setStrokeStyle(0.8, stroke, strokeAlpha)
    container.add(body)

    // Subtle top highlight
    const hl = this.add.ellipse(0, -r * 0.35, r * 1.4, r * 0.3, 0xffffff, hlAlpha)
    container.add(hl)

    return container
  }

  private flipDiscColor(container: Phaser.GameObjects.Container, newPlayer: Stone) {
    const body = container.list[1] as Phaser.GameObjects.Arc
    const fill = newPlayer === 'black' ? 0x111111 : 0xfafafa
    const stroke = newPlayer === 'black' ? 0x000000 : 0xc8c8c8
    const strokeAlpha = newPlayer === 'black' ? 0.7 : 0.55
    const hlAlpha = newPlayer === 'black' ? 0.12 : 0.3
    body.setFillStyle(fill, 1)
    body.setStrokeStyle(0.8, stroke, strokeAlpha)
    // Update highlight (list[2])
    const hl = container.list[2] as Phaser.GameObjects.Ellipse
    hl.setFillStyle(0xffffff, hlAlpha)
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '黑白棋',
      subtitle: '落子翻转，多者胜',
      tag: this.mode,

    })

  
    this._p1Dot = this.add.circle(-1000, -1000, 1, 0xffffff, 0).setVisible(false)
    this._p2Dot = this.add.circle(-1000, -1000, 1, 0xffffff, 0).setVisible(false)
    this.p1Label = this.add.text(-1000, -1000, '').setVisible(false)
    this.p2Label = this.add.text(-1000, -1000, '').setVisible(false)
    this.scoreText = this.add.text(-1000, -1000, '').setVisible(false)}

  private setupHoverPreview() {
    this.hoverStone = this.add.circle(0, 0, CELL * 0.42, 0x111111, 0.32)
    this.hoverStone.setDepth(5)
    this.hoverStone.setVisible(false)
  }

  private showValidMoveHints() {
    // Remove old hints
    for (const d of this.validHintDots) d.destroy()
    this.validHintDots = []
    if (this.gameOver || this.isAIThinking) return

    const current = this.turnManager.current()
    const player: Stone = current.id === 'p1' ? 'black' : 'white'
    if (this.mode === 'PvAI' && current.id === 'p2') return

    const moves = getValidMoves(this.board, player)
    for (const m of moves) {
      const x = BOARD_OFFSET_X + PAD + m.col * CELL
      const y = BOARD_OFFSET_Y + PAD + m.row * CELL
      const hint = this.add.circle(x, y, 6, 0xffffff, 0.5)
      hint.setDepth(4)
      this.validHintDots.push(hint)
    }
  }

  private drawLastMoveMarker(col: number, row: number) {
    if (this.lastMoveMarker) this.lastMoveMarker.destroy()
    const x = BOARD_OFFSET_X + PAD + col * CELL
    const y = BOARD_OFFSET_Y + PAD + row * CELL
    const container = this.add.container(x, y)
    container.setDepth(15)

    const ring = this.add.circle(0, 0, CELL * 0.16, 0xef4444, 0.9)
    ring.setStrokeStyle(2, 0xffffff, 1)
    container.add(ring)

    this.lastMoveMarker = container
  }

  private showGameOverOverlay(_reason: string) {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '黑白棋',
      cta: '点击再来一局',
    })
  }

  // ─────────── Input ─────────────────────────────────────────────────

  private isPlayerTurn(): boolean {
    if (this.gameOver || this.isAIThinking) return false
    if (this.mode === 'PvAI') {
      return this.turnManager.current().id === 'p1'
    }
    return true
  }

  private handleClick(pointer: Phaser.Input.Pointer) {
    if (!this.isPlayerTurn()) return
    if (this.hoverStone) this.hoverStone.setVisible(false)

    const col = Math.round((pointer.x - BOARD_OFFSET_X - PAD) / CELL)
    const row = Math.round((pointer.y - BOARD_OFFSET_Y - PAD) / CELL)
    if (col < 0 || col >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE) return
    if (this.board[col]?.[row]) return

    const current = this.turnManager.current()
    const player: Stone = current.id === 'p1' ? 'black' : 'white'
    const flips = getFlips(this.board, col, row, player)
    if (flips.length === 0) return // not a valid move

    this.commitMove(col, row, player, flips)
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer) {
    if (!this.hoverStone) return
    if (!this.isPlayerTurn()) {
      this.hoverStone.setVisible(false)
      return
    }
    const col = Math.round((pointer.x - BOARD_OFFSET_X - PAD) / CELL)
    const row = Math.round((pointer.y - BOARD_OFFSET_Y - PAD) / CELL)
    if (col < 0 || col >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE) {
      this.hoverStone.setVisible(false)
      return
    }
    if (this.board[col]?.[row]) {
      this.hoverStone.setVisible(false)
      return
    }

    const current = this.turnManager.current()
    const player: Stone = current.id === 'p1' ? 'black' : 'white'
    const flips = getFlips(this.board, col, row, player)
    if (flips.length === 0) {
      this.hoverStone.setVisible(false)
      return
    }

    const x = BOARD_OFFSET_X + PAD + col * CELL
    const y = BOARD_OFFSET_Y + PAD + row * CELL
    this.hoverStone.setPosition(x, y)
    this.hoverStone.setFillStyle(player === 'black' ? 0x111111 : 0xfafafa, 0.32)
    this.hoverStone.setVisible(true)
  }

  // ─────────── Move commit ───────────────────────────────────────────

  private async commitMove(
    col: number,
    row: number,
    player: Stone,
    flips: Array<{ col: number; row: number }>,
  ) {
    // Place the new disc
    this.board[col]![row] = player
    const stone = this.drawDisc(col, row, player)
    this.stoneContainers.set(`${col},${row}`, stone)
    stone.setScale(0)
    this.tweens.add({
      targets: stone,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut',
    })
    sound.place()

    this.drawLastMoveMarker(col, row)

    // Flip discs with a small stagger
    for (let i = 0; i < flips.length; i++) {
      const flip = flips[i]!
      const container = this.stoneContainers.get(`${flip.col},${flip.row}`)
      if (!container) continue

      await new Promise<void>((resolve) => {
        this.tweens.add({
          targets: container,
          scaleX: 0.05,
          duration: 130,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.flipDiscColor(container, player)
            this.board[flip.col]![flip.row] = player
            this.tweens.add({
              targets: container,
              scaleX: 1,
              duration: 130,
              ease: 'Quad.easeOut',
              onComplete: () => resolve(),
            })
          },
        })
      })
    }
    sound.place() // final place sound for the flip chain

    // Update score
    const score = scoreBoard(this.board)
    this.scoreText.setText(`${score.black} 你?${score.white}`)

    // Determine next turn 你?handle "no valid moves" (pass)
    this.advanceTurnOrEnd()
  }

  private advanceTurnOrEnd() {
    // Switch to the other player first
    this.turnManager.next()
    const next = this.turnManager.current()
    const nextStone: Stone = next.id === 'p1' ? 'black' : 'white'
    const nextMoves = getValidMoves(this.board, nextStone)

    if (nextMoves.length > 0) {
      // Normal next turn
      this.refreshStatus()
      this.showValidMoveHints()
      if (this.mode === 'PvAI' && next.id === 'p2') {
        this.runAI()
      }
      return
    }

    // Next player has no moves 你?try the other one
    const other = this.turnManager.all().find((p) => p.id !== next.id)!
    const otherStone: Stone = other.id === 'p1' ? 'black' : 'white'
    const otherMoves = getValidMoves(this.board, otherStone)

    if (otherMoves.length === 0) {
      // Game over 你?neither can move
      this.endGame()
      return
    }

    // Current player passes, other plays
    this.chrome!.setStatus(
      `${next.name} 无棋可下，让 ${other.name} 继续`,
    )
    // Switch back
    this.turnManager.next() // back to the player who has moves
    this.refreshStatus()
    this.showValidMoveHints()
    if (this.mode === 'PvAI' && this.turnManager.current().id === 'p2') {
      this.runAI()
    }
  }

  private async runAI() {
    this.isAIThinking = true
    this.refreshStatus()
    const delay = 500 + Math.random() * 300
    await new Promise<void>((resolve) => {
      this.time.delayedCall(delay, resolve)
    })

    const move = findBestMove(this.board, 'white')
    this.isAIThinking = false
    if (!move) {
      this.advanceTurnOrEnd()
      return
    }
    const flips = getFlips(this.board, move.col, move.row, 'white')
    this.commitMove(move.col, move.row, 'white', flips)
  }

  private endGame() {
    this.gameOver = true
    const score = scoreBoard(this.board)
    let _reason: string
    if (score.black > score.white) {
      _reason = this.mode === 'PvAI' ? '你获你' : '黑方获胜'
    } else if (score.white > score.black) {
      _reason = this.mode === 'PvAI' ? 'AI 获胜' : '白方获胜'
    } else {
      _reason = '平局'
    }
    this.time.delayedCall(400, () => {
      this.showGameOverOverlay(_reason)
      if (_reason === '你获你' || _reason === '黑方获胜') {
        sound.win()
      } else if (_reason === 'AI 获胜' || _reason === '白方获胜') {
        sound.lose()
      }
    })
    this.input.once('pointerdown', () => this.scene.restart())
    this.refreshStatus()
  }

  // ─────────── Status / indicators ──────────────────────────────────

  private refreshStatus() {
    if (this.gameOver) {
      this.chrome!.setStatus('本局结束')
      return
    }
    if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
      this.p1Label.setColor('#94a3b8')
      this.p1Label.setFontStyle('normal')
      this.p2Label.setColor('#0f172a')
      this.p2Label.setFontStyle('bold')
      return
    }
    const current = this.turnManager.current()
    const isP1 = current.id === 'p1'
    this.p1Label.setColor(isP1 ? '#0f172a' : '#94a3b8')
    this.p1Label.setFontStyle(isP1 ? 'bold' : 'normal')
    this.p2Label.setColor(isP1 ? '#94a3b8' : '#0f172a')
    this.p2Label.setFontStyle(isP1 ? 'normal' : 'bold')

    if (this.mode === 'PvAI') {
      this.chrome!.setStatus(isP1 ? '轮到你了，点击棋盘落你' : 'AI 回合')
    } else {
      this.chrome!.setStatus(`${current.name} 落子`)
    }
  }
}

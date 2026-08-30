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
import { findBestMove } from './ai'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

// Layout 你?board is 600x600, placed below a 60px status area
const PAD = 20
const BOARD_W = (BOARD_SIZE - 1) * CELL + PAD * 2
const BOARD_OFFSET_X = 20
const BOARD_OFFSET_Y = 60

interface Move {
  col: number
  row: number
  player: Stone
}

export default class RenjuScene extends BaseScene {
  public mode: GameMode = 'PvP'

  private board: Board = []
  private stoneContainers = new Map<string, Phaser.GameObjects.Container>()
  private lastMoveMarker: Phaser.GameObjects.Container | null = null
  private winLine: Phaser.GameObjects.Line | null = null
  private hoverStone: Phaser.GameObjects.Arc | null = null
  private chrome: EditorialChrome | null = null
  private p1Dot!: Phaser.GameObjects.Arc
  private p2Dot!: Phaser.GameObjects.Arc
  private p1Label!: Phaser.GameObjects.Text
  private p2Label!: Phaser.GameObjects.Text
  private moveCountText!: Phaser.GameObjects.Text
  private history: Move[] = []
  private gameOver = false
  private isAIThinking = false

  constructor() {
    super('renju')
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
    this.stoneContainers = new Map()
    this.history = []
    this.gameOver = false
    this.isAIThinking = false
    this.lastMoveMarker = null
    this.winLine = null

    this.drawBoard()
    this.drawTopBar()
    this.setupHoverPreview()
    this.refreshStatus()

    this.input.on('pointerdown', this.handleClick, this)
    this.input.on('pointermove', this.handlePointerMove, this)
  }

  // ─────────── Drawing ───────────────────────────────────────────────

  private drawBoard() {
    const g = this.add.graphics()
    const w = BOARD_W
    const h = BOARD_W
    const x0 = BOARD_OFFSET_X
    const y0 = BOARD_OFFSET_Y

    // Base wood color
    g.fillStyle(0xe8c170, 1)
    g.fillRect(x0, y0, w, h)

    // Wood grain 你?soft horizontal wavy bands
    g.lineStyle(1, 0xc99846, 0.18)
    for (let y = y0 + 8; y < y0 + h; y += 22) {
      g.beginPath()
      g.moveTo(x0, y)
      for (let x = x0; x <= x0 + w; x += 8) {
        g.lineTo(x, y + Math.sin(x * 0.04 + y * 0.13) * 2.2)
      }
      g.strokePath()
    }

    // Subtle vignette on the four edges
    g.fillStyle(0x6b3a1b, 0.12)
    g.fillRect(x0, y0, w, 6)
    g.fillRect(x0, y0 + h - 6, w, 6)
    g.fillRect(x0, y0, 6, h)
    g.fillRect(x0 + w - 6, y0, 6, h)

    // Outer border
    g.lineStyle(2.5, 0x6b3a1b, 1)
    g.strokeRect(x0, y0, w, h)

    // Grid
    g.lineStyle(1, 0x4a2a0a, 0.85)
    for (let i = 0; i < BOARD_SIZE; i++) {
      const p = PAD + i * CELL
      g.lineBetween(x0 + PAD, y0 + p, x0 + PAD + (BOARD_SIZE - 1) * CELL, y0 + p)
      g.lineBetween(x0 + p, y0 + PAD, x0 + p, y0 + PAD + (BOARD_SIZE - 1) * CELL)
    }

    // Star points
    g.fillStyle(0x2a1a04, 1)
    const stars: Array<[number, number]> = [
      [3, 3], [3, 11], [11, 3], [11, 11], [7, 7],
    ]
    for (const [c, r] of stars) {
      g.fillCircle(x0 + PAD + c * CELL, y0 + PAD + r * CELL, 4)
    }
  }

  private drawTopBar() {
    const w = this.scale.width
    const y = 28
    const tag = this.mode === 'PvP' ? 'PvP' : 'PvAI'

    this.chrome = drawEditorialTopBar(this, {
      title: '五子棋',
      subtitle: '先连成五子者胜',
      tag,
    })

    // P1 (left) - just under the rule
    this.p1Dot = this.add.circle(40, y, 8, 0x111111, 1)
    this.p1Dot.setStrokeStyle(2, 0xffffff, 0.4)
    this.p1Label = this.add.text(56, y, '你(墨)', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '14px',
      color: '#1a1410',
    })
    this.p1Label.setOrigin(0, 0.5)

    // P2 (right)
    this.p2Dot = this.add.circle(w - 40, y, 8, 0xfafafa, 1)
    this.p2Dot.setStrokeStyle(1.5, 0x999999, 0.6)
    this.p2Label = this.add.text(w - 56, y, tag === 'PvP' ? '对手(朱)' : 'AI (白)', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '14px',
      color: '#8a7a6a',
    })
    this.p2Label.setOrigin(1, 0.5)

    // Move count (center)
    this.moveCountText = this.add.text(w / 2, y, '准备开始', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '13px',
      color: '#8a7a6a',
    })
    this.moveCountText.setOrigin(0.5, 0.5)

    // Set depth
    this.p1Dot.setDepth(40)
    this.p1Label.setDepth(40)
    this.p2Dot.setDepth(40)
    this.p2Label.setDepth(40)
    this.moveCountText.setDepth(40)
  }

  private setupHoverPreview() {
    this.hoverStone = this.add.circle(0, 0, CELL * 0.42, 0x111111, 0.32)
    this.hoverStone.setDepth(5)
    this.hoverStone.setVisible(false)
  }

  private drawStone(col: number, row: number, player: Stone): Phaser.GameObjects.Container {
    const x = BOARD_OFFSET_X + PAD + col * CELL
    const y = BOARD_OFFSET_Y + PAD + row * CELL
    const r = CELL * 0.42
    const fill = player === 'black' ? 0x111111 : 0xfafafa
    const stroke = player === 'black' ? 0x000000 : 0xc8c8c8
    const strokeAlpha = player === 'black' ? 0.7 : 0.6
    const hlAlpha = player === 'black' ? 0.18 : 0.4

    const container = this.add.container(x, y)
    container.setDepth(10)

    // Soft shadow
    const shadow = this.add.ellipse(2, 3, r * 2.05, r * 1.7, 0x000000, 0.18)
    container.add(shadow)

    // Body
    const body = this.add.circle(0, 0, r, fill, 1)
    body.setStrokeStyle(1.2, stroke, strokeAlpha)
    container.add(body)

    // Highlight (upper-left)
    const hl = this.add.circle(-r * 0.32, -r * 0.32, r * 0.3, 0xffffff, hlAlpha)
    container.add(hl)

    return container
  }

  private drawLastMoveMarker(col: number, row: number): Phaser.GameObjects.Container {
    const x = BOARD_OFFSET_X + PAD + col * CELL
    const y = BOARD_OFFSET_Y + PAD + row * CELL
    const container = this.add.container(x, y)
    container.setDepth(15)

    const ring = this.add.circle(0, 0, CELL * 0.16, 0xef4444, 0.9)
    ring.setStrokeStyle(2, 0xffffff, 1)
    container.add(ring)

    return container
  }

  private drawWinLine(line: { col: number; row: number }[]) {
    const a = line[0]!
    const b = line[line.length - 1]!
    const x1 = BOARD_OFFSET_X + PAD + a.col * CELL
    const y1 = BOARD_OFFSET_Y + PAD + a.row * CELL
    const x2 = BOARD_OFFSET_X + PAD + b.col * CELL
    const y2 = BOARD_OFFSET_Y + PAD + b.row * CELL

    // Glow underlay
    const glow = this.add.line(0, 0, x1, y1, x2, y2, 0xef4444, 0.25)
    glow.setLineWidth(10)
    glow.setDepth(19)

    this.winLine = this.add.line(0, 0, x1, y1, x2, y2, 0xef4444, 1)
    this.winLine.setLineWidth(4)
    this.winLine.setDepth(20)
  }

  private showGameOverOverlay(_winnerName: string) {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '五子棋',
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

    const col = Math.round(
      (pointer.x - BOARD_OFFSET_X - PAD) / CELL,
    )
    const row = Math.round(
      (pointer.y - BOARD_OFFSET_Y - PAD) / CELL,
    )
    if (col < 0 || col >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE) return
    if (this.board[col]?.[row]) return

    this.commitMove(col, row, 'black')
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
    const x = BOARD_OFFSET_X + PAD + col * CELL
    const y = BOARD_OFFSET_Y + PAD + row * CELL
    this.hoverStone.setPosition(x, y)
    this.hoverStone.setFillStyle(0x111111, 0.32)
    this.hoverStone.setVisible(true)
  }

  // ─────────── Move commit ───────────────────────────────────────────

  private commitMove(col: number, row: number, player: Stone) {
    this.board[col]![row] = player
    this.history.push({ col, row, player })

    const stone = this.drawStone(col, row, player)
    this.stoneContainers.set(`${col},${row}`, stone)

    // Place animation: scale 0 你?1
    stone.setScale(0)
    this.tweens.add({
      targets: stone,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
    })

    // SFX
    sound.stoneDrop()

    // Update last-move marker
    if (this.lastMoveMarker) this.lastMoveMarker.destroy()
    this.lastMoveMarker = this.drawLastMoveMarker(col, row)

    this.moveCountText.setText(`你?${this.history.length} 手`)

    // Win?
    const winLine = this.checkWin(col, row, player)
    if (winLine) {
      this.gameOver = true
      this.drawWinLine(winLine)
      const _winnerName = this.turnManager.current().name
      this.time.delayedCall(400, () => {
        this.showGameOverOverlay(_winnerName)
        sound.win()
      })
      this.input.once('pointerdown', () => this.scene.restart())
      this.refreshStatus()
      return
    }

    // Draw?
    if (this.history.length >= BOARD_SIZE * BOARD_SIZE) {
      this.gameOver = true
      this.time.delayedCall(200, () => this.showGameOverOverlay('平局'))
      this.input.once('pointerdown', () => this.scene.restart())
      this.refreshStatus()
      return
    }

    // Next turn
    this.turnManager.next()
    this.refreshStatus()

    // Trigger AI if PvAI and it's AI's turn
    if (this.mode === 'PvAI' && this.turnManager.current().id === 'p2') {
      this.runAI()
    }
  }

  private async runAI() {
    this.isAIThinking = true
    this.refreshStatus()
    // small "thinking" delay to feel natural
    const delay = 450 + Math.random() * 250
    await new Promise<void>((resolve) => {
      this.time.delayedCall(delay, resolve)
    })

    const move = findBestMove(this.board, 'white', 'black')
    this.isAIThinking = false

    if (!move) return // shouldn't happen unless board is full (handled above)
    this.commitMove(move.col, move.row, 'white')
  }

  // ─────────── Status / indicators ──────────────────────────────────

  private refreshStatus() {
    if (!this.chrome) return
    if (this.gameOver) {
      this.chrome.setStatus('本局结束')
      return
    }
    if (this.isAIThinking) {
      this.chrome.setStatus('AI 思考中…')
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
      this.chrome.setStatus(isP1 ? '轮到你了，点击棋盘落子' : 'AI 回合')
    } else {
      this.chrome.setStatus(`${current.name} 落子`)
    }
  }

  // ─────────── Win detection ─────────────────────────────────────────

  private checkWin(
    col: number,
    row: number,
    player: Stone,
  ): { col: number; row: number }[] | null {
    const dirs: Array<[number, number]> = [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ]
    for (const [dc, dr] of dirs) {
      const line = [{ col, row }]
      for (let k = 1; k < 5; k++) {
        const c = col + dc * k
        const r = row + dr * k
        if (c < 0 || c >= BOARD_SIZE || r < 0 || r >= BOARD_SIZE) break
        if (this.board[c]?.[r] !== player) break
        line.push({ col: c, row: r })
      }
      for (let k = 1; k < 5; k++) {
        const c = col - dc * k
        const r = row - dr * k
        if (c < 0 || c >= BOARD_SIZE || r < 0 || r >= BOARD_SIZE) break
        if (this.board[c]?.[r] !== player) break
        line.unshift({ col: c, row: r })
      }
      if (line.length >= 5) return line.slice(0, 5)
    }
    return null
  }
}

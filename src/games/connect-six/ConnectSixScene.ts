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

const PAD = 20
const BOARD_W = (BOARD_SIZE - 1) * CELL + PAD * 2
const BOARD_OFFSET_X = Math.floor((640 - BOARD_W) / 2)
const BOARD_OFFSET_Y = 60

export default class ConnectSixScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private board: Board = []
  private stoneContainers = new Map<string, Phaser.GameObjects.Container>()
  private lastMoveMarker: Phaser.GameObjects.Container | null = null
  private hoverStone: Phaser.GameObjects.Arc | null = null
  private chrome: EditorialChrome | null = null
  private p1Label!: Phaser.GameObjects.Text
  private p2Label!: Phaser.GameObjects.Text
  private history: { col: number; row: number; player: Stone }[] = []
  private gameOver = false
  private isAIThinking = false

  constructor() {
    super('connect-six')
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

    this.drawBoard()
    this.drawTopBar()
    this.setupHoverPreview()
    this.refreshStatus()
    this.input.on('pointerdown', this.handleClick, this)
    this.input.on('pointermove', this.handlePointerMove, this)
  }

  private drawBoard() {
    const g = this.add.graphics()
    const x0 = BOARD_OFFSET_X
    const y0 = BOARD_OFFSET_Y
    g.fillStyle(0xe8c170, 1)
    g.fillRect(x0, y0, BOARD_W, BOARD_W)
    for (let y = y0 + 8; y < y0 + BOARD_W; y += 22) {
      g.beginPath()
      g.moveTo(x0, y)
      for (let x = x0; x <= x0 + BOARD_W; x += 8) {
        g.lineTo(x, y + Math.sin(x * 0.04 + y * 0.13) * 2.2)
      }
      g.strokePath()
    }
    g.lineStyle(2, 0x6b3a1b, 1)
    g.strokeRect(x0, y0, BOARD_W, BOARD_W)
    g.lineStyle(0.7, 0x4a2a0a, 0.7)
    for (let i = 0; i < BOARD_SIZE; i++) {
      const p = PAD + i * CELL
      g.lineBetween(x0 + PAD, y0 + p, x0 + PAD + (BOARD_SIZE - 1) * CELL, y0 + p)
      g.lineBetween(x0 + p, y0 + PAD, x0 + p, y0 + PAD + (BOARD_SIZE - 1) * CELL)
    }
    g.fillStyle(0x2a1a04, 1)
    for (const [c, r] of [[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]] as Array<[number, number]>) {
      g.fillCircle(x0 + PAD + c * CELL, y0 + PAD + r * CELL, 2.5)
    }
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '六子棋',
      subtitle: '15×15 棋盘，连成 6 子胜',
      tag: this.mode,

    })

  
    this.p1Label = this.add.text(-1000, -1000, '').setVisible(false)
    this.p2Label = this.add.text(-1000, -1000, '').setVisible(false)}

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
    const c = this.add.container(x, y)
    c.setDepth(10)
    const shadow = this.add.ellipse(1.5, 2.5, r * 2.05, r * 1.5, 0x000000, 0.28)
    c.add(shadow)
    const body = this.add.circle(0, 0, r, fill, 1)
    body.setStrokeStyle(0.8, player === 'black' ? 0x000000 : 0xc8c8c8, 0.6)
    c.add(body)
    const hl = this.add.ellipse(0, -r * 0.35, r * 1.4, r * 0.3, 0xffffff, player === 'black' ? 0.12 : 0.3)
    c.add(hl)
    return c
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

  private drawWinLine(line: { col: number; row: number }[]) {
    const a = line[0]!
    const b = line[line.length - 1]!
    const x1 = BOARD_OFFSET_X + PAD + a.col * CELL
    const y1 = BOARD_OFFSET_Y + PAD + a.row * CELL
    const x2 = BOARD_OFFSET_X + PAD + b.col * CELL
    const y2 = BOARD_OFFSET_Y + PAD + b.row * CELL
    const glow = this.add.line(0, 0, x1, y1, x2, y2, 0xef4444, 0.25)
    glow.setLineWidth(10)
    glow.setDepth(19)
    const win = this.add.line(0, 0, x1, y1, x2, y2, 0xef4444, 1)
    win.setLineWidth(4)
    win.setDepth(20)
  }

  private showGameOverOverlay(_winnerName: string) {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '六子棋',
      cta: '点击再来一局',
    })
  }

  private isPlayerTurn(): boolean {
    if (this.gameOver || this.isAIThinking) return false
    if (this.mode === 'PvAI') return this.turnManager.current().id === 'p1'
    return true
  }

  private handleClick(pointer: Phaser.Input.Pointer) {
    if (this.gameOver) {
      this.scene.restart()
      return
    }
    if (!this.isPlayerTurn()) return
    if (this.hoverStone) this.hoverStone.setVisible(false)
    const col = Math.round((pointer.x - BOARD_OFFSET_X - PAD) / CELL)
    const row = Math.round((pointer.y - BOARD_OFFSET_Y - PAD) / CELL)
    if (col < 0 || col >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE) return
    if (this.board[col]?.[row]) return
    const current = this.turnManager.current()
    const player: Stone = current.id === 'p1' ? 'black' : 'white'
    this.commitMove(col, row, player)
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
    this.hoverStone.setPosition(
      BOARD_OFFSET_X + PAD + col * CELL,
      BOARD_OFFSET_Y + PAD + row * CELL,
    )
    this.hoverStone.setFillStyle(player === 'black' ? 0x111111 : 0xfafafa, 0.32)
    this.hoverStone.setVisible(true)
  }

  private async commitMove(col: number, row: number, player: Stone) {
    this.board[col]![row] = player
    this.history.push({ col, row, player })
    const stone = this.drawStone(col, row, player)
    this.stoneContainers.set(`${col},${row}`, stone)
    stone.setScale(0)
    this.tweens.add({
      targets: stone,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
    })
    sound.stoneDrop()
    this.drawLastMoveMarker(col, row)
    const win = this.checkWin(col, row, player)
    if (win) {
      this.gameOver = true
      this.drawWinLine(win)
      const _winnerName = this.turnManager.current().name
      this.time.delayedCall(400, () => this.showGameOverOverlay(_winnerName))
      this.refreshStatus()
      return
    }
    this.turnManager.next()
    this.refreshStatus()
    if (this.mode === 'PvAI' && this.turnManager.current().id === 'p2') {
      this.runAI()
    }
  }

  private async runAI() {
    this.isAIThinking = true
    this.refreshStatus()
    await new Promise<void>((r) => this.time.delayedCall(450 + Math.random() * 250, r))
    const move = findBestMove(this.board, 'white')
    this.isAIThinking = false
    if (!move) return
    this.commitMove(move.col, move.row, 'white')
  }

  private checkWin(
    col: number,
    row: number,
    player: Stone,
  ): { col: number; row: number }[] | null {
    const dirs: Array<[number, number]> = [[1, 0], [0, 1], [1, 1], [1, -1]]
    for (const [dc, dr] of dirs) {
      const line = [{ col, row }]
      for (let k = 1; k < 6; k++) {
        const c = col + dc * k
        const r = row + dr * k
        if (c < 0 || c >= BOARD_SIZE || r < 0 || r >= BOARD_SIZE) break
        if (this.board[c]?.[r] !== player) break
        line.push({ col: c, row: r })
      }
      for (let k = 1; k < 6; k++) {
        const c = col - dc * k
        const r = row - dr * k
        if (c < 0 || c >= BOARD_SIZE || r < 0 || r >= BOARD_SIZE) break
        if (this.board[c]?.[r] !== player) break
        line.unshift({ col: c, row: r })
      }
      if (line.length >= 6) return line.slice(0, 6)
    }
    return null
  }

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
      this.chrome!.setStatus(isP1 ? '你的回合 · 连成 6 子胜' : 'AI 回合')
    } else {
      this.chrome!.setStatus(`${current.name} 落子`)
    }
  }
}

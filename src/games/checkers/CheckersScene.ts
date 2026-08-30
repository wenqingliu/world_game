import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, PieceColor, Position, Board } from './types'
import {
  BOARD_SIZE,
  CELL,
  BOARD_OFFSET_X,
  BOARD_OFFSET_Y,
  P1_GOAL,
  P2_GOAL,
  createInitialBoard,
  getReachable,
  isValid,
  isInTriangle,
  parseKey,
  posKey,
} from './board'
import { aiMove } from './ai'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const BOARD_PX = BOARD_SIZE * CELL // 9 * 56 = 504

export default class CheckersScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private board: Board = new Map()
  private currentTurn: PieceColor = 'red'
  private selected: Position | null = null
  private reachableCells: Position[] = []
  private hintDots: Phaser.GameObjects.Arc[] = []
  private gameOver = false
  private isAIThinking = false

  private pieceContainer!: Phaser.GameObjects.Container
  private chrome: EditorialChrome | null = null
  private turnLabel!: Phaser.GameObjects.Text
  private turnLabelP2!: Phaser.GameObjects.Text
  private pCountText!: Phaser.GameObjects.Text
  private aiCountText!: Phaser.GameObjects.Text

  constructor() {
    super('checkers')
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
    this.board = createInitialBoard()
    this.currentTurn = 'red'
    this.selected = null
    this.reachableCells = []
    this.gameOver = false
    this.isAIThinking = false

    this.drawBoard()
    this.drawTopBar()
    this.drawPieces()
    this.refreshUI()
    this.setupInput()
  }

  // ─────────── Drawing ───────────────────────────────────────────────

  private drawBoard() {
    const g = this.add.graphics()

    // Wood frame
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(
      BOARD_OFFSET_X - 8,
      BOARD_OFFSET_Y - 8,
      BOARD_PX + 16,
      BOARD_PX + 16,
    )
    g.lineStyle(1, 0x4a2410, 1)
    g.strokeRect(
      BOARD_OFFSET_X - 8,
      BOARD_OFFSET_Y - 8,
      BOARD_PX + 16,
      BOARD_PX + 16,
    )

    // Green felt
    g.fillStyle(0x0a4a30, 1)
    g.fillRect(BOARD_OFFSET_X, BOARD_OFFSET_Y, BOARD_PX, BOARD_PX)
    // Felt highlight
    g.fillStyle(0xffffff, 0.04)
    g.fillRect(BOARD_OFFSET_X, BOARD_OFFSET_Y, BOARD_PX, BOARD_PX * 0.5)
    g.fillStyle(0x000000, 0.1)
    g.fillRect(
      BOARD_OFFSET_X,
      BOARD_OFFSET_Y + BOARD_PX * 0.5,
      BOARD_PX,
      BOARD_PX * 0.5,
    )

    // Grid dots (Chinese checkers uses point-to-point, not square cells)
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const x = this.gridToX(c)
        const y = this.gridToY(r)
        g.fillStyle(0x000000, 0.4)
        g.fillCircle(x, y, 2)
      }
    }

    // Highlight goal triangles subtly
    this.drawTriangleHighlight(g, P1_GOAL, 0x3a8fd6)
    this.drawTriangleHighlight(g, P2_GOAL, 0xe85a4f)

    this.pieceContainer = this.add.container(0, 0)
    this.pieceContainer.setDepth(20)
  }

  private drawTriangleHighlight(
    g: Phaser.GameObjects.Graphics,
    triangle: Position[],
    color: number,
  ) {
    g.lineStyle(2, color, 0.35)
    for (const p of triangle ) {
      g.strokeCircle(this.gridToX(p.col), this.gridToY(p.row), CELL * 0.45)
    }
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: 'checkers',
      subtitle: '跳跃移动，最快到对角',
      tag: this.mode,

    })

  
    this.turnLabel = this.add.text(-1000, -1000, '').setVisible(false)
    this.turnLabelP2 = this.add.text(-1000, -1000, '').setVisible(false)
    this.pCountText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiCountText = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawPieces() {
    this.pieceContainer.removeAll(true)
    for (const [key, color] of this.board ) {
      const pos = parseKey(key)
      const piece = this.makePiece(pos, color)
      this.pieceContainer.add(piece)
    }
  }

  private makePiece(
    pos: Position,
    color: PieceColor,
    isSelected = false,
  ): Phaser.GameObjects.Container {
    const x = this.gridToX(pos.col)
    const y = this.gridToY(pos.row)
    const r = CELL * 0.38
    const container = this.add.container(x, y)

    // Shadow
    const shadow = this.add.ellipse(1.5, 2.5, r * 2, r * 1.5, 0x000000, 0.3)
    container.add(shadow)

    // Body
    const fill = color === 'red' ? 0xe85a4f : 0x3a8fd6
    const body = this.add.circle(0, 0, r, fill, 1)
    body.setStrokeStyle(1, color === 'red' ? 0xc0392b : 0x1e5a8a, 0.8)
    container.add(body)

    // Highlight
    const hl = this.add.circle(-r * 0.3, -r * 0.3, r * 0.3, 0xffffff, color === 'red' ? 0.3 : 0.4)
    container.add(hl)

    if (isSelected) {
      const ring = this.add.circle(0, 0, r + 4, 0xfbbf24, 0)
      ring.setStrokeStyle(2, 0xfbbf24, 1)
      container.add(ring)
    }

    return container
  }

  private setupInput() {
    this.input.on('pointerdown', this.handleClick, this)
  }

  // ─────────── Input ─────────────────────────────────────────────────

  private handleClick(pointer: Phaser.Input.Pointer) {
    if (this.gameOver || this.isAIThinking) return
    if (this.currentTurn !== 'red') return

    const col = this.xToGrid(pointer.x)
    const row = this.yToGrid(pointer.y)
    if (!isValid({ col, row })) return

    const key = posKey({ col, row })
    const piece = this.board.get(key)

    if (this.selected) {
      // Check if click is on a reachable cell
      const isReachable = this.reachableCells.some(
        (p) => p.col === col && p.row === row,
      )
      if (isReachable) {
        this.movePiece(this.selected, { col, row })
        return
      }
      // Click on own piece: switch selection
      if (piece === 'red') {
        this.selectPiece({ col, row })
        return
      }
      // Otherwise: deselect
      this.clearSelection()
      return
    }

    // No selection: select own piece
    if (piece === 'red') {
      this.selectPiece({ col, row })
    }
  }

  private selectPiece(pos: Position) {
    this.clearHints()
    this.selected = pos
    this.reachableCells = getReachable(pos, this.board)
    this.showHints(this.reachableCells)
    this.refreshPieces()
  }

  private clearSelection() {
    this.selected = null
    this.reachableCells = []
    this.clearHints()
    this.refreshPieces()
  }

  private clearHints() {
    for (const h of this.hintDots) h.destroy()
    this.hintDots = []
  }

  private showHints(cells: Position[]) {
    this.clearHints()
    for (const c of cells ) {
      const x = this.gridToX(c.col)
      const y = this.gridToY(c.row)
      const isInGoal = isInTriangle(c, P1_GOAL)
      const hint = this.add.circle(x, y, CELL * 0.18, 0xfbbf24, isInGoal ? 0.7 : 0.5)
      hint.setStrokeStyle(1, 0xffffff, 0.8)
      hint.setDepth(15)
      this.hintDots.push(hint)
    }
  }

  private movePiece(from: Position, to: Position) {
    const key = posKey(from)
    const color = this.board.get(key)!
    this.board.delete(key)
    this.board.set(posKey(to), color)

    this.clearSelection()
    sound.place()
    this.refreshPieces()
    this.refreshUI()

    if (this.checkWin()) return

    this.currentTurn = this.currentTurn === 'red' ? 'blue' : 'red'
    this.refreshUI()

    if (this.currentTurn === 'blue' && this.mode === 'PvAI') {
      this.runAI()
    }
  }

  private async runAI() {
    this.isAIThinking = true
    this.refreshUI()
    await new Promise<void>((r) => this.time.delayedCall(500 + Math.random() * 300, r))

    const move = aiMove(this.board, 'blue', P2_GOAL)
    this.isAIThinking = false
    if (move) {
      this.board.delete(posKey(move.from))
      this.board.set(posKey(move.to), 'blue')
      sound.place()
      this.refreshPieces()
    }

    if (this.checkWin()) return
    this.currentTurn = 'red'
    this.refreshUI()
  }

  // ─────────── Win check ─────────────────────────────────────────────

  private checkWin(): boolean {
    const p1InGoal = this.countInGoal('red', P1_GOAL)
    const p2InGoal = this.countInGoal('blue', P2_GOAL)
    if (p1InGoal === 10) {
      this.endGame(true)
      return true
    }
    if (p2InGoal === 10) {
      this.endGame(false)
      return true
    }
    return false
  }

  private countInGoal(color: PieceColor, goal: Position[]): number {
    let count = 0
    for (const g of goal ) {
      if (this.board.get(posKey(g)) === color) count++
    }
    return count
  }

  private endGame(_playerWon: boolean) {
    showEditorialEndOverlay(this, {
      title: '你率先到达对角',
      body: '',
      caption: 'checkers',
      cta: '点击再来一局',
    })
  }

  // ─────────── UI refresh ────────────────────────────────────────────

  private refreshPieces() {
    this.pieceContainer.removeAll(true)
    for (const [key, color] of this.board ) {
      const pos = parseKey(key)
      const isSel =
        this.selected !== null &&
        this.selected.col === pos.col &&
        this.selected.row === pos.row
      this.pieceContainer.add(this.makePiece(pos, color, isSel))
    }
  }

  private refreshUI() {
    const p2InGoal = this.countInGoal('blue', P2_GOAL)

    this.pCountText.setText(`已到对角 $) {p1InGoal}/10`)
    this.aiCountText.setText(`已到对角 ${p2InGoal}/10`)

    const isP1Turn = this.currentTurn === 'red'
    this.turnLabel.setColor(isP1Turn ? '#0f172a' : '#94a3b8')
    this.turnLabel.setFontStyle(isP1Turn ? 'bold' : 'normal')
    this.turnLabelP2.setColor(isP1Turn ? '#94a3b8' : '#0f172a')
    this.turnLabelP2.setFontStyle(isP1Turn ? 'normal' : 'bold')

    if (this.gameOver) {
      this.chrome!.setStatus('本局结束')
    } else if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
    } else if (isP1Turn) {
      this.chrome!.setStatus(this.selected ? '选择目标位置' : '点击红子选择 · 跳跃距离任意')
    } else {
      this.chrome!.setStatus('AI 回合你')
    }
  }

  // ─────────── Coord helpers ─────────────────────────────────────────

  private gridToX(col: number) {
    return BOARD_OFFSET_X + CELL / 2 + col * CELL
  }
  private gridToY(row: number) {
    return BOARD_OFFSET_Y + CELL / 2 + row * CELL
  }
  private xToGrid(x: number) {
    return Math.round((x - BOARD_OFFSET_X - CELL / 2) / CELL)
  }
  private yToGrid(y: number) {
    return Math.round((y - BOARD_OFFSET_Y - CELL / 2) / CELL)
  }
}

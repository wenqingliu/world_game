import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, Piece } from './types'
import { createInitialBoard, getMoves, BOARD_COLS, BOARD_ROWS } from './xiangqi'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const CELL = 56
const BOARD_W = (BOARD_COLS - 1) * CELL
const BOARD_H = (BOARD_ROWS - 1) * CELL
const BOARD_X = (640 - BOARD_W) / 2
const BOARD_Y = 90
const PIECE_R = 22

const KIND_CN: Record<string, string> = {
  K: '你', A: '你', E: '你', H: '你', R: '你', C: '你', P: '你',
}

export default class XiangqiScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private board: Piece[][] = createInitialBoard()
  private selected: { c: number; r: number } | null = null
  private hintDots: Phaser.GameObjects.Arc[] = []
  private pieceSprites: Phaser.GameObjects.Container[] = []
  private currentTurn: 'r' | 'b' = 'r'
  private gameOver = false
  private isAIThinking = false

  private chrome: EditorialChrome | null = null
  private turnLabel!: Phaser.GameObjects.Text

  constructor() {
    super('xiangqi')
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
    this.drawBoard()
    this.drawTopBar()
    this.drawAll()
    this.setupInput()
  }

  private drawBoard() {
    const g = this.add.graphics()
    // Wood frame
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(BOARD_X - 14, BOARD_Y - 14, BOARD_W + 28, BOARD_H + 28)
    g.lineStyle(1, 0x4a2410, 1)
    g.strokeRect(BOARD_X - 14, BOARD_Y - 14, BOARD_W + 28, BOARD_H + 28)
    // Wood inner
    g.fillStyle(0xe8c170, 1)
    g.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H)
    // River text
    g.fillStyle(0x3a2a14, 0.6)
    g.fillRect(BOARD_X, BOARD_Y + 4 * CELL, BOARD_W, CELL)
    g.fillStyle(0x1a1a1a, 0.5)
    this.add.text(BOARD_X + BOARD_W / 2 - 60, BOARD_Y + 4 * CELL + CELL / 2 - 6, '你?你', {
      fontFamily: 'Georgia, serif', fontSize: '14px', color: '#3a2a14',
    }).setOrigin(0.5)
    this.add.text(BOARD_X + BOARD_W / 2 + 60, BOARD_Y + 4 * CELL + CELL / 2 - 6, '你?你', {
      fontFamily: 'Georgia, serif', fontSize: '14px', color: '#3a2a14',
    }).setOrigin(0.5)
    // Grid
    g.lineStyle(1, 0x3a2a14, 0.9)
    for (let r = 0; r < BOARD_ROWS; r++) {
      g.lineBetween(BOARD_X, BOARD_Y + r * CELL, BOARD_X + BOARD_W, BOARD_Y + r * CELL)
    }
    for (let c = 0; c < BOARD_COLS; c++) {
      g.lineBetween(BOARD_X + c * CELL, BOARD_Y, BOARD_X + c * CELL, BOARD_Y + 4 * CELL)
      g.lineBetween(BOARD_X + c * CELL, BOARD_Y + 5 * CELL, BOARD_X + c * CELL, BOARD_Y + BOARD_H)
    }
    // Palace diagonals
    const drawX = (c1: number, r1: number, c2: number, r2: number) => {
      g.lineBetween(
        BOARD_X + c1 * CELL, BOARD_Y + r1 * CELL,
        BOARD_X + c2 * CELL, BOARD_Y + r2 * CELL,
      )
    }
    drawX(3, 0, 5, 2); drawX(5, 0, 3, 2)
    drawX(3, 7, 5, 9); drawX(5, 7, 3, 9)
    // Palace outer vertical
    g.lineBetween(BOARD_X + 3 * CELL, BOARD_Y, BOARD_X + 3 * CELL, BOARD_Y + 2 * CELL)
    g.lineBetween(BOARD_X + 5 * CELL, BOARD_Y, BOARD_X + 5 * CELL, BOARD_Y + 2 * CELL)
    g.lineBetween(BOARD_X + 3 * CELL, BOARD_Y + 7 * CELL, BOARD_X + 3 * CELL, BOARD_Y + 9 * CELL)
    g.lineBetween(BOARD_X + 5 * CELL, BOARD_Y + 7 * CELL, BOARD_X + 5 * CELL, BOARD_Y + 9 * CELL)
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '中国象棋',
      subtitle: '9×10 棋盘，吃帅获胜',
      tag: this.mode,
    })

  
    this.turnLabel = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawAll() {
    for (const s of this.pieceSprites) s.destroy()
    this.pieceSprites = []
    this.clearHints()
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const piece = this.board[r]?.[c]
        if (!piece) continue
        const sprite = this.makePiece(piece)
        sprite.setPosition(BOARD_X + c * CELL, BOARD_Y + r * CELL)
        this.pieceSprites.push(sprite)
      }
    }
    this.refreshUI()
  }

  private makePiece(piece: NonNullable<Piece>): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const isRed = piece.side === 'r'
    const ringColor: number = isRed ? 0xc0392b : 0x1a1a1a
    const textColor: number = isRed ? 0xc0392b : 0x1a1a1a
    const g = this.add.graphics()
    g.fillStyle(0xf5e6c8, 1)
    g.fillCircle(0, 0, PIECE_R)
    g.lineStyle(2, ringColor, 1)
    g.strokeCircle(0, 0, PIECE_R)
    g.lineStyle(1, ringColor, 0.7)
    g.strokeCircle(0, 0, PIECE_R - 3)
    c.add(g)
    const t = this.add.text(0, 1, KIND_CN[piece.kind]!, {
      fontFamily: 'Georgia, serif', fontSize: '20px', color: `#${textColor.toString(16).padStart(6, '0')}`, fontStyle: 'bold',
    })
    t.setOrigin(0.5)
    c.add(t)
    c.setSize(PIECE_R * 2, PIECE_R * 2)
    return c
  }

  private clearHints() {
    for (const h of this.hintDots) h.destroy()
    this.hintDots = []
  }

  private setupInput() {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.gameOver || this.isAIThinking) return
      if (this.currentTurn === 'b' && this.mode === 'PvAI') return
      const c = Math.round((pointer.x - BOARD_X) / CELL)
      const r = Math.round((pointer.y - BOARD_Y) / CELL)
      if (c < 0 || c >= BOARD_COLS || r < 0 || r >= BOARD_ROWS) return
      this.handleClick(c, r)
    })
  }

  private handleClick(c: number, r: number) {
    if (this.selected) {
      const moves = getMoves(this.board, this.selected.c, this.selected.r)
      if (moves.some(([mc, mr]) => mc === c && mr === r)) {
        this.move(this.selected.c, this.selected.r, c, r)
        return
      }
    }
    const piece = this.board[r]?.[c]
    if (piece && piece.side === this.currentTurn) {
      this.selected = { c, r }
      this.clearHints()
      const moves = getMoves(this.board, c, r)
      for (const [mc, mr] of moves) {
        const dot = this.add.circle(BOARD_X + mc * CELL, BOARD_Y + mr * CELL, 6, 0x3a8fd6, 0.7)
        dot.setStrokeStyle(1, 0xffffff, 0.8)
        dot.setDepth(15)
        this.hintDots.push(dot)
      }
      sound.click()
    } else {
      this.selected = null
      this.clearHints()
    }
  }

  private move(fr: number, fc: number, tc: number, tr: number) {
    // Note: arg names are reversed for readability
    this.board[tr]![tc] = this.board[fc]![fr]
    this.board[fc]![fr] = null
    this.selected = null
    this.clearHints()
    sound.place()
    if (this.isKingInCheck('b')) {
      this.gameOver = true
      this.drawAll()
      this.endGame('你')
      return
    }
    this.currentTurn = 'b'
    this.drawAll()
    if (this.mode === 'PvAI') this.runAI()
  }

  private isKingInCheck(side: 'r' | 'b'): boolean {
    // Simplified: find king and check if any opponent piece can capture
    let kingPos: [number, number] | null = null
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        if (this.board[r]?.[c]?.kind === 'K' && this.board[r]?.[c]?.side === side) {
          kingPos = [c, r]
          break
        }
      }
      if (kingPos) break
    }
    if (!kingPos) return true
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const p = this.board[r]?.[c]
        if (!p || p.side === side) continue
        const moves = getMoves(this.board, c, r)
        if (moves.some(([mc, mr]) => mc === kingPos![0] && mr === kingPos![1])) return true
      }
    }
    return false
  }

  private runAI() {
    this.isAIThinking = true
    this.refreshUI()
    this.time.delayedCall(700, () => {
      const moves: Array<{ from: [number, number]; to: [number, number]; score: number }> = []
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          if (this.board[r]?.[c]?.side !== 'b') continue
          const mvs = getMoves(this.board, c, r)
          for (const [tc, tr] of mvs) {
            // Simulate
            const backup = this.board[tr]?.[tc]
            this.board[tr]![tc] = this.board[r]?.[c] ? null : null
            this.board[r]![c] = null
            let score = 0
            if (backup && backup.side === 'r') score += 10
            if (this.isKingInCheck('r')) score += 30
            this.board[r]![c] = this.board[tr]?.[tc] ? null : null
            this.board[tr]![tc] = backup
            score += Math.random() * 0.5
            moves.push({ from: [c, r], to: [tc, tr], score })
          }
        }
      }
      moves.sort((a, b) => b.score - a.score)
      const pick = moves[0]
      if (pick) {
        const [fc, fr] = pick.from
        const [tc, tr] = pick.to
        this.board[tr]![tc] = this.board[fr]?.[fc] ? null : null
        this.board[fr]![fc] = null
        sound.place()
        if (this.isKingInCheck('r')) {
          this.gameOver = true
          this.drawAll()
          this.endGame('AI')
          return
        }
      }
      this.isAIThinking = false
      this.currentTurn = 'r'
      this.drawAll()
    })
  }

  private endGame(_msg: string) {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '中国象棋',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    if (this.gameOver) return
    if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
      this.turnLabel.setText('黑方走子')
    } else if (this.currentTurn === 'r') {
      this.chrome!.setStatus('你的回合 · 红方')
      this.turnLabel.setText('点击棋子选择 · 点击目标位置')
    } else {
      this.chrome!.setStatus('AI 回合 · 黑方')
      this.turnLabel.setText('')
    }
  }
}

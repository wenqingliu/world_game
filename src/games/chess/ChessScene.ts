import Phaser from 'phaser'
import { Chess, type Square } from 'chess.js'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { flashCapture } from '../shared/animations'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const BOARD_SIZE = 8
const CELL = 64
const BOARD_PX = BOARD_SIZE * CELL
const BOARD_X = (640 - BOARD_PX) / 2
const BOARD_Y = 90

const PIECE_GLYPHS: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
}

export default class ChessScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private chess = new Chess()
  private selectedSquare: Square | null = null
  private hintDots: Phaser.GameObjects.Arc[] = []
  private pieceSprites: Phaser.GameObjects.Text[] = []
  private gameOver = false
  private isAIThinking = false

  private chrome: EditorialChrome | null = null
  private turnLabel!: Phaser.GameObjects.Text

  constructor() {
    super('chess')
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
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const x = BOARD_X + c * CELL
        const y = BOARD_Y + r * CELL
        const light = (r + c) % 2 === 0
        g.fillStyle(light ? 0xf0d9b5 : 0xb58863, 1)
        g.fillRect(x, y, CELL, CELL)
      }
    }
    g.lineStyle(3, 0x3a2a1a, 1)
    g.strokeRect(BOARD_X, BOARD_Y, BOARD_PX, BOARD_PX)
    for (let i = 0; i < 8; i++) {
      this.add.text(BOARD_X - 12, BOARD_Y + i * CELL + CELL / 2, String(8 - i), {
        fontFamily: 'Georgia, serif', fontSize: '10px',
        color: '#8a7a6a',
      }).setOrigin(0.5)
      this.add.text(BOARD_X + i * CELL + CELL / 2, BOARD_Y + BOARD_PX + 12, 'abcdefgh'[i], {
        fontFamily: 'Georgia, serif', fontSize: '10px',
        color: '#8a7a6a',
      }).setOrigin(0.5)
    }
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '国际象棋',
      subtitle: '经典 8×8 棋盘，64 格',
      tag: this.mode,
    })

  
    this.turnLabel = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawAll() {
    for (const t of this.pieceSprites) t.destroy()
    this.pieceSprites = []
    this.clearHints()

    const board = this.chess.board()
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const row = board[r]
        if (!row) continue
        const piece = row[c]
        if (!piece) continue
        const x = BOARD_X + c * CELL + CELL / 2
        const y = BOARD_Y + r * CELL + CELL / 2
        const glyph = PIECE_GLYPHS[`${piece.color}${piece.type}`]
        const color = piece.color === 'w' ? '#0f172a' : '#1a1a1a'
        const t = this.add.text(x, y, glyph, {
          fontFamily: 'Arial, sans-serif', fontSize: '42px',
          color,
        })
        t.setOrigin(0.5)
        t.setStroke('#fafafa', 1)
        t.setDepth(20)
        this.pieceSprites.push(t)
      }
    }
    this.refreshUI()
  }

  private clearHints() {
    for (const h of this.hintDots) h.destroy()
    this.hintDots = []
  }

  private setupInput() {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.gameOver || this.isAIThinking) return
      if (this.chess.turn() !== 'w') return
      const c = Math.floor((pointer.x - BOARD_X) / CELL)
      const r = Math.floor((pointer.y - BOARD_Y) / CELL)
      if (c < 0 || c >= 8 || r < 0 || r >= 8) return
      const file = 'abcdefgh'[c]!
      const rank = (8 - r).toString()
      const square = `${file}${rank}` as Square
      this.handleClick(square)
    })
  }

  private handleClick(square: Square) {
    if (this.selectedSquare) {
      try {
        const move = this.chess.move({
          from: this.selectedSquare,
          to: square,
          promotion: 'q',
        })
        if (move) {
          sound.place()
          if (move.captured || move.flags.includes('e')) {
            const fc = 'abcdefgh'.indexOf(move.to[0]!)
            const fr = 8 - parseInt(move.to[1]!, 10)
            flashCapture(this, BOARD_X + fc * CELL + CELL / 2, BOARD_Y + fr * CELL + CELL / 2, CELL)
          }
          this.selectedSquare = null
          this.clearHints()
          this.drawAll()
          this.checkGameOver()
          if (!this.gameOver && this.chess.turn() === 'b' && this.mode === 'PvAI') {
            this.runAI()
          }
          return
        }
      } catch {
        // fall through
      }
      if (this.selectedSquare === square) {
        this.selectedSquare = null
        this.clearHints()
        this.drawAll()
        return
      }
    }
    const piece = this.chess.get(square)
    if (piece && piece.color === this.chess.turn()) {
      this.selectedSquare = square
      this.drawAll()
      this.showHints(square)
      sound.click()
    } else {
      this.selectedSquare = null
      this.clearHints()
      this.drawAll()
    }
  }

  private showHints(from: Square) {
    this.clearHints()
    const moves = this.chess.moves({ square: from, verbose: true })
    for (const m of moves ) {
      const c = 'abcdefgh'.indexOf(m.to[0]!)
      const r = 8 - parseInt(m.to[1]!, 10)
      const x = BOARD_X + c * CELL + CELL / 2
      const y = BOARD_Y + r * CELL + CELL / 2
      const isCapture = m.captured || m.flags.includes('e')
      const dot = this.add.circle(x, y, 10, isCapture ? 0xe85a4f : 0x3a8fd6, 0.6)
      dot.setStrokeStyle(1, 0xffffff, 0.8)
      dot.setDepth(15)
      this.hintDots.push(dot)
    }
  }

  private runAI() {
    this.isAIThinking = true
    this.refreshUI()
    this.time.delayedCall(500, () => {
      const moves = this.chess.moves({ verbose: true })
      if (moves.length === 0) {
        this.checkGameOver()
        this.isAIThinking = false
        return
      }
      let best = moves[0]!
      let bestScore = -Infinity
      for (const m of moves ) {
        let s = 0
        if (m.captured) {
          const v: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
          s += v[m.captured] ? 0 : 0
        }
        if (m.flags.includes('c') || m.flags.includes('e')) s += 2
        s += Math.random() * 0.5
        if (s > bestScore) {
          bestScore = s
          best = m
        }
      }
      this.chess.move({ from: best.from, to: best.to, promotion: 'q' })
      sound.place()
      if (best.captured || best.flags.includes('e')) {
        const fc = 'abcdefgh'.indexOf(best.to[0]!)
        const fr = 8 - parseInt(best.to[1]!, 10)
        flashCapture(this, BOARD_X + fc * CELL + CELL / 2, BOARD_Y + fr * CELL + CELL / 2, CELL)
      }
      this.isAIThinking = false
      this.drawAll()
      this.checkGameOver()
    })
  }

  private checkGameOver() {
    if (this.chess.isCheckmate()) {
      this.gameOver = true
      this.endGame(this.chess.turn() === 'b' ? '你' : 'AI', '将杀')
    } else if (this.chess.isStalemate()) {
      this.gameOver = true
      this.endGame('你', '逼和')
    } else if (this.chess.isDraw()) {
      this.gameOver = true
      this.endGame('你', '和棋')
    } else if (this.chess.inCheck()) {
      this.refreshUI()
    }
  }

  private endGame(_winner: string, _reason: string) {
    showEditorialEndOverlay(this, {
      title: '你赢了',
      body: '',
      caption: '国际象棋',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    if (this.gameOver) return
    if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
      this.turnLabel.setText('AI 落子')
    } else if (this.chess.turn() === 'w') {
      this.chrome!.setStatus(this.chess.inCheck() ? '将军你' : '你的回合')
      this.turnLabel.setText('白方走子')
    } else {
      this.chrome!.setStatus('AI 回合')
      this.turnLabel.setText('黑方走子')
    }
  }
}

import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, Piece } from './types'
import { createInitialBoard, getMoves, BOARD_SIZE } from './shogi'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const CELL = 56
const BOARD_PX = (BOARD_SIZE - 1) * CELL
const BOARD_X = (640 - BOARD_PX) / 2
const BOARD_Y = 110
const PIECE_R = 22

const KIND_CN: Record<string, string> = {
  K: '你', G: '你', S: '銀', N: '你', L: '你', B: '你', R: '你', P: '你',
}

export default class ShogiScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private board: Piece[][] = createInitialBoard()
  private selected: { c: number; r: number } | null = null
  private hintDots: Phaser.GameObjects.Arc[] = []
  private pieceSprites: Phaser.GameObjects.Container[] = []
  private currentTurn: 's' | 'g' = 's'
  private gameOver = false
  private isAIThinking = false
  private pendingPromote: { fromC: number; fromR: number; toC: number; toR: number } | null = null

  private chrome: EditorialChrome | null = null
  private turnLabel!: Phaser.GameObjects.Text

  constructor() {
    super('shogi')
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
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(BOARD_X - 14, BOARD_Y - 14, BOARD_PX + 28, BOARD_PX + 28)
    g.fillStyle(0xe8c170, 1)
    g.fillRect(BOARD_X, BOARD_Y, BOARD_PX, BOARD_PX)
    g.lineStyle(1, 0x3a2a14, 0.9)
    for (let i = 0; i < BOARD_SIZE; i++) {
      g.lineBetween(BOARD_X + i * CELL, BOARD_Y, BOARD_X + i * CELL, BOARD_Y + BOARD_PX)
      g.lineBetween(BOARD_X, BOARD_Y + i * CELL, BOARD_X + BOARD_PX, BOARD_Y + i * CELL)
    }
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '将棋',
      subtitle: '9×9 棋盘，吃王获胜',
      tag: this.mode,
    })

  
    this.turnLabel = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawAll() {
    for (const s of this.pieceSprites) s.destroy()
    this.pieceSprites = []
    this.clearHints()
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const piece = this.board[r]?.[c]
        if (!piece) continue
        const sprite = this.makePiece(piece)
        sprite.setPosition(BOARD_X + c * CELL, BOARD_Y + r * CELL)
        sprite.setDepth(10)
        this.pieceSprites.push(sprite)
      }
    }
    this.refreshUI()
  }

  private makePiece(piece: NonNullable<Piece>): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const isSente = piece.side === 's'
    const ringColor = isSente ? 0xf4cc4a : 0xcccccc
    const textColor = isSente ? 0x1a1a1a : 0x1a1a1a
    const g = this.add.graphics()
    g.fillStyle(0xf5e6c8, 1)
    g.fillCircle(0, 0, PIECE_R)
    g.lineStyle(2, ringColor, 1)
    g.strokeCircle(0, 0, PIECE_R)
    g.lineStyle(1, ringColor, 0.6)
    g.strokeCircle(0, 0, PIECE_R - 3)
    c.add(g)
    const cn = piece.promoted
      ? '你' + KIND_CN[piece.kind]
      : KIND_CN[piece.kind]
    const t = this.add.text(0, 1, cn, {
      fontFamily: 'Georgia, serif', fontSize: '16px', color: `#${textColor.toString(16).padStart(6, '0')}`, fontStyle: 'bold',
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
      if (this.currentTurn === 'g' && this.mode === 'PvAI') return
      if (this.pendingPromote) return
      const c = Math.round((pointer.x - BOARD_X) / CELL)
      const r = Math.round((pointer.y - BOARD_Y) / CELL)
      if (c < 0 || c >= BOARD_SIZE || r < 0 || r >= BOARD_SIZE) return
      this.handleClick(c, r)
    })
  }

  private handleClick(c: number, r: number) {
    if (this.selected) {
      const moves = getMoves(this.board, this.selected.c, this.selected.r)
      const m = moves.find(([mc, mr]) => mc === c && mr === r)
      if (m) {
        this.attemptMove(this.selected.c, this.selected.r, c, r, m[2])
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

  private attemptMove(fr: number, fc: number, tc: number, tr: number, canPromote: boolean) {
    const piece = this.board[fc]?.[fr]
    if (!piece) return
    if (canPromote) {
      // Show promote dialog (auto-promote for simplicity, except K/G)
      this.applyMove(fr, fc, tc, tr, true)
    } else {
      this.applyMove(fr, fc, tc, tr, false)
    }
  }

  private applyMove(fr: number, fc: number, tc: number, tr: number, promote: boolean) {
    const piece = this.board[fc]?.[fr]
    if (!piece) return
    this.board[tr]![tc] = promote
      ? { ...piece, promoted: true }
      : piece
    this.board[fc]![fr] = null
    this.selected = null
    this.clearHints()
    sound.place()
    if (this.isKingCaptured('g')) {
      this.gameOver = true
      this.drawAll()
      this.endGame('你赢(先手)')
      return
    }
    this.currentTurn = 'g'
    this.drawAll()
    if (this.mode === 'PvAI') this.runAI()
  }

  private isKingCaptured(side: 's' | 'g'): boolean {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (this.board[r]?.[c]?.kind === 'K' && this.board[r]?.[c]?.side === side) return false
      }
    }
    return true
  }

  private runAI() {
    this.isAIThinking = true
    this.refreshUI()
    this.time.delayedCall(700, () => {
      const moves: Array<{ from: [number, number]; to: [number, number]; promote: boolean; score: number }> = []
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (this.board[r]?.[c]?.side !== 'g') continue
          const mvs = getMoves(this.board, c, r)
          for (const [tc, tr, canProm] of mvs) {
            const backup = this.board[tr]?.[tc]
            const origPiece = this.board[r]?.[c]
            this.board[tr]![tc] = canProm && origPiece
              ? { ...origPiece, promoted: true }
              : origPiece
            this.board[r]![c] = null
            let score = 0
            if (backup && backup.side === 's') score += 8
            if (this.isKingCaptured('s')) score += 100
            this.board[r]![c] = origPiece ? null : null
            this.board[tr]![tc] = backup
            score += Math.random() * 0.3
            moves.push({ from: [c, r], to: [tc, tr], promote: canProm, score })
          }
        }
      }
      moves.sort((a, b) => b.score - a.score)
      const pick = moves[0]
      if (pick) {
        const [fc, fr] = pick.from
        const [tc, tr] = pick.to
        const origPiece = this.board[fr]?.[fc]
        this.board[tr]![tc] = pick.promote && origPiece
          ? { ...origPiece, promoted: true }
          : origPiece ? null : null
        this.board[fr]![fc] = null
        sound.place()
        if (this.isKingCaptured('s')) {
          this.gameOver = true
          this.drawAll()
          this.endGame('AI 赢(后手)')
          return
        }
      }
      this.isAIThinking = false
      this.currentTurn = 's'
      this.drawAll()
    })
  }

  private endGame(_msg: string) {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '将棋',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    if (this.gameOver) return
    if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
      this.turnLabel.setText('後手走子')
    } else if (this.currentTurn === 's') {
      this.chrome!.setStatus('你的回合 · 先手')
      this.turnLabel.setText('点击棋子选择')
    } else {
      this.chrome!.setStatus('AI 回合 · 後手')
      this.turnLabel.setText('AI 走子')
    }
  }
}

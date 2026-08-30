/**
 * 动物棋 (Animal Chess / Jungle / 斗兽棋)
 *
 * 7 列 × 9 行棋盘。河在中间两行，陷阱在中间两列的 1×3 块，每方营地是己方最远行正中。
 * 8 种动物按等级：象 8、狮 7、虎 6、豹 5、狼 4、犬 3、猫 2、鼠 1。
 * 鼠 (1) 可吃象 (8)；其它只能大吃小。狮/虎可水平/垂直跳河（中间无鼠时）。
 * 进入对方陷阱的子可被任意对方吃。先进对方营地或吃光对方胜。
 *
 * 动画：走子滑动 + 弹跳；被吃时整格闪红 + 吃掉的小弹跳；选中时呼吸 pulse。
 */
import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { slidePiece, popPiece, flashCapture, pulse } from '../shared/animations'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const COLS = 7
const ROWS = 9
const CELL = 64
const BOARD_PX_W = COLS * CELL
const BOARD_PX_H = ROWS * CELL
const BOARD_X = (640 - BOARD_PX_W) / 2
const BOARD_Y = 100

type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
type Side = 'p' | 'ai'
interface Piece {
  side: Side
  rank: Rank
  kind: 'elephant' | 'lion' | 'tiger' | 'leopard' | 'wolf' | 'dog' | 'cat' | 'rat'
}

const KIND_GLYPH: Record<Piece['kind'], string> = {
  elephant: '象', lion: '狮', tiger: '虎', leopard: '豹',
  wolf: '狼', dog: '狗', cat: '猫', rat: '鼠',
}

const KIND_RANK: Record<Piece['kind'], Rank> = {
  rat: 1, cat: 2, dog: 3, wolf: 4, leopard: 5, tiger: 6, lion: 7, elephant: 8,
}

const INITIAL_ORDER: Piece['kind'][] = [
  'lion', 'tiger', 'dog', 'cat', 'rat', 'leopard', 'wolf', 'elephant',
]

/** Side color tuning for visual polish */
const SIDE_BG = { p: 0xfffaf0, ai: 0x1a1410 } as const
const SIDE_STROKE = { p: 0x6b3a1b, ai: 0xcdb892 } as const
const SIDE_GLYPH = { p: '#1a1410', ai: '#fffaf0' } as const
const SIDE_RANK = { p: '#8a7a6a', ai: '#cdb892' } as const

function cellType(r: number, c: number): 'normal' | 'water' | 'trap-p' | 'trap-ai' | 'den-p' | 'den-ai' {
  if ((r === 3 || r === 4 || r === 5) && (c === 1 || c === 2 || c === 4 || c === 5)) return 'water'
  if (r === 0 && (c === 2 || c === 4)) return 'trap-ai'
  if (r === 8 && (c === 2 || c === 4)) return 'trap-p'
  if (r === 0 && c === 3) return 'den-ai'
  if (r === 8 && c === 3) return 'den-p'
  return 'normal'
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS
}

function opposite(side: Side): Side {
  return side === 'p' ? 'ai' : 'p'
}

export default class AnimalChessScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private board: (Piece | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  private currentSide: Side = 'p'
  private selected: { r: number; c: number } | null = null
  private hintDots: Phaser.GameObjects.Arc[] = []
  private pieceSprites: (Phaser.GameObjects.Container | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  private gameOver = false
  private isAIThinking = false
  private chrome: EditorialChrome | null = null
  private turnLabel!: Phaser.GameObjects.Text
  private mode_: 'PvAI' | 'PvP' = 'PvAI'
  private selectedTween: Phaser.Tweens.Tween | null = null

  constructor() {
    super('animal-chess')
  }

  setMode(mode: GameMode) {
    this.mode_ = mode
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
    this.setupInput()
    this.initBoard()
    this.refreshUI()
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '动物棋',
      subtitle: '8 种动物按等级吃子，鼠可克象',
      tag: this.mode,
    })

  
    this.turnLabel = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawBoard() {
    const g = this.add.graphics()
    g.lineStyle(1.5, 0x1a1a1a, 0.6)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = BOARD_X + c * CELL
        const y = BOARD_Y + r * CELL
        const t = cellType(r, c)
        if (t === 'water') {
          g.fillStyle(0x6ea8d6, 0.55)
          g.fillRect(x, y, CELL, CELL)
          // 水波纹
          for (let w = 0; w < 3; w++) {
            g.lineStyle(0.6, 0x3a78b6, 0.4)
            const wy = y + 10 + w * 16
            const amp = 4
            g.beginPath()
            for (let wx = x + 6; wx < x + CELL; wx += 6) {
              const dy = Math.sin((wx + wy) * 0.12) * amp
              if (wx === x + 6) g.moveTo(wx, wy + dy)
              else g.lineTo(wx, wy + dy)
            }
            g.strokePath()
          }
        } else if (t === 'trap-p' || t === 'trap-ai') {
          g.fillStyle(0xc8a26a, 0.35)
          g.fillRect(x, y, CELL, CELL)
          g.lineStyle(1.5, 0x6b3a1b, 0.7)
          g.strokeRect(x + 6, y + 6, CELL - 12, CELL - 12)
        } else if (t === 'den-p' || t === 'den-ai') {
          g.fillStyle(0x4a3a2a, 0.18)
          g.fillRect(x, y, CELL, CELL)
          g.lineStyle(2, 0x4a3a2a, 0.7)
          g.strokeRect(x + 4, y + 4, CELL - 8, CELL - 8)
          g.lineStyle(1.5, 0x1a1a1a, 0.6)
          this.add.text(x + CELL / 2, y + CELL / 2, '营', {
            fontFamily: '"Fraunces", "Noto Serif SC", serif',
            fontSize: '20px', color: '#4a3a2a', fontStyle: 'bold',
          }).setOrigin(0.5)
        }
        g.strokeRect(x, y, CELL, CELL)
      }
    }
  }

  private initBoard() {
    for (let c = 0; c < COLS; c++) {
      const kind = INITIAL_ORDER[c]
      this.board[6][c] = { side: 'p', rank: KIND_RANK[kind], kind }
      this.board[2][c] = { side: 'ai', rank: KIND_RANK[kind], kind }
    }
    this.drawAll()
  }

  private makePiece(p: Piece, r: number, c: number): Phaser.GameObjects.Container {
    const c0 = this.add.container(BOARD_X + c * CELL, BOARD_Y + r * CELL)
    const bg = this.add.rectangle(0, 0, CELL - 6, CELL - 6, SIDE_BG[p.side], 1)
    bg.setStrokeStyle(1.5, SIDE_STROKE[p.side], 0.9)
    const text = this.add.text(0, 0, KIND_GLYPH[p.kind], {
      fontFamily: '"Fraunces", "Noto Serif SC", serif',
      fontSize: '32px',
      color: SIDE_GLYPH[p.side],
      fontStyle: 'bold',
    }).setOrigin(0.5)
    const rank = this.add.text(CELL / 2 - 10, -CELL / 2 + 8, String(p.rank), {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '10px',
      color: SIDE_RANK[p.side],
    }).setOrigin(1, 0)
    c0.add([bg, text, rank])
    c0.setSize(CELL, CELL)
    c0.setInteractive(new Phaser.Geom.Rectangle(0, 0, CELL, CELL), Phaser.Geom.Rectangle.Contains)
    c0.on('pointerdown', () => this.onCellClick(r, c))
    return c0
  }

  private drawAll() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.pieceSprites[r][c]
        if (cell) cell.destroy()
        this.pieceSprites[r][c] = null
        const p = this.board[r][c]
        if (!p) continue
        const sprite = this.makePiece(p, r, c)
        this.pieceSprites[r][c] = sprite
      }
    }
  }

  private setupInput() {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.x < BOARD_X || p.x > BOARD_X + BOARD_PX_W || p.y < BOARD_Y || p.y > BOARD_Y + BOARD_PX_H) {
        this.clearSelection()
      }
    })
  }

  private clearSelection() {
    if (this.selectedTween) {
      this.selectedTween.stop()
      const sp = this.pieceSprites[this.selected!.r][this.selected!.c]
      if (sp) sp.setScale(1)
      this.selectedTween = null
    }
    this.selected = null
    this.clearHints()
  }

  private onCellClick(r: number, c: number) {
    if (this.gameOver || this.isAIThinking) return
    if (this.mode_ === 'PvAI' && this.currentSide === 'ai') return
    const piece = this.board[r][c]
    if (this.selected) {
      const { r: sr, c: sc } = this.selected
      const sp = this.board[sr][sc]
      if (sp && sp.side === this.currentSide) {
        if (sr === r && sc === c) {
          this.clearSelection()
          return
        }
        if (this.isValidMove(sp, r, c)) {
          this.clearSelection()
          this.moveTo(sr, sc, r, c)
          this.afterMove()
          return
        }
      }
      if (piece && piece.side === this.currentSide) {
        this.clearSelection()
        this.selectAt(r, c)
        return
      }
      return
    }
    if (piece && piece.side === this.currentSide) {
      this.selectAt(r, c)
    }
  }

  private selectAt(r: number, c: number) {
    this.selected = { r, c }
    this.showHints(this.board[r][c]!)
    // breathe
    const sp = this.pieceSprites[r][c]
    if (sp) this.selectedTween = pulse(this, sp)
  }

  private isValidMove(p: Piece, tr: number, tc: number): boolean {
    const { r: sr, c: sc } = (() => {
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (this.board[r][c] === p) return { r, c }
      }
      return { r: -1, c: -1 }
    })()
    if (!inBounds(tr, tc)) return false
    const targetType = cellType(tr, tc)
    const target = this.board[tr][tc]
    if (target && target.side === p.side) return false
    if (targetType === `den-${p.side}`) return false
    if (targetType === 'water') {
      return p.kind === 'rat'
    }
    const dr = tr - sr
    const dc = tc - sc
    const adr = Math.abs(dr)
    const adc = Math.abs(dc)
    if (adr + adc !== 1) {
      if (p.kind === 'lion' || p.kind === 'tiger') {
        if (adr === 0 && adc === 2) {
          const mid = (sc + tc) / 2
          if (cellType(sr, mid) === 'water' && this.board[sr][mid] === null) return true
          return false
        }
        if (adc === 0 && adr === 2) {
          const mid = (sr + tr) / 2
          if (cellType(mid, sc) === 'water' && this.board[mid][sc] === null) return true
          return false
        }
        return false
      }
      return false
    }
    if (target) {
      if (targetType === `den-${opposite(p.side)}`) return false
      if (targetType === `trap-${p.side}`) return true
      if (targetType === `trap-${opposite(p.side)}`) return true
      if (p.kind === 'rat' && target.kind === 'elephant') return true
      if (target.kind === 'rat' && p.kind === 'elephant') return false
      return p.rank >= target.rank
    }
    return true
  }

  private showHints(p: Piece) {
    this.clearHints()
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.isValidMove(p, r, c)) {
          const x = BOARD_X + c * CELL + CELL / 2
          const y = BOARD_Y + r * CELL + CELL / 2
          // 走子提示：四角星
          const g = this.add.graphics()
          g.lineStyle(2, 0x4a7b3a, 0.9)
          g.strokeCircle(x, y, 8)
          g.fillStyle(0x4a7b3a, 0.25)
          g.fillCircle(x, y, 6)
          g.setDepth(10)
          this.hintDots.push(g as unknown as Phaser.GameObjects.Arc)
        }
      }
    }
  }

  private clearHints() {
    for (const d of this.hintDots) d.destroy()
    this.hintDots = []
  }

  private moveTo(sr: number, sc: number, tr: number, tc: number) {
    const p = this.board[sr][sc]!
    const target = this.board[tr][tc]
    // 先把 board 改了；sprite 走动画
    this.board[tr][tc] = p
    this.board[sr][sc] = null
    const movingSprite = this.pieceSprites[sr][sc]
    this.pieceSprites[sr][sc] = null
    const targetSprite = this.pieceSprites[tr][tc]
    this.pieceSprites[tr][tc] = movingSprite
    // 被吃的目标：闪红再消失
    if (target && targetSprite) {
      flashCapture(this, BOARD_X + tc * CELL, BOARD_Y + tr * CELL, CELL, () => {
        targetSprite.destroy()
      })
      sound.win()
    } else {
      sound.place()
    }
    // 移动：滑动 + 弹跳
    if (movingSprite) {
      movingSprite.setDepth(20)
      slidePiece(this, movingSprite, BOARD_X + tc * CELL, BOARD_Y + tr * CELL, 280, () => {
        movingSprite.setDepth(1)
        if (targetSprite) {
          // 吃掉时弹一下吸引注意
          popPiece(this, movingSprite, 160)
        }
      })
    }
    // 输了判定
    if (cellType(tr, tc) === `den-${opposite(p.side)}`) {
      this.time.delayedCall(400, () => this.endGame(p.side === 'p' ? '你' : 'AI'))
    }
  }

  private endGame(winnerLabel: string) {
    this.gameOver = true
    if (this.selectedTween) {
      this.selectedTween.stop()
      this.selectedTween = null
    }
    // 终局字幕带淡入
    const title = this.add.text(640 / 2, 360, `${winnerLabel} 胜利 · 攻入敌营`, {
      fontFamily: '"Fraunces", "Noto Serif SC", serif',
      fontSize: '32px', color: '#1a1410', fontStyle: 'bold',
    }).setOrigin(0.5)
    title.setDepth(50)
    title.setAlpha(0)
    this.tweens.add({
      targets: title,
      alpha: 1,
      duration: 400,
      ease: 'Quad',
    })
    this.input.once('pointerdown', () => this.scene.restart())
  }

  private afterMove() {
    const aiPieces = this.board.flat().filter((p) => p?.side === 'ai').length
    const pPieces = this.board.flat().filter((p) => p?.side === 'p').length
    if (aiPieces === 0) { this.endGame('你'); return }
    if (pPieces === 0) { this.endGame('AI'); return }

    this.currentSide = opposite(this.currentSide)
    this.refreshUI()
    if (this.mode_ === 'PvAI' && this.currentSide === 'ai') {
      this.isAIThinking = true
      this.time.delayedCall(500, () => {
        this.aiMove()
        this.isAIThinking = false
        this.afterMove()
      })
    }
  }

  private aiMove() {
    const myPieces: { r: number; c: number; p: Piece }[] = []
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = this.board[r][c]
      if (p?.side === 'ai') myPieces.push({ r, c, p })
    }
    const moves: { sr: number; sc: number; tr: number; tc: number; capture: boolean; target: 'den' | 'normal' | 'trap' }[] = []
    for (const { r, c, p } of myPieces) {
      for (let tr = 0; tr < ROWS; tr++) for (let tc = 0; tc < COLS; tc++) {
        if (this.isValidMove(p, tr, tc)) {
          const target = this.board[tr][tc]
          const t = cellType(tr, tc)
          moves.push({
            sr: r, sc: c, tr, tc,
            capture: !!target,
            target: t === `den-p` ? 'den' : (t === 'trap-ai' || t === 'trap-p' ? 'trap' : 'normal'),
          })
        }
      }
    }
    if (moves.length === 0) return
    const den = moves.find((m) => m.target === 'den')
    if (den) { this.moveTo(den.sr, den.sc, den.tr, den.tc); return }
    const caps = moves.filter((m) => m.capture)
    if (caps.length > 0) {
      caps.sort(() => Math.random() - 0.5)
      const pick = caps[0]
      this.moveTo(pick.sr, pick.sc, pick.tr, pick.tc)
      return
    }
    const forward = moves.filter((m) => m.tr > m.sr)
    const pool = forward.length > 0 ? forward : moves
    pool.sort(() => Math.random() - 0.5)
    const pick = pool[0]
    this.moveTo(pick.sr, pick.sc, pick.tr, pick.tc)
  }

  private refreshUI() {
    if (this.gameOver) return
    this.chrome!.setStatus(this.currentSide === 'p' ? '你 行动' : 'AI 行动中…')
    this.turnLabel.setText('点击棋子 → 移动')
  }
}

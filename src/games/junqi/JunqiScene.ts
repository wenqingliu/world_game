/**
 * 军棋 (Luzhanqi / 陆战棋) — 简化双人对战
 *
 * 为冒烟测试做的简化版：6×4 棋盘，双方各 8 枚可见棋子。
 * 兵种：司令 (9) > 军长 (8) > 师长 (7) > 团长 (6) > 营长 (5) > 工兵 (4) > 地雷 (special) > 军旗 (goal)
 * 规则：大吃小（同级同归于尽）。工兵遇地雷 → 工兵胜（拆雷）。地雷遇非工兵 → 攻方死。
 * 军旗被吃即输。子只能横/纵走 1 格。不可进己方大本营（起始位置）。
 */
import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { slidePiece, popPiece, flashCapture } from '../shared/animations'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const COLS = 6
const ROWS = 4
const CELL = 96
const BOARD_PX_W = COLS * CELL
const BOARD_PX_H = ROWS * CELL
const BOARD_X = (640 - BOARD_PX_W) / 2
const BOARD_Y = 120

type Side = 'p' | 'ai'
type Kind = 'commander' | 'general' | 'division' | 'brigade' | 'engineer' | 'mine' | 'flag'
interface Piece {
  side: Side
  kind: Kind
  rank: number // 0 for mine/flag
  revealed: boolean // for fog-of-war; in this simplified version always true
}

const KIND_GLYPH: Record<Kind, string> = {
  commander: '司', general: '军', division: '师', brigade: '团',
  engineer: '工', mine: '雷', flag: '旗',
}
const KIND_RANK: Record<Kind, number> = {
  brigade: 6, division: 7, general: 8, commander: 9,
  engineer: 4, mine: 0, flag: 0,
}
const KIND_COLOR: Record<Kind, number> = {
  commander: 0x6b3a1b, general: 0x6b3a1b, division: 0x4a3a2a, brigade: 0x4a3a2a,
  engineer: 0x4a7b3a, mine: 0x222222, flag: 0xb23a48,
}

// Initial layout: each side gets 8 pieces placed in fixed positions
// p: row 2 and 3 (closer to bottom); ai: row 0 and 1
// To keep it symmetric: p row 3 = back row (HQ), ai row 0 = back row
// In each back row, place 4 pieces; in front row, place 4 pieces
const INIT_LAYOUT: { side: Side; col: number; kind: Kind }[] = [
  // p back row (row 3)
  { side: 'p', col: 0, kind: 'flag' },
  { side: 'p', col: 1, kind: 'mine' },
  { side: 'p', col: 2, kind: 'engineer' },
  { side: 'p', col: 3, kind: 'brigade' },
  { side: 'p', col: 4, kind: 'division' },
  { side: 'p', col: 5, kind: 'commander' },
  // p front row (row 2)
  { side: 'p', col: 0, kind: 'general' },
  { side: 'p', col: 1, kind: 'engineer' },
  { side: 'p', col: 2, kind: 'division' },
  { side: 'p', col: 3, kind: 'brigade' },
  { side: 'p', col: 4, kind: 'general' },
  { side: 'p', col: 5, kind: 'commander' },
]

function initBoard(): (Piece | null)[][] {
  const board: (Piece | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  for (const { side, col, kind } of INIT_LAYOUT) {
    const row = side === 'p' ? 3 : 0
    board[row][col] = { side, kind, rank: KIND_RANK[kind], revealed: true }
  }
  // Add 2 more per side in row 2 (p) / row 1 (ai)
  const extras: { side: Side; col: number; kind: Kind }[] = [
    { side: 'p', col: 1, kind: 'brigade' },
    { side: 'p', col: 4, kind: 'commander' },
    { side: 'ai', col: 0, kind: 'general' },
    { side: 'ai', col: 5, kind: 'commander' },
  ]
  for (const { side, col, kind } of extras) {
    const row = side === 'p' ? 2 : 1
    board[row][col] = { side, kind, rank: KIND_RANK[kind], revealed: true }
  }
  return board
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS
}

function opposite(side: Side): Side {
  return side === 'p' ? 'ai' : 'p'
}

export default class JunqiScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private board: (Piece | null)[][] = initBoard()
  private currentSide: Side = 'p'
  private selected: { r: number; c: number } | null = null
  private hintDots: Phaser.GameObjects.Arc[] = []
  private pieceSprites: (Phaser.GameObjects.Container | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null))
  private gameOver = false
  private isAIThinking = false
  private chrome: EditorialChrome | null = null
  private mode_: 'PvAI' | 'PvP' = 'PvAI'
  private selectedTween: Phaser.Tweens.Tween | null = null

  constructor() {
    super('junqi')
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
    this.drawAll()
    this.refreshUI()
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '军棋',
      subtitle: '司令 → 工兵 等级吃子，夺旗胜',
      tag: this.mode,
    })
  }

  private drawBoard() {
    const g = this.add.graphics()
    g.lineStyle(2, 0x1a1a1a, 0.7)
    g.strokeRect(BOARD_X, BOARD_Y, BOARD_PX_W, BOARD_PX_H)
    for (let r = 0; r <= ROWS; r++) {
      g.lineStyle(1, 0x1a1a1a, 0.4)
      g.lineBetween(BOARD_X, BOARD_Y + r * CELL, BOARD_X + BOARD_PX_W, BOARD_Y + r * CELL)
    }
    for (let c = 0; c <= COLS; c++) {
      g.lineBetween(BOARD_X + c * CELL, BOARD_Y, BOARD_X + c * CELL, BOARD_Y + BOARD_PX_H)
    }
    // HQ markers
    const hqSize = 12
    g.lineStyle(2, 0xb23a48, 0.8)
    // p HQ: row 3 cols 0/5
    for (const c of [0, 5]) {
      g.strokeRect(
        BOARD_X + c * CELL + (CELL - hqSize) / 2,
        BOARD_Y + 3 * CELL + (CELL - hqSize) / 2,
        hqSize, hqSize,
      )
    }
    // ai HQ: row 0 cols 0/5
    g.lineStyle(2, 0x1a1a1a, 0.8)
    for (const c of [0, 5]) {
      g.strokeRect(
        BOARD_X + c * CELL + (CELL - hqSize) / 2,
        BOARD_Y + 0 * CELL + (CELL - hqSize) / 2,
        hqSize, hqSize,
      )
    }
  }

  private drawAll() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.pieceSprites[r][c]
        if (cell) cell.destroy()
        this.pieceSprites[r][c] = null
        const p = this.board[r][c]
        if (!p) continue
        const c0 = this.add.container(BOARD_X + c * CELL, BOARD_Y + r * CELL)
        const bg = this.add.rectangle(0, 0, CELL - 8, CELL - 8, p.side === 'p' ? 0xfffaf0 : 0x1a1410, 1)
        bg.setStrokeStyle(2, KIND_COLOR[p.kind], 0.9)
        const text = this.add.text(0, -2, KIND_GLYPH[p.kind], {
          fontFamily: '"Fraunces", "Noto Serif SC", serif',
          fontSize: '40px',
          color: p.side === 'p' ? '#1a1410' : '#fafafa',
          fontStyle: 'bold',
        }).setOrigin(0.5)
        const lbl = this.add.text(0, 28, this.pieceLabel(p), {
          fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
          fontSize: '10px',
          color: p.side === 'p' ? '#4a3a2a' : '#cdb892',
        }).setOrigin(0.5)
        c0.add([bg, text, lbl])
        c0.setSize(CELL, CELL)
        c0.setInteractive(new Phaser.Geom.Rectangle(0, 0, CELL, CELL), Phaser.Geom.Rectangle.Contains)
        c0.on('pointerdown', () => this.onCellClick(r, c))
        this.pieceSprites[r][c] = c0
      }
    }
  }

  private pieceLabel(p: Piece): string {
    const map: Record<Kind, string> = {
      commander: '司令', general: '军长', division: '师长', brigade: '团长',
      engineer: '工兵', mine: '地雷', flag: '军旗',
    }
    return map[p.kind]
  }

  private setupInput() {
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.x < BOARD_X || p.x > BOARD_X + BOARD_PX_W || p.y < BOARD_Y || p.y > BOARD_Y + BOARD_PX_H) {
        this.selected = null
        this.clearHints()
      }
    })
  }

  private isValidMove(p: Piece, tr: number, tc: number): boolean {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (this.board[r][c] === p) {
        const dr = tr - r
        const dc = tc - c
        if (Math.abs(dr) + Math.abs(dc) !== 1) return false
        if (!inBounds(tr, tc)) return false
        const t = this.board[tr][tc]
        if (t && t.side === p.side) return false
        return true
      }
    }
    return false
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
          this.selected = null
          this.clearHints()
          return
        }
        if (this.isValidMove(sp, r, c)) {
          this.moveTo(sr, sc, r, c)
          this.selected = null
          this.clearHints()
          this.afterMove()
          return
        }
      }
      if (piece && piece.side === this.currentSide) {
        this.selected = { r, c }
        this.showHints(piece)
        return
      }
      return
    }
    if (piece && piece.side === this.currentSide) {
      this.selected = { r, c }
      this.showHints(piece)
    }
  }

  private showHints(p: Piece) {
    this.clearHints()
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.isValidMove(p, r, c)) {
          const x = BOARD_X + c * CELL + CELL / 2
          const y = BOARD_Y + r * CELL + CELL / 2
          const dot = this.add.circle(x, y, 9, 0x4a7b3a, 0.85)
          dot.setDepth(10)
          this.hintDots.push(dot)
        }
      }
    }
  }

  private clearHints() {
    for (const d of this.hintDots) d.destroy()
    this.hintDots = []
  }

  /** Returns 'attacker' | 'defender' | 'draw'. */
  private combat(attacker: Piece, defender: Piece): 'attacker' | 'defender' | 'draw' {
    if (defender.kind === 'flag') return 'attacker'
    if (defender.kind === 'mine') {
      return attacker.kind === 'engineer' ? 'attacker' : 'defender'
    }
    if (attacker.rank > defender.rank) return 'attacker'
    if (attacker.rank < defender.rank) return 'defender'
    return 'draw' // equal ranks both die
  }

  private moveTo(sr: number, sc: number, tr: number, tc: number) {
    const attacker = this.board[sr][sc]!
    const defender = this.board[tr][tc]
    let attackerAlive = true
    if (defender) {
      const result = this.combat(attacker, defender)
      if (result === 'attacker') {
        sound.win()
      } else if (result === 'defender') {
        attackerAlive = false
        sound.error()
      } else {
        attackerAlive = false
        sound.error()
      }
    } else {
      sound.place()
    }
    // 走棋：把 sprite 走过去，被吃的先闪红
    const movingSprite = this.pieceSprites[sr][sc]
    this.pieceSprites[sr][sc] = null
    const targetSprite = this.pieceSprites[tr][tc]
    this.pieceSprites[tr][tc] = movingSprite
    if (attackerAlive) {
      this.board[tr][tc] = attacker
    } else {
      this.board[tr][tc] = null
    }
    if (!attackerAlive) this.board[sr][sc] = null

    if (defender && targetSprite) {
      flashCapture(this, BOARD_X + tc * CELL, BOARD_Y + tr * CELL, CELL, () => {
        targetSprite.destroy()
      })
    }
    if (movingSprite) {
      movingSprite.setDepth(20)
      slidePiece(this, movingSprite, BOARD_X + tc * CELL, BOARD_Y + tr * CELL, 260, () => {
        movingSprite.setDepth(1)
        if (defender && attackerAlive) popPiece(this, movingSprite, 160)
      })
    }

    // 夺旗检测
    const myFlag = this.board.flat().some((p) => p?.kind === 'flag' && p.side === this.currentSide)
    const oppFlag = this.board.flat().some((p) => p?.kind === 'flag' && p.side !== this.currentSide)
    if (!myFlag) {
      this.time.delayedCall(400, () => this.endGame(this.currentSide === 'p' ? 'AI' : '你'))
      return
    }
    if (!oppFlag) {
      this.time.delayedCall(400, () => this.endGame(this.currentSide === 'p' ? '你' : 'AI'))
      return
    }
  }

  private endGame(winner: string) {
    this.gameOver = true
    if (this.selectedTween) {
      this.selectedTween.stop()
      this.selectedTween = null
    }
    const title = this.add.text(640 / 2, 360, `${winner} 胜利 · 夺旗`, {
      fontFamily: '"Fraunces", "Noto Serif SC", serif',
      fontSize: '32px', color: '#1a1410', fontStyle: 'bold',
    }).setOrigin(0.5)
    title.setDepth(50)
    title.setAlpha(0)
    this.tweens.add({ targets: title, alpha: 1, duration: 400, ease: 'Quad' })
    this.input.once('pointerdown', () => this.scene.restart())
  }

  private afterMove() {
    this.currentSide = opposite(this.currentSide)
    this.refreshUI()
    if (this.mode_ === 'PvAI' && this.currentSide === 'ai') {
      this.isAIThinking = true
      this.time.delayedCall(450, () => {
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
    // try to capture flag first
    for (const { r, c, p } of myPieces) {
      if (p.kind === 'flag') continue
      for (let tr = 0; tr < ROWS; tr++) for (let tc = 0; tc < COLS; tc++) {
        if (!this.isValidMove(p, tr, tc)) continue
        const def = this.board[tr][tc]
        if (def?.kind === 'flag') {
          this.moveTo(r, c, tr, tc)
          return
        }
      }
    }
    // try to capture any piece
    const captures: { r: number; c: number; tr: number; tc: number; target: Piece }[] = []
    for (const { r, c, p } of myPieces) {
      for (let tr = 0; tr < ROWS; tr++) for (let tc = 0; tc < COLS; tc++) {
        if (!this.isValidMove(p, tr, tc)) continue
        const def = this.board[tr][tc]
        if (def) {
          const result = this.combat(p, def)
          if (result === 'attacker') captures.push({ r, c, tr, tc, target: def })
        }
      }
    }
    if (captures.length > 0) {
      captures.sort(() => Math.random() - 0.5)
      const pick = captures[0]
      this.moveTo(pick.r, pick.c, pick.tr, pick.tc)
      return
    }
    // random move
    const allMoves: { r: number; c: number; tr: number; tc: number }[] = []
    for (const { r, c, p } of myPieces) {
      for (let tr = 0; tr < ROWS; tr++) for (let tc = 0; tc < COLS; tc++) {
        if (this.isValidMove(p, tr, tc)) allMoves.push({ r, c, tr, tc })
      }
    }
    if (allMoves.length === 0) {
      // no moves: pass (rare)
      return
    }
    allMoves.sort(() => Math.random() - 0.5)
    const pick = allMoves[0]
    this.moveTo(pick.r, pick.c, pick.tr, pick.tc)
  }

  private refreshUI() {
    if (this.gameOver) return
    this.chrome!.setStatus(this.currentSide === 'p' ? '你 行动' : 'AI 行动中…')
  }
}

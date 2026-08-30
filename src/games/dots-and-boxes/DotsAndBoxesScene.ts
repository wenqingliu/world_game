import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const GRID = 5 // 5x5 dots = 4x4 boxes
const PAD = 60
const BOX_SIZE = 110

type Owner = 'p' | 'ai' | null
type Line = 'p' | 'ai' | null

export default class DotsAndBoxesScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private hLines: Line[][] = [] // [row][col] 你horizontal line at row r, between cols c, c+1
  private vLines: Line[][] = [] // [row][col] 你vertical line at row r, between rows r, r+1
  private owners: Owner[][] = [] // [row][col] 你box owner
  private scores = { p: 0, ai: 0 }
  private currentPlayer: 'p' | 'ai' = 'p'
  private gameOver = false
  private isAIThinking = false

  private chrome: EditorialChrome | null = null
  private pScoreText!: Phaser.GameObjects.Text
  private aiScoreText!: Phaser.GameObjects.Text
  private linesLayer!: Phaser.GameObjects.Container
  private boxesLayer!: Phaser.GameObjects.Container
  private dotsLayer!: Phaser.GameObjects.Container

  constructor() {
    super('dots-and-boxes')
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
    this.hLines = Array.from({ length: GRID }, () => Array(GRID - 1).fill(null))
    this.vLines = Array.from({ length: GRID - 1 }, () => Array(GRID).fill(null))
    this.owners = Array.from({ length: GRID - 1 }, () => Array(GRID - 1).fill(null))
    this.scores = { p: 0, ai: 0 }
    this.currentPlayer = 'p'
    this.gameOver = false
    this.isAIThinking = false

    this.drawTopBar()
    this.boxesLayer = this.add.container(0, 0)
    this.boxesLayer.setDepth(5)
    this.linesLayer = this.add.container(0, 0)
    this.linesLayer.setDepth(10)
    this.dotsLayer = this.add.container(0, 0)
    this.dotsLayer.setDepth(15)

    this.drawBoard()
    this.refreshUI()
    this.input.on('pointerdown', this.handleClick, this)
  }

  // ─────────── Drawing ───────────────────────────────────────────────

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '点点连格',
      subtitle: '画线围地，多者胜',
      tag: this.mode,

    })

  
    this.pScoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiScoreText = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawBoard() {
    this.linesLayer.removeAll(true)
    this.dotsLayer.removeAll(true)
    this.boxesLayer.removeAll(true)
    // Draw boxes (empty, will be colored when claimed)
    for (let r = 0; r < GRID - 1; r++) {
      for (let c = 0; c < GRID - 1; c++) {
        const x = PAD + c * BOX_SIZE + BOX_SIZE / 2
        const y = PAD + r * BOX_SIZE + BOX_SIZE / 2
        const bg = this.add.graphics()
        bg.fillStyle(0xffffff, 0.5)
        bg.fillRoundedRect(
          x - BOX_SIZE / 2 + 8,
          y - BOX_SIZE / 2 + 8,
          BOX_SIZE - 16,
          BOX_SIZE - 16,
          4,
        )
        this.boxesLayer.add(bg)
      }
    }
    // Draw dots
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const x = PAD + c * BOX_SIZE
        const y = PAD + r * BOX_SIZE
        const dot = this.add.circle(x, y, 5, 0x2a1a04, 1)
        this.dotsLayer.add(dot)
      }
    }
    // Draw initial lines (none)
    this.drawAllLines()
  }

  private drawAllLines() {
    this.linesLayer.removeAll(true)
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID - 1; c++) {
        if (this.hLines[r]?.[c]) this.drawHLine(r, c, this.hLines[r]![c]!)
      }
    }
    for (let r = 0; r < GRID - 1; r++) {
      for (let c = 0; c < GRID; c++) {
        if (this.vLines[r]?.[c]) this.drawVLine(r, c, this.vLines[r]![c]!)
      }
    }
  }

  private drawHLine(r: number, c: number, owner: 'p' | 'ai') {
    const x1 = PAD + c * BOX_SIZE + 6
    const y = PAD + r * BOX_SIZE
    const x2 = PAD + (c + 1) * BOX_SIZE - 6
    const g = this.add.graphics()
    g.lineStyle(4, owner === 'p' ? 0x3a8fd6 : 0xe85a4f, 1)
    g.lineBetween(x1, y, x2, y)
    this.linesLayer.add(g)
  }

  private drawVLine(r: number, c: number, owner: 'p' | 'ai') {
    const x = PAD + c * BOX_SIZE
    const y1 = PAD + r * BOX_SIZE + 6
    const y2 = PAD + (r + 1) * BOX_SIZE - 6
    const g = this.add.graphics()
    g.lineStyle(4, owner === 'p' ? 0x3a8fd6 : 0xe85a4f, 1)
    g.lineBetween(x, y1, x, y2)
    this.linesLayer.add(g)
  }

  // ─────────── Input ─────────────────────────────────────────────────

  private handleClick(pointer: Phaser.Input.Pointer) {
    if (this.gameOver || this.isAIThinking) return
    if (this.currentPlayer !== 'p') return
    const { x, y } = pointer
    // Find nearest line
    const result = this.findNearestLine(x, y)
    if (!result) return
    const { type, r, c } = result
    if (type === 'h') {
      if (this.hLines[r]?.[c]) return
      this.hLines[r]![c] = 'p'
    } else {
      if (this.vLines[r]?.[c]) return
      this.vLines[r]![c] = 'p'
    }
    sound.click()
    this.afterDraw(type, r, c, 'p')
  }

  private findNearestLine(
    x: number,
    y: number,
  ): { type: 'h' | 'v'; r: number; c: number } | null {
    // Find nearest undrawn line within click radius
    const radius = 20
    let best: { type: 'h' | 'v'; r: number; c: number; dist: number } | null = null
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID - 1; c++) {
        if (this.hLines[r]?.[c]) continue
        const ly = PAD + r * BOX_SIZE
        const x1 = PAD + c * BOX_SIZE
        const x2 = PAD + (c + 1) * BOX_SIZE
        if (y >= ly - radius && y <= ly + radius && x >= x1 && x <= x2) {
          const d = Math.abs(y - ly)
          if (!best || d < best.dist) {
            best = { type: 'h', r, c, dist: d }
          }
        }
      }
    }
    for (let r = 0; r < GRID - 1; r++) {
      for (let c = 0; c < GRID; c++) {
        if (this.vLines[r]?.[c]) continue
        const lx = PAD + c * BOX_SIZE
        const y1 = PAD + r * BOX_SIZE
        const y2 = PAD + (r + 1) * BOX_SIZE
        if (x >= lx - radius && x <= lx + radius && y >= y1 && y <= y2) {
          const d = Math.abs(x - lx)
          if (!best || d < best.dist) {
            best = { type: 'v', r, c, dist: d }
          }
        }
      }
    }
    if (!best) return null
    return { type: best.type, r: best.r, c: best.c }
  }

  private afterDraw(type: 'h' | 'v', r: number, c: number, player: 'p' | 'ai') {
    this.drawAllLines()
    const claimed = this.checkBoxesFor(type, r, c, player)
    if (claimed > 0) {
      this.scores[player] += claimed
      this.refreshUI()
      // Same player goes again
      if (this.isGameOver()) this.endGame()
      else if (player === 'ai') this.runAI()
    } else {
      this.currentPlayer = this.currentPlayer === 'p' ? 'ai' : 'p'
      this.refreshUI()
      if (this.isGameOver()) this.endGame()
      else if (this.currentPlayer === 'ai') this.runAI()
    }
  }

  private checkBoxesFor(type: 'h' | 'v', r: number, c: number, player: 'p' | 'ai'): number {
    let count = 0
    const checkBox = (br: number, bc: number) => {
      if (br < 0 || br >= GRID - 1 || bc < 0 || bc >= GRID - 1) return
      if (this.owners[br]?.[bc]) return
      const top = this.hLines[br]?.[bc]
      const bot = this.hLines[br + 1]?.[bc]
      const left = this.vLines[br]?.[bc]
      const right = this.vLines[br]?.[bc + 1]
      if (top && bot && left && right) {
        this.owners[br]![bc] = player
        this.fillBox(br, bc, player)
        count++
      }
    }
    if (type === 'h') {
      // Horizontal line at (r, c) is the top of box (r-1, c) and bottom of box (r, c)
      checkBox(r - 1, c)
      checkBox(r, c)
    } else {
      // Vertical line at (r, c) is the left of box (r, c-1) and right of box (r, c)
      checkBox(r, c - 1)
      checkBox(r, c)
    }
    return count
  }

  private fillBox(r: number, c: number, owner: 'p' | 'ai') {
    const x = PAD + c * BOX_SIZE + BOX_SIZE / 2
    const y = PAD + r * BOX_SIZE + BOX_SIZE / 2
    const color = owner === 'p' ? 0x3a8fd6 : 0xe85a4f
    const g = this.add.graphics()
    g.fillStyle(color, 0.25)
    g.fillRoundedRect(
      x - BOX_SIZE / 2 + 8,
      y - BOX_SIZE / 2 + 8,
      BOX_SIZE - 16,
      BOX_SIZE - 16,
      4,
    )
    // Initial letter
    const letter = this.add.text(x, y, owner === 'p' ? '你' : 'AI', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '24px',
      color: owner === 'p' ? '#1e5a8a' : '#8a2a1a',
      fontStyle: 'bold',
    })
    letter.setOrigin(0.5)
    this.boxesLayer.add(g)
    this.boxesLayer.add(letter)
  }

  private isGameOver(): boolean {
    for (const row of this.hLines) for (const l of row) if (!l) return false
    for (const row of this.vLines) for (const l of row) if (!l) return false
    return true
  }

  private runAI() {
    this.isAIThinking = true
    this.refreshUI()
    this.time.delayedCall(500, () => {
      this.isAIThinking = false
      // AI: try each undrawn line, pick one that doesn't create a 3-sided box'
      const candidates: Array<{ type: 'h' | 'v'; r: number; c: number; score: number }> = []
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID - 1; c++) {
          if (this.hLines[r]?.[c]) continue
          const s = this.lineSafetyScore('h', r, c)
          candidates.push({ type: 'h', r, c, score: s })
        }
      }
      for (let r = 0; r < GRID - 1; r++) {
        for (let c = 0; c < GRID; c++) {
          if (this.vLines[r]?.[c]) continue
          const s = this.lineSafetyScore('v', r, c)
          candidates.push({ type: 'v', r, c, score: s })
        }
      }
      candidates.sort((a, b) => b.score - a.score)
      const pick = candidates[0]!
      if (pick.type === 'h') this.hLines[pick.r]![pick.c] = 'ai'
      else this.vLines[pick.r]![pick.c] = 'ai'
      sound.click()
      this.afterDraw(pick.type, pick.r, pick.c, 'ai')
    })
  }

  /** Lower score = safer (don't create 3-sided box). */
  private lineSafetyScore(type: 'h' | 'v', r: number, c: number): number {
    let score = 0
    const wouldComplete: Array<{ br: number; bc: number }> = []
    const would3Side: Array<{ br: number; bc: number }> = []
    const checkBox = (br: number, bc: number) => {
      if (br < 0 || br >= GRID - 1 || bc < 0 || bc >= GRID - 1) return
      if (this.owners[br]?.[bc]) return
      const sides = [
        this.hLines[br]?.[bc],
        this.hLines[br + 1]?.[bc],
        this.vLines[br]?.[bc],
        this.vLines[br]?.[bc + 1],
      ].filter(Boolean).length
      if (sides === 3) would3Side.push({ br, bc })
      if (sides === 3) wouldComplete.push({ br, bc })
    }
    if (type === 'h') {
      checkBox(r - 1, c)
      checkBox(r, c)
    } else {
      checkBox(r, c - 1)
      checkBox(r, c)
    }
    // Completing a box is good (+10 per)
    score += wouldComplete.length * 10
    // Creating a 3-sided box without completing is bad (-50 per)
    score -= would3Side.length * 50
    // Random tiebreak
    score += Math.random() * 2
    return score
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '你赢了',
      body: '',
      caption: '点点连格',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    this.pScoreText.setText(`你 $) {this.scores.p}`)
    this.aiScoreText.setText(`AI: ${this.scores.ai}`)
    if (this.gameOver) {
      this.chrome!.setStatus('本局结束')
    } else if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
    } else if (this.currentPlayer === 'p') {
      this.chrome!.setStatus('你的回合 · 你')
    } else {
      this.chrome!.setStatus('AI 回合 · 你')
    }
  }
}

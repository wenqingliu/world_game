import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, MancalaState } from './types'
import { initialState, sow, getWinner } from './mancala'
import { aiChoose } from './ai'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

// Layout
const PIT_W = 64
const PIT_H = 90
const BOARD_TOP = 110
const BOARD_BOTTOM = 600
const PIT_Y_PLAYER = BOARD_BOTTOM - PIT_H
const PIT_Y_AI = BOARD_TOP + 20
const STORE_W = 72
const STORE_H = 220
const STORE_X_LEFT = 40
const STORE_X_RIGHT = 640 - 40 - STORE_W
const STORE_Y = BOARD_TOP + 8
const FIRST_PIT_X = STORE_X_RIGHT - PIT_W - 10 // rightmost pit (player's #5)
const PIT_SPACING = PIT_W + 4

const STONE_R = 6

export default class MancalaScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private state: MancalaState = initialState()
  private stonesLayer!: Phaser.GameObjects.Container
  private pitsLayer!: Phaser.GameObjects.Container
  private storesLayer!: Phaser.GameObjects.Container
  private chrome: EditorialChrome | null = null
  private pStoreText!: Phaser.GameObjects.Text
  private aiStoreText!: Phaser.GameObjects.Text
  private isAIThinking = false

  constructor() {
    super('mancala')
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
    this.drawTable()
    this.drawTopBar()
    this.drawAll()
  }

  // ─────────── Setup ─────────────────────────────────────────────────

  private drawTable() {
    const g = this.add.graphics()
    // Wood table
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(20, BOARD_TOP - 10, 600, BOARD_BOTTOM - BOARD_TOP + 30)
    g.lineStyle(1, 0x4a2410, 1)
    g.strokeRect(20, BOARD_TOP - 10, 600, BOARD_BOTTOM - BOARD_TOP + 30)
    // Inner area
    g.fillStyle(0x3a2410, 1)
    g.fillRect(34, BOARD_TOP, 572, BOARD_BOTTOM - BOARD_TOP)
    g.lineStyle(1, 0x5a3a1a, 1)
    g.strokeRect(34, BOARD_TOP, 572, BOARD_BOTTOM - BOARD_TOP)
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '播棋',
      subtitle: '拾子播种，多者胜',
      tag: this.mode,

    })

  
    this.stonesLayer = this.add.container(-1000, -1000).setVisible(false)
    this.pitsLayer = this.add.container(-1000, -1000).setVisible(false)
    this.storesLayer = this.add.container(-1000, -1000).setVisible(false)
    this.pStoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiStoreText = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawAll() {
    this.drawPits()
    this.drawStores()
    this.drawStones()
    this.refreshUI()
  }

  // ─────────── Pits / stores / stones ─────────────────────────────────

  private pitPos(idx: number): { x: number; y: number; row: 'p' | 'ai' } {
    if (idx <= 5) {
      // Player pits: 0..5 left to right
      return { x: FIRST_PIT_X - idx * PIT_SPACING, y: PIT_Y_PLAYER, row: 'p' }
    } else {
      // AI pits: 7..12 right to left (visually)
      const i = 12 - idx // 12->0, 11->1, ...
      return { x: FIRST_PIT_X - i * PIT_SPACING, y: PIT_Y_AI, row: 'ai' }
    }
  }

  private storePos(side: 'p' | 'ai'): { x: number; y: number } {
    if (side === 'p') return { x: STORE_X_RIGHT, y: STORE_Y }
    return { x: STORE_X_LEFT, y: STORE_Y }
  }

  private drawPits() {
    this.pitsLayer.removeAll(true)
    for (let i = 0; i < 6; i++) {
      this.drawPit(i)
      this.drawPit(7 + (5 - i))
    }
  }

  private drawPit(idx: number) {
    const { x, y, row } = this.pitPos(idx)
    const c = this.add.container(x, y)
    const g = this.add.graphics()
    g.fillStyle(0x1a0e04, 1)
    g.fillRoundedRect(-PIT_W / 2, -PIT_H / 2, PIT_W, PIT_H, 12)
    g.lineStyle(1, 0x000000, 0.4)
    g.strokeRoundedRect(-PIT_W / 2, -PIT_H / 2, PIT_W, PIT_H, 12)
    c.add(g)
    c.setSize(PIT_W, PIT_H)
    if (row === 'p' && this.state.current === 'p' && this.state.pits[idx]! > 0 && !this.isAIThinking) {
      const halo = this.add.graphics()
      halo.lineStyle(2, 0xfbbf24, 0.9)
      halo.strokeRoundedRect(-PIT_W / 2, -3, PIT_W, PIT_H - 6, 14)
      c.add(halo)
    }
    c.setInteractive(
      new Phaser.Geom.Rectangle(-PIT_W / 2, -PIT_H / 2, PIT_W, PIT_H),
      Phaser.Geom.Rectangle.Contains,
    )
    c.on('pointerdown', () => this.handlePitClick(idx))
    this.pitsLayer.add(c)
  }

  private drawStores() {
    this.storesLayer.removeAll(true)
    for (const side of ['p', 'ai'] as const) {
      const { x, y } = this.storePos(side)
      const c = this.add.container(x, y)
      const g = this.add.graphics()
      g.fillStyle(0x1a0e04, 1)
      g.fillRoundedRect(-STORE_W / 2, -STORE_H / 2, STORE_W, STORE_H, 12)
      g.lineStyle(1, 0x000000, 0.4)
      g.strokeRoundedRect(-STORE_W / 2, -STORE_H / 2, STORE_W, STORE_H, 12)
      c.add(g)
      c.setDepth(11)
      this.storesLayer.add(c)
    }
  }

  private drawStones() {
    this.stonesLayer.removeAll(true)
    // Pits
    for (let i = 0; i < 14; i++) {
      if (i === 6 || i === 13) continue
      this.drawStonesInPit(i)
    }
    // Stores
    for (const idx of [6, 13]) {
      this.drawStonesInStore(idx)
    }
  }

  private drawStonesInPit(idx: number) {
    const { x, y } = this.pitPos(idx)
    const count = this.state.pits[idx]!
    this.drawStonesAt(x, y, count, PIT_W - 16, PIT_H - 16)
  }

  private drawStonesInStore(idx: number) {
    const { x, y } = this.storePos(idx === 6 ? 'p' : 'ai')
    const count = this.state.pits[idx]!
    this.drawStonesAt(x, y, count, STORE_W - 16, STORE_H - 16)
  }

  private drawStonesAt(cx: number, cy: number, count: number, areaW: number, areaH: number) {
    const colors = [0xf4cc4a, 0x6b3a8a, 0xc0392b, 0x3a8fd6, 0x145a32, 0xe67e22]
    const maxPerRow = Math.max(2, Math.floor(areaW / (STONE_R * 2.4)))
    const rows = Math.max(1, Math.min(count, Math.floor(areaH / (STONE_R * 2.4))))
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / maxPerRow)
      const col = i % maxPerRow
      const xOff = (col - (Math.min(maxPerRow, count) - 1) / 2) * (STONE_R * 2.2)
      const yOff = (row - (rows - 1) / 2) * (STONE_R * 2.2)
      const stone = this.add.circle(cx + xOff, cy + yOff, STONE_R, colors[i % colors.length]!, 1)
      stone.setStrokeStyle(0.4, 0x000000, 0.4)
      this.stonesLayer.add(stone)
    }
  }

  // ─────────── Input ─────────────────────────────────────────────────

  private handlePitClick(idx: number) {
    if (this.state.gameOver || this.isAIThinking) return
    if (this.state.current !== 'p') return
    if (idx < 0 || idx > 5) return
    if (this.state.pits[idx] === 0) {
      sound.error()
      return
    }
    sound.click()
    this.state = sow(this.state, idx)
    this.drawAll()
    if (this.state.gameOver) this.endGame()
    else if (this.state.current === 'ai') this.runAI()
  }

  private async runAI() {
    this.isAIThinking = true
    this.drawAll()
    await new Promise<void>((r) => this.time.delayedCall(500 + Math.random() * 400, r))
    const idx = aiChoose(this.state)
    this.state = sow(this.state, idx)
    sound.click()
    this.isAIThinking = false
    this.drawAll()
    if (this.state.gameOver) this.endGame()
    else if (this.state.current === 'ai') this.runAI()
  }

  // ─────────── End / UI ──────────────────────────────────────────────

  private refreshUI() {
    this.pStoreText.setText(`你的你' $) {this.state.pits[6]}`)
    this.aiStoreText.setText(`AI 你' $) {this.state.pits[13]}`)
    if (this.state.gameOver) {
      this.chrome!.setStatus('本局结束')
    } else if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
    } else if (this.state.current === 'p') {
      this.chrome!.setStatus('你的回合 · 点击下方有棋子的你')
    } else {
      this.chrome!.setStatus('AI 回合你')
    }
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '你赢了',
      body: '',
      caption: '播棋',
      cta: '点击再来一局',
    })
  }
}

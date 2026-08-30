import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, DartScore, ThrowRecord } from './types'
import { drawDartboard, scoreDart, R_OUTER, randomThrow } from './board'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const BOARD_CX = 320
const BOARD_CY = 360
const ROUNDS = 5
const DARTS_PER_ROUND = 3

export default class DartsScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private pScore = 0
  private aiScore = 0
  private currentRound = 1
  private currentDart = 1
  private currentPlayer: 'p' | 'ai' = 'p'
  private pDarts: ThrowRecord[] = []
  private aiDarts: ThrowRecord[] = []
  private roundPlayerTotal = 0
  private roundAiTotal = 0
  private gameOver = false
  private waitingForAi = false

  private dartboardGfx!: Phaser.GameObjects.Graphics
  private dartsContainer!: Phaser.GameObjects.Container
  private boardHitArea!: Phaser.GameObjects.Rectangle
  private pScoreText!: Phaser.GameObjects.Text
  private aiScoreText!: Phaser.GameObjects.Text
  private roundText!: Phaser.GameObjects.Text
  private chrome: EditorialChrome | null = null
  private lastThrowText!: Phaser.GameObjects.Text

  constructor() {
    super('darts')
  }

  setMode(mode: GameMode) {
    this.mode = mode
  }

  protected defaultPlayers(): Player[] {
    return [
      { id: 'p', name: '你', color: 0x111111 },
      { id: 'ai', name: '对手', color: 0x444444 },
    ]
  }

  protected onCreate() {
    this.drawBackground()
    this.drawDartboard()
    this.drawTopBar()
    this.drawScores()
    this.setupInput()
    this.refreshUI()
  }

  // ─────────── Drawing ───────────────────────────────────────────────

  private drawBackground() {
    const g = this.add.graphics()
    // Wood wall
    g.fillStyle(0x5a3a1a, 1)
    g.fillRect(0, 0, 640, 720)
    // Subtle grain
    g.lineStyle(1, 0x3a2410, 0.3)
    for (let y = 20; y < 720; y += 40) {
      g.lineBetween(0, y, 640, y)
    }
  }

  private drawDartboard() {
    this.dartboardGfx = this.add.graphics()
    drawDartboard(this.dartboardGfx, BOARD_CX, BOARD_CY)
    this.dartsContainer = this.add.container(0, 0)
    this.dartsContainer.setDepth(20)
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '飞镖',
      subtitle: '投掷飞镖，命中高分环',
      tag: '',

    })
  
    this.roundText = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawScores() {
    const w = this.scale.width
    this.pScoreText = this.add.text(40, 200, '', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '14px',
      color: '#fafafa',
      fontStyle: 'bold',
    })
    this.pScoreText.setOrigin(0, 0)

    this.aiScoreText = this.add.text(w - 40, 200, '', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '14px',
      color: '#fafafa',
      fontStyle: 'bold',
    })
    this.aiScoreText.setOrigin(1, 0)

    this.lastThrowText = this.add.text(w / 2, 590, '', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '14px',
      color: '#fafafa',
      backgroundColor: 'rgba(0,0,0,0.5)',
      padding: { x: 12, y: 6 },
    })
    this.lastThrowText.setOrigin(0.5, 0.5)
  }

  private setupInput() {
    // Hit area covers the dartboard region
    this.boardHitArea = this.add.rectangle(
      BOARD_CX,
      BOARD_CY,
      R_OUTER * 2 + 20,
      R_OUTER * 2 + 20,
      0x000000,
      0,
    )
    this.boardHitArea.setInteractive({ useHandCursor: true })
    this.boardHitArea.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.handleThrow(pointer.x, pointer.y)
    })
  }

  // ─────────── Throwing ──────────────────────────────────────────────

  private handleThrow(x: number, y: number) {
    if (this.gameOver || this.waitingForAi) return
    if (this.currentPlayer !== 'p') return
    this.commitThrow(x, y)
  }

  private commitThrow(x: number, y: number) {
    const score = scoreDart(x, y, BOARD_CX, BOARD_CY)
    this.placeDart(x, y, score)
    this.lastThrowText.setText(this.formatScore(score))
    sound.place()

    if (this.currentPlayer === 'p') {
      this.roundPlayerTotal += score.value
      this.pDarts.push({ x, y, score })
    } else {
      this.roundAiTotal += score.value
      this.aiDarts.push({ x, y, score })
    }

    this.refreshUI()
    this.currentDart++

    if (this.currentDart > DARTS_PER_ROUND) {
      this.endTurn()
    } else if (this.currentPlayer === 'p' && this.mode === 'PvAI') {
      // Continue with next player dart
    } else if (this.currentPlayer === 'p') {
      // PvP - wait for input
    } else {
      // AI continues
      this.time.delayedCall(700, () => this.aiThrow())
    }
  }

  private aiThrow() {
    if (this.gameOver) return
    this.waitingForAi = true
    this.refreshUI()
    const t = randomThrow()
    // Translate relative coords to absolute
    const x = BOARD_CX + t.x
    const y = BOARD_CY + t.y
    this.time.delayedCall(600, () => {
      this.waitingForAi = false
      this.commitThrow(x, y)
    })
  }

  private endTurn() {
    // Player's 3 darts done, AI's turn
    if (this.currentPlayer === 'p' && this.mode === 'PvAI') {
      this.currentPlayer = 'ai'
      this.currentDart = 1
      this.lastThrowText.setText('对手回合…')
      this.refreshUI()
      this.time.delayedCall(800, () => this.aiThrow())
    } else if (this.currentPlayer === 'ai') {
      // Round done
      this.pScore += this.roundPlayerTotal
      this.aiScore += this.roundAiTotal
      this.pDarts = []
      this.aiDarts = []
      this.roundPlayerTotal = 0
      this.roundAiTotal = 0
      this.currentRound++
      this.currentPlayer = 'p'
      this.currentDart = 1

      if (this.currentRound > ROUNDS) {
        this.endGame()
        return
      }
      this.lastThrowText.setText('')
      this.dartsContainer.removeAll(true)
      this.refreshUI()
    } else {
      // PvP - just alternate
      this.currentPlayer = 'ai'
      this.currentDart = 1
    }
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '🎯 你赢了',
      body: '',
      caption: '飞镖',
      cta: '点击再来一局',
    })
  }

  // ─────────── Dart visual ───────────────────────────────────────────

  private placeDart(x: number, y: number, _score: DartScore) {
    const container = this.add.container(x, y)
    container.setDepth(25)

    // Dart body (silver tip + shaft)
    const tip = this.add.polygon(0, 0, [-6, 0, 8, -2, 8, 2], 0xcccccc)
    const shaft = this.add.rectangle(8, 0, 14, 2, 0x5a3a1a, 1)
    const flight = this.add.polygon(22, 0, [0, -5, 8, -3, 8, 3, 0, 5], 0xe85a4f)
    container.add([tip, shaft, flight])
    // Random small rotation for variety
    container.setRotation((Math.random() - 0.5) * 0.4)

    this.dartsContainer.add(container)
  }

  private formatScore(score: DartScore): string {
    if (score.isMiss) return '脱靶 · 0 分'
    if (score.isBull) {
      if (score.base === 50) return '正中靶心你0 你'
      return '外靶你25 你'
    }
    const mult = score.isDouble ? '双倍' : score.isTriple ? '三倍' : ''
    return `${mult}${score.base} = ${score.value} 分`
  }

  // ─────────── UI refresh ────────────────────────────────────────────

  private refreshUI() {
    this.roundText.setText(`你${this.currentRound} / $) {ROUNDS} 回合`)

    if (this.gameOver) {
      this.chrome!.setStatus('本局结束')
    } else if (this.waitingForAi) {
      this.chrome!.setStatus('对手投掷中…')
    } else if (this.currentPlayer === 'p') {
      this.chrome!.setStatus(
        `你的回合 · 你${this.currentDart} / $) {DARTS_PER_ROUND} 镖`,
      )
    } else {
      this.chrome!.setStatus(
        `对手回合 · 你${this.currentDart} / $) {DARTS_PER_ROUND} 镖`,
      )
    }

    this.pScoreText.setText(
      `你\n本局 ${this.pScore + this.roundPlayerTotal}\n本回你$) {this.roundPlayerTotal}`,
    )
    this.aiScoreText.setText(
      `对手\n本局 ${this.aiScore + this.roundAiTotal}\n本回你$) {this.roundAiTotal}`,
    )
  }
}

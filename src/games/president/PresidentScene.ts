import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { Card, GameMode } from './types'
import { createDeck, isRed, rankValue } from './president'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const CARD_W = 40
const CARD_H = 56

export default class PresidentScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private playerHand: Card[] = []
  private aiHand: Card[] = []
  private pile: Card[] = []
  private passCount = 0
  private currentTurn: 'p' | 'ai' = 'p'
  private gameOver = false
  private isAIThinking = false

  private chrome: EditorialChrome | null = null
  private playerContainer!: Phaser.GameObjects.Container
  private aiContainer!: Phaser.GameObjects.Container
  private pileContainer!: Phaser.GameObjects.Container

  constructor() {
    super('president')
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
    this.dealNew()
    this.drawTopBar()
    this.playerContainer = this.add.container(0, 600)
    this.playerContainer.setDepth(10)
    this.aiContainer = this.add.container(0, 110)
    this.aiContainer.setDepth(10)
    this.pileContainer = this.add.container(0, 350)
    this.pileContainer.setDepth(15)
    this.drawAll()
  }

  private dealNew() {
    const all = createDeck()
    this.playerHand = all.splice(0, 13)
    this.aiHand = all
    this.pile = []
    this.passCount = 0
    this.currentTurn = 'p'
    this.gameOver = false
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '大富豪',
      subtitle: '按大小出牌，先出完者胜',
      tag: this.mode,
    })
  }

  private drawAll() {
    this.drawPlayerHand()
    this.drawAIHand()
    this.drawPile()
    this.refreshUI()
  }

  private drawPlayerHand() {
    this.playerContainer.removeAll(true)
    const N = this.playerHand.length
    const spacing = CARD_W + 4
    const startX = 320 - ((N - 1) * spacing) / 2
    for (let i = 0; i < N; i++) {
      const card = this.playerHand[i]!
      const c = this.makeCardFront(card)
      c.setPosition(startX + i * spacing, 0)
      c.setSize(CARD_W, CARD_H)
      c.setInteractive(
        new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
        Phaser.Geom.Rectangle.Contains,
      )
      c.on('pointerdown', () => this.playCards('p', [i]))
      c.on('pointerover', () => c.setPosition(c.x, -8))
      c.on('pointerout', () => c.setPosition(c.x, 0))
      this.playerContainer.add(c)
    }
  }

  private drawAIHand() {
    this.aiContainer.removeAll(true)
    const N = this.aiHand.length
    const spacing = CARD_W + 4
    const startX = 320 - ((N - 1) * spacing) / 2
    for (let i = 0; i < N; i++) {
      const c = this.makeCardBack()
      c.setPosition(startX + i * spacing, 0)
      this.aiContainer.add(c)
    }
  }

  private drawPile() {
    this.pileContainer.removeAll(true)
    if (this.pile.length === 0) {
      const t = this.add.text(0, 0, '出牌你', {
        fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
        fontSize: '12px',
        color: '#8a7a6a',
      })
      t.setOrigin(0.5)
      this.pileContainer.add(t)
      return
    }
    // Show pile as stacked cards (last card on top)
    for (let i = 0; i < this.pile.length; i++) {
      const c = this.makeCardFront(this.pile[i]!)
      c.setPosition(i * 2, i * 2)
      this.pileContainer.add(c)
    }
  }

  private makeCardBack(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const g = this.add.graphics()
    g.fillStyle(0x1e3a8a, 1)
    g.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 3)
    g.lineStyle(0.6, 0xffffff, 0.4)
    g.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 3)
    g.fillStyle(0xfbbf24, 1)
    g.fillCircle(0, 0, 3)
    c.add(g)
    return c
  }

  private makeCardFront(card: Card): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const g = this.add.graphics()
    g.fillStyle(0xfafafa, 1)
    g.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 3)
    g.lineStyle(0.5, 0x222222, 0.4)
    g.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 3)
    c.add(g)
    const color = isRed(card.suit) ? '#c0392b' : '#1a1a1a'
    const tl = this.add.text(-CARD_W / 2 + 3, -CARD_H / 2 + 2, card.rank, {
      fontFamily: 'Georgia, serif', fontSize: '10px',
      color, fontStyle: 'bold',
    })
    const ts = this.add.text(-CARD_W / 2 + 3, -CARD_H / 2 + 13, card.suit, {
      fontFamily: 'Georgia, serif', fontSize: '10px',
      color,
    })
    const center = this.add.text(0, 4, card.suit, {
      fontFamily: 'Georgia, serif', fontSize: '16px',
      color,
    })
    center.setOrigin(0.5)
    c.add([tl, ts, center])
    return c
  }

  private canPlay(cards: Card[]): boolean {
    if (cards.length === 0) return false
    if (this.pile.length === 0) return true
    if (cards.length !== this.pile.length) return false
    return rankValue(cards[0]!.rank) > rankValue(this.pile[this.pile.length - 1]!.rank)
  }

  private playCards(who: 'p' | 'ai', indices: number[]) {
    if (this.gameOver) return
    if (this.currentTurn !== who) return
    const hand = who === 'p' ? this.playerHand : this.aiHand
    const cards = indices.map((i) => hand[i]!).filter(Boolean)
    if (cards.length !== indices.length) return
    if (!this.canPlay(cards)) {
      sound.error()
      return
    }
    // Remove from hand (in reverse order to preserve indices)
    indices.sort((a, b) => b - a).forEach((i) => hand.splice(i, 1))
    this.pile.push(...cards)
    sound.click()
    this.passCount = 0
    this.drawAll()
    this.checkWin()
    if (this.gameOver) return
    this.currentTurn = who === 'p' ? 'ai' : 'p'
    if (this.currentTurn === 'ai') this.runAI()
  }

  private async runAI() {
    this.isAIThinking = true
    this.refreshUI()
    await new Promise<void>((r) => this.time.delayedCall(700, r))
    // Find first playable card
    const hand = this.aiHand
    let picked = -1
    for (let i = 0; i < hand.length; i++) {
      if (this.canPlay([hand[i]!])) {
        picked = i
        break
      }
    }
    if (picked === -1) {
      this.handlePassAI()
      return
    }
    this.isAIThinking = false
    this.playCards('ai', [picked])
  }

  private handlePassAI() {
    this.passCount++
    this.isAIThinking = false
    this.currentTurn = 'p'
    if (this.passCount >= 2) {
      this.pile = []
      this.passCount = 0
    }
    this.drawAll()
  }

  private checkWin() {
    if (this.playerHand.length === 0) this.endGame(true)
    else if (this.aiHand.length === 0) this.endGame(false)
  }

  private endGame(_playerWon: boolean) {
    showEditorialEndOverlay(this, {
      title: '你先出完手牌',
      body: '',
      caption: '大富豪',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    if (this.gameOver) {
      this.chrome!.setStatus('本局结束')
    } else if (this.isAIThinking) {
      this.chrome!.setStatus('AI 出牌中你')
    } else if (this.currentTurn === 'p') {
      this.chrome!.setStatus('你的回合 · 出大牌或跳过')
    } else {
      this.chrome!.setStatus('AI 回合你')
    }
  }

  update() {
    // Add a pass button when needed
  }
}

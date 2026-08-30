import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { Card, GameMode, Suit } from './types'
import { createDeck, isRed, rankValue } from './hearts'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const CARD_W = 40
const CARD_H = 56

export default class HeartsScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private playerHand: Card[] = []
  private aiHand: Card[] = []
  private playerPoints = 0
  private aiPoints = 0
  private trick: { player: 'p' | 'ai'; card: Card }[] = []
  private leadSuit: Suit | null = null
  private currentTurn: 'p' | 'ai' = 'p'
  private gameOver = false
  private isAIThinking = false
  private heartsBroken = false

  private chrome: EditorialChrome | null = null
  private pScoreText!: Phaser.GameObjects.Text
  private aiScoreText!: Phaser.GameObjects.Text
  private playerContainer!: Phaser.GameObjects.Container
  private aiContainer!: Phaser.GameObjects.Container
  private trickContainer!: Phaser.GameObjects.Container
  private pileContainer!: Phaser.GameObjects.Container

  constructor() {
    super('hearts')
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
    this.trickContainer = this.add.container(0, 0)
    this.trickContainer.setDepth(15)
    this.pileContainer = this.add.container(0, 0)
    this.pileContainer.setDepth(20)
    this.drawPileIndicator()
    this.drawAll()
  }

  private dealNew() {
    const deck = createDeck()
    this.playerHand = deck.splice(0, 13).sort((a, b) => rankValue(a.rank) - rankValue(b.rank))
    this.aiHand = deck.splice(0, 13)
    this.trick = []
    this.leadSuit = null
    this.heartsBroken = false
    this.currentTurn = 'p' // player leads first (simplified)
    this.gameOver = false
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '红心大战',
      subtitle: '避免吃红心和 Q♠',
      tag: this.mode,

    })

  
    this.pScoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiScoreText = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawPileIndicator() {
    const g = this.add.graphics()
    g.lineStyle(1, 0xcbd5e1, 0.6)
    // Pile 1
    g.strokeRect(290, 280, CARD_W, CARD_H)
    // Pile 2
    g.strokeRect(350, 280, CARD_W, CARD_H)
  }

  private drawAll() {
    this.drawPlayerHand()
    this.drawAIHand()
    this.drawTrick()
    this.refreshUI()
  }

  private drawPlayerHand() {
    this.playerContainer.removeAll(true)
    const N = this.playerHand.length
    const spacing = N <= 13 ? CARD_W + 4 : Math.min(CARD_W + 4, (620 - 40) / N)
    const startX = 320 - ((N - 1) * spacing) / 2
    for (let i = 0; i < N; i++) {
      const card = this.playerHand[i]!
      const c = this.makeCardFront(card)
      c.setPosition(startX + i * spacing, 0)
      c.setSize(CARD_W, CARD_H)
      if (this.isLegalPlay(card, 'p')) {
        c.setInteractive(
          new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
          Phaser.Geom.Rectangle.Contains,
        )
        c.on('pointerdown', () => this.playCard('p', i))
        c.on('pointerover', () => c.setPosition(c.x, -8))
        c.on('pointerout', () => c.setPosition(c.x, 0))
      }
      this.playerContainer.add(c)
    }
  }

  private drawAIHand() {
    this.aiContainer.removeAll(true)
    const N = this.aiHand.length
    const spacing = N <= 13 ? CARD_W + 4 : Math.min(CARD_W + 4, (620 - 40) / N)
    const startX = 320 - ((N - 1) * spacing) / 2
    for (let i = 0; i < N; i++) {
      const c = this.makeCardBack()
      c.setPosition(startX + i * spacing, 0)
      this.aiContainer.add(c)
    }
  }

  private drawTrick() {
    this.trickContainer.removeAll(true)
    const pCard = this.trick.find((t) => t.player === 'p')?.card
    const aiCard = this.trick.find((t) => t.player === 'ai')?.card
    if (pCard) {
      const c = this.makeCardFront(pCard)
      c.setPosition(290 + CARD_W / 2, 280 + CARD_H / 2)
      this.trickContainer.add(c)
    }
    if (aiCard) {
      const c = this.makeCardFront(aiCard)
      c.setPosition(350 + CARD_W / 2, 280 + CARD_H / 2)
      this.trickContainer.add(c)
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

  private isLegalPlay(card: Card, who: 'p' | 'ai'): boolean {
    if (this.trick.length === 0) {
      // Leading: only card that is not a heart, unless only hearts left or hearts broken
      if (card.suit === '♥' && !this.heartsBroken) {
        const hand = who === 'p' ? this.playerHand : this.aiHand
        return !hand.every((c) => c.suit === '♥')
      }
      return true
    }
    // Following: must follow suit if possible
    const hand = who === 'p' ? this.playerHand : this.aiHand
    if (this.leadSuit && card.suit === this.leadSuit) return true
    if (this.leadSuit) {
      return hand.every((c) => c.suit !== this.leadSuit)
    }
    return true
  }

  private playCard(who: 'p' | 'ai', handIdx: number) {
    if (this.gameOver) return
    if (this.currentTurn !== who) return
    const hand = who === 'p' ? this.playerHand : this.aiHand
    const card = hand[handIdx]!
    if (!this.isLegalPlay(card, who)) {
      sound.error()
      return
    }
    hand.splice(handIdx, 1)
    this.trick.push({ player: who, card })
    sound.click()
    if (card.suit === '♥') this.heartsBroken = true
    if (this.trick.length === 1) this.leadSuit = card.suit
    this.drawAll()
    if (this.trick.length === 2) {
      // Trick complete
      this.time.delayedCall(900, () => this.completeTrick())
    } else {
      // Other player plays
      this.currentTurn = who === 'p' ? 'ai' : 'p'
      if (this.currentTurn === 'ai') this.runAI()
    }
  }

  private async runAI() {
    this.isAIThinking = true
    this.refreshUI()
    await new Promise<void>((r) => this.time.delayedCall(700, r))
    // Pick first legal card (or try to dump high hearts)
    let pickIdx = 0
    let bestScore = -Infinity
    for (let i = 0; i < this.aiHand.length; i++) {
      const c = this.aiHand[i]!
      if (!this.isLegalPlay(c, 'ai')) continue
      let score = 0
      if (c.suit === '♥') score -= 5
      if (c.rank === 'Q' && c.suit === '♥') score -= 10
      if (this.trick.length === 0 && c.suit !== '♥') score += 3
      if (score > bestScore) {
        bestScore = score
        pickIdx = i
      }
    }
    this.isAIThinking = false
    if (bestScore === -Infinity) pickIdx = 0
    this.playCard('ai', pickIdx)
  }

  private completeTrick() {
    const pCard = this.trick.find((t) => t.player === 'p')!
    const aiCard = this.trick.find((t) => t.player === 'ai')!
    // Winner is whoever played the lead suit's higher card'
    let winner: 'p' | 'ai'
    if (pCard.card.suit === this.leadSuit && aiCard.card.suit !== this.leadSuit) {
      winner = 'p'
    } else if (aiCard.card.suit === this.leadSuit && pCard.card.suit !== this.leadSuit) {
      winner = 'ai'
    } else if (pCard.card.suit === this.leadSuit && aiCard.card.suit === this.leadSuit) {
      winner = rankValue(pCard.card.rank) > rankValue(aiCard.card.rank) ? 'p' : 'ai'
    } else {
      winner = 'p' // both followed with same suit logic
    }
    // Count points
    let pts = 0
    for (const t of this.trick) {
      if (t.card.suit === '♥') pts++
      if (t.card.rank === 'Q' && t.card.suit === '♥') pts += 13
    }
    if (winner === 'p') {
      this.playerPoints += pts
    } else {
      this.aiPoints += pts
    }
    // Clear trick
    this.trick = []
    this.leadSuit = null
    this.drawAll()
    if (this.playerHand.length === 0) {
      this.endGame()
      return
    }
    this.currentTurn = winner
    if (this.currentTurn === 'ai') this.runAI()
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '你赢了',
      body: '',
      caption: '红心大战',
      cta: '点击再来一局',
    })
  }

  private refreshUI() {
    this.pScoreText.setText(`你' $) {this.playerPoints}`)
    this.aiScoreText.setText(`AI: ${this.aiPoints}`)
    if (this.gameOver) {
      this.chrome!.setStatus('本局结束')
    } else if (this.isAIThinking) {
      this.chrome!.setStatus('AI 出牌中你')
    } else if (this.currentTurn === 'p') {
      this.chrome!.setStatus('你的回合 · 出牌')
    } else {
      this.chrome!.setStatus('AI 回合')
    }
  }
}

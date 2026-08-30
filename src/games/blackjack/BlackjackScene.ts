import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { Card, GameMode, GameState } from './types'
import {
  createDeck,
  shuffle,
  handValue,
  isBusted,
  isBlackjack,
  dealerShouldHit,
} from './deck'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

// Card dimensions
const CARD_W = 54
const CARD_H = 76
const CARD_SPACING = CARD_W + 12 // 66 你center-to-center

// Layout
const TABLE_TOP_Y = 60
const DEALER_Y = 180
const PLAYER_Y = 400
const CENTER_X = 320
const ACTION_Y = 540

const SUIT_SYMBOL: Record<string, string> = {
  spades: '你',
  hearts: '你',
  diamonds: '你',
  clubs: '你',
}
const SUIT_TEXT_COLOR: Record<string, string> = {
  spades: '#1a1a1a',
  hearts: '#c0392b',
  diamonds: '#c0392b',
  clubs: '#1a1a1a',
}

export default class BlackjackScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private deck: Card[] = []
  private playerHand: Card[] = []
  private dealerHand: Card[] = []
  /** Whether the dealer's 2nd card is currently face down. */
  private dealerHidden = true
  private gameState: GameState = 'idle'

  private playerContainer!: Phaser.GameObjects.Container
  private dealerContainer!: Phaser.GameObjects.Container
  private playerScoreText!: Phaser.GameObjects.Text
  private dealerScoreText!: Phaser.GameObjects.Text
  private chrome: EditorialChrome | null = null
  private playerLabel!: Phaser.GameObjects.Text
  private dealerLabel!: Phaser.GameObjects.Text
  private hitButton!: Phaser.GameObjects.Container
  private standButton!: Phaser.GameObjects.Container
  private dealButton!: Phaser.GameObjects.Container
  private resultTexts: Phaser.GameObjects.Text[] = []
  private deckPile!: Phaser.GameObjects.Container

  constructor() {
    super('blackjack')
  }

  setMode(mode: GameMode) {
    this.mode = mode
  }

  protected defaultPlayers(): Player[] {
    return [
      { id: 'p1', name: '你', color: 0x111111 },
      { id: 'dealer', name: '庄家', color: 0x444444 },
    ]
  }

  protected onCreate() {
    this.deck = shuffle(createDeck())
    this.playerHand = []
    this.dealerHand = []
    this.dealerHidden = true
    this.gameState = 'idle'
    this.resultTexts = []

    this.drawTable()
    this.drawTopBar()
    this.drawHandAreas()
    this.drawDeckPile()
    this.drawActionButtons()
    this.showDealButton()
  }

  // ─────────── Drawing ───────────────────────────────────────────────

  private drawTable() {
    const g = this.add.graphics()
    // Green felt below the top bar
    g.fillStyle(0x0a4a30, 1)
    g.fillRect(0, TABLE_TOP_Y, 640, 720 - TABLE_TOP_Y)
    // Subtle top highlight
    g.fillStyle(0xffffff, 0.05)
    g.fillRect(0, TABLE_TOP_Y, 640, (720 - TABLE_TOP_Y) / 2)
    // Felt inner border
    g.lineStyle(1, 0x6b3a1b, 0.6)
    g.strokeRect(8, TABLE_TOP_Y + 8, 624, 720 - TABLE_TOP_Y - 16)
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '21 点',
      subtitle: '',
      tag: '',

    })

  
    this.playerLabel = this.add.text(-1000, -1000, '').setVisible(false)
    this.dealerLabel = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawHandAreas() {
    // Player area
    this.playerContainer = this.add.container(CENTER_X, PLAYER_Y)
    this.playerContainer.setDepth(10)

    this.playerScoreText = this.add.text(
      CENTER_X,
      PLAYER_Y + 70, '', {
        fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
        fontSize: '13px',
        color: '#1a1410',
        fontStyle: 'bold',
        backgroundColor: 'rgba(255,255,255,0.9)',
        padding: { x: 8, y: 3 },
      },
    )
    this.playerScoreText.setOrigin(0.5)
    this.playerScoreText.setDepth(15)

    // Dealer area
    this.dealerContainer = this.add.container(CENTER_X, DEALER_Y)
    this.dealerContainer.setDepth(10)

    this.dealerScoreText = this.add.text(
      CENTER_X,
      DEALER_Y + 70, '', {
        fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
        fontSize: '13px',
        color: '#1a1410',
        backgroundColor: 'rgba(255,255,255,0.85)',
        padding: { x: 8, y: 3 },
      },
    )
    this.dealerScoreText.setOrigin(0.5)
    this.dealerScoreText.setDepth(15)
  }

  private drawDeckPile() {
    this.deckPile = this.add.container(580, 110)
    this.deckPile.setDepth(8)
    // Draw a small stack of 3 card backs to suggest the deck
    for (let i = 0; i < 3; i++) {
      const back = this.makeCardBackGraphics()
      back.setPosition(i * 0.6, i * 0.6)
      this.deckPile.add(back)
    }
  }

  private drawActionButtons() {
    this.hitButton = this.makeActionButton(270, ACTION_Y, '要牌  Hit', () =>
      this.handleHit(),
    )
    this.standButton = this.makeActionButton(370, ACTION_Y, '停牌  Stand', () =>
      this.handleStand(),
    )
    this.dealButton = this.makeActionButton(320, ACTION_Y, '发牌  Deal', () =>
      this.handleDeal(),
    )
  }

  private makeActionButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const w = 110
    const h = 42
    const container = this.add.container(x, y)
    container.setDepth(50)
    container.setVisible(false)

    const bg = this.add.graphics()
    bg.fillStyle(0xfafafa, 1)
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8)
    bg.lineStyle(1.5, 0xc8a045, 0.9)
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8)
    container.add(bg)

    const text = this.add.text(0, 0, label, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '13px',
      color: '#1a1410',
      fontStyle: '600',
    })
    text.setOrigin(0.5)
    container.add(text)

    const hit = this.add.rectangle(0, 0, w, h, 0x000000, 0)
    hit.setInteractive({ useHandCursor: true })
    hit.on('pointerdown', () => {
      onClick()
    })
    container.add(hit)

    return container
  }

  private makeCardBackGraphics(): Phaser.GameObjects.Graphics {
    const w = CARD_W
    const h = CARD_H
    const g = this.add.graphics()
    // Outer
    g.fillStyle(0x1e3a8a, 1)
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 5)
    g.lineStyle(1, 0xffffff, 0.4)
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 5)
    // Inner border
    g.lineStyle(0.8, 0xffffff, 0.6)
    g.strokeRoundedRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 3)
    // Diamond pattern
    g.lineStyle(0.5, 0xffffff, 0.35)
    const cx = 0
    const cy = 0
    const r = 4
    g.beginPath()
    g.moveTo(cx, cy - r)
    g.lineTo(cx + r, cy)
    g.lineTo(cx, cy + r)
    g.lineTo(cx - r, cy)
    g.closePath()
    g.strokePath()
    g.beginPath()
    g.moveTo(cx, cy - r * 2)
    g.lineTo(cx + r * 2, cy)
    g.lineTo(cx, cy + r * 2)
    g.lineTo(cx - r * 2, cy)
    g.closePath()
    g.strokePath()
    return g
  }

  // ─────────── Card creation (face / back) ─────────────────────────

  private makeCardFace(card: Card): Phaser.GameObjects.Container {
    const w = CARD_W
    const h = CARD_H
    const container = this.add.container(0, 0)
    container.setDepth(10)

    // Body
    const bg = this.add.graphics()
    bg.fillStyle(0xfafafa, 1)
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 5)
    bg.lineStyle(0.8, 0x222222, 0.35)
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 5)
    container.add(bg)

    const color = SUIT_TEXT_COLOR[card.suit]!
    const symbol = SUIT_SYMBOL[card.suit]!

    // Top-left rank
    const topRank = this.add.text(-w / 2 + 5, -h / 2 + 2, card.rank, {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: '13px',
      color, fontStyle: 'bold',
    })
    container.add(topRank)

    // Top-left suit
    const topSuit = this.add.text(-w / 2 + 5, -h / 2 + 16, symbol, {
      fontFamily: 'Georgia, serif', fontSize: '13px',
      color,
    })
    container.add(topSuit)

    // Center suit
    const centerSuit = this.add.text(0, 4, symbol, {
      fontFamily: 'Georgia, serif', fontSize: '28px',
      color,
    })
    centerSuit.setOrigin(0.5)
    container.add(centerSuit)

    // Bottom-right rank (rotated)
    const bottomRank = this.add.text(w / 2 - 5, h / 2 - 2, card.rank, {
      fontFamily: 'Georgia, serif', fontSize: '13px',
      color, fontStyle: 'bold',
    })
    bottomRank.setOrigin(1, 1)
    bottomRank.setRotation(Math.PI)
    container.add(bottomRank)

    // Bottom-right suit (rotated)
    const bottomSuit = this.add.text(w / 2 - 5, h / 2 - 16, symbol, {
      fontFamily: 'Georgia, serif', fontSize: '13px',
      color,
    })
    bottomSuit.setOrigin(1, 1)
    bottomSuit.setRotation(Math.PI)
    container.add(bottomSuit)

    return container
  }

  private makeCardBack(): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0)
    container.setDepth(10)

    const bg = this.makeCardBackGraphics()
    container.add(bg)

    return container
  }

  // ─────────── Layout helpers ──────────────────────────────────────

  /** X offset for the i-th card of a hand centered at centerX. */
  private cardOffsetX(index: number, total: number): number {
    const totalW = (total - 1) * CARD_SPACING
    return -totalW / 2 + index * CARD_SPACING
  }

  // ─────────── Dealing ──────────────────────────────────────────────

  private async dealInitial() {
    this.gameState = 'dealing'
    this.refreshLabels()
    this.chrome!.setStatus('发牌中…')

    const dealTo = async (
      hand: 'player' | 'dealer',
      faceUp: boolean,
      delay: number,
    ) => {
      await new Promise<void>((r) => this.time.delayedCall(delay, r))
      const card = this.deck.shift()!
      if (hand === 'player') {
        this.playerHand.push(card)
      } else {
        this.dealerHand.push(card)
        if (!faceUp) this.dealerHidden = true
      }
      this.spawnCardAnim(hand, card, faceUp)
    }

    // Standard 21你deal order: player, dealer, player, dealer
    await dealTo('player', true, 0)
    await dealTo('dealer', true, 250)
    await dealTo('player', true, 250)
    await dealTo('dealer', false, 250) // dealer's 2nd card face down

    this.updateScores()
    sound.place()

    // Check for natural blackjack
    if (isBlackjack(this.playerHand)) {
      // Reveal dealer's hidden card and resolve'
      await this.revealDealerHidden()
      this.endGame()
      return
    }

    // Player's turn'
    this.gameState = 'playerTurn'
    this.refreshLabels()
    this.showHitStand()
  }

  private spawnCardAnim(
    target: 'player' | 'dealer',
    card: Card,
    faceUp: boolean) {
    const startX = 580
    const startY = 110

    const container = faceUp
      ? this.makeCardFace(card)
      : this.makeCardBack()
    container.setPosition(startX, startY)
    container.setAlpha(0.3)

    const hand = target === 'player' ? this.playerHand : this.dealerHand
    const targetY = target === 'player' ? PLAYER_Y : DEALER_Y
    const targetX = CENTER_X + this.cardOffsetX(hand.length - 1, hand.length)

    this.tweens.add({
      targets: container,
      x: targetX,
      y: targetY,
      alpha: 1,
      duration: 280,
      ease: 'Quad.easeOut',
    })

    if (target === 'player') {
      this.playerContainer.add(container)
    } else {
      this.dealerContainer.add(container)
    }
  }

  private async revealDealerHidden() {
    if (!this.dealerHidden) return
    this.dealerHidden = false
    // The dealer's 2nd card is at index 1'
    const idx = 1
    const oldContainer = this.dealerContainer.list[idx] as
      | Phaser.GameObjects.Container
      | undefined
    if (!oldContainer) return

    const card = this.dealerHand[1]!
    const newContainer = this.makeCardFace(card)
    newContainer.setPosition(oldContainer.x, oldContainer.y)
    newContainer.setScale(1, 0.05)
    newContainer.setAlpha(1)

    this.dealerContainer.add(newContainer)

    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: oldContainer,
        alpha: 0,
        scaleX: 0.05,
        duration: 200,
        ease: 'Quad.easeIn',
        onComplete: () => {
          oldContainer.destroy()
          this.tweens.add({
            targets: newContainer,
            scaleY: 1,
            duration: 200,
            ease: 'Quad.easeOut',
            onComplete: () => {
              sound.place()
              this.updateScores()
              resolve()
            },
          })
        },
      })
    })
  }

  // ─────────── Player actions ───────────────────────────────────────

  private async handleHit() {
    if (this.gameState !== 'playerTurn') return
    sound.click()
    this.hideHitStand()
    const card = this.deck.shift()!
    this.playerHand.push(card)
    this.spawnCardAnim('player', card, true)
    this.updateScores()
    sound.place()
    await new Promise<void>((r) => this.time.delayedCall(300, r))
    if (isBusted(this.playerHand)) {
      await new Promise<void>((r) => this.time.delayedCall(400, r))
      await this.revealDealerHidden()
      this.endGame()
      return
    }
    // Check five-card charlie (5 cards without busting = auto win)
    if (this.playerHand.length >= 5) {
      this.chrome!.setStatus('五小龙！自动停牌')
      await new Promise<void>((r) => this.time.delayedCall(500, r))
      await this.revealDealerHidden()
      this.endGame()
      return
    }
    this.showHitStand()
  }

  private async handleStand() {
    if (this.gameState !== 'playerTurn') return
    sound.click()
    this.hideHitStand()
    this.gameState = 'dealerTurn'
    this.refreshLabels()
    await this.revealDealerHidden()
    await this.dealerPlay()
    this.endGame()
  }

  private async dealerPlay() {
    this.chrome!.setStatus('庄家回合…')
    await new Promise<void>((r) => this.time.delayedCall(500, r))

    while (dealerShouldHit(this.dealerHand)) {
      const card = this.deck.shift()!
      this.dealerHand.push(card)
      this.spawnCardAnim('dealer', card, true)
      this.updateScores()
      sound.place()
      await new Promise<void>((r) => this.time.delayedCall(550, r))
    }
  }

  private handleDeal() {
    sound.click()
    // Clear existing cards
    this.playerContainer.removeAll(true)
    this.dealerContainer.removeAll(true)
    for (const t of this.resultTexts) t.destroy()
    this.resultTexts = []

    // Reshuffle if low
    if (this.deck.length < 15) {
      this.deck = shuffle(createDeck())
    }

    this.playerHand = []
    this.dealerHand = []
    this.dealerHidden = true
    this.hideDealButton()
    this.dealInitial()
  }

  // ─────────── End / _result ─────────────────────────────────────────

  private endGame() {
    this.gameState = 'ended'
    const _pVal = handValue(this.playerHand)
    const _dVal = handValue(this.dealerHand)
    let _result: 'win' | 'lose' | 'tie'

    if (isBusted(this.playerHand)) {
      _result = 'lose'
    } else if (isBusted(this.dealerHand)) {
      _result = 'win'
    } else if (_pVal > _dVal) {
      _result = 'win'
    } else if (_pVal < _dVal) {
      _result = 'lose'
    } else {
      _result = 'tie'
    }

    this.showResultOverlay(_result, _pVal, _dVal)
    if (_result === 'win') sound.win()
    else if (_result === 'lose') sound.lose()
    this.refreshLabels()
  }

  private showResultOverlay(
    _result: 'win' | 'lose' | 'tie',
    _pVal: number,
    _dVal: number) {
    showEditorialEndOverlay(this, {
      title: '你赢了',
      body: '',
      caption: '21 点',
      cta: '点击再来一局',
    })
  }

  private _hideResultOverlay() {
    for (const t of this.resultTexts) t.destroy()
    this.resultTexts = []
  }

  private _resultReason(
    _result: 'win' | 'lose' | 'tie',
    _pVal: number,
    _dVal: number,
  ): string {
    if (_result === 'lose') {
      if (isBusted(this.playerHand)) return '你爆牌了 · Busted'
      return '庄家点数更接近 21'
    }
    if (_result === 'win') {
      if (isBlackjack(this.playerHand)) return 'Blackjack！自然 21 点'
      if (isBusted(this.dealerHand)) return '庄家爆牌'
      return '你的点数更接你21'
    }
    return `双方同为 ${_pVal} 点`
  }

  // ─────────── UI state helpers ─────────────────────────────────────

  private updateScores() {
    this.playerScoreText.setText(`${handValue(this.playerHand)}`)
    if (this.dealerHidden && this.dealerHand.length >= 2) {
      // Show only the visible card's value'
      const visibleCard = this.dealerHand[0]!
      const visibleVal =
        visibleCard.rank === 'A'
          ? 11
          : ['J', 'Q', 'K'].includes(visibleCard.rank)
            ? 10
            : parseInt(visibleCard.rank, 10)
      this.dealerScoreText.setText(`${visibleVal}  +  ?`)
    } else {
      this.dealerScoreText.setText(`${handValue(this.dealerHand)}`)
    }
  }

  private refreshLabels() {
    const pActive = this.gameState === 'playerTurn'
    const dActive = this.gameState === 'dealerTurn'
    this.playerLabel.setColor(pActive ? '#0f172a' : '#94a3b8')
    this.playerLabel.setFontStyle(pActive ? 'bold' : 'normal')
    this.dealerLabel.setColor(dActive ? '#0f172a' : '#94a3b8')
    this.dealerLabel.setFontStyle(dActive ? 'bold' : 'normal')

    if (this.gameState === 'idle') {
      this.chrome!.setStatus('点击发牌开你')
    } else if (this.gameState === 'dealing') {
      this.chrome!.setStatus('发牌中…')
    } else if (this.gameState === 'playerTurn') {
      this.chrome!.setStatus('你的回合 · 要牌或停牌')
    } else if (this.gameState === 'dealerTurn') {
      this.chrome!.setStatus('庄家回合')
    } else if (this.gameState === 'ended') {
      this.chrome!.setStatus('本局结束')
    }
  }

  private showHitStand() {
    this.hitButton.setVisible(true)
    this.standButton.setVisible(true)
  }

  private hideHitStand() {
    this.hitButton.setVisible(false)
    this.standButton.setVisible(false)
  }

  private showDealButton() {
    this.dealButton.setVisible(true)
  }

  private hideDealButton() {
    this.dealButton.setVisible(false)
  }
}

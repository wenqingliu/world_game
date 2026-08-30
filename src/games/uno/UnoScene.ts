import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { UnoCard, GameMode, Direction, GameState } from './types'
import {
  createDeck,
  shuffle,
  canPlay,
  COLOR_HEX,
  symbolLabel,
} from './deck'
import { aiChoose } from './ai'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const CARD_W = 48
const CARD_H = 68
const _HAND_Y = 600
const _OPPONENT_Y = 110
const _PILE_Y = 360
const CENTER_X = 320

export default class UnoScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private deck: UnoCard[] = []
  private discard: UnoCard[] = []
  private playerHand: UnoCard[] = []
  private aiHand: UnoCard[] = []

  private activeColor: string | null = null // UnoColor as string for rendering
  private direction: Direction = 'cw'
  private gameState: GameState = 'idle'
  private pendingWildCard: UnoCard | null = null

  // Rendering refs
  private playerHandContainer!: Phaser.GameObjects.Container
  private aiHandContainer!: Phaser.GameObjects.Container
  private discardContainer!: Phaser.GameObjects.Container
  private drawContainer!: Phaser.GameObjects.Container
  private chrome: EditorialChrome | null = null
  private dirIndicator!: Phaser.GameObjects.Text
  private _drawButton!: Phaser.GameObjects.Container
  private colorChooser: Phaser.GameObjects.Container | null = null

  private playerCardContainers: Phaser.GameObjects.Container[] = []
  private aiCardCount = 0

  constructor() {
    super('uno')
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
    this.startNewGame()
  }

  // ─────────── Game setup ────────────────────────────────────────────

  private startNewGame() {
    this.deck = shuffle(createDeck())
    this.playerHand = []
    this.aiHand = []
    this.discard = []
    this.direction = 'cw'
    this.activeColor = null
    this.gameState = 'playerTurn'
    this.pendingWildCard = null

    // Clear UI
    if (this.playerHandContainer) this.playerHandContainer.removeAll(true)
    if (this.aiHandContainer) this.aiHandContainer.removeAll(true)
    if (this.discardContainer) this.discardContainer.removeAll(true)
    if (this.drawContainer) this.drawContainer.removeAll(true)
    this.playerCardContainers = []
    this.colorChooser?.destroy()
    this.colorChooser = null

    if (!this.chrome) {
      this.drawTopBar()
    }

    // Deal 7 to each
    for (let i = 0; i < 7; i++) {
      this.playerHand.push(this.deck.shift()!)
      this.aiHand.push(this.deck.shift()!)
    }

    // Top of deck 你?discard
    let top = this.deck.shift()!
    // If wild+4, put back and try again
    while (top.symbol === 'wild4') {
      this.deck.push(top)
      this.deck = shuffle(this.deck)
      top = this.deck.shift()!
    }
    this.discard.push(top)
    this.activeColor = top.color

    this.renderAll()
    this.refreshStatus()
  }

  // ─────────── Top bar ──────────────────────────────────────────────

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: 'UNO',
      subtitle: '率先出完手牌者胜',
      tag: this.mode,

    })

  
    this.playerHandContainer = this.add.container(-1000, -1000).setVisible(false)
    this.aiHandContainer = this.add.container(-1000, -1000).setVisible(false)
    this.discardContainer = this.add.container(-1000, -1000).setVisible(false)
    this.drawContainer = this.add.container(-1000, -1000).setVisible(false)
    this.dirIndicator = this.add.text(-1000, -1000, '').setVisible(false)
    this._drawButton = this.add.container(-1000, -1000).setVisible(false)}

  // ─────────── Rendering ────────────────────────────────────────────

  private renderAll() {
    this.renderPlayerHand()
    this.renderAIHand()
    this.renderPiles()
    this.renderDirection()
  }

  private renderPlayerHand() {
    this.playerHandContainer.removeAll(true)
    this.playerCardContainers = []
    const N = this.playerHand.length
    const spacing = N <= 7 ? CARD_W + 6 : Math.min(CARD_W + 6, (640 - 40) / N)
    const startX = -((N - 1) * spacing) / 2
    for (let i = 0; i < N; i++) {
      const card = this.playerHand[i]!
      const playable = canPlay(card, this.discard[this.discard.length - 1]!, this.activeColor as any)
      const c = this.makeCardFront(card, playable)
      c.setPosition(startX + i * spacing, 0)
      c.setSize(CARD_W, CARD_H)
      if (playable) {
        c.setInteractive(
          new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
          Phaser.Geom.Rectangle.Contains,
        )
        c.on('pointerdown', () => this.handlePlayerPlay(i))
        c.on('pointerover', () => c.setPosition(c.x, -8))
        c.on('pointerout', () => c.setPosition(c.x, 0))
      }
      this.playerHandContainer.add(c)
      this.playerCardContainers.push(c)
    }
  }

  private renderAIHand() {
    this.aiHandContainer.removeAll(true)
    this.aiCardCount = this.aiHand.length
    const N = this.aiCardCount
    const spacing = N <= 7 ? CARD_W + 6 : Math.min(CARD_W + 6, (640 - 40) / N)
    const startX = -((N - 1) * spacing) / 2
    for (let i = 0; i < N; i++) {
      const c = this.makeCardBack()
      c.setPosition(startX + i * spacing, 0)
      this.aiHandContainer.add(c)
    }
    // Show count
    this.dirIndicator.setText(this.direction === 'cw' ? '你' : '你')
  }

  private renderPiles() {
    this.discardContainer.removeAll(true)
    this.drawContainer.removeAll(true)
    // Draw pile: stack of 3 card backs
    for (let i = 0; i < 3; i++) {
      const b = this.makeCardBack()
      b.setPosition(i * 0.6, i * 0.6)
      this.drawContainer.add(b)
    }
    // Make the topmost draw card clickable
    const topBack = this.drawContainer.list[2] as Phaser.GameObjects.Container
    if (topBack) {
      topBack.setInteractive(
        new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W + 4, CARD_H + 4),
        Phaser.Geom.Rectangle.Contains,
      )
      topBack.on('pointerdown', () => this.handleDraw())
    }

    // Discard: top card
    const top = this.discard[this.discard.length - 1]!
    const c = this.makeCardFront(top, false)
    this.discardContainer.add(c)
  }

  private renderDirection() {
    this.dirIndicator.setText(this.direction === 'cw' ? '你?时针方向' : '你?时针方向')
  }

  // ─────────── Card visuals ─────────────────────────────────────────

  private makeCardFront(card: UnoCard, playable: boolean): Phaser.GameObjects.Container {
    const w = CARD_W
    const h = CARD_H
    const c = this.add.container(0, 0)
    c.setDepth(10)

    const isWild = card.symbol === 'wild' || card.symbol === 'wild4'
    const colorHex = card.color ? COLOR_HEX[card.color] : 0x222222

    // Body
    const bg = this.add.graphics()
    bg.fillStyle(0xfafafa, 1)
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 5)
    bg.lineStyle(1, isWild ? 0x444444 : colorHex, 1)
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 5)
    c.add(bg)

    // Color band (top half)
    const band = this.add.graphics()
    band.fillStyle(colorHex, 1)
    band.fillRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, (h - 6) * 0.45, 3)
    c.add(band)

    const label = symbolLabel(card.symbol)
    const color = isWild ? '#ffffff' : (card.color === 'yellow' ? '#1a1a1a' : '#ffffff')

    // Top-left label
    const tl = this.add.text(-w / 2 + 4, -h / 2 + 4, label, {
      fontFamily: 'Georgia, "Noto Sans SC", sans-serif', fontSize: '12px',
      color, fontStyle: 'bold',
    })
    c.add(tl)

    // Bottom-right label (rotated)
    const br = this.add.text(w / 2 - 4, h / 2 - 4, label, {
      fontFamily: 'Georgia, sans-serif', fontSize: '12px',
      color, fontStyle: 'bold',
    })
    br.setOrigin(1, 1)
    br.setRotation(Math.PI)
    c.add(br)

    // Center large label
    const center = this.add.text(0, 4, label, {
      fontFamily: 'Georgia, sans-serif', fontSize: '20px',
      color, fontStyle: 'bold',
    })
    center.setOrigin(0.5)
    c.add(center)

    if (playable) {
      const halo = this.add.graphics()
      halo.lineStyle(2, 0xfbbf24, 1)
      halo.strokeRoundedRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 7)
      c.add(halo)
    }

    return c
  }

  private makeCardBack(): Phaser.GameObjects.Container {
    const w = CARD_W
    const h = CARD_H
    const c = this.add.container(0, 0)
    c.setDepth(10)

    const bg = this.add.graphics()
    bg.fillStyle(0x1e3a8a, 1)
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 5)
    bg.lineStyle(1, 0xffffff, 0.4)
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 5)
    // Inner oval (UNO-style)
    const inner = this.add.graphics()
    inner.fillStyle(0xfbbf24, 1)
    inner.fillEllipse(0, 0, w * 0.55, h * 0.35)
    inner.lineStyle(0.5, 0xffffff, 0.8)
    inner.strokeEllipse(0, 0, w * 0.55, h * 0.35)
    c.add(bg)
    c.add(inner)

    return c
  }

  private _makeButton(x: number, y: number, label: string, onClick: () => void): Phaser.GameObjects.Container {
    const w = 100
    const h = 36
    const c = this.add.container(x, y)
    c.setDepth(50)
    const bg = this.add.graphics()
    bg.fillStyle(0xfafafa, 1)
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 6)
    bg.lineStyle(1.5, 0xc8a045, 0.9)
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 6)
    c.add(bg)
    const text = this.add.text(0, 0, label, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '12px',
      color: '#1a1410',
      fontStyle: '600',
    })
    text.setOrigin(0.5)
    c.add(text)
    const hit = this.add.rectangle(0, 0, w, h, 0x000000, 0)
    hit.setInteractive({ useHandCursor: true })
    hit.on('pointerdown', () => onClick())
    c.add(hit)
    return c
  }

  // ─────────── Player actions ───────────────────────────────────────

  private handlePlayerPlay(index: number) {
    if (this.gameState !== 'playerTurn') return
    const card = this.playerHand[index]
    if (!card) return
    const top = this.discard[this.discard.length - 1]!
    if (!canPlay(card, top, this.activeColor as any)) {
      sound.error()
      return
    }
    sound.click()
    this.playerHand.splice(index, 1)
    this.playCard(card, true)
  }

  private handleDraw() {
    if (this.gameState !== 'playerTurn') return
    if (this.deck.length === 0) this.reshuffle()
    const card = this.deck.shift()!
    this.playerHand.push(card)
    sound.place()
    this.renderAll()
    this.refreshStatus()
    // If drawn card is playable, player can play it (already rendered with halo)
  }

  private reshuffle() {
    const top = this.discard.pop()!
    this.deck = shuffle(this.discard)
    this.discard = [top]
  }

  private async playCard(card: UnoCard, byPlayer: boolean) {
    this.discard.push(card)
    this.activeColor = card.color

    // Wild or wild+4: if by player, show chooser; if by AI, pick best
    if (card.symbol === 'wild' || card.symbol === 'wild4') {
      if (byPlayer) {
        this.pendingWildCard = card
        this.gameState = 'choosingColor'
        this.showColorChooser()
        this.refreshStatus()
        return
      } else {
        const color = pickColorForAI(byPlayer ? this.playerHand : this.aiHand)
        this.activeColor = color
      }
    }

    this.applyCardEffect(card, byPlayer)
    this.renderAll()
    this.refreshStatus()
    this.checkWin()
  }

  private applyCardEffect(card: UnoCard, byPlayer: boolean) {
    switch (card.symbol) {
      case 'skip': {
        // Next player loses turn
        this.gameState = byPlayer ? 'playerTurn' : 'aiTurn' // (caller handles)
        // Actually, after this card is played, current player's turn ends,
        // and the next player would normally go. Skip means: skip the next player.
        this.pendingSkip = true
        break
      }
      case 'reverse': {
        this.direction = this.direction === 'cw' ? 'ccw' : 'cw'
        break
      }
      case 'draw2': {
        this.pendingDraw = 2
        break
      }
      case 'wild4': {
        this.pendingDraw = 4
        break
      }
      default:
        break
    }
  }
  private pendingSkip = false
  private pendingDraw = 0

  private finishTurn(byPlayer: boolean) {
    // Apply pending skip / draw to the OTHER player
    if (this.pendingDraw > 0) {
      const target = byPlayer ? this.aiHand : this.playerHand
      for (let i = 0; i < this.pendingDraw; i++) {
        if (this.deck.length === 0) this.reshuffle()
        target.push(this.deck.shift()!)
      }
      this.pendingDraw = 0
      this.pendingSkip = true // +2/+4 also skip
    }

    if (this.pendingSkip) {
      // The other player loses their turn, so it's back to the same player'
      this.pendingSkip = false
      this.gameState = byPlayer ? 'playerTurn' : 'aiTurn'
    } else {
      this.gameState = byPlayer ? 'aiTurn' : 'playerTurn'
    }

    this.renderAll()
    this.refreshStatus()

    if (this.gameState === 'aiTurn') {
      this.time.delayedCall(700, () => this.runAITurn())
    }
  }

  // ─────────── AI ───────────────────────────────────────────────────

  private async runAITurn() {
    const top = this.discard[this.discard.length - 1]!
    const choice = aiChoose(this.aiHand, top, this.activeColor as any, this.playerHand.length)
    if (!choice) {
      // AI must draw
      if (this.deck.length === 0) this.reshuffle()
      const drawn = this.deck.shift()!
      this.aiHand.push(drawn)
      this.renderAll()
      this.refreshStatus()
      await this.delay(500)
      // Try to play the drawn card
      if (canPlay(drawn, top, this.activeColor as any)) {
        this.aiHand.pop()
        this.playCard(drawn, false)
        return
      }
      // Else end turn
      this.finishTurn(false)
      return
    }
    this.aiHand = this.aiHand.filter((c) => c !== choice.card)
    this.playCard(choice.card, false)
    await this.delay(700)
    this.finishTurn(false)
  }

  private delay(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, r))
  }

  // ─────────── Wild color chooser ───────────────────────────────────

  private showColorChooser() {
    if (this.colorChooser) this.colorChooser.destroy()
    const w = 280
    const h = 50
    const x = CENTER_X
    const y = 460
    const c = this.add.container(x, y)
    c.setDepth(150)
    const bg = this.add.graphics()
    bg.fillStyle(0xfafafa, 1)
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8)
    bg.lineStyle(1, 0xc8a045, 0.8)
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8)
    c.add(bg)

    const colors: Array<'red' | 'yellow' | 'green' | 'blue'> = ['red', 'yellow', 'green', 'blue']
    for (let i = 0; i < 4; i++) {
      const color = colors[i]!
      const swatch = this.add.circle(-75 + i * 50, 0, 18, COLOR_HEX[color], 1)
      swatch.setStrokeStyle(2, 0xffffff, 1)
      swatch.setInteractive({ useHandCursor: true })
      swatch.on('pointerdown', () => this.chooseWildColor(color))
      c.add(swatch)
    }
    this.colorChooser = c
  }

  private chooseWildColor(color: 'red' | 'yellow' | 'green' | 'blue') {
    if (!this.pendingWildCard) return
    sound.click()
    this.activeColor = color
    const card = this.pendingWildCard
    this.pendingWildCard = null
    this.colorChooser?.destroy()
    this.colorChooser = null
    this.applyCardEffect(card, true)
    this.gameState = 'aiTurn' // (will be set by finishTurn)
    this.renderAll()
    this.checkWin()
    this.finishTurn(true)
  }

  // ─────────── Status / win ─────────────────────────────────────────

  private refreshStatus() {
    if (this.gameState === 'choosingColor') {
      this.chrome!.setStatus('选择颜色')
      return
    }
    if (this.gameState === 'playerTurn') {
      const playable = findPlayableCount(this.playerHand, this.discard[this.discard.length - 1]!, this.activeColor as any)
      if (playable === 0) this.chrome!.setStatus('你的回合 · 摸牌')
      else this.chrome!.setStatus(`你的回合 · ${playable} 张可出`)
    } else if (this.gameState === 'aiTurn') {
      this.chrome!.setStatus('对手回合…')
    } else if (this.gameState === 'ended') {
      this.chrome!.setStatus('本局结束')
    }
  }

  private checkWin() {
    if (this.playerHand.length === 0) {
      this.gameState = 'ended'
      this.endGame(true)
    } else if (this.aiHand.length === 0) {
      this.gameState = 'ended'
      this.endGame(false)
    }
  }

  private endGame(_playerWon: boolean) {
    showEditorialEndOverlay(this, {
      title: '你赢了！',
      body: '',
      caption: 'UNO',
      cta: '点击再来一局',
    })
  }
}

function findPlayableCount(
  hand: UnoCard[],
  top: UnoCard,
  activeColor: any,
): number {
  return hand.filter((c) => canPlay(c, top, activeColor)).length
}

function pickColorForAI(hand: UnoCard[]): 'red' | 'yellow' | 'green' | 'blue' {
  const counts: Record<string, number> = { red: 0, yellow: 0, green: 0, blue: 0 }
  for (const c of hand) {
    if (c.color) counts[c.color]++
  }
  let best: 'red' | 'yellow' | 'green' | 'blue' = 'red'
  let max = -1
  for (const k of Object.keys(counts)) {
    if (counts[k]! > max) {
      max = counts[k]!
      best = k as 'red' | 'yellow' | 'green' | 'blue'
    }
  }
  return best
}

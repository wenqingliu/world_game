import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, Card, KlondikeState } from './types'
import {
  deal,
  canStackTableau,
  canStackFoundation,
  isWin,
  isRed,
} from './klondike'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const CARD_W = 50
const CARD_H = 70
const CARD_GAP_Y = 22 // vertical offset for face-down cards
const STACK_GAP_Y = 16 // vertical offset for face-up cards in stacks
const STOCK_X = 30
const WASTE_X = 90
const FOUNDATION_X = 240
const FOUNDATION_GAP = 60
const TABLEAU_Y = 250
const TABLEAU_X = 30
const TABLEAU_GAP = 65

type Selection =
  | { kind: 'tableau'; col: number; cardIdx: number }
  | { kind: 'waste' }
  | null

export default class SolitaireScene extends BaseScene {
  public mode: GameMode = 'PvP' // always 1-player

  private state: KlondikeState = deal()
  private selection: Selection = null
  private gameOver = false
  private cardSprites = new Map<string, Phaser.GameObjects.Container>()
  private _chrome: EditorialChrome | null = null

  constructor() {
    super('solitaire')
  }

  setMode(_mode: GameMode) {
    /* no-op: solitaire is single-player */
  }

  protected defaultPlayers(): Player[] {
    return [{ id: 'p', name: '你', color: 0x111111 }]
  }

  protected onCreate() {
    this.drawTopBar()
    this.drawPlaceholders()
    this.drawAll()
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '克朗代克',
      subtitle: '经典单人纸牌',
      tag: '',
    })
  }

  private drawPlaceholders() {
    const g = this.add.graphics()
    g.lineStyle(1, 0xcbd5e1, 0.8)
    g.strokeRect(STOCK_X, 150, CARD_W, CARD_H)
    g.strokeRect(WASTE_X, 150, CARD_W, CARD_H)
    for (let i = 0; i < 4; i++) {
      g.strokeRect(FOUNDATION_X + i * FOUNDATION_GAP, 150, CARD_W, CARD_H)
    }
    for (let i = 0; i < 7; i++) {
      g.strokeRect(TABLEAU_X + i * TABLEAU_GAP, TABLEAU_Y, CARD_W, CARD_H)
    }
    // Labels
    this.add.text(STOCK_X + CARD_W / 2, 232, '牌堆', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '10px',
      color: '#8a7a6a',
    }).setOrigin(0.5)
    this.add.text(WASTE_X + CARD_W / 2, 232, '废牌', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '10px',
      color: '#8a7a6a',
    }).setOrigin(0.5)
    this.add.text(FOUNDATION_X + 1.5 * FOUNDATION_GAP, 232, '基础你', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '10px',
      color: '#8a7a6a',
    }).setOrigin(0.5)
  }

  private drawAll() {
    for (const c of this.cardSprites.values()) c.destroy()
    this.cardSprites.clear()

    // Stock
    if (this.state.stock.length > 0) {
      const s = this.makeCardBack()
      s.setPosition(STOCK_X + CARD_W / 2, 150 + CARD_H / 2)
      s.setInteractive(
        new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
        Phaser.Geom.Rectangle.Contains,
      )
      s.on('pointerdown', () => this.handleStockClick())
      this.cardSprites.set('stock', s)
    }
    // Waste
    if (this.state.waste.length > 0) {
      const top = this.state.waste[this.state.waste.length - 1]!
      const c = this.makeCardFront(top, this.selection?.kind === 'waste')
      c.setPosition(WASTE_X + CARD_W / 2, 150 + CARD_H / 2)
      c.setInteractive(
        new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
        Phaser.Geom.Rectangle.Contains,
      )
      c.on('pointerdown', () => this.handleWasteClick())
      this.cardSprites.set('waste', c)
    }
    // Foundations
    for (let i = 0; i < 4; i++) {
      const pile = this.state.foundations[i]!
      const x = FOUNDATION_X + i * FOUNDATION_GAP + CARD_W / 2
      const y = 150 + CARD_H / 2
      if (pile.length > 0) {
        const top = pile[pile.length - 1]!
        const c = this.makeCardFront(top, false)
        c.setPosition(x, y)
        c.setInteractive(
          new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
          Phaser.Geom.Rectangle.Contains,
        )
        c.on('pointerdown', () => this.handleFoundationClick(i))
        this.cardSprites.set(`foundation-${i}`, c)
      } else {
        // Empty placeholder 你?clickable to accept
        const hit = this.add.rectangle(x, y, CARD_W, CARD_H, 0x000000, 0)
        hit.setInteractive(
          new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
          Phaser.Geom.Rectangle.Contains,
        )
        hit.on('pointerdown', () => this.handleFoundationClick(i))
      }
    }
    // Tableau
    for (let c = 0; c < 7; c++) {
      const pile = this.state.tableau[c]!
      let y = TABLEAU_Y
      for (let i = 0; i < pile.length; i++) {
        const card = pile[i]!
        const isTop = i === pile.length - 1
        const gap = card.faceUp ? STACK_GAP_Y : CARD_GAP_Y
        y += i === 0 ? 0 : gap
        const x = TABLEAU_X + c * TABLEAU_GAP + CARD_W / 2
        const isSel =
          this.selection?.kind === 'tableau' &&
          this.selection.col === c &&
          this.selection.cardIdx <= i
        const sprite = this.makeCardFront(card, isSel && isTop)
        sprite.setPosition(x, y + CARD_H / 2)
        sprite.setSize(CARD_W, CARD_H)
        if (card.faceUp) {
          sprite.setInteractive(
            new Phaser.Geom.Rectangle(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H),
            Phaser.Geom.Rectangle.Contains,
          )
          sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            if (pointer.event.shiftKey) {
              // double-click-ish: try auto to foundation
              this.attemptAutoToFoundation(c, i)
            } else {
              this.handleTableauClick(c, i)
            }
          })
        }
        this.cardSprites.set(`tableau-${c}-${i}`, sprite)
      }
    }
  }

  private makeCardBack(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const g = this.add.graphics()
    g.fillStyle(0x1e3a8a, 1)
    g.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 4)
    g.lineStyle(1, 0xffffff, 0.4)
    g.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 4)
    g.fillStyle(0xfbbf24, 1)
    g.fillCircle(0, 0, 4)
    c.add(g)
    return c
  }

  private makeCardFront(card: Card, selected: boolean): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const g = this.add.graphics()
    g.fillStyle(0xfafafa, 1)
    g.fillRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 4)
    g.lineStyle(0.6, 0x222222, 0.4)
    g.strokeRoundedRect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 4)
    c.add(g)

    const color = isRed(card.suit) ? '#c0392b' : '#1a1a1a'
    const tl = this.add.text(-CARD_W / 2 + 4, -CARD_H / 2 + 3, card.rank, {
      fontFamily: 'Georgia, serif', fontSize: '11px',
      color, fontStyle: 'bold',
    })
    const ts = this.add.text(-CARD_W / 2 + 4, -CARD_H / 2 + 16, card.suit, {
      fontFamily: 'Georgia, serif', fontSize: '11px',
      color,
    })
    const center = this.add.text(0, 4, card.suit, {
      fontFamily: 'Georgia, serif', fontSize: '22px',
      color,
    })
    center.setOrigin(0.5)
    c.add([tl, ts, center])

    if (selected) {
      const ring = this.add.rectangle(0, 0, CARD_W + 4, CARD_H + 4, 0xfbbf24, 0)
      ring.setStrokeStyle(2, 0xfbbf24, 1)
      c.add(ring)
    }
    return c
  }

  // ─────────── Click handlers ───────────────────────────────────────

  private handleStockClick() {
    if (this.gameOver) return
    if (this.state.stock.length === 0) {
      // Recycle waste 你?stock
      this.state.stock = this.state.waste
        .reverse()
        .map((c) => ({ ...c, faceUp: false }))
      this.state.waste = []
    } else {
      // Flip 1 card from stock to waste
      const card = this.state.stock.pop()!
      this.state.waste.push({ ...card, faceUp: true })
    }
    this.selection = null
    sound.place()
    this.drawAll()
  }

  private handleWasteClick() {
    if (this.gameOver) return
    if (this.selection?.kind === 'waste') {
      this.selection = null
    } else {
      this.selection = { kind: 'waste' }
    }
    sound.click()
    this.drawAll()
  }

  private handleFoundationClick(idx: number) {
    if (this.gameOver || !this.selection) return
    if (this.selection.kind === 'tableau') {
      this.moveTableauToFoundation(this.selection.col, this.selection.cardIdx, idx)
    } else if (this.selection.kind === 'waste') {
      this.moveWasteToFoundation(idx)
    }
  }

  private handleTableauClick(col: number, cardIdx: number) {
    if (this.gameOver) return
    const pile = this.state.tableau[col]!
    if (cardIdx !== pile.length - 1) {
      // Clicked a non-top card: select from that card onward
      this.selection = { kind: 'tableau', col, cardIdx }
      sound.click()
      this.drawAll()
      return
    }
    if (this.selection?.kind === 'tableau' && this.selection.col === col) {
      this.selection = null
      this.drawAll()
      return
    }
    if (this.selection) {
      this.moveToTableau(this.selection, col)
      return
    }
    this.selection = { kind: 'tableau', col, cardIdx }
    sound.click()
    this.drawAll()
  }

  private attemptAutoToFoundation(col: number, cardIdx: number) {
    const pile = this.state.tableau[col]!
    if (cardIdx !== pile.length - 1) return
    const card = pile[cardIdx]!
    for (let i = 0; i < 4; i++) {
      if (canStackFoundation(card, this.state.foundations[i]!)) {
        this.moveTableauToFoundation(col, cardIdx, i)
        return
      }
    }
  }

  private moveWasteToFoundation(foundIdx: number) {
    if (this.state.waste.length === 0) return
    const card = this.state.waste[this.state.waste.length - 1]!
    if (!canStackFoundation(card, this.state.foundations[foundIdx]!)) {
      sound.error()
      return
    }
    this.state.foundations[foundIdx]!.push(card)
    this.state.waste.pop()
    this.selection = null
    sound.place()
    this.checkWin()
    this.drawAll()
  }

  private moveTableauToFoundation(col: number, cardIdx: number, foundIdx: number) {
    const pile = this.state.tableau[col]!
    if (cardIdx !== pile.length - 1) return
    const card = pile[cardIdx]!
    if (!canStackFoundation(card, this.state.foundations[foundIdx]!)) {
      sound.error()
      return
    }
    this.state.foundations[foundIdx]!.push(card)
    pile.pop()
    this.flipTopIfNeeded(col)
    this.selection = null
    sound.place()
    this.checkWin()
    this.drawAll()
  }

  private moveToTableau(from: Selection, targetCol: number) {
    if (!from) return
    let cards: Card[] = []
    if (from.kind === 'waste') {
      if (this.state.waste.length === 0) return
      cards = [this.state.waste[this.state.waste.length - 1]!]
    } else {
      const pile = this.state.tableau[from.col]!
      if (from.cardIdx >= pile.length) return
      cards = pile.slice(from.cardIdx)
    }
    const top = cards[0]!
    const target = this.state.tableau[targetCol]!
    const targetTop = target.length > 0 ? target[target.length - 1]! : null
    if (target.length === 0) {
      if (top.rank !== 'K') {
        sound.error()
        return
      }
    } else {
      if (!canStackTableau(top, targetTop)) {
        sound.error()
        return
      }
    }
    if (from.kind === 'waste') {
      this.state.waste.pop()
    } else {
      this.state.tableau[from.col]!.splice(from.cardIdx, cards.length)
      this.flipTopIfNeeded(from.col)
    }
    target.push(...cards)
    this.selection = null
    sound.place()
    this.checkWin()
    this.drawAll()
  }

  private flipTopIfNeeded(col: number) {
    const pile = this.state.tableau[col]!
    if (pile.length > 0) {
      const top = pile[pile.length - 1]!
      if (!top.faceUp) {
        top.faceUp = true
        sound.place()
      }
    }
  }

  private checkWin() {
    if (isWin(this.state)) {
      this.gameOver = true
      this.showWin()
    }
  }

  private showWin() {
    showEditorialEndOverlay(this, {
      title: '你赢了！',
      body: '',
      caption: '克朗代克',
      cta: '点击再来一局',
    })
  }
}

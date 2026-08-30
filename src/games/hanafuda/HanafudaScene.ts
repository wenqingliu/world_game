import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { type Card, type HanafudaState, MONTH_NAMES, newState, startTurnDraw, scoreOf } from './types'
import { aiPickFieldCard, aiPickHandCard } from './ai'
import { sound } from '../../audio/soundManager'
import {
  drawEditorialTopBar,
  showEditorialEndOverlay,
  EditorialChrome
} from '../shared/editorial'

const _W = 640

const FIELD_Y = 240
const P0_HAND_Y = 600
const P1_HAND_Y = 100
const P0_CAPTURE_Y = 670
const P1_CAPTURE_Y = 60
const DECK_X = 540
const DECK_Y = 360

const CARD_W = 56
const CARD_H = 84

const _P0_COLOR = 0x3a8fd6
const _P1_COLOR = 0xe85a4f

const MONTH_COLORS: Record<number, number> = {
  1: 0x2a6041, 2: 0xd96fa1, 3: 0xe89bb5, 4: 0x8b5cf6,
  5: 0x5b9bd5, 6: 0xc84b6f, 7: 0xb89b5a, 8: 0xc4a05a,
  9: 0x9b6dc4, 10: 0xc84b31, 11: 0x4a7b3a, 12: 0xb88b5a,
}

interface CardSprite {
  card: Card
  bg: Phaser.GameObjects.Rectangle
  label: Phaser.GameObjects.Text
  badge: Phaser.GameObjects.Text
}

export default class HanafudaScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private state!: HanafudaState
  private _chrome: EditorialChrome | null = null
  private drawnCard: Card | null = null
  private drawnSprite: CardSprite | null = null
  private phaseText!: Phaser.GameObjects.Text
  private scoreText!: Phaser.GameObjects.Text
  private fieldSprites: CardSprite[] = []
  private p0Hand: CardSprite[] = []
  private p1Hand: CardSprite[] = []
  private p0Cap: CardSprite[] = []
  private p1Cap: CardSprite[] = []
  private aiTimer = 0
  private aiAction: 'idle' | 'play' | 'pick' = 'idle'

  constructor() {
    super('hanafuda')
  }

  setMode(_mode: GameMode) { /* forced PvAI */ }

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
    this.state = newState()
    this.drawTopBar()
    this.drawStatic()
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.handleClick(p))
    this.refresh()
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '花札',
      subtitle: '12 月花牌，配对捕获，役分比拼',
      tag: this.mode,

    })
    this.phaseText = this.add.text(-1000, -1000, '').setVisible(false)
    this.scoreText = this.add.text(-1000, -1000, '').setVisible(false)
}

  private drawStatic() {
    // Deck placeholder
    const deckBg = this.add.rectangle(DECK_X, DECK_Y, CARD_W, CARD_H, 0x4a2a0a, 1)
    deckBg.setStrokeStyle(2, 0x0f172a, 1)
    this.add.text(DECK_X, DECK_Y, `牌堆\n${this.state.deck.length}`, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '11px', color: '#fafafa', align: 'center',
    }).setOrigin(0.5)
  }

  private makeCardSprite(card: Card, x: number, y: number, faceDown: boolean = false): CardSprite {
    const bg = this.add.rectangle(x, y, CARD_W, CARD_H, 0xfafafa, 1)
    bg.setStrokeStyle(1, 0x0f172a, 0.8)
    const label = this.add.text(x, y, faceDown ? '你' : MONTH_NAMES[card.month], {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '18px', color: '#1a1410', fontStyle: 'bold',
    })
    label.setOrigin(0.5)
    const badge = this.add.text(x, y - 26, faceDown ? '?' : `${card.month}月`, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '9px', color: '#8a7a6a',
    })
    badge.setOrigin(0.5)
    if (!faceDown) {
      const colorBar = this.add.rectangle(x, y + 30, CARD_W - 8, 6, MONTH_COLORS[card.month] ? 0x64748b : 0x64748b, 1)
      return { card, bg, label, badge: badge as any, ...({ extras: [colorBar] } as any) }
    }
    return { card, bg, label, badge }
  }

  private destroySprites(arr: CardSprite[]) {
    for (const s of arr) {
      s.bg.destroy()
      s.label.destroy()
      s.badge.destroy()
    }
    arr.length = 0
  }

  private refresh() {
    // field
    this.destroySprites(this.fieldSprites)
    let fx = 30
    for (const c of this.state.field) {
      const s = this.makeCardSprite(c, fx + CARD_W / 2, FIELD_Y)
      this.fieldSprites.push(s)
      fx += CARD_W + 6
    }
    // p0 hand
    this.destroySprites(this.p0Hand)
    let hx = 30
    for (const c of this.state.p0) {
      const s = this.makeCardSprite(c, hx + CARD_W / 2, P0_HAND_Y)
      s.bg.setInteractive({ useHandCursor: true })
      s.bg.on('pointerdown', () => this.playFromHand(0, c))
      this.p0Hand.push(s)
      hx += CARD_W + 4
    }
    // p1 hand (face down)
    this.destroySprites(this.p1Hand)
    hx = 30
    for (const _ of this.state.p1) {
      const s = this.makeCardSprite({} as Card, hx + CARD_W / 2, P1_HAND_Y, true)
      this.p1Hand.push(s)
      hx += CARD_W + 4
    }
    // captures
    this.destroySprites(this.p0Cap)
    let cx = 30
    for (const c of this.state.p0) {
      void c
    }
    const p0Cap = this.computeCaptures(0)
    for (const c of p0Cap) {
      const s = this.makeCardSprite(c, cx + CARD_W / 2, P0_CAPTURE_Y)
      s.bg.setScale(0.5, 0.5)
      this.p0Cap.push(s)
      cx += 24
    }
    this.destroySprites(this.p1Cap)
    cx = 30
    const p1Cap = this.computeCaptures(1)
    for (const c of p1Cap) {
      const s = this.makeCardSprite(c, cx + CARD_W / 2, P1_CAPTURE_Y)
      s.bg.setScale(0.5, 0.5)
      this.p1Cap.push(s)
      cx += 24
    }
    // drawn
    if (this.drawnSprite) {
      this.drawnSprite.bg.destroy()
      this.drawnSprite.label.destroy()
      this.drawnSprite.badge.destroy()
      this.drawnSprite = null
    }
    if (this.drawnCard) {
      this.drawnSprite = this.makeCardSprite(this.drawnCard, DECK_X - 70, DECK_Y)
    }
    this.scoreText.setText(`你$) {scoreOf(this.state.p0)} · AI ${scoreOf(this.state.p1)}`)
    if (this.state.finished) this.endGame()
  }

  // simpler: we keep captures as filter p0/p1 lists; here we just track visually
  private _captureLog: { owner: 0 | 1; card: Card }[] = []
  private computeCaptures(p: 0 | 1): Card[] {
    return this._captureLog.filter((x) => x.owner === p).map((x) => x.card)
  }

  private handleClick(_pointer: Phaser.Input.Pointer) {
    if (this.state.finished) return
    if (this.state.turn !== 0) return
    if (this.state.phase === 'match' && this.drawnCard) {
      const matches = this.state.field.filter((c) => c.month === this.drawnCard!.month)
      if (matches.length === 0) {
        // place drawn card on field; turn passes
        this.completeTurnWithPlacement()
      } else {
        // For simplicity: auto-capture if exactly 1, or auto-pick highest for AI; but for player require a click
        // We let the click handler on the field card sprites handle it.
      }
    }
  }

  private playFromHand(p: 0 | 1, c: Card) {
    if (this.state.turn !== p) return
    if (this.state.phase !== 'draw') return
    // remove from hand
    if (p === 0) this.state.p0 = this.state.p0.filter((x) => x.id !== c.id)
    else this.state.p1 = this.state.p1.filter((x) => x.id !== c.id)
    sound.click()
    const matches = this.state.field.filter((f) => f.month === c.month)
    if (matches.length === 0) {
      // place on field
      this.state.field.push(c)
      this.afterPlay(p)
    } else if (matches.length === 1) {
      this.capturePair(p, c, matches[0]!)
      this.afterPlay(p)
    } else {
      // wait for pick 你store this card as "pending" and render field clickable
      this.drawnCard = c
      this.state.phase = 'match'
      this.phaseText.setText('从场上选一张配你')
      this.refresh()
      // enable field card click handlers for the matching cards
      for (const s of this.fieldSprites) {
        if (s.card.month === c.month) {
          s.bg.setInteractive({ useHandCursor: true })
          s.bg.on('pointerdown', () => this.completeHandMatch(p, c, s.card))
        }
      }
    }
  }

  private completeHandMatch(p: 0 | 1, handCard: Card, fieldCard: Card) {
    this.capturePair(p, handCard, fieldCard)
    this.drawnCard = null
    this.afterPlay(p)
  }

  private completeTurnWithPlacement() {
    if (this.drawnCard) {
      this.state.field.push(this.drawnCard)
      this.drawnCard = null
    }
    this.endTurn()
  }

  private capturePair(p: 0 | 1, a: Card, b: Card) {
    this._captureLog.push({ owner: p, card: a }, { owner: p, card: b })
    this.state.field = this.state.field.filter((c) => c.id !== a.id && c.id !== b.id)
    if (a.kind === 'bright' || b.kind === 'bright') sound.win()
    else sound.place()
  }

  private afterPlay(p: 0 | 1) {
    // Then draw from deck
    if (this.state.deck.length === 0) {
      // end of game
      this.state.finished = true
      this.refresh()
      return
    }
    const { drawn, matches } = startTurnDraw(this.state)
    this.drawnCard = drawn
    this.phaseText.setText('出牌完成 · 选场上配你')
    this.state.phase = 'match'
    this.refresh()
    if (matches.length === 0) {
      // auto place
      setTimeout(() => {
        if (this.drawnCard) {
          this.state.field.push(this.drawnCard)
          this.drawnCard = null
          sound.place()
          this.endTurn()
        }
      }, 400)
    } else if (matches.length === 1) {
      setTimeout(() => {
        this.capturePair(p, drawn, matches[0]!)
        this.drawnCard = null
        this.endTurn()
      }, 400)
    } else {
      // wait for player (p===0) or AI to pick
      if (p === 1) {
        this.aiAction = 'pick'
        this.aiTimer = 0
      } else {
        // attach click handlers on field cards
        for (const s of this.fieldSprites) {
          if (s.card.month === drawn.month) {
            s.bg.setInteractive({ useHandCursor: true })
            s.bg.on('pointerdown', () => {
              this.capturePair(0, drawn, s.card)
              this.drawnCard = null
              this.endTurn()
            })
          }
        }
      }
    }
  }

  private endTurn() {
    this.state.turn = this.state.turn === 0 ? 1 : 0
    this.state.phase = 'draw'
    this.phaseText.setText(this.state.turn === 0 ? '你的回合' : 'AI 回合')
    if (this.state.turn === 1) {
      this.aiAction = 'play'
      this.aiTimer = 0
    }
    this.refresh()
  }

  private endGame() {
    const cap0 = this.computeCaptures(0)
    const cap1 = this.computeCaptures(1)
    const final0 = scoreOf(cap0.length ? cap0 : this.state.p0)
    const final1 = scoreOf(cap1.length ? cap1 : this.state.p1)
    const winner = final0 > final1 ? '你' : final0 < final1 ? 'AI' : '平局'
    sound.win()
    showEditorialEndOverlay(this, {
      title: `${winner} 胜`,
      body: `${final0} : $) {final1}`,
      caption: '花札 · 役分',
    })
  }

  update(_time: number, delta: number) {
    if (this.state.finished) return
    if (this.state.turn !== 1) return
    this.aiTimer += delta
    if (this.aiTimer < 700) return
    this.aiTimer = 0
    if (this.aiAction === 'play' && this.state.phase === 'draw') {
      // build month matches map
      const monthMatches: Record<number, Card[]> = {}
      for (const c of this.state.field) {
        if (!monthMatches[c.month]) monthMatches[c.month] = []
        monthMatches[c.month]!.push(c)
      }
      const card = aiPickHandCard(this.state, monthMatches)
      this.playFromHand(1, card)
    } else if (this.aiAction === 'pick' && this.state.phase === 'match' && this.drawnCard) {
      const matches = this.state.field.filter((c) => c.month === this.drawnCard!.month)
      const pick = aiPickFieldCard(matches)
      this.capturePair(1, this.drawnCard, pick)
      this.drawnCard = null
      this.endTurn()
    }
  }
}

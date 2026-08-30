import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import {
  type Card,
  type PokerState,
  newState,
  call,
  check,
  fold,
  bet,
  dealFlop,
  dealTurn,
  dealRiver,
  showdown,
  SUIT_SYMBOL,
  SUIT_COLOR,
} from './types'
import { aiPreflopAction, aiPostflopAction } from './ai'
import { sound } from '../../audio/soundManager'
import {
  drawEditorialTopBar,
  EditorialChrome
} from '../shared/editorial'

const W = 640
const H = 720

const P0_HOLE_Y = 580
const P1_HOLE_Y = 200
const COMMUNITY_Y = 390
const BTN_Y = 660

const CARD_W = 60
const CARD_H = 84
const _P0_COLOR = 0x3a8fd6
const _P1_COLOR = 0xe85a4f

interface CardSprite {
  card: Card | null
  bg: Phaser.GameObjects.Rectangle
  text: Phaser.GameObjects.Text
  suit: Phaser.GameObjects.Text
}

export default class PokerScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private state!: PokerState
  private _chrome: EditorialChrome | null = null
  private potText!: Phaser.GameObjects.Text
  private p0ChipsText!: Phaser.GameObjects.Text
  private p1ChipsText!: Phaser.GameObjects.Text
  private p0Hole: CardSprite[] = []
  private p1Hole: CardSprite[] = []
  private community: CardSprite[] = []
  private aiTimer = 0
  private action: 'idle' | 'ai' = 'idle'
  private buttons: Phaser.GameObjects.Container[] = []
  private phaseText!: Phaser.GameObjects.Text

  constructor() {
    super('poker')
  }

  setMode(_mode: GameMode) { /* PvAI only */ }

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
    this.scheduleAI()
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '德州扑克',
      subtitle: '2 张手牌 + 5 张公共牌，押注比牌',
      tag: this.mode,

    })
    this.potText = this.add.text(-1000, -1000, '').setVisible(false)
    this.phaseText = this.add.text(-1000, -1000, '').setVisible(false)
}

  private drawStatic() {
    // felt
    const g = this.add.graphics()
    g.fillStyle(0x0a3a1a, 1)
    g.fillRect(20, 130, W - 40, H - 150)
    g.lineStyle(2, 0x4a2a0a, 1)
    g.strokeRect(20, 130, W - 40, H - 150)
    // labels
    this.p1ChipsText = this.add.text(W - 30, 140, 'AI 1000', { fontFamily: 'system-ui', fontSize: '11px', color: '#fafafa' })
    this.p1ChipsText.setOrigin(1, 0.5)
    this.p0ChipsText = this.add.text(W - 30, H - 30, '你?1000', { fontFamily: 'system-ui', fontSize: '11px', color: '#fafafa' })
    this.p0ChipsText.setOrigin(1, 0.5)
  }

  private makeCardSprite(x: number, y: number, faceUp: boolean, card: Card | null = null): CardSprite {
    const bg = this.add.rectangle(x, y, CARD_W, CARD_H, faceUp ? 0xfafafa : 0x1a1a1a, 1)
    bg.setStrokeStyle(1, 0x0f172a, 0.8)
    const text = this.add.text(x, y, faceUp && card ? card.rank : '?', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '22px',
      color: faceUp && card ? SUIT_COLOR[card.suit] : '#fafafa', fontStyle: 'bold',
    })
    text.setOrigin(0.5)
    const suit = this.add.text(x, y + 24, faceUp && card ? SUIT_SYMBOL[card.suit] : '?', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '14px',
      color: faceUp && card ? SUIT_COLOR[card.suit] : '#fafafa',
    })
    suit.setOrigin(0.5)
    return { card, bg, text, suit }
  }

  private destroyAll() {
    for (const arr of [this.p0Hole, this.p1Hole, this.community]) {
      for (const s of arr) {
        s.bg.destroy(); s.text.destroy(); s.suit.destroy()
      }
      arr.length = 0
    }
  }

  private refresh() {
    this.destroyAll()
    // p0 hole
    const startX0 = W / 2 - (CARD_W * this.state.p0.length + 8 * (this.state.p0.length - 1)) / 2
    for (let i = 0; i < this.state.p0.length; i++) {
      const x = startX0 + i * (CARD_W + 8)
      this.p0Hole.push(this.makeCardSprite(x, P0_HOLE_Y, true, this.state.p0[i]!))
    }
    // p1 hole
    const startX1 = W / 2 - (CARD_W * this.state.p1.length + 8 * (this.state.p1.length - 1)) / 2
    for (let i = 0; i < this.state.p1.length; i++) {
      const x = startX1 + i * (CARD_W + 8)
      this.p1Hole.push(this.makeCardSprite(x, P1_HOLE_Y, true, this.state.p1[i]!))
    }
    // community
    const startXc = W / 2 - (CARD_W * this.state.community.length + 8 * (this.state.community.length - 1)) / 2
    for (let i = 0; i < this.state.community.length; i++) {
      const x = startXc + i * (CARD_W + 8)
      this.community.push(this.makeCardSprite(x, COMMUNITY_Y, true, this.state.community[i]!))
    }
    this.potText.setText(`底池 ${this.state.pot}`)
    this.p0ChipsText.setText(`你?${this.state.p0Chips}`)
    this.p1ChipsText.setText(`AI ${this.state.p1Chips}`)
    this.phaseText.setText(this.phaseLabel())
    this.drawButtons()
  }

  private phaseLabel(): string {
    if (this.state.finished) return '结算'
    switch (this.state.street) {
      case 'preflop': return '翻前'
      case 'flop': return '翻牌 (3)'
      case 'turn': return '转牌 (4)'
      case 'river': return '河牌 (5)'
      default: return '比牌'
    }
  }

  private drawButtons() {
    for (const b of this.buttons) b.destroy()
    this.buttons = []
    if (this.state.finished) return
    if (this.state.toCall > 0) return // wait for call/fold/bet

    const labels = ['弃牌', '看牌', '跟注 50', '加注 100']
    const handlers = [
      () => this.playerFold(),
      () => this.playerCheck(),
      () => this.playerBet(50),
      () => this.playerBet(100),
    ]
    const startX = 30
    const w = 130
    const gap = 10
    for (let i = 0; i < 4; i++) {
      const x = startX + i * (w + gap) + w / 2
      const y = BTN_Y
      const c = this.add.container(x, y)
      const r = this.add.rectangle(0, 0, w, 40, 0xfafafa, 1)
      r.setStrokeStyle(1, 0x0f172a, 1)
      r.setInteractive({ useHandCursor: true })
      const t = this.add.text(0, 0, labels[i]!, {
        fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '13px', color: '#1a1410', fontStyle: 'bold',
      })
      t.setOrigin(0.5)
      c.add([r, t])
      r.on('pointerdown', handlers[i]!)
      this.buttons.push(c)
    }
  }

  private scheduleAI() {
    if (this.state.finished) return
    this.action = 'ai'
    this.aiTimer = 0
  }

  private handleClick(_p: Phaser.Input.Pointer) {
    // tap on the table to advance
  }

  private playerFold() {
    fold(this.state, 0)
    sound.error()
    this.endHand()
  }
  private playerCheck() {
    check(this.state, 0)
    sound.click()
    this.advanceAfterPlayer()
  }
  private playerBet(amt: number) {
    bet(this.state, 0, amt)
    sound.click()
    this.advanceAfterPlayer()
  }

  private advanceAfterPlayer() {
    this.refresh()
    if (this.state.finished) {
      this.endHand()
      return
    }
    // advance street if both ready (toCall === 0)
    this.scheduleAI()
  }

  private endHand() {
    this.refresh()
    setTimeout(() => {
      if (!this.state.finished) return
      // payout
      if (this.state.folded !== null) {
        if (this.state.folded === 0) this.state.p1Chips += this.state.pot
        else this.state.p0Chips += this.state.pot
        this.state.pot = 0
      } else {
        const r = showdown(this.state)
        if (r === 'split') {
          this.state.p0Chips += this.state.pot / 2
          this.state.p1Chips += this.state.pot / 2
        } else {
          const winner = r as 0 | 1
          if (winner === 0) this.state.p0Chips += this.state.pot
          else this.state.p1Chips += this.state.pot
        }
        this.state.pot = 0
      }
      sound.win()
      this.showResult()
    }, 500)
  }

  private showResult() {
    const w = this.scale.width
    const h = this.scale.height
    const overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.55)
    overlay.setDepth(200)
    overlay.setInteractive()
    const panel = this.add.rectangle(w / 2, h / 2, 360, 200, 0xfafafa, 1)
    panel.setStrokeStyle(2, 0x0f172a, 1)
    panel.setDepth(201)
    const winner = this.state.winner === 0 ? '你' : this.state.winner === 1 ? 'AI' : '平局'
    const title = this.add.text(w / 2, h / 2 - 60, `♠♥♦♣ ${winner} 胜`, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '20px', color: '#1a1410', fontStyle: 'bold',
    })
    title.setOrigin(0.5)
    title.setDepth(202)
    const score = this.add.text(w / 2, h / 2 - 20, `筹码: 你?${this.state.p0Chips} · AI ${this.state.p1Chips}`, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '13px', color: '#1a1410',
    })
    score.setOrigin(0.5)
    score.setDepth(202)
    const hint = this.add.text(w / 2, h / 2 + 30, '点击屏幕继续', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '12px', color: '#8a7a6a',
    })
    hint.setOrigin(0.5)
    hint.setDepth(202)
    this.input.once('pointerdown', () => {
      if (this.state.p0Chips < 25 || this.state.p1Chips < 25) {
        this.scene.restart()
      } else {
        // new hand
        this.destroyAll()
        for (const b of this.buttons) b.destroy()
        this.buttons = []
        overlay.destroy()
        panel.destroy()
        title.destroy()
        score.destroy()
        hint.destroy()
        this.state = newState()
        this.state.p0Chips = this.state.p0Chips // preserve
        this.state.p1Chips = this.state.p1Chips
        this.refresh()
        this.scheduleAI()
      }
    })
  }

  update(_t: number, delta: number) {
    if (this.state.finished) return
    if (this.action === 'ai') {
      this.aiTimer += delta
      if (this.aiTimer > 800) {
        this.aiTimer = 0
        this.action = 'idle'
        const action = this.state.street === 'preflop' ? aiPreflopAction(this.state) : aiPostflopAction(this.state)
        if (action === 'fold') fold(this.state, 1)
        else if (action === 'call') call(this.state, 1)
        else bet(this.state, 1, 75)
        sound.click()
        this.refresh()
        if (this.state.finished) {
          this.endHand()
          return
        }
        // advance street after AI acts
        this.advanceStreet()
        this.drawButtons()
      }
    }
  }

  private advanceStreet() {
    if (this.state.street === 'preflop') dealFlop(this.state)
    else if (this.state.street === 'flop') dealTurn(this.state)
    else if (this.state.street === 'turn') dealRiver(this.state)
    else if (this.state.street === 'river') {
      // showdown
      const r = showdown(this.state)
      this.state.finished = true
      this.state.winner = r
      this.endHand()
      return
    }
    this.refresh()
  }
}

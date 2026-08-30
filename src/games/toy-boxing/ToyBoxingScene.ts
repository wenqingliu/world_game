import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const RING_X = 70
const RING_Y = 180
const RING_W = 500
const RING_H = 460
const FIGHTER_R = 30

export default class ToyBoxingScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private pHP = 100
  private aiHP = 100
  private gameOver = false
  private pAttacking = false
  private lastPAction = 0
  private pX = RING_X + 100
  private aiX = RING_X + RING_W - 100
  private pY = RING_Y + RING_H - 100
  private aiY = RING_Y + RING_H - 100
  private playerSprite: Phaser.GameObjects.Container | null = null
  private aiSprite: Phaser.GameObjects.Container | null = null
  private pHpBar: Phaser.GameObjects.Rectangle | null = null
  private aiHpBar: Phaser.GameObjects.Rectangle | null = null
  private pHpLabel: Phaser.GameObjects.Text | null = null
  private aiHpLabel: Phaser.GameObjects.Text | null = null
  private aiAction: 'idle' | 'punch' | 'guard' = 'idle'
  private aiActionTime = 0

  private _chrome: EditorialChrome | null = null

  constructor() {
    super('toy-boxing')
  }

  setMode(_mode: GameMode) {
    /* toy boxing is single device PvAI */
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
    this.drawRing()
    this.drawFighters()
    this.drawHPBars()
    this.drawTopBar()
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.gameOver) return
      if (pointer.x < 320) this.punch('p')
      else this.guard('p')
    })
  }

  private drawRing() {
    const g = this.add.graphics()
    g.fillStyle(0x1a1a1a, 1)
    g.fillRect(RING_X - 8, RING_Y - 8, RING_W + 16, RING_H + 16)
    g.fillStyle(0x6b3a1b, 1)
    g.fillRect(RING_X, RING_Y, RING_W, RING_H)
    g.fillStyle(0xe85a4f, 0.3)
    g.fillRect(RING_X, RING_Y, RING_W, RING_H)
    // Center line
    g.lineStyle(2, 0xfafafa, 0.5)
    g.lineBetween(RING_X + RING_W / 2, RING_Y, RING_X + RING_W / 2, RING_Y + RING_H)
    // Ropes
    g.lineStyle(2, 0xfafafa, 0.6)
    g.lineBetween(RING_X, RING_Y + 20, RING_X + RING_W, RING_Y + 20)
    g.lineBetween(RING_X, RING_Y + RING_H - 20, RING_X + RING_W, RING_Y + RING_H - 20)
  }

  private drawFighters() {
    this.playerSprite = this.makeFighter(0x3a8fd6, '你')
    this.playerSprite.setPosition(this.pX, this.pY)
    this.aiSprite = this.makeFighter(0xe85a4f, 'AI')
    this.aiSprite.setPosition(this.aiX, this.aiY)
  }

  private makeFighter(color: number, label: string): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const body = this.add.ellipse(0, 0, FIGHTER_R * 1.4, FIGHTER_R * 1.8, color, 1)
    body.setStrokeStyle(2, 0x1a1a1a, 1)
    c.add(body)
    const head = this.add.circle(0, -FIGHTER_R, FIGHTER_R * 0.7, 0xf5e6c8, 1)
    head.setStrokeStyle(1, 0x1a1a1a, 0.8)
    c.add(head)
    const gloveL = this.add.circle(-FIGHTER_R * 0.7, 0, 8, 0xe85a4f, 1)
    gloveL.setStrokeStyle(1, 0x1a1a1a, 0.8)
    c.add(gloveL)
    const gloveR = this.add.circle(FIGHTER_R * 0.7, 0, 8, 0xe85a4f, 1)
    gloveR.setStrokeStyle(1, 0x1a1a1a, 0.8)
    c.add(gloveR)
    const labelText = this.add.text(0, FIGHTER_R + 8, label, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '10px', color: '#fafafa',
    })
    labelText.setOrigin(0.5)
    c.add(labelText)
    c.setDepth(20)
    return c
  }

  private drawHPBars() {
    const y = 130
    this.add.rectangle(80, y, 200, 12, 0x1a1a1a, 1)
    this.pHpBar = this.add.rectangle(80, y, 200, 10, 0x3a8fd6, 1)
    this.pHpBar.setOrigin(0, 0.5)
    this.pHpLabel = this.add.text(180, y, '你?100/100', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '11px', color: '#1a1410',
    })
    this.pHpLabel.setOrigin(0.5)

    this.add.rectangle(560, y, 200, 12, 0x1a1a1a, 1)
    this.aiHpBar = this.add.rectangle(560, y, 200, 10, 0xe85a4f, 1)
    this.aiHpBar.setOrigin(0, 0.5)
    this.aiHpLabel = this.add.text(560, y, 'AI 100/100', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '11px', color: '#1a1410',
    })
    this.aiHpLabel.setOrigin(0.5)
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '玩具拳击',
      subtitle: '1v1 点击对战，K.O. 决胜',
      tag: this.mode,
    })
  }

  private punch(who: 'p' | 'ai') {
    if (this.gameOver) return
    if (who === 'p') {
      if (this.pAttacking) return
      this.pAttacking = true
      this.lastPAction = 0
      // Animate punch: shift forward
      this.tweens.add({
        targets: this.playerSprite,
        x: this.pX + 40,
        duration: 150,
        yoyo: true,
      })
      // Damage AI
      if (this.aiAction !== 'guard') {
        this.aiHP = Math.max(0, this.aiHP - 12)
        sound.place()
      } else {
        this.aiHP = Math.max(0, this.aiHP - 3)
        sound.error()
      }
      this.checkWin()
      this.updateHP()
    }
  }

  private guard(who: 'p' | 'ai') {
    if (this.gameOver) return
    // Guard animation: small flash
    if (who === 'p') {
      if (this.playerSprite) {
        this.tweens.add({
          targets: this.playerSprite,
          scale: 0.9,
          duration: 200,
          yoyo: true,
        })
      }
    }
  }

  private checkWin() {
    if (this.pHP <= 0) this.endGame(false)
    else if (this.aiHP <= 0) this.endGame(true)
  }

  private updateHP() {
    this.pHpBar!.setSize((this.pHP / 100) * 200, 10)
    this.aiHpBar!.setSize((this.aiHP / 100) * 200, 10)
    this.pHpLabel!.setText(`你?${this.pHP}/100`)
    this.aiHpLabel!.setText(`AI ${this.aiHP}/100`)
  }

  private endGame(_playerWon: boolean) {
    showEditorialEndOverlay(this, {
      title: '🥊 K.O. 你赢了',
      body: '',
      caption: '玩具拳击',
      cta: '点击再来一局',
    })
  }

  update(_time: number, delta: number) {
    if (this.gameOver) return
    if (this.pAttacking) {
      this.lastPAction += delta
      if (this.lastPAction > 400) this.pAttacking = false
    }
    // AI behavior
    this.aiActionTime += delta
    if (this.aiActionTime > 900 + Math.random() * 500) {
      this.aiActionTime = 0
      const r = Math.random()
      if (r < 0.6) {
        this.punch('ai')
      } else {
        this.aiAction = 'guard'
        this.guard('ai')
        setTimeout(() => {
          this.aiAction = 'idle'
        }, 700)
      }
    }
  }
}

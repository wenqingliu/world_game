import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

interface Target {
  sprite: Phaser.GameObjects.Arc
  vx: number
  vy: number
  r: number
  points: number
  alive: boolean
  spawnTime: number
}

export default class ShootingScene extends BaseScene {
  public mode: GameMode = 'PvP' // single player

  private crosshair: Phaser.GameObjects.Line | null = null
  private crosshairDot: Phaser.GameObjects.Arc | null = null
  private targets: Target[] = []
  private score = 0
  private shots = 0
  private hits = 0
  private timeLeft = 30
  private gameOver = false

  private _chrome: EditorialChrome | null = null
  private scoreText!: Phaser.GameObjects.Text
  private timeText!: Phaser.GameObjects.Text
  private hitText!: Phaser.GameObjects.Text

  constructor() {
    super('shooting')
  }

  setMode(_mode: GameMode) {
    /* shooting is single player */
  }

  protected defaultPlayers(): Player[] {
    return [{ id: 'p', name: '你', color: 0x111111 }]
  }

  protected onCreate() {
    this.drawScene()
    this.drawTopBar()
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.handleMove(p))
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.handleShoot(p))
  }

  private drawScene() {
    const g = this.add.graphics()
    // Field background (with target practice feel)
    g.fillStyle(0x4a2a0a, 1)
    g.fillRect(40, 80, 560, 600)
    // Target rings (decorative, in background)
    for (let r = 200; r >= 30; r -= 30) {
      const colors = [0xe85a4f, 0xfafafa, 0xe85a4f, 0xfafafa, 0xe85a4f]
      g.fillStyle(colors[Math.floor((200 - r) / 30) % 5]!, 1)
      g.fillCircle(320, 380, r)
    }
    g.fillStyle(0x000000, 1)
    g.fillCircle(320, 380, 8)
    // Crosshair (horizontal + vertical lines + center dot)
    this.crosshair = this.add.line(320, 380, 308, 380, 332, 380, 0xffffff, 1)
    this.crosshair.setLineWidth(2)
    this.crosshair.setDepth(50)
    this.crosshairDot = this.add.circle(320, 380, 3, 0xffffff, 1)
    this.crosshairDot.setDepth(51)
  }

  private drawTopBar() {
    this._chrome = drawEditorialTopBar(this, {
      title: '射击',
      subtitle: '30s 限时射击，准确率挑战',
      tag: '',
    })
    this.scoreText = this.add.text(-1000, -1000, '').setVisible(false)
    this.timeText = this.add.text(-1000, -1000, '').setVisible(false)
    this.hitText = this.add.text(-1000, -1000, '').setVisible(false)
  }

  private handleMove(pointer: Phaser.Input.Pointer) {
    if (this.gameOver) return
    const x = pointer.x
    const y = pointer.y
    this.crosshair!.setTo(x - 12, y, x + 12, y)
    this.crosshair!.setTo(x, y - 12, x, y + 12)
    this.crosshairDot!.setPosition(x, y)
  }

  private handleShoot(pointer: Phaser.Input.Pointer) {
    if (this.gameOver) return
    if (pointer.y < 80) return
    this.shots++
    sound.click()
    let hitSomething = false
    for (const t of this.targets) {
      if (!t.alive) continue
      const dx = t.sprite.x - pointer.x
      const dy = t.sprite.y - pointer.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < t.r + 4) {
        t.alive = false
        this.score += t.points
        this.hits++
        hitSomething = true
        sound.win()
        this.tweens.add({
          targets: t.sprite,
          scale: 0,
          alpha: 0,
          duration: 150,
          onComplete: () => t.sprite.destroy(),
        })
        break
      }
    }
    if (!hitSomething) sound.error()
    this.refreshUI()
  }

  private spawnTarget() {
    const r = 12 + Math.random() * 14
    const points = Math.max(1, Math.round(20 - r))
    const x = 60 + Math.random() * 520
    const y = 100 + Math.random() * 540
    const colors = [0xe85a4f, 0xf4cc4a, 0x3a8fd6, 0x5db85d, 0xffffff]
    const color = colors[Math.floor(Math.random() * colors.length)]!
    const sprite = this.add.circle(x, y, r, color, 1)
    sprite.setStrokeStyle(2, 0x1a1a1a, 0.6)
    sprite.setDepth(10)
    const vx = (Math.random() - 0.5) * 1.5
    const vy = (Math.random() - 0.5) * 1.0
    this.targets.push({ sprite, vx, vy, r, points, alive: true, spawnTime: 0 })
  }

  private refreshUI() {
    this.scoreText.setText(`得分: ${this.score}`)
    this.timeText.setText(`时间: ${Math.max(0, Math.ceil(this.timeLeft))}s`)
    const acc = this.shots > 0 ? Math.round((this.hits / this.shots) * 100) : 0
    this.hitText.setText(`准确你?${acc}%`)
  }

  update(_time: number, delta: number) {
    if (this.gameOver) return
    this.timeLeft -= delta / 1000
    if (this.timeLeft <= 0) {
      this.timeLeft = 0
      this.endGame()
      return
    }
    // Spawn targets
    if (this.targets.filter((t) => t.alive).length < 5 && Math.random() < 0.04) {
      this.spawnTarget()
    }
    // Move targets
    for (const t of this.targets) {
      if (!t.alive) continue
      t.sprite.x += t.vx
      t.sprite.y += t.vy
      if (t.sprite.x < 50 || t.sprite.x > 590) t.vx = -t.vx
      if (t.sprite.y < 90 || t.sprite.y > 670) t.vy = -t.vy
    }
    this.refreshUI()
  }

  private endGame() {
    showEditorialEndOverlay(this, {
      title: '本局结束',
      body: '',
      caption: '射击',
      cta: '点击再来一局',
    })
  }
}

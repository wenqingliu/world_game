import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode, Tile } from './types'
import {
  createSet,
  shuffle,
  canPlace,
  isDouble,
  findHighestDouble,
} from './domino'
import { aiMove, type ChainState } from './ai'
import { sound } from '../../audio/soundManager'
import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'

const TILE_W = 32
const TILE_H = 64
const TILE_GAP = 4
const HAND_Y = 620
const OPPONENT_Y = 90
const CHAIN_Y = 360
const BONEYARD_X = 590
const BONEYARD_Y = 360

export default class DominoScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  private playerHand: Tile[] = []
  private aiHand: Tile[] = []
  private boneyard: Tile[] = []
  private chain: Tile[] = []
  private leftEnd = 0
  private rightEnd = 0
  private currentPlayer: 'p' | 'ai' = 'p'
  private selectedTile: Tile | null = null
  private gameOver = false
  private isAIThinking = false

  private chrome: EditorialChrome | null = null
  private playerCountText!: Phaser.GameObjects.Text
  private aiCountText!: Phaser.GameObjects.Text
  private playerHandContainer!: Phaser.GameObjects.Container
  private aiHandContainer!: Phaser.GameObjects.Container
  private chainContainer!: Phaser.GameObjects.Container
  private boneyardContainer!: Phaser.GameObjects.Container
  private hintDots: Phaser.GameObjects.Arc[] = []

  constructor() {
    super('domino')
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

  // ─────────── Game flow ──────────────────────────────────────────────

  private startNewGame() {
    const fullSet = shuffle(createSet())
    this.playerHand = fullSet.splice(0, 7)
    this.aiHand = fullSet.splice(0, 7)
    this.boneyard = fullSet
    this.chain = []
    this.selectedTile = null
    this.gameOver = false
    this.isAIThinking = false

    // First player: highest double, or random
    const highest = findHighestDouble([this.playerHand, this.aiHand])
    if (highest) {
      this.currentPlayer = highest.player === 0 ? 'p' : 'ai'
    } else {
      this.currentPlayer = Math.random() < 0.5 ? 'p' : 'ai'
    }

    // If first player has only one valid tile (the starting double), they'd play it'
    if (this.currentPlayer === 'p') {
      this.tryPlayerStart()
    } else {
      this.tryAIStart()
    }

    this.drawAll()
    this.refreshUI()
  }

  private tryPlayerStart() {
    // Find a tile that can start (any tile 你the ends are 0 if first)
    // For starting, the chain has no ends yet, so any tile works.
    // Actually with 0-0 as the smallest, ends are 0,0 if first tile is 0-x
    // For simplicity, any tile can be the first (open ends = tile's two values)
    // Pick the highest in hand to play first
    if (this.playerHand.length === 0) return
    const highest = [...this.playerHand].sort((a, b) => b.a + b.b - (a.a + a.b))[0]!
    this.playerHand = this.playerHand.filter((t) => t !== highest)
    this.placeTileOnChain(highest, 'right', highest.a, highest.b)
    sound.place()
  }

  private tryAIStart() {
    if (this.aiHand.length === 0) return
    const highest = [...this.aiHand].sort((a, b) => b.a + b.b - (a.a + a.b))[0]!
    this.aiHand = this.aiHand.filter((t) => t !== highest)
    this.placeTileOnChain(highest, 'right', highest.a, highest.b)
    sound.place()
    this.currentPlayer = 'p'
    this.drawAll()
    this.refreshUI()
  }

  // ─────────── Chain logic ───────────────────────────────────────────

  private placeTileOnChain(
    tile: Tile,
    side: 'left' | 'right',
    placedA: number,
    placedB: number) {
    this.chain.push(tile)
    if (this.chain.length === 1) {
      this.leftEnd = placedA
      this.rightEnd = placedB
    } else {
      if (side === 'left') this.leftEnd = placedB
      else this.rightEnd = placedB
    }
  }

  // ─────────── Player input ──────────────────────────────────────────

  private handleTileClick(tile: Tile) {
    if (this.currentPlayer !== 'p' || this.gameOver || this.isAIThinking) return
    this.selectedTile = tile
    this.drawPlayerHand()
    this.showHints()
  }

  private handleEndClick(side: 'left' | 'right') {
    if (this.currentPlayer !== 'p' || !this.selectedTile || this.gameOver) return
    const end = side === 'left' ? this.leftEnd : this.rightEnd
    const match = canPlace(this.selectedTile, end)
    if (!match) {
      sound.error()
      return
    }
    const newA = match === 'match-a' ? this.selectedTile.a : this.selectedTile.b
    const newB = match === 'match-a' ? this.selectedTile.b : this.selectedTile.a
    this.playerHand = this.playerHand.filter((t) => t !== this.selectedTile)
    this.placeTileOnChain(this.selectedTile, side, newA, newB)
    this.selectedTile = null
    this.clearHints()
    sound.place()
    this.drawAll()
    this.refreshUI()
    this.checkWin()

    if (!this.gameOver) {
      this.currentPlayer = 'ai'
      this.refreshUI()
      this.time.delayedCall(700, () => this.runAI())
    }
  }

  private handleDraw() {
    if (this.currentPlayer !== 'p' || this.boneyard.length === 0 || this.isAIThinking) return
    const tile = this.boneyard.shift()!
    this.playerHand.push(tile)
    sound.place()
    this.drawAll()
    this.refreshUI()
  }

  private _handlePass() {
    if (this.currentPlayer !== 'p' || this.isAIThinking) return
    if (this.boneyard.length > 0) {
      // Force draw first
      this.handleDraw()
      return
    }
    this.currentPlayer = 'ai'
    this.refreshUI()
    this.time.delayedCall(500, () => this.runAI())
  }

  private async runAI() {
    this.isAIThinking = true
    this.refreshUI()
    await new Promise<void>((r) => this.time.delayedCall(500 + Math.random() * 400, r))

    const chain: ChainState = {
      tiles: this.chain,
      leftEnd: this.leftEnd,
      rightEnd: this.rightEnd,
    }

    const move = aiMove(this.aiHand, chain)
    if (move) {
      this.aiHand = this.aiHand.filter((t) => t !== move!.tile)
      const placedA = move.orientation === 'match-a' ? move.tile.a : move.tile.b
      const placedB = move.orientation === 'match-a' ? move.tile.b : move.tile.a
      this.placeTileOnChain(move.tile, move.side, placedA, placedB)
      sound.place()
    } else {
      // Draw or pass
      if (this.boneyard.length > 0) {
        this.aiHand.push(this.boneyard.shift()!)
      } else {
        // Pass 你switch back to player
        this.isAIThinking = false
        this.currentPlayer = 'p'
        this.drawAll()
        this.refreshUI()
        if (this.checkWin()) return
        return
      }
    }
    this.isAIThinking = false
    this.drawAll()
    this.refreshUI()
    this.checkWin()

    if (!this.gameOver) {
      this.currentPlayer = 'p'
      this.refreshUI()
    }
  }

  // ─────────── Win check ─────────────────────────────────────────────

  private checkWin(): boolean {
    if (this.playerHand.length === 0) {
      this.endGame(true)
      return true
    }
    if (this.aiHand.length === 0) {
      this.endGame(false)
      return true
    }
    return false
  }

  private endGame(_playerWon: boolean) {
    showEditorialEndOverlay(this, {
      title: '你出完手你',
      body: '',
      caption: '多米诺',
      cta: '点击再来一局',
    })
  }

  // ─────────── Drawing ──────────────────────────────────────────────

  private drawAll() {
    if (!this.chrome) {
      this.initContainers()
      this.drawTopBar()
    }
    this.drawBoneyard()
    this.drawPlayerHand()
    this.drawAIHand()
    this.drawChain()
  }

  private initContainers() {
    this.playerHandContainer = this.add.container(0, 0)
    this.playerHandContainer.setDepth(20)
    this.aiHandContainer = this.add.container(0, 0)
    this.aiHandContainer.setDepth(20)
    this.chainContainer = this.add.container(0, 0)
    this.chainContainer.setDepth(15)
    this.boneyardContainer = this.add.container(0, 0)
    this.boneyardContainer.setDepth(18)
  }

  private drawTopBar() {
    this.chrome = drawEditorialTopBar(this, {
      title: '多米诺',
      subtitle: '拼接同点，先出完者胜',
      tag: this.mode,

    })

  
    this.playerCountText = this.add.text(-1000, -1000, '').setVisible(false)
    this.aiCountText = this.add.text(-1000, -1000, '').setVisible(false)}

  private drawBoneyard() {
    this.boneyardContainer.removeAll(true)
    if (this.boneyard.length === 0) return
    for (let i = 0; i < Math.min(3, this.boneyard.length); i++) {
      const tile = this.makeTileSprite({ a: 0, b: 0, id: 'b' }, false, true)
      tile.setPosition(BONEYARD_X, BONEYARD_Y + i * 0.5)
      this.boneyardContainer.add(tile)
    }
    this.add.text(BONEYARD_X, BONEYARD_Y + 50, `你${this.boneyard.length}`, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '11px',
      color: '#8a7a6a',
    }).setOrigin(0.5)
  }

  private drawPlayerHand() {
    this.playerHandContainer.removeAll(true)
    this.clearHints()
    const N = this.playerHand.length
    if (N === 0) return
    const spacing = TILE_W + TILE_GAP
    const totalW = (N - 1) * spacing
    const startX = CENTER_X - totalW / 2
    for (let i = 0; i < N; i++) {
      const tile = this.playerHand[i]!
      const isSel = this.selectedTile?.id === tile.id
      const sprite = this.makeTileSprite(tile, isSel, false)
      sprite.setPosition(startX + i * spacing, HAND_Y)
      sprite.setSize(TILE_W, TILE_H)
      sprite.setInteractive(
        new Phaser.Geom.Rectangle(-TILE_W / 2, -TILE_H / 2, TILE_W, TILE_H),
        Phaser.Geom.Rectangle.Contains,
      )
      sprite.on('pointerdown', () => this.handleTileClick(tile))
      if (isSel) sprite.setPosition(sprite.x, sprite.y - 8)
      this.playerHandContainer.add(sprite)
    }
  }

  private drawAIHand() {
    this.aiHandContainer.removeAll(true)
    const N = this.aiHand.length
    if (N === 0) return
    const spacing = TILE_W + TILE_GAP
    const totalW = (N - 1) * spacing
    const startX = CENTER_X - totalW / 2
    for (let i = 0; i < N; i++) {
      const sprite = this.makeTileBack()
      sprite.setPosition(startX + i * spacing, OPPONENT_Y)
      this.aiHandContainer.add(sprite)
    }
  }

  private drawChain() {
    this.chainContainer.removeAll(true)
    if (this.chain.length === 0) {
      // Draw empty placeholder
      const g = this.add.text(CENTER_X, CHAIN_Y, '点击牌开你', {
        fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
        fontSize: '13px',
        color: '#8a7a6a',
      })
      g.setOrigin(0.5)
      this.chainContainer.add(g)
      return
    }
    // Layout: first tile at center, each subsequent tile to the right
    // Alternate orientation (vertical/horizontal) for visual variety
    let cursorX = CENTER_X - ((this.chain.length - 1) * (TILE_W + TILE_GAP)) / 2
    for (let i = 0; i < this.chain.length; i++) {
      const tile = this.chain[i]!
      const sprite = this.makeTileSprite(tile, false, false)
      const vertical = i % 2 === 1 && !isDouble(tile)
      if (vertical) {
        sprite.setRotation(Math.PI / 2)
      }
      sprite.setPosition(cursorX, CHAIN_Y)
      // Make ends clickable
      if (i === 0) {
        sprite.setInteractive(
          new Phaser.Geom.Rectangle(-TILE_W / 2 - 8, -TILE_H / 2, TILE_W + 8, TILE_H),
          Phaser.Geom.Rectangle.Contains,
        )
        sprite.on('pointerdown', () => this.handleEndClick('left'))
      }
      if (i === this.chain.length - 1) {
        sprite.setInteractive(
          new Phaser.Geom.Rectangle(-TILE_W / 2, -TILE_H / 2, TILE_W + 8, TILE_H),
          Phaser.Geom.Rectangle.Contains,
        )
        sprite.on('pointerdown', () => this.handleEndClick('right'))
      }
      this.chainContainer.add(sprite)
      cursorX += TILE_W + TILE_GAP
    }
  }

  private showHints() {
    this.clearHints()
    if (!this.selectedTile) return
    const canLeft = canPlace(this.selectedTile, this.leftEnd) !== null
    const canRight = canPlace(this.selectedTile, this.rightEnd) !== null
    if (canLeft) {
      const dot = this.add.circle(
        CENTER_X - ((this.chain.length - 1) * (TILE_W + TILE_GAP)) / 2 - 16,
        CHAIN_Y,
        6,
        0xfbbf24,
        0.8,
      )
      dot.setDepth(30)
      this.hintDots.push(dot)
    }
    if (canRight) {
      const dot = this.add.circle(
        CENTER_X + ((this.chain.length - 1) * (TILE_W + TILE_GAP)) / 2 + 16,
        CHAIN_Y,
        6,
        0xfbbf24,
        0.8,
      )
      dot.setDepth(30)
      this.hintDots.push(dot)
    }
  }

  private clearHints() {
    for (const d of this.hintDots) d.destroy()
    this.hintDots = []
  }

  private makeTileSprite(
    tile: Tile,
    isSelected: boolean,
    isBack: boolean,
  ): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0)
    const g = this.add.graphics()
    if (isBack) {
      g.fillStyle(0x1e3a8a, 1)
      g.fillRoundedRect(-TILE_W / 2, -TILE_H / 2, TILE_W, TILE_H, 4)
      g.lineStyle(1, 0xffffff, 0.4)
      g.strokeRoundedRect(-TILE_W / 2, -TILE_H / 2, TILE_W, TILE_H, 4)
      g.fillStyle(0xfbbf24, 1)
      g.fillCircle(0, 0, 4)
    } else {
      g.fillStyle(0xfafafa, 1)
      g.fillRoundedRect(-TILE_W / 2, -TILE_H / 2, TILE_W, TILE_H, 4)
      g.lineStyle(1, 0x222222, 0.4)
      g.strokeRoundedRect(-TILE_W / 2, -TILE_H / 2, TILE_W, TILE_H, 4)
      // Center divider
      g.lineStyle(0.5, 0x222222, 0.5)
      g.lineBetween(-TILE_W / 2, 0, TILE_W / 2, 0)
      // Pips
      this.drawPips(g, tile.a, 0, -TILE_H / 4)
      this.drawPips(g, tile.b, 0, TILE_H / 4)
    }
    c.add(g)

    if (isSelected) {
      const ring = this.add.rectangle(0, 0, TILE_W + 4, TILE_H + 4, 0xfbbf24, 0)
      ring.setStrokeStyle(2, 0xfbbf24, 1)
      c.add(ring)
    }
    return c
  }

  private makeTileBack(): Phaser.GameObjects.Container {
    return this.makeTileSprite({ a: 0, b: 0, id: 'back' }, false, true)
  }

  private drawPips(
    g: Phaser.GameObjects.Graphics,
    count: number,
    cx: number,
    cy: number) {
    g.fillStyle(0x1a1a1a, 1)
    const r = 1.5
    const positions = PIP_POSITIONS[count]
    if (!positions) return
    for (const [dx, dy] of positions ) {
      g.fillCircle(cx + dx, cy + dy, r)
    }
  }

  private _makeTextButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const w = 44
    const h = 26
    const c = this.add.container(x, y)
    const g = this.add.graphics()
    g.fillStyle(0xfafafa, 1)
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 4)
    g.lineStyle(1, 0xc8a045, 0.8)
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 4)
    c.add(g)
    const t = this.add.text(0, 0, label, {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '11px',
      color: '#1a1410',
    })
    t.setOrigin(0.5)
    c.add(t)
    const hit = this.add.rectangle(0, 0, w, h, 0x000000, 0)
    hit.setInteractive({ useHandCursor: true })
    hit.on('pointerdown', () => onClick())
    c.add(hit)
    return c
  }

  private refreshUI() {
    this.playerCountText.setText(`你· $) {this.playerHand.length} 张`)
    this.aiCountText.setText(`AI · ${this.aiHand.length} 张`)
    if (this.gameOver) return
    if (this.isAIThinking) {
      this.chrome!.setStatus('AI 思考中…')
    } else if (this.currentPlayer === 'p') {
      this.chrome!.setStatus(
        this.selectedTile
          ? `点击屏幕右端放置  ·  当前开放：[${this.leftEnd} | ${this.rightEnd}]`
          : `你的回合 · 开放端 [${this.leftEnd} | $) {this.rightEnd}]`,
      )
    } else {
      this.chrome!.setStatus('AI 回合你')
    }
  }
}

const CENTER_X = 320

// Standard domino pip positions for each value 0-6
const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  0: [],
  1: [[0, 0]],
  2: [
    [-5, -5],
    [5, 5],
  ],
  3: [
    [-5, -5],
    [0, 0],
    [5, 5],
  ],
  4: [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
  ],
  5: [
    [-5, -5],
    [5, -5],
    [0, 0],
    [-5, 5],
    [5, 5],
  ],
  6: [
    [-5, -5],
    [5, -5],
    [-5, 0],
    [5, 0],
    [-5, 5],
    [5, 5],
  ],
}

import Phaser from 'phaser'
import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'
import { BOARD_COLS, BOARD_ROWS } from './types'
import { newMemoryState, pickTile, resolveMismatches, type MemoryState } from './board'
import { sound } from '../../audio/soundManager'
import {
  drawEditorialTopBar,
  showEditorialEndOverlay,
  EditorialChrome
} from '../shared/editorial'

const GRID_X = 60
const GRID_Y = 150
const TILE = 78
const GAP = 8

const _P0_COLOR = 0x3a8fd6
const _P1_COLOR = 0xe85a4f

interface TileView {
  id: number
  bg: Phaser.GameObjects.Rectangle
  front: Phaser.GameObjects.Rectangle
  dot: Phaser.GameObjects.Arc | null
  owner: Phaser.GameObjects.Text | null
  row: number
  col: number
}

export default class MosaicScene extends BaseScene {
  public mode: GameMode = 'PvP'

  private state!: MemoryState
  private _chrome: EditorialChrome | null = null
  private views: TileView[] = []
  private scoreText!: Phaser.GameObjects.Text
  private currentLabel!: Phaser.GameObjects.Text

  constructor() {
    super('mosaic')
  }

  setMode(_mode: GameMode) { /* memory is symmetric, both players on same device */ }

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
    this.state = newMemoryState()
    this.drawBoard()
    drawEditorialTopBar(this, { title: '记忆翻牌', tag: 'PvP' })
    this.drawScoreRow()
    this.refresh()
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.handleClick(p))
  }

  private tileAt(px: number, py: number): number | null {
    for (const v of this.views) {
      const x = GRID_X + v.col * (TILE + GAP)
      const y = GRID_Y + v.row * (TILE + GAP)
      if (px >= x && px <= x + TILE && py >= y && py <= y + TILE) return v.id
    }
    return null
  }

  private handleClick(pointer: Phaser.Input.Pointer) {
    if (this.state.finished) return
    const id = this.tileAt(pointer.x, pointer.y)
    if (id === null) return
    const wasFirst = this.state.firstPick
    const r = pickTile(this.state, id, this.time.now)
    if (wasFirst !== this.state.firstPick) sound.click()
    if (r.matched) sound.win()
    if (r.changedPlayer) sound.error()
    this.refresh()
  }

  private drawBoard() {
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const id = r * BOARD_COLS + c
        const x = GRID_X + c * (TILE + GAP)
        const y = GRID_Y + r * (TILE + GAP)
        const bg = this.add.rectangle(x + TILE / 2, y + TILE / 2, TILE, TILE, 0x1a1a1a, 1)
        bg.setStrokeStyle(1, 0x0f172a, 0.7)
        bg.setInteractive({ useHandCursor: true })
        const front = this.add.rectangle(x + TILE / 2, y + TILE / 2, TILE - 8, TILE - 8, 0xfafafa, 1)
        front.setStrokeStyle(1, 0x64748b, 0.6)
        this.views.push({ id, bg, front, dot: null, owner: null, row: r, col: c })
      }
    }
  }

  private drawScoreRow() {
    const w = this.scale.width
    this.scoreText = this.add.text(w / 2, 86, '0 : 0', {
      fontFamily: 'Fraunces, "Noto Serif SC", serif',
      fontSize: '18px',
      color: '#1a1410',
      fontStyle: 'italic',
    } as any).setOrigin(0.5)
    this.scoreText.setFontStyle('italic')
    this.currentLabel = this.add.text(w / 2, 110, '', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '11px',
      color: '#8a7a6a',
    }).setOrigin(0.5)
  }

  private refresh() {
    let p0 = 0
    let p1 = 0
    for (const v of this.views) {
      const t = this.state.board[v.id]!
      const owner = this.state.ownedBy[v.id]
      if (owner !== undefined) {
        v.front.setFillStyle(t.color, 1)
        v.dot = null
        v.owner = v.owner ? this.add.text(v.bg.x, v.bg.y + TILE / 2 - 6, owner === 0 ? '你' : '你', {
          fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif', fontSize: '11px', color: '#fafafa', fontStyle: 'bold',
        }) : v.owner
        v.owner?.setOrigin(0.5)
        if (owner === 0) p0++
        else p1++
      } else if (t.revealed) {
        v.front.setFillStyle(t.color, 1)
      } else {
        v.front.setFillStyle(0xfafafa, 1)
        if (v.owner) {
          v.owner.destroy()
          v.owner = null
        }
      }
    }
    this.state.scores[0] = p0
    this.state.scores[1] = p1
    this.scoreText.setText(`${p0} : ${p1}`)
    if (this.state.finished) {
      this.endGame()
      return
    }
    const c = this.state.current
    const pName = c === 0 ? '玩家 1' : '玩家 2'
    this.currentLabel.setText(`${pName} 落子`)
  }

  private endGame() {
    const [a, b] = this.state.scores
    const winnerText = a > b ? '玩家 1 你' : a < b ? '玩家 2 你' : '平局'
    if (a !== b) sound.win()
    showEditorialEndOverlay(this, {
      title: winnerText,
      body: `${a} : ${b}`,
      caption: `${a + b} 对配对`,
    })
  }

  update(_time: number, _delta: number) {
    if (this.state.busy) {
      resolveMismatches(this.state, this.time.now)
      if (!this.state.busy) this.refresh()
    }
  }
}

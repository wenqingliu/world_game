import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'

export default class MiniSoccerScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  constructor() {
    super('mini-soccer')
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

  protected onCreate(): void {
    this.add.text(this.scale.width / 2, this.scale.height / 2, '迷你足球 (Mini Soccer) — 敬请期待', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '20px',
      color: '#1a1410',
    }).setOrigin(0.5)
  }
}

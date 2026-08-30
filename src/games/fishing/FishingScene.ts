import { BaseScene } from '../shared/BaseScene'
import type { Player } from '../shared/TurnManager'
import type { GameMode } from './types'

export default class FishingScene extends BaseScene {
  public mode: GameMode = 'PvAI'

  constructor() {
    super('fishing')
  }

  setMode(mode: GameMode) {
    this.mode = mode
  }

  protected defaultPlayers(): Player[] {
    return [
      { id: 'p', name: '你', color: 0x111111 },
      { id: 'ai', name: 'AI', color: 0x444444 },
    ]
  }

  protected onCreate(): void {
    this.add.text(this.scale.width / 2, this.scale.height / 2, '钓鱼 (Fishing) — 敬请期待', {
      fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif',
      fontSize: '20px',
      color: '#1a1410',
    }).setOrigin(0.5)
  }
}

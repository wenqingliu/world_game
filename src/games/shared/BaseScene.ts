import Phaser from 'phaser'
import { TurnManager, type Player } from './TurnManager'

/**
 * 所有具体游戏 Scene 的基类。
 * 负责：
 *   1. 初始化 TurnManager（提供回合制核心）
 *   2. 暴露统一的 onCreate 钩子，子类只关心自己游戏内容
 *
 * 后续可在此扩展：HistoryManager、Settings 注入、玩家切换提示等。
 */
export abstract class BaseScene extends Phaser.Scene {
  protected turnManager!: TurnManager

  create() {
    this.turnManager = new TurnManager(this.defaultPlayers())
    this.onCreate()
  }

  protected abstract onCreate(): void
  protected abstract defaultPlayers(): Player[]
}

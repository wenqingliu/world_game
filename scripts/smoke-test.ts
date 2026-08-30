/**
 * Smoke test: import every Phaser game scene, instantiate it,
 * and verify that the scene extends Phaser.Scene and has a valid key.
 *
 * Run:  npx tsx scripts/smoke-test.ts
 */
import Phaser from 'phaser'
import RenjuScene from '../src/games/renju/RenjuScene'
import OthelloScene from '../src/games/othello/OthelloScene'
import CheckersScene from '../src/games/checkers/CheckersScene'
import BlackjackScene from '../src/games/blackjack/BlackjackScene'
import UnoScene from '../src/games/uno/UnoScene'
import DartsScene from '../src/games/darts/DartsScene'
import PoolScene from '../src/games/pool/PoolScene'
import DominoScene from '../src/games/domino/DominoScene'
import MancalaScene from '../src/games/mancala/MancalaScene'
import ConnectSixScene from '../src/games/connect-six/ConnectSixScene'
import DotsAndBoxesScene from '../src/games/dots-and-boxes/DotsAndBoxesScene'
import SolitaireScene from '../src/games/solitaire/SolitaireScene'
import HeartsScene from '../src/games/hearts/HeartsScene'
import PresidentScene from '../src/games/president/PresidentScene'
import ChessScene from '../src/games/chess/ChessScene'
import GoScene from '../src/games/go/GoScene'
import XiangqiScene from '../src/games/xiangqi/XiangqiScene'
import ShogiScene from '../src/games/shogi/ShogiScene'
import BowlingScene from '../src/games/bowling/BowlingScene'
import AirHockeyScene from '../src/games/air-hockey/AirHockeyScene'
import CarromScene from '../src/games/carrom/CarromScene'
import ToyTennisScene from '../src/games/toy-tennis/ToyTennisScene'
import MiniSoccerScene from '../src/games/mini-soccer/MiniSoccerScene'
import FishingScene from '../src/games/fishing/FishingScene'
import ShootingScene from '../src/games/shooting/ShootingScene'
import ToyBoxingScene from '../src/games/toy-boxing/ToyBoxingScene'
import MosaicScene from '../src/games/mosaic/MosaicScene'
import BackgammonScene from '../src/games/backgammon/BackgammonScene'
import HanafudaScene from '../src/games/hanafuda/HanafudaScene'
import PokerScene from '../src/games/poker/PokerScene'
import MiniBowlingScene from '../src/games/mini-bowling/MiniBowlingScene'

interface Case {
  id: string
  name: string
  ctor: new () => Phaser.Scene
}

const CASES: Case[] = [
  { id: 'renju', name: '五子棋 Renju', ctor: RenjuScene },
  { id: 'othello', name: '黑白棋 Othello', ctor: OthelloScene },
  { id: 'chinese-checkers', name: '跳棋 Checkers', ctor: CheckersScene },
  { id: 'blackjack', name: '21 点 Blackjack', ctor: BlackjackScene },
  { id: 'uno', name: 'UNO', ctor: UnoScene },
  { id: 'darts', name: '飞镖 Darts', ctor: DartsScene },
  { id: 'pool', name: '桌球 Pool', ctor: PoolScene },
  { id: 'domino', name: '多米诺 Domino', ctor: DominoScene },
  { id: 'mancala', name: '播棋 Mancala', ctor: MancalaScene },
  { id: 'connect-six', name: '六子棋 Connect6', ctor: ConnectSixScene },
  { id: 'dots-and-boxes', name: '点点连格 DotsAndBoxes', ctor: DotsAndBoxesScene },
  { id: 'solitaire', name: '克朗代克 Solitaire', ctor: SolitaireScene },
  { id: 'hearts', name: '红心大战 Hearts', ctor: HeartsScene },
  { id: 'president', name: '大富豪 President', ctor: PresidentScene },
  { id: 'chess', name: '国际象棋 Chess', ctor: ChessScene },
  { id: 'go', name: '围棋 Go', ctor: GoScene },
  { id: 'xiangqi', name: '中国象棋 Xiangqi', ctor: XiangqiScene },
  { id: 'shogi', name: '将棋 Shogi', ctor: ShogiScene },
  { id: 'bowling', name: '保龄球 Bowling', ctor: BowlingScene },
  { id: 'air-hockey', name: '空气曲棍球 AirHockey', ctor: AirHockeyScene },
  { id: 'carrom', name: '卡罗姆 Carrom', ctor: CarromScene },
  { id: 'toy-tennis', name: '玩具网球 ToyTennis', ctor: ToyTennisScene },
  { id: 'mini-soccer', name: '桌面足球 MiniSoccer', ctor: MiniSoccerScene },
  { id: 'fishing', name: '钓鱼 Fishing', ctor: FishingScene },
  { id: 'shooting', name: '射击 Shooting', ctor: ShootingScene },
  { id: 'toy-boxing', name: '玩具拳击 ToyBoxing', ctor: ToyBoxingScene },
  { id: 'mosaic', name: '记忆翻牌 Mosaic', ctor: MosaicScene },
  { id: 'backgammon', name: '双陆棋 Backgammon', ctor: BackgammonScene },
  { id: 'hanafuda', name: '花札 Hanafuda', ctor: HanafudaScene },
  { id: 'poker', name: '德州扑克 Poker', ctor: PokerScene },
  { id: 'mini-bowling', name: '迷你保龄 MiniBowling', ctor: MiniBowlingScene },
]

// Stub Phaser.Scene.create so we don't need a real canvas / game loop
;(Phaser.Scene.prototype as any).create = function () {
  // no-op — subclass create() will run but won't reach add.* / load.* if not invoked.
}

// Patch game loop stuff to avoid canvas requirements
const origAdd = (Phaser.GameObjects.GameObjectFactory.prototype as any).add
;(Phaser.GameObjects.GameObjectFactory.prototype as any).add = new Proxy(origAdd, {
  get(target, prop) {
    const fn = (target as any)[prop]
    if (typeof fn !== 'function') return fn
    return (...args: any[]) => {
      try {
        return fn.apply(target, args)
      } catch (e) {
        return null
      }
    }
  },
})

let pass = 0
let fail = 0
const failures: string[] = []

for (const c of CASES) {
  try {
    const scene = new c.ctor()
    if (!(scene instanceof Phaser.Scene)) {
      throw new Error('instance is not Phaser.Scene')
    }
    if (!scene.sys.settings.key) {
      throw new Error('scene has no key')
    }
    if (scene.sys.settings.key !== c.id) {
      throw new Error(`scene key mismatch: got "${scene.sys.settings.key}" expected "${c.id}"`)
    }
    // Try to call setMode if exists
    if (typeof (scene as any).setMode === 'function') {
      try {
        ;(scene as any).setMode('PvAI')
      } catch (e) {
        throw new Error(`setMode threw: ${(e as Error).message}`)
      }
    }
    // Try to access defaultPlayers if exists
    if (typeof (scene as any).defaultPlayers === 'function') {
      const players = (scene as any).defaultPlayers()
      if (!Array.isArray(players) || players.length === 0) {
        throw new Error('defaultPlayers returned invalid')
      }
    }
    pass++
    console.log(`  ✓ ${c.name} [${c.id}]`)
  } catch (e) {
    fail++
    failures.push(`${c.id}: ${(e as Error).message}`)
    console.log(`  ✗ ${c.name} [${c.id}]: ${(e as Error).message}`)
  }
}

console.log()
console.log(`Summary: ${pass}/${CASES.length} passed, ${fail} failed`)
if (fail > 0) {
  process.exit(1)
}

import Phaser from 'phaser'
import RenjuScene from './renju/RenjuScene'
import OthelloScene from './othello/OthelloScene'
import BlackjackScene from './blackjack/BlackjackScene'
import UnoScene from './uno/UnoScene'
import DartsScene from './darts/DartsScene'
import CheckersScene from './checkers/CheckersScene'
import PoolScene from './pool/PoolScene'
import DominoScene from './domino/DominoScene'
import MancalaScene from './mancala/MancalaScene'
import ConnectSixScene from './connect-six/ConnectSixScene'
import DotsAndBoxesScene from './dots-and-boxes/DotsAndBoxesScene'
import SolitaireScene from './solitaire/SolitaireScene'
import HeartsScene from './hearts/HeartsScene'
import PresidentScene from './president/PresidentScene'
import ChessScene from './chess/ChessScene'
import GoScene from './go/GoScene'
import XiangqiScene from './xiangqi/XiangqiScene'
import ShogiScene from './shogi/ShogiScene'
import BowlingScene from './bowling/BowlingScene'
import AirHockeyScene from './air-hockey/AirHockeyScene'
import CarromScene from './carrom/CarromScene'
import ToyTennisScene from './toy-tennis/ToyTennisScene'
import MiniSoccerScene from './mini-soccer/MiniSoccerScene'
import FishingScene from './fishing/FishingScene'
import ShootingScene from './shooting/ShootingScene'
import ToyBoxingScene from './toy-boxing/ToyBoxingScene'
import MosaicScene from './mosaic/MosaicScene'
import BackgammonScene from './backgammon/BackgammonScene'
import HanafudaScene from './hanafuda/HanafudaScene'
import PokerScene from './poker/PokerScene'
import MiniBowlingScene from './mini-bowling/MiniBowlingScene'
import AnimalChessScene from './animal-chess/AnimalChessScene'
import JunqiScene from './junqi/JunqiScene'
import type { GameMode } from './renju/types'

export interface GameOptions {
  mode: GameMode
}

export function createGameConfig(
  gameId: string,
  parent: HTMLElement,
  options: GameOptions,
): Phaser.Types.Core.GameConfig {
  let scene: Phaser.Scene

  switch (gameId) {
    case 'renju': {
      const s = new RenjuScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'othello': {
      const s = new OthelloScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'blackjack': {
      const s = new BlackjackScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'uno': {
      const s = new UnoScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'darts': {
      const s = new DartsScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'chinese-checkers': {
      const s = new CheckersScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'pool': {
      const s = new PoolScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'domino': {
      const s = new DominoScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'mancala': {
      const s = new MancalaScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'connect-six': {
      const s = new ConnectSixScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'dots-and-boxes': {
      const s = new DotsAndBoxesScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'solitaire': {
      const s = new SolitaireScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'hearts': {
      const s = new HeartsScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'president': {
      const s = new PresidentScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'chess': {
      const s = new ChessScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'go': {
      const s = new GoScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'xiangqi': {
      const s = new XiangqiScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'shogi': {
      const s = new ShogiScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'bowling': {
      const s = new BowlingScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'air-hockey': {
      const s = new AirHockeyScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'carrom': {
      const s = new CarromScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'toy-tennis': {
      const s = new ToyTennisScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'mini-soccer': {
      const s = new MiniSoccerScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'fishing': {
      const s = new FishingScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'shooting': {
      const s = new ShootingScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'toy-boxing': {
      const s = new ToyBoxingScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'mosaic': {
      const s = new MosaicScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'backgammon': {
      const s = new BackgammonScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'hanafuda': {
      const s = new HanafudaScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'poker': {
      const s = new PokerScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'mini-bowling': {
      const s = new MiniBowlingScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'animal-chess': {
      const s = new AnimalChessScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    case 'junqi': {
      const s = new JunqiScene()
      s.setMode(options.mode)
      scene = s
      break
    }
    default: {
      class Placeholder extends Phaser.Scene {
        create() {
          this.add
            .text(320, 320, '即将推出', {
              fontFamily: 'system-ui, sans-serif',
              fontSize: '24px',
              color: '#94a3b8',
            })
            .setOrigin(0.5)
        }
      }
      scene = new Placeholder('placeholder')
    }
  }

  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#ffffff',
    scale: {
      mode: Phaser.Scale.FIT,
      width: 640,
      height: 720,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'matter',
      matter: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [scene],
  }
}

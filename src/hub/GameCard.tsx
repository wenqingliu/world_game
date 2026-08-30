import type { GameMeta } from './games'
import {
  RenjuIllustration,
  OthelloIllustration,
  CheckersIllustration,
  BlackjackIllustration,
  UnoIllustration,
  DartsIllustration,
  MosaicIllustration,
  BackgammonIllustration,
  HanafudaIllustration,
  PokerIllustration,
  MiniBowlingIllustration,
  PoolIllustration,
  DominoIllustration,
  MancalaIllustration,
  ConnectSixIllustration,
  DotsAndBoxesIllustration,
  SolitaireIllustration,
  HeartsIllustration,
  PresidentIllustration,
  ChessIllustration,
  GoIllustration,
  XiangqiIllustration,
  ShogiIllustration,
  BowlingIllustration,
  AirHockeyIllustration,
  CarromIllustration,
  ToyTennisIllustration,
  MiniSoccerIllustration,
  FishingIllustration,
  ShootingIllustration,
  ToyBoxingIllustration,
  AnimalChessIllustration,
  JunqiIllustration,
} from '../components/scenes/GameIllustrations'
import { sound } from '../audio/soundManager'

interface GameCardProps {
  game: GameMeta
  onClick: () => void
}

const ILLUSTRATIONS: Record<string, React.FC<{ className?: string }>> = {
  renju: RenjuIllustration,
  othello: OthelloIllustration,
  'chinese-checkers': CheckersIllustration,
  blackjack: BlackjackIllustration,
  uno: UnoIllustration,
  darts: DartsIllustration,
  mosaic: MosaicIllustration,
  backgammon: BackgammonIllustration,
  hanafuda: HanafudaIllustration,
  poker: PokerIllustration,
  'mini-bowling': MiniBowlingIllustration,
  pool: PoolIllustration,
  domino: DominoIllustration,
  mancala: MancalaIllustration,
  'connect-six': ConnectSixIllustration,
  'dots-and-boxes': DotsAndBoxesIllustration,
  solitaire: SolitaireIllustration,
  hearts: HeartsIllustration,
  president: PresidentIllustration,
  chess: ChessIllustration,
  go: GoIllustration,
  xiangqi: XiangqiIllustration,
  shogi: ShogiIllustration,
  bowling: BowlingIllustration,
  'air-hockey': AirHockeyIllustration,
  carrom: CarromIllustration,
  'toy-tennis': ToyTennisIllustration,
  'mini-soccer': MiniSoccerIllustration,
  fishing: FishingIllustration,
  shooting: ShootingIllustration,
  'toy-boxing': ToyBoxingIllustration,
  'animal-chess': AnimalChessIllustration,
  junqi: JunqiIllustration,
}

export default function GameCard({ game, onClick }: GameCardProps) {
  const disabled = game.status === 'coming-soon'
  const Illustration = ILLUSTRATIONS[game.id]
  const isAI = game.badge === 'AI'

  return (
    <button
      onClick={() => {
        if (disabled) {
          sound.error()
          return
        }
        sound.transition()
        onClick()
      }}
      onMouseEnter={() => {
        if (!disabled) sound.hover()
      }}
      disabled={disabled}
      className={[
        'group relative rounded-2xl overflow-hidden text-left transition-all duration-200',
        'bg-amber-50/95 ring-1 ring-amber-950/10 shadow-sm',
        'hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:shadow-md',
        disabled ? 'opacity-45 cursor-not-allowed grayscale' : 'cursor-pointer',
      ].join(' ')}
    >
      {/* Illustration area */}
      <div className="relative aspect-square">
        {/* Roman numeral — top-left, italic serif */}
        <div
          className="absolute top-2.5 left-3 z-10 text-[12px] text-amber-900/45 italic"
          style={{ fontFamily: "'Fraunces', 'Noto Serif SC', serif" }}
        >
          {game.numeral}.
        </div>

        {/* Marker — top-right */}
        <div className="absolute top-2.5 right-3 z-10 text-[9px] text-amber-900/60 tracking-[0.22em] uppercase font-medium">
          {isAI ? 'AI' : disabled ? 'Soon' : ''}
        </div>

        {/* Illustration */}
        {Illustration ? (
          <Illustration
            className={[
              'absolute inset-0 w-full h-full transition-transform duration-300',
              disabled
                ? 'opacity-70'
                : 'opacity-100 group-hover:scale-[1.04]',
            ].join(' ')}
          />
        ) : null}

        {/* Inner frame — like a painting frame */}
        <div className="absolute inset-2 border border-amber-950/8 rounded-md pointer-events-none" />
      </div>

      {/* Title area */}
      <div className="px-3.5 py-3 text-center border-t border-amber-950/10">
        <div
          className={[
            'text-[15px] text-amber-950 leading-tight',
            isAI ? 'italic font-medium' : 'font-normal',
          ].join(' ')}
          style={{ fontFamily: "'Fraunces', 'Noto Serif SC', serif" }}
        >
          {game.title}
        </div>
        <div className="text-[10px] text-amber-900/45 tracking-[0.22em] uppercase mt-1.5">
          {game.players}
        </div>
      </div>
    </button>
  )
}

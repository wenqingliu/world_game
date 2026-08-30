import GameCard from './GameCard'
import { GAMES } from './games'
import type { GameId } from './games'
import { HubScene } from '../components/scenes/HubScene'
import { useSettings } from '../state/settingsStore'
import { sound } from '../audio/soundManager'

interface HubProps {
  onSelectGame: (id: GameId) => void
  onOpenSettings: () => void
}

const readyCount = GAMES.filter((g) => g.status === 'ready').length

export default function Hub({ onSelectGame, onOpenSettings }: HubProps) {
  const sfxEnabled = useSettings((s) => s.sfxEnabled)

  return (
    <div
      className="min-h-screen flex flex-col relative"
      onClick={() => sound.unlock()}
    >
      {/* Wood background */}
      <div className="fixed inset-0 -z-10">
        <HubScene className="w-full h-full" />
      </div>

      {/* Header */}
      <header className="px-8 py-5 border-b border-amber-950/12">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Chess king mark */}
            <svg
              viewBox="0 0 32 32"
              className="w-8 h-8 text-amber-950"
              fill="currentColor"
              aria-hidden
            >
              <path
                d="M16 2 L11 7 L13 9 L9 9 L9 12 L13 12 L13 13.5 Q9 15.5 9 20 L9 23 L7 24.5 L7 27.5 L25 27.5 L25 24.5 L23 23 L23 20 Q23 15.5 19 13.5 L19 12 L23 12 L23 9 L19 9 L21 7 Z M12.5 14 Q14 16 16 16 Q18 16 19.5 14 Q19 18 19 21 L13 21 Q13 18 12.5 14 Z"
                fillRule="evenodd"
              />
              <line
                x1="14"
                y1="9"
                x2="14"
                y2="7.5"
                stroke="currentColor"
                strokeWidth="0.7"
              />
              <line
                x1="18"
                y1="9"
                x2="18"
                y2="7.5"
                stroke="currentColor"
                strokeWidth="0.7"
              />
            </svg>
            <div>
              <div
                className="text-[17px] font-medium text-amber-950 tracking-tight leading-none"
                style={{ fontFamily: "'Fraunces', 'Noto Serif SC', serif" }}
              >
                世界·游戏·大全
              </div>
              <div className="text-[10px] text-amber-900/55 tracking-[0.28em] uppercase mt-1.5">
                A Tabletop Collection · Vol. I
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-[10px] text-amber-900/40 tracking-[0.25em] uppercase hidden sm:block">
              Spring · MMXXVI
            </div>
            <button
              onClick={() => {
                sound.click()
                onOpenSettings()
              }}
              className="text-sm text-amber-900/70 hover:text-amber-950 transition px-3 py-1.5 rounded-lg hover:bg-amber-950/5 flex items-center gap-2"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              <span>设置</span>
              {!sfxEnabled && <span className="text-[10px] text-amber-900/40">·🔇</span>}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-6 py-16">
        <div className="max-w-6xl mx-auto">
          {/* Hero */}
          <section className="text-center mb-20">
            {/* Chapter marker */}
            <div className="flex items-center justify-center gap-4 mb-8">
              <span className="w-10 h-px bg-amber-900/30" />
              <span
                className="text-[10px] text-amber-900/55 tracking-[0.4em] uppercase italic"
                style={{ fontFamily: "'Fraunces', serif" }}
              >
                Chapter I · Prologue
              </span>
              <span className="w-10 h-px bg-amber-900/30" />
            </div>

            <h1
              className="text-4xl md:text-5xl lg:text-6xl font-light italic text-amber-950 leading-[1.2] tracking-tight"
              style={{ fontFamily: "'Fraunces', 'Noto Serif SC', serif" }}
            >
              桌上一壶茶，
              <br />
              手边几局棋。
            </h1>

            {/* Ornament divider — SVG fleuron */}
            <div className="flex items-center justify-center my-10 select-none">
              <span className="w-14 h-px bg-amber-900/25" />
              <svg
                className="w-3 h-3 mx-3 text-amber-900/40"
                viewBox="0 0 12 12"
                fill="currentColor"
                aria-hidden
              >
                <path d="M6 0 L6.9 4.5 L11.4 4.5 L7.7 7.2 L9.2 11.7 L6 9 L2.8 11.7 L4.3 7.2 L0.6 4.5 L5.1 4.5 Z" />
              </svg>
              <svg
                className="w-2 h-2 mx-1.5 text-amber-900/30"
                viewBox="0 0 8 8"
                fill="currentColor"
                aria-hidden
              >
                <circle cx="4" cy="4" r="3" />
              </svg>
              <svg
                className="w-3 h-3 mx-3 text-amber-900/40"
                viewBox="0 0 12 12"
                fill="currentColor"
                aria-hidden
              >
                <path d="M6 0 L6.9 4.5 L11.4 4.5 L7.7 7.2 L9.2 11.7 L6 9 L2.8 11.7 L4.3 7.2 L0.6 4.5 L5.1 4.5 Z" />
              </svg>
              <span className="w-14 h-px bg-amber-900/25" />
            </div>

            <p className="text-amber-900/60 text-[11px] tracking-[0.35em] uppercase">
              Six Classics · One Table · Your Browser
            </p>
            <p className="text-amber-900/45 text-[11px] tracking-wide mt-2">
              浏览器即开即玩 · 支持本地热座 · 部分含 AI 对手
            </p>
          </section>

          {/* Game cards */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <span
                className="text-[10px] text-amber-900/55 tracking-[0.35em] uppercase italic"
                style={{ fontFamily: "'Fraunces', serif" }}
              >
                The Collection
              </span>
              <span className="flex-1 h-px bg-amber-900/15" />
              <span className="text-[10px] text-amber-900/40 tracking-[0.25em] uppercase">
                {GAMES.length} titles · {readyCount} ready
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {GAMES.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  onClick={() => onSelectGame(game.id)}
                />
              ))}
            </div>
          </section>
        </div>
      </main>

      {/* Editorial footer */}
      <footer className="mt-8 px-8 py-8 border-t border-amber-950/12">
        <div className="max-w-6xl mx-auto grid grid-cols-3 gap-6 text-[10px] tracking-[0.25em] uppercase">
          <div>
            <div className="text-amber-900/45 mb-1.5">Edition</div>
            <div
              className="text-amber-950/75 italic"
              style={{ fontFamily: "'Fraunces', serif" }}
            >
              Vol. I · No. 03
            </div>
            <div className="text-amber-900/45 mt-0.5">Spring · MMXXVI</div>
          </div>
          <div className="text-center">
            <div className="text-amber-900/45 mb-1.5">Engine</div>
            <div className="text-amber-950/75">React · Phaser</div>
            <div className="text-amber-900/45 mt-0.5">1.6MB · WebAudio</div>
          </div>
          <div className="text-right">
            <div className="text-amber-900/45 mb-1.5">Status</div>
            <div className="text-amber-950/75">MVP · Demo</div>
            <div className="text-amber-900/45 mt-0.5">© 2026 · Mavis</div>
          </div>
        </div>
      </footer>
    </div>
  )
}

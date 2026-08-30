import { useEffect, useRef, useState } from 'react'
import Phaser from 'phaser'
import { createGameConfig } from './phaserConfig'
import { HubScene } from '../components/scenes/HubScene'
import type { GameMode } from './renju/types'
import { sound } from '../audio/soundManager'

interface GameHostProps {
  gameId: string
  title: string
  onBack: () => void
}

export default function GameHost({ gameId, title, onBack }: GameHostProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const [mode, setMode] = useState<GameMode>('PvAI')

  useEffect(() => {
    if (!containerRef.current) return

    const config = createGameConfig(gameId, containerRef.current, { mode })
    const game = new Phaser.Game(config)
    gameRef.current = game

    return () => {
      game.destroy(true)
      gameRef.current = null
    }
  }, [gameId, mode])

  // PvP: 双人轮流玩同一台设备；不显示切换按钮的是单机（Solitaire/Darts/Fishing/Shooting/Mini Bowling/Bowling/Blackjack）
  const SOLO_ONLY: ReadonlySet<string> = new Set([
    'solitaire',
    'darts',
    'fishing',
    'shooting',
    'mini-bowling',
    'bowling',
    'blackjack',
  ])
  const supportsMode = !SOLO_ONLY.has(gameId)

  return (
    <div
      className="min-h-screen flex flex-col relative"
      onClick={() => sound.unlock()}
    >
      <div className="fixed inset-0 -z-10">
        <HubScene className="w-full h-full" />
      </div>

      <header className="px-8 py-5 border-b border-amber-950/12">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button
            onClick={() => {
              sound.click()
              onBack()
            }}
            className="text-sm text-amber-900/70 hover:text-amber-950 transition flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg hover:bg-amber-950/5"
          >
            <span>←</span> 返回大厅
          </button>
          <h1
            className="text-base text-amber-950 tracking-tight"
            style={{ fontFamily: "'Fraunces', 'Noto Serif SC', serif" }}
          >
            {title}
          </h1>
          {supportsMode ? (
            <div className="flex items-center bg-amber-950/8 rounded-md p-0.5 text-xs">
              <button
                onClick={() => {
                  sound.click()
                  setMode('PvAI')
                }}
                className={`px-3 py-1.5 rounded transition ${
                  mode === 'PvAI'
                    ? 'bg-amber-50 text-amber-950 shadow-sm italic font-medium'
                    : 'text-amber-900/60 hover:text-amber-900'
                }`}
                style={mode === 'PvAI' ? { fontFamily: "'Fraunces', serif" } : undefined}
              >
                人机
              </button>
              <button
                onClick={() => {
                  sound.click()
                  setMode('PvP')
                }}
                className={`px-3 py-1.5 rounded transition ${
                  mode === 'PvP'
                    ? 'bg-amber-50 text-amber-950 shadow-sm italic font-medium'
                    : 'text-amber-900/60 hover:text-amber-900'
                }`}
                style={mode === 'PvP' ? { fontFamily: "'Fraunces', serif" } : undefined}
              >
                双人
              </button>
            </div>
          ) : (
            <div className="w-16" />
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div
          ref={containerRef}
          className="rounded-2xl overflow-hidden shadow-2xl ring-1 ring-amber-950/15 bg-amber-50"
          style={{ width: 'min(90vw, 90vh, 720px)', aspectRatio: '640 / 720' }}
        />
      </main>

      <footer className="px-8 py-4 text-center text-[10px] text-amber-900/40 tracking-[0.3em] uppercase">
        Vol. I · No. 03 · {title}
      </footer>
    </div>
  )
}

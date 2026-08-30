import { useEffect, useState } from 'react'
import Hub from './hub/Hub'
import GameHost from './games/GameHost'
import SettingsPanel from './hub/SettingsPanel'
import { GAMES, type GameId } from './hub/games'

type View =
  | { kind: 'hub' }
  | { kind: 'game'; id: GameId }

function viewFromHash(): View {
  if (typeof window === 'undefined') return { kind: 'hub' }
  const m = window.location.hash.match(/^#game\/([a-z-]+)$/)
  if (m && GAMES.some((g) => g.id === (m[1] as GameId))) {
    return { kind: 'game', id: m[1] as GameId }
  }
  return { kind: 'hub' }
}

export default function App() {
  const [view, setView] = useState<View>(viewFromHash)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // Listen to hash changes (back/forward, manual edits) so route switches re-render
  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const goHub = () => {
    if (window.location.hash) {
      window.location.hash = ''
    } else {
      setView({ kind: 'hub' })
    }
  }

  if (view.kind === 'hub') {
    return (
      <>
        <Hub
          onSelectGame={(id) => {
            window.location.hash = `#game/${id}`
          }}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <SettingsPanel
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      </>
    )
  }

  const game = GAMES.find((g) => g.id === view.id)
  if (!game) {
    return (
      <Hub
        onSelectGame={(id) => {
          window.location.hash = `#game/${id}`
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    )
  }

  return (
    <GameHost
      gameId={view.id}
      title={game.title}
      onBack={goHub}
    />
  )
}

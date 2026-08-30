import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { sound } from '../audio/soundManager'

export type Language = 'zh-CN' | 'en'
export type Theme = 'light' | 'dark'

interface SettingsState {
  sfxEnabled: boolean
  musicEnabled: boolean
  sfxVolume: number
  musicVolume: number
  language: Language
  theme: Theme
  // setters
  setSfxEnabled: (v: boolean) => void
  setMusicEnabled: (v: boolean) => void
  setSfxVolume: (v: number) => void
  setMusicVolume: (v: number) => void
  setLanguage: (l: Language) => void
  setTheme: (t: Theme) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      sfxEnabled: true,
      musicEnabled: false,
      sfxVolume: 0.6,
      musicVolume: 0.3,
      language: 'zh-CN',
      theme: 'light',
      setSfxEnabled: (v) => {
        sound.setSfxEnabled(v)
        set({ sfxEnabled: v })
      },
      setMusicEnabled: (v) => set({ musicEnabled: v }),
      setSfxVolume: (v) => {
        sound.setVolume(v)
        set({ sfxVolume: v })
      },
      setMusicVolume: (v) => set({ musicVolume: v }),
      setLanguage: (l) => set({ language: l }),
      setTheme: (t) => set({ theme: t }),
    }),
    {
      name: 'world-game-settings',
      onRehydrateStorage: () => (state) => {
        if (state) {
          sound.setSfxEnabled(state.sfxEnabled)
          sound.setVolume(state.sfxVolume)
        }
      },
    },
  ),
)

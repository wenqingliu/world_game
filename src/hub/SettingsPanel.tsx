import { useEffect } from 'react'
import { useSettings, type Language, type Theme } from '../state/settingsStore'
import { sound } from '../audio/soundManager'

interface SettingsPanelProps {
  open: boolean
  onClose: () => void
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={[
        'relative inline-flex h-5 w-9 items-center rounded-full transition',
        checked ? 'bg-amber-700' : 'bg-amber-950/15',
      ].join(' ')}
    >
      <span
        className="inline-block h-3.5 w-3.5 transform rounded-full bg-amber-50 shadow transition"
        style={checked ? { transform: 'translateX(1.05rem)' } : { transform: 'translateX(0.25rem)' }}
      />
    </button>
  )
}

function Slider({
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.05,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="relative h-5 flex items-center">
      <div className="absolute inset-x-0 h-1 rounded-full bg-amber-950/10" />
      <div className="absolute h-1 rounded-full bg-amber-700" style={{ width: `${pct}%` }} />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="absolute inset-0 w-full opacity-0 cursor-pointer"
      />
      <div
        className="absolute h-3.5 w-3.5 rounded-full bg-amber-50 border-2 border-amber-700 shadow pointer-events-none"
        style={{ left: `calc(${pct}% - 7px)` }}
      />
    </div>
  )
}

function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (v: T) => void
}) {
  return (
    <div className="inline-flex items-center bg-amber-950/8 rounded-md p-0.5 text-xs">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-2.5 py-1 rounded transition ${
            value === opt.value
              ? 'bg-amber-50 text-amber-950 shadow-sm'
              : 'text-amber-900/60 hover:text-amber-900'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function SectionHeader({ label, mark }: { label: string; mark: string }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <span
        className="text-[10px] text-amber-900/40 italic tracking-wider"
        style={{ fontFamily: "'Fraunces', serif" }}
      >
        {mark}
      </span>
      <span className="text-[10px] text-amber-900/50 tracking-[0.3em] uppercase">
        {label}
      </span>
      <span className="flex-1 h-px bg-amber-950/8" />
    </div>
  )
}

export default function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const s = useSettings()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-amber-950/50 backdrop-blur-sm"
        onClick={() => {
          sound.click()
          onClose()
        }}
      />

      <div
        className="relative w-full max-w-md rounded-2xl bg-amber-50 shadow-2xl ring-1 ring-amber-950/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with fleuron */}
        <div className="px-6 py-5 border-b border-amber-950/10 text-center">
          <svg
            className="w-3 h-3 mx-auto mb-2 text-amber-900/40"
            viewBox="0 0 12 12"
            fill="currentColor"
            aria-hidden
          >
            <path d="M6 0 L6.9 4.5 L11.4 4.5 L7.7 7.2 L9.2 11.7 L6 9 L2.8 11.7 L4.3 7.2 L0.6 4.5 L5.1 4.5 Z" />
          </svg>
          <h2
            className="text-xl italic text-amber-950"
            style={{ fontFamily: "'Fraunces', 'Noto Serif SC', serif" }}
          >
            Settings
          </h2>
          <p className="text-[10px] text-amber-900/50 tracking-[0.3em] uppercase mt-1.5">
            设置 · 个人偏好
          </p>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* SFX */}
          <section>
            <SectionHeader mark="§ I" label="Audio" />
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-sm text-amber-950">音效</div>
                <div className="text-[11px] text-amber-900/50">SFX · 落子、点击、胜利</div>
              </div>
              <Toggle checked={s.sfxEnabled} onChange={s.setSfxEnabled} />
            </div>
            <div className={s.sfxEnabled ? '' : 'opacity-40 pointer-events-none'}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-amber-900/60 tracking-[0.2em] uppercase">Volume</span>
                <span className="text-[10px] text-amber-900/40">{Math.round(s.sfxVolume * 100)}%</span>
              </div>
              <Slider value={s.sfxVolume} onChange={s.setSfxVolume} />
              <button
                onClick={() => sound.stoneDrop()}
                className="mt-1.5 text-[11px] text-amber-800 hover:text-amber-950 transition tracking-wider"
              >
                ▶ 试听 Preview
              </button>
            </div>
          </section>

          {/* Music */}
          <section>
            <SectionHeader mark="§ II" label="Music" />
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-sm text-amber-950">背景音乐</div>
                <div className="text-[11px] text-amber-900/50">BGM · 即将推出</div>
              </div>
              <Toggle checked={s.musicEnabled} onChange={s.setMusicEnabled} />
            </div>
            <div className={s.musicEnabled ? '' : 'opacity-40 pointer-events-none'}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-amber-900/60 tracking-[0.2em] uppercase">Volume</span>
                <span className="text-[10px] text-amber-900/40">{Math.round(s.musicVolume * 100)}%</span>
              </div>
              <Slider value={s.musicVolume} onChange={s.setMusicVolume} />
            </div>
          </section>

          {/* Language */}
          <section>
            <SectionHeader mark="§ III" label="Locale" />
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-amber-950">语言</div>
                <div className="text-[11px] text-amber-900/50">Language</div>
              </div>
              <SegmentedControl<Language>
                value={s.language}
                onChange={s.setLanguage}
                options={[
                  { value: 'zh-CN', label: '中文' },
                  { value: 'en', label: 'EN' },
                ]}
              />
            </div>
          </section>

          {/* Theme */}
          <section>
            <SectionHeader mark="§ IV" label="Appearance" />
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-amber-950">主题</div>
                <div className="text-[11px] text-amber-900/50">Theme</div>
              </div>
              <SegmentedControl<Theme>
                value={s.theme}
                onChange={s.setTheme}
                options={[
                  { value: 'light', label: '明亮' },
                  { value: 'dark', label: '暗色' },
                ]}
              />
            </div>
            <p className="text-[11px] text-amber-900/40 mt-1.5 italic" style={{ fontFamily: "'Fraunces', serif" }}>
              暗色模式将随 v0.4 一同发布。
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-amber-950/8 flex items-center justify-between text-[10px] text-amber-900/40 tracking-[0.25em] uppercase">
          <span>设置自动保存</span>
          <span className="italic" style={{ fontFamily: "'Fraunces', serif" }}>
            v0.3.0
          </span>
        </div>
      </div>
    </div>
  )
}

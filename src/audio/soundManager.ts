/**
 * Pure Web Audio API procedural SFX. No external assets.
 * Each sound is generated on demand with oscillators + envelopes.
 *
 * Sounds implemented:
 *   - stoneDrop:  low impact with quick decay (board game move)
 *   - place:      soft thump (alt for card / piece placement)
 *   - click:      short UI click
 *   - hover:      very subtle tick
 *   - win:        ascending major arpeggio
 *   - lose:       descending minor arpeggio
 *   - transition: whoosh (page / scene change)
 *   - error:      short negative beep
 *
 * All sounds respect a master SFX gain that can be set via setVolume().
 * If the AudioContext can't be created (autoplay policy before user
 * interaction), play() is a silent no-op.
 */

class SoundManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private sfxEnabled = true
  private sfxVolume = 0.6

  private ensureCtx(): AudioContext | null {
    if (this.ctx) return this.ctx
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.sfxVolume
      this.masterGain.connect(this.ctx.destination)
    } catch {
      return null
    }
    return this.ctx
  }

  /** Call from a user gesture (click) to unlock audio on Chrome/Safari */
  unlock() {
    const ctx = this.ensureCtx()
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume()
    }
  }

  setSfxEnabled(v: boolean) {
    this.sfxEnabled = v
  }

  setVolume(v: number) {
    this.sfxVolume = Math.max(0, Math.min(1, v))
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.02)
    }
  }

  private play(generator: (ctx: AudioContext, dest: AudioNode) => void, baseGain = 1) {
    if (!this.sfxEnabled) return
    const ctx = this.ensureCtx()
    if (!ctx || !this.masterGain) return
    try {
      const gain = ctx.createGain()
      gain.gain.value = baseGain
      gain.connect(this.masterGain)
      generator(ctx, gain)
    } catch {
      // fail silently
    }
  }

  // ───── Individual sounds ────────────────────────────────────

  stoneDrop() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      // Body: low sine with quick exponential decay
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(160, t)
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.18)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.7, t + 0.005)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      osc.connect(g)
      g.connect(dest)
      osc.start(t)
      osc.stop(t + 0.25)
      // Click layer: very short noise burst for the "clack"
      const bufferSize = 0.04 * ctx.sampleRate
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 2400
      bp.Q.value = 1.2
      const ng = ctx.createGain()
      ng.gain.setValueAtTime(0.35, t)
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
      noise.connect(bp)
      bp.connect(ng)
      ng.connect(dest)
      noise.start(t)
    })
  }

  place() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(420, t)
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.08)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.005)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
      osc.connect(g)
      g.connect(dest)
      osc.start(t)
      osc.stop(t + 0.12)
    }, 0.8)
  }

  click() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      osc.type = 'square'
      osc.frequency.setValueAtTime(880, t)
      osc.frequency.exponentialRampToValueAtTime(440, t + 0.05)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.003)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
      osc.connect(g)
      g.connect(dest)
      osc.start(t)
      osc.stop(t + 0.07)
    }, 0.6)
  }

  hover() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(1200, t)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.003)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
      osc.connect(g)
      g.connect(dest)
      osc.start(t)
      osc.stop(t + 0.05)
    }, 0.5)
  }

  win() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      // C - E - G - C major arpeggio, sine waves
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((freq, i) => {
        const start = t + i * 0.09
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = freq
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, start)
        g.gain.exponentialRampToValueAtTime(0.4, start + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.4)
        osc.connect(g)
        g.connect(dest)
        osc.start(start)
        osc.stop(start + 0.45)
      })
      // Final chord
      const chordStart = t + 0.36
      const chord = [523.25, 659.25, 783.99]
      chord.forEach((freq) => {
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = freq
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, chordStart)
        g.gain.exponentialRampToValueAtTime(0.25, chordStart + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, chordStart + 0.8)
        osc.connect(g)
        g.connect(dest)
        osc.start(chordStart)
        osc.stop(chordStart + 0.85)
      })
    })
  }

  lose() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      // Descending minor: A - F - D - A (minor)
      const notes = [440, 349.23, 293.66, 220]
      notes.forEach((freq, i) => {
        const start = t + i * 0.12
        const osc = ctx.createOscillator()
        osc.type = 'sine'
        osc.frequency.value = freq
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, start)
        g.gain.exponentialRampToValueAtTime(0.3, start + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
        osc.connect(g)
        g.connect(dest)
        osc.start(start)
        osc.stop(start + 0.5)
      })
    })
  }

  transition() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      // Whoosh: filtered noise sweep
      const bufferSize = 0.4 * ctx.sampleRate
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = 1.5
      bp.frequency.setValueAtTime(400, t)
      bp.frequency.exponentialRampToValueAtTime(2000, t + 0.3)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.05)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
      noise.connect(bp)
      bp.connect(g)
      g.connect(dest)
      noise.start(t)
    })
  }

  error() {
    this.play((ctx, dest) => {
      const t = ctx.currentTime
      const osc = ctx.createOscillator()
      osc.type = 'square'
      osc.frequency.setValueAtTime(220, t)
      osc.frequency.setValueAtTime(180, t + 0.08)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.005)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      osc.connect(g)
      g.connect(dest)
      osc.start(t)
      osc.stop(t + 0.2)
    }, 0.7)
  }
}

export const sound = new SoundManager()

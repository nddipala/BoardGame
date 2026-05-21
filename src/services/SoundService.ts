/**
 * SoundService — plays game sounds using the Web Audio API.
 *
 * We generate all sounds programmatically (no asset files needed).
 * This keeps the bundle small and eliminates 404s for missing audio files.
 * Each sound is a simple oscillator-based synthesis — not AAA quality,
 * but instant and universally compatible.
 */

type SoundType = 'dice' | 'move' | 'capture' | 'victory' | 'extra-turn' | 'enter'

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext()
  }
  // Resume if suspended (browsers require user gesture first)
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.3,
  startDelay = 0
) {
  const ctx = getCtx()
  const osc  = ctx.createOscillator()
  const vol  = ctx.createGain()

  osc.connect(vol)
  vol.connect(ctx.destination)

  osc.type      = type
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + startDelay)

  vol.gain.setValueAtTime(0, ctx.currentTime + startDelay)
  vol.gain.linearRampToValueAtTime(gain, ctx.currentTime + startDelay + 0.01)
  vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startDelay + duration)

  osc.start(ctx.currentTime + startDelay)
  osc.stop(ctx.currentTime + startDelay + duration + 0.05)
}

const SOUNDS: Record<SoundType, () => void> = {
  dice() {
    // Rattling sound: rapid high-pitched clicks
    for (let i = 0; i < 8; i++) {
      playTone(800 + Math.random() * 400, 0.05, 'square', 0.1, i * 0.06)
    }
  },

  move() {
    playTone(440, 0.12, 'sine', 0.25)
    playTone(550, 0.1,  'sine', 0.2, 0.08)
  },

  capture() {
    // Descending thud
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const vol = ctx.createGain()
    osc.connect(vol)
    vol.connect(ctx.destination)
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(300, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.3)
    vol.gain.setValueAtTime(0.4, ctx.currentTime)
    vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
    osc.start()
    osc.stop(ctx.currentTime + 0.4)
  },

  victory() {
    // Ascending fanfare
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      playTone(freq, 0.3, 'sine', 0.3, i * 0.15)
    })
    playTone(1047, 0.6, 'sine', 0.25, notes.length * 0.15)
  },

  'extra-turn'() {
    playTone(880, 0.1, 'sine', 0.3)
    playTone(1100, 0.15, 'sine', 0.3, 0.1)
  },

  enter() {
    playTone(330, 0.1, 'sine', 0.2)
    playTone(440, 0.15, 'sine', 0.25, 0.08)
  },
}

export const SoundService = {
  play(type: SoundType, enabled: boolean) {
    if (!enabled) return
    try {
      SOUNDS[type]()
    } catch {
      // Audio not available (headless test env, etc.) — ignore silently
    }
  },
}

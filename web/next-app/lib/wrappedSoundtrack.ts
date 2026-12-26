/**
 * Mathua Wrapped — Original Annual Soundtrack Engine
 *
 * Musical direction: Cinematic electronic / orchestral hybrid (108 BPM).
 * Original procedural Web Audio API composition — instrumental only, no vocals,
 * no copyrighted melodies, zero external MP3/asset bloat, consistent loudness
 * via master dynamics compression and procedural stereo reverb.
 *
 * Six seamlessly loopable emotional movements sharing one recurring four-note
 * Mathua melodic motif (D - A - F# - E -> D):
 *   1. curiosity   — Curiosity and anticipation
 *   2. discovery   — Discovery and exploration
 *   3. achievement — Personal achievement
 *   4. intensity   — Competitive intensity
 *   5. reflection  — Reflection and emotional resolution
 *   6. optimism    — Optimism about future possibilities
 */

export type SoundtrackActId =
  | 'curiosity'
  | 'discovery'
  | 'achievement'
  | 'intensity'
  | 'reflection'
  | 'optimism'

export interface SoundtrackActMeta {
  id: SoundtrackActId
  number: number
  title: string
  mood: string
  bpm: number
  /** Chord progression roots as MIDI note numbers (4 bars, 1 bar per chord). */
  chords: number[][]
  /** Recurring motif transposition/intervals over the 16-step bar cycle. */
  motif: (number | null)[]
  /** Layer gains (0..1) sculpting each section's orchestral/electronic balance. */
  layers: {
    pad: number
    piano: number
    strings: number
    arp: number
    bass: number
    percussion: number
  }
}

export const SOUNDTRACK_BPM = 108

// MIDI note helper -> frequency in Hz.
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export const SOUNDTRACK_ACTS: SoundtrackActMeta[] = [
  {
    id: 'curiosity',
    number: 1,
    title: 'Curiosity',
    mood: 'Anticipation and first questions',
    bpm: SOUNDTRACK_BPM,
    // Dm9 -> Bbmaj7 -> Fadd9 -> Csus2
    chords: [
      [50, 57, 60, 64, 69],
      [46, 53, 57, 62, 65],
      [41, 48, 53, 57, 67],
      [48, 55, 60, 62, 67],
    ],
    // Delicate recurring Mathua motif (D5 - A5 - F5 - E5) with open space
    motif: [74, null, null, 81, null, null, 77, null, 76, null, null, null, 74, null, null, null],
    layers: { pad: 0.72, piano: 0.85, strings: 0.18, arp: 0.0, bass: 0.25, percussion: 0.0 },
  },
  {
    id: 'discovery',
    number: 2,
    title: 'Discovery',
    mood: 'Mathematical exploration and pattern',
    bpm: SOUNDTRACK_BPM,
    // Dm9 -> C/E -> Fmaj7 -> Gm7
    chords: [
      [50, 57, 62, 65, 69],
      [52, 55, 60, 64, 67],
      [53, 57, 60, 64, 69],
      [55, 58, 62, 65, 70],
    ],
    motif: [74, null, 76, 81, null, 79, 77, null, 76, null, 74, null, 72, null, 74, null],
    layers: { pad: 0.65, piano: 0.75, strings: 0.35, arp: 0.62, bass: 0.45, percussion: 0.38 },
  },
  {
    id: 'achievement',
    number: 3,
    title: 'Achievement',
    mood: 'Mastery earned through persistence',
    bpm: SOUNDTRACK_BPM,
    // Bbmaj7 -> C6 -> Dm9 -> Fmaj7
    chords: [
      [46, 53, 57, 62, 69],
      [48, 55, 60, 64, 69],
      [50, 57, 62, 65, 69],
      [53, 57, 60, 64, 72],
    ],
    motif: [74, null, 81, null, 79, 77, 76, null, 74, null, 81, null, 84, null, 81, null],
    layers: { pad: 0.75, piano: 0.82, strings: 0.78, arp: 0.58, bass: 0.68, percussion: 0.52 },
  },
  {
    id: 'intensity',
    number: 4,
    title: 'Intensity',
    mood: 'Competitive drive and focus',
    bpm: SOUNDTRACK_BPM,
    // Dm -> Bb -> Gm9 -> A7sus4
    chords: [
      [50, 57, 62, 65, 69],
      [46, 53, 58, 62, 65],
      [43, 50, 55, 58, 69],
      [45, 52, 57, 62, 67],
    ],
    motif: [74, 74, 81, null, 77, 76, 74, null, 81, null, 82, 81, 79, null, 76, null],
    layers: { pad: 0.55, piano: 0.55, strings: 0.65, arp: 0.88, bass: 0.86, percussion: 0.82 },
  },
  {
    id: 'reflection',
    number: 5,
    title: 'Reflection',
    mood: 'Perspective and emotional resolution',
    bpm: SOUNDTRACK_BPM,
    // Bbmaj9 -> Fadd9 -> Gm7 -> Dsus2
    chords: [
      [46, 53, 57, 60, 62],
      [41, 48, 53, 57, 67],
      [43, 50, 55, 58, 65],
      [50, 57, 62, 64, 69],
    ],
    motif: [74, null, null, 81, null, null, 76, null, null, null, 74, null, 72, null, null, null],
    layers: { pad: 0.84, piano: 0.9, strings: 0.72, arp: 0.16, bass: 0.34, percussion: 0.0 },
  },
  {
    id: 'optimism',
    number: 6,
    title: 'Future Frontier',
    mood: 'Optimism about what comes next',
    bpm: SOUNDTRACK_BPM,
    // Lift into bright D major / Lydian: Dmaj9 -> Aadd9 -> Bm7 -> Gmaj9
    chords: [
      [50, 57, 61, 64, 66],
      [45, 52, 57, 61, 64],
      [47, 54, 57, 62, 66],
      [43, 50, 54, 59, 66],
    ],
    // Recurring motif resolved into bright major third (F#5 = 78)
    motif: [74, null, 81, null, 78, null, 76, null, 74, null, 81, null, 86, null, 81, null],
    layers: { pad: 0.82, piano: 0.85, strings: 0.84, arp: 0.72, bass: 0.62, percussion: 0.42 },
  },
]

export function getSoundtrackAct(id: SoundtrackActId): SoundtrackActMeta {
  return SOUNDTRACK_ACTS.find((a) => a.id === id) ?? SOUNDTRACK_ACTS[0]
}

export function soundtrackActForCardLayout(layout: string): SoundtrackActId {
  switch (layout) {
    case 'year':
    case 'studio':
      return 'curiosity'
    case 'calendar':
    case 'receipt':
      return 'discovery'
    case 'achievement':
    case 'transformation':
      return 'achievement'
    case 'legacy':
      return 'intensity'
    case 'identity':
    case 'poster':
      return 'reflection'
    case 'frontier':
      return 'optimism'
    default:
      return 'curiosity'
  }
}

export function isWebAudioSupported(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean(
    window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext,
  )
}

/**
 * Generates a smooth algorithmic stereo hall impulse response in memory so the
 * soundtrack has lush orchestral/cinematic depth with zero network audio assets.
 */
function createImpulseResponse(ctx: AudioContext, durationSec = 2.4, decay = 2.8): AudioBuffer {
  const rate = ctx.sampleRate
  const length = Math.max(1, Math.floor(rate * durationSec))
  const buffer = ctx.createBuffer(2, length, rate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    let seed = ch === 0 ? 1337 : 7331
    for (let i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      const white = (seed / 0xffffffff) * 2 - 1
      const env = Math.pow(1 - i / length, decay)
      data[i] = white * env * 0.42
    }
  }
  return buffer
}

export class MathuaWrappedSoundtrack {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private dryBus: GainNode | null = null
  private wetBus: GainNode | null = null
  private timerId: ReturnType<typeof setInterval> | null = null
  private playing = false
  private volume = 0.55
  private act: SoundtrackActMeta = SOUNDTRACK_ACTS[0]
  private step = 0
  private nextStepTime = 0
  private noiseBuffer: AudioBuffer | null = null

  public isPlaying(): boolean {
    return this.playing
  }

  public getAct(): SoundtrackActMeta {
    return this.act
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v))
    if (this.ctx && this.masterGain && this.playing) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(this.volume * 0.42, now, 0.08)
    }
  }

  public setAct(id: SoundtrackActId, withTransitionImpact = true): void {
    const next = getSoundtrackAct(id)
    if (next.id === this.act.id) return
    this.act = next
    if (this.playing && this.ctx && withTransitionImpact) {
      this.triggerTransitionImpact(this.ctx.currentTime + 0.03)
    }
  }

  public async start(initialAct?: SoundtrackActId): Promise<boolean> {
    if (initialAct) {
      this.act = getSoundtrackAct(initialAct)
    }
    if (!isWebAudioSupported()) return false

    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctor()
      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.value = -16
      compressor.knee.value = 18
      compressor.ratio.value = 4
      compressor.attack.value = 0.008
      compressor.release.value = 0.22

      const master = ctx.createGain()
      master.gain.value = 0.0001

      const dry = ctx.createGain()
      dry.gain.value = 0.78

      const wet = ctx.createGain()
      wet.gain.value = 0.36

      const convolver = ctx.createConvolver()
      convolver.buffer = createImpulseResponse(ctx, 2.3, 2.9)

      dry.connect(compressor)
      wet.connect(convolver)
      convolver.connect(compressor)
      compressor.connect(master)
      master.connect(ctx.destination)

      // Reusable short white-noise buffer for subtle electronic percussion
      const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate)
      const nd = nb.getChannelData(0)
      let s = 424242
      for (let i = 0; i < nd.length; i++) {
        s = (s * 1664525 + 1013904223) >>> 0
        nd[i] = (s / 0xffffffff) * 2 - 1
      }

      this.ctx = ctx
      this.masterGain = master
      this.dryBus = dry
      this.wetBus = wet
      this.noiseBuffer = nb
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }

    if (this.playing) return true
    this.playing = true
    this.step = 0
    this.nextStepTime = this.ctx.currentTime + 0.06

    if (this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setValueAtTime(0.0001, now)
      this.masterGain.gain.linearRampToValueAtTime(this.volume * 0.42, now + 0.85)
    }

    this.scheduleAhead()
    this.timerId = setInterval(() => this.scheduleAhead(), 60)
    return true
  }

  public stop(): void {
    if (!this.playing) return
    this.playing = false
    if (this.timerId) {
      clearInterval(this.timerId)
      this.timerId = null
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.14)
    }
  }

  public dispose(): void {
    this.stop()
    if (this.ctx) {
      void this.ctx.close().catch(() => {})
      this.ctx = null
      this.masterGain = null
      this.dryBus = null
      this.wetBus = null
    }
  }

  private scheduleAhead(): void {
    if (!this.playing || !this.ctx) return
    const sixteenth = 60 / this.act.bpm / 4
    while (this.nextStepTime < this.ctx.currentTime + 0.22) {
      this.scheduleStep(this.step, this.nextStepTime, sixteenth)
      this.nextStepTime += sixteenth
      this.step = (this.step + 1) % 64 // 4 bars × 16 sixteenth-steps
    }
  }

  private scheduleStep(step: number, time: number, sixteenth: number): void {
    const act = this.act
    const bar = Math.floor(step / 16)
    const stepInBar = step % 16
    const chord = act.chords[bar % act.chords.length]
    const barDuration = sixteenth * 16

    // 1. Atmospheric synthesizer pad + warm orchestral strings on bar downbeats
    if (stepInBar === 0) {
      if (act.layers.pad > 0.01) {
        this.playPadChord(chord, time, barDuration * 1.06, act.layers.pad)
      }
      if (act.layers.strings > 0.01) {
        this.playStringSwell(chord.slice(1), time, barDuration * 1.04, act.layers.strings)
      }
    }

    // 2. Deep controlled bass on beat 1 (and syncopated beat 3.5 during higher intensity)
    if (act.layers.bass > 0.01 && (stepInBar === 0 || (act.layers.bass > 0.6 && stepInBar === 10))) {
      const bassMidi = chord[0] - 12
      const dur = stepInBar === 0 ? sixteenth * 10 : sixteenth * 6
      this.playBass(bassMidi, time, dur, act.layers.bass)
    }

    // 3. Delicate recurring piano motif
    const motifMidi = act.motif[stepInBar]
    if (motifMidi !== null && act.layers.piano > 0.01) {
      const octaveLift = bar === 2 ? 0 : bar === 3 ? -2 : 0
      this.playPianoNote(motifMidi + octaveLift, time, sixteenth * 5.5, act.layers.piano)
    }

    // 4. Progressive synth arpeggio (16th-note crystalline pattern)
    if (act.layers.arp > 0.01 && step % 2 === 0) {
      const arpNote = chord[(step / 2) % chord.length] + 12
      this.playArpPluck(arpNote, time, sixteenth * 1.8, act.layers.arp)
    }

    // 5. Subtle electronic percussion (restrained soft kick + crisp filtered hi-hat)
    if (act.layers.percussion > 0.01) {
      if (stepInBar === 0 || stepInBar === 8 || (act.layers.percussion > 0.7 && stepInBar === 14)) {
        this.playSoftKick(time, act.layers.percussion)
      }
      if (stepInBar % 4 === 2 || (act.layers.percussion > 0.65 && stepInBar % 2 === 1)) {
        this.playSoftHat(time, act.layers.percussion * (stepInBar % 4 === 2 ? 0.85 : 0.45))
      }
    }
  }

  private playPadChord(notes: number[], time: number, dur: number, level: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(520, time)
    filter.frequency.linearRampToValueAtTime(1180, time + dur * 0.55)
    filter.frequency.linearRampToValueAtTime(640, time + dur)
    filter.Q.value = 0.8

    const gain = this.ctx.createGain()
    const peak = (0.065 * level) / Math.max(1, notes.length * 0.55)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(peak, time + dur * 0.28)
    gain.gain.setValueAtTime(peak * 0.88, time + dur * 0.72)
    gain.gain.linearRampToValueAtTime(0.0001, time + dur)

    filter.connect(gain)
    gain.connect(this.dryBus)
    gain.connect(this.wetBus)

    for (const midi of notes.slice(0, 4)) {
      const osc = this.ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(midiToHz(midi), time)
      osc.detune.setValueAtTime((midi % 2 === 0 ? 1 : -1) * 6, time)
      osc.connect(filter)
      osc.start(time)
      osc.stop(time + dur + 0.05)
    }
  }

  private playStringSwell(notes: number[], time: number, dur: number, level: number): void {
    if (!this.ctx || !this.wetBus) return
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1450, time)
    filter.Q.value = 0.6

    const gain = this.ctx.createGain()
    const peak = 0.055 * level
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(peak, time + dur * 0.42)
    gain.gain.linearRampToValueAtTime(0.0001, time + dur)

    filter.connect(gain)
    gain.connect(this.wetBus)

    for (const midi of notes.slice(0, 3)) {
      for (const det of [-8, 8]) {
        const osc = this.ctx.createOscillator()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(midiToHz(midi + 12), time)
        osc.detune.setValueAtTime(det, time)
        osc.connect(filter)
        osc.start(time)
        osc.stop(time + dur + 0.06)
      }
    }
  }

  private playPianoNote(midi: number, time: number, dur: number, level: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return
    const hz = midiToHz(midi)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.14 * level, time + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.025 * level, time + 0.35)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur)

    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(3400, time)
    lp.frequency.exponentialRampToValueAtTime(920, time + dur * 0.85)

    // Warm fundamental + gentle bell overtone
    const osc1 = this.ctx.createOscillator()
    osc1.type = 'triangle'
    osc1.frequency.setValueAtTime(hz, time)

    const osc2 = this.ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(hz * 2, time)
    const g2 = this.ctx.createGain()
    g2.gain.setValueAtTime(0.28, time)
    g2.gain.exponentialRampToValueAtTime(0.01, time + 0.22)

    osc1.connect(lp)
    osc2.connect(g2)
    g2.connect(lp)
    lp.connect(gain)
    gain.connect(this.dryBus)
    gain.connect(this.wetBus)

    osc1.start(time)
    osc2.start(time)
    osc1.stop(time + dur + 0.05)
    osc2.stop(time + dur + 0.05)
  }

  private playArpPluck(midi: number, time: number, dur: number, level: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return
    const osc = this.ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(midiToHz(midi), time)

    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(2200, time)
    lp.frequency.exponentialRampToValueAtTime(520, time + dur)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.065 * level, time + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur)

    osc.connect(lp)
    lp.connect(gain)
    gain.connect(this.dryBus)
    gain.connect(this.wetBus)

    osc.start(time)
    osc.stop(time + dur + 0.03)
  }

  private playBass(midi: number, time: number, dur: number, level: number): void {
    if (!this.ctx || !this.dryBus) return
    const hz = midiToHz(midi)
    const osc = this.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(hz, time)

    const harm = this.ctx.createOscillator()
    harm.type = 'triangle'
    harm.frequency.setValueAtTime(hz * 2, time)
    const hg = this.ctx.createGain()
    hg.gain.value = 0.22

    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 280

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.18 * level, time + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur)

    osc.connect(lp)
    harm.connect(hg)
    hg.connect(lp)
    lp.connect(gain)
    gain.connect(this.dryBus)

    osc.start(time)
    harm.start(time)
    osc.stop(time + dur + 0.05)
    harm.stop(time + dur + 0.05)
  }

  private playSoftKick(time: number, level: number): void {
    if (!this.ctx || !this.dryBus) return
    const osc = this.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(118, time)
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.22 * level, time + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24)

    osc.connect(gain)
    gain.connect(this.dryBus)
    osc.start(time)
    osc.stop(time + 0.26)
  }

  private playSoftHat(time: number, level: number): void {
    if (!this.ctx || !this.dryBus || !this.noiseBuffer) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer

    const hp = this.ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 6800

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.045 * level, time + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065)

    src.connect(hp)
    hp.connect(gain)
    gain.connect(this.dryBus)
    src.start(time)
    src.stop(time + 0.08)
  }

  private triggerTransitionImpact(time: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return
    // Restrained cinematic sub-swell on section change
    const osc = this.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(86, time)
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.9)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(0.18, time + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.1)

    osc.connect(gain)
    gain.connect(this.dryBus)
    gain.connect(this.wetBus)
    osc.start(time)
    osc.stop(time + 1.15)
  }
}

import * as Tone from 'tone'
import { getGuitarVoicing } from '../theory/chords'
import {
  computeStrumEvents,
  getActiveChordForStep,
  getPatternById,
  isChordChangeStep,
} from '../theory/patterns'
import type { LoopConfig, PlayheadPosition } from '../types/looper'
import { getGuitarSamplesBaseUrl, GUITAR_SAMPLE_URLS } from './guitarSamples'

export class AcousticGuitarEngine {
  private sampler: Tone.Sampler | null = null
  private chuckSynth: Tone.NoiseSynth | null = null
  private chuckFilter: Tone.Filter | null = null
  private eq: Tone.EQ3 | null = null
  private compressor: Tone.Compressor | null = null
  private reverb: Tone.Reverb | null = null
  private volumeNode: Tone.Volume | null = null
  private limiter: Tone.Limiter | null = null

  private loadPromise: Promise<void> | null = null
  private repeatEventId: number | null = null
  private totalStep = 0
  private config: LoopConfig
  private onPlayhead: (pos: PlayheadPosition) => void

  constructor(initialConfig: LoopConfig, onPlayhead: (pos: PlayheadPosition) => void) {
    this.config = { ...initialConfig, bars: [...initialConfig.bars] }
    this.onPlayhead = onPlayhead
  }

  /** Initialize audio nodes and load acoustic guitar samples. */
  async init(): Promise<void> {
    if (this.loadPromise) return this.loadPromise

    this.loadPromise = (async () => {
      this.limiter = new Tone.Limiter(-1).toDestination()
      this.volumeNode = new Tone.Volume(this.config.volumeDb).connect(this.limiter)
      this.reverb = new Tone.Reverb({ decay: 1.15, wet: 0.16 }).connect(this.volumeNode)
      this.compressor = new Tone.Compressor({
        threshold: -18,
        ratio: 2.5,
        attack: 0.01,
        release: 0.15,
      }).connect(this.reverb)
      this.eq = new Tone.EQ3({
        low: 1.0,
        mid: -1.5,
        high: 1.8,
        lowFrequency: 220,
        highFrequency: 3200,
      }).connect(this.compressor)

      this.chuckFilter = new Tone.Filter({
        type: 'bandpass',
        frequency: 1150,
        Q: 1.1,
      }).connect(this.eq)

      this.chuckSynth = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: {
          attack: 0.002,
          decay: 0.045,
          sustain: 0,
          release: 0.02,
        },
      }).connect(this.chuckFilter)

      this.sampler = new Tone.Sampler({
        urls: GUITAR_SAMPLE_URLS,
        baseUrl: getGuitarSamplesBaseUrl(),
        attack: 0.004,
        release: 0.35,
      }).connect(this.eq)

      await Tone.loaded()
    })()

    return this.loadPromise
  }

  updateConfig(next: LoopConfig): void {
    this.config = {
      ...next,
      bars: next.bars.map((slot) => [slot[0], slot[1]]),
    }

    const transport = Tone.getTransport()
    transport.bpm.value = this.config.bpm

    if (this.volumeNode) {
      this.volumeNode.volume.value = this.config.volumeDb
    }
  }

  async start(): Promise<void> {
    await Tone.start()
    await this.init()

    const transport = Tone.getTransport()
    transport.stop()
    transport.position = 0
    transport.bpm.value = this.config.bpm
    this.totalStep = 0

    if (this.repeatEventId !== null) {
      transport.clear(this.repeatEventId)
    }

    this.repeatEventId = transport.scheduleRepeat((time) => {
      this.handleStep(time)
    }, '16n')

    transport.start('+0.04')
  }

  stop(): void {
    const transport = Tone.getTransport()
    transport.stop()
    if (this.repeatEventId !== null) {
      transport.clear(this.repeatEventId)
      this.repeatEventId = null
    }
    this.sampler?.releaseAll(Tone.now())
    this.totalStep = 0
    this.onPlayhead({ bar: 0, step: 0, isPlaying: false })
  }

  /** Play a single quick down-strum of a chord (for chord picker preview). */
  async previewChord(symbol: string): Promise<void> {
    await Tone.start()
    await this.init()
    const voicing = getGuitarVoicing(symbol)
    if (!voicing || !this.sampler) return

    const now = Tone.now() + 0.02
    this.sampler.releaseAll(now)
    const events = computeStrumEvents(voicing, { kind: 'down', velocity: 0.84 }, now, this.config.bpm)
    for (const ev of events) {
      if (ev.type === 'note' && ev.note) {
        this.sampler.triggerAttackRelease(ev.note, ev.duration, ev.time, ev.velocity)
      }
    }
  }

  private handleStep(time: number): void {
    const barCount = this.config.barCount
    const barIndex = Math.floor(this.totalStep / 16) % barCount
    const stepIndex = this.totalStep % 16
    this.totalStep += 1

    Tone.getDraw().schedule(() => {
      this.onPlayhead({ bar: barIndex, step: stepIndex, isPlaying: true })
    }, time)

    const barSlot = this.config.bars[barIndex]
    if (!barSlot) return

    const chordSymbol = getActiveChordForStep(barSlot, stepIndex)
    if (!chordSymbol) {
      if (stepIndex === 0 || stepIndex === 8) {
        this.sampler?.releaseAll(time)
      }
      return
    }

    const pattern = getPatternById(this.config.patternId)
    let step = pattern.steps[stepIndex]

    // Ensure a split-bar chord change in sparse patterns (like Let Ring) still strums on beat 3
    if (!step && isChordChangeStep(barSlot, stepIndex)) {
      step = { kind: 'down', velocity: 0.82 }
    }
    if (!step) return

    const voicing = getGuitarVoicing(chordSymbol)
    if (!voicing || !this.sampler) return

    if (isChordChangeStep(barSlot, stepIndex) || step.kind === 'chuck') {
      this.sampler.releaseAll(time)
    }

    const events = computeStrumEvents(voicing, step, time, this.config.bpm)
    for (const ev of events) {
      if (ev.type === 'chuck') {
        this.chuckSynth?.triggerAttackRelease(ev.duration, ev.time, ev.velocity * 0.55)
      } else if (ev.note) {
        this.sampler.triggerAttackRelease(ev.note, ev.duration, ev.time, ev.velocity)
      }
    }
  }

  dispose(): void {
    this.stop()
    this.sampler?.dispose()
    this.chuckSynth?.dispose()
    this.chuckFilter?.dispose()
    this.eq?.dispose()
    this.compressor?.dispose()
    this.reverb?.dispose()
    this.volumeNode?.dispose()
    this.limiter?.dispose()
  }
}

import * as Tone from 'tone'
import { getGuitarVoicing } from '../theory/chords'
import {
  computeStrumEvents,
  getActiveChordForStep,
  getPatternById,
  getPatternStepsForTimeSignature,
  isChordChangeStep,
} from '../theory/patterns'
import { getTimeSignatureSpec } from '../theory/timeSignatures'
import type { BarCustomStep, LoopConfig, PlayheadPosition } from '../types/looper'
import { getGuitarSamplesBaseUrl, GUITAR_SAMPLE_URLS } from './guitarSamples'

export class AcousticGuitarEngine {
  private sampler: Tone.Sampler | null = null
  private chuckSynth: Tone.NoiseSynth | null = null
  private chuckFilter: Tone.Filter | null = null
  private eq: Tone.EQ3 | null = null
  private toneFilter: Tone.Filter | null = null
  private compressor: Tone.Compressor | null = null
  private delay: Tone.FeedbackDelay | null = null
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
      this.reverb = new Tone.Reverb({ decay: 1.25, wet: this.config.reverbWet }).connect(this.volumeNode)
      this.delay = new Tone.FeedbackDelay({
        delayTime: this.config.delayTimeMs / 1000,
        feedback: this.config.delayFeedback,
        wet: this.config.delayWet,
      }).connect(this.reverb)
      this.compressor = new Tone.Compressor({
        threshold: -18,
        ratio: 2.5,
        attack: 0.012,
        release: 0.16,
      }).connect(this.delay)
      this.toneFilter = new Tone.Filter({
        type: 'lowpass',
        frequency: 3200,
        rolloff: -12,
        Q: 0.5,
      }).connect(this.compressor)
      this.eq = new Tone.EQ3({
        low: 2.2,
        mid: 0.3,
        high: -2.6,
        lowFrequency: 240,
        highFrequency: 3000,
      }).connect(this.toneFilter)

      this.chuckFilter = new Tone.Filter({
        type: 'bandpass',
        frequency: 1050,
        Q: 1.1,
      }).connect(this.eq)

      this.chuckSynth = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: {
          attack: 0.003,
          decay: 0.045,
          sustain: 0,
          release: 0.02,
        },
      }).connect(this.chuckFilter)

      this.sampler = new Tone.Sampler({
        urls: GUITAR_SAMPLE_URLS,
        baseUrl: getGuitarSamplesBaseUrl(),
        attack: 0.012,
        release: 0.4,
      }).connect(this.eq)

      this.applyToneSettings()

      await Tone.loaded()
    })()

    return this.loadPromise
  }

  updateConfig(next: LoopConfig): void {
    const prevTimeSignature = this.config.timeSignature
    this.config = {
      ...next,
      bars: next.bars.map((slot) => [slot[0], slot[1]]),
      barOverrides: next.barOverrides?.map((bar) => (bar ? [...bar] : null)),
    }

    const spec = getTimeSignatureSpec(this.config.timeSignature)
    const transport = Tone.getTransport()
    transport.bpm.value = this.config.bpm * spec.bpmMultiplier

    if (prevTimeSignature !== this.config.timeSignature && this.repeatEventId !== null) {
      transport.clear(this.repeatEventId)
      this.totalStep = 0
      this.repeatEventId = transport.scheduleRepeat((time) => {
        this.handleStep(time)
      }, spec.stepDivision)
    }

    if (this.volumeNode) {
      this.volumeNode.volume.rampTo(this.config.volumeDb, 0.04)
    }

    this.applyToneSettings()
  }

  private getBaseToneCutoff(): number {
    const t = Math.max(0, Math.min(100, this.config.tone)) / 100
    // Exponential sweep from warm 1.8 kHz up to open 9.5 kHz (tone=30 -> ~2.9 kHz)
    return 1800 * Math.pow(9500 / 1800, t)
  }

  private applyToneSettings(): void {
    const t = Math.max(0, Math.min(100, this.config.tone)) / 100

    if (this.toneFilter) {
      this.toneFilter.frequency.rampTo(this.getBaseToneCutoff(), 0.05)
    }

    if (this.eq) {
      this.eq.low.rampTo(3.0 - t * 2.5, 0.05)
      this.eq.mid.rampTo(0.8 - t * 1.8, 0.05)
      this.eq.high.rampTo(-4.5 + t * 6.5, 0.05)
    }

    if (this.reverb) {
      this.reverb.wet.rampTo(Math.max(0, Math.min(0.45, this.config.reverbWet)), 0.05)
    }

    if (this.delay) {
      this.delay.delayTime.rampTo(Math.max(80, Math.min(600, this.config.delayTimeMs)) / 1000, 0.05)
      this.delay.feedback.rampTo(Math.max(0, Math.min(0.7, this.config.delayFeedback)), 0.05)
      this.delay.wet.rampTo(Math.max(0, Math.min(0.5, this.config.delayWet)), 0.05)
    }
  }

  async start(): Promise<void> {
    await Tone.start()
    await this.init()

    const spec = getTimeSignatureSpec(this.config.timeSignature)
    const transport = Tone.getTransport()
    transport.stop()
    transport.position = 0
    transport.bpm.value = this.config.bpm * spec.bpmMultiplier
    this.totalStep = 0

    if (this.repeatEventId !== null) {
      transport.clear(this.repeatEventId)
    }

    this.repeatEventId = transport.scheduleRepeat((time) => {
      this.handleStep(time)
    }, spec.stepDivision)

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
    const spec = getTimeSignatureSpec(this.config.timeSignature)
    const barCount = this.config.barCount
    const barIndex = Math.floor(this.totalStep / spec.stepsPerBar) % barCount
    const stepIndex = this.totalStep % spec.stepsPerBar
    this.totalStep += 1

    Tone.getDraw().schedule(() => {
      this.onPlayhead({ bar: barIndex, step: stepIndex, isPlaying: true })
    }, time)

    const barSlot = this.config.bars[barIndex]
    if (!barSlot) return

    const customBar = this.config.barOverrides?.[barIndex] ?? null
    const chordSymbol = getActiveChordForStep(barSlot, stepIndex, spec.splitStep)
    let step: BarCustomStep | null

    if (customBar) {
      step = customBar[stepIndex] ?? null
    } else {
      if (!chordSymbol) {
        if (stepIndex === 0 || stepIndex === spec.splitStep) {
          this.sampler?.releaseAll(time)
        }
        return
      }
      const pattern = getPatternById(this.config.patternId)
      const patternSteps = getPatternStepsForTimeSignature(pattern, spec.id)
      step = patternSteps[stepIndex] ?? null
      // Ensure a split-bar chord change in sparse patterns (like Let Ring) still strums on the second half
      if (!step && isChordChangeStep(barSlot, stepIndex, spec.splitStep)) {
        step = { kind: 'down', velocity: 0.82 }
      }
    }

    if (!step || !this.sampler) return

    let voicing: string[] = []
    if (step.kind !== 'note') {
      const resolved = getGuitarVoicing(chordSymbol)
      if (!resolved) return
      voicing = resolved
    }

    if (isChordChangeStep(barSlot, stepIndex, spec.splitStep) || step.kind === 'chuck') {
      this.sampler.releaseAll(time)
    }

    const humanize = Math.max(0, Math.min(100, this.config.humanize)) / 100

    if (this.toneFilter && humanize > 0) {
      const toneDrift = 1 + (Math.random() - 0.5) * 0.48 * humanize
      this.toneFilter.frequency.setValueAtTime(this.getBaseToneCutoff() * toneDrift, time)
    }

    const events = computeStrumEvents(
      voicing,
      step,
      time,
      this.config.bpm,
      Math.random,
      humanize,
    )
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
    this.toneFilter?.dispose()
    this.compressor?.dispose()
    this.delay?.dispose()
    this.reverb?.dispose()
    this.volumeNode?.dispose()
    this.limiter?.dispose()
  }
}

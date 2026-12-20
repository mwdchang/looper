export type ChordSymbol = string

export type TimeSignature = '4/4' | '3/4' | '6/8' | '12/8'

/**
 * A single bar.
 * - `[chord, null]` plays one chord for the full bar.
 * - `[chordA, chordB]` splits the bar into two half-bar chords.
 * - `[null, null]` is a rest bar.
 */
export type BarSlot = [ChordSymbol | null, ChordSymbol | null]

export type StrumKind = 'down' | 'up' | 'chuck' | 'bass' | 'arp'

export interface StrumStep {
  kind: StrumKind
  /** Velocity from 0 to 1 */
  velocity: number
  /** For 'arp', index into the non-bass voicing strings (0 = lowest upper string). */
  arpIndex?: number
  /**
   * For 'arp', select a chord tone by degree instead of string index:
   * 0 = root, 1 = third (or suspended tone), 2 = fifth, 3 = seventh.
   */
  arpDegree?: number
  /** For chord-degree 'arp', raise the selected tone by this many octaves. */
  arpOctave?: number
}

export interface CustomNoteStep {
  kind: 'note'
  /** Explicit Tone.js note name such as 'E3', 'G#4', 'C4' */
  note: string
  /** Velocity from 0 to 1 */
  velocity: number
}

export type BarCustomStep = StrumStep | CustomNoteStep

/** Optional 16-step per-bar override replacing the global strum pattern for that bar. */
export type BarCustomPattern = (BarCustomStep | null)[]

export interface StrumPattern {
  id: string
  name: string
  description: string
  /** 16 sixteenth-note steps per 4/4 bar */
  steps: (StrumStep | null)[]
}

export interface LoopConfig {
  bpm: number
  timeSignature: TimeSignature
  barCount: 4 | 8 | 16
  bars: BarSlot[]
  patternId: string
  volumeDb: number
  /** 0 = darkest/warmest, 100 = brightest */
  tone: number
  /** Room reverb wet mix from 0 to 0.45 */
  reverbWet: number
  /** Delay time in milliseconds from 80 to 600 */
  delayTimeMs: number
  /** Delay feedback from 0 to 0.7 */
  delayFeedback: number
  /** Delay wet mix from 0 to 0.5 */
  delayWet: number
  /** 0 = quantized/robotic, 100 = loose human timing & tone variation */
  humanize: number
  /** Optional per-bar strumming or explicit note overrides, indexed by bar */
  barOverrides?: (BarCustomPattern | null)[]
}

export interface PlayheadPosition {
  bar: number
  step: number
  isPlaying: boolean
}

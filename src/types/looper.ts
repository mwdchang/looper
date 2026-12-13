export type ChordSymbol = string

/**
 * A single bar in 4/4 time.
 * - `[chord, null]` plays one chord for the full bar.
 * - `[chordA, chordB]` splits the bar into two half-bar chords (beats 1-2 and 3-4).
 * - `[null, null]` is a rest bar.
 */
export type BarSlot = [ChordSymbol | null, ChordSymbol | null]

export type StrumKind = 'down' | 'up' | 'chuck' | 'bass' | 'arp'

export interface StrumStep {
  kind: StrumKind
  /** Velocity from 0 to 1 */
  velocity: number
  /** For 'arp', index from the top/treble or bottom of the voicing (0 = lowest non-bass, etc.) */
  arpIndex?: number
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
  barCount: 4 | 8 | 16
  bars: BarSlot[]
  patternId: string
  volumeDb: number
  /** 0 = darkest/warmest, 100 = brightest */
  tone: number
  /** Room reverb wet mix from 0 to 0.45 */
  reverbWet: number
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

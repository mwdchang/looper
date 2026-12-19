import type { BarCustomStep, BarSlot, ChordSymbol, StrumPattern, StrumStep, TimeSignature } from '../types/looper'
import { getChordTone } from './chords'

const d = (velocity = 0.8): StrumStep => ({ kind: 'down', velocity })
const u = (velocity = 0.6): StrumStep => ({ kind: 'up', velocity })
const x = (velocity = 0.72): StrumStep => ({ kind: 'chuck', velocity })
const b = (velocity = 0.85): StrumStep => ({ kind: 'bass', velocity })
const a = (arpIndex: number, velocity = 0.68): StrumStep => ({
  kind: 'arp',
  arpIndex,
  velocity,
})
const ad = (arpDegree: number, velocity = 0.68, arpOctave = 0): StrumStep => ({
  kind: 'arp',
  arpDegree,
  arpOctave,
  velocity,
})

export const STRUM_PATTERNS: StrumPattern[] = [
  {
    id: 'campfire',
    name: 'Campfire Strum',
    description: 'Classic acoustic D - D U - U D U groove',
    // 16th steps:  0     1     2     3     4     5     6     7     8     9     10    11    12    13    14    15
    // Beat:        1     .     &     .     2     .     &     .     3     .     &     .     4     .     &     .
    steps: [d(0.88), null, null, null, d(0.76), null, u(0.58), null, null, null, u(0.62), null, d(0.8), null, u(0.6), null],
  },
  {
    id: 'pop-8ths',
    name: 'Pop 8ths',
    description: 'Steady driving 8th-note strums with backbeat accents',
    steps: [d(0.82), null, u(0.52), null, d(0.92), null, u(0.55), null, d(0.8), null, u(0.52), null, d(0.92), null, u(0.58), null],
  },
  {
    id: 'percussive',
    name: 'Percussive Groove',
    description: 'Acoustic strums with muted palm chucks on 2 & 4',
    steps: [d(0.88), null, null, null, x(0.78), null, u(0.62), null, null, null, u(0.64), null, x(0.82), null, u(0.6), null],
  },
  {
    id: 'arpeggio',
    name: 'Fingerpicked',
    description: 'Warm Travis-style bass and treble string arpeggio',
    steps: [b(0.88), null, a(1, 0.66), null, a(2, 0.7), null, a(3, 0.72), null, b(0.82), null, a(2, 0.66), null, a(3, 0.72), null, a(1, 0.64), null],
  },
  {
    id: 'ramparts-roll',
    name: 'Ramparts Roll',
    description: 'Rising triad roll — bass, 3rd, 5th, root octave — inspired by “Ramparts”',
    // 16th steps:  0     1     2     3     4     5     6     7     8     9     10    11    12    13    14    15
    // Beat:        1     .     .     .     2     .     .     .     3     .     .     .     4     .     .     .
    steps: [b(0.88), null, null, null, ad(1, 0.66), null, null, null, ad(2, 0.7), null, null, null, ad(0, 0.72, 1), null, null, null],
  },
  {
    id: 'let-ring',
    name: 'Let Ring',
    description: 'Open sustained down-strum on each chord change',
    steps: [d(0.86), null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
  },
]

export function getPatternById(id: string): StrumPattern {
  return STRUM_PATTERNS.find((p) => p.id === id) ?? STRUM_PATTERNS[0]
}

const COMPOUND_PATTERNS: Record<string, (StrumStep | null)[]> = {
  campfire: [d(0.88), null, u(0.58), d(0.76), null, u(0.6), d(0.82), null, u(0.58), d(0.78), null, u(0.6)],
  'pop-8ths': [d(0.86), u(0.54), u(0.56), d(0.84), u(0.54), u(0.56), d(0.86), u(0.54), u(0.56), d(0.84), u(0.54), u(0.58)],
  percussive: [d(0.88), null, u(0.6), x(0.78), null, u(0.62), d(0.84), null, u(0.6), x(0.8), null, u(0.62)],
  arpeggio: [b(0.88), a(1, 0.66), a(2, 0.7), a(3, 0.72), a(2, 0.66), a(1, 0.64), b(0.82), a(1, 0.66), a(2, 0.7), a(3, 0.72), a(2, 0.66), a(1, 0.64)],
  'ramparts-roll': [b(0.88), ad(1, 0.66), ad(2, 0.7), b(0.82), ad(1, 0.66), ad(0, 0.72, 1), b(0.88), ad(1, 0.66), ad(2, 0.7), b(0.82), ad(1, 0.66), ad(0, 0.72, 1)],
  'let-ring': [d(0.86), null, null, null, null, null, null, null, null, null, null, null],
}

/**
 * Return a bar's step array adapted to the active time signature.
 */
export function getPatternStepsForTimeSignature(
  pattern: StrumPattern,
  timeSignature: TimeSignature = '4/4',
): (StrumStep | null)[] {
  if (timeSignature === '4/4') {
    return pattern.steps
  }
  if (timeSignature === '3/4') {
    return pattern.steps.slice(0, 12)
  }
  const compound = COMPOUND_PATTERNS[pattern.id] ?? COMPOUND_PATTERNS.campfire
  return timeSignature === '6/8' ? compound.slice(0, 6) : compound
}

/**
 * Determine which chord should sound at a given step index in a bar.
 * For split bars (`[chordA, chordB]`), steps `0..splitStep-1` play `chordA` and `splitStep..` play `chordB`.
 */
export function getActiveChordForStep(
  bar: BarSlot,
  stepIndex: number,
  splitStep = 8,
): ChordSymbol | null {
  if (stepIndex >= splitStep && bar[1]) {
    return bar[1]
  }
  return bar[0]
}

/**
 * Check if a step is the first step of a chord change (step 0, or splitStep on a split bar).
 * Used to force a clean down-strum on split-bar chord changes in sparse patterns like "Let Ring".
 */
export function isChordChangeStep(
  bar: BarSlot,
  stepIndex: number,
  splitStep = 8,
): boolean {
  if (stepIndex === 0) return bar[0] !== null
  if (stepIndex === splitStep) return bar[1] !== null
  return false
}

export interface ScheduledGuitarEvent {
  type: 'note' | 'chuck'
  note?: string
  time: number
  velocity: number
  duration: number
}

/**
 * Expand a single StrumStep into individual string-pick / strum / chuck events
 * with directional stagger and subtle humanization.
 */
export function computeStrumEvents(
  voicing: string[],
  step: BarCustomStep,
  baseTime: number,
  bpm: number,
  randomFn: () => number = Math.random,
  humanize = 0.35,
): ScheduledGuitarEvent[] {
  const h = Math.max(0, Math.min(1, humanize))
  const beatDuration = 60 / Math.max(40, bpm)
  const jitter = () => (randomFn() - 0.5) * 0.032 * h // up to ±16 ms at 100%
  const velJitter = () => (randomFn() - 0.5) * 0.34 * h // up to ±0.17 at 100%
  const spreadFactor = Math.max(0.35, 1 + (randomFn() - 0.5) * 0.8 * h) // up to ±40% strum speed variation

  if (step.kind === 'note') {
    return [
      {
        type: 'note',
        note: step.note,
        time: Math.max(0, baseTime + jitter()),
        velocity: clamp01(step.velocity + velJitter()),
        duration: beatDuration * 1.5,
      },
    ]
  }

  if (voicing.length === 0) return []

  if (step.kind === 'chuck') {
    return [
      {
        type: 'chuck',
        time: Math.max(0, baseTime + jitter()),
        velocity: clamp01(step.velocity + velJitter()),
        duration: 0.05,
      },
    ]
  }

  if (step.kind === 'bass') {
    return [
      {
        type: 'note',
        note: voicing[0],
        time: Math.max(0, baseTime + jitter()),
        velocity: clamp01(step.velocity + velJitter()),
        duration: beatDuration * 1.8,
      },
    ]
  }

  if (step.kind === 'arp') {
    let note: string | null
    if (step.arpDegree !== undefined) {
      note = getChordTone(voicing, step.arpDegree, step.arpOctave ?? 0)
    } else {
      const upperStrings = voicing.length > 1 ? voicing.slice(1) : voicing
      const idx = Math.min(step.arpIndex ?? 0, upperStrings.length - 1)
      note = upperStrings[idx]
    }
    if (!note) return []

    return [
      {
        type: 'note',
        note,
        time: Math.max(0, baseTime + jitter()),
        velocity: clamp01(step.velocity + velJitter()),
        duration: beatDuration * 1.4,
      },
    ]
  }

  if (step.kind === 'up') {
    // Up-strums naturally brush the top 3-4 treble strings from high to low
    const topStrings = voicing.slice(-Math.min(4, voicing.length)).reverse()
    const totalSpread = Math.min(0.022, beatDuration * 0.045) * spreadFactor
    const perString = topStrings.length > 1 ? totalSpread / (topStrings.length - 1) : 0

    return topStrings.map((note, idx) => ({
      type: 'note',
      note,
      time: Math.max(0, baseTime + idx * perString + jitter()),
      velocity: clamp01(step.velocity * (1 - idx * 0.05) + velJitter()),
      duration: beatDuration * 1.3,
    }))
  }

  // Down-strum: low-to-high across all sounded strings
  const totalSpread = Math.min(0.032, beatDuration * 0.065) * spreadFactor
  const perString = voicing.length > 1 ? totalSpread / (voicing.length - 1) : 0

  return voicing.map((note, idx) => ({
    type: 'note',
    note,
    time: Math.max(0, baseTime + idx * perString + jitter()),
    velocity: clamp01(step.velocity * (1 - idx * 0.03) + velJitter()),
    duration: beatDuration * 2.2,
  }))
}

function clamp01(value: number): number {
  return Math.max(0.08, Math.min(1, value))
}

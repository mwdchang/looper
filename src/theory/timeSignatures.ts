import type { BarCustomPattern, TimeSignature } from '../types/looper'

export interface TimeSignatureSpec {
  id: TimeSignature
  label: string
  beatsPerBar: number
  stepsPerBeat: number
  stepsPerBar: number
  /** Tone.js Transport subdivision for each step */
  stepDivision: '16n' | '8n'
  /** Multiplier from beat BPM to Tone.js quarter-note BPM (1.5 for compound 8th meters) */
  bpmMultiplier: number
  /** Step index where a split bar switches to its second chord */
  splitStep: number
}

export const TIME_SIGNATURES: TimeSignatureSpec[] = [
  {
    id: '4/4',
    label: '4/4',
    beatsPerBar: 4,
    stepsPerBeat: 4,
    stepsPerBar: 16,
    stepDivision: '16n',
    bpmMultiplier: 1,
    splitStep: 8,
  },
  {
    id: '3/4',
    label: '3/4',
    beatsPerBar: 3,
    stepsPerBeat: 4,
    stepsPerBar: 12,
    stepDivision: '16n',
    bpmMultiplier: 1,
    splitStep: 6,
  },
  {
    id: '6/8',
    label: '6/8',
    beatsPerBar: 2,
    stepsPerBeat: 3,
    stepsPerBar: 6,
    stepDivision: '8n',
    bpmMultiplier: 1.5,
    splitStep: 3,
  },
  {
    id: '12/8',
    label: '12/8',
    beatsPerBar: 4,
    stepsPerBeat: 3,
    stepsPerBar: 12,
    stepDivision: '8n',
    bpmMultiplier: 1.5,
    splitStep: 6,
  },
]

export function isValidTimeSignature(value: unknown): value is TimeSignature {
  return value === '4/4' || value === '3/4' || value === '6/8' || value === '12/8'
}

export function getTimeSignatureSpec(ts: TimeSignature | undefined): TimeSignatureSpec {
  return TIME_SIGNATURES.find((spec) => spec.id === ts) ?? TIME_SIGNATURES[0]
}

export function resizeBarOverride(
  bar: BarCustomPattern | null | undefined,
  stepsPerBar: number,
): BarCustomPattern | null {
  if (!Array.isArray(bar)) return null
  const result: BarCustomPattern = Array(stepsPerBar).fill(null)
  for (let i = 0; i < Math.min(bar.length, stepsPerBar); i++) {
    const step = bar[i]
    result[i] = step ? { ...step } : null
  }
  return result
}

import { describe, expect, it } from 'vitest'
import { getChordTone, getGuitarVoicing } from './chords'
import {
  computeStrumEvents,
  getActiveChordForStep,
  getPatternById,
  getPatternStepsForTimeSignature,
} from './patterns'
import { LOOP_PRESETS } from './presets'
import { getTimeSignatureSpec } from './timeSignatures'

describe('getGuitarVoicing', () => {
  it('returns open 6-string voicings for common guitar chords', () => {
    expect(getGuitarVoicing('C')).toEqual(['C3', 'E3', 'G3', 'C4', 'E4'])
    expect(getGuitarVoicing('G')).toEqual(['G2', 'B2', 'D3', 'G3', 'B3', 'G4'])
    expect(getGuitarVoicing('Am7')).toEqual(['A2', 'E3', 'G3', 'C4', 'E4'])
  })

  it('transposes barre voicings for chords outside the open table', () => {
    expect(getGuitarVoicing('Bbmaj7')).toEqual(['A#2', 'F3', 'A3', 'D4', 'F4'])
    expect(getGuitarVoicing('Ebm')).toEqual(['D#3', 'A#3', 'D#4', 'F#4', 'A#4'])
  })
})

describe('getChordTone', () => {
  it('rolls the 3rd, 5th and octave above the bass for Ramparts chords', () => {
    const csharpMinor = getGuitarVoicing('C#m')!
    expect(getChordTone(csharpMinor, 0)).toBe('C#4')
    expect(getChordTone(csharpMinor, 1)).toBe('E4')
    expect(getChordTone(csharpMinor, 2)).toBe('G#4')
    expect(getChordTone(csharpMinor, 0, 1)).toBe('C#5')

    const bMajor = getGuitarVoicing('B')!
    expect(getChordTone(bMajor, 1)).toBe('D#4')
    expect(getChordTone(bMajor, 2)).toBe('F#4')
    expect(getChordTone(bMajor, 0, 1)).toBe('B4')

    const aMajor = getGuitarVoicing('A')!
    expect(getChordTone(aMajor, 1)).toBe('C#4')
    expect(getChordTone(aMajor, 2)).toBe('E4')
    expect(getChordTone(aMajor, 0, 1)).toBe('A4')
  })
})

describe('getActiveChordForStep', () => {
  it('returns the single chord across all 16 steps for a full bar', () => {
    expect(getActiveChordForStep(['G', null], 0)).toBe('G')
    expect(getActiveChordForStep(['G', null], 12)).toBe('G')
  })

  it('switches to the second chord on step 8 for split bars', () => {
    expect(getActiveChordForStep(['D', 'A'], 7)).toBe('D')
    expect(getActiveChordForStep(['D', 'A'], 8)).toBe('A')
  })
})

describe('computeStrumEvents', () => {
  const voicing = ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4']
  const fixedRandom = () => 0.5

  it('staggers down-strums from lowest to highest string', () => {
    const events = computeStrumEvents(voicing, { kind: 'down', velocity: 0.8 }, 1.0, 100, fixedRandom)
    expect(events.map((e) => e.note)).toEqual(voicing)
    for (let i = 1; i < events.length; i++) {
      expect(events[i].time).toBeGreaterThan(events[i - 1].time)
    }
  })

  it('brushes up-strums from highest to lowest across top 4 strings', () => {
    const events = computeStrumEvents(voicing, { kind: 'up', velocity: 0.6 }, 1.0, 100, fixedRandom)
    expect(events.map((e) => e.note)).toEqual(['E4', 'B3', 'G#3', 'E3'])
    for (let i = 1; i < events.length; i++) {
      expect(events[i].time).toBeGreaterThan(events[i - 1].time)
    }
  })

  it('plays an explicit note step even without a chord voicing', () => {
    const events = computeStrumEvents([], { kind: 'note', note: 'G#4', velocity: 0.8 }, 1.0, 100, fixedRandom)
    expect(events).toHaveLength(1)
    expect(events[0].type).toBe('note')
    expect(events[0].note).toBe('G#4')
  })

  it('keeps string-index arp steps working', () => {
    const events = computeStrumEvents(voicing, { kind: 'arp', arpIndex: 2, velocity: 0.7 }, 1.0, 100, fixedRandom)
    expect(events).toHaveLength(1)
    expect(events[0].note).toBe('G#3')
  })

  it('resolves chord-degree arp steps in the octave above the bass', () => {
    const aMajor = ['A2', 'E3', 'A3', 'C#4', 'E4']
    const events = computeStrumEvents(
      aMajor,
      { kind: 'arp', arpDegree: 0, arpOctave: 1, velocity: 0.7 },
      1.0,
      100,
      fixedRandom,
    )
    expect(events).toHaveLength(1)
    expect(events[0].note).toBe('A4')
  })
})

describe('Ramparts Roll pattern', () => {
  it('rolls bass, 3rd, 5th and root octave for each chord', () => {
    const pattern = getPatternById('ramparts-roll')
    const expected: Record<string, string[]> = {
      'C#m': ['C#3', 'E4', 'G#4', 'C#5'],
      B: ['B2', 'D#4', 'F#4', 'B4'],
      A: ['A2', 'C#4', 'E4', 'A4'],
    }

    for (const [chord, notes] of Object.entries(expected)) {
      const voicing = getGuitarVoicing(chord)!
      const played = [0, 4, 8, 12].map((stepIndex) => {
        const step = pattern.steps[stepIndex]!
        return computeStrumEvents(voicing, step, 0, 100, () => 0.5, 0)[0]?.note
      })
      expect(played).toEqual(notes)
    }
  })
})

describe('Maggot Brain preset', () => {
  it('defines 12/8 compound arpeggio custom bar overrides for Em, D, Bm, and C', () => {
    const preset = LOOP_PRESETS.find((p) => p.id === 'maggot-brain')!
    expect(preset).toBeDefined()
    expect(preset.timeSignature).toBe('12/8')
    expect(preset.barOverrides).toHaveLength(4)

    const expected: string[][] = [
      ['E2', 'B2', 'E3', 'G3', 'B3', 'E4', 'B3', 'G3', 'E3', 'B2', 'E3', 'G3'],
      ['D3', 'A3', 'D4', 'F#4', 'A4', 'F#4', 'D4', 'A3', 'D4', 'F#4', 'D4', 'A3'],
      ['B2', 'F#3', 'B3', 'D4', 'F#4', 'D4', 'B3', 'F#3', 'B3', 'D4', 'B3', 'F#3'],
      ['C3', 'G3', 'C4', 'E4', 'G4', 'E4', 'C4', 'G3', 'C4', 'E4', 'C4', 'G3'],
    ]

    preset.barOverrides!.forEach((bar, barIndex) => {
      expect(bar).toHaveLength(12)
      const played = bar!.map((step) => {
        return computeStrumEvents([], step!, 0, preset.bpm, () => 0.5, 0)[0]?.note
      })
      expect(played).toEqual(expected[barIndex])
    })
  })
})

describe('Time signatures', () => {
  it('exposes step counts and beat multipliers for 4/4, 3/4, 6/8, and 12/8', () => {
    expect(getTimeSignatureSpec('4/4')).toMatchObject({ stepsPerBar: 16, beatsPerBar: 4, stepsPerBeat: 4, bpmMultiplier: 1 })
    expect(getTimeSignatureSpec('3/4')).toMatchObject({ stepsPerBar: 12, beatsPerBar: 3, stepsPerBeat: 4, bpmMultiplier: 1 })
    expect(getTimeSignatureSpec('6/8')).toMatchObject({ stepsPerBar: 6, beatsPerBar: 2, stepsPerBeat: 3, bpmMultiplier: 1.5 })
    expect(getTimeSignatureSpec('12/8')).toMatchObject({ stepsPerBar: 12, beatsPerBar: 4, stepsPerBeat: 3, bpmMultiplier: 1.5 })
  })

  it('adapts global strum patterns to each time signature length', () => {
    const campfire = getPatternById('campfire')
    expect(getPatternStepsForTimeSignature(campfire, '4/4')).toHaveLength(16)
    expect(getPatternStepsForTimeSignature(campfire, '3/4')).toHaveLength(12)
    expect(getPatternStepsForTimeSignature(campfire, '6/8')).toHaveLength(6)
    expect(getPatternStepsForTimeSignature(campfire, '12/8')).toHaveLength(12)
  })

  it('splits bars at the time signature midpoint', () => {
    expect(getActiveChordForStep(['Em', 'D'], 5, 6)).toBe('Em')
    expect(getActiveChordForStep(['Em', 'D'], 6, 6)).toBe('D')
  })
})

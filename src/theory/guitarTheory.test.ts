import { describe, expect, it } from 'vitest'
import { getGuitarVoicing } from './chords'
import {
  computeStrumEvents,
  getActiveChordForStep,
  getPatternById,
  getPatternStepsForTimeSignature,
} from './patterns'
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

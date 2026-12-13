import { describe, expect, it } from 'vitest'
import { getGuitarVoicing } from './chords'
import { computeStrumEvents, getActiveChordForStep } from './patterns'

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
})

const CHROMATIC_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

const ENHARMONIC_MAP: Record<string, string> = {
  Db: 'C#',
  Eb: 'D#',
  Fb: 'E',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#',
  Cb: 'B',
  'E#': 'F',
  'B#': 'C',
}

export const CHORD_ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const

export const CHORD_QUALITIES = [
  { id: '', label: 'Maj' },
  { id: 'm', label: 'Min' },
  { id: '7', label: '7' },
  { id: 'maj7', label: 'Maj7' },
  { id: 'm7', label: 'm7' },
  { id: 'sus2', label: 'sus2' },
  { id: 'sus4', label: 'sus4' },
  { id: 'add9', label: 'add9' },
] as const

/**
 * Handcrafted open & ergonomic 6-string guitar voicings (ordered low-to-high).
 * Only sounded strings are included so strums sound natural.
 */
const OPEN_VOICINGS: Record<string, string[]> = {
  // Major open & common shapes
  C: ['C3', 'E3', 'G3', 'C4', 'E4'],
  D: ['D3', 'A3', 'D4', 'F#4'],
  E: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'],
  F: ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'],
  G: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'],
  A: ['A2', 'E3', 'A3', 'C#4', 'E4'],
  B: ['B2', 'F#3', 'B3', 'D#4', 'F#4'],
  Bb: ['A#2', 'F3', 'A#3', 'D4', 'F4'],

  // Minor open shapes
  Am: ['A2', 'E3', 'A3', 'C4', 'E4'],
  Bm: ['B2', 'F#3', 'B3', 'D4', 'F#4'],
  Cm: ['C3', 'G3', 'C4', 'D#4', 'G4'],
  Dm: ['D3', 'A3', 'D4', 'F4'],
  Em: ['E2', 'B2', 'E3', 'G3', 'B3', 'E4'],
  Fm: ['F2', 'C3', 'F3', 'G#3', 'C4', 'F4'],
  Gm: ['G2', 'D3', 'G3', 'A#3', 'D4', 'G4'],
  'F#m': ['F#2', 'C#3', 'F#3', 'A3', 'C#4', 'F#4'],
  'C#m': ['C#3', 'G#3', 'C#4', 'E4', 'G#4'],

  // Dominant 7th
  C7: ['C3', 'E3', 'A#3', 'C4', 'E4'],
  D7: ['D3', 'A3', 'C4', 'F#4'],
  E7: ['E2', 'B2', 'D3', 'G#3', 'B3', 'E4'],
  F7: ['F2', 'C3', 'D#3', 'A3', 'C4', 'F4'],
  G7: ['G2', 'B2', 'D3', 'G3', 'B3', 'F4'],
  A7: ['A2', 'E3', 'G3', 'C#4', 'E4'],
  B7: ['B2', 'D#3', 'A3', 'B3', 'F#4'],

  // Major 7th
  Cmaj7: ['C3', 'E3', 'G3', 'B3', 'E4'],
  Dmaj7: ['D3', 'A3', 'C#4', 'F#4'],
  Emaj7: ['E2', 'B2', 'D#3', 'G#3', 'B3', 'E4'],
  Fmaj7: ['F2', 'C3', 'E3', 'A3', 'C4', 'E4'],
  Gmaj7: ['G2', 'B2', 'D3', 'G3', 'B3', 'F#4'],
  Amaj7: ['A2', 'E3', 'G#3', 'C#4', 'E4'],

  // Minor 7th
  Am7: ['A2', 'E3', 'G3', 'C4', 'E4'],
  Bm7: ['B2', 'F#3', 'A3', 'D4', 'F#4'],
  Cm7: ['C3', 'G3', 'A#3', 'D#4', 'G4'],
  Dm7: ['D3', 'A3', 'C4', 'F4'],
  Em7: ['E2', 'B2', 'D3', 'G3', 'B3', 'E4'],
  'F#m7': ['F#2', 'C#3', 'E3', 'A3', 'C#4', 'F#4'],
  Gm7: ['G2', 'D3', 'F3', 'A#3', 'D4'],

  // Sus & Add9
  Asus2: ['A2', 'E3', 'A3', 'B3', 'E4'],
  Asus4: ['A2', 'E3', 'A3', 'D4', 'E4'],
  Csus2: ['C3', 'G3', 'C4', 'D4', 'G4'],
  Csus4: ['C3', 'F3', 'G3', 'C4', 'F4'],
  Dsus2: ['D3', 'A3', 'D4', 'E4'],
  Dsus4: ['D3', 'A3', 'D4', 'G4'],
  Esus4: ['E2', 'B2', 'E3', 'A3', 'B3', 'E4'],
  Gsus4: ['G2', 'C3', 'D3', 'G3', 'C4', 'G4'],
  Cadd9: ['C3', 'E3', 'G3', 'D4', 'G4'],
  Gadd9: ['G2', 'B2', 'D3', 'A3', 'B3', 'G4'],
  Dadd9: ['D3', 'A3', 'D4', 'F#4', 'E5'],
}

// MIDI note numbers for E-shape and A-shape barre templates (relative to root pitch class)
const E_BARRE_OFFSETS: Record<string, number[]> = {
  '': [0, 7, 12, 16, 19, 24],
  m: [0, 7, 12, 15, 19, 24],
  '7': [0, 7, 10, 16, 19, 24],
  maj7: [0, 7, 11, 16, 19],
  m7: [0, 7, 10, 15, 19, 24],
  sus4: [0, 7, 12, 17, 19, 24],
  sus2: [0, 7, 12, 14, 19],
  add9: [0, 7, 12, 16, 26],
  dim: [0, 6, 12, 15],
}

const A_BARRE_OFFSETS: Record<string, number[]> = {
  '': [0, 7, 12, 16, 19],
  m: [0, 7, 12, 15, 19],
  '7': [0, 7, 10, 16, 19],
  maj7: [0, 7, 11, 16, 19],
  m7: [0, 7, 10, 15, 19],
  sus4: [0, 7, 12, 17, 19],
  sus2: [0, 7, 12, 14, 19],
  add9: [0, 7, 14, 16, 19],
  dim: [0, 6, 12, 15],
}

export interface ParsedChord {
  root: string
  quality: string
  normalizedSymbol: string
}

/** Normalize a root note like 'Db' -> 'C#' for consistent lookup. */
export function normalizeRoot(root: string): string {
  const formatted = root.charAt(0).toUpperCase() + root.slice(1)
  return ENHARMONIC_MAP[formatted] ?? formatted
}

/** Convert a MIDI number (e.g. 48 -> 'C3') to a Tone.js pitch string. */
export function midiToNoteName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1
  const pitch = CHROMATIC_SHARP[((midi % 12) + 12) % 12]
  return `${pitch}${octave}`
}

/** Convert a note name such as 'C#4' or 'Bb3' to a MIDI number. */
export function noteNameToMidi(note: string): number | null {
  const match = note.trim().match(/^([A-Ga-g])([#b]?)(-?\d+)$/)
  if (!match) return null

  const [, letter, accidental, octave] = match
  const pitch = normalizeRoot(`${letter.toUpperCase()}${accidental}`)
  const pitchIndex = CHROMATIC_SHARP.indexOf(pitch as (typeof CHROMATIC_SHARP)[number])
  if (pitchIndex === -1) return null

  return pitchIndex + (Number(octave) + 1) * 12
}

/**
 * Pick a chord tone from a low-to-high voicing by degree above the bass:
 * 0 = root, 1 = third (or suspended tone), 2 = fifth, 3 = seventh.
 *
 * Tones are resolved in the octave above the bass so arpeggios rise cleanly
 * (e.g. C#m -> C#4, E4, G#4, then C#5 for the root an octave up).
 * `octave` raises the chosen tone further.
 */
export function getChordTone(voicing: string[], degree: number, octave = 0): string | null {
  if (voicing.length === 0) return null

  const midis = voicing.map((note) => noteNameToMidi(note))
  if (midis.some((midi) => midi === null)) return null
  const notes = midis as number[]

  const bassMidi = notes[0]
  const rootPc = ((bassMidi % 12) + 12) % 12

  // Distinct chord tones, ordered by semitones above the root.
  const intervals = Array.from(
    new Set(notes.map((midi) => ((midi - rootPc) % 12 + 12) % 12)),
  ).sort((a, b) => a - b)
  const interval = intervals[Math.max(0, Math.min(degree, intervals.length - 1))]

  // Lowest root above the bass defines the arpeggio's working octave.
  const rootAbove =
    notes
      .filter((midi) => ((midi % 12) + 12) % 12 === rootPc && midi > bassMidi)
      .sort((a, b) => a - b)[0] ?? bassMidi + 12

  const targetPc = (((rootPc + interval) % 12) + 12) % 12
  const voiced = notes
    .filter((midi) => ((midi % 12) + 12) % 12 === targetPc && midi >= rootAbove)
    .sort((a, b) => a - b)[0]

  return midiToNoteName((voiced ?? rootAbove + interval) + octave * 12)
}

/**
 * Parse a chord symbol such as 'Am7', 'F#maj7', 'Bb', or 'Gsus4'.
 * Returns null if the symbol is empty or invalid.
 */
export function parseChordSymbol(raw: string): ParsedChord | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const match = trimmed.match(/^([A-Ga-g])([#b]?)(.*)$/)
  if (!match) return null

  const [, letter, accidental, rest] = match
  const root = normalizeRoot(`${letter.toUpperCase()}${accidental}`)
  if (!CHROMATIC_SHARP.includes(root as (typeof CHROMATIC_SHARP)[number])) {
    return null
  }

  let quality = rest.trim()
  if (quality === 'maj' || quality === 'M') quality = ''
  if (quality === 'min') quality = 'm'
  if (quality === 'min7') quality = 'm7'

  return {
    root,
    quality,
    normalizedSymbol: `${root}${quality}`,
  }
}

function buildBarreVoicing(root: string, quality: string): string[] | null {
  const pitchIndex = CHROMATIC_SHARP.indexOf(root as (typeof CHROMATIC_SHARP)[number])
  if (pitchIndex === -1) return null

  // Pick E-shape (root on E2..B2) for F..B, or A-shape (root on A2..D#3) for Bb..Eb
  const useAShape = pitchIndex >= 0 && pitchIndex <= 4 // C, C#, D, D#, E
  const baseMidi = useAShape ? 45 + ((pitchIndex - 9 + 12) % 12) : 40 + ((pitchIndex - 4 + 12) % 12)
  const offsets = (useAShape ? A_BARRE_OFFSETS : E_BARRE_OFFSETS)[quality]
  if (!offsets) return null

  return offsets.map((offset) => midiToNoteName(baseMidi + offset))
}

/**
 * Resolve a chord symbol to a 6-string guitar voicing (ordered low-to-high).
 * Checks handcrafted open voicings first, then falls back to barre-chord shapes.
 */
export function getGuitarVoicing(symbol: string | null | undefined): string[] | null {
  if (!symbol) return null
  const trimmed = symbol.trim()
  if (OPEN_VOICINGS[trimmed]) {
    return [...OPEN_VOICINGS[trimmed]]
  }

  const parsed = parseChordSymbol(trimmed)
  if (!parsed) return null

  if (OPEN_VOICINGS[parsed.normalizedSymbol]) {
    return [...OPEN_VOICINGS[parsed.normalizedSymbol]]
  }

  return buildBarreVoicing(parsed.root, parsed.quality)
}

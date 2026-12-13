import type { BarCustomPattern, BarSlot, LoopConfig } from '../types/looper'

export interface LoopPreset {
  id: string
  name: string
  bpm: number
  barCount: 4 | 8 | 16
  patternId: string
  bars: BarSlot[]
}

export const LOOP_PRESETS: LoopPreset[] = [
  {
    id: 'pop-classic',
    name: 'Pop Classic (G – D – Em – C)',
    bpm: 96,
    barCount: 4,
    patternId: 'campfire',
    bars: [
      ['G', null],
      ['D', null],
      ['Em', null],
      ['C', null],
    ],
  },
  {
    id: 'indie-folk',
    name: 'Indie Folk (C – G – Am – F)',
    bpm: 88,
    barCount: 4,
    patternId: 'arpeggio',
    bars: [
      ['C', null],
      ['G', null],
      ['Am', null],
      ['F', null],
    ],
  },
  {
    id: 'acoustic-groove',
    name: 'Acoustic Groove (Am7 – D7 – Gmaj7 – Em7)',
    bpm: 98,
    barCount: 4,
    patternId: 'percussive',
    bars: [
      ['Am7', null],
      ['D7', null],
      ['Gmaj7', null],
      ['Em7', null],
    ],
  },
  {
    id: 'split-rock',
    name: 'Split-Bar Drive (Em / G – D – C / D – Em)',
    bpm: 104,
    barCount: 4,
    patternId: 'pop-8ths',
    bars: [
      ['Em', 'G'],
      ['D', null],
      ['C', 'D'],
      ['Em', null],
    ],
  },
  {
    id: 'eight-bar-ballad',
    name: '8-Bar Acoustic Ballad',
    bpm: 82,
    barCount: 8,
    patternId: 'let-ring',
    bars: [
      ['G', null],
      ['D', null],
      ['Em', null],
      ['C', null],
      ['G', null],
      ['D', null],
      ['C', 'D'],
      ['G', null],
    ],
  },
]

const STORAGE_KEY = 'looper.v1.config'
const SAVED_LOOPS_KEY = 'looper.v1.savedLoops'

export interface SavedLoop extends LoopConfig {
  id: string
  name: string
  savedAt: number
}

export function getDefaultConfig(): LoopConfig {
  const first = LOOP_PRESETS[0]
  return {
    bpm: first.bpm,
    barCount: first.barCount,
    bars: padBars(first.bars, 16),
    patternId: first.patternId,
    volumeDb: -3,
    tone: 30,
    reverbWet: 0.2,
    humanize: 35,
    barOverrides: padBarOverrides(undefined, 16),
  }
}

export function padBarOverrides(
  overrides: (BarCustomPattern | null)[] | undefined,
  targetLength = 16,
): (BarCustomPattern | null)[] {
  const result: (BarCustomPattern | null)[] = []
  for (let i = 0; i < targetLength; i++) {
    const item = overrides?.[i]
    result.push(Array.isArray(item) ? item.slice(0, 16) : null)
  }
  return result
}

export function padBars(bars: BarSlot[], targetLength = 16): BarSlot[] {
  const copy: BarSlot[] = bars.map((b) => [b[0], b[1]])
  while (copy.length < targetLength) {
    copy.push(['G', null])
  }
  return copy.slice(0, targetLength)
}

export function loadSavedConfig(): LoopConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return getDefaultConfig()
    const parsed = JSON.parse(raw) as Partial<LoopConfig>
    if (
      typeof parsed.bpm === 'number' &&
      (parsed.barCount === 4 || parsed.barCount === 8 || parsed.barCount === 16) &&
      Array.isArray(parsed.bars) &&
      typeof parsed.patternId === 'string'
    ) {
      return {
        bpm: Math.max(40, Math.min(180, parsed.bpm)),
        barCount: parsed.barCount,
        bars: padBars(parsed.bars, 16),
        patternId: parsed.patternId,
        volumeDb: typeof parsed.volumeDb === 'number' ? parsed.volumeDb : -3,
        tone: typeof parsed.tone === 'number' ? Math.max(0, Math.min(100, parsed.tone)) : 30,
        reverbWet:
          typeof parsed.reverbWet === 'number' ? Math.max(0, Math.min(0.45, parsed.reverbWet)) : 0.2,
        humanize:
          typeof parsed.humanize === 'number' ? Math.max(0, Math.min(100, parsed.humanize)) : 35,
        barOverrides: padBarOverrides(parsed.barOverrides, 16),
      }
    }
  } catch {
    // Ignore malformed localStorage state
  }
  return getDefaultConfig()
}

export function saveConfig(config: LoopConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedLoops(): SavedLoop[] {
  try {
    const raw = localStorage.getItem(SAVED_LOOPS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is SavedLoop => Boolean(item && typeof item.id === 'string' && typeof item.name === 'string'))
      .map((item) => ({
        ...item,
        bpm: Math.max(40, Math.min(180, Number(item.bpm) || 96)),
        barCount: item.barCount === 8 || item.barCount === 16 ? item.barCount : 4,
        bars: padBars(Array.isArray(item.bars) ? item.bars : [], 16),
        patternId: typeof item.patternId === 'string' ? item.patternId : 'campfire',
        volumeDb: typeof item.volumeDb === 'number' ? item.volumeDb : -3,
        tone: typeof item.tone === 'number' ? Math.max(0, Math.min(100, item.tone)) : 30,
        reverbWet: typeof item.reverbWet === 'number' ? Math.max(0, Math.min(0.45, item.reverbWet)) : 0.2,
        humanize: typeof item.humanize === 'number' ? Math.max(0, Math.min(100, item.humanize)) : 35,
        barOverrides: padBarOverrides(item.barOverrides, 16),
      }))
  } catch {
    return []
  }
}

function persistSavedLoops(loops: SavedLoop[]): void {
  try {
    localStorage.setItem(SAVED_LOOPS_KEY, JSON.stringify(loops))
  } catch {
    // Ignore storage quota errors
  }
}

export function saveUserLoop(name: string, config: LoopConfig): SavedLoop[] {
  const trimmed = name.trim()
  if (!trimmed) return loadSavedLoops()

  const existing = loadSavedLoops()
  const now = Date.now()
  const entry: SavedLoop = {
    id: `loop-${now}`,
    name: trimmed,
    savedAt: now,
    bpm: config.bpm,
    barCount: config.barCount,
    bars: padBars(config.bars, 16),
    patternId: config.patternId,
    volumeDb: config.volumeDb,
    tone: config.tone,
    reverbWet: config.reverbWet,
    humanize: config.humanize,
    barOverrides: padBarOverrides(config.barOverrides, 16),
  }

  const sameNameIdx = existing.findIndex((l) => l.name.toLowerCase() === trimmed.toLowerCase())
  const updated =
    sameNameIdx >= 0
      ? existing.map((l, idx) => (idx === sameNameIdx ? { ...entry, id: l.id } : l))
      : [entry, ...existing]

  persistSavedLoops(updated)
  return updated
}

export function deleteUserLoop(id: string): SavedLoop[] {
  const updated = loadSavedLoops().filter((l) => l.id !== id)
  persistSavedLoops(updated)
  return updated
}

import type { BarSlot, LoopConfig } from '../types/looper'

export interface LoopPreset {
  id: string
  name: string
  bpm: number
  barCount: 4 | 8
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

export function getDefaultConfig(): LoopConfig {
  const first = LOOP_PRESETS[0]
  return {
    bpm: first.bpm,
    barCount: first.barCount,
    bars: padBars(first.bars, 8),
    patternId: first.patternId,
    volumeDb: -3,
  }
}

export function padBars(bars: BarSlot[], targetLength = 8): BarSlot[] {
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
      (parsed.barCount === 4 || parsed.barCount === 8) &&
      Array.isArray(parsed.bars) &&
      typeof parsed.patternId === 'string'
    ) {
      return {
        bpm: Math.max(40, Math.min(180, parsed.bpm)),
        barCount: parsed.barCount,
        bars: padBars(parsed.bars, 8),
        patternId: parsed.patternId,
        volumeDb: typeof parsed.volumeDb === 'number' ? parsed.volumeDb : -3,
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

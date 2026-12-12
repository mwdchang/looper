/**
 * Maps Tone.js pitch names to bundled steel-string acoustic guitar MP3 files
 * in `public/samples/guitar/`.
 */
export const GUITAR_SAMPLE_URLS: Record<string, string> = {
  D2: 'D2.mp3',
  E2: 'E2.mp3',
  F2: 'F2.mp3',
  'G#2': 'Gs2.mp3',
  A2: 'A2.mp3',
  B2: 'B2.mp3',
  D3: 'D3.mp3',
  F3: 'F3.mp3',
  'G#3': 'Gs3.mp3',
  B3: 'B3.mp3',
  D4: 'D4.mp3',
  F4: 'F4.mp3',
  'G#4': 'Gs4.mp3',
  B4: 'B4.mp3',
  D5: 'D5.mp3',
}

/** Base URL for guitar samples, respecting Vite's configured `base` path. */
export function getGuitarSamplesBaseUrl(): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base : `${base}/`}samples/guitar/`
}

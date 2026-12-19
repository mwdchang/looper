<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  CHORD_QUALITIES,
  CHORD_ROOTS,
  getGuitarVoicing,
  midiToNoteName,
  parseChordSymbol,
} from '../theory/chords'
import { getPatternById, getPatternStepsForTimeSignature } from '../theory/patterns'
import { getTimeSignatureSpec } from '../theory/timeSignatures'
import type { BarCustomPattern, BarCustomStep, TimeSignature } from '../types/looper'

type BrushKind = 'down' | 'up' | 'chuck' | 'bass' | 'note' | 'rest'

const GUITAR_NOTE_OPTIONS = Array.from({ length: 37 }, (_, i) => midiToNoteName(40 + i))

const props = defineProps<{
  barIndex: number
  halfIndex: 0 | 1
  isSplit: boolean
  currentChord: string | null
  barOverride: BarCustomPattern | null
  globalPatternId: string
  timeSignature: TimeSignature
  activeStep: number
  isPlaying: boolean
  isBarPlaying: boolean
}>()

const emit = defineEmits<{
  updateChord: [chord: string | null]
  previewChord: [chord: string]
  updateBarOverride: [override: BarCustomPattern | null]
  close: []
}>()

const brushKind = ref<BrushKind>('down')
const selectedNote = ref('G3')

const customInput = ref(props.currentChord ?? '')
const selectedRoot = ref('G')
const selectedQuality = ref('')

watch(
  () => [props.barIndex, props.halfIndex, props.currentChord],
  () => {
    customInput.value = props.currentChord ?? ''
    if (props.currentChord) {
      const parsed = parseChordSymbol(props.currentChord)
      if (parsed) {
        selectedRoot.value = parsed.root
        selectedQuality.value = parsed.quality
      }
    }
  },
  { immediate: true },
)

const isCustomValid = computed(() => {
  if (!customInput.value.trim()) return false
  return getGuitarVoicing(customInput.value) !== null
})

const slotLabel = computed(() => {
  if (!props.isSplit) return `Bar ${props.barIndex + 1} · Full Bar`
  return `Bar ${props.barIndex + 1} · Beats ${props.halfIndex === 0 ? '1–2' : '3–4'}`
})

function applyRootQuality(root: string, quality: string) {
  selectedRoot.value = root
  selectedQuality.value = quality
  const symbol = `${root}${quality}`
  customInput.value = symbol
  if (getGuitarVoicing(symbol)) {
    emit('updateChord', symbol)
    emit('previewChord', symbol)
  }
}

function submitCustom() {
  const trimmed = customInput.value.trim()
  if (!trimmed) {
    emit('updateChord', null)
    return
  }
  const parsed = parseChordSymbol(trimmed)
  if (parsed && getGuitarVoicing(trimmed)) {
    emit('updateChord', trimmed)
    emit('previewChord', trimmed)
  }
}

const tsSpec = computed(() => getTimeSignatureSpec(props.timeSignature))

function enableCustomBar() {
  const steps = getPatternStepsForTimeSignature(
    getPatternById(props.globalPatternId),
    props.timeSignature,
  )
  const base = steps.map((s) => (s ? { ...s } : null))
  emit('updateBarOverride', base)
}

function clearCustomBar() {
  emit('updateBarOverride', null)
}

function stepMatchesBrush(step: BarCustomStep | null): boolean {
  if (brushKind.value === 'rest') return step === null
  if (!step) return false
  if (brushKind.value === 'note') {
    return step.kind === 'note' && step.note === selectedNote.value
  }
  return step.kind === brushKind.value
}

function buildBrushStep(): BarCustomStep | null {
  switch (brushKind.value) {
    case 'rest':
      return null
    case 'down':
      return { kind: 'down', velocity: 0.84 }
    case 'up':
      return { kind: 'up', velocity: 0.62 }
    case 'chuck':
      return { kind: 'chuck', velocity: 0.78 }
    case 'bass':
      return { kind: 'bass', velocity: 0.86 }
    case 'note':
      return { kind: 'note', note: selectedNote.value, velocity: 0.8 }
  }
}

function toggleStep(stepIndex: number) {
  if (!props.barOverride) return
  const next = props.barOverride.map((s) => (s ? { ...s } : null))
  const current = next[stepIndex] ?? null
  next[stepIndex] = stepMatchesBrush(current) ? null : buildBrushStep()
  emit('updateBarOverride', next)
}

function stepLabel(step: BarCustomStep | null): string {
  if (!step) return '·'
  switch (step.kind) {
    case 'down':
      return '↓'
    case 'up':
      return '↑'
    case 'chuck':
      return '×'
    case 'bass':
      return 'B'
    case 'arp':
      if (step.arpDegree !== undefined) {
        const degrees = [1, 3, 5, 7]
        const interval =
          (degrees[step.arpDegree] ?? step.arpDegree + 1) + (step.arpOctave ?? 0) * 7
        return `${interval}`
      }
      return `${(step.arpIndex ?? 0) + 1}`
    case 'note':
      return step.note
  }
}
</script>

<template>
  <section class="panel picker-panel">
    <div class="picker-header">
      <div>
        <span class="picker-eyebrow">Editing</span>
        <h3>{{ slotLabel }}</h3>
      </div>

      <div class="picker-actions">
        <button
          v-if="currentChord"
          type="button"
          class="btn-secondary"
          @click="emit('previewChord', currentChord)"
        >
          Strum Preview
        </button>
        <button type="button" class="btn-secondary" @click="emit('updateChord', null)">
          Set Rest
        </button>
        <button type="button" class="btn-primary-sm" @click="emit('close')">Done</button>
      </div>
    </div>

    <div class="picker-body">
      <div class="picker-row">
        <span class="picker-label">Root</span>
        <div class="chip-grid roots-grid">
          <button
            v-for="root in CHORD_ROOTS"
            :key="root"
            type="button"
            class="chip-btn"
            :class="{ active: selectedRoot === root }"
            @click="applyRootQuality(root, selectedQuality)"
          >
            {{ root }}
          </button>
        </div>
      </div>

      <div class="picker-row">
        <span class="picker-label">Quality</span>
        <div class="chip-grid qualities-grid">
          <button
            v-for="q in CHORD_QUALITIES"
            :key="q.id"
            type="button"
            class="chip-btn"
            :class="{ active: selectedQuality === q.id }"
            @click="applyRootQuality(selectedRoot, q.id)"
          >
            {{ q.label }}
          </button>
        </div>
      </div>

      <form class="custom-chord-form" @submit.prevent="submitCustom">
        <label class="picker-label" for="custom-chord-input">Or Type</label>
        <input
          id="custom-chord-input"
          v-model="customInput"
          type="text"
          class="custom-input"
          placeholder="e.g. F#m7, Bbmaj7, Dsus4"
        />
        <button type="submit" class="btn-secondary" :disabled="!isCustomValid">Apply</button>
      </form>
    </div>

    <div class="override-section">
      <div class="override-header">
        <div>
          <h4>Bar {{ barIndex + 1 }} Strumming / Notes</h4>
          <p class="muted-text">
            {{
              barOverride
                ? 'Custom strokes or notes active for this bar. Click steps to edit.'
                : 'Following the global strum pattern.'
            }}
          </p>
        </div>

        <button
          v-if="!barOverride"
          type="button"
          class="btn-secondary"
          @click="enableCustomBar"
        >
          Customize Bar
        </button>
        <button
          v-else
          type="button"
          class="btn-secondary"
          @click="clearCustomBar"
        >
          Reset to Global
        </button>
      </div>

      <div v-if="barOverride" class="override-editor">
        <div class="brush-bar">
          <span class="picker-label">Brush</span>
          <div class="chip-grid">
            <button
              type="button"
              class="chip-btn"
              :class="{ active: brushKind === 'down' }"
              @click="brushKind = 'down'"
            >
              ↓ Down
            </button>
            <button
              type="button"
              class="chip-btn"
              :class="{ active: brushKind === 'up' }"
              @click="brushKind = 'up'"
            >
              ↑ Up
            </button>
            <button
              type="button"
              class="chip-btn"
              :class="{ active: brushKind === 'chuck' }"
              @click="brushKind = 'chuck'"
            >
              × Chuck
            </button>
            <button
              type="button"
              class="chip-btn"
              :class="{ active: brushKind === 'bass' }"
              @click="brushKind = 'bass'"
            >
              B Bass
            </button>
            <button
              type="button"
              class="chip-btn"
              :class="{ active: brushKind === 'note' }"
              @click="brushKind = 'note'"
            >
              ♪ Note
            </button>
            <button
              type="button"
              class="chip-btn"
              :class="{ active: brushKind === 'rest' }"
              @click="brushKind = 'rest'"
            >
              · Rest
            </button>
          </div>

          <select
            v-if="brushKind === 'note'"
            v-model="selectedNote"
            class="note-select"
            aria-label="Pick guitar note"
          >
            <option v-for="n in GUITAR_NOTE_OPTIONS" :key="n" :value="n">
              {{ n }}
            </option>
          </select>
        </div>

        <div
          class="step-strip override-strip"
          :style="{ gridTemplateColumns: `repeat(${barOverride.length}, 1fr)` }"
          :aria-label="`Custom ${barOverride.length}-step bar editor`"
        >
          <button
            v-for="(step, idx) in barOverride"
            :key="idx"
            type="button"
            class="step-cell step-btn"
            :class="{
              beat: idx % tsSpec.stepsPerBeat === 0,
              filled: step !== null,
              chuck: step?.kind === 'chuck',
              note: step?.kind === 'note',
              current: isPlaying && isBarPlaying && activeStep === idx,
            }"
            @click="toggleStep(idx)"
          >
            <span class="step-symbol">{{ stepLabel(step) }}</span>
            <span v-if="idx % tsSpec.stepsPerBeat === 0" class="step-beat-num">
              {{ idx / tsSpec.stepsPerBeat + 1 }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

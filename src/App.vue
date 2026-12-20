<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { AcousticGuitarEngine } from './audio/guitarEngine'
import ChordPicker from './components/ChordPicker.vue'
import ChordTimeline, { type SlotSelection } from './components/ChordTimeline.vue'
import StrumPatternSelector from './components/StrumPatternSelector.vue'
import TransportBar from './components/TransportBar.vue'
import {
  deleteUserLoop,
  loadActiveLoopId,
  LOOP_PRESETS,
  loadSavedConfig,
  loadSavedLoops,
  padBarOverrides,
  padBars,
  saveActiveLoopId,
  saveConfig,
  saveUserLoop,
  type LoopPreset,
  type SavedLoop,
} from './theory/presets'
import { getTimeSignatureSpec } from './theory/timeSignatures'
import type { BarCustomPattern, LoopConfig, PlayheadPosition, TimeSignature } from './types/looper'

const config = reactive<LoopConfig>(loadSavedConfig())
const savedLoops = ref<SavedLoop[]>(loadSavedLoops())
const activeLoopId = ref<string | null>(resolveActiveLoopId(loadActiveLoopId(), savedLoops.value))
const playhead = ref<PlayheadPosition>({ bar: 0, step: 0, isPlaying: false })
const isLoadingAudio = ref(false)
const audioError = ref<string | null>(null)
const selectedSlot = ref<SlotSelection | null>(null)

const engine = new AcousticGuitarEngine(config, (pos) => {
  playhead.value = pos
})

function resolveActiveLoopId(id: string | null, loops: SavedLoop[]): string | null {
  if (!id) return null
  if (id.startsWith('saved:')) {
    return loops.some((loop) => `saved:${loop.id}` === id) ? id : null
  }
  return LOOP_PRESETS.some((preset) => preset.id === id) ? id : null
}

watch(
  config,
  (next) => {
    saveConfig(next)
    engine.updateConfig(next)
  },
  { deep: true },
)

watch(activeLoopId, (id) => saveActiveLoopId(id))

const selectedChord = computed(() => {
  if (!selectedSlot.value) return null
  const bar = config.bars[selectedSlot.value.barIndex]
  return bar ? bar[selectedSlot.value.halfIndex] : null
})

const selectedBarOverride = computed(() => {
  if (!selectedSlot.value) return null
  return config.barOverrides?.[selectedSlot.value.barIndex] ?? null
})
const selectedBarSplit = computed(() => {
  if (!selectedSlot.value) return false
  const bar = config.bars[selectedSlot.value.barIndex]
  return bar ? bar[1] !== null : false
})

async function togglePlay() {
  audioError.value = null
  if (playhead.value.isPlaying) {
    engine.stop()
    return
  }

  try {
    isLoadingAudio.value = true
    await engine.start()
  } catch (err) {
    audioError.value = err instanceof Error ? err.message : 'Unable to start audio playback.'
  } finally {
    isLoadingAudio.value = false
  }
}

function applyPreset(preset: LoopPreset) {
  const timeSignature = preset.timeSignature ?? '4/4'
  config.bpm = preset.bpm
  config.timeSignature = timeSignature
  config.barCount = preset.barCount
  config.patternId = preset.patternId
  config.bars = padBars(preset.bars, 16)
  config.barOverrides = padBarOverrides(
    preset.barOverrides,
    16,
    getTimeSignatureSpec(timeSignature).stepsPerBar,
  )
  selectedSlot.value = null
  activeLoopId.value = preset.id
}

function setTimeSignature(timeSignature: TimeSignature) {
  config.timeSignature = timeSignature
  config.barOverrides = padBarOverrides(
    config.barOverrides,
    16,
    getTimeSignatureSpec(timeSignature).stepsPerBar,
  )
}

function handleSaveLoop(name: string) {
  const updated = saveUserLoop(name, config)
  savedLoops.value = updated
  const trimmed = name.trim().toLowerCase()
  const saved = updated.find((loop) => loop.name.toLowerCase() === trimmed)
  if (saved) activeLoopId.value = `saved:${saved.id}`
}

function handleLoadSavedLoop(loop: SavedLoop) {
  const timeSignature = loop.timeSignature ?? '4/4'
  config.bpm = loop.bpm
  config.timeSignature = timeSignature
  config.barCount = loop.barCount
  config.patternId = loop.patternId
  config.volumeDb = loop.volumeDb
  config.tone = loop.tone
  config.reverbWet = loop.reverbWet
  config.delayTimeMs = loop.delayTimeMs
  config.delayFeedback = loop.delayFeedback
  config.delayWet = loop.delayWet
  config.humanize = loop.humanize
  config.bars = padBars(loop.bars, 16)
  config.barOverrides = padBarOverrides(
    loop.barOverrides,
    16,
    getTimeSignatureSpec(timeSignature).stepsPerBar,
  )
  selectedSlot.value = null
  activeLoopId.value = `saved:${loop.id}`
}

function handleDeleteSavedLoop(id: string) {
  savedLoops.value = deleteUserLoop(id)
  if (activeLoopId.value === `saved:${id}`) activeLoopId.value = null
}

function toggleSplit(barIndex: number) {
  const bar = config.bars[barIndex]
  if (!bar) return
  if (bar[1] !== null) {
    config.bars[barIndex] = [bar[0], null]
    if (selectedSlot.value?.barIndex === barIndex && selectedSlot.value.halfIndex === 1) {
      selectedSlot.value = { barIndex, halfIndex: 0 }
    }
  } else {
    config.bars[barIndex] = [bar[0], bar[0] ?? 'G']
  }
}

function updateSlotChord(chord: string | null) {
  if (!selectedSlot.value) return
  const { barIndex, halfIndex } = selectedSlot.value
  const current = config.bars[barIndex]
  if (!current) return

  if (halfIndex === 0) {
    config.bars[barIndex] = [chord, current[1]]
  } else {
    config.bars[barIndex] = [current[0], chord]
  }
}

function updateBarOverride(override: BarCustomPattern | null) {
  if (!selectedSlot.value) return
  const next = padBarOverrides(config.barOverrides, 16)
  next[selectedSlot.value.barIndex] = override
  config.barOverrides = next
}

async function previewChord(chord: string) {
  try {
    await engine.previewChord(chord)
  } catch {
    // Ignore preview errors before user gesture
  }
}

function onKeyDown(event: KeyboardEvent) {
  if (event.code !== 'Space') return
  const tag = (event.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
  event.preventDefault()
  void togglePlay()
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  engine.dispose()
})
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div>
        <h1>Looper</h1>
      </div>
    </header>

    <div v-if="audioError" class="error-banner" role="alert">
      {{ audioError }}
    </div>

    <main class="main-stack">
      <TransportBar
        :is-playing="playhead.isPlaying"
        :is-loading-audio="isLoadingAudio"
        :bpm="config.bpm"
        :time-signature="config.timeSignature"
        :bar-count="config.barCount"
        :volume-db="config.volumeDb"
        :tone="config.tone"
        :reverb-wet="config.reverbWet"
        :delay-time-ms="config.delayTimeMs"
        :delay-feedback="config.delayFeedback"
        :delay-wet="config.delayWet"
        :humanize="config.humanize"
        :saved-loops="savedLoops"
        :active-loop-id="activeLoopId"
        @toggle-play="togglePlay"
        @update:bpm="config.bpm = $event"
        @update:time-signature="setTimeSignature"
        @update:bar-count="config.barCount = $event"
        @update:volume-db="config.volumeDb = $event"
        @update:tone="config.tone = $event"
        @update:reverb-wet="config.reverbWet = $event"
        @update:delay-time-ms="config.delayTimeMs = $event"
        @update:delay-feedback="config.delayFeedback = $event"
        @update:delay-wet="config.delayWet = $event"
        @update:humanize="config.humanize = $event"
        @apply-preset="applyPreset"
        @save-loop="handleSaveLoop"
        @load-saved-loop="handleLoadSavedLoop"
        @delete-saved-loop="handleDeleteSavedLoop"
      />

      <StrumPatternSelector
        :pattern-id="config.patternId"
        :time-signature="config.timeSignature"
        :active-step="playhead.step"
        :is-playing="playhead.isPlaying"
        @update:pattern-id="config.patternId = $event"
      />

      <ChordTimeline
        :bars="config.bars"
        :bar-overrides="config.barOverrides"
        :bar-count="config.barCount"
        :time-signature="config.timeSignature"
        :active-bar="playhead.bar"
        :active-step="playhead.step"
        :is-playing="playhead.isPlaying"
        :selected-slot="selectedSlot"
        @select-slot="selectedSlot = $event"
        @toggle-split="toggleSplit"
      />

      <ChordPicker
        v-if="selectedSlot"
        :bar-index="selectedSlot.barIndex"
        :half-index="selectedSlot.halfIndex"
        :is-split="selectedBarSplit"
        :current-chord="selectedChord"
        :bar-override="selectedBarOverride"
        :global-pattern-id="config.patternId"
        :time-signature="config.timeSignature"
        :active-step="playhead.step"
        :is-playing="playhead.isPlaying"
        :is-bar-playing="playhead.bar === selectedSlot.barIndex"
        @update-chord="updateSlotChord"
        @preview-chord="previewChord"
        @update-bar-override="updateBarOverride"
        @close="selectedSlot = null"
      />
    </main>
  </div>
</template>

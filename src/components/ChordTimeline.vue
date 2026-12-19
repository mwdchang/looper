<script setup lang="ts">
import { computed } from 'vue'
import { getTimeSignatureSpec } from '../theory/timeSignatures'
import type { BarCustomPattern, BarSlot, TimeSignature } from '../types/looper'

export interface SlotSelection {
  barIndex: number
  halfIndex: 0 | 1
}

const props = defineProps<{
  bars: BarSlot[]
  barOverrides?: (BarCustomPattern | null)[]
  barCount: 4 | 8 | 16
  timeSignature: TimeSignature
  activeBar: number
  activeStep: number
  isPlaying: boolean
  selectedSlot: SlotSelection | null
}>()

const emit = defineEmits<{
  selectSlot: [selection: SlotSelection]
  toggleSplit: [barIndex: number]
}>()

const tsSpec = computed(() => getTimeSignatureSpec(props.timeSignature))

function isBarSplit(bar: BarSlot): boolean {
  return bar[1] !== null
}

function isHalfPlaying(barIndex: number, halfIndex: 0 | 1, split: boolean): boolean {
  if (!props.isPlaying || props.activeBar !== barIndex) return false
  if (!split) return halfIndex === 0
  return halfIndex === 0
    ? props.activeStep < tsSpec.value.splitStep
    : props.activeStep >= tsSpec.value.splitStep
}

function isSlotSelected(barIndex: number, halfIndex: 0 | 1): boolean {
  return (
    props.selectedSlot?.barIndex === barIndex &&
    props.selectedSlot?.halfIndex === halfIndex
  )
}
</script>

<template>
  <section class="panel timeline-panel">
    <div class="section-header">
      <div>
        <h2>Chord Progression</h2>
        <p class="muted-text">Click any chord to change it, or split a bar for two chords.</p>
      </div>
    </div>

    <div class="bar-grid">
      <div
        v-for="(bar, barIndex) in bars.slice(0, barCount)"
        :key="barIndex"
        class="bar-card"
        :class="{
          'bar-playing': isPlaying && activeBar === barIndex,
          'bar-custom': Boolean(barOverrides?.[barIndex]),
        }"
      >
        <div class="bar-header">
          <span class="bar-num">Bar {{ barIndex + 1 }}</span>

          <div class="beat-dots" aria-hidden="true">
            <span
              v-for="beat in tsSpec.beatsPerBar"
              :key="beat"
              class="beat-dot"
              :class="{
                active:
                  isPlaying &&
                  activeBar === barIndex &&
                  Math.floor(activeStep / tsSpec.stepsPerBeat) === beat - 1,
              }"
            />
          </div>

          <button
            type="button"
            class="split-btn"
            :title="isBarSplit(bar) ? 'Merge back to 1 chord' : 'Split bar into 2 chords'"
            @click="emit('toggleSplit', barIndex)"
          >
            {{ isBarSplit(bar) ? '1 Chord' : 'Split' }}
          </button>
        </div>

        <div class="bar-slots" :class="{ split: isBarSplit(bar) }">
          <button
            type="button"
            class="chord-slot"
            :class="{
              empty: !bar[0],
              playing: isHalfPlaying(barIndex, 0, isBarSplit(bar)),
              selected: isSlotSelected(barIndex, 0),
            }"
            @click="emit('selectSlot', { barIndex, halfIndex: 0 })"
          >
            <span class="chord-name">{{ bar[0] ?? 'Rest' }}</span>
            <span v-if="isBarSplit(bar)" class="chord-beats">1st</span>
          </button>

          <button
            v-if="isBarSplit(bar)"
            type="button"
            class="chord-slot"
            :class="{
              empty: !bar[1],
              playing: isHalfPlaying(barIndex, 1, true),
              selected: isSlotSelected(barIndex, 1),
            }"
            @click="emit('selectSlot', { barIndex, halfIndex: 1 })"
          >
            <span class="chord-name">{{ bar[1] ?? 'Rest' }}</span>
            <span class="chord-beats">2nd</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

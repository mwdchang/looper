<script setup lang="ts">
import { computed } from 'vue'
import { getPatternById, getPatternStepsForTimeSignature, STRUM_PATTERNS } from '../theory/patterns'
import { getTimeSignatureSpec } from '../theory/timeSignatures'
import type { StrumStep, TimeSignature } from '../types/looper'

const props = defineProps<{
  patternId: string
  timeSignature: TimeSignature
  activeStep: number
  isPlaying: boolean
}>()

const emit = defineEmits<{
  'update:patternId': [id: string]
}>()

const activePattern = computed(() => getPatternById(props.patternId))
const tsSpec = computed(() => getTimeSignatureSpec(props.timeSignature))
const activeSteps = computed(() =>
  getPatternStepsForTimeSignature(activePattern.value, props.timeSignature),
)

function stepBadge(step: StrumStep | null): string {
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
  }
}
</script>

<template>
  <section class="panel pattern-panel">
    <div class="section-header">
      <div>
        <h2>Strum & Picking Style</h2>
        <p class="muted-text">{{ activePattern.description }}</p>
      </div>
    </div>

    <div class="pattern-pills">
      <button
        v-for="pattern in STRUM_PATTERNS"
        :key="pattern.id"
        type="button"
        class="pattern-pill"
        :class="{ active: pattern.id === patternId }"
        @click="emit('update:patternId', pattern.id)"
      >
        {{ pattern.name }}
      </button>
    </div>

    <div
      class="step-strip"
      :style="{ gridTemplateColumns: `repeat(${activeSteps.length}, 1fr)` }"
      :aria-label="`${timeSignature} strum pattern preview`"
    >
      <div
        v-for="(step, idx) in activeSteps"
        :key="idx"
        class="step-cell"
        :class="{
          beat: idx % tsSpec.stepsPerBeat === 0,
          filled: step !== null,
          chuck: step?.kind === 'chuck',
          current: isPlaying && activeStep === idx,
        }"
      >
        <span class="step-symbol">{{ stepBadge(step) }}</span>
        <span class="step-beat-num" v-if="idx % tsSpec.stepsPerBeat === 0">
          {{ idx / tsSpec.stepsPerBeat + 1 }}
        </span>
      </div>
    </div>
  </section>
</template>

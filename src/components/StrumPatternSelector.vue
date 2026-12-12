<script setup lang="ts">
import { computed } from 'vue'
import { getPatternById, STRUM_PATTERNS } from '../theory/patterns'
import type { StrumStep } from '../types/looper'

const props = defineProps<{
  patternId: string
  activeStep: number
  isPlaying: boolean
}>()

const emit = defineEmits<{
  'update:patternId': [id: string]
}>()

const activePattern = computed(() => getPatternById(props.patternId))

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

    <div class="step-strip" aria-label="16th note strum pattern preview">
      <div
        v-for="(step, idx) in activePattern.steps"
        :key="idx"
        class="step-cell"
        :class="{
          beat: idx % 4 === 0,
          filled: step !== null,
          chuck: step?.kind === 'chuck',
          current: isPlaying && activeStep === idx,
        }"
      >
        <span class="step-symbol">{{ stepBadge(step) }}</span>
        <span class="step-beat-num" v-if="idx % 4 === 0">{{ idx / 4 + 1 }}</span>
      </div>
    </div>
  </section>
</template>

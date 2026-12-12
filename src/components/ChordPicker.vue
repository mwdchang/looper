<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CHORD_QUALITIES, CHORD_ROOTS, getGuitarVoicing, parseChordSymbol } from '../theory/chords'

const props = defineProps<{
  barIndex: number
  halfIndex: 0 | 1
  isSplit: boolean
  currentChord: string | null
}>()

const emit = defineEmits<{
  updateChord: [chord: string | null]
  previewChord: [chord: string]
  close: []
}>()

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
  </section>
</template>

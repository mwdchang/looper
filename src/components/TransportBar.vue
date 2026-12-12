<script setup lang="ts">
import { ref } from 'vue'
import { LOOP_PRESETS, type LoopPreset } from '../theory/presets'

const props = defineProps<{
  isPlaying: boolean
  isLoadingAudio: boolean
  bpm: number
  barCount: 4 | 8
  volumeDb: number
}>()

const emit = defineEmits<{
  togglePlay: []
  'update:bpm': [value: number]
  'update:barCount': [value: 4 | 8]
  'update:volumeDb': [value: number]
  applyPreset: [preset: LoopPreset]
}>()

const tapTimes = ref<number[]>([])

function handleTapTempo() {
  const now = performance.now()
  const recent = tapTimes.value.filter((t) => now - t < 2500)
  recent.push(now)
  tapTimes.value = recent.slice(-5)

  if (recent.length >= 2) {
    const intervals: number[] = []
    for (let i = 1; i < recent.length; i++) {
      intervals.push(recent[i] - recent[i - 1])
    }
    const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length
    const nextBpm = Math.round(60000 / avgMs)
    emit('update:bpm', Math.max(45, Math.min(180, nextBpm)))
  }
}

function onPresetChange(event: Event) {
  const select = event.target as HTMLSelectElement
  const preset = LOOP_PRESETS.find((p) => p.id === select.value)
  if (preset) {
    emit('applyPreset', preset)
  }
  select.value = ''
}
</script>

<template>
  <section class="transport-bar panel">
    <div class="transport-primary">
      <button
        type="button"
        class="play-btn"
        :class="{ playing: isPlaying }"
        :disabled="isLoadingAudio"
        @click="emit('togglePlay')"
      >
        <span class="play-icon" aria-hidden="true">{{ isPlaying ? '■' : '▶' }}</span>
        <span>{{ isLoadingAudio ? 'Loading Guitar...' : isPlaying ? 'Stop' : 'Play Loop' }}</span>
      </button>

      <div class="control-group bpm-group">
        <div class="control-label">
          <span>Tempo</span>
          <strong>{{ bpm }} BPM</strong>
        </div>
        <div class="bpm-inputs">
          <input
            type="range"
            min="50"
            max="165"
            step="1"
            :value="bpm"
            aria-label="Tempo BPM"
            @input="emit('update:bpm', Number(($event.target as HTMLInputElement).value))"
          />
          <button type="button" class="btn-secondary tap-btn" @click="handleTapTempo">
            Tap
          </button>
        </div>
      </div>
    </div>

    <div class="transport-secondary">
      <div class="control-group">
        <span class="control-label">Loop Length</span>
        <div class="segmented">
          <button
            type="button"
            :class="{ active: barCount === 4 }"
            @click="emit('update:barCount', 4)"
          >
            4 Bars
          </button>
          <button
            type="button"
            :class="{ active: barCount === 8 }"
            @click="emit('update:barCount', 8)"
          >
            8 Bars
          </button>
        </div>
      </div>

      <div class="control-group volume-group">
        <div class="control-label">
          <span>Guitar Vol</span>
          <span>{{ volumeDb > 0 ? `+${volumeDb}` : volumeDb }} dB</span>
        </div>
        <input
          type="range"
          min="-24"
          max="3"
          step="1"
          :value="volumeDb"
          aria-label="Guitar Volume"
          @input="emit('update:volumeDb', Number(($event.target as HTMLInputElement).value))"
        />
      </div>

      <div class="control-group preset-group">
        <label class="control-label" for="preset-select">Starter Presets</label>
        <select id="preset-select" class="preset-select" @change="onPresetChange">
          <option value="" selected disabled>Load a progression...</option>
          <option v-for="preset in LOOP_PRESETS" :key="preset.id" :value="preset.id">
            {{ preset.name }}
          </option>
        </select>
      </div>
    </div>
  </section>
</template>

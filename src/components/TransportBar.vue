<script setup lang="ts">
import { ref } from 'vue'
import { LOOP_PRESETS, type LoopPreset, type SavedLoop } from '../theory/presets'
import { TIME_SIGNATURES } from '../theory/timeSignatures'
import type { TimeSignature } from '../types/looper'

const props = defineProps<{
  isPlaying: boolean
  isLoadingAudio: boolean
  bpm: number
  timeSignature: TimeSignature
  barCount: 4 | 8 | 16
  volumeDb: number
  tone: number
  reverbWet: number
  delayTimeMs: number
  delayFeedback: number
  delayWet: number
  humanize: number
  savedLoops: SavedLoop[]
  activeLoopId: string | null
}>()

const emit = defineEmits<{
  togglePlay: []
  'update:bpm': [value: number]
  'update:timeSignature': [value: TimeSignature]
  'update:barCount': [value: 4 | 8 | 16]
  'update:volumeDb': [value: number]
  'update:tone': [value: number]
  'update:reverbWet': [value: number]
  'update:delayTimeMs': [value: number]
  'update:delayFeedback': [value: number]
  'update:delayWet': [value: number]
  'update:humanize': [value: number]
  applyPreset: [preset: LoopPreset]
  saveLoop: [name: string]
  loadSavedLoop: [loop: SavedLoop]
  deleteSavedLoop: [id: string]
}>()

const tapTimes = ref<number[]>([])
const isSaving = ref(false)
const saveName = ref('')

function openSaveForm() {
  isSaving.value = true
  saveName.value = ''
}

function submitSave() {
  const trimmed = saveName.value.trim()
  if (!trimmed) return
  emit('saveLoop', trimmed)
  isSaving.value = false
  saveName.value = ''
}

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

function loadLoopFromId(value: string) {
  if (value.startsWith('saved:')) {
    const id = value.slice('saved:'.length)
    const loop = props.savedLoops.find((l) => l.id === id)
    if (loop) emit('loadSavedLoop', loop)
  } else {
    const preset = LOOP_PRESETS.find((p) => p.id === value)
    if (preset) emit('applyPreset', preset)
  }
}

function onPresetChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (value) loadLoopFromId(value)
}

function reloadActiveLoop() {
  if (props.activeLoopId) loadLoopFromId(props.activeLoopId)
}
</script>

<template>
  <section class="transport-bar panel">
    <div class="transport-left">
      <div class="transport-primary">
        <button
          type="button"
          class="play-btn"
          :class="{ playing: isPlaying }"
          :disabled="isLoadingAudio"
          @click="emit('togglePlay')"
        >
          <span class="play-icon" aria-hidden="true">{{ isPlaying ? '■' : '▶' }}</span>
          <span>{{ isLoadingAudio ? 'Loading Guitar...' : isPlaying ? 'Stop' : 'Play' }}</span>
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

      <div class="transport-selectors">
        <div class="control-group">
          <span class="control-label">Time Sig</span>
          <div class="segmented" role="group" aria-label="Time Signature">
            <button
              v-for="ts in TIME_SIGNATURES"
              :key="ts.id"
              type="button"
              :class="{ active: timeSignature === ts.id }"
              @click="emit('update:timeSignature', ts.id)"
            >
              {{ ts.label }}
            </button>
          </div>
        </div>

        <div class="control-group">
          <span class="control-label">Loop Length</span>
          <div class="segmented">
            <button type="button" :class="{ active: barCount === 4 }" @click="emit('update:barCount', 4)">
              4 Bars
            </button>
            <button type="button" :class="{ active: barCount === 8 }" @click="emit('update:barCount', 8)">
              8 Bars
            </button>
            <button type="button" :class="{ active: barCount === 16 }" @click="emit('update:barCount', 16)">
              16 Bars
            </button>
          </div>
        </div>

        <div class="control-group preset-group">
          <label class="control-label" for="preset-select">Presets &amp; Saved</label>
          <div class="preset-actions">
            <select
              id="preset-select"
              class="preset-select"
              :value="activeLoopId ?? ''"
              @change="onPresetChange"
            >
              <option value="" disabled>Load a loop...</option>
              <optgroup v-if="savedLoops.length > 0" label="My Saved Loops">
                <option v-for="loop in savedLoops" :key="loop.id" :value="`saved:${loop.id}`">
                  {{ loop.name }} ({{ loop.bpm }} BPM · {{ loop.timeSignature }})
                </option>
              </optgroup>
              <optgroup label="Starter Presets">
                <option v-for="preset in LOOP_PRESETS" :key="preset.id" :value="preset.id">
                  {{ preset.name }}
                </option>
              </optgroup>
            </select>
            <button
              v-if="activeLoopId"
              type="button"
              class="btn-secondary"
              title="Reload selected loop"
              aria-label="Reload selected loop"
              @click="reloadActiveLoop"
            >
              ↻
            </button>
            <button
              v-if="!isSaving"
              type="button"
              class="btn-secondary"
              @click="openSaveForm"
            >
              Save Loop
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="transport-sound">
      <div class="control-group volume-group guitar-volume-group">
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

      <div class="sound-slider-row">
        <div class="control-group volume-group">
          <div class="control-label">
            <span>Room</span>
            <span>{{ Math.round((reverbWet / 0.45) * 100) }}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="0.45"
            step="0.01"
            :value="reverbWet"
            aria-label="Room Reverb"
            @input="emit('update:reverbWet', Number(($event.target as HTMLInputElement).value))"
          />
        </div>

        <div class="control-group volume-group">
          <div class="control-label">
            <span>Humanize</span>
            <span>{{ humanize }}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            :value="humanize"
            aria-label="Humanize Timing and Tone"
            @input="emit('update:humanize', Number(($event.target as HTMLInputElement).value))"
          />
        </div>

        <div class="control-group volume-group">
          <div class="control-label">
            <span>Tone</span>
            <span>{{ tone <= 35 ? 'Warm' : tone >= 70 ? 'Bright' : 'Balanced' }}</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            :value="tone"
            aria-label="Guitar Tone"
            @input="emit('update:tone', Number(($event.target as HTMLInputElement).value))"
          />
        </div>
      </div>

      <div class="sound-slider-row">
        <div class="control-group volume-group">
          <div class="control-label">
            <span>Delay Time</span>
            <span>{{ delayTimeMs }} ms</span>
          </div>
          <input
            type="range"
            min="80"
            max="600"
            step="10"
            :value="delayTimeMs"
            aria-label="Delay Time"
            @input="emit('update:delayTimeMs', Number(($event.target as HTMLInputElement).value))"
          />
        </div>

        <div class="control-group volume-group">
          <div class="control-label">
            <span>Feedback</span>
            <span>{{ Math.round((delayFeedback / 0.7) * 100) }}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="0.7"
            step="0.01"
            :value="delayFeedback"
            aria-label="Delay Feedback"
            @input="emit('update:delayFeedback', Number(($event.target as HTMLInputElement).value))"
          />
        </div>

        <div class="control-group volume-group">
          <div class="control-label">
            <span>Delay Mix</span>
            <span>{{ Math.round((delayWet / 0.5) * 100) }}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="0.5"
            step="0.01"
            :value="delayWet"
            aria-label="Delay Mix"
            @input="emit('update:delayWet', Number(($event.target as HTMLInputElement).value))"
          />
        </div>
      </div>

    </div>

    <form v-if="isSaving" class="save-loop-row" @submit.prevent="submitSave">
      <input
        v-model="saveName"
        type="text"
        class="custom-input"
        placeholder="Name this loop (saves chords + dials)..."
        autofocus
      />
      <button type="submit" class="btn-primary-sm" :disabled="!saveName.trim()">Save</button>
      <button type="button" class="btn-secondary" @click="isSaving = false">Cancel</button>
    </form>

    <div v-if="savedLoops.length > 0" class="saved-loops-strip">
      <span class="saved-strip-label">Saved:</span>
      <div v-for="loop in savedLoops" :key="loop.id" class="saved-chip">
        <button
          type="button"
          class="saved-chip-load"
          @click="emit('loadSavedLoop', loop)"
        >
          {{ loop.name }}
        </button>
        <button
          type="button"
          class="saved-chip-del"
          :title="`Delete ${loop.name}`"
          :aria-label="`Delete ${loop.name}`"
          @click="emit('deleteSavedLoop', loop.id)"
        >
          ×
        </button>
      </div>
    </div>
  </section>
</template>

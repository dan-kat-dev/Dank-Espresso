<script setup lang="ts">
/**
 * "Your shots": a grid of photos and videos people have uploaded of their
 * espresso, plus the upload button. Renders nothing until Supabase is
 * configured (see src/lib/brews.ts and supabase/setup.sql).
 */
import { onMounted, ref } from 'vue'
import { ACCEPT, brewsEnabled, listBrews, uploadBrew, type Brew } from '@/lib/brews'
import { useReveal } from '@/composables/useParallax'

const revealEl = useReveal()
const brews = ref<Brew[]>([])
const input = ref<HTMLInputElement | null>(null)
const busy = ref(false)
const message = ref<{ text: string; error: boolean } | null>(null)

async function refresh() {
  try {
    brews.value = await listBrews()
  } catch {
    message.value = { text: 'Couldn’t load the wall right now.', error: true }
  }
}

async function onPick(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  busy.value = true
  message.value = null
  const error = await uploadBrew(file)
  busy.value = false
  if (input.value) input.value.value = ''
  message.value = error ? { text: error, error: true } : { text: 'Nice shot — it’s up.', error: false }
  if (!error) await refresh()
}

onMounted(() => {
  if (brewsEnabled) refresh()
})
</script>

<template>
  <section v-if="brewsEnabled" :ref="revealEl" class="reveal mx-auto max-w-5xl px-6 pb-20 text-center">
    <h2 class="font-display text-3xl text-balance sm:text-4xl">Your shots</h2>
    <p class="mx-auto mt-4 max-w-md text-lg leading-relaxed text-ink/90 text-pretty">
      Made one? Add a photo or a short video of it.
    </p>

    <label
      class="mt-8 inline-block cursor-pointer rounded-full bg-ink px-6 py-3 text-sm font-medium tracking-[0.15em] text-paper uppercase transition-colors hover:bg-mignon hover:text-ink"
      :class="{ 'pointer-events-none opacity-60': busy }"
    >
      {{ busy ? 'Uploading…' : 'Add yours' }}
      <input ref="input" type="file" :accept="ACCEPT" class="sr-only" :disabled="busy" @change="onPick" />
    </label>

    <p v-if="message" class="mt-4 text-sm" :class="message.error ? 'text-ink font-medium' : 'text-steel'" role="status">
      {{ message.text }}
    </p>

    <ul v-if="brews.length" class="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      <li
        v-for="brew in brews"
        :key="brew.name"
        class="aspect-square overflow-hidden rounded-2xl border border-silver bg-paper"
      >
        <video
          v-if="brew.isVideo"
          :src="brew.url"
          class="h-full w-full object-cover"
          controls
          muted
          playsinline
          preload="metadata"
        />
        <img v-else :src="brew.url" alt="Someone’s espresso" loading="lazy" class="h-full w-full object-cover" />
      </li>
    </ul>
    <p v-else-if="!message" class="mt-10 text-sm text-steel">Nothing here yet. Be the first.</p>
  </section>
</template>

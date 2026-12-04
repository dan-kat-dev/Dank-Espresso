<script setup lang="ts">
/**
 * "Your shots": a grid of photos and videos people have uploaded of their
 * espresso, plus the upload button. Renders nothing until Supabase is
 * configured (see src/lib/brews.ts and supabase/setup.sql).
 *
 * Each tile gets a delete button (with a confirm dialog), but only on the dev
 * server; the deployed site never shows it.
 *
 * Tapping a photo opens it full-size; tap anywhere or press Esc to close.
 */
import { onMounted, ref } from 'vue'
import { ACCEPT, brewsEnabled, deleteBrew, listBrews, uploadBrew, type Brew } from '@/lib/brews'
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

const canDelete = import.meta.env.DEV
const dialog = ref<HTMLDialogElement | null>(null)
const pending = ref<Brew | null>(null)
const deleting = ref(false)

function askDelete(brew: Brew) {
  pending.value = brew
  dialog.value?.showModal()
}

async function confirmDelete() {
  if (!pending.value) return
  deleting.value = true
  const error = await deleteBrew(pending.value.name)
  deleting.value = false
  dialog.value?.close()
  message.value = error ? { text: error, error: true } : { text: 'Deleted.', error: false }
  if (!error) await refresh()
}

const lightbox = ref<HTMLDialogElement | null>(null)
const enlarged = ref<string | null>(null)

function enlarge(url: string) {
  enlarged.value = url
  lightbox.value?.showModal()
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
        class="relative aspect-square overflow-hidden rounded-2xl border border-silver bg-paper"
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
        <img
          v-else
          :src="brew.url"
          alt="Someone’s espresso"
          loading="lazy"
          class="h-full w-full cursor-zoom-in object-cover"
          @click="enlarge(brew.url)"
        />
        <button
          v-if="canDelete"
          type="button"
          class="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-ink/80 text-paper transition-colors hover:bg-ink"
          :class="{ 'bottom-12': brew.isVideo }"
          aria-label="Delete"
          title="Delete"
          @click="askDelete(brew)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4" aria-hidden="true">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
          </svg>
        </button>
      </li>
    </ul>
    <p v-else-if="!message" class="mt-10 text-sm text-steel">Nothing here yet. Be the first.</p>

    <dialog
      ref="lightbox"
      class="m-auto max-h-none max-w-none cursor-zoom-out bg-transparent p-0 backdrop:bg-ink/90"
      @click="lightbox?.close()"
      @close="enlarged = null"
    >
      <img
        v-if="enlarged"
        :src="enlarged"
        alt="Someone’s espresso, full size"
        class="max-h-[90vh] max-w-[92vw] rounded-xl object-contain"
      />
    </dialog>

    <dialog
      v-if="canDelete"
      ref="dialog"
      class="m-auto w-[min(22rem,calc(100%-3rem))] rounded-2xl bg-paper p-6 text-center text-ink shadow-xl backdrop:bg-ink/50"
      @close="pending = null"
    >
      <img
        v-if="pending && !pending.isVideo"
        :src="pending.url"
        alt=""
        class="mx-auto mb-4 size-24 rounded-xl object-cover"
      />
      <p class="font-display text-2xl">Delete this {{ pending?.isVideo ? 'video' : 'photo' }}?</p>
      <p class="mt-2 text-sm text-steel">It’s gone for good — there’s no undo.</p>
      <div class="mt-6 flex justify-center gap-3">
        <button
          type="button"
          class="rounded-full border border-silver px-5 py-2 text-sm font-medium hover:bg-peach"
          :disabled="deleting"
          @click="dialog?.close()"
        >
          Cancel
        </button>
        <button
          type="button"
          class="rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-mignon hover:text-ink disabled:opacity-60"
          :disabled="deleting"
          @click="confirmDelete"
        >
          {{ deleting ? 'Deleting…' : 'Delete' }}
        </button>
      </div>
    </dialog>
  </section>
</template>

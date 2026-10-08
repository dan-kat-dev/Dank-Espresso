<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import type { Warning } from '@/data/steps'

const props = defineProps<{ warning: Warning }>()

/** A plain string is the whole warning. With `details`, the title opens them. */
const title = computed(() =>
  typeof props.warning === 'string' ? props.warning : props.warning.title,
)
const details = computed(() =>
  typeof props.warning === 'string' ? undefined : props.warning.details,
)

const open = ref(false)
const detailsId = useId()
</script>

<template>
  <!--
    Short, loud, nothing else. The why, if there is one, is a tap away.
    Black with a hazard-yellow sign: the one thing on the page that isn't orange.
  -->
  <div role="note" class="rounded-xl bg-ink text-paper shadow-md">
    <component
      :is="details ? 'button' : 'p'"
      v-bind="details && { type: 'button', 'aria-expanded': open, 'aria-controls': detailsId }"
      class="flex w-full items-start gap-3 px-4 py-3 text-left"
      :class="details && 'cursor-pointer'"
      @click="open = !open"
    >
      <svg viewBox="0 0 24 24" class="mt-px size-5 shrink-0" aria-hidden="true">
        <path d="M12 2.5 23 21.5H1Z" class="fill-hazard" stroke-linejoin="round" />
        <path d="M12 9v6" class="stroke-ink" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="12" cy="18.2" r="1.25" class="fill-ink" />
      </svg>
      <span class="leading-snug font-medium text-pretty">
        <span class="sr-only">Warning: </span>{{ title }}
      </span>
      <svg
        v-if="details"
        viewBox="0 0 12 12"
        class="mt-1 ml-auto size-3.5 shrink-0 text-hazard transition-transform duration-300"
        :class="open && 'rotate-180'"
        aria-hidden="true"
      >
        <path
          d="M2.5 4.5 6 8l3.5-3.5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </component>

    <div
      v-if="details"
      :id="detailsId"
      class="grid transition-[grid-template-rows] duration-500 ease-soft"
      :class="open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
      :inert="!open"
    >
      <div class="overflow-hidden">
        <p class="pr-4 pb-3 pl-12 leading-relaxed text-paper/85 text-pretty">{{ details }}</p>
      </div>
    </div>
  </div>
</template>

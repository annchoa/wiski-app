<script setup lang="ts">
import { PhArrowsIn, PhArrowsOut } from '@phosphor-icons/vue'
import { computed } from 'vue'
import { slotsInThumbnail } from '@/components/worksheet/templateSlots'
import { aspectRatio } from '@/lib/products'
import { templates } from '@/lib/templates'
import type { Margins, Worksheet } from '@/lib/worksheet'

const props = defineProps<{
	worksheet: Worksheet
	pageIndex: number
}>()

const page = computed(() => props.worksheet.pages[props.pageIndex])
const currentMargins = computed(() => page.value?.margins ?? 'full-bleed')

const marginsModes: Margins[] = ['framed', 'full-bleed']
const marginsIcons = { framed: PhArrowsIn, 'full-bleed': PhArrowsOut }

// Full bleed has no gap, so each slot of a thumbnail needs its own tone.
// Written out in full because Tailwind scans this file.
const fullBleedThumbnailTones = [
	'bg-neutral-300',
	'bg-neutral-600',
	'bg-neutral-800',
	'bg-neutral-400',
]
</script>

<template>
  <div class="flex h-[50px] w-max items-center gap-[9px] rounded-lg bg-white px-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
    <div role="group" :aria-label="$t('editor.margins.label')" class="flex gap-1">
      <button
        v-for="margins in marginsModes"
        :key="margins"
        type="button"
        :aria-label="$t(`editor.margins.${margins}`)"
        :title="$t(`editor.margins.${margins}`)"
        :aria-pressed="margins === currentMargins"
        class="flex size-8 items-center justify-center rounded-lg border border-neutral-200 bg-white aria-pressed:border-template-strip-pressed aria-pressed:bg-template-strip-pressed aria-pressed:text-white"
        @click="worksheet.changeMargins(pageIndex, margins)"
      >
        <component :is="marginsIcons[margins]" aria-hidden="true" class="size-4" />
      </button>
    </div>
    <div aria-hidden="true" class="h-[30px] w-px bg-neutral-200" />
    <div role="radiogroup" :aria-label="$t('editor.templates.label')" class="flex items-center gap-1.5">
      <button
        v-for="template in templates"
        :key="template.id"
        type="button"
        role="radio"
        :aria-checked="template.id === page?.templateId"
        :aria-label="$t(`editor.templates.${template.id}`)"
        :title="$t(`editor.templates.${template.id}`)"
        class="h-[34px] overflow-hidden rounded-md border border-neutral-200 bg-white aria-checked:border-2 aria-checked:border-template-strip-checked"
        :style="{ aspectRatio: aspectRatio(worksheet.product) }"
        @click="worksheet.changeTemplate(pageIndex, template.id)"
      >
        <span class="grid h-full w-full" :class="slotsInThumbnail(template.id, currentMargins)">
          <span
            v-for="slot in template.slotCount"
            :key="slot"
            :class="currentMargins === 'full-bleed' ? fullBleedThumbnailTones[slot - 1] : 'bg-neutral-300'"
          />
        </span>
      </button>
    </div>
  </div>
</template>

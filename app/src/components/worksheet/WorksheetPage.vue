<script setup lang="ts">
import type { DnDEndEvent } from '@vue-dnd-kit/core'
import { useElementSize } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import SlotCell from '@/components/worksheet/SlotCell.vue'
import {
	slotsOnPage,
	spacingOnPage,
} from '@/components/worksheet/templateSlots'
import type { Side } from '@/lib/facingPages'
import { aspectRatio } from '@/lib/products'
import type { Worksheet } from '@/lib/worksheet'

const props = defineProps<{
	worksheet: Worksheet
	pageIndex: number
	side: Side
	heightPx: number
}>()
const emit = defineEmits<{ drop: [event: DnDEndEvent] }>()

const page = computed(() => props.worksheet.pages[props.pageIndex])
const isCurrent = computed(
	() => props.worksheet.currentPage === props.pageIndex,
)

const pageElement = useTemplateRef<HTMLElement>('pageElement')
const { width: pageWidthPx } = useElementSize(pageElement, undefined, {
	box: 'border-box',
})
// Zero while the page has no size yet: no slot can tell its resolution until then.
const cmPerPixel = computed(() =>
	pageWidthPx.value === 0
		? 0
		: props.worksheet.product.widthCm / pageWidthPx.value,
)

// The key includes the page and its template: a slot that changes either one starts
// over, so a slot editing left open does not follow the new content.
const slots = computed(() =>
	(page.value?.slots ?? []).map((photo, slot) => {
		const address = { page: props.pageIndex, slot }
		return {
			key: `${address.page}-${page.value?.templateId}-${slot}`,
			photo,
			address,
			positionAndZoom: props.worksheet.positionAndZoom(address),
		}
	}),
)
</script>

<template>
  <div
    role="group"
    :aria-label="$t('editor.page', { number: pageIndex + 1 })"
    :aria-current="isCurrent ? 'page' : undefined"
    class="relative flex flex-col"
    :class="{ 'z-10': isCurrent }"
    @click="worksheet.currentPage = pageIndex"
  >
    <span class="h-7 text-center text-[13px] leading-4" :class="isCurrent ? 'font-bold text-primary' : 'font-medium text-neutral-500'">
      {{ pageIndex + 1 }}
    </span>
    <!-- A size container: the spacing of a framed page is a proportion of its height. -->
    <div
      ref="pageElement"
      class="relative bg-white [container-type:size]"
      :class="isCurrent ? 'shadow-[0_6px_24px_rgba(0,0,0,0.22)]' : 'shadow-[0_2px_8px_rgba(0,0,0,0.08)]'"
      :style="{ height: `${heightPx}px`, aspectRatio: aspectRatio(worksheet.product) }"
    >
      <ul
        class="grid h-full w-full"
        :class="slotsOnPage(page?.templateId ?? '')"
        :style="spacingOnPage(page?.margins ?? 'full-bleed')"
      >
        <SlotCell
          v-for="slot in slots"
          :key="slot.key"
          :photo="slot.photo"
          :address="slot.address"
          :position-and-zoom="slot.positionAndZoom"
          :cm-per-pixel="cmPerPixel"
          @zoom="(zoom) => worksheet.setZoom(slot.address, zoom)"
          @reset="worksheet.resetPositionAndZoom(slot.address)"
          @position="(position) => worksheet.setPosition(slot.address, position)"
          @drop="(event) => emit('drop', event)"
        />
      </ul>
      <!-- The shadow of the spine, at the inner edge. -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-0 w-7 from-black/22 to-transparent"
        :class="side === 'right' ? 'left-0 bg-linear-to-r' : 'right-0 bg-linear-to-l'"
      />
      <div v-if="isCurrent" aria-hidden="true" class="pointer-events-none absolute inset-0 border-3 border-primary" />
    </div>
  </div>
</template>

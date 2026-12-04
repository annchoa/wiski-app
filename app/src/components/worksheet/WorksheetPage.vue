<script setup lang="ts">
import type { DnDEndEvent } from '@vue-dnd-kit/core'
import { useElementSize } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'
import SlotCell from '@/components/worksheet/SlotCell.vue'
import {
	slotsOnPage,
	spacingOnPage,
} from '@/components/worksheet/templateSlots'
import { aspectRatio } from '@/lib/products'
import type { Worksheet } from '@/lib/worksheet'

const props = defineProps<{
	worksheet: Worksheet
	pageIndex: number
}>()
const emit = defineEmits<{ drop: [event: DnDEndEvent] }>()

const page = computed(() => props.worksheet.pages[props.pageIndex])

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
  <!-- A size container: the spacing of a framed page is a proportion of its height. -->
  <div
    ref="pageElement"
    class="h-[540px] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.12)] [container-type:size]"
    :style="{ aspectRatio: aspectRatio(worksheet.product) }"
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
  </div>
</template>

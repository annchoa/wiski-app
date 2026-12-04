<script setup lang="ts">
import logoPrimary from '@/assets/logo-primary.png'
import type { Side } from '@/lib/facingPages'
import { aspectRatio, type Product } from '@/lib/products'

defineProps<{
	product: Product
	heightPx: number
	// The left side is the Inside cover, the right side the Inside back cover.
	side: Side
}>()
</script>

<template>
  <!-- The top padding is the room of a Page number, so both sides line up. -->
  <div class="pt-7">
    <div
      class="flex flex-col items-center justify-center bg-inside-cover text-center text-neutral-500"
      :style="{ height: `${heightPx}px`, aspectRatio: aspectRatio(product) }"
    >
      <p class="text-sm leading-[17px]">{{ $t(side === 'right' ? 'editor.insideBackCover' : 'editor.insideCover') }}</p>
      <p class="text-[11px] leading-[18px]">{{ $t('editor.notPrinted') }}</p>
      <img :src="logoPrimary" :alt="$t('editor.logo')" class="mt-[17px] w-10" />
    </div>
  </div>
</template>

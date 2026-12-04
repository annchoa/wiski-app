<script setup lang="ts">
import {
	PhBook,
	PhBookOpen,
	PhCaretDown,
	PhCheck,
	PhCreditCard,
	PhEye,
	PhRectangle,
	PhSquare,
	PhTrash,
	PhUploadSimple,
} from '@phosphor-icons/vue'
import {
	type DnDEndEvent,
	DnDProvider,
	snapCenterToCursor,
} from '@vue-dnd-kit/core'
import { onClickOutside } from '@vueuse/core'
import {
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogOverlay,
	AlertDialogPortal,
	AlertDialogRoot,
	AlertDialogTitle,
} from 'reka-ui'
import {
	computed,
	nextTick,
	onUnmounted,
	ref,
	useTemplateRef,
	watch,
} from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import logoSecondary from '@/assets/logo-secondary.png'
import CoverPreview from '@/components/cover/CoverPreview.vue'
import ToolPanel from '@/components/cover/ToolPanel.vue'
import LanguageSelector from '@/components/LanguageSelector.vue'
import AssetPanelPhoto from '@/components/worksheet/AssetPanelPhoto.vue'
import DropArea from '@/components/worksheet/DropArea.vue'
import InsideCover from '@/components/worksheet/InsideCover.vue'
import PanelOverlay from '@/components/worksheet/PanelOverlay.vue'
import PdfPreviewDialog from '@/components/worksheet/PdfPreviewDialog.vue'
import TemplateStrip from '@/components/worksheet/TemplateStrip.vue'
import ThumbnailPanel from '@/components/worksheet/ThumbnailPanel.vue'
import TrashOverlay from '@/components/worksheet/TrashOverlay.vue'
import WorksheetPage from '@/components/worksheet/WorksheetPage.vue'
import { createCover, type TextStyle } from '@/lib/cover'
import { dateLine } from '@/lib/dateLine'
import { facingPages, sidesOf } from '@/lib/facingPages'
import { letterSizeInPt } from '@/lib/letterSize'
import { distributeInColumns } from '@/lib/masonry'
import { aspectRatio, heightPerWidth, type Product } from '@/lib/products'
import { readPhoto } from '@/lib/readPhoto'
import {
	createWorksheet,
	type DragSource,
	type DropTarget,
} from '@/lib/worksheet'
import { getProduct, products } from '@/stores/products'

const props = defineProps<{ productId: string }>()

const router = useRouter()
const { t, locale } = useI18n()
const worksheet = createWorksheet(getProduct(props.productId))

function newCover() {
	return createCover({
		title: t('editor.cover.defaultTitle'),
		dateLine: dateLine(new Date(), locale.value),
		sheetHeight: heightPerWidth(worksheet.product),
		sheetWidthCm: worksheet.product.widthCm,
	})
}
const cover = ref(newCover())
watch(locale, () => {
	cover.value.translateTexts({
		title: t('editor.cover.defaultTitle'),
		dateLine: dateLine(new Date(), locale.value),
	})
})
const isEditingCover = ref(false)
const selectedCoverText = computed(() => {
	const { selected } = cover.value
	return selected === 'title' || selected === 'dateLine'
		? cover.value[selected]
		: null
})
// The Tool panel shows these values dimmed while no text is selected.
const selectedTextStyle = computed(() => {
	const text = selectedCoverText.value
	return {
		letterSizePt: letterSizeInPt(
			(text ?? cover.value.title ?? cover.value.dateLine)?.letterSize ?? 0,
			worksheet.product.widthCm,
		),
		lineSpacing: text?.lineSpacing ?? 1.2,
		letterSpacing: text?.letterSpacing ?? 0,
		underline: text?.underline ?? false,
		strikethrough: text?.strikethrough ?? false,
		alignment: text?.alignment ?? 'center',
	} satisfies TextStyle
})
// The Tool panel asks for a change only while a text is selected.
function formatSelectedText(change: (id: 'title' | 'dateLine') => void) {
	const { selected } = cover.value
	if (selected === 'title' || selected === 'dateLine') change(selected)
}
// The browser history can move between products without remounting this view.
watch(
	() => props.productId,
	(productId) => {
		if (productId !== worksheet.product.id) {
			worksheet.changeProduct(getProduct(productId))
			cover.value = newCover()
		}
	},
)
// The Facing pages that hold the current Page, left side first.
const shownSides = computed(() => {
	const shown = facingPages(worksheet.pages.length).find(
		({ left, right }) =>
			left === worksheet.currentPage || right === worksheet.currentPage,
	)
	return shown ? sidesOf(shown) : []
})
const sheetHeight = computed(() => heightPerWidth(worksheet.product))
// The Page number (`h-7`, 28 px) and the room of the Template strip (`pb-[66px]`).
const pageExtrasPx = 28 + 66
// 90 % of the fit size of two Pages. `cqw` and `cqh` measure the free area.
const pageHeight = computed(
	() =>
		`calc(0.9 * min(100cqh - ${pageExtrasPx}px, 50cqw * ${sheetHeight.value}))`,
)
const coverHeight = computed(() => `min(100cqh, 100cqw * ${sheetHeight.value})`)

const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const photoColumnCount = 3
const photoColumns = computed(() =>
	distributeInColumns(worksheet.sortedAssetPanel(), photoColumnCount),
)

const isPdfPreviewOpen = ref(false)

const isProductMenuOpen = ref(false)
const productSelector = useTemplateRef<HTMLElement>('productSelectorElement')
onClickOutside(productSelector, () => {
	isProductMenuOpen.value = false
})
const pendingProduct = ref<Product | null>(null)

function chooseProduct(product: Product) {
	isProductMenuOpen.value = false
	if (product.id !== worksheet.product.id) pendingProduct.value = product
}

function confirmProductChange() {
	if (pendingProduct.value) {
		worksheet.changeProduct(pendingProduct.value)
		cover.value = newCover()
		router.replace(`/worksheet/wiski-${pendingProduct.value.id}`)
	}
	pendingProduct.value = null
}

function cancelProductChange(isOpen: boolean) {
	if (!isOpen) pendingProduct.value = null
}

onUnmounted(() => {
	for (const { url } of worksheet.photos()) URL.revokeObjectURL(url)
})

let nextPhotoId = 1

async function addPhotos(files: readonly File[]) {
	for (const file of files) {
		try {
			const { url, width, height } = await readPhoto(file)
			worksheet.upload({
				id: nextPhotoId++,
				name: file.name,
				url,
				width,
				height,
			})
		} catch {
			// An unreadable file is skipped; the rest of the batch still uploads.
		}
	}
}

function uploadPhotos(event: Event) {
	const input = event.target as HTMLInputElement
	const files = Array.from(input.files ?? [])
	// Clearing the input lets the user pick the same file again.
	input.value = ''
	addPhotos(files)
}

const returnedPhotoHighlightMs = 5000
const highlightedPhotoId = ref<number | null>(null)

async function showReturnedPhoto(photoId: number) {
	highlightedPhotoId.value = photoId
	setTimeout(() => {
		if (highlightedPhotoId.value === photoId) highlightedPhotoId.value = null
	}, returnedPhotoHighlightMs)
	await nextTick()
	document
		.querySelector(`[data-photo-id="${photoId}"]`)
		?.scrollIntoView({ block: 'nearest' })
}

function handleDrop({ active, over }: DnDEndEvent) {
	if (active.external) return addPhotos(active.external.files)
	if (!over) return
	const source = active.data as DragSource
	const target = over.data as DropTarget
	const returnedPhoto =
		source.kind === 'slot'
			? worksheet.pages[source.address.page]?.slots[source.address.slot]
			: null
	const deleted = worksheet.drop(source, target)
	if (deleted) URL.revokeObjectURL(deleted.url)
	if (returnedPhoto && target.kind !== 'slot')
		showReturnedPhoto(returnedPhoto.id)
}
</script>

<template>
  <DnDProvider :modifiers="[snapCenterToCursor]">
    <!-- Below 1280×600 the editor keeps that size and this wrapper scrolls. -->
    <div class="fixed inset-0 overflow-auto">
      <div class="flex h-full min-h-[600px] min-w-[1280px] flex-col overflow-hidden bg-white text-neutral-950">
        <header class="flex h-[88px] shrink-0 items-center gap-6 border-b border-neutral-200 bg-primary px-6">
          <img :src="logoSecondary" :alt="$t('editor.logo')" class="h-7 w-[94px] shrink-0 mr-16" />
          <div ref="productSelectorElement" class="relative w-[200px] shrink-0" @keydown.esc="isProductMenuOpen = false">
            <button
              type="button"
              aria-haspopup="menu"
              :aria-expanded="isProductMenuOpen"
              class="flex h-10 w-full items-center gap-2 rounded-lg border border-neutral-200 bg-secondary px-2.5 text-sm font-semibold text-primary hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_5%)] active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)]"
              @click="isProductMenuOpen = !isProductMenuOpen"
            >
              {{ $t(`products.${worksheet.product.id}.name`) }}
              <span class="flex items-center gap-1 text-xs font-medium text-primary">
                <PhBookOpen aria-hidden="true" class="size-3" />
                {{ worksheet.product.pages }}
              </span>
              <PhCaretDown aria-hidden="true" class="ml-auto size-4 text-secondary-foreground" />
            </button>
            <ul
              v-if="isProductMenuOpen"
              role="menu"
              class="absolute top-[calc(100%+4px)] left-0 z-20 w-[264px] rounded-[10px] border border-neutral-200 bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
            >
              <li v-for="product in products" :key="product.id" role="none">
                <button
                  type="button"
                  role="menuitem"
                  class="flex h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-medium hover:bg-neutral-100"
                  :class="{ 'bg-neutral-100': product.id === worksheet.product.id }"
                  @click="chooseProduct(product)"
                >
                  <PhSquare v-if="product.widthCm === product.heightCm" aria-hidden="true" class="size-4 shrink-0" />
                  <PhRectangle v-else aria-hidden="true" class="size-4 shrink-0 rotate-90" />
                  {{ $t(`products.${product.id}.name`) }}
                  <span class="flex items-center gap-1 text-xs font-medium text-neutral-500">
                    <PhBookOpen aria-hidden="true" class="size-3" />
                    {{ product.pages }}
                  </span>
                  <PhCheck v-if="product.id === worksheet.product.id" aria-hidden="true" class="ml-auto size-4" />
                </button>
              </li>
            </ul>
          </div>

          <div aria-hidden="true" class="w-[70px] shrink-0" />
          <ThumbnailPanel
            v-if="!isEditingCover"
            class="max-w-[816px] flex-1"
            :pages="worksheet.pages"
            :current="worksheet.currentPage"
            :aspect-ratio="aspectRatio(worksheet.product)"
            :position-and-zoom="worksheet.positionAndZoom"
            @select="(page) => (worksheet.currentPage = page)"
            @previous="worksheet.previousPage()"
            @next="worksheet.nextPage()"
          />
          <!-- 19 px from the top, like the page arrows; 20 px from the right edge. -->
          <LanguageSelector class="mt-[19px] -mr-1 ml-auto self-start" />
        </header>

        <div class="flex min-h-0 flex-1">
          <DropArea
            v-if="!isEditingCover"
            as="aside"
            :target="{ kind: 'asset-panel' }"
            :external="{ files: 'image/*' }"
            :overlay="PanelOverlay"
            class="flex w-side-panel shrink-0 flex-col border-r border-neutral-200 bg-white outline-none data-[over=true]:bg-neutral-50"
            @drop="handleDrop"
          >
            <div class="flex h-14 shrink-0 items-center gap-2 px-4">
              <button
                type="button"
                :aria-label="$t('editor.sort.vertical')"
                :title="$t('editor.sort.vertical')"
                :aria-pressed="worksheet.sort === 'vertical'"
                class="flex size-8 items-center justify-center rounded-lg border border-neutral-200 bg-secondary hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_5%)] active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
                @click="worksheet.toggleSort('vertical')"
              >
                <PhRectangle aria-hidden="true" class="size-4 rotate-90" />
              </button>
              <button
                type="button"
                :aria-label="$t('editor.sort.horizontal')"
                :title="$t('editor.sort.horizontal')"
                :aria-pressed="worksheet.sort === 'horizontal'"
                class="flex size-8 items-center justify-center rounded-lg border border-neutral-200 bg-secondary hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_5%)] active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] aria-pressed:border-neutral-900 aria-pressed:bg-neutral-900 aria-pressed:text-white"
                @click="worksheet.toggleSort('horizontal')"
              >
                <PhRectangle aria-hidden="true" class="size-4" />
              </button>
            </div>

            <div class="relative min-h-0 flex-1">
              <div class="h-full overflow-y-auto px-4">
                <button
                  v-if="worksheet.assetPanel.length === 0"
                  type="button"
                  class="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 text-sm text-neutral-500"
                  @click="fileInput?.click()"
                >
                  <PhUploadSimple aria-hidden="true" class="size-6 text-neutral-400" />
                  {{ $t('editor.uploadHint') }}
                </button>
                <ul v-else :aria-label="$t('editor.photos')" class="flex gap-2">
                  <li v-for="(column, columnIndex) in photoColumns" :key="columnIndex" class="min-w-0 flex-1">
                    <ul class="flex flex-col gap-2">
                      <AssetPanelPhoto v-for="photo in column" :key="photo.id" :photo="photo" :highlighted="photo.id === highlightedPhotoId" />
                    </ul>
                  </li>
                </ul>
              </div>
              <DropArea
                :target="{ kind: 'trash' }"
                :overlay="TrashOverlay"
                :title="$t('editor.trash')"
                class="absolute right-[33px] bottom-[26px] flex size-[76px] items-center justify-center rounded-full border border-neutral-200 bg-secondary shadow-[0_2px_8px_rgba(0,0,0,0.12)] data-[over=true]:border-neutral-900 data-[over=true]:bg-neutral-900 data-[over=true]:text-white"
                @drop="handleDrop"
              >
                <PhTrash aria-hidden="true" class="size-9" />
                <span class="sr-only">{{ $t('editor.trash') }}</span>
              </DropArea>
            </div>

            <div class="shrink-0 p-4">
              <label
                :title="$t('editor.upload')"
                class="flex h-10 cursor-pointer items-center justify-center rounded-lg border border-dashed border-neutral-400 bg-secondary hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_5%)] active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] has-focus-visible:ring-2 has-focus-visible:ring-neutral-900"
              >
                <PhUploadSimple aria-hidden="true" class="size-4" />
                <span class="sr-only">{{ $t('editor.upload') }}</span>
                <input ref="fileInput" type="file" accept="image/*" multiple class="sr-only" @change="uploadPhotos" />
              </label>
            </div>
          </DropArea>
          <ToolPanel
            v-else
            class="border-r border-neutral-200"
            :selected="cover.selected"
            :color-scheme="cover.colorScheme"
            :typeface-name="selectedCoverText?.typeface ?? ''"
            :selected-text="selectedCoverText?.text ?? ''"
            :text-style="selectedTextStyle"
            @select-color-scheme="cover.setColorScheme"
            @select-typeface="cover.setTypeface"
            @select-illustration="cover.addIllustration"
            @set-letter-size="(pt) => formatSelectedText((id) => cover.setLetterSize(id, pt))"
            @set-line-spacing="(multiple) => formatSelectedText((id) => cover.setLineSpacing(id, multiple))"
            @set-letter-spacing="(value) => formatSelectedText((id) => cover.setLetterSpacing(id, value))"
            @toggle-underline="formatSelectedText(cover.toggleUnderline)"
            @toggle-strikethrough="formatSelectedText(cover.toggleStrikethrough)"
            @cycle-alignment="formatSelectedText(cover.cycleAlignment)"
            @done="isEditingCover = false"
          />

          <div class="flex min-w-0 flex-1 flex-col">
            <section :aria-label="$t('editor.worksheet')" class="relative min-h-0 flex-1 bg-neutral-100">
              <!-- The free area: the right margin keeps the floating buttons off the Pages. -->
              <div class="absolute inset-y-6 right-32 left-6 flex items-center justify-center [container-type:size]">
                <!-- The bottom padding keeps room for the Template strip, which floats. -->
                <div v-if="!isEditingCover" class="flex pb-[66px]">
                  <template v-for="{ side, pageIndex } in shownSides" :key="side">
                    <div v-if="pageIndex !== null" class="relative flex">
                      <WorksheetPage
                        :worksheet="worksheet"
                        :page-index="pageIndex"
                        :side="side"
                        :height="pageHeight"
                        @drop="handleDrop"
                      />
                      <TemplateStrip
                        v-if="pageIndex === worksheet.currentPage"
                        class="absolute top-full left-1/2 z-20 mt-4 -translate-x-1/2"
                        :worksheet="worksheet"
                        :page-index="pageIndex"
                      />
                    </div>
                    <InsideCover
                      v-else
                      :product="worksheet.product"
                      :height="pageHeight"
                      :side="side"
                    />
                  </template>
                </div>

                <div v-else class="flex" :style="{ height: coverHeight }">
                  <CoverPreview :cover="cover" :sheet-height="sheetHeight" />
                </div>
              </div>

              <!-- PROTOTYPE: order buttons without behavior, to feel the interaction. Delete or replace. -->
              <div class="absolute right-8 bottom-5 flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  :aria-label="$t('editor.pay')"
                  :title="$t('editor.pay')"
                  class="flex size-20 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-transform hover:scale-105 hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_5%)] active:scale-95 active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <PhCreditCard aria-hidden="true" class="size-10" />
                </button>
                <button
                  type="button"
                  :aria-label="$t('editor.editCover')"
                  :title="$t('editor.editCover')"
                  :aria-pressed="isEditingCover"
                  class="flex size-14 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-transform hover:scale-105 hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_5%)] active:scale-95 active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-[color-mix(in_oklab,var(--primary)_80%,transparent)] aria-pressed:active:bg-[color-mix(in_oklab,var(--primary)_65%,transparent)]"
                  @click="isEditingCover = !isEditingCover"
                >
                  <PhBook aria-hidden="true" class="size-7" />
                </button>
                <button
                  type="button"
                  :aria-label="$t('editor.previewPdf')"
                  :title="$t('editor.previewPdf')"
                  @click="isPdfPreviewOpen = true"
                  class="flex size-14 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground shadow-[0_2px_8px_rgba(0,0,0,0.12)] transition-transform hover:scale-105 hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_5%)] active:scale-95 active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <PhEye aria-hidden="true" class="size-8" />
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>

    <PdfPreviewDialog
      v-model:open="isPdfPreviewOpen"
      :product="worksheet.product"
      :pages="worksheet.pages"
      :position-and-zoom="(address) => worksheet.positionAndZoom(address)"
    />

    <AlertDialogRoot :open="pendingProduct !== null" @update:open="cancelProductChange">
      <AlertDialogPortal>
        <AlertDialogOverlay class="fixed inset-0 z-30 bg-neutral-950/50" />
        <AlertDialogContent
          class="fixed top-1/2 left-1/2 z-40 w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-neutral-200 bg-white p-6 shadow-[0_8px_32px_rgba(0,0,0,0.16)]"
        >
          <AlertDialogTitle class="text-lg font-semibold">{{ $t('editor.changeProduct.title') }}</AlertDialogTitle>
          <AlertDialogDescription class="mt-2 text-sm text-neutral-500">
            {{ $t('editor.changeProduct.message') }}
          </AlertDialogDescription>
          <div class="mt-6 flex justify-end gap-2">
            <AlertDialogCancel class="h-10 rounded-lg bg-neutral-900 px-4 text-sm font-medium text-neutral-50">
              {{ $t('editor.changeProduct.cancel') }}
            </AlertDialogCancel>
            <button type="button" class="h-10 rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium" @click="confirmProductChange">
              {{ $t('editor.changeProduct.confirm') }}
            </button>
          </div>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialogRoot>
  </DnDProvider>
</template>

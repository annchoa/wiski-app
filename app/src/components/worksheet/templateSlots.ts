import { framedSpacing } from '@/lib/slotRects'
import type { Margins } from '@/lib/worksheet'

// Tailwind scans this file, so every class is written out in full.
const grids: Record<string, string> = {
	single: 'grid-cols-1 grid-rows-1',
	stacked: 'grid-cols-1 grid-rows-2',
	'side-by-side': 'grid-cols-2 grid-rows-1',
	'large-and-two-small':
		'grid-cols-2 grid-rows-[24fr_14fr] [&>:first-child]:col-span-2',
	'grid-of-four': 'grid-cols-2 grid-rows-2',
}

const thumbSpacing = 'gap-0.5 p-[5px]'
const thumbnailPanelSpacing = 'gap-0.5 p-[3px]'

function spacing(margins: Margins, framed: string) {
	return margins === 'full-bleed' ? 'gap-0 p-0' : framed
}

export function slotsOnPage(templateId: string) {
	return grids[templateId]
}

// `cqh` is a percentage of the height of the page, which is a size container.
function ofPageHeight(fraction: number) {
	return `${fraction * 100}cqh`
}

export function spacingOnPage(margins: Margins) {
	if (margins === 'full-bleed') return { padding: '0', gap: '0' }
	return {
		padding: ofPageHeight(framedSpacing.margin),
		gap: ofPageHeight(framedSpacing.gap),
	}
}

export function slotsInThumbnailPanel(templateId: string, margins: Margins) {
	return `${grids[templateId]} ${spacing(margins, thumbnailPanelSpacing)}`
}

export function slotsInThumbnail(templateId: string, margins: Margins) {
	return `${grids[templateId]} ${spacing(margins, thumbSpacing)}`
}

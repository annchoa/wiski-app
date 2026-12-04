export type FacingPages = { left: number | null; right: number | null }

export function facingPages(pageCount: number): FacingPages[] {
	if (pageCount === 0) return []
	const facing: FacingPages[] = [{ left: null, right: 0 }]
	for (let left = 1; left < pageCount; left += 2) {
		const right = left + 1 < pageCount ? left + 1 : null
		facing.push({ left, right })
	}
	return facing
}

export type Side = 'left' | 'right'

const sides: Side[] = ['left', 'right']

export function sidesOf(facing: FacingPages) {
	return sides.map((side) => ({ side, pageIndex: facing[side] }))
}

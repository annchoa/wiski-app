export type Cover = 'hard' | 'soft'

// The API owns the data: the `product` table (see specs/database.md).
export interface Product {
	id: 'route' | 'moment'
	widthCm: number
	heightCm: number
	cover: Cover
	pages: number
	price: number
	discountPercent: number
}

export function heightPerWidth({
	widthCm,
	heightCm,
}: Pick<Product, 'widthCm' | 'heightCm'>) {
	return heightCm / widthCm
}

// The proportion of the Product, as a CSS `aspect-ratio`.
export function aspectRatio({
	widthCm,
	heightCm,
}: Pick<Product, 'widthCm' | 'heightCm'>) {
	return `${widthCm} / ${heightCm}`
}

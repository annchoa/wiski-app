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

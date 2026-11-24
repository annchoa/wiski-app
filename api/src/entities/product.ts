import { Column, Entity, PrimaryColumn } from 'typeorm'

@Entity('product')
export class Product {
	@PrimaryColumn('text')
	id: string

	@Column('integer', { name: 'width_cm' })
	widthCm: number

	@Column('integer', { name: 'height_cm' })
	heightCm: number

	@Column('text')
	cover: 'hard' | 'soft'

	@Column('integer')
	pages: number

	@Column('integer')
	price: number

	@Column('integer', { name: 'discount_percent' })
	discountPercent: number
}

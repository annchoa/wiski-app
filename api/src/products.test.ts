import { afterAll, beforeAll, expect, test } from 'bun:test'
import { dataSource } from './data-source'
import { listProducts } from './products'

beforeAll(async () => {
	await dataSource.initialize()
})

afterAll(async () => {
	await dataSource.destroy()
})

// Values copied from app/src/lib/products.ts.
test('lists the two products of the frontend', async () => {
	const products = await listProducts()

	expect(products).toHaveLength(2)
	expect(products).toContainEqual({
		id: 'route',
		widthCm: 20,
		heightCm: 20,
		cover: 'hard',
		pages: 20,
		price: 60,
		discountPercent: 30,
	})
	expect(products).toContainEqual({
		id: 'moment',
		widthCm: 20,
		heightCm: 28,
		cover: 'soft',
		pages: 25,
		price: 55,
		discountPercent: 40,
	})
})

import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { loadProducts } from '../actions/loadProducts'
import { createWikiRouter } from '../router'
import { getProduct, products, setProducts } from '../stores/products'

const apiProducts = [
	{
		id: 'moment',
		widthCm: 20,
		heightCm: 28,
		cover: 'soft',
		pages: 25,
		price: 55,
		discountPercent: 40,
	},
]

describe('loadProducts', () => {
	it('asks the API for the products and keeps them in the store', async () => {
		setProducts([])
		const fetchMock = vi.fn(async () => Response.json(apiProducts))
		vi.stubGlobal('fetch', fetchMock)

		await loadProducts()

		expect(fetchMock).toHaveBeenCalledWith('/api/products')
		expect(products.value).toEqual(apiProducts)
		expect(getProduct('moment').pages).toBe(25)
	})

	it('runs before the router enters a view', async () => {
		setProducts([])
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => Response.json(apiProducts)),
		)

		await createWikiRouter(createMemoryHistory()).push('/')

		expect(products.value).toEqual(apiProducts)
	})

	it('fails when the API answers with an error', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response('boom', { status: 500 })),
		)

		await expect(loadProducts()).rejects.toThrow('500')
	})
})

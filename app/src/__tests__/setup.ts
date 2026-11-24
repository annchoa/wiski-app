import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/vue'
import { afterEach, beforeEach, vi } from 'vitest'
import { setProducts } from '../stores/products'

// The same two products the API serves (see api/src/migrations).
const apiProducts = [
	{
		id: 'route',
		widthCm: 20,
		heightCm: 20,
		cover: 'hard',
		pages: 20,
		price: 60,
		discountPercent: 30,
	},
	{
		id: 'moment',
		widthCm: 20,
		heightCm: 28,
		cover: 'soft',
		pages: 25,
		price: 55,
		discountPercent: 40,
	},
] as const

// Views read the store synchronously, so each test starts with it loaded.
beforeEach(() => {
	vi.stubGlobal('fetch', async () => Response.json(apiProducts))
	setProducts([...apiProducts])
})

afterEach(() => {
	cleanup()
	localStorage.clear()
})

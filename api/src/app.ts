import express from 'express'
import type { Product } from './entities/product'
import { listProducts } from './products'

// The caller passes the time the cache keeps an answer; 0 turns it off.
export function createApp(cacheTtlMs: number) {
	const app = express()

	app.get('/health', (_request, response) => {
		response.json({ status: 'ok' })
	})

	let cached: { products: Product[]; expiresAt: number } | undefined
	app.get('/products', async (_request, response) => {
		if (!cached || cached.expiresAt <= Date.now()) {
			cached = {
				products: await listProducts(),
				expiresAt: Date.now() + cacheTtlMs,
			}
		}
		response.json(cached.products)
	})

	return app
}

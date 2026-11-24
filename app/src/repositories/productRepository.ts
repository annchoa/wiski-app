import type { Product } from '@/lib/products'

export async function findAllProducts(): Promise<Product[]> {
	const response = await fetch('/api/products')
	if (!response.ok) {
		throw new Error(`GET /api/products failed with status ${response.status}`)
	}
	return response.json()
}

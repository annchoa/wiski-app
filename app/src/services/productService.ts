import type { Product } from '@/lib/products'
import { findAllProducts } from '@/repositories/productRepository'

export function listProducts(): Promise<Product[]> {
	return findAllProducts()
}

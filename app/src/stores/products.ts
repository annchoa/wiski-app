import { ref } from 'vue'
import type { Product } from '@/lib/products'

export const products = ref<Product[]>([])

export function setProducts(loaded: Product[]) {
	products.value = loaded
}

export function getProduct(id: string): Product {
	const product = products.value.find((candidate) => candidate.id === id)
	if (!product) throw new Error(`Unknown product: ${id}`)
	return product
}

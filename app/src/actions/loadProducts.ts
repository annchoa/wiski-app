import { listProducts } from '@/services/productService'
import { setProducts } from '@/stores/products'

export async function loadProducts(): Promise<void> {
	setProducts(await listProducts())
}

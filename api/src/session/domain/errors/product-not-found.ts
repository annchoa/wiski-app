export class ProductNotFound extends Error {
	constructor(productId: string) {
		super(`Product not found: ${productId}`)
	}
}

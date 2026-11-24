import { dataSource } from './data-source'
import { Product } from './entities/product'

export function listProducts(): Promise<Product[]> {
	return dataSource.getRepository(Product).find()
}

export interface ProductCatalog {
	findById(id: string): Promise<{ id: string; pages: number } | undefined>
}

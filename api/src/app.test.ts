import { afterAll, beforeAll, expect, test } from 'bun:test'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp } from './app'
import { dataSource } from './data-source'

beforeAll(async () => {
	await dataSource.initialize()
})

afterAll(async () => {
	await dataSource.destroy()
})

async function get(cacheTtlMs: number, path: string) {
	const server: Server = await new Promise((resolve) => {
		const listening = createApp(cacheTtlMs).listen(0, () => resolve(listening))
	})
	const { port } = server.address() as AddressInfo
	const response = await fetch(`http://localhost:${port}${path}`)
	server.close()
	return response
}

async function setRoutePrice(price: number) {
	await dataSource.query("UPDATE product SET price = $1 WHERE id = 'route'", [
		price,
	])
}

test('GET /products lists the two products', async () => {
	const response = await get(0, '/products')

	expect(response.status).toBe(200)
	const products = await response.json()
	expect(products).toHaveLength(2)
	expect(products).toContainEqual({
		id: 'route',
		widthCm: 20,
		heightCm: 20,
		cover: 'hard',
		pages: 20,
		price: 60,
		discountPercent: 30,
	})
})

test('GET /products answers from the cache until it expires', async () => {
	const app = createApp(60_000)
	const server: Server = await new Promise((resolve) => {
		const listening = app.listen(0, () => resolve(listening))
	})
	const { port } = server.address() as AddressInfo
	const url = `http://localhost:${port}/products`
	try {
		await fetch(url)
		await setRoutePrice(99)
		const cached = await (await fetch(url)).json()

		expect(cached).toContainEqual(
			expect.objectContaining({ id: 'route', price: 60 }),
		)
	} finally {
		await setRoutePrice(60)
		server.close()
	}
})

test('GET /products reads the database when the cache is off', async () => {
	try {
		await setRoutePrice(99)
		const products = await (await get(0, '/products')).json()

		expect(products).toContainEqual(
			expect.objectContaining({ id: 'route', price: 99 }),
		)
	} finally {
		await setRoutePrice(60)
	}
})

import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { createApp } from './app'
import { dataSource } from './data-source'

const createdIds: string[] = []
const servers: Server[] = []

async function start(newSessionsPerHour = 1000) {
	const server: Server = await new Promise((resolve) => {
		const app = createApp(0, { newSessionsPerHour })
		const listening = app.listen(0, () => resolve(listening))
	})
	servers.push(server)
	const { port } = server.address() as AddressInfo
	return `http://localhost:${port}`
}

function postSession(baseUrl: string, body: unknown) {
	return fetch(`${baseUrl}/sessions`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	})
}

async function createSession(baseUrl: string, productId: string) {
	const response = await postSession(baseUrl, { productId })
	const session = (await response.json()) as {
		id: string
		productId: string
		version: number
		status: string
		pages: unknown[]
		cover: { title: { edited: boolean } }
	}
	createdIds.push(session.id)
	return { response, session }
}

beforeAll(async () => {
	await dataSource.initialize()
})

afterEach(async () => {
	for (const server of servers.splice(0)) server.close()
	for (const id of createdIds.splice(0)) {
		await dataSource.query('DELETE FROM session WHERE id = $1', [id])
	}
})

afterAll(async () => {
	await dataSource.destroy()
})

test('POST /sessions creates a Session and answers with it whole', async () => {
	const baseUrl = await start()

	const { response, session } = await createSession(baseUrl, 'route')

	expect(response.status).toBe(201)
	expect(session.id).toMatch(/^[A-Za-z0-9_-]{22}$/)
	expect(session.productId).toBe('route')
	expect(session.version).toBe(0)
	expect(session.status).toBe('editing')
	expect(session.pages).toHaveLength(20)
	expect(session.cover.title.edited).toBe(false)
})

test('GET /sessions/:id answers with the Session created', async () => {
	const baseUrl = await start()
	const { session } = await createSession(baseUrl, 'moment')

	const response = await fetch(`${baseUrl}/sessions/${session.id}`)

	expect(response.status).toBe(200)
	expect(await response.json()).toEqual(session)
})

test('GET /sessions/:id answers 404 session_not_found for an unknown id', async () => {
	const baseUrl = await start()

	const response = await fetch(`${baseUrl}/sessions/AAAAAAAAAAAAAAAAAAAAAA`)

	expect(response.status).toBe(404)
	expect(await response.json()).toEqual({ code: 'session_not_found' })
})

test('GET /sessions/:id answers 404 for a Session that expired', async () => {
	const baseUrl = await start()
	const { session } = await createSession(baseUrl, 'route')
	await dataSource.query(
		"UPDATE session SET expires_at = now() - interval '1 second' WHERE id = $1",
		[session.id],
	)

	const response = await fetch(`${baseUrl}/sessions/${session.id}`)

	expect(response.status).toBe(404)
	expect(await response.json()).toEqual({ code: 'session_not_found' })
})

test('POST /sessions answers 400 invalid_request without a productId', async () => {
	const baseUrl = await start()

	const response = await postSession(baseUrl, {})

	expect(response.status).toBe(400)
	expect(await response.json()).toEqual({ code: 'invalid_request' })
})

test('POST /sessions answers 400 invalid_request for an unknown Product', async () => {
	const baseUrl = await start()

	const response = await postSession(baseUrl, { productId: 'missing' })

	expect(response.status).toBe(400)
	expect(await response.json()).toEqual({ code: 'invalid_request' })
})

function patchSession(baseUrl: string, id: string, body: unknown) {
	return fetch(`${baseUrl}/sessions/${id}`, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	})
}

const frameOp = {
	type: 'setPageMarginsMode',
	pageNumber: 1,
	marginsMode: 'framed',
}

test('PATCH /sessions/:id applies the operations and answers with the Session whole', async () => {
	const baseUrl = await start()
	const { session } = await createSession(baseUrl, 'route')

	const response = await patchSession(baseUrl, session.id, {
		version: 0,
		ops: [frameOp],
	})

	expect(response.status).toBe(200)
	const edited = (await response.json()) as typeof session & {
		pages: { margins: string }[]
	}
	expect(edited.version).toBe(1)
	expect(edited.pages[0]?.margins).toBe('framed')
})

test('PATCH /sessions/:id answers 409 version_conflict for an old version', async () => {
	const baseUrl = await start()
	const { session } = await createSession(baseUrl, 'route')
	await patchSession(baseUrl, session.id, { version: 0, ops: [frameOp] })

	const response = await patchSession(baseUrl, session.id, {
		version: 0,
		ops: [frameOp],
	})

	expect(response.status).toBe(409)
	expect(await response.json()).toEqual({ code: 'version_conflict' })
})

test('PATCH /sessions/:id answers 423 session_locked for a locked Session', async () => {
	const baseUrl = await start()
	const { session } = await createSession(baseUrl, 'route')
	await dataSource.query("UPDATE session SET status = 'locked' WHERE id = $1", [
		session.id,
	])

	const response = await patchSession(baseUrl, session.id, {
		version: 0,
		ops: [frameOp],
	})

	expect(response.status).toBe(423)
	expect(await response.json()).toEqual({ code: 'session_locked' })
})

test('PATCH /sessions/:id answers 422 invalid_operation with the index of the operation', async () => {
	const baseUrl = await start()
	const { session } = await createSession(baseUrl, 'route')

	const response = await patchSession(baseUrl, session.id, {
		version: 0,
		ops: [frameOp, { ...frameOp, pageNumber: 99 }],
	})

	expect(response.status).toBe(422)
	expect(await response.json()).toEqual({
		code: 'invalid_operation',
		index: 1,
	})
})

test('PATCH /sessions/:id answers 404 session_not_found for an unknown id', async () => {
	const baseUrl = await start()

	const response = await patchSession(baseUrl, 'AAAAAAAAAAAAAAAAAAAAAA', {
		version: 0,
		ops: [frameOp],
	})

	expect(response.status).toBe(404)
	expect(await response.json()).toEqual({ code: 'session_not_found' })
})

test('PATCH /sessions/:id changes the Template of a Page', async () => {
	const baseUrl = await start()
	const { session } = await createSession(baseUrl, 'route')

	const response = await patchSession(baseUrl, session.id, {
		version: 0,
		ops: [{ type: 'setPageTemplate', pageNumber: 1, templateId: 'stacked' }],
	})

	expect(response.status).toBe(200)
	const edited = (await response.json()) as { pages: { templateId: string }[] }
	expect(edited.pages[0]?.templateId).toBe('stacked')
})

test.each([
	['without a version', { ops: [frameOp] }],
	['with a version that is not a number', { version: '0', ops: [frameOp] }],
	['without ops', { version: 0 }],
	[
		'with an operation of an unknown type',
		{ version: 0, ops: [{ type: 'x' }] },
	],
	[
		'with an operation of a bad shape',
		{ version: 0, ops: [{ ...frameOp, marginsMode: 'wide' }] },
	],
	[
		'with a Template id that is not a string',
		{ version: 0, ops: [{ type: 'setPageTemplate', pageNumber: 1 }] },
	],
])(
	'PATCH /sessions/:id answers 400 invalid_request %s',
	async (_name, body) => {
		const baseUrl = await start()
		const { session } = await createSession(baseUrl, 'route')

		const response = await patchSession(baseUrl, session.id, body)

		expect(response.status).toBe(400)
		expect(await response.json()).toEqual({ code: 'invalid_request' })
	},
)

test('POST /sessions answers 429 after the limit of new Sessions per hour', async () => {
	const baseUrl = await start(2)
	await createSession(baseUrl, 'route')
	await createSession(baseUrl, 'route')

	const response = await postSession(baseUrl, { productId: 'route' })

	expect(response.status).toBe(429)
	expect(await response.json()).toEqual({ code: 'rate_limited' })
})

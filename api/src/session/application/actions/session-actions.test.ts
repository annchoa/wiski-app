import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { dataSource } from '../../../data-source'
import { ProductNotFound } from '../../domain/errors/product-not-found'
import { SessionNotFound } from '../../domain/errors/session-not-found'
import { VersionConflict } from '../../domain/errors/version-conflict'
import { TypeOrmProductCatalog } from '../../infrastructure/persistence/repositories/typeorm-product-catalog'
import { TypeOrmSessionRepository } from '../../infrastructure/persistence/repositories/typeorm-session-repository'
import { CreateSession } from './create-session'
import { EditSession } from './edit-session'
import { GetSession } from './get-session'

const sessions = new TypeOrmSessionRepository(dataSource)
const createSession = new CreateSession(
	sessions,
	new TypeOrmProductCatalog(dataSource),
)
const getSession = new GetSession(sessions)
const editSession = new EditSession(sessions)

const now = new Date('2026-11-24T10:00:00Z')
const createdIds: string[] = []

async function create(productId: string, at = now) {
	const session = await createSession.execute(productId, at)
	createdIds.push(session.id)
	return session
}

beforeAll(async () => {
	await dataSource.initialize()
})

afterEach(async () => {
	// The tables cascade: deleting the session row removes its pages and Cover.
	for (const id of createdIds.splice(0)) {
		await dataSource.query('DELETE FROM session WHERE id = $1', [id])
	}
})

afterAll(async () => {
	await dataSource.destroy()
})

test('a created Session reads back whole, with the pages of its Product', async () => {
	const created = await create('moment')

	const read = await getSession.execute(created.id, now)

	expect(read.toJSON()).toEqual(created.toJSON())
	expect(read.pages).toHaveLength(25)
})

test('a Session of the Route Product has 20 pages', async () => {
	const created = await create('route')

	expect((await getSession.execute(created.id, now)).pages).toHaveLength(20)
})

test('creating a Session of an unknown Product fails', async () => {
	await expect(createSession.execute('missing', now)).rejects.toBeInstanceOf(
		ProductNotFound,
	)
})

test('reading an unknown id fails as not found', async () => {
	await expect(
		getSession.execute('AAAAAAAAAAAAAAAAAAAAAA', now),
	).rejects.toBeInstanceOf(SessionNotFound)
})

const frame = {
	type: 'setPageMarginsMode',
	pageNumber: 2,
	marginsMode: 'framed',
} as const

test('an edit is stored: the next read has the change and the next version', async () => {
	const created = await create('route')

	await editSession.execute(created.id, 0, [frame], now)

	const read = await getSession.execute(created.id, now)
	expect(read.version).toBe(1)
	expect(read.pages[1]?.margins).toBe('framed')
	expect(read.pages[0]?.margins).toBe('full-bleed')
})

test('of two edits that read the same version, one wins and one conflicts', async () => {
	const created = await create('route')

	const results = await Promise.allSettled([
		editSession.execute(created.id, 0, [frame], now),
		editSession.execute(created.id, 0, [frame], now),
	])

	const failed = results.filter(({ status }) => status === 'rejected')
	expect(failed).toHaveLength(1)
	expect((failed[0] as PromiseRejectedResult).reason).toBeInstanceOf(
		VersionConflict,
	)
	expect((await getSession.execute(created.id, now)).version).toBe(1)
})

test('an edit of an unknown Session fails as not found', async () => {
	await expect(
		editSession.execute('AAAAAAAAAAAAAAAAAAAAAA', 0, [frame], now),
	).rejects.toBeInstanceOf(SessionNotFound)
})

test('reading an expired Session fails as not found', async () => {
	const created = await create('route')
	const afterExpiry = new Date('2026-12-24T10:00:01Z')

	await expect(
		getSession.execute(created.id, afterExpiry),
	).rejects.toBeInstanceOf(SessionNotFound)
})

test('a new Template of a Page is stored', async () => {
	const created = await create('route')
	const stack = {
		type: 'setPageTemplate',
		pageNumber: 2,
		templateId: 'stacked',
	} as const

	await editSession.execute(created.id, 0, [stack], now)

	const read = await getSession.execute(created.id, now)
	expect(read.pages[1]?.templateId).toBe('stacked')
	expect(read.pages[0]?.templateId).toBe('single')
})

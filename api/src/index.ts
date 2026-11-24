import { createApp } from './app'
import { dataSource } from './data-source'

// Products change rarely: five minutes of cache spares the database.
const productsCacheMs = 5 * 60 * 1000

await dataSource.initialize()

const port = Number(process.env.PORT ?? 3000)
createApp(productsCacheMs).listen(port, () => {
	console.log(`API listening on port ${port}`)
})

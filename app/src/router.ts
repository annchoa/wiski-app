import { createRouter, type RouterHistory } from 'vue-router'
import { loadProducts } from './actions/loadProducts'
import { products } from './stores/products'
import HomeView from './views/HomeView.vue'
import WorksheetView from './views/WorksheetView.vue'

export function createWikiRouter(history: RouterHistory) {
	const router = createRouter({
		history,
		routes: [
			{ path: '/', component: HomeView },
			{
				path: '/worksheet/wiski-:productId(route|moment)',
				component: WorksheetView,
				props: true,
			},
		],
	})

	// The views read the products synchronously: load them before any view.
	router.beforeEach(async () => {
		if (products.value.length === 0) await loadProducts()
	})

	return router
}

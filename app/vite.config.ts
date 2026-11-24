import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
	// GitHub Pages serves the app under /<repo>/; the deploy workflow sets BASE_PATH.
	base: process.env.BASE_PATH ?? '/',
	plugins: [vue(), vueDevTools(), tailwindcss()],
	server: {
		// The api service of docker-compose answers under /api.
		proxy: {
			'/api': {
				target: process.env.API_URL ?? 'http://api:3000',
				rewrite: (path) => path.replace(/^\/api/, ''),
			},
		},
	},
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},
})

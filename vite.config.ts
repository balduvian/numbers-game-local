import { defineConfig } from 'vite';

const isDevelopment = process.env.NODE_ENV === 'development';

export default defineConfig({
	input: 'index.html',
	base: isDevelopment ? '/' : '/numbers-game-local/',
	build: {
		outDir: 'docs',
	},
});

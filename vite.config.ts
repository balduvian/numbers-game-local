import { defineConfig } from 'vite';

export default defineConfig({
	input: 'index.html',
	base: '/numbers-game-local/',
	build: {
		outDir: 'docs',
	},
});

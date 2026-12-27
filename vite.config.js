import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({ base: './', server: { hmr: false }, plugins: [viteSingleFile()], build: { chunkSizeWarningLimit: 2000 } });

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
// `npm run build` -> dist/ (split files, for hosting). `npm run build:single` -> one self-contained HTML.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  assetsInclude: ['**/*.pdf'],
  build: mode === 'single' ? { outDir: 'dist-single', assetsInlineLimit: 100000000 } : { assetsInlineLimit: 0 },
}));

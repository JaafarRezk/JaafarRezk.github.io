import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { page } from './src/render.js';
const preview = process.env.VITE_PREVIEW === '1'; // one self-contained file
export default defineConfig({
  base: './',
  build: { outDir: preview ? 'dist-preview' : 'dist', copyPublicDir: !preview, chunkSizeWarningLimit: 1200 },
  plugins: [
    // The English page is written into the HTML at build time so search engines and link previews can read it.
    { name: 'prerender', transformIndexHtml: (h) => h.replace('<!--page-->', () => page('en')) },
    preview && viteSingleFile(),
  ],
});

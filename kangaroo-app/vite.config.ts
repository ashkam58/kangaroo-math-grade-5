import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// KaTeX's stylesheet lists every font three times (woff2, woff, ttf).
// Every modern browser reads woff2, so keep only that one to stop the
// single HTML file from carrying the same fonts three times over.
function katexWoff2Only(): Plugin {
  return {
    name: 'katex-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/katex(\.min)?\.css$/.test(id.split('?')[0])) return null;
      return code.replace(/,\s*url\([^)]*\.woff\)\s*format\(["']woff["']\)/g, '')
                 .replace(/,\s*url\([^)]*\.ttf\)\s*format\(["']truetype["']\)/g, '');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [katexWoff2Only(), viteSingleFile()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 6000,
    cssCodeSplit: false,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
} as any);

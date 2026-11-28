/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Social previews need full addresses (https://...). At build time, turn
 * the relative Open Graph image path into one using VITE_SITE_URL (set from
 * APP_URL in CI, so each environment points at itself). Without it, the
 * relative path is kept.
 */
function absoluteOpenGraph(): Plugin {
  return {
    name: 'absolute-open-graph',
    transformIndexHtml(html) {
      const site = (process.env.VITE_SITE_URL ?? '').replace(/\/+$/, '');
      if (!/^https?:\/\//.test(site)) return html;
      return html
        .replace('content="/og-image.png"', `content="${site}/og-image.png"`)
        .replace(
          '<meta property="og:type"',
          `<meta property="og:url" content="${site}/" />\n    <meta property="og:type"`,
        );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), absoluteOpenGraph()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.ts',
  },
});

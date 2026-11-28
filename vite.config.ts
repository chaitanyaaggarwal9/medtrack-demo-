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
      const site = siteOrigin(process.env.VITE_SITE_URL);
      if (site === null) return html;
      // Replacer functions, so "$" in a value is never read as a pattern.
      return html
        .replace(
          'content="/og-image.png"',
          () => `content="${site}/og-image.png"`,
        )
        .replace(
          '<meta property="og:type"',
          () =>
            `<meta property="og:url" content="${site}/" />\n    <meta property="og:type"`,
        );
    },
  };
}

/**
 * The site's origin (e.g. "https://example.netlify.app"), or null when not
 * set. A value that is set but is not a proper https address (http only for
 * localhost) stops the build, so a typo in the CI variable is noticed.
 */
function siteOrigin(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('VITE_SITE_URL is not a valid address.');
  }
  const localhost =
    url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && localhost)) {
    throw new Error('VITE_SITE_URL must start with https://');
  }
  // URL.origin only contains scheme, host and port: no quotes or tags.
  return url.origin;
}

export default defineConfig({
  plugins: [react(), tailwindcss(), absoluteOpenGraph()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.ts',
  },
});

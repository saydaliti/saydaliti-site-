// صيدليتي — الموقع التسويقي saydaliti.site: Vite build for GitHub Pages. At build time only: a strict
// Content-Security-Policy <meta> (scripts and styles from this site only, network only to the `lead` function,
// no frames, no plugins). No service worker: a marketing page should always show the latest text.
import { defineConfig, type Plugin } from "vite";
import { SUPABASE_URL } from "./src/config";

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "media-src 'self'",
  `connect-src ${SUPABASE_URL}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

function saydalitiSite(): Plugin {
  return {
    name: "saydaliti-site-build",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace("<!--CSP-->", `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [saydalitiSite()],
  build: { outDir: "dist", emptyOutDir: true, sourcemap: false, target: "es2022", assetsInlineLimit: 0 },
});

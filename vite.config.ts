// صيدليتي — الموقع التسويقي saydaliti.site: Vite build for GitHub Pages. At build time only: a strict
// Content-Security-Policy <meta> (scripts and styles from this site only, network only to Supabase: the `lead` function, the published
// texts and the uploaded videos,
// no frames, no plugins). No service worker: a marketing page should always show the latest text.
import { defineConfig, type Plugin } from "vite";
import { MEDIA_URL, SUPABASE_URL } from "./src/config";

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  `img-src 'self' data: ${MEDIA_URL}/`,
  "font-src 'self'",
  `media-src 'self' ${MEDIA_URL}/`,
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
      return html.replace("<!--CSP-->", `<meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <link rel="preconnect" href="${SUPABASE_URL}" crossorigin />`);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [saydalitiSite()],
  // learn/ = the tutorial videos page (saydaliti.site/learn/); its videos are in public/learn/v/
  build: { rollupOptions: { input: ["index.html", "learn/index.html"] }, outDir: "dist", emptyOutDir: true, sourcemap: false, target: "es2022", assetsInlineLimit: 0 },
});

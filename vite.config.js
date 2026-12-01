import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: false,
  css: {
    postcss: {
      plugins: [
        {
          // Astryx ships default tokens on :root. Scope them to the components that use Astryx.
          postcssPlugin: "scope-astryx-tokens",
          Rule(rule) {
            if (rule.selector.startsWith(":root,") && rule.source.input.file?.endsWith("astryx.css")) {
              rule.selector = rule.selector.replace(":root,", '[data-astryx-theme="neutral"],');
            }
          },
        },
      ],
    },
  },
  build: {
    outDir: "app/static/ui",
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    license: { fileName: "LICENSES.md" },
    rolldownOptions: {
      external: (id) => id.startsWith("/static/vendor/"),
      input: { entry: "frontend/entry.jsx", workbench: "frontend/workbench.js" },
      preserveEntrySignatures: "strict",
      output: {
        entryFileNames: "[name].js",
        assetFileNames: (asset) =>
          asset.names.includes("entry.css") ? "workbench-theme.css" : "assets/[name]-[hash][extname]",
      },
    },
  },
});

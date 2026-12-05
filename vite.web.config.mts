import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
// Vite module ids always use forward slashes; a backslash path would load these files twice on Windows.
const webDir = path.join(projectRoot, 'web').replace(/\\/g, '/');

/**
 * The shared services in electron/ import a Node/SQLite connection and a file logger.
 * For the browser build, swap those two modules for the sql.js versions in web/.
 */
function swapNodeModules(): Plugin {
  return {
    name: 'preptrack-web-swap',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer) return null;
      const from = importer.replace(/\\/g, '/');
      if (!from.includes('/electron/')) return null;
      if (/(^|\/)database\/connection$/.test(source)) return `${webDir}/connection.ts`;
      if (/(^|\/)logger$/.test(source)) return `${webDir}/logger.ts`;
      return null;
    },
  };
}

export default defineConfig({
  root: webDir,
  base: './',
  plugins: [swapNodeModules(), react(), tailwindcss()],
  server: { port: 5174, strictPort: true, fs: { allow: [projectRoot] } },
  preview: { port: 4173, strictPort: true },
  build: { outDir: path.join(projectRoot, 'dist-web'), emptyOutDir: true, target: 'es2022' },
});

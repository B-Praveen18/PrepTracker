import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist-electron');

const tscJs = path.join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc');

fs.rmSync(outDir, { recursive: true, force: true });

execFileSync(process.execPath, [tscJs, '-p', path.join(rootDir, 'tsconfig.electron.json')], {
  cwd: rootDir,
  stdio: 'inherit',
});

// Ensure Node treats dist-electron CommonJS modules consistently even if root package.json changes.
fs.writeFileSync(path.join(outDir, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2));

console.log('[build-electron] Compiled Electron main & preload to dist-electron/');

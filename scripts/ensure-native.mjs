import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const targetArg = args.find((a) => a.startsWith('--target='));
const target = targetArg ? targetArg.split('=')[1] : 'electron';

if (target !== 'electron' && target !== 'node') {
  console.error(`Invalid --target=${target}. Use --target=electron or --target=node.`);
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const electronVersion = String(pkg.devDependencies?.electron ?? '').replace(/^[^0-9]*/, '');

const sqliteDir = path.join(rootDir, 'node_modules', 'better-sqlite3');
if (!fs.existsSync(sqliteDir)) {
  console.log('better-sqlite3 not installed yet, skipping native binary setup.');
  process.exit(0);
}

const releaseDir = path.join(sqliteDir, 'build', 'Release');
const targetBinary = path.join(releaseDir, 'better_sqlite3.node');

const cacheKey =
  target === 'electron'
    ? `electron-${electronVersion}-win32-${process.arch}`
    : `node-abi${process.versions.modules}-${process.platform}-${process.arch}`;
const cacheDir = path.join(rootDir, '.native-cache', cacheKey);
const cachedBinary = path.join(cacheDir, 'better_sqlite3.node');

// Also save whatever npm just installed if it matches current host node ABI and isn't cached yet.
if (target === 'electron' && fs.existsSync(targetBinary)) {
  const hostCacheDir = path.join(
    rootDir,
    '.native-cache',
    `node-abi${process.versions.modules}-${process.platform}-${process.arch}`
  );
  const hostCachedBinary = path.join(hostCacheDir, 'better_sqlite3.node');
  if (!fs.existsSync(hostCachedBinary)) {
    fs.mkdirSync(hostCacheDir, { recursive: true });
    fs.copyFileSync(targetBinary, hostCachedBinary);
  }
}

if (fs.existsSync(cachedBinary)) {
  fs.mkdirSync(releaseDir, { recursive: true });
  fs.copyFileSync(cachedBinary, targetBinary);
  console.log(`[ensure-native] Restored cached better_sqlite3.node for ${cacheKey}`);
  process.exit(0);
}

const prebuildBin = path.join(
  rootDir,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'prebuild-install.cmd' : 'prebuild-install'
);
const prebuildJs = path.join(rootDir, 'node_modules', 'prebuild-install', 'bin.js');

const prebuildArgs =
  target === 'electron'
    ? ['-r', 'electron', '-t', electronVersion, '--force']
    : ['-r', 'node', '-t', process.version.replace(/^v/, ''), '--force'];

console.log(`[ensure-native] Fetching prebuilt better_sqlite3.node for ${cacheKey}...`);

if (fs.existsSync(prebuildJs)) {
  execFileSync(process.execPath, [prebuildJs, ...prebuildArgs], {
    cwd: sqliteDir,
    stdio: 'inherit',
  });
} else if (fs.existsSync(prebuildBin)) {
  execFileSync(prebuildBin, prebuildArgs, {
    cwd: sqliteDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
} else {
  throw new Error('prebuild-install was not found in node_modules.');
}

if (!fs.existsSync(targetBinary)) {
  throw new Error(`Expected native binary at ${targetBinary} after prebuild-install.`);
}

fs.mkdirSync(cacheDir, { recursive: true });
fs.copyFileSync(targetBinary, cachedBinary);
console.log(`[ensure-native] Cached better_sqlite3.node for ${cacheKey}`);

import { build } from 'esbuild';
import { mkdir, writeFile, copyFile, rm, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(root, '.vercel/output');
await rm(out, { recursive: true, force: true });
const fn = path.join(out, 'functions/api/creator-fees.func');
await mkdir(path.join(fn, 'live'), { recursive: true });
await build({ entryPoints: [path.join(root, 'entry.mjs')], outfile: path.join(fn, 'live/index.mjs'),
  bundle: true, platform: 'node', format: 'esm', target: 'node24', sourcemap: false,
  nodePaths: [path.join(root, 'node_modules')],
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
await copyFile(path.join(root, '../protocol-layouts.json'), path.join(fn, 'protocol-layouts.json'));
await writeFile(path.join(fn, '.vc-config.json'), JSON.stringify({ runtime: 'nodejs24.x', handler: 'live/index.mjs', launcherType: 'Nodejs', shouldAddHelpers: true, maxDuration: 15 }, null, 2));
await writeFile(path.join(out, 'config.json'), JSON.stringify({ version: 3, routes: [{ src: '^/api/creator-fees$', dest: '/api/creator-fees' }] }, null, 2));
const paths = ['config.json', 'functions/api/creator-fees.func/.vc-config.json',
  'functions/api/creator-fees.func/live/index.mjs', 'functions/api/creator-fees.func/protocol-layouts.json'];
const files = await Promise.all(paths.map(async p => { const b = await readFile(path.join(out, p));
  return { path: p, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; }));
await mkdir(path.join(root, '.build'), { recursive: true });
await writeFile(path.join(root, '.build/inventory.json'), JSON.stringify({ sourceOffDefault: true, files }, null, 2) + '\n');
console.log(JSON.stringify({ built: files.length, output: '.vercel/output', sourceOffDefault: true }));

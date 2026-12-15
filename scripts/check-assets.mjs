// Static asset verification: every path the app references must exist on disk.
// Read-only, dependency-free, no network. Exits 1 with one "missing asset:" line
// per broken reference, so CI fails on a renamed or deleted asset.

import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

/**
 * Whether a reference string points at a local relative path.
 * Remote URLs, fragments, data URIs and protocol-relative paths are skipped.
 * @param {string} ref
 * @returns {boolean}
 */
function isLocal(ref) {
  if (!ref || ref.length === 0) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(ref)) return false; // http:, data:, mailto: …
  if (ref.startsWith('//')) return false;             // protocol-relative
  if (ref.startsWith('#') || ref.startsWith('?')) return false;
  return true;
}

/**
 * Relative paths from `href="…"` and `src="…"` attributes in index.html.
 * @param {string} html
 * @returns {string[]}
 */
function localRefs(html) {
  const refs = [];
  for (const match of html.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
    const ref = match[1];
    if (isLocal(ref)) refs.push(ref);
  }
  return refs;
}

/**
 * `icons[].src` plus `start_url` and `scope` from manifest.webmanifest.
 * @returns {string[]}
 */
function manifestPaths() {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  const paths = [];
  if (typeof manifest.start_url === 'string') paths.push(manifest.start_url);
  if (typeof manifest.scope === 'string') paths.push(manifest.scope);
  for (const icon of manifest.icons || []) {
    if (typeof icon.src === 'string') paths.push(icon.src);
  }
  return paths;
}

/**
 * `PRECACHE_LIST` entries and `SHELL_URL` parsed out of sw.js source text.
 * @returns {string[]}
 */
function precachePaths() {
  const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
  const paths = [];

  const shell = sw.match(/const\s+SHELL_URL\s*=\s*["']([^"']+)["']/);
  if (shell) paths.push(shell[1]);

  const list = sw.match(/const\s+PRECACHE_LIST\s*=\s*\[([\s\S]*?)\];/);
  if (list) {
    for (const entry of list[1].matchAll(/["']([^"']+)["']/g)) {
      paths.push(entry[1]);
    }
  }
  return paths;
}

/**
 * Resolve a reference against the repository root, stripping a leading `./`.
 * @param {string} ref
 * @returns {string} absolute path
 */
function resolve(ref) {
  const clean = ref.replace(/^\.{1,2}\/+/, '');
  return clean.length === 0 ? ROOT : join(ROOT, clean);
}

/**
 * A path counts as present when it exists; directories must be non-empty.
 * @param {string} abs
 * @returns {boolean}
 */
function isPresent(abs) {
  if (!existsSync(abs)) return false;
  const st = statSync(abs);
  if (st.isDirectory()) return readdirSync(abs).length > 0;
  return st.isFile();
}

const paths = [...localRefs(readFileSync(join(ROOT, 'index.html'), 'utf8')),
  ...manifestPaths(),
  ...precachePaths()];

const unique = [...new Set(paths.map(resolve))];
const missing = unique.filter((abs) => !isPresent(abs));

if (missing.length > 0) {
  for (const abs of missing) {
    process.stderr.write(`missing asset: ${abs.slice(ROOT.length + 1)}\n`);
  }
  process.exit(1);
}

process.stdout.write(`asset check ok (${unique.length} paths verified)\n`);

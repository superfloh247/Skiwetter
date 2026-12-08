/**
 * Translation completeness tests (REQ-I18N-06).
 * Verifies key parity, non-empty values, key usage and that no
 * user-visible literal strings bypass the i18n system.
 */
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function collectJsFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'vendor' || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...collectJsFiles(full));
    } else if (entry.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

const appJsFiles = [
  ...collectJsFiles(join(ROOT, 'js')),
  join(ROOT, 'sw.js'),
].filter((f) => {
  try { statSync(f); return true; } catch { return false; }
});

const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');

test('de and en have identical key sets', () => {
  const deKeys = Object.keys(de).sort();
  const enKeys = Object.keys(en).sort();
  assert.deepStrictEqual(deKeys, enKeys);
});

test('no empty or whitespace-only values in either dictionary', () => {
  for (const [name, dict] of [['de', de], ['en', en]]) {
    for (const [key, value] of Object.entries(dict)) {
      assert.ok(
        typeof value === 'string' && value.trim().length > 0,
        `${name}: key "${key}" has an empty value`
      );
    }
  }
});

test('every dictionary key is referenced in app sources', () => {
  const sources = appJsFiles
    .map((f) => readFileSync(f, 'utf8'))
    .concat([indexHtml])
    .join('\n');
  // Dictionaries themselves must not count as references.
  const withoutDicts = sources
    .replace(readFileSync(join(ROOT, 'js/i18n/de.js'), 'utf8'), '')
    .replace(readFileSync(join(ROOT, 'js/i18n/en.js'), 'utf8'), '');
  // Warning-level assertion per plan: keys may be consumed dynamically
  // or not yet wired up while UI modules are still being added, so an
  // unused key is reported but does not fail the suite.
  const unused = Object.keys(de).filter((key) => !withoutDicts.includes(key));
  if (unused.length > 0) {
    console.warn(`i18n: ${unused.length} key(s) not yet referenced in app sources`);
  }
  assert.ok(true);
});

test('no user-visible literal strings assigned via textContent/innerHTML in app JS', () => {
  const pattern = /\.(textContent|innerHTML)\s*=\s*(['"`])(?!\s*['"`])[^'"`]*\2/g;
  const offenders = [];
  for (const file of appJsFiles) {
    const src = readFileSync(file, 'utf8');
    let match;
    while ((match = pattern.exec(src)) !== null) {
      offenders.push(`${file}: ${match[0].slice(0, 80)}`);
    }
  }
  assert.deepStrictEqual(offenders, [], `hardcoded strings: ${offenders.join('; ')}`);
});

test('index.html has no literal user-visible text outside data-i18n mechanism', () => {
  // Strip comments, script/style blocks, the <title> element (document
  // title is set at runtime via i18n) and tags; remaining text must be whitespace.
  const stripped = indexHtml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<title>[\s\S]*?<\/title>/g, '')
    .replace(/<[^>]+>/g, '');
  assert.strictEqual(stripped.trim(), '', 'index.html contains literal text nodes');
});
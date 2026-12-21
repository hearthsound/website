#!/usr/bin/env node
// Downloads the runtime settings reference, the OpenAPI schema and the plugin
// index into src/generated/, then writes the runtime settings page.
//
// Set REFERENCE_DIR to copy the three files from a local directory instead of
// downloading them (used for pre-release builds).

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const generatedDir = path.join(root, 'src', 'generated');
const settingsPage = path.join(
  root,
  'src',
  'content',
  'docs',
  'docs',
  'configuration',
  'settings.md',
);
const releases = 'https://github.com/hearthsound/hearthsound/releases/latest/download';
const pluginIndexUrl =
  process.env.PLUGIN_INDEX_URL || 'https://plugins.hearthsound.app/v1/index.json';
const referenceDir = process.env.REFERENCE_DIR;

const files = [
  { name: 'settings-reference.md', url: `${releases}/settings-reference.md` },
  { name: 'openapi.json', url: `${releases}/openapi.json` },
  { name: 'index.json', url: pluginIndexUrl },
];

async function fetchFile(name, url) {
  const response = await fetch(url, { redirect: 'follow' });
  if (response.status !== 200) {
    throw new Error(`GET ${url} answered ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function main() {
  await mkdir(generatedDir, { recursive: true });
  for (const { name, url } of files) {
    const dest = path.join(generatedDir, name);
    let bytes;
    if (referenceDir) {
      const source = path.join(referenceDir, name);
      if (!existsSync(source)) {
        throw new Error(`REFERENCE_DIR is set but ${source} is missing`);
      }
      bytes = await readFile(source);
    } else {
      bytes = await fetchFile(name, url);
    }
    await writeFile(dest, bytes);
    console.log(`fetch-reference: ${name}`);
  }

  const reference = await readFile(path.join(generatedDir, 'settings-reference.md'), 'utf8');
  const body = reference
    .split('\n')
    .filter((line) => !/^<!--.*-->\s*$/.test(line) && !/^# Runtime settings\s*$/.test(line))
    .join('\n')
    .trim();
  await mkdir(path.dirname(settingsPage), { recursive: true });
  await writeFile(settingsPage, `---\ntitle: Runtime settings\n---\n\n${body}\n`, 'utf8');
  console.log('fetch-reference: src/content/docs/docs/configuration/settings.md');
}

main().catch((error) => {
  console.error(`fetch-reference: ${error.message}`);
  process.exit(1);
});

#!/usr/bin/env node
// Prepares the generated content the site builds from.
//
// The runtime settings reference and the OpenAPI document are committed in the
// core repository (crates/config/settings-reference.md and
// crates/api-native/openapi.json), so every release tag carries its own. This
// script resolves the latest release tag, reads both files from that tag, and
// downloads the official plugin index, writing all three into src/generated/.
// It then writes the runtime settings page.
//
// The OpenAPI descriptions come from Rust doc comments, whose sections are
// top-level headings (`# Errors`); every heading in a description is moved down
// two levels so the only top-level heading on a page is its title.
//
// Environment:
//   HEARTHSOUND_REF   read the core files at this ref (a tag, branch or commit)
//                     instead of the latest release tag.
//   PLUGIN_INDEX_URL  read the plugin index from this address instead.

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
const repository = 'hearthsound/hearthsound';
const pluginIndexUrl =
  process.env.PLUGIN_INDEX_URL || 'https://plugins.hearthsound.app/v1/index.json';

/**
 * Downloads one file and returns its bytes.
 *
 * @param {string} url - the address to read; redirects are followed.
 * @returns {Promise<Buffer>} the response body.
 * @throws {Error} when the server answers anything but 200.
 */
async function fetchFile(url) {
  const response = await fetch(url, { redirect: 'follow' });
  if (response.status !== 200) {
    throw new Error(`GET ${url} answered ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

/**
 * Returns the tag of the latest release of the core repository.
 *
 * GitHub answers /releases/latest with a redirect to /releases/tag/<tag>, which
 * needs no API token and has no API rate limit.
 *
 * @returns {Promise<string>} the tag, for example `v0.1.7`.
 * @throws {Error} when the answer is not a redirect to a release tag.
 */
async function latestReleaseTag() {
  const url = `https://github.com/${repository}/releases/latest`;
  const response = await fetch(url, { redirect: 'manual' });
  const location = response.headers.get('location') ?? '';
  const match = location.match(/\/releases\/tag\/([^/?#]+)$/);
  if (!match) {
    throw new Error(`GET ${url} answered ${response.status} without a release tag`);
  }
  return decodeURIComponent(match[1]);
}

/**
 * Moves every markdown heading in a description down two levels.
 *
 * Lines inside fenced code blocks are left alone, so a shell comment in an
 * example is not mistaken for a heading.
 *
 * @param {string} text - one OpenAPI description.
 * @returns {string} the description with no heading above level three.
 */
function demoteHeadings(text) {
  let fenced = false;
  return text
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        fenced = !fenced;
        return line;
      }
      if (fenced) {
        return line;
      }
      return line.replace(/^(#{1,6})(\s)/, (_, hashes, space) =>
        `${'#'.repeat(Math.min(hashes.length + 2, 6))}${space}`,
      );
    })
    .join('\n');
}

/**
 * Applies {@link demoteHeadings} to every `description` in a JSON value.
 *
 * @param {unknown} value - the parsed OpenAPI document, or any part of it.
 */
function demoteDescriptions(value) {
  if (Array.isArray(value)) {
    value.forEach(demoteDescriptions);
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (key === 'description' && typeof child === 'string') {
        value[key] = demoteHeadings(child);
      } else {
        demoteDescriptions(child);
      }
    }
  }
}

async function main() {
  await mkdir(generatedDir, { recursive: true });

  const ref = process.env.HEARTHSOUND_REF || (await latestReleaseTag());
  const raw = `https://raw.githubusercontent.com/${repository}/${encodeURIComponent(ref)}`;
  console.log(`fetch-reference: core files at ${ref}`);

  const openapi = JSON.parse(
    (await fetchFile(`${raw}/crates/api-native/openapi.json`)).toString('utf8'),
  );
  demoteDescriptions(openapi);
  await writeFile(path.join(generatedDir, 'openapi.json'), `${JSON.stringify(openapi, null, 2)}\n`);
  console.log('fetch-reference: src/generated/openapi.json');

  const reference = (await fetchFile(`${raw}/crates/config/settings-reference.md`)).toString(
    'utf8',
  );
  await writeFile(path.join(generatedDir, 'settings-reference.md'), reference);
  console.log('fetch-reference: src/generated/settings-reference.md');

  await writeFile(path.join(generatedDir, 'index.json'), await fetchFile(pluginIndexUrl));
  console.log('fetch-reference: src/generated/index.json');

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

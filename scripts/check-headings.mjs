#!/usr/bin/env node
// Fails the build when a built page has more than one top-level heading.
//
// Starlight renders each page's frontmatter `title` as the page's <h1>, so a
// content page must not start its body with a `# Title` heading of its own,
// and generated content must not carry top-level headings either. Run after
// `astro build` (the `postbuild` script); it reads every HTML file in dist/.

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

/**
 * Lists every HTML file below a directory.
 *
 * @param {string} dir - the directory to walk.
 * @returns {Promise<string[]>} the paths of the HTML files.
 */
async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        return htmlFiles(full);
      }
      return entry.name.endsWith('.html') ? [full] : [];
    }),
  );
  return nested.flat();
}

async function main() {
  const offenders = [];
  for (const file of await htmlFiles(dist)) {
    const count = ((await readFile(file, 'utf8')).match(/<h1[\s>]/g) ?? []).length;
    if (count > 1) {
      offenders.push(`${path.relative(dist, file)} (${count} <h1>)`);
    }
  }
  if (offenders.length > 0) {
    console.error('check-headings: pages with more than one top-level heading:');
    for (const offender of offenders) {
      console.error(`  ${offender}`);
    }
    process.exit(1);
  }
  console.log('check-headings: every page has at most one <h1>');
}

main().catch((error) => {
  console.error(`check-headings: ${error.message}`);
  process.exit(1);
});

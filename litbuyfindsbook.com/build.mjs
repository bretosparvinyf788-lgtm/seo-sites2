import {repairStandalone} from '../repair-standalone.mjs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { prepareLocales } from './site-locales.mjs';

const release = JSON.parse(readFileSync('release-manifest.json', 'utf8'));
const archive = Buffer.concat(release.parts.map(({ path }) => readFileSync(path)));
const checksum = createHash('sha256').update(archive).digest('hex');
if (checksum !== release.archiveSha256) throw new Error('Release archive checksum mismatch');
execFileSync('tar', ['-xJf', '-', '--no-same-owner'], { input: archive });

const products = JSON.parse(readFileSync('dist/catalog.json', 'utf8'));
const platforms = JSON.parse(readFileSync('dist/platforms.json', 'utf8'));
if (products.length !== release.products || platforms.length !== release.platforms) {
  throw new Error('Incomplete product catalogue or purchase platform list');
}
for (const { id } of products) {
  if (!existsSync(join('dist/product', id, 'index.html')) ||
      !existsSync(join('dist/data/galleries', id + '.json'))) {
    throw new Error('Missing product page or gallery data for ' + id);
  }
}

repairStandalone('dist','simple',products);
const configPath = 'dist/config.js';
const config = readFileSync(configPath, 'utf8').replace('analyticsEnabled: false', 'analyticsEnabled: true');
writeFileSync(configPath, config);
writeFileSync('dist/_redirects', 'https://www.litbuyfindsbook.com/* https://litbuyfindsbook.com/:splat 301\n');
writeFileSync('dist/_headers', [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '/assets/image-search/*.wasm',
  '  Content-Type: application/wasm',
  '',
].join('\n'));
const languages = prepareLocales('dist', products);
writeFileSync('dist/site-version.json', JSON.stringify({
  sourceCommit: release.sourceCommit,
  products: products.length,
  platforms: platforms.length,
  languageSitemaps: languages,
}));

let fileCount = 0;
function checkFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      checkFiles(path);
    } else {
      fileCount++;
      if (statSync(path).size > 25 * 1024 * 1024) throw new Error('Asset exceeds 25 MiB: ' + path);
    }
  }
}
checkFiles('dist');
if (fileCount > 20000) throw new Error('This release exceeds 20,000 files');
console.log('Built ' + products.length + ' products across ' + platforms.length + ' platforms (' + fileCount + ' files)');


import {applyProductLayout} from '../product-layout-build.mjs';
applyProductLayout('dist');

console.log("Product detail layout revision: 20261221u-refit-on-photo-load");

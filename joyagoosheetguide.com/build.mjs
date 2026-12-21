import {repairStandalone} from '../repair-standalone.mjs';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { prepareLanguageSitemaps } from './language-sitemaps.mjs';
import { applyMobileGuide, guideRevision } from './guide-mobile/apply-guide.mjs';

const manifest = JSON.parse(fs.readFileSync('release-manifest.json', 'utf8'));
const hash = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
const archive = Buffer.concat(manifest.parts.map(({ path, sha256 }) => {
  const bytes = fs.readFileSync(path);
  if (hash(bytes) !== sha256) throw new Error('Invalid release part: ' + path);
  return bytes;
}));
if (hash(archive) !== manifest.archive_sha256) throw new Error('Invalid complete release archive');
execFileSync('tar', ['-xJf', '-', '--no-same-owner'], { input: archive });

const products = JSON.parse(fs.readFileSync('dist/catalog.json', 'utf8'));
if (products.length !== manifest.products) throw new Error('Incomplete product catalog');
for (const { id } of products) {
  if (!fs.existsSync('dist/product/' + id + '/index.html') ||
      !fs.existsSync('dist/data/galleries/' + id + '.json.gz')) {
    throw new Error('Missing product page or gallery: ' + id);
  }
}

repairStandalone('dist','embedded',products);
applyMobileGuide('dist');
const localized = prepareLanguageSitemaps();
fs.writeFileSync('dist/site-version.json', JSON.stringify({
  source_commit: manifest.source_commit,
  products: products.length,
  language_maps: localized.languages,
  guide_revision: guideRevision,
  urls_per_language: localized.urlsPerLanguage
}));
fs.writeFileSync('dist/_headers', `/*
  Referrer-Policy: strict-origin-when-cross-origin
  X-Content-Type-Options: nosniff
https://joyagoosheetguide-git.pages.dev/*
  X-Robots-Tag: noindex
/site-version.json
  Cache-Control: no-store
`);
fs.writeFileSync('dist/_redirects',
  'https://www.joyagoosheetguide.com/* https://joyagoosheetguide.com/:splat 301\n');

function countFiles(directory) {
  let count = 0;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const path = directory + '/' + entry.name;
    if (entry.isDirectory()) {
      count += countFiles(path);
    } else {
      count++;
      if (fs.statSync(path).size > 25 * 1024 * 1024) {
        throw new Error('Pages asset exceeds 25 MiB: ' + path);
      }
    }
  }
  return count;
}

const files = countFiles('dist');
if (files > 20000) throw new Error('Pages release exceeds 20,000 files');
console.log(JSON.stringify({ products: products.length, files, ...localized }));


import {applyProductLayout} from '../product-layout-build.mjs';
applyProductLayout('dist');

console.log("Product detail layout revision: 20261221u-refit-on-photo-load");

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = path.dirname(fileURLToPath(import.meta.url));
const revision = '2026-12-05-mobile-steps';
export const guideRevision = revision;

export function applyMobileGuide(dist) {
  const guideFile = path.join(source, 'guide.json');
  const { steps } = JSON.parse(fs.readFileSync(guideFile, 'utf8'));

  const images = path.join(dist, 'assets', 'guide');
  fs.cpSync(path.join(source, 'assets'), images, { recursive: true });
  if (steps.length !== 12) throw new Error('Expected 12 buying guide steps');
  for (const [index, step] of steps.entries()) {
    if (!step.mobile.length || !step.practice.actions.length || !step.images.mobile.length) {
      throw new Error('Incomplete phone guide step ' + (index + 1));
    }
    for (const figure of [...step.images.mobile, ...step.images.desktop]) {
      for (const imageUrl of [figure.src, figure.detailSrc].filter(Boolean)) {
        if (!imageUrl.startsWith('/assets/guide/') ||
            !fs.existsSync(path.join(images, path.basename(imageUrl)))) {
          throw new Error('Guide image is missing: ' + imageUrl);
        }
      }
    }
  }
  fs.copyFileSync(guideFile, path.join(dist, 'guide.json'));

  const appPath = path.join(dist, 'app.js');
  const app = fs.readFileSync(appPath, 'utf8');
  const marker = '      <a class="guide-image" data-guide-photo href=';
  const label = '      ${device===\'mobile\'&&f.mobileReference?\x60<p class="guide-source-label">${choose(\'Official Joyagoo desktop screen for reference\',\'Joyagoo 官方电脑网页画面 · 手机操作对照\')}</p>\x60:\'\'}\n';
  if (app.split(marker).length !== 2) throw new Error('Guide screenshot markup changed');
  const withLabels = app.replace(marker, label + marker);
  const onPhone = "device==='mobile'&&(walkthrough.length||step.images.desktop.length)";
  if (!withLabels.includes(onPhone)) throw new Error('Guide desktop reference link changed');
  fs.writeFileSync(appPath, withLabels.replace(onPhone,
    "device==='mobile'&&!figures.some(f=>f.mobileReference)&&(walkthrough.length||step.images.desktop.length)"));

  fs.appendFileSync(path.join(dist, 'style.css'),
    '\n.guide-source-label{font-size:.875rem;color:var(--muted);margin:0 0 .55rem}\n');
}

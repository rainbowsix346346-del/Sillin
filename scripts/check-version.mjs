// Release guard: the in-app changelog (src/data/changelog.ts) must have an entry for the
// exact version being built (android/app/build.gradle), and the tag (if any) must match.
// Also writes out/release-notes.md from that entry, so GitHub notes == in-app notes.
import fs from 'node:fs';

const gradle = fs.readFileSync('android/app/build.gradle', 'utf8');
const versionName = (gradle.match(/versionName\s+"([^"]+)"/) || [])[1];
const versionCode = Number((gradle.match(/versionCode\s+(\d+)/) || [])[1]);

const src = fs.readFileSync('src/data/changelog.ts', 'utf8');
const first = src.indexOf('export const CHANGELOG');
const m = src.slice(first).match(/version:\s*'([^']+)',\s*versionCode:\s*(\d+),\s*date:\s*'([^']+)',\s*fa:\s*\[([\s\S]*?)\],/);
if (!m) {
  console.error('check-version: could not read the latest CHANGELOG entry');
  process.exit(1);
}
const [, clVersion, clCodeStr, clDate, faBlock] = m;
const clCode = Number(clCodeStr);

const errors = [];
if (clVersion !== versionName) errors.push(`changelog ${clVersion} != build.gradle versionName ${versionName}`);
if (clCode !== versionCode) errors.push(`changelog versionCode ${clCode} != build.gradle versionCode ${versionCode}`);
const ref = process.env.GITHUB_REF || '';
if (ref.startsWith('refs/tags/v') && ref.slice('refs/tags/v'.length) !== versionName) {
  errors.push(`tag ${ref} != versionName ${versionName}`);
}
if (errors.length) {
  console.error('check-version FAILED:\n - ' + errors.join('\n - '));
  console.error('Add a new entry at the top of src/data/changelog.ts for this release.');
  process.exit(1);
}

const items = [...faBlock.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((x) => x[1].replace(/\\'/g, "'"));
fs.mkdirSync('out', { recursive: true });
const notes = [
  `# سیلون (Sillon) — نسخه ${versionName}`,
  '',
  `تاریخ: ${clDate} · بیلد ${versionCode}`,
  '',
  '## تازه‌ها',
  ...items.map((i) => `- ${i}`),
  '',
  '## دانلود',
  '- `Sillon-release.apk` — نصب مستقیم / مارکت‌های ایرانی (بازار، مایکت)',
  '- `Sillon-release.aab` — گوگل‌پلی',
  '',
].join('\n');
fs.writeFileSync('out/release-notes.md', notes);
console.log(`check-version OK: ${versionName} (${versionCode}), ${items.length} notes`);

/**
 * Bundle size regression guard (zero external dependencies).
 * Compares generated ESM/minified bundles against generous upper budgets
 * and writes a Markdown summary table to GITHUB_STEP_SUMMARY when running in CI.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

const BUDGETS = [
    { file: 'packages/core/dist/index.js', maxBytes: 35 * 1024, label: '@event-overlay/core (ESM)' },
    { file: 'packages/halloween/dist/index.js', maxBytes: 60 * 1024, label: '@event-overlay/halloween (ESM)' },
    { file: 'packages/christmas/dist/index.js', maxBytes: 80 * 1024, label: '@event-overlay/christmas (ESM)' },
    { file: 'packages/diwali/dist/index.js', maxBytes: 90 * 1024, label: '@event-overlay/diwali (ESM)' },
    { file: 'packages/holi/dist/index.js', maxBytes: 90 * 1024, label: '@event-overlay/holi (ESM)' },
    { file: 'packages/independence-day/dist/index.js', maxBytes: 90 * 1024, label: '@event-overlay/independence-day (ESM)' },
    { file: 'dist/event-overlay.js', maxBytes: 220 * 1024, label: 'Unified bundle (ESM)' },
    { file: 'dist/event-overlay.min.js', maxBytes: 180 * 1024, label: 'Unified bundle (min)' }
];

let failed = false;
const rows = [
    '| Bundle | Size | Budget | Status |',
    '|---|---:|---:|---|'
];

for (const b of BUDGETS) {
    const full = path.join(ROOT_DIR, b.file);
    if (!fs.existsSync(full)) {
        console.error(`FAIL: Missing bundle ${b.file}`);
        rows.push(`| ${b.label} (\`${b.file}\`) | missing | ${formatKB(b.maxBytes)} | FAIL |`);
        failed = true;
        continue;
    }
    const size = fs.statSync(full).size;
    const ok = size <= b.maxBytes;
    const status = ok ? 'PASS' : 'FAIL';
    if (!ok) failed = true;
    console.log(`${status}: ${b.label} — ${formatKB(size)} / ${formatKB(b.maxBytes)} (${b.file})`);
    rows.push(`| ${b.label} | ${formatKB(size)} | ${formatKB(b.maxBytes)} | ${status} |`);
}

if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n### Bundle Size Report\n\n${rows.join('\n')}\n`);
}

if (failed) {
    console.error('\nBundle size budget exceeded.');
    process.exit(1);
}
console.log('\nAll bundles are within size budgets.');

function formatKB(bytes) {
    return `${(bytes / 1024).toFixed(1)} KB`;
}

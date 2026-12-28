/**
 * Lightweight secret pattern scanner for tracked repository files.
 * Zero external dependencies.
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const PATTERNS = [
    { name: 'GitHub classic token', regex: /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/ },
    { name: 'GitHub fine-grained token', regex: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/ },
    { name: 'npm access token', regex: /\bnpm_[A-Za-z0-9]{36,}\b/ },
    { name: 'AWS access key ID', regex: /\bAKIA[0-9A-Z]{16}\b/ },
    { name: 'Private key block', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ }
];

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((f) => f !== 'scripts/check-secrets.mjs');

let findings = 0;

for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const stat = fs.statSync(file);
    if (stat.size > 1024 * 1024) continue;
    const content = fs.readFileSync(file, 'utf8');
    for (const p of PATTERNS) {
        if (p.regex.test(content)) {
            console.error(`FAIL: Possible ${p.name} detected in ${file}`);
            findings++;
        }
    }
}

if (findings > 0) {
    console.error(`\nSecret scan found ${findings} potential issue(s).`);
    process.exit(1);
}
console.log(`PASS: Scanned ${files.length} tracked files; no secret patterns detected.`);

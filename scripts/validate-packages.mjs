/**
 * Dynamic workspace package validator for @event-overlay/*
 * - Discovers all workspaces under packages/*
 * - Validates package.json metadata and version sync with root package.json
 * - Checks declared entry points exist
 * - Runs npm pack --dry-run for every publishable workspace
 * - With --consumer: installs each packed tarball into an isolated temp dir and tests ESM/CJS imports
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = process.cwd();
const PACKAGES_DIR = path.join(ROOT_DIR, 'packages');
const RUN_CONSUMER = process.argv.includes('--consumer');

const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
const rootVersion = rootPkg.version;

let failed = false;

function assert(condition, message) {
    if (!condition) {
        console.error(`FAIL: ${message}`);
        failed = true;
    } else {
        console.log(`PASS: ${message}`);
    }
}

function discoverWorkspaces() {
    if (!fs.existsSync(PACKAGES_DIR)) return [];
    return fs
        .readdirSync(PACKAGES_DIR, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .filter((name) => fs.existsSync(path.join(PACKAGES_DIR, name, 'package.json')))
        .sort();
}

function collectExportPaths(exportsField) {
    const paths = new Set();
    if (!exportsField) return paths;
    if (typeof exportsField === 'string') {
        paths.add(exportsField);
        return paths;
    }
    for (const val of Object.values(exportsField)) {
        for (const p of collectExportPaths(val)) {
            paths.add(p);
        }
    }
    return paths;
}

const workspaces = discoverWorkspaces();
console.log(`Discovered ${workspaces.length} workspace(s): ${workspaces.join(', ')}\n`);
assert(workspaces.length > 0, 'At least one workspace exists under packages/*');

// 1. Metadata, version sync, and entry-point checks
for (const dir of workspaces) {
    const pkgDir = path.join(PACKAGES_DIR, dir);
    const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));

    assert(Boolean(pkg.name), `[${dir}] has package name (${pkg.name})`);
    assert(pkg.version === rootVersion, `[${dir}] version (${pkg.version}) matches root (${rootVersion})`);
    assert(pkg.license === 'MIT', `[${dir}] has MIT license`);
    assert(pkg.publishConfig?.access === 'public', `[${dir}] publishConfig.access is public`);

    for (const field of ['main', 'module', 'types']) {
        if (pkg[field]) {
            const full = path.join(pkgDir, pkg[field]);
            assert(fs.existsSync(full), `[${dir}] ${field} exists (${pkg[field]})`);
        }
    }

    for (const expPath of collectExportPaths(pkg.exports)) {
        if (expPath.includes('*')) continue;
        const full = path.join(pkgDir, expPath);
        assert(fs.existsSync(full), `[${dir}] export target exists (${expPath})`);
    }
}

// 2. npm pack --dry-run (and optional isolated consumer test)
const tempRoot = RUN_CONSUMER ? fs.mkdtempSync(path.join(os.tmpdir(), 'event-overlay-pack-')) : null;
const npmCliPath =
    process.env.npm_execpath ||
    (process.platform === 'win32'
        ? path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js')
        : '');

function runNpm(args, options = {}) {
    if (npmCliPath && fs.existsSync(npmCliPath)) {
        return execFileSync(process.execPath, [npmCliPath, ...args], options);
    }
    if (process.platform === 'win32') {
        return execFileSync('npm.cmd', args, { ...options, shell: false });
    }
    return execFileSync('npm', args, options);
}

try {
    for (const dir of workspaces) {
        const pkgDir = path.join(PACKAGES_DIR, dir);
        const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
        const packArgs = RUN_CONSUMER
            ? ['pack', pkgDir, '--pack-destination', tempRoot, '--json']
            : ['pack', pkgDir, '--dry-run', '--json'];

        const raw = runNpm(packArgs, {
            cwd: ROOT_DIR,
            encoding: 'utf8'
        });
        const packInfo = JSON.parse(raw)[0];
        assert(packInfo && packInfo.files.length > 0, `[${dir}] tarball has ${packInfo?.files?.length ?? 0} files (${packInfo?.size ?? 0} B)`);

        if (RUN_CONSUMER && packInfo?.filename) {
            const tarball = path.join(tempRoot, packInfo.filename);
            const consumerDir = path.join(tempRoot, `consumer-${dir}`);
            fs.mkdirSync(consumerDir, { recursive: true });
            fs.writeFileSync(
                path.join(consumerDir, 'package.json'),
                JSON.stringify({ name: `consumer-${dir}`, private: true, type: 'module' }, null, 2)
            );
            runNpm(['install', '--no-save', '--no-audit', '--no-fund', tarball], {
                cwd: consumerDir,
                stdio: 'pipe'
            });

            // ESM import test
            const esmEntry = pathToFileURL(path.join(consumerDir, 'node_modules', ...pkg.name.split('/'), pkg.module || pkg.main)).href;
            const mod = await import(esmEntry);
            assert(typeof mod.start === 'function', `[${dir}] consumer ESM import exposes start()`);

            // CJS require test when main is .cjs
            if (pkg.main && pkg.main.endsWith('.cjs')) {
                const cjsScript = `const m = require(${JSON.stringify(pkg.name)}); if (typeof m.start !== 'function') process.exit(1);`;
                execFileSync(process.execPath, ['-e', cjsScript], {
                    cwd: consumerDir,
                    stdio: 'pipe'
                });
                assert(true, `[${dir}] consumer CJS require exposes start()`);
            }

            // React entry syntax check if present
            const reactFile = path.join(consumerDir, 'node_modules', ...pkg.name.split('/'), 'dist', 'react.js');
            if (fs.existsSync(reactFile)) {
                execFileSync(process.execPath, ['-c', reactFile], { stdio: 'pipe' });
                assert(true, `[${dir}] consumer React entry passes syntax check`);
            }
        }
    }
} finally {
    if (tempRoot && fs.existsSync(tempRoot)) {
        fs.rmSync(tempRoot, { recursive: true, force: true });
    }
}

console.log('');
if (failed) {
    console.error('Package validation FAILED.');
    process.exit(1);
}
console.log('All package validations PASSED.');

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGES_DIR = path.join(ROOT_DIR, 'packages');
const BADGE_FILE = path.resolve(
    process.argv[2] ?? path.join(ROOT_DIR, 'badges', 'npm-downloads.json')
);

export async function collectMonthlyDownloads(packageNames, fetchImpl = fetch) {
    const downloadsByPackage = await Promise.all(
        packageNames.map(async (packageName) => {
            const url = `https://api.npmjs.org/downloads/point/last-month/${encodeURIComponent(packageName)}`;
            const response = await fetchImpl(url);
            if (!response.ok) {
                throw new Error(`npm downloads API returned HTTP ${response.status} for ${packageName}`);
            }

            const data = await response.json();
            if (!Number.isInteger(data.downloads) || data.downloads < 0) {
                throw new Error(`npm downloads API returned an invalid count for ${packageName}`);
            }
            return data.downloads;
        })
    );

    return downloadsByPackage.reduce((total, downloads) => total + downloads, 0);
}

export function createDownloadsBadge(totalDownloads) {
    return {
        schemaVersion: 1,
        label: '@event-overlay',
        message: `${totalDownloads}/month`,
        color: 'blue'
    };
}

async function updateBadge() {
    const packageDirectories = await fs.readdir(PACKAGES_DIR, { withFileTypes: true });
    const packageNames = await Promise.all(
        packageDirectories
            .filter((entry) => entry.isDirectory())
            .map(async (entry) => {
                const manifestPath = path.join(PACKAGES_DIR, entry.name, 'package.json');
                const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
                return manifest.name;
            })
    );
    const totalDownloads = await collectMonthlyDownloads(packageNames);
    const badge = createDownloadsBadge(totalDownloads);

    await fs.mkdir(path.dirname(BADGE_FILE), { recursive: true });
    await fs.writeFile(BADGE_FILE, `${JSON.stringify(badge, null, 2)}\n`);
    console.log(
        `Updated @event-overlay monthly downloads badge: ${totalDownloads} across ${packageNames.length} packages.`
    );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    updateBadge().catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
}

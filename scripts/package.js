const { cpSync: fCopyFile, mkdirSync: fMakeDirectory, readFileSync: fsReadFile, readdirSync: fvReadDirectory, rmSync: fRemovePath, writeFileSync: fWriteFile } = require('node:fs');
const { join: fsJoin, resolve: fsResolve } = require('node:path');
const { spawnSync: faSpawnSync } = require('node:child_process');

const sProjectRoot = fsResolve(__dirname, '..');
const aManifest = JSON.parse(fsReadFile(fsJoin(sProjectRoot, 'manifest.json'), 'utf8'));
// @implements s-b9yc1w@44959ae
// @implements s-8n5cbs@f8f5d2d
// @implements s-mn0ede@04cad08
// @tested-by #t-8wo4oj
if (!/^\d+\.\d+\.\d+$/.test(aManifest.version)) {
  throw new Error(`Invalid extension version: ${aManifest.version}`);
}

const sReleaseDirectoryName = `Gmail-False-Click-Stopper-${aManifest.version}`;
const sArchiveName = `${sReleaseDirectoryName}.zip`;
const sDistDirectory = fsJoin(sProjectRoot, 'dist');
const sReleaseDirectory = fsJoin(sDistDirectory, sReleaseDirectoryName);
fMakeDirectory(sDistDirectory, { recursive: true });
// @implements s-9wqun6@8c0554d
// @tested-by #t-8wo4oj
for (const sOldRelease of fvReadDirectory(sDistDirectory)) {
  if (/^Gmail-False-Click-Stopper-\d+\.\d+\.\d+(?:\.zip)?$/.test(sOldRelease)) {
    fRemovePath(fsJoin(sDistDirectory, sOldRelease), { recursive: true, force: true });
  }
}
fMakeDirectory(sReleaseDirectory, { recursive: true });
// @implements s-4a05om@6b5e35c
// @implements s-s796gw@b79ec78
for (const sReleaseFile of ['manifest.json', 'smooth-list.js', 'smooth-list.css', 'settings.js', 'options.html', 'options.css', 'options.js', 'README.md']) {
  fCopyFile(fsJoin(sProjectRoot, sReleaseFile), fsJoin(sReleaseDirectory, sReleaseFile));
}

// @implements s-xpbnye@f4af9ac
// @tested-by #t-e5ds3u
if (process.env.GFS_DIAGNOSTICS === '1') {
  const aDiagnosticsManifest = { ...aManifest, version_name: `${aManifest.version} Diagnostics` };
  fWriteFile(fsJoin(sReleaseDirectory, 'manifest.json'), JSON.stringify(aDiagnosticsManifest, null, 2) + '\n');
}

const aZipResult = faSpawnSync('zip', ['-qr', sArchiveName, sReleaseDirectoryName], {
  cwd: sDistDirectory,
  stdio: 'inherit',
});
if (aZipResult.error) throw aZipResult.error;
if (aZipResult.status !== 0) process.exit(aZipResult.status ?? 1);

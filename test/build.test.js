const aAssert = require('node:assert/strict');
const { existsSync: fbExists, mkdirSync: fMakeDirectory, readFileSync: fsReadFile, rmSync: fRemovePath, writeFileSync: fWriteFile } = require('node:fs');
const { spawnSync: faSpawnSync } = require('node:child_process');
const { join: fsJoin, resolve: fsResolve } = require('node:path');
const { test } = require('node:test');


const sProjectRoot = fsResolve(__dirname, '..');
const aManifest = JSON.parse(fsReadFile(fsJoin(sProjectRoot, 'manifest.json'), 'utf8'));
const sReleaseDirectory = `Gmail-False-Click-Stopper-${aManifest.version}`;
const sArchiveName = `${sReleaseDirectory}.zip`;

function faMake(...vsArg) {
  const aEnvironment = { ...process.env, MAKEFLAGS: '' };
  delete aEnvironment.TEST_FILES;
  delete aEnvironment.NODE_TEST_CONTEXT;
  return faSpawnSync('make', ['-C', sProjectRoot, ...vsArg], {
    encoding: 'utf8',
    env: aEnvironment,
  });
}

/* {#t-0j2lgi} */ test('make test runs every top-level suite and returns each suite result', () => {
  // @proves s-3oqfxf@869eecc
  // @proves s-c9zt8c@9f0281f
  const aTestPlan = faMake('-n', 'test');
  aAssert.equal(aTestPlan.status, 0, aTestPlan.stderr);
  aAssert.match(aTestPlan.stdout, /node --test test\/\*\.test\.js/);

  const aPassingResult = faMake('test', 'TEST_FILES=test/fixtures/passing.test.js');
  aAssert.equal(aPassingResult.status, 0, aPassingResult.stderr);
  const aFailingResult = faMake('test', 'TEST_FILES=test/fixtures/failing.test.js');
  aAssert.notEqual(aFailingResult.status, 0, `${aFailingResult.stdout}\n${aFailingResult.stderr}`);
});

/* {#t-8wo4oj} */ test('make package creates version-matched release directory and ZIP', () => {
  // @proves s-24qltj@7957f6d
  // @proves s-b9yc1w@44959ae
  // @proves s-8n5cbs@f8f5d2d
  // @proves s-fhtgxz@22c174e
  // @proves s-3bgcsn@44e962a
  // @proves s-mn0ede@04cad08
  // @proves s-4a05om@6b5e35c
  // @proves s-gd12x1@9df1f67
  // @proves s-oijeub@6d6aba7
  // @proves s-9wqun6@8c0554d
  // @proves s-e26z9j@bf079c0
  // @proves s-4kdf1s@3494ec5
  // @proves s-s796gw@b79ec78
  // @proves s-jb7bky@20205fa
  // @proves s-ynf1a6@f58fdf8
  // @proves s-hymstw@360835f
  aAssert.match(aManifest.version, /^\d+\.\d+\.\d+$/);
  aAssert.equal(aManifest.name, 'Gmail False Click Stopper');
  aAssert.equal(aManifest.content_scripts[0].run_at, 'document_start');
  const sDistDirectory = fsJoin(sProjectRoot,'dist');
  const sOldReleaseDirectory = fsJoin(sDistDirectory,'Gmail-False-Click-Stopper-0.0.1');
  const sOldArchive = fsJoin(sDistDirectory,'Gmail-False-Click-Stopper-0.0.1.zip');
  const sOldStoreArchive = fsJoin(sDistDirectory,'Gmail-False-Click-Stopper-0.0.1-store.zip');
  const sUnrelatedFile = fsJoin(sDistDirectory,'keep-this-file.txt');
  fMakeDirectory(sOldReleaseDirectory,{recursive:true});
  fWriteFile(fsJoin(sOldReleaseDirectory,'old.txt'),'old release');
  fWriteFile(sOldArchive,'old archive');
  fWriteFile(sOldStoreArchive,'old store archive');
  fWriteFile(sUnrelatedFile,'unrelated');
  const aCommandResult = faMake('package');
  aAssert.equal(aCommandResult.status, 0, aCommandResult.stderr);
  aAssert.equal(fbExists(sOldReleaseDirectory),false);
  aAssert.equal(fbExists(sOldArchive),false);
  aAssert.equal(fbExists(sOldStoreArchive),false);
  aAssert.equal(fbExists(sUnrelatedFile),true);
  fRemovePath(sUnrelatedFile,{force:true});
  const sReleasePath = fsJoin(sProjectRoot, 'dist', sReleaseDirectory);
  aAssert.ok(fbExists(sReleasePath));
  const sReadme = fsReadFile(fsJoin(sReleasePath,'README.md'),'utf8');
  aAssert.match(sReadme,/remove the old Gmail False Click Stopper card from `chrome:\/\/extensions`/);
  aAssert.match(sReadme,/delete its previously extracted version folder/);
  const aReleaseManifest = JSON.parse(fsReadFile(fsJoin(sReleasePath, 'manifest.json'), 'utf8'));
  aAssert.equal(aReleaseManifest.version, aManifest.version);
  aAssert.equal(aReleaseManifest.name, aManifest.name);
  aAssert.equal(aReleaseManifest.version_name, undefined);
  aAssert.equal(aReleaseManifest.content_scripts[0].run_at, 'document_start');
  aAssert.equal(aReleaseManifest.options_page, 'options.html');
  aAssert.deepEqual(aReleaseManifest.permissions, ['storage']);
  const aArchiveContents = faSpawnSync('unzip', ['-Z1', fsJoin(sProjectRoot, 'dist', sArchiveName)], { encoding: 'utf8' });
  aAssert.equal(aArchiveContents.status, 0, aArchiveContents.stderr);
  aAssert.ok(aArchiveContents.stdout.split('\n').includes(`${sReleaseDirectory}/manifest.json`));
  for (const sOptionsAsset of ['settings.js','options.html','options.css','options.js']) {
    aAssert.ok(aArchiveContents.stdout.split('\n').includes(`${sReleaseDirectory}/${sOptionsAsset}`));
  }
  aAssert.deepEqual(Object.keys(aReleaseManifest.icons), ['16', '32', '48', '128']);
  const aToolbarIcon = aReleaseManifest.action.default_icon;
  aAssert.deepEqual(Object.keys(aToolbarIcon), ['16', '24', '32']);
  aAssert.equal(aToolbarIcon['16'], aReleaseManifest.icons['16']);
  aAssert.equal(aToolbarIcon['32'], aReleaseManifest.icons['32']);
  for (const [sSize, sPath] of Object.entries({ ...aReleaseManifest.icons, ...aToolbarIcon })) {
    const aIcon = faSpawnSync('unzip', [
      '-p', fsJoin(sDistDirectory, sArchiveName), `${sReleaseDirectory}/${sPath}`,
    ]);
    aAssert.equal(aIcon.status, 0, String(aIcon.stderr));
    aAssert.deepEqual(aIcon.stdout.subarray(0, 8), Buffer.from('89504e470d0a1a0a', 'hex'));
    aAssert.equal(aIcon.stdout.readUInt32BE(16), Number(sSize));
    aAssert.equal(aIcon.stdout.readUInt32BE(20), Number(sSize));
  }
  const sStoreArchive = fsJoin(sDistDirectory, `${sReleaseDirectory}-store.zip`);
  const aStoreEntries = faSpawnSync('unzip', ['-Z1', sStoreArchive], {encoding:'utf8'});
  aAssert.equal(aStoreEntries.status, 0, aStoreEntries.stderr);
  const vsStoreFile = aStoreEntries.stdout.trim().split('\n').filter(sEntry => !sEntry.endsWith('/'));
  const vsWrappedRuntime = aArchiveContents.stdout.trim().split('\n')
    .filter(sEntry => !sEntry.endsWith('/') && !sEntry.endsWith('/README.md'))
    .map(sEntry => sEntry.slice(sReleaseDirectory.length + 1));
  aAssert.deepEqual(vsStoreFile.sort(), vsWrappedRuntime.sort());
  aAssert.ok(vsStoreFile.includes('manifest.json'));
  const aStoreManifest = faSpawnSync('unzip', ['-p', sStoreArchive, 'manifest.json'], {encoding:'utf8'});
  aAssert.equal(aStoreManifest.status, 0, aStoreManifest.stderr);
  aAssert.deepEqual(JSON.parse(aStoreManifest.stdout), aReleaseManifest);
});

/* {#t-9muefm} */ test('make clean removes generated versioned release files', () => {
  // @proves s-94saue@55201d1
  // @proves s-mb1u7g@42ae1d2
  aAssert.equal(faMake('package').status, 0);
  const sOldReleaseDirectory = fsJoin(sProjectRoot,'dist','Gmail-False-Click-Stopper-0.0.1');
  const sOldArchive = fsJoin(sProjectRoot,'dist','Gmail-False-Click-Stopper-0.0.1.zip');
  fMakeDirectory(sOldReleaseDirectory,{recursive:true});
  fWriteFile(sOldArchive,'old archive');
  const aCleanupResult = faMake('clean');
  aAssert.equal(aCleanupResult.status, 0, aCleanupResult.stderr);
  aAssert.equal(fbExists(fsJoin(sProjectRoot, 'dist', sReleaseDirectory)), false);
  aAssert.equal(fbExists(fsJoin(sProjectRoot, 'dist', sArchiveName)), false);
  aAssert.equal(fbExists(fsJoin(sProjectRoot, 'dist', `${sReleaseDirectory}-store.zip`)), false);
  aAssert.equal(fbExists(sOldReleaseDirectory),false);
  aAssert.equal(fbExists(sOldArchive),false);
});

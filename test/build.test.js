const aAssert = require('node:assert/strict');
const { existsSync: fbExists, readFileSync: fsReadFile } = require('node:fs');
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
  // @proves s-9wqun6@d404a80
  // @proves s-e26z9j@bf079c0
  // @proves s-4kdf1s@3494ec5
  aAssert.match(aManifest.version, /^\d+\.\d+\.\d+$/);
  aAssert.equal(aManifest.name, 'Gmail False Click Stopper');
  aAssert.equal(aManifest.content_scripts[0].run_at, 'document_start');
  const aCommandResult = faMake('package');
  aAssert.equal(aCommandResult.status, 0, aCommandResult.stderr);

  const sReleasePath = fsJoin(sProjectRoot, 'dist', sReleaseDirectory);
  aAssert.ok(fbExists(sReleasePath));
  const aReleaseManifest = JSON.parse(fsReadFile(fsJoin(sReleasePath, 'manifest.json'), 'utf8'));
  aAssert.equal(aReleaseManifest.version, aManifest.version);
  aAssert.equal(aReleaseManifest.name, aManifest.name);
  aAssert.equal(aReleaseManifest.content_scripts[0].run_at, 'document_start');
  aAssert.equal(aReleaseManifest.options_page, 'options.html');
  aAssert.deepEqual(aReleaseManifest.permissions, ['storage']);
  const aArchiveContents = faSpawnSync('unzip', ['-Z1', fsJoin(sProjectRoot, 'dist', sArchiveName)], { encoding: 'utf8' });
  aAssert.equal(aArchiveContents.status, 0, aArchiveContents.stderr);
  aAssert.ok(aArchiveContents.stdout.split('\n').includes(`${sReleaseDirectory}/manifest.json`));
  for (const sOptionsAsset of ['settings.js','options.html','options.css','options.js']) {
    aAssert.ok(aArchiveContents.stdout.split('\n').includes(`${sReleaseDirectory}/${sOptionsAsset}`));
  }
});

/* {#t-9muefm} */ test('make clean removes generated versioned release files', () => {
  // @proves s-94saue@15defa6
  // @proves s-mb1u7g@5088d0c
  aAssert.equal(faMake('package').status, 0);
  const aCleanupResult = faMake('clean');
  aAssert.equal(aCleanupResult.status, 0, aCleanupResult.stderr);
  aAssert.equal(fbExists(fsJoin(sProjectRoot, 'dist', sReleaseDirectory)), false);
  aAssert.equal(fbExists(fsJoin(sProjectRoot, 'dist', sArchiveName)), false);
});

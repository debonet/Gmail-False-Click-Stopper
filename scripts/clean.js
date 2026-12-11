const { readdirSync: fvReadDirectory, rmSync: fRemovePath } = require('node:fs');
const { join: fsJoin, resolve: fsResolve } = require('node:path');

const sProjectRoot = fsResolve(__dirname, '..');
const sDistDirectory = fsJoin(sProjectRoot, 'dist');
// @implements s-94saue@55201d1
// @implements s-mb1u7g@42ae1d2
// @tested-by #t-9muefm
for (const sOldRelease of fvReadDirectory(sDistDirectory)) {
  if (/^Gmail-False-Click-Stopper-\d+\.\d+\.\d+(?:(?:-store)?\.zip)?$/.test(sOldRelease)) {
    fRemovePath(fsJoin(sDistDirectory, sOldRelease), { recursive: true, force: true });
  }
}

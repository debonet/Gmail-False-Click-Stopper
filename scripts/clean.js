const { readFileSync: fsReadFile, rmSync: fRemovePath } = require('node:fs');
const { join: fsJoin, resolve: fsResolve } = require('node:path');

const sProjectRoot = fsResolve(__dirname, '..');
const { version: sVersion } = JSON.parse(fsReadFile(fsJoin(sProjectRoot, 'manifest.json'), 'utf8'));
const sDistDirectory = fsJoin(sProjectRoot, 'dist');
// @implements s-94saue@15defa6
// @implements s-mb1u7g@5088d0c
// @tested-by #t-9muefm
fRemovePath(fsJoin(sDistDirectory, `Gmail-False-Click-Stopper-${sVersion}`), { recursive: true, force: true });
fRemovePath(fsJoin(sDistDirectory, `Gmail-False-Click-Stopper-${sVersion}.zip`), { force: true });

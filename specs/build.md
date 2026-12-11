# Development and packaging commands

Statement ids: complete

* {#s-3oqfxf <arch} `make test` runs the complete automated test suite.

* {#s-c9zt8c <arch} `make test` exits successfully only when every automated test passes.

* {#s-9wqun6 <arch,m-bav8k0@a533ec6} `make package` removes old generated release versions from `dist/` before creating the current versioned release directory using the current extension files.

* {#s-e26z9j <arch} `make package` creates a ZIP archive under `dist/` containing the versioned release directory.

* {#s-94saue <m-bav8k0@a533ec6} `make clean` removes every generated versioned release directory from `dist/`.

* {#s-mb1u7g <m-bav8k0@a533ec6} `make clean` removes every generated versioned release ZIP archive from `dist/`.

* {#s-4a05om <arch} `make package` includes the animation options page and its scripts in the release directory and ZIP.

* {#s-ynf1a6 <arch} The release ZIP includes a PNG with matching pixel dimensions for every icon size declared in the extension manifest.

* {#s-hymstw <m-8q2hx1@02e1efc} `make package` also creates a versioned Chrome Web Store upload ZIP with `manifest.json` and its runtime files at their extension paths starting at the archive root.

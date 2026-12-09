# Development and packaging commands

Statement ids: complete

* {#s-3oqfxf <arch} `make test` runs the complete automated test suite.

* {#s-c9zt8c <arch} `make test` exits successfully only when every automated test passes.

* {#s-9wqun6 <arch} `make package` creates a versioned release directory under `dist/` using the current extension files.

* {#s-e26z9j <arch} `make package` creates a ZIP archive under `dist/` containing the versioned release directory.

* {#s-94saue <arch} `make clean` removes the generated versioned release directory from `dist/`.

* {#s-mb1u7g <arch} `make clean` removes the generated release ZIP archive from `dist/`.

* {#s-4a05om <arch} `make package` includes the animation options page and its scripts in the release directory and ZIP.

# Repository Guidelines

## Project Structure

This is a Manifest V3 Chrome extension. The root contains the manifest, Gmail content script and styles, shared settings storage helper, and the extension options page (`options.html`, `options.css`, `options.js`). Automated tests are in `test/`, browser fixtures in `test/fixtures/`, and release helpers in `scripts/`. Concord motives and specifications live in `intent/` and `specs/`. Generated release files go in `dist/` and must not be edited by hand.

## Build, Test, and Development

- `make test` runs the full automated suite; browser tests require Google Chrome.
- `make validate` checks Concord specifications and implementation links.
- `make package` creates a versioned release folder and ZIP under `dist/`.
- `make clean` removes generated release artifacts.
- `make spec-coverage` currently reports no compatible runner is declared. The behavior tests execute the extension in Chrome through CDP, outside Concord's supported Jest and Bash measurement runners. Do not claim coverage until a runner measures that code accurately.

Run `make test` and `make validate` after behavior changes. Use `make package` to inspect release contents before sharing them.

## Coding Style

Use plain JavaScript and CSS consistent with the existing files. JavaScript identifiers follow Semantic Hungarian: prefix names by their role and value, such as `s` for strings, `e` for DOM elements, `v` for arrays, `a` for maps/objects, `set` for sets, and `f` plus a return-type prefix for value-returning functions. Preserve external interface names, including Gmail selectors, manifest keys, and the test runner's `test` function. Keep Gmail DOM handling defensive because its markup is undocumented. Avoid dependencies when platform APIs suffice. Keep Concord tags aligned with `specs/`.

## Tests

Tests use Node's built-in test runner and a local Chrome browser. Add regression cases under `test/` with filenames ending in `.test.js`; cover observable behavior such as row geometry, click targeting, hover controls, and deletion. Run `make test` before completing behavior changes.

## Commits and Pull Requests

Use concise, imperative commit subjects, such as `Stabilize incoming message rows`. Pull requests should explain user-visible changes, link related issues when available, list checks run, and include screenshots or recordings for visual changes.

## Security and Configuration

Keep the extension client-side and request only permissions needed for Gmail UI behavior. Never commit credentials, mailbox contents, or captured message data.

## Concord Workflow

Read the Concord instructions referenced below and run `concord agents-sync` at session start. For behavior changes, follow the architect-first specifications workflow, then implement only the approved plan. Run `concord reamp`, `make validate`, and the full test suite before completion. Tests and implementation regions must link to the specifications they verify or implement. Documentation-only edits may be made directly.

Read @/Users/jsd/.local/lib/node_modules/@debonet/concord/AGENTS.md before any other work; this project uses Concord.
Concord migrations applied through: 2026-12-09

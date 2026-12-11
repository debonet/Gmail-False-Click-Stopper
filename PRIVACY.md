# Gmail False Click Stopper Privacy Policy

Gmail False Click Stopper helps prevent accidental clicks when Gmail’s message list changes. The extension runs on `mail.google.com` and reads and modifies the displayed message list to identify rows, animate changes, and briefly delay individual Archive or Delete actions.

The extension processes the rendered inbox rows in memory, including any sender names, subject lines, snippets, and thread identifiers present in the page. It uses that information only to identify rows and render animations. Mailbox data is never saved by the extension or sent off the device. The extension has no server, analytics, or external network requests.

It stores your animation timings and diagnostics preference in Chrome’s local extension storage. Use **Restore defaults** in Extension options to reset those preferences, or remove the extension to remove its local settings.

When enabled, diagnostics show temporary row numbers and animation events in the Gmail tab and its developer console. They do not include message text or Gmail identifiers. Sharing a diagnostic trace is optional.

For privacy questions, contact the maintainer through the [project repository](https://github.com/debonet/Gmail-False-Click-Stopper).

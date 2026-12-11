# Gmail False Click Stopper

Gmail can move messages between the moment you decide to click and the moment the click lands. If the list shifts under your pointer, the Archive or Delete icon you meant to click can belong to a different message by then. That can send the wrong email to Archive or Trash, where you might never find it.

Gmail False Click Stopper helps prevent those mistakes with short animations when messages arrive or are removed. New rows expand into place and block clicks until they settle. When you archive or delete a message, the row rolls up or fades before Gmail carries out the action.

The extension is free, and the [source is publicly available on GitHub](https://github.com/debonet/Gmail-False-Click-Stopper).

**[Download Gmail False Click Stopper 1.1.21 (.zip)](https://github.com/debonet/Gmail-False-Click-Stopper/releases/download/v1.1.21/Gmail-False-Click-Stopper-1.1.21.zip)**

![Three frames showing an incoming message expand into place, with clicks blocked until the row settles.](https://raw.githubusercontent.com/debonet/Gmail-False-Click-Stopper/main/assets/chrome-web-store-arrival.png)

## What it does

- **Incoming mail.** New rows expand gradually so the messages below move with them.
- **Archive and Delete.** Individual message rows roll up or fade before Gmail performs the action.
- **Reordering.** When an existing thread moves, the extension animates the change so the list is easier to follow.

## Install from a ZIP or source

1. For an update, remove the old Gmail False Click Stopper card from `chrome://extensions` and delete its previously extracted version folder.
2. Download and extract the ZIP linked above, or use a checkout of this repository.
3. In `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.
4. Refresh Gmail.

## Settings

On the extension’s **Details** page in `chrome://extensions`, open **Extension options**. The default timings are **700 ms** for incoming rows and **250 ms** for removals. You can set each from 100 to 2,000 ms. Save to apply the settings to future animations, including in open Gmail tabs.

Visual diagnostics are off by default. To troubleshoot, enable **Show visual diagnostics in Gmail** and save. After reproducing the problem, share the `[GFS]` lines from the Chrome DevTools Console or a crop of the diagnostics panel. The trace uses temporary row numbers and contains no email text or Gmail identifiers.

## Privacy

The extension works locally in Gmail. It uses Chrome’s local extension storage for your settings and makes no network requests. Read the [privacy policy](https://github.com/debonet/Gmail-False-Click-Stopper/blob/main/PRIVACY.md).

## Build a package

Run `make package` to create the unpacked folder and two ZIPs in `dist/`. Use `Gmail-False-Click-Stopper-<version>.zip` for manual installation and the ZIP ending in `-store.zip` for Chrome Web Store upload.

Use it in good health.

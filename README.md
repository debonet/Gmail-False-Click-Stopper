# Gmail-False-Click-Stopper-1.1.19

A Chrome Manifest V3 extension that prevents accidental clicks when Gmail changes the message list underneath you. Subtle animations block clicks on newly arriving rows until their reveal finishes. It makes no network requests and stores only extension preferences locally.

## Update or install

1. For an update, remove the old Gmail False Click Stopper card from `chrome://extensions` and delete its previously extracted version folder.
2. Extract this ZIP. The enclosing folder is `Gmail-False-Click-Stopper-1.1.19`.
3. Open `chrome://extensions`, enable Developer mode, choose Load unpacked, and select the new version folder containing `manifest.json`.
4. Refresh Gmail.
5. To adjust the animation timings, open the extension's Details page in `chrome://extensions`, then select Extension options.

## Behavior

- Insertions: start at an actual one-CSS-pixel row height at the final location; expand linearly to natural height over the configured duration (700 ms by default). The browser's table layout moves the subsequent rows; no existing rows are translated or animated independently. A temporary inert visual copy is anchored at the top edge and clipped to the growing row's height. No initial fade or bottom-up translation.
- New row controls: the live row's contents and pointer events are disabled during growth. The visual copy is noninteractive; recognizable hover-action controls are hidden. The live row and its normal hover behavior return upon completion.
- Deletions: activating an individual message's Archive or Delete control waits for the configured duration (250 ms by default). The original row rolls up in place or fades in place if the extension cannot start the rollup at the original height. The extension then replays the action. If Gmail leaves the row in place, the extension restores its appearance.
- Existing threads moved to another position: grow at the new location while their old slot fades and then collapses progressively, avoiding a sudden unsolicited shift.
- Hover: DOM mutations inside rows are ignored unless a known thread identifier changes. Ordinary hover class/style changes never initiate animation. No per-frame rescanning of the message list.
- Navigation, large list replacements, and unsupported row geometries fall back to Gmail's normal rendering rather than risking a broken layout.

## Settings

Use the two controls on the Extension options page to set the incoming-row reveal and removal-rollup durations. Each accepts 100–2000 ms in 50 ms steps; defaults are 700 ms and 250 ms. Changes apply to new animations immediately, including in open Gmail tabs. Use Restore defaults to return both values to their initial settings.

## Visual diagnostics

In Extension options, enable **Show visual diagnostics in Gmail** and save. Builds labeled **Diagnostics** start with this option enabled on a fresh install. Look for **Diagnostics active** at the top of Gmail after refreshing the tab.

Red marks where the press started and stays visible for four seconds. Cyan marks the original row during rollup, magenta marks a temporary removal copy, and amber marks a growing row. After reproducing the issue, share a crop of the panel or copy the `[GFS]` lines from Chrome DevTools Console. The trace uses temporary row numbers and contains no message text or Gmail identifiers.

# Gmail-False-Click-Stopper-1.1.14

A Chrome Manifest V3 extension that prevents accidental clicks when Gmail changes the message list underneath you. Subtle animations block clicks on newly arriving rows until their reveal finishes. It makes no network requests and stores only animation preferences locally.

## Update or install

1. Extract this ZIP. The enclosing folder is `Gmail-False-Click-Stopper-1.1.14`. For an update, either replace all files in your previous extension folder or remove the old extension and load the new folder.
2. Open `chrome://extensions`.
3. If already installed, click Reload on the Gmail False Click Stopper card. Otherwise enable Developer mode, choose Load unpacked, and select the folder containing `manifest.json`.
4. Refresh Gmail. Ensure only one version of this extension is enabled.
5. To adjust the animation timings, open the extension's Details page in `chrome://extensions`, then select Extension options.

## Behavior

- Insertions: start at an actual one-CSS-pixel row height at the final location; expand linearly to natural height over the configured duration (700 ms by default). The browser's table layout moves the subsequent rows; no existing rows are translated or animated independently. A temporary inert visual copy is anchored at the top edge and clipped to the growing row's height. No initial fade or bottom-up translation.
- New row controls: the live row's contents and pointer events are disabled during growth. The visual copy is noninteractive; recognizable hover-action controls are hidden. The live row and its normal hover behavior return upon completion.
- Deletions: activating an individual message's Archive or Delete control waits for the configured duration (250 ms by default). The original table row rolls up in place while the rows below it move up continuously; once collapsed, the extension replays the action. If Gmail does not remove the row, its original layout and pointer behavior are restored.
- Existing threads moved to another position: grow at the new location while their old slot fades and then collapses progressively, avoiding a sudden unsolicited shift.
- Hover: DOM mutations inside rows are ignored unless a known thread identifier changes. Ordinary hover class/style changes never initiate animation. No per-frame rescanning of the message list.
- Navigation, large list replacements, and unsupported row geometries fall back to Gmail's normal rendering rather than risking a broken layout.

## Settings

Use the two controls on the Extension options page to set the incoming-row reveal and removal-rollup durations. Each accepts 100–2000 ms in 50 ms steps; defaults are 700 ms and 250 ms. Changes apply to new animations immediately, including in open Gmail tabs. Use Restore defaults to return both values to their initial settings.

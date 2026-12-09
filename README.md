# Gmail-False-Click-Stopper-1.0.0

A Chrome Manifest V3 extension that prevents accidental clicks when Gmail changes the message list underneath you. Subtle animations block clicks on newly arriving rows until their reveal finishes. No dependencies, network requests, mail API, or persistent storage.

## Update or install

1. Extract this ZIP. The enclosing folder is `Gmail-False-Click-Stopper-1.0.0`. For an update, either replace all files in your previous extension folder or remove the old extension and load the new folder.
2. Open `chrome://extensions`.
3. If already installed, click Reload on the Gmail False Click Stopper card. Otherwise enable Developer mode, choose Load unpacked, and select the folder containing `manifest.json`.
4. Refresh Gmail. Ensure only one version of this extension is enabled.

## Behavior

- Insertions: start at an actual one-CSS-pixel row height at the final location; expand linearly to natural height over 700 ms. The browser's table layout moves the subsequent rows; no existing rows are translated or animated independently. A temporary inert visual copy is anchored at the top edge and clipped to the growing row's height. No initial fade or bottom-up translation.
- New row controls: the live row's contents and pointer events are disabled during growth. The visual copy is noninteractive; recognizable hover-action controls are hidden. The live row and its normal hover behavior return upon completion.
- Deletions: an in-flow temporary gap holds the old position while the visual copy fades over 250 ms, then the gap is removed immediately.
- Existing threads moved to another position: grow at the new location while their old slot fades and then collapses progressively, avoiding a sudden unsolicited shift.
- Hover: DOM mutations inside rows are ignored unless a known thread identifier changes. Ordinary hover class/style changes never initiate animation. No per-frame rescanning of the message list.
- Navigation, large list replacements, and unsupported row geometries fall back to Gmail's normal rendering rather than risking a broken layout.

## Tuning

Change `msGrow` or `msFade` near the top of `smooth-list.js`, then reload the extension and Gmail. Heights use CSS pixels and are sampled every rendering frame. The browser cannot display every intermediate pixel if the row is large or its frame rate is low.

## Verification

JavaScript syntax and manifest validated. Headless Chromium tests with synthetic Gmail-style tables verified one-pixel initial displacement, original mouse hit target, contiguous row boundaries at intermediate frames, top-aligned visual clipping, hidden new-row controls and restoration after growth, same- and separate-tbody insertions, full table replacement, staged hidden-row reveal, repeated arrivals, deletion, existing-thread reorder, and no animation during repeated hover-only DOM changes. A flex-style table-row fixture also passed the insertion geometry checks.

The previous release was reported to look good in live Gmail; this release changes only naming and version metadata. Gmail's undocumented DOM and CSS may differ. The temporary copy may differ slightly from Gmail's real presentation, especially for icons or unusual markup. A Gmail update pattern that paints before the row is identifiable, or prevents the row from collapsing, can still produce Gmail's native jump. If an unsupported layout cannot be collapsed, the extension restores the original row immediately. The extension does not suppress clicks on existing moving rows. Disable the extension and refresh Gmail to return to native behavior.

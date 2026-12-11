# Animation settings

Statement ids: complete

* {#s-ovygte <m-7hyhlc@1f4abdd} A user can adjust the duration of incoming-row reveals and removal fades.

* {#s-xbvef8 <arch} The options page accepts incoming-row reveal durations from 100 through 2000 milliseconds in 50 millisecond steps, with a default of 700 milliseconds.

* {#s-yxa6d4 <arch} The options page accepts removal-fade durations from 100 through 2000 milliseconds in 50 millisecond steps, with a default of 250 milliseconds.

* {#s-6uy4go <arch} Saved animation settings persist locally across browser restarts.

* {#s-b2k8g9 <arch} The options page lets a user restore both animation settings to their defaults.

* {#s-8o0xei <arch} A saved setting change affects animations that start after the change, including in already-open Gmail tabs.

* {#s-4qxnzp <arch} Changing a setting does not change the duration of an animation already in progress.

* {#s-gd12x1 <arch} The extension exposes animation settings through its Chrome extension options page.

* {#s-oijeub <arch} The extension requests Chrome's storage permission to save animation settings.

* {#s-iu8kcc <m-pnfkju@b90cfc7,m-7jse29@5c638c1} A removed message remains visible and fades for the configured removal-fade duration before disappearing, even if Gmail clears its contents, temporarily detaches the list section during a same-folder redraw, or replaces its containing table section.

* {#s-518aou <m-eisvbo@f7479cf} When Gmail replaces a message table section during deletion, the fading row remains at its initial horizontal screen position.

* {#s-84cpu4 <m-0m1hd6@6eac3ea} The extension options page lets the user enable or disable visual diagnostics, which are off by default and saved locally.

* {#s-rvgmdq <m-m05ck8@ba79bc1} When visual diagnostics are enabled, the message list distinguishes a native row rolling up, a temporary removal copy, and a growing row by color without changing layout or hit targets.

* {#s-uo4xxi <m-m05ck8@ba79bc1} The on-page diagnostic trace identifies input events, removal decisions, and the start of list animations using local row numbers without displaying message content or Gmail identifiers.

* {#s-dg1k3o <m-bensi2@7086e75} When visual diagnostics are enabled, a fixed status panel is visible at the top of Gmail before the first interaction, even if the extension detects no message rows.

* {#s-wbv3ds <m-bensi2@7086e75} When visual diagnostics are enabled, a pointer press leaves a visible marker at the original row position, or at the press position outside a recognized row, for at least three seconds even when Gmail immediately removes the target and no animation starts.

# Product intent

* {#m-6fz7sj} USER: "Nice. There's a critical bug: It causes very rapid flickering of the icons that show up on the message when they are hovered over: See the archive, trash, over, schedule-later, on the right, and the six dot drag handle on the left. (hovering over the drag handle does not cause flickering, but hovering over the icons flickers the drag handle)"
  Context: "It" refers to the Gmail Smooth List extension, later renamed Gmail False Click Stopper; the icons and drag handle are controls on Gmail message rows.

* {#m-4yu7oa} USER: "Arriving messages did not work properly. The list shifted down suddenly and the new item appeared instantly (like usual). Then the item went blank, but the list did not shift back up, and then the item rolled down into the blank space. This defeats the purpose because the sudden shift is what causes the click to hit the wrong item. The second arriving item didn't even do the blank + animation bit. It just shifted down suddenly with the item appearing -- the default behavior"
  Context: This describes incoming email rows in Gmail's displayed message list while Gmail False Click Stopper is enabled.

* {#m-2xiikt} USER: "The blinking is back but at much higher frequency"

* {#m-htao1h} USER: "When I delete the list can jump as soon as the fade completes. (this is different from the appearance case, because I triggered the action, so I know things are changing)"
  Context: This concerns a user-triggered deletion of a Gmail message row and the list space left by that row.

* {#m-4r4oyf} USER: "New messages are still not right. They seem to appear blank out now they're sliding up from the bottom instead of rolling down What I want is: the item to start as a just its first pixel row, at the location where the item ultimately will be place, shifting everything down by 1 pixel, Then expanding it to increasing numbers of rows, continuing to shift the items below down, so that they remain contiguous with the growing new item. once fully grown, allow the icons to appear and function"
  Context: "The item" is a newly arriving Gmail message row at its final position in the message list; "the icons" are that row's hover controls.

* {#m-k96osz} USER: "Please start calling the project, the zip file, and the enclosing folder: Gmail-False-Click-Stopper-x.x.x"

* {#m-3gh9oi} USER: "For the next release: Project name: Gmail-False-Click-Stopper-0.1.4 ZIP file: Gmail-False-Click-Stopper-0.1.4.zip Enclosing folder: Gmail-False-Click-Stopper-0.1.4/ Chrome extension display name: Gmail False Click Stopper I'll increment the version number with each release."

* {#m-yd8rw1} USER: "Looking good. Let me confirm: during the rolling in of a new item, the hover icons on the new item won't appear and they won't function? In other words: any click that happens during the arrival animation will either go to the item that is moving down (if the click comes in before it moves too far) or will have no effect?"

* {#m-7hyhlc} USER: "Make the tuning parameters real configuration variables and give the extension the ability to let the user adjust them."

* {#m-h3ufx9} USER: "Remove the Verification section from the readme. Doesn't belong there. That kind of thing should just go in the commit message."

* {#m-pnfkju} USER: "The fade timer does not seem to work. Even when set to 2000 it just blinks out immediately when deleted."

* {#m-eisvbo} USER: "Better. But when you click it first shifts right, then fades. Need to eliminate that shift"

* {#m-7jse29} USER: "Now the item just disappears leaving a blank slot, instead of fading. The slot then disappears after the delay allowing the list to move up."
  Follow-up: USER: "It still blanks-out instead of fading"
  Follow-up: USER: "Nope. Exactly the same behavior"
  Follow-up: USER: "Let me propose an alternate approach: instead of mucking with the item, which is a complex part of a table, how about adding a white box as a mask above it, and hav the white box go from transparent to opaque -- effectively causing the item under it to appear as though it is fading. Once fully opaque, remove the item and the mask."
  Decision: USER: "Delay the action until the fade finishes"
  Follow-up: USER: "No, still happening. I see a blank box, not a fading item. This is what I see for the full 2 seconds (I have it set to 2000ms): [Image #1]"
  Follow-up: USER: "Changing the opacity on the item's <tr> element does properly fade all of the item elements, including the icons. So your original approach of deferring the delete and changing the opacity of the row should work."
  Follow-up: USER: "We're back to the prior problem: The first row changes with components shifting right (wrong). The second and 3rd rows disappear immediately (wrong). The first row fades (correct). If fading isn't working, how about doing a rollup? The item shrinks and the list below it moves up as it shrinks."
  Follow-up: USER: "What's happening is the item I click on is going blank, BUT A DIFFERENT item is duplicating and rolling down (oddly, instead of rolling up) so I'm getting duplicates in the list. When I delete the magic extra item that rolls down, I only see the blanking but no longer see the roll down behavior for subsequent deletes."
  Follow-up: USER: "The shift is being caused by the insertion of a star to the right of the checkbox and to the left of the important-arrow."
  Follow-up: USER: "Same behavior. Got a screenshot: [Image #1]"
  Follow-up: USER: "Now the first line is blank too. So when I click delete the entire item blanks, then a pause, then it disappears and the stuff below jumps up."
  Follow-up: USER: "Are you applying the rollup to the <tr> element? I am able to change the height of the elment (and add overflow=hidden) and it does the right thing."

* {#m-uoybph} USER: "When the screen is wide enough, each item is just one line. In that mode, when I click delete, it first goes blank (bad), then redraws the one line and the full line fades properly (good)

  But when the screen is narrowner, each item becomes 3 lines. In that mode, when I click delete, it goes blank (bad), then just the first first line is redrawn (bad) and it fades (good)"
  Context: This describes Gmail message rows during the extension's delayed delete rollup, with row wrapping changing at narrower viewport widths.

* {#m-6unzw7} USER: "They're not buttons. They're &lt;li&gt; elements, e.g.:

&lt;li class="bqX brq pW" data-tooltip="Archive" jslog="20281; u014N:xr6bB,cOuCgd,Kr2w4b; 1:WyIjdGhyZWFkLWY6MTg4Mzk2NDkwODM0OTczOTI0NXxtc2ctZjoxODgzOTY0OTA4MzQ5NzM5MjQ1Il0."&gt;&lt;/li&gt;

Where data-tooltip is Archive or Delete

It is &lt;tr&gt;&lt;td&gt;&lt;ul&gt;&lt;li&gt;

The mouse down events seem to be attached to its parents, not to the buttons directly."
  Follow-up: USER: "It is a click() hanldler on the html element"
  Follow-up: USER: "No. Exact same behavior."
  Follow-up: USER: "Ohh, and also, when the list is wide and I can see a lot of items, I see that we're getting the magic duplicating roll-down item too. Meaning, when I click delete, the item I click blanks, but another item, farther down the list gets duplicated and rolls-down (totally odd)."
  Follow-up: USER: "Another thing that happens is the hover icons now sometimes stay: [Image #1]"
  Follow-up: USER: "This is 1.1.14."
  Follow-up: USER: "Ok, still seeing the exact same problems. Changing to 6.2-Sol high effort to see if you can do better. In case it helps I put a 550k dump of the DOM of a gmail page in the docs/ folder. Don't read it unless you need to. Perhaps pretty print it first so that you can grab just individual lines if you need to."
  Context: The elements are Gmail's Archive and Delete message-row controls. The user clarified that the action is handled by a delegated click listener on the `html` element. The supplied DOM dump shows these controls inside `.zA` message rows.

* {#m-bav8k0} USER: "Always delete old versions, it makes the installation steps much faster"

* {#m-m05ck8} USER: "Exactly the same behavior. The lingering icons issue is not related to the extension (it happens even with the extension uninstalled)

  Try adding obvious debug information (e.g. color the things differently) so I can report what's going on"
  Context: The deletion blanking and apparent duplicate roll-down persisted in 1.1.16. The user wants on-page diagnostics for reproducing those symptoms.

* {#m-bensi2} USER: "I see NO colors at all: [Image #1]"
  Follow-up: USER: "And nothing shows up in the javascript console"
  Context: The screenshot from testing visual diagnostics in 1.1.17 shows a blank row-sized area in Gmail's Spam list with no colored animation markers.

* {#m-6lpdj3} USER: "[Image #1] [Image #2]"
  Context: The 1.1.18 diagnostics show that the extension saw a native Delete click in Gmail, passed it through after the row changed from 68px to 76px during rollup setup, then created a removal copy and subsequently classified another row as inserted.

* {#m-0m1hd6} USER: "Turn off the debug info, but leave it behind a switch that you can turn on in the options."
  Context: The user confirmed the Gmail Delete animation worked in 1.1.19 and wants future builds to start with diagnostics off.

* {#m-ku2pir} USER: "Here you go."
  Context: In response to the icon design discussion for Gmail False Click Stopper, the user supplied a square PNG showing white inbox rows and a white cursor over a mint selected row on a navy background. The prompt used in ChatGPT follows.

  > Create a clean, square icon for a Chrome extension called **Gmail False Click Stopper**. The extension prevents accidental clicks when Gmail’s message list shifts.
  >
  > On a deep navy rounded square, draw three simple inbox rows. Make the top and bottom rows short white bars. Put a mint highlight behind the middle row, and place a bold white mouse cursor with its tip landing on that row. The selected row and cursor should be the first things you notice.
  >
  > Use a flat vector style with strong contrast, generous spacing, and thick shapes that remain recognizable at **16 × 16 pixels**. Keep the palette to navy, white, and mint. Avoid text, Gmail logos, gradients, shadows, and fine details.
  >
  > Output a single centered **1024 × 1024 PNG** with transparent corners outside the rounded square. Show the icon by itself, without a mockup or presentation board.

* {#m-8q2hx1} USER: "Ok, very nice. Commit, push, and let's deploy to the google extension store"
  Context: The user approved the icon release and wants to prepare Gmail False Click Stopper for the Chrome Web Store.
  Follow-up: USER: "Oh wait, is the README in good shape?"

* {#m-4lpg1v} USER: "The readme should explain the full motivation:

  clicks on those icons can end up being applied to the wrong message when changes happen between the time you intend to click and when the click actually happens. Among other problems, This can result in lost email. This extension fixes that by introducing a small click-blocking animation when new messages appear, or existing messages are deleted.

  Source is publically avilable at <github locatioN>

  Free.

  Use it in good health."
  Context: The icons are Gmail’s individual message actions, such as Archive and Delete. The text belongs in the public README for Gmail False Click Stopper.

* {#m-bewkiw} USER: "We should include the current release and the splash image.

  The readme should have a direct link to the current .zip file"
  Context: The user is referring to the public GitHub repository, the installable versioned ZIP, and the three-frame animation screenshot prepared for the Chrome Web Store listing.

* {#m-6x1or7} USER: "It seems to have stopped working properly. Now the deleted item rolls up but then reappears, and doesn't actually get deleted"
  Context: In Gmail False Click Stopper, an individual Delete click animates the row, but Gmail leaves the message in the list and the extension restores the row after the animation.

* {#m-slpow8} USER: "Same behavior"
  Follow-up: USER: "Here's the data: [Image #1]"
  Context: On 1.1.22, the diagnostic trace shows the first synthetic Delete click passing to Gmail followed 295 ms later by another synthetic Delete click on the same row. The extension blocked the second click because the rollup remained active, then restored the row's height.

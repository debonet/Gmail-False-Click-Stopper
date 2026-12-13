# Gmail message-list behavior

Statement ids: complete

* {#s-x6ew1e <m-4r4oyf@af569d9} A message inserted into a displayed Gmail message list begins at one CSS pixel of height at the position where the complete row will appear.

* {#s-ren8by <m-4r4oyf@af569d9} At the first insertion frame, the existing row immediately below the insertion position is displaced by one CSS pixel.

* {#s-tnxx7b <m-4r4oyf@af569d9} During arrival, the new row's layout height increases progressively from one CSS pixel to the row's full natural height.

* {#s-zr0q2m <m-4r4oyf@af569d9} Throughout arrival, the growing row and the next existing row remain contiguous with no visible gap.

* {#s-xtrmtj <m-4yu7oa@b5616c6,m-4r4oyf@af569d9} Every newly arriving message receives the same reveal behavior, including a second arrival while another row is expanding.

* {#s-j0d3g8 <m-4r4oyf@af569d9,m-yd8rw1@3a6c88e} The incoming row's hover controls remain hidden until its reveal finishes.

* {#s-1xmlrg <m-4r4oyf@af569d9,m-yd8rw1@3a6c88e} The incoming row's hover controls cannot be activated until its reveal finishes.

* {#s-7h5ptz <m-yd8rw1@3a6c88e} A click on an incoming message during arrival does not open that message.

* {#s-tt43bu <m-yd8rw1@3a6c88e} A click during arrival does not activate a control on the incoming message.

* {#s-j9j0o8 <m-yd8rw1@3a6c88e} During arrival, a click may act on an existing message at its current position or have no effect.

* {#s-sf2e5o <m-6fz7sj@b1121a5,m-2xiikt@1bca4f1} Hovering a Gmail message action icon does not make the hover controls flicker.

* {#s-j4aw9v <m-6fz7sj@b1121a5,m-2xiikt@1bca4f1} Hovering the Gmail message drag handle does not make the hover controls flicker.

* {#s-32y0yq <m-htao1h@1e15d91} A user-triggered message removal fades the message row before removing it from the list.

* {#s-muddzb <m-htao1h@1e15d91} After the removal fade completes, the list may close the resulting gap immediately without an additional movement animation.

* {#s-4kdf1s <m-7jse29@5c638c1} The extension captures activation of an individual message row's archive or delete control before Gmail handles it, then applies the action only after the configured removal-fade duration has elapsed.

* {#s-lis5fp <m-6unzw7@44626a6} The extension defers Gmail archive and delete controls rendered as `<li data-tooltip>` inside a message row; Gmail's delegated HTML click handler does not act until the configured row-removal duration finishes, when the requested action runs once.

* {#s-drmg3l <m-7jse29@5c638c1,m-6unzw7@44626a6} During a user-triggered row removal, progressively reduce the original `<tr>` element's height and clip its contents with overflow hidden over the configured removal-fade duration; preserve its cells and hover-control state, move following rows upward with it, keep the connected target tracked at zero height during Gmail hover mutations, and do not mistake it for an unsolicited removal or add a duplicate visual row.

* {#s-s5moyq <m-6lpdj3@74cfb81,m-7jse29@5c638c1} A removal rollup starts at the row's original rendered height when the row's CSS height excludes its vertical padding or borders.

* {#s-z7ztxy <m-6lpdj3@74cfb81,m-7jse29@5c638c1} If the extension cannot start a removal rollup at the row's original height, it fades the original row in place over the configured removal duration before replaying the action.

* {#s-h7wjt5 <m-7jse29@5c638c1} Once the row has collapsed, the extension activates the requested Gmail action and restores the row's original height if Gmail does not remove it.

* {#s-iqlu26 <m-6x1or7@bb2a344} If Gmail replaces the clicked Archive or Delete control during the removal animation, the extension replays the requested action once through the unique matching replacement control on the same row with the same thread identity.

* {#s-fw902p <m-6x1or7@bb2a344,m-yd8rw1@3a6c88e} If a message row is reused for another thread or a replacement control cannot be identified unambiguously, the extension restores the row without replaying the removal action.

* {#s-o97zrq <m-slpow8@4ac6fbe} After forwarding a removal replay, the extension lets Gmail finish it by allowing one follow-up synthetic click on the verified control for the same action and thread while awaiting removal.

* {#s-awo5xy <m-slpow8@4ac6fbe,m-yd8rw1@3a6c88e} While awaiting removal after replay, the extension blocks additional physical clicks on the collapsing row and synthetic clicks for other actions on that row.

* {#s-dmfk38 <m-uoybph@5ac10df} During a user-triggered deletion, a wrapped message row keeps its complete responsive content rendered in its original columns as the row rolls up; it does not blank or redraw with only some of its lines.

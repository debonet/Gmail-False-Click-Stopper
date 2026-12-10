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

* {#s-4kdf1s <m-7jse29@d89a343} The extension captures activation of an individual message row's archive or delete control before Gmail handles it, then applies the action only after the configured removal-fade duration has elapsed.

* {#s-drmg3l <m-7jse29@d89a343} During a user-triggered row removal, preserve the row's existing cells and hover-control state while its contents progressively shrink in place over the configured removal-fade duration; following rows move upward with it, table columns remain aligned, and the extension adds no duplicate visual row.

* {#s-h7wjt5 <m-7jse29@d89a343} Once the row is fully collapsed, the extension activates the requested Gmail action and restores the row's original layout if Gmail does not remove it.

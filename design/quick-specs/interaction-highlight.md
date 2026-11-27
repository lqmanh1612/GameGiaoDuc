# Student interaction highlight

Requested2026-11-27: highlight all clickable student controls, including owl choices
and build pads. Shared Unity Windows/WebGL UI; no gameplay/auth/data changes.

Gold3px ring + dark contrast rim, drawn inside each control's existing bounds.
Rounded rectangles or circles follow the control shape. Pointer hover, keyboard
selection and input editing show it. Pointer exit, deselect, disabled/locked/
unaffordable state, hide and reuse clear it. Pointer click alone must not leave a
sticky keyboard-focus ring. No scale/layout/color-state overrides or animation.
Reduced-effects mode keeps this essential static interaction feedback.

Authored child frame (raycast off, ignored by layout) and serialized bindings on
scene controls and reusable prefabs. Dynamic lists/answers inherit the frame from
their prefabs. Preserve existing scene positions, music assignments, fonts and
custom BGM. Back up current assets before authoring. Cover all student screens,
both arcades, map/difficulty/tower/upgrade/sell/priority buttons and input fields.
Web CMS uses an inset CSS gold outline for enabled controls/links on hover and
keyboard focus, preserving existing shadows/layout and excluding disabled controls.

Verify hover/exit/focus/disabled/hidden/reuse, non-blocking raycasts, unchanged
bindings/layout/audio, prefab coverage and real browser screenshots including
owl choices/build pads; build both platforms before promoting release players.

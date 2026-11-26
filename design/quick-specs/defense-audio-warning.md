# Knowledge Defense audio and health warning

User authorized2026-11-26. Presentation only; no changes to combat balance, API,
practice history, auth, score or data contracts. Shared Unity Windows/WebGL client.

Selection has its own looping BGM. Starting a run switches to its map's BGM
(meadow/desert/crystal), retained across questions/build/waves. Map selection keeps
selection music; replay resets it. Pause pauses audio, results stop BGM, exit stops
all audio. Four original16s synthesized loops are editable AudioClip references.

Six owl families have separate shot/impact sounds, bound by tower ID. Shots follow
real combat hits, impacts match visual travel delay (lightning instant). Ignore the
extra area marker; throttle bursts and bound polyphony to8 authored voices.
Health loss has priority over normal shots, including final loss.

Damage briefly tints only the map border red. At1HP while alive, border slowly
pulses at1.8s period with low alpha and a text warning. It persists between waves,
stops at death/results/replay/exit. Pausing gives a static warning. Effects off
mutes audio and uses a static low-health border (no flashes). No full-screen flash.
All sources, border images, warning text and toggle are authored in Hierarchy and
prefabs; no persistent UI is built at runtime. Preserve existing artwork/layout.

Verify bindings in standalone and unified scenes, loop/volume/defaults, map switching,
all six combat families, loss1HP/death/reset/pause/mute/exit, raycast passthrough,
bounded voices, and release Windows/WebGL. Physical listening remains user review.

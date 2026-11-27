# Game audio settings —2026-11-27

User requests a settings button/master volume. Replace existing Effects entry
with Cài đặt; offer master, music and SFX0–100%, quick mute/restore and motion
toggle. Persist locally (PlayerPrefs); no account/server/schema changes. Preserve
all custom clips and Inspector base volumes. Master applies globally through
AudioListener.volume; category multipliers adjust existing sources live.

Separate motion reduction from audio. On first initialization only, if the prior
Effects preference was off, migrate master to0 to preserve quiet behavior. Later
motion changes never mute audio. No resets of artist music mappings/imports.

Authored settings canvas/prefab on current3 scenes, click-blocking modal and
highlighted sliders/buttons. Reuse main/Defense settings entry; Brawl gets a
shortcut. Escape/Xong closes and returns focus. Minigame simulation/input freezes
while open; music remains audible to preview changes. Official quiz timing keeps
running, explained in modal; no scoring/progression/timing policy changes.

Validate live master/category volumes, mute/restore, persistence/reload, motion
independence, overlay/navigation/input blocking and both arcades. Preserve current
uncommitted scene/font edits and renamed Map_1/2/3 BGM. No auto commit/deployment.

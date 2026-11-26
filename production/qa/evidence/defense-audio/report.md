# Knowledge Defense music, SFX and health border

Requested2026-11-26; verification continued2026-11-27 (Asia/Saigon).
Scope is presentation in shared Unity student client; CMS/API/database and
DefenseRun combat rules are unchanged. Previous curriculum audio remains intact.

Added4 original16-second mono music loops (selection + meadow/desert/crystal),
12 original owl cues (shot/impact for arrow/frost/bomb/storm/sentinel/ember), health
loss cue. Music persists across questions/build/waves, pauses with the battle,
stops at result/exit and resets at replay. Impact cues follow visual arrival;
extra area markers are silent. Eight authored voices and per-family rate limits
bound concurrent SFX. Health loss has priority, including the final loss.

Damage briefly tints only four12px map edges, max alpha0.32 over0.55s. At1HP while
alive, the border pulses slowly (1.8s, alpha0.12–0.22). Death/win/reset/exit clears
it; pause/reduced effects makes it static. Existing Effects preference mutes all
Defense audio and suppresses flashes; the game HUD has a matching toggle. Health
counter and warning text supplement color. No full-screen flashing overlay.

Authored DefenseFeedback prefab beside Battlefield contains music source,8voices,
border, text and toggle. Both standalone KnowledgeDefensePrototype and unified
LearningPath scenes serialize references. Clips/volumes/pulse period are editable
in Inspector. No existing map layout or artwork was rebuilt. Original scene copies
are retained under backups/. Default volumes: music0.18, SFX0.38. Generator:
Backend/scripts/generate-defense-audio.mjs. No external sampled recordings.

Verification:

- DefenseFeedbackQa.Batch imports/authors both scenes and enters Play Mode: PASS.
  Four BGM bindings, all six shot/impact pairs, damage cue/flash, live1HP between
  waves, static pause/reduced mode, death/win/reset/exit, bounded voices validated.
  Evidence authoring.txt and runtime-qa.txt. Sources non-autoplay2D; border does not
  block raycasts. Non-silent/non-clipped audio import checks passed.
- Windows build: Succeeded/errors0,166305021bytes.
- WebGL final build after HUD repair: Succeeded/errors0,84342965bytes. Windows
  final rebuild also Succeeded/errors0. Reports contain final build timestamps.
- Actual WebGL browser: six-owl/three-wave win, each map selected,4 distinct decoded
  BGM buffers with actual looping voices,11 distinct non-silent SFX buffers in
  running AudioContexts (includes health loss). Reached living1HP, paused warning
  pixels stayed static, Effects off suppressed audio even after unpause, death and
  replay cleared warning. Screenshots and webgl-audio-observed.json retain evidence.
- Main browser run passed those checks but its last REST assertion incorrectly
  read clientOutcome from run detail (that DTO omits it). Corrected main runner to
  read practice/history. Independently finalized captured browser evidence with
  `node scripts/verify-defense-audio-observed.mjs`: PASS4 loops,11 distinct SFX,
  persisted WON with9 correct answers, zero official history. This command does
  not pretend to replay browser interactions. See webgl-proof.json for scope.
- Windows final player boot visually verified (windows-boot.png/windows-smoke.json).
  Native combat/audio listening has not been verified and remains manual.

First browser run completed a six-role, three-wave win. Inspection found the new
Effects toggle was clipped by Battlefield's existing RectMask2D. Moved presentation
prefab beside the field (same field geometry); authoring now rejects a clipped HUD
toggle. Both players rebuilt before final verification. Test setup also needed
the existing cached-browser path before importing Playwright, explicit QA class
membership, and trimmed Unity console lines for exact BGM comparisons.
The loss scenario uses1x to allow time to pause at1HP; at2x on the loaded machine
the final escape arrived before the test click. Audio-loop observation samples
after Unity source initialization and requires one actual looping voice per BGM,
excluding temporary initialization voices. Earlier failed-attempt artifacts remain;
webgl-proof.json and final-player-proof.json describe the final verified scope.

Physical speaker listening and subjective volume/comfort require user review;
automated audio scheduling does not prove the sound of the physical speakers.
No public deployment, Git commit/push, real account changes or production data edits.

Both final players promoted locally with SHA256 guards and preserved previous
players (promotion.json). Local3100 index/data/wasm hashes match new Release;
health200 (served-proof.json). QA3101 stopped cooperatively, disposable DB cleaned;
actual local/Neon contents preserved. Persistent local API/PostgreSQL left running.

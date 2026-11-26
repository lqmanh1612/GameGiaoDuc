# Curriculum sound feedback — 2026-11-26

Scope: Unity curriculum only, shared Windows/WebGL source. Five original synthesized
mono chimes: correct, incorrect/timeout, three-correct streak, halfway and completion.
Completion is neutral feedback for a completed attempt, independent of passing.
Existing milestones control timing. Combined streak/halfway plays one halfway cue.

`Lesson Audio` is authored under LearningPathView in LearningPath.unity and connected
to Assets/_Game/Prefabs/UI/LessonAudio.prefab. Its AudioSource is2D, not looping,
not autoplaying; clips and volume0.5 are Inspector editable. Added the scene's
missing AudioListener; only this prefab contains one. Existing Effects preference
suppresses and stops sounds. Duplicate reconciliation/finish does not replay a cue;
a new session resets the gate. Fast Continue replaces the earlier cue.

No API/auth/scoring/progression/schema changes. No third-party sampled audio.
Generator: Backend/scripts/generate-lesson-audio.mjs.

Verification:

- Unity6000.3.12f1 batch authoring/import check: PASS five non-silent/unclipped clips,
  source/listener/references. Evidence authoring.txt.
- `-executeMethod LessonAudioQa.Batch`: PASS11 Play Mode routing, mute, duplicate
  suppression, new-session replay, combined milestone. Evidence runtime-qa.txt.
- `-executeMethod LessonAudioBuild.Batch`: Windows Succeeded/errors0,166160765bytes;
  WebGL Succeeded/errors0,82703427bytes. Build reports are platform-build.txt files.
- Windows native boot observed through Computer Use; latest landing screen renders
  (windows-boot.png, windows-smoke.json). Native five-cue speaker listening is not
  verified. Play Mode routing does not replace physical listening.
- `node scripts/verify-lesson-audio.mjs`: PASS WebGL correct/incorrect, streak,
  halfway, completion and mute. Five distinct cues identified using first-note
  pitch, decoded duration, non-silent data and running AudioContext. All three
  official modes completed with100%/3stars and sequential unlock. No browser
  runtime exceptions. Evidence webgl-audio-proof.json and curriculum-proof.json.
  Command output: `WEBGL_FIVE_AUDIO_CUES_AND_MUTE_PASS` and
  `UNIFIED_CURRICULUM_THREE_MODES_PASS`.

Build history: first helper attempt failed because scene was not opened. Fixed
helper explicitly opens LearningPath, then both builds succeeded. A redundant
WebGL-only launch exited on project lock while the successful original build was
still running; no competing Editor was left running. Initial browser assertion
compared exact WAV durations with decoded compressed buffers, which include padding.
Corrected test identifies cues by first-note pitch and duration tolerance; it also
requires non-silent buffer data and a running AudioContext. No autoplay bypass.

Acceptance limit: speaker volume, subjective comfort and physical audio output
still require listening on the user's device. This scoped addition does not imply
a new full-product regression/Internet acceptance. No commit, push or public deploy.

Delivery uses scripts/promote-lesson-audio.ps1, guarded by scoped proof and SHA256
hashes of both staged builds. The script checks the authorized D-drive junction,
copies and verifies candidates, archives prior ReleaseWindows/ReleaseWebGL and
rolls back if promotion fails. See promotion.json for concrete archive locations.
Promotion completed for both platforms, old players preserved. Local3100 returned
health200; index/data/wasm SHA256 match new Release (served-proof.json). Disposable
QA3101 server stopped cooperatively and its database cleaned; real database content
was not modified. Local API and persistent PostgreSQL remain running.

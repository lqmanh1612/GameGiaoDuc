# Curriculum audio feedback

User authorized2026-11-26. Presentation only, shared Unity Windows/WebGL source.
No API, auth, scoring, progression or database changes.

Original short mono chimes: correct0.31s, incorrect/timeout0.35s, three-correct
streak0.50s, halfway0.49s, completion0.71s. Gentle failure tone, no voice/music.
Authored Lesson Audio prefab/source/listener in LearningPath; clips and volume
editable in Inspector. Only confirmed official feedback plays answer audio;
practice and staff CMS are unchanged. Matching partial/incorrect boards use the
incorrect cue, fully correct boards use the correct cue.

Existing lesson milestone rules determine when streak/halfway appears. A combined
milestone plays one halfway chime. Final result plays completion once, including
an unsuccessful completed attempt; sound does not imply a pass or extra points.
Duplicate answer/finish reconciliation never replays audio; a new session resets
the cue gate. Fast Continue replaces the previous cue instead of stacking it.
Existing "Hiệu ứng: tắt" preference suppresses sounds and stops the current cue.

Verify non-silent/clipped imports, serialized scene/source/listener, Play Mode
mute/idempotency/session reset, release builds and actual browser WebAudio after
user interaction. Browser autoplay policy is respected; no autoplay bypass.

# Cú đồng hành trong bài học — 24/11/2026

User requested question/answer/result UI inspired by the supplied learning-app
reference, using this game's own owl and three moods with animation. Implement
Classic/True-False question speech cards, graphical correct/incorrect feedback,
Matching companion/feedback and a celebratory result with score/accuracy/stars.
All real answers, scoring, feedback, stars and unlocks remain server-owned.

- Question: curious open-eyed owl beside the question; visible lesson progress,
  server timer, readable scrollable Vietnamese content and2–4 answer cards.
- Correct: existing joyful owl, brief non-blocking hop/star motion and actual
  awarded points/speed/combo cards after the server response.
- Incorrect/timeout: thoughtful encouraging pose, actual correction/explanation;
  no shaming, no fake points, no life/XP/streak systems added.
- Results: large owl, server-based stars and three visual stat cards; next/replay
  plus a distinct return-to-path action. No invented completion duration metric.
- Author static UI into prefabs and existing scene roots, retain GUIDs/bindings,
  back up affected assets before authoring. Runtime binds data/state only.
- Reduced-motion setting disables movement/particles while preserving visible
  state. Long text scrolls; target desktop720/1000px viewport variants.

New sprites OwlQuestion/OwlEncourage come from built-in imagegen using the
existing StudentPathCompanion identity; prompts in the adjacent references JSON.
The existing happy companion is reused, no game-reference artwork is copied.
Verify authored scene and prefab roots, correct/wrong/timeout/partial Matching,
button callbacks, actual animation/reduced motion and both rebuilt player targets.
Keep previous accepted players intact until replacement UI has real player proof.

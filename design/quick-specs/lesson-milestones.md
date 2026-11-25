# Lesson encouragement interludes

Approved preview: design/references/encouragement-milestones-preview-v1.png.
User approved implementation with “Bạn đang làm rất tốt!” (replace “Mình”).

Scope: official Unity Learning Path Classic Quiz, True/False and Matching,
Windows and WebGL. Presentation only; no API, schema, scoring, stars or unlocking
changes. Existing arcade practice experiences are outside this change.

- After confirmed answer feedback, its Continue button opens a brief full-screen
  encouragement when three consecutive correct, non-timeout items are reached,
  or when completed item count reaches ceil(total/2). Each milestone once/run.
- Matching counts completed boards; partial/timeout boards break the streak.
- Co-occurring milestones share one screen. The final item goes straight to
  existing results. One-item lessons have no interlude.
- Continue opens the next API item. Never prefetch it before dismissal: server
  deadline and local timer begin through the existing current-item flow.
- Duplicate/reconciled answer confirmations cannot count twice. A new session
  resets milestones; retrying the same start request does not.
- The authored prefab and inactive scene root expose text, button, progress,
  badge, dots and owl in Hierarchy/Inspector before Play. No layout overwritten
  at runtime. Use existing owl animation and reduced-motion preference.
- No XP, coins or extra rewards. A network retry after dismissal cannot repeat
  the interlude or submit an answer a second time.

Verification: deterministic streak/halfway/duplicates/reset/final-item cases;
authored bindings and callback checks; exact production Windows/WebGL with real
API answers, both milestones, collision, dwell without starting next deadline,
double-click guard, reduced motion, completion and persisted results.

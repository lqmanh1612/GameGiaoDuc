# Remove repeated classroom selection — 2026-11-25

User observed Unity class -> topic/set tile -> web set list -> game choice.
The Unity topic link already identifies the dedicated My Set's topic. Web now
resolves that topic against the authorized API catalogue: when exactly one set
matches, opens its game choice and replaces the URL with the concrete set ID.
An explicit set ID also opens its game choice as before. Multiple sets still
require a choice; empty or inaccessible topics never auto-select unrelated sets.
The full class catalogue remains reachable, without looping back through the
single-topic shortcut. Removed standalone back controls duplicated by breadcrumbs,
and duplicate 'Bộ câu hỏi -> Chọn bộ' breadcrumb wording.

Only web navigation changed; no auth, data, question policy or Unity binary edit.
Existing Windows/WebGL/Editor links benefit when their web page loads new JS.
Separate native/browser authentication remains under ADR0002.

Observed: node syntax check; disposable QA browser via
`node --import tsx scripts/verify-pilot-acceptance.mjs --entry-only` exit0.
Verified actual /topics practiceUrl, single-set skip, correct set after reload,
return without loop, multi-set topic selection, empty-topic behavior and 390px
layout without overflow. result.json/checks.json plus desktop/mobile screenshots.
Read direct-to-games.png visually. QA helper dropped its temporary DB and stopped.
Live3100 practice.js SHA256 matched current source; static update needs no API
restart or Unity rebuild. No real-user content was edited. Self-review only;
native pointer navigation was inspected from code, not replayed in this task.

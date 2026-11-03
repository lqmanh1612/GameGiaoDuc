# Story 002 — Learning Path + Classic 10 câu

Status: Done — scoped technical acceptance 2026-10-30, backed by slice-acceptance/report.md; not full MVP or independent/human sign-off. Estimate L.
ADRs: 0001,0002,0003,0004 (retained history),0005 (new content).
GDD v2 §3–6,8–10; LP-02(Classic),03,04,05,06,07,08,10,13,17,18,19.

## Acceptance criteria
1. Migration bảo toàn lịch sử; path Published Topic→Unit→Level từ API, mode và
   revision do server quyết định; chưa có support mode thì báo rõ.
2. uGUI/TMP Learning Path scroll ziczac, completed/current/locked/disabled,
   panel LevelDetail, loading/empty/error, giữ vị trí khi từ Result quay lại.
3. Classic 10 câu không lặp lấy DB; timer/score/combo, chỉ một submit, đáp án đúng
   và giải thích chỉ sau chấm; timeout/retry/finalize xác minh server.
4. Result pass/fail, stars/best, replay/history; 6/10 qua, 5/10 không qua, replay
   thấp không thu hồi; unlock xuyên Unit và progress chỉ đổi sau finish.

## Implementation scope
Backend/prisma/schema.prisma + new migration/seed; Backend/src path/session DTO;
Backend/tests; Assets/_Game/Scripts/LearningPath/, Editor builder, prefabs/theme,
new LearningPath.unity; docs/architecture/openapi-learning-path.yaml, ERD/ADR;
AGENTS.md, checkpoint và QA evidence. Preserve old scene/build evidence.

## Verification
Real PostgreSQL tests; migration baseline comparison; TS compile. Unity compile,
Windows build/runtime screenshot ở 1366x768; long path/Unicode checks. WebGL status
reported separately. Standard/lean: director gates skipped, sequential self-review.
Full CMS creation proof LP-01 and TF/Matching are outside this story.

## Evidence 2026-10-29
- FINAL: latest Windows layout and real session smoke pass; WebGL build and real
  10-question gameplay/cookie expiry/relogin/logout pass. Both results verified
  in PostgreSQL and share account/history. See final section of QA report.
- Earlier pending notes below describe previous attempts. Remaining full manual
  error-injection/accessibility/content review is explicitly listed in the report.
- Backend TS and 4 test groups pass; immutable active snapshots and unsupported
  mode refusal added to real PostgreSQL integration checks.
- Windows cookie login/authenticated/expiry/relogin/logout pass, real result
  and 10 submissions verified in DB. See learning-path-v2/report.md.
- Windows visible screenshots inspected; latest layout polish needs rebuild.
- WebGL pending: module installed but old Editor postprocessing rejected target;
  misleading Succeeded/errors=2 report is not accepted as success.
- LP-17 long-path and LP-18 long-question layout fixture added to development
  player; runtime screenshots pending. This is not a claim of final UI acceptance.

# Unified student flow with current UI

User authorized 2026-11-26. Story020 / ADR0021. Standard, Guided.

1. Unity entry/login/register/recovery uses the current white/teal tri thức owl
   design. Teacher/Admin buttons alone may open the web CMS.
2. Keep the latest official Learning Path, three quiz modes, owl feedback/results
   and milestone prefabs. All new classes, sets, history and settings use matching
   current web typography, rounded cards, clear states and native navigation.
3. Class → direct authorized set list → illustrated Classic/Defense/Brawl chooser.
   Classic retains MCQ/TF/Matching choices. Reuse existing covers, latest arcade
   prefabs and current server-derived compatibility rules.
4. Submit practice to existing REST API; pending submission retries the identical
   answer and reconciles stored feedback. No timer/speed/star rules added to practice.
5. Results show accuracy/count/progress, wrong review, replay, back to the set;
   history can resume active quizzes and inspect completed/expired attempts read-only.
6. Own profile/password/verified email and registration use existing contracts.
   Sensitive fields clear on exit; email link token stays in RAM, never logs/prefs.
7. All screens/prefab templates exist in Hierarchy before Play. Repeated authoring
   preserves existing authored scenes unless an explicit layout update is requested.
8. Build one student entry scene with current arcade roots for Windows/WebGL.
   Test release binaries with real API against an isolated QA database, including
   all modes and cookie/session recovery. Keep previous production players intact
   until staged acceptance. CMS remains web; no schema/migration or auth change.

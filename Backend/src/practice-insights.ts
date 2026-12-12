// Read-only summaries of already authorized, bounded report rows; no scoring.
export function practiceInsights(runs: any[]) {
  const sets = new Map<string, any>(),
    questions = new Map<string, any>(),
    learners = new Set<string>();
  for (const run of runs) {
    if (run.items.some((i: any) => i.answer)) learners.add(run.studentUserId);
    let set = sets.get(run.quizSetId);
    if (!set) {
      set = {
        id: run.quizSetId,
        title: run.title,
        runs: 0,
        completed: 0,
        correctUnits: 0,
        totalUnits: 0,
        learners: new Set<string>(),
      };
      sets.set(run.quizSetId, set);
    }
    set.runs++;
    if (run.status === 'ANSWERED') set.completed++;
    for (const item of run.items) {
      if (!item.answer) continue;
      set.learners.add(run.studentUserId);
      if (run.status !== 'ANSWERED') continue;
      set.correctUnits += item.answer.correctUnits;
      set.totalUnits += item.answer.totalUnits;
      let q = questions.get(item.questionRevisionId);
      if (!q) {
        q = {
          revisionId: item.questionRevisionId,
          text: (item.presentation as any).text,
          attempts: 0,
          correctUnits: 0,
          totalUnits: 0,
        };
        questions.set(item.questionRevisionId, q);
      }
      q.attempts++;
      q.correctUnits += item.answer.correctUnits;
      q.totalUnits += item.answer.totalUnits;
    }
  }
  const accuracy = (r: any) => (r.totalUnits ? (100 * r.correctUnits) / r.totalUnits : null);
  return {
    learnerIds: [...learners],
    bySet: [...sets.values()].map((s) => ({
      ...s,
      learners: s.learners.size,
      accuracy: accuracy(s),
    })),
    difficultyMinimumAttempts: 5,
    difficultQuestions: [...questions.values()]
      .filter((q) => q.attempts >= 5 && q.correctUnits < q.totalUnits)
      .map((q) => ({ ...q, accuracy: accuracy(q) }))
      .sort(
        (a, b) =>
          a.accuracy! - b.accuracy! ||
          b.attempts - a.attempts ||
          a.revisionId.localeCompare(b.revisionId),
      )
      .slice(0, 10),
  };
}

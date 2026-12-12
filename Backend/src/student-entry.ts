// Compatibility navigation only: no session or credentials are transferred.
export function studentEntry(query: Record<string, unknown>): string {
  const target = new URLSearchParams({ student: 'classes' });
  for (const key of ['classroomId', 'quizSetId', 'run']) {
    const value = query[key];
    if (typeof value === 'string' && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value))
      target.set(key, value);
  }
  return '/game/?' + target.toString();
}

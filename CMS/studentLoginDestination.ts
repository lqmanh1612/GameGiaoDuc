// Legacy links now enter the same Unity application as the Windows player.
export function studentGameDestination(search: string, screen = 'classes'): string {
  const source = new URLSearchParams(search),
    target = new URLSearchParams({ student: screen });
  for (const name of ['classroomId', 'quizSetId', 'run']) {
    const value = source.get(name);
    if (value && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value)) target.set(name, value);
  }
  return '/game/?' + target.toString();
}
export function studentLoginDestination(search: string): string {
  const next = new URLSearchParams(search).get('next');
  if (next?.startsWith('/practice/') && !/[\\\u0000-\u001f\u007f]/.test(next)) {
    try {
      const target = new URL(next, 'https://student-return.invalid');
      if (target.origin === 'https://student-return.invalid' && target.pathname === '/practice/')
        return studentGameDestination(target.search);
    } catch {
      /* Invalid destinations use the normal student landing. */
    }
  }
  return '/game/';
}

export function legacyStudentDestination(search: string, hash: string): string | null {
  const route: Record<string, string> = {
    '#home': 'entry',
    '#login/student': 'login',
    '#register/student': 'register',
    '#student': 'classes',
    '#student/settings': 'settings',
    '#student/history': 'history',
  };
  if (route[hash]) return studentGameDestination(search, route[hash]);
  const query = new URLSearchParams(search);
  if (!hash && query.get('register') === 'student')
    return studentGameDestination(search, 'register');
  if (!hash && query.get('portal') === 'student') return studentGameDestination(search, 'login');
  return null;
}

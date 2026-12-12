export type LoginPortal = 'STUDENT' | 'TEACHER' | 'ADMIN';
const portals: Record<string, LoginPortal> = {
  student: 'STUDENT',
  teacher: 'TEACHER',
  admin: 'ADMIN',
};

// A workspace without an explicit portal can resume its current account.
export function requestedLoginPortal(search: string, hash: string): LoginPortal | null {
  const [page, role] = hash.replace(/^#/, '').split('/');
  if (page === 'student') return 'STUDENT';
  if (page === 'login' && Object.hasOwn(portals, role)) return portals[role];
  if (page === 'home' || page === 'forgot' || page === 'verify-email' || page === 'reset-password')
    return null;
  const queryRole = new URLSearchParams(search).get('portal') ?? '';
  return Object.hasOwn(portals, queryRole) ? portals[queryRole] : null;
}
export const portalMismatchMessage =
  'Tài khoản không thuộc khu vực đăng nhập đã chọn. Vui lòng dùng đúng tài khoản học sinh, giáo viên hoặc Admin.';

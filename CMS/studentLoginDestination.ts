// Only the practice portal supplies return URLs; never redirect to arbitrary input.
export function studentLoginDestination(search: string): string {
 const next = new URLSearchParams(search).get('next');
 if (next?.startsWith('/practice/') && !/[\\\u0000-\u001f\u007f]/.test(next)) {
  try {
   const target = new URL(next, 'https://student-return.invalid');
   if (target.origin === 'https://student-return.invalid' && target.pathname === '/practice/')
    return target.pathname + target.search;
  } catch { /* Invalid destinations use the normal student landing. */ }
 }
 return '/game/';
}

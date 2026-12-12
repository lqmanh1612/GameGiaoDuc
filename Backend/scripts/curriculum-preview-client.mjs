import fs from 'node:fs';
import assert from 'node:assert/strict';

export const origin = 'http://localhost:3100';
export const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
export async function client(username, password) {
  let cookie = '',
    csrf = '';
  async function api(route, body) {
    const response = await fetch(origin + '/api/v1' + route, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const cookies = response.headers.getSetCookie();
    if (cookies.length) cookie = cookies.at(-1).split(';')[0];
    const data = await response.json();
    assert.equal(response.status, 200, route + ' ' + data.error?.code);
    if (data.csrfToken) csrf = data.csrfToken;
    return data;
  }
  await api('/auth/csrf');
  await api('/auth/login', { username, password });
  return api;
}

if (process.argv.includes('--inspect')) {
  const api = await client(local.ADMIN_USERNAME, local.ADMIN_PASSWORD);
  try {
    const data = await api('/cms/content');
    console.log(
      JSON.stringify(
        {
          topics: data.topics.map((t) => ({
            id: t.id,
            title: t.title,
            distribution: t.distribution,
            status: t.status,
            order: t.sortOrder,
            units: t.units.map((u) => ({ title: u.title, levels: u.levels.length })),
          })),
          sets: data.quizSets.length,
          questions: data.questions.length,
        },
        null,
        2,
      ),
    );
  } finally {
    await api('/auth/logout', {});
  }
}

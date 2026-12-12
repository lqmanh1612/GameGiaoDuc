import test from 'node:test';
import assert from 'node:assert/strict';
import { studentEntry } from '../src/student-entry.js';
import {
  studentLoginDestination,
  studentGameDestination,
  legacyStudentDestination,
} from '../../CMS/studentLoginDestination.js';

test('legacy practice URLs retain only valid IDs in the unified Unity application', () => {
  const id = '12345678-1234-1234-1234-123456789abc';
  assert.equal(
    studentEntry({ classroomId: id, quizSetId: 'bad', run: [id], next: 'https://evil.invalid' }),
    '/game/?student=classes&classroomId=' + id,
  );
  assert.equal(
    studentLoginDestination(
      '?next=' + encodeURIComponent('/practice/?classroomId=' + id + '&quizSetId=' + id),
    ),
    studentGameDestination('?classroomId=' + id + '&quizSetId=' + id),
  );
  for (const next of [
    'https://evil.invalid',
    '//evil.invalid',
    '/practice/../cms/',
    '/practice/\\evil.invalid',
  ])
    assert.equal(studentLoginDestination('?next=' + encodeURIComponent(next)), '/game/');
});
test('student entry/settings/history move to Unity while Teacher/Admin portals stay web', () => {
  assert.equal(legacyStudentDestination('', '#home'), '/game/?student=entry');
  for (const mode of ['login', 'register'])
    assert.equal(legacyStudentDestination('', '#' + mode + '/student'), '/game/?student=' + mode);
  for (const mode of ['settings', 'history'])
    assert.equal(legacyStudentDestination('', '#student/' + mode), '/game/?student=' + mode);
  for (const role of ['teacher', 'admin'])
    assert.equal(legacyStudentDestination('?portal=' + role, '#login/' + role), null);
  assert.equal(legacyStudentDestination('', '#forgot'), null); // shared staff email recovery
});

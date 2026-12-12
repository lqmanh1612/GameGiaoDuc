import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import { ReportsPanel } from './ReportsPanel';
import { AdminPanel } from './AdminPanel';
import { WorkspaceGuide } from './RoleAccess';
import { EntryAccess } from './EntryAccess';
import { AccountRecovery, takeEmailLink } from './AccountRecovery';
import { TeacherWorkspace } from './TeacherWorkspace';
import { ClassroomsPanel } from './ClassroomsPanel';
import { VisualLessonPreview } from './VisualLessonPreview';
import { PathMetadata, PathMoveButtons } from './PathDraftControls';
import { MySetsPanel } from './MySetsPanel';
import { confirmQuizSetRemoval, quizSetRemovedNotice } from './quizSetRemoval';
import { CurriculumWorkspace } from './CurriculumWorkspace';
import {
  studentLoginDestination,
  legacyStudentDestination,
  studentGameDestination,
} from './studentLoginDestination';
import { requestedLoginPortal, portalMismatchMessage } from './loginPortal';
type Content = { topics: any[]; questions: any[]; quizSets: any[] };
const tfOptions = [
  { id: 'true', text: 'Đúng' },
  { id: 'false', text: 'Sai' },
];
const blankQuestion = {
  type: 'MULTIPLE_CHOICE',
  id: '',
  version: 1,
  text: '',
  explanation: '',
  options: [
    { id: 'a', text: '' },
    { id: 'b', text: '' },
    { id: 'c', text: '' },
    { id: 'd', text: '' },
  ],
  correctOptionId: 'a',
};
const messages: Record<string, string> = {
  CMS_FORBIDDEN: 'Tài khoản này không có quyền Teacher CMS.',
  CONTENT_FORBIDDEN: 'Bạn không có quyền với nội dung này.',
  LOGIN_REQUIRED: 'Phiên đã hết hạn. Vui lòng đăng nhập lại.',
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu chưa đúng.',
  DRAFT_VERSION_CONFLICT: 'Bản nháp đã thay đổi ở nơi khác. Tải lại trước khi lưu.',
  ORDER_OR_REVISION_CONFLICT: 'Thứ tự bài/chương đã được sử dụng. Hãy chọn số khác.',
  CONTENT_INVALID: 'Chưa thể xuất bản.',
  PUBLISHED_REORDER_NOT_SUPPORTED: 'Bản CMS này chưa cho chuyển vị trí bài đã xuất bản.',
  CSRF_INVALID: 'Phiên bảo mật đã thay đổi. Vui lòng đăng nhập lại.',
};
function resizeBoard(q: any, n: number) {
  const left = Array.from(
      { length: n },
      (_, i) => q.left?.[i] || { id: crypto.randomUUID(), text: '' },
    ),
    right = Array.from(
      { length: n },
      (_, i) => q.right?.[i] || { id: crypto.randomUUID(), text: '' },
    );
  return { ...q, left, right, pairs: left.map((l, i) => ({ leftId: l.id, rightId: right[i].id })) };
}
Object.assign(messages, {
  CURRENT_PASSWORD_INVALID: 'Mật khẩu hiện tại chưa đúng.',
  PASSWORD_CHANGE_RATE_LIMIT: 'Bạn đã thử quá nhiều lần. Vui lòng chờ rồi thử lại.',
  ACCOUNT_CHANGED: 'Tài khoản vừa thay đổi. Hãy đăng nhập lại.',
  TEACHER_REQUIRED: 'Tác vụ này chỉ dành cho giáo viên.',
  ADMIN_REQUIRED: 'Tác vụ này cần quyền quản trị viên.',
  REPORTS_FORBIDDEN: 'Tài khoản không có quyền xem báo cáo này.',
  ADMIN_SELF_CHANGE_DENIED:
    'Không thể tự khóa hoặc tự đổi quyền. Nhờ quản trị viên khác thực hiện.',
  LAST_ADMIN_REQUIRED: 'Hệ thống cần ít nhất một quản trị viên đang hoạt động.',
  USER_CHANGED: 'Tài khoản đã thay đổi ở nơi khác. Tải lại trước khi lưu.',
  REGISTRATION_RATE_LIMIT: 'Bạn đã thử đăng ký quá nhiều lần. Hãy chờ rồi thử lại.',
  CLASS_TOPIC_UNAVAILABLE: 'Lớp phải đang mở và chủ đề đã xuất bản.',
  CLASSROOM_CLOSED: 'Lớp đã đóng.',
  USERNAME_EXISTS: 'Tên đăng nhập đã được sử dụng.',
  CONTENT_CHANGED: 'Nội dung đã đổi trạng thái. Tải lại trước khi ẩn.',
  DRAFT_POSITION_MISMATCH: 'Hãy lưu lại vị trí gốc trong bản nháp trước khi đổi thứ tự.',
  OPEN_DRAFT_FIRST: 'Mở bản nháp trước khi chỉnh sửa.',
  INVALID_REQUEST: 'Thông tin chưa hợp lệ. Kiểm tra các trường và giới hạn mật khẩu.',
});
Object.assign(messages, {
  EMAIL_RATE_LIMIT:
    'Bạn đã yêu cầu quá nhiều lần hoặc chưa hết thời gian chờ. Hãy đợi ít nhất một phút rồi thử lại; tối đa 3 lần mỗi 15 phút.',
  EMAIL_LINK_INVALID: 'Liên kết không hợp lệ, đã dùng hoặc hết hạn. Hãy yêu cầu liên kết mới.',
  EMAIL_UNAVAILABLE:
    'Chưa gửi được email. Cấu hình dịch vụ gửi thư chưa sẵn sàng hoặc đang lỗi. Tài khoản và kết quả học vẫn được giữ.',
  ACCOUNT_FORBIDDEN: 'Tác vụ này chỉ dành cho hồ sơ học sinh hoặc giáo viên.',
});
messages.LOGIN_PORTAL_MISMATCH = portalMismatchMessage;
function App() {
  const csrfPending = useRef<Promise<void> | null>(null);
  const pendingActions = useRef(0);
  const [emailLink, setEmailLink] = useState(takeEmailLink),
    [accessRoute, setAccessRoute] = useState(location.hash);
  useEffect(() => {
    const sync = () => {
      setEmailLink(takeEmailLink());
      setAccessRoute(location.hash);
      setError('');
      setNotice('');
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const qSaved = useRef(''),
    levelSaved = useRef('');
  const csrf = useRef('');
  const [user, setUser] = useState<any>(null),
    [data, setData] = useState<Content>({ topics: [], questions: [], quizSets: [] }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [username, setUsername] = useState(''),
    [tab, setTab] = useState('questions');
  const [q, setQ] = useState<any>(blankQuestion),
    [topicTitle, setTopicTitle] = useState(''),
    [topicOrder, setTopicOrder] = useState(1),
    [unitTitle, setUnitTitle] = useState(''),
    [unitOrder, setUnitOrder] = useState(1),
    [topicId, setTopicId] = useState('');
  const [publishedInlineId, setPublishedInlineId] = useState('');
  const [inlineSet, setInlineSet] = useState<{
    id: string;
    title: string;
    draftHash: string;
    questionIds: string[];
  } | null>(null);
  const [setTitle, setSetTitle] = useState(''),
    [selectedQuestions, setSelectedQuestions] = useState<string[]>([]),
    [quizSetId, setQuizSetId] = useState('');
  const [level, setLevel] = useState<any>({
      gameMode: 'CLASSIC_QUIZ',
      id: '',
      version: 1,
      title: '',
      description: '',
      unitId: '',
      sortOrder: 1,
      quizSetRevisionId: '',
    }),
    [preview, setPreview] = useState<any>(null);
  function resetEditors() {
    setInlineSet(null);
    setQ({ ...blankQuestion, options: blankQuestion.options.map((o) => ({ ...o })) });
    setLevel({
      gameMode: 'CLASSIC_QUIZ',
      id: '',
      version: 1,
      title: '',
      description: '',
      unitId: '',
      sortOrder: 1,
      quizSetRevisionId: '',
    });
    setPreview(null);
    setSelectedQuestions([]);
    setQuizSetId('');
    setTopicId('');
    setSetTitle('');
    setTopicTitle('');
    setUnitTitle('');
    qSaved.current = '';
    levelSaved.current = '';
  }
  async function api(route: string, body?: unknown) {
    if (body !== undefined && !csrf.current) {
      if (!csrfPending.current)
        csrfPending.current = api('/auth/csrf')
          .then((r) => {
            csrf.current = r.csrfToken;
          })
          .finally(() => {
            csrfPending.current = null;
          });
      await csrfPending.current;
    }
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch('/api/v1' + route, {
        method: body === undefined ? 'GET' : 'POST',
        credentials: 'same-origin',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf.current },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 401) {
          setUser(null);
          setData({ topics: [], questions: [], quizSets: [] });
          resetEditors();
        }
        throw new Error(
          [
            messages[result.error?.code] || 'Thao tác chưa thành công. Hãy tải lại hoặc thử lại.',
            ...(result.error?.details || []),
          ].join('\n'),
        );
      }
      return result;
    } catch (error) {
      if (controller.signal.aborted || error instanceof TypeError)
        throw new Error(
          body === undefined
            ? 'Không thể tải dữ liệu. Kiểm tra kết nối rồi thử lại.'
            : 'Chưa nhận được xác nhận từ máy chủ. Hãy tải lại dữ liệu hoặc đăng nhập lại để kiểm tra trước khi thao tác tiếp.',
        );
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async function load() {
    const d = await api('/cms/content');
    setData(d);
    return d as Content;
  }
  async function run(action: () => Promise<void>) {
    pendingActions.current++;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(--pendingActions.current > 0);
    }
  }
  useEffect(() => {
    void run(async () => {
      csrf.current = (await api('/auth/csrf')).csrfToken;
      try {
        const r = await api('/auth/me');
        resetEditors();
        setUser(r.user);
      } catch {
        /* unauthenticated: show login */
      }
    });
  }, []);
  useEffect(() => {
    setTab(user?.role === 'ADMIN' ? 'curriculum' : 'mysets');
  }, [user?.id]);
  const qDirty = JSON.stringify(q) !== qSaved.current,
    levelDirty = JSON.stringify(level) !== levelSaved.current;
  const selectedTopic = data.topics.find((t) => t.id === topicId);
  const units = data.topics.flatMap((t) => t.units);
  const allLevels = units.flatMap((u) => u.levels);
  const selectedUnit = units.find((u) => u.id === level.unitId);
  async function editQuestion(item: any) {
    setInlineSet(null);
    const d = await api('/cms/questions/' + item.id + '/open-draft', {});
    const value = {
      id: item.id,
      version: d.version,
      type: item.type,
      ...d.content,
      ...(item.type === 'MATCHING'
        ? {
            right: d.content.left.map((l: any) =>
              d.content.right.find(
                (r: any) => r.id === d.answerKey.pairs.find((p: any) => p.leftId === l.id)?.rightId,
              ),
            ),
            pairs: d.answerKey.pairs,
          }
        : { correctOptionId: d.answerKey.optionId }),
    };
    qSaved.current = JSON.stringify(value);
    setQ(value);
  }
  async function saveQuestion() {
    const { id, version } = q;
    const body =
      q.type === 'MATCHING'
        ? {
            type: q.type,
            text: q.text,
            explanation: q.explanation,
            left: q.left,
            right: q.right,
            pairs: q.pairs,
          }
        : {
            type: q.type,
            text: q.text,
            explanation: q.explanation,
            options: q.options,
            correctOptionId: q.correctOptionId,
          };
    const d = id
      ? await api('/cms/questions/' + id + '/draft', { ...body, version })
      : await api('/cms/questions', body);
    const actual = id ? d : d.draft;
    const value = { ...q, id: id || d.id, version: actual.version };
    qSaved.current = JSON.stringify(value);
    setQ(value);
    await load();
    setNotice('Đã lưu bản nháp. Nội dung chưa thay đổi với người học.');
  }
  async function publishQuestion() {
    const groups = q.type === 'MATCHING' ? [q.left, q.right] : [q.options];
    for (const cards of groups) {
      if (cards.some((o: any) => !o.text.trim()))
        throw new Error(
          q.type === 'MATCHING' ? 'Thẻ không được để trống.' : 'Đáp án không được để trống.',
        );
      if (
        new Set(cards.map((o: any) => o.text.normalize('NFC').trim().toLocaleLowerCase('vi')))
          .size !== cards.length
      )
        throw new Error('Nội dung đáp án/thẻ trong một cột phải khác nhau.');
    }
    await api('/cms/questions/' + q.id + '/publish', { version: q.version });
    const d = await load();
    const row = d.questions.find((x) => x.id === q.id);
    const value = { ...q, version: row.draft.version };
    qSaved.current = JSON.stringify(value);
    setQ(value);
    if (inlineSet) setPublishedInlineId(q.id);
    setNotice('Đã xuất bản phiên bản câu hỏi mới.');
  }
  async function editLevel(item: any) {
    const d = await api('/cms/levels/' + item.id + '/open-draft', {});
    const value = {
      id: item.id,
      version: d.version,
      gameMode: d.gameMode,
      title: d.title,
      description: d.description,
      unitId: d.unitId,
      sortOrder: d.sortOrder,
      quizSetRevisionId: d.quizSetRevisionId || '',
    };
    levelSaved.current = JSON.stringify(value);
    setLevel(value);
    setPreview(null);
  }
  async function saveLevel() {
    const { id, version, ...fields } = level;
    const body = { ...fields, quizSetRevisionId: fields.quizSetRevisionId || null };
    const r = id
      ? await api('/cms/levels/' + id + '/draft', { ...body, version })
      : await api('/cms/levels', body);
    const value = { ...level, id: id || r.id, version: (id ? r : r.draft).version };
    levelSaved.current = JSON.stringify(value);
    setLevel(value);
    setPreview(null);
    await load();
    setNotice('Đã lưu bản nháp bài học.');
  }
  async function appendInlineQuestion() {
    if (!inlineSet || !q.id || qDirty || publishedInlineId !== q.id) return;
    const questionIds = Array.from(new Set([...inlineSet.questionIds, q.id]));
    await api('/cms/quiz-sets/' + inlineSet.id + '/items', {
      questionIds,
      expectedHash: inlineSet.draftHash,
    });
    setInlineSet(null);
    setQuizSetId('');
    setSelectedQuestions([]);
    await load();
    setTab('sets');
    setNotice('Đã thêm câu hỏi vào Quiz Set nháp. Bản đang phát hành chưa thay đổi.');
  }

  const legacyStudent = legacyStudentDestination(location.search, accessRoute);
  useEffect(() => {
    if (legacyStudent && !emailLink) location.replace(legacyStudent);
  }, [legacyStudent, emailLink]);
  const portal = requestedLoginPortal(location.search, accessRoute);
  const portalMismatch = !!user && !!portal && portal !== user.role;
  useEffect(() => {
    if (!user || portalMismatch || !['TEACHER', 'ADMIN'].includes(user.role)) return;
    let current = true;
    void run(async () => {
      const content = await api('/cms/content');
      if (current) setData(content);
    });
    return () => {
      current = false;
    };
  }, [user?.id, portalMismatch]);
  useEffect(() => {
    if (user?.role === 'STUDENT' && !portalMismatch && !emailLink && accessRoute !== '#forgot') {
      location.replace(
        accessRoute === '#student/settings'
          ? studentGameDestination('', 'settings')
          : accessRoute === '#student/history'
            ? studentGameDestination('', 'history')
            : studentLoginDestination(location.search),
      );
    }
  }, [user?.id, accessRoute, emailLink, portalMismatch]);
  if (emailLink || accessRoute === '#forgot')
    return (
      <AccountRecovery
        key={emailLink?.token || accessRoute}
        api={api}
        link={emailLink}
        completed={() => {
          setUser(null);
          csrf.current = '';
          resetEditors();
        }}
      />
    );
  if (legacyStudent || (user?.role === 'STUDENT' && !portalMismatch))
    return <p role="status">Đang mở ứng dụng học sinh Unity…</p>;
  if (!user || portalMismatch)
    return (
      <EntryAccess
        busy={busy}
        error={error || (portalMismatch ? portalMismatchMessage : '')}
        notice={notice}
        username={username}
        setUsername={setUsername}
        login={(password, portal) =>
          run(async () => {
            csrf.current = (await api('/auth/csrf')).csrfToken;
            const r = await api('/auth/login', { username: username.trim(), password, portal });
            csrf.current = r.csrfToken;
            resetEditors();
            setUser(r.user);
          })
        }
        register={async (body) => {
          let success = false;
          await run(async () => {
            csrf.current = (await api('/auth/csrf')).csrfToken;
            const created = await api('/auth/register', body);
            setUsername(body.username);
            setNotice(
              'Đã tạo tài khoản. Đăng nhập để bắt đầu.' +
                (created.emailVerificationSent === true
                  ? ' Hãy kiểm tra thư để xác minh email.'
                  : created.emailVerificationSent === false
                    ? ' Chưa gửi được thư xác minh; bổ sung email trong Settings sau.'
                    : ''),
            );
            success = true;
          });
          return success;
        }}
      />
    );
  if (user.role === 'TEACHER')
    return (
      <TeacherWorkspace
        updated={setUser}
        passwordChanged={() => {
          setUser(null);
          setData({ topics: [], questions: [], quizSets: [] });
          resetEditors();
          csrf.current = '';
          setNotice('Đã đổi mật khẩu và đăng xuất các thiết bị. Đăng nhập bằng mật khẩu mới.');
          history.replaceState(null, '', '/cms/#login/teacher');
        }}
        user={user}
        topics={data.topics}
        api={api}
        busy={busy}
        error={error}
        logout={() =>
          void run(async () => {
            await api('/auth/logout', {});
            setUser(null);
            setData({ topics: [], questions: [], quizSets: [] });
            resetEditors();
            csrf.current = '';
            history.replaceState(null, '', '/cms/#login/teacher');
          })
        }
      />
    );
  return (
    <main>
      <header>
        <div>
          <h1>Hành trình tri thức · CMS</h1>
          <p>Bộ câu hỏi · Lớp học · Luyện tập</p>
        </div>
        {user && (
          <div>
            {user.displayName}{' '}
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api('/auth/logout', {});
                  setUser(null);
                  setData({ topics: [], questions: [], quizSets: [] });
                  resetEditors();
                  csrf.current = '';
                })
              }
            >
              Đăng xuất
            </button>
          </div>
        )}
      </header>
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="notice">
          {notice}
        </div>
      )}
      {busy && <p role="status">Đang xử lý…</p>}
      {!['TEACHER', 'ADMIN'].includes(user.role) ? (
        <section className="card">
          <h2>Bạn đang dùng tài khoản học sinh</h2>
          <p>
            Vào game để chọn bài học, luyện tập và xem lịch sử cá nhân. Soạn bài và quản trị tài
            khoản dành cho giáo viên/Admin. Nếu cần dùng tài khoản khác, hãy đăng xuất trước.
          </p>
          <a className="action-link" href="/game/">
            Vào game học sinh
          </a>
        </section>
      ) : (
        <>
          {!['mysets', 'curriculum'].includes(tab) && (
            <WorkspaceGuide role={user.role} go={setTab} />
          )}
          <nav aria-label="Quản lý nội dung">
            {[
              ['curriculum', 'Giáo trình'],
              ['reports', 'Báo cáo'],
              ['admin', 'Quản trị'],
            ].map(([key, label]) => (
              <button
                key={key}
                disabled={busy}
                aria-pressed={tab === key}
                onClick={() => {
                  setTab(key);
                  setError('');
                  setNotice('');
                }}
              >
                {label}
              </button>
            ))}
            <details className="advanced-tools">
              <summary>Quản lý nâng cao</summary>
              <div>
                {[
                  ['mysets', 'Bộ câu hỏi giáo trình'],
                  ['questions', 'Ngân hàng câu hỏi'],
                  ['path', 'Chủ đề và bài học'],
                  ['sets', 'Quiz Set'],
                  ['classes', 'Lớp học'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    disabled={busy}
                    aria-pressed={tab === key}
                    onClick={() => setTab(key)}
                  >
                    {label}
                  </button>
                ))}
                <button
                  onClick={() =>
                    run(async () => {
                      await load();
                    })
                  }
                  disabled={busy}
                >
                  Tải lại
                </button>
              </div>
            </details>
          </nav>
          <fieldset disabled={busy}>
            {tab === 'curriculum' && (
              <CurriculumWorkspace
                api={api}
                advanced={() => {
                  setTab('path');
                  void run(async () => {
                    await load();
                  });
                }}
              />
            )}
            {tab === 'mysets' && <MySetsPanel api={api} curriculum={user.role === 'ADMIN'} />}
            {tab === 'classes' && (
              <ClassroomsPanel
                api={api}
                role={user.role}
                topics={data.topics}
                openSets={() => setTab('mysets')}
              />
            )}
            {tab === 'reports' && <ReportsPanel api={api} />}
            {tab === 'admin' && user.role === 'ADMIN' && (
              <AdminPanel api={api} actorId={user.id} content={data} refresh={load} />
            )}
            {tab === 'questions' && (
              <div className="columns">
                <section className="card">
                  <h2>Ngân hàng câu hỏi</h2>
                  <button
                    onClick={() => {
                      setInlineSet(null);
                      setQ({
                        ...blankQuestion,
                        options: blankQuestion.options.map((o) => ({ ...o })),
                      });
                    }}
                  >
                    Câu hỏi mới
                  </button>
                  {data.questions.length === 0 && <p>Chưa có câu hỏi.</p>}
                  <ul>
                    {data.questions.map((item) => (
                      <li key={item.id}>
                        <b>
                          {item.draft?.content.text ||
                            item.revisions[0]?.content.text ||
                            'Câu hỏi chưa có nội dung'}
                        </b>
                        <p>
                          {item.status} ·{' '}
                          {item.currentRevision > 0 ? 'Đã có bản xuất bản' : 'Chưa xuất bản'}
                        </p>
                        <button onClick={() => run(() => editQuestion(item))}>Chỉnh câu hỏi</button>
                      </li>
                    ))}
                  </ul>
                </section>
                <form
                  className="card"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(saveQuestion);
                  }}
                >
                  <h2>{q.id ? 'Chỉnh bản nháp câu hỏi' : 'Tạo câu hỏi'}</h2>
                  {inlineSet && (
                    <p role="status">
                      Thêm câu hỏi vào Quiz Set nháp <strong>{inlineSet.title}</strong>. Lưu, xuất
                      bản câu hỏi rồi bấm Thêm vào Quiz Set nháp.
                    </p>
                  )}
                  <label>
                    Loại câu hỏi
                    <select
                      aria-label="Loại câu hỏi"
                      disabled={!!q.id}
                      value={q.type}
                      onChange={(e) => {
                        const type = e.target.value;
                        setQ(
                          type === 'MATCHING'
                            ? resizeBoard({ ...q, type }, 3)
                            : {
                                ...blankQuestion,
                                type,
                                options:
                                  type === 'TRUE_FALSE'
                                    ? tfOptions.map((o) => ({ ...o }))
                                    : blankQuestion.options.map((o) => ({ ...o })),
                                correctOptionId: type === 'TRUE_FALSE' ? 'true' : 'a',
                              },
                        );
                      }}
                    >
                      <option value="MULTIPLE_CHOICE">Trắc nghiệm</option>
                      <option value="TRUE_FALSE">Đúng / Sai</option>
                      <option value="MATCHING">Ghép cặp</option>
                    </select>
                  </label>
                  <label>
                    Nội dung câu hỏi
                    <textarea
                      aria-label="Nội dung câu hỏi"
                      value={q.text}
                      maxLength={4000}
                      onChange={(e) => setQ({ ...q, text: e.target.value })}
                    />
                  </label>
                  {q.type === 'MATCHING' ? (
                    <>
                      <label>
                        Số cặp
                        <select
                          aria-label="Số cặp"
                          value={q.left.length}
                          onChange={(e) => setQ(resizeBoard(q, +e.target.value))}
                        >
                          {[3, 4, 5, 6].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      <p>Mỗi hàng là một cặp đúng; game tự xáo trộn hai cột.</p>
                      {q.left.map((l: any, i: number) => (
                        <div className="matching-row" key={l.id}>
                          <label>
                            Cặp {i + 1} bên trái
                            <input
                              aria-label={'Cặp ' + (i + 1) + ' bên trái'}
                              value={l.text}
                              maxLength={600}
                              onChange={(e) =>
                                setQ({
                                  ...q,
                                  left: q.left.map((c: any, j: number) =>
                                    j === i ? { ...c, text: e.target.value } : c,
                                  ),
                                })
                              }
                            />
                          </label>
                          <label>
                            Cặp {i + 1} bên phải
                            <input
                              aria-label={'Cặp ' + (i + 1) + ' bên phải'}
                              value={q.right[i].text}
                              maxLength={600}
                              onChange={(e) =>
                                setQ({
                                  ...q,
                                  right: q.right.map((c: any, j: number) =>
                                    j === i ? { ...c, text: e.target.value } : c,
                                  ),
                                })
                              }
                            />
                          </label>
                        </div>
                      ))}
                    </>
                  ) : (
                    <>
                      <label>
                        Số đáp án
                        <select
                          aria-label="Số đáp án"
                          disabled={q.type === 'TRUE_FALSE'}
                          value={q.options.length}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            const options = Array.from(
                              { length: n },
                              (_, i) =>
                                q.options[i] || { id: String.fromCharCode(97 + i), text: '' },
                            );
                            setQ({
                              ...q,
                              options,
                              correctOptionId: options.some((o) => o.id === q.correctOptionId)
                                ? q.correctOptionId
                                : options[0].id,
                            });
                          }}
                        >
                          {[2, 3, 4].map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      {q.options.map((option: any, i: number) => (
                        <label key={option.id}>
                          Đáp án {String.fromCharCode(65 + i)}
                          <input
                            readOnly={q.type === 'TRUE_FALSE'}
                            value={option.text}
                            maxLength={600}
                            onChange={(e) =>
                              setQ({
                                ...q,
                                options: q.options.map((o: any, j: number) =>
                                  j === i ? { ...o, text: e.target.value } : o,
                                ),
                              })
                            }
                          />
                        </label>
                      ))}
                      <label>
                        Đáp án đúng
                        <select
                          aria-label="Đáp án đúng"
                          value={q.correctOptionId}
                          onChange={(e) => setQ({ ...q, correctOptionId: e.target.value })}
                        >
                          {q.options.map((o: any, i: number) => (
                            <option value={o.id} key={o.id}>
                              {q.type === 'TRUE_FALSE' ? o.text : String.fromCharCode(65 + i)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  <label>
                    Giải thích
                    <textarea
                      aria-label="Giải thích"
                      value={q.explanation}
                      maxLength={4000}
                      onChange={(e) => setQ({ ...q, explanation: e.target.value })}
                    />
                  </label>
                  <div className="actions">
                    <button>Lưu nháp câu hỏi</button>
                    <button
                      type="button"
                      disabled={!q.id || qDirty}
                      onClick={() => run(publishQuestion)}
                    >
                      Xuất bản câu hỏi
                    </button>
                    {inlineSet && (
                      <>
                        <button
                          type="button"
                          disabled={!q.id || qDirty || publishedInlineId !== q.id}
                          onClick={() => run(appendInlineQuestion)}
                        >
                          Thêm vào Quiz Set nháp
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            run(async () => {
                              const d = await load();
                              const current = d.quizSets.find((item) => item.id === inlineSet.id);
                              if (!current) throw new Error('Quiz Set không còn tồn tại.');
                              setInlineSet({
                                id: current.id,
                                title: current.title,
                                draftHash: current.draftHash,
                                questionIds: current.items.map((item: any) => item.questionId),
                              });
                              setNotice(
                                'Đã tải danh sách Quiz Set mới nhất. Kiểm tra tên bộ và bấm nút thêm khi sẵn sàng.',
                              );
                            })
                          }
                        >
                          Tải lại Quiz Set
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInlineSet(null);
                            setTab('sets');
                          }}
                        >
                          Về Quiz Set
                        </button>
                      </>
                    )}
                  </div>
                  <p>
                    Luôn lưu thay đổi trước khi xuất bản. Các phiên chơi cũ giữ nội dung của phiên
                    bản trước.
                  </p>
                </form>
              </div>
            )}
            {tab === 'sets' && (
              <div className="columns">
                <form
                  className="card"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(async () => {
                      await api('/cms/quiz-sets', {
                        title: setTitle,
                        topicId,
                        questionIds: selectedQuestions,
                      });
                      await load();
                      setNotice('Đã tạo Quiz Set nháp.');
                    });
                  }}
                >
                  <h2>Tạo Quiz Set</h2>
                  <label>
                    Chủ đề
                    <select
                      aria-label="Chủ đề"
                      value={topicId}
                      onChange={(e) => setTopicId(e.target.value)}
                      required
                    >
                      <option value="">Chọn chủ đề</option>
                      {data.topics.map((t) => (
                        <option value={t.id} key={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Tên Quiz Set
                    <input
                      aria-label="Tên Quiz Set"
                      value={setTitle}
                      onChange={(e) => setSetTitle(e.target.value)}
                      required
                    />
                  </label>
                  <p>
                    Đã chọn {selectedQuestions.length} câu. Quiz Set cần ít nhất 1 câu đã xuất bản;
                    bài Classic/TF cần 10 câu, Matching cần 5 bảng đúng loại.
                  </p>
                  <div className="choices">
                    {data.questions.map((item) => (
                      <label key={item.id}>
                        <input
                          type="checkbox"
                          checked={selectedQuestions.includes(item.id)}
                          onChange={(e) =>
                            setSelectedQuestions(
                              e.target.checked
                                ? [...selectedQuestions, item.id]
                                : selectedQuestions.filter((id) => id !== item.id),
                            )
                          }
                        />
                        {item.draft?.content.text ||
                          item.revisions[0]?.content.text ||
                          'Chưa có nội dung'}{' '}
                        ({item.status})
                      </label>
                    ))}
                  </div>
                  <button>Tạo Quiz Set nháp</button>
                </form>
                <section className="card">
                  <h2>Quiz Set của tôi</h2>
                  {data.quizSets.map((s) => (
                    <article key={s.id}>
                      <h3>{s.title}</h3>
                      <p>
                        {s.status} · {s.items.length} câu ·{' '}
                        {s.publishedRevision
                          ? 'Phiên bản ' + s.publishedRevision.revisionNumber
                          : 'Chưa xuất bản'}
                      </p>
                      <button
                        onClick={() => {
                          setQuizSetId(s.id);
                          setSelectedQuestions(s.items.map((i: any) => i.questionId));
                          setNotice(
                            'Đã chọn câu hỏi của Quiz Set. Chỉnh lựa chọn bên trái rồi lưu.',
                          );
                        }}
                      >
                        Chỉnh danh sách câu
                      </button>
                      <button
                        type="button"
                        disabled={
                          quizSetId === s.id &&
                          JSON.stringify(selectedQuestions) !==
                            JSON.stringify(s.items.map((i: any) => i.questionId))
                        }
                        onClick={() => {
                          setInlineSet({
                            id: s.id,
                            title: s.title,
                            draftHash: s.draftHash,
                            questionIds: s.items.map((item: any) => item.questionId),
                          });
                          setPublishedInlineId('');
                          qSaved.current = '';
                          setQ({
                            ...blankQuestion,
                            options: blankQuestion.options.map((option) => ({ ...option })),
                          });
                          setTab('questions');
                        }}
                      >
                        Tạo câu hỏi cho bộ này
                      </button>
                      <button
                        disabled={quizSetId !== s.id}
                        onClick={() =>
                          run(async () => {
                            await api('/cms/quiz-sets/' + s.id + '/items', {
                              questionIds: selectedQuestions,
                              expectedHash: s.draftHash,
                            });
                            setQuizSetId('');
                            await load();
                            setNotice('Đã lưu danh sách nháp.');
                          })
                        }
                      >
                        Lưu danh sách nháp
                      </button>
                      <button
                        disabled={
                          quizSetId === s.id &&
                          JSON.stringify(selectedQuestions) !==
                            JSON.stringify(s.items.map((i: any) => i.questionId))
                        }
                        onClick={() =>
                          run(async () => {
                            await api('/cms/quiz-sets/' + s.id + '/publish', {
                              expectedHash: s.draftHash,
                            });
                            await load();
                            setNotice('Đã xuất bản Quiz Set.');
                          })
                        }
                      >
                        Xuất bản Quiz Set
                      </button>
                      <button
                        type="button"
                        className="set-delete secondary"
                        disabled={s.status === 'ARCHIVED'}
                        onClick={() => {
                          if (
                            confirmQuizSetRemoval(
                              s.title,
                              false,
                              data.topics.find((t) => t.id === s.topicId)?.distribution ===
                                'CLASSROOM',
                            )
                          )
                            void run(async () => {
                              await api('/cms/quiz-sets/' + s.id + '/archive', {});
                              await load();
                              setNotice(quizSetRemovedNotice);
                            });
                        }}
                      >
                        {s.status === 'ARCHIVED' ? 'Đã xóa' : 'Xóa bộ'}
                      </button>
                    </article>
                  ))}
                </section>
              </div>
            )}
            {tab === 'path' && (
              <>
                <div className="columns">
                  <section className="card">
                    <h2>Chủ đề và chương</h2>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void run(async () => {
                          await api('/cms/topics', { title: topicTitle, sortOrder: topicOrder });
                          setTopicTitle('');
                          await load();
                        });
                      }}
                    >
                      <label>
                        Tên chủ đề
                        <input
                          aria-label="Tên chủ đề"
                          value={topicTitle}
                          onChange={(e) => setTopicTitle(e.target.value)}
                          required
                        />
                      </label>
                      <label>
                        Thứ tự chủ đề
                        <input
                          aria-label="Thứ tự chủ đề"
                          type="number"
                          min={1}
                          value={topicOrder}
                          onChange={(e) => setTopicOrder(+e.target.value)}
                          required
                        />
                      </label>
                      <button>Tạo chủ đề nháp</button>
                    </form>
                    <label>
                      Chủ đề đang soạn
                      <select
                        aria-label="Chủ đề đang soạn"
                        value={topicId}
                        onChange={(e) => setTopicId(e.target.value)}
                      >
                        <option value="">Chọn chủ đề</option>
                        {data.topics.map((t) => (
                          <option value={t.id} key={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    {selectedTopic && (
                      <>
                        <p>{selectedTopic.status}</p>
                        <PathMetadata
                          key={selectedTopic.id}
                          kind="topics"
                          row={selectedTopic}
                          api={api}
                          run={run}
                          reload={load}
                        />
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void run(async () => {
                              await api('/cms/units', {
                                topicId,
                                title: unitTitle,
                                sortOrder: unitOrder,
                              });
                              setUnitTitle('');
                              await load();
                            });
                          }}
                        >
                          <label>
                            Tên chương
                            <input
                              aria-label="Tên chương"
                              value={unitTitle}
                              onChange={(e) => setUnitTitle(e.target.value)}
                              required
                            />
                          </label>
                          <label>
                            Thứ tự chương
                            <input
                              aria-label="Thứ tự chương"
                              type="number"
                              min={1}
                              value={unitOrder}
                              onChange={(e) => setUnitOrder(+e.target.value)}
                              required
                            />
                          </label>
                          <button>Tạo chương nháp</button>
                        </form>
                        {selectedTopic.units.map((u: any, index: number) => (
                          <article key={u.id}>
                            <h3>{u.title}</h3>
                            <p>{u.status}</p>
                            <PathMetadata kind="units" row={u} api={api} run={run} reload={load} />
                            <PathMoveButtons
                              kind="units"
                              rows={selectedTopic.units}
                              index={index}
                              api={api}
                              run={run}
                              reload={load}
                            />
                          </article>
                        ))}
                      </>
                    )}
                  </section>
                  <form
                    className="card"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run(saveLevel);
                    }}
                  >
                    <h2>{level.id ? 'Chỉnh bản nháp bài học' : 'Tạo bài học'}</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setLevel({
                          gameMode: 'CLASSIC_QUIZ',
                          id: '',
                          version: 1,
                          title: '',
                          description: '',
                          unitId: '',
                          sortOrder: 1,
                          quizSetRevisionId: '',
                        });
                        setPreview(null);
                      }}
                    >
                      Bài học mới
                    </button>
                    <label>
                      Chương của bài
                      <select
                        aria-label="Chương của bài"
                        value={level.unitId}
                        onChange={(e) =>
                          setLevel({ ...level, unitId: e.target.value, quizSetRevisionId: '' })
                        }
                        required
                      >
                        <option value="">Chọn chương</option>
                        {units.map((u) => (
                          <option value={u.id} key={u.id}>
                            {data.topics.find((t) => t.id === u.topicId)?.title} / {u.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Tên bài học
                      <input
                        aria-label="Tên bài học"
                        value={level.title}
                        onChange={(e) => setLevel({ ...level, title: e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Mục tiêu bài học
                      <textarea
                        aria-label="Mục tiêu bài học"
                        value={level.description}
                        onChange={(e) => setLevel({ ...level, description: e.target.value })}
                      />
                    </label>
                    <label>
                      Thứ tự bài
                      <input
                        aria-label="Thứ tự bài"
                        type="number"
                        min={1}
                        value={level.sortOrder}
                        onChange={(e) => setLevel({ ...level, sortOrder: +e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Loại minigame
                      <select
                        aria-label="Loại minigame"
                        value={level.gameMode}
                        onChange={(e) => {
                          setLevel({ ...level, gameMode: e.target.value });
                          setPreview(null);
                        }}
                      >
                        <option value="CLASSIC_QUIZ">Classic Quiz</option>
                        <option value="TRUE_FALSE">Đúng / Sai</option>
                        <option value="MATCHING_PAIRS">Ghép cặp</option>
                      </select>
                    </label>
                    <label>
                      Quiz Set đã xuất bản
                      <select
                        aria-label="Quiz Set đã xuất bản"
                        value={level.quizSetRevisionId}
                        onChange={(e) => setLevel({ ...level, quizSetRevisionId: e.target.value })}
                      >
                        <option value="">Chưa chọn</option>
                        {data.quizSets
                          .filter(
                            (s) =>
                              s.status === 'PUBLISHED' &&
                              s.publishedRevision &&
                              s.topicId === selectedUnit?.topicId,
                          )
                          .map((s) => (
                            <option value={s.publishedRevision.id} key={s.id}>
                              {s.title} · phiên bản {s.publishedRevision.revisionNumber}
                            </option>
                          ))}
                      </select>
                    </label>
                    <p>
                      {level.gameMode === 'MATCHING_PAIRS'
                        ? 'Ghép cặp · 5 bảng · 45 giây/bảng'
                        : level.gameMode === 'TRUE_FALSE'
                          ? 'Đúng / Sai · 10 câu · 15 giây/câu'
                          : 'Classic Quiz · 10 câu · 15 giây/câu'}{' '}
                      · qua bài 60%.
                    </p>
                    <div className="actions">
                      <button>Lưu nháp bài học</button>
                      <button
                        type="button"
                        disabled={!level.id || levelDirty}
                        onClick={() =>
                          run(async () =>
                            setPreview(await api('/cms/levels/' + level.id + '/preview')),
                          )
                        }
                      >
                        Xem trước bài học
                      </button>
                      <button
                        type="button"
                        disabled={!level.id || levelDirty}
                        onClick={() =>
                          run(async () => {
                            await api('/cms/levels/' + level.id + '/publish', {
                              version: level.version,
                            });
                            const d = await load();
                            const row = d.topics
                              .flatMap((t) => t.units)
                              .flatMap((u: any) => u.levels)
                              .find((l: any) => l.id === level.id);
                            const value = { ...level, version: row.draft.version };
                            levelSaved.current = JSON.stringify(value);
                            setLevel(value);
                            setPreview(null);
                            setNotice(
                              'Đã xuất bản bài học. Người học tải lại lộ trình để thấy bài mới.',
                            );
                          })
                        }
                      >
                        Xuất bản bài học
                      </button>
                    </div>
                    <p>
                      Lưu bản nháp trước khi xem trước hoặc xuất bản. Để sắp xếp bài chưa xuất bản,
                      chọn Bài học mới để đóng bài đang sửa, rồi dùng Lên/Xuống trong danh sách.
                    </p>
                  </form>
                </div>
                <section className="card">
                  <h2>Danh sách bài học</h2>
                  {allLevels.length === 0 && <p>Chưa có bài học.</p>}
                  {allLevels.map((l) => {
                    const siblings = units.find((u) => u.id === l.unitId)?.levels ?? [];
                    return (
                      <article key={l.id}>
                        <b>{l.title}</b>
                        <p>{l.status}</p>
                        <button onClick={() => run(() => editLevel(l))}>Chỉnh bài học</button>
                        <PathMoveButtons
                          kind="levels"
                          rows={siblings}
                          index={siblings.findIndex((item: any) => item.id === l.id)}
                          api={api}
                          run={run}
                          reload={load}
                          editingLevel={!!level.id}
                        />
                      </article>
                    );
                  })}
                </section>
                {preview && <VisualLessonPreview key={preview.levelId} preview={preview} />}
              </>
            )}
          </fieldset>
        </>
      )}
      <footer>
        <a href="/practice/">Mở Chơi tự chọn</a> · <a href="/game/">Mở lộ trình học</a>
      </footer>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);

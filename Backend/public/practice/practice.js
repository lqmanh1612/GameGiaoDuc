const games = {
  CLASSIC_QUIZ: ['Classic Quiz', 'Chọn một đáp án cho mỗi câu.'],
  TRUE_FALSE: ['Đúng / Sai', 'Xác định phát biểu nào đúng.'],
  MATCHING_PAIRS: ['Ghép cặp', 'Tìm các cặp tương ứng.'],
  KNOWLEDGE_DEFENSE: ['Knowledge Defense', 'Kiếm xu từ đáp án đúng và dựng tháp bảo vệ thư viện.', 'knowledge-defense'],
  MONSTER_BRAWL: ['Monster Brawl', 'Né quái, nhặt tinh thể và trả lời để nâng cấp.', 'monster-brawl']
};

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const logout = document.querySelector('#logout');
let csrf = '';

function element(tag, value, ...children) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  node.append(...children);
  return node;
}

async function api(path, body) {
  if (body !== undefined && !csrf) csrf = (await api('/auth/csrf')).csrfToken;
  const response = await fetch('/api/v1' + path, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify(body)
  });
  const payload = await response.json();
  if (!response.ok) throw Object.assign(new Error(payload.error?.code), { status: response.status });
  if (payload.csrfToken) csrf = payload.csrfToken;
  return payload;
}

function handle(error) {
  notice.textContent = ({
    INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu chưa đúng.',
    CLASS_CODE_INVALID: 'Mã lớp không hợp lệ.',
    PRACTICE_NOT_ENOUGH_QUESTIONS: 'Bộ mới nhất chưa đủ câu cho trò này. Hãy quay lại chọn bộ.',
    PRACTICE_RUN_NOT_FOUND: 'Lượt đã hết hạn. Hãy quay lại chọn bộ và bắt đầu lượt mới.',
    LOGIN_REQUIRED: 'Hãy đăng nhập lại để tiếp tục.',
    PRACTICE_BUSY: 'Đang có nhiều lượt luyện tập. Bạn hãy thử lại sau.',
    QUIZ_SET_NOT_FOUND: 'Bộ câu hỏi hiện không còn được chia sẻ trong lớp.'
  })[error.message] ?? 'Không thực hiện được thao tác. Bạn hãy thử lại.';
}

function button(label, action, secondary = false) {
  const node = element('button', label);
  node.type = 'button';
  if (secondary) node.className = 'secondary back';
  node.addEventListener('click', async () => {
    node.disabled = true;
    notice.textContent = '';
    try { await action(); } catch (error) { handle(error); }
    finally { node.disabled = false; }
  });
  return node;
}

function card(title, ...children) {
  const section = element('section', null, element('h3', title), ...children);
  section.className = 'card';
  return section;
}

function grid(cards) {
  const node = element('div', null, ...cards);
  node.className = 'grid';
  return node;
}

function input(label, type = 'text') {
  const field = element('input');
  field.type = type;
  field.required = true;
  return [element('label', label, field), field];
}

function form(fields, label, submit) {
  const submitButton = element('button', label);
  const node = element('form', null, ...fields, submitButton);
  node.addEventListener('submit', async event => {
    event.preventDefault();
    submitButton.disabled = true;
    notice.textContent = '';
    try { await submit(); } catch (error) { handle(error); }
    finally { submitButton.disabled = false; }
  });
  return node;
}

function login() {
  logout.hidden = true;
  const [userLabel, username] = input('Tên đăng nhập');
  username.autocomplete = 'username';
  const [passLabel, password] = input('Mật khẩu', 'password');
  password.autocomplete = 'current-password';
  const register = element('a', 'Đăng ký học sinh');
  register.href = '/cms/?register=student#cms-register';
  app.replaceChildren(card('Đăng nhập học sinh', form([userLabel, passLabel], 'Đăng nhập', async () => {
    await api('/auth/login', { username: username.value, password: password.value });
    await load();
  }), element('p', null, register)));
}

async function load() {
  let user;
  try { user = (await api('/auth/me')).user; }
  catch (error) { if (error.status !== 401) throw error; return login(); }
  logout.hidden = false;
  if (user.role !== 'STUDENT') {
    app.replaceChildren(card('Khu vực học sinh', element('p', 'Hãy đăng xuất và dùng tài khoản học sinh để vào lớp.')));
    return;
  }
  const query = new URLSearchParams(location.search);
  if (query.has('classroomId')) {
    try { return await catalogue(query.get('classroomId'), query.get('quizSetId'), query.get('topicId')); }
    catch (error) { handle(error); }
  }
  await classrooms();
}

async function classrooms() {
  const { classrooms: rooms } = await api('/classrooms');
  const [codeLabel, code] = input('Mã lớp');
  code.maxLength = 10;
  app.replaceChildren(element('h2', 'Lớp của tôi'),
    rooms.length ? grid(rooms.map(room => card(room.name, button('Chọn lớp', () => catalogue(room.id))))) :
      element('p', 'Bạn chưa tham gia lớp nào.'),
    element('p'), card('Tham gia lớp bằng mã', form([codeLabel], 'Tham gia', async () => {
      await api('/classrooms/join', { code: code.value.trim() });
      await classrooms();
    })));
}

async function catalogue(classroomId, selectedId, topicId) {
  const data = await api('/practice/quiz-sets?classroomId=' + encodeURIComponent(classroomId));
  const quizSets = topicId ? data.quizSets.filter(set => set.topic.id === topicId) : data.quizSets;
  const { modes } = data;
  const selectSet = set => {
    app.replaceChildren(button('Quay lại danh sách bộ', () => catalogue(classroomId), true),
      element('h2', set.title), element('p', 'Chọn minigame'),
      grid(Object.entries(games).map(([id, [label, description]]) => {
        const { type, count, repeat } = modes[id];
        const available = set.counts[type];
        const unit = { MULTIPLE_CHOICE: 'câu trắc nghiệm', TRUE_FALSE: 'câu đúng/sai', MATCHING: 'bảng ghép cặp' }[type];
        const action = button('Chơi ' + label, () => begin(classroomId, set.id, id));
        action.disabled = available < (repeat ? 1 : count);
        return card(label, element('p', description),
          element('p', repeat ? (available ? 'Dùng ' + available + ' ' + unit + ', xáo trộn và lặp lại khi cần.' :
            'Bộ cần ít nhất một ' + unit + '.') :
            available < count ? 'Có ' + available + '/' + count + ' ' + unit + ' cần thiết.' : count + ' ' + unit),
          action);
      })));
  };
  if (selectedId) {
    const found = quizSets.find(set => set.id === selectedId);
    if (found) return selectSet(found);
  }
  app.replaceChildren(button('Về Lớp của tôi', classrooms, true), element('h2', 'Bộ câu hỏi đã chia sẻ'),
    quizSets.length ? grid(quizSets.map(set => card(set.title, element('p', set.teacher + ' · ' + set.topic.title),
      button('Chọn bộ', () => selectSet(set))))) : element('p', 'Chưa có bộ câu hỏi nào được chia sẻ trong lớp này.'));
}

async function begin(classroomId, quizSetId, mode) {
  const { id } = await api('/practice/runs', { classroomId, quizSetId, mode });
  const arcade = games[mode][2];
  if (arcade) {
    location.assign('/practice/' + arcade + '/?run=' + encodeURIComponent(id));
    return;
  }
  const run = await api('/practice/runs/' + id);
  await question(id, run, 0, 0, 0);
}

async function question(id, run, index, correct, total) {
  const back = () => catalogue(run.classroomId, run.quizSetId);
  const item = run.questions[index];
  if (!item) {
    app.replaceChildren(card('Hoàn thành lượt luyện tập', element('p', correct + '/' + total + ' ' +
      (run.mode === 'MATCHING_PAIRS' ? 'cặp đúng' : 'câu đúng')),
      button('Chơi lại bộ này', () => begin(run.classroomId, run.quizSetId, run.mode)),
      button('Trở về bộ câu hỏi', back, true)));
    return;
  }
  const title = element('h2', run.title);
  const quiz = card((item.left ? 'Bảng ' : 'Câu ') + (index + 1) + '/' + run.questions.length, element('p', item.text));
  let submitting = false;
  let pending;
  async function submit(answer) {
    if (submitting) return;
    if (pending && JSON.stringify(pending) !== JSON.stringify(answer)) {
      notice.textContent = 'Hãy nộp lại lựa chọn trước để nhận phản hồi.';
      return;
    }
    pending = answer;
    submitting = true;
    let feedback;
    try { feedback = await api('/practice/runs/' + id + '/answers', { index, ...answer }); }
    finally { submitting = false; }
    const explanation = element('div', null,
      element('strong', feedback.correct ? 'Chính xác!' : 'Chưa đúng.'),
      element('p', feedback.explanation));
    explanation.className = 'feedback';
    if (feedback.correctOptionId) explanation.append(element('p', 'Đáp án đúng · ' +
      item.options.find(option => option.id === feedback.correctOptionId).text));
    if (feedback.correctPairs) explanation.append(element('ul', null, ...feedback.correctPairs.map(pair =>
      element('li', item.left.find(card => card.id === pair.leftId).text + ' ↔ ' +
        item.right.find(card => card.id === pair.rightId).text))));
    quiz.replaceChildren(element('h3', item.text), explanation, button('Tiếp tục', () =>
      question(id, run, index + 1, correct + feedback.correctCount, total + feedback.total)));
  }
  if (item.options) {
    quiz.append(grid(item.options.map(option => button(option.text, () => submit({ optionId: option.id }), true))));
  } else {
    const selects = item.left.map(left => {
      const field = element('select', null, new Option('Chọn cặp', ''));
      field.required = true;
      field.setAttribute('aria-label', left.text);
      for (const right of item.right) field.add(new Option(right.text, right.id));
      return { leftId: left.id, field, label: element('label', left.text, field) };
    });
    quiz.append(form(selects.map(row => row.label), 'Nộp cặp', async () => {
      const pairs = selects.map(row => ({ leftId: row.leftId, rightId: row.field.value }));
      if (new Set(pairs.map(pair => pair.rightId)).size !== pairs.length) {
        notice.textContent = 'Mỗi thẻ chỉ dùng cho một cặp.';
        return;
      }
      await submit({ pairs });
    }));
  }
  app.replaceChildren(button('Về chọn minigame', back, true), title, quiz);
}

logout.addEventListener('click', async () => {
  try { await api('/auth/logout', {}); csrf = ''; login(); }
  catch (error) { handle(error); }
});

load().catch(handle);

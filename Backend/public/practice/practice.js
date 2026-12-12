const games = {
  CLASSIC_QUIZ: ['Classic Quiz', 'Chọn một đáp án cho mỗi câu.'],
  TRUE_FALSE: ['Đúng / Sai', 'Xác định phát biểu nào đúng.'],
  MATCHING_PAIRS: ['Ghép cặp', 'Tìm các cặp tương ứng.'],
  KNOWLEDGE_DEFENSE: [
    'Knowledge Defense',
    'Kiếm xu từ đáp án đúng và dựng tháp bảo vệ thư viện.',
    'knowledge-defense',
  ],
  MONSTER_BRAWL: [
    'Monster Brawl',
    'Né quái, nhặt tinh thể và trả lời để nâng cấp.',
    'monster-brawl',
  ],
};

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const logout = document.querySelector('#logout');
let csrf = '';
const pendingStarts = new Map();
const quizModes = new Set(['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS']);

function route(params = {}) {
  const query = new URLSearchParams(params);
  history.replaceState(null, '', '/practice/' + (query.size ? '?' + query : ''));
}

function stage(label) {
  document.querySelector('main').classList.remove('choosing-mode');
  document.querySelector('#stage').textContent = label;
  document.title = label + ' · Tri thức';
}

function element(tag, value, ...children) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  node.append(...children);
  return node;
}

async function api(path, body) {
  if (body !== undefined && !csrf) csrf = (await api('/auth/csrf')).csrfToken;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('/api/v1' + path, {
      signal: controller.signal,
      ...(body === undefined
        ? {}
        : {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
            body: JSON.stringify(body),
          }),
    });
    const payload = await response.json();
    if (!response.ok)
      throw Object.assign(new Error(payload.error?.code), { status: response.status });
    if (payload.csrfToken) csrf = payload.csrfToken;
    return payload;
  } catch (error) {
    if (!error.status) throw new Error(body === undefined ? 'NETWORK_READ' : 'NETWORK_WRITE');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function handle(error) {
  notice.textContent =
    {
      INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu chưa đúng.',
      CLASS_CODE_INVALID: 'Mã lớp không hợp lệ.',
      PRACTICE_NOT_ENOUGH_QUESTIONS: 'Bộ mới nhất chưa đủ câu cho trò này. Hãy quay lại chọn bộ.',
      PRACTICE_RUN_NOT_FOUND: 'Lượt đã hết hạn. Hãy quay lại chọn bộ và bắt đầu lượt mới.',
      LOGIN_REQUIRED: 'Hãy đăng nhập lại để tiếp tục.',
      PRACTICE_BUSY: 'Đang có nhiều lượt luyện tập. Bạn hãy thử lại sau.',
      QUIZ_SET_NOT_FOUND: 'Bộ câu hỏi hiện không còn được chia sẻ trong lớp.',
      PRACTICE_ACCESS_REVOKED:
        'Bạn không còn quyền mở chi tiết lượt này. Kết quả đã lưu vẫn có trong lịch sử của bạn.',
      PRACTICE_NOT_ACTIVE: 'Lượt này đã hết hạn hoặc dừng. Tải lại để xem phần trả lời đã lưu.',
      NETWORK_READ: 'Chưa tải được dữ liệu. Kiểm tra kết nối rồi thử lại.',
      NETWORK_WRITE:
        'Chưa xác nhận thao tác đã được lưu. Hãy thử lại cùng lựa chọn hoặc tải lại lượt; không chọn đáp án khác.',
    }[error.message] ?? 'Không thực hiện được thao tác. Bạn hãy thử lại.';
  if (error.status === 401) notice.append(' ', button('Đăng nhập lại', login, true));
}

function button(label, action, secondary = false) {
  const node = element('button', label);
  node.type = 'button';
  if (secondary) node.className = 'secondary back';
  node.addEventListener('click', async () => {
    node.disabled = true;
    notice.textContent = '';
    try {
      await action();
    } catch (error) {
      handle(error);
    } finally {
      node.disabled = false;
    }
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
  node.addEventListener('submit', async (event) => {
    event.preventDefault();
    submitButton.disabled = true;
    notice.textContent = '';
    try {
      await submit();
    } catch (error) {
      handle(error);
    } finally {
      submitButton.disabled = false;
    }
  });
  return node;
}

function login() {
  logout.hidden = true;
  const next = encodeURIComponent(location.pathname + location.search);
  location.replace('/cms/?portal=student&next=' + next + '#login/student');
}

async function load() {
  stage('Đang tải lớp học…');
  let user;
  try {
    user = (await api('/auth/me')).user;
  } catch (error) {
    if (error.status !== 401) throw error;
    return login();
  }
  logout.hidden = false;
  document.querySelector('#student-name').textContent = user.displayName;
  if (user.role !== 'STUDENT') {
    app.replaceChildren(
      card(
        'Khu vực học sinh',
        element('p', 'Hãy đăng xuất và dùng tài khoản học sinh để vào lớp.'),
      ),
    );
    return;
  }
  const query = new URLSearchParams(location.search);
  if (query.has('run')) return openRun(query.get('run'), query.get('view'));
  if (query.has('classroomId')) {
    try {
      return await catalogue(
        query.get('classroomId'),
        query.get('quizSetId'),
        query.get('topicId'),
      );
    } catch (error) {
      handle(error);
    }
  }
  await classrooms();
}

function journey(classroomId, quizSetId, title, active, showTitle = true) {
  const nav = document.querySelector('.journey');
  nav.replaceChildren(button('Lớp của tôi', classrooms, true));
  if (quizSetId) {
    nav.append(
      element('span', ' → '),
      button('Bộ câu hỏi', () => catalogue(classroomId), true),
    );
    if (showTitle)
      nav.append(
        element('span', ' → '),
        button(title, () => catalogue(classroomId, quizSetId), true),
      );
  }
  const current = element('span', active);
  current.id = 'stage';
  current.setAttribute('aria-current', 'step');
  current.setAttribute('aria-live', 'polite');
  nav.append(element('span', ' → '), current);
}

async function classrooms() {
  const { classrooms: rooms } = await api('/classrooms');
  route();
  document
    .querySelector('.journey')
    .replaceChildren(Object.assign(element('span', 'Lớp của tôi'), { id: 'stage' }));
  stage('Lớp của tôi');
  const [codeLabel, code] = input('Mã lớp');
  code.maxLength = 10;
  app.replaceChildren(
    element('h2', 'Lớp của tôi'),
    rooms.length
      ? grid(
          rooms.map((room) =>
            card(
              room.name,
              button('Chọn lớp', () => catalogue(room.id)),
            ),
          ),
        )
      : element('p', 'Bạn chưa tham gia lớp nào.'),
    element('p'),
    card(
      'Tham gia lớp bằng mã',
      form([codeLabel], 'Tham gia', async () => {
        await api('/classrooms/join', { code: code.value.trim() });
        await classrooms();
      }),
    ),
  );
}

async function catalogue(classroomId, selectedId, topicId) {
  const data = await api('/practice/quiz-sets?classroomId=' + encodeURIComponent(classroomId));
  const quizSets = topicId
    ? data.quizSets.filter((set) => set.topic.id === topicId)
    : data.quizSets;
  const { modes } = data;
  const selectSet = (set) => {
    route({ classroomId, quizSetId: set.id });
    stage('Chọn trò');
    document.querySelector('main').classList.add('choosing-mode');
    journey(classroomId, set.id, set.title, 'Chọn trò', false);
    const groups = [
      {
        id: 'classic',
        name: 'Classic',
        art: 'classic',
        tag: 'HỌC QUA CÂU HỎI',
        description: 'Trắc nghiệm, Đúng / Sai và Ghép cặp trong cùng một góc luyện tập.',
        modes: ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'],
      },
      {
        id: 'defense',
        name: 'Knowledge Defense',
        art: 'defense',
        tag: 'XÂY DỰNG & BẢO VỆ',
        description: 'Trả lời câu hỏi để kiếm xu, dựng tháp và bảo vệ thư viện tri thức.',
        modes: ['KNOWLEDGE_DEFENSE'],
      },
      {
        id: 'brawl',
        name: 'Monster Brawl',
        art: 'brawl',
        tag: 'KHÁM PHÁ & NÂNG CẤP',
        description: 'Né quái, thu thập tinh thể và dùng kiến thức để nâng cấp sức mạnh.',
        modes: ['MONSTER_BRAWL'],
      },
    ];
    const art = (group) => {
      const image = element('img');
      image.src = '/practice/art/' + group.art + '-cover.png';
      image.alt = '';
      image.width = 768;
      image.height = 512;
      image.decoding = 'async';
      return image;
    };
    const modeInfo = (id) => {
      const rule = modes[id],
        available = set.counts[rule.type] || 0,
        required = rule.repeat ? 1 : rule.count;
      const unit = {
        MULTIPLE_CHOICE: 'câu trắc nghiệm',
        TRUE_FALSE: 'câu đúng/sai',
        MATCHING: 'bảng ghép cặp',
      }[rule.type];
      return {
        available,
        required,
        ready: available >= required,
        text: rule.repeat
          ? available
            ? 'Dùng ' + available + ' ' + unit + '; xáo trộn và lặp lại khi cần.'
            : 'Cần ít nhất 1 ' + unit + '.'
          : available < required
            ? 'Có ' + available + '/' + required + ' ' + unit + ' cần thiết.'
            : rule.count + ' ' + unit,
      };
    };
    const tiles = element('div');
    tiles.className = 'mode-tiles';
    tiles.setAttribute('role', 'group');
    tiles.setAttribute('aria-label', 'Chọn minigame');
    const detail = element('section');
    detail.className = 'mode-detail';
    detail.setAttribute('aria-label', 'Chi tiết minigame');
    const choices = [],
      preferredModes = new Map();
    function select(group) {
      for (const choice of choices)
        choice.node.setAttribute('aria-pressed', String(choice.group.id === group.id));
      const preferred = preferredModes.get(group.id);
      let chosen =
        preferred && modeInfo(preferred).ready
          ? preferred
          : group.modes.find((id) => modeInfo(id).ready) || group.modes[0];
      const heading = element('h3', group.name);
      heading.id = 'selected-game-name';
      const caption = element('p', group.tag);
      caption.className = 'mode-eyebrow';
      const action = button('Chơi ' + games[chosen][0], () => begin(classroomId, set.id, chosen));
      action.className = 'mode-play';
      const availability = element('p');
      availability.className = 'mode-availability';
      availability.setAttribute('aria-live', 'polite');
      const sync = () => {
        const info = modeInfo(chosen);
        action.textContent = 'Chơi ' + games[chosen][0];
        action.disabled = !info.ready;
        availability.textContent = info.text;
      };
      const options = element('fieldset');
      options.className = 'classic-options';
      if (group.id === 'classic') {
        options.append(element('legend', 'Chọn dạng câu hỏi'));
        for (const id of group.modes) {
          const info = modeInfo(id),
            radio = element('input');
          radio.type = 'radio';
          radio.name = 'classic-mode';
          radio.value = id;
          radio.checked = id === chosen;
          radio.disabled = !info.ready;
          radio.addEventListener('change', () => {
            chosen = id;
            preferredModes.set(group.id, id);
            sync();
          });
          const label = element(
            'label',
            null,
            radio,
            element('span', games[id][0]),
            element('small', info.text),
          );
          options.append(label);
        }
      }
      sync();
      const intro = element(
        'div',
        null,
        caption,
        heading,
        ...(group.id === 'classic' ? [] : [element('p', group.description)]),
      );
      intro.className = 'mode-intro';
      const launch = element('div', null, availability, action);
      launch.className = 'mode-launch';
      detail.classList.toggle('has-classic-options', group.id === 'classic');
      detail.replaceChildren(intro, ...(group.id === 'classic' ? [options] : []), launch);
      detail.setAttribute('aria-labelledby', heading.id);
    }
    for (const group of groups) {
      const node = button(group.name, () => select(group));
      node.className = 'mode-tile mode-' + group.id;
      node.setAttribute('aria-label', group.name);
      node.setAttribute('aria-pressed', 'false');
      const label = element('strong', group.name),
        caption = element(
          'span',
          group.id === 'classic' ? '3 dạng câu hỏi' : 'Phiêu lưu cùng kiến thức',
        );
      node.replaceChildren(art(group), label, caption);
      tiles.append(node);
      choices.push({ group, node });
    }
    const workspace = element('div', null, tiles, detail);
    workspace.className = 'mode-workspace';
    const heading = element('h2', 'Bạn muốn chơi theo cách nào?');
    heading.className = 'mode-heading';
    const context = element('p', 'Bộ câu hỏi: ' + set.title);
    context.className = 'mode-context';
    const lead = element('div', null, heading, context);
    lead.className = 'mode-lead';
    app.replaceChildren(lead, workspace);
    select(groups[0]);
  };
  if (selectedId) {
    const found = quizSets.find((set) => set.id === selectedId);
    if (found) return selectSet(found);
  }
  // Unity already selected this topic. A dedicated My Set has a single set;
  // asking for it again repeats the student's selection. Resolve using the
  // currently authorized catalogue, never by trusting an ID from the URL.
  if (!selectedId && topicId && quizSets.length === 1) return selectSet(quizSets[0]);
  route({ classroomId });
  stage('Bộ câu hỏi');
  journey(classroomId, '', '', 'Bộ câu hỏi');
  app.replaceChildren(
    element('h2', 'Bộ câu hỏi đã chia sẻ'),
    quizSets.length
      ? grid(
          quizSets.map((set) =>
            card(
              set.title,
              element('p', set.teacher + ' · ' + set.topic.title),
              button('Chọn bộ', () => selectSet(set)),
            ),
          ),
        )
      : element('p', 'Chưa có bộ câu hỏi nào được chia sẻ trong lớp này.'),
  );
}

async function begin(classroomId, quizSetId, mode) {
  const key = classroomId + ':' + quizSetId + ':' + mode;
  if (!pendingStarts.has(key)) {
    const history = await api('/practice/history?limit=100');
    if (
      history.runs.some((run) => run.status === 'ACTIVE') &&
      !confirm(
        'Bắt đầu lượt mới sẽ dừng lượt đang trả lời. Đáp án đã lưu vẫn còn trong lịch sử. Tiếp tục?',
      )
    )
      return;
  }
  if (!pendingStarts.has(key)) pendingStarts.set(key, crypto.randomUUID());
  const { id } = await api('/practice/runs', {
    classroomId,
    quizSetId,
    mode,
    requestId: pendingStarts.get(key),
  });
  pendingStarts.delete(key);
  const arcade = games[mode][2];
  if (arcade) {
    location.assign('/practice/' + arcade + '/?run=' + encodeURIComponent(id));
    return;
  }
  await openRun(id);
}

async function openRun(id, view) {
  route({ run: id, ...(view ? { view } : {}) });
  app.replaceChildren(
    card('Đang tải lượt luyện tập…', element('p', 'Đọc đáp án đã lưu từ máy chủ.')),
  );
  try {
    const run = await api('/practice/runs/' + encodeURIComponent(id));
    if (!quizModes.has(run.mode) || run.status !== 'ACTIVE' || view === 'results')
      return results(id, run);
    const totals = tally(run.feedback);
    question(id, run, run.feedback.length, totals.correct, totals.total);
  } catch (error) {
    stage('Chưa mở được lượt');
    app.replaceChildren(
      card(
        'Lượt luyện tập',
        element(
          'p',
          'Không tạo lượt mới khi chưa đọc được dữ liệu. Bạn có thể tải lại hoặc xem tóm tắt trong lịch sử.',
        ),
        button('Thử tải lại lượt', () => openRun(id, view)),
        button('Về Lớp của tôi', classrooms, true),
        historyLink(),
      ),
    );
    handle(error);
  }
}

function tally(feedback) {
  return feedback.reduce(
    (sum, item) => ({ correct: sum.correct + item.correctCount, total: sum.total + item.total }),
    { correct: 0, total: 0 },
  );
}

function historyLink() {
  const link = element('a', 'Xem lịch sử của tôi');
  link.href = '/cms/#student/history';
  return link;
}

function feedbackContent(item, feedback) {
  const content = element(
    'div',
    null,
    element('strong', feedback.correct ? 'Chính xác!' : 'Chưa đúng.'),
    element('p', feedback.explanation),
  );
  content.className = 'feedback';
  if (feedback.correctOptionId)
    content.append(
      element(
        'p',
        'Đáp án đúng · ' +
          item.options.find((option) => option.id === feedback.correctOptionId).text,
      ),
    );
  if (feedback.correctPairs)
    content.append(
      element(
        'ul',
        null,
        ...feedback.correctPairs.map((pair) =>
          element(
            'li',
            item.left.find((card) => card.id === pair.leftId).text +
              ' ↔ ' +
              item.right.find((card) => card.id === pair.rightId).text,
          ),
        ),
      ),
    );
  return content;
}

function results(id, run) {
  stage('Kết quả luyện tập');
  route({ run: id, view: 'results' });
  const totals = tally(run.feedback);
  const wrong = run.feedback
    .map((feedback, index) => ({ feedback, index }))
    .filter((row) => row.feedback.correctCount < row.feedback.total);
  const details = element('div');
  details.id = 'review';
  const review = button('Ôn lại câu sai', () => {
    details.replaceChildren(
      element('h2', 'Ôn lại câu sai'),
      element('p', 'Chỉ xem lại đáp án đã chấm. Không cộng điểm hoặc thay đổi lịch sử.'),
      ...wrong.map(({ feedback, index }) =>
        card(
          (run.mode === 'MATCHING_PAIRS' ? 'Bảng ' : 'Câu ') + (index + 1),
          element('p', run.questions[index].text),
          feedbackContent(run.questions[index], feedback),
        ),
      ),
    );
    details.focus({ preventScroll: true });
    details.scrollIntoView({ behavior: 'auto', block: 'start' });
  });
  review.disabled = wrong.length === 0;
  review.classList.add('review-primary');
  review.setAttribute('aria-controls', 'review');
  details.setAttribute('tabindex', '-1');
  const state =
    {
      ACTIVE: 'Đang trả lời',
      ANSWERED: 'Đã trả lời đủ',
      ABANDONED: 'Dừng giữa chừng',
      EXPIRED: 'Đã hết hạn',
    }[run.status] || run.status;
  const actions = [
    review,
    button('Chơi lại bộ này', () => begin(run.classroomId, run.quizSetId, run.mode)),
    button('Trở về bộ câu hỏi', () => catalogue(run.classroomId, run.quizSetId), true),
  ];
  if (quizModes.has(run.mode) && run.status === 'ACTIVE')
    actions.unshift(button('Tiếp tục trả lời', () => openRun(id)));
  journey(run.classroomId, run.quizSetId, run.title, 'Kết quả');
  const guidance = element(
    'p',
    wrong.length
      ? 'Bạn có ' +
          wrong.length +
          ' ' +
          (run.mode === 'MATCHING_PAIRS' ? 'bảng còn cặp sai' : 'câu cần ôn') +
          '. Ôn lại lời giải rồi chơi lại để thử sức.'
      : totals.total
        ? 'Bạn đã trả lời đúng tất cả phần đã nộp.' +
          (run.status === 'ACTIVE'
            ? ' Tiếp tục để hoàn thành lượt.'
            : ' Hãy thử trò khác hoặc chọn bộ tiếp theo!')
        : 'Bạn chưa nộp đáp án. ' +
          (run.status === 'ACTIVE'
            ? 'Tiếp tục lượt để bắt đầu học.'
            : 'Chọn chơi lại để bắt đầu lượt mới.'),
  );
  guidance.className = 'result-guidance';
  app.replaceChildren(
    element('h2', run.title),
    guidance,
    card(
      run.status === 'ANSWERED' ? 'Hoàn thành lượt luyện tập' : 'Kết quả đã lưu',
      element(
        'p',
        totals.total
          ? Math.round((100 * totals.correct) / totals.total) + '% đúng trên phần đã nộp'
          : 'Chưa có đáp án để tính độ chính xác',
      ),
      element(
        'p',
        totals.correct +
          '/' +
          totals.total +
          (run.mode === 'MATCHING_PAIRS' ? ' cặp đúng' : ' câu đúng'),
      ),
      element(
        'p',
        state + ' · ' + run.feedback.length + '/' + run.questions.length + ' lượt câu đã trả lời.',
      ),
      element('p', 'Kết quả luyện tập được giữ riêng với điểm, sao và mở khóa giáo trình.'),
      ...(!quizModes.has(run.mode)
        ? [
            element(
              'p',
              'Chỉ lưu câu trả lời. Máu, xu và trạng thái trận đấu chưa được khôi phục; chơi lại sẽ bắt đầu trận mới. Đã trả lời đủ không đồng nghĩa thắng trò chơi.',
            ),
          ]
        : []),
      ...actions,
    ),
    details,
    historyLink(),
  );
}

async function question(id, run, index, correct, total) {
  const back = () => catalogue(run.classroomId, run.quizSetId);
  const item = run.questions[index];
  if (!item) {
    return openRun(id, 'results');
  }
  stage('Đang luyện tập · ' + (games[run.mode]?.[0] || run.mode));
  route({ run: id });
  const title = element('h2', run.title);
  const quiz = card(
    (item.left ? 'Bảng ' : 'Câu ') + (index + 1) + '/' + run.questions.length,
    element('p', item.text),
  );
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
    try {
      feedback = await api('/practice/runs/' + id + '/answers', { index, ...answer });
    } finally {
      submitting = false;
    }
    run.feedback[index] = feedback;
    quiz.replaceChildren(
      element('h3', item.text),
      feedbackContent(item, feedback),
      element('p', 'Đã lưu câu trả lời.'),
      button('Tiếp tục', () =>
        question(id, run, index + 1, correct + feedback.correctCount, total + feedback.total),
      ),
    );
  }
  if (item.options) {
    quiz.append(
      grid(
        item.options.map((option) =>
          button(option.text, () => submit({ optionId: option.id }), true),
        ),
      ),
    );
  } else {
    const selects = item.left.map((left) => {
      const field = element('select', null, new Option('Chọn cặp', ''));
      field.required = true;
      field.setAttribute('aria-label', left.text);
      for (const right of item.right) field.add(new Option(right.text, right.id));
      return { leftId: left.id, field, label: element('label', left.text, field) };
    });
    quiz.append(
      form(
        selects.map((row) => row.label),
        'Nộp cặp',
        async () => {
          const pairs = selects.map((row) => ({ leftId: row.leftId, rightId: row.field.value }));
          if (new Set(pairs.map((pair) => pair.rightId)).size !== pairs.length) {
            notice.textContent = 'Mỗi thẻ chỉ dùng cho một cặp.';
            return;
          }
          await submit({ pairs });
        },
      ),
    );
  }
  journey(run.classroomId, run.quizSetId, run.title, 'Đang luyện tập');
  app.replaceChildren(
    button('Trở về bộ câu hỏi', back, true),
    title,
    quiz,
    element('p', 'Đáp án đã nộp được lưu. Bạn có thể tiếp tục lượt còn hạn trong Lịch sử.'),
  );
}

logout.addEventListener('click', async () => {
  try {
    await api('/auth/logout', {});
    csrf = '';
    login();
  } catch (error) {
    handle(error);
  }
});

load().catch((error) => {
  app.replaceChildren(card('Chưa tải được dữ liệu', button('Thử tải lại', load), historyLink()));
  handle(error);
});

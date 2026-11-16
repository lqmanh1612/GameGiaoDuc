'use strict';

const byId = id => document.getElementById(id);
const roles = {
  student: { label: 'học sinh', greeting: 'Chào bạn, nhà khám phá!', intro: 'Tiếp tục học với Giáo trình và Lớp của tôi.', action: 'Vào học thôi!', art: 'Tò mò một chút. Biết thêm thật nhiều.', description: 'Mỗi bài học là một cơ hội để thử sức và khám phá điều mới.' },
  teacher: { label: 'giáo viên', greeting: 'Chào thầy cô!', intro: 'Mở CMS để chuẩn bị bài và quản lý lớp.', action: 'Vào CMS giáo viên', art: 'Bài học từ thầy cô. Khám phá từ học trò.', description: 'Chia sẻ bài học đã xuất bản với học sinh qua mã lớp.' },
  admin: { label: 'Admin', greeting: 'Chào Admin!', intro: 'Đăng nhập để quản lý giáo trình.', action: 'Vào khu vực quản trị', art: 'Sẵn sàng cho những giờ học mới.', description: 'Xuất bản giáo trình để học sinh có thể tự học.' }
};
const sampleNames = { student: 'hoc-sinh-mau', teacher: 'giao-vien-mau', admin: 'admin-mau' };
const topics = {
  'Phân số và số thập phân': ['Đọc và viết phân số', 'Đổi phân số sang số thập phân'],
  'Khám phá hệ Mặt Trời': ['Các hành tinh', 'Trái Đất và Mặt Trăng']
};
const sampleClass = {
  code: 'TOAN7HOC24',
  name: 'Lớp Toán 7A',
  topic: 'Phân số và số thập phân',
  owner: sampleNames.teacher
};
const storageKey = 'tri-thuc-prototype-classrooms-v1';
let role = 'student';
let session;
let registrationNote;
let data = { classes: [], enrollments: [] };

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved?.classes) && Array.isArray(saved.enrollments)) data = saved;
} catch {
  // The prototype can still be explored when browser storage is unavailable.
}

function saveClassState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function setError(id, message = '') {
  const error = byId(id);
  error.textContent = message;
  error.hidden = !message;
}

const owl = document.querySelector('.owl-scene').cloneNode(true);
for (const child of [...owl.children]) {
  if (child.getAttribute('transform') !== 'translate(224 204)') child.remove();
}
owl.setAttribute('viewBox', '180 175 280 280');
byId('login-owl').appendChild(owl);

function classCard(item, teacher) {
  const card = document.createElement('details');
  card.className = 'topic';
  const heading = document.createElement('summary');
  heading.textContent = item.name;
  const topic = document.createElement('p');
  topic.textContent = 'Chủ đề đã chia sẻ · ' + item.topic;
  card.append(heading, topic);

  if (teacher) {
    const code = document.createElement('p');
    const count = data.enrollments.filter(entry => entry.code === item.code).length;
    code.textContent = 'Mã lớp: ' + item.code + ' · ' + count + ' học sinh đã tham gia';
    card.append(code);
  }
  const lessons = document.createElement('ol');
  for (const lesson of topics[item.topic] ?? []) {
    const row = document.createElement('li');
    row.textContent = lesson;
    lessons.append(row);
  }
  card.append(lessons);
  return card;
}

function renderClasses() {
  const allClasses = [sampleClass, ...data.classes];
  if (session.role === 'teacher') {
    const owned = allClasses.filter(item => item.owner === session.username);
    const cards = owned.map(item => classCard(item, true));
    if (!cards.length) {
      const empty = document.createElement('p');
      empty.textContent = 'Bạn chưa tạo lớp nào.';
      cards.push(empty);
    }
    byId('teacher-classes').replaceChildren(...cards);
    return;
  }
  const joined = allClasses.filter(item => data.enrollments.some(entry =>
    entry.code === item.code && entry.student === session.username));
  byId('student-classes').replaceChildren(...joined.map(item => classCard(item, false)));
  byId('empty-classes').hidden = joined.length > 0;
}

function renderAccess(register) {
  const copy = roles[role];
  byId('login-title').textContent = register ? 'Tạo tài khoản ' + copy.label : copy.greeting;
  byId('login-eyebrow').textContent = register ? 'ĐĂNG KÝ' : 'ĐĂNG NHẬP ' + copy.label.toLocaleUpperCase('vi');
  byId('login-intro').textContent = register
    ? (role === 'teacher' ? 'Tạo tài khoản rồi đăng nhập để dùng CMS ngay.' : 'Tạo tài khoản để học Giáo trình và tham gia lớp.')
    : copy.intro;
  byId('submit-label').textContent = copy.action;
  byId('art-title').textContent = copy.art;
  byId('art-description').textContent = copy.description;
  byId('login-form').hidden = register;
  byId('register-form').hidden = !register;
  byId('skip-login').hidden = register;
  byId('account-switch').hidden = role === 'admin';
  byId('account-prompt').textContent = register ? 'Đã có tài khoản?' : 'Chưa có tài khoản?';
  byId('account-link').textContent = register ? 'Đăng nhập' : 'Tạo tài khoản';
  byId('account-link').href = '#' + (register ? 'login/' : 'register/') + role;
  document.querySelector('.role-tabs').hidden = role === 'admin';
  for (const name of ['student', 'teacher']) {
    const tab = byId(name + '-tab');
    tab.href = '#' + (register ? 'register/' : 'login/') + name;
    if (role === name) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  byId('login-form').reset();
  byId('register-form').reset();
  setPasswordVisibility(false);
  setError('register-error');
  byId('login-notice').textContent = '';
  if (!register && registrationNote?.role === role) {
    byId('username').value = registrationNote.username;
    byId('login-notice').textContent = 'Đã thử tạo tài khoản mẫu. Nhập một mật khẩu giả để xem bước tiếp theo.';
    registrationNote = undefined;
  }
  document.title = 'Tri thức · ' + (register ? 'Đăng ký ' : 'Đăng nhập ') + copy.label + ' · Bản mẫu';
}

function render() {
  const [page, option] = location.hash.slice(1).split('/');
  role = Object.hasOwn(roles, option) ? option : 'student';
  let register = page === 'register' && role !== 'admin';
  let access = page === 'login' || page === 'register';
  const requiredRole = { learn: 'student', teach: 'teacher', admin: 'admin' }[page];
  if (requiredRole && session?.role !== requiredRole) {
    role = requiredRole;
    access = true;
    register = false;
  }
  const student = !access && page === 'learn';
  const teacher = !access && page === 'teach';
  const admin = !access && page === 'admin';
  const home = !access && !student && !teacher && !admin;
  byId('home-view').hidden = !home;
  byId('login-view').hidden = !access;
  byId('student-view').hidden = !student;
  byId('teacher-view').hidden = !teacher;
  byId('admin-view').hidden = !admin;
  document.querySelector('.how-link').hidden = !home;
  document.querySelector('.header-login').hidden = !home;
  if (access) renderAccess(register);
  else document.title = 'Tri thức · ' + (home ? 'Trang đầu' : 'Không gian học tập') + ' · Bản mẫu';
  if (student) {
    const classes = option === 'classes';
    byId('curriculum-panel').hidden = classes;
    byId('classes-panel').hidden = !classes;
    byId(classes ? 'classes-tab' : 'curriculum-tab').setAttribute('aria-current', 'page');
    byId(classes ? 'curriculum-tab' : 'classes-tab').removeAttribute('aria-current');
    setError('join-error');
    byId('join-notice').textContent = '';
    byId('join-form').reset();
  }
  if (student || teacher) renderClasses();
  if (page === 'how') requestAnimationFrame(() => byId('how').scrollIntoView());
  else window.scrollTo({ top: 0, behavior: 'instant' });
}

function setPasswordVisibility(visible) {
  const button = byId('toggle-password');
  byId('password').type = visible ? 'text' : 'password';
  button.textContent = visible ? 'Ẩn' : 'Hiện';
  button.setAttribute('aria-label', visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  button.setAttribute('aria-pressed', String(visible));
}

function enterDemo(username) {
  session = { role, username: username.trim().toLowerCase() };
  byId('login-form').reset();
  const destination = '#' + { student: 'learn/curriculum', teacher: 'teach', admin: 'admin' }[role];
  if (location.hash === destination) render();
  else location.hash = destination;
}

byId('toggle-password').addEventListener('click', () => setPasswordVisibility(byId('password').type === 'password'));
byId('skip-login').addEventListener('click', () => enterDemo(sampleNames[role]));
byId('login-form').addEventListener('submit', event => {
  event.preventDefault();
  const username = byId('username').value.trim();
  if (!username) {
    byId('login-notice').textContent = 'Nhập tên đăng nhập mẫu để tiếp tục.';
    byId('username').focus();
    return;
  }
  enterDemo(username);
});

byId('register-form').addEventListener('submit', event => {
  event.preventDefault();
  const username = byId('register-username').value.trim();
  const password = byId('register-password').value;
  if (!username || !byId('display-name').value.trim()) {
    setError('register-error', 'Nhập tên hiển thị và tên đăng nhập mẫu.');
    return;
  }
  if (new TextEncoder().encode(password).length > 72) {
    setError('register-error', 'Mật khẩu quá dài. Hãy dùng chuỗi mẫu ngắn hơn.');
    return;
  }
  if (password !== byId('confirm-password').value) {
    setError('register-error', 'Mật khẩu xác nhận chưa khớp.');
    byId('confirm-password').focus();
    return;
  }
  registrationNote = { role, username };
  byId('register-form').reset();
  location.hash = 'login/' + role;
});

document.querySelectorAll('[data-sign-out]').forEach(button => {
  button.addEventListener('click', () => {
    const lastRole = session.role;
    session = undefined;
    location.hash = 'login/' + lastRole;
  });
});

byId('join-form').addEventListener('submit', event => {
  event.preventDefault();
  if (session?.role !== 'student') return;
  const code = byId('class-code').value.trim().toUpperCase();
  const item = [sampleClass, ...data.classes].find(entry => entry.code === code);
  const notice = byId('join-notice');
  notice.textContent = '';
  if (!item) {
    setError('join-error', 'Mã lớp không hợp lệ. Kiểm tra mã giáo viên đã chia sẻ rồi thử lại.');
    return;
  }
  setError('join-error');
  if (data.enrollments.some(entry => entry.code === code && entry.student === session.username)) {
    notice.textContent = 'Bạn đã tham gia lớp này. Hãy mở lớp từ danh sách bên cạnh.';
    return;
  }
  data.enrollments.push({ code, student: session.username });
  const persisted = saveClassState();
  renderClasses();
  byId('join-form').reset();
  notice.textContent = 'Đã tham gia ' + item.name + '.' + (persisted ? '' : ' Trình duyệt chỉ giữ lớp đến khi tải lại trang.');
});

byId('create-class-form').addEventListener('submit', event => {
  event.preventDefault();
  if (session?.role !== 'teacher') return;
  const name = byId('class-name').value.trim();
  const topic = byId('class-topic').value;
  const notice = byId('create-class-notice');
  if (!name || !Object.hasOwn(topics, topic)) {
    notice.textContent = 'Nhập tên lớp và chọn chủ đề đã xuất bản.';
    return;
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from(crypto.getRandomValues(new Uint8Array(10)), value => alphabet[value % alphabet.length]).join('');
  } while (code === sampleClass.code || data.classes.some(item => item.code === code));
  data.classes.push({ code, name, topic, owner: session.username });
  saveClassState();
  renderClasses();
  byId('teacher-classes').lastElementChild.open = true;
  byId('create-class-form').reset();
  notice.textContent = 'Đã tạo ' + name + '. Mã lớp: ' + code;
});

window.addEventListener('hashchange', render);
render();

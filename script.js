const DAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
let isAdmin = false;
let clickCount = 0;
let scheduleData = [];
let editingLessonId = null;

// Автоопределение текущего дня
let currentDayIndex = new Date().getDay() - 1; 
// getDay(): 0 - Вс, 1 - Пн, 2 - Вт, ..., 6 - Сб
// Вычитаем 1, чтобы получить индекс для массива DAYS (0 - Пн, 5 - Сб)
// Если сегодня Вс (0) или Сб (6) — открываем Понедельник (0)
if (currentDayIndex < 0 || currentDayIndex > 5) {
  currentDayIndex = 0; 
}

// Проверка темы при загрузке
if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark');
  setTimeout(() => {
    const icon = document.getElementById('theme-icon');
    if (icon) {
      icon.innerHTML = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
    }
  }, 100);
}

// Секретный вход (5 кликов)
document.getElementById('app-title').addEventListener('click', () => {
  clickCount++;
  if (clickCount === 5) {
    clickCount = 0;
    openLogin();
  }
  setTimeout(() => { clickCount = 0; }, 2000);
});

async function checkAuth() {
  const me = await fetch('/api/me').then(r => r.json());
  if (me.user) {
    isAdmin = true;
    document.getElementById('add-btn').style.display = 'flex';
    document.getElementById('logout-btn').style.display = 'block';
  }
  load();
}
checkAuth();

async function load() {
  scheduleData = await fetch('/api/schedule').then(r => r.json());
  renderDay();
}

function getLessonsWord(count) {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 19) return 'уроков';
  if (lastDigit === 1) return 'урок';
  if (lastDigit >= 2 && lastDigit <= 4) return 'урока';
  return 'уроков';
}

function renderDay() {
  const container = document.getElementById('schedule-container');
  const dots = document.getElementById('dots-container');
  container.innerHTML = '';
  dots.innerHTML = '';

  const day = DAYS[currentDayIndex];
  const lessons = scheduleData.filter(s => s.day === day).sort((a, b) => a.lesson_num - b.lesson_num);

  const card = document.createElement('div');
  card.className = 'day-card';

  // Считаем только уникальные номера уроков
  const uniqueLessonNumbers = [...new Set(lessons.map(l => l.lesson_num))];
  const count = uniqueLessonNumbers.length;

  const countText = count 
    ? `${count} ${getLessonsWord(count)}` 
    : 'Нет уроков';

  if (!lessons.length) {
    card.innerHTML = `<div class="day-header">${day} <span style="color:#888; font-weight:normal; font-size:0.9rem;">· ${countText}</span></div><p style="text-align:center; padding:20px; color:#888;">Нет уроков</p>`;
  } else {
    let html = `<div class="day-header">${day} <span style="color:#888; font-weight:normal; font-size:0.9rem;">· ${countText}</span></div><table class="lessons-table"><tbody>`;
    lessons.forEach(l => {
      html += `<tr>
        <td class="col-num">${l.lesson_num}</td>
        <td class="col-subject">
          <div>${l.subject} <small>${l.room ? 'каб. ' + l.room : ''}</small></div>
          ${isAdmin ? `
            <div style="display: flex; gap: 6px; margin-top: 8px;">
              <button onclick="editLesson(${l.id})" class="admin-btn edit-btn" title="Редактировать">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button onclick="delLesson(${l.id})" class="admin-btn del-btn" title="Удалить">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </button>
            </div>
          ` : ''}
        </td>
        <td class="col-hw">${l.homework ? l.homework : '<span style="color: #d35400; font-weight: bold;">—</span>'}</td>
      </tr>`;
    });
    html += `</tbody></table>`;
    card.innerHTML = html;
  }
  container.appendChild(card);

  DAYS.forEach((_, i) => {
    const dot = document.createElement('span');
    dot.style.cssText = `display:inline-block; width:10px; height:10px; border-radius:50%; margin:0 5px; background:${i === currentDayIndex ? '#3498db' : '#ccc'}; transition: 0.3s;`;
    dots.appendChild(dot);
  });
}

// ЛОГИКА СВАЙПОВ
let touchStartX = 0;
let touchEndX = 0;
const swipeContainer = document.getElementById('schedule-container');

swipeContainer.addEventListener('touchstart', e => {
  touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

swipeContainer.addEventListener('touchend', e => {
  touchEndX = e.changedTouches[0].screenX;
  handleSwipe();
}, { passive: true });

function handleSwipe() {
  const threshold = 50;
  if (touchEndX < touchStartX - threshold) {
    if (currentDayIndex < DAYS.length - 1) {
      currentDayIndex++;
      renderDay();
    }
  }
  if (touchEndX > touchStartX + threshold) {
    if (currentDayIndex > 0) {
      currentDayIndex--;
      renderDay();
    }
  }
}

// МОДАЛКИ
function openLogin() { document.getElementById('login-modal').style.display = 'flex'; }
function closeLogin() { document.getElementById('login-modal').style.display = 'none'; }

function openAddForm() { 
  editingLessonId = null;
  document.querySelector('#add-modal h2').textContent = 'Новый урок';
  document.getElementById('s-day').value = DAYS[currentDayIndex];
  document.getElementById('s-num').value = '';
  document.getElementById('s-subject').value = '';
  document.getElementById('s-room').value = '';
  document.getElementById('s-hw').value = '';
  document.getElementById('add-modal').style.display = 'flex'; 
}

function closeAddForm() { 
  document.getElementById('add-modal').style.display = 'none'; 
  editingLessonId = null;
}

function editLesson(id) {
  const lesson = scheduleData.find(l => l.id === id);
  if (!lesson) return;

  editingLessonId = id;
  document.querySelector('#add-modal h2').textContent = 'Редактировать урок';
  
  document.getElementById('s-day').value = lesson.day;
  document.getElementById('s-num').value = lesson.lesson_num;
  document.getElementById('s-subject').value = lesson.subject;
  document.getElementById('s-room').value = lesson.room || '';
  document.getElementById('s-hw').value = lesson.homework || '';
  
  document.getElementById('add-modal').style.display = 'flex';
}

async function login() {
  const username = document.getElementById('login-user').value;
  const password = document.getElementById('login-pass').value;
  const r = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (r.ok) {
    isAdmin = true;
    closeLogin();
    document.getElementById('add-btn').style.display = 'flex';
    document.getElementById('logout-btn').style.display = 'block';
    renderDay();
  } else {
    document.getElementById('login-err').textContent = 'Неверный пароль';
  }
}

async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  isAdmin = false;
  document.getElementById('add-btn').style.display = 'none';
  document.getElementById('logout-btn').style.display = 'none';
  renderDay();
}

async function addLesson() {
  const day = document.getElementById('s-day').value;
  const lesson_num = +document.getElementById('s-num').value;
  const subject = document.getElementById('s-subject').value;
  const room = document.getElementById('s-room').value;
  const homework = document.getElementById('s-hw').value;
  if (!subject) return alert('Введите предмет');

  const url = editingLessonId ? '/api/schedule/' + editingLessonId : '/api/schedule';
  const method = editingLessonId ? 'PUT' : 'POST';

  await fetch(url, {
    method: method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ day, lesson_num, subject, room, homework })
  });

  closeAddForm();
  const newDayIndex = DAYS.indexOf(day);
  if (newDayIndex !== -1) currentDayIndex = newDayIndex;
  load();
}

async function delLesson(id) {
  if (!confirm('Удалить урок?')) return;
  await fetch('/api/schedule/' + id, { method: 'DELETE' });
  load();
}

function toggleTheme() {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  const icon = document.getElementById('theme-icon');
  
  if (isDark) {
    icon.innerHTML = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
  } else {
    icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
  }
  
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
}
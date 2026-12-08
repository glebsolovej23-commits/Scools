const DAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
let isAdmin = false;
let clickCount = 0;
let currentDayIndex = 0; // Индекс текущего дня (0 - Пн, 1 - Вт и т.д.)
let scheduleData = [];   // Храним все данные здесь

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
    document.getElementById('add-btn').style.display = 'block';
    document.getElementById('logout-btn').style.display = 'block';
  }
  load();
}
checkAuth();

async function load() {
  scheduleData = await fetch('/api/schedule').then(r => r.json());
  renderDay();
}

function renderDay() {
  const container = document.getElementById('schedule-container');
  const dots = document.getElementById('dots-container');
  container.innerHTML = '';
  dots.innerHTML = '';

  const day = DAYS[currentDayIndex];
  const lessons = scheduleData.filter(s => s.day === day).sort((a, b) => a.lesson_num - b.lesson_num);

  // Создаем карточку дня
  const card = document.createElement('div');
  card.className = 'day-card';
  
  if (!lessons.length) {
    card.innerHTML = `<div class="day-header">${day}</div><p style="text-align:center; padding:20px; color:#888;">Нет уроков</p>`;
  } else {
    let html = `<div class="day-header">${day}</div><table class="lessons-table"><tbody>`;
    lessons.forEach(l => {
      html += `<tr>
        <td class="col-num">${l.lesson_num}</td>
        <td class="col-subject">${l.subject} <small>${l.room ? 'каб. ' + l.room : ''}</small>
          ${isAdmin ? `<button onclick="delLesson(${l.id})" style="background:red; padding:2px 6px; font-size:.7rem; margin-left:5px;">❌</button>` : ''}
        </td>
        <td class="col-hw">${l.homework ? l.homework : '<span style="color: #d35400; font-weight: bold;">—</span>'}</td>
      </tr>`;
    });
    html += `</tbody></table>`;
    card.innerHTML = html;
  }
  container.appendChild(card);

  // Точки внизу (индикатор дня)
  DAYS.forEach((_, i) => {
    const dot = document.createElement('span');
    dot.style.cssText = `display:inline-block; width:10px; height:10px; border-radius:50%; margin:0 5px; background:${i === currentDayIndex ? '#3b6ea5' : '#ccc'}; transition: 0.3s;`;
    dots.appendChild(dot);
  });
}

// ==========================================
// ЛОГИКА СВАЙПОВ (ТАЧИ)
// ==========================================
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
  const threshold = 50; // Минимальная длина свайпа
  
  if (touchEndX < touchStartX - threshold) {
    // Свайп влево (следующий день)
    if (currentDayIndex < DAYS.length - 1) {
      currentDayIndex++;
      renderDay();
    }
  }
  
  if (touchEndX > touchStartX + threshold) {
    // Свайп вправо (предыдущий день)
    if (currentDayIndex > 0) {
      currentDayIndex--;
      renderDay();
    }
  }
}

// ==========================================
// МОДАЛКИ И ЛОГИКА
// ==========================================
function openLogin() { document.getElementById('login-modal').style.display = 'flex'; }
function closeLogin() { document.getElementById('login-modal').style.display = 'none'; }
function openAddForm() { document.getElementById('add-modal').style.display = 'flex'; }
function closeAddForm() { document.getElementById('add-modal').style.display = 'none'; }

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
    document.getElementById('add-btn').style.display = 'block';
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

  await fetch('/api/schedule', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ day, lesson_num, subject, room, homework })
  });
  
  closeAddForm();
  
  // Переключаемся на тот день, в который добавили урок
  const newDayIndex = DAYS.indexOf(day);
  if (newDayIndex !== -1) currentDayIndex = newDayIndex;
  
  load();
}

async function delLesson(id) {
  if (!confirm('Удалить урок?')) return;
  await fetch('/api/schedule/' + id, { method: 'DELETE' });
  load();
}
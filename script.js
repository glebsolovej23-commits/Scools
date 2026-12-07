const DAYS = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
let isAdmin = false;
let clickCount = 0;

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
  const schedule = await fetch('/api/schedule').then(r => r.json());
  const container = document.getElementById('schedule-container');
  container.innerHTML = '';

  DAYS.forEach(day => {
    const lessons = schedule.filter(s => s.day === day).sort((a, b) => a.lesson_num - b.lesson_num);
    if (!lessons.length) return;

    const card = document.createElement('div');
    card.className = 'day-card';
    let html = `<div class="day-header">${day}</div><table class="lessons-table"><tbody>`;
    lessons.forEach(l => {
      html += `<tr>
        <td class="col-num">${l.lesson_num}</td>
        <td class="col-subject">${l.subject} <small>${l.room ? 'каб. ' + l.room : ''}</small>
          ${isAdmin ? `<button onclick="delLesson(${l.id})" style="background:red; padding:2px 6px; font-size:.7rem; margin-left:5px;">❌</button>` : ''}
        </td>
        <td class="col-hw">${l.homework || '—'}</td>
      </tr>`;
    });
    html += `</tbody></table>`;
    card.innerHTML = html;
    container.appendChild(card);
  });

  if (!container.innerHTML) container.innerHTML = '<p style="text-align:center; color:#888;">Пока нет уроков</p>';
}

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
    load();
  } else {
    document.getElementById('login-err').textContent = 'Неверный пароль';
  }
}

async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  isAdmin = false;
  document.getElementById('add-btn').style.display = 'none';
  document.getElementById('logout-btn').style.display = 'none';
  load();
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
  load();
}

async function delLesson(id) {
  if (!confirm('Удалить урок?')) return;
  await fetch('/api/schedule/' + id, { method: 'DELETE' });
  load();
      } 

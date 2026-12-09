const express = require('express');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

// --- НАСТРОЙКИ БАЗЫ ДАННЫХ ---
const BIN_ID = '6b16e7229ae09061bb9e1116';
const API_KEY = '$2a$10$WHXWOAs9gpUcWa7E5MDR5.XMMk2S4JAh3srE9GQpfEpu5yGnX2oAu';
const JSONBIN_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

// Функция для чтения данных из облака
async function readData() {
  try {
    const res = await fetch(JSONBIN_URL + '/latest', {
      headers: { 'X-Master-Key': API_KEY }
    });
    const json = await res.json();

    if (json && json.record && json.record.schedule) {
      return json.record;
    }
    return { users: [{ username: 'admin', password: '20140306' }], schedule: [] };
  } catch (e) {
    console.error('Ошибка чтения:', e);
    return { users: [{ username: 'admin', password: '20140306' }], schedule: [] };
  }
}

// Функция для записи данных в облако
async function writeData(data) {
  try {
    await fetch(JSONBIN_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': API_KEY
      },
      body: JSON.stringify(data)
    });
  } catch (e) {
    console.error('Ошибка записи:', e);
  }
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'change-this-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use(express.static(__dirname));

// Вход
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const data = await readData();
  const user = data.users.find(u => u.username === username);

  if (!user || password !== user.password) {
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  }
  req.session.user = { username: user.username };
  res.json({ ok: true });
});

// Выход
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

// Проверка авторизации
app.get('/api/me', (req, res) => {
  res.json({ user: req.session.user || null });
});

// Получить расписание
app.get('/api/schedule', async (req, res) => {
  const data = await readData();
  res.json(data.schedule || []);
});

// Проверка на админа для изменений
function requireAuth(req, res, next) {
  if (req.session.user) return next();
  res.status(401).json({ error: 'Нет доступа' });
}

// Добавить урок
app.post('/api/schedule', requireAuth, async (req, res) => {
  const { day, lesson_num, subject, room, homework } = req.body;
  const data = await readData();
  const item = { id: Date.now(), day, lesson_num, subject, room, homework };

  if (!data.schedule) data.schedule = [];
  data.schedule.push(item);

  await writeData(data);
  res.json(item);
});

// Редактировать урок
app.put('/api/schedule/:id', requireAuth, async (req, res) => {
  const { day, lesson_num, subject, room, homework } = req.body;
  const data = await readData();
  
  if (!data.schedule) data.schedule = [];

  const lessonIndex = data.schedule.findIndex(s => String(s.id) === String(req.params.id));

  if (lessonIndex === -1) {
    return res.status(404).json({ error: 'Урок не найден' });
  }

  data.schedule[lessonIndex] = {
    ...data.schedule[lessonIndex],
    day,
    lesson_num,
    subject,
    room,
    homework
  };

  await writeData(data);
  res.json(data.schedule[lessonIndex]);
});

// Удалить урок
app.delete('/api/schedule/:id', requireAuth, async (req, res) => {
  const data = await readData();
  if (!data.schedule) data.schedule = [];

  data.schedule = data.schedule.filter(s => s.id != req.params.id);
  await writeData(data);
  res.json({ ok: true });
});

// Запуск
app.listen(PORT, '0.0.0.0', () => console.log(`🚀 http://localhost:${PORT}`));
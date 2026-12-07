const express = require('express');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const fs = require('fs');
const path = require('path');

const app = express();
const DATA_FILE = path.join(__dirname, 'data.json');
const PORT = process.env.PORT || 3000;

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [], schedule: [] }, null, 2));
}

function readData() { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
function writeData(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }

let data = readData();
if (!data.users.find(u => u.username === 'admin')) {
  data.users.push({ username: 'admin', password: bcrypt.hashSync('admin123', 10) });
  writeData(data);
  console.log('✅ Админ: admin / admin123');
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

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const data = readData();
  const user = data.users.find(u => u.username === username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  }
  req.session.user = { username: user.username };
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  res.json({ user: req.session.user || null });
});

app.get('/api/schedule', (req, res) => {
  res.json(readData().schedule);
});

function requireAuth(req, res, next) {
  if (req.session.user) return next();
  res.status(401).json({ error: 'Нет доступа' });
}

app.post('/api/schedule', requireAuth, (req, res) => {
  const { day, lesson_num, subject, room, homework } = req.body;
  const data = readData();
  const item = { id: Date.now(), day, lesson_num, subject, room, homework };
  data.schedule.push(item);
  writeData(data);
  res.json(item);
});

app.delete('/api/schedule/:id', requireAuth, (req, res) => {
  const data = readData();
  data.schedule = data.schedule.filter(s => s.id != req.params.id);
  writeData(data);
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => console.log(`🚀 http://localhost:${PORT}`)); 

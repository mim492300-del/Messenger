// Мессенджер: сервер и страница в одном файле. Библиотеки не нужны, только Node.js 18+.
// Запуск:  node server.js   →  откройте http://localhost:3000
// Переменные (необязательно): PORT, DATA_FILE (где хранить данные)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);

const PORT = process.env.PORT || 3000;
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

const PAGE = String.raw`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Мессенджер</title>
<style>
:root {
  --fog: #edf1f4; --paper: #ffffff; --ink: #16222e; --muted: #6b7a88; --line: #d8e0e6;
  --sea: #1d6f7a; --sea-ink: #ffffff; --buoy: #e4572e; --online: #2f9e5f;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
* { box-sizing: border-box; }
html, body { height: 100%; margin: 0; }
body { background: var(--fog); color: var(--ink); font-size: 16px; line-height: 1.4; }
button, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--sea); outline-offset: 2px; }
[hidden] { display: none !important; }

/* Вход */
#auth { min-height: 100dvh; display: grid; place-items: center; padding: 24px; background: var(--paper); }
.auth-card { width: min(100%, 340px); text-align: center; display: grid; gap: 16px; }
.auth-card form { display: grid; gap: 14px; }
.auth-card h1 { margin: 0; font-size: 1.6rem; }
.logo { width: 112px; height: 112px; border-radius: 50%; background: var(--sea); display: grid; place-items: center; margin: 0 auto; }
.logo svg { width: 56px; height: 56px; fill: #fff; }
.sub { margin: 0; color: var(--muted); }
.field { display: grid; gap: 4px; font-size: .9rem; color: var(--muted); text-align: left; }
.field input, .primary { background: var(--sea); color: var(--sea-ink); border: 0; border-radius: 10px; padding: 12px 16px; font-weight: 600; }
.link { background: none; border: 0; color: var(--sea); padding: 4px; text-align: left; }
.auth-card .link { text-align: center; }
.link:disabled { color: var(--muted); cursor: default; }
.hint { margin: 0; color: var(--muted); font-size: .85rem; }
.error { color: var(--buoy); margin: 0; min-height: 1.2em; font-size: .9rem; }

/* Приложение */
#app { height: 100dvh; display: grid; grid-template-columns: 340px 1fr; padding-top: env(safe-area-inset-top, 0px); }
#side { position: relative; background: var(--paper); border-right: 1px solid var(--line); display: flex; flex-direction: column; min-height: 0; }
.side-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px 8px; gap: 8px; }
.side-head strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#search { margin: 4px 16px 10px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--fog); }
#list, #contacts { list-style: none; margin: 0; padding: 0; }
.panel { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px)); }
#list button, #contacts button { width: 100%; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 2px 12px; text-align: left; background: none; border: 0; border-bottom: 1px solid var(--line); padding: 12px 16px; }
#list button:hover, #list button.on, #contacts button:hover { background: var(--fog); }
.name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.when { color: var(--muted); font-size: .8rem; }
.preview { color: var(--muted); font-size: .9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badge { background: var(--buoy); color: #fff; border-radius: 10px; min-width: 20px; padding: 0 6px; font-size: .78rem; text-align: center; align-self: center; }
.empty { color: var(--muted); padding: 20px 16px; }

#chat { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.chat-head { background: var(--paper); border-bottom: 1px solid var(--line); padding: 10px 16px; display: flex; align-items: center; gap: 10px; }
.chat-head .back { display: none; }
.who { display: grid; }
#status { font-size: .8rem; color: var(--muted); }
#status.on { color: var(--online); }
#banner { background: var(--buoy); color: #fff; text-align: center; padding: 6px; font-size: .9rem; }
#msgs { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 6px; }
.placeholder { margin: auto; color: var(--muted); text-align: center; padding: 20px; }
.msg { max-width: min(75%, 520px); padding: 8px 12px; border-radius: 14px 14px 14px 4px; background: var(--paper); border: 1px solid var(--line); align-self: flex-start; overflow-wrap: anywhere; white-space: pre-wrap; }
.msg.mine { align-self: flex-end; background: var(--sea); color: var(--sea-ink); border-color: var(--sea); border-radius: 14px 14px 4px 14px; }
.meta { display: block; font-size: .72rem; opacity: .7; text-align: right; white-space: normal; }
.mine .tick::before { content: " ✓"; }
.mine.read .tick::before { content: " ✓✓"; }
#composer { display: flex; gap: 8px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px)); background: var(--paper); border-top: 1px solid var(--line); align-items: flex-end; }
#text { flex: 1; resize: none; max-height: 140px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--fog); }

#tabs { position: absolute; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); display: flex; gap: 2px; padding: 6px; background: #222c3a; border-radius: 34px; box-shadow: 0 8px 24px rgba(0,0,0,.28); }
#tabs button { flex: 1; min-width: 0; display: grid; justify-items: center; gap: 2px; background: none; border: 0; border-radius: 28px; padding: 8px 2px 6px; color: #fff; font-size: .74rem; font-weight: 600; }
#tabs button[aria-current="page"] { background: rgba(90,169,255,.2); color: #5aa9ff; }
#tabs svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.ava { width: 26px; height: 26px; border-radius: 50%; background: var(--sea); color: #fff; display: grid; place-items: center; font-size: .8rem; font-weight: 700; }
.ava.big { width: 96px; height: 96px; font-size: 2.4rem; }
.ava.row { width: 46px; height: 46px; font-size: 1.15rem; }
#list .ava.row, #contacts .ava.row { grid-row: span 2; }
#contacts .preview { grid-column: 2; }
.lotto { display: grid; gap: 12px; justify-items: center; width: 100%; max-width: 320px; }
.lotto .sub { margin: 0; color: var(--muted); font-size: .9rem; }
#reels { display: flex; gap: 6px; padding: 10px; background: #222c3a; border-radius: 16px; border: 2px solid transparent; }
#reels.won { border-color: #f2c14e; box-shadow: 0 0 18px rgba(242,193,78,.45); }
.reel { width: 34px; height: 52px; display: grid; place-items: center; background: #0f171f; color: #fff; border-radius: 8px; font-size: 1.7rem; font-weight: 700; font-variant-numeric: tabular-nums; transition: transform .2s; }
#reels.won .reel { color: #f2c14e; }
.reel.stop { transform: scale(1.18); }
.primary:disabled { opacity: .6; cursor: default; }
.ava.saved { background: linear-gradient(#8ec5f7, #5aa4e6); }
.ava.saved svg { width: 24px; height: 24px; fill: none; stroke: #fff; stroke-width: 2.2; stroke-linejoin: round; }
#msgs.saved .tick { display: none; }
.prof { display: grid; justify-items: center; gap: 10px; padding: 32px 16px; text-align: center; }
.prof strong { font-size: 1.2rem; }
.set { padding: 8px 16px; display: grid; gap: 12px; }
.set select { padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--fog); color: var(--ink); font-size: 1rem; }
@media (max-width: 720px) {
  #app { grid-template-columns: 1fr; }
  #chat { display: none; }
  #app.chat-open #side { display: none; }
  #app.chat-open #chat { display: flex; }
  .chat-head .back { display: inline-block; }
  .msg { max-width: 85%; }
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { color-scheme: dark; --fog: #0f171f; --paper: #17222d; --ink: #e8eef3; --muted: #8fa0ae; --line: #2a3945; --sea: #2a8f9c; }
}
:root[data-theme="dark"] { color-scheme: dark; --fog: #0f171f; --paper: #17222d; --ink: #e8eef3; --muted: #8fa0ae; --line: #2a3945; --sea: #2a8f9c; }
#banner { position: fixed; top: 0; left: 0; right: 0; z-index: 5; padding-top: calc(6px + env(safe-area-inset-top, 0px)); }
</style>
</head>
<body>

<main id="auth" hidden>
  <section class="auth-card">
    <div class="logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 3.5 2.5 11.2l5.5 3.3.7 4.9 3.3-3.2 5.7 4.3z"/></svg></div>
    <form id="authForm">
      <h1 id="authTitle">Вход</h1>
      <p class="sub">Номер телефона не нужен: достаточно имени и пароля.</p>
      <label class="field">Имя
        <input id="name" autocomplete="username" minlength="2" maxlength="30" required>
      </label>
      <label class="field">Пароль
        <input id="password" type="password" autocomplete="current-password" minlength="6" maxlength="72" required>
      </label>
      <p class="error" id="authError" role="alert"></p>
      <button class="primary" id="authSubmit">Войти</button>
      <button type="button" class="link" id="authSwitch">Создать аккаунт</button>
    </form>
  </section>
</main>

<div id="banner" hidden>Нет соединения. Подключаемся заново…</div>
<div id="app" hidden>
  <aside id="side">
    <div class="side-head"><strong id="tabTitle">Чаты</strong></div>
    <div class="panel" id="p-chats">
      <input id="search" type="search" placeholder="Поиск по имени или номеру" aria-label="Поиск пользователей">
      <ul id="list"></ul>
    </div>
    <div class="panel" id="p-contacts" hidden><ul id="contacts"></ul></div>
    <div class="panel" id="p-settings" hidden>
      <div class="set">
        <label class="field">Тема
          <select id="theme"><option value="auto">Как в системе</option><option value="light">Светлая</option><option value="dark">Тёмная</option></select>
        </label>
      </div>
    </div>
    <div class="panel" id="p-profile" hidden>
      <div class="prof">
        <span class="ava big" id="bigAva"></span>
        <strong id="meName"></strong>
        <div class="lotto">
          <p class="sub" id="lottoHint"></p>
          <div id="reels" aria-live="polite"></div>
          <button class="primary" id="spin">Крутить</button>
        </div>
        <button class="link" id="logout">Выйти</button>
      </div>
    </div>
    <nav id="tabs" aria-label="Разделы">
      <button data-tab="chats" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12 7.7L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 21 11.5z"/></svg>Чаты</button>
      <button data-tab="contacts"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.2 18.2c1.2-2.2 3.2-3.2 5.8-3.2s4.6 1 5.8 3.2"/></svg>Контакты</button>
      <button data-tab="settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l2-1.5-2-3.4-2.4.9a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.6 7.6 0 0 0 7 6.5l-2.4-.9-2 3.4 2 1.5a7.7 7.7 0 0 0 0 3l-2 1.5 2 3.4 2.4-.9a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4.9 2-3.4z"/></svg>Настройки</button>
      <button data-tab="profile"><span class="ava" id="navAva"></span>Профиль</button>
    </nav>
  </aside>
  <section id="chat">
    <div class="chat-head" id="chatHead" hidden>
      <button class="link back" id="back" aria-label="Назад к чатам">‹ Чаты</button>
      <div class="who"><strong id="peerName"></strong><span id="status"></span></div>
    </div>
    <div id="msgs"><p class="placeholder">Выберите чат или найдите человека по имени.</p></div>
    <form id="composer" hidden>
      <textarea id="text" rows="1" maxlength="4000" placeholder="Сообщение" aria-label="Сообщение"></textarea>
      <button class="primary">Отправить</button>
    </form>
  </section>
</div>

<script>
const $ = (s) => document.querySelector(s);
function safeStore(kind) {
  try { const st = window[kind]; st.setItem('t', '1'); st.removeItem('t'); return st; }
  catch {
    const m = {};
    return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
  }
}
const local = safeStore('localStorage');
let token = local.getItem('token');
let me = null, convs = [], active = null, online = new Set();
let typingFrom = null, typingTimer, lastTyping = 0;
let ws, retry = 0, searchTimer, registerMode = false;

function h(tag, props = {}, ...kids) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
}
const fmtTime = (t) => new Date(t).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
const fmtWhen = (t) => {
  const d = new Date(t), today = new Date();
  return d.toDateString() === today.toDateString() ? fmtTime(t) : d.toLocaleDateString('ru', { day: 'numeric', month: 'short' });
};
const fmtNum = (n) => n.slice(0, 3) + '-' + n.slice(3, 5) + '-' + n.slice(5);

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token && !path.startsWith('/api/login')) { logout(); throw new Error('Сессия истекла'); }
  if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}

// ---------- Вход ----------
function setMode(reg) {
  registerMode = reg;
  $('#authTitle').textContent = reg ? 'Регистрация' : 'Вход';
  $('#authSubmit').textContent = reg ? 'Создать аккаунт' : 'Войти';
  $('#authSwitch').textContent = reg ? 'У меня уже есть аккаунт' : 'Создать аккаунт';
  $('#password').autocomplete = reg ? 'new-password' : 'current-password';
  $('#authError').textContent = '';
}
$('#authSwitch').onclick = () => setMode(!registerMode);
$('#authForm').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const d = await api(registerMode ? '/api/register' : '/api/login', {
      method: 'POST',
      body: JSON.stringify({ username: $('#name').value.trim(), password: $('#password').value }),
    });
    token = d.token; me = d.user;
    local.setItem('token', token);
    $('#password').value = '';
    start();
  } catch (err) { $('#authError').textContent = err.message; }
};
function logout() {
  if (ws) { ws.onclose = null; ws.close(); }
  token = me = active = null; convs = [];
  local.removeItem('token');
  $('#banner').hidden = true;
  $('#app').hidden = true; $('#auth').hidden = false;
  $('#app').classList.remove('chat-open');
}
$('#logout').onclick = logout;

// ---------- Список чатов ----------
const SAVED = 'Избранное';
const BOOKMARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>';
function avatar(name, saved) {
  const el = h('span', { className: 'ava row' + (saved ? ' saved' : '') });
  if (saved) el.innerHTML = BOOKMARK; else el.textContent = name.trim().charAt(0).toUpperCase();
  return el;
}
function renderList(items, isSearch = false) {
  const ul = $('#list');
  ul.replaceChildren();
  // «Избранное» (чат с самим собой) всегда первым
  const rows = isSearch ? items : [
    items.find((c) => c.id === me.id) || { id: me.id, username: me.username, unread: 0 },
    ...items.filter((c) => c.id !== me.id),
  ];
  for (const c of rows) {
    const saved = c.id === me.id;
    const name = saved ? SAVED : c.username;
    const preview = c.last_body
      ? (c.last_sender === me.id && !saved ? 'Вы: ' : '') + c.last_body
      : (saved ? 'Заметки и сообщения для себя' : (c.num ? '№ ' + fmtNum(c.num) : ''));
    const btn = h('button', { className: active && active.id === c.id ? 'on' : '' },
      avatar(name, saved),
      h('span', { className: 'name', textContent: name }),
      h('span', { className: 'when', textContent: c.last_at ? fmtWhen(c.last_at) : '' }),
      h('span', { className: 'preview', textContent: preview }),
      c.unread ? h('span', { className: 'badge', textContent: c.unread }) : h('span'),
    );
    btn.onclick = () => { $('#search').value = ''; openChat({ id: c.id, username: name }); renderList(convs); };
    ul.append(h('li', {}, btn));
  }
  if (isSearch && !items.length) ul.append(h('li', { className: 'empty', textContent: 'Никого не найдено' }));
  if (!isSearch && rows.length === 1) ul.append(h('li', { className: 'empty', textContent: 'Других переписок пока нет. Найдите человека по имени или номеру.' }));
}
async function loadConvs() { convs = await api('/api/conversations'); if (!$('#search').value) renderList(convs); }

$('#search').oninput = (e) => {
  clearTimeout(searchTimer);
  const term = e.target.value.trim();
  if (!term) return renderList(convs);
  searchTimer = setTimeout(async () => {
    try {
      const found = await api('/api/users?q=' + encodeURIComponent(term));
      if ($('#search').value.trim() === term) renderList(found, true);
    } catch {}
  }, 200);
};

// ---------- Чат ----------
function addMsg(m) {
  const mine = m.sender_id === me.id;
  const box = $('#msgs');
  box.querySelector('.placeholder')?.remove();
  const el = h('div', { className: 'msg' + (mine ? ' mine' : '') + (m.read_at ? ' read' : '') },
    document.createTextNode(m.body),
    h('span', { className: 'meta' }, fmtTime(m.created_at), h('span', { className: 'tick' })),
  );
  const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80 || mine;
  box.append(el);
  if (stick) box.scrollTop = box.scrollHeight;
}

function updateStatus() {
  if (!active) return;
  const s = $('#status');
  if (active.id === me.id) { s.textContent = 'Сообщения для себя'; s.className = ''; return; }
  const isTyping = typingFrom === active.id;
  s.textContent = isTyping ? 'печатает…' : online.has(active.id) ? 'в сети' : 'не в сети';
  s.className = isTyping || online.has(active.id) ? 'on' : '';
}

async function openChat(peer) {
  active = peer;
  $('#app').classList.add('chat-open');
  $('#chatHead').hidden = false; $('#composer').hidden = false;
  $('#peerName').textContent = peer.username;
  $('#msgs').className = peer.id === me.id ? 'saved' : '';
  $('#msgs').replaceChildren();
  updateStatus();
  try {
    const past = await api('/api/messages/' + peer.id);
    if (!active || active.id !== peer.id) return;
    if (peer.id === me.id && !past.length) $('#msgs').append(h('p', { className: 'placeholder', textContent: 'Здесь можно хранить заметки, ссылки и сообщения для себя.' }));
    past.forEach(addMsg);
    $('#msgs').scrollTop = $('#msgs').scrollHeight;
    markRead(peer.id);
  } catch (err) { $('#msgs').append(h('p', { className: 'placeholder', textContent: err.message })); }
  $('#text').focus();
}

function markRead(peerId) {
  wsSend({ type: 'read', peer: peerId });
  const c = convs.find((x) => x.id === peerId);
  if (c && c.unread) { c.unread = 0; if (!$('#search').value) renderList(convs); }
}

$('#back').onclick = () => { $('#app').classList.remove('chat-open'); active = null; renderList(convs); };

$('#composer').onsubmit = (e) => {
  e.preventDefault();
  const body = $('#text').value.trim();
  if (!body || !active || !wsSend({ type: 'message', to: active.id, body })) return;
  $('#text').value = ''; autosize();
};
$('#text').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#composer').requestSubmit(); }
};
$('#text').oninput = () => {
  autosize();
  if (active && active.id !== me.id && Date.now() - lastTyping > 2000) { lastTyping = Date.now(); wsSend({ type: 'typing', to: active.id }); }
};
function autosize() { const t = $('#text'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 140) + 'px'; }

// ---------- Соединение с сервером ----------
function wsSend(obj) {
  if (!ws || ws.readyState !== 1) return false;
  ws.send(JSON.stringify(obj));
  return true;
}
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws?token=' + encodeURIComponent(token));
  ws.onopen = async () => {
    const wasDown = retry > 0;
    retry = 0; $('#banner').hidden = true;
    if (wasDown) { await loadConvs().catch(() => {}); if (active) openChat(active); }
  };
  ws.onclose = (e) => {
    if (!token) return;
    if (e.code === 4401) return logout();
    $('#banner').hidden = false;
    setTimeout(connect, Math.min(1000 * 2 ** retry++, 15000));
  };
  ws.onmessage = (e) => handle(JSON.parse(e.data));
}

function handle(d) {
  if (d.type === 'message') {
    const m = d.message, incoming = m.sender_id !== me.id;
    const pid = incoming ? m.sender_id : m.recipient_id;
    let c = convs.find((x) => x.id === pid);
    if (!c) convs.push(c = { id: pid, username: incoming ? m.sender_name : m.recipient_name, unread: 0 });
    Object.assign(c, { last_body: m.body, last_at: m.created_at, last_sender: m.sender_id });
    const open = active && active.id === pid;
    if (incoming && !open) c.unread++;
    convs.sort((a, b) => b.last_at - a.last_at);
    if (!$('#search').value) renderList(convs);
    if (open) { addMsg(m); if (incoming) markRead(pid); }
  } else if (d.type === 'typing') {
    typingFrom = d.from; updateStatus();
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => { typingFrom = null; updateStatus(); }, 3000);
  } else if (d.type === 'read') {
    if (active && active.id === d.by) document.querySelectorAll('.msg.mine:not(.read)').forEach((el) => el.classList.add('read'));
  } else if (d.type === 'read_self') {
    const c = convs.find((x) => x.id === d.peer);
    if (c && c.unread) { c.unread = 0; if (!$('#search').value) renderList(convs); }
  } else if (d.type === 'presence') {
    d.online ? online.add(d.userId) : online.delete(d.userId); updateStatus();
  } else if (d.type === 'online') {
    online = new Set(d.ids); updateStatus();
  } else if (d.type === 'error') {
    alert(d.error);
  }
}

// ---------- Вкладки внизу ----------
const TABS = { chats: 'Чаты', contacts: 'Контакты', settings: 'Настройки', profile: 'Профиль' };
function showTab(id) {
  for (const k in TABS) $('#p-' + k).hidden = k !== id;
  document.querySelectorAll('#tabs button').forEach((b) => (b.dataset.tab === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  $('#tabTitle').textContent = TABS[id];
  if (id === 'contacts') renderContacts();
}
document.querySelectorAll('#tabs button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
async function renderContacts() {
  const ul = $('#contacts');
  let users = [];
  try { users = await api('/api/users?q='); } catch {}
  ul.replaceChildren();
  if (!users.length) { ul.append(h('li', { className: 'empty', textContent: 'Пока здесь никого нет. Отправьте друзьям ссылку на этот сайт, и они появятся здесь после регистрации.' })); return; }
  for (const u of users) {
    const btn = h('button', {}, avatar(u.username, false), h('span', { className: 'name', textContent: u.username }), h('span', { className: 'preview', textContent: u.num ? '№ ' + fmtNum(u.num) : '' }));
    btn.onclick = () => { showTab('chats'); openChat({ id: u.id, username: u.username }); renderList(convs); };
    ul.append(h('li', {}, btn));
  }
}
function applyTheme(v) {
  if (v === 'light' || v === 'dark') document.documentElement.dataset.theme = v;
  else delete document.documentElement.dataset.theme;
}
$('#theme').value = local.getItem('theme') || 'auto';
applyTheme($('#theme').value);
$('#theme').onchange = (e) => { local.setItem('theme', e.target.value); applyTheme(e.target.value); };

// ---------- Казино: розыгрыш номера ----------
const reels = [...Array(7)].map(() => h('span', { className: 'reel', textContent: '?' }));
$('#reels').append(...reels);
function renderLotto() {
  const n = me.num;
  reels.forEach((r, i) => (r.textContent = n ? n[i] : '?'));
  $('#reels').classList.toggle('won', !!n);
  $('#spin').hidden = !!n;
  $('#lottoHint').textContent = n
    ? 'Это ваш номер навсегда. Назовите его друзьям, и они найдут вас в поиске.'
    : 'Крутите барабан один раз. Какой номер выпадет, с таким вы и будете общаться.';
}
$('#spin').onclick = async () => {
  if (me.num) return;
  $('#spin').disabled = true;
  try {
    me.num = (await api('/api/spin', { method: 'POST' })).num;
  } catch (err) { $('#lottoHint').textContent = err.message; $('#spin').disabled = false; return; }
  const n = me.num;
  $('#reels').classList.remove('won');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { $('#spin').disabled = false; renderLotto(); return; }
  reels.forEach((r, i) => {
    const t = setInterval(() => (r.textContent = Math.floor(Math.random() * 10)), 60);
    setTimeout(() => {
      clearInterval(t);
      r.textContent = n[i];
      r.classList.add('stop');
      setTimeout(() => r.classList.remove('stop'), 200);
      if (i === reels.length - 1) { $('#spin').disabled = false; renderLotto(); }
    }, 900 + i * 380);
  });
};

// ---------- Старт ----------
async function start() {
  $('#auth').hidden = true; $('#app').hidden = false;
  $('#meName').textContent = me.username;
  const ini = me.username.trim().charAt(0).toUpperCase();
  $('#navAva').textContent = ini; $('#bigAva').textContent = ini;
  renderLotto();
  showTab('chats');
  try { await loadConvs(); } catch {}
  connect();
}
if (token) {
  api('/api/me').then((u) => { me = u; start(); }).catch(() => { $('#auth').hidden = false; });
} else {
  $('#auth').hidden = false;
}
</script>
</body>
</html>
`;

// ---------- Данные (файл JSON) ----------
let db = { users: [], messages: [], next: 1, secret: crypto.randomBytes(32).toString('hex') };
try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
let timer;
function writeNow() {
  try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); }
  catch (e) { console.error('Не удалось сохранить данные:', e.message); }
}
const save = () => { clearTimeout(timer); timer = setTimeout(writeNow, 300); };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { writeNow(); process.exit(0); });
save();

const httpErr = (status, message) => Object.assign(new Error(message), { status });
const pub = (u) => ({ id: u.id, username: u.username, num: u.num || null });
const userById = (id) => db.users.find((u) => u.id === id);

// ---------- Пароли и токены ----------
async function hashPw(pw) {
  const salt = crypto.randomBytes(16);
  return salt.toString('hex') + ':' + (await scrypt(pw, salt, 32)).toString('hex');
}
async function checkPw(pw, stored) {
  const [salt, hash] = stored.split(':');
  const x = await scrypt(pw, Buffer.from(salt, 'hex'), 32);
  return crypto.timingSafeEqual(x, Buffer.from(hash, 'hex'));
}
const hmac = (p) => crypto.createHmac('sha256', db.secret).update(p).digest('base64url');
const sign = (id) => {
  const p = Buffer.from(JSON.stringify({ id, exp: Date.now() + 30 * 864e5 })).toString('base64url');
  return p + '.' + hmac(p);
};
function verify(token) {
  try {
    const [p, s] = String(token).split('.');
    const ok = hmac(p);
    if (s.length !== ok.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(ok))) return null;
    const d = JSON.parse(Buffer.from(p, 'base64url'));
    return d.exp > Date.now() ? userById(d.id) || null : null;
  } catch { return null; }
}

const attempts = new Map();
setInterval(() => attempts.clear(), 15 * 60 * 1000).unref();
function limit(req) {
  const ip = req.socket.remoteAddress;
  const n = (attempts.get(ip) || 0) + 1;
  attempts.set(ip, n);
  if (n > 30) throw httpErr(429, 'Слишком много попыток. Попробуйте позже.');
}

// ---------- Запросы к данным ----------
function conversations(me) {
  const map = new Map();
  for (const m of db.messages) {
    if (m.sender_id !== me.id && m.recipient_id !== me.id) continue;
    const pid = m.sender_id === me.id ? m.recipient_id : m.sender_id;
    let c = map.get(pid);
    if (!c) { const u = userById(pid); c = { id: pid, username: u ? u.username : '?', num: u && u.num, unread: 0 }; map.set(pid, c); }
    Object.assign(c, { last_body: m.body, last_at: m.created_at, last_sender: m.sender_id });
    if (m.recipient_id === me.id && !m.read_at) c.unread++;
  }
  return [...map.values()].sort((a, b) => b.last_at - a.last_at);
}
const history = (me, peer) => db.messages
  .filter((m) => (m.sender_id === me.id && m.recipient_id === peer) || (m.sender_id === peer && m.recipient_id === me.id))
  .slice(-200);
function searchUsers(me, q) {
  const t = q.toLowerCase().trim(), d = q.replace(/\D/g, '');
  return db.users
    .filter((u) => u.id !== me.id && (!t || u.lc.includes(t) || (d.length >= 3 && (u.num || '').includes(d))))
    .sort((a, b) => a.lc.localeCompare(b.lc, 'ru'))
    .slice(0, 100).map(pub);
}

// ---------- HTTP ----------
const send = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};
const readBody = (req) => new Promise((ok, no) => {
  let s = '';
  req.on('data', (c) => { s += c; if (s.length > 10240) { req.destroy(); no(httpErr(413, 'Слишком большой запрос')); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { no(httpErr(400, 'Некорректный запрос')); } });
});

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x'), p = url.pathname, m = req.method;
    if (m === 'GET' && p === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(PAGE);
    }
    if (!p.startsWith('/api/')) throw httpErr(404, 'Не найдено');

    if (m === 'POST' && (p === '/api/register' || p === '/api/login')) {
      limit(req);
      const { username, password } = await readBody(req);
      if (typeof username !== 'string' || typeof password !== 'string') throw httpErr(400, 'Введите имя и пароль');
      const name = username.trim().replace(/\s+/g, ' '), lc = name.toLowerCase();
      if (p === '/api/register') {
        if (!/^[\p{L}\p{N}_ ]{2,30}$/u.test(name)) throw httpErr(400, 'Имя: 2–30 символов, буквы, цифры, пробел и _');
        if (password.length < 6 || password.length > 72) throw httpErr(400, 'Пароль: от 6 до 72 символов');
        if (db.users.some((u) => u.lc === lc)) throw httpErr(409, 'Это имя уже занято');
        const pw = await hashPw(password);
        if (db.users.some((u) => u.lc === lc)) throw httpErr(409, 'Это имя уже занято');
        const u = { id: db.next++, username: name, lc, pw, num: null, created: Date.now() };
        db.users.push(u); save();
        return send(res, 200, { token: sign(u.id), user: pub(u) });
      }
      const u = db.users.find((x) => x.lc === lc);
      if (!u || !(await checkPw(password, u.pw))) throw httpErr(401, 'Неверное имя или пароль');
      return send(res, 200, { token: sign(u.id), user: pub(u) });
    }

    const me = verify((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (!me) throw httpErr(401, 'Войдите в аккаунт');

    if (m === 'GET' && p === '/api/me') return send(res, 200, pub(me));
    if (m === 'GET' && p === '/api/users') return send(res, 200, searchUsers(me, url.searchParams.get('q') || ''));
    if (m === 'GET' && p === '/api/conversations') return send(res, 200, conversations(me));
    if (m === 'GET' && p.startsWith('/api/messages/')) {
      const peer = Number(p.split('/')[3]);
      if (!Number.isInteger(peer)) throw httpErr(400, 'Некорректный собеседник');
      return send(res, 200, history(me, peer));
    }
    if (m === 'POST' && p === '/api/spin') {
      if (!me.num) {
        const taken = new Set(db.users.map((u) => u.num));
        let n;
        do { n = String(1000000 + (crypto.randomBytes(4).readUInt32BE() % 9000000)); } while (taken.has(n));
        me.num = n; save();
      }
      return send(res, 200, { num: me.num });
    }
    throw httpErr(404, 'Не найдено');
  } catch (e) {
    if (!e.status) console.error(e);
    send(res, e.status || 500, { error: e.status ? e.message : 'Ошибка сервера' });
  }
});

// ---------- WebSocket (собственная реализация RFC 6455) ----------
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const sockets = new Map(); // userId -> Set<conn>

function frame(data, opcode = 0x1) {
  const payload = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const len = payload.length;
  let head;
  if (len < 126) head = Buffer.from([0x80 | opcode, len]);
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([head, payload]);
}
const closeFrame = (code) => frame(Buffer.from([code >> 8, code & 255]), 0x8);

const push = (conn, obj) => { if (!conn.socket.destroyed) conn.socket.write(frame(JSON.stringify(obj))); };
const sendToUser = (id, obj) => sockets.get(id)?.forEach((c) => push(c, obj));
const broadcast = (obj) => sockets.forEach((set) => set.forEach((c) => push(c, obj)));

server.on('upgrade', (req, socket) => {
  const url = new URL(req.url, 'http://x');
  const key = req.headers['sec-websocket-key'];
  const origin = req.headers.origin;
  let badOrigin = false;
  try { badOrigin = !!origin && new URL(origin).host !== req.headers.host; } catch { badOrigin = true; }
  if (url.pathname !== '/ws' || !key || badOrigin) { socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); return; }

  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + GUID).digest('base64') + '\r\n\r\n');
  socket.setNoDelay(true);
  socket.on('error', () => socket.destroy());

  const user = verify(url.searchParams.get('token'));
  if (!user) { socket.end(closeFrame(4401)); return; }

  const conn = { socket, user, alive: true, sentAt: [] };
  if (!sockets.has(user.id)) sockets.set(user.id, new Set());
  const mine = sockets.get(user.id);
  mine.add(conn);
  if (mine.size === 1) broadcast({ type: 'presence', userId: user.id, online: true });
  push(conn, { type: 'online', ids: [...sockets.keys()] });

  let buf = Buffer.alloc(0), parts = [];
  socket.on('data', (chunk) => {
    conn.alive = true;
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80, op = buf[0] & 0x0f, masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (!masked || len > 16384) return socket.destroy();
      if (buf.length < off + 4 + len) return;
      const mask = buf.subarray(off, off + 4);
      const data = Buffer.from(buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
      buf = buf.subarray(off + 4 + len);
      if (op === 0x8) { socket.end(closeFrame(1000)); return; }
      if (op === 0x9) { socket.write(frame(data, 0xA)); continue; }
      if (op === 0xA) continue;
      parts.push(data);
      if (fin) { const text = Buffer.concat(parts).toString('utf8'); parts = []; onText(conn, text); }
    }
  });
  socket.on('close', () => {
    mine.delete(conn);
    if (!mine.size) { sockets.delete(user.id); broadcast({ type: 'presence', userId: user.id, online: false }); }
  });
});

function onText(conn, text) {
  const me = conn.user;
  let d;
  try { d = JSON.parse(text); } catch { return; }
  if (d.type === 'message') {
    const now = Date.now();
    conn.sentAt = conn.sentAt.filter((t) => now - t < 10000);
    if (conn.sentAt.length >= 20) return push(conn, { type: 'error', error: 'Слишком часто. Подождите немного.' });
    conn.sentAt.push(now);
    const body = typeof d.body === 'string' ? d.body.trim() : '';
    const to = Number(d.to), peer = userById(to);
    if (!body || body.length > 4000 || !peer) return;
    const message = {
      id: db.next++, sender_id: me.id, recipient_id: to, body, created_at: now,
      read_at: to === me.id ? now : null, // «Избранное»: сообщение сразу прочитано
    };
    db.messages.push(message); save();
    const out = { ...message, sender_name: me.username, recipient_name: peer.username };
    sendToUser(me.id, { type: 'message', message: out });
    if (to !== me.id) sendToUser(to, { type: 'message', message: out });
  } else if (d.type === 'typing') {
    const to = Number(d.to);
    if (Number.isInteger(to) && to !== me.id) sendToUser(to, { type: 'typing', from: me.id });
  } else if (d.type === 'read') {
    const peer = Number(d.peer), at = Date.now();
    if (!Number.isInteger(peer)) return;
    let changed = false;
    for (const m of db.messages) if (m.sender_id === peer && m.recipient_id === me.id && !m.read_at) { m.read_at = at; changed = true; }
    if (changed) { save(); sendToUser(peer, { type: 'read', by: me.id }); }
    sendToUser(me.id, { type: 'read_self', peer });
  }
}

setInterval(() => {
  sockets.forEach((set) => set.forEach((c) => {
    if (!c.alive) return c.socket.destroy();
    c.alive = false;
    c.socket.write(frame('', 0x9));
  }));
}, 30000).unref();

server.listen(PORT, () => console.log('Мессенджер запущен: http://localhost:' + PORT));

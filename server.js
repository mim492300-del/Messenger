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
const STARTER = 5000; // стартовые звёзды новому аккаунту (для проверки)
const MARKET = { 'blue-gift': { name: 'Синий подарок', price: 2000 } };
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

const PAGE = String.raw`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1d6f7a">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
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
.adm { color: #e0281e; font-weight: 800; font-size: .72em; letter-spacing: .05em; margin-left: 6px; }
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
.ava.ghost { background: var(--line); }
.primary.danger { background: var(--buoy); }
.ava.big { width: 96px; height: 96px; font-size: 2.4rem; }
.ava.img { background-size: cover; background-position: center; background-repeat: no-repeat; }
#bigAva { cursor: pointer; }
.editbox { display: grid; justify-items: center; gap: 10px; width: 100%; }
.editbtns { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; }
.nameform { display: grid; gap: 8px; width: 100%; max-width: 320px; }
.nameform input { padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--fog); text-align: center; }
.nameform .btns { display: flex; gap: 8px; align-items: center; justify-content: center; }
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
.menu { width: 100%; max-width: 320px; display: grid; background: var(--paper); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }
.menu button { display: flex; align-items: center; gap: 12px; padding: 14px 16px; background: none; border: 0; border-bottom: 1px solid var(--line); text-align: left; font-size: 1rem; }
.menu button:last-child { border-bottom: 0; }
.menu em { margin-left: auto; font-style: normal; color: var(--muted); }
.market { padding: 8px 16px; display: grid; gap: 12px; justify-items: start; }
.bal { margin: 0; font-size: 1.05rem; }
.gift { width: 100%; background: var(--paper); border: 1px solid var(--line); border-radius: 16px; padding: 12px; display: grid; gap: 8px; justify-items: center; text-align: center; }
.gift img { width: 100%; max-width: 260px; height: auto; border-radius: 12px; background: #000; display: block; }
.price { font-weight: 700; font-size: 1.15rem; }
.gift .primary { width: 100%; }
.gift .sub { margin: 0; color: var(--muted); font-size: .9rem; min-height: 1.2em; }
.mygifts { width: 100%; max-width: 320px; display: grid; gap: 8px; text-align: left; }
.mg-title { margin: 0; font-weight: 600; }
.mg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); gap: 10px; }
.mg-item { display: grid; justify-items: center; gap: 4px; font-size: .78rem; text-align: center; color: var(--muted); }
.mg-item img { width: 100%; max-width: 88px; height: auto; aspect-ratio: 1; border-radius: 12px; background: #000; object-fit: cover; }
.gbtn { background: none; border: 0; font-size: 1.6rem; line-height: 1; padding: 6px 4px; align-self: center; }
.gift-msg { align-self: center; display: grid; justify-items: center; gap: 4px; text-align: center; padding: 12px 16px; border-radius: 16px; background: var(--paper); border: 1px solid var(--line); max-width: 240px; margin: 6px 0; }
.gift-msg img { width: 120px; height: 120px; border-radius: 12px; background: #000; object-fit: cover; display: block; }
.gift-msg .sub { margin: 0; font-size: .85rem; }
.gift-msg .meta { text-align: center; color: var(--muted); }
#giftSheet, #userSheet, #chSheet { position: fixed; inset: 0; z-index: 10; background: rgba(0,0,0,.5); display: flex; align-items: flex-end; justify-content: center; }
.sheet { width: min(100%, 480px); max-height: 85dvh; overflow-y: auto; background: var(--paper); border-radius: 20px 20px 0 0; padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px)); display: grid; gap: 12px; }
.sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.sheet-head strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sheet-grid { display: grid; gap: 12px; }
.uprof { display: grid; justify-items: center; gap: 10px; text-align: center; padding: 8px 0 4px; }
.uprof .mygifts { max-width: none; }
.uprof .uname { font-size: 1.25rem; }
.who[role="button"], .ava.row { cursor: pointer; }
#chlist { list-style: none; margin: 0; padding: 0; }
#chlist button { width: 100%; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 2px 12px; text-align: left; background: none; border: 0; border-bottom: 1px solid var(--line); padding: 12px 16px; }
#chlist button:hover { background: var(--fog); }
#chlist .ava.row { grid-row: span 2; }
#chlist .preview { grid-column: 2 / 4; }
.chform { display: grid; gap: 10px; padding: 8px 16px 12px; }
.chform input, .chform textarea { padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--fog); }
#chJoin { margin-left: auto; }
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
        <div id="adminBox" hidden>
          <p class="mg-title">Админка</p>
          <label class="field">Ник (выберите из списка или впишите точно, как в мессенджере)<input id="admName" autocomplete="off" list="admUsers"></label>
          <datalist id="admUsers"></datalist>
          <label class="field">Новый пароль<input id="admPass" autocomplete="off"></label>
          <button type="button" class="primary" id="admReset">Сбросить пароль</button>
          <label class="field">Звёзды (можно с минусом)<input id="admStars" type="number" inputmode="numeric"></label>
          <button type="button" class="primary" id="admGive">Изменить звёзды</button>
          <button type="button" class="primary danger" id="admBan">Забанить</button>
          <button type="button" class="primary" id="admUnban">Разбанить</button>
          <div id="ownerBox" hidden style="display:grid;gap:12px">
            <p class="mg-title">Права админа</p>
            <button type="button" class="primary" id="admGrant">Дать админа</button>
            <button type="button" class="primary danger" id="admRevoke">Снять админа</button>
          </div>
          <p class="sub" id="admMsg"></p>
        </div>
      </div>
    </div>
    <div class="panel" id="p-profile" hidden>
      <div class="prof">
        <span class="ava big" id="bigAva" role="button" tabindex="0" aria-label="Сменить фото"></span>
        <strong id="meName"></strong>
        <button type="button" class="primary" id="editProfile" aria-expanded="false">✏️ Редактировать профиль</button>
        <div class="editbox" id="editBox" hidden>
        <div class="editbtns">
          <button type="button" class="link" id="avaChange">Сменить фото</button>
          <button type="button" class="link" id="avaRemove" hidden>Удалить фото</button>
          <button type="button" class="link" id="nameEdit">Изменить ник</button>
        </div>
        <input type="file" id="avaFile" accept="image/*" hidden>
        <p class="error" id="avaErr" role="alert"></p>
        <form id="nameForm" class="nameform" hidden>
          <input id="nameInput" minlength="2" maxlength="30" autocomplete="off" aria-label="Новый ник" required>
          <div class="btns"><button class="primary">Сохранить</button><button type="button" class="link" id="nameCancel">Отмена</button></div>
          <p class="error" id="nameErr" role="alert"></p>
        </form>
        </div>
        <div class="lotto">
          <p class="sub" id="lottoHint"></p>
          <div id="reels" aria-live="polite"></div>
          <button class="primary" id="spin">Крутить</button>
        </div>
        <div class="menu">
          <button data-go="market">🎁 Маркет <em id="giftCount"></em></button>
          <button data-go="channels">📢 Каналы</button>
          <button data-go="settings">⚙️ Настройки</button>
        </div>
        <div class="mygifts" id="myGifts" hidden>
          <p class="mg-title">Мои подарки</p>
          <div class="mg-grid" id="giftGrid"></div>
        </div>
        <button class="link" id="logout">Выйти</button>
      </div>
    </div>
    <div class="panel" id="p-channels" hidden>
      <div class="chform">
        <button type="button" class="link" id="chBack">‹ Профиль</button>
        <form id="chCreate" class="chform" style="padding:0">
          <strong>Создать канал</strong>
          <input id="chName" placeholder="Название канала" minlength="2" maxlength="40" required>
          <textarea id="chDesc" placeholder="Описание (необязательно)" maxlength="200" rows="2"></textarea>
          <button class="primary">Создать канал</button>
          <p class="error" id="chErr" role="alert"></p>
        </form>
        <input id="chSearch" type="search" placeholder="Поиск каналов" aria-label="Поиск каналов">
      </div>
      <ul id="chlist"></ul>
    </div>
    <div class="panel" id="p-market" hidden>
      <div class="market">
        <button class="link" id="marketBack">‹ Профиль</button>
        <p class="bal">Баланс: <strong id="stars"></strong> ⭐</p>
        <div class="gift">
          <img src="/gift-blue.jpg" alt="Синий подарок" width="260" height="260">
          <strong>Синий подарок</strong>
          <span class="price">2 000 ⭐</span>
          <button class="primary" id="buyGift">Купить</button>
          <p class="sub" id="giftMsg"></p>
        </div>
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
      <div class="who" id="peerBox" role="button" tabindex="0" aria-label="Открыть профиль"><strong id="peerName"></strong><span id="status"></span></div>
      <button type="button" class="link" id="chJoin" hidden></button>
    </div>
    <div id="msgs"><p class="placeholder">Выберите чат или найдите человека по имени.</p></div>
    <form id="composer" hidden>
      <button type="button" class="gbtn" id="giftBtn" aria-label="Подарить подарок">🎁</button>
      <textarea id="text" rows="1" maxlength="4000" placeholder="Сообщение" aria-label="Сообщение"></textarea>
      <button class="primary">Отправить</button>
    </form>
  </section>
</div>

<div id="userSheet" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-label="Профиль">
    <div class="sheet-head">
      <strong>Профиль</strong>
      <button type="button" class="link" id="userClose">Закрыть</button>
    </div>
    <div class="uprof" id="userBody"></div>
  </div>
</div>

<div id="chSheet" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="chSheetTitle">
    <div class="sheet-head">
      <strong id="chSheetTitle"></strong>
      <button type="button" class="link" id="chSheetClose">Закрыть</button>
    </div>
    <div class="uprof" id="chSheetBody"></div>
  </div>
</div>

<div id="giftSheet" hidden>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="giftTo">
    <div class="sheet-head">
      <strong id="giftTo"></strong>
      <button type="button" class="link" id="giftClose">Закрыть</button>
    </div>
    <p class="bal">Баланс: <strong id="giftBal"></strong> ⭐</p>
    <div class="sheet-grid" id="giftList"></div>
    <p class="error" id="giftErr" role="alert"></p>
  </div>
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
let me = null, convs = [], active = null, activeCh = null, online = new Set();
let typingFrom = null, typingTimer, lastTyping = 0;
let ws, retry = 0, searchTimer, registerMode = false;

function h(tag, props = {}, ...kids) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
}
const admTag = (on) => (on ? h('span', { className: 'adm', textContent: 'ADMIN' }) : '');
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
  token = me = active = activeCh = null; convs = [];
  local.removeItem('token');
  $('#banner').hidden = true;
  $('#app').hidden = true; $('#auth').hidden = false;
  $('#app').classList.remove('chat-open');
}
$('#logout').onclick = logout;

// ---------- Список чатов ----------
const SAVED = 'Избранное';
const BOOKMARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>';
function setAva(el, name, id, av) {
  if (av) { el.textContent = ''; el.style.backgroundImage = 'url(/avatar/' + id + '?v=' + av + ')'; el.classList.add('img'); }
  else { el.style.backgroundImage = ''; el.classList.remove('img'); el.textContent = name.trim().charAt(0).toUpperCase(); }
}
function avatar(name, saved, banned, id, av) {
  const el = h('span', { className: 'ava row' + (saved ? ' saved' : '') + (banned ? ' ghost' : '') });
  if (saved) el.innerHTML = BOOKMARK; else if (banned) el.textContent = '👻'; else setAva(el, name, id, av);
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
      saved ? avatar(name, saved) : profAva(avatar(name, false, c.banned, c.id, c.av), c.id),
      h('span', { className: 'name' }, name, admTag(!saved && c.admin)),
      h('span', { className: 'when', textContent: c.last_at ? fmtWhen(c.last_at) : '' }),
      h('span', { className: 'preview', textContent: preview }),
      c.unread ? h('span', { className: 'badge', textContent: c.unread }) : h('span'),
    );
    btn.onclick = () => { $('#search').value = ''; openChat({ id: c.id, username: name, admin: c.admin, banned: c.banned }); renderList(convs); };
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
function giftCard(m, mine) {
  const info = GIFTS[m.gift] || GIFTS['blue-gift'];
  const who = mine ? 'Вы подарили подарок' : (active ? active.username : 'Вам') + ' дарит вам подарок';
  return h('div', { className: 'gift-msg' },
    h('img', { src: info.img, alt: info.name }),
    h('strong', { textContent: info.name }),
    h('p', { className: 'sub', textContent: who }),
    h('span', { className: 'meta', textContent: fmtTime(m.created_at) }),
  );
}
function addMsg(m) {
  const mine = m.sender_id === me.id;
  const box = $('#msgs');
  box.querySelector('.placeholder')?.remove();
  const el = m.gift ? giftCard(m, mine) : h('div', { className: 'msg' + (mine ? ' mine' : '') + (m.read_at ? ' read' : '') },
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
  if (active.banned) { s.textContent = ''; s.className = ''; return; }
  const isTyping = typingFrom === active.id;
  s.textContent = isTyping ? 'печатает…' : online.has(active.id) ? 'в сети' : 'не в сети';
  s.className = isTyping || online.has(active.id) ? 'on' : '';
}

async function openChat(peer) {
  active = peer; activeCh = null; $('#chJoin').hidden = true;
  $('#app').classList.add('chat-open');
  $('#chatHead').hidden = false; $('#composer').hidden = !!peer.banned;
  $('#giftBtn').hidden = peer.id === me.id;
  $('#peerName').replaceChildren(peer.username, admTag(peer.admin && peer.id !== me.id));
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

$('#back').onclick = () => { $('#app').classList.remove('chat-open'); active = null; activeCh = null; renderList(convs); };

$('#composer').onsubmit = (e) => {
  e.preventDefault();
  const body = $('#text').value.trim();
  if (activeCh) {
    if (!body) return;
    $('#text').value = ''; autosize();
    api('/api/channels/' + activeCh.id + '/post', { method: 'POST', body: JSON.stringify({ body }) }).catch((err) => alert(err.message));
    return;
  }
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
    if (!c) convs.push(c = { id: pid, username: incoming ? m.sender_name : m.recipient_name, admin: incoming ? m.sender_admin : m.recipient_admin, av: (incoming ? m.sender_av : m.recipient_av) || 0, unread: 0 });
    Object.assign(c, { last_body: m.body, last_at: m.created_at, last_sender: m.sender_id });
    const open = active && active.id === pid;
    if (incoming && m.gift) { me.giftList = (me.giftList || []).concat([{ item: m.gift, at: m.created_at }]); me.gifts = (me.gifts || 0) + 1; renderMarket(); }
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
  } else if (d.type === 'user') {
    const u = d.user, c = convs.find((x) => x.id === u.id);
    if (u.id === me.id) { me.admin = !!u.admin; me.username = u.username; me.av = u.av || 0; $('#adminBox').hidden = !me.admin; renderMe(); }
    if (c) { Object.assign(c, { username: u.username, admin: u.admin, banned: !!u.banned, num: u.num, av: u.av || 0 }); if (!$('#search').value) renderList(convs); }
    if (active && active.id === u.id && u.id !== me.id) {
      Object.assign(active, { username: u.username, admin: u.admin, banned: !!u.banned, av: u.av || 0 });
      $('#composer').hidden = !!active.banned;
      $('#peerName').replaceChildren(active.username, admTag(active.admin));
      updateStatus();
    }
  } else if (d.type === 'post') {
    if (activeCh && activeCh.id === d.post.channel_id) addPost(d.post);
  } else if (d.type === 'error') {
    alert(d.error);
  }
}

// ---------- Вкладки внизу ----------
const TABS = { chats: 'Чаты', contacts: 'Контакты', settings: 'Настройки', profile: 'Профиль', market: 'Маркет', channels: 'Каналы' };
function showTab(id) {
  for (const k in TABS) $('#p-' + k).hidden = k !== id;
  document.querySelectorAll('#tabs button').forEach((b) => (b.dataset.tab === (id === 'market' || id === 'channels' ? 'profile' : id) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  $('#tabTitle').textContent = TABS[id];
  if (id === 'contacts') renderContacts();
  if (id === 'market') renderMarket();
  if (id === 'channels') renderChannels();
}
document.querySelectorAll('#tabs button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
async function renderContacts() {
  const ul = $('#contacts');
  let users = [];
  try { users = await api('/api/users?q='); } catch {}
  ul.replaceChildren();
  if (!users.length) { ul.append(h('li', { className: 'empty', textContent: 'Пока здесь никого нет. Отправьте друзьям ссылку на этот сайт, и они появятся здесь после регистрации.' })); return; }
  for (const u of users) {
    const btn = h('button', {}, profAva(avatar(u.username, false, false, u.id, u.av), u.id), h('span', { className: 'name' }, u.username, admTag(u.admin)), h('span', { className: 'preview', textContent: u.num ? '№ ' + fmtNum(u.num) : '' }));
    btn.onclick = () => { showTab('chats'); openChat({ id: u.id, username: u.username, admin: u.admin }); renderList(convs); };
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

// ---------- Маркет ----------
const GIFT_PRICE = 2000;
const fmtStars = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function renderMarket() {
  $('#stars').textContent = fmtStars(me.stars || 0);
  $('#giftCount').textContent = me.gifts ? '× ' + me.gifts : '';
  $('#buyGift').disabled = (me.stars || 0) < GIFT_PRICE;
  renderGifts();
}
const GIFTS = { 'blue-gift': { name: 'Синий подарок', img: '/gift-blue.jpg', price: GIFT_PRICE } };
function renderGifts() {
  const list = me.giftList || [];
  $('#myGifts').hidden = !list.length;
  $('#giftGrid').replaceChildren(...list.map((g) => {
    const info = GIFTS[g.item] || GIFTS['blue-gift'];
    return h('div', { className: 'mg-item' }, h('img', { src: info.img, alt: info.name }), h('span', { textContent: info.name }));
  }));
}
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => showTab(b.dataset.go)));
$('#marketBack').onclick = () => showTab('profile');

// ---------- Подарок другу из чата ----------
function closeGifts() { $('#giftSheet').hidden = true; }
function openGifts() {
  if (!active || active.id === me.id) return;
  $('#giftTo').textContent = 'Подарок для ' + active.username;
  $('#giftBal').textContent = fmtStars(me.stars || 0);
  $('#giftErr').textContent = '';
  $('#giftList').replaceChildren(...Object.entries(GIFTS).map(([id, g]) => {
    const btn = h('button', { className: 'primary', textContent: 'Подарить', disabled: (me.stars || 0) < g.price });
    btn.onclick = () => sendGift(id, btn);
    return h('div', { className: 'gift' },
      h('img', { src: g.img, alt: g.name, width: 260, height: 260 }),
      h('strong', { textContent: g.name }),
      h('span', { className: 'price', textContent: fmtStars(g.price) + ' ⭐' }),
      btn,
    );
  }));
  $('#giftSheet').hidden = false;
}
async function sendGift(item, btn) {
  if (!active) return;
  btn.disabled = true;
  $('#giftErr').textContent = '';
  try {
    const u = await api('/api/gift', { method: 'POST', body: JSON.stringify({ to: active.id, item }) });
    me.stars = u.stars; me.gifts = u.gifts; me.giftList = u.giftList;
    renderMarket();
    closeGifts();
  } catch (err) { $('#giftErr').textContent = err.message; btn.disabled = false; }
}
$('#giftBtn').onclick = openGifts;
$('#giftClose').onclick = closeGifts;
$('#giftSheet').onclick = (e) => { if (e.target.id === 'giftSheet') closeGifts(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeGifts(); closeUser(); } });

// ---------- Профиль другого человека ----------
let userReq = 0;
function closeUser() { $('#userSheet').hidden = true; userReq++; }
function profAva(el, id) { el.onclick = (e) => { e.stopPropagation(); openUser(id); }; return el; }
async function openUser(id) {
  if (id === me.id) return;
  const box = $('#userBody'), req = ++userReq;
  box.replaceChildren(h('p', { className: 'sub', textContent: 'Загрузка…' }));
  $('#userSheet').hidden = false;
  try {
    const u = await api('/api/users/' + id);
    if (req !== userReq) return;
    if (u.banned) { box.replaceChildren(h('span', { className: 'ava big ghost', textContent: '👻' }), h('strong', { className: 'uname', textContent: u.username })); return; }
    const list = u.giftList || [];
    const bigAva = h('span', { className: 'ava big' });
    setAva(bigAva, u.username, u.id, u.av);
    box.replaceChildren(
      bigAva,
      h('strong', { className: 'uname' }, u.username, admTag(u.admin)),
      h('p', { className: 'bal', textContent: fmtStars(u.stars || 0) + ' ⭐' }),
      h('div', { className: 'mygifts' },
        h('p', { className: 'mg-title', textContent: 'Подарки' }),
        list.length
          ? h('div', { className: 'mg-grid' }, ...list.map((g) => {
              const info = GIFTS[g.item] || GIFTS['blue-gift'];
              return h('div', { className: 'mg-item' }, h('img', { src: info.img, alt: info.name }), h('span', { textContent: info.name }));
            }))
          : h('p', { className: 'sub', textContent: 'Подарков пока нет' }),
      ),
    );
  } catch (err) {
    if (req === userReq) box.replaceChildren(h('p', { className: 'error', textContent: err.message }));
  }
}
$('#userClose').onclick = closeUser;
$('#userSheet').onclick = (e) => { if (e.target.id === 'userSheet') closeUser(); };
$('#peerBox').onclick = () => { if (activeCh) return openChInfo(); if (active && active.id !== me.id) openUser(active.id); };
$('#peerBox').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#peerBox').click(); } };

// ---------- Каналы ----------
let chTimer;
const fmtSubs = (n) => { const m = n % 100, d = n % 10; return n + (m > 10 && m < 15 ? ' подписчиков' : d === 1 ? ' подписчик' : d > 1 && d < 5 ? ' подписчика' : ' подписчиков'); };
async function renderChannels() {
  const ul = $('#chlist');
  let list;
  try { list = await api('/api/channels?q=' + encodeURIComponent($('#chSearch').value.trim())); }
  catch (err) { ul.replaceChildren(h('li', { className: 'empty', textContent: err.message })); return; }
  ul.replaceChildren();
  if (!list.length) { ul.append(h('li', { className: 'empty', textContent: 'Каналов пока нет. Создайте первый!' })); return; }
  for (const c of list) {
    const btn = h('button', {},
      h('span', { className: 'ava row', textContent: c.name.trim().charAt(0).toUpperCase() }),
      h('span', { className: 'name', textContent: c.name + (c.mine ? ' · ваш' : c.joined ? ' ✓' : '') }),
      h('span', { className: 'when', textContent: fmtSubs(c.subs) }),
      h('span', { className: 'preview', textContent: c.desc }),
    );
    btn.onclick = () => openChannel(c.id);
    ul.append(h('li', {}, btn));
  }
}
function addPost(p) {
  const box = $('#msgs');
  box.querySelector('.placeholder')?.remove();
  const when = new Date(p.created_at).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  box.append(h('div', { className: 'msg' }, document.createTextNode(p.body), h('span', { className: 'meta', textContent: (p.by ? p.by + ' · ' : '') + when })));
  if (stick) box.scrollTop = box.scrollHeight;
}
function renderChBar() {
  const c = activeCh;
  if (!c) return;
  $('#status').textContent = fmtSubs(c.subs); $('#status').className = '';
  $('#chJoin').hidden = c.mine;
  $('#chJoin').textContent = c.joined ? 'Отписаться' : 'Подписаться';
  $('#composer').hidden = !c.canPost;
}
async function openChannel(id) {
  try {
    const c = await api('/api/channels/' + id);
    active = null; activeCh = c;
    $('#app').classList.add('chat-open');
    $('#chatHead').hidden = false;
    $('#giftBtn').hidden = true;
    $('#peerName').textContent = '📢 ' + c.name;
    $('#msgs').className = '';
    $('#msgs').replaceChildren();
    if (!c.posts.length) $('#msgs').append(h('p', { className: 'placeholder', textContent: c.canPost ? 'Канал пуст. Напишите первую запись.' : 'Записей пока нет.' }));
    c.posts.forEach(addPost);
    $('#msgs').scrollTop = $('#msgs').scrollHeight;
    renderChBar();
  } catch (err) { alert(err.message); }
}
function closeChInfo() { $('#chSheet').hidden = true; }
function openChInfo() { if (!activeCh) return; renderChInfo(); $('#chSheet').hidden = false; }
function renderChInfo() {
  const c = activeCh;
  if (!c) return;
  $('#chSheetTitle').textContent = c.name;
  const rows = [
    h('span', { className: 'ava big', textContent: c.name.trim().charAt(0).toUpperCase() }),
    h('strong', { className: 'uname', textContent: c.name }),
  ];
  if (c.desc) rows.push(h('p', { className: 'sub', textContent: c.desc }));
  rows.push(h('p', { className: 'sub', textContent: fmtSubs(c.subs) }));
  const list = h('div', { className: 'mygifts' },
    h('p', { className: 'mg-title', textContent: 'Могут публиковать' }),
    h('p', { textContent: (c.owner_name || '') + ' · владелец' }));
  for (const u of c.editors || []) {
    const row = h('p', { textContent: u.username });
    if (c.mine) {
      const b = h('button', { type: 'button', className: 'link', textContent: 'Убрать' });
      b.onclick = () => chEditors('remove', { id: u.id });
      row.append(' ', b);
    }
    list.append(row);
  }
  rows.push(list);
  if (c.mine) {
    const inp = h('input', { placeholder: 'Имя пользователя', autocomplete: 'off', maxLength: 30 });
    const btn = h('button', { type: 'button', className: 'primary', textContent: 'Добавить' });
    btn.onclick = () => chEditors('add', { username: inp.value });
    rows.push(h('div', { className: 'chform', style: 'width:100%' }, h('strong', { textContent: 'Добавить редактора' }), inp, btn, h('p', { className: 'error', id: 'chEdErr' })));
  }
  $('#chSheetBody').replaceChildren(...rows);
}
async function chEditors(act, body) {
  const c = activeCh;
  if (!c) return;
  try {
    const r = await api('/api/channels/' + c.id + '/editors/' + act, { method: 'POST', body: JSON.stringify(body) });
    Object.assign(c, r); renderChInfo(); renderChBar();
  } catch (err) { const e = $('#chEdErr'); if (e) e.textContent = err.message; }
}
$('#chSheetClose').onclick = closeChInfo;
$('#chSheet').onclick = (e) => { if (e.target.id === 'chSheet') closeChInfo(); };
$('#chJoin').onclick = async () => {
  const c = activeCh;
  if (!c) return;
  try {
    const r = await api('/api/channels/' + c.id + (c.joined ? '/leave' : '/join'), { method: 'POST' });
    if (activeCh && activeCh.id === c.id) { Object.assign(c, r); renderChBar(); }
    renderChannels();
  } catch (err) { alert(err.message); }
};
$('#chCreate').onsubmit = async (e) => {
  e.preventDefault();
  $('#chErr').textContent = '';
  try {
    const c = await api('/api/channels', { method: 'POST', body: JSON.stringify({ name: $('#chName').value, desc: $('#chDesc').value }) });
    $('#chName').value = ''; $('#chDesc').value = '';
    renderChannels(); openChannel(c.id);
  } catch (err) { $('#chErr').textContent = err.message; }
};
$('#chSearch').oninput = () => { clearTimeout(chTimer); chTimer = setTimeout(renderChannels, 200); };
$('#chBack').onclick = () => showTab('profile');

// ---------- Админка ----------
async function adm(path, body) {
  $('#admMsg').textContent = '';
  try {
    const r = await api(path, { method: 'POST', body: JSON.stringify(body) });
    $('#admMsg').textContent = r.stars !== undefined ? 'Готово. Баланс: ' + r.stars : 'Готово';
    if (r.stars !== undefined && $('#admName').value.trim().toLowerCase() === me.username.toLowerCase()) { me.stars = r.stars; renderMarket(); }
  } catch (err) { $('#admMsg').textContent = err.message; }
}
$('#admReset').onclick = () => adm('/api/admin/password', { username: $('#admName').value, password: $('#admPass').value });
$('#admBan').onclick = () => { const n = $('#admName').value.trim(); if (n && confirm('Забанить ' + n + '?')) adm('/api/admin/ban', { username: n }); };
$('#admUnban').onclick = () => adm('/api/admin/unban', { username: $('#admName').value });
async function fillAdmUsers() {
  try {
    const users = await api('/api/users?q=');
    $('#admUsers').replaceChildren(...users.map((u) => h('option', { value: u.username })));
  } catch {}
}
$('#admName').onfocus = fillAdmUsers;
$('#admGrant').onclick = () => { const n = $('#admName').value.trim(); if (n && confirm('Дать админа: ' + n + '?')) adm('/api/admin/grant', { username: n }); };
$('#admRevoke').onclick = () => adm('/api/admin/revoke', { username: $('#admName').value });
$('#admGive').onclick = () => adm('/api/admin/stars', { username: $('#admName').value, amount: $('#admStars').value });
$('#buyGift').onclick = async () => {
  $('#buyGift').disabled = true;
  try {
    const u = await api('/api/market/buy', { method: 'POST', body: JSON.stringify({ item: 'blue-gift' }) });
    me.stars = u.stars; me.gifts = u.gifts; me.giftList = u.giftList;
    $('#giftMsg').textContent = 'Подарок куплен и лежит у вас.';
  } catch (err) { $('#giftMsg').textContent = err.message; }
  renderMarket();
};

// ---------- Мой профиль: фото и ник ----------
function renderMe() {
  $('#meName').replaceChildren(me.username, admTag(me.admin));
  setAva($('#bigAva'), me.username, me.id, me.av);
  setAva($('#navAva'), me.username, me.id, me.av);
  $('#avaRemove').hidden = !me.av;
}
function loadImage(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Не удалось открыть изображение')); };
    img.src = url;
  });
}
// Квадратная обрезка по центру, 192×192, JPEG: файл получается в несколько килобайт
async function avatarData(file) {
  if (!file.type.startsWith('image/')) throw new Error('Выберите изображение');
  if (file.size > 20 * 1024 * 1024) throw new Error('Файл слишком большой');
  const img = await loadImage(file), S = 192;
  const w = img.naturalWidth, hh = img.naturalHeight, side = Math.min(w, hh);
  if (!side) throw new Error('Не удалось открыть изображение');
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  g.drawImage(img, (w - side) / 2, (hh - side) / 2, side, side, 0, 0, S, S);
  return c.toDataURL('image/jpeg', 0.82);
}
async function saveAvatar(image) {
  $('#avaErr').textContent = '';
  try {
    Object.assign(me, await api('/api/profile/avatar', { method: 'POST', body: JSON.stringify({ image }) }));
    renderMe();
  } catch (err) { $('#avaErr').textContent = err.message; }
}
function setEditing(on) {
  $('#editBox').hidden = !on;
  $('#editProfile').setAttribute('aria-expanded', String(on));
  $('#editProfile').textContent = on ? '✓ Готово' : '✏️ Редактировать профиль';
  if (!on) { closeNameForm(); $('#avaErr').textContent = ''; }
}
$('#editProfile').onclick = () => setEditing($('#editBox').hidden);
$('#avaChange').onclick = () => $('#avaFile').click();
$('#bigAva').onclick = () => $('#avaFile').click();
$('#bigAva').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#avaFile').click(); } };
$('#avaFile').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try { await saveAvatar(await avatarData(f)); } catch (err) { $('#avaErr').textContent = err.message; }
};
$('#avaRemove').onclick = () => saveAvatar(null);
function closeNameForm() { $('#nameForm').hidden = true; $('#nameEdit').hidden = false; $('#nameErr').textContent = ''; }
$('#nameEdit').onclick = () => {
  $('#nameInput').value = me.username;
  $('#nameForm').hidden = false; $('#nameEdit').hidden = true;
  $('#nameInput').focus(); $('#nameInput').select();
};
$('#nameCancel').onclick = closeNameForm;
$('#nameForm').onsubmit = async (e) => {
  e.preventDefault();
  $('#nameErr').textContent = '';
  try {
    Object.assign(me, await api('/api/profile/name', { method: 'POST', body: JSON.stringify({ username: $('#nameInput').value }) }));
    renderMe(); closeNameForm();
    loadConvs().catch(() => {});
  } catch (err) { $('#nameErr').textContent = err.message; }
};

// ---------- Старт ----------
async function start() {
  $('#auth').hidden = true; $('#app').hidden = false;
  setEditing(false);
  renderMe();
  renderLotto();
  renderMarket();
  $('#adminBox').hidden = !me.admin;
  $('#ownerBox').hidden = !me.owner;
  showTab('chats');
  try { await loadConvs(); } catch {}
  connect();
}
if (token) {
  api('/api/me').then((u) => { me = u; start(); }).catch(() => { $('#auth').hidden = false; });
} else {
  $('#auth').hidden = false;
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
</script>
</body>
</html>
`;

// ---------- Установка как приложения (PWA) ----------
const ICON192 = Buffer.from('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', 'base64');
const GIFT = Buffer.from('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', 'base64');
const ICON512 = Buffer.from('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', 'base64');
const MANIFEST = JSON.stringify({
  name: 'Мессенджер', short_name: 'Мессенджер', lang: 'ru', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#1d6f7a', theme_color: '#1d6f7a',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
});
const SW = "self.addEventListener('install', () => self.skipWaiting());\n" +
  "self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));\n" +
  "self.addEventListener('fetch', (e) => e.respondWith(fetch(e.request)));\n";
const ASSETS = {
  '/manifest.webmanifest': ['application/manifest+json; charset=utf-8', MANIFEST],
  '/sw.js': ['text/javascript; charset=utf-8', SW],
  '/icon-192.png': ['image/png', ICON192],
  '/apple-touch-icon.png': ['image/png', ICON192],
  '/icon-512.png': ['image/png', ICON512],
  '/gift-blue.jpg': ['image/jpeg', GIFT],
};

// ---------- Данные ----------
// Если задана переменная DATABASE_URL, всё хранится в базе PostgreSQL (аккаунты не пропадают).
// Иначе данные лежат в файле: на бесплатном хостинге он стирается при перезапуске.
let db = { users: [], messages: [], channels: [], posts: [], next: 1, secret: crypto.randomBytes(32).toString('hex') };
let pool = null, chain = Promise.resolve(), timer;

const upsert = () => pool.query(
  'INSERT INTO store (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data',
  [JSON.stringify(db)]);
function writeNow() {
  if (pool) {
    chain = chain.then(upsert).catch(() => upsert()) // одна повторная попытка, если база только что проснулась
      .catch((e) => console.error('Не удалось сохранить в базу:', e.message));
    return chain;
  }
  try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); }
  catch (e) { console.error('Не удалось сохранить данные:', e.message); }
  return Promise.resolve();
}
const save = () => { clearTimeout(timer); timer = setTimeout(writeNow, 300); };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { clearTimeout(timer); await writeNow(); process.exit(0); });

async function init() {
  if (process.env.DATABASE_URL) {
    let Pg;
    try { Pg = require('pg'); } catch { throw new Error('Нет библиотеки pg: добавьте её в package.json (dependencies).'); }
    pool = new Pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10000 });
    pool.on('error', (e) => console.error('Ошибка соединения с базой:', e.message));
    await pool.query('CREATE TABLE IF NOT EXISTS store (id INT PRIMARY KEY, data JSONB NOT NULL)');
    const r = await pool.query('SELECT data FROM store WHERE id = 1');
    if (r.rows[0]) db = { ...db, ...r.rows[0].data };
    console.log('Данные хранятся в базе данных.');
  } else {
    try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
    console.log('Данные хранятся в файле ' + FILE + ' (на бесплатном хостинге он может стираться).');
  }
  for (const u of db.users) { if (!u.sk) u.sk = skeleton(u.lc); if (typeof u.stars !== 'number') u.stars = STARTER; if (!Array.isArray(u.gifts)) u.gifts = []; }
  await writeNow();
}

const httpErr = (status, message) => Object.assign(new Error(message), { status });
const DELETED = 'Аккаунт удалён';
const pub = (u) => (u.banned
  ? { id: u.id, username: DELETED, num: null, admin: false, banned: true }
  : { id: u.id, username: u.username, num: u.num || null, admin: isAdmin(u), av: u.avv || 0 });
const self = (u) => ({ ...pub(u), stars: u.stars, gifts: u.gifts.length, giftList: u.gifts, admin: isAdmin(u), owner: isOwner(u) }); // то, что видит только владелец
const userById = (id) => db.users.find((u) => u.id === id);
const ADMIN = (process.env.ADMIN_NAME || 'bloda').trim().toLowerCase();
const isOwner = (u) => !!ADMIN && u.lc === ADMIN; // главный админ: задан в ADMIN_NAME, его права снять нельзя
const isAdmin = (u) => isOwner(u) || u.admin === true;
// Похожие буквы (русская «о» и английская «o» и т.п.) считаются одним и тем же именем
const LOOK = { 'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'і': 'i', 'ј': 'j', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', '0': 'o', '1': 'l', '_': '', ' ': '' };
const skeleton = (lc) => [...lc].map((ch) => (Object.hasOwn(LOOK, ch) ? LOOK[ch] : ch)).join('');
const RESERVED = new Set(['admin', 'administrator', 'support', 'moderator', 'админ', 'администратор', 'поддержка', 'модератор'].map(skeleton));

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
    const u = d.exp > Date.now() ? userById(d.id) : null;
    return u && !u.banned ? u : null;
  } catch { return null; }
}

const attempts = new Map();
setInterval(() => attempts.clear(), 15 * 60 * 1000).unref();
function limit(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').pop().trim();
  const ip = xff || req.socket.remoteAddress;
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
    if (!c) { const u = userById(pid); c = { id: pid, username: u ? pub(u).username : '?', num: (u && !u.banned && u.num) || null, admin: !!u && !u.banned && isAdmin(u), banned: !!(u && u.banned), av: (u && !u.banned && u.avv) || 0, unread: 0 }; map.set(pid, c); }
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
    .filter((u) => u.id !== me.id && !u.banned && (!t || u.lc.includes(t) || (d.length >= 3 && (u.num || '').includes(d))))
    .sort((a, b) => a.lc.localeCompare(b.lc, 'ru'))
    .slice(0, 100).map(pub);
}

// ---------- HTTP ----------
const send = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};
const readBody = (req, max = 10240) => new Promise((ok, no) => {
  let s = '';
  req.on('data', (c) => { s += c; if (s.length > max) { req.destroy(); no(httpErr(413, 'Слишком большой запрос')); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch { no(httpErr(400, 'Некорректный запрос')); } });
});

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x'), p = url.pathname, m = req.method;
    if (m === 'GET' && p === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(PAGE);
    }
    if (m === 'GET' && p === '/.well-known/assetlinks.json') { // связь сайта с Android-приложением
      let body;
      try { body = fs.readFileSync(path.join(__dirname, 'assetlinks.json')); } catch { throw httpErr(404, 'Не найдено'); }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      return res.end(body);
    }
    if (m === 'GET' && ASSETS[p]) {
      res.writeHead(200, { 'Content-Type': ASSETS[p][0], 'Cache-Control': p === '/sw.js' ? 'no-cache' : 'public, max-age=86400' });
      return res.end(ASSETS[p][1]);
    }
    if (m === 'GET' && p.startsWith('/avatar/')) { // <img> не умеет слать токен, поэтому фото отдаётся без входа
      const u = userById(Number(p.slice(8)));
      if (!u || u.banned || !u.ava) throw httpErr(404, 'Не найдено');
      res.writeHead(200, {
        'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff',
        'Cache-Control': url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'no-cache',
      });
      return res.end(Buffer.from(u.ava, 'base64'));
    }
    if (!p.startsWith('/api/')) throw httpErr(404, 'Не найдено');

    if (m === 'POST' && (p === '/api/register' || p === '/api/login')) {
      limit(req);
      const { username, password } = await readBody(req);
      if (typeof username !== 'string' || typeof password !== 'string') throw httpErr(400, 'Введите имя и пароль');
      const name = username.trim().replace(/\s+/g, ' '), lc = name.toLowerCase(), sk = skeleton(lc);
      if (p === '/api/register') {
        if (!/^[\p{L}\p{N}_ ]{2,30}$/u.test(name)) throw httpErr(400, 'Имя: 2–30 символов, буквы, цифры, пробел и _');
        if (password.length < 6 || password.length > 72) throw httpErr(400, 'Пароль: от 6 до 72 символов');
        if (RESERVED.has(sk) && lc !== ADMIN) throw httpErr(400, 'Это имя зарезервировано');
        if (db.users.some((u) => u.lc === lc || u.sk === sk)) throw httpErr(409, 'Это имя уже занято');
        const pw = await hashPw(password);
        if (db.users.some((u) => u.lc === lc || u.sk === sk)) throw httpErr(409, 'Это имя уже занято');
        const u = { id: db.next++, username: name, lc, sk, pw, num: null, stars: STARTER, gifts: [], created: Date.now() };
        db.users.push(u); save();
        return send(res, 200, { token: sign(u.id), user: self(u) });
      }
      const u = db.users.find((x) => x.lc === lc);
      if (!u || !(await checkPw(password, u.pw))) throw httpErr(401, 'Неверное имя или пароль');
      if (u.banned) throw httpErr(403, 'Этот аккаунт удалён. Создайте новый аккаунт.');
      return send(res, 200, { token: sign(u.id), user: self(u) });
    }

    const me = verify((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (!me) throw httpErr(401, 'Войдите в аккаунт');

    if (m === 'GET' && p === '/api/me') return send(res, 200, self(me));
    if (m === 'POST' && p === '/api/profile/avatar') {
      const { image } = await readBody(req, 100000);
      if (image === null) { delete me.ava; delete me.avv; }
      else {
        const mt = typeof image === 'string' ? /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(image) : null;
        const buf = mt ? Buffer.from(mt[1], 'base64') : null;
        if (!buf || buf.length < 100 || buf.length > 60000 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) throw httpErr(400, 'Не удалось обработать фото');
        me.ava = buf.toString('base64'); me.avv = Date.now();
      }
      save();
      broadcast({ type: 'user', user: pub(me) });
      return send(res, 200, self(me));
    }
    if (m === 'POST' && p === '/api/profile/name') {
      const { username } = await readBody(req);
      if (typeof username !== 'string') throw httpErr(400, 'Введите ник');
      const name = username.trim().replace(/\s+/g, ' '), lc = name.toLowerCase(), sk = skeleton(lc);
      if (!/^[\p{L}\p{N}_ ]{2,30}$/u.test(name)) throw httpErr(400, 'Ник: 2–30 символов, буквы, цифры, пробел и _');
      if (name === me.username) return send(res, 200, self(me));
      if (isOwner(me) && lc !== me.lc) throw httpErr(400, 'Главный админ не может сменить ник');
      if (!isOwner(me) && (RESERVED.has(sk) || (ADMIN && sk === skeleton(ADMIN)))) throw httpErr(400, 'Этот ник зарезервирован');
      if (db.users.some((u) => u.id !== me.id && (u.lc === lc || u.sk === sk))) throw httpErr(409, 'Этот ник уже занят');
      if (me.nameAt && Date.now() - me.nameAt < 60000) throw httpErr(429, 'Ник можно менять не чаще раза в минуту');
      Object.assign(me, { username: name, lc, sk, nameAt: Date.now() });
      save();
      broadcast({ type: 'user', user: pub(me) });
      return send(res, 200, self(me));
    }
    if (m === 'GET' && p === '/api/users') return send(res, 200, searchUsers(me, url.searchParams.get('q') || ''));
    if (m === 'GET' && p.startsWith('/api/users/')) {
      const u = userById(Number(p.split('/')[3]));
      if (!u) throw httpErr(404, 'Пользователь не найден');
      if (u.banned) return send(res, 200, pub(u));
      return send(res, 200, { ...pub(u), stars: u.stars, giftList: u.gifts.map((g) => ({ item: g.item, at: g.at })) });
    }
    if (m === 'GET' && p === '/api/conversations') return send(res, 200, conversations(me));
    if (m === 'GET' && p.startsWith('/api/messages/')) {
      const peer = Number(p.split('/')[3]);
      if (!Number.isInteger(peer)) throw httpErr(400, 'Некорректный собеседник');
      return send(res, 200, history(me, peer));
    }
    if (m === 'GET' && p === '/api/market') return send(res, 200, Object.entries(MARKET).map(([id, x]) => ({ id, ...x })));
    if (m === 'POST' && p === '/api/market/buy') {
      const { item } = await readBody(req);
      const x = typeof item === 'string' && Object.hasOwn(MARKET, item) ? MARKET[item] : null;
      if (!x) throw httpErr(404, 'Такого товара нет');
      if (me.stars < x.price) throw httpErr(402, 'Недостаточно звёзд');
      me.stars -= x.price; me.gifts.push({ item, at: Date.now() }); save();
      return send(res, 200, self(me));
    }
    if (m === 'POST' && p === '/api/gift') {
      const { to, item } = await readBody(req);
      const x = typeof item === 'string' && Object.hasOwn(MARKET, item) ? MARKET[item] : null;
      if (!x) throw httpErr(404, 'Такого подарка нет');
      const peer = userById(Number(to));
      if (!peer || peer.id === me.id) throw httpErr(400, 'Выберите другого человека');
      if (peer.banned) throw httpErr(400, DELETED);
      if (me.stars < x.price) throw httpErr(402, 'Недостаточно звёзд');
      const now = Date.now();
      me.stars -= x.price;
      peer.gifts.push({ item, at: now, from: me.id });
      const message = { id: db.next++, sender_id: me.id, recipient_id: peer.id, body: '🎁 Подарок: ' + x.name, gift: item, created_at: now, read_at: null };
      db.messages.push(message); save();
      const out = { ...message, sender_name: me.username, recipient_name: peer.username, sender_admin: isAdmin(me), recipient_admin: isAdmin(peer), sender_av: me.avv || 0, recipient_av: peer.avv || 0 };
      sendToUser(me.id, { type: 'message', message: out });
      sendToUser(peer.id, { type: 'message', message: out });
      return send(res, 200, self(me));
    }
    if (p === '/api/channels' || p.startsWith('/api/channels/')) {
      const parts = p.split('/'); // ['', 'api', 'channels', id, action]
      const view = (c) => ({ id: c.id, name: c.name, desc: c.desc || '', owner: c.owner, subs: c.subs.length, joined: c.subs.includes(me.id), mine: c.owner === me.id, canPost: c.owner === me.id || (c.editors || []).includes(me.id) });
      const detail = (c) => ({ ...view(c), owner_name: pub(userById(c.owner)).username, editors: (c.editors || []).map(userById).filter(Boolean).map((u) => ({ id: u.id, username: pub(u).username })) });
      if (m === 'GET' && p === '/api/channels') {
        const t = (url.searchParams.get('q') || '').toLowerCase().trim();
        const list = db.channels.filter((c) => !t || c.lc.includes(t)).map(view)
          .sort((a, b) => (b.joined - a.joined) || (b.subs - a.subs)).slice(0, 100);
        return send(res, 200, list);
      }
      if (m === 'POST' && p === '/api/channels') {
        const { name, desc } = await readBody(req);
        const n = String(name || '').trim().replace(/\s+/g, ' '), lc = n.toLowerCase();
        if (n.length < 2 || n.length > 40) throw httpErr(400, 'Название канала: от 2 до 40 символов');
        if (db.channels.some((c) => c.lc === lc)) throw httpErr(409, 'Канал с таким названием уже есть');
        if (db.channels.filter((c) => c.owner === me.id).length >= 10) throw httpErr(400, 'Можно создать не больше 10 каналов');
        const ch = { id: db.next++, name: n, lc, desc: String(desc || '').trim().slice(0, 200), owner: me.id, subs: [me.id], created: Date.now() };
        db.channels.push(ch); save();
        return send(res, 200, view(ch));
      }
      const ch = db.channels.find((c) => c.id === Number(parts[3]));
      if (!ch) throw httpErr(404, 'Канал не найден');
      if (m === 'GET' && parts.length === 4) return send(res, 200, { ...detail(ch), posts: db.posts.filter((x) => x.channel_id === ch.id).slice(-200) });
      if (m === 'POST' && parts[4] === 'join') {
        if (!ch.subs.includes(me.id)) { ch.subs.push(me.id); save(); }
        return send(res, 200, view(ch));
      }
      if (m === 'POST' && parts[4] === 'leave') {
        if (ch.owner === me.id) throw httpErr(400, 'Владелец не может отписаться от своего канала');
        ch.subs = ch.subs.filter((x) => x !== me.id); save();
        return send(res, 200, view(ch));
      }
      if (m === 'POST' && parts[4] === 'editors') {
        if (ch.owner !== me.id) throw httpErr(403, 'Управлять редакторами может только владелец');
        const b = await readBody(req);
        ch.editors = ch.editors || [];
        if (parts[5] === 'add') {
          const u = db.users.find((x) => x.lc === String(b.username || '').trim().toLowerCase() && !x.banned);
          if (!u) throw httpErr(404, 'Пользователь не найден');
          if (u.id === me.id) throw httpErr(400, 'Вы и так владелец');
          if (ch.editors.length >= 20 && !ch.editors.includes(u.id)) throw httpErr(400, 'Не больше 20 редакторов');
          if (!ch.editors.includes(u.id)) ch.editors.push(u.id);
          if (!ch.subs.includes(u.id)) ch.subs.push(u.id);
        } else if (parts[5] === 'remove') {
          ch.editors = ch.editors.filter((x) => x !== Number(b.id));
        } else throw httpErr(404, 'Не найдено');
        save();
        return send(res, 200, detail(ch));
      }
      if (m === 'POST' && parts[4] === 'post') {
        if (!view(ch).canPost) throw httpErr(403, 'Писать в канал могут только владелец и редакторы');
        const { body } = await readBody(req);
        const text = typeof body === 'string' ? body.trim() : '';
        if (!text || text.length > 4000) throw httpErr(400, 'Запись пустая или слишком длинная');
        const post = { id: db.next++, channel_id: ch.id, body: text, by: me.username, created_at: Date.now() };
        db.posts.push(post); save();
        ch.subs.forEach((id) => sendToUser(id, { type: 'post', post }));
        return send(res, 200, { ok: true });
      }
      throw httpErr(404, 'Не найдено');
    }
    if (p.startsWith('/api/admin/')) {
      if (!isAdmin(me)) throw httpErr(403, 'Нет доступа');
      const b = await readBody(req);
      const target = db.users.find((x) => x.lc === String(b.username || '').trim().toLowerCase());
      if (!target) throw httpErr(404, 'Пользователь не найден');
      if (m === 'POST' && p === '/api/admin/password') {
        const pw = String(b.password || '');
        if (pw.length < 6 || pw.length > 72) throw httpErr(400, 'Пароль: от 6 до 72 символов');
        target.pw = await hashPw(pw); save();
        return send(res, 200, { ok: true });
      }
      if (m === 'POST' && (p === '/api/admin/grant' || p === '/api/admin/revoke')) {
        if (!isOwner(me)) throw httpErr(403, 'Назначать админов может только главный админ');
        const grant = p === '/api/admin/grant';
        if (grant && target.banned) throw httpErr(400, 'Аккаунт забанен');
        if (!grant && isOwner(target)) throw httpErr(400, 'Нельзя снять права с главного админа');
        if (grant) target.admin = true; else delete target.admin;
        save();
        broadcast({ type: 'user', user: pub(target) });
        return send(res, 200, { ok: true });
      }
      if (m === 'POST' && (p === '/api/admin/ban' || p === '/api/admin/unban')) {
        const ban = p === '/api/admin/ban';
        if (ban && isAdmin(target)) throw httpErr(400, 'Нельзя забанить админа');
        if (ban) target.banned = true; else delete target.banned;
        save();
        if (ban) sockets.get(target.id)?.forEach((c) => c.socket.destroy());
        broadcast({ type: 'user', user: pub(target) });
        return send(res, 200, { ok: true });
      }
      if (m === 'POST' && p === '/api/admin/stars') {
        const n = Math.trunc(Number(b.amount));
        if (!Number.isFinite(n) || Math.abs(n) > 1e9) throw httpErr(400, 'Укажите число');
        target.stars = Math.max(0, target.stars + n); save();
        return send(res, 200, { ok: true, stars: target.stars });
      }
      throw httpErr(404, 'Не найдено');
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
    if (peer && peer.banned) return push(conn, { type: 'error', error: DELETED });
    if (!body || body.length > 4000 || !peer) return;
    const message = {
      id: db.next++, sender_id: me.id, recipient_id: to, body, created_at: now,
      read_at: to === me.id ? now : null, // «Избранное»: сообщение сразу прочитано
    };
    db.messages.push(message); save();
    const out = { ...message, sender_name: me.username, recipient_name: peer.username, sender_admin: isAdmin(me), recipient_admin: isAdmin(peer), sender_av: me.avv || 0, recipient_av: peer.avv || 0 };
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

init()
  .then(() => server.listen(PORT, () => console.log('Мессенджер запущен: http://localhost:' + PORT)))
  .catch((e) => { console.error('Не удалось запустить:', e.message); process.exit(1); });

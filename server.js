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
const MARKET = {
  'blue-gift': { name: 'Синий подарок', price: 2000 },
  'space-rocket': { name: 'Space Rocket', price: 10000 },
  'neon-beats': { name: 'Neon Beats', price: 6000 },
  'blue-diamond': { name: 'Blue Diamond', price: 8900 },
  'yotapk': { name: 'YotaPK', price: 100000 },
};
for (const [id, x] of Object.entries(MARKET)) x.img = '/gift-' + (id === 'blue-gift' ? 'blue' : id) + '.jpg';

// Зимняя коллекция: картинки нарисованы кодом (SVG), файлы не нужны
const WINTER = {
  candles: ['Зимние свечи', 300, '<g fill="url(#g)"><rect x="24" y="48" width="14" height="36" rx="4"/><rect x="43" y="34" width="14" height="50" rx="4"/><rect x="62" y="56" width="14" height="28" rx="4"/></g><g fill="#ffd36b"><path d="M31 30q8 10 0 15q-8-5 0-15M50 14q9 11 0 17q-9-6 0-17M69 38q8 10 0 15q-8-5 0-15"/></g>'],
  snowman: ['Снеговик', 450, '<g fill="url(#g)"><circle cx="50" cy="68" r="22"/><circle cx="50" cy="35" r="15"/><path d="M35 23h30v-5h-6V6H41v12h-6z"/></g><path d="M44 33h.1M56 33h.1M50 62h.1M50 74h.1" stroke="#2a1850" stroke-width="5"/><path d="m50 38 14 3-14 2z" fill="#ffab4a"/>'],
  bells: ['Колокольчики', 500, '<g fill="url(#g)"><path d="M14 68q10-4 8-28a14 14 0 0 1 28 0q-2 24 8 28z"/><path d="M46 76q10-4 8-28a14 14 0 0 1 28 0q-2 24 8 28z"/><circle cx="36" cy="75" r="6"/><circle cx="68" cy="83" r="6"/></g>'],
  gingerbread: ['Пряник', 500, '<path d="M50 8a15 15 0 0 1 9 27l23 6q8 8-1 13l-18-2 11 27q-3 12-14 5L50 66 40 84q-11 7-14-5l11-27-18 2q-9-5-1-13l23-6a15 15 0 0 1 9-27z" fill="#c9824a" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/><path d="M44 20h.1M56 20h.1M50 45h.1M50 56h.1" stroke="#fff" stroke-width="5"/>'],
  wreath: ['Венок', 600, '<circle cx="50" cy="52" r="29" fill="none" stroke="url(#g)" stroke-width="18" stroke-dasharray="11 3"/><path d="m50 80-18 12 4-18M50 80l18 12-4-18" fill="#e45a78"/>'],
  skate: ['Конёк', 1000, '<path d="M28 12h24l2 34 24 12q8 6 4 16H28z" fill="url(#g)"/><path d="M36 74v10m34-10v10M22 84h62q8-2 6-10" stroke="#e8e4ff" stroke-width="5" fill="none"/><path d="M42 24h12M42 34h12M43 44h12" stroke="#fff" stroke-width="3"/>'],
  star: ['Ледяная звезда', 1000, '<path d="M50 4 58 36l30-6-22 20 22 20-30-6-8 32-8-32-30 6 22-20-22-20 30 6z" fill="url(#g)" stroke="#e8e0ff" stroke-width="2"/>'],
  candy: ['Конфета', 1000, '<g transform="rotate(-28 50 50)" fill="url(#g)"><ellipse cx="50" cy="50" rx="24" ry="17"/><path d="M26 50 6 32v36zM74 50l20-18v36z"/></g><path d="M40 40q14 8 10 24M56 36q12 10 8 22" stroke="#fff" stroke-width="4" fill="none"/>'],
  deer: ['Олень', 1000, '<g stroke="url(#g)" stroke-width="6" fill="none" stroke-linecap="round"><path d="M38 34Q18 30 20 8M24 24 10 18M62 34q20-4 18-26M76 24l14-6"/></g><path d="M34 38q16-12 32 0l-8 38q-8 14-16 0z" fill="url(#g)"/><circle cx="50" cy="80" r="6" fill="#ff5d6c"/><path d="M43 52h.1M57 52h.1" stroke="#2a1850" stroke-width="6" stroke-linecap="round"/>'],
  crown: ['Зимняя корона', 1200, '<path d="m12 32 20 18 18-32 18 32 20-18-9 46H21z" fill="url(#g)"/><rect x="21" y="78" width="58" height="10" rx="4" fill="#d9ccff"/><g fill="#fff"><circle cx="12" cy="30" r="5"/><circle cx="50" cy="16" r="5"/><circle cx="88" cy="30" r="5"/></g>'],
  cone: ['Хрустальная шишка', 2500, '<g fill="url(#g)" stroke="#e0d4ff" stroke-width="1.5"><path d="M50 14c34 16 34 46 0 78-34-32-34-62 0-78z"/><path d="M28 36q11 14 22 0q11 14 22 0M24 52q13 15 26 0q13 15 26 0M31 68q9 13 19 0q10 13 19 0" fill="none"/></g><path d="M50 14V4M50 14 34 8M50 14l16-6" stroke="#69c7a0" stroke-width="4"/>'],
  moon: ['Зимний месяц', 4500, '<path d="M62 8a44 44 0 1 0 28 70A36 36 0 0 1 62 8z" fill="url(#g)"/><g fill="#fff"><path d="m72 30 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="86" cy="58" r="3"/></g>'],
  snowflake: ['Хрустальная снежинка', 5000, '<g stroke="url(#g)" stroke-width="7" stroke-linecap="round" fill="none"><path d="M50 8v84M14 29l72 42M86 29 14 71M39 13l11 11 11-11M39 87l11-11 11 11M12 45l15-4-4-15M88 55l-15 4 4 15M12 55l15 4-4 15M88 45l-15-4 4-15"/></g>'],
};
const WINTER_SVG = {};
for (const [id, [name, price, art]] of Object.entries(WINTER)) {
  MARKET[id] = { name, price, img: '/g/' + id + '.svg', hidden: id !== 'gingerbread' };
  WINTER_SVG['/g/' + id + '.svg'] = ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="90" y2="100"><stop stop-color="#d9c6ff"/><stop offset=".5" stop-color="#9a6ef0"/><stop offset="1" stop-color="#4b2a9e"/></linearGradient></defs>' + art + '</svg>'];
}
const FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');

const PAGE = String.raw`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#4a3a78">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<title>Мессенджер</title>
<style>
:root {
  --bg: #07070c; --fog: #151a2b; --paper: #171a27; --ink: #f2f3fa; --muted: #9297ad; --line: rgba(255,255,255,.09);
  --sea: #8b6fd6; --sea-ink: #fff; --buoy: #e4572e; --online: #37c871; --blue: #229cf0; --violet: #a98cf5;
  --head: linear-gradient(180deg, #6a4a93 0%, #343a74 45%, rgba(7,7,12,0) 100%);
  color-scheme: dark;
  font-family: Onest, Manrope, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
:root[data-theme="light"] { color-scheme: light; --bg: #f3f2fa; --fog: #e8e7f3; --paper: #fff; --ink: #191b2a; --muted: #6c7088; --line: rgba(20,20,60,.1); --head: linear-gradient(180deg, #d8c8f5, #cdd6fb 45%, rgba(243,242,250,0)); }
* { box-sizing: border-box; }
html, body { height: 100%; margin: 0; }
body { background: var(--bg); color: var(--ink); font-size: 16px; line-height: 1.35; }
button, input, textarea, select { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--violet); outline-offset: 2px; }
[hidden] { display: none !important; }
svg.i { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; }
input:not([type="file"]), textarea, select { background: var(--fog); border: 1px solid var(--line); border-radius: 16px; padding: 12px 16px; width: 100%; min-width: 0; }
#snow { position: fixed; inset: 0; pointer-events: none; z-index: 30; overflow: hidden; }
#snow i { position: absolute; top: -8px; border-radius: 50%; background: #fff; animation: fall linear infinite; }
@keyframes fall { to { transform: translate(30px, 105vh); } }

#auth { min-height: 100dvh; display: grid; place-items: center; padding: 24px; background: var(--head); }
.auth-card { width: min(100%, 340px); text-align: center; display: grid; gap: 16px; }
.auth-card form { display: grid; gap: 14px; }
.auth-card h1 { margin: 0; }
.logo { width: 104px; height: 104px; border-radius: 30px; background: linear-gradient(135deg, #a98cf5, #229cf0); display: grid; place-items: center; margin: 0 auto; }
.logo svg { width: 54px; height: 54px; fill: #fff; }
.sub { margin: 0; color: var(--muted); font-size: .9rem; }
.field { display: grid; gap: 6px; font-size: .9rem; color: var(--muted); text-align: left; }
.field input, .field select { color: var(--ink); }
.primary { background: var(--blue); color: #fff; border: 0; border-radius: 16px; padding: 13px 16px; font-weight: 700; }
.primary.danger { background: var(--buoy); }
.primary.violet { background: linear-gradient(90deg, #7b63c8, #a277cf); }
.primary:disabled { opacity: .45; cursor: default; }
.soft { background: var(--fog); border: 1px solid var(--line); border-radius: 16px; padding: 12px 16px; font-weight: 600; }
.soft.danger { color: #ff6b6b; }
.link { background: none; border: 0; color: var(--violet); padding: 4px; }
.error { color: #ff7a59; margin: 0; min-height: 1.2em; font-size: .9rem; }

#app { height: 100dvh; display: grid; grid-template-columns: 400px 1fr; }
#side { position: relative; display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--line); background: var(--head) top / 100% 260px no-repeat, var(--bg); }
.side-head { display: flex; align-items: center; gap: 6px; padding: calc(16px + env(safe-area-inset-top, 0px)) 16px 8px; min-height: 64px; }
.side-head strong { flex: 1; font-size: 1.75rem; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.side-head.sub-page strong { font-size: 1.15rem; }
.icbtn { width: 42px; height: 42px; border-radius: 50%; border: 0; background: none; display: grid; place-items: center; flex: none; }
.chips { display: flex; gap: 22px; padding: 0 16px 8px; overflow-x: auto; flex: none; scrollbar-width: none; }
.chips button { background: none; border: 0; border-bottom: 3px solid transparent; padding: 6px 0; font-weight: 600; color: var(--muted); white-space: nowrap; }
.chips button[aria-pressed="true"] { color: var(--ink); border-bottom-color: var(--violet); }
.panel { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px)); }
.panel > * { flex: none; }
#search, #chSearch, #conSearch { margin: 4px 16px 8px; width: auto; }
#list, #contacts, #chlist { list-style: none; margin: 0; padding: 0; }
#list button, #contacts button, #chlist button { width: 100%; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 2px 12px; text-align: left; background: none; border: 0; padding: 9px 16px; }
#list button:hover, #list button.on, #contacts button:hover, #chlist button:hover { background: rgba(255,255,255,.05); }
.name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adm { color: #ddd; border: 1px solid #888; border-radius: 6px; padding: 0 6px; font-weight: 700; font-size: .68rem; margin-left: 6px; cursor: pointer; }
.role { color: #7fe3c8; background: rgba(60,200,170,.15); border-radius: 6px; padding: 1px 6px; font-weight: 700; font-size: .72em; margin-left: 6px; white-space: nowrap; }
.when { color: var(--muted); font-size: .78rem; }
.preview { color: var(--muted); font-size: .92rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.badge { background: var(--violet); color: #fff; border-radius: 10px; min-width: 20px; padding: 0 6px; font-size: .78rem; text-align: center; }
.empty, .placeholder { color: var(--muted); padding: 20px 24px; text-align: center; }
.placeholder { margin: auto; }

.ava { width: 26px; height: 26px; border-radius: 50%; background: linear-gradient(135deg, #ffab8f, #f0705f); color: #fff; display: grid; place-items: center; font-size: .8rem; font-weight: 700; flex: none; }
.ava.row { width: 50px; height: 50px; font-size: 1.3rem; cursor: pointer; }
.ava.big { width: 104px; height: 104px; font-size: 2.6rem; box-shadow: 0 0 0 3px var(--bg), 0 0 0 6px #7fd0c8; }
.ava.img { background-size: cover; background-position: center; }
.ava.ghost { background: var(--fog); }
.ava.saved { background: linear-gradient(#b3c2ff, #8f9ff0); color: #1b1d33; }
#list .ava.row, #contacts .ava.row, #chlist .ava.row { grid-row: span 2; }
#contacts .preview { grid-column: 2; }
#chlist .preview { grid-column: 2 / 4; }

#tabs { position: absolute; left: 14px; right: 14px; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); display: flex; padding: 5px; border-radius: 34px; background: rgba(45,45,62,.72); border: 1px solid rgba(255,255,255,.16); backdrop-filter: blur(16px); z-index: 4; }
#tabs button { flex: 1; min-width: 0; display: grid; justify-items: center; gap: 2px; background: none; border: 0; border-radius: 28px; padding: 7px 2px 5px; font-size: .72rem; font-weight: 600; color: #e9e9f2; }
#tabs button[aria-current="page"] { background: rgba(169,140,245,.22); color: var(--violet); }

#chat { display: flex; flex-direction: column; min-height: 0; min-width: 0; position: relative; background: radial-gradient(circle at 25% 15%, rgba(120,110,200,.13), transparent 45%), radial-gradient(circle at 80% 70%, rgba(60,120,190,.11), transparent 45%), var(--bg); }
.chat-head { display: flex; align-items: center; gap: 10px; padding: calc(10px + env(safe-area-inset-top, 0px)) 12px 8px; }
.chat-head .back { display: none; }
.who { flex: 1; min-width: 0; justify-self: center; display: grid; text-align: center; background: var(--paper); border: 1px solid var(--line); border-radius: 24px; padding: 5px 16px; cursor: pointer; }
#status { font-size: .78rem; color: var(--muted); }
#status.on { color: var(--online); }
#banner { position: fixed; top: 0; left: 0; right: 0; z-index: 20; background: var(--buoy); color: #fff; text-align: center; padding: 6px; }
#msgs { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 6px; }
.msg { max-width: min(80%, 520px); padding: 8px 13px; border-radius: 18px 18px 18px 5px; background: var(--paper); border: 1px solid var(--line); align-self: flex-start; white-space: pre-wrap; overflow-wrap: anywhere; }
.msg.mine { align-self: flex-end; background: linear-gradient(135deg, #6d55b8, #54489a); color: #fff; border-radius: 18px 18px 5px 18px; }
.meta { display: block; font-size: .7rem; opacity: .65; text-align: right; white-space: normal; }
.mine .tick::before { content: " ✓"; }
.mine.read .tick::before { content: " ✓✓"; }
#msgs.saved .tick { display: none; }
#composer { position: relative; display: flex; gap: 8px; align-items: flex-end; padding: 8px 10px calc(10px + env(safe-area-inset-bottom, 0px)); }
#composer .icbtn { background: var(--paper); border: 1px solid var(--line); width: 46px; height: 46px; }
#text { flex: 1; resize: none; max-height: 140px; border-radius: 23px; }
#micBtn.rec { background: var(--buoy); }
#attachMenu { position: absolute; left: 10px; bottom: calc(100% + 4px); z-index: 5; display: grid; min-width: 210px; background: var(--paper); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
#attachMenu button { background: none; border: 0; padding: 13px 16px; text-align: left; }
#upBar { padding: 6px 14px; font-size: .85rem; color: var(--muted); }
.att { display: block; max-width: 100%; max-height: 320px; border-radius: 12px; margin-bottom: 4px; }
video.att { width: min(280px, 100%); }
audio.att { width: min(260px, 60vw); }
a.filecard { display: flex; gap: 10px; align-items: center; color: inherit; text-decoration: none; min-width: 180px; }
.filecard .fic { font-size: 1.8rem; }
.filecard .fnm { display: grid; min-width: 0; }
.filecard b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 220px; }
.gift-msg { align-self: center; flex: none; width: min(260px, 85%); display: grid; justify-items: center; gap: 6px; text-align: center; padding: 14px; border-radius: 22px; background: var(--paper); border: 1px solid var(--line); margin: 6px 0; }
.gift-msg img { width: 130px; height: 130px; object-fit: contain; border-radius: 14px; }
.gift-msg .meta { text-align: center; }

.post { margin: 8px 10px; padding: 10px; border-radius: 22px; background: var(--paper); border: 1px solid var(--line); display: grid; gap: 10px; }
.post-head { display: flex; gap: 10px; align-items: center; background: linear-gradient(100deg, #10493f, #123b38); color: #fff; border-radius: 16px; padding: 10px 12px; }
.post-head .ava { width: 40px; height: 40px; font-size: 1rem; cursor: pointer; }
.post-head small { display: block; color: #a9c9c1; }
.post-head .icbtn { margin-left: auto; width: 32px; height: 32px; }
.post-body { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.post img.att { width: 100%; }
.acts { display: flex; gap: 8px; align-items: center; border-top: 1px solid var(--line); padding-top: 10px; }
.acts button { display: flex; gap: 5px; align-items: center; background: var(--fog); border: 1px solid var(--line); border-radius: 12px; padding: 6px 10px; font-size: .85rem; }
.acts button.on { color: #ff6b81; }
.acts svg.i { width: 18px; height: 18px; }
.acts span { margin-left: auto; color: var(--muted); font-size: .85rem; display: flex; gap: 4px; align-items: center; }
.cmt { display: flex; gap: 10px; text-align: left; }
.cmt p { margin: 0; overflow-wrap: anywhere; }

.profile-top { display: grid; justify-items: center; gap: 10px; padding: calc(20px + env(safe-area-inset-top, 0px)) 14px 16px; background: linear-gradient(170deg, #7453a3, #3a4f95 60%, #24305f); color: #fff; text-align: center; position: relative; flex: none; }
.profile-top .corner { position: absolute; top: 12px; right: 12px; background: rgba(255,255,255,.12); }
.profile-top .uname { font-size: 1.35rem; font-weight: 800; }
.pill { background: rgba(0,0,0,.18); border: 1px solid rgba(255,255,255,.16); color: #fff; border-radius: 20px; padding: 4px 14px; font-size: .85rem; }
.quick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; width: 100%; }
.quick button { display: grid; justify-items: center; gap: 2px; background: rgba(255,255,255,.13); border: 1px solid rgba(255,255,255,.18); color: #fff; border-radius: 16px; padding: 8px 2px; font-size: .75rem; }
.info { padding: 14px 16px; display: grid; gap: 8px; color: var(--muted); }
.info strong { color: var(--ink); font-size: 1.1rem; }
.seg { display: flex; gap: 8px; padding: 0 14px 10px; }
.seg button.danger { background: var(--buoy); color: #fff; }
.seg button { flex: 1; background: var(--fog); border: 1px solid var(--line); border-radius: 20px; padding: 8px; font-weight: 600; font-size: .85rem; }
.seg button[aria-pressed="true"] { background: #333649; }
.grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 0 12px; }
.tile { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 10px 6px; border-radius: 18px; background: var(--fog); border: 1px solid var(--line); text-align: center; font-size: .78rem; }
.tile img { width: 100%; max-width: 84px; aspect-ratio: 1; object-fit: contain; border-radius: 10px; }
.tile.sel { border-color: var(--violet); background: rgba(169,140,245,.2); }
.tile .price { color: #ffcf6b; font-weight: 700; background: rgba(255,190,70,.13); border-radius: 12px; padding: 2px 10px; }

.group { list-style: none; margin: 0 0 14px; padding: 0 14px; }
.group h3 { font-size: .75rem; color: var(--muted); text-transform: uppercase; margin: 6px 4px; font-weight: 600; }
.item { width: 100%; display: flex; align-items: center; gap: 14px; background: none; border: 0; border-bottom: 1px solid var(--line); padding: 10px 4px; text-align: left; }
.item .sq { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; color: #fff; flex: none; }
.item .sq svg.i { width: 19px; height: 19px; }
.item span:nth-child(2) { flex: 1; }
.item em { font-style: normal; color: var(--muted); font-size: .92rem; }
.switch { width: 46px; height: 28px; border-radius: 14px; background: #4a4d60; position: relative; flex: none; }
.switch::after { content: ""; position: absolute; width: 22px; height: 22px; border-radius: 50%; background: #fff; top: 3px; left: 3px; transition: left .15s; }
[aria-checked="true"] .switch { background: var(--online); }
[aria-checked="true"] .switch::after { left: 21px; }

.form { padding: 8px 16px; display: grid; gap: 12px; justify-items: stretch; text-align: center; }
.form .ava.big { justify-self: center; }
.editbox, .nameform { display: grid; gap: 10px; justify-items: center; }
.editbtns { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; }
.nameform .btns { display: flex; gap: 8px; }
#reels { display: flex; justify-content: center; gap: 6px; }
.reel { width: 34px; height: 52px; display: grid; place-items: center; background: var(--fog); border-radius: 10px; font-size: 1.6rem; font-weight: 700; }
#reels.won .reel { color: #ffcf6b; }
.chform { display: grid; gap: 10px; padding: 8px 16px 12px; }

#userSheet, #chSheet, #roleSheet, #giftSheet, #sheet { position: fixed; inset: 0; z-index: 10; background: rgba(0,0,0,.6); display: flex; align-items: flex-end; justify-content: center; }
#sheet { z-index: 12; }
.sheet { width: min(100%, 480px); max-height: 90dvh; overflow-y: auto; background: var(--paper); border: 1px solid var(--line); border-radius: 26px 26px 0 0; padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; gap: 12px; }
.sheet > * { flex: none; }
.sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 1.1rem; }
.sheet .grid3 { padding: 0; }
#userBody { margin: 0 -16px; }
.uprof { display: flex; flex-direction: column; text-align: center; gap: 10px; }
#chSheetBody { align-items: center; }
.rtitle { color: var(--violet); font-weight: 800; }
.upg { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; justify-items: center; gap: 10px; text-align: center; font-size: .8rem; color: var(--muted); }
.slot { width: 76px; height: 76px; border-radius: 16px; background: var(--fog); display: grid; place-items: center; }
.slot img { width: 68px; height: 68px; object-fit: contain; }
.wheel { width: 140px; height: 140px; position: relative; display: grid; place-items: center; }
.ring { position: absolute; inset: 0; border-radius: 50%; -webkit-mask: radial-gradient(closest-side, #0000 83%, #000 85%); mask: radial-gradient(closest-side, #0000 83%, #000 85%); }
.arrow { position: absolute; inset: 0; transition: transform 4s cubic-bezier(.12,.7,.1,1); }
.arrow::before { content: ""; position: absolute; top: -3px; left: calc(50% - 7px); border: 7px solid transparent; border-top: 12px solid #fff; }
.wheel b { font-size: 1.5rem; color: var(--ink); display: block; }
.scroll { max-height: 34dvh; overflow-y: auto; }
#toast { position: fixed; top: calc(14px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); z-index: 25; background: #2b3550; color: #fff; border-radius: 22px; padding: 10px 20px; max-width: 90vw; }

@media (max-width: 760px) {
  #app { grid-template-columns: minmax(0, 1fr); }
  #chat { display: none; }
  #app.chat-open #side { display: none; }
  #app.chat-open #chat { display: flex; }
  .chat-head .back { display: grid; }
}
@media (prefers-reduced-motion: reduce) { #snow { display: none; } .arrow { transition: none; } }
#call { position: fixed; inset: 0; z-index: 32; background: linear-gradient(200deg, #249dd6 0%, #3f8ae6 40%, #6a5fe9 75%, #865ce0 100%); color: #fff; display: flex; flex-direction: column; align-items: center; text-align: center; padding: env(safe-area-inset-top, 0px) 0 calc(28px + env(safe-area-inset-bottom, 0px)); overflow: hidden; }
#callMin { position: absolute; left: 12px; top: calc(12px + env(safe-area-inset-top, 0px)); z-index: 2; }
#callInfo { flex: 1; display: flex; flex-direction: column; align-items: center; padding-top: 16vh; position: relative; z-index: 1; text-shadow: 0 1px 6px rgba(0,0,0,.25); }
.halo { border-radius: 50%; padding: 10px; background: rgba(255,255,255,.07); box-shadow: 0 0 0 10px rgba(255,255,255,.05); margin-bottom: 30px; }
#callAva { width: 152px; height: 152px; font-size: 3.6rem; }
#callName { font-size: 2rem; font-weight: 400; }
#callStatus { margin: 10px 0; font-size: 1.05rem; }
#callStatus.wait::after { content: " ·"; animation: dots 1.2s steps(1) infinite; }
@keyframes dots { 33% { content: " · ·"; } 66% { content: " · · ·"; } }
.call-btns { position: relative; z-index: 1; display: flex; justify-content: space-evenly; width: min(100%, 460px); }
.call-btns button { background: none; border: 0; padding: 0; width: 84px; display: grid; justify-items: center; gap: 8px; font-size: .82rem; color: #fff; }
.rnd { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; background: rgba(176,130,255,.55); }
.rnd svg.i { width: 30px; height: 30px; }
.call-btns [aria-pressed="true"] .rnd, #callVideo[aria-pressed="false"] .rnd { background: #fff; color: #6a55c9; }
#callEnd .rnd { background: #ee1d2e; }
#callAccept .rnd { background: #2fc25b; }
#remoteVideo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; background: #000; }
#localVideo { position: absolute; right: 14px; top: calc(14px + env(safe-area-inset-top, 0px)); width: 104px; height: 148px; object-fit: cover; border-radius: 14px; z-index: 2; transform: scaleX(-1); background: #000; }
#call.has-video .halo { display: none; }
#callBar { position: fixed; left: 0; right: 0; top: 0; z-index: 31; border: 0; background: #2fa66a; color: #fff; font-weight: 700; padding: calc(6px + env(safe-area-inset-top, 0px)) 12px 6px; }
.callmsg { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 28px; min-width: 230px; text-align: left; white-space: normal; }
.callmsg span { display: grid; gap: 2px; }
.callmsg small { opacity: .85; }
.callmsg b { color: #5be08a; }
.callmsg b.miss { color: #ff6b6b; }
</style>
</head>
<body>

<main id="auth" hidden>
  <section class="auth-card">
    <div class="logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 3.5 2.5 11.2l5.5 3.3.7 4.9 3.3-3.2 5.7 4.3z"/></svg></div>
    <form id="authForm">
      <h1 id="authTitle">Вход</h1>
      <p class="sub">Номер телефона не нужен: достаточно имени и пароля.</p>
      <label class="field">Имя<input id="name" autocomplete="username" minlength="2" maxlength="30" required></label>
      <label class="field">Пароль<input id="password" type="password" autocomplete="current-password" minlength="6" maxlength="72" required></label>
      <p class="error" id="authError" role="alert"></p>
      <button class="primary" id="authSubmit">Войти</button>
      <button type="button" class="link" id="authSwitch">Создать аккаунт</button>
    </form>
  </section>
</main>

<div id="snow" aria-hidden="true"></div>
<div id="toast" role="status" hidden></div>
<div id="banner" hidden>Нет соединения. Подключаемся заново…</div>
<div id="app" hidden>
  <aside id="side">
    <div class="side-head" id="sideHead">
      <button type="button" class="icbtn" id="headBack" aria-label="Назад" data-ic="back" hidden></button>
      <strong id="tabTitle">Чаты</strong>
      <button type="button" class="icbtn" id="hSearch" aria-label="Поиск" data-ic="search"></button>
      <button type="button" class="icbtn" id="hNew" aria-label="Новый чат" data-ic="edit"></button>
      <button type="button" class="icbtn" id="hPost" aria-label="Новый пост" data-ic="plus"></button>
    </div>
    <div class="chips" id="chatChips">
      <button type="button" data-f="all" aria-pressed="true">Все</button>
      <button type="button" data-f="unread" aria-pressed="false">Непрочитанные</button>
      <button type="button" data-f="personal" aria-pressed="false">Личные</button>
      <button type="button" data-f="channels" aria-pressed="false">Каналы</button>
    </div>
    <div class="chips" id="feedChips" hidden>
      <button type="button" data-f="all" aria-pressed="true">Для вас</button>
      <button type="button" data-f="fav" aria-pressed="false">Избранные</button>
      <button type="button" data-f="mine" aria-pressed="false">Мои</button>
      <button type="button" data-f="channels" aria-pressed="false">Сообщества</button>
    </div>
    <div class="panel" id="p-chats">
      <input id="search" type="search" placeholder="Поиск по имени или номеру" aria-label="Поиск пользователей" hidden>
      <ul id="list"></ul>
    </div>
    <div class="panel" id="p-feed" hidden><div id="feed"></div></div>
    <div class="panel" id="p-contacts" hidden>
      <input id="conSearch" type="search" placeholder="Поиск по контактам" aria-label="Поиск по контактам">
      <ul id="contacts"></ul>
    </div>
    <div class="panel" id="p-profile" hidden><div id="myProfile"></div></div>
    <div class="panel" id="p-settings" hidden><div id="settings"></div></div>
    <div class="panel" id="p-account" hidden>
      <div class="form">
        <span class="ava big" id="bigAva" role="button" tabindex="0" aria-label="Сменить фото"></span>
        <strong id="meName"></strong>
        <button type="button" class="soft" id="editProfile" aria-expanded="false">Редактировать профиль</button>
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
        <p class="sub" id="lottoHint"></p>
        <div id="reels" aria-live="polite"></div>
        <button type="button" class="primary" id="spin">Крутить</button>
      </div>
    </div>
    <div class="panel" id="p-admin" hidden>
      <div class="form" id="adminBox">
        <label class="field">Ник<input id="admName" autocomplete="off" list="admUsers"></label>
        <datalist id="admUsers"></datalist>
        <label class="field">Новый пароль<input id="admPass" autocomplete="off"></label>
        <button type="button" class="primary" id="admReset">Сбросить пароль</button>
        <label class="field">Сапфиры (можно с минусом)<input id="admStars" type="number" inputmode="numeric"></label>
        <button type="button" class="primary" id="admGive">Изменить баланс</button>
        <button type="button" class="primary danger" id="admBan">Забанить</button>
        <button type="button" class="soft" id="admUnban">Разбанить</button>
        <div id="ownerBox" class="form" style="padding:0" hidden>
          <button type="button" class="primary" id="admGrant">Дать админа</button>
          <button type="button" class="primary danger" id="admRevoke">Снять админа</button>
          <label class="field">Роль (например: Модератор или VIP)<input id="admRole" maxlength="24" autocomplete="off"></label>
          <button type="button" class="primary" id="admSetRole">Поставить роль</button>
          <button type="button" class="soft" id="admClearRole">Убрать роль</button>
        </div>
        <p class="sub" id="admMsg"></p>
      </div>
    </div>
    <div class="panel" id="p-channels" hidden>
      <form id="chCreate" class="chform">
        <input id="chName" placeholder="Название нового канала" minlength="2" maxlength="40" required>
        <textarea id="chDesc" placeholder="Описание (необязательно)" maxlength="200" rows="2"></textarea>
        <button class="primary">Создать канал</button>
        <p class="error" id="chErr" role="alert"></p>
      </form>
      <input id="chSearch" type="search" placeholder="Поиск каналов" aria-label="Поиск каналов">
      <ul id="chlist"></ul>
    </div>
    <nav id="tabs" aria-label="Разделы">
      <button type="button" data-tab="chats" aria-current="page"><span data-ic="chat"></span>Чаты</button>
      <button type="button" data-tab="feed"><span data-ic="feed"></span>Лента</button>
      <button type="button" data-tab="contacts"><span data-ic="user"></span>Контакты</button>
      <button type="button" data-tab="profile"><span class="ava" id="navAva"></span>Профиль</button>
    </nav>
  </aside>
  <section id="chat">
    <div class="chat-head" id="chatHead" hidden>
      <button type="button" class="icbtn back" id="back" aria-label="Назад к чатам" data-ic="back"></button>
      <div class="who" id="peerBox" role="button" tabindex="0" aria-label="Открыть профиль"><strong id="peerName"></strong><span id="status"></span></div>
      <button type="button" class="icbtn" id="callBtn" aria-label="Позвонить" data-ic="phone" hidden></button>
      <button type="button" class="link" id="chJoin" hidden></button>
    </div>
    <div id="msgs"><p class="placeholder">Выберите чат или найдите человека по имени.</p></div>
    <div id="upBar" hidden></div>
    <form id="composer" hidden>
      <button type="button" class="icbtn" id="attachBtn" aria-label="Прикрепить" aria-haspopup="true" data-ic="clip"></button>
      <textarea id="text" rows="1" maxlength="4000" placeholder="Сообщение" aria-label="Сообщение"></textarea>
      <button type="button" class="icbtn" id="giftBtn" aria-label="Подарить подарок" data-ic="gift"></button>
      <button type="button" class="icbtn" id="micBtn" aria-label="Записать голосовое" data-ic="mic"></button>
      <button class="icbtn" aria-label="Отправить" data-ic="send"></button>
      <div id="attachMenu" hidden>
        <button type="button" data-k="media">Фото или видео</button>
        <button type="button" data-k="file">Файл</button>
      </div>
      <input type="file" id="fileMedia" accept="image/*,video/*" multiple hidden>
      <input type="file" id="fileAny" multiple hidden>
    </form>
  </section>
</div>

<div id="call" role="dialog" aria-modal="true" aria-label="Звонок" hidden>
  <video id="remoteVideo" autoplay playsinline muted hidden></video>
  <video id="localVideo" autoplay playsinline muted hidden></video>
  <button type="button" class="icbtn" id="callMin" aria-label="Свернуть звонок" data-ic="min"></button>
  <div id="callInfo">
    <div class="halo"><span class="ava" id="callAva"></span></div>
    <strong id="callName"></strong>
    <p id="callStatus" role="status"></p>
  </div>
  <div class="call-btns">
    <button type="button" id="callSpeaker" aria-pressed="false"><span class="rnd" data-ic="speaker"></span><span class="lbl">Динамик</span></button>
    <button type="button" id="callVideo" aria-pressed="false"><span class="rnd" data-ic="camoff"></span><span class="lbl">Вкл. видео</span></button>
    <button type="button" id="callMute" aria-pressed="false"><span class="rnd" data-ic="mic"></span><span class="lbl">Выкл. звук</span></button>
    <button type="button" id="callAccept"><span class="rnd" data-ic="phone"></span><span class="lbl">Ответить</span></button>
    <button type="button" id="callEnd"><span class="rnd" data-ic="hangup"></span><span class="lbl">Завершить</span></button>
  </div>
  <audio id="callAudio" autoplay></audio>
</div>
<button type="button" id="callBar" hidden></button>
<div id="userSheet" hidden><div class="sheet" role="dialog" aria-modal="true" aria-label="Профиль">
  <div class="sheet-head"><strong>Профиль</strong><button type="button" class="link" id="userClose">Закрыть</button></div>
  <div class="uprof" id="userBody"></div>
</div></div>
<div id="chSheet" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="chSheetTitle">
  <div class="sheet-head"><strong id="chSheetTitle"></strong><button type="button" class="link" id="chSheetClose">Закрыть</button></div>
  <div class="uprof" id="chSheetBody"></div>
</div></div>
<div id="roleSheet" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="roleTitle">
  <div class="sheet-head"><strong class="rtitle" id="roleTitle">ADMIN</strong><button type="button" class="link" id="roleClose">Закрыть</button></div>
  <p>Роль ADMIN — это человек, который получил роль администратора: либо он её заслужил, либо это его друг, либо он был 1 из 10 первых людей.</p>
</div></div>
<div id="giftSheet" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="giftTo">
  <div class="sheet-head"><strong id="giftTo"></strong><button type="button" class="link" id="giftClose">Закрыть</button></div>
  <p class="sub">Баланс: <strong id="giftBal"></strong> 💎</p>
  <div class="grid3" id="giftList"></div>
  <p class="error" id="giftErr" role="alert"></p>
</div></div>
<div id="sheet" hidden><div class="sheet" role="dialog" aria-modal="true">
  <div class="sheet-head"><strong id="sheetTitle"></strong><button type="button" class="link" id="sheetClose">Закрыть</button></div>
  <div id="sheetBody" class="uprof"></div>
</div></div>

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
const admTag = (on, role) => (on || role
  ? h('span', { className: 'tags' },
      on ? h('span', { className: 'adm', textContent: 'ADMIN', tabIndex: 0, title: 'Что значит ADMIN', onclick: openRole, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') openRole(e); } }) : '',
      role ? h('span', { className: 'role', textContent: role }) : '')
  : '');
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

// ---------- Значки ----------
const IC = {
  back: '<path d="M19 12H5m6-7-7 7 7 7"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12 7.7L3.5 20.5l1.4-4.4A8.5 8.5 0 1 1 21 11.5z"/>',
  feed: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  clip: '<path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9 17.4a1.6 1.6 0 0 1-2.4-2.4L14 7.5"/>',
  gift: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 7 7 6 7 4.5S10 2 12 7c2-5 5-4 5-2.500S15 7 12 7z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  send: '<path d="M21 3 3 11l7 3 3 7z"/>', heart: '<path d="M12 20S3 14.500 3 8.500A4.500 4.500 0 0 1 12 6a4.500 4.500 0 0 1 9 2.500C21 14.500 12 20 12 20z"/>',
  repost: '<path d="M7 7h11v5M17 17H6v-5m12-8 3 3-3 3M6 20l-3-3 3-3"/>', star: '<path d="m12 3 2.7 5.7 6.3.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
  snow: '<path d="M12 2v20M3 7l18 10M21 7 3 17"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  shield: '<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z"/>', up: '<path d="M12 20V5m-7 7 7-7 7 7"/>',
  phone: '<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 8 8L18 15l3 2v4c-10 1-19-8-18-18z"/>',
  min: '<path d="M20 4l-6 6m0-5v5h5M4 20l6-6m-5 0h5v5"/>',
  speaker: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6"/>',
  camoff: '<path d="M3 7h11v10H3zM14 11l7-4v10l-7-4M3 3l18 18"/>',
  cam: '<path d="M3 7h11v10H3zM14 11l7-4v10l-7-4"/>',
  hangup: '<path d="M3 15c0-8 18-8 18 0l-4 1.500-1.500-3.500c-2-.8-5-.8-7 0L7 16.500z"/>',
  out: '<path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
};
const ico = (n) => { const s = h('span'); s.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; return s.firstChild; };
document.querySelectorAll('[data-ic]').forEach((el) => el.append(ico(el.dataset.ic)));

function toast(text) {
  const t = $('#toast'); t.textContent = text; t.hidden = false;
  clearTimeout(t.timer); t.timer = setTimeout(() => (t.hidden = true), 2600);
}
const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) });
function openSheet(title, ...kids) { $('#sheetTitle').textContent = title; $('#sheetBody').replaceChildren(...kids); $('#sheet').hidden = false; }
let spinning = false;
function closeSheet() { if (!spinning) $('#sheet').hidden = true; }
$('#sheetClose').onclick = closeSheet;
$('#sheet').onclick = (e) => { if (e.target.id === 'sheet') closeSheet(); };

// ---------- Снег ----------
function snow(on) {
  $('#snow').replaceChildren(...(on ? [...Array(30)].map(() => {
    const i = h('i'), s = 2 + Math.random() * 3;
    i.style.cssText = 'left:' + Math.random() * 100 + '%;width:' + s + 'px;height:' + s + 'px;opacity:' + (.2 + Math.random() * .5) + ';animation-duration:' + (9 + Math.random() * 14) + 's;animation-delay:-' + Math.random() * 20 + 's';
    return i;
  }) : []));
}
snow(local.getItem('snow') !== '0');

// ---------- Подарки ----------
const GIFTS = __GIFTS__;
const gimg = (id) => (GIFTS[id] || GIFTS['blue-gift']);
const fmtStars = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function setMe(u) { Object.assign(me, u); renderMarket(); }
function renderMarket() { if (!me) return; if (!$('#p-profile').hidden) renderMyProfile(); if (!$('#p-settings').hidden) renderSettings(); }
function giftTile(id, extra, onclick) {
  const g = gimg(id);
  const el = h(onclick ? 'button' : 'div', { className: 'tile', type: 'button' }, h('img', { src: g.img, alt: g.name }), h('span', { textContent: g.name }), extra || '');
  if (onclick) el.onclick = () => onclick(el);
  return el;
}
const priceTag = (n) => h('span', { className: 'price', textContent: '💎 ' + n });
let giftPeer = null;
function closeGifts() { $('#giftSheet').hidden = true; }
function openRole(e) { e.preventDefault(); e.stopPropagation(); $('#roleSheet').hidden = false; }
function closeRole() { $('#roleSheet').hidden = true; }
$('#roleClose').onclick = closeRole;
$('#roleSheet').onclick = (e) => { if (e.target.id === 'roleSheet') closeRole(); };
function openGifts(peer) {
  giftPeer = peer || null;
  $('#giftTo').textContent = peer ? 'Подарок для ' + peer.username : 'Подарки';
  $('#giftBal').textContent = fmtStars(me.stars || 0);
  $('#giftErr').textContent = '';
  $('#giftList').replaceChildren(...Object.entries(GIFTS).filter(([, g]) => !g.hidden).map(([id, g]) => giftTile(id, priceTag(g.price), () => previewGift(id))));
  $('#giftSheet').hidden = false;
}
function previewGift(id) {
  const g = GIFTS[id], peer = giftPeer;
  const buy = h('button', { type: 'button', className: 'primary', disabled: (me.stars || 0) < g.price, textContent: (peer ? 'Подарить за ' : 'Купить себе за ') + g.price + ' 💎' });
  const err = h('p', { className: 'error' });
  buy.onclick = async () => {
    buy.disabled = true;
    try {
      setMe(await post(peer ? '/api/gift' : '/api/market/buy', peer ? { to: peer.id, item: id } : { item: id }));
      closeSheet(); closeGifts(); toast(peer ? 'Подарок отправлен' : 'Подарок лежит в профиле');
    } catch (e) { err.textContent = e.message; buy.disabled = false; }
  };
  openSheet(peer ? 'Отправить подарок' : 'Купить подарок',
    h('div', { className: 'gift-msg' }, h('img', { src: g.img, alt: g.name }), h('strong', { textContent: g.name }),
      h('p', { className: 'sub', textContent: peer ? peer.username + ' сможет увидеть его в своём профиле.' : 'Появится в вашем профиле.' })),
    h('p', { className: 'sub', textContent: 'У вас ' + fmtStars(me.stars || 0) + ' сапфиров' }), buy, err);
}
$('#giftBtn').onclick = () => { if (active && active.id !== me.id) openGifts(active); };
$('#giftClose').onclick = closeGifts;
$('#giftSheet').onclick = (e) => { if (e.target.id === 'giftSheet') closeGifts(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); closeGifts(); closeUser(); closeRole(); } });

// ---------- Апгрейдер ----------
function openUpgrader() {
  const stake = new Set(); let target = null, turn = 0;
  const total = () => (me.giftList || []).filter((g) => stake.has(g.n)).reduce((s, g) => s + gimg(g.item).price, 0);
  const chance = () => (target && total() && GIFTS[target].price > total() ? Math.min(95, 90 * total() / GIFTS[target].price) : 0);
  const left = h('div', { className: 'slot' }), right = h('div', { className: 'slot' });
  const leftSum = h('div'), rightSum = h('div'), pct = h('b'), ring = h('div', { className: 'ring' }), arrow = h('div', { className: 'arrow' });
  const mine = h('div', { className: 'grid3 scroll' }), goals = h('div', { className: 'grid3 scroll' });
  const go = h('button', { type: 'button', className: 'primary violet' });
  const paint = () => {
    const c = chance(), first = (me.giftList || []).find((g) => stake.has(g.n));
    left.replaceChildren(first ? h('img', { src: gimg(first.item).img, alt: '' }) : '◇');
    right.replaceChildren(target ? h('img', { src: GIFTS[target].img, alt: '' }) : '◇');
    leftSum.textContent = '💎 ' + total(); rightSum.textContent = '💎 ' + (target ? GIFTS[target].price : 0);
    pct.textContent = c.toFixed(1) + '%';
    ring.style.background = 'conic-gradient(#3ddc97 0 ' + c + '%, #b0485f ' + c + '% 100%)';
    go.textContent = 'Апгрейд · ' + c.toFixed(1) + '%'; go.disabled = !c;
    mine.replaceChildren(...(me.giftList || []).map((g) => {
      const t = giftTile(g.item, h('span', { className: 'sub', textContent: '💎 ' + gimg(g.item).price + ' · #' + g.n }), () => {
        if (spinning) return;
        if (stake.has(g.n)) stake.delete(g.n); else if (stake.size < 6) stake.add(g.n);
        paint();
      });
      if (stake.has(g.n)) t.classList.add('sel');
      return t;
    }));
    if (!(me.giftList || []).length) mine.replaceChildren(h('p', { className: 'sub', textContent: 'Сначала купите подарок.' }));
    goals.replaceChildren(...Object.entries(GIFTS).filter(([, g]) => !g.hidden && g.price > total()).map(([id, g]) => {
      const t = giftTile(id, h('span', { className: 'sub', textContent: '💎 ' + g.price }), () => { if (spinning) return; target = id; paint(); });
      if (id === target) t.classList.add('sel');
      return t;
    }));
  };
  go.onclick = async () => {
    const c = chance();
    if (!c || !confirm('Поставить ' + stake.size + ' подарк. на ' + total() + ' 💎? Шанс ' + c.toFixed(1) + '%. При неудаче они пропадут.')) return;
    spinning = true; go.disabled = true;
    try {
      const r = await post('/api/upgrade', { stake: [...stake], target });
      // стрелка останавливается ровно там, где выпало число на сервере
      turn = (Math.floor(turn / 360) + 6) * 360 + r.roll * 3.6;
      arrow.style.transform = 'rotate(' + turn + 'deg)';
      await new Promise((ok) => setTimeout(ok, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 4100));
      stake.clear(); target = null; setMe(r.user); paint();
      toast(r.won ? 'Удача! Подарок ваш' : 'Не повезло, ставка сгорела');
    } catch (e) { toast(e.message); go.disabled = false; }
    spinning = false;
  };
  openSheet('Апгрейдер',
    h('div', { className: 'upg' }, h('div', {}, 'Ставка', left, leftSum),
      h('div', { className: 'wheel' }, ring, arrow, h('div', {}, pct, 'Шанс')), h('div', {}, 'Цель', right, rightSum)),
    h('strong', { textContent: '1. Что поставить (до 6)' }), mine,
    h('strong', { textContent: '2. Что получить' }), goals, go,
    h('p', { className: 'sub', textContent: 'Только игровые подарки. Шанс = 90% × ставка / цель, максимум 95%.' }));
  paint();
}

// ---------- Профиль ----------
let profTab = 'gifts';
function profileNodes(u, own) {
  const list = u.giftList || [];
  const big = h('span', { className: 'ava big' });
  setAva(big, u.username, u.id, u.av);
  const quick = (icon, label, fn) => { const b = h('button', { type: 'button' }, ico(icon), label); b.onclick = fn; return b; };
  const balance = own ? h('button', { type: 'button', className: 'pill', textContent: 'Баланс: 💎 ' + fmtStars(u.stars || 0) + ' ›' }) : h('span', { className: 'pill', textContent: '💎 ' + fmtStars(u.stars || 0) });
  if (own) balance.onclick = () => openGifts();
  const top = h('div', { className: 'profile-top' }, big,
    h('span', { className: 'uname' }, u.username, admTag(u.admin, u.role)),
    balance,
    h('div', { className: 'quick' }, ...(own
      ? [quick('gift', 'Подарки', () => openGifts()), quick('up', 'Апгрейдер', openUpgrader), quick('edit', 'Изменить', () => showTab('account')), quick('gear', 'Настройки', () => showTab('settings'))]
      : [quick('chat', 'Чат', () => { closeUser(); showTab('chats'); openChat({ id: u.id, username: u.username, admin: u.admin, role: u.role }); }),
         quick('phone', 'Звонок', () => { closeUser(); startCall(u); }),
         quick('gift', 'Подарок', () => openGifts(u))])));
  const info = h('div', { className: 'info' },
    h('strong', { textContent: '@' + u.username.replace(/ /g, '_').toLowerCase() }),
    h('span', { textContent: 'С нами с ' + new Date(u.created || Date.now()).toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' }) }),
    h('span', { textContent: u.num ? '№ ' + fmtNum(u.num) : 'Номер ещё не выбран' }));
  const body = h('div');
  const seg = h('div', { className: 'seg' }, ...[['gifts', 'Подарки'], ['posts', 'Посты']].map(([id, label]) => {
    const b = h('button', { type: 'button', textContent: label });
    b.setAttribute('aria-pressed', String(profTab === id));
    b.onclick = () => { profTab = id; [...seg.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); fill(); };
    return b;
  }));
  // picked: null в обычном режиме, иначе набор отмеченных подарков
  let picked = null;
  function fillGifts() {
    if (!list.length) return body.replaceChildren(h('p', { className: 'empty', textContent: 'Подарков пока нет' }));
    const grid = h('div', { className: 'grid3' }, ...list.map((g) => {
      const t = giftTile(g.item, h('span', { className: 'sub', textContent: '#' + g.n }), picked && (() => {
        if (picked.has(g.n)) picked.delete(g.n); else picked.add(g.n);
        fillGifts();
      }));
      if (picked) t.setAttribute('aria-pressed', String(picked.has(g.n)));
      if (picked && picked.has(g.n)) t.classList.add('sel');
      return t;
    }));
    if (!own) return body.replaceChildren(grid);
    const btn = (text, cls, fn) => { const b = h('button', { type: 'button', className: cls, textContent: text }); b.onclick = fn; return b; };
    if (!picked) return body.replaceChildren(h('div', { className: 'seg' }, btn('Убрать подарки', 'soft', () => { picked = new Set(); fillGifts(); })), grid);
    const del = btn('Убрать выбранные (' + picked.size + ')', 'primary danger', async () => {
      if (!confirm('Убрать подарки (' + picked.size + ') навсегда? Сапфиры за них не вернутся.')) return;
      del.disabled = true;
      try { setMe(await post('/api/profile/gifts/remove', { gifts: [...picked] })); toast('Подарки убраны'); } catch (e) { toast(e.message); del.disabled = false; }
    });
    del.disabled = !picked.size;
    body.replaceChildren(h('div', { className: 'seg' }, btn('Отмена', 'soft', () => { picked = null; fillGifts(); }), del), grid);
  }
  async function fill() {
    if (profTab === 'gifts') return fillGifts();
    try {
      const posts = (await api('/api/feed')).filter((p) => p.author.id === u.id);
      if (profTab === 'posts') body.replaceChildren(...(posts.length ? posts.map(postCard) : [h('p', { className: 'empty', textContent: 'Постов пока нет' })]));
    } catch (e) { body.replaceChildren(h('p', { className: 'empty', textContent: e.message })); }
  }
  fill();
  return [top, info, seg, body];
}
function renderMyProfile() {
  if ($('#myProfile [aria-pressed="true"].tile, #myProfile .seg .danger')) { if ((me.giftList || []).length === $('#myProfile').querySelectorAll('.tile').length) return; }
  $('#myProfile').replaceChildren(...profileNodes(me, true)); }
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
    if (u.banned) box.replaceChildren(h('p', { className: 'empty', textContent: '👻 ' + u.username }));
    else box.replaceChildren(...profileNodes(u, false));
  } catch (err) { if (req === userReq) box.replaceChildren(h('p', { className: 'error', textContent: err.message })); }
}
$('#userClose').onclick = closeUser;
$('#userSheet').onclick = (e) => { if (e.target.id === 'userSheet') closeUser(); };

// ---------- Лента ----------
let feedFilter = 'all', feedPosts = [];
async function loadFeed() {
  try { feedPosts = await api('/api/feed'); } catch (e) { $('#feed').replaceChildren(h('p', { className: 'empty', textContent: e.message })); return; }
  renderFeed();
}
function renderFeed() {
  const list = feedPosts.filter((p) => (feedFilter === 'fav' ? p.fav : feedFilter === 'mine' ? p.author.id === me.id : true));
  $('#feed').replaceChildren(...(list.length ? list.map(postCard) : [h('p', { className: 'empty', textContent: 'Здесь пока пусто. Нажмите «+», чтобы написать пост.' })]));
}
function postCard(p) {
  const card = h('article', { className: 'post' });
  const paint = (x) => {
    const a = h('span', { className: 'ava' });
    setAva(a, x.author.username, x.author.id, x.author.av);
    const head = h('div', { className: 'post-head' }, profAva(a, x.author.id),
      h('div', {}, h('strong', {}, x.author.username, admTag(x.author.admin, x.author.role)), h('small', { textContent: fmtWhen(x.created_at) + (x.repost ? ' · репост от ' + x.repost : '') })));
    if (x.author.id === me.id || me.admin) {
      const del = h('button', { type: 'button', className: 'icbtn', ariaLabel: 'Удалить пост' }, ico('trash'));
      del.onclick = async () => { if (!confirm('Удалить пост?')) return; try { await post('/api/feed/' + x.id + '/delete'); card.remove(); feedPosts = feedPosts.filter((y) => y.id !== x.id); } catch (e) { toast(e.message); } };
      head.append(del);
    }
    const act = (icon, label, on, name, fn) => {
      const b = h('button', { type: 'button', className: on ? 'on' : '', ariaLabel: name }, ico(icon), label ? String(label) : '');
      b.onclick = fn || (async () => { try { const r = await post('/api/feed/' + x.id + '/' + icon); Object.assign(x, r); paint(x); } catch (e) { toast(e.message); } });
      return b;
    };
    card.replaceChildren(head,
      ...(x.body ? [h('p', { className: 'post-body', textContent: x.body })] : []),
      ...(x.file ? [fileNode(x.file)] : []),
      h('div', { className: 'acts' },
        act('heart', x.likes, x.liked, 'Нравится'),
        act('chat', x.comments.length, false, 'Комментарии', () => openComments(x, paint)),
        act('repost', '', false, 'Репостнуть', async () => { try { await post('/api/feed/' + x.id + '/repost'); toast('Добавлено в вашу ленту'); loadFeed(); } catch (e) { toast(e.message); } }),
        act('star', '', x.fav, 'В избранные'),
        h('span', {}, ico('eye'), String(x.views))));
  };
  paint(p);
  return card;
}
function openComments(p, repaint) {
  const list = h('div', { className: 'uprof' }), input = h('input', { placeholder: 'Комментарий', maxLength: 500, ariaLabel: 'Комментарий' });
  const send = h('button', { className: 'primary', textContent: 'Отправить' });
  const form = h('form', { className: 'uprof' }, input, send);
  const fill = () => list.replaceChildren(...(p.comments.length ? p.comments.map((c) => {
    const a = h('span', { className: 'ava row' });
    setAva(a, c.author.username, c.author.id, c.author.av);
    return h('div', { className: 'cmt' }, profAva(a, c.author.id), h('div', {}, h('strong', { textContent: c.author.username }), h('p', { textContent: c.body })));
  }) : [h('p', { className: 'sub', textContent: 'Комментариев пока нет' })]));
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    send.disabled = true;
    try { Object.assign(p, await post('/api/feed/' + p.id + '/comment', { body: input.value })); input.value = ''; fill(); repaint(p); } catch (err) { toast(err.message); }
    send.disabled = false;
  };
  fill();
  openSheet('Комментарии', list, form);
}
$('#hPost').onclick = () => {
  const text = h('textarea', { placeholder: 'Что нового?', maxLength: 2000, rows: 4, ariaLabel: 'Текст поста' });
  const file = h('input', { type: 'file', accept: 'image/*,video/*', ariaLabel: 'Фото или видео' });
  const send = h('button', { type: 'button', className: 'primary', textContent: 'Опубликовать' });
  const err = h('p', { className: 'error' });
  send.onclick = async () => {
    send.disabled = true; err.textContent = '';
    try {
      const f = file.files[0];
      if (f && f.size > MAX_FILE) throw new Error('Файл больше 20 МБ');
      const up = f ? await uploadFile(f, 'Отправка') : null;
      await post('/api/feed', { body: text.value, file: up ? up.id : '' });
      closeSheet(); loadFeed();
    } catch (e) { err.textContent = e.message; send.disabled = false; }
  };
  openSheet('Новый пост', text, file, send, err);
};

// ---------- Настройки ----------
function item(icon, color, label, value, fn) {
  const sq = h('span', { className: 'sq' }, ico(icon)); sq.style.background = color;
  const b = h('button', { type: 'button', className: 'item' }, sq, h('span', { textContent: label }), h('em', { textContent: value ? value + ' ›' : '›' }));
  b.onclick = fn;
  return b;
}
function toggle(icon, color, label, on, fn) {
  const b = item(icon, color, label, '', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); fn(v); });
  b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(on));
  b.lastChild.replaceWith(h('span', { className: 'switch' }));
  return b;
}
const group = (title, ...kids) => h('div', { className: 'group' }, ...(title ? [h('h3', { textContent: title })] : []), ...kids);
function renderSettings() {
  $('#settings').replaceChildren(
    group('', item('user', '#1e8cf0', 'Аккаунт', 'имя, фото, номер', () => showTab('account'))),
    group('Оформление',
      item('gear', '#3aa6e8', 'Тема', document.documentElement.dataset.theme === 'light' ? 'светлая' : 'тёмная', () => { const v = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; local.setItem('theme', v); applyTheme(v); renderSettings(); }),
      toggle('snow', '#40b4f0', 'Снег', local.getItem('snow') !== '0', (v) => { local.setItem('snow', v ? '1' : '0'); snow(v); })),
    group('Возможности',
      item('gift', '#ee4a6a', 'Маркет подарков', '', () => openGifts()),
      item('up', '#8b5cf6', 'Апгрейдер', '', openUpgrader),
      item('star', '#f5a623', 'Мои сапфиры', fmtStars(me.stars || 0), () => openGifts()),
      item('lock', '#2fbf71', 'Цена входящего сообщения', me.msgPrice ? me.msgPrice + ' 💎' : 'бесплатно', setPrice),
      item('feed', '#c44fd8', 'Каналы', '', () => showTab('channels')),
      ...(me.admin ? [item('shield', '#f0554a', 'Админ-панель', '', () => showTab('admin'))] : [])),
    group('', item('out', '#e0484d', 'Выйти', '', logout), item('trash', '#8a2c35', 'Удалить аккаунт', '', deleteAccount)));
}
function setPrice() {
  const input = h('input', { type: 'number', inputMode: 'numeric', min: 0, max: 10000, value: me.msgPrice || 0, ariaLabel: 'Цена в сапфирах' });
  const save = h('button', { type: 'button', className: 'primary', textContent: 'Сохранить' });
  save.onclick = async () => { try { setMe(await post('/api/profile/price', { price: input.value })); closeSheet(); toast('Цена сохранена'); } catch (e) { toast(e.message); } };
  openSheet('Платные сообщения', h('p', { className: 'sub', textContent: 'Столько сапфиров платит отправитель за каждое сообщение вам. 0 — бесплатно.' }), input, save);
}
function deleteAccount() {
  const input = h('input', { type: 'password', placeholder: 'Пароль', ariaLabel: 'Пароль', autocomplete: 'current-password' });
  const b = h('button', { type: 'button', className: 'primary danger', textContent: 'Удалить навсегда' });
  b.onclick = async () => { try { await post('/api/profile/delete', { password: input.value }); closeSheet(); logout(); } catch (e) { toast(e.message); } };
  openSheet('Удалить аккаунт', h('p', { className: 'sub', textContent: 'Войти в этот аккаунт больше не получится.' }), input, b);
}

// ---------- Шапка, фильтры, голосовые ----------
let chatFilter = 'all';
function chips(sel, fn) {
  const box = $(sel);
  box.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f === 'channels') return showTab('channels');
    [...box.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    fn(b.dataset.f);
  };
}
chips('#chatChips', (f) => { chatFilter = f; renderList(convs); });
chips('#feedChips', (f) => { feedFilter = f; renderFeed(); });
$('#hSearch').onclick = () => { const s = $('#search'); s.hidden = !s.hidden; if (s.hidden) { s.value = ''; renderList(convs); } else s.focus(); };
$('#hNew').onclick = () => showTab('contacts');
$('#headBack').onclick = () => showTab(curTab === 'channels' || curTab === 'settings' ? 'profile' : 'settings');
$('#conSearch').oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(renderContacts, 200); };

let recorder = null;
$('#micBtn').onclick = async () => {
  if (recorder) return recorder.stop();
  if (!active || !navigator.mediaDevices || !window.MediaRecorder) return toast('Запись голоса здесь недоступна (нужен HTTPS и чат с человеком)');
  const peer = active;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('Нет доступа к микрофону'); }
  const parts = [];
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => parts.push(e.data);
  recorder.onstop = async () => {
    const type = (recorder.mimeType || 'audio/webm').split(';')[0];
    recorder = null; $('#micBtn').classList.remove('rec');
    stream.getTracks().forEach((t) => t.stop());
    if (!active || active.id !== peer.id) return;
    await sendFiles([new File(parts, 'Голосовое сообщение.' + (type.includes('mp4') ? 'm4a' : 'webm'), { type })]);
  };
  recorder.start(); $('#micBtn').classList.add('rec'); toast('Идёт запись. Нажмите ещё раз, чтобы отправить');
};

// ---------- Звонки (WebRTC): голос идёт напрямую, сервер только соединяет ----------
let call = null;
// Как звонок называется для того, кто смотрит
function callTitle(m, viewer) {
  const s = m.call.status;
  if (m.sender_id === viewer) return s === 'cancelled' ? 'Отменённый звонок' : 'Исходящий звонок';
  return s === 'declined' ? 'Отменённый звонок' : s === 'done' ? 'Входящий звонок' : 'Пропущенный звонок';
}
function callMsg(m, mine) {
  const missed = !mine && (m.call.status === 'cancelled' || m.call.status === 'noanswer');
  const arrow = h('b', { className: missed ? 'miss' : '', textContent: mine ? '↗' : '↙' });
  const sec = m.call.seconds;
  const el = h('button', { type: 'button', className: 'msg callmsg' + (mine ? ' mine' : ''), title: 'Перезвонить' },
    h('span', {}, h('strong', { textContent: callTitle(m, me.id) }),
      h('small', {}, arrow, ' ' + fmtTime(m.created_at) + (sec ? ', ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : ''))),
    ico('phone'));
  el.onclick = () => { if (active && !active.banned) startCall(active); };
  return el;
}
function callUI(status) {
  const c = call;
  if (!c) { $('#call').hidden = $('#callBar').hidden = true; return; }
  $('#call').hidden = !!c.min;
  $('#callBar').hidden = !c.min;
  $('#callName').textContent = c.name;
  if (status) {
    c.status = status;
    $('#callStatus').textContent = status.replace('…', '');
    $('#callStatus').classList.toggle('wait', status.endsWith('…'));
  }
  $('#callBar').textContent = c.name + ' · ' + c.status.replace('…', '') + ' — вернуться к звонку';
  $('#callAccept').hidden = !c.incoming;
  $('#callSpeaker').hidden = $('#callVideo').hidden = $('#callMute').hidden = c.incoming;
  $('#callEnd .lbl').textContent = c.incoming ? 'Отклонить' : 'Завершить';
  showVideo();
}
function callButton(sel, on, label, icon) {
  const b = $(sel);
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('.lbl').textContent = label;
  if (icon) b.querySelector('.rnd').replaceChildren(ico(icon));
}
function showVideo() {
  const c = call, remote = !!(c && c.remoteVideo && c.remote), local = !!(c && c.cam);
  $('#remoteVideo').hidden = !remote;
  $('#localVideo').hidden = !local;
  $('#call').classList.toggle('has-video', remote);
}
// лицо собеседника: фото из профиля или первая буква
function callFace(c) {
  setAva($('#callAva'), c.name, c.peer, 0);
  api('/api/users/' + c.peer).then((u) => { if (call === c) setAva($('#callAva'), c.name, c.peer, u.av); }).catch(() => {});
}
const signal = (c, data) => wsSend({ type: 'call', to: c.peer, data: { ...data, id: c.id } });
function endCall(tell, note, auto) {
  const c = call;
  if (!c) return;
  call = null;
  clearTimeout(c.timer); clearInterval(c.clock);
  if (tell) signal(c, { kind: 'end', auto: !!auto });
  if (c.pc) c.pc.close();
  if (c.stream) c.stream.getTracks().forEach((t) => t.stop());
  if (c.cam) c.cam.stop();
  $('#callAudio').srcObject = $('#remoteVideo').srcObject = $('#localVideo').srcObject = null;
  callButton('#callMute', false, 'Выкл. звук');
  callButton('#callSpeaker', false, 'Динамик');
  callButton('#callVideo', false, 'Вкл. видео', 'camoff');
  callUI();
  if (note) toast(note);
}
// Микрофон и соединение; false, если звонок отменили, пока ждали разрешения
async function setupCall(c) {
  const ice = await api('/api/ice');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  if (call !== c) { stream.getTracks().forEach((t) => t.stop()); return false; }
  c.stream = stream;
  c.pc = new RTCPeerConnection({ iceServers: ice });
  stream.getTracks().forEach((t) => c.pc.addTrack(t, stream));
  c.pc.onicecandidate = (e) => { if (e.candidate) signal(c, { kind: 'ice', ice: e.candidate }); };
  c.pc.ontrack = (e) => {
    const video = e.track.kind === 'video', el = $(video ? '#remoteVideo' : '#callAudio');
    if (video) c.remote = true;
    el.srcObject = new MediaStream([e.track]); el.play().catch(() => {});
    showVideo();
  };
  c.pc.onconnectionstatechange = () => {
    if (call !== c) return;
    if (c.pc.connectionState === 'failed') return endCall(true, 'Не удалось соединиться. Возможно, нужен TURN-сервер.', true);
    if (c.pc.connectionState === 'connected' && !c.clock) {
      clearTimeout(c.timer);
      if (c.cam) signal(c, { kind: 'video', on: true });
      const start = Date.now();
      const tick = () => { const s = Math.floor((Date.now() - start) / 1000); callUI(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); };
      tick(); c.clock = setInterval(tick, 1000);
    }
  };
  return true;
}
const addIce = (c, x) => c.pc.addIceCandidate(x).catch(() => {});
async function startCall(peer) {
  if (call) return;
  if (!navigator.mediaDevices || !window.RTCPeerConnection) return toast('Звонки работают только по HTTPS');
  const c = call = { id: String(Math.random()).slice(2), peer: peer.id, name: peer.username, incoming: false, queue: [] };
  callFace(c);
  callUI('Запрос…');
  c.timer = setTimeout(() => endCall(true, 'Не отвечает', true), 45000);
  try {
    if (!(await setupCall(c))) return;
    c.video = c.pc.addTransceiver('video', { direction: 'sendrecv' }).sender;
    if (c.cam) await c.video.replaceTrack(c.cam);
    await c.pc.setLocalDescription(await c.pc.createOffer());
    if (call === c && !signal(c, { kind: 'offer', sdp: c.pc.localDescription.sdp })) endCall(false, 'Нет соединения');
  } catch (e) { if (call === c) endCall(false, 'Нет доступа к микрофону'); }
}
$('#callAccept').onclick = async () => {
  const c = call;
  if (!c || !c.incoming) return;
  c.incoming = false; callUI('Соединяем…');
  clearTimeout(c.timer);
  c.timer = setTimeout(() => endCall(true, 'Не удалось соединиться', true), 30000);
  try {
    if (!(await setupCall(c))) return;
    await c.pc.setRemoteDescription({ type: 'offer', sdp: c.offer });
    c.queue.splice(0).forEach((x) => addIce(c, x));
    const tr = c.pc.getTransceivers().find((t) => t.receiver.track.kind === 'video');
    if (tr) { tr.direction = 'sendrecv'; c.video = tr.sender; }
    await c.pc.setLocalDescription(await c.pc.createAnswer());
    signal(c, { kind: 'answer', sdp: c.pc.localDescription.sdp });
  } catch (e) { if (call === c) endCall(true, 'Нет доступа к микрофону', true); }
};
$('#callEnd').onclick = () => endCall(true);
$('#callMute').onclick = () => {
  if (!call || !call.stream) return;
  const t = call.stream.getAudioTracks()[0];
  t.enabled = !t.enabled;
  callButton('#callMute', !t.enabled, t.enabled ? 'Выкл. звук' : 'Вкл. звук');
};
$('#callVideo').onclick = async () => {
  const c = call;
  if (!c || c.incoming || c.camBusy) return;
  c.camBusy = true;
  try {
    if (c.cam) {
      c.cam.stop(); c.cam = null;
      if (c.video) await c.video.replaceTrack(null);
    } else {
      const track = (await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } })).getVideoTracks()[0];
      if (call !== c) return track.stop();
      c.cam = track;
      if (c.video) await c.video.replaceTrack(track);
    }
    $('#localVideo').srcObject = c.cam ? new MediaStream([c.cam]) : null;
    callButton('#callVideo', !!c.cam, c.cam ? 'Выкл. видео' : 'Вкл. видео', c.cam ? 'cam' : 'camoff');
    signal(c, { kind: 'video', on: !!c.cam });
    showVideo();
  } catch (e) { toast('Нет доступа к камере'); }
  c.camBusy = false;
};
// Переключить выход звука браузер даёт не везде
$('#callSpeaker').onclick = async () => {
  const audio = $('#callAudio'), on = $('#callSpeaker').getAttribute('aria-pressed') !== 'true';
  try {
    const outs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
    const speaker = outs.find((d) => /speaker|динамик|громк/i.test(d.label));
    if (!audio.setSinkId || (on && !speaker)) throw new Error();
    await audio.setSinkId(on ? speaker.deviceId : '');
    callButton('#callSpeaker', on, 'Динамик');
  } catch (e) { toast('Здесь динамик переключается кнопками самого телефона'); }
};
$('#callMin').onclick = () => { if (call) { call.min = true; callUI(); } };
$('#callBar').onclick = () => { if (call) { call.min = false; callUI(); } };
$('#callBtn').onclick = () => { if (active && active.id !== me.id) startCall(active); };
async function onCall(d) {
  const x = d.data, c = call;
  if (x.kind === 'offer') {
    if (c) return wsSend({ type: 'call', to: d.from, data: { kind: 'busy', id: x.id } });
    call = { id: x.id, peer: d.from, name: d.name, incoming: true, offer: x.sdp, queue: [] };
    call.timer = setTimeout(() => endCall(false, 'Пропущенный звонок: ' + d.name), 45000);
    if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
    callFace(call);
    return callUI('Входящий звонок');
  }
  if (!c || c.id !== x.id || c.peer !== d.from) return;
  if (x.kind === 'video') { c.remoteVideo = !!x.on; showVideo(); }
  else if (x.kind === 'ice') { if (c.pc && c.pc.remoteDescription) addIce(c, x.ice); else c.queue.push(x.ice); }
  else if (x.kind === 'answer' && c.pc) {
    await c.pc.setRemoteDescription({ type: 'answer', sdp: x.sdp });
    c.queue.splice(0).forEach((y) => addIce(c, y));
    callUI('Соединяем…');
  } else if (x.kind === 'end') endCall(false, 'Звонок завершён');
  else if (x.kind === 'busy') endCall(false, 'Занято');
  else if (x.kind === 'offline') endCall(false, 'Собеседник не в сети');
  else if (x.kind === 'refused') endCall(false, x.reason);
  else if (x.kind === 'taken' && c.incoming) endCall(false);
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
  endCall(true);
  if (ws) { ws.onclose = null; ws.close(); }
  token = me = active = activeCh = null; convs = [];
  local.removeItem('token');
  $('#sheet').hidden = $('#userSheet').hidden = $('#giftSheet').hidden = true; spinning = false;
  $('#banner').hidden = true;
  $('#app').hidden = true; $('#auth').hidden = false;
  $('#app').classList.remove('chat-open');
}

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
  const shown = isSearch || chatFilter === 'all' ? rows : rows.filter((c) => (chatFilter === 'unread' ? c.unread : c.id !== me.id));
  if (!shown.length && !isSearch) ul.append(h('li', { className: 'empty', textContent: 'Здесь пока пусто' }));
  for (const c of shown) {
    const saved = c.id === me.id;
    const name = saved ? SAVED : c.username;
    const preview = c.last_body
      ? (c.last_sender === me.id && !saved ? 'Вы: ' : '') + c.last_body
      : (saved ? 'Заметки и сообщения для себя' : (c.num ? '№ ' + fmtNum(c.num) : ''));
    const btn = h('button', { className: active && active.id === c.id ? 'on' : '' },
      saved ? avatar(name, saved) : profAva(avatar(name, false, c.banned, c.id, c.av), c.id),
      h('span', { className: 'name' }, name, admTag(!saved && c.admin, !saved && c.role)),
      h('span', { className: 'when', textContent: c.last_at ? fmtWhen(c.last_at) : '' }),
      h('span', { className: 'preview', textContent: preview }),
      c.unread ? h('span', { className: 'badge', textContent: c.unread }) : h('span'),
    );
    btn.onclick = () => { $('#search').value = ''; openChat({ id: c.id, username: name, admin: c.admin, role: c.role, banned: c.banned }); renderList(convs); };
    ul.append(h('li', {}, btn));
  }
  if (isSearch && !items.length) ul.append(h('li', { className: 'empty', textContent: 'Никого не найдено' }));
  if (!isSearch && chatFilter === 'all' && rows.length === 1) ul.append(h('li', { className: 'empty', textContent: 'Других переписок пока нет. Найдите человека по имени или номеру.' }));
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
const MAX_FILE = 20 * 1024 * 1024;
const fmtSize = (n) => n < 1024 ? n + ' Б' : n < 1048576 ? Math.round(n / 1024) + ' КБ' : (n / 1048576).toFixed(1) + ' МБ';
const lastText = (m) => m.body || (m.file ? (m.file.kind === 'image' ? '🖼 Фото' : m.file.kind === 'video' ? '🎞 Видео' : m.file.kind === 'audio' ? '🎤 Голосовое сообщение' : '📎 ' + m.file.name) : '');
function fileNode(f) {
  const url = '/file/' + f.id;
  if (f.kind === 'image') return h('a', { href: url, target: '_blank', rel: 'noopener' }, h('img', { className: 'att', src: url, alt: f.name }));
  if (f.kind === 'audio') return h('audio', { className: 'att', src: url, controls: true, preload: 'metadata' });
  if (f.kind === 'video') return h('video', { className: 'att', src: url, controls: true, preload: 'metadata', playsInline: true });
  return h('a', { className: 'filecard', href: url + '?dl=1', download: f.name },
    h('span', { className: 'fic', textContent: '📄' }),
    h('span', { className: 'fnm' }, h('b', { textContent: f.name }), h('small', { textContent: fmtSize(f.size) })));
}
function addMsg(m) {
  const mine = m.sender_id === me.id;
  const box = $('#msgs');
  box.querySelector('.placeholder')?.remove();
  const el = m.call ? callMsg(m, mine) : m.gift ? giftCard(m, mine) : h('div', { className: 'msg' + (mine ? ' mine' : '') + (m.read_at ? ' read' : '') },
    ...(m.file ? [fileNode(m.file)] : []),
    ...(m.body ? [document.createTextNode(m.body)] : []),
    h('span', { className: 'meta' }, fmtTime(m.created_at), h('span', { className: 'tick' })),
  );
  const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80 || mine;
  box.append(el);
  if (stick) {
    box.scrollTop = box.scrollHeight;
    const down = () => { box.scrollTop = box.scrollHeight; };
    el.querySelectorAll('img').forEach((x) => x.addEventListener('load', down));
    el.querySelectorAll('video').forEach((x) => x.addEventListener('loadedmetadata', down));
  }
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
  $('#chatHead').hidden = false; $('#composer').hidden = !!peer.banned; $('#attachBtn').hidden = false;
  $('#giftBtn').hidden = peer.id === me.id;
  $('#micBtn').hidden = !!peer.banned;
  $('#callBtn').hidden = !!peer.banned || peer.id === me.id;
  $('#peerName').replaceChildren(peer.username, admTag(peer.admin && peer.id !== me.id, peer.id !== me.id && peer.role));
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
const attachMenu = $('#attachMenu');
$('#attachBtn').onclick = (e) => { e.stopPropagation(); attachMenu.hidden = !attachMenu.hidden; };
document.addEventListener('click', (e) => { if (!e.target.closest('#attachMenu')) attachMenu.hidden = true; });
attachMenu.onclick = (e) => {
  const k = e.target.closest('button') && e.target.closest('button').dataset.k;
  if (!k) return;
  attachMenu.hidden = true;
  $(k === 'media' ? '#fileMedia' : '#fileAny').click();
};
['#fileMedia', '#fileAny'].forEach((sel) => {
  $(sel).onchange = (e) => { const list = [...e.target.files]; e.target.value = ''; sendFiles(list); };
});
function uploadFile(f, label) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/upload?name=' + encodeURIComponent(f.name));
    x.setRequestHeader('Authorization', 'Bearer ' + token);
    x.setRequestHeader('Content-Type', f.type || 'application/octet-stream');
    x.upload.onprogress = (e) => {
      if (e.lengthComputable) $('#upBar').textContent = label + ' ' + Math.round(e.loaded / e.total * 100) + '%';
    };
    x.onload = () => {
      let d = {}; try { d = JSON.parse(x.responseText); } catch (err) {}
      if (x.status === 200) ok(d); else no(new Error(d.error || 'Не удалось загрузить файл'));
    };
    x.onerror = () => no(new Error('Нет связи. Файл не отправлен'));
    x.send(f);
  });
}
async function sendFiles(files) {
  if (!active || activeCh) return;
  const peer = active; let caption = $('#text').value.trim();
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (!f.size) continue;
    if (f.size > MAX_FILE) { alert('«' + f.name + '» больше 20 МБ'); continue; }
    const label = 'Отправка «' + (f.name.length > 24 ? f.name.slice(0, 21) + '…' : f.name) + '»' + (files.length > 1 ? ' (' + (i + 1) + ' из ' + files.length + ')' : '');
    $('#upBar').hidden = false; $('#upBar').textContent = label + ' 0%';
    try {
      const d = await uploadFile(f, label);
      if (!wsSend({ type: 'message', to: peer.id, file: d.id, body: caption })) throw new Error('Нет соединения. Попробуйте ещё раз');
      if (caption) { caption = ''; $('#text').value = ''; autosize(); }
    } catch (err) { alert(err.message); break; }
  }
  $('#upBar').hidden = true;
}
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
    if (!c) convs.push(c = { id: pid, username: incoming ? m.sender_name : m.recipient_name, admin: incoming ? m.sender_admin : m.recipient_admin, role: (incoming ? m.sender_role : m.recipient_role) || '', av: (incoming ? m.sender_av : m.recipient_av) || 0, unread: 0 });
    Object.assign(c, { last_body: m.call ? '📞 ' + callTitle(m, me.id) : lastText(m), last_at: m.created_at, last_sender: m.call ? 0 : m.sender_id });
    const open = active && active.id === pid;
    if (m.gift || m.paid) api('/api/me').then(setMe).catch(() => {});
    if (incoming && !open && !m.read_at) c.unread++;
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
    if (u.id === me.id) { me.admin = !!u.admin; me.role = u.role || ''; me.username = u.username; me.av = u.av || 0; renderMe(); }
    if (c) { Object.assign(c, { username: u.username, admin: u.admin, role: u.role || '', banned: !!u.banned, num: u.num, av: u.av || 0 }); if (!$('#search').value) renderList(convs); }
    if (active && active.id === u.id && u.id !== me.id) {
      Object.assign(active, { username: u.username, admin: u.admin, role: u.role || '', banned: !!u.banned, av: u.av || 0 });
      $('#composer').hidden = !!active.banned;
      $('#peerName').replaceChildren(active.username, admTag(active.admin, active.role));
      updateStatus();
    }
  } else if (d.type === 'post') {
    if (activeCh && activeCh.id === d.post.channel_id) addPost(d.post);
  } else if (d.type === 'call') {
    onCall(d);
  } else if (d.type === 'error') {
    alert(d.error);
  }
}

// ---------- Вкладки внизу ----------
const TABS = { chats: 'Чаты', feed: 'Лента', contacts: 'Контакты', profile: 'Профиль', settings: 'Настройки', account: 'Аккаунт', admin: 'Админ-панель', channels: 'Каналы' };
let curTab = 'chats';
function showTab(id) {
  curTab = id;
  for (const k in TABS) $('#p-' + k).hidden = k !== id;
  const root = ['chats', 'feed', 'contacts', 'profile'].includes(id);
  document.querySelectorAll('#tabs button').forEach((b) => (b.dataset.tab === (root ? id : 'profile') ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  $('#tabTitle').textContent = TABS[id];
  $('#sideHead').hidden = id === 'profile';
  $('#sideHead').classList.toggle('sub-page', !root);
  $('#headBack').hidden = root;
  $('#hSearch').hidden = $('#hNew').hidden = id !== 'chats';
  $('#hPost').hidden = id !== 'feed';
  $('#chatChips').hidden = id !== 'chats';
  $('#feedChips').hidden = id !== 'feed';
  if (id === 'feed') loadFeed();
  if (id === 'contacts') renderContacts();
  if (id === 'profile') { renderMyProfile(); api('/api/me').then(setMe).catch(() => {}); }
  if (id === 'settings') renderSettings();
  if (id === 'channels') renderChannels();
}
document.querySelectorAll('#tabs button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
async function renderContacts() {
  const ul = $('#contacts');
  let users = [];
  try { users = await api('/api/users?q=' + encodeURIComponent($('#conSearch').value.trim())); } catch {}
  ul.replaceChildren();
  if (!users.length) { ul.append(h('li', { className: 'empty', textContent: 'Пока здесь никого нет. Отправьте друзьям ссылку на этот сайт, и они появятся здесь после регистрации.' })); return; }
  for (const u of users) {
    const btn = h('button', {}, profAva(avatar(u.username, false, false, u.id, u.av), u.id), h('span', { className: 'name' }, u.username, admTag(u.admin, u.role)), h('span', { className: 'preview', textContent: u.num ? '№ ' + fmtNum(u.num) : '' }));
    btn.onclick = () => { showTab('chats'); openChat({ id: u.id, username: u.username, admin: u.admin, role: u.role }); renderList(convs); };
    ul.append(h('li', {}, btn));
  }
}
function applyTheme(v) { document.documentElement.dataset.theme = v === 'light' ? 'light' : 'dark'; }
applyTheme(local.getItem('theme'));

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
  $('#composer').hidden = !c.canPost; $('#attachBtn').hidden = true;
}
async function openChannel(id) {
  try {
    const c = await api('/api/channels/' + id);
    active = null; activeCh = c;
    $('#app').classList.add('chat-open');
    $('#chatHead').hidden = false;
    $('#giftBtn').hidden = true;
    $('#peerName').textContent = c.name;
    $('#micBtn').hidden = true; $('#callBtn').hidden = true;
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
$('#admSetRole').onclick = () => {
  const r = $('#admRole').value.trim();
  if (!r) { $('#admMsg').textContent = 'Впишите роль'; return; }
  adm('/api/admin/role', { username: $('#admName').value, role: r });
};
$('#admClearRole').onclick = () => adm('/api/admin/role', { username: $('#admName').value, role: '' });
$('#admGive').onclick = () => adm('/api/admin/stars', { username: $('#admName').value, amount: $('#admStars').value });

// ---------- Мой профиль: фото и ник ----------
function renderMe() {
  $('#meName').replaceChildren(me.username, admTag(me.admin, me.role));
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
  $('#editProfile').textContent = on ? 'Готово' : 'Редактировать профиль';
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
const GIFT_ROCKET = Buffer.from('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', 'base64');
const GIFT_BEATS = Buffer.from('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', 'base64');
const GIFT_DIAMOND = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAH4AggDASIAAhEBAxEB/8QAHQAAAAcBAQEAAAAAAAAAAAAAAAECAwQFBgcICf/EAEYQAAEDAwIEBAIIBAUDAwQCAwEAAgMEBREGIQcSMUETIlFhcYEIFCMyQlKRoRUzYrEkQ3LB0RY0klNj4SVEgoMXNXOywv/EABsBAAIDAQEBAAAAAAAAAAAAAAMEAgUGAAEH/8QAPBEAAQMCBAMFCAICAQQBBQAAAQACAwQRBRIhMRNBUSJhcZHRBjKBobHB4fAUQiMzUhVDYqIkcoKywvH/2gAMAwEAAhEDEQA/APGSCCC5cgggguXIIIILlyCCCC5cgggguXIIIILlyCCCC5cggjwhhe2XIkaGEa9suRYRoI8KQC8uiRgIwEoBEDV5dJAS2tRtano2I7I7qDnWRRRklLliI7KytNN41VFHjPM8D91f8SLF/B9STUbWcrQxjgPi0FXUWGl0BkCTdUgSBnVYdzEghTJIyDuEw9qqZYS0ptr7pghJKcISSEo5qmCkoIYQUCFJEUMI0F5ZciQ3RoLrLrokEaC8suQRYRoL2y5EhhHhBdZddEgjQXWXIkSUhhdZddFhDCPCC6y66CCCCkGrroI0AEoBEDF5dJARgJfKjDUVsajdJARgJxrEsRozYSVEuTACPlT4jSvD9kYUxUc4UflRcqk+GgY/ZemmK7OopakkKU6NNuYgPhIUg5MEIinS1IISrmWUwUhBGQghFqkkIIIIK9QQQQXLkEEEFy5BBBBcuQQQQXLkEEEYXtlyJHhDCNSAXIsI0EeFIBeXRIYSgEeFINXiLCMBGAlYRA1eEogEprUprU7HGUdkd1BzkljFLghyUqCEnsrOipXEjZW9HRukcNErLKAFd8ObS+46stlI1ufEqGZ+GV0b6Tlm+q6ziqWswyambjbuBhWn0atLPnvz77URYgpG4jJHV5W8+kTpx940zDcYY+aWjcebA/CVqY2simZT9QQfE7fZZmetH81uug0815Cq4cE7Kvljx2WrulAYychUdRDg9FQ4hQmN5BC0UM1wql7cJtzVMmjweijuaqCSKxTrXXTPKiITpGEghKuYiXSMIJRCJRyr26LCGEeEF2VddFhDCVhFhdlXXRBBHhDC9yrrokErCLC9yry6JEUrCLCjlXt0AgjAQwvcq66JApfLshgqWReXSMIwEsNSg1TbGvCUkNSg1La3CeZGXFMxwkqBdZMhqeZH7J+OnJ7KXBSucQGtLj6AZVrT4dI/kgPlAUJkJ9E82nJWmtGkr/cnNbQ2WunJ6FsJwtrauCeu6sAvtTKUHfM8zWK5jwlrNZHAeJSb6xjdyuUNpT6JQpT6Lt0XAXVf46m0M+NUE67gNqlo8s9rkPo2qCeZQ0Y3lb5pc4hH1XDDSn0SXUxC6/deDmtqGN0n8DmqI27l0BEn9li66x1VJM6GqppYJB1ZIwtI+RRTg0covE4O8CCiNqwdVkHwEdkw+PHZaGqoyzIwqueEjbCz1ZQGPkmo5rqqexNOap0seFGkbhUE0Vk2191GIQS3BBJluqLdR0EEEkiIIIILlyCCCC5cgggguXIIII8KQC5DCNBAKYC8QRoBGphq8RHqjwj9koBTDV5dJASgEYCUAiBi8JSQPZOtag0JxuyM1igSlRx5Kn0lI+QgNaSfQBRInYKt7TX1FFUMqKeQxyMOWuA6Kzo44y4ZtkrK51tFeWHSF9uUjW0VprJ89C2I4/Vdd0NwQu9RLHPfnMoKfYlgPNI729lkdPcYNaW8Na25tmjH4JIm4/ZdS0fxthrXsgvtCICdjNCct+YWtijlYz/4oB+Z8jb7rN10taNgLdy6zZLTb7JbIrdboGw08QwAOp9z7qRUxxTwPgmja+N7eVzSNiEihqoK2ljqaaVssMgy17TkEJ542zkADqqJxdmJdus2Sb3O64ZxD4NVFTNJVacex7HEn6vIcEfArjeodCajtT3Cts9ZHj8QiJH6hejdd8WLTp+SSkt8P1+qZs45xG0/HuuO6o4yaxuPMyKvjo4j+CGMf3K0AbPLGHVLRbqdCr6glrCBoLd65HX0b4XFsjHMI7OGCqySPCvr7dK251LqisndNKernYyqWTJWUrmR5zk2Wphc63aUVzEkt9k+5IKqnRhMhyYLfZFyp7lyhylDMalmTHKj5U7yI+RecJe5kzyo+RPBiVyKYiK8zqPyAI+VSORDw1LgleZ1G5UXL7KSY0gsUTEV6HJjlQ5U7youVQ4a9zJvlSg32Sw1LaxSEd1xcmw1HyJ4RnCcghfI8MYxz3HsAitgLjaygXqOyIk9E/4BB6LR2+x0kQbLeLpT0TOvht+0lPyCsm33S9mm5rVp818w6T178jPqGBXEOG5G5pSB+9Eo+qJNmAn96qhsWlr7epWx2u11VST3aw8v69Fv7TwcuULWz6ju9us8PUtfIC8D4LOXHibq2qi8CK4ihp+gipIxGAPksvWXGrrHmSqqp53HqZJC7+6aa6khPZ1S7m1cvMNHmfRduorRwYsBH8RvL7pM3qGuJaT8Armm4ocMrQ0MtOn3Yb0cylaD+pXnESY6bJxsx9Uy2ujO/wBUs/Cg/wD2PcfivSjePFkb5YrPXhvs9rU9BxxsMjsTWuvaPXmBXmltQfVPR1Bz1TMdVSHdnzKCcFgGw+a9XWviroyuc1hrZKV57Tx4H6rb2uqpLhTiejqIaiI9HRuDgvEsExyN1sdGahudkqmVFurJIHA7tB8rvYhPMo4KoWidY9+yQqMJDRdhXrmFssbuaKWSN3q1xCduFutl/pjR6jtsFxhcMCRzQ2ZnuHDdZnhprGl1XQFkjWw3CJv2sfZ39QWyaQ0qkqI5KeUtcLOHn8Cqxj5YHaGxXAeMPB6XTsX8Ys8jq2zyO2cW+eE/ld/yuK3K1ujzkL3vQSU9VHNaq5gko6xnhyMcNt+hXlDizpp2n9S11sLdopDyH1b2VrRVH8+N0M3vt1v1HqFe09TnaHDwPiuMVUHKSCFXSx4JWjuMOHHKpaloB6LN19NkJV5DJcKtkbhBLlCConN1ToOigIIIKqR0EEEFy5BBBArlyCGEeEakAuQCCCMKYC8QRjqiwlAIoavLoYSg1KaEsNRmsuoFyQG+yUGp5sac8L2TDYSVAvUYMS2s9lIbEfRLbEUVsBUDIo4YlBnspQi9kpsSO2nKGZFGawqRFkJxsJ9E+yA+iaip3AobnhOUryD1V5bZiCN1UQwn0VjSNc0jYrQUGaNwKTlsV6B+j9qZ5lfYJ5SWPHPBk9D3C2fGPUbrHpd0UD+SoqjyNI6gd1wHh5XyW7UdDVtJHJK3Pwytzx8uP1+/xU8TsxQwg9e53Vq6hbLWsktoRc+I/Qs1NTD+UOh1XIL1Uuke4kk57lZ2ocSSr64QuyVUTRHPRKYiHyOJK0MBACq5QSoz2KylhOeiZMJ9FnpaZxKea8Kucz2SfDPorLwD6I/q59Ev/BceSnxQq0RJXhZ7KxFOfRK+rOPZeihd0XcZVnhH0RiIqy+qn0S20jj2Uxh7+i84wVaISlCA+ito6F5P3SplPbHvOOVNRYW9x2QnVACoG0x9EToCOy2UFhle3IYo1XZZI+rU6cEkDb2QxVtJtdZN8WOyadGVez0D2n7pUR9K4dQq6XDZG7hHbMCqoxn0RCI+isjB7ICnz2Sv8B19kTjKubEc9E9HASVPbTY7ZT8VI5x6IrMPN9VB0ygsiYBuOZB73tHKw8g/p2V1HbnlpPL2UKqpHMJ2TUlHJG24FkNsoJVUfKc901K7JUqaMg9FFe0hVsjXDRMtIKZJ3QDkbgkkJM3RUoOR86QAUoBeZyusltcU9G4phoT0fVGjebqDgFOgdjCubbMQQcqih6hW1ublwWhw6ZwcLJGZosulcM7xPbNSUdVE8tHiBrx6tK9VMifIGkDZwBHzXkLTMbvGi5Qc87cfqva1qpg210nO3zGBmf0T3tC/K2KQ7m48rLOVcOd9woVLRuD2uzuDlcm+lRbmNvNHXho5p6Uc2B1IXcQwNbgBcg+lTPEJbZT/AI2U2SqnBJXOxBngfoiU8eSN3wXlK8MAe5Zyq6laW9keI5Zqq6lGxgdsq/ptlXzBBCYoLKP3Vk3ZVqCCCpkygggjXLkEEEMKQC5AI0EamAvEEYQwlAIzWqJKACW0IBqcYzKOxigXI2Nz2T8ceeyVFGT2VhSU3MRsrGnpi8peSSyYhgJxspIpXeivrZaXzEBrCVdf9PSgZMZ/RaSnwhzm3sq+SrAO6xIpT6JxtKfRax9mc07tSW2rfonW4M7oh/ygVmW0hPZPx0JP4VrqLT1ZPjwaOeX/AERkrQ2zh5qmsANLp64yA9/AcB+6MMLbHq8geJUDU32XN2W8/lUmK2uP4V2Gi4La8n5SbC6Jru8sjW4/daig4AakIaauvtNKO+ZuYj9F6f4EXvyt87/RDMrzsFwGK1u/KrCktTiR5V6NpeA1LGAavVEJPcQ05P8AdW9Lwb0lTgGe53KcjqGsa0L1uKYZFs4nwB9EF8j+dvNefLPaXNlY4DBBBVvqSGasqXVExy8gD9AvQNHoLRdE4FltqpyO8s//AArGew6YjcPD07ROwOr8uXjvaOAOHDYfl6pBzu1mJXkKstpcTtn5KA6w1UpxFTTPP9MZK9ltt9rj/kWO1xe4pgT+6kxPdF/Kjgi/0QMH+yBJjkb9ovM/hGbU5V4xh0NqGqIEFjr356YgcrGn4Sa3qBmLTVfv6x4/uvYDqyrxvUy/J2P7KLPPI/780jvi4pR2J5togPiT6KRriF5Yh4H6+kxzWYRA/wDqTNb/ALqfS8AdXSEePPa6f/XUg4/RekWU8szvJG95+CeFumaMyNDfZDdiLxpZo+H5Uf5sp2C8/Un0dbmcGq1NaIR/TzP/ALBWEP0dqMD/ABGs4R//AI6Rx/uu3vhMfRpPyUOofK3PLA4qDa2cnRwHwH3Ci6ulC5RT/R506P5ura1/+ijH+5VxQ8BNERY8a63qf4MY3/dbGoqriz+XTAD3Kgy3W6RneEfMowkq37Sf/j6IRxCTmo9JwV4aw7yQXqc+9Q1v+ysIOFnDSnORYap+P/Urf+Aq2a/XYDAYG/BQJr5ccnxA8/EqbYK128x8z9lE18h/Qt9btP8ADe2074WaXpXl4weZ5ef1ystqDSPDWSUyGwzRA9fDqyAPlgqgfeKsjHMR8FBqq2Z+eZ5PzR4KCoY/MZXa/wDkfVRdWSuFtPIJ6q4ecNqwkxU1wZnsyqaf7hVdZwf0RKPsZ7xCfcsckPkPNkOIPsVLo7vWQeUTc7fR+6edTT20kJ8V4KiYbOVBUcEtOOJ8K+3CP/VA0/2Kbj4E2p5+z1S9v+ulP+y3VBfaZ7wKyCQD80W/7La6fNhrOUReO95/C+NwSFQ+WAXcD5D0U2VdQT7y43HwAgd/J1XRuP8AXA8f7J9v0fbmN6a9Wub4vLf7hek6GyNEIkFG2KMDPM8Y/uqu86gtFpBjg5aqoHp9wfNVbMWqHvyxanwCdMkjW5pDYLi1u+j7qV9M881A8Abcs43XMtfcN77YJHtrbZUMA/EGZb+oXo2q1nVPeXSTEN7MYcNCorxrGV8RaJXD2zkH4g7K4p6mue60zGub4Wt8fwlxWtBuy915AuFE6N5BaQQquSA+i9P3Q6dvQc28aeo5XH/NhHhP+O2yyN14YaYr8vtN2qaB56R1LOdv/kF1RQMebhpHz+isYcTZs7RcHfD7JHg4XULtwm1NSsMlHFBcoh+KmkBP6dVjbjZa+glMVbRz07x1EkZaqyTCSdW6qyjq2P8AdKoPBRGNWppTjOEy+H2ScmHuZuEYS3UDlIS2A5T7ocFBke+6V4BBUs4TkAyQFfWiHmcFVUkOXBauxUpLm7LQ4XTkuBSNTJYLc8N7U6v1BbqRrcmSdoPwyvY7mNZyxt6MaGj5Bef/AKPdjzeZrxMz7Kij8px+M9F3GlrPFcRg5QPaSTiTNjbswa+J/QqR8rb681YQxeJMxgH3iAvNf0mru2s1vVQscCymYIh8l6Viqo6GgrLpOQ2Olhc/J9cbLxNxIuzrleause7Jmkc8/MqHs1F/mkmds0W+J/CZYOwB1N/Jc+u0mXOWeqjure5SZcVSVLt0HFZczirmnbYKJKdygkSHdBZl51VgBooKCCCqEwjCJGgFIBcgAjQQAUwF4jAR4QCNEaF4UGhONCS0J5jcphjVBxRtYVIhYjjidjONlIhjOeisIYDdLvenqaHLgMLTWK2mZ7RyqsttMXOGy7DwV0HcdX36KhpIyyBmHVE5Hljb/wArW4dTRxsM0ps1upKrKiRx7Ld1r+CXC+o1PVBxb4NHHvLORsPYepXdRwY0Q3DZ56mVw6gyhuf0C1FtpbdpjS7bXaGNZDEPDD+73dyqiet5oQXnLhsVR1WL1dXKTA4sYNABv4lLuZBAAHjM5RWcItBwgeFYIapw7yzl2fllT6TRNht4/wALpC1x4/F9WDj+pVS+seHZbI5vwKNt9uEH8qtmGP6s/wB0s7+bILOlJ8SfVD/mQD+tvC3otIA6lYI4qaKnaOjY4Q0D9Ao1TU1D9jNJj0yqym1ZeC8MMkc2TgBzAtXQVkk8bTVU1O4kb4Yk5I3wavA80Vj2VOjXH4j8rNOLnHdzj8SjayR33GE/ALax09ueAXUcQPsE79UoS3DY+X4IRrgP6on/AEpx1zBYplHVO/Bj4lPC1TvG7mj5rWG3U56OcEQtzQdpD+iga7opDCuuvxWU/gcvXxGopbA8nInH6LYNoBj+Z+yRPBTRNJlqWNA65K8Fc8nQr04UwC5HzWN/gbm9Z2/ojFkB/wA3PyVrWaj0tSktkuDOYdcNJKoa/X2loXEB9XNj8seE7H/Lk91h8km+Gkj3ePNPuskLd3yOf7NSRboWHywD57qjn4nWOM/YWusk/wBbwFAn4qtA+wsUI95JSU4yir3/AND5j1S7n0g2d8itd4Ra3A8o9lHnjdjpkrC1fFS6nIht1uj+LC7/AHVTVcStTyE8lTTwj/24G/7puLB6x24A+P4QXzw8ifL8roUtPO84ZE8n2amTba9w/wC0m/8AArmFTr7U78815qR/oIb/AGCp67Vt6mB8a71r/jM5WMWCVXMgeZ9EAujO111ist9c0EeAWn+oho/dUtbSOjBdVXO1wD+urZlcirb3USk81RK8/wBTyVT1sxl853wrenwKX+z7fD8oYiad11qqrLJCT42pLWP9D3O/sFXVF/0m0Fst8kkH/s0rj/fC5JLUAeijPqfdW0eBtG7z8vRTFM1dSqtS6Obsx91n/wD1sZ/uq+o1dplv8qy10p9ZKkD+wXOXVGU0Z023CIW7kn4+lkQU7VvX60oA77DTdLjt4sz3f8JP/XVQ3+RZ7VF/+nm/uVh2ykp6Bsszg2JhcfZF/wCnU4GrfMn1XvCaFsncQtQHaF1JT+nhUzG/7J+HXusHNLxfqmNjdy4EAD9lk3R0lG3nrqlvN18Nhyfms3fL8+rd4EA8Kmb0aPxfFCNDSnaMeQU2Rlx7K6zaONl/p3SUFwr5q6gk8rzIcuHuCnbvqS5czaqkrxPSTDMbuUED2K4a2o91b6f1DNbpDFLmajkP2kZ7e490J2G0rHZ4mAHmLb/lTmpy+x3sujv1TdD1FO/4xhRptTVP+fRUrvflI/3VeWxywtqqWQS00m7XDt7H3SCARgjIRGU0P/FKhjeisotRU4eHSWuFw7gPcMrSWu8abrgGm2+FJ+XxyFgZqUEZjOD6dlDc98L8Oy0hSfQRSjskg+JXpha7Zdmp4rJsW0tbEfVlR/8ACmOj0/UMEVbBWVUfdk3JIP3C5RZdUVNGQyY+NF7ncLc2i6UtxjD6eQE92nqFR1eHyRauJt1ul3MfGbqzk4a8KL9MI/qFztk7/wAdO4cufXG65Dxd4P3DRVWKinkNfaJt4Kto2+DvQruNtmFLBJL/AJjxyt9lotP1lLcLDW2e6wNq6Z7fNE/fI9R6EKnM0lO/MbvZsQfqD3Jymry3sv8ANeHamgLD0UX6vg9F2fjBw3qdNVX1+h5qqzVBzDMB9z+l3oVzF9Lh33U/NQxStEsJu0/vmriOozBQqOI5Gy2WmoSXN8uT2VRbqQE9F1bg3pgXe/RGVmKWm+1lPw6BO08TaWMyv2AStVMLLs2hKI2XR9LRkcs0/wBtN679AtDapf8AFtyScqJN53lwGB0A9ArTTNNGap9ZUkMpqZpkkcemyxlVJnzSP3OqoIy+aYAKm493tlm0THaI5OWorfPKAdw1ePNTyhz3kFda436pkv2oKqq5/sgeWIejR0XEL1Uc2d1oqKn/AINCGO946nxKv4v8klxsNB4Kgrn7ndVU5yplXJklV8xWSrZMziryFtgmHndBJeUFTuOqcAURBBBVgCMjCNAdEFMBcgEYQRogCigEpoRNCcaEZrVElBoUmBmSE0xqlwN3GydgjuUF7lfsomGiidgAkI6ajBeAotPJKWhvMcBajR9kuF+u9NbLfTvnqqh4YxrR+/wWxpIWTEaWsFVvLm81e8N9HXDVWoKaz2uAvlkPndjyxt7uK9laatNt0VYYdM2BrTK7AqqkDzSP77qs4eaSt3DfTQttJyTXmpaDW1WNwfyj2V5aRHHNLXSnLKdnNv3d2VdiVcKnsR/627f+R6nu6D4pOSQtdw2nU7noP3dO3+sEJioWHywNw73d3WfmrDzblMV1YZZXyvOXOJJVZPUdTnCHT0uVoCrJpi9xKsJavsDummyOe7ZVkE4nk5WHJCu7fByYe/r2CZewRjVLi7irSxQeFOyR7QXE9+y2sQ5WjCxtFLioZ8VrmSZAVFXXLgSrqgsGkKbDN2JUyOVVbSn4nkHcqsey6to5Lbq0Y/PdPtIDS5xAaBkk9lVVFVBSUzqqqlbFCwZLiVzrVOu5K6Q01GTFSA493/FSpqCWqdZg06ryqxGKlbd+/ILY6l1XBSUs31U8xaMB/bPsuWVGoqwzuldO9znHOS5Qr5eTUFlKx33RkgeqqXc56gj4rW4fhccDNRqVkq6vlqn3J0CuZ7yypby1MEcme5GCq+emoagExSPhd6HcKLgN90XiY9lZsiDPc0SOqiV1tqowXRhszfVh3/RUtQ98bi14LT6EYWl8c52KKR0cw5Zo2SD+oJyOZzfeF1MGyyMkzh3yo75/UrT1NnoJ/wCW58DvbcKluOnq5gLoCyob/Qd/0T8U8TjYmyK1zSqGsrcEhpyVWyzudnLsp2vpKqGQiSF7T6EKC7I6jCuYo22uEy0C2iWZEl0mRgph8mEy+UpgMRA1QauUtmc3PdRXSlKuWRJz+qrKmpbENzv6Ji4AuUyxt1NdOR3TUtYxm7nD9VSVFfI4kN2CiOkc45cSUB9U0aBMNg6rY2+4UH1Z1RUPc4NdgMb1ck1N9qJmFlMG0cHo3qfmspTyEHl7J5z3HqdkHjZtSvP44BUupqObIDnOJ6uJ6qNzFN5RsBccBeFxeUUNACWwknAUuKCVzctbzfBFTw43xure2wO5+YggIrI+qE99krT15qbPUcr2OfTSHEsTuhHqPdbaWGGakZcKF/i0sncdWH0Kzppopo+SRgISrNUVunqsvY01FDJtLEehH/Kg+I+8zf6pKSz9Rv8AVWj3bKPO1sjcOGVb3CjhfSMudueZaKX9Yz+UqqcMryN4cLhCabqqqInQP2yWlS7bVzQzNfBIWPzthPSx843GVP0nZ2V91BcC2GLzOI9UaSVrYyX7BTc4ZdV0C03Yy08MdQ4eIGjPuVoLTXtpqtkvVp2d8CsZV2yaF3PCedvt1CdoK2WMiObJb6+iys1KyQEt5qvLRuF1J/1d8MtDWQsqrfUtxJE7cEHuPQrhnE3hnPp6r+v28OqbPOcxSgZMZ/K70K7BYa1lXbmtLsvh2z6hXdDVU5gloa2FtRRTt5ZYndCPUe6poKmWhkNhccx17/FMQT8M2J0XmK1WV75GRsYXPcQAAOpXorRGnmab0/HSkD6zMA+c+/YfJFYOHEFjvEt+521FuG9E0/eBP5h7K8lkc9xPUlFxTFWVYEcB7I1Pj0+H1UKx7gcpRN5nSBjQSTsAqfivqWKw2Vum6WUfWpm+JVuB6Ds1X89VBp+xVGoK0DMYLaZh/G/t+i81arvNTcrtPW1UpfLM4ucSgYTQ/wAubiO91nzP4+qlSxFjLnd30/P0Wb1bXmSZ+CsDc5ckrRahmzI7dZGuk3IVhjE2Xsq+o47AKuqHbqFKVIndklRXlYWofcq6jCacUETigq9x1TACjowgjSQCIghsh8kaK0KKNGAgAlNCK1q8JRgJbQiaPRPxtTMbLobijjbup9KzOExHF0VpbaZ0j2ta0kk4AA3KuqGlL3AAJWV+is7Jbpaypip6eF0ssrg1jGjJcT2C9j8GtBU/Dmwtr66Nkmo62PJyM/VmHt8VmeAHDaHSNsh1fqOma67TtzQUjx/JafxuHqugXW6lgfVVLy+Rxzv1JVrVSZx/Gh93mep6DuHPqqWrqhFoD2vp+Uu73VlDA6ed5fI7o3u4p2sq5qfT9NBMeWep+3lA7D8IWTsscuodUQMmP2TXeI8dmsbure/Vn1q4TSg+TOGD0A2CG6max7Wc9z9gqlrzkL+unqoU9QdyTsqmsrHSHlafKk3OryTGw/FVxerSGAAXKXurG11X1WtZKSeXOHfBbmF7XxtewgtcMhc1DyVrNKV5kh+qyHzN+78ECvgu3OOSnG6xstLTEidn+oLYxZ5R8FjKc/aNPutpEcxMIGSQFma3krai5p1r8JVyuNDZ7ea65zCNmPJGPvPPoAqzUd6odNUf1itcJatwzDTA7/E+gXGdSX+vvVc+rrpy4/hb+Fg9AF7Q4W+sOY6M69fD1RqquFMLDV3Tp4+iv9X6tq77Ukvd4VMz+XCDsB6n1Kyk9cGNdKXbN6fFUtZci5xjjdt3KbpHOrK2OAH7NnmetrT0DIY7AWAWfeXyuL5DcrRWiN7YjUy7ySb79lLnfzNznJTLpmhoA2A6Jp0m3VCILnXQkh9Rg4JTZnHcqPWkkczeqrX1RG2U0yHMNFINurd049UX1jHdUjqz+pNurh+ZGFMVLIVf/Wc90ptRvnO6zhuAHdD+JgfiXv8AFK7hlac1LZG8s0ccrfR7cqDV2qxVbSJKd0Dj+Jm4/RUxug/MgLmD+Jc2mkZq0kL0McNkU/D51ZIf4Vc6V5PSOR3If3VZXcNta0xJ/gNVMwfjhbzg/orUXFn4nj9VqdLcRbtpymqPq1a50JjPkkOQD2IRZKnEYm3js7uOnzHomoJLG0l7LimorNfKOIxzWeticOpfCRhYuqgmY4+Kx7T/AFAhdYvOvb/X10lRPdaiQucThzsj9FXv1NJUbVdNSVIPXnhGSrlpqHMHEaL9x9QmmSvZsNFypzDlIIXS5WabrH/4m0CLPV0D8fsrOy8MbBqSdsdp1PFRSuG0ddGQP/IbJacshGZ4IHhf6XTTKppIBFlyEEggqUzzDZba+8OJbJNJ/Eb3bBG15a0xScxeB3AVdHabRCPLdIc+4KLAGyDMDopOqGHZZ+Kne/rsFMhpjsAFafV6Fv3bjTn5owKVvSsgPzTrY2BDdKSk0dM1uCd1aU7B0ChsfAOlTCf/AMlKp6iAbGeH/wAkQkAaJd9yp8TVKjYCMEZUSGemP/3UI/8AyVlRmjkcA6vpm/F6VkegOuFJsMk1rqS6Nvi0c208B6EeoVpf9N+BTtuluJmoJd9usZ9Cn7fQW94b/wDWaEZ9XLf6Ct9Ka5tG+7W6akm2kYZQAR81RVldwDxW8t9DqPVLlxLtN1xh0exAG62+mbeKC2NBH2snmctVqnhvaqG6S1FnvFHXBp8Q0jZBzsHt6hVG42xjChJiUdZEOEdOfJSqMzeyUtpHdIlpIJ/vNwfUI2jJUmBgyky4t1CV2S9PwzUFaHB/PC7Zw7gLe6fs76+swSWwM8z3egWQowOcb4C3lFfs0kcMLWMa0AOwN3e5VNiT5DqwalcxzM3bWpyx0P1ZrB9XDeUN9lWwaee6sLnODaRvmdIegClWqY1bWeGMlycul8o4ea08olgcOWdwPU+yzQMrXFjN+fqrXJDK0Pl2G3p4LjHGi+m41f1WmPLRUw5ImDp8Vwi9SubMV2njFYaq0EVtPmots38uYdv6XehXDLo975yvpeDiMUjeFt+/NRiDy4l+6zV5lc55yszWElxWnu7DzElZmsHmKosaYcxurylIsq2buoz1Jm7qM9YybdWjE25BByCRdujBMBGgjHwS7QplBGEMJQCO1qiSgAnGjKDWp1jPZMMZdQJsgxueykxM3Qij9Ap1JAXO6K2paUvIAS0klkukg5iNl6Z+jpwtp6aki11qumBgYc26leN5ndnkeiz/ANHThRHfpf8AqnUkborBRuy1rhg1Lx0aPZd/vFwNbMC1jYaeIckMTRhsbB0ACupP8I4EZ1/sencO/r08VU1lWIm35nb1SLrc5KiaSrqnfAdmj0Cxd1uLqqYnmPKOifv9y8V5p4j5B94juVVUVNLXXCCjhBL5nho+aepKZsTcztPsFm3F0jtdSVttIxC2aVqrm8YnrXeFD6hg6lUd0quQFjD5itFqiWOndDboCPAo4xG0Due5/VZOWGSeU8jC4n2QaYcRxldz1+HL5I02hDBsNPVQXZO5RMjc44aCSraG1nrOcewUhlOyMYawBOmdo2QVXU9E47vOFY0gFM4Pj2IOcpfhkDop1ls1deKttLRQlxJ8zvwtHqSlpZhlJebBesY57gG7q+trzWMjMDS9z+wHdaDVGo4NKW2GHkEt0kj8jD0jHqVb6c0/S2Cj8KBxmqHfzJT6+g9AuTcXKrxNXSMLs+HG1qz9K2Ovqsn9Bc+P4VvI19FBm/sdPD8qhu9yqLjVSVdZM6WV5y5zisxc63mJjjO3co7pX7mGN3xKqnOyt3TUwYBp4Kna0k5ikzzCNhctBp6EwUHiPH2svmJ9lmqeM1tzjpx9xnmetaHhrQBsBsEWq0aGheybWT5e4dSkulOOqYMm3VNPf7pMMQ7J17891SXlzYTzh4GeylVtWIWbbuPQKjqXF5L5Hczj6p2miN7lEY3W6iT3KJv+Yor7rH2c5R7jTseS5nlcqWo8SNxDgVdxQRkJxjGlXb7sO2VHfdn52VI6U+qbdN7o4hYOSKIgrs3Wb86AuUh6yFUDp8d026sDepUuGwclLhBadtefzlCqrpn0crWcx8vZZcXFzd2tHzSXXSqJ2lLR6BDcxvJe8Apf1s82CUttQfVVBmPMSepPVKZMvRIEwY1dsqD6qzs9zMEoDj5SszHKT3TzJHdcnKkQHCxQnRg6K51ZcpLhcS9+zWtDWtHQBZqpYSSQrGoeZg1/tgqOWrgwBoaNlKMZBZV2D6IwPZT/AAObslsoHO6AoZiIReIFBa0uHRPsgcfwq4orU92MsWv0toC+3+URWq01FST+JrMNHxJ2QpJI4Wl0jgB3oRlubBc+FOQM8qBBYu13rgbra3W41j7ZHM1rcuZBIHPb8lya7UT6WZ8UjCx7TgtIwQV5SVlNVgmB4dboVxLgbOFkVpr3RnwpHeXsriW4mmpnzAnLW5CyhGDnOMKa+cT26RhPmDcI7m30UHxgm6apNQXQXEV8VZLHMDlrmuxhdY0ZranvAZS3MthrTsJOjZD7+hXDaN3b0V7YJOW4w8x25kq+mjqYrOGo2K6pga4bL0NylpwU4zOVmbJeJYWNp6vMkX4Xd2//AAtLG4OaHscHNPQhZiaJ0ZsVSOaQptPlW9scRK1o77KmgdgeikwV31dwe3dw6KvlYXCwQHC66DNdo7LbG0ccg+uTDJI/AP8AlZx9QM8xdkk77rM1NZJVVfjTSkOcd3dcK0qKargjbIQXxOGWyN3BCRbRNh3OpTBe5wA5BXtNW0tRSS265RNqaGoHLLE7+49CuHcWuHlRpmrFwonGqs1QcwzgfcP5XehXUI5T6q2oa6mnoprVdIG1VvqW8ssTv7j0ITdJUSUEmePVp3HXvHenKeoA7D9uvT8Lx3fGcriCFlqxvmK7Zxt4dVelqsV1HmrstSc09Q0fd/od6ELj1ZARnZWWJtZVME0Ru0/vmr2ndl0VDO3foosjcKyqYyMqDK31WGqocpVrG5RXBBG8IKpcNU0CmAjARBLaEBjVIo2hLaPZBrU6xuU3Gy6GXIRs3UqONCGInspsMPTZW1NSlxSz5LJVLBk4AXYfo/cLX60uz7jc+amsNCQ6qmO3iH8jfcqo4NcOa/Xd+bSQt8Kghw+sqiPLEzvv6r1S5tttVpp9O6fgFPaqQcrQBvK7u93qSr5zf4jQxn+w/wDqOvj0HxVXVVIibmPw70/caqB0ENvt0DaW20reSngYMAAd/isvfbh4bTTwu85+8R2Ui7V31ePwoz9o79lQQ01VW1Hh08bpHnqiUlO1ozO2H7dZqSV0jsztyojj6rZcNLPUGSqvzogI6WMiIv2Dnn0SrLpeGAtlryJpe0Y+6P8Albq5MFJbKa3MGMDneB6noEHEMQBbwY+fPu5pimiteR3L68lj3W0PeZap5keTkgdEToWsHKxoaPQK2lHVQpmpdsjnboZbZV8rAAmCFLlbnbG61Ok9GPqgytuvNFT9WRdHSf8AAUpamOBmZ5Uoad878rAqXS+mqy9zcwBhpWnzzOG3wHqV1G2UVHaqMUlDEGMH3nfiefUqSxkccTYYWNiiYMNY0YAREYWZq659UddG9FpqSiZTDTU9UhzznC828Tqt8mrbi4H/ADC0L0ly9z2XmLWzhLqGueO87v7q79l2gzuPd90hjB7LQVkn5LiSd03NIIoHyO6NCfqB5lEqYnT1MNIPu/fk+HovozLHdUwVhp2AwUZnk/mzHmPsOys/F91FDsNAGwGwTck3LtlKvBe4koZ1N1NdKmny+UnOwUEzZPVN1U/2DgCvWxcl6GqPUTeI8vJ+ChTy7HdHJIOXqodRJkKxjjR2tTNRJlQKnlcCHDKdmkwocr8p5jbI7QoFVFy5LeigSSY6qwq3+QqomKPfRMsF0iWUk9Uw53ujd1SMIDjdHAQ5iie/DSUePZJkb5VAqWia5spbScomsJ7J6KFxPRCaw3UiQnYclTYWkgZRUlK4noreloScbJposNUs94ChQRF3M3CkRUT3noVf2PT1dcKtsNHSTVErzgMjYXFdm0ZwKutQyOp1DUx2mnO/hnzSkfDt81X12L0lC28zwPr5bqDQ+U2YLrh9FZpJXABhJPQAZJXStFcGNU3wMm+oigpDv49V5Bj2HUr0PpbSGkdLsabVa2T1LR/3VSOd+fbOw+Svaiqkl/mPJ9uyxNf7ZzSXbSssOp9PXyTkeH85HfAeqwOleEOj7A1ktw57zVt3w4csQPw7rdRTCCEU9JDFSwNGGxwtDQB8k2546JtzgslUVM9U7NO8uPf6bJ5jGRizBZSGVLmODgTn4ryl9JuhoKPXs0lGxrBUMEj2gdHHqvUROe68f8e7oa/X1dh2WxHkHyWn9jo3fzi4bBuqUrHXDQubVDgM4TEcxa/OdjsUmofuVGdIB3wvo8jwCl2t0REGKuc3sTkK0oHFtTGfRwVPPKXvjk9NirGmeecFeUxFyApSA2XaqCLxaeJ+M5aCtLZw2kbzSkmM9Wqn00wOs9LK/H8sKze4v36LOVLsxLVnX6myuDJFIwvgfzN7juPio0kgz1VTIZoyJIJCx4/dCgvFJWVJpJnCCqG2Ds1/wSwgIFxqFDJzCsi8la/R9w8ekdSSHLo+gPoseW8rsEEFTbLV/UrhHLny5w74JWqhEsZA3XDQrZVtrgmy+P7J/qOhVNUU1TSPzIzmb+YdFqWlr2BzTkEZCBY07EZHoQqSOoczQ6oxjuqe3y0Vbb57PeKdtVbaocssbu39Q9CF5841cLavR1Z9cpCauyVJJpqlo6f0u9CF6VfZ4nnxID4T/T8JTtPFSVdJPpvUVKJ7bVjlcHDPKezmnsUxT1/8d5c3Vp95v3HePmnqSZ0ZDH7cj0/C8BV8HKTthU9QzBXduOvCi4aIuZmiBqrPUOJpqlo2x+V3oVxevpyxxBC9xKmZI0TQm7TsVoIJORVK8IJ2ZuCgsnIyzlYtOighOtCbaE9GErG1EJS2NUqCPJwkRNyrCkhJIwFb0lOXnRKyPsE5TQEkDC3/AAq4f3TXOpILTbY9ieaeUjyxM7kqBoPSd01PfKa0WqldNUzuAGBs0dyfQBeyNNWC18NdLDTtoLZblM0G4VgG7nd2g+i0r7UEYAF5HbDp3nu+pVbNMGtL3bD9siprbZtIaej0npqMNgj/AO6qAPNUP7kn0VbISCGsY5zz91oGSVbW22VFbl+fDiB80juny9VcQU1LRtLaZmXn70rh5j/wqzjNjuCczjv496oJDJUOzu0H7ssjR6aqJpzPcneGDvyA+b/4WhpqWnpoxFTxNjb7DcqW5uSi8InpkqMlS+X3jootjDdlKsVI2orw54+yhHiP+STcJDUVEkp/EdvgrCOJ1v0+XHaard+jQqhxx1STHZ3l3wTcg4bAznufsokkZzsEyyjmqp2w08TpJHdAAralpTU88r3thp4xmWZ5w1oUKTVNG1z6KwNLWt2kqXDzyfD0Caa6R1xGLn5DxQRG22aQ2HzPgri02m32iZstcW1Vbn7g3ZH8fUrVR1XigOznKwtJOJWB2SSequ7RUua8RvOWnoq2qhc45nG5VpS1DW9losFow/KBcm2DbKWFW2VsDdIncWwSO9GE/svMF7BluFS895XH916cuDwy31LvyxOP7LzPWAPnkPq4n91qvZjQyHw+6ocadqweKo3xNZzSyDytGd1TQVLWulqpXBpec/AKZrWtFJRCBhw+Tr8FiomVVc4N53cg6nOy+jUkHEjzuNgq2JmZtytPDeYZy5sbXENP3uxS/rTXnqqyGBsEQYwbBJcS0ovBZfsqWQclbiUJqpk+ycq5k7mnrsirqgikc4FcIbELg3VJlmx0UOaXumjIeXcpiR5KdayyMGopZN1FlelyFMSlFARWhR6k5GFXyNOSrB7VHkjPN0UiNEZpsoRYfRFyb9FNERPZLjpnOPRDyKedQmxZ7JZpnObsFc01vc7HlVtSWaSQBojJcegAySonK0alDdMAstT0Ln9ArajtLnYy1dh0JwV1NfWMnkphbaQ7maqHKSPZvUrtOkeFOitNBktVCbzWt3L5h5AfZqzuIe1FDR3a05ndBr5nYIscE02oFh1K846J4a6j1HI1tstcz4z1me3ljHzK7ZpPgPZbcGT6ouRqZBuaam2HwJXV5KxwiEFO1lPCBgRxt5QFEc7fJ3WKrvaevq9GHI3u38/RNx0cTNXdo/JKs9DZ7HTinsdsp6GPGOZjBzn4u6pcx53cznFx9SmQ9FI8BpcXAADJJOwWeIc52Ym5PPmmswAsEvKLr6rlHEPjBQ2ep/g2mYRd7xI7w2hm7GOO3bqVtOHtu1BQaeNRqu5Pq7vWu8WSL8FMOzAFYTYbLBTieXs5tgdz326DqUNkocbBX73FNOcUcjk0SlGhScUxdasUlsqqpxwIonOz8l4W1hcX119rapzs+JK4/uvXfGm7fwnh1cpubDpG+G35rxPWSl+XE7k5X0D2QhyRSTdTbySEvak8FHmmyVHkeSdyjdukFpI26haGVznnRFaAEtrgWOafiFaUZDmMJ9FVxQuf0CsIWOjjY0HOThMUbXX1ChJZd8028Gw0WP8A0grAPIVdpVmdO0OP/SCsJQGRl5PQKhl/2OHes073iod3rRDCWNPnKw96lIlaWuIeN8g7hXNyqPM6R527LMVkhllLirihgypmFllrdLawMfJR3gGWLo2Yfeb8fVbxsMctO2ppZWzwO6PYc/r6LiIV3pnUdwsVTzQP8SB38yF+7XBBrcLDu3DoenI+i6SAHVq9DaTrBUUHgvOZItvkrloGRhYbh/X099nZVWV32vSekc7zD3b6hb6OnmZOY5I3B4OOXG6+fV0fCmLToei8iDrWITrdkTwHjBwR7qe6h8KHxq2eKjixnmldg/IKpq9Uadt5LaWKS5Sj8TvKxV7M0htGCfD12TTmZR2zbx9N1Ytt9Pf7VUWC7URrLfO0tcC3PIfUHsvEnHXQ02htZ1VnfIJICPEp3juw9M+69cx6xu91rm0sD46OAbvEQwGtHXJXkn6QmrWam17WTwPL6en+wicTnmDepVpQxTQ8RsmjSLkd/I+Keopmv7Lbm3NcmqW4JQSah+SUFQzlucq/YDZQmhPxBNN6qTAN0pC3VEeVLpY8kLVaTslZdrjT0NDTvqKmd4ZHG0ZJJVBb2t52gr1h9Caz2mS63W91LY3VNHG1sPMM8gPVy1lC9lJTvqHC+UbdTsFXSXe4NuupcKdA0vDbTDKeCEVOpa5gNRI0ZMQP4QewCu4LBBA51XdZfrExOfCads+57rYTVNqkLnR3Gnjc/wC8Sdz81V1lCKj/ALeupJB6CQLPGulme58hILtz9u4JOphDzca22Cpah7nnAAawbNa0YACjuBCtXWe4g7Qh4/ocCjp7bOZMTQSMA65aiCZgGhSJgkJ1BVdSUrpTzv2Z/dW1JA2SVkLGAcxx0UwU7Q0Na3ACl0tFK2mmqImc0gaRGPdLS1F01BSm9lQahq2TV3gxn7OEcjQoFaKK2Uf1+8S+FEf5cLf5kvsAoN/vdDp0PjYY6+6ncjOY4j7+pXOrpcq651bqqundNK7uTsPYDsrmiw98rRyb15nw9VXVNQ1ryXau6ch4+istUajrL28QMH1WgYfs6dh2+LvUqLp9pbWexCrQ4hXlijLWGZw3d0V49jIYcjBYKtL3SPzOK0lHOYXA9vRXdNUg8pas1GSQrS3EjHxVJPGDqnoXkGy21tqvEYGOPmHRWAyQs9SeUteD0Whp3NkiDweqz87A03C0NO8uFioV/wAssNweNsU7v7LzrPFgFxXobWkrYNIXKQnGYuUfNcRtVIZGzV0zfsaceXP4n9gtF7PvyRPceoVPjX+xg7ly/Ulrqq25ukkHLG3YeyjtpWwRhjGgALb19O4ve5wyXEklUVZR7ktC3sNWXNDTsFWtkuLKhkbgKJMrOoiLCQQq+oGxVjE66M0qDNKIxkqJXVPNThoPU9EKrL58dgolYx22OifYwaJhoCdDssCS9CAEsGyc8MuUtAvdlGcCkGMk9FPZSuPZSYqBzuxXhe0Ls4CqRAT2R/Uy7stDT2skZIWn0voS+3+Zsdrtk0wzvIW4YPiSlZq+GBuZ7gAOq8EhJs3VYGmtjnfhWgsGla651DaegoZqqUnAbGwlehNH8DbbRNZU6nrvGeNzTQbD4ErqNtprXZqUUtkt8FFEBjLGjmPxKx2Ie2sTCW0zcx67D8p+LD5X6yHKPmuGaO4CV8rWVOo6yO2w9TEzzSH/AGC61pzSWktMMaLTao5ahv8A9zUDnfn1Geit5ZHOOXuLj7lMOesZWYtW1x/zP06DQfn4qwipoofdGvUqRUVMsv8AMeSPTsornIF2e6bcVXtbbZFc5HlJcR6pO5OBklc94ncVLHo6F9PBJHXXTGGxtOWsPunKWklqZBHE25QJJAwXK2Gor5atPW19wu9ZHTQtGQHHzO9gF5v4j8XbxqypdadPCWkoHu5ByfzJVh9T6g1Bre6mqudRJIHOwyMHZvoAF3zgVwrh09Tw6l1DTtdXvAdR0rxnwh+dw9Vs48OpMEh/kVXak5Dv7vuSk8z53ZRt+7qZwO4Xw6VpI9SX+Jst7nbzQRP3+rtPc/1Lp7pCSXOOSe6OSR0ji97sk9Uy847rI1dXNWzGaY3J8gOg7k6AGCwRyOykZCbLyiDieiCGqDnLiv0srsINO0NrY7eZ5c4ey8uTnsuz/SluZrtax0THZZTRgYz0K4vK08y+oYLAYaBg6i/mlIzmJKYKfpIefJISGRlzgAOqtKeAtaG43VxTQ5nXKk91gmHQmPzNGxVtbrZPNQun5dh0U+1WsygPmbhp7eq1VupAI2xMZhvTGEeSVsXupKWe2y2ekIz/ANN0Wf8A00u+yCOHwwcF3X4LSmwy2jTlsqC13hzw83TofRYm+sqJnyPJZG3oC9wAAWUglZUTF4Olz9VUlp4huspdpzJKWNPlCrSN8YU64VdhoMmtujJH92Rb/us7cdb2+nJFtt/MR0fKr8VDI2qxije73Wq4hpJ5T9nE4j4J99PSUrea4V0FO3uObLlz246wvdaS36x4TT+FmyrHSTSZfPI+Rx7uOUIV3E0amRRP/sbLr9m1xaLJWRmyMqJ6oOHLJnl3XfH8Uq+utNFRwNjiufgh1TOGjI9h7rypw7tLpZzc6hv2UR8gP4nLrmi+aWrnlecnCrMUw+nnaJZG3LeqUndwLtjPithV1tbWSmSsqpZ3nu92VArKstcIY93n9k5UzBg5W7uKdsFJTmaWur3hlJTMM073dABvhVVmxszEaBVuriqPinqUaL4eughfy3a7NLGb+Zkfdy8o187nvJLsk9T6ra8X9Xy6t1bVXEuIp2nw6aPsyMbBc+qHHKo8QnMbcvM6nx/C12HUwiYBzTErslBNvO6Cy0kl3K4A0RMKficozSnWFeRPsucFaUkha4HK6rwR4jVug9TR3GEePSyjw6unPSRnf5rkEL8Kxo5y12QcLSYdVMAMcgu06EJGaM7hfQ9tVatQ2WC+2OVlRbqpudusbu7T6FZ6tts0JM0D38voD0XnPgNxSqdD3fwqkuqLLVENq6YnIA/O30IXrN8lur7dBdrPUMqrdVt54pGnOM9j7o00T6J4DTdh2P2PePms9W0m727fT8LIRXCvp/5dbOzHo8qbTav1BSY8K5SuA7P8wSL1QkZmgGPzNWfe5MsihnFy0H4KrEkkZ7LiFpZeM9ZaqwU9zooZgRnnDMZU/VXGGOfRj7hp1kfjxHFTE8ZLG+o9lyHXNE6aBlUxuTHsfgszaKuSiqecDmjcOWRh6OaeoVhF7PUMzWytZqOXIqwjr6gxkZyb/u6mVPGu0y1jxcNPwvOd5InlpKsqDifoCqwKiGupCe7XhwC5NxN0u211YulvBfb6o8zSPwHu0rFwP3LMq7/gUpAyggdxKKyjhmZmavV9t1Lw9rCDFqPw/wCmaPH7haq21diqwG0V+tkvoPGDT+68ViQtPoU9HX1EZyyeRuPRyTmwmJ20jh42P2C4Yc0bFe54bbUvGYWsmHrHI139ipkFJWxYa6llHr5SvEVt1VeqJwdT3GdhHQh5H9lsbHxg1tb3ARX6r5R2c/mH7pCTAJn/AOuQHxBHqu/i5SvY9OX8gBaQcK1tcha/w3O2PReZLL9IPVcLGiqFDWN/92EA/qFsrD9IelfIz+J6epuu7oXkEfIqkq/ZjEmA2YD4H1sm4ZWMIJJHw9LrsuvrdWV+mmUVJG5zppRzkdGtHcrAXGjhgpBboN449ifzO7lbVvEmwXDS8V1ouaeGbyOjacOYfQrnd84gaCpKgx10tZSyHflZh+EjhkNY0GMxnQnYc0HExDLIOG65ss/XUhY9zXBUtbSDBIC0VTrnhfVDzahrIj/VSlV1RfOHU2fC1hj/AF0zlqYHzt96Nw/+0+iqjSSDUfULIXKl5mkgYKz9VCRkFbquqdIy/wDa6ut78/nDm/3VHW0lmkJLNS2l2fSVXtNVWHaBHwPoubmbuFipIvtXJBpnybBpK0YtlH9ZObpRSM9WSjdWlLQUgAEc8Dvg4KydWtaNEUy2WTorTIR5m4CsYrS0DotVTW5kkrY43Ne8nAa3cn5Bb/SvCa9XUsnrQ23Up355R5iPZqq6zGo6duaV1gujEs7ssYuuSU1pBIGP2W50lwu1Bfg2SGi+rUx/z5/K3HsO67rpvQel9PBr4qQVtS3/ADpxnf2HQLRSzvcMZ5WjYAbBY6u9rpH9mmHxPp6q3gwg7zO+A9VgdL8JdM2QsmuRddapu+HDEYPw7rcCRkEIgpYo6aFuwZE0NA/RE94wo735WXnqZ6p2aZxce/02VrHFHCLMFkcj/dMueie5NEqIavSUbnJDigSiPMTgDJKIAhkoZUe4VNJQUcldcKmOlpYxl0jzj9PVZ3X+u7Foyje+tmZUVuPJTMd0P9S8v8QeIGoNbXB3jzvjpgfs4WHDWj4LQYR7P1GIEPPZZ16+HqlJqkN0GpXQOLPGyaq8WzaTDoIDlr6j8b/+FxmCkqK6qNRVvfLI85JduSVKoLby4c9pc49l6H4KcL4qKKHU+pqcF+Oeio3j9HuC28r6HAaXsj1cf3ySLc877DzSeCXC2G1wQam1JTAzkB9FRvH3fR7h/YLrc0hkeXvOSUueR00he87n9kw9fOK2tmrpjLKdenIDoFZsYI25WpJcmpD2RPdhNl+6AGrnOsice6alnEMb5XHAY0uPyTgIKo9e1rLZo651rnY5YSB8SExDHxHhnU2S0jrNJXkTiLc3XfWNyqyS4GUgfAFZo0znnOWtHqThRrlPJJUzSF587y7r7qtke4nck/NfVjUNgaGW2XkcRsNVpqGlt8cgNRcIQ70BytTbaDT7S2SS6l564ZGSub0TfPzELVWE87cJuFxlZe+XwS9RGRzXQqGfS0JHPHcKgj0AYCtppTUulaGrie3TLZC1w3ml5j+i5lQxZwcKzjxStdUv2ZEOY59lW1dGyRpa4k/E/ZVjmC+hXTeP/GGiprHBZ7NTRh7mhziQMsPoPReW73qS7XKRzp6qQNJ+607JOprrLdbtNVSOLgXHlz2CqX4VbS0cdFHw4eX1V3DDs5+rkTnl27iSfdNudzHCS946BKgbk5PReOeZHZAnLWF07BH+IqwttJJXV8VJGN3Hf2Cijytyt7oGzmmpTcJm4llHkB7BWkMYYLBKVEuRpctPRQRUdFFSQDDIxj4lafR8jYaeocT5iQAFmiQwZJV9o1zZ/GPodl5Vi8RJVDL7pK0sDHSvBIJc44wsl9IbUo0/pqDSVFLirrAJq0tO7W9mroNumpLRbqzUVyIbR2+MvOfxv/C39V5K17f6rUWpK271chdJUyF2M/dHYLK1M1iTyb9fxv5JvC6XiPzu2CoKmXmJUGV2U5K9RnlZCsnL3ErXRtskPO6CS4oKpc7VHARhLYU0ClNOFzHLiFJY5SYX46KC0p5jk9DLlKC5qtqaoLSN12fgBxZn0bcP4ZdC+qsFW4CaEnJhJ/G30XCY3+6nUkxa4EFaCkrGvbw5dWlJyRL6GVTaeemhrrfO2qoalnPBMw5Dmn/dZm720tJmhbt+ILiv0deLLdNTt05qGR0thqnYDnbmmefxD29V6A1fXw2qFktPG6simZzwyR7se09DlMNjlp5Qwag7HqPUc1mq2k4ZzDb6LH1EbJY3RPALXDBC5zcYBT1ksI6NcQFoLxeamoqHPbiEE/dZ0CztUXyTukkPM49SVraCJ8eruaSiaQlU5pqulmtVybz0dQMHP4HdnBcg1lYKvTl5fTzNzHnMbx0c3sV1flUy42Wn1Vp91sqQG1kYJpZT/wD6lMy2Z2uX7r6pynn4LrnY7rhZIe3KjuyDup9dQ1Vsr5rfWRujlicWkEKO9uQiOjzi/NXLSOSYDiE9HMQo7wWuSc79UsJCw6qZaCr6nqT4bfMpMVY5pzlUFJKSC0lTGu2VpFUCRoKWdHYrqHCjVf1K8C21kp+p1nkcCdmu7FZbibT1lr1ZWQ1D3OJeXNce47KgpZXMma5pIcDkH0XQdatbq3QVNfowHXC34hqwOpb2chyN4UvFaPe0Pjy89vJJlgimDuR0K5tDXOa/7TLm9xlTQPGbzU8vP/STghUnRSKd+G7HcKUVQScpT7o+YU084dh2QfdSqYZICiNqnuZyyYf6Z6hTbfh0g7JthudEF1wFobHaaq4VMdNR08s88hwyONuXOPwXeOH/AADu1SyOr1NVi1wHfwGeaZw9+wVv9EezW9ttuN9cxklbG4RRkjJYPZdyc8vcXOOSvn/tH7TVEU7qWn7OXc8/gmaWjZI0SP1vyVPpbSWmtLwtjtFtjEoG9RKOeQ/Mq8fM5xy5xKaJTb346LBSSPmdnkJJ6lWjQGCzRYJx7009yafIUgvXBi8Lkp7imnFAnPdJccogCgSgSmyjcs3rXWNl0pQuqLnUsD8ZZCD5nJiGF8zwxguSgySBou4q+qZoaeB9RUzMhhYMue84AXE+KPGuGiEts0w7ml+66o9Ph6LmfE3itedWzup4JHUtADhsbDjIWIoaGWodzOzy+p7rf4P7KsjAmrNT05fHqqyaoc7uHzT9VUXC+V76msnkmkecuc45Vxb6COFgHLl3wTtvpGRNDWtwu6cHOGbGNi1NqWH7IeakpHDd57OcPRX2J4pDQQ5nbch17glY43Tuys2R8GuGMUDIdT6lpwRs6jpHj73o5wXWqiR0she7HsB0A9Ec8z5n87tsbADoB6Jh7l8rrK2aumMsp15DkB0Cu44mxNytTb3YTD3lOSEBRZXITQucbIpHBNEpD37pBejtal3OToduuX/SXu7rfoH6s12HVL8Y9l0tp3Xnr6Wt2bLX0FpY7+UzmcFbYNDxKxndr5Jd+th1Xn+pfzEqO1uXbp2TdLp4+aQBbsxmR6avYKRSQ+UH1Wo01Tk74VPTxdNlsdMU2KcPI6q2DRFGq+ok0V1Qw8rRsqbibcxb7HHQRuAmqN3+oC08AZGwyyYDGN5nE+i4zrK6uvF8nqCcxtPKz4BVUsut0Cji4stzsFTudtlNzSEsAHdFO7DcDqmx9wKpllcSWhX4bzRxsJcApsbMYUWE4eFLa4vcI2AlxOAj0UYtdQkJVvpe2m63dkJH2MZ5pD7ei6mXRxRhow1jRgD0Co9LWtlmtDXSgCaUczz3+CfnmfUSBrfuk7BXMUd1SVEnFfpsEqpmfUSiOP7ucLb6LpJGzNgY0l8mGgepVFaLVyljpBv1XRKKpo9G6SrdZ3JgzE0xUEZ/zJiNiPgq/FKtrI8jNSdB3nklspmcI2rn30lNTx0cFLoeglBZTAS1zmn70p/D8l53rH5cd1d6lulTcrlU11VKZJ6iQySOJ6klZyofklYjE5BE3hA3tv3nmVp6OERtACYkcmXlLcUy4rJzPuVZtCSeqCCCTJU0AjBRBGOi5pXpSgd041yZRgozXqJClRvUmOTCgtKca5OxS2QXMurenqS0jdd54DcVoqOFmj9WzGWzTO5aWoccupHnpv8AlXneOTGFMpZy13VX1LWhw4cmo+neO9JTQBwIIXszVWlTT1OxaWyDnhmZuyVp6EFZCvtk1PnxIyPdQvo+cVKSSki0RrCfmoZDy0FY85NO89Gk/lXWb5aTSTvpaljXjGWu6te3sQVfU+ISQuEb9eh6jr6jksrWUzqZ1xq36Lj7mAHGFZW88sILdiDsVb3jT4L3Ppjyn8p6FVVPBNBmOZha4FXnHZKy4KBmDhoqTihpxuobWb1RRj+JUjft2tG8rPzfELjL2kHBXoqnlfTzNlYdx1B6EdwVzTifpUUdS69WyI/UJ3Ze0D+U89R8Eakfl/xn4enorCjqLf43fBc6kYCMKM9vKp72KLIAXEEqdTDcXVsxybi8rg5WEbgWgjuobGtIIzunaR+HGJx+CjS/4+yea5+qmQuxIFsdB3iO33Q09V5qGtb4NQ09MHofksa0YcFPjHlBVq1gewsdzSkzA8WKj63s8ti1DUUTwfD5uaN3ZzT0Kq6Y5aV0W/Qf9U6GZVtHNcrUOWT1fF2PyXPKNjix23QqrjY4TWduiwS547HcaFOt2UuklLXAqMWODQ4jAKDHcpT7XFpXrhddm4M8T6vRNbJ9mJ6KoAE0RP7heiNOcZdG3UNbLVfVZHdnnZeHIast7o5q143DjlVOJez9DiLuK+7XdQoRuljNmnRfRmiu9tuLA+gr6eoB6cjxlPvLm/eBC+d1n1ffLVIH0NzqISOgDzhdH0v9IPV1rLWVcrK2IdQ/qspU+x0zNYHh3joU0Kt/9m+S9jOORskFcR0v9JDTVaGx3ijdSSHq5vRdLseu9I3tjX0N5gy7o17hlUFRhNZTf7IzbruPkiipjdzt46LQ8yBIDS9xDWNGXOccABVN71JYbRQvrKy5U5jaM8rH5Ll504q8YrlfnSW2zONJQbjLTu74lMYZgtTiD7MFm8yf3VDlqms0GpXR+KvGS16eZJbrE5lZX4IMo+6w+y8zajvl01DcX1lyqZJ5XnOCcgKK2GermLvM9zjkuJV1bLbHDhzxzP8AU9l9Mw3B6bDWdgXdzPMqslmJOZx1UW0WgvxJM3bs1aWlpA0ABuPZOUcTe67Pwc4dNqxHqTUEXJQRnmghcN5j2J9kPFMUjo4jJIdOQ6noEuxklQ/K1Hwb4bRlseptSQ4p2+alpnDeQ9nEei61VVDp5OYgNAGGtHRo9EdZUuqHjADI2jDGDo0KK5y+XVlZLXSmWX4DoP3dX8UTYWZG/wD9Si8eqbe5EXeiakf7oAavS5NyvKiSvTsz/dQ5XJljUB7kZck5CbBycJbUayXcU9F97foN145483X+KcQ7g8Oy2J3I35L1zfKttvsdbWvOBFC4/svC+pK0114q6pxyZZXO/daX2ciu58h8PuoMF5PBVZO6cgmcx2wCZJ3SmLUtcQdE2RpqtFapYaiRkfMGuJ6FdHtVM2OBjBjYdVyOjjJdzei6Doe6HkdTVDieQZa4+iemzvhuqurj0uFK4kXIWzT31aN2J6rb3DVxyd3I33K0OvL2btfZZA7MUfkjHwWZkBdknqqSodZuUbp+ih4cYvzUdznE5KcZvHg9cpA6p2MZKq42nMVYHZLjaSdlstBWeOSpNwq25ih3APc9gs9ZqKWsq44IWFz3OAAXTYaQUVMyiZ0YPOR3ctBR04a25VbWz2GQc0qpnkqZS52w7D0U/T9H9YrW7eVm5USOAkZAWz0hbnNpDLyEvkOyZq5xFEbKnkeGt0Wg0lY33W6RwDDIm+aV56MYOpK5T9InXcWob+20Wt3LZbWDDTtHR7h1efiun8W9Qs0JoT+BUrwy9XdnNUEHzQw+nsSvKl0n55HYOQsbNPcGod4N+7vsO7xVnh1NlFzuVCqpMk7qBI7KemdlRnlY6rmLyStDG2ybekFLdnKQVUPN0wEkoIyEEEhSukhGkpSiF6jygiRhEaopTSnGlNhKb0R2lRKeY5PxPOVFaU4wpuOQhDc1WtLUljhgr0twE4qQXeig0Vq+rDXDy22vkO7D2jcfReW439FY0U7mOBaSCNwQeivqOoEg4cm3LuPUfuqRqIGvaWkaL29daCWkqn09QzD2n5EeoVNWUzH5DmjKz/ATiNHq+3x6O1JPi5wNxb65/wDmAf5bz6+i3F0ts9PK+CaMsmjO4Kt45HRuyP3+o6j90WQq6R1O7TZYmupfBk2OyTSuh8OakrIxNSVDOSVh9PUe4VvdYOeDnA8zTgqmcw4VzG/iM1QWuuFxLX1hn05eXwt+1pJDzQSdnN/5WWl3OV6E1HaIL7aZLfVAZ6wv7scuEXm2VVor5aOrjILHEZ/3VqyUyss7cft1fUdQJG2O4VccjdKB5iD0cOhRuASM4QCC0p/dW9O0yxNdjfurBrC1oBGFV2aoHieC49ei0DQHNwQrums9mZJS3abKw0hdBarvHLJ5qaUeHOzs5h2Kj6usIsN7mjjHNTT/AGsDuzmHcKDJG5nTcLX24f8AVWj5Lc881ztbS+AnrJF3HyQ5m8OQTctj9ilnHI7PyO6wVa5slKGgAFnTCrCrKdhZzNcCCNjlVrxuV7UN1unY9kGEl2EchPdP08RLOb1QniIblQ4RDbqWYXUF2UkuLe6dc3CakGyTkaRsiBF42E5DXzwODoZ5YnDux5CiOG6Q4FKOmeETICtlpO8VtxuDqSvraipjLPK2SQkBab+HU7nbNcPgVz/RRe3UtGG9ZH8nxyuvmhdBI5kjS17Tgg9k5S1HYsVVVo4b9FXQUjWNDWMACmQU5zupDIwOycHlRHSkpEuuuo8FeHQvMgv97ZyWqB2WMP8AnOH+y7dW1DZg2OJojgjHLHG0YAC5zwk1vaq/S9Lp+WobT1lMS0MccCQeoW6flvVfLcafUy1juOLW90crdfj1Wgo+G2IBnxRSHCacSlOcmnlVwCOSic7CYkclPKYe7CK0ITnJqYqK85KelO6YfnKZaEu4oNTseyaaDlPMbspFBJWI483UWzhvWYdh8/kC8Zykkklej/pXXXlpLfaWu6+dwXnGQZytvgcBjow7/lqpU+t3JnunoGFzgAijjLjsFPpIuUq9p4cxuUw99gpFPHytAVlUzi12GWoziafyRj27pugpzPO1gHXqqvVtX9ZrhTxn7KAco+Kcq5OHFYJVo4jwFQEZPM45JREJ7kOUfhqgERJVjmUHl8xClUsJLkZizItBo+0Pul0jgaPIDl59Ap01I0OLnbBRlmDW3K13D20No7e+6ztxI4csII/dXccBc4ud3U2oYyJkdPGMMjGGgJMcZcQE+H21WefIXuLinKCjM8zWNHUrq9ljtultNTaqvQaKWjbinid/ny9gFU8OdMfX6hr5iIqeJvi1ErujGDqVzHj/AMQG6ku7bZbD4dlt+YqZg6PI2Lz8Vnq2Y1kvBaey3Vx7unifpqiUsPFdnOw28fwuf8RdT1upb/V3aukL5qh5OM7NHYD2Cw9S/JKm1snM87qtmOSs3idTnNm6ALSQMsFHemXJ9wyiEeVm3tLinQbKNgosKZ9XcegUqkslZUwPqWx+HTR/fmfswfPuUP8AiSO2C9MrRuVUYQT9R4THlsR5gPxHuglnMDTYogN1DCNBBLNCmjR4QRgIzQolGAlAIAJxrUdrVElEAltacpbIyno4i44ATccBdshF4TbWrQ6dsFXXx/Wngw0bTvK4dfYepWj0ZoF89PHd78H09vO8cXR8/wAPQe6ttT3GOJgDmspqSEcsMLBhrR6D1K2GCYHnPGn0YFV1Fbd3Dj1KrqeoitbWmneadkR5g8HDsjvn1XoHg5xQodd08enL3O2K9wN5aOpkOBVNH4Xf1LyZdLlJWy/kiB8rf+UdqrpqOpjqIJXRSxuDmPacFpHcJ/EsQpqsiBgADdjzH46jmh/ww5hD9br2he6J9JWPimjLMnDmkdCs5WwGJ5GNk9wj4hUfEqyssV4njh1RSx4hkccCsaP/APpWtwpH4fTzxlk8RwQRulqWctOR+4/bjuWbqaZ1M+x25LLvGFltf2KK8W8zMjH1qIdR+ILYVkRj3I2VfJ12V5BIWuDgoxvLXBwXnOup5aWZ0LwRvsoZeWnB3C6txB001wdW08eWOPnAH3T6rmFbSyQSFrx8D6pueMlvEj2+i0lNO2Vt0iCXleHtOC05WzoJG1FKyVu/MFhgMFaTSdUA51K87HdqNh09nZTzXVTLtuFeFvbCmWGtltF3guFPs+N3mHZze4KRyAjojZA5zgGjJKuHta5pDtiq4kEWKl8SrPFT1sd1oW5oLg3xYyOjSerf1WHkhy7YdV1nT0QvdjqdLVO0wzLRuPZ46t+aw9PaZm3N1PPGWuiJDwexCVp3AgxPOrfmOR/ea9hlyix5KsZDysAx0CRJEC0hX1dbzD5mjyquliT4DXDREa++qo5osEhRnswreqixuoT2JGaHVMsfoq2RmCmy1TZo++E14arn0+qYD9E9ZpDS3GmqWnBila8H4Fejr5AyWqjqWAFtRCyUH1yF5xpmeZej7C43HQlir8ZPgmFx92lLVTODkeO8ff7KuxAFzQ7oqmWAdtlDmieGuOCtE+kz2TU9HysAx1XjKgKqBssnC6WGYSxPcyRpyC04IXUuH/FSqoSygv8AzVFN0Ev4mLCVdA0klowVntRXGnslKZ6t4z+Bg6uKnVU9NWx5ZR6hMwyODhk3Xr+3VtFdKMVdtqY6iI75adx8QjfsvD+i+LOodOX419LKRTuPmp87YXqThzxV07ranYxszKSvI80TjgOPt6LCV2DS0xL4+0z5jxH3VyJXNFpBY/JbZw7piTqpMjHN2Iwo8gKrGrnFRpNymy3dPlpygGIwNkBxSI2KTFGCQksYjqpRS0FTUuOBFE52fkokkmwQSea8m/SOuf8AEdeTRtdllOOVcqLd1pta1jrjqS4VZJPPM7H6qibHl3RfWKam4ULI+gCND2WBFCwNapcISWMz2UyhpnTVDIx3O6smNyheOdzUzxP4dZpax20kg5YwspFG+eQ43JOSVfaklNbXMoqf+VCOX5pdLRMgYA0b9yk3MM8lzsuY4MbfmVWSUTI6UkDLh1Khci0tTFimft2VVS0nM0ySgtjH6uR3QN0spMk01UCKAzTBrBv0XW9GWiOyWYTys/xEwz7gKi4e6ebV1Tq+ojxTQb79z6LaVPNNJk7NHQeiQnIaeGPj6JGrnznINlEwXvLj3V5pi1y3CvihYwuLnAAAdSmLfQGdw22W7dW0nDzSD7/VMabnUtLLfCeoP5yPZVVdVljeHHq46AfvzSjGmR2UKl446ui0npwaIs0o+uztDrlMw/dHaPK8x3KVz3kq+1Jc6m5V89ZVSulmmeXvc45JJWenY55OyrZ4xTxcFhudyep/du5XsDA0C2yq5wSVGdGSrZ1I52+FOs+nrldqplLb6OapmecBkbCSqJ9DJKdAnuM1o1WcbASeitrBp+53qtZR2yhmqpnHAbG3OPj6Lumhfo/VEhZVasqvqsf3vqkBBkI/qPRquNb6+0lw4t8lh0VRUslwA5XvZu2M+rndXH2Q2UkTTYan5eaQlxIvdw4BmPyWEbw+09oe1tu2vaxs1URmC107vM8+jj6LmWttTVN/qA0RRUdBFtBSQjEcY/3Puo+pr7cr3cZbhc6qSpqJDkucensB2CoJnkpWsq2tbw2JylpXA8SU3d8h4JqTGdkER3KCzztSrUJgIwhhKaEFjVMlABLaEA1OMamWMuoEo2N3UiKLJGyEUeVYUdOXuAAJPZWdLRmRwAS8klkmCmJ6NJXZOG/DeK20UWpdV0/3hz0VA8eaT0e8dm+3dXXCrh3T2Ogh1ZqqlD5XDnt9A8fePaR49PQK+1LeMxVNzulQA0Alzj0A7AD/AGWpocPbfuG5+w+5VDW13/bZuVmNU3huJa6vlDI2DDWjYAdmtC4pqm8y3WudIfJE3aNnoFO1nqOW9VpLQY6Vh+yjz+591lZX5K8xrFhl4EWjQnMPouGMzt0Zk36pxkhUbKUx2FkROb3VqWq8s1yqrfWw1dJPJBPC8PjkYcFpHdeuOFuu6PiZaY6KtfHTarpY8HOwrWjuP6l40ikwrmxXmstVwgrqGokgqYHh8cjDgtIV3S1DZGhrjYjY9Px1VfVUzZWlrgvXlypCyR8U0Za4HDmkbgrO1kHgyFpG3Yq64d63t/FKwiOR0dPqqkj+2i6CqaPxN90VfSGRj4pGFsjex6gq+o6m/ZdoRv6juWSngdTvyu2WYmayRjo5GhzHDBB7rmuttPNpXl7Gc1M85afyn0XT3wuDi1wweij1VHFNE+nqmc0Txhw9PdaCmqOEeoO4RIZTG64XnirpHwvOd29ihQyOina9pILTkLb6u05NaqtzS3ngfux+NiFk5aLkk549h6Js0oDhLCdFexziRq2lveKqlZM3uN/irW0UxlromYJy5ZjSdUGSOpXHY7tyuh6NpTUXMSBuWxjJKanlyRlyrJ+xdSTSSUFfHVQ+WSNwc0j1Vpq60wVAh1LRxgR1gxMB+CQdQriWibO0tc0YKsNKW9rzUWCqOaStH2Tj/lydis3JW5bS8xv3jn5bpJklyuXVNKJI3McNisxX0b4JS0jbsV0e7WyagrpqOoYWyRPLTlU1yt7Z4iCBkdFeUtYNDfQphklisBPDkEKBJBglaKspXRvLXNwQq+eH0Ct9HC6cY9UskXsor4sOOysqx0cP3jv6Ktmn5j5RgJSUNG6aYSUuEBjslegeC0huHC6qpzguoK7IHflcF54jPm3XdPozVsb6y82VxH+Ko/EYD+Zu6qsVF6Nzh/Ug+R1+S8lbmaWrZiDcBNVMQcTsrUsGC7HQLA8R9cUemoHU0BbPcHDysB2Z7lUMJdI6zVSsY55ytGqi691Hb9N0hMpEtW8fZwg7n3PsuC3y7Vt3r31lbKXvcdh2aPQIr1cqu6V8lbWzOlmkOSSf2CrnnZHnkytygrQ0dG2EXOpTrHnKs7Rcam31TKmkmfDKw5DmnCpWvTschygU9TlKbfHmFl6k4R8eR4cNo1UOdmzWT53C77R1FJcqNlbbqhlTTvGQ9h6fH0XzpglII3wul8LeKN70fWs5J3z0mcPiccjHwQqzBYqsGSn7LunI+iQfG6PbUL2d4RRiPCoNBa/07rOhZJQ1McNWR5oHO7+y07mkHBCyM0ckLyyQWIQrg6hNsYMrNcWa8Wrh/cqgHDnx8g+a1QGOy479KG9sptNU9pY/7SZ/M4A9k1hUBqKyNnf9EKQaW6rzFU5fI5x6uOSiijTzW87sqTDED2X2JsdlMusmoYM9laMaKC1yVRH2snkjCOhpjLK1gHUqTc2NmnaG/wAqIcrR/uvHn+oQHPubKnt9J4bPEfvI/clSnNDG8zjhLlc2MZP6KHK8uy52wXrWgbKVy4pFXPluOjf7orTR1NzrY4mAnmcA0JuCB9bUBjQeULpmhbK2jpjcXsAd92LI7+qBVTiFuZRllETe9WrKaG3W+C104AbGMykfid3Qjp+d4aBuSpQp3EknclXOl7NUXG5RwxRkknr2A9Ss5LOI2lziqvN5q50fZ6OCmmvF2IitlAzxJXH8ZHRo+K4pxS1bV6s1FNXyZjgb5KaEdI2DoAugcZNVR1LY9I2J+bdRH7eRv+fL3PwCwWn9E3zUlSIbZb5qg53cG4a34noEKipyGmrnNidr8h6nn5KxgaIhbmsHLA55yp1h01c71WNpLXQT1k7jgMjYT+q9CaT4D0NNyVGp64zu6mlpTt8C/wD4XVLRaLdZKA09moKa20jG5e5o5dvVzzuVW1WL0kZtGM58h6n4eaK+qy6DUrhGkOA5j5KnV1aIB1+p0x5pD7Od0C6kyDSmgbGajw6SyUTR987zS/A9SfgsrxG4zWDT7ZaPT/h3a4jIM5/kRH2/Mf2XmrWmsLvqS4PrbtXS1UzjtzHZo9AOgCScJp256l2VvTb5fc6qDaeap982HRdE4scaqy8MmtWnA+3245Dpc4lmHuewXDa2pMjiXOJJ65RVM5cScqvlkyqyrrWgZIxYK7paRkIs0Ipn5UZ5SnuSCVnpX5irJosiKCHdBAREgBONCSAno2oscd14Sg1qkQx57I441NpYC4jAVtSUheQLJZ8lkdPTkkbbLvvAXhzBHTx6v1LTc1ODm30jx/PcPxuH5R+6pOBHDdupK117vDHMsdC4GTO3jv7MH+67/cpA5jpQxsUcbOSKNow2No6ALScFtOOE33ufd3eP0CosRruE3K3crLamr5bhcHyTPBDfkAB/YBefeLOqf4pXm20ch+p05wSD/Md6rc8XdUfwukdbKV/+LqAecg/cauFVkhc4kndM1tQ2mgyN0KHhVKXHiv8Ah6qNM/fqozz7pch3TTisLUSlzlpmNQygHJBKLJSedEsn2vwpET1CaU6x2ExFKQVBzVpdMXuvsl2p7nbamSnqqd4dG9hwQf8Aheu9A6qtvE+w/WqYR02pKVn+MpRt44H42rxTFJg9VpNHaluWnL1TXa1VL4KuBwc1wPX2PqFoqSobI0Amzhsfse4qrrKRszbEL1Deqbw5DJykHOHD0KOlpoLjSFhIZMzbI7hT9NaitfFHTjrpamsgvlOz/H0IO7v62DuFWW3mo7kA4ENceV2eyv4JzJGRs5vL95dFlJoHwOyuVXd7U6elfba6LmY7+VJjPKVyDUNlnt1ZJE+MgNPovTL4Q4bgH4hZHXunW19E6qijBmYPMMfeCs8OxQNfkfsfqp09QWOtyXnuEugqWTN2LTldw4dS0rrSJGvbzynP/wALlN0tjo3ucxuwO49FaaJvBt1SKadxEMh2P5Sr2tg48JDU7Ut4rLhdwaxPRgtcHtOHNOQfQqotFzY9rY5Xf6XequgQRt0WPla5hsVUWsnte0LbtbYNRQMHigCGsaB0cOjvmue1MIa0k7ALp9hqo2Sy0VT5qWrb4cgPb0PyXMeJFLU2iWooXEt5Xfe9W9ij4U85/wCOeW3h+PRMg8Qg+ax+pKyga0gP5pR2aFja+uldlrByD91Pq/NkgfNVdRGSVuYosjLAqyhYGqtmy45JyfdNFimSRpssQnxknVOByjAYKttPXqvsdxiuNvqXwVER8rmn9vgq5wAGSmHEkoLsrQQRe6lbMuiXLjDfpKV8EVJSwyuGDM3JPxwuaXCrnrKmSpqZXSzSHLnOOSShO3mGUwWlUskYYS2Ntgpwwxx6tCYfkpmRp5CVM5U1UNxESkJYLtJKba7VRAls6ogE41iQijRSU5G7CkRykKOGlOMYT7KyhzA6IDrFXVjvVwtVayrt9TJBK05y09V6H4b/AEgIhSx0WqInF7RgTDuvM0QwpEJJdhOzUcFYzJM2/wBUnLEDqNCvYF7476WpqJzqBxnmI8o67rz5rXVVdq69vrqpzuXPkZnoFj48+itbbC4nmITWGYNS0RLo269SlnMy6k3KfhgUkNEbC9+wCdiYAMlVtxqDNJ4LPug9u6u99kIXcVa2GaV88k7R5ccrQpFY9kLeUbuKfo4BQ2thcPOW5+JUExPlcXvzul26uJQ9C66hkF5LnJDoXTu5GjZT20r5HYAOFf6fsvPKJHt8oUpJ2RtuV66QNF0WktPPkkjZy4LtycdAujfVA1rIY24jjHK0KfpCxVM7MUlJJLK/YBjegW/tWgZfK+6VMdO3qY2Hmf8A8BYvE8ZjD+27bkq9wlnddo0WCttuMjxlpI9MdVv5tMXyDTwo7LTsp6yuZiWrldytgjPYe5WstlntlsiDqSiZzDpJL5nf/CkO+s1Em3PIVlKnF3TOBYNB19ExDTiM3dqeVlz3TXCLTdnAnusr7xVdS37sQP8AcrbUtK5kQpbfSR08Df8ALhYGNHx/+VU6r1zpfSsbhc65tVVAbUtMQ52fc9AuC8TeNl7vkb6K3v8A4VQHbwoDhzh/U7qjRU1fibuJKez1dt8B6eaaMebfTuH3/fguy624i6R0dG+Orqxcrg0bUtM4EA/1O6Bea+KfFy/atkfTvn+p24Hy0kBwzH9R/EsDdbo+Vzi55cTuSTuVnayqLid0+GU2H6s7Tup+w5fXvTsFN3J6trS4nzKrnmyeqRNNnuokj8qkq6x0huSrSOKyVI9R3OyUHO9U04qmllum2tRuKTlJJRhKlyJZKQRBBSC8TjGp+JuSm4xuplOzJCuKaDMQgvdZPQR5IW24aaRrdW6lpLNQtIfK7MjyNo2Dq4/JZuhpi8jAXrLghpEaQ0Sy5VDOW73hnNuPNFB2HzWvghFDBxyO0dG+PXwG6q6moDGlx2C1sdFQWi1Umn7QwMoKFnICB/Mf3efiVnNdXaCz2KeqmIDWNzj1PYLR8uAuC/SLvz3V8VmieeVg55QD37BAoo88na1tqVmWB1XP2ua49qa5z3O51FdUOLnyuJ+A9Fn5nZU2sfnKrpCqjFZzJIVsqdga0AJp6bcluTblm5CnQknKJGUAgFTRtTjeiS1qc5CAjMabKBKNjsKTFJuomCE7GcJmKQtKG4XWv0Jqm66Vv9NebRUugqYHA7HZ47tPqCvWdsuln4j6aGpdPsZDcoWj+I0I+813dwHovE8MmCFs+G+tLro7UMF3tU5bIw4kjJ8srO7XBaSkn4gFjZw29D3fRVdZSiVtivW9KC6mjLgQeUZyjkiDmkEbFPabvVo1xp4ah0+Wh4H+No8+eB/fb0RPR2yEk3FiNx0WUmhdC7K5ct1/pkU0pr6ZmYXnzgD7pXOrjbdzJDseuF6NrII6iF8MrA5jxggrlWrNPSWysdyAmB+7Hf7LW4TiWYcN51HzRqecjQqu0Tdnzw/w+qJE0f3Ce4W5tVxfG4QzHLex9FzQQOiqGTxeWRhyCt5bHCtomVDB5sYePQouIQsPatoV5O0bhbCMhwDmnPoQq7iHbpdR6UkqmszXW8Ykx1fH2PySbNUFp8CQ7dlp7RKynq2mQB0Mg5JWnoWnqs49zqaQSN3bqP3vQI3ZHLzNPAW5aRuFAqIfZdM4p6WdYdQzMjYfq0p8SF2Ni09FhKmHGVvqOsZURNkbsVaMes/NGAUw9mFY1rNsAKI1vOOm4TpAcmWnRQKhp6BRi1WU8WSozo+wSM0ZJR2u0URzchNOYphYUgx+yVdDdEDlE5Cmqpn2J+KniNNVrMQdO6BJTdh11Nr9QqtrE8xmUprE/FF3VfDS3RnPRMh2yUrkUhsZS2wk9lZtprDQIBeooaVNpIHFvNhORUbnuAAV9RW/ytGOiagpspu5AkmACg0NG5zhkK+paflAGFMorfgDZWcVAGM53BEfM1ugSEk11Q3EeDT8rfvO6KJQW93iMdIN3HPyWnttofc7gXuafBj3O2Vp7Tw91Hd6h1TFbnU1MdmyT+Rob80CavhgHbcB4qPFsLLIOY6oeM55WjACl0tvkne2KKNz3HYBoySuvWHhjaKTlfdq6SskHWOAcrf/ACK3Voo7baGctptlLSHpzhnM/wD8is7Ve0sTNIWl3yHr8ksZ2jmuT6W4U6huTWTS0rKCnO/i1J5dvYdSuoWDhvYbUxjql8txlbvjHJHn4dStRQmV455XOke713KtHQNp4fGrp4qSLrmR2CfksfX45V1DspdYdB+3TEbeKLgfv0VewuhjEMDGQRDYMibyj9lLoIZ5TzBuGDdznbAfNVlRqW3MnbTWmkfX1Djhr5NmZ+C5Dx34jVokbYaa4bxf914B5Wc35Rj0StJh09XIIwMt9yenW3qpNyX969unr6XXVtV8QtJadDmT1wuFS3pT0xyAfd3QLh/ETjPertG+koXC10ZyPDgPmcPd3Vckr77kHDv3WauV1c8nzLSw4bQ4f2j23DmfsNk01skmmwV1db0+RznOkcSepJySszX15eT5lAqaxzid1AnnJ7pStxQv5p+GmDU/UVJcTuoE0u/VIkkJTD357rOT1Rcn2R2RyPTLnInOSCVWvkumGtRuKbJRkpBKWe5FASsoZScoIYK9snAgiagjtOiiVNiCn0ceXBRIWq2tcQdKMrc4TScR4SEz7BdT+j/o9mqddUkNS3NDSj6xVHtyt3x816fudQKqtfK1obGPLG0dGtGwAWI+jrYm2ThdU3t7OWpu03hsON/Datecdk1is4kqixvux9keP9j56fBZjE5iSI/j6JqZ4ZG97tg1pcfkvIXEW4vumpa+scc88pDfgOi9Z6icY7DXyNOC2neR+i8dXphMsjjnJcSjULf8Ejx3BeYU0Zy5Zur6qDJ1VjUs6qFI1ZatacxWrjOijFIITzhukEKne1MgpojKU1qWG5Uimp3yPDWNLnHoAF4yEvNguc8AJELMnor26Wd9NZLdXFpDapriNvQq60doDUF9q444LfNHCT55pG8rWj13XatacOI7hoqktNA5oqKBv2RP4z3HzWlo8OyxHiDUqlq8Tjjla2/PVeX5G4KQr7UGnLvaKh8Vdb6iAtOCXMOP1VI5hB3CqKmlfC6xFlaRyNeLg3RxlS6d5B6qENin4XYK6nfkK54uuh8Ltb3bRWoIbra5sYIbNCT5Jmd2kL13a7haNY6dj1PpwgxuH+Lpc+enf3GPReEaaXBC6Zwd4gXLRN+ZXUrjLTSYbVUzj5ZWd/mtMwCrYCz/AGDbvHQ/Y8lT1lM2RtivS7gotdQU9ypnUtQ0AO+678pV6HWvUlji1NpqQS0UozNEPvQu7ghVoj3yhxTHcaEeYKzE0TonWcuUX7T1VQV0kD4yHMPT1Hqj0tM+jr/AlBEcm2/YrsV/tEd4tkdTG0fWom4z+YDsufV1uZu7k5ZGn9FfU2JipiyP32KmZLixVi+lY7zN2PYqdSyvZGGyHJHdQrZKZqYc33m7FPmaFj+V8rA70JSbwT2SgKfrWkfqPQE4giEtxtzeeMHq+Pv+i86zunkYXCLJacOaOoXoW3Xylt1ayX6xHgHD2l33mnqFzDinYm6c1a2upfNabkPFhcOgz2+StMBmMD3U7hvq37j7qwp5MwtzXNKiVjjjBa70IUUjkdzLY3C3U1QzMjBv0cOqzdzoX0e4ka+PtvuFr4pmuTjJAdFCe3Kjvi36KVTua5wGRupjqPPZEcBzRc2VUjoj6JHheyvfqJ9Eh1Cc7BC4YXolCphFjsmK+P7Dp3V/9Rd6KPcKFwg6d1F0YLSFJsous5HFv0UqOL2U+ChceynQ2xxwSEGOnDd0R8wVVHAT2UqGkcfwrRWuw1NXK2Omp5Znno1jCSt9YuE+oaprZamCKghP4ql4b+3VRnrKamH+RwCVfUALB2u0ltM1zm7u3V3Q28lzWsY5zj0AGSutWzh5ZaVrBW109a5o+5C3kZ+p3WstNLb7W0C12ylpXD8fJzv/APIrPVXtEwX4QJ+Q9fkq6Srb1XMdP6A1FcYhNFbXQQ/+rUkRt/daej4b22PDrxd3VJH+TRtw35uK2k801QeaeaSQ/wBTspVDRz1UwbDC+TH5RlZ+fGKl9yXZR3ep/CXNQXGzAk2K2Wmz0ohtdsp6f+tw53n5lTJ3SS7yPc74lLuH1Czx+Ne7pSUDcZ5HPy8//iN1kL1xUsFuDmWW2ur5R0nqjys+TRuVWxQz1bs0bS49fyVMU8r/AHzbx9FsaC21VUcwQuLR1edmj5pU1Zpy2T+DXXVlTUt3NPS+Yj4noFwnUvEbUV8JjqbhIyE9IIPs2D2wFdaRo3U1B9ZnB8eYZweoCsZMDljjzzvtfkPU+im5sUDbgXPf6fldIu+vqhmYbPRxUbMY8Q+Z/wCqzD7lXXGo56qeWeQnq52VGFO6TzHYKa+ttul9PVGprtj6vB5aeM9aiXsB7IbIIacf426nzJQg6WpcGX9Amdfamh0Jpgua4OvlfGWwt7wMPVx915fvV3lqJnyySOc95JcSdyVJ13q6v1Jeqm6V8pdLM7OM7NHYD2CxtTUl+d046RtFEWg3cdz9vALQUtIGAABSKmtLs7qBPUE90xJL13UZ8mVnqmtLuatY4gEuWXPdMPkSXOTT3KokmJTLWI3uymyURKSXJN70YBGSkE7oEpJKA5ymAgSiQRdUElSRoBJSl4CuKW1BE1BMtOiiQreAK7tELnyNa3q4gBU1OtPpQA3KkB6eOzP6hfWPZ9oDwVU1J0K9tUtJ/CtE6btDRyeDQsc5v9RGU0Bsr6+075p6Fsbcj6nHj/xCaitbRvK4H2CybagEZnbkk+ZWXrWOdO5UVdQyXC21lLE0kvgeP2Xj7UdG+Crmie3DmPLSPgV7mcY6ZhDAGj2XmjjrpU0N8kudNGfqlWS7YbNd3CvcDnEpfAf7bfBToniJ+UndcIqo8EhQJY1o7hSkOOyqZoCOyTr6BwcdFpYpRZVT2YKbcxT3xJl0ZWelpiCm2vUYAgp+nlkhkD45HMcOhacEIuRANQWNcx1wvSQVvdF8R9R2Sric64TVVMCOeGY8wI9l2jXPEOntWj6a6UIbJUVzPsGno31J+C8xQAgq8u9zlrLNb6J7iW0rSBn3WnpKrPHd+7fmqaqw6KSVrreKa1Fqm+XmV7rhc6iYOP3Obyj5LPPJJT8jMlN8mVSVc0k7yXK1iYxgs0WTOCnGDCUIz6JxkZSbYzdTLk5Ad1a0MvKQq2KMqbTsIVvRlzDdLS2K61wY4i3DRN8bPETNb5iG1dM4+WRvr8V6fqYLfd7VDqLTsont1SOYtb1id3afReHKAkOByu1cDeIdRpC4/V6nmqLTUnlqYCcgf1D3V5U0jqpnHi/2Dl/yHTx6H4KpqYmPGV3n0XerZzMgA7gqq1VZAQbhTt8rv5jR2PqtdPSUc9FDdrPM2pt1SOZj2HPL7FJp2CSB8T2hzTsQVno6osfnb8R9lUPp3MOR265HVNmoQ+WCPnDhuPT3WNrXzPndJISXOO663frU6jqXDGYX7tP+yx95s7cmWNo5T1C1VDWMOp5pZjshsVjR1yVp6aBmrtG1WmKlw+uU4M9vc7rkdWKnqqF8TthkJdslmoq6GqgJbJG8OBVlN22hzDZw1B7wmGvtqFyuaquVDI+ke8gxksLXDoQq2fxJX8zyXE+q6xxc00x9fBqGhjxTXAc0gHRkncLJ0ennvbzvGy0NNXQywiUaX38eYT7Zm2zLIMhcCC0brSWbFSwRyjEg/dW8en8u5WRuefRoytDZOHepbg9slBZqstH43M5W/qUOpxCnY3tuA8VF0ufQLONt2ejU421Hu1dbtnC6vaGuu1yoaM/iYx/iP/Rq0dBoXStHh04rLi4dnkRs/QZKzs3tHAz3Tm8PXZLOeW7my4E21ZdhrCT6AZU6LQd/u4YygtU7wTu9zeVo+ZXoSBtvofLbbTQUmOjmxBzv1dlNzTSyn7SR7vidkk72kmJ7DLePoPVBdVhvu6rk9m4LysDZL1eaSk9Y4B4r/wBtlrbZoPRlsIIoKi5SD8dU/lbn/SFpnYARwQTVDwyCF8jj2a3Kr58Vq5v9khA7tB8tfmguq5HmwTdMI6Znh0NLTUTPSCIN/fqiky53M9xcfVxyVOqqSO2w+Pea+jtkfrUyhrvk3qspeeI2ibSC2jZVXqcdD/Kiz/cpOGOSod/haXeHrt81wppnm7tPH03WipYJah4ZDE6Rx7NGVYT21lBD494rqS2RdczyAO+Teq41euMuoahjoLb9XtNOdgylZh3zcd1gLpqKtr5nS1dVLO87l0jy4/uriD2crJtZCGDzPp9U0yjjG+vyH75Lvl54j6IsuW0Uc96qG/id5Is/3KyGpeLuoqujEVHLDbIZBnw6VvKQPj1XGG1L6uuDST4bN3KTU1DpHE5wOyvKf2apInAuGY9Tr8tvkmg0s0bp4Kxud8qKiZ0s8z5Xnq57iSf1VZLc3vOM5UGoL3O5W5JKmWi1y1FTHE0EySOAAV8Io4m35KWVrRcrZ8N7G+61f12pafAhOQD+IrqJEEO7yMjoFXWmmjtFogt9OBztb53e6nWe1VV0rmU8ILnvO5PQD1PssViFVx5DI42aNvBVEjjM/T4Kz0/Qi6zy1FVIKW10jfEqZnbANHb4rz/x417/ANVXz6vQ5hs9DmOjhB2wPxH3K2P0guIdPR0f/Qem6j/BwH/H1DD/AD5O7c+gXnWvq3SE5KrRIIhxnaE+6Og6+J+QWioaMRNHXmm6moJJyVBklykyyZKYc/JVBU1RcVdsjsje4lNOcldU24KteSRdHASXOTbilOTbuqUeUUBAlEgUklLuKkgSiQREoRKkEMoIkFAleoJQSUYXBclBBAIJhp0USrmnKv7FOYp43jq1wcPks9A7ZWtsk5ZAV9UwCoDXi6qahtwvohYK6O9aFsN7hId4tI1jyOxAwkVU3gxlxK5Z9EnWVPcLRPoa5ThkoJmoC49fVq6JefHZXyU8rHB7HY5cLN1dC6lrZKd2wNx3tO3oqLEBlAkHP6qJVVD5HZJ2Vbc7TT3+lfbauLxIpNj/AE+4VxDQySkGTyD91YRwxU0RcMNAG5K944iILN1TiNxOYry5xM4X3jTNS+UwuqaBxzHUxtyMejvQrmFdRchIIXty43h8jH08bWuhds4PbkOHwK5xqjhxpq+OdMxjrdUO35oRlhP+laSmxMTsy1bbHqPuPRWMOIhps5eV5qbfoo0lOR2Xar9wdvlMXSW2SmuMY6BjuV/6FYi66SvNvcRW2qrgx3dEcfqpuw6Go1icD+9FaxV0btisK6DCAh9loJbeQ7HKQfgiFtP5Skn4G8HZNipCpI4iD0Uh0LiwbK5jtjs/dUxtrPKMtU4sJe0EWQ3VAWTdTn0QbTOPZa0Wgk/d/ZSIrE534EP/AKI6+y8NWAse2kceyejonHsttBp17ukf7KwpdMPc77n7IjcFI3QnVzRzWAjoHflKlQULvyroTNK46tU+h0ZVTn7Gmlk/0sJR24a2PUlAdXNK59S0LwRsVeUFPKwjAK6LbeGeoagjwbJWvB7+EQP3WrtXBjVM7Q51tbTj1mkDUYVFJTaulA+IQXSvk91pPwUPgvryr0tVCgrg6os1QcTRO35D+Zq9BPp6V1PHXW+Zs9FUN543tPb0XKaTgrcGtBq7xbqcdwHF5H6Lo2hLJDpa3SW6ovb7hTP3EYiwGH1BKzGOTUU7+NTOu7mADY/lc0OcMkgt0JI0/CK50cdZTOheNz90+hWLqLe5sr4JG5I2IXUeS3N8wilk9OZ2EcU8Eby+GhpmOP4izmP7qqgr3RAgC6WkoWvIJcB81xqTS1xqZCyloJ5genKwqTScLb/O4Pliho2+s0gB/RdgfX1Lm8vilrfRuwUCql9SXE+qa/61VEWbYfP0Xv8AEhjG5Py9VkY+HludY5bXeL2ySN7g9ogj5iw+2U5bNB6JtzWgUFVcHt/FUS4afkFeO65wmqiQxxkt69AoCrqXDLxDr00+iGZmxjstA+f1RZt9uZyW2026lPYxwAuHzOSoFXVVdQT41TK8enNt+ilUtBX1RzHTSvz3xgfqlVtJR29hfdbvb6EDq18oLv0Cg1zA7q7zPqguFROLgG3kPRVQbgJuSX8LSq29a60Raw5sdTV3WQdoW8jD8zusReOM9RCHMslnoaEdpJB4j/3VvT4dWVGrIz8dPz8lAUZ2c4fDX8fNdPprVcaoc0VLJyd3OHK0fMqNdZtN2OMvvupqCmI6xxP8R/6Bed9TcSdT3YltZeqp7D+Br+Vv6BYK93eaSPeQk56kq+pvZWd4zTyZR0A+59E1FRRdL+PoPVejr1xg0bbpPCs1qqLpL2lqn8kfx5RusVf+M2rK1j4qWrhtlOdvDoowzb/V1XDoq15kzzJ41j3fiV3TYDQQ65cx6u1/HkE6IMmjdPBae53+qrKh01VUyTyOOS+RxcT8yq91c956qm8VzjunYi7KumBo0AXvCAVi6oe7um3SP5SeqeoaN85B/CtZpDTTbneYYXN+xj+0mPo0L2aoZC0udyQ3vawXKi2LTVY2hbLMwtfOOff07JVXaHRP5XOXR63xa2ocIIRDEPK0/wBI6KNW0NBb6U1FQA946Z6uKo2Ym8ntbnkkP5LidVzttIyH8JDj3PVbrh7ZC0Ouk7PaIH+6q7TbZr3eWlzcR5ycDYBdPgpWxQsgiaGsYMABAxSvys4QOp3UKibTKmKenkmnbGxpc5xwAO6jcZdZRcO9LOsVumadQ3GP7d7TvTRHt7Eq/v14oeHek5NT3IMfXygst1M7q535iPQLx9q/UFffbxU3O4VD5qmoeXyOcfXt8FlszZTxHe435n0HzKsMNoyP8jt1W3CsfNI5znlxcckk7kqqmkyUc8mT1UZziSqesqnSOJJWjjjASZDkpshKKABJVUe0Uzsl08TpJGsaMlxwAhW08lPO+KRvK9pwQrbSVM6q1Db4A3PPUMH7q14q2z+Ga3uVKW4DX5H6K2Zh4dTF/NLce0wZ3XWJeE25SJGpl4VBNGWmydaU0iKUUkpJ4REElKKIIJUkSCCCguQRjqiRhSC5GEEYQRgoqyhd6qwpZMYVVG5SoJMFa+hqzGQkpWXW00reau13CCto53w1EDw+ORpwWkL2dwo4kWXiPa4qK4TQ0WpImBrg4gNqMd2n19l4Ppp8Dqre13ipoqhk9NO+KVhyx7HYLT6grXTR02L04ZK7K9uzunceo7lWSRWuCLg8l9AK+mkoHubUt8Mt9e6y12uL53FjCRGOg9Vx7Qn0irnT0sdr1hRMvdCBy+LnlnYPj3XU7FetEauaH6b1JTx1Dv8A7OtPhyA+mT1WfdhdRRHNO24/5DUeo+Kp6qief9Wo6c/ymS71SS7KsrjYbtRDmmo5DH2ewczT8wqzGDggg+6LG9jxdpuqd7HMNnCyI9VIp5Js8ocS3uHbj90UcXMpsEJ2DW5K8e8WUFDqrPZ64f42y26cnqXU7Qf1ChnQOi6n7+m4mn1hlcz/AHWogpQADJ+ilsDWjAGEv/MlZoxxHgSEdjpBzWJdwo0O8Z+p3CE+jakH+4S28J9EEY5rs3/9jT/stu3BT0UL5HcsbeYqLsUqx/3XeaYbLIeaw8XCfQjTl094/wDJn/CtqHhHoeRnOw3Zw/qkaM/strSWtoIdOOY/l7KzYwAAAYA7BJy4xVbNld5p+Fsh1eAsfRcLND05BNvq5v8AXUH/AGVzTaG0XTgeFp6An+t7nf7q7aMdUtpCQkr6qT3pXeZTjWtH9R5KLTWew0wAgsNtZjp9gCVYRStgHLBBTxD0ZEAmicdVFmmeThgJHsEoc0nvG/ipGXJsplTXzNbvO74A4VTUVU8pOXux8Uo09XK7LYJHfJOG21QHNKI4R6yPDURgjZ0Skrp5joDb4qBkpTRkIVtVYaAE3DUNvgxuQJOY/ss3cOJGgbdn/wCqVNa4fhhiwD8ynI4Jpv8AWwnwBQf47h7xA+IWtgeG+V3RSDG4/caT8AuU3PjjZIQW2uwOkI6PqZf9gntHcZKq+VT7XVOpbfNJ/wBu+NuGk/lOe6ZdgleGGQx2A6n7C6MHRsb2nX8B62XVY6GqeM+EWj1ccKLXm1UWXXK80dOR1bz8zv0WFvNwuhc4VlZUOI7F5wsHqp7mg1UJJ/OP91Okwh0zgHPt4D7n0ShrY72ay/ifsPVdZrdY6QowRE+quDx+UcjSqWfiOZBLBa7dSUkpafCe8c5yuLS3Z56FMNrpvEEjXkEHIWgi9m4WjtXJ7z9tl46omPu2b4D77/NSdRcU9X1Vwnoq+8VEYDiCyM8jf0Cy9VfJ5iXSzPe49S45Ka4iUjqgtu0DSC4Ykx6rL0lQ+aIA5JGxWyosPp2xB0bQOtgjAcRocSrirujnZHMqiqqnvP3inRTSSnZpSxbXu6hWTGxsRGhrVTTyPJ65VXdC7wQfdaqW0uG4Cqb9QGOh5+X8SlIQ5hAKPE9uYKgps7lS4mk9kulp2tiBd1KmQtY07BAiiIGqO945JMMBPVTYYA0ZRwNydgpTwGx9N0xYBLOcVIsUzWTmN52J2Xb9BWZ9PpiSr5MS1pwCfyBcZ0daprxqGkt8AJdLIAT6DuV6Ku1xpLZTR0FNh/gMEbQOgwsz7QTEFsLNzqfAflV1a61gFR3AR2+AyTYGBsB1KxFbLU3WtwQeXPlb6BX11nlqnOfK4knoFLsFmLQwub9pLv8A6WpGF7admd26VaQwXO6s9HWkUlCZC0Bzuh9lqqVlBbbbU6gvcghtdC3neT1kd2YPUlO2S2/WZPDL2w0sLOeaV2zWNHUlcA+kPxLbqO4CxWWR0VioCWxAbeM8dXn1VG5zquYi9huT0HTxPLzTdDSmZ3Eft9VkOMOv6/W+pJrjUOMdOzyUsAPlijHQD3XNqmXJKeq5y4k5yq6WTJSVfVNtkZoBoFqoY7JEjt02XboyQSgGk9lQuJcU2AAiTsTclLjhJU+hoJJpWRxMc97jhrQMklWeH4fJO8ABDkkAC2vA+yOueuKN/JmOm+1cfTHRXX0kbO+HVMVzaw+HVR7nH4gukcFtJP01ZXVdbHyV1WAS09WN7BWvFLTceqNMS0kYb9ai+0gPv6fNakCJsoi/raxPf1WadWj+WH30Gi8gTx4PRRHtWgvNvno6qSmqInRTMOHNcMEFU80WCsziuHPheQQtPDKHC6hEJBT8jMJp4WYljITQKQiRoik3BERIIIKFlyNGEQSgptC8KACCUAgjAKN08xyeY8hRAcJxjlYRzEIbmqwilICkxz+6q2vTrJPdW9PXlnNLujuraOoI7qZBXyMcHNeWuHQg4IVE2RONlPqr+lxuSPYoDoAV1DSvFnW+ng1lt1HWMjH+XI/xGfoV0K2fSQvPKG3ywWa6+r/D8J36hecGzH1TgqD6pw1dHUG80bSetrHzFigupyRZet7Tx64f1TW/xPSlwon/AIjTTh7fkFqLdxa4Q1AHJcrpRk9RNBnC8SNqiO6djrXt6PI+aG6jw2X/AJN8Het0s6iZ/wAB5ei95U+tuF9U0GHWsMZ9JYyFIbqHQD/ua5tvzK8GtuM3/qO/VPx3KTu8lDGDUR92Z3/r6ILqGP8A4D5+q970940IcE62tx+DlaU2ptBQNDWatt/uefcr5/w3V4x5lLZeZB0eov8AZ6keNZ3eQXMgbGeywfP1Xv06z0FG3mdqmkOPynKgVXEvh7ASP44+XH5IiV4ZZf5wNpSl/wAfnPWV36oI9m6AHWVx8vRTL5OTB8/Ve0ari9oKL+U+vqD6CPCrajjlpiIEU9mqZD/7kgC8gfxyU/5rv1RG8SHrIf1RhgWGN3ufj6WUCZ+4fAL1VWcfI2giksVI09jI8lUdXx41HKS2nbQ0w/oiyR+q83Pur/zn9UgXWQn75TEeG4WzaMHx1+qiRUH+x+n0Xdb3xb1TUR4dfZ2A9o8N/ssRddc3aqJNRdKqX/VKSuf1V0eW7vPRVsle4/iKZdLS02kbAPgFFtK53vG62lTqKZ+SZXH4nKgyXl7ju8/qsjJWH1KZdWH1QXYsRsmG0gHJa512P5kuC9PjeHskLXNOQQdwVjDWH1KMVTj3UWYwQd1L+IF6n4X8QY9W00en7mR/FI24hlz/ADmjsfdWt1t1WyeSB0D8dCCF5TtFzqaOsiqaad8M0Tg5j2HBaQvX3BzXVv4iWZlBWvjh1LSx7g7CqaPxD3S07hCOPCOzzHTv8Pp4KsqcMNy6PfoufV+nKuCqxyFrH7tyE7T2F4x4r/kF16721lTTugkbyvb90kbtKxVRBJDK6GVuHNOCmoMVfM23NVjnuGhUK0WGgr2S2qqaA2pYWNcfwu7FcXuVnqtP6mqLdURFr2PLSCP3Xd6aMh4cNiDsoXFnT0V4t1FqqFv21ORFWho/Ryew/EnQVGR57L9PA8vPbyTFLJuCuY0UbX4Y+MNPqrA20YyGqbTSWeSpZTtkHOemy0cFuhazA3VhPVlh2IUXy2WIkoHflVFq+gLbQ53L+MLqUlrB3AVFrK1gWGYlo2I7L2mrwZGg9V7FP2guQx0xwNlIipHH8JV5BStzhkRcfgrOksdXUuBMZYz4YV4+oY3dPOmtusxyCEb9fRJa18h6FaKr07Uit8KNhcD+I9EmopI6WWOgpSJKmRwaXDtn0XgqWG2U3XglB2Wq4T0BoaaqvDm8srh4MJ7j1K0dRKBkudkk/qipoW261wUgPliYAfc91HpYZqupBwcE7BZWeTjSulO325Kse7O4uKs9P22S4VzXSA+GzzO+C29ltslRVckUeZJDytHoEdltn1G1huPtZMZx1+CquMGtqfh7pU0NG9p1DcIsDB3p4z+L4lZ2oqX1MvDi3Og+5Pcp09MZ367BZL6RHESntNuk0Pp2oBJ//sqmM7ud+QH0Xl25VBe877KTeK+Wonklkkc973FznE5JJ7qknlJJUauaOniEEe3M9T1P7stVTw5QE3K8lRnH1S3nKZcd1mZZCSrFosltxlWVpp4KmobFNVxUrD1kkBwP0VUCnGS8p6qdLMxjwXC4Xj2kjRdg0lw70zcix1Rri3OJ/wAqEYcf/Jdd0rorTenOWW30gmm7VEp53fLsF5NhqCCCDv6raaJ4gXrT1QwMqpKilz56eVxc0j2z0WvpKmOZuSN2Xu/KoqyiqHgkPv3L1G55O+UguKq9M32hv9ohuVE/ySDzNJ3Y7uCpV2uFJbLdNX1kojhhaXOJ/siZCDltqs+WkHLbVVmp9Hae1Kwm6UTTKBtPH5Xj591x7WvDXTFrL3Q60ooCOkNRhzvh5VU6/wCJd6vlRJDS1D6KgyQ2KJ2C4eriuc1VQ6Rxc4kk9SdyoVlSynZkkdc9Onx9FoKGhqGgEvsOm6evVHTUlQY6evgq2/niBx+6qZAEuR5PdNOKw1bOyR5LRZaKNpaLE3SHIkD1RFVLijhAoBEjCGvUaUEkJbUVoUSlNCCU0IJhrdFAlNApQKbCMZQ2vUrJ0OSw9Mgowd0w2RRIUgPSucqPzIw5MNnIUcqkiRKEhUYORhyYbVEKJYpQkShJ7qKHIw9HbWOHNQLFNbKliYjuoIkSg9FFc7qomMKwZUH1Trag+qrWvKW2T1RRXv6oZiCshUH1SvHPqq0SpYl91L+c7qoGJWAqD6pYqT6qsEh9UsSKQrXHmvOEFY/WD6pyKRznKuY4k7KxoBzPaPU4VpQ5p5A1CeA0J+4xTQtZ4jS3mbzDPcKrkkIPVdV432RlpZp/lZy+PbI3nbuuTTjBRsQj0EjdioU5zN1SXSn1TZl9Uh6aJWckkcCnQ0J/xEtsm6i8yDX7oImIK9LFYwzYd1V7py/VtnuUFfb6l9PUwPD45GHBBCyrJN1Jik75VrRV7oygyRXXuvhVry38SrICTHBqGmYPrUAOPGA/G1WV8tLaiMyBuJWfuvFWi9R3HT15prpbKp1PUwODmvaf2PsvaXDfWls4kae+u0hjhvFOwfXaQHc/1tHcFEqYf49p4Pc5/wDj+OnTZUlbRB93NGv1We8IxOLXDBVnZZYJXTW2sANJWxmKQHtnofkVLvNsc0mWNhx39lTiMg+hCOHtmZuqJpMTwRyXFdWWeq0/qSpt8zXNdDKeV3q3sQrCkrKxrWubUyfqumcUrIL/AKYivsLM1tABFU4G7mdnLk8D8Rcn4hstbRVYracFw7Q0Pj+d0++zgCNldw3quYQBNzH0IUqpuMtfSmmqoo3xu6jCqaKncG8x3JU6JhBXj44wbgapctaDoplupaFgDY4GRn4KyNKQzIbt7KtgBBCubTWPppmuwHN7tduCkpy7caoL77rE6suMsErqanBaceZyg6Dt5nucl0qGl0dOMjPd56LV8UBbqx9NNSQCKoe3EjQplqtQoLLTUTW4kcPFl27nonhVtbRiwsXaeqOJAItOaaHiVU2X+vRbfRVmbn65O3yt+6D3KrbBZTUVLWY93H0C6NTQ0VutU1xuEgp7bRR88rztnHYe5WYxOus3hs5/vzQ4o3TPDWqt1XfbdozTM2ormWulALaKnPWWTscegXi7XmpbhqK9VV1uNQ6WpneXOJPQdgPYLT8auINbrTUktU5zoqKHMdJADsxg6fMrl1XMXE5OVBsYooSHe+7fu7h9+9aWmpwwBo2UeokJJUOR2UuZ+c7qM4rO1M2Yq2Y2yD3JolG4pBKrHuRwEeUAUhHlDzKVk8x5CkwSb5yoLSnY3YKdpqgscChvZddo+j3epIr3NZ3vJiqWczAT0cFa/SLvclNTUlkikI8T7SUA9R2C5hwyuLqDWlqnDsDx2tPwOyt+Ply+t8Q61gdlkIDG/otqK5piEx3A+aoXUl68G3K/2WCnlyocjkqR+Uw4rF1lSXuJK0DGWROKTlAlEqiR90YBEUSMokAlSQRhEjC8C5KCW0bpATreqOwKBS2A5QS4xugnGN0QidVCCNJRhVwKYSso0lGEQOUbJQKVzJtHlED15ZL5glZTWUeVIPXlk5lGCmwSjBRBIvLJ3mRhyayjBUg9eWTwcj50yCjBRBIo2T4clByZBTjEVriVEhOA7p5hymWAkqREwlPQsLkJ2iei7LR6Ot8lyv1BRMBLpqhjcD4qipoS5wXb/ouaWkumuWXOSPNLbW+I5xG3P2C12Gxfx4nVL9mi/wAeXzSFQ+wWs+lpYjFY7DWRs8tPH9XcQOmAvMtTGQTle8eMunzqbQNwoo2B1RG3xohjuOy8O3OnfHK9j2lrmkgg9ipYcBWYdb+zCQfjqEvTPtoqKVMPU2dhChvas1WQFrirVhumiUQKDgk5KqX3BRwnWuT0blGaU4xylHJYqLmqxp5cYWu0Fqy66Wv1Nd7TVOhqIXAjB2cO7SO4KxEL1OppcEK/w+syGx1B3CUlYvoBoDV1o4h6bF2toZDXRtArqPO7HeoHoVHvVq8IGogaeX8TfReP+GusrrpC/wAF2tVQWSMID2E+WRvdpC9raH1NZte6dF3tPKJOXlrKU/eid329F5WUpojx4dYj8u493Q/BUlXRiS7mjX919VS6ZdG6qmo6hvNT1MZjlae4K5BrjTU2nNSSUj2/Zc+Y3dnNPQruT7SKOv8AEjceQ9FE4jWOPUWmPrTGZraAZ93M/wDhGoMSFPUhwPZfofHkfskIWuyFh3H6fVcbggywbJ9lPv0VpT0oETcjsnBTAFaF1Qky9VscJz0UmNhaMnspbaffoir2eFRSP74QjJmNlDNdUVooXXfUgdIMwwnnf6YC2MMDpJzIW7uOwRaWtpoNPiolbieudkbbhgWr07aHzysf4Zc5xwxuOvuka+uAJPIaD7qb7veGBTdLWhxLYxhpI5pXno1q4h9JTiZFdZ/+lLFKW2midiV7T/PkHU/ALb/SD4gxaXtEmkbHUD+ITt/x9Qw7xj8gPqvJN0qjI93mz80rQxZR/Mm3/qP/ANvTzWgpKbgty8+fp6qHX1HM47qqmflO1EmSVCkJKrK2qLyVcxR2SJXJrqUp2SUqNhJVNq91kzsE08FNFW9wt0tLT080jcNnZzs+Cq5G4K6ppXxGzl7HIHahNFEEbuiTlIO0RglApTXJrKGVzX2XWVpaKv6rcKefP8uVr/0KmaxuYuuoKuvByJXZBKo2O3RPdlWArnCHhoPBbnz80HuSCURKJVkkl0cBAoijRFLkqSJBBBQXqNGiRhSavClNTrE01Ox7lMxhQcpMQ6IJUI3QVhG3RLOOqq0EEFRp1GEMokFIFclIZRZQypXXlkoFDKJBSDl1kYO6VlIR5Ug5eWSsowUlGiBy8SwlBNtKdajN1USlNT0YTbSFJpwzIyrCmizmyC82CdhjJKsaWmJHRabRreH3Kw6jqL4x+fMKWJhb+pOV3Th8eAPixijcJarblF0cRv8ADothSUccLM7mud/9IuqyeoLeRXH+H/D7UGrK1kFroZDFkeJUPbiOMepK9ecPdKUGitOR2mixJIfNUTY3kf8A8K4t01IKJjLe2nZS48jYAAzHtjZOl2UhiOKyVTeC1uVg5cz4lIOkz6p3m657rzxxu4PVk1bUX7TFOZ4pCXzUrB5mHuWjuF6AL0BKQdjhLYfXzUMmePnuDsQh5spuF8+bnbaillfFPA+KRpw5r2kEfJU08RB6L3dxDbw6fSufrJlpBx995DZfkRuvOOt//wCEsyiyz38yb48NodHn/wDLBWgdwsQZnbG5vwu3z/CdgqydLFcVkbhNOCs7sKH6w76iZjD28UAO/ZVr8LJ1sAieW3VtG7MLpKPKTkIAqsuip6N3upcL+igtKfidhMwyEFCe1XVFLghdG4Va3umjdQQ3S2zO2IEsJPllZ3aQuW08mFc26oLXDda7DatpaY5Bdp0IVdMwjUL6EacvFq1tp2K9WZww4fbQ580T+4IR0rjTVOXNyw+WRp7tPVeUeEOv7ho28RVlK9z4HkCohJ8sjf8AlevrRWWjV9iivdlma5sg87R1a7uCOxVHiuHOw91xrE7Y9O4/YpF0XFOdmjhy+4XNdU2QWu7SRRjMEnniPq0qp8Dfousahs7q/T5Dmf4mk8zPVze4XPDAM9E3Q1vFj1Oo0Koa6Ewydx1HoqtsO/RLhthudfT0Q2a9+Xn0aOqsRAN9ld2OgMNrqa7GJZvsYj6DuUeWq4bbjfkgQDO/uGqjx07bjdeWJuKaHEbAPyjZTOJWrKLh1pMytLHXqrYW0sfeMfmKuC+2aN0rLf7qQ1sbcwxnrI/svIPFHVtfqe/1N0rpSXyOPI3OzG9gECgpRXyZ3/6mf+x6eqvaSAwjiO9923cOvosjqm61FfXz1dTO6WaV5e9zjkklZOqk5id1MuMxLzuqieTdGxKrzFXMEdgmZnZKjuKW92SktHMVnHnMdE80WCSBlSqWIucABkk4AQjgJ3W94U6OrL/fqeZ8D20EDw+WQjAOOw9VZ4fQuc/M7ZAqKhsbC4nZWvFzTv8ADNHaXqAzDjS8km3QndcjnbhewOJGmxqfSk1uia0TRjmp/YjsvKd8tVXbauSkrIHwzRnDmuGFYYjSmeLO0ajdV2EVYkZlJ1BVC8bps5UmWMg7hMOasbNEWlaBpum0ECUSTOiIjBwjJSUF5m0XWQKIlAlEhEqSCNEgo3XIIIILxcj2RpKMKbSvCnGpyNMtTjDumIyoEKZC7CCbjcgn2SWCA5uqgIIIKlTaCCCC5cjKJBBcuRokEF7dcjRpKMFSBXI0aIIKYK8SspTSkBGCjNcokJ0OI7p2N5z1UcHCWxybhlIKgW3U+KY+qmwTdMlVDHbqTHIVoqDEnxOBBS0kYK6fw64j3/SdUw0dY+Wlz9pTSuJY4e3ovW2iNUUWq9Pw3agd5XjEjM7xu7grwLTTkOG67l9GLVLqDVhs00mKa4NwATsHjoVpKpkeJ0zpQP8AI0X8Rzuqeqgy9oL1Ix++5XDeN/F6S3zzWDTMwZKzy1FWNyD+Vv8AyulcU74NNaFuNyDuWbwzHF/qOy8O3KslmnkkkeXPe4ucT3JSeD00DWOqpxcDQDlfr8ECmi4puU9eblUVtQ+oqqiWeVxy58jy4n9VTSzknqillJUZ7krieMSTOOuivIog0I5JCe6Zc5BxSSfRZaaYuOqaa2yPKGUnKGUpmUrJ1rk8xyjNKdaUaN6g4KbC9WVJLgjdU8RU6B/RW9JMQUrI1a611P3cldk4LcQK3SN1Y+N5lopSBUQE7OHqPdcDoZy0jdayw1Lg9uCtlSSR1URhlFwVUTNcw5m6EL6E2i40N6tsF2tcrZqeVuSB1HqCsLqy0fUbq90bcQy+dm37LmPBDWdVp6rbG9zpKGX+bHnp7j3Xoe8RUV+0+2rontlGOdhb+4WKqqWTCKvKdWHY+vgg1DGYhTuy6Pbrb08Vy6OkfNMyJjSXPcAFvKehpaSnE1Y9sNBQx5e52wJG5UfR9rZNczPIMRwjJJ9VzH6Q+u2zxP07aJSKSI/bvaf5jvT4IrI5MQqW08egG56fnok6GnZFDxpOZ0HW32XO+O/ESXVN4dFA4x22mJbTxg7H+orh12rOZzslWl9qnOkdkrJV8pLjutXVPZSwiCEWa1WkDC92d25USrl5nHdV8zt0/M7dRJHbrH1MuYq2jbZJJT1JJCyVplYXsB3AOMqK5yIOSbJsjroxbcLquj9Q8OKMsNy0vVPkH+Y6bxG/HlXddJXywXi3h1hmgMLP8pjeUs+IXjqKQ56rV8PdQ1Fg1FS1sUhaznDZW52c09crT0Nayo7BFiqOvwsPaXNcb+N162DyBnoFzXidqvh8xr6S800d0q27ckLMuafd3ZWXF3U7bPoj6xRy8s1a0NiIO4BG5XlytndI9z3OJc45JJ6pmeZlNFxHb8gq3C8P4/8AkcSAOit9R3DTVS55tVknowehfUc2PksxK4b4RSPPqmXHKxtdW8Y3sAthDCIxYIOKSSgiKp3PumQEaIlEjQyV6iQQQULrkEEEFy5BBBBcuQRj4Ika9C5GltKbCU3qitKiQn2ndBNgoJgP0UC1MoIIJFFQQQQXLkEEEFy5BBBBcuQRokFy5GjCSj6KYK5GEpJQBU2leJeUoJtKBR2OUSE607p1rlHCcaU5FJZDcLqZC/fqtToe5OtuordWsdyuhqGOz81jmOwVOo5yx7XA9CCtXgtYGSgHYpSeLMLL1L9LW+BulrLQxv8A+7+3cAeowvLNVJlxXVuP96/itNpU+JzclqZnfuuQyuyUerlFPSshHK/zKVoIrRhIe5Nucg4pslZOaW5Vo1qBKLKIlESknOU0ZKAKSjQ7r1LacJxpTIKUCiNcokKVG4KXC9VzHYT8b05FLZBe1XNLIMjdaO0VbY3NJKx0UuO6nU9UW98LRUFeIiCkJocy7JprUcVMW5eB812XhvxagskghnJkpH/fYD09wvI1PcHtI8xVzRXh7Mec/qr2WSlxBmSYbqqdRujeJGGxC9i684wWRlhkpdOh0UtQD4jyOXlB9F5v1Pfm1L3u5s591k6y+PfGAZD+qpKy5OfnzKNNHSYYwiHc8ypcCSZ2Z6fu1WHOcQVn6qUElKqakuzuq6eUlUVdXcQlWkMNkUz9+qjSO3RvcmnFZ+WS6ea2yS4ogURKTlKFyMAnWvwpEEpB2O6hApyN+CmaeoLHg3UXMuF0niNfH3LS2m4HPJMdMecZ79Fzmd+SpFZXSzQxRvcS2JvK32Cr5HZTuJ1wmIypelp+E3L4onFNnqjKJZ977p4BBJQQQCVJGiQQUVyCCCC5cgggguXIIIILlyCNEguXI0YRBBTBXJQKCJBTDlGySggggqSCCCC5cgggguXIIIILlyCCCC5cgggguXIwjSUYKmCuSu6MJKARGuUSEsFKBTaMFHa9eEJ5rk/FJgqJlOMcnqepLDcIbm3VzeLpPcGUzZnE+BEImfAKpe5E5+R1TbnZTNXWumNyVCOMNFgjcUnPuiJ2Scqsc+6MAjJRZRZQygly9sjQRIKN17ZKCUNkjKNTBXicaU41xTIKUCitcokKSx6kRye6ghyW16bZLZBcxWcc2E+ypIPVVLZE42X3TsdWWoLorq1lqiR1UWScnuorpTjqmnSbqUtY53Nc2IBSHyn1UeR+e6QXptzs91XyTXRmssjcc90glESkE5SrnooCMkpJKCJBLlOyGUtrsJvKAKiH2XWTrnbJslAlJJXPkuvQEEWUCUSASpIIIIKC5BBBBcuQQQQXLkEEEFy5BBBBcuQQQQXLkEfzRILlyPcFBEgpXXIIIIKK5BBBBcuQQQQXLkEEEFy5BBBBcuQQQQXLkEEEFy5HlGggphchlHlBBEBUUMpQKCCK0leFKJ2SSUEFIuK8ScosoIIZKkgEEEFBcgEaCC8XI0EEFMFcUfdHndBBTBXiMHfqlAoIIgJXhCUHJQcggihxUSEC9JLkEFxcV4AiLkguQQQnFTASSURKCCE4r0IZyk5QQQyV6ggggoXXqB2RFBBeEr1EgggoLkEEEFy5BBBBcuQQQQXLkEEEFy5BBBBcuQQQQXLkEEEFy5BBBBcuX//Z', 'base64');
const GIFT_YOTAPK = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAUDBAQEAwUEBAQFBQUGBwwIBwcHBw8LCwkMEQ8SEhEPERETFhwXExQaFRERGCEYGh0dHx8fExciJCIeJBweHx7/2wBDAQUFBQcGBw4ICA4eFBEUHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh7/wAARCAIIAggDASIAAhEBAxEB/8QAHQAAAAcBAQEAAAAAAAAAAAAAAAMEBQYHCAECCf/EAFUQAAEDAwIEBAMEBwQGBQoFBQECAwQABREGIQcSMUETIlFhCBRxIzKBkRVCUqGxwdEkM2JyFhdDY+HwU3OCkqIJJSc0g5Oys8LSGCZUo/E1RFV0w//EABsBAAIDAQEBAAAAAAAAAAAAAAAFAwQGAQIH/8QANhEAAQQBAwMCBQIGAQUBAQAAAQACAwQRBRIhEzFBIlEGFDJhcYGhI0KRscHRFSQzUuHwQ2L/2gAMAwEAAhEDEQA/AMZCu9qGKBoQhQ712hQhDvQoUKELgrtcrtCEKFCuUIQ6igdq7QxQhcFDNAV070IQoUKAzQhcHSumu9aHLXcLuFzFdFe0JJOMUobiqWR+6pWROeeAvbWE9klCc0YlpRxhNSaz6Suc8BbcYob/AG3Dyp/fUwtWgWEFPzTjslf/AEbCCB+Z3/dT+j8N3LPIbge5TKvpNifs3hVg1CdWQEpJz6U92zS12l4U1BdCP21DlH5mrRRaYdrbPJCaYKR3HMs/8/hTRdNTxo5KAlS1DsVYrURfCFas0PtS4/CanRIqwzO9Ndk0WoPJEyS22CdwjzGrNt/DbT6InO67Mlu8ueRvCc/gMmobpK+Oy7gh5UZhQSoYQpGUn6jvWzF3SNbOGj0tqJGiPiGk87DQR5iO2KuXRX0+OIVY9wefKYxitDEwxR7txxysh6gtNos74Su0IhbbeOk8x98Gmo3m1sDCNvZDYApRrh565OurdeW86pXMVuKyo/iahDzSkuhtQII9e9ObNh1DaI2AH3A8rl+d1eUtY0D9FKHtURmleWMpR7ZVSReqnFq8kdoD3yaRxrYqZzLQAgpwPMf50ilwTGUUOpUHebp7VTnv3x688KlJZtbdxPCdVaml55uVtP0Rn+deFaqnZ8pA+iRTI4n12rwEDGTS9+p2z2eVWNmb/wAk+J1Zdd8rSf8AsipJpi43CW4hTjAWCfu46+1Qy2wlPykJCSEncVd/D+yNxbM5dnGwpxCSGUHufWmmmyz7DLM447Ae5TfSY5pn7nu4CVW9/TEmV8tK07L588pUxMzg/QppBxEh6WsiE/o5+4GQpPMpt0oKU+2RvUit6WYFmcvskIbUObw2sY51Hv8ASqZ13dVS33VKWCpZJO9WWO2l0wcQG/fIJTa85sDDIPCA1ZbEuFDqXk47gAivS7vpqZhLny6v+sZwarp8qUs5ohRIOBWYm+J7BcRI0OH3CyLtVlJw4AhWYqwabnoCmW0IJ7su/wAjTZO0K0STGllPoHU/zFQlqS80cocUn6Gne36muUZQ/tC1JHYnNcZqWlWeLEG37hAt1JOJI8fhHz9EXhhBU2wmQn1aVn91R6Va5cZRTIiOtH/EkirMsesobqkJmBSPVQqw7LEtF8aSmNcoEnn2DEtPISfQFXl/fRY+HtOnbvryf5VtujV7Td0L1mN6OU/qkUSUEdq0rq7hLCS1zybXJtjpGUuNbtq/iPyNVdfuHFziuL+UWiUlPb7qj+BrOWfhywAXxepv2Suxos8XqaNw+yrkg53rmDTpPtUqG4W5EdxpQ/aTikJbKaQS15IjtcMJS6ItOCETQr0ob715NVyFHjCFc7V2hXFxcxXaFcNCEDQFdoChCBrnah3oChCAFdoUKELmK7QoUIQob1wV2hC5vQNAUKEIdKFdoUIQrnWhtXRQhChQoUIXDvXaFChC5XaFChCFChQoQhQrneu0IQoUMV0CuruFwda9AE9q9JRk4FKY0ZbqwlIJJ6ACpoonPOAF7awk8JOhBJwBmlcWE46sJShSlHoAM1LbFoqS+EuzSYzZ35SPMfw7fjUzh2qBaI4dS2mO3/0rn3lf8+1bHS/hGecCSf0N9ynNXR5JfU/gKE2bRkt/lXLxGbPZW6iPpU4s2mbfb2w4iO2D/wBNI/kP6U0XHWUKAsiEkPOA7KUM4qMXLUt1uRW4p5YSdjg1oWv0fSuIhvd/VMmPoUuB6nK0xe9NWn7SYsTnk7hsqKUD8Buf3U36j4qiU22iDb244bHLhPkQR9B/MmqkC1qPMpRJ9zXXHwWeUj6Uvsa/JK7cBj2Xh+vTd4wG/wB09X3UtxuSylT3KjP3UbCmVSiT5s596TIWUqyelGBfMoAn8aRyXZLDsvdlKJbD53bnnJVlcMYgfkR2yMlx1KfzNas4pPGFwzDaFBKCyAd8e1Zs4JRvmb5bW8f7YK/IVfvG+U2dCGOFgFCQMA981sZ2bpKkftytRCMMhA/KzJfnV8weaAXyK5lJPTaoxOlSbhLdfRHAA8y0tp2SP6U6SHR8+tC1HwzsRTCmVJtlxWphwpJylWOik9wfaua5a3SZzgZwUqvzF7yScDPKdrXdECK4xJSrYgpKexFcnyhLUl4gJRnkzmkFylw5HhOR4xYVy/aAHYn1FEDPhnJ6DI96oHUJC3p5yAoTYdt2Zyl77CULCCvmGM5FJUgrdKQfyrjb63WghSvubJ/GnzSluTJdSpQ2B3qWtD85K1jF7hjNiQMZ5U34X6ZXeZ8SGhB5lK8xx0T3NXzcbBFYmNW1DRajNNgqX02A3ND4c9MMR2VzJLZDslOG8jBCRU6+IdUWy8NX5rSOSQrlZQsbHBrzqOq5vx04+3b9fdPpbra07KjR+fys28W9QwMJt1rwmFGTyN/4iO9UXcZCpD6vNnenbVl3U+6WknIBwSKYShaUKIGf1qm1W0GgVoTkN7/lKtVu9eTYzs1J30n7xwdqIISoZ6EUeFrd+zTvn2olaVIUcb8vWslNgnI7JG7nkIvAzXrkGdq4lQ32G9e0+Y+lV2gOXle2yU4wafbTPkxEhcd1QI6jtTG0BzAHNKGlKSSnPXamtKZ0LsgqxBIYzlpU2f1zdXICY7Up9sEAEJdVg49qdbDrSU8z4M9pEkIGxOyj+NV0zhJ5sZ3peyB4anUEpVjIx2rRVdRlLsu/om0Wo2C7cTlT5Nwst352ykc3RTL4BH4H/wDimu6aAgT0ly3KMVw/qKPMg/zFMNheS3cFrOCog7K71LbBeXocxK1IS6zndCtwfy6U1bDX1GD+M0Eq/CIbjf4zeVWt/wBJ3W0qJlRFeH2cR5kn8RUfdYUjrWq+TT16YBhzkw31jCo0w5Qo+gX0/wC9+dQ7WvC5rPMYy7dKUMhPL9mv3GNiD6isff8AhlhJ6Jw7/wATwf090vufD+3mE/p/93WfyMV5IqSal01cbQ8UyWFBIOyxuk/jUfWhQODWOtU5aziyRuMLMywuidtcEVQr0QK8mqeFDhCuCumh3ri4ue9doUKELnSh3rtChCFChQoQhQoUKEIUKFChCFCuGhQhDFAV2hQhChQrnehC73oUKFCEKFChQhChQodqEIYr0UqCQojY9K4Aa9toKq9NbkroGV5CSaNbaUogAZpbBt70h5LTLanFq2CQN6sDTukGIgEi68q1gZDQPlT/AJjT7TNCs3nYaMDyfATCrRknPA4UW07pafdMOJR4TA+86vYfh61YllsFutURTyOTLacuSHcZH0H9Kab/AKuhQEGNACHnEjlyPuI+nrUMe1DPkuHxZCilR9dh9BWuhl0rRSGN9cnv4CbxyU6RwPU5S2960YjczVsSXVg7urG34CopMvNwuaiuXIW57FW1NEnIcUc5Br3DcAc5CcBQwTSO5rdm3LiR2B7Dsl8+ozWHYcePZcfbW2spWDSqC6EjkV907GvM4ApQefOBg+1JCcHIO3rS/PQkyFVzscnC4pabUUsr5hjr60gK9sd6MUtPy5yQpR2+lJR1zXixNudkLj35OUd4mdtj9aOjYUQnHmzSYDJ2GaVW5SRITzDNFYl0gBXGclX3wAQG75EcIH2aFK9e1TzjjKLNjS0CohZCt1VCeA4T82t3oUMHH40+cdJS1WlhAzgAjce1fTHNHzcZHho/sts3hjCPAWeLhIWJ6l8xxmuOyGpPIp1ASondwDrSG4eIHSr1NeYqlBogqyBvisZPbcZ3N9+VlHSkuISlxGQlSCSD19q6l8tgj72ARXlmeluK6x4TZK8edQ3Tj0ohIKjnJNeDMM+jv5XM/wDinG2PNlBbDAW6VApXnp+HerY4P6bcuV7jMqSPOoLdB7JFVzpK3l6QhawMA53Fbp4QWXTSeFcRxuHGYuTrBS66QA6pWT36ntTxtp+mUhO8ZLuB9vunFJ/ykXzD258D/aUWB+PBucZTKAmMygt+gSO5qrvib4oWe42qbZYkn5kABtAT91JByVZ7+lS3i/NY0popyOzLQbhLHLgHcJxuRWLtYXBb8hQCjgGqdStCIzqMnjhv3+6llMbGfNEZceB/tMU2R4jylDuc17/SBMcMtoCSrZSu59vpTa4vJz61xCt877Vn33XueTnus2ZnZS4OmHIUFjJxg57UUmSlKySMgnOD3pM8pJVkHNDmU9yNpSCoDAwNzUJsuA2tXkyHsjgQVcwG1OFti+O7gD8qQcoQ2MuJz6U5WeQlp/Jxg++Kv0S0yjqdlPBt3jcnq5WRuPE8bO6h5cUwlIQtQUo5A2FPV1vjTzRaQhKdt8VHnny44V53Jwaa6nJWa8dFW7botw6aPS5y7rOw6EUdHmKJU2k+VXrSZSPERhJ7bYotkchyQaotmkY4Y7KuHuaU7wlpEoEnA71KYpKm0rA5EY9etQ63Op+Y5uXmA6j1qQR5xca5EN5Sj9nv71qNIssDckprRlDQcp2TP+0HKThJ6elWLorW0mWwxY5ZRKiIISlt4Z5BnfB7Cq80xal3OWsuBSGmwCv1OT0qaKszdqiqfEBhXO3hCeY8+43Ip6/bYb/EH49/0WjpNmkbvP0//dk+6mhaYuL7keBMb5gCFMSCMK9eRXQ/Q1UWq9BtLUp+2YRnognKT9D2oy6KUD47CneVH3kL6g0mi6hl20FPMXWFHJbV0H09KXXK1VzelZG4e/kfqlt59eX0yN/VV5dLZKgyFMyGVtrT2UKQlJHWrqU5ZtRwA2ttKzj7p2cb+hqBao0lKt2ZDH28bP30jdP1HasNq3wxJXb1653s/t+Vm7elujb1IzlqiFCjHGyk4NeCKyTmlpwUowV5rlejXK84XCEDXBXaFcXEKFCufjQhdrldoUIQoUKFCEDQrhoUIXaFChQhcrtCuZoQu0KFChCFCgK7ihC4K9pGev4UEij2GiojapY2FxwFI1mV4aaKjgVINO6fl3N/lZbAQn+8cV91I96eNH6Qfuh+bfPgQmz53SPvf4U+pqZ3C5W6zQkw4raWwkEoaHVR/aUa2ujfDoeOvZO1g/f8J7S0sFvVnOG/3SeLHs2mYPiqUAoDCnVDzrPokdqg+qdVSbmpTLALEXOyAd1e5NI9QzpU6Qp2Q4VKHQDoB7CmRRyMmu6zrTgPlqo2Rj9/yo7t8u/hR+lvsgpaldTXnfrmuZrmayRdnlKUoSQ43yk+YdK8JBCgDtiikqIVSlWFIBA3HWpWP38+QvXdKGiHY6gT5h++kxPmKegoyP8AeGB9RRr0cpcCsbHerm10rQR4UmC4JKkE5BrhThWBTkuMktpCB5j6UUtgtqysb+lD6jwOUGIheIyEjBJIoxhGJI3B3otZ8wwdqMjjE5Kc5wRnfNTQ43taPde24yAtC8E2wzaJ8pXRDQFLuNYeXZLfKLSkxpTZW2s9FDFN+gVpjcO5zjSwHnSE8v4UVxT1JKu+lrXBdKW2YUZKEpSMAnGCa+j4f1g8DgDn8YWxyQwY9v8ACoa8f3+Adu1JArCPvGjrgrnfON8UkUc7Yr5vcfmdxHusdK71EpdAdZcQYz3IjnUCHiMlFdtqVKlhpKuYZx7UjQ2SQEnc1ItK2p1+YjCFK8wGBVvTYJLMzGgKSsx0rwArW4SaYVc7g0hbf2LeFuKA2x6VpaNdrLZbOqRKSlLkMHkHL0x0xVc8OIzenrTHiOoSHZGCs43+lN3HS8NwrI3EQ4UrdPModNq1t2IXZ2wHhjf8d1q5drg2I/SFXnFnXMi/XSRLfc2OUtpJ+6KpedIVKf5U5Kie1Kr5PW++oFWR2pnjyFMSUObZSrNItb1Rj3NrR8Mbws/qN7rvDezQrWsfATWl30t+nYyI6SpPO3FWrDq04zkCqrmx3YklyO8gocbUUqSRggitP6e+JGzMabi/pG3Sl3OO0G+RsgNrKRgEHqBt0rN+pZ671eJlzU0loyHlOlCeg5jnApLZjj2ZZ3/OVUsMiA9CaFb17SDyhSTgjrRaiQcYo+M2tQzjyk0tjBc/CpgZK9oaKhlXSvahyJ7/AIUtSzhPnIb+pouahlplHIvxCeox0psa2xhKsmPAykLJUtzAyaV+EoHGDuNq5bVxku5c5k5B3HrT1AuSbdc4U1bMeW3HWlaW3E5QvBzg+tdrQtMeXO5XY2AjkpOkOxY4S6x4YWBsU/eApPITllK0kYVkgDtUi4gasGrboJzlvYgJxylMYbfXeos2hKXikOcyM99iRVyWQZDG8hTSEA7W9kZE8VB5slJ9aklmiu/Kl0LGVdd+1R4kk7bDNPlqlNCNyuLIKR69aZaSWMkw4q1T2h3qViaJuLUSzzn5LniOIACEmlln1qw+6582wyEs5Lec4+lVzGuSoqnG1gqZcGDv+RpYiOC2lyMtKkKGVLzsPrWrimZIMDx3Wii1AhrWs8d17+fW7cFqKAQ4o5BGRg1Griv7RaBuMmn+aqPDYKkPpckK2SlG+B61H3VKU2taknr1x3pZqcm4BhPKUXHkjBPK92kOtyFOZUkMjJIVvUxtF2ZeTySXEhShjmI2PsRUDbDi1ZbKiDtmpBb4yQxhZ+0PT2qLSrMjAWt7ffsvNGR7eG9kbqnRiJQXKtaEpdxlTHZXun+lVxMiOxnVNuoKFA4II3FXFbZ5aSllQUsDt3HuP6UXqGwwtQRS+haG5WPK6Oi/ZXv71X1n4aittM1UYd5H+l6vaWycb4eHeypgivJp1vFrk26UuNIaLbiTuDTbjsRXzSaB8Li14wVl3scw4cOV4Ncr0etcqDCjQoUKFcXEKFChQhc712hQoQhQoUKELgrtChQhcrvahQoQhQAoYruKELg617Ca4E+9HsNlahtUrGFxwFI1uSusMlahgd6sHQ2jDPbFyuGWYKPuj9Z4+ifb1Ne+HGkW7gRcroC3bWTv2LpH6o/makGtNR8jRjW9KWQ2ORCW/utp7Ae9bvRNFZGz5qz9I/daShp7Io/mLHbwPf8A9JFq7VDNpZECGEBSE4Q0n7rQ9x61XTlwkSJSnXXFLWvcknrSa4KcceU44oqUTkkmk7LnKsHPSlup61NanwfS0dgOyXW78s8mTwPATgtfiZKsZ70hfQUqJA8tK0BCySrm9RivbqUuNlKEAZ3+lVJYjM3JVVw3cpsINcx7UYpBSTtXnG9KjGocLyBmjmFBB3rwtG2RXnBob6CgZBTlEbBdSodM71NWNNuyrKmYlOWgrGR2OM71BIL/ACLCTvU905q35W0yrYRlMhA5fZQO38xWx0KartIm8pvp74MnqpnuTbUUBptPmA8yqYZCyVHJpfc5aJLil5INNLx3qtqs7XvPT7eFDZkaXYb2XErKVbAEe4pZaORU5OcCm5aiBt+dGQHSl9J96UV5xHM0n3VRj8OGVd2m7oxChMx1rHhhClqB9cYFRDWN1DoW22s8icgDNNCrg4EpAUSOXA3ptvL5KScklVbKzrLOm4MPOE7nvgxkNTSXT4pUDg1xfmVnuacNO2OVen3S2ptiNHRzyJLyuVtlOcAqPqTsANz2pe/bLCzKDAvLzqM4L6Ip5PrgnJFYtjHy5KSNY54ymu3x1OvpAyavfg3pxpITdZbeW2j5E/tK9aiGj+H9xncs+zrYvcFBy58mrLzaR3W0cLH1watey3KM22iKgeEltPKEKGCMeoNarTCytEcH1H9k5pNETSfKlb6x821NeIDUdRWvsAMVnvixqhd2vMl5ThKSohAJzgVYXFHVTUKzm3MOYdeGVkHcCs93eSqVIO5O9WLVv5WvuH1HgKW1ZMceB3KIWC64HVg8hOM4oiY0Eq8pB75p1t74agPxnWkOBweQnqhXqKRKa3wds+1ZeWvub9ykbmZGUgbQFLAUrl3xn0pUGHQVhol1KBkkdMV4cZUFYAo1hlwdFED+NUo4C04wvDWHPZEhouK3FKUANhIG5FGKSGhjO9FAla+VA3O1WmxiI/dSbQ1KJr6HVpUhvk8oyO2aSOOKVgK3A9qDvO0rlUCD6VwpOAcYrkkjpChxJXhQTjbIPpRkZC3XAgE15DSlKwBThGgLUOfGMV5iic5/AXljSSvTafCVygc4xgjFGKjoUoKSjl23Ga9J8uEjGO9KW3UJaJGAvPcdRTMRlWg3KSOoPRO2eleGVFKgnG+dqNfeQlIOSAe3WvFudbMgrcAA7fWutd6wMroPKUSlOhCUq3Bor5txCOQKI9s0rlPNtsLbOFc36x7fSmZxYK+YGp55zG7Icvcj9pyCj/HeCuYKUFDuK9MTn0ZSFbKGCDvtXpqQjw91eYbDbrXHEJUQtISgemag3knc1yj5PYo+3laHAQrODnHpUthMpcWHO5GcnYCogw4ebY53qXwZOGmgrCULThWN8/8AGtLoxZyCmun7exRk0oZSHE7DtgZ5qRwrlKjSSVDKCfMnsRTw9bXDp/8ASmEfKLeLABUOYKCc5x6UzsN8+G0n/tU5eHF4dGVflDt4LU+XO3W/UdvCV+VwD7N3HmQfQ+oqrNQWSVapq48lopUDseyh6j2qxbbIcgSAnqgnBz3FSK8WiJfLQluSk8ih9g+Bu2r0PtS3WdEj1KLqNGJB+68WtMbdjL2DDx+6z+tODXjFP+pLLKtU1yLJb5SnoodFDsQfSmNSSK+VWqr67yxwwQsbLE6N21w5RZoV01yqpChIQ70KA6VyvK4u1w0N6H1oQgKFdoUIQFcFdoUIQoUKAoQukbV1IJoCjEJzXtrclew1daQVHAqbcPdLm8zPFk5agMbvOev+Ee5pDoXTMzUd7Zt8RG6t3F42bSOqjV+SNNFrTMiPp2EswrWgBx1IyXXT/E9z6D8K2OgaUyR4lm4atDpGnCT+NL9I/f7KA651FHgRBbreAyhtAShCOiE/1quo1y8Rw+KSQTThqGzXBchbjvMolRKs+tMCoUhtWCkjFM9Xs3BOAGEMHYLxfsWHy5cMAdl7nthThPY03OoKVYFPURpb58JwHYdaKnwHGRnl6b0htUnyt6zRwl74nOG4BP2htB6u1ZCek6d0/OurbCgh0xUhRQSMjIzkfXpUmb4M8TVPJQnQ16BVtuykAfXemzgpqu+6W1S1crHIS2+0k+Mw5ktyWgMqbWO4OPqDuK3Rw9v+nNbWKNqSyPrSjIEuEogrjOYyUHHb0PcfjS6eeWEen6VA9zmAEdli24cEOJzC1BWhbqpKeqkISR/GkL/BviK0Mr0TeAM4B5EYz6ferdeoNQf2hTDTbZw0pxS15CE46JyO+D0qNJfuc0sxXghkKdGfCRk7ZPMCcjA9dqoGy4qDqErG0fg/xEdWttOhbys46BtOR/4qM/1McRvKBoS9Eq6fZJ3/APFW4bXO+ViRw826t3IC3EgHcHuffOdqVLnMOOKRynkSrzLPQ7Y2/wCe1eOu4rm8rB6uDPEYHH+hF6z6BtP/AN1emuC/E4r8mhr9tvkMjb99bxhm1I5yyfEAWQebJJV7f8Kco7j68BtLI3IUckkH29R1rosPHZdDyF8/f9S/E1SsjQt+Of8Acj+tev8AUxxLxy/6B37P/Uj/AO6voK0nCkqcABCscgPf1pTHQVgEISnGQMjJo+ZkXeo5fPL/AFLcSclP+gF/z/8A6+f50ZF4KcTPGAVoC/o36mN/xr6KNFKWgdic74r38xny8xGR3rnzDxyubyvn63wT4mcvMrRV2SMd2hn+NJJ3BjiX4iUDRF6WAeqGQf519BZpecbCGiASrqT2/rRKXPCUfJn6nr617Nt5Xeo7CxBfuDmv4fD+wwLfo69LflOvTLi2iP5kuBXI2lYz2QCQP8RqH6t4e6r03FjPX3Tc+1sKIbS8+yUhxeM45s4z/Svoo5ICggqcKOUU2aijWjU9pladu8RMyHIbwttQ3PopJ7KHUEd69RXHsPPZdZM4L57WibIsDzT8KS5GkjcONLKVD8RU3jcRFSWw9qmG1dAkYTJSfClD/tjZf0UDRvFrhJetF3hbLilS7a6oqgzAnAWj9lXosDGR36iqfvshbWWMkJTtjNaGC4wjcUwjsDGU5a1mi5zXJECcqShZylDieRwD0I6H8DUXZ5kvAOJwrO4IpIFr5yeal8aetSkpkoS+gdObqPx61Vfd+YlDjwonS9R+XI9ZStaeUBNK2oq3UZG4FL7fa7ZdUJES6NxpA/2EvyA/5V9D9DinG52i4WRXyk+MtlRAIJHlUD0IPQ1oKUDZCS7sr0MW7k9lHJrCGMHIJ70lWtKQFZyPSlMtDkl4oSMAUkmMqCkoKOUiqVrLSSxvCglyCSAvI5pLnK2N+1LWLJNOFeA/k7ghs/0o+ywM5V1KgRX1B0VEaZ0ZY2nWWedFvYBJQDv4aaz9qw5jue6oyvIK+aUPRV1lR0SEWye6lWwKWFHf8qkFr4U6wms88fSt0WjHUskfxr6POPttkIShCQPRIri5mDjlGPWoBeI8Lz1ivnBJ4ZatgqT81py5MIBwVqZOK9zdNPRWSlTRB/WwDnavo58wV5HIlXty0QpttRyY7GT/ALsf0qRupyN7BdbZIXzGftjjLw5WHsZ3Phk4/dSd2C64spS0+e4PhHf91fT8tt45flmfqED+leQxHCiPl2f/AHaf6V5OoyFcM7l8vX7a6rZTD/MD08I/0otNjkKcwhp8ev2av6V9RlsR0ZV8u0c/7tP9KKUlsLyI7Ayf+jH9KiNx55XnqnuvmKbJIWnBbdOOuEGiZVmWygkIXt+0kgV9SYjcNS8KixlZ2B8FP9Kqn4wY8NngjOcTGYbUJ0UcyWwDu502FSsuuLhkL0JiSvnhJbW24QdiO1GsOEpCc9+9ON4YUuRzJaGKQMtBLmSe+1Mo2ODsjsrLQc5T1+j3I7vI/kOjBKPqMjce1P8ADU0lkNqKQPQDJFR6Mt5SgonJ64NSG1thaStRyMgnbcGtrpTRnDQnlMc+lcluykNNsocUuPz8wSTsD6kU4wYhMZSwMqO5HYU42i1fpO6Rbe0jeQ4ltJA7k1rm0cJtG2jSny8uK0V+GC6+595Rx69qZ3dSg0pzTKC4u7AJi98VVwdKSc9ljZthRUtbyAlAO59PpUr0Ve4luefZmxxLhKRyuIUcAD1HoabOJ0ePYtWz4ER3xWELPhkHqk9Kh4uC1KHMocp6p6Zq7LcgczB7O/qrHzTIHYCmWqIFr1FHWw2AgAkxnlHJT7H29qpu+2qRAmOxpLZQ4g4Iqx7PdWvmA14RaZWcEk539adNV6eF4t6U8oVLbTlhwdHE/sn+X5Um1rSIdRh6sX1D91Tv0mXo+rH9QVGKGMg14xTnc4a2XVJWkpWk4IIpuI36V8rngdE4tcsXJGWHBXg0K6a5VYqMoUDQoVxcXOtCu0KELgNDvXaAoQhQHWhXoV6C6F6SKX2uI7KlNx2kFbjiglKQNyTSVlBKhjvVtcMrCi2whqGYgF5YKYiFdvVf9Kd6Npj704YB+Uz0+m61KG+PP2Cm2g7dF0vbEWoPMsTJeDMlL6Np9B9N9u5q1oGv9Iot8bS9lc+XjNbqddTu8s9VE+prLmstQSHpKvCdV4aSeU/tK7mo/A1DKYcHMvI+tba1Np0cjYHkgN9u2fdaGfUKzHNiAO1vZa0v+lrJePtZENPMof3jJ3PvUGvvCRt0ePBdSUqyQlYwaaeGnEsQX2BcFqdZUOXBPb+dXXA1Rp67shUWeylZH3VHp+Bq4+SaEDZ62e/cK5uD25b6gqAd4dXGM+rEQr5evLuKT3TRshu3rfkRXW0DbmWnA3rQk1pkOGUmRlDe4Q2ev5daaLkVvgtqKX0LwA2odN+4q3Fea4bTGMeVMyOEtxsWV0W56FfWvDUGlhXkJ6E9gfY9PxqS8OdfXnh5rIXGE6vlSQmRGJPJIaO5Qr+R6gjNPmurC+xPdy0UpCsghOwGar+8OkS1qlN/MZOOdX3vzrN6zpDWNL4+xOVntQ08RZLey3jpPVVh11ppF9ssgLjrIStt45XHcx5m3E9iPUdRuPZ8t0dz5k+G5lTrZQClOOX8cbVhzhNra46Hv6bnaHS/EdwidCcOA+3np7KG5CuxrbumL5Av2lmL9ZZIkRZKRynops58yVgdFDofz6GsDPXdCeeyzr4yxAQGmpIUywW0B4qdbzkE+uD67f8AJqgeL3EnifozVk63SF21mK4PFgqZhJKHGs7EE5Oc9R2NX6qMFXISmlylq5R4iQfKkZG5Hamvizw5t2vtNO2y4TEtONJU5DkcmVMO42Ix1SdgU9x71XUaygePnEphvmF3gEA8wCYDWx/KjmPiS4lNpQg3eAlKiTtbmu34VW+tNK3fS96lWO7tLjzI6+VaT0Kf1VJPdJG4NQ6SHEL5VAjGcGhC0TE+JLiS880lN3tm6twbc2M+m9Hj4j+JvzQaTdrZk5AxAbwCO2azczIeKwAfOdgaUMuutSOVSFhacDqQQaELRi/iH4poQp39N20J5uUn9HNjB9Pzof8A4jOJ7i0pF6to2yFiA3j6dKoL9IynUOR1yeQuAIUlZOFnPcnpjOcmk0F175lHKvCQcHuB+NCFo+P8QPFZURLhmW9Kknzqct6ADkbEnpvg4qU8PePep52p7bH1E3An2+cpEYiGylDrbq1ABW3oTuPQ+tZ+eu63rRPamvIeccbRyPKRzrwFD7qugAHWnf4cIcm88Z9LwEApZZlJmSF58qWmgVlR9sp60LuFv+awCUNLTsCUqH7qQoYXFnFbbqUtAAIxt+Yqq9BcXzqPizf7c7IULS+C1a0cm5W1nJHqVjOPUgCrUbeizrczcYb6ZLDyQtt1BBSsH/n8KFxG6itdq1JYZFovDPiRpCOU7+ZKt8LQeygdwawJxv4c3rQ+pHYFwT48ZaiuHLSPJJbz1Hood09jW8+ZQeRyqzjfbpn6Uh1vo6za60w9Y7y0S0952nUDK47nZxGehHfsRkGpGSFh4XQ7C+ZLzJQo7GvAyNsVcHE/hTetF3l233aLzNZJYmtJPhvo7KHp7jsarWbbzGcUkjONsmmkUXVAc1W2N3DISWO4rACetS3RutbnYFKYWlidCcSUriTEBxog9cA9D7jFRNhxUZ9LyDhSTkUtuDqLg+qQ0yhg4B8NJ26bkUwryFg4PKtRuLRkHlSlmbZn5K5bFuLYKuYModOE+wzvim+8rhP5kR2uXJ3SScpphjOFBwRv29qerLBud7mt2622+TcZLgOGozZWs474FXpNQBjw5TPsgtwUZYJAU8kkDCTnB719NrE+P9GrWoYGYTJ/NAr5oWZpMV11l9HI62ooW24OVaSDuCD3r6NWSVyaQtCm21KT+j2CMD/dispcduflKZjk5Tglpx2Ws5AHY+tVzqrjDZdPOzW1xUPGG64wrmf5eZxPYbf/AMVP47yw4FJPNzKxjPSsO8U7w5I4lalgFhEgC7SEIStOceYjp3qooVeDXxR29t9UeVo59DgJGUTUkA9s+X+FHH4lkvgLb0dhlJw445OwM+g8nWqj0Jw6s8iQXNQXJoGPHTN+Ra3ccydkFQ+7k9e+KkPF+z6VivR5FtlJfQlpKVRGPIyFcu/Lnc4OCSd96EKa3L4o7aiM2qBpQuvE4cQ5L5QnbseXemQ/FPLcUEp0K2VZxtcCRj/u1QU2zuLWpTDjKSBhY8TKh6k9t/5UT+inwWyklP6uR3PqKELS+lPiYTedSwrO/o9TYkvBtS2phWpIPVWOXfHpV7W+4s3ZyU0zHeZLB2LgxzD1A9Kwhwmksaf4jw7jcUuzFYWGWUoKlOOKThGO2f8AjitecNNbMahvU2AxGWlyLDC3FqG4VzAFA9hnr3oQp5DSrzFa8KSR0NV58XHhK4F3DxhlCpUbJ/8AadambMrMslJO5wrHrUR+JOMu4cFLjHDiEKMhjkK9gTz9Pavcf1hdHdYX8CM4koU+EDkyhwJ5hn0IpqkWx9l0KcSMK3ChulQ9QaeLax4U4tuJBwcKT2+lPF3iLtagI6gWXU8/IoZT++voGm1W2IQXBaGpAJWZPhRaMgABWeh3NPdldabkJz5QT5t6QxG2bg+qM0PAmqP2YB8jh9PY02JkSGXltOAhQJBz1BphDOK7g4KxFJ0XAq4bMYcm0C6Q78za7nbXC4plxBJWkHIKCPfbFLNW8dLxeLIbc+4ttXLyrW2cFf8ASqVauq0KUMkHGCKRuyS4opOMHeu2dRifh5Ac4dsjt+FNLqLXYcO/38J5ul2euEpyTIWpS3PfO3pSJBPMD1B3pAHSFYynbuKVsrJQeQgDp9aottGU5ceVTExe7JKdGHANhgj7wwcmp5oq5tSGTa7g4EZ3YWT9xXpVeQ2fFWkJynJ6nt61JLelhl5JZbUSUglajvzDr+FPKM7sptQsOjfnwvfE7S/ic9yYQA+kf2hKR94dlj+dVLPYU2rONq09Ym0X+1ut4SuVGTzAH9dHQg/896priFpz9GzlLZQfl3SSn/Ce6T9KUfEOksmBljHPn/f6qLXtMbgzRfr/ALVcqFecGlEhpSFkEUSa+cyMLTgrHEY7rz3oUKFRKNChQNChC5iu1zeu0IXcV7QN+leQKVRWVLUkAEknAFTxM3OwFIxuTgKTcPdPG+3lDTnljMjxJC/2UDt9T0qfa5vCWIwjx8Np5eRCR0bbGwH40qskBnS2kUtO4TKkJD0k9/8ACj/nvVf6rnrkOlBVleeZePX0/AV9NqQt0nT9x+ty1mwUKm3+Z3J/0mOe8p94qzt2HtSF1OFZHSliAFpCAk85O2/7qIktqbWptaSlQOCD2rG2cyEuPdZ6T1HJXfnFtKR4K1AJH5Gnyy6olRlglxWfrUYWMV2PgOAq6d6Kmq2asmY3fp4XYbUsTstOFcdp4hzQz4fzTmPdWaMl64mpAdEtasKyMGqeL623SEK2B9aVCYtbXLzVqoPikuaWuYMpyzXZSzaVdlg1vInrAupZlxOiw+jJA9iN6Lvli0zqEOLsMjwZAyfl3P1voaq+2z/BilPPhR7UW1eXmneZtxSFg5BScEVdk1Ou+Nu4dxypnX2PYN45KMmRZdumqCUKSEqwtBHoe9XD8P2v7lpe+J+QUuVbZSgLhbircj/pEeix+/oaq2NO+fy5cFqWVDHOTv8Aj60ps7cq2XRmfCdIU2sFK0Glr9Mis/SMg/sqRrNl+nsV9FIb0O4W9FwtkhC40lA5XE9T7H0I329a8x0PKb5XGgCCRnPUVBuAmoI+odPKfhthmY0cXCF0CzjZxA7K/jVmFgBPiMnLStwf61hL9N1Sd0Th2SWzAYZC1VPxy4Yw+INhC4nhsX+GgmG8oYDic5LKz+yT0P6p9iaw1qa0PQLjIiS4LsWUw4Wn2HE4KFg7g19NUsDnPKnqd96pf4nOEatVWxeqtPxQb5Gb/tLLaf8A15lI/e4kdPUbdcVTVdYJdjqbdyUkJ6nA2r3LcQ74K2mlB0f3i+bPMrsQO22PxqVz7ayLfOSsrLyUBTSe4IO+R+78aiCOdhRHMQFbZoQne125meypT1xRHfAUoNLQpXPgdiO5O2P5UlYQpKFFSUJIVnmP7xRbMhxMbZrBCjh/mIOMbp9KVQJDyfFj/LNvodTyrStvJG2eZPoodQaEIy6XIPS3ERkpZjgjlQNwk98bnGcdMmrM0C+NFcG73qxTym7xqhxVntQSfMiKghUp0exPKjP1qMaI4bXDV0ZLlsvFqQ6JzcZyE49yyG219X+UjBQkZJIO2DS7itqK33fUDEKxFQ0/ZWE220IHdlGcuH/E4rmWfqPShCQ2K7zYklC2XzHeCkusuIOChaDlKh7ggEVobQ3FUaeVFv01JXpm7vFFzjoGf0fN6uKbHZKv7wJ7hRxumstOqcCvtElIA2SP41NeEqnb1e39IuJU7br0lDMtwqATEWDhmRlWwUhRx/iClJ70IW81vR7hb2JFrkJfjyUpcZeZPMlxB6FJHtTo3KAaCOflCRudgRWWNAcQV8GdVv8ADXUjT7tphPFqRKWFc6HF4PjIT2aOfujtv1rSkQxJQbmQ3ESGXGg4282oKQ4k7gg9waEJHxD0dH4g6Wcsct12M4PPHlo6suAbHHcHoR3FYI4kaTvmlNRzLDfIymJsc/VDiey0Hukjofzr6NW2WOdxAKUqSnG52z1qH8a+H1l4maeEJ1SIt4jpUYE5KcltX7C+5QT1HbqKmhmMR4Xtjy08L5wuIIVhQNcyRuk9KkutNNXTT16mWi7w1xJ8NwofaX2PqD3B6gjrUaBKFY23psyQOG4K614cOEuShpcASHFkPFwICQOoxuqtTfAHbmkv6qvK2R8w0liM09joFcylAH3wnP0rKzDjSoakLz4iVAox0weuf3Vrv4N7jH0/w7hfpAoaTf7++00tZ5dm2kJBHrlZ5fqarXn9gFBYd4Uf+MfRDdr1XF1tbowbiXjLc0ITsmUkZ5vbnSPzBrS2kXW39BWB5lwKQ5a2CCD/AIB/SoZrJMLiroLVmm4acy4Mp1htKzu3KZJLah6BWMfiad+Ei3v9VumAsFDiba0lSF/eSpIwQfoQaWZVZS22qy4ysZGSCU+9YZ4gTRF4waikSokeayi6ySWncgnznopJChW4NNkGMkgFIDisc3rzGsM8TY7SuIuspcqRyITdJSUjcnPOcY/GhCWaDmWi4MS0OS/0Spk/MSVOp52+TOwSR5yd+hHTvS672ibdJTMuAU3SGy3gCGoqTyAdcA5z0zt3qpoHzRuKvDUvl5TnkH3qmOnL4u3TYDwiKaQ2tba1IPI5yrG+DnZWPu/WhCldlTY2nUOrghxxtsKWiUSTzYIxy43wcGnLRV1hMXydEkRG2FPKQiG8loKab38wUk5wFZAzTbfJ97gLjvraNys7wIhvT0gqKM8wHiJwUqHfB7V7sgb1fcV2/TcGSzcS0C87IWXI6Ep6qW6MeGkepFC6ny7Wy0N6mhPx2yJDLgCWYiftVPJJ3QQAAn8j17VcvAxyAb3clviK7enIxVNciqBbQSpPkH7RyRk9M7DPWqh1bo7V2mNOuuWqN+lG3WsSLtEId8RBTuhsA5Q3v1xk9zjapJ8Icpz9JXOHKkyA81DyY7ieVKfOkc2++e1CFf8A4eJiynYEZx3NQT4qnVI4E3AoUpChLi4UDv8A3gqePlRdSobY7j0qvfioVngPdM7gS4pH/vBXpn1BA7rItqk2lu2OMTYTi5pVlp4LwAPcd6TahuqZXLyYwhIA9KYnJClOgqORXl4KWPs885OCjua3+lWOnFwtBSl2MOF5thceuB8MZXyHlx61L9T8N9RWvRsfVUporjOq83L95sHoTUc0W9GhaohPzv7gOgOJ9s1pG+6701L4ZXKJMfQiQuMqMiKrclXRKh7d81baHuhyG555+yuxQiSEkjnP9FlOa7Ed5FthSXAnCwehPtSQEgk+1eJbZDqigbe1FtLPNynYd6QTSnqEOSVzznlKke3XNK4pIVlRBI60laCc5TlQFOMeK7/e+GrkVsPrVmu05yFNGMnITzb05aacbOAdynGadI61JIQocoBz13P1p10foS+XKzuXeG7AVGbQfFSt4BxvH+HrSeVAgWx0Mv3MJeUB5uQrxn2HpWlquG38JzACG5KcrFfnrFcmJbWQ4ghXJ+0OhSr6ipbrmzwL7ZhcYjf9jmjmBH+yX6/gcg1FmNLWyRY13RGrreqUgklh0LQSntjIxmrB4RJiSdNzrLMuEJxDmXI6C6Obn7pAPYj94q9LPH0+oBnHB/H/AKTeGfcwsfyOyy5qS2PQpTjDqOVaFEGmBScVevFzTrfKZsYc4QeVwjsOx/l+VUrPj+E6odqwXxDpny8m9nYrH6tRNaYgdkgxXT0r0oYrwMZrKkYSYhChQPtQryuLgr0KHaupFegF0Be0DmIGKsLhNYkTrk5cZSAYkEBxWeil/qp/n+FQeCwpxwJSCVHYAd6u5LCNK6HahlID6h4sgdys9E/wH4GtZ8M6cJ5+pJ9LeSn+i1GvlMsn0t5P+Ewa7vSnXy0F55TzK36q7flUIeaLjZeWsHJ3Gd6Nu77zz5U4CVKOTnuTSRxl9Oy0qTt3pvqdw2ZnccBFywZ5S4pO4kA4So/0ryWx1UrJO9HOABW53xvRaQVnlRuRWfc0ZS8hEOt7A7b0mUcGlLqxzcoTv60nUM0vnwTwoH9+Fw/dr20opUN68b9Ca9NpBVgqAHrULMg5XkHCWJUooGN6CQVKBFGQEczgB3FOUiKGeYgY7in0NZ00e/wrjIy4bkSlwpYAOxxR1vuj0Z0EKJTnpTW+6c8ueleG3Dt3r22++J42HGF7E5aeCtGcEOKbemdQMz5cdamlJ5Hi0cEp9SO5FbS0rqKx6ptKLnZJbMll0ZISdwfQjsa+YtpuDSG0g+VQ96s3hnr656UuCX4ElYZWoFxsKwD7j3rQ39Hh1yITROxKB/VMJoG32g5w5b0ltpZSVIBx6GkxcVkA8wwc5qr9L8bIMxtgXNCHI68BbyPvI9yParRWuPKiNy4TyHo7qAttxtWQoH09a+e3tNs0XbZ24SOzUlrOw8LNnxJ8J245uGvLDESWXkH9KRW04Daif78D9k/rAdDg+tZSn2R6e1LeiR1OpjFJWUjZAP8Axr6bqS28ytlSUrStJSpCkhQUnuCD1yNqyRx34Zo0BIlXKzxnHNNXR7mCU9YS8f3RP7J35Sfp1qgqqy202tKnmiFBadvpvvTlEeDKG0R2SPKQ+pSgebfOB6dO25pTcELZLiY2Qh0+ZJxnbpvSjR9im6r1dbNL2VtS5tykJZRkYCUn7yj7JSCT9KEKc6CDuluHd21kSEXHUBXZbRzfeSyMfNvAemOVsH1Ur0qGyY8NLJU0ghac8wQcJO/UZ7b1POLU2Cu9tQrPcI6dO2NpNotjSTlZQ0cLdI9Vuc6j+HaocYVwvYXIuDioFhirCHpRbALqldG2xtzrI6DoBucDqITTbbUu6uulqQiLb455pMtY2T/hSP1lnskbnrsBmvFxuzjcE2e2BcW2Bzn8L9d5Y6OOEdVDt2T29ae9Ry4ri2YEHlj22MCGI6TkJyN1KOxWs43UfYbDAqPoYTyrKcLSTgkj7ufT396EK2Y0mTxj0i1CeHja+09FPyruPNd4KBktK9XmxuO6k570/wDw+cXk6ZdZ0pqOQ7+gHV8qXFfeguE7n18MnqOxyR3p7+GjVejNJcO7muI/b2NdynXCx82SE+EnHIAoDYZJyBud/Si9bcKZvEW3v6z05aGrZqls895tMdwGNMVvl2OrPlWepQev168XVph1Z5EJjqDzbuClSVZyk78ySNiN80oQ4qGsK8VK3iCChXc9sVmLgJxUn6amMaL1XEnNQFuFiI9JYWlcN3oWzkZ8PJG36p36ZrSM19aWSoMrU6FffVuCcbY/rXVxQ/jfwvhcStOCW14cbUMZvMOSoYDo6+C4f2Seh/VPsTWFdQ2eXbLjJt82K7GmRnC08y4nCkKHUGvo3alzXoQcbOGuc4KlDGM7iqy49cLIWt7c7c7aWWtUR0FLS0kYmIHRtf8Ai/ZV+B26SxTGMr2x5aVhjmLJ84IGcVel+XebPwx06pDLyLZZdNMXBxxKTgS5c8OoGf2uVH5VTd1tkldyFsSytMwviOWinCg4VcuCOxzVw8Q+KcODo7VvD9pMyc7OcZgtuqKfAhsxEttpCARklZbWSRjGR3zXZpN5Q9+5W1wr1PHtPH3WUdK0IiXppu6MqJ2w4hDv/wD0NXohxKT4EOOnyf7NHbO/T8zWHtPzXnb3oa6rkrabuFjTDfeB3yy4tk/iEpR+6trvW5L3guokr8RLYSl1O2RjqR61CvCcdKoLNvbS+oqKnVb8pH6xNY64gS7a7xU1bZ5qIqWJd4XiUUlRY5V5OAPXO9bFscAxkhAfcAUrIGdh9KqLVl60WxxDu9pvHDS0ypJ8VaJamAlchY3Tn1yRuoe1C6FSGlNO2ty53OZEekiC2siEFAeJjOApZGMY23B6GkVz0bqS4T24OnbFcbo+8oOLXHYKmzg48yugPuSKvPhLxA0y3GcuT+g7FaLc1lt1+ISt1t0k8qOVQ3zgnOafda8fLPbLemK7pV+TElJy203KS0tbR6L5cbA+nXFCMqm4egI2krWDxP1I3b2lq8VuyQHhIkrOO5HkbzgDO9RbXvEVU+1f6M6Ys8bTdjHnUxH3U96lxf8AtD33/dU11RqDhHqyOw/8lqCwvLx4qfB8dKUgny5Sok+oOKjus+HehjBZd0rxMsrjvheIGLlzR1EKOUjxCOUHqMHGKFxM954t6nuWjmNPvz2GIkdDbBaYYCFuoSnYqUOuPSrX+EOTd7heLu5Kmuy4qICUtqdAUUnnTgBR3xjtVMxuFGrkxFymLT+lGgSOa1PtTArPT+7UT+6r9+EwuwI90tci0yoclpsLWt2OUeXmA5d99s0IV3BYwok7oGMHrVefFEr/ANAl3WoZxIik/wDvBU8fc+2X5fvZB/rUA+Jttx7gVeW2leYSIpIx1HiCvTfqC6O6w6tRTJ5ilQGK465hznGdtxg704PtL5A3IaU0pA+8RkEe9IpLJQMrSQk9COh+hrYUmkNBBTeuDhELX8yclfK4O5716VJdltpiPulKk7IWe/saTlATldKm2A80FKOSnHT0q43e4kBWm7ncBIy2thRbWnOfxpQ5bOeN8w1hfqAN0/Wl6WCvYDmSOmaVRErad5gMA7Edj7GrcVEO4cOFKymDw7smKPFUkkqPh/xpbGQVOffUtI/aNPEqDGmBKo7gbdJ/u1bA/Q00yW5MRxSXG1NkYAyNq9SVBW/C4+uYTz2U2h6ojWezCJZ2VCa4OV51ZwMfs49KjEiY7JlF6RgY2AHQU184SkKGSCd80fEcHKVAHY9K9fNGQ4K9Gdz+CnVEp50bnm5RsjOOUfSj4E6Sy8lxhfhFvzBQ2IpuaW0RzZ5V5xuf30uUkRwltRTnZRzvkVbgneOcqaKV7XZBU2aurF0iuBYCg4nldR9fvD+dVJrO0KgTnWSk4Byk+o7GpTpwykvocbwtDiyFNg+Ye+KeuIFiek2b5tbKkuxTyLyN+U9PyP8AGr2o12ahRzj1BX7jDqFXfj1BUi4mijtTjOjltwjGKQLGDXySzCY3YKw8jcHC8UKBoVUKiPC6KMQkkjFFpFKYqOZeKmibuOFIwZU74R2ZFw1AmXIRmLCT47mRsSPuj8/4VYLFluWtL9LRGaU5EtrPzcwjokZwhP1J/dmmvSMVNj0IHXAEvTPtnDjBCB90f8+tXd8K9xtcS0zLZNQ2uTdnC9KcPXlxhCc+gH7zX0yCKTT9Na5jcuOCfwtnFE6vUaxrck+p34WcNWWdMZYcRnnG/TpUZk3CQsLRIHi5Ocq6g9M1pj4h9Ex7NM+at8fkhOjYjcA1mi/x1NPnH413VQ2Su25X4Du4VXVYmjE0PZybl8pSFJV589MUnUtTasg+bNdCjylNeOUKcxnIrFyv3HjukDjleVnxFFW2TvR0VthwqDrnJtttnelt+tDlmdZYecaWt5lDpCDnlChkD64ppDalKwkEk+lRPaYn4cMleHAsdgoxbJUrCCMD9bNFoZUpWEkE/WvZcWlotYGCc0ZAaUpwHHevDGCR4AHdeQ3c5PFmgvZCltqAz1xUo1zebfNstlt0W2NRXIEYtPOp6vqKiSo0NOTFQoTrCljw3kYIUAdxv3phuMxl6aQUp3/Ktwa0Vam0Z5KemNsUAGeSmJxvxCQnrScBSevSnR0MeNsggE9a9LgKdSAjBz0FZqSk5xJbyUr6JceE2turQcine1XVSCGycentRo09cxbPmxEUWFL5PExtn0pELTKbcSpTSh+FT1hdpvD2gqdsU8ZBAKnVkvL6WyyHVtlfUA7Grt4DcV5mmJyLHqQuLsMlXkeUM/KrP6w9UnuPx9azkJSnHmG2E8roAQB3JqS2m8LTBkQJ4UkpyU8wwUq6Ee1am9frX6bobHf3TKWZksJjk5X0HUtpz7Rp1t1paQULbIIUkjII9aT3K1wr3b3rdcYzUuJIbLTzLqQpDiT2I+tRjgDyu8EtMrWrmV8qrzHfo4sfwqWRprAkqZQr7RA5iK+TvbtcQFlSMHAXzm1izGt9ymQBbWWnmH3EFSCpOAFEY646d8Zq7fhi4cNwuHF84g3G4JsFwvEV6DZpb6Qv5dkghx8DY5UApIOegJqKWPSkbi3xfftrHjx23prsm4kjdlhK/Nv6nZI9zWj9faHj3yVEReS5bNFacjJDUaOof2jAA5cDfl2AOf8AjXlcWf8ASXAWfrO5sXVGprfJ0owrwXZbLa2XFlI/um0uAAqPTmyQCd/SkXE208RbfdUW1HDyZE0tAaVHgW8wvm2W28eZfiIyfEV1KwQcgfSrA4hcQpz8puNa0NxLVBUGosWDshpnHcdAo75qP6fvV/dv7EW1vzI8hZHKy3JWpfMRnlH19aEKiJEaIuTKKIUi3uBfOhlRUpLSN8g8/mJz3PvXqw2K73WT8naIj9wfI2TGQVHHqfQY7mtja24kaY4cWMMa4fN7vclsLFlcQ2881kDHiKIwge6t/QGsy654vzdXNS7fLszdktUp3m+UsKxFBH+8PKQ8f82PwoXU3us6N0y2uLqe5O3aclYUq32ZSDyqA+65KOUpHqEBR980qf49avtVr/Q2hmoGkLVzcxat6C46tXdS3nMqUo+2PpUJg6Yiz7U/Mh3qO24wvDjEtpTXKknCSXACjfpuRvTAYElLhQWytIURzN+dP5ihcWkOE3xRXaLJjQOIaBcYnNj9JMtgPt5GMrSNljuSMK+taJums9PfKWq4CcJNuuhIiTWjzsdBjJ6A9cg9O9fOaMhj51ttS1JaKgFq5clIzuQM7432qeaE1q7pdMqyzUru+l5y8ToAWQFb4D7J/UdGxB6HodqELf3zDi7ewofdSkpAJwQf5j/hSW6SWm4peYZVzgFSuXbmAG/8KqbhZq8RbVAtM++i5WKcPDst8V5CMHeM+k/ccTtsT+YINWe5IThYZQ6fMEnI6AD6/WhCrHiBw4iX25xOIttiYu0NpUtyC2gn55aUEtL9lhXKT6gdz1yTqS2yGZh+YJW4fMsnqok75989a38m4BDLZQkqcVuCg45Ae4IGBVH/ABBcMBOgO6u02wpbqQVz4iRgqHd5A/PIH19aEKnrLLe/1a6fdaUptdqv8iOHMZ5EvNtuJH/eSv8AOt0aZkLn2OBMdU0ovx23FYOd+Ub7Vi7hjaRdeGuvITw+1g/KXRs428ilIX+JQs/lWtNAutRtFWNanEBLkFopIG6hy9dqEKwres84HNnB7j1rPXFPT+oXtT3+62W3GdNZlF1KnDytsIyPOCTjbGTvgDPvV/QHQW2n0nPN+tjH0rGPHbiLqgak1lpozlIiSLqpDik7FTLeyWfZOTk+tCEu4way4c2v9Dt6GluSnlMKXdnGEFLTjikgHAOAF5BzjbGKrmbxEt0mE4w7bH5y0tBEaTcHypbCUnZAQnAI7b1X9wkOPMNKWENhvmTgDBIzkZ9etIFPFJwVZz3oQpxK1lNjyrfcrZORFkt5UpphooS2oKyCTuFE/kBtiu/pKZqRz9I3OSG2UKDXIlHqc7JGw7+gzUJivsAEPpKt9t8Y96OuMhouuiGnlaUoFCc5IHpmhCnFvXBjS3Utzx4yXSpL0Z0pUU9N8bjucHfpWnPhi1VOvNy1DAduVxlQmmUOx0y3lO+GcgEJUd8e1Y503ILVxaWW8+bB51bdK1B8HUw/p7UEfYAQgtLac42cTv7daF1aMcJKi4SQkgknvUC+J5bSOCNycU643/bYmCBn/aHr7VOnlZIIHfByfWq1+KF1KuBVzBycXCGM/wDbNemfUEDusgx7m0xMw6tEuOo/aNHZRHtnoaubTmhpMnSzd/0vDYvlnkNj5yBPY5FAHqUq9RvhSazySDKJKsAGnRu93GGw2m3zJUUtnIUy6pBP5GtXVkdt/CbQPLeVL+K3D9emXI86A4FQZiedDK3El6Oe6Fgeh/W6GoRDcUlXhrB9tqdHNTvXTe8IRJk95JHK6r/MR978a5LbiOJRIZIHqKcQxteN7HDPlMmMD/Wwo+O+wwpDj+SkkZ5RvijBLgOynQVqZa3KCU5+macLXZ3LryCPHUsjchIrmpdIT7ZEMh1nCTvsc4+tO3MmY3IxhMHtmazIxhMMh3xNmlDY9qMjSVymyy6sLcSMJSs/epqbWhKilZKTXXITzj48B1OSOYHmxSh1l+dwGfsljpiecZRjzTapJbUpUZWeix5RUtY0JezpFWoIyWZkZCh4qWFhamx6qA3xTdpqAu9rTBnkNLGzT6htnsFe3v2q2+G3DPUZubcZUaS1GUoJfSFlIWnv061YjotDTNIQ0d+f9KzWomRvUPDfcqlPAeW4EoQfYY6VK9M6WuN0fQ2xGW8pRAO2QK0ZeOA9uts9ElpxxyKvcIWOh9Pej4N+0hotXhlCFONA+Udanr2qu3dVBkd7eyt1oYSN0Z3lMGieAT70ISp7/wAuRg8mMUXxUgwGi04y4h1h5v5SUBjZwDBJ+owfzrus+PE2VDdi21sRQQQFJO49KpZOqZTlxeafkKdbkqBcycjOcg/X+pq1TrX3yiW44NHhv2KtwPljeDOQB7D2+6r3WdvXCuUiMsedpZSf61FHQatvihbxIixbu0ndY8J3/MOh/Efwqq5SOVZFYz4kpmKyVlNWrdGcjwkZoV1dCskRgpMQuoFP2kbaq6XqLBQMl1wA+w70yNJJUBVmcHogalTLspI/s7Xht/51f8M/nTvQ6ZtWmM+6Z6bX69hrT2ypBxBmhhsRmsJbThCQP2UjAH8KTaR1JIgtpWw+WnU4zg7kUm1qiM5ATNExC3EuFtTQ6jvmoOJykOfZk9a+k3dRFOzg8txjC0du66vaLs8LZmh9QROJGl3rFc0gy22jyZ37dqz/AK00YprUMq1NpLryOflCRuogelLuDOvkaYvKZ7jIcPhFvl+vepnr2S3cBG1XZnyJbZClKGM5967BXYZHsYP4Txx9nK1Gxk4I7tP7FZnnQ3Ysjw3W1JIO4OxpG/y+KS0CkZ2B6ipxr0SLo89dksIa5lfaBIwObuce9QtDZ5smsNqlA1pzHhZS3X6UhaOyDinHseIoqIGMk0Irq48hLiFcpG2R1HavWE43ODRLuAdjvS5428+VWdxyvXIFOrQccwO29SHT9vU6QpaNh3NMtsiKekJwD1qfMoTAtOTuo9a0vw5p4lcZ5BwEx06tvJe7sEz6gcSykNoUAQKiS3FfMcysnel17lKdfPm70ljpSteFZPpVHVbXzNnazwq9uXqycJ1iuMyYyWg1h3OebPUelOdss818pwlXLmjNJWKRKkIUlpZGdsCtH8NeE0txr9J30fIW1pPOpSzjIrQ1a0UMAnuHB8DyU6oU2OZ1Zzgf3Vf6K0Hf7hFCIzbiEKP33CQg0r1npH/RWElb90akS/8Ao0Y5U1MOK3F+22aEqx6PjJQhpPIqUobn/KKzZqLVEy5SVvPPrWtR3UVZNe7GpFrMzDaPDfP6+yu2rrI27SMAdh5/VEX9903BThSEHmz5Rij513lXBYfe5PEIShwpTjmwMZPvtTQi5KWoCQPET79aXttB2I49G3bBGR3FZWxM2Vr3Md+izczw8OLSt9/D2sJ4DaVPOcqiKx/71dSls4kLWpHI4PLnGcpzmod8PgKeAukCSTmKsbHb+9XvUylPqU2QnlKxjt/DNZInlJ8qP8L9DW7R8WdMZjoauV2cDssg5CBk4bSf2Rk/UmmziXre9afuiI0KEyqG4OVK5DC1ocV3BKTt9MVOWGHTawyXC266kjnABKPcZphnL0tw/wBPyrhfJvg2xSyXVzFl0uqP6qU/rK9gK4uKH6KdsOvJD7114eMw0xsmRco7nhRxgbk5AJIx74FQHXXGnh9bL1N0/ou6/oC4D7BzUblrMgIR+shkAhQIOPNgj+NR7i5xTvOtmGoWmJb+n7S25yx4jC+QSN9lOLTjlOP1fu+9Vg5q/Xdvdcaud4uBW4kpSZWHhjOMpKwoEbYyKEIpnh41qvUL6rZxK0vc5D/M4ZMuath15ZPRQeAVzHJPUjbrTQ5ZNY6HlyI17tU6JDe8jilsFbDoSrIKFgFP0IPc06W3Vl5jy1zXFWuQsDKlyLTFcBA+reasDRXGDW0eGmMzeoKGAslENFtZDJH+JISBj8qEKi5txZYuzj9mkOtNrGAF4zykeZJxsR1G/avIeSwW3YpTEeTvzNnlP4EGtpaWvuiJjJha40NpmNOW2l8yWLY0pp7IyFFIScbK9akumbJwtuk1521WPSSloUDH5be2hxKh9U/vFcQsGyZb8qS05PjM3LHYJ5XHN9/Mjc/jmrKsvBK8agsEa4wYd2tEuYeaNDmxy6hTY/XLiQC2nJAHMMnc4wM1stNtiNFS24ohp5S2plthsIUT+vsnIPuO1QnVep9Y6fU4py2R5luCgGpCFnBTy5wodlD99dQq04C8HdY2WfcWNbtw29PvIAdtynEyEy3RuhYAPkKT+t1OcdKvlxpCQWWkKS0hOEIbwMBON0/Tbb0qs2eIl9ujnzdrZjoLaAl6Pz98nCgD1Gxye23rU1s2r4cwRbfMQliY+kpQpo+ReDjPXbfbB79KEI4qStGWQlp3x+QNqGSodeZQ6Db/AJ2pVLcQ0420UrdQVBB8NQAH0z160qftKWWXn46k+KfNyKwBn1Oe+KSojMpjtlL/ACrUnypQjIOCc5269aF1Qu26Dttj1Nf3I8cNWq/w1RJDA6NOKVsUj9kgnbsR6VLrPZZNq0baWg6OeJFTFdUDkbbDr7+te1qYdV4UZfItAClKdSSFE7HGDt1pwZXIROYhvrbU2+SjJJwCNwNumaFxSS0pIgsc6V8yiOvtWGfigkWV/iVfnLTlKm560TElOMO53x6jb+NbwtrWAyFbpSQc/jWFeJ11sSdY64t93tWfn7rJW7LYSC8VNlXhJRzfcHPgqI6gkelCFRTxUp0pQFEZyc0W4kpUU7HB7GnXTsObcNQQYERlh2S88lDaJBAaUfRROBjbvSFxfgvuEJRk5BGMgfShC9wo8d4Hx5zMYhC1ZWlRyUpyE7Dqo7D9+KLMhfgttKbbSEAgKCcE5OfMe/WpfoPRT2oLbJuxCVIbWUMsFRT4pABWrP7KQRnG+9H6v0nLYnXAvW6LbER2g4gtqIbcSkD7uSeYnr19aEKKWt5fzDaXFYAOc1p/4PFOJ1Rfx4YUf0YghaSDkF5G9ZdiRXEhckcrjTSglRChnzZxt1PQ9Olab+DR4m+38oaJxaUA4H++TQhaXlIU4wlSsIy4Ck56gdR/wqu/ieB/1DXRRAwqfDI77c5FWI1EcVaGs4S4FlXL6ZH7qr74mUcnAS6DHKBMiZyP950r0wZcF0d1hmVlL+aVx0lbB9ugpLOz8wT27U6Whgqb5j0rXaXGZHbQm1Vu44TVISUKPalUSR9mU5zttSm5wlJUcp2VuKbUI8I9d81JJG+vJnwpDuicrV4U3MMsvLcWUOEeX3qfutR7u6XX1HwVtci9tsY6+1Z/tlxkxpKfDJ5Aasi13mdPtH6OigtBRyopHmVntmtdp5F2MAd28J/TeLDQ0H1BV1qCLyXh5lgZbCyEn2zTlp3T8qVIQlKFrKuiQOtT+Hw8uUmQ0+/GU2haebnWNgKnlha05oxsSZa0SH8DlCcE5r2zToYZDLne7wAvUel7Xl8iUcLuEbswNybp9gwMHl6E/WtJaYlWOzNsWpUhkKACG1LIyfasq6r42zg2qPb1JjMgED1NVfeeItzmPpdXLfcWFcwJcOxpZqlCS9zclDB4A8KK8GSt2SvwB2AW5OL+trLZ7I8x88wmbylTSSepA6VkS761adM0Ow2CuSvnUtaeZQ9ge1Q/Uep7lf0IuMl9113GFknOMdKYky1uJ5VrOO9T6XWr6XFsadzjzlcqzx0Y+nDznyU5XKaJCiW0kA9RRcNHM4lRGPTJothQJzyE7bH+dOsOMw+ULZJCgfOCf303jJsSbyV7ja6d+T3UtFrcumnn4PIVGRH8Vkn9pO4/eCPxqjrwwWnjkYPetb2CxmLovxwG/mYTqXwAoFRZcA9O3MP31nrixaEQNRzEto5WnVeM1/lVv/M0h19rbrHOb3bwu69XD4w9vdvBVbOg83ShRjqd6FfM5GncsUW8r1GG5P5VbWlkm2aPaWdi7zPKH8P4VV9ojmRJZYSMqcWEj8TV2XOEyLDcG0qSEwoqEIGfvHIG3763vwdBsMlg+Bx+StDocR9co8BVLNlOvLXzqJ5lEkUkIHXfNKJLZ51KA2zRCgO53pbYc5zyXpdISTyjoUtbTqQFHr61ZujtQJYkKgvL547gCVhR9R1qqY60NyELcTzJCsqTnqKXtXDlmqdaBbSVZCc9B6Uw0jVjWO154yrdC6a7sqc62S5HbebhrCo6yTsKrSQXEKAO2KsmBLRcLaG3DzEDFQvUUBTT5AGwO1NPiaoZo22YjkYVrV4upiZvZManSTjNemUFxYFErBC8GnSzxVOuJ5Uk5NYepG+xMGJDG0vcGqS6SgJLoUsAJAzk0dquchvLTZ8tOzDIiWtQQD4xA3x2qMTLfKmucpSck19MsQSVKIghb6itLKx0MAjYOSo2ptyS9lIJqYaP0nLuMpttDSlrWoBKQOtSLQ2hX5jiR4WEk7uLGEirlsd10jw8ayA3cLiB1HRJpPS0QVf4srd8h7N/2vFTS9n8SUZ+ym/BnhZa9OQG71qMNhxCeYJV91NM3xA8TI8i2OWSyup+V3C1Nqx07bVVuv8Ai/eb2tbapZYjkYDTZ2xVYTL25KV4anPKTuKtNptbP8zekDnjs0dgrTnxMfvldlw7AdgmfUM55+QrmUetMCySc1ILpGK0l1Kdu1M6I7i14CSay2rMlksEu5ykNoPc/J5RbLRWckVKdPNOIst0TyeRTaTnuCFDcU3W6AtbgSAaunQ2hITek5ly1DPZgqlxVptsRSgHZS8jBCevL7naoJKZhrGR3C8urlkJeVpL4emR/qC0q44BtDPX/rV1Mm20OE5II6H3qP8ABCMiLwc05BD7MgMxlgraOUqPir6HuOozUojsJTKSkg8mxGOue9ZUpOmDXWsrRpO1eK+09Pn8uGYMUczyh2UpI3Snbr+VZe1taeKHE2e9frnarm6ywk/Kx0xlobbTv5W0EddtydzTnN07aFa9TqHWTUmWlyYv5kvuqUVDmAQDvgJx0Gwpl45IasNwEvRl6vMKCystOstTnQ0SB95G/TcA/QdK4hQ13TuprLdYqYtruTDhAKS5HWnmJ2wcjHqKUSrbNbbRBmxHC2MrU202VIQrvseh69Kh6tc62YJEXWeom+bcBNwcO/puaWtcUeJycqGv7+DjPmkkjH41xCnsXhW1f7TJfsF2ZMhvduPIKmkuZHQFWCD1wTkH1FIG7FqfSLK7Lc9OLj/MqSpbjjQ5sgHCUrwdhnJx179KiY408XY+SjX12WOhClJUPwBFOkD4iuLjIQ3I1Kia2n9SXb2HU/jlGf311Cn1ntpTOXHMxASltsBnxPIBjrk7AD69qf5UhOnbyxJSwi4TIziX1iOohpSUq35T1Ucb42FQF34hdbzmG2mpdlYk83mZl2hhTCvQJXygpyeyv+9XHfiG4oW18Mz7JproSgO2kIBSdvKQrcH1G1cwhaCtc3Vd01G9crC4sW99QeQ2+k+GlCj9xQPQ4/fnrUovr01icGXbUmfbJKCF/LE8x9QpHTbrn8qzdbviv1cw14MjR2nXkAYw34rf8yKcmPi1nHDUvQMXHfw7ipP8U11Cs6+aGn2xxV0scZt9h5sEBSUtvMqJG6j3H9elJY+j4U1nxEN8iUISlCGnirldB/jk9f3VELZ8V9m5vCnaQurHNtzRZbbnf/EBUkgfEbwwln7Vd5tLgyoly3hac/8AYJ9PShCs2I1KVZ0wZb6nXFtBoL5skqCcZVTazGfgwWUOrS/JQAhzkcKeb369RUagcYeGk9wvRdbW5K+bmUJLTjChv0wpO/4VLLfqLTFywm26gss1asqUlmY2pRyeyQc/uoQvFtioKnH1geLuQMny5/nTlHleA+hSkhS21gAKPNjbrRbiE4Srwwggnm8NWD1wB7UU80g+InlRlaOVxPNgk4GPz2+tCFNLI89KDS1JSOc4JT91WO9Ya+KbTb1h4nXhKXMiW6qWghW/2iicH8a3dZ0JZjsBvGOQb4xn8D0rFPHqbcL3rPUCLm+86qDcnmmmVJSnlbBwnBx6D+dCFMInFbgjB4Ft6dVZszHrb8o9bk24F1MjkwXy6cAjm83MFZ9qyGpohWNiKmMOLGmSEwZMJwlThKZEYFboHKcICchKgVY9xv16U0fo9IdPMOYlQBbHWhCsTg7rO2QbCxZpngMzYkh5yM7Kc5GFtOhPOjODheUAjm2IyMg4px4vX/TV1TJgadkrn3iWG4sduFlbSkE5Uf8AMTsAnqSfaqni8kGeHFREyEIV/cuZ5SPQ43o25Q4sR5b0WVIcRuY6ijkUrfqcHy9/yoQmi2hSpXhq7nGa1j8G3gRNQaig8oEj9HIJVnygB0ZrLVtjFbiXOZHrjPatK/BX4knWmoS5ti1J7bD7VNCFqmEhBhZUCUIXgnoelVj8UgSeAt2wBj52H3/3lWe2ohpTQP3hgECqz+JlpX+oy7BRJJmxNyP956V6Z9QXR3WFJyPtM5/KnqyKAjKBx93akTsRbjpTg5z2qR2GxSVsPLMZ1aEtkkhOwrfaFC8v3BPtOjcXZCLWluRDSUtqJAwT2zTMu2urdH2ZxntVo6N0TdJzSQGlMsL/AF1j+VSl7h/CtbPjznis8ucIG+39a1ElCq/a2V3q9gnf/HiQDceVVWnNMPS3kJDZJJ7jYVZ1jtlr0yluZLcQ66jBCQehpnut4VEHgQGUxGyNsdT71GbhOlPqPM6txR9TTqKi1ke1ow39ymMbIajcNHKtXVvERm52QtQwY7zeySNspxVJ6i1FIkrUlSypfrRrDEwvZWpRSetLLjpJ5DDcx5lxtp4ZQpScBX0qq+q+KHp1htyfPdVJnTzR7YhtVfzHnnlHmKiaTthwK3BqXzLJ4LKiQNjSJu1hwFXlwDvvWQtaPYEmXnlIZKUod6u6QsS3GQtphay0vGUq7/hShDgUefweU+gzilAhMsqOVJJBwN6dbXFhvOJDziU5656CpIoZG+klSMjeOCUkt5LiijkIPqNxipLYLXIXJbSyoJWrfp90etPtntVnYaK0LYWEeYnODkfWniNf7I0VNMtRvmVp8MO4zhJ7U3hlMQB8pjCemM55SbQ8m8xL54TniKYuDSoqwT94H7p/BQFRniwwZtnhXBSMOtFUd7bcYORn99SV3UcKFJbeYYAWyvykHofYU26nfZvtnuzsdGEun5pCf2T1I/eankZ8xG/jx/ZXy4TwPYVQc1HK6oGhSm6ow8qhXye1GGSkLAytw4p74bxRI1LGCgClslZ/AZqR61uCm54Y5ikKSSrB6+n8KRcK2Ql+ZKJxyNhP5n/hSLXC1OXZbn6ueVP4VuqG6popkHdx/YJ/ETDp+R3JTYV8jnMlWQoYIpGoFTxSB1r00OZaeY4pxmwkx56mIq0y+nKtsZzkUldmYbktxuGU0vx1pVkjr0o5lkNffBJNcW6tMkeInKQdxSuWhvwvmGnAUKJATnzD61AyKPLnDwvLWt5KdbJNSwtIIwOlPV3itToniN+YgVBvGWFpGcVKdKzVuLDKtwa1mj6iyx/0kg4KcUrAkHRd2Kjkq2r8cAN4qbaA049LltNBpSlKI2x29asrSHC+XqRtqVFSkIXuSU5xVqQdMWDhvazNua0KkgbKV3PtXY69PTZyWHfIewCuQ6fFVlyTk+Aq+TwylNsJXJUEISOZxRH3R6VErkxY7TKUpSkyeToEnyk57068VOLUi7F2NEWWIvZCTuoe9Ude7+9IUrzkD60wl1g04i+271H+Uf5VqzqjIW+oDcp5fdfPJaMaK4lhkZwlvb86gV01FJkLUEvE5670xKcW85514yaMu8MW+4uRQ+0/yY87SspO3Y1jb3xJZsNPT9LVmLOpzTcjgL38y66TzKJ/GlMdRIG5yabW+o7Cni2tlRSo4wKpUXPmk5OVWh3OcFIrCyZSgw8gqHpUjf0guBGbuDzDjcd0nw1rTgKx1we9IdLuoQ4FcqRjuaVcXeIk/Uca32VtaUxIDfhIDaccx/CtzZdHSrMlc0O/Pf8ARaljoK9USSAE/um06httjkAWyG1PnE4Qp1PMhB9k9z9aVW6dftRT3okZci7X+5jwVFPmKQTs02OiU46kenpmouzBEBIhhtT11fwlSU7loHbkA7rPf0zj1qZLns6Htz+nbRhepJiPDus1s5MRBG8Vo/tH9dX/AGR3rC6valsDc/j7Dws5esSTDJ4Hstm8G4IsXCXTtsRNjTFRoym1Px1BbalBxXMEnocHIyNtqnFnQlSkqIyfeq5+HyI83wJ0ulwYKIakgY/3q9qse1AgJTjBzWWShY2+KWTMg6qmsRbhzNO+YNfs+4/5FUjcb/c58JqLJkOOtx0kNoWSQgHfb07VYXGWQJWpro8Sh5CpawVpVkg56Z/OqzDakOqcQ0fLscjbFCE2r3GVEjB2OaWzWESLe3PgrUpKBySmdyphf7X+RXUHscg9s9bXDdhSFSUpS8p5KUtjbykHKhj022pLHeeiKdTDeWA6ktqIOOdJ6hXtsDihC8N+GIikFv7QrSecjfAB2ry1GWtXNjvtmlLbK3FKdICtvMkH/k0sgteK/wCGnlBG2ScAH60ISB6KflFrAOR2PSpRD1H4dlREfgtSYCQErhP5U3zftII8zatuqSO+xq4vh14W2jiNw/1dAn8sa5x5LC7fNxktKKFZSr1QcDI/EdKqHWmj75pm+TLJeoTkWZGVhaMZSpPZaT+sk9jQhNRttrviv/ME/wCTk5//AKfOcSlSuuzbuyFfRXKfrTDNts2DLcjToz0d5JAU06kpUM+oNL48JSFOOBtC0NJ8RaVKAyM+/X6U5WfU0oM/J3BmPcrdzAfLTDugf7tz7zZ+hx7UITDF8JCChQIz0VnpXpxtSXcEAhW5IqTJsNlu/OuxXH5eQRn5CatKXBsThDmyV/8AhJ9KZZMGXEecjSGHG3UfeQtJSoD3B+tCE7zIUQaXZVGWnyq53DjdKztufTYU1WSA9cZkKEyUqkSJCWWVIyFNqWoJG/1NdjOOJQUjJQR5knYVcHwr8PP9JtcN6nfaW3ZbG4HVKI2elYyhsew+8foB3oQtamF8i0yw3hwRWG2vHJyXCkAEk9zkZpquLjQuQjPRw41JaCkZGQlxB759c1IkDmcBUrm3zvnavc6JEcbS49hpac8q/ehCcbKtbrDLi0hAwCB2BrOnxQ260P8AENcmDJaS42whdwbSrHOrofxIxmr90nc4dwiPMxpSVmHLVFeI/VWOx/OswcXr3AlcVL441IadYDimVg5GSkFOB+NCFUspsWS6OS2EvIcJBiqQvBb7hQPc+lJWrGu6Ph7x2o48QLdeWfuAqAJ5RudjnAGSAcU6yXkSnnIriechnDaknylY3xk4/Kmd/wAVuYFNOeEfv+IpQSRgbp5R3PTFCEVqNlgIegwpEWW1HcV4clDJQp4Yxnfzcu2wPSmiDbnJMFbspwpGfIrk6Adc+24qYahg/LMxAgtraLQWC0vmAURlSSf+1/GopdrgtFlYYjI8EtrcS44hZyrJ2GM7DG34UIXdOMQhMeaUwXEZPmVjm+o9DWifgsdbGotTsIRgritlB748QZ/lWWba+sSgSSRnvtWn/guS/wD6R30lOCq3JXzD/rk0IWmY3ItfKk8riFHKCrsR1qEfE6llHAq6eOSB85FI5e58QVOpkEtS3pZUEpcQBnG/MO+foRUJ+KBIPAeelWSRKin/APcFeo/rC63usqaUsUefLS4QENA753Jq+9P6dtT+nflk4j5R5sEebHY1Q1lvDdqaQkJBWTzHJ6GlN74iXItFEZ9aARjIPT6V9D06u5zBtdhaSk30g5wrjVeI1sSuDEZQ842kDBVnB+lQrX0ydJR8w88tvnT0HQe1VbZtVShc+cuLUtSsklR3qyr0VXrSrcptJU42NwK1tKKFjmysOc8ErR1XxPbuZyq3kTmw6UuKUpXTJNekOoSjxSkhJ70z3ZiQJhKUHGaT3qXIbYSgqwAMACprGqmAu3jgJc+05hcXDsnpd7ZZV5DhQ715uuspctpDb0xx1DQ5W0qVskewqCl4urHir5BndWM0jccPORz7Z2NZW18Uyk5A/CXSaxLjhTiFf0S5Phy1nkX5SR1+tN18LtvnLZ5woJOyknIP41GQspUFAmnBmUZKfDcVt2zVT/m5LLNjzh3gqA3nyt2vPKOekr8pKic74r21MUCOVRzSBwHG56V1vthRzVL5qTdlQ9V2VIIV2facCvEUR9a6/MUSV82DzZIT0/CmZopABWcZ6U96Rs07UWpIdmt5HjyXAgE/dA7qP4VZbaeQBlTtlccBOzq3S82vJw62CQr0x1qUaQQFQuVweRS1NKPsf/5rzxN03I0peoVuuRQtLccJadSP71IOxz+78KI01Pwh6OMBPOlbY9O3860elyDq4zkEJzp5Amw491V2p4xjTpDB6tOKSfwOKFP/ABOi+HqKUoJADuHB+IoVitUqOZacFnL0OyZzUv4dNeHp6VJI+85j8AP+NN2oHoMu3tNM85dSoqUtRG5O5SBT5YUiJw7Q53WlxZ/h/Kq8WVqVkknFaW5Z+X06CDGcjP8AVMrMnTrxx47hApKVcpGPrXth9xh8OsuLaUOiknBFeVuHmBXv9aNSlpxsqKwlQ6D9r+lZoYJ4KV/hJ5CytW5JJzmiVBaFZTvTtbbTOuS+SJGW8R1IGw+p6CneJpllpSfnpyOf/o2BzkfU9Kmi06eyctH6r2ytLLyAo7HZVIUlJHKKnGjre2laUlQKiQPpSi0QbTFdChb25C8f7dwn9wxV68GrZa1qTLkWyzpA8wxFSSAPc5rU0qLtLYbL2hx/KeUqTq/8ZwzhWhweXAtOl2mHXEodKecJPXGKoP4iNWO3W/vtsPKUwz5QnO2asriJxctlmdXCtFsguPNDAcWykgflVQXfUVj1RDW7N0pAE3mKluRHlsFQ77AkfuqLTKlhs77b4zl3bkcf1U7WSF7pSPU7tyqGu0t5yQoknrTeoE7nerXuOj9MzkF1iXcrMpe6Pmmg+z+K0AKH/dNRi96Dv1thmemO3PgD/wDu4Sw62PrjdP8A2gKy+padbbIXSgrOWaczXEuCiGN8igE5IOe1HKbIVy4xXttgEZUcClAgOcKltyi46eZxKMgZPenLxFR3vCJGQcZB601qwF7etHxkKddSM75q1XlMZ2jupI3YPCkTlwXDtmGlfarH5UXCCbTHMuS2XLksBTSP/wBNncLV/iPYHp19qcnYI09yvXFtK7kpALDCxkRwRstaf2vRJ6dT6Uts8prTulV3e6tJkypMjx7TFdOedxOQZLiehQM7A/eUPQHLS/Ykc4Fx4A4VuZzyRu8L0xcBoaEuapOdVTmz4AUcm2srH94f98sHbP3Qc9SMMmkm/mbvHCuYqW4nJ65yetR6TKl3Kc7KkuOPvurK3XFnKlKJ3JNWDpS2uW63R7q6nkJWFoz1IBpXh0rXOPZV+XtJ8L6CaMhiBoS0QWynlaZ5Rj0yacIJS3Lb5lYzzY374po0JcW7noSzXBoEofj84yPVRp1UjLyUoCSnHXris8e5S89184teymXr1OLKnf8A1hxSubrnmO9Rd1alAYUrGBnfqR3+tTO82poXa6xJRWHw6tTbrZHLgc/lUk7jJx3yN9qgiVAPHOfMfu47j+FcXEYiI++HHWmlrQ0nndUkZ5BkDJ/EgUnyG1DkGSe+dqPZeIOMjA2wTsodxRM92GzNPyi3X2di2VpCVH2IBPfI60IXVPuBwONuKSQCAc9j13p3XAuNufituEJEyKiQ34TwUFtL3AVg7dN0nfYVHnHlOOp5hypHUDenCxuc8jYHnT1xQhbL+BttTOm9TSH8grlsjlIwRhB/rVpcZOH9n4h2L5d0pjXaOk/ITgnJQf2FftIPcduoqr/g4WsaAvoWrnIuDQCionbkJwPp/Orl8d3POByoO6iNsY6H2oQvn1rrSl50/e5tpvcUwpbCsLQdwoZ2Ukjqk9QahUwcrYbRshJPtk+tfQXi7w7tHEKxfIvONxrrGbK4M3lzyZ35Fn9Zs9x2zke+ItYaWudiusu03aCY02KsBSVK2x2UnspJHQihCiMZSiObBUM4wTUs09qGezEMWYmPcrc2CUx5hJ5M9Q2rPMg/Q49qiimZIWtTTKi22OZSkpyEjON8dNzipHwt0JqbiJqxqw6fjc7yvNIfUMNRW87rWf4DqTsKEKecM9Bx+J17Ft00uTBLYDk8yk86IrRVjmS4kYWfRKgkk/Stp6U0tbNH2CHp+xRAza4iORPMfMs9VOLPdSjuT9Kq1/VPC74e9HJ0xbpP6YvY88liKUl+Q/jdby+jaewTuQO3eqauPxCaq1Fe0vXe3QnLGVAotKCttKSk5Cg4CFlf+LOPahCtrirx1jWuQ7adAw273dGspekqSS0xy7HlT1cIz9PrUF+HvXN9uOuNSTb/AHKRd3H7YZJQ67gfYqBwkdE4SpWAPSk8t3RPENPzLKv0JdRkhqWQBntiQkb/APtE5/xVYHCvhdAt+p7ZqG3vrS64l2JPjuoT4ZSpsoKm1JJSQdjsTQhWBw9jOL1LqD5R7xYd0+XuMR8HylW6VJwOiklIz9RWYNTt2r/WLqV6VJcQkTJPKAnzqXzqGB2GN+var84Z6nuWldaQ9H6hgGOmS6qMzI5iQVj+7O/TIAGfpUS1lwX06vVmoLnfNUu24PzHJLTLLIX4aFnOTnc5J6ChdVC291LtyCkEKwjKE43Chg5Hv70ZctOXR9sXDP2bjhKnnR1URk5OPvH0pFZm3lXtmJBdZYU4/wCA268rw0IJOOZRP3R3pz/Tk115WnhcnpCfmSAhlwuMuuAFPOkd8/tdaFxOzNrtqLM2xIlLJC0JSpAJIPKSQR2ySKrm5MQlKkp861ZJbUV42336b5P47VJ73fLja2VWmQtTRcSkrSU4ykbgmmhxqB8qVPtLcfeAWkpXgI33HvkY/GhCZC1Z/wBHWtED583NRd+f8YJ8EeYeH4eN+mc571qb4MoakTL/ACQkAMwW2Sc9SpwKH/wmqZsnCzUL9rg3ZUceDNQVsJ5gFKTuPwVkdDj99XB8GUZ2LqjVMB9DrRahIDjbqcKQoOAY/jQhahdW24wlQwogg561WnxUu+FwMuRAJAlxf/mCpjb5mJSYyhypUrykq9Ooz3qFfF2Vf6jLnyk/+txMH/2gr3GcOC6O6wnOuDx3Cjud6RouTja0lR5kg5INFXNeDyg/WkCieTb860rLkkbQGlMmSua3gqXJZXKKrxESkMhQDiE9EE9Pwq9ODjQudleYcUFYGwP0rMtslvsq8JDighR3GdjV88FLs7GeWhKxhTed+9bDSLXzVZ4Zw7g/qn2kz79wbwmbiHbjBlyEFKUkLOAmqvukpThwTsNqtri2t12c4+V5Cxtg1TM9J+YIAqT4jleIWH3C5rLyHABJ3ACrIozmafksl1KUJBCVcoxt60EKbDZCvvUnWcgHO3p6Vh3uDSCs/wBlY2u9L6chaOtd1tVxbckvDD7A6oP86rxs4370ZGlErQh9SnGkn7pO1G3Z2G7MW5BjqYZPRtSubHrvVmzPHOeqwY+ymmeyQ72jH2XjmOMdQa9JwBv1oqKlbrobbQVKPQAUYkLClNlJSoda8McSMrwCTyvaikgcpJPp6U86W1BP05fIt2hHldYIIyNiOhH5UxJcCF4JG+xGa9uLUpABIOOmK9Nk28juvTX7TkKf691jP1lqAXGUkNNISEMMDflT3xXuypkQpK2lMqA5QVlSs8udxioXCWosh0uEEEggCpDZZ6g6hCD5CkgDrzH3zT3TbO2Rrj7pjVnw8Epx4px1KdgyiMB2Pge+Cf60KX8R0lzSdnlH9UrbP4gEfwoVY1SNvzLiV71AN65Puk89kx+G8ZI2ywD+dVr0Ue2KtLVCgnRkRkf9GgY/AVC49l+5ImczbKjskfeUPb+tetWqSSGJrB2aF61CFznMa3wAmZuM+/s22V+9O1stsOLhyV/aHuzaT5R9T/SpTouJBumoYdmfC48OQrkAZxzcx6ZJ674pn1BDftVxkwXUFt6M4pC0qGCCD3qvFQiiw93JULajYxvPK65PcLIYUottp2S01sn8u9FJuiGxyhtOQc5PX86aJElTZG+aRc6nnhgk5Ndk1MxkNZ3XHWi04apbZZi3pX3SeY1cNouT9r00FrX4DfLuAfMs9hVZ6FtJfkNLWEhCSCoqFPGt76koRECvK0MeU4FaeJzjXAlP3KbwPc2L1H7qLayu635K1hZ8xyab7BdXGJKF82QPWmi5PiS+UqVjfqaTNPpjLB5gd6zNnWHi3vB9I4SiW67r78q2pjhk24XCM8plJTl0c21Q46ouVrmFdulOMOc3942eUq+vqPY03RL04pPhKXlJ7dq9XGKhiKmWVEvr8yEHolPZX19qu3tTFiDMR/KtWLnUYCwqWSU6blwAvV1v+Uuj+OVdvR4byEkZ8R1s4Qc52A5SaYrvom4x7cq5WZ9m+W0fffiZK2R6ONnzIP4Ee9RVFwefmFUh1SlqOVLWSSan+i3URrnCkw5sgSfESENxwS46c/dSB1z6UhidDaBcOCqDDHP9lXfyxUUpQ2pTilYCQMknsBVq2fSf+gMJu7X6Mh3UbqA5GhuDmRABGQt0d3e4R0T1O+1aZt+meHFvlQLlqCJBja18AFbjLSQuKtweRS2weQuDpnrn8KqHiPw3v8d6ZqC63AT9ONhbrtwh5Wo4I8nIfMHFE43GBnJOBSuCSHrZd2Hb7qrFsbJ+FTktlEhEnUF4dcdjBw451eeW915RnfHdSuw9yKid0uUu7TlSJbhW4QEjGwSkDCUpHZIGwFK9X3l+6T0hLQYiMJ8OLHQfK036e5PUq6kkmk0CKVPIyOvWuyufbn2tXmR3VkwFJOH8CXNnot0doqRMKW3AEgkp5s/hVn8QIdvgzEQI8pSWIzaWgMbJIG9WD8Nei48a3vX+THStYhr8HI+6d9/yqteJMQsvqWVkpBUVHHU5prdayGE12/y9/wApnZiEMXTB/K1xwIGOC+kQrKlCD97186ql8ZHMpa1lQCUq/EYqFfD8pTvAbSvhHnzBKQR7LV++p9BilKVhRV5wcjoOlYI9ys0e6+eWsTEud8fetrzjyW1HmkupDW5VjzgHAI6c3fA71Xt7abQ+vwyrmJPiE9ArJ6e1Tm/MKg6outllMJjKU660pS3DhtSVE7jIyD0yc7HIqDXPxA6U+KVJAwQDkbdq4uJqK2vCCnVkO/sgZH1zmk5UFDJ3xsSBXZSFNu8q07jbrmiQ44gKbStQSsglOdjjpQhTXhJGsUrVXyV7jxlGXFcRb/n1KTGMg/cDhSQQDhSQroFFJOwprmwlWe9lUZKzDcKjHcX+snOCPqk5SfcVHluucqElR8gwn/D7UtjSpD7LMdbylIaUpTaSdkk9fzoQta/CLcbk5o3UaG3ctsXBlSG+gJWg82/rtV9yUJ+TdSl0AlvmWHz936/T3qjvgylpd0Reo7raAI81oBQTurKFEZNWPLubwKYjzaFqSnClJBVnfoR3H8qEJ1dVcQWFsPKW2gFKst/3mcf90f0pg4t8PoPEOyrbcKYdyjJ/83zjjKSf9msDqg/u6jvmX2h5EuO8HD4SUqIIQevt6iu8jnzQbcSkN5C/KQpWBtvQurE0PhLf3LzcG9TK/wBErLanAi63OVnwhncJaA/vlqGClKc+pxSzVfF42PTqtD8JLe9pqw5/tFxUofpG4q6Fbix9wH0T0G2R0rVHGPQls1/pluzy3VR7jHUXYD6SShhw9QsZwUnG/cdaxXq/SFy09cptsu8RUWbGOCg/dWOyknuk9QaFxRViS7yqc/vHFKPOpRyST1J7nNLm1J8RoAZx6k4GTTf8u628EtJ5t9x7+9KPHCGvCUo46bihClGn5CWZGHFjzbeox61dnBjVU+23hqNGlraadWgDk8ycg/rI6Y369RVAxpVvkuxxEjvRFIYSh3mc5vFcGeZY2GAf2e2KubgrFIvMafHUy+20cqSpeCOmevc9c70IWqNWr0vdLw3Fu4ZZlsLS5HeJ5VA7EDP4D8KiPxFWy2P2aJep7ktqKhwNOOR0hQQo7oKu+M5GR7U9cQdPIvUVm5RGk/MeEErKQSojGAofnTppJhufoJq03FpuVhlUZ5t3cL5TgZ9D0oQsj3yzs3d1SI0eNeG0DK5MNZ8VCepykjJx08w/GpHwW0ZZIq52oGbkibKYcLTTZQUuMo5ckrbO+T02yPQ144gcNpdrmTbnpAvux2ytb0ZC/t4WM83N3Uj0UPxxULtGvpdrklc1SpqmhyqUXOV7A9HBvn65HahCJ443m13K4CMwwBIYWVF3lCSkfsK75HXrVdQHFTFpbSVOnmAS2gbk56Vb2lLboLVmq5FydKGn3U86odwc5GfEPVeQfN/lyOv4VD+MFuuNvujUNr+zwWUH5NtKEtJbQTk8oAB/PP1NCFZ+juMlsg26HZ37U/JdgMFvzKKA6AnY4PXr7Yqxvhqvbl/1XqmW7bocRbjDZQtlGCpBUByk9+2SRWQprRaixbvCMkMKCWXlOLCi3ICfMkHrgjcZ7EjtWjvg6vjs7UF4jqXypRbErU2BvkOpGc/jQhaYWwrxm/CQ2kJX0PUe42qEfFqB/qIuJ6n5yL0/6wVOY8ptweGOZKinmBP7/aoT8USkf6k7ipY5kiVFJ/8AeDevcYy4Lo7r5/XWG4Fk42J2ptUgp6jpVlybGu4pQqOBy9wOopqvujZkVKS4wtGRkKxsa2EemOnjzH3ThlV0jMsUIiDLvoBVr8MJRafbG5CxynFQL5N6FFeYMILW5jDigcpA9KkvDl55ia3ltXNzjAp58OxPrzmN47hX9JDobADvKsLX9sU9HU8lI5Wzg77AEVSl8QGJJ5cZBrRV+sl7vFvcVBtstxspypSm8J29zgVRGrbcqO+sOlCFgkKHNnBpprQE1P0kEt/ZMdbjDmBzVFFuFbhJ2rwspz1oLSlKsc+fwr2ltLgw2FFQGd6+bEuJwVkSSi0KwTkUqjhtQypW/wBK8thop5Qg8/uquNPrZcSpshJQcg46GpIjsxlem8JTBmSrZPblwwfFaUFoVjOCKWxIFwvbkyYgt+KhCn3QVBJIzvgd+vQUjfkOSlKfUrmWokrPue9FRpKo8hJ35Qd/erjC1rsOJ2qZrgCA7kKcaf4TalvlkXdGPlmUkZZaec5Vv/5RUQkxXoLzkSWhTT7RKVIIwQRWptNag03e7LbrnGvMGA1FYb+ZZcd5VMlIAOAevTO3rVAcaLjarxr+4zrMo/LOOYSr9vAAKvx61asVoom72K5Yrxxt3MKjsVxaUbDACcjA69qcbctyOpCQ2pSlDIO4Iz3FIbawfKXScA+UHcn2p4kuuM2zlSpKJKV48v3kjr1qWsCBuK8RdsqX61V4vDCOooKVsSEg56jIIoUU8hcrgzJUs5La0LJPXZWP50Ku6u8mYOHGQFLfJc9pHsEsvyUt2JT/AIQWI6EbKGQDnGag6rot9zxTzF71q47Db/03Z9T2tlpDr67SpxlCh1UhaVbe+Aaop6Wtp0pCEpIPTlp5q9sxTlucAYTXVJdkgHjCPL8mPJS62VocSoKSRsQeua83q5XC5TXZk1br0h48y3FdVH1NJpc16QUvZUOwFBLilozzKPrvSB8wkJDTwk7pM5AKRLTIcPKW1flT7puyyZCwoRnVe4QTRNsjvPyE45jk1oHg/YZcBPzxkvtNcmccxAPvVijSazM7+cdsqerWaTvcofHK7Hp5SS2UvOp6lB8o+tVdqaa4p5Qz3q4eMOrriZTsNFwfLAH3AraqPucpb7ilLUVH3q7q1xza208E+yn1CXDNoKa31rKs70QVqKtzShxxIGChJx6iuJS1ylaxg9sVgJMudwVnnDle4r/gYWoZxuBS9mauQpXiKJKu5pnWErOA4an/AAm4W6t4hSyjTTDS47KkiVLeXyNR8nACieqsb8oya9x2ns4zwvTZCOPCY7Jpi7aivca02SA/OnylcrLLKck+57ADuTsKvZ/T0TgTZGEKcauWv7g35X0ALat6DkFDQ6lw7Dn/AC9avrReirBwg0h4cGC/JnrT/a7itr7SSoDPLt9xHoM+5zUD1ai2XmBO1i6lmC7IirNxvD2PDt6D5UpbBHnWQAAE7ntjeqjrQc/09lH1cu4VG6HuF1f1Fc37/dHobAjqcuMxw85YAUCCodSoqASlOcknan2PxF1LqLVcedAE2FYbYnwYcVCyfDbJAU69jZa1frE7dhtVe6gvEK8AWy0NuwbFGXzoDpHjTHO7z3qr0SNkjYdzVy8LtYafsmkpFiatkWVMdZQCTjmlKVvyjv5cdO9PKMRJEhGcdlertJO7CI1voHR+p7orwkG0zZCEOsT4bYLL/NsS4xnY82xUg+h5aiNu4Kaxtt6bhy4KX4zjvKifHPOwB6nun6KApNG1XqFV8ZmDCvAdWhAaSOZlJIBSANgOh39Patl8Jbw1LsEWLNeEqaUg85QEr5SOigNqvzNNANtMblXen0x1g3OEwaMguWidbbPGBMREVba9vvAJ/mazjx+V8vfXIjAw0Duc9/StvP6eiBSpsUfLyUoUlH7G/fFYi432TU1p1TJe1bZ3GIr7p8GU0OZl4HpyL6Z36Hf2pX/yEc4e48EgKCe6ydpK1X8MRSOAWk8DH9lX/wDNXVhNupW8UJ+6AcnPtvVdfDckNcB9JJRzLSYqgnb/AHq+tWJEQkeOsqClBBG+25rMO7lIysD8frUmLra4TTFWhhDvnWwnKQknb6kjP1qp7gwXtQSYumlzpTDq1NxeZnDzqD2KU58xGxAqe8SZku63KXEuSuUx1uNoSzu2EpWTgqO5Vv39elMHC+6Wqy6xS5es+A62Wm3sZ8BZ6Lx+72zmuIUNPgxoc5mfGf8AmuVAjKI5Q2rmyrmB33GRTel7xEcjiUZ5ubmx5unTPpV1fEI5pCStqJaHUrmwmwlyfy8iZAOSEcvXbcBW/wCAqorPZrjcYVxlwIDkpm3x/mJakb+A1zBPOR1xkgfjQuJH9i+6lskM8ysc6jsn64GcUuscZfKuUtAVHQ4Gyo9MnJH8KS3G2T4DrCJ0dyMp9hElrnH32lDKVD2IrtoUpD2ySQdljtj3/GhC198GSVI0/qdCU82JjBCCdlDw1VdaILU1xtSkqSEEJC0Kxjvgj6bVTnwZx30aav8AJdbcbQuWyWSRgLSEK6Z6+lXe+oeH46FlnABUAcZPfPvQhRPVeqLTo3UlqizUpixrz4iDLB8sdxJTjnHoec5UOnfapmmJhtSE+cKOSvm8qzjbHqOhrOfxW3Jz5bSDkpnwkuJlhSSn0Le9eOBXGxqziNpLVcnNsUoNwZqzkxc9ELP/AEee/wCr9KELQa2pa1FDqwpP3NgUjr/Sodxe0Lbte2H5B51Ea7Rwr5KbjJQevIv1Qf3dR3qwVqQ42XkgjGMDOeYHGFCkAWp0rDpTy8xGSnKh9KEL5/at09cdPXh+1XOGuJNjrKXW1Hr6KB7g9QR1qGveKXwkkq9D2Nb94ycMoPEK0pba5GbxHSRCmgYBxk+Gv1Qf/Cd/asX6p07Nstzl2q4w3I02MrkeZWndJ9R6g9Qe4OaEKO29/leBIVuQNz61YulL/Ltshl6O8hKhjOd/z/E1WjzDreW8KB74/dTpZ0z1KUGGH3kgYcUkZ5BkDc9hmhC29priI87ZbdIbktuyEs5UhI2Kk9U56b1Z9hmwbnb03a3pUhmQclGfurGygcdxWFrCq/mzSbJ+kosJCSHuVb4HPscAcuSTv0981e/wvX9+NMmWS4agjPtyG0mNG5DzBxP3lAnuQd/X8KEKxOJdvYhKXe4TjsSW8jkTIa7K75x2I/A96zNqXRUO8aiLUdbNuuyjlcZscrEs9ignZtw/sHY9sdK11co8iTJdtM1JMeS3lh4I/u1p9R27EfjUSuVvtsSFIEywRpT0VPM8OTBUE9x/GhCxPeG3oUhcaS25HW2opW2tJCkkHoQafdO3ubJhqtV1jLmWySkmOJCeYJWASEpOco5umQRv2q8NRnSmt7wzFvFtt0JAbHy92ff8N5Bz9xxBPnQPXOR+6kN+07ZbVBaAgNuokgpjLhLKm18p2UlW+ff0oQqMVYobqlu2aQppDy/DEWYpPLn2c2B/HFXP8JcOVF13qJuYw5AdNsTytcpxjxU7DPbHeojef0fcnXJMYNIuI3kRHEBBkuJOMo7BRGSU/XHXFWL8Jd3mSZl4jSnghuLHCkx3U7NYcA5E56DrtQhaNbdS1AQ6SlASrIycd++PWq/+KR9A4JXTzEgyYmMHOxdFSJqQ+0642rLjToCkHkA58qP4d+1Qj4mm3U8Cr146llPjxAhR2x9sP317YcOC9DvlU5w4k2VLUdVwdSFqwg5A2HrtVtXi5adas5aFuakIWgkLcRlO3p71jiNdZEVRQHTgHY5q3OHWuW1xv0Vd5bXyyh5XFgnk29q3ukxNnwQe3jK0enEOcFNbkbJqOxqhphW+PLbJS1hAH0Bx61XDFnvNju6S1HQ2rmylTaAc/Q1ZNqsdsmzhNizhIZyFJDeANvXv+FPi7hDcWiIiGFOgqCXCndOOnXrWrZO2udrG5H38LUGNmQcKOuP3t+Ky7NkSQzIRhTbiyR+AqndcWcNS30BASEqONu1aMizlvoW3IZRIaT/hwU/0qI8T9Kx7jCcudsQpLgH2jOc7e1EM0byYZG4Dv6fZeJ2NmYWEcrLNya8F3lCe/X1rjMdxbC3U/dTgHffen++2h9DyyEkjPcUyBt1pXLhXN0rC3dOfWnO9vCxM8DopCCF4Uz9gl0EA9MCiktqUCQM46+1e0qd8QpKd69L5wFYBSTscUvLWu5ChOMLy24prI7KFKUhhbJKwfEJ6g7YpEEnAzRqVkJKSfpXY3479kNdxygfEQSELUEH3pRCUFLwpHOew9TXj5R9UUSBgoUopAChnPXp1pTa2kJP2rnJg5FTV2PMgC9sBLsJ805OhsyXGpbKgpSSlKwAeXOxyDTrbrbGf1THhxJiXUPKCUOY2OdsH8+tRdTTz8nDAwlXc1MdLWueqYzKYbGYwyXSMBPuad19zxtI7HumMJLhtIU611ao1r0dqO1xXGHG4qgjmZOUFQwTg/XNCkt1YaTw9vQbdU6PB53FkY5l825xQqbU2ZezPPAUl5oLm59lIuF2oLbpvVLlwuRV8u7EW0UpTklRxgfu/fVO6hhw7ndpS4zQguPOKWhlZ8qST90H+FWLpmXZ41xhyryGvkSzlwuAlIJTt096Qatu2gr3qRqBFWuPFdVh2aG+UIJ6EA9s43NPtUZAZi5/8wH4Ta90pHcnuqkdbftclcaYypJGym1jpXhbamXAsAqbV0IqSXKWxAnuW2+Qn5zTC/DHOvldQB+yrft0zkdKnXCaw6Jv9yXanpAnRZoCWm33vl5UJzssD7ro6A8pyR2rKPjYwkA9uf/SQGMA4BTfwnsTU+Ux4gUlS3AEkitE6mTH05poMts5BG/J22qLREXLhiy7Au2lbOlMdXMzISpxSZCeygSdvp2qv+InGCJc1vNO6eAaOwLU1aP3YIq2bG/af5B5VvqYAPhV/ruaZdxdUrqVHtjFQl5I3H76dJd2tk59a3G5rQycAKSvb91JVmzqaC27gtLvdDjBAH4jP8KX37jLByHBUrEzZDkFNbrYSSVdu1Jlcyjjf2qS2rTtwv1xYt9kLF1nST9lGYX9qs4zgJIG+BV/8JvhhnBljUXEWFISzstuyxlfar/65Q+4P8IyT6is3YcAlzyFTXCThTeNdShMecNr06y4ESbm6jyk/9G0P9o4egA2HfFXzovU16iXRvRmgtHpiWeC9yJL6TytA4C35Ctgpw9cnoBgCram3q26fbYiCzqjMwwlMSO3G+zZSOyU4wnqPfrmk0X9L6hW7AtrHy6HFhTy88qT+sVLI27EEZxtiqBflV8qQXW/3FuXLisXJuJFiDnlSH9m220451k7jG+w7571CZz9r4oW6RFm2yJK0syVLgRXEKZelPJSR4wWkgJz6EHH51G9bX6z60vqNM2G+pm2S2K8SdFjZSqc8g/eccOAGU9t8dTmkt44uaWsjPyMdTF6uScNiPAViHHAGMF7GVe4Rt71JDA97gGjlemMLjgKAXXhXZbnIctWk7yqHdUkFdvl5kNNn9n5lseXt99IHvUFf0zfrYpTUqRbbcFKLZkv3BpRBHUp5Coj8BUw4h3LVGoLThl5q3WlwDMK3oDDCyNsqA3WfdRNQPT2nFJuLaJTrTbJI5ys9B+FbGhpltzg0+U4gqykhqs/gTpmzSbosTr0iW6Bnlix3Fpx7qIA6/XpV+cP5Vrtt4ctZk3J+YE4SVoS0koP6wwTkVFdMWW0aZsbMnSkxt+S80HHQ6rk5hj9XO1SNu4wojQut3tbjb0dkKDrgwCo9gr0q7bHVZ0mklvbHY5/Ccui/hbM5HZefiH4u27TNpOnnrXImKkN+YszywtA6feCSc1THD/jtY7coWm82G/3SwqbLbsGXdUS2TnuEONjp2HMKiPG3UVt1dd3ZrEFTEtGQ7l8q8RI6EA9PpVfWX5JvmL7TgPsvGKT6hpbIIwwDBxk/lI7ldsZ2NX0t0QNO/wChlqOlGUM2JTAdhtNggJQolWN9+pO1PURQ5XQSAAknfp0qv/h8UyrgbpQshYbMQlIUrJ/vFVYUc+GgryAAMnPT3NZI8HCTFfPDXK0/p+7NQ3EORnpLjymwdlEE55c+2elV1IabeecKUKLQPTO4rc1ub4F8S9UXSOnT0F+9x1rS4khTPzIGxW0UnlX+45qmuM+ldF2G5rRpnQ8SW00rDjRushEhO2SFNHGcf4Sem+K4hZxukiW8w3CkElLKR4RcByU7kfhuT+NN6UyUsOKZDvlGHig4AScDf2zVrP6/tEpuJbdScPrRKiW6MuPCw68iRGByUgrKyVpSo55FbbkbVDnL229JLbFrtLLSUlThRDGU7bjckkZ96ELzb3P9INNItMhbZuNqQpcFTigkux91LZyepSfMke6x6UhjfKRWytTrZecPLyJ2AGNj7n+GKWL1fcIklt2FGtbLjZBQ6LazlJHp5OtKZWtr5eZIfL7USWQUumLGabS+T1UQE4So9yNj7UIWlvgrZmSdJagckeIEfOsiMtwHlJDashJO2Ae3qavdDT7jiS62hHKcKBHp3ql/ginXCfpDVDM2XJfbiy2FMtqc2b5goq5R0GTuavxtlDpXnyhaeVJz60IWWfjUy1D0kyVKwPnCnn2OMtVmtD/MBzLBUnp3rT/x2RQhnSQQPIlmTv8AtEqb3rJnMpLuBVuANx6lIwBaj+GrjQmG4xozWkrltpARAnrUcxjnZCz3R6H9X6VqufARy/YtIWpQ2KFbLSR1BHXrmvl5HkuNKBB6Vqf4XeOZgtR9Ea0l5t6/s7dPcVvFJ6NrJ/2Z6A/q99uhNDjlq69nstHsRHwv7PkaaAxk77561C+M3CmFr+zf2d6LF1BFaPykxSOVLiM/3Th9PQ9j7VZ8xjkHIlPKCnYpOxGKjDkqU9LCENlLLPnPMMrPUEbfhgVUUSwTxB0tctMXKZZ50uOZsdfK+03nmBx16dMEVDnHWGEISzLkkkfagJ5Rv1HXf8a3hxq4XwOINlEmEGomoWEYjyXBgPjfDLp/DZW/L9KxdqLTMm13l+3ToymJkZZbkMPDCkK7ihCe+Ed10vEvDa77EnyGMco5JAb5Fb4OAk5FSqPq39HTheLNp21syWHC+l9TjriyMnY+YAd9sVUBC4b4UlXhkHBA6iptDmv2Z9jlXBmMuIBSptwLS83knlUNiM77HBoQtb/DnxQXxDamwL23FYvcIB1sM5Sl5nYFQBPUHGfYinXjfYL/AC4Ue52G5MxW2yEzmXGSoPDICVeUZ2PX8DWVdC3LVOhda2+9N6ensrZWXEsOsLCXW1AcyRgb5Srb8DW6bZLh3e0RZzSXfk7iyFIQ4gpWARulQP3SNx9RQhZCuPD+5Ju5i3iI+9IdSVtLjIWoEZ2ySNj7fWu6buF602w6w226/bFAh+FISrzb45k9ML2xzAj8elTfjZDvVqW+IdxuHzMNSlNJakFOWuqds5IxucUxSuIc2Rpy136LOnQ5fKuNOhqdKm+cYCXEBQII2+oIPrQuhRTUGkI9wkPXPTDDsmKyC7LhqJMthOASoD/aJ/xJ3HcCrB+Fy9xZqrjGVAbTOZZby6nAUpsL3CtvMdxvnO1R7SvGDUFr+ZL1ygzZ7IV4DbkJpJBPUkgZ26YB3z7VY3CbVlq1NFnTI9jt1l1Bt8ymEyEB1BOywfc4z74IoXFP7iGJj7zUNQUhlRcKiSOTbOQM5Peox8RJ/SvAW5JQtAUl6LvnuHOmfX2pzdWhDrst9SIih9n4jbwC3cgkAp3823fGaJ13YYepOGNys4ukO0mV4CkypawGvESocoVjHLnYZ/jXWnBBXQsE3GM6295k4zXiM84y6ORXKQfWp1rXhnxBtL/IbHKuMY58OXbv7Ww4B+ytvI/A71GHdK6nYQFS9NXlnPRRhODP7q09OcNALDymUTxxhPuntYTLapIaeU2odSDVwcPdaQby+xGnhHj84KHD61nCTbLmx53IMtA/xsqH8RTnYJFwhS23GmZAIO+EGtXV1Y2P4U7f1TupqsjSGSDIWt9SNyIkrwYq/sFJKkgDt3pnUlxDvMzJIwMlJGUnPUU1aSvt1vNn+VlRJKltIBDhaO4+uN6NW54bJ2c2ACk7gA5pjHCYvQ4jIWkYzAHKJudgsV3QpidHRHfUfI+2NiT6iqv1pw5n2tSn0oDrHUOtjI/H0qzBLYU4EqUMYGRnqfWnJi5sxY6hJKXGt0lJ3z6bVM9uRh3qHt/pR2KrJRhyzLMgLtbnOG0OnruMiuJukdcR1qXamXCoYS6klKkH+B/Grdv9itdzeUpITGWpRx05d6jF00BNEdXy7Xjt/tNeb+FU7OkuBzA4AexSSxpMsZJj7KuH7e4llMpoBbKv1h2PoaSsR/EcKirlA3OasW26LvrFvfYRb5joeOAgR1HGO/SvVn4UayuAUliyykoJ3U4jwx/4sUjsaRs2u7Z78julj9OkGDhVuhLi3MIzkd6kmmbBJuctDXhuLUegAyTVzaM4AzHFpdutwhx0J+8ltXir/JO376sCfD0Rw1iBhpT0qe4jKVBkZHuSTgVJTqQRvGTvf7DkfqVYqUWtdl5yfZVvZOHMa2xBcb+6mGyjdKD99f0FRvW2rYzShDtjSI8do4CUnc+5Pc0p1pquzXV2Q7PlXWS8lGI4LyUtpOfu4SOn0NRK4Xe1Bxtdus8IeIylK/GSXVJX1KgVH+VXrsjgCwYB9lPaeG+lilFslrl8Jb3JJyFIKf30K9yZT0jhjeH1JQhJbSgBCQlI3x0FCqWo7gWAn+UKjc4Lc+ybL6pLmh4ryBuqMk/QgD+lVmXlgHfB71ZdlKJehYbboUpAQpLmOuAT0/Cq/nMwPHWlt1xICuik5q1rbZJIYZge7VPqLS5rHg9wE4Km/pi0csk5mw0ANr7uNDblPqU9j6bdqW6ZgISvxXVcuBzBQ3xSHTtnemyU/LOsuKHRBcCVH8DUodjpgW7kWhSFuZykpwQPWlkDHOw96qxtJG4qUTOKklOnk6cv/jX2zqSApLi+WRHPq05v0/xZBqE6m0W5KtKtQaUuSb5ZgftilHLJhZ7PtDJT/mGUn1pgfaVKk+CXEjmOEqJ/dS3Qdo1tL1c1D0ZFuL11CgB8pnYdfOr7oT6821L7UoAOOGqGaTP4UQU2EDlBPNncVMeG/C/VWuC5Jt8dEK0sH+03WaS3GZH+bGVK9EpBNartnBrSkEIv/E5qJc7kpoPKtMJIKErH3sKThTg9unbepNqnS921hFjRbQ0LbZG20qhNBHgMtJyPLybFKgPY9etIZpGbsNPCoOLc4BVOacf0zwkhOI0RH/SWoXmw27epjX2igrqGG+jaTnqfMcb1ePA25XKRw+cm3aQ67IkS3FrLhVzAY7nr19KJsXBq02p8LfnOSH1I5HHVo3z6o7A++Cc9MVOYECx6Us6kB8MQWyVuPzH/ACg+pUrYCqzy0jA7qNxGMBeEtXJ5taojqlcyisl5XMMnqBkHAx2qnOP/ABNZ0ra5VglxmWrfLjqalIbHhS7io9fC5CPCbG4U4ep2APWieK/xQaX062/C0WE6iue6Uv4KYbR9c9XCPbb3rIOvtVXjWt8c1BfZS5M55IS65gJTt0CQNkgDsK9RQ+XLjG+Us1HrV25wlWm2xGrFZyc/IQyeVfoXVnzun/McDsBTfZn+R1KW3G3PQE4/LNMRbSU5SckdRXsJ5Fp8wP0q9XmMbgcKZjy05Vs2G7r8MMTWnXGP1QVYAPY56damGitHvXu7JeQnljlfMtQ6AA9KqDSs2c1JbSwtXIT90nI/Kta8G34TtgQ45A+VeXkFbe6VYPXHY19JgvGKgZo289lsNPsN6Bft5CkcbTaW7J8vKZDjHN5MDlISfSobxD1T/olaP0Pbp6ZK1JwpDyQsAemOlXFeI6pNgUpDjavsspWlW6TisW8SZUpm9SGpLqlOpcIyoEEil+j7LZfLOeG+PuuQz7mOlf4THqGXbrlMW+uCiFIO/NHyG1H3Sen4flTChKmniFgFBOxG9Hl1k8ynXCVZ2260RFfSiUrmbC0Y+6aq6oY3scWpNaIcCV9B/hwQlXAzSIIHL8kT1/3i6sh5TYhvc5CUpaVknsMGq5+HjB4DaRcTn/1M47/7RVTsgqtkvxUpUPBWcHofKa+du+opAe6+e9yu0yy6xuT9tnlLCX1oPIkALbJO/L0yAetSq08Q3Lk5G07rq2SbxbltJMG5lATPjtnCUqDhwHQR1ST+O1QXUb7MmNc4sSFGZUqSXStGVEIGRgEnYZPTFNttukmNYLjHcuzzcdIRyMKyrnWDsEZHkABUTgivCFPOJ+kbropxu8NTmLvGkALYmmEFhCVJOAvnB5Tg4GfTI6CqTuOyllTaUqBwfDOwNPsnV9/auKJpuj63S2lshR50+GP1FIVkKT/hII3pDdH4VwkHkjtQX15OEE+CsY7DfkJ32yR9K6gqOuqKgVKHaldkWEvJwAFA82/TFE3GM9FeLahy8wBGe49aLt7axJBwcdDg0Li258CxTLs+p1eEhA8WPu33ylex+laJVEKJChy5Ctxt0rPHwFNra0tqaQnlUPnGBjpt4aq0pHfcfDawAEKQCQOx+vehCyr8fiQhnSCAnq3J/i3WPHWz4pNbH/8AKCj7XRuckckrv/1dY9fdCeZBQCSdlVfrgFvKnjAxyis9MU4wZhaG/L0xvTcjejDkYxVoDjKnAyFr/wCFrjYhxqNoLWcwlkgN2u4PK3R2DKz6fsk/T0rUDtsZ8UuKTnmGCM7H0NfK2BLLShknrt7VsH4ZOPrcxuLovW8wJeHK1b7i6dlDoG3T2PYKP41Sngx6gq74yOQrzuKG2XGmFuNpBWcpAGQTkj37VVHFrhpb9eQFSobjcbUEdBSxJWMfMJAyEO429eVXb6dLqvtuQ6l3w2UlavvFQG4xjb3waYDAVDYScoQ0jlSorJJUMYPSqahXzzvlim224So8+K8zIjuFDra04KFA4wRTGI0hvCvCVyc2ArG2fTNbp4ycN4utrIp22eEjUTCR4bhRypkIHRpwnv1AV2Ox2rHlys8+FPeg3BtcJ9K1IU2+koKVgnKTnoaEJ509IvciO245dJpVHQSw6qWvDO2+N/Lt6VoD4aeKjCHEaNv0uQl2UvMV+Q7zjxMfdKlHI5u3bNZj04iR84srktMs8hKjIc5EEj9XI/WPYd6lVkm/JXmPLS0HkIKSkgDCVAbEY98UIWyuKum7dJjsX2bGCywgxniNlJQo7FPbIPr61nSe1AVepWmhcXBaZT6XG3PDypCsqAcCe3oRnvWjuG2oUcSeGMhqUVNTFsqiSFjHmVy7OD8cZ9xWO2Zl509frqosOJeaWtiUlxvmBUFFISDg4yR0yM70LoTU9bpVv1chqS0su+MWVNkYDh6DA9PQ9K0H8NNuiGy3VvwEGShQSpZPmTg55fp+8VQTmvJS9YQ5T8FgPMFMbIb3SBsMjocflWhfhxmP4u6H0NtlxKZBLQODvgHHY7jbpXEKy7jb7dcWkOltqOpJHI4hAzzjpn6e/Wq/48LdTwYvrEwBvMiIhOE7KyseYexqeOxPEmKkJfUUk8xa7H1I6VEviaTz8D5zhQlsfMQwVbZ/vO9e4/qC6FkbR2u9Y8O7wJmmrtIiIUftY5PMy6PRSDsfr196sjUnHt3WMMKvFpdDgThfyFwdjOtnuUEHlUPZQzVMXFlfiFIXzA++abloDJyeZKhWhgjDcOIV+MbeVMbxqETHT4F8vQYIwhE54uFI9Mg4P5UxOXK4ocJauLih/hcNNDkkOYCuUe4FekpVkY3+lMhfccNb4Vgzl3AVwcLNSXdqfH8S4zOTmAWkvqwR6da0HcrdcI6G51ruDhS6ApTZUFA++9ZH0henYchtAyCk7mtXcJdSM6gsoiTFpXIaT5s7ZFaa07qVmWIxkDhy1FabfVDmHJb3SO4Xa9W2OqU+hp9CFeYfLo5kj16VCZ3FaZHlliSIciOT5FmIhJx6YIq+osOA+09CcQlYWDnPp6VnLi5p+3wNQvQ2WkeGo5AT2rukGvckdG6MbgOPZTwvFgEMaNw91K7Tqv8ASrK/k5duK1D7ioraVfnijReblb1lKrk5Gb5sqUhKOU/kBVS2/TtysN8jJeQ44y7yrb32Uk+9Tm+2KXcllxt1TaRsGgglAHYUybUgBG8AAqaEZaS8YKl1ivIl3IIkakkzVPDlbjx3F5znqe2amL0aPa5IU5Hkz3VAEuSleRA2O2+9VtpzS10tjHzba2YjZxhxaghTp74J7VLLfp+5aqfaXP1BFe8JISGW3MhP/Gk96GDflrxsHfj/AEoZomfUT6U08RuIl0QP0dpRttoKPIp2OMjPpmqfummNVyue5XpucttR5i6tKiD+PpWt7PpjTGn4GHXIrzoG/NjAP0qB60mJWy/+jJ3KhAP2aHMJJ+lGnahDuEdeLjyTnlV4XQynDWnA/dZllWVySS2lh55SvKnkQdv3VGZtpubUrlbjPJ5SRlQ5d/xqxNQ6hurbrjKn3SndIAWdvfFQO4l6c8FOIVlR7Zya86wwF/AwT7JXqDGNd6VPH21xeBspt1PK74iEK3zklWaFJtVBULg9FikkFyS3t9ATQqjqWGyhp8AKpcHrA9gEh0K8lzSDjJ6tunH4ioWooXNdZfilWHDuhWCN6mnBmEm5GdCceCMNh1Pvjb+YqVW7ROlE3IuXO6S1hY8RxDKEJKSf1cnc1dsZn0+Hb3HdW5mGSrE4eOFC7ELEwgmU9Ojo5c+VpKyT6dRUq0xp5jW612eyTL9cFEbAWvnbYJ25vE5wEAe5x7VZaNG8LrDZjfbjYJUljGGG575Kn1EbEISQOX603vceL1bLeLdpqx6QtkRGyGyHEgDp90YGaQyvsFpEbUuc6TGGhOGhPhlssKaZGstRquiUK8sKD9kk/wCdZOfwTj61oGz6bs1ptKYVrt7lugJIJi29HhheO61Y5lfiaygvibxsvGRYpFmZSokZt7TIP5qyajWon+Pc1YN2m6qUgjOWnzyY/wDZnFJn6dZkdh5VN1eVx5K3DIn2OzxRMnuWy2ciSEuynUIUkfVRzvUMvXGrhzCt0q5NX39KNxOUPfo9lT3KScDJ2T196wZqSLqH53/zoxcedAxzSUrJ275VSW23u42dqTGYWosSmi0+0oZSsH29R2NdGlsY7+ISvPyzWn1LSGvPixlvsuMaM0w3HOcCVcV+IfqG04HvuTWdtd6+1jrWX4+p79MuODlLS14aR/lQMJH5Ughy240oPqZQ4CPuk+Un3H8qIneAtwvNN8qT+qTnBqQ0owz0FBjbjIKRMFsLC3wSn0H0ov5h5MZUYK+yUsLKff1o5aOceTG46UncaWBjB2qpIxwHCjcMLylKiMgjPpShlkhYCutJuRQGd6e9OwHprqShBVgjNTUK7rEwjA5K9QMMjw0Kb8ObEqXKZQEklasVp3SUY21LEKGQlpICSCMj1P1qv+CmlQ3EF2lKS0hOyCr95qydUXS16b07JuKAVOc2Gs7ZNfQLjg1rKcQzj+62rGthibCO57ojifrm22izfolxBfU6Cl1AVjAJ6j0rLGuXZoeMht1T8Uk8niHm29KV6z1G/OmPPvOlTi1EqqMxr2lxtUOWCtlfvuD6iuzR1KURrB2Hnz91RtTwNYYB/X7pqjz4zzhS8PBUO43BpxYaUt3xGvtGyNyg5xSO82gBv5qGQ4jO5HXHuKTW5x1l4FC1oWO6TishYdPBujmGfv7pC8vYC14X0g+H8LPALSZa2KYGQAOuFqqX3KR/+XLmtCchEJ07/wCQ7VEvh0SpzgHpFxayVGDuRt1WqpVqJDrelLyI/hJcVBe5CtWEFXIcc2dgKyTvqKWHusGps8YMRb3pmUtdxQhRctpb8UNrwr7qlDC8jflO47c21Vg+8XZTjLyVN+XGBt09R61O5jV0sSZDEr5thx5PMGz5W1K/aChsduhGaRQG4t6johXRaS8QoR5jaPtW1Y2Q4P10+/UddxtXFxVs8slWACCkbAj99HMoffaKgU4Qjm3V2o+52qTCuZivjz8/ISVbZpPKZdiylRneXKFfq9Pr9KEIuQ4+Wg0pXOjIIB6AgdqMtySrlIWMKJ5gR/Ci5CfLnc4VvnapVpmyiIhiVdm0rU6seFAUoocWkjZbhG6Eenc+w3oQtc/Aayo6I1KvwXUNuz20JWRhKuVvflPfGd60kwyhhpLbSQlAGEgdAKz98E9zTL0pqJK+fxWZyEqbSkJZQCg4DYGwHtWg0L5kgp6e9CFk/wD8oSvD+jkYwA1LV+9uscvYK62H/wCUJGZ2j/TwJf8A8TdY/dRg1frjMasRjIXuIw7IcDTKCtZ6ADrXtxhxlRS4kpUOoxXmKtTTiVoUQQdiKcbrOkXB4SZRC3SACrGM4GKaQxsMZJ7q41oLfum3GFU4QHVIUACQobg96SoRzn1pT4RyBivTIdwK6I9wWvvhh43meiNonWsgc4Aat1xcVur0acJ/8KvwNaHvK4zSEh5sbZxvgnHp718zbLK8F5JUc4OOtfQDgVcZV24P6bvE95ydMUwtBecHMrCXFJG/0AGfaklqDpuS6RmwpY1IdcuCEOsrZbCcglOFDJ39vT8qzR8Yi4Z4sx2H3nPBEJgyAhseQkfeHqceta5DQde51q5kqOMbnII3BrM3xp2yyp1VBltpdbubsZKF75QtA6fQj2qqo1ntUcy2f0XCkNJLmTzAY8RI3A/dmlltXPtKEMKZUBL3bWEDlKenMD9aZXUGKo+RQUk8itxtv29KdItwfiB1KH/FcILLh5uZHKcY9c9PbFCFeHw76xm6YubbDz61xzMbTKaXnAbcwkrA9QSk/h70m+IbSF9k8bL1Etjnh2t9TU15Kl8raQtI5lkd8Kz09agfDCc5O1WzCQrxDM8OMkgYIWclOAPQgVZvxhOKb4hQAhGXxZ2RK5HDuvKsBSe46Y+ma4uqlJFkctWp2xNW068zISVJbw54icggpxnJNaL+GVm3vr1JdI0tSZDqSgR1qyEt82UnPrnas6P3JoeHIcQ9+k0KPiPo5QlaMbHBGebPer2+ECV8wrUoWyAn5ZtKQCRzebqff99dXFeDhEmQXPFT9mAFpScAnpt7VC/iYdEvgFdkIbUnkeik7b/3v8PepuhhtlaG8lZXlG2+4yckUw8fISf9Rd5RyJUpZZOT384r3H9QXW918/ZbbkRYJCgkjIPrRHzIcH2p5vrTje5CnG0ND7iM4/nSFVtlKtCrmlnMVLgaU5kbKIyB+VP2OIB28hMGkgcJKWkrVsRine1ORUr8GU0fCIxzJO4PrTEhYA64NK2pQ8Pl5cq7GpqdhrHbl7ikDXZUuRBFvjKehKYmtuYIWOqPYjsamnDa+T7TdGJOFskLAUDsFD0qqY5lhxHKooAParY4YSWVXCGy6+FoK/t23gC2R6gVu9JsNlY4bcDHb3Wh0uUOlwBgey0hbp709piVFbWhCh5vQmuzND268ym5txyp1CudW3WlUSRHbZZVHBLRA5eToBRGs9Tx9P2Jcp5wJKxyNpB8yj7CkAM3VDYBgnj7qcySh+IuMpiubDFwv/ykRltMaEnww7jb86LtV4s0Sa/FaUgsR0lTzxx5lD9UepqqtVcQ5Atao0UFnnO4QcrV3yTUXsL14uDmGWVpSoebmVyj99aSPS9zCyZ+MDt/kphhm8RSHJ+yXayv991Nqp10urbjpVyNN5wlCc7bU7WzWS9KQfk4awl1Y+2dBBUo+3pXL/YkWZCET7s14ryAtaIiecp9itWADUVnyNPMHDcNL7o6rkPqcOfonlT/ABph/wBP0gxoy379l10ja7TsOc+/b+icbrr273QFtUp0NjolPemmRdbyoJX4ckFXTYgV2LdbYgeAJS2ipBP2LSUBB64zuT+dMM79I3VBT4rrnLsklSlHH415fYEUe2MD9EulsyEZacn7JylMXOY0JIaKcq5SrmSASB656+1Nht1wTJUVJSkNgEkLCjv6YpslMXWFAMN52R8rz+IEEkJ5umceuK86WaLt0joQ86lxTmCE9Me9ZexYfPYaHNwSUqklMkjQ4YKmnFN7w9JWWKDstxSz/wBlIH86FIOLai3JtkI/7GLzn6qP/ChVXVnZtOx4UV45ncm7g5cVRtUtI5seMhTf4kZ/lU2ut3tlkvJuU1mVMkoJ8GP4nIxt3Xjc/Sqf0pMVEvEWSFcvI6k5/GrG4lRfEbRITvynP1Bq3oj/AJjTng8lqsVHl9Nw74SXVnFC83aaqQvwW8jCEcvMlA9AD0FRSZq+9ylnmkNp/wArKE/yponJCXMZ370kINZ23clLto4A9kplmeTjKe06kvYRym4uBOegwBT3aeIup7WAY1zJ2xhaQrb8RUHJOeXFeygoAyNsVXjvSt8rwJ5B2KsaFxZ1FHnomc0d1xIKSFt+VQ9CM4IpuumsYVymLeuFljILhyr5YBv9xBFQlJOQrBOKDrn2qVEZAPSp/wDlZgMkj+ik+dlx3UsiytLOPFUiO8E8vlQ4nv8AVJH8K8ymtPSWSiKFtOc2eYv7Y9MFOf31H5z0d19LjQ8PmA5kgYCT3x7Uldy24MHNenahwQ5oP6Lhse4Ckr+mHQw08w+26hxIIKFpUR7EAkg00TLZJjuchWhXfrj+NI1LdASpJIB6EV6XOnISAp9wj9lRyP31Ulmgd2YR+FHI+PwML0uO+B/cq/jVjcG2FG7x0KjBwqVgZGcH1/Cojpa5ONzErcisvjpg5SfzSRWr+EkmxjT7c2RptDb6k8gcLgKiB6HGfz/On2kRiFptNBPjCa6VEA7rDnHhO1mLfhIioIQ22kpSQnuPpVQ8bNWKkT1W5p4eDG2wDspWKvC9v6Qt9pXKVKXb1OJ8gedKUk/UZrKPEiIpVwelMFxxtayeZLiXRv7ppvXsBrXzhvIHGf7prYnLYy8DlQmfMW84olQwaSxXWDLb+ZKvCyObk649qJebBKsrwfcYotDDivu4V+NYmxblkk3HlZJ8jnOyVJLDPZj3EA/axVKwUK7po+9QG2JyVRgFR3fM364Pb61HYyHm1gKQrNPr7zy4cdtYICQcZHSmrbPWpOZI3kdlbbJvhLXBfRD4csJ4C6PbJAJgdP8AtKqR60IRoXUKnEFYRbZHl9fs1VHfh0H/AKCNHk/eNuTv/wBpVSTX6scP9QkZB/Rkj9zZrEnulBXzoj3y6wuSNGlc0ZKeYxHgHmRnf7qth+GKEKdZ7i5KWlDlknspC0rYKlx/DxhROTzoIJzkc3XoAKIlqBjyH3loLjzXMSTgj2qKR5K4spModUnpjII3BH5GuLimlqukMyGot1bZXEUsJbnhoupSM7hQH3kHPTqO2KaNZWJ4OGTGTGIKPES1HUFICDvlB/WAz06jvTO/Mas17W5ZZxlRQoKbddZ5fEBAOFNnI2ORjfpTzMmxJam1RHm4MvBccjhR8HPYJJ3Cuux29DQhJ9FRokaLJ1RdWBJYhLDEOOr7siWoEoCvVCACtX0SP1qTW26zpdwlvyXFSXnV87rzmCV+pyauLiHpG02vgtoNdy8S2TrlGlzhICeZlb61IwHUjplCUgLBOO4PWqMS09DkrZdbKF9j1BHYg9x70IW1fgPWF6Y1UtShkz2dvT7M1pMK37Hfesx/AsWv9D9ULaBSTPZ2I6/Zn0rScdwkAE5PrjAPvQhZa/8AKDAqmaO5TnLMof8AibrH8hC0OlKsjetgf+UHUA5o5Y2+zlH97dZMmqSsNrxuR60ypt3NwrMAyEmYScbDNOTjCVRwCcHFJGuu1LUHLe/Wn1Vg2kJnCwEEFJ4rCivGNgaXyUBtGw3AFdiAJJyNs12UUqyB+VXo4msjVtkYazKRMJUVjG2+a+g/wsoA4B6XzvzNOnJ/65dfPyKgheSRX0M+FpIPADSoPX5Zz/5q6ymoj1JDZ+pTt2EOclCinz8wA6ZrJ/xi+NK4k/LNoUrw4LKkYbJ5cgnOfTatgBOT5hg+/esd/GHcZUDii41FWlKn4MfHhq82wOyh/ClirLP86w3du5JjracQVNocJ+9hJAUCe4GN/pQMaAzIlw3ZzfkyUPs+ZKlDJGM4yD/SiZr8hmcuWlbvzCiUrW5uVFQwoHPXqa9OT3kKjonIZkxUpCVISgBYA/ZUB1FCFYPwv2j9NcaLDHCyW4r5nSFZ2Q20CvJPbflH41KNSXyza/46Xu+TYMu4WRtw8rcd3k8VpnCEEKIIAJGdtznbep7ozQrfCj4fdT62SXmtQXi3BthTqMORWnMBKMdlHm5j6bDtVJ8Nf9FGrz8pdpEr5WTEUwl3xA0ESD0yc7JP3cnoTk0ITvqLUUC5zkMIstoYjx+ZtuM0xhRSCQAVfeKsZ8xJ3qz/AIW7ZEhazva47chmLMtfittOqCiAHU7ZHpnv71X2vdI2GzW5Nzsl1LrjKQZcdtxCyySAchaO4wU9Ou9Wf8Lj1vXerwWQ044IOUOBaitbZWnAO+MdOu+aF3KtpbA+dO68c2c79fbtvSDjciXL4J3VlkFLpU0n1wnnGf3VJpRShrn5QSsFW42INRXjNcv0XwivUtQwkBpCUpPcqwK9x/UF0HlfPy/tiG8606crCiBTEZDykFAWfDznlztTzqtTzsxa1oIKtwKboEB988rbKlE7dKcDfIdrFaGXcNSJKFLVgZp8sdvU44FchXjsKnGhOFepr6pKmLU8ho/7V1PIn8zVrWLQentKxVSL5cGHXkf7OPvy/wDaO1OtO01sbw+Q8+yZVqmDucquTpt9bDb0poR4xAwQncmnvTmnLtdZMb/RqySXElfIl4JIQrHXc7VJNXcUISrZ+hrTbopjMnZ58BS/wHSnb4a9QXN/V7Ua4SnFQlEqYQrOOY9gkbCtILjo2OkY0AjKaxzAElvcK2NG6Vu1mtzTWpJ0Zrw05PdQPoB3pg4o2yy3SFJetjK7hcojfMG5JP3fVtAIBq47/Yp1/cQthluMlI5Q46d8eyRUL1Xw+0NaXUX3WupZaBH8yAmR4KeYegT5iazlbVQ6brPcd/s0fsoY9RaX73E7vYLHVynNuSMN+PzjZSVkNgH0ATv+ZqQaS07ry8k/oOyXJTJ6uoaLSP8Avqx/GrduPFvgfpm4yHrHpRc+ZzFQkCIgFavULcyf3VGb/wDEzcpgWbHp+HDI+4uQovrSfXfYfgKeHWLcj8Rx7T//AEf8Lx83JvLm8H7rts+HvXV5fL8642yGkDKwp1Tyx/3RjP41KrV8PWi7ejn1drJWU7lCFtxwf+8Sao7VfFjiHd2yLhfrmlLg2QhwtIx7BOKiDKZM1C5EyUrlz5luL2P4nc1XkdemcWvmxn2H+SoXyPe45ctZO2D4ftPwlojSNNyZfZU2at/p/lz+6iYup4ERlTthvHDuMynJwhhTXKkdCVFO59qyk7Iiw2QthsSVftEYSPw7/jXoTnLm02iS4UJ6JSdkj6CvLKUf0OkLnffkL1GWt9OclX9r/iPp+XZ/k5jlr1PNdSeVEBIZYa/zKWASfoKrq16hmSpgiN6dtVrgq5cpYZyokdMrJJ/Kq9vNpMQp5VFSFjmQrsfepNw4iqacLz+cE5BI7DrVzTqrhaDHtxjlS12vM4a4dk2cV7qJeqZPlSkNJQ0AOgwP65oVFtUS/m7tLk5yHHVKH0zQrI6lfebDi33Sm1OXSuKbYKsOD61cTbgu2k4zhHMos8h+qdv5VSzCsLFWhw2nePapEAkFTR8RA9jsf5U4+DbQFgwu7OGFc0aQbzGfIUIuSAiQoYwQelIiBjHLv61K75ZH5F8XHjNqcWs8yUpGSe9R6dGVGdKHBhQ2I7iqupUpIpnZHGVWsQuY4kjyk0UEPg8vMBuR1px1BKt8taFwInywDaQpPNnmUBufx9Kb2wsZU2opry42UoByDt60uDnNjLccFVg4taW+ErtsyLGZeTIhJfUseVRURyGkcjwXCpSUKSewrjQzkr6ZpZcoKYzbTqHA6lxAVkDGCe1cxJJDgjgI5c37BJVmKYY+8l5J+oUP5UWhCVoBUpQ/DavCwPSnBU2H+hUQ0QkiRzlS3ydyOyR7VA0BzjuUYAJ5XmLCfmIWiNyrLTanVb4wlPU0lZbW+54SlpBHqa9xvEb8yFEHHanPT9uVMkggZ3q1Xqm1I1jR3UscRlcGjuVMtA6Oly7hGQlrmS5hXMCCAM9TWm7ZCbaix4UZA5GWwgD1x1qA8NrazZ7clx1PLIdT1xuBnYVI9S6iZs9heUXCH3klCR/E1vJK2wNrQjgf3WyiriFgY1Vvx2u8tM35BbTjTMcYQFDrnuKomZMeU6otuLT7g4qZ324Xi8XL9GoceeCiQhP3tz2FNlz0hfbQrN0t7kXmGUh5PLkfjSnWGyy7YouA3g/lI9Rc6d+Gdgowm4P5w8EPA/tpyfz60Y25BcWCpK2Dnqk5H5UZNabT1DIPsqkyGYpPneSPoCayThIx20kH8pNhwOE5RY/iL5o8tC/QE4NSdT0w2Jlp9RKmHDyJUB36796hjZtzR3U+o9uUAVKtMzbcgFt1MtwOjlCVOAJB9SMVfjla6FzfP2KstcNhC+gXw/gngXpBeCD+jkk4G/3lVJNVLKdF3xbQQtaLe+pIWkLSryKIyD1HtTNwIUhzgtpItI5G1W1vCTvjrT9qx1MbS96eWx4yEQXlLb5uXxEhBJGe2fWsm7uUqI5Xz4Q9Bv7Mx1enLYl5uPzrSzztpBB3VgKwPoB+FRe7RbO614TMJ1lwDzFuSVJ/Ig1PRrXSMGPLZb0xcIYkthJLchl0hHplSBnfFQ7Ul6srksvQrjcU842Q/CQnl2xjKDg/lXEKHt20reS3zuhOdjyjH8qUyrSguFuLLUvmwlAUwUlZPbYnenqPbo19SwzaJolz3V8io2Sk4x9/cABO++TtiptZbDceHi2r6i0x75e0ZVEcCkvwYSxnC9ifGdHUD7g9+wuLSPErSVsa4UwtC6ludlhssWyOLE5LeDa0SG2glaVFQAAUonfO3pWaJHCzXj8VLMCwvXy2ZUpIgSGZD8c7ZUORRynp7H2NKePM2VqaJpPUE3UEq4OyLT4Mr5wlChJacUlzy9B1T07YquGCLTPbesV2fbXyDK2iWloVjdOx3HuDQhbP+EvR9+0TYb/B1FAdjLflR3oy1pKfFQWjvg7gjoQdwau5h4AhIPMkHGSnGPaqI+FDWV41To67sXeXLlCDKaaaVKdLixlGT5upGRV4NqU0kknnGcbbUIWbP/KAIC29IqUR/dysAfVusiOr8ifXpWvfjzlOphaSQkoIUiSVZSCQQUYwfxrIK0laef0JpjUyWnCtQZxwj22lmP4ySCMnmAO496UQXCo8pPX1pvQogYyfTalEYlKwrsKawSYcMK9E/BynmGQXOXqn0zXl8BKicnJ7CuRjyOBSTgdRRNxdT4p5T+NOXODYspiXARrsUnxBtnNfQ34WRjgFpUHb+zuf/NXXz7s3ya5CBIU6hP7SMHH4V9CPhxMdngXplMVx1bXy6+VTqQlRHiK6gVlNS+pILX1KxSU83XOelYt+NCfIi8aW3o6ghUe3x1oWkDKSCSM/jWx/EXnbcZ2PcVkj4s9O3C98XnU26Rb/AB3IEdPgvuFpRGDvzqHIc/5qVqqs53qRJ/TD81+T82844XSpY2WTuTj6mrm+FXhmdW31vW+pY5Njtr+Yjakbz5KTkADuhJ3PqRj1r3wo+HTUl5vvj66jKtVjYIUpCXkqenf4EFJISk91flvWqb3BfsOh5S7DCjQpkC3uos0JhGUtlKDyDl6HJA/40IVJ/FDxYtsefJ0B4H6RUIxTOUHMNtPrwUjP7SNj7ZxWWX0KQ8OdYJznHXP/AAp//wBC9fXhcu7XC0SC++svPvSn22ytRJ5lErUM79acbDwyvt7W6ym76djLjMKfWgXBL7qWUjK1BDQUTgb4G9CFG7PeLigJhMTFtMtvqfaQfuhwgBW3fIAz9K0R8HPyw1bd1tAguWzlUlW4z4qDnP8AKqTgWHRceayyq/XW8OqcKVM2+GGMYG55nT0/7PrWi/hTbtX6Yu6bLYpEKEiLzePKkl51whadsYCcZ9B2FC6r1Tkl1hxJUBuk9ciq++JKA89wTuyWHUpSiVGcUog/dSvfp1qfQ4k5Q5ZTyXAHCrpgkH2ph40TLbbOEd3enpHyxKEEHuoq8oH416b3CAsdWKDpZ/w1uxpNylg9XCG2xt6DJ/fVkaWYtVjZDyodrtzA3U6hoFz/ALysnP0qlG7s3Amc8ceKlauZAJ7ehqTfoHXOtIXzpbbttoQOZVwmueDHQn27rPskE1r6ksTIslOIJGtblWBrPjBarchTNn5nld3HFZz+NV3za618y/NhRHE2ts5fnyVBiI17qcVgflk0ut7nDnQKB8zZJGqr+k8xlXRJbiM7bcjHVZ6HCvxx0qJcUOJ+pNaltie6mNbI+BGt0dIbYRjuUjbNezak/lG0fuvZneR7BSC3WnhpZI5l3S/ydSzmgCtiMkx4nP8AshxQ5ljbqE0gn8Zb7GzD0zHg6eiAcqUwGQHMe7qsqJ/KqsflvOjzOEpHRPYUW2rK871D86BhrOfyoTZIGGcK+9CcZNaR3mW5N+myYyz9olbpJOfc1PeJrq7nppm4FL8wL83M4ThAPvWc9IrR8whKic5GAK2RpS1FzSUZ65uNx46mh9o+5hPToM9fpWqjmhgiitbQDnxxlaCq9oiEp75WO9QMOomB9DOMHpikHgOPtFbcYsJzu6tWEiry4zy9L2mUoWu0CdMWjeRIHKynfqlsfeP+bb2qkXDMu85Laip1xSsJQkbewAFebuJHdRoI3eCqVuINfxnnwj0zIzMBSVrclPJwELcOUj6CmuQ6/JPiPPBZV29B9O1GuNIRNDL6uRlvIKsdTXlKYxeUlrmOfuE7fnSyRzn+k+OFTeS7grzHVyHCgV9+XtSma5DUwktFQdznAGAn2pAsOJIUMjB2r3yh0AZSVd8DFeBK5rS0BeQ7+VOltlfOspiyFnKFZbUrsO4qxJ7bds0W7LQAFNxuUH3Vt/Oq9sEHxZaQnqCBg1LuK8z5bS8C2pPmeVzq37JH9TT2CV9eg+V/fGE7qyGKpJI/vjCqKcvmKhQpPKVlw0K+W2H7pCcrHyHLkUg4VmpZw+uIg39hbisNOHwl+wVtURTS6C4UOJUk4INWdMtGvO2QeCpqspikDh4VqarYfjyUTYjim3mTjmQcEem9QO5F+VKU84S46tWVEnJJqyYrybvp+PL6qcb5HB6KGx/r+NRNFtXHffccbKig4T9a+o6tT+dayWP6XDJWkvV+ph7ezuUhssSGlxxE4lKynCB0Tze59KSXa2OR3MYQpG/KpCshQ+tO7dvW8eZ4lsDfJG9BEVDr6YyN++VKpW7S90QY5uPb/wBqi6sS0Nwo1LS2lhtIQUuDPMfX0pMpbq2w1zEpG4FTi+aZYZtvz6pccgoCgoPAqJ/Z5eoNRKKpyNJTIZaCig5SFJ5gT9KQ39PkgkAd2Pt7KnYrvidhyQhPKoFaTyjrihIS34n2RJQdxnrTtJkSVW75R1ltDanC4CUAHPQ/hTU420llJDvMsndITsB9aVTxiPgcqs9oHZLLeEOYSTVq8JtNKnXFr7EqaB5lqxgAD3qtdOrAWkMR0KdBGFLGcfh0rRHCO2zBZ3ZEpxZU75WU/qjucDtWx0NgjhM/nHBT7SIx9ZHZSJiGhalKdd+yb83KB0HXH4VUPE/VjciUthlklDeQkrXk/kMVPuJl9TZ7c5AYUA8799QOCBWdL7NVJkEnffemNy18pX6ufUeyYalbMMeAeSllo1HcoM9MuPLMZxlXOhSEgEGrO1hcWuJGjm9RlpSbvACWJ+CSHE4wlz29KpFJwskjIHapFpvV0myofbjoR4MhHhvNHotPoazVLUGl/wDHdwkFa0AS2U8FM10ieDzZ60zkb063eZ8w4taUqCVHKaazvWe1MxGY9Lsl8+0v9KMYAUoCn+EpCWg2nBVkb+lN1naiqbeckuFBSnLeE55j6e1HW5zL+E9Ca9xfwocnyutG1mfdfSr4e18nAvRvMd/0Y2P3mn7XbzrOk7qtLPMhcB9JVjIT9mcZHpTDwASDwL0fz43tbf8AE1KNRK//AC1dApPMn5J7ZQ2PkV1pG7uqRXzauUmXdLbIabYCGWx47vhsgAnOCo4GwyQNsDpTT8rZ2YfjXaat9458JiEASPTnWdh16DJ+lLtTzHJEYqjrDTShhbTXlGR0JA7elRu4yG121rLZQvGNhsRnqPQ5zXEJLIuD7YW1GUIzC9lNNEpCx/iPVX4miGnZTTuY7rrKk7p8JRTj6YrxIaS0pIW+09sFZbVkbjOM+vrQKgh0YUkgHynGAfzoQnudqu/TbLHgTrjJlIjPKcbEg+JgLA5sc3ukUitT5efwppHNnJUnIx+FImnPItBIVzoxvv0OaMtBKZgKDy5/hQhbL+DJ+InTOpzH8UD55kK8QA4Phnpj8avm2v8AM8QlxK0bp2V1I6n99Z4+Cze06jjOkBBmtKJG3+zNX88yIk5pxpWW1qz33PQ5oQqh+MuxG9p09Di5VJTHlLZRykheC2SAenNgE8vffFYxUkx33I7qcEHBz2Nbc+LXV120WnT0y0SEokPNv4S42lxtRC2yCUqBBxv6VlnVtws+sZBvrUJm1XjHNOjNn7GQru40P1Se6PxFNtMaXnaFcqNLjgKBqa5TkGuoPLuc0pksHnKh90nakqiQrG5FX3s6Z7K05u0p6iYdtxcB86D09qb3FKW5k7HNLdPuJC1MKKQFgiiXmiy8sFOcGmLvXE1yuP8AVG1w/VeoCyHUgDBJ7V9BvhtQs8CtLDnJ/siwCdjnxV18/I5bCkFIUTnat/8AwwqcXwL0sVjf5Zf/AM1dZrUfqSaz9Sn7MpoFuKtQD6U5GSckeo9arDiRw4hXbiNI17rW/Nw9K26KwRDW8UodWgZJc/w56AZKjVprjRXn0OvNIWts+RRG4rLnxRJvWp+MCtHyL3Hi2luE2/EZkP8AhoDpSSR6FSjsOb8MUuVZe+LHxRxW2DbuG8NOQnk/SctnlCNtvDaP7ir8qz5K1XedR3Nd01Fd7lPkKPmWqSoKV9PQewFJNX2E2W4pjeDNbUU5Als+HzHvynoRnOMUgZYfbUh0/ZqQRgetCE4xIn6QfUIspopbOT4yscu3f2px0vqu4aJ1RFukBlh19gYUhY8q2zsts47KSSDUfTJcaUtTILTiyrnUk45s9f50RIX1JOxHNjpvQu5U2vlv0yxrBp+FMdiW25IQ/HySrwmnOxUNwUqyD9D2rSPwkM3Ju73mPJDiY8aOlptKhkFQVuQfQjf3zWPUsxnnGcPrGQQ6hQ6HO2MdQa2d8IupRemZsR1gCbDiIakL286U4ShQGO4wD13HvQuK832/C84B99um9VR8WUSbK4IzIsBh2VJkXGG220ygqUtRd2AFW46lS143AIqr/innzbTwTuciBIWw6qTHb50HCglS8KAPbIzvXW90LInD5vStgu6HNQtIvN2QraFzf2WMR/0qh/eKH7I2HcmtPWi1yJtmRqa9FEtaWiu2RFICWI4xsso2AA7VjHSrKnNRxXVtBQLqQls7BZz1PomtYa31ZHu2in7DYXwVJjJTIW3+sAMcqfatLSrvla3aPP7JrXjc8cBZM4iTXpWqJzzssSlF5RLifuk57Uwz7i5NjsMLQgeCjkSoJAJGc7+tPOrrW7EmOAoUCCc5HWowlKiopSkk1NfEschZjuiyHMeQfK6GznAFOtmsU+5rV8ow4sNjmcWB5UD1UegH1pfZbNHYiC5Xl8sRzu00P7x76eg9zUt0vrKOzbp9p8FMeDLYU2EN7ebOQpR6qIx3q1Q01jyDKcE+FNWqscR1DhMkORE048h5lLc6U3vuD4ST/wDVVuRuKVxuuiWW57iXprT/ADIIQEpSnGwAGwqmH22lv4QsKSDvinqymMwMrQC2Tgjn6fhWoqQsM2HgbR2Tam8tkwcY8J7ubs3Us5LYDfjOnA5lBKfzNQ+4H9FLWEEpdQrAI2INOeoZICVMRVFLaCeTIwSOxPvUPuDjy3PtFFR65UaNavNjHpHPgrzqNkZzjn3RTjxUsqcVzFXvXhtxXOD3BpItR5s96MiunxPOnKaxHzJc/kpBvy5TKZd7Q7psRGYuJmxK8AcvqM9TmoulSc5CsmiFLT4m+eX2oxlALwSgkpPQ1cmuvsvbx24ViSw6Zwz4U84cxjKnbjJTjemvitcUytSPNIUC3FSGU4Pcdf3k1LNGpRZNOSbq6AORsqG3VXYfniqmvUlT8l11aiVOKKifc0516b5ajHB5PJTK9KYajIvJ5TW6cqJoV5UaFfNyclZcnlcTRzKsGiBRiDiusOCutOFbPBp9MxcmzuLHM4gus57qHUfiP4VcFk0XAvejnbgpXhOMSFMyScfZnGUL+h6fhWadIXR21XaNNYXyuMuBY98HpWrdOzIUy3yWIchDcXUELDeTsl3qj8Qrb8a+laVqMj6QZG7lpH9PK2ul2XPrBg7t/sqS1Q3GRKchtTWlIacKUrHcDvimeHZG5MgOrnFtBOFOEeUD6mld8Ah3JaExfGfCyjmcRjlIOD5fr60yXN11xYQqQtwpHm3wB7CnN6ZpO5zd2PyorkjTIS5ucJVKdtacMpL01zJABVyo/qabET0eG/ELIRt9mloAb+pPWvUCK22lUiQT/gQDufek4ZytThG2dyDvSSd0sgD8Y/0lsjnuw7GE0SEurWpZUpWepNJkI82PWnGYVpCkpSAgdq5bYi5D6QE96zLqplmDG90uMe520KacPLGJrsdLCFKkuL5cY2x61qK6Kt+itFtuvcqXm2cJBHQkfxqu/h306Gn1XaY0BGjo5gpQ2zUf4+a2Fzm/Lxl/YMkjY7E5rcOiawMr9mRjLvz7LVsaK8IHYDkqvNc6gduE915bhUVqJOT0qEuq51E+te5UguulSiSCd96OZfh/IKb8BRkc4KXObYJx0x9azGo3/nZjzgDss7ZsOsPLiUlDe2+9ElvzZAp3tzbSmzznr03rioyD93cVVNAuYHBRdDcAU33GY7JjssrSgJYRyoCUgbZz+NI1R3UcvOhSSoAjIxketLJbPKSAMYpZaWXJjqVSCpTbSdz1wBVA1XSzbT3UPSL37U3vAMspb7nc0bZz/aBgd6IuhUqUrlGBnalNnTh2q0v1lo7BRv8AqI9l9MOAI/8AQbo7I3Nqa/nT3qWSgWqbG5iAuG+Tg7g8isUycAgTwO0aD/8A4lqnPUjfiwZa0DJMV3GDgHynrSk91VK+cSg47HWy2CVqyncDqN8+1IL3p2TEjIXJcaQ6kDDHNlRGM9Bmp/oexQ56JzTreJDaVSEko5ghCSCSFDoe2/r603a9iuW51th2IIbD+XmFrGVLTnBUD6DChgemKEKq52zhQlvkSk7ZpOtS8hBBA9Kf5EFDylYUVbjcDtSFVtWSSEKznvQhNx23IA3xtS+KhlM5r5V1buwJUpHLv3AGd67+ipCicpIHvTrabQDFdeUpKVsHcE7kH+VCFqj4LApyx6nyjl/tjGSOv92ogZ960tDj+KjkkJTzKA5gD0rPXwTwHY2n7/IW2fCXOYKD6/ZkfzrScJACCeQZUeZXuaELMnx1W2W41pdbCVvNRmpS3OUZKUlTe/0rIjzxZkJKcitdfHm66y5pF1ham18koEg/4m9vpWRZ3M88t1WConJwMUypcDLe6tVx5CdrdFeun2UNtTz2CrkQMqIAycDvtvSEsLbcVzoyMda5ZJMyHOblQ3FtutKC0qQcFJHerNetEbWWlJOpLO20i5w/NdYDYwcf/qGx+wf1gPunfodtDG5kwG/gpqwtkbzwVWUTKJgWNwk5p0vUR5RTIQ2rkWM5wcUle+xWUoSArPcbipT+kGn9MstyG1L8PyZTtj0NWoIAWOjz91PFHljmfqmSzw4ZKDIdcCQdykfur6A/D0iG5wQ0x8mhbTHyyuUE77OL/nmvnzEWhMhaAFgA7ZFfQH4acf6g9K5wcxnOv/WrrKakPXwkVn6lO/B8NxSkOHJPRW9ZN+Lq2z5nEictgxVoRBjJc5Xkh1OUnqknOD2wK1mDhzlB3B71i/40WQeM85ZUBmBGxt1PIaWqsqzYm6ksrSIxU4/ESskx5Tfis7/4VbdNtsU7WKbp2THksNJatcyQAnw5Cssqwf1FKz4e/Y/nVb/pafDf8OPPkNIPlUEuHB/DvUktV8kz47bcmRCcebHhoEiOnBSSNwQPruem9C6pUOHN8ktS5USJzsss+MWyoAhPUqHqMdxkVCnHbdFW8JUdx1wIyzj7oJ282d/fA/hU90DxSTpO6FiVaFvQ1L3RFlqQ2P8AEEKChn3GOtSHiBqjhFrSAnxYz+nbwlJIlCESk7nCXPDJCuv3gPwoXFTDSVqWgoUOTmz07Gtb/BdFZYvGrFx3fHYDEZCVdCCckgjrsf4VmX/RS9M2j55hDN1twO0qA4l5A/zcvmSfZQFa8+EDSMux6DkaguKHWJV55VMtqJGGE7JUR2Kjk/THrQhXU+SgDG5Ku/pVX/FS1Ge4J3AylqS0mZGWRjdeHNh+NWo4QEeYZqo/jBUBwGuB6f22L/8AMr036gujusH3G4urnqeRhsE4SE7ADsBV2/DeWJ14SbjMQ0xgJS2o5KzVCvJPiH61P+Gl0h26bFfmPqbbacCiEdTjtW60Npc1zC7GQtHpIBdhxwCtH8T+C7urnvmbOpoEDCgUYH7qz1xI0Xb+Gbfytydal313zIjo3QwnspZ7k9k/nWzrRruzWPSdnfluhD92UBFaJ8ygf1jWMPiJnt3PX92k+ZWXyMk9cV7gmtTMeJAMMBwccnwpHvkc1xc0ensVVcm4vTXFLlLUtw9CT+6usuEYCTuab5GQ4R0oIWpCtlGs2248PO7lIxKc8p+hrShKudWPfGd6V2px5T+CskfWmKO+onzLp1gSg04CCDnYmn9C21zm84wrsEvI5TxLeLgOd1Edu1MlzbIwc5OOlPTzbkhPiIQnJH6nakjDLTzEiJIcDbw8zRI+8fTNNtQaZhj37K3YBf8Aqow4RzbUA+tDam07BX3veuSmXGXlNrSUkHvRYSo+/vWGfvDyMcpIcgoxonqaf9OQ/nJ7LKU9Vbn2pkiNKWvAHWrO4a2tLbqpbwCUJByo9ABuTWj+H6JnmDnfSOSmOnwGWQDwvXEuWi32CJZ2jyqd+0cH+EdP+faqllr5lbVJdb3c3S+SpectlXK0PRI2FRNZySaWfEV75mySOyj1Ox1piR27f0Xk0K4aFZrKVFCvQPTFea6K4CugpVHcKVDFXBwsva5dndsynVJfjnx4ys7+4H47/nVMtnBp+0xdn7Vc2JjCsKaWD9fUfjWk0HUPlbAJ7Jtpdv5eYOPbyrr4jMIuFvjamZbHNIWWpyUjAQ+AMn6KHm/Oq1ksto5lFYCiCcGrSgvsT7cthK0i33dsFKj0acB8p+oOx9jVc3a1vQpjseZkONrKVINfRp48sAbyPB+3/wBwtLehOA4DIKZI/OtZG6jnA3rsgK8UtpBSjON+tKx4bKz4fLgd8UneBKOZQwk9Mnc0mkj2sxlJizAwm+S0oyAMbKx+NS3SllUVoUGyoq9BuKatPxlLnNyJDfiNhWyf2qvC22m3R7dI1CiOIsRaEeEyF83KrG4yfcVc0mqyI9d479kw0um1xMrk9auu8fSPDeLZ4hCZEhoF0jY4NZm1PcFS31b5GdqnfErUrl0kKU4opR0Sknt2qr5KypwqqnrUvy0PQB5dy5Q6tYx/Cafyky0jOPWg0hSnUobHMo7AClESOZUlDKPvrISMnAyaNdjPRLipoEc7S8cyT3HoayIgJ9XhIAzPK9x2nWnS06ChQOCkjcU7MsYbStCkknO3pSRph6S8XnFKUonKlKO5NOMZC904JP8AKtLp8OBgjhMYIymubGeWVKSwpSQMFQGwp1VH/RmnvE+66+MfhTjAu9xhNOW2MpKY09SUPhSAeYA7delM2s5/jyvl2z5G/KAK9zRRVWyTZ57D9VOWRwsc/PPZR2c4Xyj7NKeVPLsOvvSyysqPMUjfNJMc2BTxYk8rmMgZT3rKiLeSSlBZnJX0c4CAp4HaPPf9EtZ/I1IHgEOqR17AdRimLgIObgno9APMBa2t+nrUrej8zp8iCjlG+d8/Ss87gkKge6q2+cMdBPXBV1chS2ZS1eZMeSW2zk7jAG46ZFM8/gtw9u62lz7ZPdUkqQhK5yjyD0T6Ab7dsmrQmw1IntSgoJQ2CeXl/WJry8wVRXPCXgqB5TjoT3ryhUeOCnDBxCW0We7gjqUXBW2ehzy70Inw+8PX2HXFwrw24NuUTiEk+23r3q15FtadZSHFuhTasbK5TjOT07H+BrqYTyphVyJ8NfmVlX38AFIx23z+efWurirAfD1w1TzNph3V53lzhc9QB9d8fX8qUW34feGaGipyy3RfMrkH9vXy4236VcMJGGs+EEE77KBx70raQlCeXOADkihCY9IaYsujLImzWOKtiGlwuedZcJOPU/SpRbVcyEhWc4yK8fLNuJwpAII/OlEVlSHQSQQNulCFl74/G8HSe2PspJ/8TdZIQQHsLG3etd/H8B4ukk56Myj+9usiltRe8w60301hyCFdqA54S1lt2JLakxFkBWeVQ/hS7S9/ueldQtXe0veHJZV0O6VpOykKHdJGxFctinWuXweXnaVzp5hkA0ZqBmA/HbnR1FuYtSvmWSkBIPXmTjt7dq00lXEeQnLoDs3BPmvYNru0BvWenI/gQ33OSdCCs/ISDvyf9WrcoPsR1FM0WYxJhphMN+CfA5HiTnxVgk83ttgfhSXS98XZpy/Ea+YgSmyxNilWA80SCR7KBwUnsQKOvltNiuDTsR75mBJSH4UnGA62TjcdlA5SodiDUFeXY/B7KKKQNckDTngvFK0k4ODjrX0D+GfI4B6TA3/syz+bq6wLIZDqPm0YKVEZHfNbz+HNwNcCNKFClDw4ilbDOcur7Ug1YYk47JXcAD+FYSCkzFYA3WMEHoaxz8bLaV8ZJKSvBXbo5Tv0OCK1yzJUZpwQk5HNn6Vkr4zGyvjSlTpCkG2x/YdFdfX1pQqSznKZaROSh9eORO6TuCR2yO1CamQ2wufGjuiKhwNqWnJQhWMgZ7Z329q8XZkiQSsDAGOpOfeiWJct2Cm3IWFRlu+KoBOFKOMeY9wOwPTf1oQlUEuTRypUErQCTnv3pc7EkFrxedltttICvFVyqHtgjfv09KOgRIoiMMW9Z+bBUZBXgbdQQQckAAbdcmk8xDqXSuUS446StJUc5Gcbfv8AyoQpNwofRK1W1paAyhUSeoKuE1ZUhUdtoqWqS2pOFN8rfNkEkHv6VtL4fNXat1uu83qfCbj6WW4U2Irb5HfDSoJAx+skJ/W9Tis9cBNI2rT3Cy98S9WEMW24OGEhAOHJEZBytpr/ABPLARn9lKqsL4VdZXrW/FrUN0uSW40ZqzJZgwWU8rMNkPJ5W0J6dOp70LvhabKCn1Od6pv4wlg8Bbkkc3knxM5GP9pVzNrB8uMj1qn/AIyvNwHuXL3mxN//AGldaeQgd1gZ0pS6STtTpo5+D+mWn7upSLaysLf5PvKSD0HuelNL7SyTgdTTZc5RSn5RpXlScqI7mtKy0K7A8+P3KZNm6TQ5Wlc+IUm76k/T8yWnLf2UGMk+VhsbJGO2B+ZpTrdy136xx57alfOpTh1fJs57/WqXYdUhYJJqdaYuTL0Uxne4wDTnStWFtvReMK7WumYdN6iz0NSpSm0EZxkZ70kUhXPyKThVSPUNtcYdLrZyM7EVHnQ5krWTzHue9ItQqGCQjCXTxdN2MLwnI6dR1pVHUofq5pAoKCs5NHxlqTuVdKpV5drlCx3KlVlvBh+ZBKVjv2pNeZ7chxLwxzJ6coxSJpmdIiLkNRlqZa/vHEp2Tn1NIH1kr5e9aKbVJRAIz2V+S0/p7T2S+4y0SmG0hk+I3kFRPUUTFiyHWXFNoPIkebHakzSlc3U705Qsk8oJCe/vVOH/AKqTLlA3+I7LkrsMNT0hDaU5Uo4z6VPNWyk2HSAiNEJflDwxjqED7x/l+NEaGtbZKZS0hIHc+nrUR4hXv9K3l1bZPgNfZtD/AAjv+PWtXZcNJ00tz6n/ANk6IFOqXeXKKzneZWBSQ17cJUo0Wa+YTPL3ElZh5ycrhoUDQqBRoUK4Old70IXoGj2V4WMUnFeknepo3bTkKRpwrW4W3kPMuWCSrZZ545J6L7j8f4096rZMmKZJTmQwOVeRutPYmqgtctyO+hxtxSFoUFAjqDV0Wy5t3qzN3JHKXQOSSgDor1+h619T+GNRbcg+Vf3HZbPSbQswmB3cD/7+ir5ezhVgAZ6UYhBmyUtISMdBijdRxVQ5yhnDavMg+3pUl4Y2dF0urDJJSFrHMcZwO5qZkBM5jf2HdV4oC+fpHwpjpPQTsi326W4jw2VrKcEfe6fupdxauSIMSNaYiQ2xHTkgd6tviRd7VpuwWuGltLb6GilhCB3x1NZu1vPU8X8uF1a1cxKutXaEz7LOuRhrc7R/ZPQ8dAyAbQOygOoJZlKUseuaa0eB4LiXAsrx5OXpn3pa+ypRUAVFR7UW7HbQyhQCvEOcg9Kyd5ss0rpHLHTbnvLnJPaGkrmpS4eVHcnapJMTa2mkkYW+rsk9PTeo802HEKwlQWfukH867bm3pE1thvdxagkcxwK81J/l2dPbnJ7ohk6bduM5T9ASFRVp6EGj3OVDQAHKdgMDevNojqMotuEAhRCt9tqnTVgZuDKi20AGmvEJyNgOua19Sr1Id54T2pUdPFkeFHptiuUDTTV9kISmO+ohpR6+Xvj8arua6VyFrG4z1qwta3GSqxIgeK54CFZQ2TsPoKiDCFN25yOuIgrcUFBZHmA9vY0h16GQyCAdhyqWpRASCJvhM6SRjalLD5QpJzykdDS6LaHXUjblA6mj12htJOVKJBzik8en2A3OEvZVmIzhTax8e+JNmtESzWnUr0WHEaDLDSI7RCEDoMlOfzqUWz4heKSY3MrUxeWDnzRmSf8A4aqt21RBG8RpOSRvvuKfuE1niytSiJck80V9BHMeqT6j3FVpNFex2SM5XH6c9p58qx7Txj4139+W5aLw/IaiMmRKKIDKgy0Duonk2FMd5+IbinHTli/sjCsc3yDJKtzv93/nFL5VouGm0XhcGS/HhPxy1IDasB5GcgH8QP31SOrLo48vkSUpSCcBIxVWTTI4oXSP8KCSq1jC5ys9v4heKD5Be1Y0g5z/AOoMD/6KNd+IPih4gUnWCEj2hs//AGVQnMtZySTXtKl4xnpSYdM+FQG32V7H4ieKQTy/6ZpT38sBkf8A0V4//EPxQCif9N3ycdojI/8AoqjUqUSQTXvGTtvXoMjPhdDWlXU58Q3FUgJTredgd0x2R/8ATRrHxFcV2vKnV0p33cZaP/0VSyCQMUa2eU829WGV2HwpWxtKn2uuJWq9cri/6VXNVxMXnDBcQkcgVjP3QOuBUXucjzIQ2WiEpxzITjNJFusqaBzhR7Y6UiU6QvzbimW9kDNrVa3CNuAnWHepcF9JYUkncHKAeu3epA5HRKjpkbAkbpH8ah7CStweGCcn0qaQmlsEOOjkTt5fwpxpLny7g/lv9kz01zpCWu5H9kySoK0EqCdvrUu4dItt8jS9H324R4DD6VP2+ZIVyoiygNsn9hYwlQ+h7V6nxW34pfbKSMbACoxMhErKkoOAM4qe/ppjB2KxcoGLlqPk2272u5ybZcobjCmHA26lf6iu2D3yNwR1G9b0+GtkI4HaYaXuDCUD9PFXWPdKTYerrEdL3pCjd4kcrsk5Ccur5NzFX+2kjJQTuCMDY4ravBa1qs3CjTcJ2S3JLcIfat7JUFKKh/GsRecd2HLMWM7sFODjiW5iEc3MpokLc9cg4H1rKPxjJcVxY5w0Sf0ZHSD2zg1rm4+ClIXglQOUgbZNZo+Ly0XJ64xdSsRCba7GbZMlO/huI2CVehPUf8KoKusszVKiy0ymnFtuNJ52iNylX40fdJKZElUiJAjxvEabbDaEgJ8qACc91HBJPcmir4xIWpx5ZLqynqNutIrPclRlqZc5VlSvIFjIScYzmhCdm4saMkzZCyJCUgoiEkLVzeue2M9N+lOWloErXGoYljbWzCbwt2VKWcNxI6fM68o9glIP1OB3phQl51weGyp9bi0tpQkczilk4CU9zn0qd68Zb4f6bOi4qgq+3JDcnUUhJB8NP3m4SSOyfvL9VYHRNCEfxT4jHU0+DabI25D0rp9tLFmikfqJwPFcHda8ZOemcVb/AMDhef19qWUtKUJdtfPhIwAfFT0FZojyPAiSUNpSoSWkJ3HmACgrY/gK0j8FMts6rvjbSVtoFoSTzncK8VGR9KELV8eQkKUSQTzY69D6VWPxhnPAW44AyZsTp/1gqfF7kW2cAhLieZKT2OevrVf/ABcLQngTPWoEo+fiYAHX7Sut+oLo7rCs1sMw1PZPiEeVPp71D5Iw6frUgu0pxTq/McHt6e1MDoJXmmtsgxtAVmU5aEUacrNILbwIPQ0gIAH1r1FUULBFVqshhlDsqONxY8FWeww/crSl1UdSmweXnA71E7pBIeU3jlx02qQaPv4iwnIz/Oplf3Ug96JnhLqSrv2zX0FzI7lfPlaFzWzxZ8qEvtFCyOtAIWlGSkhJ6GnGVFUh0rKTy53o66uR1Rmmo6l8hHMUK6BXfFZJ9LZuJ4wk5hxld01qCfZXlfKuDlcSUOtrHMhxPooHY17v0m0TWWXYcZUWTg+MkKygn1Hp9KZh5dsbilSC04lI8IBQG5z1r3DYe6Pou5H3XWyOczYey6w3kBJGCOhp9sFrcky20AHBO59qSwmAQMg5ztVh6ZgMwIC5kxXI20jxHVeg7JHuf51qtF0tpPUk+lvJTSjUEjsnwiNXz0WLTSYTJ5ZEtPKkDqlHc/j0/Oqimu8yqfdX3l273R+Y4cBRwhHZKR0H5VGVqySazfxFqnzk5x27BU9Ut9aTDew7Lya8nrXTXD0rLlKCudqFDpQryuICh3odK7QhAV6BrzQzXQcLucI5pZCgal+gdQGz3QKeyuI6PDfR6p9fqKhgOKVRXChQVTLT7b60rZGnkK3VsOgkD2nkK6tSWluYwG2lB1Kxzx3B0UD0/OpTwOgJjz1uvJKORIBz2wd6r3hjfUTG02Gc4AVHMRajjCv2M+/b3qy7bP8AkIkshBTJQghxI25x+2B6joofQ+tfWYrMWoQdZn1EYK3EOyy3rx9z3TFxi1S9dNRPvhxWGlcjaSdk49KgaZBm3JvzFQVgKx60g1RPU/KcOd+Y03WyYqLJQ+oAgb4z1qnLqbIZmwN+kYSue6OqGH6Rj9lZUrSsRNmavIlsZcWWhGP94SOpH51CL1GQh1SUjGBvTpO1e4/aWYq31qbYWpbTZAwgnqaRt3SHLgPFaU+OB5Rjr6mprE9WVhYHDJyR+FJZkrygtZgKOhQA5RsRXu0yGo9zbcfa8VrotJ70CjJIA9xivTUcJUlSj371mGxPc4FvhJQ12RhTXQ9sdn3hMWKgr8Q+XIz71Ytl0dqB66GEYz7OSErKAcEHpTZwclWO33iPPuktLDLaDny5JOKtXV/FiLam406yBqVbmMtuEeUqdV0Se+AK1k1qzVAhgbkEZyey2NaR1aMBozkZyeygXE7h2mA622UhCG2gp1a1ADm/GqkvojQ3VJW+lQRsAKk/EzibM1DLckLcIKhgNg+VA9B/Wqmmy1yVKU4SSd6WX9SbXgDZMOk84S7U9Ri2gNAL/JUoF/jsRy3GaSf8ah5qQs3gLlDnSFBexqNlw4CR0pQwhZTzjbFIv+YnmIAPZJP+QleQPZOVzkzIr5CByo7+9S/hheXH71BQ+lIQl4ZUBuM1H4S0zoCkP7uITgEjqKlXC20H9PQ0BHNzvDA+lNtPryvn6gd6CDn7K/WjldIHA+k91c3HgN2rRSi1y88xYSDnqnrWQ72oqlq+tal+JWQDDtMIKILbPMpP1rMF5w1cVEJB26GlGtREUWH3KoamwtYAkDeOXGMGuqbITzdK8eIrYdR1xR4HM3kCsowBwx7JOOUEN+IM7Z614WlSVUc2lQ37UepgFAUSD7VZEBeOO6kDMhJ2iSPej+QkiuDAPSl9viqkOAIBV3q1XgMhDPKmjYTwkxjuJGcbUSpg5ClDGakKGW2uYO+cY2welNc1QW5ygbA4FXp6LY25KmlgDRyjrb4bakKSkE5FTuQ22/HCnOUFSAQU9DVahSkuI8MnqM1ZsNseAy2vDh5QSoHHbpT7QpA8PZj2TzRCH72YSSCpbSw2vBTjoTmj5kQYICOoo9mA+p0Ja3KiB+dP9tiRI84Juy/BRnkKsZOT3x3rQCH0EOWijrnplr1XTPzUGexKjulh5l1LjTg2KVBWQfzGa+g/BvUVp1bw3t063OxvGabDcxlrYMv9Vjl7ZJ5h232rCOqlQ493TDSoyI/ij7QeUKHtU04La6k6D17IEJ5pEG5I+XW26r7IOZy2pXoObYnsFZ7V8816gA8uZ4WG1eqGSEtK29cm2/ljzFIAGRkZwfWozdmYUq0foi6xGZNvlNKakR3E7LTt+WPXsadNKaktGr7Am7WlYUlWUvskjxI7o+8hXuDnfoabroiQJLJaa5lkKHmX3xsPbtWUxjukayPxu4Vq0PM/SdvDk7TshX9meX5lMEnZt3+SuivrVG3S2hwuus8qQDnGMV9ELnHYmNu2u6QUTGX4yvGjOZKVtg/dIH4nOPSqS1LwWa0YbtreIUXG3xG0uWeI+Mllaz/ePg7KQ11H7R5c9DQhUHpN9eg0G7Sx4d9LRLKXEeeEhSfKQD0eWDseqEknqRiLT5r1zlKuD7y33VkqVzHJyTnvvS7VzkqdNdW4px0lall1w+Z1ROVLV/iJ3qNMuuNFSApSBnfloQptpdtdwZjW+Ig+JKe8Ic4y2nJwnJPQcxxk47VfvwaMS2dbamYkoKHGLYGnGlDlKVh9IUk+hBztWZdMXufabkmXAkLYfQCApOCCCCDkHY7GtS/BnZ58C+XqddpPLMuFtS4zFcJL6mi6k+OvPQKPTO6tz0oQtK2thmZLdDuCEJTzAnfP07VAfjCP/oDnAjZFwi7f+0qxLatAuUnseVO5xuQNziq8+L1ZPAS59DmbFH/7ldb3C6F8/wC5J+0OOhpucSkIO2TTjKWFuFB7Cm9SFFRFOZG+kYVt3ZFsNKd6b74rq2i0spVsRXpklGQK8rSrJUTUGxoaCByo8cJTFkLbUnzbCpBDddkN+VKl8gycDoKihyKtrgNqO02CfJevKUmM7HUhWWwrfGw3p3o9hxeWZ8K9SeS7aoJPcX5kqzim+Y1hDWMZPvTzqWU3InSHWwnlW4pSQBjAJ2pgBKlDrXdQcA8t7rlj6sKQQ9NTH7YiQqOoeJu2o9FCkLEFSH/DUncHFGW65TmAltLilIHRJOwqQWWMu4y+dQCSo5UQNgKbUqVa3sETSHeVbihjmDQwcpw0raPFeQ4tHOAcIHqaJ4lXpDYTYoboLbJ5pCx+u56fQU/X66MabsgLIAmPIKGE92091/0qoZ8grWoqJJV3NXviHUWUoPlIjz5VzULDa0XQZ3PdJpDhUrGdqTk56V1RzmvFfMpH7iSVl3OJK6TXM0KFQ5Ua4aFdoUIXM12uCu0IQoUKFCEBXtJ3rz3oCvbThegU4wJSmnEqQohQOxBq59KahGobcAtzlu0ZI5/V5I/W+oHUd6ottXKoEU7WS5yLfMalR3VNutqylQrT6FrL6Uw9vKc6XqLqsn2PdTbWlow4qcygBCjlSB+qf6VDXVKR5SMKzVr2yfF1LblS2UJS8E4lRx/8Q9j+6oPq2xOwXS40Cple6T6e1a3WKLJ4xcq8g9/smWpVQR14eWlRwHIKlLwfT1rqHSMBBOc0WpJBIIxiuIPIsEDp61j95BSIOKf7WypbyUrJA6kinZ2Gz8g7KGVNpcCAonoaj0e5LQ6g53HpRb0x5wKbCiEKOeUHatHDqEMUW0DJTGOeNjcYynJ2S8ygBpxQ+lEpuEpSFMF1YaUQSnPU+tENvo8Pl5jnIwTXA2VL8oJJ+6K8Osvfgg/ovBleexRMsLUpWATnGKJDAV1BFORZcbfU08nlKRuCOlEvKaGMbVTmrAkucojGDyUiTGAWSc4FLYYQpxLecA0nUrKic+Wj4RbEpJVuOu1RV2sa8BvuiINDgnVrljrCG05JG9W3wPgrkaxtw5dkgrO1Va2yFymVcp5VGtD/AA8W4OXh2aEeVpsIz6Vq4j0Ksz/GMD9VpKrNsMj89kzfFUhSLrDUlKQn5c7jrnP8KzFezzS+Y46Vqz4p2Wf7ItS2w6EKAGcnFZUvRClA7Ais/q/OmxH7f5SbVB/Dafsm4pSDkmvaVFIBT0rpEf5RYKVl/mHIoHYDvmiW1qSCg75rGB20/lIc4SrxyoDONvaj2HgNj+dNwUQT3FDxj2qZlos5K9tlwnhfhkZABpRCdLKFFJI7bU0MOnk8+fanJpSflsgb9803qT73bgrccmTkJweSj9FCaX0bucgbz5vrTc6pLvnxgAdqJJCjyLzgGj20ArSkHAJxip+q6XwvTn9Qo6AkMyW3EoS4T2UMirCjO+Iw0pScEDBx0B+lRW2weeU02OpOBtUwlsxoiWY7asu7FRxt/wA9K1OjV+gHE+VpNFjMWSniO0uHCTcEEjIylSvUHsKZNZPvytQMPRRyMOIStIScgHG/780+6jmIjaXiRs4dWkqUOw7Cu8MbnblyVxr5b48uM0ytaVq2WjbsaZWXbhjynduQPAj891V1/nPtzFIJPkVkZpPDSic8D4xbcxk53zUm1BFskqc8Wy4wgqJSFnJplbs7CZALUxKR2NZm7RmfITnIKy1qpK6Q85BU40FxA1PoG7t322vKW0twNyW1kltxWN0rH+IDOfr6Vs3h9rqzcQdMt3mzDlfbIMuIpQLkZf8ANJ3wehHvWFbYJEVMu3/PNvQrglKHeYA8iwcpXg+hJ3HYml2hr9rHh/rppdtS5HnMK5XELBLbrfcL7KQRvn6EVl9S0t8Z3YSS3UdGc4W8mbUh+c3L8xwpThx2OMEA9hXNSIjvwE22ZFTJiT0qakNOo5klBGCCK88N9bab1taXpFhmsOOx1csplOym1H9YA78h7H+dHaqgvyiyhl0ISnIXjIVv3yPSkJBHBS48LGfG/hNI0XcF3KCl2Tp113lZcVuuMr/onP8A6Vdx71RlyhLVI+waKuYgJCU756Yr6PTILEm3yrbPjMzYQaDD6XGiUupUNwfXtv2OKyzxu4enhv4Vy0qZEyFM5uS5OgFUHmOA2kdldQHDv6YNcQqctzbOl5gXNjsSb0P7uK4AtuLt95zfdwHog7DqfStF/CFcJ0zWuo7hNlLkTHrahbjzyslSi8nc5/hWWEx3I07mcJJzkk9d+9aR+D+Q69qq/g7pTaE42zj7dG9CFrC3oCbioObkp9dj65qCfF0AOAVywMf22LnHf7Sppb1NJw7HeA5VBJ5x90HqKhXxcA/6grlz74mxT/8AuV6Z9QXR3WAJP9/mk5UUK5knCs0plDL2cdaKUgE4p8GktGFeAy1eW2PsvGWofexjvXlwFxXKgbUao4ISRsPSldsTFccdS8vkyk8hx3qVkLXEMHCA0E4TYpnG6qUMPqbaKATjNHy2gywASlSiexpEDlWwry5pgfgd0YLClPMpwZxtXlLR59hR8RtRUE4O/pTu1a3FcpQgqJIHSmdehJZ5AViOF0nhJrTAcfeQ22glRO1WLDYh6fs6pkvdDY3AOC6vskf87UVYbXHtcJUuYsNhtPM84f1B6D1P8ahGs9RuXeWAnLcRrKWWvQep9z3rTPki0Stn/wDQj+icANoRb3fUeybdTXh+6TnZklXnWdgOiR2A9hUecWSaMkOFaielJya+Z3bTp3lziszPK6R2SgRXKGaHeqCroVyu0K4uLmaFdoUIQrh9qAzXaELma7QoUIQoUKFCF6CjXtCyDRYroqRjsL2CpBpy9SrVPZlxXOVaDuOyh3B9qtqJIt+o7MqVHQnlIw+xnzNK9R7ehqiW1lJzT/pu+y7RNblxHSlSdlJPRQ7gj0rX6BrxqO2ScsPcJ5pmpdD0ScsKddTWNyE+pSQS0r7qsfuNRxYWCQe3rVyw37bqOzrkREggj7eMTlTR9R7e9QDVNgdhL50JKmSfKrH7jTzV9IZJH8zVOWlWL+nho6sXLSou2vlVRmcfdotaC2vBGDXkZBrJBxYcFJslLG1qTgqTkn1pwta1CShWSod8dhTjpZ2xSoyo91Qpo4yHk9RjtimiXJaYfdRE5g3zEJJ6kU9ja2BrJi/IKuhvTDX7uE43F9hhbjra1OLUSAFDOBTC+6FqykY9aWW6HKuchLLCVKWo4GBSe6QJFvfLLqSlXvUF2WaZvVDcNXiYveN+PSk6lkbHr716jv8Ahugk5oh5SuQN4GfWi20qB5jsKSmZ4eMKpvIPCmOnJSnZrKHF4bB6npWqOBt4t6bM7EgsqbdI+1eJ3Ueu3pWRYM1t1bQQ3yLSOU46GtB8DpnyECY8/sgNZH1xW5qYuae5uc4wtTpsnXgfEeVGfiGvRmallO5OEAIGTmqYuEV+e2mS0ycAYJA2NTPihMNwvbqmsnxnSQDS20Xp7SkRuDcrXEkwniCpKh5h6kKG9d1Gq2c9B/DGAf1VW3C2aUtecNaMZVXojuttkrQcA77UonWWfHtzFxdjLRHfz4ayNlY64qwNY33S89JatFnat7KkgnDhWSrucn+FQ2/aiudxtkS1yHueLEBSykAAJGc1lrun1qzDl+cjjH+UrnrQwgjdnjx7pmeZjpgtuB4KdUSFN8pHKB0Oe+aSEAdKU26IZ01EUOobK9gpZwM9t6KkMORpCmHklK0qwQe1Z14LgHY47JaeRkDhHMuKeCEKSnCemBj86WvLQlryLGf2aSgNOPNNxiQVADzEDeiF8yX1IKs4ODVyOcxNI758qVr9oSgL5gSSealluBckpJJ9aQowDvSyCsoeSoDIq7VcN4LlLEfUFYWk4XzElt4/dbRk/WuyXgq6gg5BX1p9srNqhcPo10jXFDt1kuuNPRO7LYxhX4/zqHwnQ9dUJz+vvn619AilbtbjycLVwStYG484TrreWv5plgqP2TSUgegxn+dcs7hZssqX0UoBCKbNVuLkX97cEleNun4UtvS0Q7SzFQdwAV/U10P/AIskh7BWOsTNJIewUcuLpW6Tnc9frSN59aUpHNg0Li4FOAp7AZ+tJFK5uprK2LDnPOCs5NKdxwjTKcA2cIPpU2gcRw/oyTpu9RVySpCW2Jra+V5ttOcNk907naoA+pAACeuOtJSoY27daXSWXNODyFVdYcPKsXh/q5/RWoo1+0zcpTT7J/u3EgJdT+s2vfBSf+Paty8HeJVj4mWIz7fiLcmABPt6lZcYV6j9pB7H8DvXzWbdUkgg7VLNAa1vektTRb3ZJvy01g+VeMpWk9ULH6yT3BpXahZKNzeCqkjGu5C+j+pGfFtK46SrnKk8ykKAKRmotKtbci0zW7kyiVGl4YdjKHO242DgnB65H79+1JODfEax8UdPuPQx8jdYwT8/bioK5Tn76M/eQT0Pbod6mMltSlKQsHw1Jwg8vQg537fjSggg4KqkYKw7xs4UyNI3Vy42hS5+nVu+Gh87qjOH/ZOe/orofqKlHwiMlvVd+C0K8MWsJ5kpz1eRWmtR2yFKjPxJNtQ9FkA/MNqSnwnQRhWwPX+fSofovQdj0Y9d37a846iclKI6CTztt5BKM98Y2Pp1ri4pvag41FVFdR9qhZUkKJw4nrkZP0qF/FK8l74drkQB/wCuxk9c/wC0qUo8SSwykqVmOrZSgASk7kfuH5VD/iiStHw8XArBSTNi7e3iivTPqC63usLuj7Q5+lFhPMrAr3LJK1AUUyhwkrOwSK00ZyAMJg08BGupw2NsEdaQkqByNqXrPjAjO46e9EqZ8u9erDN59PZde3PISfK1ffyaPTyr+6hIo5hoKSUkHPY0shW9x14NtNla1HAAFSVaUkjhjldZE4qQ8PLbDm3RmPNc8JDqgnmOMJ36n2qxLzFsjFxkCzEpt8bdcp7YH1I9vT1qO6cszFthqlSnEt8qcuuq+62PQepqJ631SbjmFC5mYCD5U53cP7Svf27VtnWI9Hrtc8+vHb/JWmjmZQrAyDn290XrbUqriv5WLluC0fKnus/tH/naoW+6Vk+lB93mPWkxJr5nqWoyW5C957rKWrT537nIKNeTXTXKUnlUiUKFcrteVxcND3rtChCFCuUKELooVwdK7QhChQoUIQoUKFCEBXc1yhRlC9A0Y2sg0TXc+9SNcQvYdhSDT16l2qYiVEeKFpP4KHcH1FWpa7pbtSwCphCESeX7eIe/+JHt+8VR7ayk5zTjbbi/EfQ/HdU26g5SpJwQa1Oi6/JSdtPLfITjT9TdX9LuWnwpfqfTS2uaREBU1ncd01FVMKbUOZJFWTp3VcO9NBiaER5+Mc/RD319D/GlE3SMa4SSnnTEdJ6L2ST/ACrVWdKq6kz5mmfyEzl02OyOrWOQVWDqFIaynZNciNqWslew96lus9JXCw3FUR9AWlIB50bpUCMgg/zqPLbS1sNjSCSg6N+XdglctZ8T8PGFINKT7pAmszLOw140bz8xAP55po1BPkXF8vy1ALyckDakCpjjWQ2ojtt3pIouuq3Jx1r1Zvh0fSGUSWSWdMHheVBJ83XtvXvnaLe+CaJeODjOaNaZR8qt0uoCgoAIPU570lDzkgBUsnOE62S2vLbMvGG0nqe59BVw6Wn/ACekZBcA83lTvvnFU9ZpLxIa5j4Y3xmrBmXkJ0w3ECW0qHUgbmt/8PdMViWjjz+i0ujvZGxzh7KEarmlU4kObpO2KaZt5lS2UMvuqWEDCc0XdHvFlKKt9+9IloGcp6VkNU1GWSd5YeCkNiw973EHuvKnDnBP4V6Cisb59q8JRlYBVj617ZQPGCfvDPakbd7jyqgyV4S2rxE42yetOF9hqjvAPy2pLnICVIVzD6Zoh1Y8HwcDZWc0nWpRTg9KlIjYwtxnK6cNBCIzjpmuAnm617CMmhyVR2uUeEY3zK2zS6MS0Ae/b2pAg4NKkPZRg70wrODTkqWM4UysEpk2yQrxFB4ABKR6dzmi7GQbu0SrYr6/jTJZXvDU4CeUFJ70rtMlQnhQHNjfFbGpeDxHnunMVjOwlPzC0yb64+7u20SpR+lNl5mqkLcXzZJUTR5zFtT7nNhxxe4xuBUffkJKTv8AQVY1C302bTwTkqWxYIZtPnleX3BynO6qTB0KOP4V6bafkFYbQpeBk4HQVwsJCEFtXOtX3kgfdrJySPecjslLiTyhy53ztRDrXcdKVtJcUoJWkp5fajPCCx7mpDXEgXNm4JuCeVvNF85BBBPWlbqSOZOwAOKSPDlJFLpmlnZQuGFLdB6svOmL7EvVjmrhzmFZbdT0PqhQ6KSehB61vrgjxOsvEmwKdbQiHfIqB89AKs4/3jefvIJ/Loa+bLSy0UkK96l+hNXXXTt+iXi0TlwrhFVzMug9fVKh+sk9wetV5IhMMjuvBaH/AJX0VlQXxDfRHQkrwrkIVgjOex9P5V4itQhEajvqBThJIwML2PX39qjnB3ilbOJ+nViGGrfqGMgKnQFL2Ix/eN9ygn8R0PvK5djZlOIcCVNPgJV5d07dj699+tLXAtOCq5GDhMcPliTXWFhI8RXMjlSeXGcAHP3TuP8AjUR+Ktvl4DXEJWFIM+KRkb7uVOJMKZ8wku8rzKlgJUQAUHOxI7+n4VFPi7Z5OA8woGCZ8XYnP69eouXgIb3C+f8AIChJVt360cwUhYLpPJnevb6SFqUcb57UmWc9iK00eYxlMW+kZRsqQ145LCcJB2NdaPjnyjc0iQlSjy9amGk7G64UvuI5GuoKu/0FXtNgnvzbQOFNWY+d+0BKLLph9+AZRHKg7JJOMmpTaYdtslvXKmrDbYHmcI8yz+ykd6F3ukGxx0fNnmWE/ZRknBPufQfvqt9T6jlXaT4shYCRs22nZKB6AVqrt2no8eyPBk/sn08lWg30jLku1lqp66r8JkfLwkH7NkHr/iV6moc+8VE+lcedK1ZJognNfNdQ1GW1IXPOcrLWbT537nFdJrzmuUKVEqoSgTQoUK8ryhQoUKELldrm1doQuGhXaFCEO9DFcFA0IXaFChQhChQoUIQoUKFCEKFCuUZQu5r2lWD1xXjvXc16aSvQKVsvqTjBqwdI63UhlFvveX46Rytvj+8a/wDuHsarRJ3o5DhFN9O1WalJvjKvVLslZ+5hWg1qTMt7f2zcuIQQw8nzAD9n2/ymoNqTTywtTzCQlJO2Nx/wqL6a1LPs7uYroLatnGV7oWPcfzqyrHf7ZekAMrRHkkeaO4rZX+Unr9DvX0inq9LVoujN6XLVR26+pN2v4cqvlRFtuFLicEe1EFvGADVpXaxxZAX4aQ253Qrp+B7VD7rYpENZUG1bdsUvv/DskOXMGQlVnTZIiT3Ci/y58bz5A96MkobHkQNvWj5SVpHmGDSYHfB3rLvibGSzHdLC0NOE6adaSX/O6ED6ZqYauj2eJBhi33NcrxGQp7mb5Qhf7I9cVF7VG8iVpB968355SSEelaeu81KJJTOJ/SrnhMMtGXlKJyM0Tk0qcyts8pySegpMEqzjFY2ZpLsjyk7u+QgQOvevbalJ6DqKDiS2Ntwe9eA4QnbFRj0Hleey9IQXnEoTupRwBVlaX4P3+/aVmXyIlKmogJWM77darNCylQWk4IORUxsXES/2i0SbVDmvNxpQw82FbKphp76h3dfv98/r28q3UMAJ6yjt6s8i1Sgy+nBKeZJ9RTcUp9acbxc5N0kB585IHKMdhSDl36Gq1tsXVd0B6fCgm6Zeen9PheEp36UCkgbCjkpPpXsNk1C2ElR7Eqtam3QG3PsiOi87Gnmyxkx3H5DpCkNjIwfvGmqBEJOVYSjPU05zJKEseA2cp7mtNp0fSjEkg5HZMaw2jc7wips5b7biVfrKzTQ8kYznFKjjJwdj1r2uA+uOHwglClcoUOmfSq1ovscnkqN+6Q5SBl95ltaWllIWMKAPWlFpUpiW3JGCW1cwB6HFFSG1MP8AhuDzJOFbU4xUfMyEKOEp2GAO1VasDnyhvkKKNpLgnS5TIU2MuWGuSW84SpCRhKQfT8aZ1cqEf4qWylJ8VxthHkQNzTMpays5UNhTO9PtPPJVqeTnlABSio7YG52pOtrm6nHvRzEhwFTaBnIx0rwVEqIUM+1JHljwFSJBSVaAlWM82KOkSg5yBDKW+VIG3f3rrje2cUQU71SeHMzjyosEdlKtFapu1gvES72ic7DuMRYWy8g4I9QfUHoQdiK33wH4sWjifZMLCIWooiMzIIVssf8ASt+qD6dR0NfNxtRSRjtUy0Nqy56cu0O6WmU5FnRV87TyOoPcH1B7joRXiSETDI7ry5m4L6U3BmSuTHUkBLQXzLx29Pw/pVcfFrk8DZhUU4+fjEY2/Xp34H8VrTxMsYaX4UO/x0D5uHn7w/6Rv1Sf3flTN8Y6FJ4HPtI+9+kowAHX7xpfGxwlDSOcqFrTuAWCLmnDhKNwetJ4kSTMeDMdlbi1HYAVMoGlXZfK5LUWmv2f1j/SnSbOsumohaQEhzH90ggrV/mPavodbRT0xLZdsb90/joEt3Sna1IbDpBiEgSLiUOLA5ij9RH1Pei75q1iFzR7VyuOjbxSPKj/ACjv9ait/wBUT7pltTngsZyGkdPx9ajy3yrbJH41XufEUVWMwUBgeT5K8y6jHC3ZXGPv5S64XF2U6p19xTjqjkqUck02PKJVua8qOTXhSqxdiy+UkuKTySueclBRrmaBO9cqooCUDQoUK8riFCuUKELtc70DQFCED1rtcFDvQhdoUKFCFyu0KFCEK4PWhXaEIUKFChC5mu1yu0IQ71yu0KEIUK53ob0IXoV0GvNdHSugruUYlRBzShiStCgoKII75pHmug1PHK5h9JXtryDkKfae1rIYSli4pMtgDCVE4cSPZX8jU7t8u3XaMFQ30SUnctK2cT9U/wBKopLhB60thT3o7gcadUhY6FJwa2Gk/Flirhkp3N+6eU9aki9MnIVoX/TzMwlbCQD3B6/hUIutnlQHiVoVyZ2OKe7LrtzCWrqwJKOnipPK4P5H8al0OfarzHLTDzbwUN2nBhY/D+laZ/8AxmtNzGdr0xfHVveqM4covpyKt2GopQVcoz+FMep04fParX0yiLZ5qlFkrYUkpUgo5sVXutrRJ+aMhhpSmiSfKOlT6tSfHQ2NGcYXq7UdHWAAyQolGdXFeS8lIJSdgRkV1T6VhSuQhSt/YV6cUQ0W1N4UD1xROM7AGvn7tzPSFnPsCi3VqXsfWiyD0pQEZ7V68PvUJhc85XjZlJkoOd6UMt+bcUahkE0elg571ZhqHOcKRkRRTjKkcqkgbiuBkq3OM+lLUMZ3UaM+zQnYb+9MRSzyeFMIR5SNuMevSjUNIbwo17U4c9aKWrOc7V0sjj7BesNb2Ri3DjCelFqJxk7muIUBsTt1ot1RVumvD5TjK4XZCClj23r0iU6lrwgtXJzZxnbNeG2VKB6ZopwcpwdqrOe9vq7KPcRyuulTzwUsk5O/rUotXybVneLhbS+keUKzn8KjkJOXASBt60skrCep2q/p8nRzKe5U9d3Ty9FuPFBUT+ttTfIA5yAe9dkLK15zt6VxAyMnrS2aYyuLVWe4uOF7ZUhCCAPMe+K8FJDo964Qc0dFZU+5y82D6mo2jeQ0LyATwvDyS2soI6UUUe1OCYTrjnJjJHenGDYJMlYQ00t1XohOauM0uac+lqmbXe88BR5DRznFLoTK+dOEqUT2A61P7Pw8lPhK5hTGR+z95Rp8U7o3SDZ8RaH5gGwThbn9BTKHQ+iN07g0K1HQLRukOAmXQK9Q2S8xb5bnXrdIiq52nQcKB77dwe4Oxq1uI/FWbqzSy0XyelhbLiFKjNJwk4P3gOp/HpVI6i4gypqlogMpiNHbOcrP49qiEy6rcB5lqWpXUk9aH3dKqYdC3c8fzFSts1K3Mbdx9ypPqHWUlSDHgf2dvpzD75/HtULkSFurK1LUpR6knrRDjilHKjkmi1KrMalq0115dI5KbFySd2XFdWrrRRUc16J2rwaTOeSVTccr1mvNAHahUeV5JyhXK7Qri4hQrma7QhChQoUIQoUKFCEKFCuZoQgTQobUKEIDrXa4K7QhChQoUIQoUKFCEKFc712hCFChQoQuE0O1A0D0oQu0O1ChQhCgKFChC7XoHFeK79a9ZXrcjUOEdDSpiW40pJSspI6EGkGa9BVTxzuYcgqRkhHZTqxa6uUNAZf5JjP7LwyR9FdRUmhartE04WpcNauqV+ZP5j+lVCF+9GtvKT71ptP+KrdXgnI9imkGsTxjaTkfdXM/a7bcGvE8Bh9J/XaI/l/OmaZo2I4SqM+po9kqGf4VAIV0kxVhbD7jSvVKiKkcHXNzbwJPhy09/ET5vzFaKL4j0y2P+qiwfcJgNQpzf91mClEnSE9pJLfK6n1Rv/xpoftkplZC2iMe1S+DrO1PpAkNPxleqTzj+Rp1ZuVsnbNTozoPZwhJ/wDFV9tDSbY/gS4KmFKnNzE/CrdDSm+qTmlDCQoZIxViOWeFIHMYQKenM2dv5ikitPW9JO7iPqM1Iz4fe0+hwIXP+KkB9JBCha0BKQc9TRK05GNqm7mnIqh5HR+JxSKRpo78hJPtiuzaLPjgLkmnTDwoa4nlHXek6lHOKkszTc3B5WVqx6DNNz1jmoG7Duf8prP2dMstP0qhJWlb4TOtR7UqtsZb/iK3wlOTRqrVOztFeP8A2DRkSBd2V8zER/P+Q1SjqzMkBew4Vdsbg4ZCTojvBZOCAOqjSd887h9qe12u+yR54bwB/wAOM0I+lbstW8Yp+qgKnfp87+I4zj7hSGvIeGtP9Eytr8MbV4cUpYxUsY0VPWPtFst+xVn+FL4+hkDBemAnvyIzU7dDvP8ATtwFK3T7DuA1QRDDjqwlKSSemKfLfpmdIbCw3yI/aWcCpvEsFrt3K45kKTuC6sJFepmoLNEBCpbJwejY5jTStoNWuN1qQf1V+DS4WDdYdhRqJotxz/ala+wSnb8+lOMLQU1xSftWmh33yaKl8Q4jJ5YcNx7A6uqwPyFMF24gagloLbUlMVo/qsJ5f39ar2b+i1RiMbj9l4ll06L6efwrLj6W09Y44evFyZTgcyvEWBn6DrSG58RtN2losWWEqURsFFPho/qapqRNkSHFOPvuOKPdSsmkxcJNJbXxVKRtgG0KjJqxAxE3AUw1Br6/XbmbMn5Zk/7Nnyj8+pqLuSFKJJVkn1pIV9q8lVZyxqM05y92Slklh8hy4o5bh3JNFFWd681zNUHSFygLiV3OTXD0oGuZqPK8Eob0KFCuZXFzeu0KFcQhQ7UK4aEICu0KFCEK4a7XDQhCu1wUKEIE0MV2hQhcyKFChQhcrvahQoQhQzQoUIQoZoUKEIUM0KFCEAa7QoUIXDQoUKELtChQoQhQoUKELgrtChQhChQoV3yhDNd5qFCugruV0E16CyOlChXoEr1koxLq8+tHJkrT6ihQqwyV7exXsOI5S2HdpcY/YSXW/wDKsinmLrG8tpSDNUtI6BwBX8aFCmVbUrMZ9LyFcisys+lxTrH1zNKAHY0Rw/tcmD+6lTWt04+0t7aj/hWRQoVoINdvNH/cTCPUbAH1I3/TaGRvbnB9Hf8AhXk6wt6vvRHx9FihQq2PiTUB/P8AspP+Tse/7LqdZWtAx8tJOf8AEK8nWtuT0hPH6uAfyoUK8O+JdQ/8h/ReDqtj3H9F4XryGkYTbFn3L3/Ck72vVkfY29lH+ZRVQoVRk+JNRccdRQnVbX/kkT2u7qclsMNfRv8ArTZM1be5Gy7g7j0SeX+FChSuxrF2QeqQ/wBVWkvWH/U8pokXGS8vLz7iz6lRNJlPKO2TQoUofPI7lxyqZe5x5K8FxRrwV560KFQlxKjcSuE1zNChUeV5yuGuZoUK8riGfWhQoVxcQO9cFChQhDNDqKFChCHWhQoUIQBoGhQoQgDXaFChCFczQoUIQzQzQoUIQFA0KFCEM70KFChC/9k=', 'base64');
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
  ...WINTER_SVG,
  '/manifest.webmanifest': ['application/manifest+json; charset=utf-8', MANIFEST],
  '/sw.js': ['text/javascript; charset=utf-8', SW],
  '/icon-192.png': ['image/png', ICON192],
  '/apple-touch-icon.png': ['image/png', ICON192],
  '/icon-512.png': ['image/png', ICON512],
  '/gift-blue.jpg': ['image/jpeg', GIFT],
  '/gift-space-rocket.jpg': ['image/jpeg', GIFT_ROCKET],
  '/gift-neon-beats.jpg': ['image/jpeg', GIFT_BEATS],
  '/gift-blue-diamond.jpg': ['image/jpeg', GIFT_DIAMOND],
  '/gift-yotapk.jpg': ['image/jpeg', GIFT_YOTAPK],
};

// ---------- Данные ----------
// Если задана переменная DATABASE_URL, всё хранится в базе PostgreSQL (аккаунты не пропадают).
// Иначе данные лежат в файле: на бесплатном хостинге он стирается при перезапуске.
let db = { users: [], messages: [], channels: [], posts: [], feed: [], files: {}, next: 1, secret: crypto.randomBytes(32).toString('hex') };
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
    await pool.query('CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, data BYTEA NOT NULL)');
    const r = await pool.query('SELECT data FROM store WHERE id = 1');
    if (r.rows[0]) db = { ...db, ...r.rows[0].data };
    console.log('Данные хранятся в базе данных.');
  } else {
    try { db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
    console.log('Данные хранятся в файле ' + FILE + ' (на бесплатном хостинге он может стираться).');
  }
  for (const u of db.users) { if (!u.sk) u.sk = skeleton(u.lc); if (typeof u.stars !== 'number') u.stars = STARTER; if (!Array.isArray(u.gifts)) u.gifts = []; for (const g of u.gifts) if (!g.n) g.n = db.next++; }
  await writeNow();
}

const httpErr = (status, message) => Object.assign(new Error(message), { status });
const DELETED = 'Аккаунт удалён';
const pub = (u) => (u.banned
  ? { id: u.id, username: DELETED, num: null, admin: false, banned: true }
  : { id: u.id, username: u.username, num: u.num || null, admin: isAdmin(u), role: u.role || '', av: u.avv || 0 });
const card = (u) => ({ created: u.created, postCount: db.feed.filter((x) => x.by === u.id).length });
const self = (u) => ({ ...pub(u), ...card(u), msgPrice: u.msgPrice || 0, stars: u.stars, gifts: u.gifts.length, giftList: u.gifts, admin: isAdmin(u), owner: isOwner(u) }); // то, что видит только владелец
const userById = (id) => db.users.find((u) => u.id === id);
const ADMIN = (process.env.ADMIN_NAME || 'bloda').trim().toLowerCase();
const isOwner = (u) => !!ADMIN && u.lc === ADMIN; // главный админ: задан в ADMIN_NAME, его права снять нельзя
const isAdmin = (u) => isOwner(u) || u.admin === true;
const roleOf = (u) => (u && !u.banned && u.role) || ''; // своя роль, которую ставит главный админ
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
    if (!c) { const u = userById(pid); c = { id: pid, username: u ? pub(u).username : '?', num: (u && !u.banned && u.num) || null, admin: !!u && !u.banned && isAdmin(u), role: roleOf(u), banned: !!(u && u.banned), av: (u && !u.banned && u.avv) || 0, unread: 0 }; map.set(pid, c); }
    Object.assign(c, { last_body: m.call ? '📞 ' + callTitle(m, me.id) : lastText(m), last_at: m.created_at, last_sender: m.call ? 0 : m.sender_id });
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
// ---------- Файлы: фото, видео, документы ----------
const MAX_UPLOAD = 20 * 1024 * 1024;
const UP_DIR = path.join(path.dirname(path.resolve(FILE)), 'uploads');
const IMG_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
const VID_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const AUD_TYPES = new Set(['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg']);
const fileKind = (t) => (IMG_TYPES.has(t) ? 'image' : VID_TYPES.has(t) ? 'video' : AUD_TYPES.has(t) ? 'audio' : 'file');
const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f\u007f\\/:*?"<>|]/g, '_').trim().slice(0, 100) || 'файл';
const lastText = (m) => m.body || (m.file ? (m.file.kind === 'image' ? '🖼 Фото' : m.file.kind === 'video' ? '🎞 Видео' : m.file.kind === 'audio' ? '🎤 Голосовое сообщение' : '📎 ' + m.file.name) : '');
const uploadLog = new Map();
async function putFile(id, buf) {
  if (pool) { await pool.query('INSERT INTO files (id, data) VALUES ($1, $2)', [id, buf]); return; }
  fs.mkdirSync(UP_DIR, { recursive: true });
  await fs.promises.writeFile(path.join(UP_DIR, id), buf);
}
async function readFileChunk(id, start, end) { // end включительно
  if (pool) {
    const r = await pool.query('SELECT substring(data FROM $2::int FOR $3::int) AS d FROM files WHERE id = $1', [id, start + 1, end - start + 1]);
    if (!r.rows[0]) throw httpErr(404, 'Файл не найден');
    return r.rows[0].d;
  }
  let fd;
  try { fd = await fs.promises.open(path.join(UP_DIR, id), 'r'); } catch { throw httpErr(404, 'Файл не найден'); }
  try { const b = Buffer.alloc(end - start + 1); await fd.read(b, 0, b.length, start); return b; } finally { await fd.close(); }
}
const readRaw = (req, max) => new Promise((ok, no) => {
  const chunks = []; let n = 0, failed = false;
  req.on('data', (c) => {
    n += c.length;
    if (n > max) { if (!failed) { failed = true; no(httpErr(413, 'Файл слишком большой (максимум 20 МБ)')); } return; }
    chunks.push(c);
  });
  req.on('end', () => { if (!failed) ok(Buffer.concat(chunks)); });
  req.on('error', no);
  req.on('aborted', () => no(httpErr(400, 'Загрузка прервана')));
});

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
      return res.end(PAGE.replace('__GIFTS__', () => JSON.stringify(MARKET)));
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
    if (m === 'GET' && p.startsWith('/file/')) { // ссылка с длинным случайным кодом, как и фото профиля, отдаётся без входа
      const id = p.slice(6), f = /^[a-f0-9]{32}$/.test(id) ? db.files[id] : null;
      if (!f) throw httpErr(404, 'Не найдено');
      const inline = f.kind !== 'file' && url.searchParams.get('dl') !== '1';
      let start = 0, end = f.size - 1, code = 200;
      const rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (rg && (rg[1] || rg[2])) {
        if (rg[1]) { start = Number(rg[1]); if (rg[2]) end = Math.min(Number(rg[2]), end); }
        else start = Math.max(0, f.size - Number(rg[2]));
        if (start > end || start >= f.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + f.size }); return res.end(); }
        code = 206;
      }
      const buf = await readFileChunk(id, start, end);
      const headers = {
        'Content-Type': inline ? f.type : 'application/octet-stream', 'Content-Length': buf.length, 'Accept-Ranges': 'bytes',
        'Content-Disposition': (inline ? 'inline' : 'attachment') + "; filename*=UTF-8''" + encodeURIComponent(f.name).replace(/'/g, '%27'),
        'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'private, max-age=86400',
      };
      if (code === 206) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + f.size;
      res.writeHead(code, headers);
      return res.end(buf);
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
    if (m === 'GET' && p === '/api/ice') { // серверы для звонков; TURN нужен, если напрямую соединиться нельзя
      const list = [{ urls: 'stun:stun.l.google.com:19302' }];
      if (process.env.TURN_URL) list.push({ urls: process.env.TURN_URL.split(','), username: process.env.TURN_USER, credential: process.env.TURN_PASS });
      return send(res, 200, list);
    }
    if (m === 'POST' && p === '/api/upload') {
      const now = Date.now(), log = (uploadLog.get(me.id) || []).filter((t) => now - t < 60000);
      if (log.length >= 15) throw httpErr(429, 'Слишком много загрузок. Подождите минуту.');
      log.push(now); uploadLog.set(me.id, log);
      const len = Number(req.headers['content-length']);
      if (!len) throw httpErr(400, 'Пустой файл');
      if (len > MAX_UPLOAD) throw httpErr(413, 'Файл слишком большой (максимум 20 МБ)');
      const buf = await readRaw(req, MAX_UPLOAD);
      if (!buf.length) throw httpErr(400, 'Пустой файл');
      const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() || 'application/octet-stream';
      const id = crypto.randomBytes(16).toString('hex');
      await putFile(id, buf);
      const f = { owner: me.id, name: cleanName(url.searchParams.get('name')), size: buf.length, type, kind: fileKind(type), at: now };
      db.files[id] = f; save();
      return send(res, 200, { id, name: f.name, size: f.size, kind: f.kind });
    }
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
      return send(res, 200, { ...pub(u), ...card(u), stars: u.stars, giftList: u.gifts.map((g) => ({ item: g.item, at: g.at, n: g.n })) });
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
      const x = typeof item === 'string' && Object.hasOwn(MARKET, item) && !MARKET[item].hidden ? MARKET[item] : null;
      if (!x) throw httpErr(404, 'Такого товара нет');
      if (me.stars < x.price) throw httpErr(402, 'Недостаточно звёзд');
      me.stars -= x.price; me.gifts.push({ item, at: Date.now(), n: db.next++ }); save();
      return send(res, 200, self(me));
    }
    if (m === 'POST' && p === '/api/gift') {
      const { to, item } = await readBody(req);
      const x = typeof item === 'string' && Object.hasOwn(MARKET, item) && !MARKET[item].hidden ? MARKET[item] : null;
      if (!x) throw httpErr(404, 'Такого подарка нет');
      const peer = userById(Number(to));
      if (!peer || peer.id === me.id) throw httpErr(400, 'Выберите другого человека');
      if (peer.banned) throw httpErr(400, DELETED);
      if (me.stars < x.price) throw httpErr(402, 'Недостаточно звёзд');
      const now = Date.now();
      me.stars -= x.price;
      peer.gifts.push({ item, at: now, from: me.id, n: db.next++ });
      const message = { id: db.next++, sender_id: me.id, recipient_id: peer.id, body: '🎁 Подарок: ' + x.name, gift: item, created_at: now, read_at: null };
      db.messages.push(message); save();
      const out = { ...message, sender_name: me.username, recipient_name: peer.username, sender_admin: isAdmin(me), recipient_admin: isAdmin(peer), sender_role: roleOf(me), recipient_role: roleOf(peer), sender_av: me.avv || 0, recipient_av: peer.avv || 0 };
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
      if (m === 'POST' && p === '/api/admin/role') {
        if (!isOwner(me)) throw httpErr(403, 'Ставить роли может только главный админ');
        const role = String(b.role || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 24);
        if (role) target.role = role; else delete target.role;
        save();
        broadcast({ type: 'user', user: pub(target) });
        return send(res, 200, { ok: true, role });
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
    if (m === 'POST' && p === '/api/upgrade') {
      const { stake, target } = await readBody(req);
      const goal = typeof target === 'string' && Object.hasOwn(MARKET, target) && !MARKET[target].hidden ? MARKET[target] : null;
      const ids = new Set(Array.isArray(stake) ? stake : []);
      const used = me.gifts.filter((g) => ids.has(g.n));
      if (!goal || !used.length || used.length > 6 || used.length !== ids.size) throw httpErr(400, 'Выберите подарки и цель');
      const sum = used.reduce((s, g) => s + (MARKET[g.item] || MARKET['blue-gift']).price, 0);
      if (goal.price <= sum) throw httpErr(400, 'Цель должна быть дороже ставки');
      const chance = Math.min(95, 90 * sum / goal.price);
      const roll = crypto.randomInt(0, 1000000) / 10000; // 0…100, решает только сервер
      const won = roll < chance;
      me.gifts = me.gifts.filter((g) => !ids.has(g.n));
      if (won) me.gifts.push({ item: target, at: Date.now(), n: db.next++ });
      save();
      return send(res, 200, { won, roll, chance, user: self(me) });
    }
    if (m === 'POST' && p === '/api/profile/gifts/remove') {
      const { gifts } = await readBody(req, 100000);
      const ids = new Set(Array.isArray(gifts) ? gifts : []);
      if (!ids.size) throw httpErr(400, 'Выберите подарки');
      me.gifts = me.gifts.filter((g) => !ids.has(g.n)); save();
      return send(res, 200, self(me));
    }
    if (m === 'POST' && p === '/api/profile/price') {
      const price = Math.trunc(Number((await readBody(req)).price));
      if (!(price >= 0 && price <= 10000)) throw httpErr(400, 'Цена: от 0 до 10000');
      me.msgPrice = price; save();
      return send(res, 200, self(me));
    }
    if (m === 'POST' && p === '/api/profile/delete') {
      limit(req);
      const { password } = await readBody(req);
      if (isOwner(me)) throw httpErr(400, 'Главный админ не может удалить аккаунт');
      if (!(await checkPw(String(password || ''), me.pw))) throw httpErr(403, 'Неверный пароль');
      me.banned = true; delete me.ava; delete me.avv; delete me.admin; save();
      broadcast({ type: 'user', user: pub(me) });
      send(res, 200, { ok: true });
      sockets.get(me.id)?.forEach((c) => c.socket.destroy());
      return;
    }
    if (p === '/api/feed' || p.startsWith('/api/feed/')) {
      const alive = (id) => { const u = userById(id); return u && !u.banned; };
      const view = (x) => ({
        id: x.id, body: x.body, file: x.file, repost: x.repost, created_at: x.created_at, author: pub(userById(x.by)),
        likes: x.likes.length, liked: x.likes.includes(me.id), fav: x.favs.includes(me.id), views: x.views.length,
        comments: x.comments.filter((c) => alive(c.by)).map((c) => ({ body: c.body, at: c.at, author: pub(userById(c.by)) })),
      });
      const add = (fields) => {
        const now = Date.now();
        if (db.feed.filter((x) => x.by === me.id && now - x.created_at < 60000).length >= 5) throw httpErr(429, 'Слишком часто. Подождите минуту.');
        db.feed.push({ id: db.next++, by: me.id, created_at: now, likes: [], favs: [], views: [], comments: [], ...fields });
        save();
      };
      const parts = p.split('/'); // ['', 'api', 'feed', id, action]
      if (parts.length === 3) {
        if (m === 'GET') {
          const list = db.feed.filter((x) => alive(x.by)).slice(-100).reverse();
          for (const x of list) if (!x.views.includes(me.id)) { x.views.push(me.id); save(); }
          return send(res, 200, list.map(view));
        }
        if (m === 'POST') {
          const b = await readBody(req);
          const body = typeof b.body === 'string' ? b.body.trim() : '';
          const f = typeof b.file === 'string' && Object.hasOwn(db.files, b.file) ? db.files[b.file] : null;
          if (f && f.owner !== me.id) throw httpErr(403, 'Чужой файл');
          if ((!body && !f) || body.length > 2000) throw httpErr(400, 'Пост пустой или слишком длинный');
          add({ body, file: f ? { id: b.file, name: f.name, size: f.size, kind: f.kind } : undefined });
          return send(res, 200, { ok: true });
        }
      }
      const x = db.feed.find((y) => y.id === Number(parts[3]));
      if (!x || !alive(x.by) || m !== 'POST') throw httpErr(404, 'Пост не найден');
      const flip = (list) => { const i = list.indexOf(me.id); if (i < 0) list.push(me.id); else list.splice(i, 1); save(); };
      if (parts[4] === 'heart') flip(x.likes);
      else if (parts[4] === 'star') flip(x.favs);
      else if (parts[4] === 'comment') {
        const b = await readBody(req);
        const body = typeof b.body === 'string' ? b.body.trim() : '';
        if (!body || body.length > 500) throw httpErr(400, 'Комментарий пустой или слишком длинный');
        if (x.comments.length >= 500) throw httpErr(400, 'Слишком много комментариев');
        x.comments.push({ by: me.id, body, at: Date.now() }); save();
      } else if (parts[4] === 'repost') add({ body: x.body, file: x.file, repost: userById(x.by).username });
      else if (parts[4] === 'delete') {
        if (x.by !== me.id && !isAdmin(me)) throw httpErr(403, 'Нет доступа');
        db.feed = db.feed.filter((y) => y !== x); save();
        return send(res, 200, { ok: true });
      } else throw httpErr(404, 'Не найдено');
      return send(res, 200, view(x));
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
      if (!masked || len > 65536) return socket.destroy();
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
    if (!mine.size) { sockets.delete(user.id); for (const [key, c] of calls) if (c.from === user.id || c.to === user.id) logCall(key, c.from === user.id ? 'cancelled' : 'noanswer'); broadcast({ type: 'presence', userId: user.id, online: false }); }
  });
});

const calls = new Map(); // идущие звонки
// Как звонок называется для того, кто смотрит
function callTitle(m, viewer) {
  const s = m.call.status;
  if (m.sender_id === viewer) return s === 'cancelled' ? 'Отменённый звонок' : 'Исходящий звонок';
  return s === 'declined' ? 'Отменённый звонок' : s === 'done' ? 'Входящий звонок' : 'Пропущенный звонок';
}
function logCall(key, status) {
  const c = calls.get(key);
  if (!c) return;
  calls.delete(key);
  const a = userById(c.from), z = userById(c.to);
  if (!a || !z) return;
  const call = { status: c.answered ? 'done' : status, seconds: c.answered ? Math.round((Date.now() - c.answered) / 1000) : 0 };
  const missed = call.status === 'cancelled' || call.status === 'noanswer';
  const message = { id: db.next++, sender_id: a.id, recipient_id: z.id, body: '', call, created_at: c.at, read_at: missed ? null : Date.now() };
  db.messages.push(message); save();
  const out = { ...message, sender_name: a.username, recipient_name: z.username, sender_admin: isAdmin(a), recipient_admin: isAdmin(z), sender_role: roleOf(a), recipient_role: roleOf(z), sender_av: a.avv || 0, recipient_av: z.avv || 0 };
  sendToUser(a.id, { type: 'message', message: out });
  sendToUser(z.id, { type: 'message', message: out });
}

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
    const fid = typeof d.file === 'string' ? d.file : '', f = fid ? db.files[fid] : null;
    if (fid && (!f || f.owner !== me.id)) return push(conn, { type: 'error', error: 'Файл не найден. Загрузите его заново.' });
    if ((!body && !f) || body.length > 4000 || !peer) return;
    const message = {
      id: db.next++, sender_id: me.id, recipient_id: to, body, created_at: now,
      read_at: to === me.id ? now : null, // «Избранное»: сообщение сразу прочитано
    };
    const price = to !== me.id && !isAdmin(me) ? peer.msgPrice || 0 : 0;
    if (price) {
      if (me.stars < price) return push(conn, { type: 'error', error: 'Сообщение стоит ' + price + ' сапфиров, а у вас меньше.' });
      me.stars -= price; peer.stars += price; message.paid = price;
    }
    if (f) message.file = { id: fid, name: f.name, size: f.size, type: f.type, kind: f.kind };
    db.messages.push(message); save();
    const out = { ...message, sender_name: me.username, recipient_name: peer.username, sender_admin: isAdmin(me), recipient_admin: isAdmin(peer), sender_role: roleOf(me), recipient_role: roleOf(peer), sender_av: me.avv || 0, recipient_av: peer.avv || 0 };
    sendToUser(me.id, { type: 'message', message: out });
    if (to !== me.id) sendToUser(to, { type: 'message', message: out });
  } else if (d.type === 'call') {
    const to = Number(d.to), peer = userById(to), x = d.data;
    if (!peer || peer.banned || to === me.id || me.banned || !x || !['offer', 'answer', 'ice', 'end', 'busy', 'video'].includes(x.kind)) return;
    const reply = (more) => push(conn, { type: 'call', from: to, data: { id: x.id, ...more } });
    const key = [me.id, to].sort().join(':') + ':' + String(x.id).slice(0, 40);
    if (x.kind === 'offer') {
      const now = Date.now();
      conn.calls = (conn.calls || []).filter((t) => now - t < 60000);
      if (conn.calls.length >= 6) return reply({ kind: 'refused', reason: 'Слишком много звонков. Подождите минуту.' });
      conn.calls.push(now);
      if (peer.msgPrice && !isAdmin(me)) return reply({ kind: 'refused', reason: 'У собеседника платные сообщения, звонки закрыты' });
      calls.set(key, { from: me.id, to, at: now, answered: 0 });
      if (!sockets.has(to)) { logCall(key, 'noanswer'); return reply({ kind: 'offline' }); }
    }
    const rec = calls.get(key);
    if (rec && x.kind === 'answer' && me.id === rec.to) rec.answered = Date.now();
    if (rec && (x.kind === 'end' || x.kind === 'busy')) logCall(key, x.kind === 'busy' || x.auto ? 'noanswer' : me.id === rec.from ? 'cancelled' : 'declined');
    sendToUser(to, { type: 'call', from: me.id, name: me.username, data: x });
    // ответили или отклонили на одном устройстве: на остальных звонок гаснет
    if (x.kind === 'answer' || x.kind === 'end') sockets.get(me.id)?.forEach((c) => { if (c !== conn) push(c, { type: 'call', from: to, data: { id: x.id, kind: 'taken' } }); });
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

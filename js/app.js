import { CONFIG } from './config.js';
import * as R from './rules.js';
import * as V from './views.js';
import { installIcons } from './icons.js';
import { shrinkPhoto } from './image.js';

const { db } = CONFIG.backend === 'firebase' ? await import('./data-firebase.js') : await import('./data-mock.js');
const root = document.getElementById('app'), toastBox = document.getElementById('toast'), side = document.getElementById('side');
const $ = (id) => document.getElementById(id);
const savedMinutes = () => { try { return R.readMinutes(localStorage.getItem('ff-minutes')); } catch { return R.TIME.start; } };
const fresh = () => ({ nut: 'kcal', estimating: false, estimated: false, kcalError: '', plan: { meal: null, minutes: savedMinutes() }, view: 'login', user: null, menu: false, demo: db.demo, error: '', code: '', items: [], settings: null, draft: [], draftFromPhoto: false, form: null, photos: [], photoCount: 1, photoNote: '', fail: null, recipe: null, used: [], logs: [], favs: [], recipeFrom: '', errorField: '', chat: { open: false, msgs: [], state: 'idle', draft: '', error: '', recipe: null }, cook: { state: 'idle', minutes: 0, recipes: null, seen: [] } });
let s = fresh(), job = 0, busy = false;
const params = new URLSearchParams(db.demo ? location.search : '');
const limitMs = (k) => Number(params.get('timeout')) || CONFIG.timeouts[k]; // 只有示範版能縮短，給測試用

/* ---------- 畫面切換 ---------- */
let lastView = '';
function render() {
  const keep = lastView === s.view && document.activeElement?.id && root.contains(document.activeElement) ? document.activeElement.id : '';
  root.innerHTML = V.frame(s, V[s.view](s));
  if (lastView !== s.view) { scrollTo(0, 0); root.querySelector('h1')?.focus({ preventScroll: true }); } else if (keep) $(keep)?.focus();
  if (lastView !== s.view && !toastBox.querySelector('button')) toastBox.innerHTML = '';
  toastBox.style.bottom = `${(root.querySelector('.foot')?.offsetHeight || root.querySelector('.tabs')?.offsetHeight || 20) + 12}px`; // 不要蓋住下方按鈕
  lastView = s.view;
  syncSide();
}
// 聊天室在旁邊，只有相關內容變了才重畫，打字時不會被打斷
const wide = () => matchMedia('(min-width:900px)').matches;
let sideSig = '';
function syncSide(force = false) {
  const on = !!s.settings && s.view !== 'fatal', c = s.chat;
  c.recipe = ['recipe', 'cooked'].includes(s.view) ? s.recipe : null;
  const sig = `${on}|${c.open}|${c.recipe?.name}`;
  if (!force && sig === sideSig) return;
  sideSig = sig;
  const typing = document.activeElement?.id === 'say', oldTop = $('talk')?.scrollTop;
  side.innerHTML = on ? V.chat(s) : '';
  document.body.classList.toggle('chatting', on && c.open);
  root.inert = on && c.open && !wide();
  if (typing) $('say')?.focus({ preventScroll: true });
  if ($('talk') && oldTop) $('talk').scrollTop = oldTop;
}
matchMedia('(min-width:900px)').addEventListener('change', () => { root.inert = s.chat.open && !!s.settings && !wide(); });
// 「上一頁」也要能用：每次換頁都留一筆紀錄。返回時回到首頁，避免停在已經結束的步驟。
const SAFE = new Set(['home', 'add', 'confirm', 'settings', 'cook', 'recipe', 'diary', 'favs']);
function go(view, patch = {}, { replace = false } = {}) {
  Object.assign(s, { error: '', menu: false }, patch, { view });
  if (view === 'recipe' && matchMedia('(min-width:1240px)').matches && chatWasOpen()) s.chat.open = true; // 螢幕夠寬，看步驟時聊天室直接放在旁邊
  try { history[replace ? 'replaceState' : 'pushState']({ view }, ''); } catch { /* 內嵌預覽可能不允許 */ }
  render();
}
addEventListener('popstate', (e) => {
  if (s.chat.pushed) { s.chat.pushed = false; s.chat.open = false; syncSide(); return focusChat(); } // 手機按上一頁先關聊天室
  if (!s.settings) return render();
  job++; // 取消進行中的辨識
  let v = e.state?.view;
  if (!SAFE.has(v) || (v === 'recipe' && !s.recipe) || (v === 'confirm' && !s.draft.length)) v = 'home';
  if (s.cook.state === 'loading') s.cook = { ...s.cook, state: 'idle', minutes: 0 };
  if (v === 'settings') Object.assign(s, { form: structuredClone(s.settings), addTool: false, toolError: '', goalError: '', kcalError: '' });
  Object.assign(s, { view: v, error: '', menu: false }); render();
});

let toastTimer;
function toast(text, undo) {
  clearTimeout(toastTimer);
  toastBox.innerHTML = `<div><span>${V.esc(text)}</span>${undo ? '<button type="button">復原</button>' : ''}</div>`;
  const close = () => { toastBox.innerHTML = ''; };
  toastBox.querySelector('button')?.addEventListener('click', async () => { clearTimeout(toastTimer); close(); await guard(undo); });
  toastTimer = setTimeout(close, 5000);
}
const netText = () => (navigator.onLine === false ? '現在沒有網路。連上網路後再試一次。' : '沒有存成功。請再試一次。');
async function guard(fn) {
  if (busy) return; busy = true;
  try { await fn(); } catch (e) { console.error(e); s.error = netText(); if (['home', 'cook', 'recipe', 'diary', 'favs'].includes(s.view)) toast(s.error); render(); } finally { busy = false; }
}
// 食材變了，之前推薦的料理就不準了
const resetCook = () => { s.cook = { state: 'idle', minutes: 0, recipes: null, seen: [] }; s.recipe = null; };
async function save({ set = [], del = [], log = null, delLog = null }) {
  await db.commit({ set, del, log, delLog });
  const m = new Map(s.items.map((i) => [i.id, i]));
  set.forEach((i) => m.set(i.id, i)); del.forEach((id) => m.delete(id));
  s.items = [...m.values()]; keepLog(log, delLog); resetCook();
}
function keepLog(log, delLog) { s.logs = s.logs.filter((l) => l.id !== delLog && l.id !== log?.id); if (log) s.logs.push(log); }
async function saveLog(log, delLog = null) { await db.commit({ log, delLog }); keepLog(log, delLog); }

/* ---------- AI ---------- */
const withTimeout = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('timeout'), { code: 'timeout' })), ms); })]).finally(() => clearTimeout(t)); };

async function scan() {
  const my = ++job;
  const fail = (title, text, retry, left = null) => { if (my === job) go('scanError', { fail: { title, text, retry, left } }, { replace: true }); };
  let left = null;
  try {
    if (navigator.onLine === false && !db.demo) return fail('現在沒有網路', '辨識食材需要網路。照片還在，連上網路後可以再試一次。', true);
    if (!(await db.bumpUsage('photo'))) return fail('今天的辨識次數用完了', `每人每天可以辨識 ${CONFIG.limits.photo} 次，明天會重新計算。今天可以先手動新增。`, false);
    left = CONFIG.limits.photo - (await db.getUsage()).photo;
    const raw = await withTimeout(db.aiPhoto(s.photos), R.photoWait(limitMs('photo'), s.photos.length));
    if (my !== job) return;
    const draft = R.parsePhoto(raw);
    if (!draft.length) return fail('照片裡沒有看到食材', '換個角度，或靠近一點再拍。也可以手動新增。', false, left);
    s.photos = [];
    // 原本手動輸入的內容要留著
    go('confirm', { draft: [...s.draft, ...draft], draftFromPhoto: true }, { replace: true });
  } catch (e) {
    console.warn('scan', e.code ?? e.message);
    if (e.code === 'quota') fail('今天大家的 AI 額度用完了', '這是所有人共用的免費額度，明天會恢復。今天可以先手動新增。', false);
    else if (e.code === 'busy') fail('現在有點塞車', '同時太多人在用 AI。照片還在，等一分鐘再試，或先手動新增。', true, left);
    else if (e.code === 'timeout') fail(`等了 ${R.photoWait(CONFIG.timeouts.photo, s.photos.length) / 1000} 秒，還沒辨識完成`, '照片還在，可以再試一次。趕時間的話，先手動新增也行。', true, left);
    else fail('這次沒有辨識成功', '照片還在，可以再試一次，或先手動新增。', true, left);
  }
}
async function pickPhotos(list) {
  const picked = [...(list ?? [])], use = picked.slice(0, R.MAX_PHOTOS);
  if (!use.length) return;
  const my = ++job, photos = [];
  go('scanning', { photoCount: use.length });
  for (const f of use) { // 一張一張縮，手機記憶體才夠
    try { photos.push((await shrinkPhoto(f)).base64); } catch { /* 打不開的跳過，下面會說明 */ }
    if (my !== job) return;
  }
  const bad = use.length - photos.length;
  if (!photos.length) return go('add', { error: `${use.length > 1 ? '這些' : '這張'}照片打不開。請換一張，或直接用「拍照」。` }, { replace: true });
  s.photoNote = [picked.length > use.length && `一次最多 ${R.MAX_PHOTOS} 張，只看了前 ${R.MAX_PHOTOS} 張。`, bad && `有 ${bad} 張打不開，已經跳過。`].filter(Boolean).join('');
  Object.assign(s, { photos, photoCount: photos.length }); if (bad) render();
  scan();
}

async function recommend(more = false) {
  const my = ++job, { minutes } = s.plan, meal = s.plan.meal ?? R.mealNow();
  const seen = more ? [...s.cook.seen, ...(s.cook.recipes ?? []).map((r) => r.name)].slice(-12) : [];
  const set = (c) => { if (my !== job) return; s.cook = { minutes, meal, seen, recipes: null, ...c }; if (s.view === 'cook' || s.view === 'home') render(); };
  const fail = (title, text, label = '', act = '') => set({ state: 'error', fail: { title, text, label, act } });
  const req = R.recipeRequest(s.items, s.settings, minutes, seen, R.today(), meal);
  if (!req.payload.ingredients.length) return fail('沒有可以用的食材', '冰箱裡的食材都過了估計期限，或在你不吃的清單裡。加入新的食材就能推薦。', '加入食材', 'add');
  set({ state: 'loading' });
  try {
    if (navigator.onLine === false && !db.demo) return fail('現在沒有網路', '推薦料理需要網路。冰箱清單還是可以看。', '再試一次', 'retry-cook');
    if (!(await db.bumpUsage('recipe'))) return fail('今天的推薦次數用完了', `每人每天可以推薦 ${CONFIG.limits.recipe} 次，明天會重新計算。冰箱清單還是可以照常查看和修改。`, '回到我的冰箱', 'home');
    const raw = await withTimeout(db.aiRecipes(req.payload), limitMs('recipe'));
    const out = R.checkRecipes(raw, req, s.items);
    if (out.recipes.length) return set({ state: 'ok', recipes: out.recipes, skipped: req.skipped });
    if (out.low && more) return fail('想不到更多道了', '用現有食材能煮的都推薦過了。換一個時間，或加入新的食材再試。', '重新推薦', 'retry-cook');
    if (out.low) return fail(`現有食材湊不到 ${R.MIN_PROTEIN} 克蛋白質`, `在 ${minutes} 分鐘內，用現有的食材和廚具煮不出來。${out.suggestion && !R.hitsAvoid(out.suggestion, R.splitAvoid(s.settings.avoid)) ? `可以加一樣試試，例如${out.suggestion}。` : '可以換長一點的時間，或加入肉、魚、蛋、豆腐。'}`, '加入食材', 'add');
    fail('這次的料理不太適合', 'AI 想的料理用到你沒有的東西，或超過時間，所以沒有顯示。再試一次通常就好。', '再試一次', 'retry-cook');
  } catch (e) {
    console.warn('recipe', e.code ?? e.message);
    if (e.code === 'quota') fail('今天大家的 AI 額度用完了', '這是所有人共用的免費額度，明天會恢復。冰箱清單還是可以照常使用。', '回到我的冰箱', 'home');
    else if (e.code === 'busy') fail('現在有點塞車', '同時太多人在用 AI，等一分鐘再試通常就好。', '再試一次', 'retry-cook');
    else if (e.code === 'timeout') fail(`等了 ${CONFIG.timeouts.recipe / 1000} 秒，還沒想好`, '可能是現在比較多人用。再試一次看看。', '再試一次', 'retry-cook');
    else fail('這次沒有推薦成功', '冰箱清單沒有受影響。再試一次看看。', '再試一次', 'retry-cook');
  }
}

/* ---------- 問問冰箱 ---------- */
async function answer() { // 最後一則是使用者的問題，還沒有回答
  const c = s.chat, set = (p) => { if (s.chat !== c) return; Object.assign(c, p); syncSide(true); const box = $('talk'), last = box?.querySelector('.talk')?.lastElementChild; if (last) box.scrollTop = last.offsetTop - box.offsetTop - 14; };
  set({ state: 'loading', error: '', canRetry: false });
  try {
    if (navigator.onLine === false && !db.demo) return set({ state: 'idle', error: '現在沒有網路，連上後再試一次。', canRetry: true });
    if (!(await db.bumpUsage('chat'))) return set({ state: 'idle', error: `今天的 ${CONFIG.limits.chat} 次提問用完了，明天會重新計算。` });
    let history = c.msgs.slice(-R.CHAT_MEMORY);
    while (history[0].role !== 'user') history = history.slice(1);
    const text = R.cleanReply(await withTimeout(db.aiChat(R.chatContext(s.items, s.settings, c.recipe, s.logs), history), limitMs('chat')));
    if (!text) throw new Error('empty');
    c.msgs.push({ role: 'model', text }); set({ state: 'idle' });
  } catch (e) {
    console.warn('chat', e.code ?? e.message);
    if (e.code === 'quota') set({ state: 'idle', error: '今天大家的 AI 額度用完了，明天會恢復。' });
    else set({ state: 'idle', error: e.code === 'busy' ? '現在有點塞車，等一分鐘再試。' : e.code === 'timeout' ? '等太久了，還沒有回答。' : '這次沒有回答成功。', canRetry: true });
  }
}
function ask(text) {
  const q = text.trim().slice(0, R.CHAT_MAX);
  if (!q || s.chat.state === 'loading') return;
  const last = s.chat.msgs.at(-1);
  if (last?.role === 'user') last.text = q; else s.chat.msgs.push({ role: 'user', text: q }); // 上一題沒回答成功就直接換成新的
  s.chat.draft = ''; answer();
}

/* ---------- 編輯表單 ---------- */
function readForm() {
  if (s.view === 'settings') Object.assign(s.form, { avoid: $('avoid').value, goal: $('goal').value, kcalGoal: $('kcalGoal').value });
  if (s.view === 'edit') Object.assign(s.form, { name: $('name').value, qty: $('qty').value, expires: $('expires').value });
}
function openEdit(item, isDraft, isNew = false) { go('edit', { form: { ...item, isDraft, isNew, msg: '' } }); }
function relocate(next) {
  const f = s.form, old = f.expires, wasOld = R.isDate(old) && R.daysLeft(f) < 0;
  Object.assign(f, next);
  if (wasOld) f.msg = '這樣食材已過估計期限，換位置或分類不會讓它變新鮮，所以日期沒有改。';
  else if (R.isDate(f.expires) && f.expires !== old) f.msg = `日期已${R.isDate(old) ? `從 ${R.shortDate(old)} ` : ''}改成 ${R.shortDate(f.expires)}。${f.loc === 'freezer' ? '冷凍天數主要看口感。' : '包裝上有日期的話，請改成包裝日期。'}`;
  render();
}

const login = (which) => guard(async () => {
  s.error = '';
  try { await db.signIn(which); } catch (e) {
    if (/popup-closed|cancelled-popup/.test(e.code ?? '')) return;
    console.error(e); s.error = '登入沒有成功。如果有視窗被擋下來，請允許彈出視窗再試一次。'; render();
  }
});
const toggleFav = (r) => guard(async () => {
  const old = s.favs.find((f) => f.id === r.favId);
  const add = async (f) => { await db.addFav(f); s.favs = [f, ...s.favs].sort((a, b) => b.savedAt - a.savedAt); r.favId = f.id; };
  const drop = async (f) => { await db.dropFav(f.id); s.favs = s.favs.filter((x) => x.id !== f.id); };
  const redo = () => { if (['recipe', 'favs', 'cook', 'home', 'diary'].includes(s.view)) render(); };
  if (old) { await drop(old); redo(); return toast('取消收藏了', async () => { await add(old); redo(); }); }
  if (s.favs.length >= R.MAX_FAVS) return toast(`最多收藏 ${R.MAX_FAVS} 道，先取消幾道再加`);
  await add(R.toFav(r)); redo(); toast('收藏好了');
});
function readLog() {
  Object.assign(s.form, { name: $('food').value, date: $('day').value, time: $('time').value, ...Object.fromEntries(R.NUTS.map((x) => [x.k, $(x.k).value])) });
}
// 外食很少人知道每項營養，請 AI 用一般份量估。算在聊天次數裡。
async function estimate() {
  if (s.estimating) return;
  readLog(); Object.assign(s, { error: '', errorField: '' });
  const form = s.form, name = form.name.trim(), here = () => s.view === 'logForm' && s.form === form;
  const stop = (error) => { s.estimating = false; if (here()) { readLog(); Object.assign(s, { error }); render(); } };
  if (!name) { s.error = '先輸入吃了什麼，才能估算。'; s.errorField = 'food'; render(); return $('food').focus(); }
  s.estimating = true; render();
  try {
    if (navigator.onLine === false && !db.demo) return stop('現在沒有網路，沒辦法估算。可以先自己填或留空。');
    if (!(await db.bumpUsage('chat'))) return stop(`今天的 ${CONFIG.limits.chat} 次聊天和估算用完了，明天會重新計算。可以先自己填或留空。`);
    const v = R.parseEstimate(await withTimeout(db.aiEstimate(name), limitMs('photo')));
    s.estimating = false; if (!here()) return;
    readLog(); Object.assign(form, v); s.estimated = true; render();
  } catch (e) {
    console.warn('estimate', e.code ?? e.message);
    stop(e.code === 'quota' ? '今天大家的 AI 額度用完了，明天會恢復。可以先自己填或留空。' : e.code === 'busy' ? '現在有點塞車，等一分鐘再試。' : '沒有估算成功。寫清楚一點再試，或先留空。');
  }
}
function setMinutes(v) {
  s.plan.minutes = R.readMinutes(v);
  try { localStorage.setItem('ff-minutes', s.plan.minutes); } catch { /* 無痕模式可能不能存 */ }
  render();
}
// 打了字但忘記按「加入」就去按別的，也一起收進來。名稱有問題時停下來說明
function takeTool() {
  const key = s.addTool; if (!key || !$('tool').value.trim()) return true;
  const out = R.addOther(s.form[key], $('tool').value, key);
  if (out.error) { s.toolError = out.error; render(); $('tool').focus(); return false; }
  Object.assign(s, { addTool: false, toolError: '' }); s.form[key] = out.list; return true;
}
const acts = {
  signin: () => login('full'),
  'copy-url': async () => {
    const url = location.origin + location.pathname;
    try { await navigator.clipboard.writeText(url); toast('網址複製好了，貼到 Safari 或 Chrome'); } catch { s.error = `沒有複製成功，請自己輸入：${url}`; render(); }
  },
  'signin-empty': () => login('empty'),
  signout: () => guard(() => db.signOut()),
  reload: () => location.reload(),
  join: () => guard(async () => {
    const code = $('code').value.trim(); s.code = code;
    if (!code) { s.error = '請輸入邀請碼。'; return render(); }
    if (!(await db.join(code))) { s.error = '邀請碼不正確。請向給你網址的朋友確認。'; render(); return $('code').focus(); }
    s.code = ''; await enter();
  }),
  account: () => { s.menu = !s.menu; render(); $('me').focus(); },
  home: () => go('home'),
  settings: () => go('settings', { form: structuredClone(s.settings), addTool: false, toolError: '', goalError: '', kcalError: '' }),
  'open-tool': (el) => {
    readForm(); if (!takeTool()) return;
    s.addTool = el.dataset.key; render(); $('tool').focus();
  },
  'add-tool': () => {
    readForm(); const key = s.addTool, out = R.addOther(s.form[key], $('tool').value, key);
    s.toolError = out.error ?? '';
    if (out.list) { s.form[key] = out.list; s.addTool = false; s.error = ''; }
    render(); (out.list ? root.querySelector(`[data-act=open-tool][data-key=${key}]`) : $('tool'))?.focus();
  },
  toggle: (el) => {
    readForm(); const { key, val } = el.dataset, a = s.form[key];
    s.form[key] = a.includes(val) ? a.filter((x) => x !== val) : [...a, val]; s.error = ''; render();
    [...root.querySelectorAll('.chip')].find((c) => c.dataset.val === val && c.dataset.key === key)?.focus();
  },
  'save-settings': () => guard(async () => {
    readForm();
    if (!takeTool()) return;
    if (!s.form.equipment.length) { s.error = '至少選一種廚具，才能推薦你做得出來的料理。'; render(); return root.querySelector('.err').scrollIntoView({ block: 'center' }); }
    if (s.form.equipment.length > R.MAX_EQUIPMENT) { s.error = `最多選 ${R.MAX_EQUIPMENT} 種廚具。`; return render(); }
    const { goal, error } = R.readGoal(s.form.goal);
    const k = R.readKcalGoal(s.form.kcalGoal);
    Object.assign(s, { goalError: error ?? '', kcalError: k.error ?? '' }); if (error || k.error) { s.error = ''; render(); return $(k.error ? 'kcalGoal' : 'goal').focus(); }
    const { equipment, seasonings, avoid } = s.form, next = { equipment, seasonings, avoid, goal, kcalGoal: k.goal };
    await db.saveSettings(next); s.settings = next; resetCook();
    go('home'); toast('設定儲存好了');
  }),
  add: () => { job++; if (s.cook.state === 'loading') resetCook(); go('add'); },
  camera: () => $('cam').click(),
  album: () => $('alb').click(),
  manual: () => { job++; s.photoNote = ''; if (s.draft.length) go('confirm'); else { s.draftFromPhoto = false; acts['new-draft'](); } },
  'cancel-scan': () => { job++; go('add', {}, { replace: true }); },
  'retry-scan': () => { go('scanning', {}, { replace: true }); scan(); },
  'new-draft': () => openEdit({ ...R.makeItem({ name: '', qty: '', cat: 'vegetable', loc: 'fridge' }) }, true, true),
  'edit-draft': (el) => openEdit(s.draft.find((i) => i.id === el.dataset.id), true),
  'drop-draft': (el) => {
    const at = s.draft.findIndex((i) => i.id === el.dataset.id), [gone] = s.draft.splice(at, 1);
    render(); toast(`${gone.name}刪除了`, async () => { s.draft.splice(at, 0, gone); if (s.view === 'confirm') render(); });
  },
  'commit-draft': () => guard(async () => {
    const set = s.draft.map(({ unsure, ...i }) => i);
    await save({ set }); s.draft = []; go('home'); toast(`加入了 ${set.length} 樣食材`);
  }),
  edit: (el) => openEdit(s.items.find((i) => i.id === el.dataset.id), false),
  'back-edit': () => { if (s.form.isDraft) go(s.draft.length ? 'confirm' : 'add'); else go('home'); },
  loc: (el) => { readForm(); relocate(R.moveItem(s.form, el.dataset.val)); },
  'save-edit': () => guard(async () => {
    readForm(); const f = s.form, name = f.name.trim();
    if (!name) { s.error = '請輸入食材名稱。'; render(); return $('name').focus(); }
    if (!R.isDate(f.expires)) { s.error = '請選一個日期。'; render(); return $('expires').focus(); }
    const { isDraft, isNew, msg, unsure, ...rest } = f, item = { ...rest, name, qty: f.qty.trim() };
    if (isDraft) { if (isNew) s.draft.push(item); else s.draft = s.draft.map((i) => (i.id === item.id ? item : i)); return go('confirm'); }
    await save({ set: [item] }); go('home'); toast('修改好了');
  }),
  remove: (el) => guard(async () => {
    const item = s.items.find((i) => i.id === el.dataset.id);
    await save({ del: [item.id] }); go('home');
    toast(`${item.name}移除了`, async () => { await save({ set: [item] }); if (s.view === 'home') render(); });
  }),
  chat: () => {
    s.chat.open = true;
    if (!wide() && !s.chat.pushed) { try { history.pushState({ view: s.view, chat: true }, ''); s.chat.pushed = true; } catch { /* 內嵌預覽可能不允許 */ } }
    syncSide(); $('say').focus({ preventScroll: true }); rememberChat(true);
  },
  'close-chat': () => {
    rememberChat(false);
    if (s.chat.pushed) return history.back();
    s.chat.open = false; syncSide(); focusChat();
  },
  diary: () => go('diary'),
  'new-log': () => go('logForm', { errorField: '', estimated: false, form: { kind: 'ate', name: '', date: R.today(), time: R.clock(Date.now()) } }),
  'edit-log': (el) => { const l = s.logs.find((x) => x.id === el.dataset.id); go('logForm', { errorField: '', estimated: false, form: { ...l, time: R.clock(l.at) } }); },
  nut: (el) => { s.nut = el.dataset.val; render(); },
  estimate,
  'save-log': () => guard(async () => {
    readLog();
    const out = R.makeLog(s.form);
    if (out.error) { s.error = out.error; s.errorField = out.field; render(); return $(out.field).focus(); }
    await saveLog(out.log); go('diary'); toast('記好了');
  }),
  again: (el) => guard(async () => {
    const u = R.usuals(s.logs).find((x) => x.name === el.dataset.name); if (!u) return;
    const log = R.logAgain(u); await saveLog(log); render();
    toast(`記了${log.name}`, async () => { await saveLog(null, log.id); if (['diary', 'home'].includes(s.view)) render(); });
  }),
  favs: () => go('favs'),
  'open-fav': (el) => go('recipe', { recipeFrom: 'favs', recipe: R.fromFav(s.favs.find((f) => f.id === el.dataset.id), s.items, s.settings) }),
  fav: () => toggleFav(s.recipe),
  'fav-log': (el) => { const l = s.logs.find((x) => x.id === el.dataset.id); toggleFav(R.fromFav(l.recipe, s.items, s.settings)); },
  'log-recipe': (el) => go('recipe', { recipeFrom: 'diary', recipe: R.fromFav(s.logs.find((x) => x.id === el.dataset.id).recipe, s.items, s.settings) }),
  'drop-log': (el) => guard(async () => {
    const l = s.logs.find((x) => x.id === el.dataset.id);
    await saveLog(null, l.id); render(); toast(`${l.name}刪除了`, async () => { await saveLog(l); render(); });
  }),
  idea: (el) => ask(el.textContent),
  send: () => ask($('say').value),
  'retry-chat': () => answer(),
  cook: () => go('cook'),
  meal: (el) => { s.plan.meal = el.dataset.val; render(); },
  less: () => setMinutes(s.plan.minutes - R.TIME.step),
  longer: () => setMinutes(s.plan.minutes + R.TIME.step),
  think: () => recommend(),
  more: () => recommend(true),
  'retry-cook': () => recommend(),
  recipe: (el) => go('recipe', { recipeFrom: '', recipe: s.cook.recipes[Number(el.dataset.n)] }),
  'back-cook': () => go(root.clientWidth >= 860 ? 'home' : 'cook'),
  'back-recipe': () => go('recipe'),
  cooked: () => go('cooked', { used: s.recipe.uses.filter((u) => u.id && s.items.some((i) => i.id === u.id)).map((u) => ({ id: u.id, done: true })) }),
  used: (el) => { s.used.find((u) => u.id === el.dataset.id).done = el.dataset.val === 'done'; render(); [...root.querySelectorAll('.opt')].find((b) => b.dataset.id === el.dataset.id && b.dataset.val === el.dataset.val)?.focus(); },
  'commit-cook': () => guard(async () => {
    const pick = (done) => s.used.filter((u) => u.done === done).map((u) => s.items.find((i) => i.id === u.id));
    const gone = pick(true), left = pick(false), r = s.recipe;
    const log = R.cookLog(r); r.favId = log.recipe.id;
    await save({ del: gone.map((i) => i.id), set: left.map((i) => ({ ...i, partial: true })), log });
    go('home');
    toast(`${gone.length + left.length ? '冰箱更新好了' : '記到飲食紀錄了'}。好吃的話，到紀錄收藏`, async () => { await save({ set: [...gone, ...left], delLog: log.id }); if (s.view === 'home') render(); });
  }),
};
document.addEventListener('click', (e) => { if (s.menu && !e.target.closest('.account')) { s.menu = false; render(); } }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && s.chat.open && !s.menu && side.contains(document.activeElement)) return acts['close-chat']();
  if (e.key === 'Escape' && s.menu) { s.menu = false; render(); $('me')?.focus(); } });
root.addEventListener('error', (e) => { if (e.target.matches?.('.avatar img')) e.target.remove(); }, true); // 頭像載不到就顯示名字的第一個字
document.body.addEventListener('click', (e) => { const el = e.target.closest('button[data-act]'); if (el) acts[el.dataset.act]?.(el); });
document.body.addEventListener('input', (e) => {
  if (e.target.id === 'say') s.chat.draft = e.target.value;
  if (e.target.id === 'mins') { $('minsText').textContent = `${e.target.value} 分鐘`; e.target.setAttribute('aria-valuetext', `${e.target.value} 分鐘`); } // 拖的時候先只換數字，放開才重畫
});
document.body.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'say' && matchMedia('(pointer:fine)').matches) { e.preventDefault(); acts.send(); }
  if (e.key === 'Enter' && !e.isComposing && e.target.id === 'tool') { e.preventDefault(); acts['add-tool'](); } });
document.body.addEventListener('submit', (e) => { e.preventDefault(); acts[e.target.dataset.act]?.(); });
root.addEventListener('change', (e) => {
  if (e.target.type === 'file') { const list = [...e.target.files]; e.target.value = ''; return pickPhotos(list); }
  if (e.target.id === 'mins') return setMinutes(e.target.value);
  if (e.target.id === 'cat') {
    readForm(); const f = s.form, cat = e.target.value, loc = R.bestLoc(cat, f.loc);
    relocate(R.isDate(f.expires) && R.daysLeft(f) < 0 ? { cat, loc } : { cat, loc, expires: R.estimate(cat, loc, f.isNew || loc !== 'fridge' ? R.today() : f.bought) });
  }
});
// 電腦版可以把照片拖進來。只在看得到照片說明的畫面接受，其他地方只擋住瀏覽器直接開圖。
const hasFile = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
const canDrop = () => s.settings && (s.view === 'add' || (s.view === 'home' && !s.items.length));
addEventListener('dragover', (e) => { if (!hasFile(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = canDrop() ? 'copy' : 'none'; document.body.classList.toggle('dropping', !!canDrop()); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', (e) => { if (!hasFile(e)) return; e.preventDefault(); document.body.classList.remove('dropping'); if (canDrop()) pickPhotos(e.dataTransfer.files); });
// 放著過夜再打開，天數要更新
let day = R.today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && day !== R.today()) { day = R.today(); if (s.view === 'home') { resetCook(); render(); } } });

const focusChat = () => [...root.querySelectorAll('[data-act=chat]')].find((b) => b.offsetParent)?.focus({ preventScroll: true });
function rememberChat(open) { if (wide()) try { localStorage.setItem('ff-chat', open ? '1' : '0'); } catch { /* 記不住也沒關係 */ } }
function chatWasOpen() { try { return localStorage.getItem('ff-chat') !== '0'; } catch { return true; } }

/* ---------- 啟動 ---------- */
async function enter() {
  s.settings = await db.getSettings();
  [s.items, s.logs, s.favs] = await Promise.all([db.getItems(), db.getLogs(), db.getFavs()]);
  if (s.settings) go('home', {}, { replace: true });
  else go('settings', { form: structuredClone(R.DEFAULT_SETTINGS), addTool: false, toolError: '', goalError: '', kcalError: '' }, { replace: true });
}
installIcons();
db.onUser(async (user) => {
  job++; s = { ...fresh(), user }; lastView = '';
  if (!user) return go('login', {}, { replace: true });
  try { if (await db.isMember()) await enter(); else go('invite', {}, { replace: true }); }
  catch (e) { console.error(e); go('fatal', { error: navigator.onLine === false ? '現在沒有網路。連上網路後再重新整理。' : '連線出了問題。請稍後重新整理。' }, { replace: true }); }
});
if ('serviceWorker' in navigator && location.protocol === 'https:' && !db.demo) navigator.serviceWorker.register('./sw.js').catch(() => {});

// 業務規則：不碰畫面、不碰網路，方便單獨測試。
export const SOON_DAYS = 2;
export const MEALS = ['早餐', '午餐', '晚餐'];
export const TIME = { min: 5, max: 90, step: 5, start: 20 }; // 想花幾分鐘煮
export const readMinutes = (v) => { const n = Number(v); return v == null || v === '' || Number.isNaN(n) ? TIME.start : Math.min(TIME.max, Math.max(TIME.min, Math.round(n / TIME.step) * TIME.step)); };
// 沒選的話，依台灣時間猜：4 到 10 點早餐、10 到 16 點午餐，其他是晚餐
export const mealNow = (ms = Date.now()) => { const h = Number(clock(ms).slice(0, 2)); return h >= 4 && h < 10 ? '早餐' : h >= 10 && h < 16 ? '午餐' : '晚餐'; };
export const MIN_PROTEIN = 30;
export const MAX_PHOTO_ITEMS = 30;
export const MAX_PHOTOS = 5; // 一次最多幾張，合併成一次辨識
export const photoWait = (base, n) => base + (n - 1) * 5000; // 照片越多等越久（毫秒）
export const LOCS = { fridge: '冷藏', freezer: '冷凍', room: '常溫' };
export const EQUIPMENT = ['瓦斯爐或電磁爐', '電鍋', '氣炸鍋', '烤箱', '微波爐'];
export const MAX_EQUIPMENT = 10; // 內建加自訂，和 firestore.rules 的上限一致
export const SEASONINGS = ['油', '鹽', '醬油', '胡椒', '蒜頭', '米酒', '辣椒', '麻油', '咖哩粉'];
export const DEFAULT_SETTINGS = { equipment: [], seasonings: ['油', '鹽', '醬油', '胡椒', '蒜頭'], avoid: '', goal: null };
export const MAX_GOAL = 400;   // 每日蛋白質目標上限（克）
export const MAX_FAVS = 50;    // 最多收藏幾道
export const MAX_USUALS = 6;   // 「再記一次」最多顯示幾個

// null = 不能放在那裡
export const CATS = {
  poultry:   { label: '生雞肉、禽肉',     fridge: 2,  freezer: 270,  room: null, icon: 'chicken', raw: true },
  ground:    { label: '絞肉',             fridge: 2,  freezer: 90,   room: null, icon: 'meat', raw: true },
  meat:      { label: '牛、豬、羊肉',     fridge: 3,  freezer: 120,  room: null, icon: 'meat', raw: true },
  fish:      { label: '魚',               fridge: 2,  freezer: 60,   room: null, icon: 'salmon', raw: true },
  shrimp:    { label: '蝦',               fridge: 3,  freezer: 180,  room: null, icon: 'shrimp', raw: true },
  egg:       { label: '帶殼生蛋',         fridge: 21, freezer: null, room: null, icon: 'egg', raw: true },
  deli:      { label: '火腿、即食肉',     fridge: 3,  freezer: 30,   room: null, icon: 'ham' },
  leftover:  { label: '熟食、剩菜',       fridge: 3,  freezer: 60,   room: null, icon: 'bowl' },
  leafy:     { label: '葉菜',             fridge: 4,  freezer: 30,   room: 4,    icon: 'bokchoy' },
  cabbage:   { label: '高麗菜、大白菜',   fridge: 7,  freezer: 60,   room: 4,    icon: 'cabbage' },
  mushroom:  { label: '菇類',             fridge: 5,  freezer: 30,   room: 5,    icon: 'mushroom' },
  vegetable: { label: '其他蔬菜',         fridge: 7,  freezer: 60,   room: 5,    icon: 'pepper' },
  root:      { label: '根莖類',           fridge: 14, freezer: 60,   room: 5,    icon: 'carrot' },
  bulb:      { label: '洋蔥、蒜頭、馬鈴薯', fridge: 14, freezer: 60, room: 14,  icon: 'onion' },
  fruit:     { label: '水果',             fridge: 7,  freezer: 60,   room: 5,    icon: 'apple' },
  tofu:      { label: '豆腐',             fridge: 4,  freezer: 60,   room: null, icon: 'tofu' },
  dairy:     { label: '鮮奶、優格',       fridge: 7,  freezer: 30,   room: null, icon: 'milk' },
  bread:     { label: '麵包、吐司',       fridge: 7,  freezer: 90,   room: 3,    icon: 'bread' },
  other:     { label: '其他（米、麵、罐頭）', fridge: 5, freezer: 30, room: 180,  icon: 'jar' },
};

/* ---------- 日期（一律用台灣時間） ---------- */
export function today(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
const toUTC = (d) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
export const addDays = (d, n) => new Date(toUTC(d) + n * 864e5).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((toUTC(a) - toUTC(b)) / 864e5);
export function isDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toUTC(s)) && new Date(toUTC(s)).toISOString().slice(0, 10) === s;
}
export function shortDate(d, base = today()) {
  const [y, m, dd] = d.split('-').map(Number);
  const by = Number(base.slice(0, 4));
  return `${y === by ? '' : y === by + 1 && diffDays(d, base) > 60 ? '明年 ' : ''}${m}/${dd}`;
}

/* ---------- 保存天數 ---------- */
export const canStore = (cat, loc) => CATS[cat]?.[loc] != null;
export function bestLoc(cat, loc) {
  return canStore(cat, loc) ? loc : ['fridge', 'freezer', 'room'].find((l) => canStore(cat, l));
}
export const estimate = (cat, loc, from) => addDays(from, CATS[cat][loc]);
export const daysLeft = (item, t = today()) => diffDays(item.expires, t);

// 改變存放位置：已經過期的不會因為換位置就「變新鮮」
export function moveItem(item, loc, t = today()) {
  if (!canStore(item.cat, loc)) return { ...item };
  if (loc === item.loc) return { ...item };
  if (daysLeft(item, t) < 0) return { ...item, loc };
  return { ...item, loc, expires: estimate(item.cat, loc, t) };
}

export function groupItems(items, t = today()) {
  const g = { expired: [], soon: [], week: [], later: [] };
  const sorted = [...items].sort((a, b) => a.expires.localeCompare(b.expires) || a.name.localeCompare(b.name, 'zh-Hant'));
  for (const i of sorted) {
    const d = daysLeft(i, t);
    g[d < 0 ? 'expired' : d <= SOON_DAYS ? 'soon' : d <= 7 ? 'week' : 'later'].push(i);
  }
  return g;
}
export const daysText = (d) => (d < 0 ? `過 ${-d} 天` : d === 0 ? '今天到期' : `剩 ${d} 天`);

// 加一種自訂廚具。回傳新清單，或說明為什麼不能加。
export function addEquipment(list, raw) {
  const name = text(raw, 12);
  if (!name) return { error: '請輸入廚具名稱。' };
  if (list.includes(name)) return { list };
  if (list.length >= MAX_EQUIPMENT) return { error: `最多選 ${MAX_EQUIPMENT} 種廚具。` };
  return { list: [...list, name] };
}

/* ---------- 食材資料 ---------- */
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
export const newId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export function makeItem({ name, qty, cat, loc, expires, bought }, t = today()) {
  const c = CATS[cat] ? cat : 'other';
  const l = bestLoc(c, loc);
  const b = isDate(bought) ? bought : t;
  return { id: newId(), name: text(name, 40), qty: text(qty, 20), cat: c, loc: l, bought: b, expires: isDate(expires) ? expires : estimate(c, l, b), partial: false };
}

// AI 常把這幾樣分錯，天數會差很多（例如吐司被當成米麵罐頭），所以用名稱再對一次。
const RENAME = [[/(吐司|麵包|饅頭|貝果|餐包)$/, 'bread'], [/(洋蔥|大蒜|蒜頭|馬鈴薯|洋芋)$/, 'bulb'], [/(高麗菜|大白菜|包心白菜|娃娃菜)$/, 'cabbage']];
const MIXED = ['other', 'root', 'leafy', 'vegetable'];
export const fixCat = (name, cat) => ((MIXED.includes(cat) || !CATS[cat]) && RENAME.find(([re]) => re.test(name))?.[1]) || cat;
// 「其他」放常溫會給半年，只有看得出是乾貨或罐頭才不用再確認
const DRY = /米|麵|粉|罐|醬|油|醋|糖|鹽|茶|咖啡|餅乾|堅果|杏仁|花生|腰果|核桃|燕麥|穀|豆$|乾$|海苔/;

// AI 辨識結果 -> 確認清單。格式不對就丟錯，讓畫面顯示重試。
export function parsePhoto(raw, t = today()) {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!data || !Array.isArray(data.items)) throw new Error('bad-format');
  return data.items.filter((x) => x && text(x.name, 40)).slice(0, MAX_PHOTO_ITEMS).map((x) => {
    const n = Number(x.quantity);
    const qty = n > 0 ? `${n} ${text(x.unit, 8)}`.trim() : '';
    const item = makeItem({ name: x.name, qty, cat: fixCat(text(x.name, 40), x.category), loc: x.storage }, t);
    return { ...item, unsure: x.confident !== true || !CATS[x.category] || (item.cat === 'other' && item.loc === 'room' && !DRY.test(item.name)) };
  });
}

/* ---------- 推薦料理 ---------- */
export const splitAvoid = (s) => String(s ?? '').split(/[、，,;；\s]+/).map((x) => x.trim()).filter(Boolean);
export const hitsAvoid = (str, avoid) => avoid.some((a) => String(str).toLowerCase().includes(a.toLowerCase()));

export function usableItems(items, settings, t = today()) {
  const avoid = splitAvoid(settings.avoid);
  return items.filter((i) => daysLeft(i, t) >= 0 && !hitsAvoid(i.name, avoid));
}

export function recipeRequest(items, settings, minutes, exclude = [], t = today(), meal = '晚餐') {
  const list = usableItems(items, settings, t).sort((a, b) => a.expires.localeCompare(b.expires));
  const ids = new Map();
  const ingredients = list.map((i, n) => {
    ids.set(`i${n + 1}`, i.id);
    return { id: `i${n + 1}`, name: i.name, amount: i.partial ? `${i.qty || ''}（剩一些）` : i.qty, category: CATS[i.cat].label, storage: LOCS[i.loc], daysLeft: daysLeft(i, t) };
  });
  return { ids, payload: { meal, minutes, ingredients, equipment: settings.equipment, seasonings: settings.seasonings, avoid: splitAvoid(settings.avoid), exclude } };
}

// 用搜尋連結，不讓 AI 給網址，避免出現不存在的假連結。
// 料理名稱是 AI 取的，愛料理常常搜不到，所以改用前兩樣食材搜尋。
export function searchLinks(name, foods = []) {
  const main = foods.slice(0, 2), q = encodeURIComponent(main.join(' ') || name);
  return [
    { label: 'YouTube', hint: '影片', url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} 做法`)}` },
    { label: '愛料理', hint: main.length ? main.join('、') : '台灣網友的做法', url: `https://icook.tw/search/${q}` },
    { label: 'Google', hint: '更多食譜', url: `https://www.google.com/search?q=${encodeURIComponent(`${name} 食譜`)}` },
  ];
}

/* ---------- AI 錯誤 ---------- */
// quota = 整天的額度用完；busy = 只是太多人用（每分鐘 15 次）或 Google 忙不過來，等一下就好
export function aiErrorKind(e) {
  const all = `${e?.code ?? ''} ${e?.message ?? ''} ${JSON.stringify(e?.customErrorData ?? '')}`;
  if (/per ?day/i.test(all)) return 'quota';
  if (/\b(429|500|502|503|504)\b|resource.?exhausted|quota|overloaded|high demand|unavailable/i.test(all)) return 'busy';
  return 'other';
}
export async function withRetry(fn, waits = [2000, 5000], sleep = (ms) => new Promise((r) => setTimeout(r, ms))) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      const kind = aiErrorKind(e);
      if (kind !== 'busy' || i >= waits.length) throw kind === 'other' ? e : Object.assign(new Error(kind), { code: kind });
      await sleep(waits[i]);
    }
  }
}

/* ---------- 飲食紀錄 ---------- */
const twTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const clock = (ms) => twTime.format(new Date(ms));
const num = (v, max) => { const s = String(v ?? '').trim(); if (!s) return null; const n = Number(s); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n) : NaN; };
// 表單 -> 一筆紀錄。蛋白質和熱量可以不填。
export function makeLog({ id, kind, name, date, time, protein, kcal, used, recipe }, now = Date.now()) {
  const n = text(name, 30), p = num(protein, 500), k = num(kcal, 9999);
  if (!n) return { error: '請輸入吃了什麼。', field: 'food' };
  if (!isDate(date) || !/^\d{2}:\d{2}$/.test(time ?? '')) return { error: '請選日期和時間。', field: 'day' };
  const at = Date.parse(`${date}T${time}:00+08:00`);
  if (at > now + 60000) return { error: '時間還沒到，不能先記。', field: 'day' };
  if (Number.isNaN(p)) return { error: '蛋白質請填 0 到 500 的數字，或留空。', field: 'protein' };
  if (Number.isNaN(k)) return { error: '熱量請填 0 到 9999 的數字，或留空。', field: 'kcal' };
  return { log: { id: id ?? newId(), kind: kind === 'cook' ? 'cook' : 'ate', name: n, date, at, protein: p, kcal: k, used: used ?? [], ...(recipe && { recipe }) } };
}
// 每日蛋白質目標：留空就是不設定
export function readGoal(v) {
  const n = num(v, MAX_GOAL);
  return Number.isNaN(n) || n === 0 ? { error: `請填 1 到 ${MAX_GOAL} 的數字，或留空。` } : { goal: n };
}
// 最近七天（最後一天是今天）。平均只算有填克數的日子，今天還沒過完所以不算。
export function weekStats(logs, goal, t = today()) {
  const by = new Map(groupLogs(logs).map((d) => [d.date, d]));
  const days = Array.from({ length: 7 }, (_, n) => { const date = addDays(t, n - 6); return { date, protein: by.get(date)?.protein ?? 0, label: n === 6 ? '今天' : `週${'日一二三四五六'[new Date(toUTC(date)).getUTCDay()]}` }; });
  const past = days.slice(0, 6).filter((d) => d.protein > 0);
  return { days, counted: past.length, avg: past.length ? Math.round(past.reduce((n, d) => n + d.protein, 0) / past.length) : 0, hit: goal ? past.filter((d) => d.protein >= goal).length : 0 };
}
// 常吃的東西：從自己記的外食整理，記過越多次排越前面，數字用最近一次的
export function usuals(logs) {
  const m = new Map();
  for (const l of logs.filter((x) => x.kind === 'ate').sort((a, b) => b.at - a.at)) {
    const u = m.get(l.name); if (u) u.count++; else m.set(l.name, { name: l.name, protein: l.protein ?? null, kcal: l.kcal ?? null, count: 1 });
  }
  return [...m.values()].sort((a, b) => b.count - a.count).slice(0, MAX_USUALS); // sort 會保留原順序，同次數時最近的在前
}
export const logAgain = (u, now = Date.now()) => ({ id: newId(), kind: 'ate', name: u.name, date: today(new Date(now)), at: now, protein: u.protein, kcal: u.kcal, used: [] });

/* ---------- 收藏料理 ---------- */
// 資料庫規則的 minutes 上限是 30。超過的另外記在 uses 第一項，就不用改線上的規則。
export const toFav = (r, now = Date.now()) => ({ id: r.favId ?? newId(), name: r.name, minutes: r.minutes > 30 ? null : r.minutes, protein: r.protein, kcal: r.kcal, seasonings: r.seasonings, steps: r.steps, uses: r.uses.map(({ name, amount, cat }, n) => ({ name, amount, cat, ...(n === 0 && r.minutes > 30 && { total: r.minutes }) })), savedAt: now });
// 收藏 -> 可以煮的料理：對照現在冰箱裡還沒過期的食材，先用快到期的
export function fromFav(f, items, settings, t = today()) {
  const left = items.filter((i) => daysLeft(i, t) >= 0).sort((a, b) => a.expires.localeCompare(b.expires));
  const take = (test) => { const at = left.findIndex(test); return at < 0 ? null : left.splice(at, 1)[0].id; };
  const ids = f.uses.map((u) => take((i) => i.name === u.name)); // 名字完全一樣的先配對
  const uses = f.uses.map((u, n) => ({ ...u, id: ids[n] ?? take((i) => i.cat === u.cat && (i.name.includes(u.name) || u.name.includes(i.name))) }));
  const avoid = splitAvoid(settings.avoid), all = [f.name, ...f.uses.map((u) => u.name), ...f.steps.map((x) => `${x.title} ${x.text}`)].join(' ');
  return { ...f, minutes: f.minutes ?? f.uses[0]?.total ?? 30, favId: f.id, uses, missing: uses.filter((u) => !u.id).map((u) => u.name), avoided: avoid.filter((a) => hitsAvoid(all, [a])), raw: doneness(f.uses.map((u) => u.cat)) };
}
// 煮好的紀錄會連做法一起存，之後才能從紀錄收藏。和收藏用同一個 id，才知道收藏過了沒。
export const cookLog = (r, now = Date.now()) => ({ id: newId(), kind: 'cook', date: today(new Date(now)), at: now, name: r.name, protein: r.protein, kcal: r.kcal, used: r.uses.map((u) => u.name), recipe: toFav(r, now) });
// 資料庫規則沒有 recipe 欄位，所以存的時候放在 used 最後一項，讀出來再分開
export const packLog = ({ recipe, ...l }) => (recipe ? { ...l, used: [...(l.used ?? []), { recipe }] } : l);
export function unpackLog(l) {
  const used = l.used ?? [], recipe = used.find((u) => u?.recipe)?.recipe;
  return { ...l, used: used.filter((u) => typeof u === 'string'), ...(recipe && { recipe }) };
}
export function dayTitle(d, t = today()) {
  const gap = diffDays(t, d);
  if (gap === 0) return '今天'; if (gap === 1) return '昨天';
  return `${d.slice(0, 4) === t.slice(0, 4) ? '' : `${d.slice(0, 4)}/`}${Number(d.slice(5, 7))}/${Number(d.slice(8))}（週${'日一二三四五六'[new Date(toUTC(d)).getUTCDay()]}）`;
}
export function groupLogs(logs) {
  const days = new Map();
  for (const l of [...logs].sort((a, b) => b.at - a.at)) { if (!days.has(l.date)) days.set(l.date, []); days.get(l.date).push(l); }
  return [...days].map(([date, list]) => ({ date, list, protein: list.reduce((n, l) => n + (l.protein ?? 0), 0), unknown: list.filter((l) => l.protein == null).length }));
}

/* ---------- 問問冰箱 ---------- */
export const CHAT_MAX = 300;   // 每則訊息字數
export const CHAT_MEMORY = 8;  // 只帶最近幾則給 AI
export function chatContext(items, settings, recipe, logs = [], t = today()) {
  const row = (i) => ({ name: i.name, amount: i.partial ? `${i.qty}（剩一些）` : i.qty, storage: LOCS[i.loc], daysLeft: daysLeft(i, t), status: status(daysLeft(i, t)) });
  const status = (d) => (d < 0 ? '已過估計期限' : d <= SOON_DAYS ? '快過期，先吃' : d <= 7 ? '這週吃完就好' : '還能放很久，不急');
  const sorted = [...items].sort((a, b) => a.expires.localeCompare(b.expires));
  return {
    fridge: sorted.filter((i) => daysLeft(i, t) >= 0).map(row), pastEstimatedDate: sorted.filter((i) => daysLeft(i, t) < 0).map(row),
    equipment: settings.equipment, seasonings: settings.seasonings, avoid: splitAvoid(settings.avoid),
    proteinGoal: settings.goal ?? '沒有設定',
    eatenToday: logs.filter((l) => l.date === t).map((l) => ({ name: l.name, protein: l.protein ?? '不知道', time: clock(l.at) })),
    currentRecipe: recipe ? { name: recipe.name, minutes: recipe.minutes, ingredients: recipe.uses.map((u) => `${u.name} ${u.amount}`.trim()), steps: recipe.steps.map((x) => `${x.title}：${x.text}`) } : null,
  };
}
// AI 回答只當純文字顯示，順便拿掉 Markdown 符號
export const cleanReply = (s) => String(s ?? '').replace(/\*\*|__|`/g, '').replace(/^#{1,6}\s*/gm, '').replace(/^\s*[*-]\s+/gm, '・').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1500);

// 熟度提醒固定由程式寫，不靠 AI 記得。
export function doneness(cats) {
  const has = (...c) => c.some((x) => cats.includes(x));
  return [
    has('poultry') && '雞肉和禽肉：切開最厚的地方，沒有粉紅色、流出的肉汁是清的，才算熟。',
    has('ground', 'meat') && '豬肉和絞肉：切開中間沒有粉紅色，才算熟。',
    has('fish') && '魚：肉變成不透明，用筷子能輕鬆剝開，才算熟。',
    has('shrimp') && '蝦：整隻變紅、肉不透明，才算熟。',
    has('egg') && '蛋：蛋白和蛋黃都凝固，才算熟。',
  ].filter(Boolean);
}

// 逐道檢查 AI 給的料理，不合規則的直接不顯示。
export function checkRecipes(raw, { ids, payload }, items, t = today()) {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!data || !Array.isArray(data.recipes)) throw new Error('bad-format');
  const byId = new Map(items.map((i) => [i.id, i]));
  const ok = [], seen = new Set();
  let low = 0, rejected = 0;
  for (const r of data.recipes) {
    const uses = Array.isArray(r?.ingredients) ? r.ingredients : [];
    const steps = Array.isArray(r?.steps) ? r.steps : [];
    const name = text(r?.name, 30);
    const seasonings = Array.isArray(r?.seasonings) ? r.seasonings.map(String) : [];
    const equipment = Array.isArray(r?.equipment) ? r.equipment.map(String) : [];
    const good = name && !seen.has(name)
      && Number(r.minutes) > 0 && Number(r.minutes) <= payload.minutes
      && Number(r.protein) > 0 && Number(r.kcal) > 0
      && uses.length > 0 && uses.every((u) => u && ids.has(u.id) && byId.has(ids.get(u.id)))
      && steps.length > 0 && steps.length <= 8 && steps.every((s) => s && text(s.text, 200))
      && seasonings.every((s) => payload.seasonings.includes(s))
      && equipment.every((e) => payload.equipment.includes(e))
      && !hitsAvoid([name, ...steps.map((s) => `${s.title} ${s.text}`), ...uses.map((u) => byId.get(ids.get(u.id))?.name)].join(' '), payload.avoid);
    if (!good) { rejected++; continue; }
    if (Number(r.protein) < MIN_PROTEIN) { low++; continue; }
    seen.add(name);
    const used = [...new Map(uses.map((u) => { const i = byId.get(ids.get(u.id)); return [i.id, { id: i.id, name: i.name, cat: i.cat, amount: text(u.amount, 20) }]; })).values()];
    ok.push({
      name, minutes: Math.round(r.minutes), protein: Math.round(r.protein), kcal: Math.round(r.kcal), uses: used, seasonings,
      steps: steps.map((s) => ({ title: text(s.title, 30), text: text(s.text, 200) })),
      soon: used.filter((u) => daysLeft(byId.get(u.id), t) <= SOON_DAYS).map((u) => u.name),
      raw: doneness(used.map((u) => byId.get(u.id).cat)),
    });
  }
  ok.sort((a, b) => b.soon.length - a.soon.length);
  const suggestion = text(data.suggestion, 60);
  return { recipes: ok.slice(0, 3), low: ok.length === 0 && (low > 0 || data.recipes.length === 0), rejected, suggestion };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../js/rules.js';
const T = '2026-12-28';
const mk = (name, cat, loc, bought) => R.makeItem({ name, cat, loc, bought, qty: '1 份' }, T);
const S = { equipment: ['瓦斯爐或電磁爐'], seasonings: ['油', '鹽'], avoid: '' };
const rec = (o = {}) => ({ name: '測試料理', minutes: 15, protein: 40, kcal: 300, ingredients: [{ id: 'i1', amount: '1 片' }], seasonings: ['油'], equipment: ['瓦斯爐或電磁爐'], steps: [{ title: '中火，5 分鐘', text: '煎到金黃。' }], ...o });
const run = (items, r, s = S, min = 20) => R.checkRecipes({ recipes: [].concat(r) }, R.recipeRequest(items, s, min, [], T), items, T);

test('日期用台灣時間', () => {
  assert.equal(R.today(new Date('2026-12-28T15:59:00Z')), '2026-12-28');
  assert.equal(R.today(new Date('2026-12-28T16:01:00Z')), '2026-12-29');
  assert.equal(R.addDays('2026-12-28', 5), '2027-01-02');
  assert.equal(R.isDate('2026-02-30'), false);
});
test('保存天數照規格書', () => {
  const want = { poultry: [2, 270], ground: [2, 90], meat: [3, 120], fish: [2, 60], shrimp: [3, 180], egg: [21, null], deli: [3, 30], leftover: [3, 60], leafy: [4, 30], mushroom: [5, 30], vegetable: [7, 60], root: [14, 60], fruit: [7, 60], tofu: [4, 60], dairy: [7, 30], other: [5, 30] };
  for (const [k, [f, z]] of Object.entries(want)) assert.deepEqual([R.CATS[k].fridge, R.CATS[k].freezer], [f, z], k);
  assert.equal(R.CATS.other.room, 180); assert.equal(R.CATS.vegetable.room, 5);
});
test('真照片抓到的錯：吐司不能放半年、高麗菜蒜頭不該太短', () => {
  const see = (name, category, storage) => R.parsePhoto({ items: [{ name, quantity: 1, unit: '份', category, storage, confident: true }] }, T)[0];
  assert.deepEqual([see('全麥吐司', 'other', 'room').cat, see('吐司', 'other', 'room').expires], ['bread', '2026-12-31']);
  assert.equal(see('高麗菜', 'leafy', 'fridge').expires, '2027-01-04'); assert.equal(see('大蒜', 'root', 'room').expires, '2027-01-11'); assert.equal(see('馬鈴薯', 'root', 'room').cat, 'bulb');
  for (const [n, c] of [['麵包粉', 'other'], ['蒜頭酥', 'other'], ['馬鈴薯沙拉', 'leftover'], ['炒高麗菜', 'leftover'], ['紅蘿蔔', 'root'], ['菠菜', 'leafy']]) assert.equal(see(n, c, 'fridge').cat, c, n);
  assert.equal(see('白米', 'other', 'room').unsure, false); assert.equal(see('神秘點心', 'other', 'room').unsure, true);
});
test('雞肉改放冷凍會重算；蛋不能冷凍；雞肉不能常溫', () => {
  const c = mk('雞胸肉', 'poultry', 'fridge');
  assert.equal(c.expires, '2026-12-30');
  assert.equal(R.moveItem(c, 'freezer', T).expires, '2027-09-24');
  assert.equal(R.moveItem(mk('蛋', 'egg', 'fridge'), 'freezer', T).loc, 'fridge');
  assert.equal(mk('雞', 'poultry', 'room').loc, 'fridge');
});
test('過期食材換位置不會變新鮮', () => {
  const c = mk('雞胸肉', 'poultry', 'fridge', '2026-12-20');
  assert.equal(R.moveItem(c, 'freezer', T).expires, c.expires);
});
test('分層：0 到 2 天、3 到 7 天、8 天以上、過期', () => {
  const at = (n) => ({ ...mk(`x${n}`, 'other', 'fridge'), expires: R.addDays(T, n) });
  const g = R.groupItems([-1, 0, 2, 3, 7, 8].map(at), T);
  assert.deepEqual([g.expired.length, g.soon.length, g.week.length, g.later.length], [1, 2, 2, 1]);
});
test('辨識結果：上限 30、分類不明標請確認、格式錯誤會丟錯', () => {
  const items = Array.from({ length: 40 }, (_, i) => ({ name: `菜${i}`, quantity: 1, unit: '把', category: 'leafy', storage: 'fridge', confident: true }));
  assert.equal(R.parsePhoto({ items }, T).length, 30);
  const [a] = R.parsePhoto({ items: [{ name: '怪東西', category: 'zzz', confident: true }] }, T);
  assert.equal(a.cat, 'other'); assert.equal(a.unsure, true);
  assert.throws(() => R.parsePhoto('不是 JSON')); assert.throws(() => R.parsePhoto({}));
});
test('推薦不會用過期或禁忌食材', () => {
  const items = [mk('豆腐', 'tofu', 'fridge', '2026-12-01'), mk('牛肉片', 'meat', 'fridge'), mk('雞胸肉', 'poultry', 'fridge')];
  assert.deepEqual(R.recipeRequest(items, { ...S, avoid: '花生、牛肉' }, 20, [], T).payload.ingredients.map((i) => i.name), ['雞胸肉']);
});
test('不合規則的料理會被擋掉', () => {
  const items = [mk('雞胸肉', 'poultry', 'fridge')];
  assert.equal(run(items, rec()).recipes.length, 1);
  const bad = {
    超過時間: { minutes: 25 }, 沒有的食材: { ingredients: [{ id: 'i9', amount: '1' }] }, 沒勾的調味料: { seasonings: ['麻油'] },
    沒有的廚具: { equipment: ['烤箱'] }, 超過八步: { steps: Array(9).fill({ title: 'a', text: 'b' }) }, 沒步驟: { steps: [] }, 沒蛋白質數字: { protein: 'x' },
  };
  for (const [k, v] of Object.entries(bad)) assert.equal(run(items, rec(v)).recipes.length, 0, k);
  assert.equal(run(items, rec({ steps: [{ title: '收尾', text: '撒上花生碎。' }] }), { ...S, avoid: '花生' }).recipes.length, 0);
});
test('搜尋連結：網址正確編碼，名稱裡的符號不會弄壞網址', () => {
  assert.equal(R.searchLinks('怪菜名', ['雞胸肉', '青江菜', '蛋'])[1].url, `https://icook.tw/search/${encodeURIComponent('雞胸肉 青江菜')}`);
  const l = R.searchLinks('蒜香&雞胸 #1');
  assert.equal(l.length, 3);
  for (const x of l) { const u = new URL(x.url); assert.equal(u.protocol, 'https:'); assert.equal(u.hash, ''); assert.ok(decodeURIComponent(u.href.replace(/\+/g, ' ')).includes('蒜香&雞胸 #1')); }
});
test('聊天：過期食材分開、帶上禁忌和料理、回答去掉 Markdown', () => {
  const c = R.chatContext([mk('豆腐', 'tofu', 'fridge', '2026-12-01'), mk('雞胸肉', 'poultry', 'fridge')], { ...S, avoid: '花生' }, { name: 'A', minutes: 10, uses: [{ name: '雞胸肉', amount: '1 片' }], steps: [{ title: '切', text: '切片' }] }, [{ date: T, at: Date.parse(`${T}T12:00:00+08:00`), name: '便當', protein: null }, { date: '2026-12-27', at: 0, name: '舊的', protein: 9 }], T);
  assert.deepEqual(c.eatenToday, [{ name: '便當', kcal: '不知道', protein: '不知道', carbs: '不知道', fat: '不知道', fiber: '不知道', time: '12:00' }]);
  assert.deepEqual(c.fridge.map((i) => i.name), ['雞胸肉']); assert.deepEqual(c.pastEstimatedDate.map((i) => i.name), ['豆腐']);
  assert.equal(c.fridge[0].status, '快過期，先吃'); assert.deepEqual(c.avoid, ['花生']); assert.equal(c.currentRecipe.name, 'A');
  assert.equal(R.cleanReply('## 標題\n**粗體**\n- 一'), '標題\n粗體\n・一');
});
test('AI 塞車會自動重試，整天用完不重試', async () => {
  const err = (m, d) => Object.assign(new Error(m), { customErrorData: d });
  assert.equal(R.aiErrorKind(err('[429 ] Resource has been exhausted')), 'busy'); assert.equal(R.aiErrorKind(err('[503 ] The model is overloaded')), 'busy');
  assert.equal(R.aiErrorKind(err('[429 ] quota', { errorDetails: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] }] })), 'quota');
  assert.equal(R.aiErrorKind(err('[429 ] quota', { errorDetails: [{ violations: [{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier' }] }] })), 'busy');
  assert.equal(R.aiErrorKind(err('[403 ] App Check')), 'other');
  const waits = []; let n = 0; const nap = async (ms) => { waits.push(ms); };
  assert.equal(await R.withRetry(async () => { if (++n < 3) throw err('[503 ]'); return 'ok'; }, [1, 2], nap), 'ok'); assert.deepEqual(waits, [1, 2]);
  await assert.rejects(R.withRetry(async () => { throw err('[429 ]'); }, [1], nap), { code: 'busy' });
  n = 0; await assert.rejects(R.withRetry(async () => { n++; throw err('PerDay'); }, [1], nap), { code: 'quota' }); assert.equal(n, 1);
});
test('飲食紀錄：檢查欄位、台灣時間、每天加總', () => {
  const now = Date.parse('2026-12-28T20:00:00+08:00'), f = { name: ' 雞腿便當 ', date: T, time: '12:30', protein: '35', kcal: '' };
  const { log } = R.makeLog(f, now);
  assert.equal(log.name, '雞腿便當'); assert.equal(log.protein, 35); assert.equal(log.kcal, null); assert.equal(log.kind, 'ate'); assert.equal(R.clock(log.at), '12:30');
  assert.equal(R.makeLog({ ...f, name: ' ' }, now).field, 'food'); assert.equal(R.makeLog({ ...f, time: '23:00' }, now).field, 'day');
  assert.equal(R.makeLog({ ...f, protein: 'abc' }, now).field, 'protein'); assert.equal(R.makeLog({ ...f, protein: '-1' }, now).field, 'protein'); assert.equal(R.makeLog({ ...f, kcal: '99999' }, now).field, 'kcal');
  const b = R.makeLog({ ...f, protein: '', time: '08:00' }, now).log, c = R.makeLog({ ...f, date: '2026-12-27' }, now).log;
  const g = R.groupLogs([b, c, log]); assert.deepEqual(g.map((d) => [d.date, d.list.length, d.protein, d.unknown]), [[T, 2, 35, 1], ['2026-12-27', 1, 35, 0]]); assert.equal(g[0].list[0].id, log.id);
  assert.equal(R.dayTitle(T, T), '今天'); assert.equal(R.dayTitle('2026-12-27', T), '昨天'); assert.equal(R.dayTitle('2026-12-26', T), '12/26（週六）'); assert.equal(R.dayTitle('2025-12-26', T), '2025/12/26（週五）');
});
test('蛋白質目標：可以留空，亂填會擋', () => {
  assert.equal(R.readGoal('').goal, null); assert.equal(R.readGoal(null).goal, null); assert.equal(R.readGoal(' 120 ').goal, 120);
  for (const x of ['0', '-5', '401', '很多']) assert.ok(R.readGoal(x).error, x);
  const l = (date, protein) => ({ date, at: Date.parse(`${date}T12:00:00+08:00`), protein, kind: 'ate', name: 'x' });
  const w = R.weekStats([l(T, 50), l('2026-12-27', 100), l('2026-12-27', 30), l('2026-12-25', 80), l('2026-12-24', null), l('2026-12-21', 500)], 120, T);
  assert.deepEqual(w.days.map((d) => d.value), [0, 0, 0, 80, 0, 130, 50]); assert.equal(w.days[0].date, '2026-12-22'); assert.equal(w.days[5].label, '週日'); assert.equal(w.days[6].label, '今天');
  assert.deepEqual([w.counted, w.avg, w.hit], [2, 105, 1]); assert.equal(R.weekStats([], null, T).avg, 0);
});
test('再記一次：次數多的在前、數字用最近的、不含自己煮的', () => {
  const l = (name, at, protein, kind = 'ate') => ({ name, at, protein, kcal: null, kind });
  const u = R.usuals([l('便當', 1, 30), l('便當', 5, 35), l('乳清', 9, 24), l('豆漿', 3, null), l('炒雞', 10, 40, 'cook')]);
  assert.deepEqual(u.map((x) => [x.name, x.protein, x.count]), [['便當', 35, 2], ['乳清', 24, 1], ['豆漿', null, 1]]);
  const g = R.logAgain(u[0], Date.parse('2026-12-28T16:30:00Z')); assert.equal(g.date, '2026-12-29'); assert.equal(g.kind, 'ate'); assert.equal(g.protein, 35);
});
test('收藏：存下完整做法，再打開時對照現在的冰箱', () => {
  const items = [mk('雞胸肉', 'poultry', 'fridge'), mk('青江菜', 'leafy', 'fridge')];
  const r = run(items, rec({ ingredients: [{ id: 'i1', amount: '1 片' }, { id: 'i2', amount: '1 把' }] })).recipes[0], f = R.toFav(r, 5);
  assert.deepEqual(Object.keys(f).sort(), ['id', 'kcal', 'minutes', 'name', 'protein', 'savedAt', 'seasonings', 'steps', 'uses']);
  assert.deepEqual(Object.keys(f.uses[0]).sort(), ['amount', 'cat', 'name']);
  const full = R.fromFav(f, items, S, T); assert.deepEqual(full.missing, []); assert.equal(full.uses.find((u) => u.name === '雞胸肉').id, items[0].id); assert.match(full.raw.join(), /粉紅色/);
  assert.deepEqual(R.fromFav(f, [], S, T).missing.sort(), ['雞胸肉', '青江菜'].sort());
  const old = mk('雞胸肉', 'poultry', 'fridge', '2026-12-01'), near = mk('去皮雞胸肉', 'poultry', 'fridge'), other = mk('雞胸肉口味餅乾', 'other', 'room');
  assert.deepEqual(R.fromFav(f, [old, other], S, T).missing.includes('雞胸肉'), true); assert.equal(R.fromFav(f, [old, near], S, T).uses.find((u) => u.name === '雞胸肉').id, near.id);
  assert.deepEqual(R.fromFav(f, items, { ...S, avoid: '雞胸、花生' }, T).avoided, ['雞胸']);
});
test('哪一餐與時間：依台灣時間猜、時間限制 5 到 90、會傳給 AI', () => {
  const at = (h) => R.mealNow(Date.parse(`2026-12-29T${h}:00+08:00`));
  assert.deepEqual(['03:59', '04:00', '09:59', '10:00', '15:59', '16:00', '23:00'].map(at), ['晚餐', '早餐', '早餐', '午餐', '午餐', '晚餐', '晚餐']);
  assert.deepEqual([null, '', 'x', 1, 47, 48, 500, -5].map(R.readMinutes), [20, 20, 20, 5, 45, 50, 90, 5]);
  const items = [mk('雞胸肉', 'poultry', 'fridge')]; assert.equal(R.recipeRequest(items, S, 45, [], T, '早餐').payload.meal, '早餐');
  const r = run(items, rec({ minutes: 45, ingredients: [{ id: 'i1', amount: '1 片' }] }), S, 45).recipes[0], f = R.toFav(r);
  assert.equal(f.minutes, null); assert.equal(R.fromFav(f, items, S, T).minutes, 45); assert.equal(R.fromFav(R.toFav({ ...r, minutes: 18 }), items, S, T).minutes, 18);
});
test('從紀錄收藏：做法跟著紀錄存，修改紀錄也不會不見', () => {
  const items = [mk('雞胸肉', 'poultry', 'fridge')], r = run(items, rec({ ingredients: [{ id: 'i1', amount: '1 片' }] })).recipes[0];
  const l = R.cookLog(r, Date.parse('2026-12-29T12:00:00+08:00')), p = R.packLog(l);
  assert.deepEqual(Object.keys(p).sort(), ['at', 'date', 'id', 'kcal', 'kind', 'name', 'protein', 'used']); assert.equal(p.used.length, 2); assert.deepEqual(R.unpackLog(p), l);
  assert.deepEqual(R.unpackLog({ name: '舊紀錄', used: ['蛋'] }), { name: '舊紀錄', used: ['蛋'], carbs: null, fat: null, fiber: null });
  const e = R.makeLog({ ...l, time: '12:00', protein: '40', kcal: '' }, Date.parse('2026-12-29T13:00:00+08:00')).log; assert.deepEqual(e.recipe, l.recipe);
  const f = R.fromFav(l.recipe, items, S, T); assert.equal(f.steps.length, r.steps.length); assert.equal(R.toFav(f).id, l.recipe.id);
});
test('五項營養：存得下、讀得回、舊資料不會壞', () => {
  const items = [mk('雞胸肉', 'poultry', 'fridge')], one = { ingredients: [{ id: 'i1', amount: '1 片' }] };
  const r = run(items, rec({ ...one, protein: 40, carbs: 20, fat: 10, fiber: 3, kcal: 330 })).recipes[0]; assert.deepEqual(R.nutsOf(r), { kcal: 330, protein: 40, carbs: 20, fat: 10, fiber: 3 });
  const l = R.cookLog(r), p = R.packLog(l); for (const k of R.EXTRA) assert.equal(k in p, false); assert.deepEqual(R.unpackLog(p), l);
  const f = R.toFav(r); assert.deepEqual(Object.keys(f).sort(), ['id', 'kcal', 'minutes', 'name', 'protein', 'savedAt', 'seasonings', 'steps', 'uses']); assert.equal(R.fromFav(f, items, S, T).fat, 10);
  assert.equal(R.fromFav(R.toFav(run(items, rec(one)).recipes[0]), items, S, T).fat, null);
  assert.equal(R.readNuts({ kcal: 900, protein: 40, carbs: 20, fat: 10 }).kcal, 330); assert.equal(R.readNuts({ kcal: 350, protein: 40, carbs: 20, fat: 10 }).kcal, 350); assert.equal(R.readNuts({ fat: -3, fiber: 'x' }).fat, null);
  const st = { equipment: ['電鍋'], seasonings: ['油'], avoid: '', goal: 120, kcalGoal: 2200 }, ps = R.packSettings(st); assert.deepEqual(Object.keys(ps).sort(), ['avoid', 'equipment', 'goal', 'seasonings']); assert.deepEqual(R.unpackSettings(ps), st);
  assert.equal(R.unpackSettings({ seasonings: ['油'] }).kcalGoal, null);
  assert.equal(R.readKcalGoal('').goal, null); assert.equal(R.readKcalGoal('2200').goal, 2200); assert.ok(R.readKcalGoal('800').error); assert.ok(R.readKcalGoal('9000').error);
  assert.throws(() => R.parseEstimate({ kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })); assert.equal(R.parseEstimate('{"kcal":780,"protein":35,"carbs":95,"fat":28,"fiber":5}').carbs, 95);
  const g = R.groupLogs([{ ...l, date: T }, { ...l, id: 'b', date: T, fat: null }])[0]; assert.equal(g.fat, 10); assert.equal(g.kcal, 660); assert.equal(g.partial, 1);
  assert.equal(R.weekStats([{ ...l, date: T }], null, T, 'fiber').days[6].value, 3);
});
test('四季豆這類沒煮熟會中毒的：AI 忘了寫，程式會補；時間不夠就不用', () => {
  const items = [mk('雞胸肉', 'poultry', 'fridge'), mk('四季豆', 'vegetable', 'fridge')], ing = [{ id: 'i1', amount: '1' }, { id: 'i2', amount: '1' }];
  // 使用者實際收到的錯誤食譜
  const bad = [['切', '將雞胸肉切成薄片，四季豆與玉米筍切段。'], ['中火，6 分鐘', '放入雞胸肉片煎至兩面金黃。'], ['中小火，4 分鐘', '加入四季豆段拌炒。'], ['中小火，2 分鐘', '蓋上鍋蓋悶煮，直到四季豆變軟。']].map(([title, text]) => ({ title, text }));
  const go = (steps, min, minutes) => run(items, rec({ ingredients: ing, steps, minutes }), S, min).recipes[0];
  const r = go(bad, 30, 14); assert.equal(r.steps.length, 5); assert.match(r.steps[1].title, /滾水，10 分鐘/); assert.match(r.steps[1].text, /四季豆/); assert.equal(r.minutes, 24); assert.match(r.raw[0], /四季豆：要先滾煮至少 10 分鐘/);
  assert.equal(go(bad, 20, 14), undefined); // 補上就超時，整道不用
  const good = [bad[0], { title: '滾水，10 分鐘', text: '四季豆滾煮到變軟，瀝乾。' }, bad[1]]; assert.equal(go(good, 30, 25).steps.length, 3); assert.equal(go(good, 30, 25).minutes, 25);
  assert.equal(go([bad[0], { title: '滾水，2 分鐘', text: '四季豆汆燙。' }, bad[1]], 30, 14).steps.length, 4); assert.equal(go([bad[0], { title: '大火，10 分鐘', text: '四季豆快炒。' }], 30, 14).steps.length, 3);
  const q = R.recipeRequest(items, S, 15, [], T); assert.deepEqual(q.skipped, ['四季豆']); assert.deepEqual(q.payload.ingredients.map((i) => i.name), ['雞胸肉']); assert.match(R.recipeRequest(items, S, 30, [], T).payload.ingredients.find((i) => i.name === '四季豆').mustCook, /10 分鐘/);
  for (const n of ['蘆筍', '玉米筍', '金針菇', '毛豆', '花豆罐頭', '荷蘭豆', '木薯粉', '豆腐', '雞胸肉']) assert.equal(R.mustCook(n, 'vegetable'), null, n);
  for (const n of ['冷凍四季豆', '敏豆', '長豆', '綠竹筍', '芋頭', '新鮮金針花', '皇帝豆']) assert.ok(R.mustCook(n, 'vegetable'), n);
  assert.equal(R.mustCook('炒四季豆', 'leftover'), null);
  const f = { id: 'x', name: 'A', minutes: 14, protein: 40, kcal: 300, seasonings: [], steps: bad, uses: [{ name: '四季豆', amount: '', cat: 'vegetable' }], savedAt: 1 }, back = R.fromFav(f, items, S, T); // 以前收藏的也補，而且只補一次
  assert.equal(back.steps.length, 5); assert.equal(back.minutes, 24); assert.equal(R.fromFav(R.toFav(back), items, S, T).steps.length, 5); assert.equal(R.fromFav(R.toFav(back), items, S, T).minutes, 24);
});
test('自訂廚具：去空白、不重複、最多 10 種、會傳給 AI 也能通過檢查', () => {
  assert.deepEqual(R.addOther(['電鍋'], '  壓力鍋 ').list, ['電鍋', '壓力鍋']);
  assert.deepEqual(R.addOther(['電鍋'], '電鍋').list, ['電鍋']);
  assert.ok(R.addOther([], '   ').error); assert.ok(R.addOther(Array.from({ length: 10 }, (_, i) => `${i}`), 'x').error);
  const many = (n) => Array.from({ length: n }, (_, i) => `${i}`);
  assert.deepEqual(R.addOther(['油'], '味噌', 'seasonings').list, ['油', '味噌']); assert.match(R.addOther([], '', 'seasonings').error, /調味料/); assert.equal(R.addOther(many(18), 'x', 'seasonings').list.length, 19); assert.ok(R.addOther(many(19), 'x', 'seasonings').error);
  assert.equal(R.packSettings({ seasonings: many(19), kcalGoal: 2000 }).seasonings.length, 20);
  assert.equal(run([mk('雞胸肉', 'poultry', 'fridge')], rec({ seasonings: ['味噌'] }), { ...S, seasonings: ['味噌'] }).recipes.length, 1);
  const items = [mk('雞胸肉', 'poultry', 'fridge')], s = { ...S, equipment: ['壓力鍋'] };
  assert.deepEqual(R.recipeRequest(items, s, 20, [], T).payload.equipment, ['壓力鍋']);
  assert.equal(run(items, rec({ equipment: ['壓力鍋'] }), s).recipes.length, 1);
});
test('蛋白質不到 30 克：不顯示並說明', () => {
  const r = run([mk('青江菜', 'leafy', 'fridge')], rec({ protein: 12 }));
  assert.equal(r.recipes.length, 0); assert.equal(r.low, true);
});
test('最多 3 道，用到快過期食材的排前面，生食有提醒', () => {
  const items = [mk('雞胸肉', 'poultry', 'fridge'), mk('豆干', 'other', 'room')];
  const r = run(items, [rec({ name: 'A', ingredients: [{ id: 'i2', amount: '1' }] }), rec({ name: 'B' }), rec({ name: 'C' }), rec({ name: 'D' })]);
  assert.equal(r.recipes.length, 3); assert.equal(r.recipes[0].name, 'B'); assert.match(r.recipes[0].raw.join(), /粉紅色/); assert.deepEqual(r.recipes[1].raw.length <= 1, true); assert.deepEqual(R.doneness(['leafy', 'tofu']), []);
  assert.deepEqual(r.recipes[0].soon, ['雞胸肉']);
});
test('正式資料版用到的 Firebase 函式都有打包，兩套資料層的功能相同', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), real = read('js/data-firebase.js');
  const used = new Set([...real.matchAll(/\bF\.(\w+)/g)].map((m) => m[1]));
  const have = [...read('vendor/firebase.js').matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',')).map((x) => x.trim().split(/\s+as\s+/).pop());
  assert.deepEqual([...used].filter((u) => !have.includes(u)), []);
  const names = (src) => [...src.slice(src.indexOf('export const db')).matchAll(/^  (?:async )?(\w+)(?=[(:])/gm)].map((m) => m[1]).sort();
  assert.deepEqual(names(real), names(read('js/data-mock.js')));
});

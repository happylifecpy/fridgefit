// 示範資料版：資料只存在這台裝置的瀏覽器，AI 結果是預先寫好的。
import { CONFIG } from './config.js';
import { today, addDays, makeItem, DEFAULT_SETTINGS, packLog, unpackLog, packSettings, unpackSettings } from './rules.js';
export const DEMO_CODE = 'DEMO-2026';
const V = 'ff1:'; // 版本號：資料格式改變時換掉
const mem = new Map();
const store = {
  get(k, d) { try { const s = localStorage.getItem(V + k); return s == null ? (mem.get(k) ?? d) : JSON.parse(s); } catch { return mem.get(k) ?? d; } },
  set(k, v) { mem.set(k, v); try { localStorage.setItem(V + k, JSON.stringify(v)); } catch { /* 沒有儲存空間時只留在記憶體 */ } },
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const flags = new URLSearchParams(location.search);
const delay = Number(flags.get('delay') ?? 900);
let uid = store.get('session', null), listener = () => {};
const key = (k) => `${uid}:${k}`;

const who = () => ({ uid, name: '示範使用者', email: 'demo@example.com', photo: null });

function seed() {
  const t = today();
  const i = (name, qty, cat, loc, left) => ({ ...makeItem({ name, qty, cat, loc }, t), expires: addDays(t, left) });
  const items = [
    i('嫩豆腐', '1 盒', 'tofu', 'fridge', -1), i('青江菜', '1 把', 'leafy', 'fridge', 1), i('雞胸肉', '2 片', 'poultry', 'fridge', 2),
    i('花椰菜', '1 顆', 'vegetable', 'fridge', 3), i('鴻喜菇', '1 包', 'mushroom', 'fridge', 5), i('番茄', '3 顆', 'vegetable', 'fridge', 7),
    i('鮮奶', '1 瓶', 'dairy', 'fridge', 7), i('紅蘿蔔', '2 根', 'root', 'fridge', 10), i('雞蛋', '8 顆', 'egg', 'fridge', 17), i('鮭魚', '1 片', 'fish', 'freezer', 60),
  ];
  return Object.fromEntries(items.map((x) => [x.id, x]));
}

// 示範用的 AI
const PHOTO = { items: [
  { name: '雞胸肉', quantity: 2, unit: '片', category: 'poultry', storage: 'fridge', confident: true },
  { name: '鴻喜菇', quantity: 1, unit: '包', category: 'mushroom', storage: 'fridge', confident: false },
  { name: '番茄', quantity: 3, unit: '顆', category: 'vegetable', storage: 'fridge', confident: true },
  { name: '鮮奶', quantity: 1, unit: '瓶', category: 'dairy', storage: 'fridge', confident: true },
  { name: '鮭魚', quantity: 1, unit: '片', category: 'fish', storage: 'freezer', confident: true },
] };
const PAN = '瓦斯爐或電磁爐';
const BOOK = [
  { name: '蒜香雞胸炒青江菜', minutes: 18, protein: 42, kcal: 310, carbs: 12, fat: 10, fiber: 4, need: { 雞胸: '1 片', 青江菜: '1 把', 菇: '半包' }, seasonings: ['油', '鹽', '醬油', '胡椒', '蒜頭'], equipment: [PAN], steps: [['切', '雞胸肉切成 1 公分薄片，加 1 匙醬油和胡椒抓勻。'], ['中火，2 分鐘', '鍋裡放 1 匙油，炒蒜頭和菇，到邊緣變金黃。'], ['中大火，5 分鐘', '雞肉鋪平，先不要翻。底部上色再翻面，到切開沒有粉紅色。'], ['大火，2 分鐘', '放青江菜和少許鹽，葉子變軟、還是亮綠色就關火。']] },
  // 故意寫錯（四季豆直接炒），用來測程式會不會補上先煮熟的步驟
  { name: '四季豆炒雞胸', minutes: 14, protein: 42, kcal: 300, carbs: 10, fat: 9, fiber: 4, need: { 雞胸: '1 片', 四季豆: '1 把' }, seasonings: ['油', '鹽'], equipment: [PAN], steps: [['切', '雞胸肉切薄片，四季豆切段。'], ['中火，6 分鐘', '煎雞胸，到切開沒有粉紅色。'], ['中小火，4 分鐘', '加入四季豆拌炒。'], ['中小火，2 分鐘', '蓋鍋悶煮，到四季豆變軟。']] },
  { name: '番茄雞胸滑蛋', minutes: 20, protein: 48, kcal: 390, carbs: 9, fat: 18, fiber: 1, need: { 雞胸: '1 片', 番茄: '1 顆', 蛋: '2 顆' }, seasonings: ['油', '鹽', '胡椒'], equipment: [PAN], steps: [['切', '雞胸肉切丁，番茄切塊，蛋加一點鹽打散。'], ['中大火，6 分鐘', '放油煎雞丁，到表面金黃、切開沒有粉紅色，先盛起。'], ['中火，4 分鐘', '炒番茄到出汁變軟。'], ['中火，3 分鐘', '倒回雞肉再淋蛋液，慢慢推，到蛋完全凝固。']] },
  { name: '胡椒雞胸溫沙拉', minutes: 20, protein: 40, kcal: 290, carbs: 14, fat: 8, fiber: 5, need: { 雞胸: '1 片', 花椰菜: '半顆', 蘿蔔: '半根' }, seasonings: ['油', '鹽', '胡椒'], equipment: [PAN], steps: [['切', '花椰菜切小朵，紅蘿蔔切薄片，雞胸肉橫切成兩片薄的。'], ['水滾後，3 分鐘', '燙花椰菜和紅蘿蔔，筷子能戳進去就撈起。'], ['中火，8 分鐘', '雞胸兩面抹鹽和胡椒，每面煎 4 分鐘，到切開沒有粉紅色。'], ['靜置，2 分鐘', '雞肉切片，和蔬菜拌在一起。']] },
  { name: '香煎鮭魚佐花椰菜', minutes: 25, protein: 38, kcal: 420, carbs: 8, fat: 26, fiber: 3, need: { 鮭魚: '1 片', 花椰菜: '半顆' }, seasonings: ['油', '鹽', '胡椒'], equipment: [PAN], steps: [['退冰，8 分鐘', '鮭魚密封泡冷水退冰，擦乾後抹鹽和胡椒。'], ['中火，10 分鐘', '少油，皮朝下煎 6 分鐘，翻面再煎 4 分鐘，到魚肉能輕鬆剝開。'], ['中火，4 分鐘', '用鍋裡的油炒花椰菜，加 2 匙水蓋鍋，變亮綠就好。']] },
  { name: '微波蒸蛋雞胸', minutes: 10, protein: 41, kcal: 280, carbs: 2, fat: 11, fiber: 0, need: { 雞胸: '1 片', 蛋: '1 顆' }, seasonings: ['鹽', '醬油'], equipment: ['微波爐'], steps: [['切', '雞胸肉切成小丁，加 1 匙醬油拌勻。'], ['微波，3 分鐘', '加蓋留小縫加熱，拌一下再加熱 1 分鐘，到沒有粉紅色。'], ['微波，2 分鐘', '倒入蛋液和 3 匙水，加熱到中間完全凝固。']] },
  { name: '五顆蛋番茄烘蛋', minutes: 10, protein: 35, kcal: 440, carbs: 8, fat: 30, fiber: 1, need: { 蛋: '5 顆', 番茄: '1 顆' }, seasonings: ['油', '鹽'], equipment: [PAN], steps: [['切', '番茄切小丁，蛋加鹽打散。'], ['中火，2 分鐘', '放油炒番茄，到出汁。'], ['小火，5 分鐘', '倒入蛋液蓋鍋，到表面完全凝固。']] },
  { name: '電鍋香菇雞', minutes: 30, protein: 43, kcal: 300, carbs: 14, fat: 8, fiber: 4, need: { 雞胸: '1 片', 菇: '半包', 蘿蔔: '半根' }, seasonings: ['鹽', '醬油', '蒜頭'], equipment: ['電鍋'], steps: [['切', '雞胸肉和紅蘿蔔切塊，菇剝開，加醬油和蒜頭拌勻。'], ['電鍋，20 分鐘', '外鍋 1 杯水，按下開關，跳起來再悶 5 分鐘，到雞肉切開沒有粉紅色。']] },
];
function cook(p) {
  db.lastPlan = { meal: p.meal, minutes: p.minutes }; // 測試用
  const find = (n) => p.ingredients.find((i) => i.name.includes(n));
  const recipes = BOOK.filter((r) => r.minutes <= p.minutes && !p.exclude.includes(r.name) && Object.keys(r.need).every(find)
    && r.equipment.every((e) => p.equipment.includes(e)))
    .map((r) => ({ ...r, seasonings: r.seasonings.filter((s) => p.seasonings.includes(s)), steps: r.steps.map(([title, text]) => ({ title, text })), ingredients: Object.entries(r.need).map(([n, amount]) => ({ id: find(n).id, amount })) }));
  return { recipes, suggestion: recipes.length ? '' : '雞蛋 5 顆，或雞胸肉 1 片' };
}
async function fake(kind, make) {
  const f = flags.get(kind); // 測試用：?photo=error、?recipe=slow、?photo=bad、?photo=empty、?photo=quota
  if (f === 'slow') await wait(6e5);
  await wait(delay);
  if (f === 'error') throw new Error('ai-failed');
  if (f === 'busy') throw Object.assign(new Error('busy'), { code: 'busy' });
  if (f === 'quota') throw Object.assign(new Error('quota'), { code: 'quota' });
  if (f === 'bad') return '{"oops":';
  if (f === 'empty') return kind === 'photo' ? { items: [] } : { recipes: [], suggestion: '' };
  return make();
}

export const db = {
  demo: true,
  onUser(cb) { listener = cb; cb(uid ? who() : null); },
  async signIn(which = 'full') { uid = which === 'empty' ? 'demo-empty' : 'demo-full'; store.set('session', uid); listener(who()); },
  async signOut() { uid = null; store.set('session', null); listener(null); },
  async isMember() { return !!store.get(key('member'), false); },
  async join(code) {
    if (code !== DEMO_CODE) return false;
    store.set(key('member'), true);
    if (uid === 'demo-full' && !store.get(key('items'), null)) store.set(key('items'), seed());
    return true;
  },
  async getSettings() { const x = store.get(key('settings'), null); return x && unpackSettings(x); },
  async saveSettings(s) { store.set(key('settings'), packSettings({ ...DEFAULT_SETTINGS, ...s })); },
  async getItems() { return Object.values(store.get(key('items'), {})); },
  async getLogs() { return Object.values(store.get(key('logs'), {})).map(unpackLog); },
  async getFavs() { return Object.values(store.get(key('favs'), {})).sort((a, b) => b.savedAt - a.savedAt); },
  async addFav(f) { store.set(key('favs'), { ...store.get(key('favs'), {}), [f.id]: f }); },
  async dropFav(id) { const m = { ...store.get(key('favs'), {}) }; delete m[id]; store.set(key('favs'), m); },
  // 一次寫入多筆：set 新增或修改、del 刪除、log 煮飯紀錄
  async commit({ set = [], del = [], log = null, delLog = null }) {
    const items = store.get(key('items'), {}), logs = store.get(key('logs'), {});
    set.forEach((i) => { items[i.id] = i; }); del.forEach((id) => { delete items[id]; });
    if (log) logs[log.id] = packLog(log); if (delLog) delete logs[delLog];
    store.set(key('items'), items); store.set(key('logs'), logs);
  },
  async getUsage() { return store.get(key(`usage:${today()}`), { photo: 0, recipe: 0, chat: 0 }); },
  async bumpUsage(kind) {
    const u = await this.getUsage();
    if ((u[kind] ?? 0) >= CONFIG.limits[kind]) return false;
    store.set(key(`usage:${today()}`), { ...u, [kind]: (u[kind] ?? 0) + 1 });
    return true;
  },
  aiPhoto: (list) => { db.lastPhotos = list.length; return fake('photo', () => PHOTO); },
  aiEstimate: (name) => fake('estimate', () => (/便當/.test(name) ? { kcal: 780, protein: 35, carbs: 95, fat: 28, fiber: 5 } : { kcal: 300, protein: 12, carbs: 40, fat: 10, fiber: 3 })),
  aiChat: (ctx, history) => fake('chat', () => {
    const q = history.at(-1).text, first = ctx.fridge[0];
    if (/沒有|代替|換成/.test(q)) return '可以換！沒有的話，用味道接近的就好。\n・醬油可以用鹽加一點點糖\n・蒜頭可以用蔥或薑';
    if (/熟/.test(q)) return '切開最厚的地方看：沒有粉紅色、流出的肉汁是清的，就熟了。還有粉紅色就再煮 2 分鐘。';
    return first ? `先用${first.name}吧，只剩 ${first.daysLeft} 天。切小塊中大火快炒，加點鹽和胡椒就很好吃。（這是示範回答）` : '冰箱還是空的，先加幾樣食材，我再幫你想。（這是示範回答）';
  }),
  aiRecipes: (payload) => fake('recipe', () => cook(payload)),
};

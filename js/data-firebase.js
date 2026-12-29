// 正式資料版：介面和 data-mock.js 完全相同。
import { CONFIG } from './config.js';
import { today, withRetry, DEFAULT_SETTINGS, MAX_FAVS, photoWait, packLog, unpackLog, packSettings, unpackSettings } from './rules.js';
import { photoPrompt, photoSchema, recipePrompt, recipeSchema, estimatePrompt, estimateSchema, chatSystem } from './ai.js';
import * as F from '../vendor/firebase.js';

const app = F.initializeApp(CONFIG.firebase);
F.initializeAppCheck(app, { provider: new F.ReCaptchaEnterpriseProvider(CONFIG.recaptchaSiteKey), isTokenAutoRefreshEnabled: true });
const auth = F.getAuth(app);
auth.languageCode = 'zh-TW';
const fs = F.getFirestore(app);
const ai = F.getAI(app, { backend: new F.GoogleAIBackend() });
const model = (responseSchema, temperature, timeout) => F.getGenerativeModel(ai, { model: CONFIG.model, generationConfig: { responseMimeType: 'application/json', responseSchema, temperature } }, { timeout });
const me = () => { const u = auth.currentUser?.uid; if (!u) throw new Error('signed-out'); return u; };
const member = () => F.doc(fs, 'members', me());
const user = () => F.doc(fs, 'users', me());
const fridge = () => F.doc(fs, 'fridges', me());
const item = (id) => F.doc(fs, 'fridges', me(), 'items', id);
const log = (id) => F.doc(fs, 'users', me(), 'cookLogs', id);
const fav = (id) => F.doc(fs, 'users', me(), 'favorites', id);
const usage = () => F.doc(fs, 'users', me(), 'usage', today());

export const db = {
  demo: false,
  onUser(cb) { F.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, name: u.displayName, email: u.email, photo: u.photoURL } : null)); },
  async signIn() {
    const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    await F.signInWithPopup(auth, p);
  },
  signOut: () => F.signOut(auth),
  async isMember() { return (await F.getDoc(member())).exists(); },
  async join(code) {
    try { await F.setDoc(member(), { code, joinedAt: F.serverTimestamp() }); return true; }
    catch (e) { if (e.code === 'permission-denied') return false; throw e; }
  },
  async getSettings() {
    if (!(await F.getDoc(fridge())).exists()) await F.setDoc(fridge(), { memberUids: [me()] });
    const s = await F.getDoc(user());
    return s.exists() ? unpackSettings({ ...DEFAULT_SETTINGS, ...s.data() }) : null;
  },
  async saveSettings({ equipment, seasonings, avoid, goal, kcalGoal }) { await F.setDoc(user(), packSettings({ equipment, seasonings, avoid, goal, kcalGoal })); },
  async getItems() { return (await F.getDocs(F.collection(fs, 'fridges', me(), 'items'))).docs.map((d) => ({ ...d.data(), id: d.id })); },
  async getLogs() { return (await F.getDocs(F.query(F.collection(fs, 'users', me(), 'cookLogs'), F.orderBy('at', 'desc'), F.limit(200)))).docs.map((d) => unpackLog({ ...d.data(), id: d.id })); },
  async getFavs() { return (await F.getDocs(F.query(F.collection(fs, 'users', me(), 'favorites'), F.orderBy('savedAt', 'desc'), F.limit(MAX_FAVS)))).docs.map((d) => ({ ...d.data(), id: d.id })); },
  async addFav({ id, ...rest }) { await F.setDoc(fav(id), rest); },
  async dropFav(id) { const b = F.writeBatch(fs); b.delete(fav(id)); await b.commit(); },
  async commit({ set = [], del = [], log: l = null, delLog = null }) {
    const b = F.writeBatch(fs);
    set.forEach(({ id, name, qty, cat, loc, bought, expires, partial }) => b.set(item(id), { name, qty, cat, loc, bought, expires, partial }));
    del.forEach((id) => b.delete(item(id)));
    if (l) { const { id, ...rest } = packLog(l); b.set(log(id), rest); }
    if (delLog) b.delete(log(delLog));
    await b.commit();
  },
  async getUsage() { return { photo: 0, recipe: 0, chat: 0, ...((await F.getDoc(usage())).data() ?? {}) }; },
  async bumpUsage(kind) {
    const u = await this.getUsage();
    if (u[kind] >= CONFIG.limits[kind]) return false;
    await F.setDoc(usage(), { ...u, [kind]: u[kind] + 1 });
    return true;
  },
  aiPhoto: (list) => withRetry(async () => (await model(photoSchema, 0.1, photoWait(CONFIG.timeouts.photo, list.length)).generateContent([...list.map((data) => ({ inlineData: { data, mimeType: 'image/jpeg' } })), { text: photoPrompt(list.length) }])).response.text()),
  aiRecipes: (payload) => withRetry(async () => (await model(recipeSchema, 0.8, CONFIG.timeouts.recipe).generateContent(recipePrompt(payload))).response.text()),
  aiEstimate: (name) => withRetry(async () => (await model(estimateSchema, 0.1, CONFIG.timeouts.photo).generateContent(estimatePrompt(name))).response.text()),
  aiChat: (ctx, history) => withRetry(async () => {
    const m = F.getGenerativeModel(ai, { model: CONFIG.model, systemInstruction: chatSystem(ctx), generationConfig: { temperature: 0.7 } }, { timeout: CONFIG.timeouts.chat });
    return (await m.generateContent({ contents: history.map((x) => ({ role: x.role, parts: [{ text: x.text }] })) })).response.text();
  }),
};

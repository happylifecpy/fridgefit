// 設定檔。網址後面加 ?demo=1 會變成示範資料版，不會碰到正式資料。
const demo = new URLSearchParams(location.search).has('demo');
export const CONFIG = {
  backend: demo ? 'mock' : 'firebase', // 'mock' = 示範資料；'firebase' = 正式資料
  model: 'gemini-3.5-flash-lite',
  // 以下是公開的設定值，不是密碼
  firebase: { apiKey: 'AIzaSyAV257P80oJyx5OrNcb9ICPpGJ4hGVFCDk', authDomain: 'fridgefit-e4ce5.firebaseapp.com', projectId: 'fridgefit-e4ce5', appId: '1:76857262886:web:c38e53ea65571757f1b7e7' },
  recaptchaSiteKey: '6LfK9VIuAAAAAKz3AjnG8pO3Tv7HACyJzo5cZb0I',
  limits: { photo: 10, recipe: 20, chat: 15 }, // 每人每天次數
  timeouts: { photo: 20000, recipe: 30000, chat: 30000 }, // 毫秒
};

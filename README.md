# FridgeFit

拍一張買回來的食材，就知道哪些快過期、今天可以煮什麼高蛋白料理。手機網頁，給一小群朋友用。

## 目前狀態

- 正式版：https://happylifecpy.github.io/fridgefit/ ，用 Google 登入，需要邀請碼。
- 示範版：網址後面加 `?demo=1`。資料只存在瀏覽器，AI 結果是預先寫好的，邀請碼 `DEMO-2026`。
- `js/config.js` 裡的 Firebase 設定值和 reCAPTCHA 網站金鑰是公開值，不是密碼。資料由 `firestore.rules` 保護，AI 由 App Check 保護。

## 在電腦上打開

不能直接點兩下 `index.html`，要用一個小網站程式開。安裝 Python 後，在這個資料夾執行：

```
python -m http.server 8000
```

再打開 http://localhost:8000/?demo=1 。正式版的 AI 只接受從正式網址來的請求，在自己電腦上不能用。

## 檔案

| 檔案 | 用途 |
| --- | --- |
| `js/config.js` | 設定：資料來源、AI 模型、每日次數、逾時秒數 |
| `js/rules.js` | 業務規則：保存天數、分層、檢查 AI 結果 |
| `js/app.js` | 操作流程 |
| `js/views.js`、`css/style.css` | 畫面。860px 以上用電腦版（上方選單），以下用手機版（下方分頁） |
| `js/ai.js` | 給 Gemini 的指令和輸出格式（辨識、推薦、聊天） |
| `js/icons.js` | 食材圖案 |
| `js/image.js` | 照片縮小 |
| `js/data-mock.js` | 示範資料 |
| `js/data-firebase.js`、`vendor/firebase.js` | 正式資料（Firebase SDK 13.5.1） |
| `firestore.rules` | 資料庫安全規則 |
| `sw.js`、`manifest.webmanifest`、`icons/` | 加到手機主畫面 |

## 測試

```
node --test tests/rules.test.mjs
pip install playwright && playwright install chromium
python tests/e2e.py
```

## 之後要擴充

- 健身紀錄：新增 `users/{uid}/workouts`，用日期和 `cookLogs` 的蛋白質紀錄對起來。
- 煮過的菜會把做法存進 `cookLogs` 的 `used` 最後一項（`packLog`／`unpackLog`），從紀錄收藏時用。
- 常吃的「再記一次」是從 `cookLogs` 即時整理，沒有另外存。
- 共用冰箱：冰箱是獨立的 `fridges/{id}`，把室友加進 `memberUids`，並調整安全規則。

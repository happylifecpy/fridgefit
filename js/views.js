// 畫面：把狀態變成 HTML。所有使用者或 AI 給的文字都要經過 esc()。
import { CONFIG } from './config.js';
import * as R from './rules.js';
import { icon, iconOf } from './icons.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const btn = (label, act, cls = '', extra = '') => `<button type="button" class="${cls || 'btn'}" data-act="${act}" ${extra}>${label}</button>`;
const top = (title, back, more = '') => `<header class="top ${back ? '' : 'noback'}">${back ? `<button type="button" class="iconbtn" data-act="${back}" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>` : ''}<h1 tabindex="-1">${title}</h1>${more}</header>`;
const foot = (html) => `<footer class="foot"><div class="narrow">${html}</div></footer>`;
const show = (ids, style = '') => `<div class="show" ${style && `style="${style}"`}>${ids.map((i) => icon(i, 86)).join('')}</div>`;
const page = (head, body, footer = '', cls = 'plain') => `<div class="page ${cls}"><div class="narrow">${head}${body}</div>${footer}</div>`;
const main = (html, cls = '') => `<main class="body ${cls}">${html}</main>`;
const svg = (d, n = 24, w = 2) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LINE = {
  home: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M5 10h14M9 6v1.5M9 13v3"/>',
  cook: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM2 11h2M20 11h2M9 6.5V4M12.5 6.5V3M16 6.5V4"/>',
  diary: '<circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><path d="M6 8.4v7.2M12 6h8M12 18h8"/>',
  favs: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8Z"/>',
  chat: '<path d="M4 5h16v11H11l-5 4v-4H4Z"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  out: '<path d="M9 5h10v10M19 5L6 18"/>',
};
const privacy = (s) => `只拍食材，不要拍到人或發票。${s.demo ? '示範版不會送出照片，會直接顯示範例結果。' : '照片會交給 Google 的 AI 辨識，可能被用來改進產品，也可能有人工審閱。FridgeFit 不會儲存照片。'}`;
const files = '<input type="file" id="cam" accept="image/*" capture="environment" hidden><input type="file" id="alb" accept="image/*" multiple hidden>';
const pressed = (on) => `aria-pressed="${on ? 'true' : 'false'}"`;
const minutesWord = (n) => `${n} 分鐘`;

// 在 App 內建的瀏覽器或主畫面圖示裡，Google 登入可能中斷（missing initial state）
const loginHelp = `<p class="small center">登入卡住或出現英文錯誤？請複製網址，改用 Safari 或 Chrome 打開。</p>${btn('複製網址', 'copy-url', 'link')}`;
export const login = (s) => page('', `${show(['bokchoy', 'chicken', 'egg'], 'margin-top:60px')}${show(['milk', 'broccoli', 'salmon'])}<main class="body" style="padding-inline:28px"><h1 tabindex="-1" style="font-size:44px;line-height:1.1;font-weight:900;margin-bottom:12px">FridgeFit</h1><p style="font-size:19px">看看冰箱有什麼，<br>煮一餐營養夠的。</p>${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}</main>`,
  foot(btn('用 Google 帳號登入', 'signin') + (s.demo ? btn('示範版：從空冰箱開始', 'signin-empty', 'link') : '') + `<p class="small center">${s.demo ? '這是示範版，不會真的登入 Google。' : '需要朋友給的邀請碼才能使用'}</p>${s.demo ? '' : loginHelp}`));

export const invite = (s) => page(top('輸入邀請碼', ''), main(`<form id="form" data-act="join"><p class="lead">只要輸入一次，之後這個帳號就能直接進來。</p>${s.demo ? '<p class="hint"><b>示範版的邀請碼是 DEMO-2026</b></p>' : ''}<label class="field" style="margin-top:24px"><span>邀請碼</span><input class="in" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" value="${esc(s.code)}" ${s.error ? 'aria-invalid="true" aria-describedby="err"' : ''}></label>${s.error ? `<p class="err" id="err" role="alert">${esc(s.error)}</p>` : ''}</form>`),
  foot(btn('進入 FridgeFit', 'join') + btn('改用其他帳號', 'signout', 'link')));

export const settings = (s) => {
  const f = s.form;
  // 內建的加上自己加的；最後一顆是「其他」
  const chips = (base, key) => `<div class="chips">${[...base, ...f[key].filter((x) => !base.includes(x))].map((x) => btn(esc(x), 'toggle', 'chip', `data-key="${key}" data-val="${esc(x)}" ${pressed(f[key].includes(x))}`)).join('')}${s.addTool === key ? '' : btn('＋ 其他', 'open-tool', 'chip dash', `data-key="${key}" aria-label="其他${R.OTHER[key].word}"`)}</div>${s.addTool === key ? `<div class="addtool"><label for="tool">其他${R.OTHER[key].word}的名稱</label><div><input class="in" id="tool" maxlength="12" autocomplete="off" placeholder="例如：${R.OTHER[key].eg}" ${s.toolError ? 'aria-invalid="true" aria-describedby="toolerr"' : ''}>${btn('加入', 'add-tool', 'btn line')}</div>${s.toolError ? `<p class="err" id="toolerr" role="alert">${esc(s.toolError)}</p>` : ''}</div>` : ''}`;
  return page(top('你的廚房', s.settings ? 'home' : ''), main(`<div class="secs"><section class="sec"><h2>有哪些廚具？</h2>${chips(R.EQUIPMENT, 'equipment')}${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}</section><section class="sec"><h2>有哪些調味料？</h2>${chips(R.SEASONINGS, 'seasonings')}</section><section class="sec"><label for="avoid"><h2>不能吃或不吃的東西</h2></label><input class="in" id="avoid" maxlength="200" placeholder="例如：花生、牛肉" value="${esc(f.avoid)}"><p class="hint">推薦料理會避開這些，但可能漏掉加工品的成分。如果你會過敏，煮之前還是要自己確認。</p></section><section class="sec"><h2>每日目標（可不填）</h2><div class="two even">${[['kcalGoal', '熱量', '大卡', '例如：2200', s.kcalError], ['goal', '蛋白質', '克', '例如：120', s.goalError]].map(([id, name, unit, eg, err]) => `<label class="field"><span>${name}（${unit}）</span><input class="in" id="${id}" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="${eg}" value="${esc(f[id] ?? '')}" ${err ? `aria-invalid="true" aria-describedby="${id}err"` : ''}>${err ? `<p class="err" id="${id}err" role="alert">${esc(err)}</p>` : ''}</label>`).join('')}</div><p class="hint">填了之後，首頁會顯示今天吃了多少、還差多少。</p></section></div>${btn('登出', 'signout', 'link')}`), foot(btn('儲存設定', 'save-settings')), 'plain roomy');
};

// 右上角的帳號：頭像直接用 Google 給的網址，不會存進資料庫。
const avatar = (u, size) => `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px" aria-hidden="true">${esc([...(u?.name || u?.email || '?')][0].toUpperCase())}${/^https:\/\//.test(u?.photo ?? '') ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : ''}</span>`;
const account = (s) => `<div class="account"><button type="button" class="iconbtn" id="me" data-act="account" aria-label="你的帳號" aria-expanded="${s.menu ? 'true' : 'false'}" aria-controls="menu">${avatar(s.user, 36)}</button>${s.menu ? `<div class="menu" id="menu" role="group" aria-label="你的帳號"><div class="who">${avatar(s.user, 48)}<div><b>${esc(s.user?.name || '沒有名稱')}</b><span>${esc(s.user?.email)}</span></div></div>${btn('登出', 'signout', 'btn line')}</div>` : ''}</div>`;

// 外框：電腦版是上方選單，手機版是下方分頁。帳號只有一份，手機版只在首頁上方出現。
const TABS = [['home', '冰箱', '我的冰箱'], ['cook', '讓我煮！', '讓我煮！'], ['diary', '紀錄', '飲食紀錄'], ['favs', '收藏', '收藏的料理'], ['chat', '聊天', '問問冰箱']];
export const frame = (s, html) => {
  if (!s.settings || s.view === 'fatal') return html;
  const at = ['diary', 'logForm'].includes(s.view) || (s.view === 'recipe' && s.recipeFrom === 'diary') ? 'diary' : s.view === 'favs' || (s.view === 'recipe' && s.recipeFrom) ? 'favs' : 'home';
  const nav = [['home', '我的冰箱'], ['diary', '飲食紀錄'], ['favs', '收藏的料理']].map(([k, t]) => btn(t, k, 'navlink', at === k ? 'aria-current="page"' : '')).join('');
  const bar = `<header class="bar-top ${s.view === 'home' ? 'athome' : ''}"><div><b class="logo">FridgeFit</b>${s.view === 'home' ? '<h1 tabindex="-1">我的冰箱</h1>' : ''}<nav aria-label="主選單">${nav}</nav><div class="corner">${s.view === 'home' && !s.items.length ? btn('加入食材', 'add', 'btn mini wideonly') : btn('加入食材', 'add', 'btn mini')}<button type="button" class="btn line mini asknav" data-act="chat">${svg(LINE.chat, 22)}問問冰箱</button><button type="button" class="iconbtn" data-act="settings" aria-label="個人設定">${svg(LINE.gear, 26)}</button>${account(s)}</div></div></header>`;
  const tabs = TABS.some(([k]) => k === s.view) ? `<nav class="tabs" aria-label="分頁">${TABS.map(([k, t, full]) => `<button type="button" data-act="${k}" aria-label="${full}" ${s.view === k ? 'aria-current="page"' : ''}>${svg(LINE[k], 26)}<span>${t}</span></button>`).join('')}</nav>` : '';
  return `<div class="frame">${bar}${html}${tabs}</div>`;
};

const unit = (i, plain) => `<button type="button" class="unit" data-act="edit" data-id="${esc(i.id)}">${icon(iconOf(i), 66)}<span class="tag">${i.loc === 'freezer' && !plain && !i.name.startsWith('冷凍') ? '冷凍' : ''}${esc(i.name)}<span class="q"> ${esc(i.qty)}</span>${i.partial ? '<br>剩一些' : ''}<b>${R.daysText(R.daysLeft(i))}</b></span></button>`;
const shelf = (title, items, cls = '') => (items.length ? `<section class="shelf ${cls}"><div class="name"><h2>${title}</h2><p>${items.length} 樣</p></div><div class="row">${items.map((i) => unit(i, cls === 'frozen')).join('')}</div></section>` : '');

// 今天的營養：熱量和蛋白質可以設目標，其他三項只列出來
const today = (s) => {
  const d = R.groupLogs(s.logs).find((x) => x.date === R.today()), again = R.usuals(s.logs)[0], { goal, kcalGoal } = s.settings;
  const big = (x, g) => { const n = d?.[x.k] ?? 0; return `<div id="n-${x.k}"><h3>${x.name}</h3><p class="num"><b>${n}</b>${g ? `／${g}` : ''} ${x.unit}</p>${g ? `<div class="meter" aria-hidden="true"><i style="width:${Math.min(100, (n / g) * 100)}%"></i></div><p class="left">${n >= g ? '達標了' : `還差 ${g - n} ${x.unit}`}</p>` : ''}</div>`; };
  const small = (x) => `<li><span>${x.name}</span><b>${d?.[x.k] ?? 0} 克</b></li>`;
  return `<section class="today" aria-label="今天的營養"><div class="sum"><h2>今天的營養</h2>${goal && kcalGoal ? '' : btn('設定目標', 'settings', 'link')}</div><div class="main2">${big(R.NUTS[0], kcalGoal)}${big(R.NUTS[1], goal)}</div><ul class="rest">${R.NUTS.slice(2).map(small).join('')}</ul>${d ? `<ul class="ate">${d.list.slice(0, 4).map((l) => `<li><span>${R.clock(l.at)}</span><span>${esc(l.name)}</span><b>${l.kcal == null ? '沒填' : `${l.kcal} 大卡`}</b></li>`).join('')}</ul>${d.partial ? `<p class="miss">有 ${d.partial} 筆沒填齊，實際會更多。</p>` : ''}` : '<p class="miss">今天還沒有紀錄。外食也可以先記。</p>'}<div class="acts">${btn('記一筆', 'new-log', 'btn ghost')}${again ? btn(`再記一次${esc(again.name)}`, 'again', 'btn ghost', `data-name="${esc(again.name)}"`) : ''}</div></section>`;
};
const HOW = [['買菜回來，拍一張', '食材攤開，不要疊在一起。'], ['看一下清單', '名稱或日期不對就改，再放進冰箱。'], ['選哪一餐和時間', '會用冰箱裡的食材想 3 道蛋白質夠、營養均衡的料理。']];
const ghosts = (ids) => `<div class="ghosts" aria-hidden="true">${ids.map((i) => icon(i, 66)).join('')}</div>`;
export const home = (s) => {
  const g = R.groupItems(s.items), cold = (i) => i.loc === 'freezer', keep = (l) => l.filter((i) => !cold(i));
  const frozen = [...g.week, ...g.later].filter(cold);
  const old = g.expired.map((i) => `<div class="expired"><button type="button" class="name" data-act="edit" data-id="${esc(i.id)}">${esc(i.name)}已過估計期限 ${-R.daysLeft(i)} 天</button>${btn('移除', 'remove', 'link', `data-id="${esc(i.id)}" aria-label="移除${esc(i.name)}"`)}</div>`).join('');
  const inside = s.items.length
    ? `${old}${shelf('先吃這些', g.soon, 'soon')}${shelf('這週吃完', keep(g.week))}${shelf('還能放', keep(g.later))}<p class="small estimate">天數只是估計。看起來、聞起來不對就不要吃。</p>`
    : `${ghosts(['bokchoy', 'chicken', 'tomato', 'milk'])}<div class="drop"><h2>冰箱還是空的</h2><p><span class="phoneonly">拍一張買回來的食材，就會自動列出來。</span><span class="wideonly">把買菜的照片拖進來，會自動列出食材和大概能放幾天。一次最多 ${R.MAX_PHOTOS} 張。</span></p><div class="acts">${btn('拍照加入食材', 'add', 'btn phoneonly')}${btn('選照片', 'album', 'btn wideonly')}${btn('手動新增', 'manual', 'btn line')}</div><p class="small wideonly">${privacy(s)}</p>${files}</div>${ghosts(['egg', 'mushroom', 'carrot', 'salmon'])}`;
  const door = s.items.length ? `<section class="pane" aria-label="今天煮什麼"><h2>今天煮什麼</h2>${cookBody(s)}</section>`
    : `<section class="how"><h2>怎麼開始</h2><ol>${HOW.map(([t, x], n) => `<li><span aria-hidden="true">${n + 1}</span><div><b>${t}</b><p>${x}</p></div></li>`).join('')}</ol></section>`;
  return `<div class="page home"><div class="cols"><main class="fridge" id="fridge"><div class="inside">${inside}</div><section class="drawer ${frozen.length ? '' : 'none'}" aria-label="冷凍庫"><i aria-hidden="true"></i>${shelf('冷凍', frozen, 'frozen') || '<p>冷凍的食材會放在這一格。</p>'}</section></main><aside class="door">${today(s)}${door}</aside></div></div>`;
};

const askBar = (label) => `<button type="button" class="ask" data-act="chat"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4Z"/></svg><span><b>問問冰箱</b>${label}</span></button>`;

// 聊天室：固定在畫面旁邊，和主畫面分開更新
export const chat = (s) => {
  const c = s.chat, r = c.recipe;
  if (!c.open) return '';
  const ideas = r ? ['沒有這個調味料怎麼辦？', '怎麼看熟了沒？', '想要辣一點'] : ['哪些要先吃掉？', '今天營養夠嗎？', '雞胸怎麼煮才不會柴？'];
  const list = c.msgs.map((m) => `<li class="${m.role === 'user' ? 'mine' : 'theirs'}"><span class="sr">${m.role === 'user' ? '你' : '問問冰箱'}：</span>${esc(m.text)}</li>`).join('');
  return `<section class="room" aria-label="問問冰箱"><header><div><h2>問問冰箱</h2>${r ? `<p>正在聊：${esc(r.name)}</p>` : '<p>煮飯的事都可以問</p>'}</div><button type="button" class="iconbtn" data-act="close-chat" aria-label="關閉聊天室"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header><div class="scroll" id="talk" tabindex="0" aria-label="對話">${c.msgs.length ? `<ul class="talk" aria-live="polite">${list}${c.state === 'loading' ? '<li class="theirs"><div class="bar" role="progressbar" aria-label="正在想"><i></i></div></li>' : ''}</ul>` : `<p class="lead">${r ? '這道菜哪裡卡住了？' : '我知道你冰箱裡有什麼、有哪些廚具，也知道你不吃什麼。'}</p><div class="chips">${ideas.map((x) => btn(x, 'idea', 'chip')).join('')}</div>`}${c.error ? `<div class="err" role="alert">${esc(c.error)}${c.canRetry ? btn('再試一次', 'retry-chat', 'link') : ''}</div>` : ''}<p class="small fine">AI 可能會答錯，食材壞了沒請自己判斷。${s.demo ? '' : '不要輸入個人資料，內容可能被 Google 用來改進產品。'}對話不會保存，重新整理就會消失。</p></div><form class="say" data-act="send"><label class="sr" for="say">想問什麼</label><textarea class="in" id="say" rows="1" maxlength="${R.CHAT_MAX}" placeholder="想問什麼？">${esc(c.draft)}</textarea><button type="submit" class="btn" ${c.state === 'loading' ? 'disabled' : ''}>送出</button></form></section>`;
};

// 收藏的料理
const star = (on) => svg(LINE.favs, 20, 2.2).replace('fill="none"', on ? 'fill="currentColor"' : 'fill="none"');
export const favs = (s) => page(top('收藏的料理', ''), s.favs.length ? main(`<div class="cards">${s.favs.map((f) => R.fromFav(f, s.items, s.settings)).map((r) => recipeCard(s, r, `data-act="open-fav" data-id="${esc(r.id)}"`, `<span class="${r.missing.length ? 'lack' : 'lack all'}">${r.missing.length ? `冰箱沒有${r.missing.map(esc).join('、')}` : '食材都有'}</span>`)).join('')}</div><p class="small">打開收藏不會用到 AI 次數。已過估計期限的食材不算在內。</p>`) : show(['egg', 'broccoli', 'salmon'], 'margin-top:40px') + main('<h2 class="big">還沒有收藏</h2><p class="lead">煮過覺得好吃，到「紀錄」找那道菜按「收藏」，做法就會留在這裡。</p>'), '', 'full');

// 飲食紀錄
const logActs = (s, l) => {
  const on = s.favs.some((f) => f.id === l.recipe.id);
  return `<div class="logacts"><button type="button" class="favbtn" id="fav-${esc(l.id)}" data-act="fav-log" data-id="${esc(l.id)}" aria-label="收藏${esc(l.name)}" ${pressed(on)}>${star(on)}${on ? '已收藏' : '收藏'}</button>${btn('看做法', 'log-recipe', 'link', `data-id="${esc(l.id)}" aria-label="看${esc(l.name)}的做法"`)}</div>`;
};
const short = (x) => x.name.replace('膳食', '');
const nutri = (l) => R.NUTS.filter((x) => l[x.k] != null).map((x) => (x.k === 'protein' ? `${l.protein} 克蛋白質` : x.k === 'kcal' ? `${l.kcal} 大卡` : `${x.name} ${l[x.k]} 克`)).join('、').replace(/^/, (m, at, all) => (all ? '約 ' : ''));
const chart = (s) => {
  if (!s.logs.length) return '';
  const x = R.NUTS.find((n) => n.k === s.nut), goal = { kcal: s.settings.kcalGoal, protein: s.settings.goal }[x.k];
  const w = R.weekStats(s.logs, goal, R.today(), x.k), max = Math.max(x.k === 'kcal' ? 600 : x.k === 'fiber' ? 10 : 60, goal ?? 0, ...w.days.map((d) => d.value)) * 1.12;
  const pct = (n) => `${Math.round((n / max) * 1000) / 10}%`;
  const say = w.counted ? `${w.counted === 6 ? '前六天平均' : `前六天有記 ${w.counted} 天，平均`} ${w.avg} ${x.unit}${goal ? `，達標 ${w.hit} 天` : ''}` : '先記幾天，就看得出趨勢';
  const key = (c, t) => `<span><i class="${c}"></i>${t}</span>`;
  const pick = `<div class="chips nuts" role="group" aria-label="看哪一項">${R.NUTS.map((n) => btn(short(n), 'nut', 'chip', `data-val="${n.k}" ${pressed(n.k === x.k)}`)).join('')}</div>`;
  return `<section class="card chart"><h2>最近七天的${x.name}</h2>${pick}<p class="say">${say}</p><div class="keys" aria-hidden="true">${goal ? key('hit', '有達標') + key('', '沒達標') : key('', '之前')}${key('now', '今天')}${goal ? key('goal', `目標 ${goal} ${x.unit}`) : ''}</div><div class="plot">${goal ? `<i class="line" style="bottom:${pct(goal)}"></i>` : ''}<ul>${w.days.map((d, n) => `<li><b class="${n === 6 ? 'now' : goal && d.value >= goal ? 'hit' : ''} ${d.value / max < 0.15 ? 'low' : ''}" style="height:${pct(d.value)}"><span><span class="sr">${d.label} ${R.shortDate(d.date)}，</span>${d.value || '沒記'}<span class="sr">${d.value ? ` ${x.unit}` : ''}</span></span></b></li>`).join('')}</ul></div><ul class="xs" aria-hidden="true">${w.days.map((d) => `<li><b>${d.label}</b><br>${R.shortDate(d.date)}</li>`).join('')}</ul></section>`;
};
export const diary = (s) => {
  const days = R.groupLogs(s.logs), often = R.usuals(s.logs);
  const quick = often.length ? `<section class="card again"><h2>再記一次</h2><div class="chips">${often.map((u) => btn(`<b>${esc(u.name)}</b>${u.protein != null ? ` ${u.protein} 克` : ''}`, 'again', 'chip', `data-name="${esc(u.name)}" aria-label="再記一次${esc(u.name)}"`)).join('')}</div></section>` : '';
  const body = days.map((d) => `<section class="day"><h2>${R.dayTitle(d.date)}${d.protein || d.kcal ? `<span>共約 ${[d.kcal && `${d.kcal} 大卡`, d.protein && `${d.protein} 克蛋白質`].filter(Boolean).join('、')}${d.partial ? `，${d.partial} 筆沒填齊` : ''}</span>` : ''}</h2><ol class="tl">${d.list.map((l) => `<li class="${l.kind === 'ate' ? 'ate' : 'cook'}"><time>${R.clock(l.at)}</time><div class="cell"><button type="button" class="main" data-act="edit-log" data-id="${esc(l.id)}"><span class="kind">${l.kind === 'ate' ? '吃了' : '煮了'}</span><b>${esc(l.name)}</b>${nutri(l) ? `<br>${nutri(l)}` : ''}${l.used?.length ? `<br>用了${l.used.map(esc).join('、')}` : ''}</button><button type="button" class="iconbtn" data-act="drop-log" data-id="${esc(l.id)}" aria-label="刪除${esc(l.name)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>${l.recipe ? logActs(s, l) : ''}</div></li>`).join('')}</ol></section>`).join('');
  const write = btn('記一筆', 'new-log', 'btn mini');
  return page(top('飲食紀錄', '', write), days.length ? `<main class="body two-col"><div class="stack">${chart(s)}${quick}</div><div class="card days">${body}<p class="small">營養數字是估計或自己填的。點一筆可以修改。最多顯示最近 200 筆。</p></div></main>` : show(['bowl', 'egg', 'chicken'], 'margin-top:40px') + main('<h2 class="big">還沒有紀錄</h2><p class="lead">煮完按「我煮了」會自動記在這裡。外食或沒照食譜煮的，可以自己記一筆。</p>'), '', 'full');
};
export const logForm = (s) => {
  const f = s.form, bad = (x) => (s.errorField === x ? 'aria-invalid="true" aria-describedby="err"' : '');
  return page(top(f.id ? '修改紀錄' : '記一筆', 'diary'), main(`<form id="form" data-act="save-log"><label class="field"><span>${f.kind === 'cook' ? '煮了什麼' : '吃了什麼'}</span><input class="in" id="food" maxlength="30" autocomplete="off" placeholder="例如：雞腿便當" value="${esc(f.name)}" ${bad('food')}></label><div class="two even"><label class="field"><span>日期</span><input class="in" type="date" id="day" max="${R.today()}" value="${esc(f.date)}" ${bad('day')}></label><label class="field"><span>時間</span><input class="in" type="time" id="time" value="${esc(f.time)}"></label></div><div class="est"><h2>營養（不知道可不填）</h2>${btn(s.estimating ? '估算中' : '請 AI 估算', 'estimate', 'btn mini line', s.estimating ? 'disabled' : '')}</div><div class="five">${R.NUTS.map((x) => `<label class="field"><span>${x.name}（${x.unit}）</span><input class="in" id="${x.k}" inputmode="numeric" maxlength="6" autocomplete="off" value="${esc(f[x.k] ?? '')}" ${bad(x.k)}></label>`).join('')}</div><p class="hint" role="status">${s.estimated ? '這是 AI 用一般份量估的，和實際會有落差，可以直接改。' : '寫清楚一點會比較準，例如「雞腿便當，飯半碗」。估算會用掉 1 次聊天次數。'}</p>${s.error ? `<p class="err" id="err" role="alert">${esc(s.error)}</p>` : ''}</form>`), foot(btn('儲存', 'save-log')));
};

export const add = (s) => page(top('加入食材', 'home'), show(['tomato', 'chicken', 'mushroom', 'milk'], 'gap:4px;margin-top:20px') + main(`<h2 class="big">把食材攤開，拍下來就好</h2><p class="lead">一張拍不下，就從相簿一次選多張，最多 ${R.MAX_PHOTOS} 張。盡量不要互相疊住，總共最多辨識 ${R.MAX_PHOTO_ITEMS} 樣。</p><p class="note" style="margin-top:22px">${privacy(s)}</p>${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}`),
  foot(`${btn('拍照', 'camera')}${btn('從相簿選照片', 'album', 'btn line')}${btn('不拍照，手動新增', 'manual', 'link')}${files}`));

export const scanning = (s) => page(top('辨識食材', 'cancel-scan'), show(['tomato', 'chicken', 'mushroom', 'milk'], 'gap:4px;margin-top:70px') + main(`<h2 class="big">正在看${s.photoCount > 1 ? ` ${s.photoCount} 張照片` : '有哪些食材'}</h2><p class="lead">通常幾秒就好，最多等 ${R.photoWait(CONFIG.timeouts.photo, s.photoCount) / 1000} 秒。</p><div class="bar" role="progressbar" aria-label="辨識中"><i></i></div>`, 'center'), foot(btn('取消', 'cancel-scan', 'btn line')));

export const scanError = (s) => page(top('辨識食材', 'add'), show(['tomato', 'chicken', 'mushroom', 'milk'], 'gap:4px;margin-top:40px') + main(`<h2 class="big">${esc(s.fail.title)}</h2><p class="lead">${esc(s.fail.text)}</p>${s.fail.left != null ? `<p class="hint">今天還可以辨識 ${s.fail.left} 次。</p>` : ''}`), foot((s.fail.retry ? btn('再試一次', 'retry-scan') : '') + btn('手動新增', 'manual', s.fail.retry ? 'btn line' : '')));

export const confirm = (s) => page(top(s.draft.length ? `${s.draftFromPhoto ? '看到' : '準備加入'} ${s.draft.length} 樣食材` : '還沒有食材', 'add'), main(`<p class="lead">${s.draft.length ? '點一下可以修改。包裝上有日期的，請改成包裝日期。' : '按「再加一樣」手動輸入。'}</p>${s.photoNote ? `<p class="note" role="status" style="margin-top:12px">${esc(s.photoNote)}</p>` : ''}<ul class="list">${s.draft.map((i) => `<li class="cell">${icon(iconOf(i), 48)}<button type="button" class="main" data-act="edit-draft" data-id="${esc(i.id)}"><b>${esc(i.name)}</b>${i.unsure ? '<span class="flag">請確認</span>' : ''}<br>${i.qty ? `${esc(i.qty)}，` : ''}${R.LOCS[i.loc]}，到 ${R.shortDate(i.expires)}</button><button type="button" class="iconbtn" data-act="drop-draft" data-id="${esc(i.id)}" aria-label="刪除${esc(i.name)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></li>`).join('')}</ul><div class="adds">${btn('再加一樣', 'new-draft', 'add')}${btn('再加照片', 'add', 'add')}</div>${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}`), s.draft.length ? foot(btn(`加入冰箱（${s.draft.length} 樣）`, 'commit-draft')) : '');

export const edit = (s) => {
  const f = s.form;
  const locs = Object.entries(R.LOCS).map(([k, v]) => btn(v, 'loc', 'chip', `data-val="${k}" ${pressed(f.loc === k)} ${R.canStore(f.cat, k) ? '' : 'disabled'}`)).join('');
  const banned = Object.keys(R.LOCS).filter((k) => !R.canStore(f.cat, k)).map((k) => R.LOCS[k]);
  return page(top(f.isNew ? '新增食材' : '修改食材', 'back-edit'), show([iconOf({ name: f.name || '', cat: f.cat })], 'margin-bottom:0') + main(`<form id="form" data-act="save-edit" style="padding-top:14px"><div class="two"><label class="field"><span>名稱</span><input class="in" id="name" maxlength="40" autocomplete="off" value="${esc(f.name)}" ${s.error ? 'aria-invalid="true" aria-describedby="err"' : ''}></label><label class="field"><span>數量</span><input class="in" id="qty" maxlength="20" autocomplete="off" placeholder="例如 2 片" value="${esc(f.qty)}"></label></div><label class="field"><span>分類</span><select class="in" id="cat">${Object.entries(R.CATS).map(([k, c]) => `<option value="${k}" ${k === f.cat ? 'selected' : ''}>${c.label}</option>`).join('')}</select></label><div class="field"><span class="lab">放在哪裡</span><div class="chips">${locs}</div>${banned.length ? `<p class="hint">這一類不建議放${banned.join('、')}。</p>` : ''}</div><label class="field"><span>估計可放到</span><input class="in" type="date" id="expires" value="${esc(f.expires)}"></label>${f.msg ? `<p class="note" role="status">${esc(f.msg)}</p>` : ''}${s.error ? `<p class="err" id="err" role="alert">${esc(s.error)}</p>` : ''}</form>`), foot(btn('儲存', 'save-edit') + (f.isNew || f.isDraft ? '' : btn('從冰箱刪除', 'remove', 'link danger', `data-id="${esc(f.id)}" style="text-decoration:none"`))));
};

const recipeCard = (s, r, attrs, last) => `<button type="button" class="recipe" ${attrs}><span class="head"><b>${esc(r.name)}</b><span class="pics">${picsOf(s, r).slice(0, 3).map((x) => icon(x, 38)).join('')}</span></span><span class="nut"><b>約 ${r.kcal} 大卡</b>，<b>${r.protein} 克</b> 蛋白質</span><span class="more">${R.NUTS.slice(2).filter((x) => r[x.k] != null).map((x) => `${short(x)} ${r[x.k]} 克，`).join('')}${minutesWord(r.minutes)}</span>${last}</button>`;
// 哪一餐、幾分鐘，選好再按按鈕，才不會每調一次就用掉一次 AI
const planner = (s) => {
  const c = s.cook, { minutes } = s.plan, meal = s.plan.meal ?? R.mealNow(), { min, max, step } = R.TIME;
  const same = c.minutes === minutes && c.meal === meal;
  const go = c.state === 'loading' || (c.state === 'ok' && same) ? '' : btn('幫我想 3 道', 'think');
  return `<div class="planner"><div class="seg" role="group" aria-label="哪一餐">${R.MEALS.map((m) => btn(m, 'meal', 'm', `data-val="${m}" ${pressed(m === meal)}`)).join('')}</div><div class="time"><div class="top-line"><label for="mins">想花多久</label><output for="mins" id="minsText">${minutesWord(minutes)}</output></div><div class="dial"><button type="button" data-act="less" aria-label="少 ${step} 分鐘" ${minutes <= min ? 'disabled' : ''}>−</button><input type="range" id="mins" min="${min}" max="${max}" step="${step}" value="${minutes}" aria-valuetext="${minutesWord(minutes)}"><button type="button" data-act="longer" aria-label="多 ${step} 分鐘" ${minutes >= max ? 'disabled' : ''}>+</button></div></div>${go}</div>`;
};
export function cookBody(s) {
  const c = s.cook;
  const msg = (h, t, pics) => `${show(pics)}<h3 class="big">${esc(h)}</h3><p class="lead">${esc(t)}</p>`;
  let body = '';
  if (c.state === 'idle') body = msg('要煮哪一餐？', '選好哪一餐和時間，就會用冰箱裡的食材想 3 道蛋白質夠、營養均衡的料理。', ['bokchoy', 'chicken', 'mushroom']);
  if (c.state === 'loading') body = `${show(['bokchoy', 'chicken', 'mushroom'])}<div class="center" aria-live="polite"><h3 class="big">正在想可以煮什麼</h3><p class="lead">最多等 ${CONFIG.timeouts.recipe / 1000} 秒。</p><div class="bar" role="progressbar" aria-label="推薦中"><i></i></div></div>`;
  if (c.state === 'error') body = msg(c.fail.title, c.fail.text, ['egg', 'broccoli', 'salmon']) + (c.fail.act && (c.fail.act !== 'home' || s.view === 'cook') ? `<div style="margin-top:22px">${btn(c.fail.label, c.fail.act, 'btn line')}</div>` : '');
  if (c.state === 'ok') body = `<h3 class="for">${c.meal}，${minutesWord(c.minutes)}以內</h3>${c.skipped?.length ? `<p class="note skip">${c.skipped.map(esc).join('、')}要先煮透才安全，${minutesWord(c.minutes)}不夠，這次沒有用。</p>` : ''}` + c.recipes.map((r, n) => recipeCard(s, r, `data-act="recipe" data-n="${n}"`, r.soon.length ? `<span class="first">先用掉${r.soon.map(esc).join('、')}</span>` : '')).join('') + '<p class="small" style="margin-bottom:14px">都是 1 人份，營養數字由 AI 估算，會有誤差。</p>';
  return `<div class="cook">${planner(s)}${body}${c.state === 'ok' && c.minutes === s.plan.minutes && c.meal === (s.plan.meal ?? R.mealNow()) ? btn('換一批', 'more', 'btn line') : ''}</div>`;
}
export const cook = (s) => page(top('今天煮什麼', ''), main(cookBody(s)), '', 'full slim');

const picsOf = (s, r) => r.uses.slice(0, 4).map((u) => iconOf(s.items.find((i) => i.id === u.id) ?? { name: u.name, cat: u.cat ?? 'other' }));
export const recipe = (s) => {
  const r = s.recipe, on = s.favs.some((f) => f.id === r.favId);
  const save = `<button type="button" class="favbtn" id="fav" data-act="fav" ${pressed(on)}>${star(on)}收藏</button>`;
  const warn = r.avoided?.length ? `<div class="note"><b>這道菜有你不吃的：${r.avoided.map(esc).join('、')}</b></div>` : '';
  const lack = r.missing?.length ? `<div class="note"><b>冰箱沒有${r.missing.map(esc).join('、')}</b><p>要先買，或在聊天室問問看能換成什麼。</p></div>` : '';
  const fact = (n, t, about) => `<div><b>${about ? '<span>約 </span>' : ''}${n}</b>${t}</div>`;
  const foods = r.uses.map((u) => `<li>${icon(iconOf(s.items.find((i) => i.id === u.id) ?? { name: u.name, cat: u.cat ?? 'other' }), 44)}<b>${esc(u.name)}</b><span>${esc(u.amount)}</span></li>`).join('');
  const links = `<section class="card links"><h2>想看別人怎麼做</h2><ul>${R.searchLinks(r.name, r.uses.map((u) => u.name)).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><b>${l.label}</b><span>${esc(l.hint)}</span>${svg(LINE.out, 18, 2.2)}</a></li>`).join('')}</ul></section>`;
  return page(top(esc(r.name), s.recipeFrom || 'back-cook', save), `<main class="body dish"><div class="stack side">${warn}${lack}<div class="mini">${show(picsOf(s, r))}</div><section class="facts">${R.NUTS.filter((x) => r[x.k] != null).map((x) => fact(r[x.k], x.k === 'kcal' ? '大卡' : `克${x.name}`)).join('')}${fact(r.minutes, '分鐘')}<p>營養是 AI 估算的 1 人份，會有誤差。</p></section><section class="card foods"><h2>食材</h2><ul>${foods}</ul><p><b>調味料</b>　${r.seasonings.map(esc).join('、') || '不需要'}</p></section></div><div class="card work"><ol class="steps">${r.steps.map((x, n) => `<li><b>${n + 1}</b><div><b>${esc(x.title)}</b><p>${esc(x.text)}</p></div></li>`).join('')}</ol>${r.raw.length ? `<div class="note"><b>要煮到全熟再吃</b>${r.raw.map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}${askBar('這道菜有問題？直接問')}<div class="done">${btn('我煮了', 'cooked', 'btn wideonly')}<p class="small">步驟和營養數字由 AI 產生。會過敏的話，請先自己確認食材。</p></div></div>${links}</main>`, foot(btn('我煮了', 'cooked')), 'full has-dish');
};
export const cooked = (s) => page('', show(picsOf(s, s.recipe), 'margin-top:50px') + main(`<h1 tabindex="-1" class="big" style="font-size:30px">${s.used.length ? '煮好了，哪些用完了？' : '煮好了！'}</h1><p class="lead">${s.used.length ? '用完的會從冰箱移除，剩下的會標「剩一些」。' : '這道菜的食材不在冰箱清單裡，只會記到飲食紀錄。'}</p><ul class="used" style="margin-top:28px">${s.used.map((u) => { const i = s.items.find((x) => x.id === u.id); return `<li>${icon(iconOf(i), 44)}<span class="t"><b>${esc(i.name)}</b>${i.qty ? `<br>原本 ${esc(i.qty)}` : ''}</span>${btn('用完了', 'used', 'opt', `data-id="${esc(u.id)}" data-val="done" ${pressed(u.done)} aria-label="${esc(i.name)}用完了"`)}${btn('還有剩', 'used', 'opt', `data-id="${esc(u.id)}" data-val="left" ${pressed(!u.done)} aria-label="${esc(i.name)}還有剩"`)}</li>`; }).join('')}</ul>${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}`), foot(btn(s.used.length ? '更新冰箱' : '記到飲食紀錄', 'commit-cook') + btn('回到步驟', 'back-recipe', 'link')));
export const fatal = (s) => page('', show(['egg', 'broccoli', 'milk'], 'margin-top:90px') + main(`<h1 tabindex="-1" class="big">現在讀不到冰箱</h1><p class="lead">${esc(s.error)}</p>`), foot(btn('重新整理', 'reload')));

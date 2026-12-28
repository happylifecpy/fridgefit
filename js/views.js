// 畫面：把狀態變成 HTML。所有使用者或 AI 給的文字都要經過 esc()。
import { CONFIG } from './config.js';
import * as R from './rules.js';
import { icon, iconOf } from './icons.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const btn = (label, act, cls = '', extra = '') => `<button type="button" class="${cls || 'btn'}" data-act="${act}" ${extra}>${label}</button>`;
const top = (title, back) => `<header class="top ${back ? '' : 'noback'}">${back ? `<button type="button" class="iconbtn" data-act="${back}" aria-label="返回"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>` : ''}<h1 tabindex="-1">${title}</h1></header>`;
const foot = (html) => `<footer class="foot"><div class="narrow">${html}</div></footer>`;
const show = (ids, style = '') => `<div class="show" ${style && `style="${style}"`}>${ids.map((i) => icon(i, 86)).join('')}</div>`;
const page = (head, body, footer = '', cls = '') => `<div class="page ${cls}"><div class="narrow">${head}${body}</div>${footer}</div>`;
const main = (html, cls = '') => `<main class="body ${cls}">${html}</main>`;
const pressed = (on) => `aria-pressed="${on ? 'true' : 'false'}"`;
const minutesWord = (n) => `${n} 分鐘`;

export const login = (s) => page('', `${show(['bokchoy', 'chicken', 'egg'], 'margin-top:60px')}${show(['milk', 'broccoli', 'salmon'])}<main class="body" style="padding-inline:28px"><h1 tabindex="-1" style="font-size:44px;line-height:1.1;font-weight:900;margin-bottom:12px">FridgeFit</h1><p style="font-size:19px">看看冰箱有什麼，<br>煮一餐蛋白質夠的。</p>${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}</main>`,
  foot(btn('用 Google 帳號登入', 'signin') + (s.demo ? btn('示範版：從空冰箱開始', 'signin-empty', 'link') : '') + `<p class="small center">${s.demo ? '這是示範版，不會真的登入 Google。' : '需要朋友給的邀請碼才能使用'}</p>`));

export const invite = (s) => page(top('輸入邀請碼', ''), main(`<form id="form" data-act="join"><p class="lead">只要輸入一次，之後這個帳號就能直接進來。</p>${s.demo ? '<p class="hint"><b>示範版的邀請碼是 DEMO-2026</b></p>' : ''}<label class="field" style="margin-top:24px"><span>邀請碼</span><input class="in" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" value="${esc(s.code)}" ${s.error ? 'aria-invalid="true" aria-describedby="err"' : ''}></label>${s.error ? `<p class="err" id="err" role="alert">${esc(s.error)}</p>` : ''}</form>`),
  foot(btn('進入 FridgeFit', 'join') + btn('改用其他帳號', 'signout', 'link')));

export const settings = (s) => {
  const f = s.form;
  const chips = (all, key, more = '') => `<div class="chips">${all.map((x) => btn(esc(x), 'toggle', 'chip', `data-key="${key}" data-val="${esc(x)}" ${pressed(f[key].includes(x))}`)).join('')}${more}</div>`;
  const tools = [...R.EQUIPMENT, ...f.equipment.filter((x) => !R.EQUIPMENT.includes(x))];
  const other = s.addTool ? `<div class="addtool"><label for="tool">其他廚具的名稱</label><div><input class="in" id="tool" maxlength="12" autocomplete="off" placeholder="例如：壓力鍋" ${s.toolError ? 'aria-invalid="true" aria-describedby="toolerr"' : ''}>${btn('加入', 'add-tool', 'btn line')}</div>${s.toolError ? `<p class="err" id="toolerr" role="alert">${esc(s.toolError)}</p>` : ''}</div>` : '';
  return page(top('你的廚房', s.settings ? 'home' : ''), main(`<section class="sec"><h2>有哪些廚具？</h2>${chips(tools, 'equipment', s.addTool ? '' : btn('＋ 其他', 'open-tool', 'chip dash'))}${other}${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}</section><section class="sec"><h2>有哪些調味料？</h2>${chips(R.SEASONINGS, 'seasonings')}</section><section class="sec"><label for="avoid"><h2>不能吃或不吃的東西</h2></label><input class="in" id="avoid" maxlength="200" placeholder="例如：花生、牛肉" value="${esc(f.avoid)}"><p class="hint">推薦料理會避開這些，但可能漏掉加工品的成分。如果你會過敏，煮之前還是要自己確認。</p></section>${btn('登出', 'signout', 'link')}`), foot(btn('儲存設定', 'save-settings')));
};

// 右上角的帳號：頭像直接用 Google 給的網址，不會存進資料庫。
const avatar = (u, size) => `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px" aria-hidden="true">${esc([...(u?.name || u?.email || '?')][0].toUpperCase())}${/^https:\/\//.test(u?.photo ?? '') ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : ''}</span>`;
const account = (s) => `<div class="account"><button type="button" class="iconbtn" id="me" data-act="account" aria-label="你的帳號" aria-expanded="${s.menu ? 'true' : 'false'}" aria-controls="menu">${avatar(s.user, 36)}</button>${s.menu ? `<div class="menu" id="menu" role="group" aria-label="你的帳號"><div class="who">${avatar(s.user, 48)}<div><b>${esc(s.user?.name || '沒有名稱')}</b><span>${esc(s.user?.email)}</span></div></div>${btn('登出', 'signout', 'btn line')}</div>` : ''}</div>`;

const unit = (i, soon) => `<button type="button" class="unit" data-act="edit" data-id="${esc(i.id)}">${icon(iconOf(i), 66)}<span class="tag">${i.loc === 'freezer' && !i.name.startsWith('冷凍') ? '冷凍' : ''}${esc(i.name)}<span class="q"> ${esc(i.qty)}</span>${i.partial ? '<br>剩一些' : ''}<b>${R.daysText(R.daysLeft(i))}</b></span></button>`;
const shelf = (title, items, cls = '') => (items.length ? `<section class="shelf ${cls}"><h2>${title}</h2><div class="row">${items.map(unit).join('')}</div></section>` : '');
export const home = (s) => {
  const g = R.groupItems(s.items);
  const gear = `<button type="button" class="iconbtn" data-act="settings" aria-label="個人設定"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg></button>`;
  const head = `<header><h1 tabindex="-1">我的冰箱</h1><div class="corner">${s.items.length ? btn('加入食材', 'add', 'btn line deskadd', 'style="display:none"') : ''}${gear}${account(s)}</div></header>`;
  if (!s.items.length) return `<div class="page"><div class="narrow home" style="display:block">${head}${show([])}${show([])}${show([])}${main('<h2 class="big">冰箱還是空的</h2><p class="lead">下次買菜回來，把食材攤開拍一張，就會出現在這裡。</p><div style="margin-top:24px">' + diaryBar(s) + '</div>')}</div>${foot(btn('拍照加入食材', 'add'))}</div>`;
  const old = g.expired.map((i) => `<div class="expired"><button type="button" class="name" data-act="edit" data-id="${esc(i.id)}">${esc(i.name)}已過估計期限 ${-R.daysLeft(i)} 天</button>${btn('移除', 'remove', 'link', `data-id="${esc(i.id)}" aria-label="移除${esc(i.name)}"`)}</div>`).join('');
  return `<div class="page home"><div class="left">${head}<main>${diaryBar(s)}${old}${shelf('先吃這些', g.soon, 'soon')}${shelf('這週吃完', g.week)}${shelf('還能放', g.later)}<p class="small estimate">天數只是估計。看起來、聞起來不對就不要吃。</p></main></div><aside class="pane" aria-label="今天煮什麼"><h2>今天煮什麼</h2>${cookBody(s)}${s.cook.recipes?.length ? btn('換一批', 'more', 'btn line') : ''}</aside><footer class="foot homefoot"><div>${btn('加入食材', 'add', 'btn line')}${btn('讓我煮！', 'cook')}</div></footer></div>`;
};

const askBar = (label) => `<button type="button" class="ask" data-act="chat"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4Z"/></svg><span><b>問問冰箱</b>${label}</span></button>`;

// 聊天室：固定在畫面旁邊，和主畫面分開更新
export const chat = (s) => {
  const c = s.chat, r = c.recipe;
  if (!c.open) return `<button type="button" class="fab" id="fab" data-act="chat" aria-label="問問冰箱"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4ZM8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/></svg></button>`;
  const ideas = r ? ['沒有這個調味料怎麼辦？', '怎麼看熟了沒？', '想要辣一點'] : ['哪些要先吃掉？', '今天蛋白質吃多少了？', '雞胸怎麼煮才不會柴？'];
  const list = c.msgs.map((m) => `<li class="${m.role === 'user' ? 'mine' : 'theirs'}"><span class="sr">${m.role === 'user' ? '你' : '問問冰箱'}：</span>${esc(m.text)}</li>`).join('');
  return `<section class="room" aria-label="問問冰箱"><header><div><h2>問問冰箱</h2>${r ? `<p>正在聊：${esc(r.name)}</p>` : '<p>煮飯的事都可以問</p>'}</div><button type="button" class="iconbtn" data-act="close-chat" aria-label="關閉聊天室"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header><div class="scroll" id="talk" tabindex="0" aria-label="對話">${c.msgs.length ? `<ul class="talk" aria-live="polite">${list}${c.state === 'loading' ? '<li class="theirs"><div class="bar" role="progressbar" aria-label="正在想"><i></i></div></li>' : ''}</ul>` : `<p class="lead">${r ? '這道菜哪裡卡住了？' : '我知道你冰箱裡有什麼、有哪些廚具，也知道你不吃什麼。'}</p><div class="chips">${ideas.map((x) => btn(x, 'idea', 'chip')).join('')}</div>`}${c.error ? `<div class="err" role="alert">${esc(c.error)}${c.canRetry ? btn('再試一次', 'retry-chat', 'link') : ''}</div>` : ''}<p class="small fine">AI 可能會答錯，食材壞了沒請自己判斷。${s.demo ? '' : '不要輸入個人資料，內容可能被 Google 用來改進產品。'}對話不會保存，重新整理就會消失。</p></div><form class="say" data-act="send"><label class="sr" for="say">想問什麼</label><textarea class="in" id="say" rows="1" maxlength="${R.CHAT_MAX}" placeholder="想問什麼？">${esc(c.draft)}</textarea><button type="submit" class="btn" ${c.state === 'loading' ? 'disabled' : ''}>送出</button></form></section>`;
};

// 飲食紀錄
const nutri = (l) => [l.protein != null && `約 ${l.protein} 克蛋白質`, l.kcal != null && `約 ${l.kcal} 大卡`].filter(Boolean).join('，');
const diaryBar = (s) => {
  const d = R.groupLogs(s.logs).find((x) => x.date === R.today());
  return `<button type="button" class="ask" data-act="diary"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><path d="M6 8.4v7.2M12 6h8M12 18h8"/></svg><span><b>飲食紀錄</b>${d ? `今天記了 ${d.list.length} 筆${d.protein ? `，約 ${d.protein} 克蛋白質` : ''}` : '今天還沒有紀錄'}</span></button>`;
};
export const diary = (s) => {
  const days = R.groupLogs(s.logs);
  const body = days.map((d) => `<section class="day"><h2>${R.dayTitle(d.date)}${d.protein ? `<span>共約 ${d.protein} 克蛋白質${d.unknown ? `，${d.unknown} 筆沒填` : ''}</span>` : ''}</h2><ol class="tl">${d.list.map((l) => `<li class="${l.kind === 'ate' ? 'ate' : 'cook'}"><time>${R.clock(l.at)}</time><div class="cell"><button type="button" class="main" data-act="edit-log" data-id="${esc(l.id)}"><span class="kind">${l.kind === 'ate' ? '吃了' : '煮了'}</span><b>${esc(l.name)}</b>${nutri(l) ? `<br>${nutri(l)}` : ''}${l.used?.length ? `<br>用了${l.used.map(esc).join('、')}` : ''}</button><button type="button" class="iconbtn" data-act="drop-log" data-id="${esc(l.id)}" aria-label="刪除${esc(l.name)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div></li>`).join('')}</ol></section>`).join('');
  return page(top('飲食紀錄', 'home'), days.length ? main(`${body}<p class="small">營養數字是估計或自己填的。最多顯示最近 200 筆。</p>`) : show(['bowl', 'egg', 'chicken'], 'margin-top:40px') + main('<h2 class="big">還沒有紀錄</h2><p class="lead">煮完按「我煮了」會自動記在這裡。外食或沒照食譜煮的，可以自己記一筆。</p>'), foot(btn('記一筆', 'new-log')));
};
export const logForm = (s) => {
  const f = s.form, bad = (x) => (s.errorField === x ? 'aria-invalid="true" aria-describedby="err"' : '');
  return page(top(f.id ? '修改紀錄' : '記一筆', 'diary'), main(`<form id="form" data-act="save-log"><label class="field"><span>${f.kind === 'cook' ? '煮了什麼' : '吃了什麼'}</span><input class="in" id="food" maxlength="30" autocomplete="off" placeholder="例如：雞腿便當" value="${esc(f.name)}" ${bad('food')}></label><div class="two even"><label class="field"><span>日期</span><input class="in" type="date" id="day" max="${R.today()}" value="${esc(f.date)}" ${bad('day')}></label><label class="field"><span>時間</span><input class="in" type="time" id="time" value="${esc(f.time)}"></label></div><div class="two even"><label class="field"><span>蛋白質（克）</span><input class="in" id="protein" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="不知道可不填" value="${esc(f.protein)}" ${bad('protein')}></label><label class="field"><span>熱量（大卡）</span><input class="in" id="kcal" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="不知道可不填" value="${esc(f.kcal)}" ${bad('kcal')}></label></div>${s.error ? `<p class="err" id="err" role="alert">${esc(s.error)}</p>` : ''}</form>`), foot(btn('儲存', 'save-log')));
};

export const add = (s) => page(top('加入食材', 'home'), show(['tomato', 'chicken', 'mushroom', 'milk'], 'gap:4px;margin-top:20px') + main(`<h2 class="big">把食材攤開，拍一張就好</h2><p class="lead">盡量不要互相疊住，一次最多辨識 ${R.MAX_PHOTO_ITEMS} 樣。</p><p class="note" style="margin-top:22px">只拍食材，不要拍到人或發票。${s.demo ? '示範版不會送出照片，會直接顯示範例結果。' : '照片會交給 Google 的 AI 辨識，可能被用來改進產品，也可能有人工審閱。FridgeFit 不會儲存照片。'}</p>${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}`),
  foot(`${btn('拍照', 'camera')}${btn('從相簿選一張', 'album', 'btn line')}${btn('不拍照，手動新增', 'manual', 'link')}<input type="file" id="cam" accept="image/*" capture="environment" hidden><input type="file" id="alb" accept="image/*" hidden>`));

export const scanning = () => page(top('辨識食材', 'cancel-scan'), show(['tomato', 'chicken', 'mushroom', 'milk'], 'gap:4px;margin-top:70px') + main(`<h2 class="big">正在看有哪些食材</h2><p class="lead">通常幾秒就好，最多等 ${CONFIG.timeouts.photo / 1000} 秒。</p><div class="bar" role="progressbar" aria-label="辨識中"><i></i></div>`, 'center'), foot(btn('取消', 'cancel-scan', 'btn line')));

export const scanError = (s) => page(top('辨識食材', 'add'), show(['tomato', 'chicken', 'mushroom', 'milk'], 'gap:4px;margin-top:40px') + main(`<h2 class="big">${esc(s.fail.title)}</h2><p class="lead">${esc(s.fail.text)}</p>${s.fail.left != null ? `<p class="hint">今天還可以辨識 ${s.fail.left} 次。</p>` : ''}`), foot((s.fail.retry ? btn('再試一次', 'retry-scan') : '') + btn('手動新增', 'manual', s.fail.retry ? 'btn line' : '')));

export const confirm = (s) => page(top(s.draft.length ? `${s.draftFromPhoto ? '看到' : '準備加入'} ${s.draft.length} 樣食材` : '還沒有食材', 'add'), main(`<p class="lead">${s.draft.length ? '點一下可以修改。包裝上有日期的，請改成包裝日期。' : '按「再加一樣」手動輸入。'}</p><ul class="list">${s.draft.map((i) => `<li class="cell">${icon(iconOf(i), 48)}<button type="button" class="main" data-act="edit-draft" data-id="${esc(i.id)}"><b>${esc(i.name)}</b>${i.unsure ? '<span class="flag">請確認</span>' : ''}<br>${i.qty ? `${esc(i.qty)}，` : ''}${R.LOCS[i.loc]}，到 ${R.shortDate(i.expires)}</button><button type="button" class="iconbtn" data-act="drop-draft" data-id="${esc(i.id)}" aria-label="刪除${esc(i.name)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></li>`).join('')}</ul>${btn('再加一樣', 'new-draft', 'add')}${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}`), s.draft.length ? foot(btn(`加入冰箱（${s.draft.length} 樣）`, 'commit-draft')) : '');

export const edit = (s) => {
  const f = s.form;
  const locs = Object.entries(R.LOCS).map(([k, v]) => btn(v, 'loc', 'chip', `data-val="${k}" ${pressed(f.loc === k)} ${R.canStore(f.cat, k) ? '' : 'disabled'}`)).join('');
  const banned = Object.keys(R.LOCS).filter((k) => !R.canStore(f.cat, k)).map((k) => R.LOCS[k]);
  return page(top(f.isNew ? '新增食材' : '修改食材', 'back-edit'), show([iconOf({ name: f.name || '', cat: f.cat })], 'margin-bottom:0') + main(`<form id="form" data-act="save-edit" style="padding-top:14px"><div class="two"><label class="field"><span>名稱</span><input class="in" id="name" maxlength="40" autocomplete="off" value="${esc(f.name)}" ${s.error ? 'aria-invalid="true" aria-describedby="err"' : ''}></label><label class="field"><span>數量</span><input class="in" id="qty" maxlength="20" autocomplete="off" placeholder="例如 2 片" value="${esc(f.qty)}"></label></div><label class="field"><span>分類</span><select class="in" id="cat">${Object.entries(R.CATS).map(([k, c]) => `<option value="${k}" ${k === f.cat ? 'selected' : ''}>${c.label}</option>`).join('')}</select></label><div class="field"><span class="lab">放在哪裡</span><div class="chips">${locs}</div>${banned.length ? `<p class="hint">這一類不建議放${banned.join('、')}。</p>` : ''}</div><label class="field"><span>估計可放到</span><input class="in" type="date" id="expires" value="${esc(f.expires)}"></label>${f.msg ? `<p class="note" role="status">${esc(f.msg)}</p>` : ''}${s.error ? `<p class="err" id="err" role="alert">${esc(s.error)}</p>` : ''}</form>`), foot(btn('儲存', 'save-edit') + (f.isNew || f.isDraft ? '' : btn('從冰箱刪除', 'remove', 'link danger', `data-id="${esc(f.id)}" style="text-decoration:none"`))));
};

const seg = (sel) => `<div class="seg" role="group" aria-label="想花幾分鐘">${[10, 20, 30].map((n) => btn(minutesWord(n), 'minutes', 'm', `data-val="${n}" ${pressed(sel === n)}`)).join('')}</div>`;
export function cookBody(s) {
  const c = s.cook;
  const msg = (h, t, pics) => `${show(pics)}<h3 class="big">${esc(h)}</h3><p class="lead">${esc(t)}</p>`;
  let body = '';
  if (c.state === 'idle') body = msg('想花幾分鐘？', '選一個時間，就會用冰箱裡的食材想 3 道高蛋白料理。', ['bokchoy', 'chicken', 'mushroom']);
  if (c.state === 'loading') body = `${show(['bokchoy', 'chicken', 'mushroom'])}<div class="center" aria-live="polite"><h3 class="big">正在想可以煮什麼</h3><p class="lead">最多等 ${CONFIG.timeouts.recipe / 1000} 秒。</p><div class="bar" role="progressbar" aria-label="推薦中"><i></i></div></div>`;
  if (c.state === 'error') body = msg(c.fail.title, c.fail.text, ['egg', 'broccoli', 'salmon']) + (c.fail.act && c.fail.act !== 'home' ? `<div style="margin-top:22px">${btn(c.fail.label, c.fail.act, 'btn line')}</div>` : '');
  if (c.state === 'ok') body = c.recipes.map((r, n) => `<button type="button" class="recipe" data-act="recipe" data-n="${n}"><span class="head"><b>${esc(r.name)}</b><span class="pics">${r.uses.slice(0, 3).map((u) => icon(iconOf(s.items.find((i) => i.id === u.id) ?? { name: u.name, cat: 'other' }), 38)).join('')}</span></span><span class="nut"><b>約 ${r.protein} 克</b> 蛋白質，約 ${r.kcal} 大卡，${minutesWord(r.minutes)}</span>${r.soon.length ? `<span class="first">先用掉${r.soon.map(esc).join('、')}</span>` : ''}</button>`).join('') + '<p class="small" style="margin-bottom:14px">都是 1 人份，營養數字由 AI 估算。</p>';
  return `<div class="cook">${seg(c.minutes)}${body}</div>`;
}
export const cook = (s) => page(top('今天煮什麼', 'home'), main(cookBody(s)), s.cook.state === 'ok' ? foot(btn('換一批', 'more', 'btn line')) : s.cook.state === 'error' && s.cook.fail.act === 'home' ? foot(btn(s.cook.fail.label, 'home')) : '');

const picsOf = (s, r) => r.uses.slice(0, 4).map((u) => iconOf(s.items.find((i) => i.id === u.id) ?? { name: u.name, cat: 'other' }));
export const recipe = (s) => {
  const r = s.recipe;
  return page(top(esc(r.name), 'back-cook'), show(picsOf(s, r), 'margin-bottom:8px') + main(`<p class="nut"><b>約 ${r.protein} 克</b> 蛋白質，約 ${r.kcal} 大卡，${minutesWord(r.minutes)}</p><p style="margin-top:8px"><b>食材</b>　${r.uses.map((u) => esc(`${u.name} ${u.amount}`.trim())).join('、')}<br><b>調味料</b>　${r.seasonings.map(esc).join('、') || '不需要'}</p><ol class="steps">${r.steps.map((x, n) => `<li><b>${n + 1}</b><div><b>${esc(x.title)}</b><br>${esc(x.text)}</div></li>`).join('')}</ol>${askBar('這道菜有問題？直接問')}<section class="links"><h2>想看別人怎麼做</h2><ul>${R.searchLinks(r.name, r.uses.map((u) => u.name)).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><b>${l.label}</b><span>${esc(l.hint)}</span></a></li>`).join('')}</ul></section>${r.raw.length ? `<div class="note"><b>要煮到全熟再吃</b>${r.raw.map((x) => `<p>${esc(x)}</p>`).join('')}</div>` : ''}<p class="small" style="margin-top:12px">步驟和營養數字由 AI 產生。會過敏的話，請先自己確認食材。</p>`), foot(btn('我煮了', 'cooked')));
};
export const cooked = (s) => page('', show(picsOf(s, s.recipe), 'margin-top:50px') + main(`<h1 tabindex="-1" class="big" style="font-size:30px">煮好了，哪些用完了？</h1><p class="lead">用完的會從冰箱移除，剩下的會標「剩一些」。</p><ul class="used" style="margin-top:28px">${s.used.map((u) => { const i = s.items.find((x) => x.id === u.id); return `<li>${icon(iconOf(i), 44)}<span class="t"><b>${esc(i.name)}</b>${i.qty ? `<br>原本 ${esc(i.qty)}` : ''}</span>${btn('用完了', 'used', 'opt', `data-id="${esc(u.id)}" data-val="done" ${pressed(u.done)} aria-label="${esc(i.name)}用完了"`)}${btn('還有剩', 'used', 'opt', `data-id="${esc(u.id)}" data-val="left" ${pressed(!u.done)} aria-label="${esc(i.name)}還有剩"`)}</li>`; }).join('')}</ul>${s.error ? `<p class="err" role="alert">${esc(s.error)}</p>` : ''}`), foot(btn('更新冰箱', 'commit-cook') + btn('回到步驟', 'back-recipe', 'link')));
export const fatal = (s) => page('', show(['egg', 'broccoli', 'milk'], 'margin-top:90px') + main(`<h1 tabindex="-1" class="big">現在讀不到冰箱</h1><p class="lead">${esc(s.error)}</p>`), foot(btn('重新整理', 'reload')));

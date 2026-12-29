import re
"""模擬真人操作的測試（示範資料版）。執行：python tests/e2e.py"""
import http.server, threading, functools, os, sys, struct, zlib, tempfile
from playwright.sync_api import sync_playwright, expect
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html'
def png(w, h):
    raw = b''.join(b'\0' + b'\xc8\x64\x32' * w for _ in range(h))
    c = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    f = tempfile.NamedTemporaryFile(suffix='.png', delete=False)
    f.write(b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress(raw)) + c(b'IEND', b'')); f.close(); return f.name
PHOTO = png(3000, 2000)
SHOTS = os.environ.get('SHOTS')
results = []
class T:
    def __init__(s, b, q='', w=390, h=844, which='用 Google 帳號登入', setup=True):
        s.ctx = b.new_context(viewport={'width': w, 'height': h}, timezone_id='Asia/Taipei', locale='zh-TW')
        s.ctx.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        s.p = s.ctx.new_page(); s.errs = []
        s.p.on('pageerror', lambda e: s.errs.append(str(e)))
        s.p.set_default_timeout(5000); s.q = '?demo=1&delay=30' + q
        s.p.goto(URL + s.q)
        if setup:
            s.click(which); s.p.fill('#code', 'DEMO-2026'); s.click('進入 FridgeFit')
            s.click('瓦斯爐或電磁爐'); s.click('儲存設定'); s.see('我的冰箱')
    def think(s, minutes):  # 調時間，再按「幫我想 3 道」
        s.p.locator('#mins').evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}", str(minutes)); s.click('幫我想 3 道')
    def click(s, name, n=0, exact=False):
        if re.fullmatch(r'\d+ 分鐘', name): return s.think(int(name[:-3]))
        s.p.get_by_role('button', name=name, exact=exact).nth(n).click()
    def see(s, t): expect(s.p.get_by_text(t).first).to_be_visible()
    def no(s, t): expect(s.p.get_by_text(t)).to_have_count(0)
    def shot(s, n):
        if SHOTS: s.p.wait_for_timeout(60); s.p.screenshot(path=f'{SHOTS}/{n}.png')
    def upload(s, i='#alb', files=None): s.p.set_input_files(i, files or PHOTO)
    def names(s): return s.p.locator('.unit .tag').all_inner_texts()
def case(fn): cases.append(fn); return fn
cases = []

@case
def F0_登入與邀請碼(b):
    t = T(b, setup=False); t.see('FridgeFit'); t.shot('login')
    t.click('用 Google 帳號登入'); t.p.fill('#code', 'WRONG'); t.click('進入 FridgeFit'); t.see('邀請碼不正確'); t.shot('invite')
    t.p.fill('#code', 'DEMO-2026'); t.p.keyboard.press('Enter'); t.see('你的廚房')
    t.click('儲存設定'); t.see('至少選一種廚具')
    t.click('瓦斯爐或電磁爐'); t.shot('settings'); t.click('儲存設定'); t.see('先吃這些')
    t.p.reload(); t.see('先吃這些')
    t.click('個人設定'); t.click('登出'); t.see('用 Google 帳號登入'); t.click('用 Google 帳號登入'); t.see('先吃這些'); return t
@case
def F1_拍照加入食材(b):
    t = T(b, which='從空冰箱開始'); t.see('冰箱還是空的'); t.see('今天還沒有紀錄'); t.shot('empty')
    t.click('拍照加入食材'); t.shot('add'); t.upload(); t.see('看到 5 樣食材'); t.see('請確認')
    t.p.reload(); t.see('冰箱還是空的')  # 沒按加入就不會存
    t.click('拍照加入食材'); t.upload('#cam'); t.see('看到 5 樣食材'); t.shot('confirm')
    t.click('刪除鮮奶'); t.see('看到 4 樣食材'); t.click('復原'); t.see('看到 5 樣食材')
    t.p.locator('.cell .main').first.click(); t.p.fill('#name', '雞里肌'); t.click('冷凍', exact=True); t.see('冷凍天數主要看口感'); t.shot('edit'); t.click('儲存')
    t.click('再加一樣'); t.p.fill('#name', '菠菜'); t.p.select_option('#cat', 'leafy'); t.click('儲存'); t.see('看到 6 樣食材')
    t.click('加入冰箱'); t.see('加入了 6 樣食材'); n = ' '.join(t.names()); assert '雞里肌' in n and '菠菜' in n, n
    t.p.reload(); t.see('雞里肌'); return t
@case
def F1_辨識失敗時內容不會消失(b):
    t = T(b, '&photo=error', which='從空冰箱開始'); t.click('拍照加入食材'); t.click('不拍照，手動新增'); t.p.fill('#name', '豆漿'); t.click('儲存'); t.see('豆漿')
    t.click('返回'); t.upload(); t.see('這次沒有辨識成功'); t.see('今天還可以辨識 9 次'); t.click('再試一次'); t.see('今天還可以辨識 8 次')
    t.click('手動新增'); t.see('豆漿'); return t
@case
def F1_辨識逾時_空白_格式錯誤_額度(b):
    for q, say in [('&photo=slow&timeout=200', '還沒辨識完成'), ('&photo=empty', '照片裡沒有看到食材'), ('&photo=bad', '這次沒有辨識成功'), ('&photo=quota', '今天大家的 AI 額度用完了'), ('&photo=busy', '現在有點塞車')]:
        t = T(b, q); t.click('加入食材'); t.upload(); t.see(say)
        if 'slow' in q: t.shot('timeout')
        assert not t.errs
    f = tempfile.NamedTemporaryFile(suffix='.png', delete=False); f.write(b'not an image'); f.close()
    t = T(b); t.click('加入食材'); t.p.set_input_files('#alb', f.name); t.see('這張照片打不開'); return t
@case
def F1_取消辨識後不會跳回來(b):
    t = T(b, '&delay=500'); t.p.goto(URL + '?demo=1&delay=500'); t.click('加入食材'); t.upload(); t.see('正在看有哪些食材'); t.shot('scanning'); t.click('取消'); t.see('把食材攤開'); t.p.wait_for_timeout(900); t.see('把食材攤開'); return t
@case
def F1_照片會縮小(b):
    t = T(b)
    r = t.p.evaluate('''async()=>{const {shrinkPhoto}=await import('./js/image.js');const c=document.createElement('canvas');c.width=4000;c.height=3000;const x=c.getContext('2d');const d=x.createImageData(4000,3000);for(let i=0;i<d.data.length;i+=65536)crypto.getRandomValues(d.data.subarray(i,Math.min(i+65536,d.data.length)));for(let i=3;i<d.data.length;i+=4)d.data[i]=255;x.putImageData(d,0,0);const b=await new Promise(r=>c.toBlob(r,'image/png'));const o=await shrinkPhoto(b);return [o.width,o.height,o.bytes]}''')
    assert max(r[:2]) <= 1600 and r[2] <= 1048576, r; return t
@case
def F2_冰箱排序_修改_刪除復原(b):
    t = T(b); n = t.names(); order = [next(k for k in ['青江菜','雞胸肉','花椰菜','鴻喜菇','番茄','鮮奶','紅蘿蔔','雞蛋','鮭魚'] if k in x) for x in n]
    assert order == ['青江菜','雞胸肉','花椰菜','鴻喜菇','番茄','鮮奶','紅蘿蔔','雞蛋','鮭魚'] or set(order[4:6]) == {'番茄','鮮奶'}, order
    t.shot('home'); t.click('雞胸肉'); expect(t.p.get_by_role('button', name='常溫', exact=True)).to_be_disabled()
    t.click('冷凍', exact=True); t.click('儲存'); t.see('修改好了'); assert '雞胸肉' in t.p.locator('.drawer').inner_text() and '剩 270 天' in t.p.locator('.drawer').inner_text(); t.shot('drawer')
    t.click('花椰菜'); t.click('從冰箱刪除'); t.see('花椰菜移除了'); assert not any('花椰菜' in x for x in t.names()); t.click('復原'); t.p.wait_for_timeout(100); assert any('花椰菜' in x for x in t.names())
    t.click('花椰菜'); t.p.fill('#name', ''); t.click('儲存'); t.see('請輸入食材名稱'); t.p.fill('#name', 'x'); t.p.fill('#expires', ''); t.click('儲存'); t.see('請選一個日期'); return t
@case
def F2_復原只有五秒(b):
    t = T(b); t.click('移除嫩豆腐'); t.see('嫩豆腐移除了'); t.p.wait_for_timeout(4300); assert t.p.get_by_role('button', name='復原').count() == 1; t.p.wait_for_timeout(1100); assert t.p.get_by_role('button', name='復原').count() == 0; return t
@case
def F3_過期提醒(b):
    t = T(b); t.see('嫩豆腐已過估計期限 1 天'); assert t.p.locator('.soon .unit').count() == 2
    t.click('嫩豆腐已過'); t.click('冷凍', exact=True); t.see('不會讓它變新鮮'); t.click('儲存'); t.see('嫩豆腐已過估計期限 1 天')
    t.click('移除嫩豆腐'); t.see('嫩豆腐移除了'); t.p.reload(); t.see('先吃這些'); t.no('已過估計期限'); return t
@case
def F4_推薦料理(b):
    t = T(b); t.click('讓我煮！'); t.see('要煮哪一餐？'); t.click('20 分鐘'); t.see('蒜香雞胸炒青江菜'); assert t.p.locator('.recipe').count() == 3; t.see('先用掉'); t.shot('cook')
    txt = t.p.locator('.cook').inner_text(); assert '嫩豆腐' not in txt and '約 310 大卡' in txt and '42 克' in txt and '大卡' in txt
    t.click('換一批'); t.p.wait_for_timeout(300); assert '蒜香雞胸炒青江菜' not in t.p.locator('.cook').inner_text(); t.shot('nomore')
    t.click('10 分鐘'); t.see('五顆蛋番茄烘蛋'); t.no('微波蒸蛋雞胸'); return t
@case
def F4_禁忌會避開(b):
    t = T(b); t.click('個人設定'); t.p.fill('#avoid', '雞胸、蛋'); t.click('儲存設定'); t.click('讓我煮！'); t.click('30 分鐘'); t.see('香煎鮭魚'); txt = t.p.locator('.cook').inner_text(); assert '雞' not in txt and '蛋番茄' not in txt, txt; return t
@case
def F4_失敗與上限(b):
    for q, say in [('&recipe=slow&timeout=200', '還沒想好'), ('&recipe=error', '這次沒有推薦成功'), ('&recipe=bad', '這次沒有推薦成功'), ('&recipe=quota', '今天大家的 AI 額度用完了'), ('&recipe=busy', '現在有點塞車'), ('&recipe=empty', '現有食材湊不到 30 克蛋白質')]:
        t = T(b, q); t.click('讓我煮！'); t.click('20 分鐘'); t.see(say); t.click('我的冰箱'); t.see('先吃這些'); assert not t.errs
    t = T(b); t.click('讓我煮！')
    for i in range(20): t.click(['10 分鐘', '20 分鐘'][i % 2]); expect(t.p.locator('.recipe').first).to_be_visible()
    t.click('30 分鐘'); t.see('今天的推薦次數用完了'); t.shot('quota'); t.click('回到我的冰箱'); t.see('先吃這些'); return t
@case
def F5_我煮了與復原(b):
    t = T(b); t.click('讓我煮！'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); t.see('全熟'); t.shot('recipe'); t.click('我煮了')
    assert t.p.locator('.opt[data-val=done][aria-pressed=true]').count() == 3
    t.click('雞胸肉還有剩'); t.shot('cooked'); t.click('更新冰箱'); t.see('冰箱更新好了'); n = t.names(); assert not any('青江菜' in x or '鴻喜菇' in x for x in n) and any('雞胸肉' in x and '剩一些' in x for x in n), n; t.shot('updated')
    logs = lambda: t.p.evaluate("JSON.parse(localStorage.getItem('ff1:demo-full:logs')||'{}')")
    l = list(logs().values()); assert len(l) == 1 and l[0]['protein'] == 42 and l[0]['kcal'] == 310, l
    t.click('復原'); t.p.wait_for_timeout(100); n = t.names(); assert any('青江菜' in x for x in n) and not any('剩一些' in x for x in n); assert logs() == {}; return t
@case
def F6_自訂廚具(b):
    t = T(b); t.click('個人設定'); t.p.fill('#avoid', '花生'); t.click('其他'); t.click('加入', exact=True); t.see('請輸入廚具名稱')
    t.p.fill('#tool', '壓力鍋'); t.shot('tool'); t.click('加入', exact=True); on = lambda n: t.p.get_by_role('button', name=n, exact=True).get_attribute('aria-pressed')
    assert on('壓力鍋') == 'true' and t.p.input_value('#avoid') == '花生'
    t.click('其他'); t.p.fill('#tool', '<b>舒肥機'); t.click('儲存設定'); t.see('設定儲存好了'); t.p.reload(); t.see('先吃這些'); t.click('個人設定')
    assert on('壓力鍋') == 'true' and on('<b>舒肥機') == 'true'; t.shot('tool2')
    t.click('壓力鍋', exact=True); assert t.p.get_by_role('button', name='壓力鍋', exact=True).count() == 0; t.click('儲存設定'); t.see('設定儲存好了'); return t
@case
def F6_自訂調味料(b):
    t = T(b); on = lambda n: t.p.get_by_role('button', name=n, exact=True).get_attribute('aria-pressed'); t.click('個人設定'); t.p.fill('#kcalGoal', '2000'); t.click('其他調味料'); t.click('加入', exact=True); t.see('請輸入調味料名稱')
    t.p.fill('#tool', '味噌'); t.shot('sauce'); t.p.keyboard.press('Enter'); assert on('味噌') == 'true' and t.p.input_value('#kcalGoal') == '2000'
    t.click('其他調味料'); t.p.fill('#tool', '泡菜醬'); t.click('其他廚具'); assert on('泡菜醬') == 'true'; t.p.fill('#tool', '壓力鍋'); t.click('儲存設定'); t.see('設定儲存好了'); t.p.reload(); t.see('先吃這些'); t.click('個人設定')
    assert all(on(x) == 'true' for x in ('味噌', '泡菜醬', '壓力鍋', '油')) and t.p.input_value('#kcalGoal') == '2000'; t.shot('sauce2'); t.click('味噌', exact=True); assert t.p.get_by_role('button', name='味噌', exact=True).count() == 0; return t
@case
def F0_右上角帳號(b):
    for w, h in [(320, 640), (390, 844), (1280, 900)]:
        t = T(b, w=w, h=h); t.no('demo@example.com'); t.click('你的帳號'); t.see('示範使用者'); t.see('demo@example.com'); t.shot(f'account{w}')
        r = t.p.locator('#menu').bounding_box(); assert r['x'] >= 0 and r['x'] + r['width'] <= w, r
        t.p.keyboard.press('Escape'); t.no('demo@example.com'); t.click('你的帳號'); t.p.locator('.estimate').click(); t.no('demo@example.com'); assert not t.errs
    t.click('你的帳號'); t.click('雞胸肉'); t.see('修改食材'); t.click('返回'); t.click('你的帳號'); t.click('登出'); t.see('用 Google 帳號登入'); return t
@case
def F7_聊天室在旁邊(b):
    t = T(b, w=1280, h=900); expect(t.p.locator('.room')).to_have_count(0); expect(t.p.locator('.tabs')).to_be_hidden(); t.click('問問冰箱'); expect(t.p.locator('.room')).to_be_visible(); t.shot('chatwide'); r = t.p.locator('.room').bounding_box(); app = t.p.locator('#app').bounding_box(); assert app['x'] + app['width'] <= r['x'] + 1, (app, r)
    t.p.fill('#say', '打到一半'); t.click('20 分鐘'); t.see('蒜香雞胸炒青江菜'); assert t.p.input_value('#say') == '打到一半'
    t.click('蒜香雞胸炒青江菜'); t.see('正在聊：蒜香雞胸炒青江菜'); assert t.p.input_value('#say') == '打到一半'; t.click('怎麼看熟了沒？'); t.see('沒有粉紅色'); t.shot('chatrecipe')
    t.click('我的冰箱'); t.see('先吃這些'); expect(t.p.locator('.talk li')).to_have_count(2)
    t.click('關閉聊天室'); expect(t.p.locator('.room')).to_have_count(0); t.p.reload(); t.see('先吃這些'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); t.see('我煮了'); expect(t.p.locator('.room')).to_have_count(0); return t
@case
def F7_手機聊天室(b):
    t = T(b); expect(t.p.locator('.room')).to_have_count(0); t.click('問問冰箱'); t.shot('chat0'); t.click('哪些要先吃掉？'); t.see('先用青江菜吧')
    t.p.fill('#say', '<b>沒有醬油</b>怎麼辦'); t.p.keyboard.press('Enter'); t.see('可以換！'); assert t.p.locator('.talk b').count() == 0 and t.p.locator('.talk li').count() == 4; t.shot('chat1')
    for i in range(3): t.p.fill('#say', f'沒有這個{i}'); t.click('送出'); expect(t.p.locator('.talk li')).to_have_count(6 + 2 * i); expect(t.p.locator('.talk .bar')).to_have_count(0)
    a = t.p.locator('.talk li').last.bounding_box(); f = t.p.locator('.say').bounding_box(); assert a['y'] + min(a['height'], 60) <= f['y'], (a, f)
    t.p.go_back(); expect(t.p.locator('.room')).to_have_count(0); t.see('先吃這些'); t.click('問問冰箱'); t.click('關閉聊天室'); expect(t.p.locator('.room')).to_have_count(0); t.click('讓我煮！'); t.see('要煮哪一餐？'); return t
@case
def F7_聊天失敗與上限(b):
    t = T(b, '&chat=error'); t.click('問問冰箱'); t.p.fill('#say', '哈囉'); t.click('送出'); t.see('這次沒有回答成功'); t.click('再試一次'); t.see('這次沒有回答成功'); t.p.fill('#say', '換一題'); t.click('送出'); t.p.wait_for_timeout(150); assert t.p.locator('.talk .mine').all_inner_texts()[0].endswith('換一題') and t.p.locator('.talk li').count() == 1
    t = T(b, '&chat=slow&timeout=200'); t.click('問問冰箱'); t.click('哪些要先吃掉？'); t.see('等太久了'); assert not t.errs
    t = T(b); t.click('問問冰箱')
    for i in range(15): t.p.fill('#say', f'第{i}題'); t.click('送出'); expect(t.p.locator('.talk li')).to_have_count(2 * i + 2); expect(t.p.locator('.talk .bar')).to_have_count(0)
    t.p.fill('#say', '再一題'); t.click('送出'); t.see('今天的 15 次提問用完了'); return t
@case
def F9_飲食紀錄(b):
    t = T(b); t.see('今天還沒有紀錄'); t.click('飲食紀錄'); t.see('還沒有紀錄'); t.click('記一筆'); t.click('儲存'); t.see('請輸入吃了什麼')
    t.p.fill('#food', '<i>雞腿便當'); t.p.fill('#protein', '很多'); t.click('儲存'); t.see('蛋白質請填'); assert t.p.input_value('#food') == '<i>雞腿便當'; t.p.fill('#protein', '35'); t.shot('logform'); t.click('儲存'); t.see('記好了'); t.see('共約 35 克蛋白質')
    y = t.p.evaluate("new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei'}).format(Date.now()-864e5)"); t.click('記一筆'); t.p.fill('#food', '豆漿'); t.p.fill('#day', y); t.p.fill('#time', '08:00'); t.click('儲存'); t.see('昨天')
    t.click('我的冰箱'); assert t.p.locator('#n-protein .num').inner_text() == '35 克'; t.click('讓我煮！'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); t.click('我煮了'); t.click('更新冰箱'); t.see('冰箱更新好了'); assert t.p.locator('#n-protein .num').inner_text() == '77 克'
    t.click('飲食紀錄'); t.see('用了雞胸肉、青江菜、鴻喜菇'); t.shot('diary'); t.p.reload(); t.see('這週吃完'); t.click('飲食紀錄'); assert t.p.locator('.tl li').count() == 3 and t.p.locator('.tl i').count() == 0
    t.p.locator('.tl .main', has_text='豆漿').click(); t.see('修改紀錄'); t.p.fill('#protein', '7'); t.click('儲存'); t.see('共約 7 克蛋白質'); t.click('刪除豆漿'); t.no('昨天'); t.click('復原'); t.see('昨天'); return t
@case
def F10_蛋白質目標(b):
    t = T(b); t.see('今天還沒有紀錄'); t.click('個人設定'); t.p.fill('#avoid', '花生'); t.p.fill('#goal', '很多'); t.click('儲存設定'); t.see('請填 1 到 400'); assert t.p.input_value('#avoid') == '花生'
    t.p.fill('#goal', '100'); t.shot('goal'); t.click('儲存設定'); t.see('還差 100 克')
    t.click('飲食紀錄'); t.click('記一筆'); t.p.fill('#food', '雞腿便當'); t.p.fill('#protein', '60'); t.click('儲存'); t.see('先記幾天'); t.click('我的冰箱'); t.see('還差 40 克'); assert t.p.locator('#n-protein .num').inner_text() == '60／100 克'; t.shot('goalhome')
    t.p.reload(); t.see('還差 40 克'); t.click('飲食紀錄'); t.click('再記一次雞腿便當'); t.see('記了雞腿便當'); t.click('我的冰箱'); t.see('達標了'); t.click('再記一次雞腿便當'); t.p.wait_for_timeout(100); assert t.p.locator('#n-protein .num').inner_text() == '180／100 克'; t.click('復原'); t.p.wait_for_timeout(100); assert t.p.locator('#n-protein .num').inner_text() == '120／100 克'
    t.click('個人設定'); assert t.p.input_value('#goal') == '100'; t.p.fill('#goal', ''); t.click('儲存設定'); t.see('設定目標'); assert t.p.locator('#n-protein .num').inner_text() == '120 克'; return t
@case
def F14_五項營養(b):
    t = T(b); num = lambda k: t.p.locator(f'#n-{k} .num').inner_text(); t.click('個人設定'); t.p.fill('#kcalGoal', '800'); t.p.fill('#goal', '120'); t.click('儲存設定'); t.see('請填 1200 到 6000'); assert t.p.input_value('#goal') == '120'
    t.p.fill('#kcalGoal', '2200'); t.shot('goals'); t.click('儲存設定'); t.see('還差 2200 大卡'); t.see('還差 120 克'); t.no('設定目標')
    t.click('讓我煮！'); t.click('20 分鐘'); t.see('約 310 大卡'); t.see('纖維 4 克'); t.shot('nutcard'); t.click('蒜香雞胸炒青江菜'); f = t.p.locator('.facts').inner_text(); assert all(x in f for x in ('310', '42', '12', '10', '4', '18')), f; t.shot('nutrecipe'); t.click('我煮了'); t.click('更新冰箱'); t.see('冰箱更新好了')
    assert num('kcal') == '310／2200 大卡' and num('protein') == '42／120 克'; assert '脂肪' in t.p.locator('.rest').inner_text(); t.click('記一筆'); t.click('請 AI 估算'); t.see('先輸入吃了什麼'); t.p.fill('#food', '雞腿便當'); t.click('請 AI 估算'); t.see('AI 用一般份量估的'); assert t.p.input_value('#fat') == '28' and t.p.input_value('#food') == '雞腿便當'; t.shot('est')
    t.p.fill('#fat', '很多'); t.click('儲存'); t.see('脂肪請填'); t.p.fill('#fat', '30'); t.click('儲存'); t.see('共約 1090 大卡、77 克蛋白質'); t.p.reload(); t.see('先吃這些' if t.p.get_by_text('先吃這些').count() else '這週吃完'); assert num('kcal') == '1090／2200 大卡'; assert '40 克' in t.p.locator('.rest').inner_text(); t.shot('nuthome')
    t.click('飲食紀錄'); t.see('最近七天的熱量'); t.shot('nutdiary'); t.click('脂肪', exact=True); t.see('最近七天的脂肪'); assert '40' in t.p.locator('.plot .now').inner_text(); t.click('記一筆'); t.p.fill('#food', '水'); t.click('儲存'); t.see('1 筆沒填齊')
    e = T(b, '&estimate=error'); e.click('記一筆'); e.p.fill('#food', '麵'); e.p.fill('#kcal', '500'); e.click('請 AI 估算'); e.see('沒有估算成功'); assert e.p.input_value('#kcal') == '500' and e.p.input_value('#food') == '麵'; assert not e.errs; return t
@case
def F11_收藏料理(b):
    t = T(b); t.click('讓我煮！'); t.click('收藏的料理'); t.see('還沒有收藏'); t.click('讓我煮！'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); t.click('收藏', exact=True); t.see('收藏好了'); t.shot('faved')
    t.p.reload(); t.see('先吃這些'); t.click('讓我煮！'); t.click('收藏的料理'); t.see('食材都有'); t.shot('favs'); t.click('蒜香雞胸炒青江菜'); assert t.p.locator('#fav').get_attribute('aria-pressed') == 'true' and t.p.locator('.steps li').count() == 4; t.see('全熟')
    t.click('我煮了'); assert t.p.locator('.used li').count() == 3; t.click('更新冰箱'); t.see('冰箱更新好了'); assert not any('雞胸肉' in x for x in t.names())
    t.click('讓我煮！'); t.click('收藏的料理'); t.see('冰箱沒有雞胸肉'); t.click('蒜香雞胸炒青江菜'); t.see('要先買'); t.shot('favlack'); t.click('我煮了'); t.see('只會記到飲食紀錄'); t.click('記到飲食紀錄'); t.see('記到飲食紀錄了'); assert t.p.locator('#n-protein .num').inner_text() == '84 克'
    t.click('個人設定'); t.p.fill('#avoid', '雞胸'); t.click('儲存設定'); t.click('讓我煮！'); t.click('收藏的料理'); t.click('蒜香雞胸炒青江菜'); t.see('這道菜有你不吃的：雞胸')
    t.click('收藏', exact=True); t.see('取消收藏了'); t.click('復原'); t.p.wait_for_timeout(100); assert t.p.locator('#fav').get_attribute('aria-pressed') == 'true'; t.click('收藏', exact=True); t.click('返回'); t.see('還沒有收藏')
    return t
@case
def F11_煮過再從紀錄收藏(b):
    t = T(b); t.click('讓我煮！'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); t.click('我煮了'); t.click('更新冰箱'); t.see('到紀錄收藏'); t.p.reload(); t.see('這週吃完')
    t.click('飲食紀錄'); b1 = t.p.get_by_role('button', name='收藏蒜香雞胸炒青江菜'); t.shot('logfav0'); assert b1.get_attribute('aria-pressed') == 'false'; b1.click(); t.see('收藏好了'); t.see('已收藏'); t.shot('logfav')
    t.click('看蒜香雞胸炒青江菜的做法'); assert t.p.locator('.steps li').count() == 4 and t.p.locator('#fav').get_attribute('aria-pressed') == 'true'; t.see('冰箱沒有'); t.click('返回'); t.see('今天')
    t.p.locator('.tl .main').first.click(); t.p.fill('#protein', '50'); t.click('儲存'); t.see('記好了'); t.see('已收藏')
    t.p.reload(); t.click('收藏的料理'); t.see('蒜香雞胸炒青江菜'); assert t.p.locator('.recipe').count() == 1
    t.click('飲食紀錄'); b1.click(); t.see('取消收藏了'); t.click('復原'); t.see('已收藏'); b1.click(); t.see('取消收藏了'); t.click('收藏的料理'); t.see('還沒有收藏')
    t.click('飲食紀錄'); t.click('記一筆'); t.p.fill('#food', '便當'); t.click('儲存'); assert t.p.locator('.logacts').count() == 1; return t
@case
def F12_再記一次(b):
    t = T(b); t.click('飲食紀錄'); t.no('再記一次')
    for n, g in [('<b>乳清', '24'), ('雞腿便當', '35')]: t.click('記一筆'); t.p.fill('#food', n); t.p.fill('#protein', g); t.click('儲存'); t.see('記好了')
    t.click('再記一次<b>乳清'); t.see('記了<b>乳清'); t.see('共約 83 克蛋白質'); assert t.p.locator('.again .chip').first.inner_text().startswith('<b>乳清'); t.shot('again'); t.click('復原'); t.see('共約 59 克蛋白質'); assert t.p.locator('.tl li').count() == 2; return t
@case
def F13_分頁切換(b):
    t = T(b); tabs = t.p.locator('.tabs button'); assert tabs.count() == 5; cur = lambda: t.p.locator('.tabs [aria-current=page]').get_attribute('aria-label')
    for name, text in [('讓我煮！', '要煮哪一餐？'), ('飲食紀錄', '還沒有紀錄'), ('收藏的料理', '還沒有收藏'), ('我的冰箱', '先吃這些')]: t.click(name); t.see(text); assert cur() == name
    t.click('讓我煮！'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); expect(tabs).to_have_count(0); t.click('返回'); assert cur() == '讓我煮！'
    a = t.p.locator('.tabs').bounding_box(); assert a['y'] + a['height'] <= 845, a; return t
@case
def F1_一次選多張(b):
    bad = tempfile.NamedTemporaryFile(suffix='.png', delete=False); bad.write(b'x'); bad.close()
    t = T(b, '&delay=300', which='從空冰箱開始'); n = lambda: t.p.evaluate("import('./js/data-mock.js').then(m=>m.db.lastPhotos)"); used = lambda: t.p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('usage')).map(([,v])=>JSON.parse(v).photo)[0]")
    t.click('拍照加入食材'); t.see('最多 5 張'); t.upload(files=[PHOTO] * 3); t.see('正在看 3 張照片'); t.see('最多等 30 秒'); t.see('看到 5 樣食材'); assert n() == 3 and used() == 1; t.shot('confirm3')
    t.click('再加照片'); t.upload(files=[PHOTO] * 7); t.see('只看了前 5 張'); t.see('看到 10 樣食材'); assert n() == 5 and used() == 2
    t.click('再加照片'); t.upload(files=[PHOTO, bad.name]); t.see('有 1 張打不開'); assert n() == 1
    t.click('再加照片'); t.upload(files=[bad.name] * 2); t.see('這些照片打不開'); t.click('不拍照，手動新增'); t.see('看到 15 樣食材'); t.no('打不開'); assert t.p.locator('#cam').count() == 0; return t
@case
def F1_電腦版拖照片進來(b):
    t = T(b, w=1280, h=900, which='從空冰箱開始'); t.see('把買菜的照片拖進來'); t.see('不要拍到人或發票'); t.shot('emptywide')
    import base64; data = base64.b64encode(open(PHOTO, 'rb').read()).decode()
    drop = lambda: t.p.evaluate('''async d=>{const b=await (await fetch('data:image/png;base64,'+d)).blob();const x=new DataTransfer();x.items.add(new File([b],'a.png',{type:'image/png'}));for(const n of ['dragover','drop'])document.body.dispatchEvent(new DragEvent(n,{dataTransfer:x,bubbles:true,cancelable:true}))}''', data)
    drop(); t.see('看到 5 樣食材'); t.click('加入冰箱'); t.see('加入了 5 樣食材'); t.shot('homewide'); drop(); t.p.wait_for_timeout(200); t.see('先吃這些'); return t
@case
def F4_四季豆一定先煮熟(b):
    t = T(b); t.click('加入食材'); t.click('不拍照，手動新增'); t.p.fill('#name', '四季豆'); t.p.select_option('#cat', 'vegetable'); t.click('儲存'); t.click('加入冰箱'); t.see('加入了'); t.click('讓我煮！')
    t.click('15 分鐘'); t.p.wait_for_timeout(200); t.click('20 分鐘'); t.see('蒜香雞胸'); t.no('四季豆炒雞胸'); t.think(30); t.click('四季豆炒雞胸'); s = t.p.locator('.steps').inner_text(); assert '滾水，10 分鐘' in s and s.index('滾煮 10 分鐘') < s.index('加入四季豆拌炒'), s; t.see('四季豆：要先滾煮至少 10 分鐘'); t.shot('bean'); t.click('返回')
    t.think(10); t.see('四季豆要先煮透才安全'); return t
@case
def F4_早午晚餐和時間(b):
    t = T(b); t.click('讓我煮！'); plan = lambda: t.p.evaluate("import('./js/data-mock.js').then(m=>m.db.lastPlan)"); on = lambda: t.p.locator('.planner .seg [aria-pressed=true]').inner_text()
    assert on() in ('早餐', '午餐', '晚餐') and t.p.locator('#minsText').inner_text() == '20 分鐘'; t.click('早餐'); assert on() == '早餐'; assert t.p.locator('.recipe').count() == 0
    t.click('多 5 分鐘'); t.see('25 分鐘'); t.shot('plan'); t.click('幫我想 3 道'); t.see('早餐，25 分鐘以內'); assert plan() == {'meal': '早餐', 'minutes': 25}; assert t.p.get_by_role('button', name='幫我想 3 道').count() == 0; t.shot('planned')
    t.click('午餐'); assert t.p.get_by_role('button', name='換一批').count() == 0; t.see('早餐，25 分鐘以內'); t.click('幫我想 3 道'); t.see('午餐，25 分鐘以內'); t.click('換一批'); t.p.wait_for_timeout(200); assert plan()['meal'] == '午餐'
    t.think(90); t.see('午餐，90 分鐘以內'); assert t.p.get_by_role('button', name='多 5 分鐘').is_disabled(); t.p.locator('#mins').focus(); t.p.keyboard.press('ArrowLeft'); t.see('85 分鐘'); assert t.p.evaluate('document.activeElement.id') == 'mins'
    t.p.reload(); t.see('先吃這些'); t.click('讓我煮！'); assert t.p.locator('#minsText').inner_text() == '85 分鐘'; return t
@case
def F8_影片和食譜連結(b):
    t = T(b); t.click('讓我煮！'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); a = t.p.locator('.links a'); assert a.count() == 3
    for i, host in enumerate(['www.youtube.com', 'icook.tw', 'www.google.com']): h = a.nth(i).get_attribute('href'); assert h.startswith(f'https://{host}/') and a.nth(i).get_attribute('rel') == 'noopener noreferrer', h
    a.first.scroll_into_view_if_needed(); t.shot('links'); return t
@case
def 上一頁不會壞掉(b):
    t = T(b); t.click('讓我煮！'); t.click('20 分鐘'); t.click('蒜香雞胸炒青江菜'); t.p.go_back(); t.see('番茄雞胸滑蛋'); t.p.go_back(); t.see('先吃這些'); return t
@case
def 輸入的文字不會變成程式碼(b):
    t = T(b); t.click('番茄'); t.p.fill('#name', '<img src=x onerror=alert(1)>'); t.click('儲存'); t.see('<img src=x'); assert t.p.locator('#app img').count() == 0; return t
@case
def 版面_手機到電腦都不會超出(b):
    for w, h in [(320, 640), (390, 844), (768, 1024), (905, 700), (1280, 900)]:
        t = T(b, w=w, h=h)
        chk = lambda n: (t.p.evaluate('document.documentElement.scrollWidth') <= w) or (_ for _ in ()).throw(AssertionError(f'{n} 在 {w}px 超出'))
        chk('首頁'); t.shot(f'home{w}'); t.click('飲食紀錄'); chk('紀錄'); t.shot(f'diary{w}'); t.click('我的冰箱'); t.click('個人設定'); chk('設定'); t.click('返回'); t.click('飲食紀錄'); t.click('記一筆'); chk('記一筆'); t.shot(f'form{w}'); t.click('返回'); t.click('我的冰箱'); t.see('先吃這些')
        if w >= 900: t.click('20 分鐘'); t.see('蒜香雞胸'); t.shot('desktop'); chk('料理'); t.click('蒜香雞胸'); chk('步驟'); t.click('收藏', exact=True); t.shot('desktop-recipe'); t.click('我的冰箱'); t.click('收藏的料理'); chk('收藏'); t.shot('desktop-favs'); t.click('蒜香雞胸'); t.click('返回'); t.see('食材都有'); t.click('我的冰箱'); t.see('先吃這些')
        else:
            t.click('讓我煮！'); t.click('20 分鐘'); t.see('蒜香雞胸'); chk('料理'); t.click('蒜香雞胸'); chk('步驟'); t.click('我煮了'); chk('煮好'); t.shot(f'cooked{w}')
        assert not t.errs
    return t

with sync_playwright() as p:
    exe = os.environ.get('CHROME'); b = p.chromium.launch(**({'executable_path': exe} if exe else {}))
    only = sys.argv[1:]
    for c in cases:
        if only and not any(o in c.__name__ for o in only): continue
        try: t = c(b); assert not t.errs, t.errs; results.append(1); print('通過', c.__name__)
        except Exception as e: results.append(0); print('失敗', c.__name__, '|', str(e)[:500])
        for x in b.contexts: x.close()
    b.close()
print(f'{sum(results)}/{len(results)} 通過'); sys.exit(0 if all(results) else 1)

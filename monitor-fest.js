/* monitor-fest.js v1.3 — 廣告監控｜節日檔期提醒(只提醒,不動任何廣告或預算)
   老闆 12/28:旺味中秋烤肉必爆、過年禮盒好賣、琉宇也是 → 每個品牌有自己的檔期,快到了要先講。
   - 日期:農曆節日用對照表(2026～2030),其餘照國曆算。
   - 節慶所有品牌共用(SHOP／TALK),新品牌自動套用;BRANDS 只放某家多出來的季節和提醒。
   - 提前幾天暖身／主打／收尾是「經驗判斷」,卡片上會標明,不是數據算的。 */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var LS = 'bs_mon_fest_';   // + 品牌代號 → JSON 陣列(檔期代號)
  // 農曆節日的國曆日期:[春節初一, 端午, 七夕, 中元, 中秋]
  var LUNAR = {
    2026: ['02-17', '06-19', '08-19', '08-27', '09-25'],
    2027: ['02-06', '06-09', '08-08', '08-16', '09-15'],
    2028: ['01-26', '05-28', '08-26', '09-03', '10-03'],
    2029: ['02-13', '06-16', '08-16', '08-24', '09-22'],
    2030: ['02-03', '06-05', '08-05', '08-13', '09-12']
  };
  // lead=提前幾天開始暖身、peak=提前幾天進主打、cut=最後幾天(出貨來不及,該收尾);tail=過後幾天還算檔期內(季節型)
  var FEST = {
    cny:    { zh: '過年(禮盒／年貨)', day: '除夕', lead: 45, peak: 25, cut: 5, gift: 1 },
    val:    { zh: '西洋情人節', day: '2/14', lead: 18, peak: 8, cut: 2, gift: 1 },
    mom:    { zh: '母親節', day: '母親節', lead: 28, peak: 14, cut: 3, gift: 1 },
    dragon: { zh: '端午(禮盒)', day: '端午', lead: 30, peak: 14, cut: 4, gift: 1 },
    qixi:   { zh: '七夕', day: '七夕', lead: 18, peak: 8, cut: 2, gift: 1 },
    dad:    { zh: '父親節', day: '8/8', lead: 21, peak: 10, cut: 3, gift: 1 },
    ghost:  { zh: '中元普渡', day: '中元', lead: 25, peak: 12, cut: 3 },
    moon:   { zh: '中秋(烤肉／禮盒)', day: '中秋', lead: 40, peak: 21, cut: 4, gift: 1 },
    d11:    { zh: '雙 11', day: '11/11', lead: 20, peak: 7, cut: 0 },
    xmas:   { zh: '聖誕／交換禮物', day: '12/25', lead: 25, peak: 12, cut: 3, gift: 1 },
    ny:     { zh: '新年新希望(開課、報名)', day: '1/1', lead: 20, peak: 7, cut: 0, tail: 21 },
    summer: { zh: '暑假', day: '7/1', lead: 21, peak: 7, cut: 0, tail: 45 },
    school: { zh: '開學', day: '9/1', lead: 21, peak: 7, cut: 0, tail: 14 },
    water:  { zh: '夏季(水鞋、戲水)', day: '5/1', lead: 30, peak: 10, cut: 0, tail: 110 },
    mosq:   { zh: '蚊子季(捕蚊)', day: '4/15', lead: 25, peak: 10, cut: 0, tail: 150 }
  };
  var ORDER = ['cny', 'val', 'mosq', 'water', 'mom', 'dragon', 'summer', 'qixi', 'dad', 'ghost', 'school', 'moon', 'd11', 'xmas', 'ny'];
  // v1.1 老闆 12/28:節慶要共用,不要每個品牌、每個商品都再講一次。
  //   → 網購品牌一律吃同一份 SHOP、訊息／課程品牌一律吃 TALK;新進品牌自動套用,不用設定。
  //   BRANDS 只放「這家多出來的季節」(add)和一句提醒(note),沒列到的品牌照樣有完整節慶。
  var SHOP = ['cny', 'val', 'mom', 'dragon', 'qixi', 'dad', 'ghost', 'moon', 'd11', 'xmas'];
  var TALK = ['ny', 'cny', 'mom', 'summer', 'school'];
  var BRANDS = [
    { id: 'ww', re: /旺味/, add: [], note: { moon: '你說過:中秋烤肉這檔必爆,是全年最大檔。', cny: '過年禮盒也好賣。' } },
    { id: 'ly', re: /琉宇/, add: [], note: { cny: '你說過:過年禮盒(海苔、醬)好賣。這家私下下單多,廣告上的單數會比實際少。' } },
    { id: 'cf', re: /巧福/, add: ['mosq'], note: { mosq: '捕蚊類 2026 年是 4 月底開跑的。', cny: '桑拿主要看天氣(上面天氣那張卡),過年是加分不是主因。' } },
    { id: 'moz', re: /MOZ|駝鹿/i, add: ['water'], note: { water: '水鞋是季節商品,夏天過了單數掉是正常的。', cny: '過年連假出國的人多,包、鞋可以搭出國主題。' } }
  ];
  var WK = ['日', '一', '二', '三', '四', '五', '六'];

  function D(s) { return new Date(s + 'T00:00:00Z'); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function add(s, n) { return iso(new Date(D(s).getTime() + n * 86400000)); }
  function gap(a, b) { return Math.round((D(b) - D(a)) / 86400000); }
  function md(s) { var d = D(s); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '(' + WK[d.getUTCDay()] + ')'; }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } }
  function lsSet(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (_) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // 某一年某個檔期的日子(沒有對照表的年份回 '')
  function dateOf(id, y) {
    var L = LUNAR[y];
    if (id === 'cny') return L ? add(y + '-' + L[0], -1) : '';            // 除夕
    if (id === 'dragon') return L ? y + '-' + L[1] : '';
    if (id === 'qixi') return L ? y + '-' + L[2] : '';
    if (id === 'ghost') return L ? y + '-' + L[3] : '';
    if (id === 'moon') return L ? y + '-' + L[4] : '';
    if (id === 'mom') { var d = D(y + '-05-01'); return add(y + '-05-01', (7 - d.getUTCDay()) % 7 + 7); }   // 5 月第二個週日
    return y + '-' + ({ val: '02-14', dad: '08-08', d11: '11-11', xmas: '12-25', ny: '01-01', summer: '07-01', school: '09-01', water: '05-01', mosq: '04-15' }[id] || '');
  }
  // 離今天最相關的那一次:還在尾巴內的這一次,不然就下一次
  function nextOf(id, today) {
    var f = FEST[id], y = +today.slice(0, 4), tail = f.tail || 7, best = null;
    [y - 1, y, y + 1].forEach(function (yy) { var dt = dateOf(id, yy); if (!dt || dt.length < 10) return; var left = gap(today, dt); if (left < -tail) return; if (!best || left < best.left) best = { date: dt, left: left }; });
    return best;
  }
  function defaults(brand, name, goal) {
    var base = (goal || 'purchase') === 'purchase' ? SHOP : TALK, x = null;
    for (var i = 0; i < BRANDS.length; i++) if (BRANDS[i].id === brand || (name && BRANDS[i].re.test(name))) { x = BRANDS[i]; break; }
    return { id: brand, on: base.concat((x && x.add) || []), note: (x && x.note) || {} };
  }
  function chosen(brand, def) {
    var raw = lsGet(LS + brand); if (!raw) return { ids: def.on.slice(), manual: false };
    try { var a = JSON.parse(raw); if (Array.isArray(a)) return { ids: a.filter(function (x) { return FEST[x]; }), manual: true }; } catch (_) {}
    return { ids: def.on.slice(), manual: false };
  }

  // 一個檔期現在在哪個階段、該做什麼
  function stage(id, today, sales) {
    var f = FEST[id], n = nextOf(id, today); if (!n) return null;
    var left = n.left, o = { id: id, zh: f.zh, day: f.day, date: n.date, left: left, phase: '', word: '', todo: '' };
    var what = sales ? '單' : '詢問';
    if (left > f.lead + 14) { o.phase = 'far'; return o; }
    if (left > f.lead) { o.phase = 'prep'; o.word = '快到了'; o.todo = '先把素材、文案、' + (f.gift ? '禮盒組合和出貨截止日' : '優惠') + '備好,' + md(add(n.date, -f.lead)) + ' 左右開始投。'; }
    else if (left > f.peak) { o.phase = 'warm'; o.word = '暖身期'; o.todo = '現在就該讓檔期素材上線、小預算先跑,讓它在主打期前跑順。' + md(add(n.date, -f.peak)) + ' 進主打期。'; }
    else if (left > f.cut) { o.phase = 'peak'; o.word = '主打期'; o.todo = '這段是全檔最好賣的時候。跑得好的可以加預算(一次 20%);這幾天不要因為單日成本高一點就關。' + (f.cut ? md(add(n.date, -f.cut)) + ' 起要開始收。' : ''); }
    else if (left >= 0) { o.phase = 'end'; o.word = f.cut ? '收尾' : '當天／最後衝刺'; o.todo = f.gift ? '快來不及出貨了:確認最後出貨日,過了就把檔期素材收掉、預算降回平常,不然錢花了貨到不了。' : '最後幾天,照平常看;檔期一過預算記得降回來。'; }
    else if (f.tail && f.tail > 7) { o.phase = 'in'; o.word = '檔期中'; o.todo = '這段本來就是旺季,' + what + '變多有一部分是季節幫的;' + md(add(n.date, f.tail)) + ' 左右會退。'; }
    else { o.phase = 'after'; o.word = '剛過'; o.todo = '檔期剛過,這幾天' + what + '變少是正常的,不用急著改素材;檔期預算記得降回平常。'; }
    return o;
  }
  // 整理一個品牌:shown=要顯示的、next=之後最近的一個
  function plan(brand, name, goal, today, ids) {
    var def = defaults(brand, name, goal), sales = (goal || 'purchase') === 'purchase';
    var pick = ids || chosen(brand, def).ids, all = [];
    pick.forEach(function (id) { var s = stage(id, today, sales); if (s) { s.note = (def.note || {})[id] || ''; all.push(s); } });
    all.sort(function (a, b) { return a.left - b.left; });
    return { shown: all.filter(function (s) { return s.phase !== 'far'; }), next: all.filter(function (s) { return s.phase === 'far'; })[0] || null, ids: pick };
  }
  function dayTxt(s) { return (/^\d/.test(s.day) ? '' : s.day + ' ') + md(s.date); }   // 固定日期的不重複寫兩次
  function leftTxt(s) { return s.left > 0 ? '還有 ' + s.left + ' 天' : s.left === 0 ? '就是今天' : '過了 ' + (-s.left) + ' 天'; }
  // 給 LINE 日報用的純文字(最多 2 行)
  function lines(brand, name, goal, today, ids) {
    var p = plan(brand, name, goal, today, ids);
    return p.shown.filter(function (s) { return s.phase !== 'in'; }).slice(0, 2).map(function (s) { return '檔期:' + s.zh + ' ' + dayTxt(s) + ',' + leftTxt(s) + '｜' + s.word; });
  }

  var CSS = '.fs-card{margin:0 0 14px;padding:14px 16px;border-radius:14px;border:1px solid rgba(250,196,109,.55);background:rgba(250,196,109,.07);font-size:12.5px;line-height:1.8;color:var(--t1,#fff)}'
    + '.fs-h{font-size:13.5px;font-weight:800;margin-bottom:4px}.fs-p{margin-bottom:8px;padding-bottom:8px;border-bottom:1px dashed rgba(255,255,255,.18);overflow-wrap:anywhere}.fs-card b{color:#FAD08A}'
    + '.fs-tag{display:inline-block;padding:1px 8px;margin-right:6px;border-radius:999px;border:1px solid #FAD08A;font-size:11.5px;font-weight:700;white-space:nowrap}'
    + '.fs-s{font-size:11.5px;color:var(--t3,#8a8aa0);margin-top:6px;overflow-wrap:anywhere}'
    + '.fs-set{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:var(--t3,#8a8aa0)}'
    + '.fs-set button{padding:6px 10px;min-height:32px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.05);color:var(--t1,#fff);cursor:pointer;font-size:11.5px}'
    + '.fs-set button.on{border-color:#FAD08A;background:rgba(250,196,109,.2)}';
  function css() { if (document.getElementById('fs-css')) return; var s = document.createElement('style'); s.id = 'fs-css'; s.textContent = CSS; document.head.appendChild(s); }

  function build(brand, name, goal, today) {
    var def = defaults(brand, name, goal), ch = chosen(brand, def), p = plan(brand, name, goal, today, ch.ids), h = '';
    h += '<div class="fs-h">檔期提醒</div>';
    if (!p.shown.length) h += '<div class="fs-p">接下來一個多月沒有這個品牌的檔期。' + (p.next ? '下一個是 <b>' + esc(p.next.zh) + '</b>,' + esc(dayTxt(p.next)) + ',還有 ' + p.next.left + ' 天。' : (ch.ids.length ? '' : '下面還沒勾任何檔期。')) + '</div>';
    p.shown.forEach(function (s) {
      h += '<div class="fs-p"><span class="fs-tag">' + esc(s.word) + '</span><b>' + esc(s.zh) + '</b>｜' + esc(dayTxt(s)) + ',' + leftTxt(s) + '<br>' + esc(s.todo) + (s.note ? '<br>' + esc(s.note) : '') + '</div>';
    });
    if (p.shown.length && p.next) h += '<div class="fs-s">再下一個:' + esc(p.next.zh) + ' ' + md(p.next.date) + '(還有 ' + p.next.left + ' 天)。</div>';
    h += '<div class="fs-set"><span>這個品牌的檔期(點一下加或拿掉):</span>';
    ORDER.forEach(function (id) { var on = ch.ids.indexOf(id) >= 0; h += '<button type="button" data-fs="' + id + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '') + esc(FEST[id].zh.replace(/\(.*\)/, '')) + '</button>'; });
    if (ch.manual) h += '<button type="button" data-fs="_reset">回到預設</button>';
    h += '</div>';
    h += '<div class="fs-s">' + (ch.manual ? '這是你自己調過的(只存在這台瀏覽器)。' : '節慶是所有品牌共用的同一份,新品牌進來自動套用,不用另外設定;這家不做的檔期點掉就好。') + '提前幾天暖身、主打、收尾是經驗判斷,不是數據算的。這裡只提醒,不會動任何廣告或預算。</div>';
    return h;
  }

  // 天氣卡是後來才長出來的:它一出現,就把檔期卡排到它下面(順序固定:天氣在上、檔期在下)
  function order() { var el = document.getElementById('mon-fest'), wx = document.getElementById('mon-wx'); if (el && wx && wx.parentNode && wx.nextSibling !== el) wx.parentNode.insertBefore(el, wx.nextSibling); }
  var watched = null;
  function watch(p) { if (!p || watched === p || typeof MutationObserver === 'undefined') return; watched = p; try { new MutationObserver(function () { order(); }).observe(p, { childList: true }); } catch (_) {} }
  function draw() { try { draw0(); } catch (_) {} }
  function draw0() {
    var d = M.state && M.state.data, brand = M.state && M.state.brand; if (!brand || !d) return;
    var info = (M.brandInfo && M.brandInfo(brand)) || {}, goal = (M.goal && M.goal()) || d.goal || info.goal || 'purchase';
    var today = iso(new Date(Date.now() + 8 * 3600000));   // 台灣日期
    css();
    var el = document.getElementById('mon-fest');
    if (!el) {
      el = document.createElement('div'); el.id = 'mon-fest'; el.className = 'fs-card';
      var wx = document.getElementById('mon-wx'), ov = document.getElementById('mon-overview'), host = ov && ov.closest ? ov.closest('section') : null;
      if (wx && wx.parentNode) wx.parentNode.insertBefore(el, wx.nextSibling);
      else if (host && host.parentNode) host.parentNode.insertBefore(el, host);
      else return;
      el.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-fs]') : null; if (!b) return;
        var br = M.state.brand, id = b.getAttribute('data-fs');
        if (id === '_reset') lsSet(LS + br, '');
        else { var inf = (M.brandInfo && M.brandInfo(br)) || {}, cur = chosen(br, defaults(br, inf.name, (M.goal && M.goal()) || inf.goal)).ids, i = cur.indexOf(id); if (i >= 0) cur.splice(i, 1); else cur.push(id); lsSet(LS + br, JSON.stringify(cur)); }
        draw();
      });
    }
    el.innerHTML = build(brand, info.name || d.name || '', goal, today);
    order(); watch(el.parentNode);
  }
  M.on('data', function () { setTimeout(draw, 0); });
  M.on('brand', function () { var el = document.getElementById('mon-fest'); if (el) el.remove(); });
  if (M.state && M.state.data) setTimeout(draw, 0);

  window.MON_FEST = { version: 'monitor-fest v1.3', draw: draw, lines: lines, _t: { dateOf: dateOf, nextOf: nextOf, stage: stage, plan: plan, build: build, defaults: defaults } };
})();

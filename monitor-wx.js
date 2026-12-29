/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-wx.js · v1.1(2026-12-28)天氣:變天提醒 ＋ 這週成績跟天氣有沒有關係
   v1.0(12/18)巧福桑拿機天冷好賣 → 變天前幾天提醒慢慢墊預算。
   v1.1 老闆 12/28:① 只看最高溫、又把高雄平均進去,「12/29 變熱」報得太早(早上其實還很冷)
        → 高溫、低溫一起看;北中南東四區照這個品牌廣告花在哪裡加權(讀不到花費地區就用人口比例)
        ② 她加碼和天冷同時發生,頁面只說「比前一週好」→ 多一行「這 7 天比前一週冷/熱幾度」,有標冷天/熱天好賣的品牌才寫
        ③ 服飾也需要(天氣熱賣不動冬衣)→ 邏輯對所有購買型品牌都一樣,標一下冷天好賣/熱天好賣就會用
   做的事(只提醒,不動任何廣告、預算;不問 Meta;天氣一次開頁抓一次):
   ・天氣來源 open-meteo(公開、免帳號):台北/台中/高雄/花蓮 每天最高溫、最低溫,過去 35 天＋未來 7 天
   ・變天＝某天的均溫(高低平均)比前 3 天差 4° 以上,而且高溫、低溫都往同一邊動 2° 以上
   ・這個品牌怕冷還是怕熱:老闆手動標(存在這台電腦);沒標就用近 28 天「每天均溫 vs 成交數」自動猜
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var DROP = 4;            // 均溫(高低平均)跟前 3 天平均差幾度算變天
  var SAME = 2;            // 高溫、低溫都要往同一邊動幾度以上才算
  var PAST = 2;            // 這 7 天比前一週均溫差幾度以上才寫「跟天氣有關」
  var LOOK = 6;            // 往後看幾天
  var R_MIN = 0.3;         // 相關係數門檻
  var LS = 'bs_mon_wx_';   // + 品牌代號 → 'cold' | 'hot' | 'none'
  var CSS = '.wx-card{margin:0 0 14px;padding:14px 16px;border-radius:14px;border:1px solid rgba(109,190,250,.55);background:rgba(109,190,250,.08);font-size:12.5px;line-height:1.8;color:var(--t1,#fff)}'
    + '.wx-h{font-size:13.5px;font-weight:800;margin-bottom:4px}.wx-p{margin-bottom:8px;padding-bottom:8px;border-bottom:1px dashed rgba(255,255,255,.18);overflow-wrap:anywhere}.wx-card b{color:#9BD3FA}.wx-s{font-size:11.5px;color:var(--t3,#8a8aa0);margin-top:6px}'
    + '.wx-set{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:var(--t3,#8a8aa0)}'
    + '.wx-set button{padding:6px 10px;min-height:32px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.05);color:var(--t1,#fff);cursor:pointer;font-size:11.5px}'
    + '.wx-set button.on{border-color:#9BD3FA;background:rgba(109,190,250,.2)}';
  function css() { if (document.getElementById('wx-css')) return; var s = document.createElement('style'); s.id = 'wx-css'; s.textContent = CSS; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function md(d) { var p = String(d || '').split('-'); return p.length === 3 ? (+p[1]) + '/' + (+p[2]) : ''; }
  function wk(d) { return '日一二三四五六'.charAt(new Date(d + 'T00:00:00+08:00').getDay()); }
  function twToday() { return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); }
  function dayDiff(a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000); }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } }
  function lsSet(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (_) {} }

  // ── ① 天氣(四區每天高低溫)──
  var ZONES = ['北部', '中部', '南部', '東部和離島'];
  var W_POP = { '北部': 0.45, '中部': 0.25, '南部': 0.27, '東部和離島': 0.03 };      // 讀不到花費地區時:大約照人口
  var ZONE = { '北部': ['Taipei', 'New Taipei', 'Keelung', 'Taoyuan', 'Hsinchu', 'Yilan'], '中部': ['Miaoli', 'Taichung', 'Changhua', 'Nantou', 'Yunlin'], '南部': ['Chiayi', 'Tainan', 'Kaohsiung', 'Pingtung'], '東部和離島': ['Hualien', 'Taitung', 'Penghu', 'Kinmen', 'Lienchiang'] };
  var raw = null, wxAsked = false, wtBy = {}, wtAsked = {};
  function loadWx(cb) {
    if (raw) { cb(); return; }
    if (wxAsked) return; wxAsked = true;
    var u = 'https://api.open-meteo.com/v1/forecast?latitude=25.04,24.15,22.63,23.99&longitude=121.56,120.67,120.31,121.60&daily=temperature_2m_max,temperature_2m_min&past_days=35&forecast_days=7&timezone=Asia%2FTaipei';
    fetch(u).then(function (r) { return r.json(); }).then(function (a) {
      if (!Array.isArray(a)) a = [a];
      var out = {};
      a.forEach(function (x, zi) {
        var d = x && x.daily, z = ZONES[zi]; if (!d || !d.time || !z) return;
        var m = {};
        d.time.forEach(function (t, i) { var hi = d.temperature_2m_max[i], lo = d.temperature_2m_min ? d.temperature_2m_min[i] : null; if (hi == null || lo == null) return; m[t] = { hi: hi, lo: lo }; });
        if (Object.keys(m).length) out[z] = m;
      });
      if (Object.keys(out).length) { raw = out; cb(); }
    }).catch(function () {});
  }
  //  這個品牌的廣告錢花在哪幾區(跟第 4 關同一包 diagnose;讀不到就用人口比例)
  function weightsFrom(regions) {
    var by = {}, tot = 0, hit = 0;
    (regions || []).forEach(function (x) {
      var s = +((x.cur || x).spend) || 0, n = String(x.name || x.key || '').replace(/ (City|County)$/, ''); if (!(s > 0)) return; tot += s;
      for (var i = 0; i < ZONES.length; i++) if (ZONE[ZONES[i]].indexOf(n) >= 0) { by[ZONES[i]] = (by[ZONES[i]] || 0) + s; hit += s; break; }
    });
    if (!(tot > 0) || hit / tot < 0.5) return null;
    var w = {}; ZONES.forEach(function (z) { w[z] = (by[z] || 0) / hit; }); return w;
  }
  function loadWt(brand, cb) {
    if (wtAsked[brand] || !M.diag) return; wtAsked[brand] = true;
    try { M.diag().then(function (j) { var w = j && j.ok ? weightsFrom(j.region) : null; if (w && M.state.brand === brand) { wtBy[brand] = w; cb(); } }).catch(function () {}); } catch (_) {}
  }
  //  四區照比例合成一條:{ 日期: { hi, lo, mid } }
  function series(rawz, w) {
    var out = {}, dates = {};
    ZONES.forEach(function (z) { Object.keys((rawz || {})[z] || {}).forEach(function (t) { dates[t] = 1; }); });
    Object.keys(dates).forEach(function (t) {
      var hi = 0, lo = 0, ws = 0;
      ZONES.forEach(function (z) { var v = rawz[z] && rawz[z][t], k = (w && w[z]) || 0; if (!v || !(k > 0)) return; hi += v.hi * k; lo += v.lo * k; ws += k; });
      if (ws > 0) out[t] = { hi: hi / ws, lo: lo / ws, mid: (hi + lo) / ws / 2 };
    });
    return out;
  }
  function wtText(w, fromSpend) {
    var top = ZONES.filter(function (z) { return w[z] >= 0.05; }).sort(function (a, b) { return w[b] - w[a]; }).map(function (z) { return z.replace('和離島', '') + ' ' + Math.round(w[z] * 100) + '%'; });
    return (fromSpend ? '照這個品牌廣告花費的地區加權' : '還沒讀到花費地區,先照人口比例') + '(' + top.join('、') + ')';
  }

  // ── ② 找變天:未來 LOOK 天內第一個「均溫比前 3 天差 DROP 度以上,而且高溫、低溫都往同一邊動 SAME 度以上」的日子 ──
  function avg3(S, dates, i, k) { return (S[dates[i - 1]][k] + S[dates[i - 2]][k] + S[dates[i - 3]][k]) / 3; }
  function findShift(S, today) {
    var dates = Object.keys(S).sort();
    for (var i = 0; i < dates.length; i++) {
      var d = dates[i], ahead = dayDiff(today, d);
      if (ahead < 1 || ahead > LOOK || i < 3) continue;
      var bm = avg3(S, dates, i, 'mid'), bh = avg3(S, dates, i, 'hi'), bl = avg3(S, dates, i, 'lo');
      var diff = S[d].mid - bm, dh = S[d].hi - bh, dl = S[d].lo - bl;
      if (Math.abs(diff) >= DROP && dh * diff > 0 && dl * diff > 0 && Math.abs(dh) >= SAME && Math.abs(dl) >= SAME) {
        var len = 1;      // 這波持續幾天(之後幾天均溫還在同一邊、離原本 3 度以上)
        for (var k = i + 1; k < dates.length; k++) { if ((S[dates[k]].mid - bm) * diff > 0 && Math.abs(S[dates[k]].mid - bm) >= 3) len++; else break; }
        return { date: d, ahead: ahead, diff: diff, kind: diff < 0 ? 'cold' : 'hot', len: len, hi0: bh, hi1: S[d].hi, lo0: bl, lo1: S[d].lo };
      }
    }
    return null;
  }
  //  回頭看:跑完的 7 天(到昨天)比再前 7 天,均溫差幾度(跟最上面那張卡同一組日期)
  function pastWeek(S, today) {
    var a = [], b = [], i, t;
    for (i = 1; i <= 14; i++) { t = new Date(new Date(today + 'T00:00:00Z') - i * 86400000).toISOString().slice(0, 10); if (!S[t]) return null; (i <= 7 ? a : b).push(S[t]); }
    var m = function (xs, k) { return xs.reduce(function (s, x) { return s + x[k]; }, 0) / xs.length; };
    return { diff: m(a, 'mid') - m(b, 'mid'), hi: m(a, 'hi'), lo: m(a, 'lo'), hi0: m(b, 'hi'), lo0: m(b, 'lo') };
  }

  // ── ③ 這個品牌怕冷還是怕熱(近 28 天 每天均溫 vs 成交數)──
  function corr(xs, ys) {
    var n = xs.length; if (n < 14) return null;
    var mx = 0, my = 0, i; for (i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; } mx /= n; my /= n;
    var sxy = 0, sxx = 0, syy = 0;
    for (i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); syy += (ys[i] - my) * (ys[i] - my); }
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
  }
  function autoType(days, S, today) {
    var xs = [], ys = [];
    (days || []).forEach(function (x) { if (x.date !== today && S[x.date]) { xs.push(S[x.date].mid); ys.push(x.purchases || 0); } });
    var r = corr(xs, ys);
    if (r == null) return { type: '', r: null, n: xs.length };
    return { type: r <= -R_MIN ? 'cold' : r >= R_MIN ? 'hot' : '', r: r, n: xs.length };
  }

  // ── ④ 畫 ──
  function plan(ahead) {
    var steps = Math.max(0, Math.min(ahead, 5));      // 今天加一次、之後每天一次,變天當天不動 → 最多 ahead 次,每次 20%
    return { steps: steps, times: Math.round(Math.pow(1.2, steps) * 100) / 100 };
  }
  function r0(v) { return Math.round(v); }
  //  回頭看那一行(有標或猜得出冷天/熱天好賣才寫;差不到 PAST 度不寫)
  function pastLine(S, today, type) {
    var p = pastWeek(S, today); if (!p || !type || Math.abs(p.diff) < PAST) return '';
    var colder = p.diff < 0, good = (type === 'cold') === colder;
    return '<div class="wx-p">' + (colder ? '🥶' : '🥵') + ' <b>跑完的這 7 天平均比前一週' + (colder ? '冷' : '熱') + ' ' + (Math.round(Math.abs(p.diff) * 10) / 10) + '°</b>'
      + '(高溫 ' + r0(p.hi0) + '° → ' + r0(p.hi) + '°、低溫 ' + r0(p.lo0) + '° → ' + r0(p.lo) + '°)。這個品牌' + (type === 'cold' ? '冷天好賣' : '熱天好賣') + ':'
      + (good ? '這週成績如果變好,<b>有一部分是天氣幫的</b>,不全是加預算、換素材的功勞;天氣一回' + (colder ? '暖' : '涼') + '就會掉回去。'
        : '這週成績如果變差,<b>有一部分是天氣</b>,先不要急著怪素材或大動設定。') + '</div>';
  }
  function build(d, S, today, manual, wnote) {
    var sh = findShift(S, today);
    var au = autoType(d.days, S, today);
    var type = manual === 'none' ? '' : (manual || au.type);
    var past = pastLine(S, today, type);
    if (!sh && !past) return '';
    var b = function (v, t) { return '<button type="button" data-wxset="' + v + '"' + ((manual || '') === v ? ' class="on"' : '') + '>' + t + '</button>'; };
    var setRow = '<div class="wx-set">這個品牌:' + b('cold', '冷天好賣') + b('hot', '熱天好賣') + b('none', '跟天氣無關') + b('', '自動判斷') + '</div>';
    var foot = '<div class="wx-s">天氣是公開資料(北中南東四區每天的高溫和低溫),' + esc(wnote || '') + '。預報越遠越不準,每次打開會重算。這裡只提醒,不會動任何廣告或預算。</div>';
    if (!sh) return '<div class="wx-card">' + past + '<div class="wx-s" style="margin-top:4px">未來 ' + LOOK + ' 天沒有看到明顯變天。</div>' + setRow + foot + '</div>';
    var when = md(sh.date) + '(' + wk(sh.date) + ')', word = sh.kind === 'cold' ? (sh.lo1 >= 20 ? '轉涼' : '變冷') : (sh.hi1 < 26 ? '回暖' : '變熱');      // 冬天升到 23° 叫回暖,不叫變熱
    var nums = '高溫約 ' + r0(sh.hi0) + '° → ' + r0(sh.hi1) + '°、低溫約 ' + r0(sh.lo0) + '° → ' + r0(sh.lo1) + '°';
    //  看不出來或老闆標「無關」:只留一行小字和按鈕(可以改回來),不講預算
    if (!type) return '<div class="wx-card" style="padding:10px 14px"><span class="wx-s" style="margin:0">' + esc(when + ' 起' + word + '(' + nums + ')') + '。'
      + (manual === 'none' ? '你標過這個品牌跟天氣無關。' : '這個品牌跟天氣有沒有關係,近 ' + au.n + ' 天的數字還看不出來;知道的話標一下,之後變天會提前提醒。') + '</span>' + setRow + '</div>';
    var good = type === sh.kind;                    // 這波天氣對這個品牌是好事
    var head = (sh.kind === 'cold' ? '🥶 ' : '🥵 ') + when + '(' + (sh.ahead <= 0 ? '今天' : sh.ahead === 1 ? '明天' : '還有 ' + sh.ahead + ' 天') + ')起' + word + ':' + nums + (sh.len > 1 ? ',預報會持續約 ' + sh.len + ' 天' : '') + '。';
    var why = manual ? '你標過這個品牌是「' + (type === 'cold' ? '冷天好賣' : '熱天好賣') + '」。'
      : '近 ' + au.n + ' 天的數字看起來是「' + (type === 'cold' ? '越冷單越多' : '越熱單越多') + '」(自動猜的,不準可以在下面改)。';
    var p = plan(sh.ahead), say;
    if (good) {
      say = '<b>這波對這個品牌是機會。</b>要墊預算就從今天開始:<b>一天加一次、每次 20% 以內</b>,到 ' + when + ' 最多加 ' + p.steps + ' 次,大約是現在的 <b>' + p.times + ' 倍</b>。'
        + '不要等到當天一次爆抬(會重新學習、錢花出去卻不穩);這幾天也不要換素材、開新活動。';
    } else {
      say = '<b>這波對這個品牌比較不利。</b>先不要加預算;' + when + ' 之後幾天如果成交變少,多半是天氣,不用急著改素材或大動設定。';
    }
    return '<div class="wx-card">' + past + '<div class="wx-h">' + esc(head) + '</div>' + why + ' ' + say + setRow + foot + '</div>';
  }
  function draw() {
    var el = document.getElementById('mon-wx');
    var d = M.state && M.state.data, brand = M.state && M.state.brand;
    var html = '';
    if (d && raw && brand && (!M.goal || M.goal(d) === 'purchase')) {
      try {
        var w = wtBy[brand]; if (!w) loadWt(brand, draw);
        html = build(d, series(raw, w || W_POP), twToday(), lsGet(LS + brand), wtText(w || W_POP, !!w));
      } catch (_) { html = ''; }
    }
    if (!html) { if (el) el.remove(); return; }
    css();
    if (!el) {
      el = document.createElement('div'); el.id = 'mon-wx';
      var ov = document.getElementById('mon-overview'); var host = ov && ov.closest ? ov.closest('section') : null;
      if (!host || !host.parentNode) return;
      host.parentNode.insertBefore(el, host);
    }
    el.innerHTML = html;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-wxset]'); if (!t) return;
    var brand = M.state && M.state.brand; if (!brand) return;
    lsSet(LS + brand, t.getAttribute('data-wxset'));
    draw();
  });

  M.on('data', function () { loadWx(draw); if (raw) draw(); });
  M.on('brand', function () { var el = document.getElementById('mon-wx'); if (el) el.remove(); });
  if (M.state && M.state.data) loadWx(draw);
  window.MON_WX = { version: 'monitor-wx v1.2', draw: draw, _t: { findShift: findShift, pastWeek: pastWeek, pastLine: pastLine, autoType: autoType, build: build, plan: plan, series: series, weightsFrom: weightsFrom, W_POP: W_POP } };
})();

/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-wx.js · v1.0(2026-12-18)變天提醒(檔期提醒第一段:天氣預報)
   老闆 12/18:巧福桑拿機天冷好賣,週日要變冷才臨時想爆抬預算 → 系統應該提前幾天提醒慢慢墊。

   做的事(只提醒,不動任何廣告、預算):
   ① 抓公開天氣預報(open-meteo,台北/台中/高雄最高溫平均;不帶任何帳號資訊,不問 Meta;一次開頁抓一次)
   ② 找未來 6 天內「變天」:某天的最高溫比它前 3 天平均掉 5° 以上(變冷)或升 5° 以上(變熱)
   ③ 這個品牌怕冷還是怕熱:先看老闆有沒有手動標(存在這台電腦);沒標就用近 28 天「每天最高溫 vs 成交數」自動猜
      (相關係數 ≤ −0.3 = 冷天好賣、≥ 0.3 = 熱天好賣;猜不出來就不提醒)
   ④ 對得上才在整頁最上面出一張藍色提醒,並算「一天加一次、每次 20%」到變天那天最多能墊到幾倍

   之後第二段(Google 搜尋熱度 / 關鍵字)在 Wishlist,要老闆提供 Google Ads 授權才做。
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var DROP = 5;            // 最高溫跟前 3 天平均差幾度算變天
  var LOOK = 6;            // 往後看幾天
  var R_MIN = 0.3;         // 相關係數門檻
  var LS = 'bs_mon_wx_';   // + 品牌代號 → 'cold' | 'hot' | 'none'
  var CSS = '.wx-card{margin:0 0 14px;padding:14px 16px;border-radius:14px;border:1px solid rgba(109,190,250,.55);background:rgba(109,190,250,.08);font-size:12.5px;line-height:1.8;color:var(--t1,#fff)}'
    + '.wx-h{font-size:13.5px;font-weight:800;margin-bottom:4px}.wx-card b{color:#9BD3FA}.wx-s{font-size:11.5px;color:var(--t3,#8a8aa0);margin-top:6px}'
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

  // ── ① 天氣(每天最高溫,三個城市平均)──
  var wx = null, wxAsked = false;
  function loadWx(cb) {
    if (wx) { cb(); return; }
    if (wxAsked) return; wxAsked = true;
    var u = 'https://api.open-meteo.com/v1/forecast?latitude=25.04,24.15,22.63&longitude=121.56,120.67,120.31&daily=temperature_2m_max&past_days=35&forecast_days=7&timezone=Asia%2FTaipei';
    fetch(u).then(function (r) { return r.json(); }).then(function (a) {
      if (!Array.isArray(a)) a = [a];
      var m = {}, c = {};
      a.forEach(function (x) {
        var d = x && x.daily; if (!d || !d.time) return;
        d.time.forEach(function (t, i) { var v = d.temperature_2m_max[i]; if (v == null) return; m[t] = (m[t] || 0) + v; c[t] = (c[t] || 0) + 1; });
      });
      Object.keys(m).forEach(function (t) { m[t] = m[t] / c[t]; });
      if (Object.keys(m).length) { wx = m; cb(); }
    }).catch(function () {});
  }

  // ── ② 找變天:未來 LOOK 天內第一個「比前 3 天平均差 DROP 度以上」的日子 ──
  function findShift(temps, today) {
    var dates = Object.keys(temps).sort();
    for (var i = 0; i < dates.length; i++) {
      var d = dates[i], ahead = dayDiff(today, d);
      if (ahead < 1 || ahead > LOOK || i < 3) continue;
      var base = (temps[dates[i - 1]] + temps[dates[i - 2]] + temps[dates[i - 3]]) / 3;
      var diff = temps[d] - base;
      if (Math.abs(diff) >= DROP) {
        //  這波持續幾天(之後幾天還在同一邊、離原本平均 3 度以上)
        var len = 1;
        for (var k = i + 1; k < dates.length; k++) { if ((temps[dates[k]] - base) * diff > 0 && Math.abs(temps[dates[k]] - base) >= 3) len++; else break; }
        return { date: d, ahead: ahead, from: base, to: temps[d], diff: diff, kind: diff < 0 ? 'cold' : 'hot', len: len };
      }
    }
    return null;
  }

  // ── ③ 這個品牌怕冷還是怕熱(近 28 天 每天最高溫 vs 成交數)──
  function corr(xs, ys) {
    var n = xs.length; if (n < 14) return null;
    var mx = 0, my = 0, i; for (i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; } mx /= n; my /= n;
    var sxy = 0, sxx = 0, syy = 0;
    for (i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) * (xs[i] - mx); syy += (ys[i] - my) * (ys[i] - my); }
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
  }
  function autoType(days, temps, today) {
    var xs = [], ys = [];
    (days || []).forEach(function (x) { if (x.date !== today && temps[x.date] != null) { xs.push(temps[x.date]); ys.push(x.purchases || 0); } });
    var r = corr(xs, ys);
    if (r == null) return { type: '', r: null, n: xs.length };
    return { type: r <= -R_MIN ? 'cold' : r >= R_MIN ? 'hot' : '', r: r, n: xs.length };
  }

  // ── ④ 畫 ──
  function plan(ahead) {
    //  今天加一次、之後每天一次,變天當天不動 → 最多 ahead 次,每次 20%
    var steps = Math.max(0, Math.min(ahead, 5));
    return { steps: steps, times: Math.round(Math.pow(1.2, steps) * 100) / 100 };
  }
  function build(d, temps, today, manual) {
    var sh = findShift(temps, today); if (!sh) return '';
    var au = autoType(d.days, temps, today);
    var type = manual === 'none' ? '' : (manual || au.type);
    var b = function (v, t) { return '<button type="button" data-wxset="' + v + '"' + ((manual || '') === v ? ' class="on"' : '') + '>' + t + '</button>'; };
    var setRow = '<div class="wx-set">這個品牌:' + b('cold', '冷天好賣') + b('hot', '熱天好賣') + b('none', '跟天氣無關') + b('', '自動判斷') + '</div>';
    var when0 = md(sh.date) + '(' + wk(sh.date) + ')' + (sh.kind === 'cold' ? '變冷' : '變熱') + ' ' + Math.abs(Math.round(sh.diff)) + '°';
    //  看不出來或老闆標「無關」:只留一行小字和按鈕(可以改回來),不講預算
    if (!type) return '<div class="wx-card" style="padding:10px 14px"><span class="wx-s" style="margin:0">' + esc(when0) + '。'
      + (manual === 'none' ? '你標過這個品牌跟天氣無關。' : '這個品牌跟天氣有沒有關係,近 ' + au.n + ' 天的數字還看不出來;知道的話標一下,之後變天會提前提醒。') + '</span>' + setRow + '</div>';
    var good = type === sh.kind;                    // 這波天氣對這個品牌是好事
    var t0 = Math.round(sh.from), t1 = Math.round(sh.to), dg = Math.abs(Math.round(sh.diff));
    var when = md(sh.date) + '(' + wk(sh.date) + ')';
    var head = (sh.kind === 'cold' ? '🥶 ' : '🥵 ') + when + ' 起' + (sh.kind === 'cold' ? '變冷' : '變熱') + ':最高溫約 ' + t0 + '° → ' + t1 + '°(' + (sh.kind === 'cold' ? '降' : '升') + ' ' + dg + '°'
      + (sh.len > 1 ? ',預報會持續約 ' + sh.len + ' 天' : '') + '),還有 ' + sh.ahead + ' 天';
    var why = manual ? '你標過這個品牌是「' + (type === 'cold' ? '冷天好賣' : '熱天好賣') + '」。'
      : '近 ' + au.n + ' 天的數字看起來是「' + (type === 'cold' ? '越冷單越多' : '越熱單越多') + '」(自動猜的,不準可以在下面改)。';
    var p = plan(sh.ahead), say;
    if (good) {
      say = '<b>這波對這個品牌是機會。</b>要墊預算就從今天開始:<b>一天加一次、每次 20% 以內</b>,到 ' + when + ' 最多加 ' + p.steps + ' 次,大約是現在的 <b>' + p.times + ' 倍</b>。'
        + '不要等到當天一次爆抬(會重新學習、錢花出去卻不穩);這幾天也不要換素材、開新活動。';
    } else {
      say = '<b>這波對這個品牌比較不利。</b>先不要加預算;' + when + ' 之後幾天如果成交變少,多半是天氣,不用急著改素材或大動設定。';
    }
    return '<div class="wx-card"><div class="wx-h">' + esc(head) + '</div>' + why + ' ' + say
      + setRow
      + '<div class="wx-s">預報來自公開天氣資料(台北、台中、高雄平均),越遠的日子越不準,每次打開會重算。這裡只提醒,不會動任何廣告或預算。</div></div>';
  }
  function draw() {
    var el = document.getElementById('mon-wx');
    var d = M.state && M.state.data, brand = M.state && M.state.brand;
    var html = '';
    if (d && wx && brand && (!M.goal || M.goal(d) === 'purchase')) { try { html = build(d, wx, twToday(), lsGet(LS + brand)); } catch (_) { html = ''; } }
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

  M.on('data', function () { loadWx(draw); if (wx) draw(); });
  M.on('brand', function () { var el = document.getElementById('mon-wx'); if (el) el.remove(); });
  if (M.state && M.state.data) loadWx(draw);
  window.MON_WX = { version: 'monitor-wx v1.0', draw: draw, _t: { findShift: findShift, autoType: autoType, build: build, plan: plan } };
})();

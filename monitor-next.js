/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-next.js · v1.4(2026-12-25;v1.4 小標改成 7 關的編號 ⑥⑦)今天該做什麼 ＋ 做了之後有沒有效
   老闆 12/18 21:22:「很常有數據但不知道真實下一步」「網站、頁面、價格也都要誠實說出來」。

   整頁最上面一張卡,分三區(全部只提醒,不動任何廣告、預算):
   ① 你在廣告後台今天能做的(最多 3 件):寫明動哪個活動、改成多少、為什麼
   ② 要跟廠商講的:只有「廣告把人帶到了、進站後才掉」有數字證明時才列,附數字
   ③ 之前動過的,有沒有效:用廣告帳號的變動紀錄(誰哪天改了什麼),比那天前 3 天 vs 後 3 天

   v1.3(2026-12-25 老闆「一個數字不能定死」「學習中的標籤不準」;用 MOZ、巧福實際資料驗過):
   · ③ 改成「大改放一起看」:連著幾天的新開活動／加換素材算同一次,小幅改預算跟它分不開就寫「分不出來」
     (巧福 12/17 只加 15~20% 預算,卻被算成花費暴增的原因;其實是 12/19 新開活動)。
     前後改比「前 7 天平均每天」對「後 3~7 天平均每天」,單日極端值不會騙人(MOZ 12/17 單日 ROAS 0.73 那次)。
   · 花了錢沒成交的素材:門檻從 2 單成本改成 3 單成本(好素材花到 3 倍還掛零的機會約 5%;2 倍還有一成多)。
   · 合併廣告組合:不再因為「一週不到 50 單」就提;自己量到不穩(近 7 天有 2 天掛零,或每天單數忽高忽低)才提。

   資料全部用頁面已經抓好的(dashboard ＋ 成本異常配方的變動紀錄),不多問 Meta。
   規則是代理商常見做法,不是 Meta 官方規定;判斷寫在每一條後面,老闆不同意可以改門檻。
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var F = M.fmt || {};
  var CSS = '.nx-card{margin:0 0 14px;padding:16px 18px;border-radius:14px;border:1px solid rgba(124,109,250,.6);background:rgba(124,109,250,.09);font-size:12.5px;line-height:1.8;color:var(--t1,#fff)}'
    + '.nx-h{font-size:14.5px;font-weight:800;margin-bottom:2px}.nx-h small{font-size:11px;font-weight:400;color:var(--t3,#8a8aa0);margin-left:6px}'
    + '.nx-sec{margin-top:12px;font-size:12px;font-weight:800;color:#B9B0FF}.nx-card ol,.nx-card ul{margin:4px 0 0;padding-left:20px}.nx-card li{margin-bottom:6px}'
    + '.nx-card li b{color:#FAC46D}.nx-why{display:block;font-size:11.5px;color:var(--t2,#c8c8d8)}.nx-none{color:var(--t2,#c8c8d8)}'
    + '.nx-good{color:#6DFAC2;font-weight:700}.nx-bad{color:#FA6D9B;font-weight:700}.nx-flat{color:var(--t2,#c8c8d8);font-weight:700}'
    + '.nx-s{font-size:11px;color:var(--t3,#8a8aa0);margin-top:10px}';
  function css() { if (document.getElementById('nx-css')) return; var s = document.createElement('style'); s.id = 'nx-css'; s.textContent = CSS; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nt(n) { return 'NT$' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function md(d) { var p = String(d || '').split('-'); return p.length === 3 ? (+p[1]) + '/' + (+p[2]) : ''; }
  function pc(x) { return (Math.round(x * 1000) / 10) + '%'; }
  function twNow() { return new Date(Date.now() + 8 * 3600 * 1000); }
  function twToday() { return twNow().toISOString().slice(0, 10); }
  function addD(d, n) { return new Date(new Date(d + 'T00:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10); }
  function short(s) { s = String(s || ''); return s.length > 26 ? s.slice(0, 26) + '…' : s; }
  var CAPPED = /COST_CAP|BID_CAP|MIN_ROAS|TARGET_COST/;
  // ── ① 廣告後台今天能做的 ────────────────────────────────────
  //  回傳 [{pri, what, why}],pri 小的先講
  function adActions(d, dayFrac) {
    var out = [], thermo = [], camps = d.campaigns || [], ads = d.ads || [], t = d.totals || {}, cappedSet = {};
    camps.forEach(function (c) { if (CAPPED.test(c.bidStrategy || '')) cappedSet[c.name] = 1; });
    var brandRoas = t.roas || 0, brandCpa = t.purchases > 0 ? t.spend / t.purchases : 0;
    var days = (d.days || []).filter(function (x) { return x.date !== twToday(); });
    var wk = days.slice(-7), wkPur = 0, wkSpend = 0; wk.forEach(function (x) { wkPur += x.purchases || 0; wkSpend += x.spend || 0; });
    var wkCpa = wkPur > 0 ? wkSpend / wkPur : 0, avgDay = wk.length ? wkSpend / wk.length : 0;
    //  每個活動在這段期間(頁面選的日期)的成績,從廣告層加總
    var byCamp = {};
    ads.forEach(function (a) { var o = byCamp[a.campaign] || (byCamp[a.campaign] = { spend: 0, pur: 0, rev: 0, n: 0 }); o.spend += a.spend || 0; o.pur += a.purchases || 0; o.rev += a.revenue || 0; o.n++; });

    camps.forEach(function (c) {
      var used = c.budgetUsed || 0, bud = c.dailyBudget || 0; if (!bud) return;
      var r = byCamp[c.name] || { spend: 0, pur: 0, rev: 0 };
      var roas = r.spend > 0 ? r.rev / r.spend : 0;
      var capped = CAPPED.test(c.bidStrategy || '');
      //  a) CIBS／成本上限:花不出去是設計(溫度計,市價買不到量就不花)。只有「燒錢」才提醒:今天花 3,000 以上、0 單或每單 2,500 以上(老闆自己設的關閉線)
      if (capped) {
        var tsp = c.todaySpend || 0, tpu = c.todayPurchases || 0;
        if (tsp >= 3000 && (tpu === 0 || tsp / tpu > 2500)) {
          out.push({ pri: 1, what: '<b>' + esc(short(c.name)) + '</b>:成本上限活動在燒錢,先確認自動規則有沒有擋到,沒擋到就手動關',
            why: '今天已花 ' + nt(tsp) + '、' + tpu + ' 單' + (tpu ? '(每單 ' + nt(tsp / tpu) + ')' : '') + ',超過你自己的關閉線(花 3,000 以上、每單 2,500 以上)。這類活動出事是上限設太高、把大預算放出來,不是預算大本身。' });
        } else if (used < 0.1) { thermo.push({ name: short(c.name), sp: tsp, pur: tpu }); }
        return;
      }
      var full = used >= 0.85 || used >= dayFrac + 0.3;
      if (!full || capped) return;
      //  b) 花滿了、成績比帳號平均好 → 加 20%
      if (r.pur >= 2 && roas >= Math.max(1, brandRoas)) {
        out.push({ pri: 2, what: '<b>' + esc(short(c.name)) + '</b>:日預算加 20%,' + nt(bud) + ' → <b>' + nt(Math.round(bud * 1.2 / 10) * 10) + '</b>',
          why: '今天已花 ' + pc(used) + ' 預算,這段期間 ' + r.pur + ' 單、ROAS ' + roas.toFixed(2) + '(帳號平均 ' + brandRoas.toFixed(2) + ')。預算不夠它花,加 20% 不會重新學習;3 天內加過就先別再加。' });
      } else if (r.spend >= Math.max(1000, brandCpa * 1.5) && (r.pur === 0 || (brandRoas > 0 && roas < brandRoas * 0.7))) {
        //  c) 花滿了、成績比帳號平均差 → 不要加,先換素材
        out.push({ pri: 3, what: '<b>' + esc(short(c.name)) + '</b>:先不要加預算,換掉裡面花最多卻沒成交的素材',
          why: '今天已花 ' + pc(used) + ' 預算,這段期間花 ' + nt(r.spend) + '、' + r.pur + ' 單、ROAS ' + roas.toFixed(2) + ',比帳號平均(' + brandRoas.toFixed(2) + ')差。錢花得出去但換不回單,加預算只會多虧。' });
      }
    });

    //  d) 花了錢沒成交的素材 → 關掉(花費 ≥ 每單成本的 3 倍、至少 NT$1,000;v1.3 從 2 倍改 3 倍)
    var thr = Math.max(1000, (brandCpa || wkCpa) * 3);
    var waste = ads.filter(function (a) { return (a.spend || 0) >= thr && !(a.purchases > 0) && !cappedSet[a.campaign]; }).sort(function (a, b) { return b.spend - a.spend; });
    if (waste.length) {
      var sum = 0; waste.forEach(function (a) { sum += a.spend; });
      out.push({ pri: 4, what: '關掉 ' + waste.length + ' 則花了錢沒成交的素材:<b>' + waste.slice(0, 3).map(function (a) { return esc(short(a.name)) + '(' + nt(a.spend) + ')'; }).join('、') + '</b>' + (waste.length > 3 ? ' 等' : ''),
        why: '這段期間每則都花超過 ' + nt(thr) + '(約 3 單的成本)卻 0 單,合計 ' + nt(sum) + '。好素材花到這裡還掛零的機會只有約 5%,算挖夠了沒礦;關掉後預算會自己流到有成交的素材。' });
    }

    //  e) 廣告組合太散 → 合併。v1.3:Meta「一組一週 50 單」只當參考(實測標籤不準),自己量到不穩才提
    var sets = {}; ads.forEach(function (a) { if (a.adsetId && (a.spend || 0) > 0 && !cappedSet[a.campaign]) sets[a.adsetId] = a.learning || ''; });
    var ids = Object.keys(sets);
    var zeroDays = wk.filter(function (x) { return (x.spend || 0) > 0 && !(x.purchases > 0); }).length;
    var mean = wk.length ? wkPur / wk.length : 0, vsum = 0; wk.forEach(function (x) { vsum += Math.pow((x.purchases || 0) - mean, 2); });
    var swing = mean > 0 && wk.length ? Math.sqrt(vsum / wk.length) / mean : 0;
    if (ids.length >= 3 && wkPur > 0 && wkPur / ids.length < 25 && (zeroDays >= 2 || swing > 0.6)) {
      var keep = Math.max(1, Math.min(2, Math.floor(wkPur / 25) || 1));
      out.push({ pri: 5, what: '把 ' + ids.length + ' 個廣告組合併成 <b>' + keep + ' 個</b>',
        why: '近 7 天 ' + wkPur + ' 單分給 ' + ids.length + ' 組,而且' + (zeroDays >= 2 ? '有 ' + zeroDays + ' 天花了錢卻掛零' : '每天單數忽高忽低') + ',這是我們自己量到的不穩。分太散每組拿到的單太少;合併會重新學習一次,建議挑檔期過後做。(Meta 說一組一週要 50 單,那個只當參考。)' });
    }

    //  f) 預算壓在單一素材 → 先備接棒素材
    var tot = 0; ads.forEach(function (a) { tot += a.spend || 0; });
    var top = ads.slice().sort(function (a, b) { return (b.spend || 0) - (a.spend || 0); })[0];
    if (top && tot >= 3000 && top.spend / tot >= 0.6) {
      out.push({ pri: 6, what: '補 3–5 則新素材當接棒(現在 ' + pc(top.spend / tot) + ' 的錢壓在「<b>' + esc(short(top.name)) + '</b>」一則)',
        why: '這則一疲乏整個帳號就掉。新素材先放小預算跑,有成交再放進主力活動;不要直接塞進正在學習的那一組。' });
    }
    out.sort(function (a, b) { return a.pri - b.pri; });
    out.thermo = thermo;
    return out;
  }

  // ── ② 要跟廠商講的(廣告把人帶到了、進站後才掉;有數字才列)────
  function vendorNotes(d) {
    var out = [], t = d.totals || {}, p = d.previous || {};
    if ((t.linkClicks || 0) < 100) return { notes: out, thin: true };
    var ctrOk = !(p.ctr > 0) || t.ctr >= p.ctr * 0.8;       // 點擊率沒有明顯變差 = 廣告吸引到的人沒跑掉
    //  點了連結,頁面沒打開
    if (t.landingViews > 0 && t.landingViews / t.linkClicks < 0.6) {
      out.push('<b>點廣告的人有 ' + pc(1 - t.landingViews / t.linkClicks) + ' 沒等到頁面打開。</b>點連結 ' + t.linkClicks + ' 次,頁面真的載入只有 ' + t.landingViews + ' 次。這是網頁載入速度的問題,廣告改不了;請廠商檢查落地頁(圖片太大、手機版載入慢)。');
    }
    var base = t.landingViews || t.linkClicks, pbase = p.landingViews || p.linkClicks;
    var atc = base ? (t.addToCart || 0) / base : 0, patc = pbase ? (p.addToCart || 0) / pbase : 0;
    //  進站後加購變少(跟自己上一期比,不跟別人比)
    if (ctrOk && base >= 100 && pbase >= 100 && patc > 0 && atc < patc * 0.7) {
      out.push('<b>進站的人加購變少了:' + pc(patc) + ' → ' + pc(atc) + '。</b>這期 ' + base + ' 人進站、' + (t.addToCart || 0) + ' 次加購;上一期 ' + pbase + ' 人、' + (p.addToCart || 0) + ' 次。點擊率沒掉(' + (t.ctr || 0).toFixed(2) + '%),代表廣告帶來的人沒變,是進站後沒被說服。請廠商確認這段期間有沒有改價格、活動結束、缺貨或改了商品頁。');
    }
    //  加購後沒結完帳
    if ((t.addToCart || 0) >= 20) {
      var done = (t.purchases || 0) / t.addToCart, pdone = p.addToCart >= 20 ? (p.purchases || 0) / p.addToCart : null;
      if (done < 0.1 && (pdone == null || done < pdone * 0.7)) {
        out.push('<b>加進購物車的人只有 ' + pc(done) + ' 買完。</b>' + t.addToCart + ' 次加購、' + (t.purchases || 0) + ' 單' + (pdone != null ? '(上一期 ' + pc(pdone) + ')' : '') + '。人已經想買了卻沒結帳,常見原因是運費門檻、付款方式、結帳步驟;這一段要廠商看。廣告這邊能做的是補一組「加購未買」的再行銷。');
      }
    }
    return { notes: out, thin: false, ctrOk: ctrOk };
  }

  // ── ③ 之前動過的,有沒有效(變動紀錄 × 每日數字)──────────────
  var EVZH = { create_ad: '加素材', update_ad_creative: '換素材', create_campaign_group: '新開活動', create_campaign: '新開廣告組合', budget: '改預算' };
  //  v1.3:連著幾天的大改算同一次;小幅改預算跟大改分不開就說分不出來;前 7 天平均對後 3~7 天平均
  function effects(log, days, today) {
    var by = {}, seen = {};
    (log || []).forEach(function (x) {
      if (!x || !x.date) return;
      var k = '';
      if (/budget/.test(x.event)) { if (/scheduling_state|toggle/.test(x.event)) return; k = 'budget'; }
      else if (EVZH[x.event]) k = x.event;
      if (!k) return;
      var o = by[x.date] || (by[x.date] = { n: {}, pct: null, old: null, nw: null });
      if (k === 'budget') {
        var key = x.date + '|' + (x.name || x.object || x.objectName || '') + '|' + x.old + '|' + x['new'];
        if (seen[key]) return; seen[key] = 1;                    // 同一筆改預算,紀錄會出現兩次
        if (x.pct != null && (o.pct == null || Math.abs(x.pct) > Math.abs(o.pct))) { o.pct = x.pct; o.old = x.old; o.nw = x['new']; }
      }
      o.n[k] = (o.n[k] || 0) + 1;
    });
    var isBig = function (o) { return !!(o.n.create_ad || o.n.update_ad_creative || o.n.create_campaign_group || o.n.create_campaign || (o.pct != null && Math.abs(o.pct) > 20)); };
    var label = function (o) {
      return Object.keys(o.n).map(function (k) {
        if (k === 'budget') return '改預算' + (o.old != null && o.nw != null ? ' ' + nt(o.old) + ' → ' + nt(o.nw) + '(' + (o.pct > 0 ? '+' : '') + o.pct + '%)' : (o.n[k] > 1 ? ' ' + o.n[k] + ' 次' : ''));
        return EVZH[k] + (o.n[k] > 1 ? ' ' + o.n[k] + ' 次' : '');
      }).join('、');
    };
    var dates = Object.keys(by).filter(function (dt) { return dt >= addD(today, -24) && dt < today; }).sort();
    //  大改分群:隔不到 3 天的算同一次
    var groups = [], cur = null;
    dates.filter(function (dt) { return isBig(by[dt]); }).forEach(function (dt) {
      if (cur && dt <= addD(cur.end, 2)) { cur.end = dt; cur.dates.push(dt); }
      else { cur = { start: dt, end: dt, dates: [dt] }; groups.push(cur); }
    });
    var dm = {}; (days || []).forEach(function (x) { dm[x.date] = x; });
    var avg = function (from, to) {
      var s = { spend: 0, pur: 0, rev: 0, d: 0 };
      for (var dt = from; dt <= to; dt = addD(dt, 1)) { var x = dm[dt]; if (x) { s.spend += x.spend || 0; s.pur += x.purchases || 0; s.rev += (x.revenue != null ? x.revenue : (x.roas || 0) * (x.spend || 0)); s.d++; } }
      s.roas = s.spend ? s.rev / s.spend : 0; s.dSpend = s.d ? s.spend / s.d : 0; s.dPur = s.d ? s.pur / s.d : 0;
      return s;
    };
    var judge = function (start, end, what, nextStart) {
      var ready = addD(end, 4);                                 // 改完那天不算,後 3 天跑完的隔天
      if (ready > today) return { date: start, end: end, what: what, wait: ready };
      var lastAfter = addD(end, 7); if (lastAfter >= today) lastAfter = addD(today, -1);
      if (nextStart && lastAfter >= nextStart) lastAfter = addD(nextStart, -1);     // 後面又大改了,只比到那之前
      var b = avg(addD(start, -7), addD(start, -1)), a = avg(addD(end, 1), lastAfter);
      if (b.d < 4 || a.d < 3 || b.spend < 300) return null;
      var verdict = (b.pur + a.pur) < 6 ? 'thin' : (a.roas >= b.roas * 1.15 && a.dPur >= b.dPur * 0.9 ? 'good' : (a.roas <= b.roas * 0.85 || (b.dPur > 0 && a.dPur <= b.dPur * 0.6) ? 'bad' : 'flat'));
      return { date: start, end: end, what: what, b: b, a: a, verdict: verdict };
    };
    var out = [];
    groups.forEach(function (g, i) {
      var parts = {}; g.dates.forEach(function (dt) { Object.keys(by[dt].n).forEach(function (k) { parts[k] = (parts[k] || 0) + by[dt].n[k]; }); });
      var what = Object.keys(parts).map(function (k) { return EVZH[k] + (parts[k] > 1 ? ' ' + parts[k] + ' 次' : ''); }).join('、');
      var r = judge(g.start, g.end, what, groups[i + 1] ? groups[i + 1].start : ''); if (r) out.push(r);
    });
    //  小幅改預算:離大改 3 天內 → 分不出來;否則自己比
    dates.filter(function (dt) { return !isBig(by[dt]); }).forEach(function (dt) {
      var near = groups.filter(function (g) { return dt >= addD(g.start, -3) && dt <= addD(g.end, 3); })[0];
      if (near) { out.push({ date: dt, end: dt, what: label(by[dt]), mixed: near }); return; }
      var nx = groups.filter(function (g) { return g.start > dt; })[0];
      var r = judge(dt, dt, label(by[dt]), nx ? nx.start : ''); if (r) out.push(r);
    });
    out.sort(function (x, y) { return x.date < y.date ? 1 : -1; });
    return out.slice(0, 5);
  }
  function effHtml(list) {
    if (!list.length) return '<div class="nx-none">近 3 週沒有可以比的變動(沒動過,或改完還不到 3 天)。</div>';
    var V = { good: '<span class="nx-good">變好</span>', bad: '<span class="nx-bad">變差</span>', flat: '<span class="nx-flat">差不多</span>', thin: '<span class="nx-flat">單太少,看不出來</span>' };
    var span = function (e) { return e.end && e.end !== e.date ? md(e.date) + '–' + md(e.end) : md(e.date); };
    return '<ul>' + list.map(function (e) {
      if (e.mixed) return '<li>' + span(e) + ' ' + esc(e.what) + ' → <span class="nx-flat">分不出來</span><span class="nx-why">幅度小,而且 ' + span({ date: e.mixed.start, end: e.mixed.end }) + ' 同時有大改(新開活動或加換素材),好壞算不到這一筆頭上。</span></li>';
      if (e.wait) return '<li>' + span(e) + ' ' + esc(e.what) + ':還在觀察,<b>' + md(e.wait) + '</b> 可以看結果</li>';
      return '<li>' + span(e) + ' ' + esc(e.what) + ' → ' + V[e.verdict]
        + '<span class="nx-why">前 ' + e.b.d + ' 天平均每天:花 ' + nt(e.b.dSpend) + '、' + (Math.round(e.b.dPur * 10) / 10) + ' 單、ROAS ' + e.b.roas.toFixed(2) + ' ｜ 後 ' + e.a.d + ' 天平均每天:花 ' + nt(e.a.dSpend) + '、' + (Math.round(e.a.dPur * 10) / 10) + ' 單、ROAS ' + e.a.roas.toFixed(2) + '</span></li>';
    }).join('') + '</ul>';
  }

  // ── 畫 ──
  function build(d, log, now) {
    var today = now.toISOString().slice(0, 10), frac = (now.getUTCHours() * 60 + now.getUTCMinutes()) / 1440;
    var acts = adActions(d, frac), v = vendorNotes(d), eff = effects(log, d.days, today);
    var rg = d.range || {}, span = rg.since === rg.until ? md(rg.since) : md(rg.since) + '–' + md(rg.until);
    var h = '<div class="nx-card"><div class="nx-h">📌 ' + esc(d.brandName || '') + ' 今天該做什麼<small>依 ' + span + ' 的數字;換上面的日期會重算</small></div>';
    h += '<div class="nx-sec">⑦ 今天做什麼:你在廣告後台能做的</div>';
    h += acts.length ? '<ol>' + acts.slice(0, 3).map(function (a) { return '<li>' + a.what + '<span class="nx-why">' + a.why + '</span></li>'; }).join('') + '</ol>'
      + (acts.length > 3 ? '<div class="nx-none">另外還有 ' + (acts.length - 3) + ' 件比較不急的,先做完上面三件再看。</div>' : '')
      : '<div class="nx-none">照現在的數字,沒有非動不可的。維持不動也是一個決定,尤其在學習期。</div>';
    if (acts.thermo && acts.thermo.length) h += '<div class="nx-none">🌡 CIBS 溫度計(不用動):' + acts.thermo.map(function (x) { return esc(x.name) + ' 今天花 ' + nt(x.sp) + '、' + x.pur + ' 單'; }).join(';') + '。花不到錢＝現在市價買不到你設的成本,是設計,不是壞掉;它開始花錢，才代表受眾池變大。</div>';
    h += '<div class="nx-sec">⑦ 今天做什麼:要跟廠商講的(有數字才列)</div>';
    h += v.thin ? '<div class="nx-none">這段期間點擊不到 100 次,樣本太少,不下判斷。把日期拉到近 7 天再看。</div>'
      : (v.notes.length ? '<ul>' + v.notes.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'
        : '<div class="nx-none">進站後的每一步跟上一期比都沒有明顯變差,這段期間沒有要廠商配合的。成效不好的話,先從上面「廣告後台能做的」處理。</div>');
    h += '<div class="nx-sec">⑥ 自己動過什麼,有沒有效</div>' + (log ? effHtml(eff) : '<div class="nx-none">變動紀錄還在讀…</div>');
    h += '<div class="nx-s">這張卡只給建議,不會動任何廣告或預算。「廣告後台能做的」是代理商常見做法,不是 Meta 官方規定;「要跟廠商講的」只跟這個品牌自己的上一期比,沒有接真實訂單的品牌以 Meta 回報為準;「自己動過什麼」把連著幾天的大改算同一次,比的是整個帳號「前 7 天平均每天」對「後 3 到 7 天平均每天」;那幾天的檔期、天氣也會算進去,只能看方向。小幅改預算跟大改撞在一起時,寫「分不出來」。</div></div>';
    return h;
  }
  var recipeLog = null;
  function draw() {
    var el = document.getElementById('mon-next');
    var d = M.state && M.state.data, html = '';
    if (d && d.ok !== false && (!M.goal || M.goal(d) === 'purchase')) { try { html = build(d, recipeLog, twNow()); } catch (e) { html = ''; if (window.console) console.warn('[monitor-next]', e); } }
    if (!html) { if (el) el.remove(); return; }
    css();
    if (!el) {
      el = document.createElement('div'); el.id = 'mon-next';
      var ov = document.getElementById('mon-overview'); var host = ov && ov.closest ? ov.closest('section') : null;
      if (!host || !host.parentNode) return;
      //  放在學習期／變天提醒的最前面(它們也插在總覽前面)
      var first = host, sib = host.previousElementSibling;
      while (sib && (sib.id === 'mon-learnguard' || sib.id === 'mon-wx')) { first = sib; sib = sib.previousElementSibling; }
      host.parentNode.insertBefore(el, first);
    }
    el.innerHTML = html;
  }
  M.on('data', draw);
  M.on('brand', function () { recipeLog = null; var el = document.getElementById('mon-next'); if (el) el.remove(); });
  //  變動紀錄由 monitor-recipe.js 讀好後丟事件過來(同一份資料,不另外問後端)
  document.addEventListener('mon-recipe', function (e) { recipeLog = (e.detail && e.detail.selfLog) || []; draw(); });
  if (window.MON_RECIPE && window.MON_RECIPE.last) { var j0 = window.MON_RECIPE.last(); if (j0) recipeLog = j0.selfLog || []; }
  if (M.state && M.state.data) draw();
  window.MON_NEXT = { version: 'monitor-next v1.4', draw: draw, _t: { adActions: adActions, vendorNotes: vendorNotes, effects: effects, build: build } };
})();

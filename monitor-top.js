/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-top.js · v1.2(2026-12-25)開頭一句結論(v1.2:全頁只有這裡講「今天做什麼」,活動層＋逐支廣告合成一張單子;生意類型收成一行;v1.1:生意類型加門市＋網購、餐廳／在地,全頁只在這裡選;標明固定看 7 天;列出 7 關)
   老闆 12/25:「開頭要一目了然就知道今天成效怎樣,下面箭頭按下去才有細節,講得很白話。」
   「不能一個數字定死,要多方數據佐證。」「標準先用 ROAS 3,可調,不看廠商報的毛利。」
   「只有 MOZ 有接 SMR 小型流量池,沒接的那格要留著寫沒接。」

   整頁最上面一張卡(只讀,不動任何廣告、預算、受眾,也不多問 Meta):
   ① 這個品牌是哪一種生意(點了就記住,每個品牌分開記;只換「先看什麼」那一句)
   ② 一句成效:跑完的 7 天 比 再前 7 天(不含今天,今天還沒跑完)＋ 離標準多遠
   ③ 今天做什麼:剛大改就先不動;否則拿「今天該做什麼」卡的第一件
   ④ 可信度:有沒有接 SMR 小型流量池(沒接照樣留一行,寫明只有 Meta 的說法)
   ⑤ 「為什麼」點開:每一條都附數字,標「有數據」;看不出來的寫「還看不出來」

   比喻:飼料 = 廣告費、撈回 = 營收、釣一條 = 一單。狀態一律用字寫,不只靠顏色(老闆色盲)。
   資料:MON.state.data(days 固定 28 天)＋ monitor-next 的建議 ＋ 成本異常配方讀好的變動紀錄(mon-recipe 事件)。
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var CSS = '.tp-card{margin:0 0 14px;padding:18px 20px;border-radius:14px;border:2px solid #fff;background:#0d0d18;color:#fff;font-size:13px;line-height:1.8}'
    + '.tp-types{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px;font-size:12px;color:#c8c8d8}'
    + '.tp-ty{min-height:36px;padding:4px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#c8c8d8;font-size:12.5px;font-family:inherit;cursor:pointer}'
    + '.tp-ty.on{border:2px solid #fff;color:#fff;font-weight:800;background:rgba(255,255,255,.12)}'
    + '.tp-stamp{font-size:11.5px;color:#a8a8bc}'
    + '.tp-v{font-size:22px;font-weight:800;line-height:1.45;margin:2px 0 4px}'
    + '.tp-n{font-size:14.5px;line-height:1.9}.tp-n b{font-size:17px;font-variant-numeric:tabular-nums}'
    + '.tp-act{margin-top:10px;padding:11px 14px;border-radius:10px;background:#fff;color:#111;font-size:16px;font-weight:800;line-height:1.6}'
    + '.tp-act small{display:block;font-size:12.5px;font-weight:400;color:#333;margin-top:2px}'
    + '.tp-line{margin-top:8px;font-size:12.5px;color:#d6d6e2}.tp-line a{color:#fff}'
    + '.tp-tag{display:inline-block;font-size:11px;font-weight:700;padding:0 7px;margin-right:6px;border:1px solid rgba(255,255,255,.45);border-radius:6px;color:#fff;white-space:nowrap}'
    + '.tp-why{margin-top:10px;border-top:1px solid rgba(255,255,255,.18);padding-top:6px}'
    + '.tp-why summary{cursor:pointer;min-height:40px;display:flex;align-items:center;font-size:14px;font-weight:800}'
    + '.tp-row{display:flex;flex-wrap:wrap;gap:4px 14px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:13px}'
    + '.tp-row .a{flex:0 0 132px;font-weight:700}.tp-row .b{flex:1 1 260px;color:#e4e4ee;font-variant-numeric:tabular-nums}.tp-row .c{flex:0 0 110px;font-weight:800}'
    + '.tp-s{font-size:11.5px;color:#a8a8bc;margin-top:8px}'
    + '.tp-acth{font-size:13px;font-weight:800;color:#444;margin-bottom:2px}'
    + '.tp-todo{padding:7px 0;border-top:1px solid rgba(0,0,0,.12);font-size:15.5px;font-weight:800;line-height:1.6}.tp-acth + .tp-todo{border-top:0}'
    + '.tp-todo b{margin-right:6px}.tp-todo small{display:block;font-size:12.5px;font-weight:400;color:#333;margin-top:2px}'
    + '.tp-who{display:inline-block;font-size:11.5px;font-weight:700;padding:0 7px;margin-right:6px;border:1px solid #111;border-radius:6px;white-space:nowrap;color:#111;background:#fff}'
    + '.tp-more summary{cursor:pointer;min-height:36px;line-height:36px;font-size:13px;font-weight:700}'
    + '.tp-wait{font-size:12.5px;font-weight:400;color:#333;margin-top:4px}'
    + '.tp-tuck{margin:0 0 10px;border:1px solid rgba(255,255,255,.16);border-radius:12px;background:rgba(255,255,255,.02)}'
    + '.tp-tuck>summary{cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:48px;padding:6px 14px;font-size:14px;font-weight:700;color:#fff;list-style:none}.tp-tuck>summary::-webkit-details-marker{display:none}'
    + '.tp-tuck>summary span{font-size:12px;font-weight:400;color:#c8c8d8;white-space:nowrap}.tp-tuck[open]>summary span{visibility:hidden}.tp-tuck>div{margin:0 10px 10px}'
    + '.tp-tyd{margin-top:8px}.tp-tyd summary{cursor:pointer;font-size:12px;color:#c8c8d8;min-height:32px;line-height:32px}'
    + '@media(max-width:640px){.tp-card{padding:14px 13px}.tp-v{font-size:20px}.tp-n{font-size:14px}.tp-n b{font-size:16px}.tp-ty{min-height:44px}.tp-row .a{flex:1 1 100%}.tp-todo{font-size:15px}.tp-todo small{font-size:13px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.tp-stamp{font-size:11px}.tp-line{font-size:13px}.tp-tyd summary,.tp-more summary{min-height:44px;line-height:44px}}';
  function css() { if (document.getElementById('tp-css')) return; var s = document.createElement('style'); s.id = 'tp-css'; s.textContent = CSS; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function wan(n) { n = n || 0; return n >= 10000 ? (Math.round(n / 1000) / 10).toFixed(1) + ' 萬' : num(n) + ' 元'; }
  function md(d) { var p = String(d || '').split('-'); return p.length === 3 ? (+p[1]) + '/' + (+p[2]) : ''; }
  function twNow() { return new Date(Date.now() + 8 * 3600 * 1000); }
  function addD(d, n) { return new Date(new Date(d + 'T00:00:00Z').getTime() + n * 86400000).toISOString().slice(0, 10); }
  //  拿掉標籤,並把 &gt; 這類符號還原(後面會再跳脫一次,不還原會印出 &amp;gt;)
  function strip(h) { return String(h || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }

  //  生意類型:只換「先看什麼」那一句;沒選過 → 購物目標當網購,其他當課程／諮詢
  var TYPES = {
    ec:      { name: '網購', hint: '先看撒 1 元撈回幾元,再看是哪一類商品在拖。' },
    omni:    { name: '門市＋網購', hint: '這裡只看得到線上成交;門市的成交還算不到(要 POS 或發票資料),線上撈回幾元只是一部分。' },
    consult: { name: '課程／諮詢', hint: '成交不在線上,不要用撈回幾元判斷;看一個詢問花多少,再請客戶回報幾個是認真的。' },
    season:  { name: '季節商品', hint: '要跟去年同一段和天氣比。淡季差不算廣告壞;變天前才是加飼料的時機。' },
    gift:    { name: '節慶禮盒', hint: '先看離節日還有幾天、出貨截止日是哪天。節後下滑是正常的。' },
    lowp:    { name: '低單價', hint: '一包才一百多,重點是一單買幾件、會不會回來買;只看單次成本會看錯。' },
    local:   { name: '餐廳／在地', hint: '先看是不是打到附近的人、一個詢問或訂位花多少;撈回幾元通常算不出來。' },
    health:  { name: '保健品', hint: '先到 Meta 事件管理工具看網站被歸到哪一類;被歸到健康類,購買資料可能傳不回來,要以真實訂單為準。' }
  };
  function typeOf(d) {
    var cfg = M.state.cfg || {}, t = cfg['biz_' + d.brand];
    if (TYPES[t]) return t;
    var old = cfg['type_' + d.brand];                     // 以前在最下面「大品牌 5 件事」選過的,先沿用
    if (TYPES[old]) return old;
    return M.goal && M.goal(d) !== 'purchase' ? 'consult' : 'ec';
  }

  //  跑完的 7 天 vs 再前 7 天(days 固定 28 天;今天還沒跑完,不算)
  function weeks(d, today) {
    var days = (d.days || []).filter(function (x) { return x.date && x.date < today; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (days.length < 14) return null;
    var sum = function (arr) {
      var s = { spend: 0, pur: 0, rev: 0, imp: 0, clk: 0, atc: 0, n: arr.length, from: arr[0].date, to: arr[arr.length - 1].date };
      arr.forEach(function (x) {
        s.spend += x.spend || 0; s.pur += x.purchases || 0; s.imp += x.impressions || 0; s.atc += x.addToCart || 0;
        s.rev += (x.revenue != null ? x.revenue : (x.roas || 0) * (x.spend || 0));
        s.clk += (x.linkClicks != null ? x.linkClicks : (x.ctr || 0) / 100 * (x.impressions || 0));
      });
      s.roas = s.spend ? s.rev / s.spend : 0; s.cpa = s.pur ? s.spend / s.pur : 0; s.aov = s.pur ? s.rev / s.pur : 0;
      s.cpm = s.imp ? s.spend / s.imp * 1000 : 0; s.ctr = s.imp ? s.clk / s.imp * 100 : 0; s.cvr = s.clk ? s.pur / s.clk * 100 : 0;
      return s;
    };
    return { cur: sum(days.slice(-7)), prev: sum(days.slice(-14, -7)), days: days };
  }
  //  變好變差的字(higherBetter:越高越好)。差 3% 以內算差不多
  function word(cur, prev, higherBetter) {
    if (!(prev > 0) || !(cur > 0)) return { w: '還看不出來', p: 0 };
    var p = (cur - prev) / prev, g = higherBetter ? p : -p;
    return { p: p, w: g >= 0.1 ? '比前一週好' : g >= 0.03 ? '比前一週好一點' : g > -0.03 ? '跟前一週差不多' : g > -0.1 ? '比前一週差一點' : '比前一週差' };
  }
  function tag(p, higherBetter) {
    if (Math.abs(p) < 0.03) return '差不多';
    return ((p > 0) === !!higherBetter) ? '變好' : '變差';
  }

  //  剛大改過(近 3 天:新開活動、加／換素材、預算一次動超過 20%)→ 先不動
  function guard(log, today) {
    if (!log) return null;
    var since = addD(today, -2), by = {};
    log.forEach(function (x) {
      if (!x || !x.date || x.date < since || x.date > today) return;
      var o = by[x.date] || (by[x.date] = { created: 0, creative: 0, bud: 0 });
      if (/^create_campaign/.test(x.event)) o.created++;
      else if (/^create_ad$|creative/.test(x.event)) o.creative++;
      else if (/budget/.test(x.event) && !/scheduling_state|toggle/.test(x.event) && x.pct != null && Math.abs(x.pct) > 20) o.bud++;
    });
    var ds = Object.keys(by).filter(function (k) { var o = by[k]; return o.created || o.creative || o.bud; }).sort();
    if (!ds.length) return null;
    var last = ds[ds.length - 1], o = by[last], what = [];
    if (o.created) what.push('新開活動');
    if (o.creative) what.push('加／換素材 ' + o.creative + ' 則');
    if (o.bud) what.push('預算一次動超過兩成');
    return { date: last, what: what.join('、'), until: addD(last, 3) };
  }

  //  吃最多飼料卻撈最少的活動(用頁面現在選的日期;至少佔 15% 花費才提)
  function drag(d) {
    var by = {}, tot = 0;
    (d.ads || []).forEach(function (a) { var o = by[a.campaign] || (by[a.campaign] = { spend: 0, rev: 0, pur: 0 }); o.spend += a.spend || 0; o.rev += a.revenue || 0; o.pur += a.purchases || 0; tot += a.spend || 0; });
    var best = null;
    Object.keys(by).forEach(function (k) {
      var o = by[k]; if (!tot || o.spend / tot < 0.15) return;
      o.name = k; o.share = o.spend / tot; o.roas = o.spend ? o.rev / o.spend : 0;
      if (!best || o.roas < best.roas) best = o;
    });
    return best;
  }
  function campShort(n) { var m = /【([^】]+)】/.exec(String(n || '')); return m ? m[1] : (String(n || '').length > 18 ? String(n).slice(0, 18) + '…' : String(n || '')); }

  var recipeLog = null;
  function build(d, now) {
    var today = now.toISOString().slice(0, 10), frac = (now.getUTCHours() * 60 + now.getUTCMinutes()) / 1440;
    var w = weeks(d, today), g = M.goal ? M.goal(d) : 'purchase', W = (M.W && M.W(d)) || { conv: '購買', unit: '單', per: '一單' };
    var ty = typeOf(d), bi = M.brandInfo ? M.brandInfo(d.brand) : null;
    var target = parseFloat((M.state.cfg || {}).roasTarget) || 3;
    var h = '<div class="tp-card">';
    var chips = '<details class="tp-tyd"><summary>生意類型:' + TYPES[ty].name + '(要改點這裡)</summary><div class="tp-types">'
      + Object.keys(TYPES).map(function (k) { return '<button type="button" class="tp-ty' + (k === ty ? ' on' : '') + '" data-tp="' + k + '"' + (k === ty ? ' aria-pressed="true"' : '') + '>' + TYPES[k].name + '</button>'; }).join('') + '</div></details>';

    var rows = [];
    if (!w) {
      h += '<div class="tp-v">成效:資料還不到 14 天,先不下結論</div>';
    } else {
      var c = w.cur, p = w.prev;
      h += '<div class="tp-stamp">' + esc(d.brandName || '') + '・' + md(c.from) + '–' + md(c.to) + '(跑完的 7 天)比 ' + md(p.from) + '–' + md(p.to) + '・Meta 回報・固定看這 7 天,不跟著上面選的日期變</div>';
      if (g === 'purchase') {
        var thin = (c.pur + p.pur) < 10, wd = word(c.roas, p.roas, true), far = c.roas / target;
        var gap = far >= 1 ? '已達標準' : far >= 0.8 ? '接近標準' : far >= 0.5 ? '離標準還有一段' : '離標準還差一半以上';
        h += '<div class="tp-v">成效:' + (thin ? '單太少,還看不出好壞' : wd.w) + (c.roas > 0 ? ',' + gap : '') + '</div>';
        h += '<div class="tp-n"><span class="tp-tag">有數據</span>撒飼料 <b>' + wan(c.spend) + '</b>　Meta 說撈回 <b>' + wan(c.rev) + '</b>　撒 1 元撈回 <b>' + c.roas.toFixed(2) + '</b> 元(前一週 ' + p.roas.toFixed(2) + ' 元,標準 ' + target.toFixed(target % 1 ? 1 : 0) + ' 元)　<b>' + num(c.pur) + '</b> 單</div>';
        rows.push(['釣一條花多少', num(p.cpa) + ' → ' + num(c.cpa) + ' 元', p.cpa && c.cpa ? tag((c.cpa - p.cpa) / p.cpa, false) : '還看不出來']);
        rows.push(['一條魚多大', '一單平均 ' + num(p.aov) + ' → ' + num(c.aov) + ' 元', p.aov && c.aov ? tag((c.aov - p.aov) / p.aov, true) : '還看不出來']);
        if (c.clk > 0 && p.clk > 0) rows.push(['點進來會不會買', p.cvr.toFixed(2) + '% → ' + c.cvr.toFixed(2) + '%', tag((c.cvr - p.cvr) / (p.cvr || 1), true)]);
        if (c.imp > 0 && p.imp > 0) {
          rows.push(['撒飼料的價錢', '每千次曝光 ' + num(p.cpm) + ' → ' + num(c.cpm) + ' 元', tag((c.cpm - p.cpm) / (p.cpm || 1), false)]);
          rows.push(['魚游過來看', '點擊率 ' + p.ctr.toFixed(2) + '% → ' + c.ctr.toFixed(2) + '%', tag((c.ctr - p.ctr) / (p.ctr || 1), true)]);
        }
        rows.push(['標準怎麼算', '撒 1 元撈回 ' + target + ' 元 = 釣一條的成本不能超過魚價的' + (target === 3 ? '三分之一' : ' 1/' + target) + ':現在一單 ' + num(c.aov) + ' 元,成本要在 ' + num(c.aov / target) + ' 元以內,實際 ' + num(c.cpa) + ' 元', c.cpa && c.cpa <= c.aov / target ? '有達到' : '還沒達到']);
        var dg = drag(d), rg = d.range || {};
        if (dg && dg.roas < (d.totals && d.totals.roas || 0) * 0.85) rows.push(['是誰在拖', md(rg.since) + '–' + md(rg.until) + ':「' + esc(campShort(dg.name)) + '」吃掉 ' + Math.round(dg.share * 100) + '% 的飼料,撒 1 元只撈回 ' + dg.roas.toFixed(2) + ' 元(' + dg.pur + ' 單)', '先看這個']);
      } else {
        var wc = word(c.cpa, p.cpa, false);
        h += '<div class="tp-v">成效:' + ((c.pur + p.pur) < 10 ? W.conv + '太少,還看不出好壞' : wc.w) + '</div>';
        h += '<div class="tp-n"><span class="tp-tag">有數據</span>撒飼料 <b>' + wan(c.spend) + '</b>　收到 <b>' + num(c.pur) + '</b> ' + W.unit + W.conv + '　' + W.per + '花 <b>' + num(c.cpa) + '</b> 元(前一週 ' + num(p.cpa) + ' 元)</div>';
        var cap = M.cap ? M.cap(d) : 0;
        rows.push([W.per + '最多能花多少', cap > 0 ? '照你填的單價和成交率,' + W.per + '最多 ' + num(cap) + ' 元;現在 ' + num(c.cpa) + ' 元' : '還沒填單價和成交率(總覽右上角),所以只知道變貴變便宜', cap > 0 ? (c.cpa <= cap ? '划算' : '太貴') : '還看不出來']);
        if (c.imp > 0 && p.imp > 0) {
          rows.push(['撒飼料的價錢', '每千次曝光 ' + num(p.cpm) + ' → ' + num(c.cpm) + ' 元', tag((c.cpm - p.cpm) / (p.cpm || 1), false)]);
          rows.push(['魚游過來看', '點擊率 ' + p.ctr.toFixed(2) + '% → ' + c.ctr.toFixed(2) + '%', tag((c.ctr - p.ctr) / (p.ctr || 1), true)]);
        }
      }
    }

    //  今天做什麼
    var acts = [];
    try { if (g === 'purchase' && window.MON_NEXT && window.MON_NEXT._t) acts = window.MON_NEXT._t.adActions(d, frac) || []; } catch (e) { acts = []; }
    var gd = guard(recipeLog, today), urgent = acts.filter(function (a) { return a.pri === 1; })[0];
    //  v1.2 全頁只有這裡講「今天做什麼」:活動層(預算)來自 monitor-next,廣告層來自逐支廣告的多線索判斷(monitor-deep),合成一張單子
    var DP = window.MON_DEEP, dres = null, dbusy = false;
    try { dres = DP && DP.result ? DP.result() : null; dbusy = !!(DP && DP.busy && DP.busy()); } catch (e) { dres = null; }
    var hold = gd && gd.until >= today, todo = [];
    function sc(t) { return strip(t).replace(/^(【[^】]+】)[^:]*:/, '$1:'); }      // 活動名只留【】裡那段,手機才不會一行都是名字
    if (urgent) todo.push({ who: '同事', what: strip(urgent.what), why: strip(urgent.why) });
    var dacts = dres ? dres.ads.filter(function (o) { return o.verdict.tone === 'act'; }).sort(function (a, b) { return b.c.spend - a.c.spend; }) : [];
    if (hold) {
      todo.push({ who: '同事', what: '先不要動。' + md(gd.date) + ' 剛大改(' + gd.what + '),系統還在探路', why: md(gd.until) + ' 以後再判斷好壞。這幾天不換素材、不開新活動;要加預算一次兩成以內。' + (dacts.length ? '逐支廣告那邊有 ' + dacts.length + ' 支標「要處理」,也等 ' + md(gd.until) + ' 以後再動。' : '') });
    } else {
      acts.forEach(function (a) { if (a.pri === 2) todo.push({ who: '同事', what: sc(a.what), why: strip(a.why) }); });
      dacts.forEach(function (o) { todo.push({ who: o.verdict.who, what: '「' + o.name + '」(' + campShort(o.campaign) + '):' + o.verdict.what, why: o.verdict.ev.join(';') }); });
      acts.forEach(function (a) { if (a.pri === 1 || a.pri === 2) return; if (dres && (a.pri === 3 || a.pri === 4)) return; todo.push({ who: '同事', what: sc(a.what), why: strip(a.why) }); });
    }
    function li(t, i) { return '<div class="tp-todo"><b>' + (i + 1) + '.</b><span class="tp-who">給' + esc(t.who) + '</span>' + esc(t.what) + (t.why ? '<small>' + esc(t.why) + '</small>' : '') + '</div>'; }
    h += '<div class="tp-act"><div class="tp-acth">今天做什麼' + (todo.length ? '(' + todo.length + ' 件)' : '') + '</div>';
    if (!todo.length) h += '<div class="tp-todo">' + (dres || g !== 'purchase' || recipeLog ? '不用動。照現在的數字,沒有非動不可的。' : '變動紀錄還在讀,讀完會再更新。') + '</div>';
    else {
      h += todo.slice(0, 3).map(li).join('');
      if (todo.length > 3) h += '<details class="tp-more"><summary>還有 ' + (todo.length - 3) + ' 件比較不急的</summary>' + todo.slice(3).map(function (t, i) { return li(t, i + 3); }).join('') + '</details>';
    }
    if (!dres) h += '<div class="tp-wait">' + (dbusy ? '正在把每一支廣告的線索對一遍(約 20–60 秒),好了這裡會自動補上。' : '每一支廣告的線索還沒對完,目前只列得出活動層的做法。') + '</div>';
    h += '</div>';

    //  可信度(沒接也留一行)
    h += '<div class="tp-line"><span class="tp-tag">可信度</span>' + (bi && bi.hasSmr
      ? '已接 SMR 小型流量池。上面是 Meta 的說法,會灌水;真實成交看 <a href="https://smr.rabyai.com/" target="_blank" rel="noopener">SMR</a>。'
      : '沒接 SMR 小型流量池,以上只有 Meta 的說法。' + (g === 'purchase' ? '蝦皮、MOMO、私訊下的單不在裡面;在下面「跟真實訂單對帳」每週貼一次訂單數,就知道 Meta 多算幾成。' : '請客戶每週回報:這些' + W.conv + '裡有幾個是認真的、幾個成交。')) + '</div>';
    h += '<div class="tp-line"><span class="tp-tag">' + TYPES[ty].name + '</span>' + TYPES[ty].hint + '</div>';

    if (rows.length) {
      h += '<details class="tp-why"><summary>為什麼?點開看佐證 ▾</summary>'
        + rows.map(function (r) { return '<div class="tp-row"><div class="a">' + r[0] + '</div><div class="b">' + r[1] + '</div><div class="c">' + r[2] + '</div></div>'; }).join('')
        + '<div class="tp-s">每一列都是「前一週 → 這一週」。最後兩天的單 Meta 還在補,數字之後可能再好一點。一個數字不下結論:至少兩列指同一邊才算數。</div></details>';
    }
    h += chips;
    h += '<div class="tp-s">只讀數字,不會動任何廣告或預算。下面每一區收著的是細節:點標題才展開。</div></div>';
    return h;
  }

  //  v1.2 「動過的有沒有效」和「每個活動的漏斗」兩張卡平常收成一行(它們不是折疊區,自己不會收),點了才展開
  var TUCK = { 'mon-next': '⑥ 自己動過什麼,有沒有效｜要跟廠商講的', 'mon-funnel': '④ 哪一段壞了｜每個活動的漏斗' };
  function tuck() {
    Object.keys(TUCK).forEach(function (id) {
      var el = document.getElementById(id); if (!el || !el.parentNode) return;
      if (el.parentNode.className === 'tp-tuck') return;
      var dt = document.createElement('details'); dt.className = 'tp-tuck'; dt.innerHTML = '<summary>' + TUCK[id] + '<span>展開 ▾</span></summary>';
      el.parentNode.insertBefore(dt, el); dt.appendChild(el);
    });
    [].forEach.call(document.querySelectorAll('details.tp-tuck'), function (dt) { if (dt.children.length < 2) dt.remove(); });
  }
  function draw() {
    setTimeout(tuck, 0); setTimeout(tuck, 800);
    var d = M.state && M.state.data, el = document.getElementById('mon-top'), html = '';
    if (d && d.ok !== false) { try { html = build(d, twNow()); } catch (e) { html = ''; if (window.console) console.warn('[monitor-top]', e); } }
    if (!html) { if (el) el.remove(); return; }
    css();
    if (!el) {
      el = document.createElement('div'); el.id = 'mon-top';
      var wrap = document.querySelector('.mn-wrap'); if (!wrap) return;
      var smr = document.getElementById('mnSmr');
      wrap.insertBefore(el, smr && smr.parentNode === wrap ? smr : wrap.firstChild);
      el.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-tp]') : null; if (!b) return;
        var dd = M.state.data; if (!dd) return;
        var p = {}; p['biz_' + dd.brand] = b.getAttribute('data-tp'); M.setCfg(p);
      });
    }
    var open = el.querySelector('details') && el.querySelector('details').open;
    el.innerHTML = html;
    if (open && el.querySelector('details')) el.querySelector('details').open = true;
  }
  M.on('data', draw);
  M.on('brand', function () { recipeLog = null; var el = document.getElementById('mon-top'); if (el) el.remove(); });
  document.addEventListener('mon-deep', function () { draw(); });      // v1.2 逐支廣告判完 → 把「要處理」的補進今天做什麼
  document.addEventListener('mon-recipe', function (e) { recipeLog = (e.detail && e.detail.selfLog) || []; draw(); });
  if (window.MON_RECIPE && window.MON_RECIPE.last) { try { var j0 = window.MON_RECIPE.last(); if (j0) recipeLog = j0.selfLog || []; } catch (_) {} }
  if (M.state && M.state.data) draw();
  window.MON_TOP = { version: 'monitor-top v1.2', draw: draw, _t: { weeks: weeks, word: word, guard: guard, drag: drag, build: build } };
})();

/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-top.js · v1.3(2026-12-25)開頭一句結論(v1.3:字改成圖——大數字＋漲跌、28 天走勢圖(標準線、哪天大改過)、魚池圖;v1.2:全頁只有這裡講「今天做什麼」,活動層＋逐支廣告合成一張單子;生意類型收成一行;v1.1:生意類型加門市＋網購、餐廳／在地,全頁只在這裡選;標明固定看 7 天;列出 7 關)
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
    + '.tp-q{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 22px;margin:4px 0 6px}'
    + '.tp-qm{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.tp-qm small{font-size:13px;color:#d6d6e2}.tp-qm b{font-size:44px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums}.tp-qm span{font-size:15px;font-weight:800}'
    + '.tp-qs{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:13px;color:#d6d6e2}.tp-qs b{font-size:16px;color:#fff;font-variant-numeric:tabular-nums}'
    + '.tp-fig{margin:8px 0 4px;padding:8px 10px 6px;border:1px solid rgba(255,255,255,.2);border-radius:10px}'
    + '.tp-chart{display:block;width:100%;height:auto}.tp-chart text{font-family:inherit;fill:#fff}.tp-chart .t0{font-size:17px;font-weight:800}.tp-chart .t1{font-size:13px;font-weight:700}.tp-chart .t2{font-size:12px;fill:#c8c8d8}'
    + '.tp-cap{font-size:12px;color:#c8c8d8;line-height:1.6;margin-top:2px}.tp-cap b{color:#fff}'
    + '@keyframes tpBlink{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,0),0 0 0 3px rgba(255,255,255,.25)}50%{box-shadow:0 0 0 5px rgba(255,255,255,.95),0 0 22px 6px rgba(255,255,255,.55)}}'
    + '.tp-alert{animation:tpBlink 1.1s ease-in-out infinite}'
    + '@keyframes tpTxt{0%,100%{opacity:1}50%{opacity:.25}}.tp-chart .bk{animation:tpTxt 1.1s ease-in-out infinite}'
    + '@media (prefers-reduced-motion:reduce){.tp-alert{animation:none;box-shadow:0 0 0 4px #fff}.tp-chart .bk{animation:none}}'
    + '.tp-acth{font-size:13px;font-weight:800;color:#444;margin-bottom:2px}'
    + '.tp-todo{padding:7px 0;border-top:1px solid rgba(0,0,0,.12);font-size:15.5px;font-weight:800;line-height:1.6}.tp-acth + .tp-todo{border-top:0}'
    + '.tp-todo b{margin-right:6px}.tp-todo small{display:block;font-size:12.5px;font-weight:400;color:#333;margin-top:2px}'
    + '.tp-who{display:inline-block;font-size:11.5px;font-weight:700;padding:0 7px;margin-right:6px;border:1px solid #111;border-radius:6px;white-space:nowrap;color:#111;background:#fff}'
    + '.tp-more summary{cursor:pointer;min-height:36px;line-height:36px;font-size:13px;font-weight:700}'
    + '.tp-wait{font-size:12.5px;font-weight:400;color:#333;margin-top:4px}'
    + '.tp-tuck{margin:0 0 10px;border:1px solid rgba(255,255,255,.16);border-radius:12px;background:rgba(255,255,255,.02)}'
    + '.tp-tuck>summary{cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:48px;padding:6px 14px;font-size:14px;font-weight:700;color:#fff;list-style:none}.tp-tuck>summary::-webkit-details-marker{display:none}'
    + '.tp-tuck>summary span{font-size:12px;font-weight:400;color:#c8c8d8;white-space:nowrap}.tp-tuck[open]>summary span{visibility:hidden}.tp-tuck>div{margin:0 10px 10px}'
    + '.tp-pzn{font-size:12px;color:#c8c8d8;margin:0 0 8px}.tp-tyd{margin-top:8px}.tp-tyd summary{cursor:pointer;font-size:12px;color:#c8c8d8;min-height:32px;line-height:32px}'
    + '@media(max-width:640px){.tp-card{padding:14px 13px;display:flex;flex-direction:column}.tp-card>*{order:5}.tp-card>.tp-stamp{order:0;font-size:11px}.tp-card>.tp-v{order:1}.tp-card>.tp-q{order:2}.tp-card>.tp-act{order:3}.tp-card>.tp-fig{order:4}.tp-cap{display:none}.tp-fig{padding:6px 6px 2px;margin:6px 0 2px}.tp-v{font-size:20px}.tp-n{font-size:14px}.tp-n b{font-size:16px}.tp-ty{min-height:44px}.tp-row .a{flex:1 1 100%}.tp-qm b{font-size:40px}.tp-chart .t0{font-size:15px}.tp-chart .t1{font-size:12px}.tp-chart .t2{font-size:11.5px}.tp-cap{font-size:12.5px}.tp-todo{font-size:15px}.tp-todo small{font-size:13px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.tp-stamp{font-size:11px}.tp-line{font-size:13px}.tp-tyd summary,.tp-more summary{min-height:44px;line-height:44px}}';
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
  //  v1.7 私訊型:錢有沒有花在沒有教室的地區。只用「花費在哪個縣市」(Meta 不給各縣市的私訊數)。日報也呼叫這一支,所以兩邊寫的一樣
  var ZONE = { '北部': ['Taipei', 'New Taipei', 'Keelung', 'Taoyuan', 'Hsinchu', 'Yilan'], '中部': ['Miaoli', 'Taichung', 'Changhua', 'Nantou', 'Yunlin'], '南部': ['Chiayi', 'Tainan', 'Kaohsiung', 'Pingtung'], '東部和離島': ['Hualien', 'Taitung', 'Penghu', 'Kinmen', 'Lienchiang'] };
  var ZH = { Taipei: '台北', 'New Taipei': '新北', Keelung: '基隆', Taoyuan: '桃園', Hsinchu: '新竹', Yilan: '宜蘭', Miaoli: '苗栗', Taichung: '台中', Changhua: '彰化', Nantou: '南投', Yunlin: '雲林', Chiayi: '嘉義', Tainan: '台南', Kaohsiung: '高雄', Pingtung: '屏東', Hualien: '花蓮', Taitung: '台東', Penghu: '澎湖', Kinmen: '金門', Lienchiang: '連江' };
  //  v2.0 帳號全貌(來自逐支廣告那一包,期間跟上面選的日期一樣):門市單分開講、結帳那一關漏多少
  //  回 { rows:[[標題,數字,評語]], todo:null|{who,what,why} };沒資料回 null
  function wholeInfo(wh, rangeText) {
    if (!wh || !(wh.spend > 0)) return null;
    var rows = [], todo = null, per = rangeText ? '(' + rangeText + ')' : '';
    if (wh.offN > 0 && wh.offV > 0) {
      var on = wh.rev / wh.spend, all = (wh.rev + wh.offV) / wh.spend;
      rows.push(['只算網站 和 連門市一起算' + per, '網站 ' + num(wh.buy) + ' 單、撈回 ' + on.toFixed(2) + ' 元;加上門市回傳的 ' + num(wh.offN) + ' 單(' + wan(wh.offV) + ')是 ' + all.toFixed(2) + ' 元。Meta 後台顯示的是加在一起的',
        '判斷只用網站單']);
    }
    if (wh.lc > 0 && wh.lpv > 0 && wh.atc > 0 && wh.ic > 0) {
      var a = wh.lpv / wh.lc, b = wh.atc / wh.lpv, c = wh.ic / wh.atc, e = wh.buy / wh.ic;
      rows.push(['從點擊到買完,每一關剩多少' + per, '點了 ' + num(wh.lc) + ' → 真的進站 ' + Math.round(a * 100) + '% → 加購物車 ' + (b * 100).toFixed(1) + '% → 開始結帳 ' + Math.round(c * 100) + '% → 買完 ' + Math.round(e * 100) + '%',
        e < 0.35 && wh.ic >= 100 ? '最大的洞在結帳' : a < 0.7 ? '很多人點了沒進站' : '沒有特別漏的一關']);
      if (e < 0.35 && wh.ic >= 100) {
        todo = { who: '廠商', what: '開始結帳的人只有 ' + Math.round(e * 100) + '% 買完,其他 ' + Math.round((1 - e) * 100) + '% 中途走掉:請檢查結帳頁——運費什麼時候才看到、付款和取貨方式夠不夠、要不要先註冊、手機上好不好填',
          why: num(wh.ic) + ' 人開始結帳,只成交 ' + num(wh.buy) + ' 單' + per + '。' + (a >= 0.7 ? '點了有 ' + Math.round(a * 100) + '% 真的進站,廣告帶人沒問題;' : '') + '這一關補起來,每一支廣告的成績都會一起變好' };
      }
    }
    return rows.length || todo ? { rows: rows, todo: todo } : null;
  }
  function geoTodo(regions, zones) {
    if (!regions || !regions.length || !zones || !zones.length) return null;
    var tot = 0, out = 0, by = {};
    regions.forEach(function (x) {
      var s = (x.cur || x).spend || 0, n = String(x.name || x.key || '').replace(/ (City|County)$/, ''); tot += s;
      if (s > 0 && zones.some(function (z) { return (ZONE[z] || []).indexOf(n) >= 0; })) { out += s; by[n] = (by[n] || 0) + s; }
    });
    if (!(tot > 0) || out / tot < 0.1) return null;
    var top = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).slice(0, 3).map(function (n) { return (ZH[n] || n) + ' ' + Math.round(by[n] / tot * 100) + '%'; });
    return { who: '同事', share: out / tot, what: '有 ' + Math.round(out / tot * 100) + '% 的錢花在沒有教室的' + zones.join('、') + '(' + top.join('、') + '):把投放地區收到有教室的縣市',
      why: '這段期間約 NT$' + num(out) + ' 花在那裡;那邊來的私訊再便宜,人也到不了教室。Meta 不給各縣市的私訊數,這裡只看得到錢花在哪' };
  }
  //  v1.8 私訊型:新客還是舊客(老闆 12/26 要看)。Meta 有給「新的對話」數;差額 = 以前就聊過的人又被廣告帶回來。日報也呼叫這一支
  function repeatInfo(d, from, to) {
    var all = 0, nw = 0;
    (d.days || []).forEach(function (x) { if (x.date >= from && x.date <= to) { all += x.messages || 0; nw += Math.min(x.messages || 0, x.newContacts || 0); } });
    if (all < 20) return null;
    var old = all - nw, share = old / all;
    var o = { all: all, nw: nw, old: old, share: share, text: num(all) + ' 則私訊裡,第一次來的 ' + num(nw) + ' 則(' + Math.round((1 - share) * 100) + '%),以前就聊過的 ' + num(old) + ' 則', todo: null };
    if (share >= 0.3) o.todo = { who: '同事', what: '有 ' + Math.round(share * 100) + '% 的私訊是以前就聊過的人:廣告受眾排除「已經私訊過粉專的人」,把錢留給新客', why: o.text + '。舊客再私訊不用靠廣告;這是 Meta 回報的「新的對話」數算的' };
    return o;
  }
  var geoRows = {};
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
        var dlt = c.roas - p.roas;
        h += '<div class="tp-q"><div class="tp-qm"><small>撒 1 元撈回</small><b>' + c.roas.toFixed(2) + '</b><span>' + (Math.abs(dlt) < 0.005 ? '＝ 跟前一週一樣' : (dlt > 0 ? '▲ 比前一週多 ' : '▼ 比前一週少 ') + Math.abs(dlt).toFixed(2)) + '</span></div>'
          + '<div class="tp-qs"><span>標準 <b>' + target.toFixed(target % 1 ? 1 : 0) + '</b></span><span>撒飼料 <b>' + wan(c.spend) + '</b></span><span>Meta 說撈回 <b>' + wan(c.rev) + '</b></span><span><b>' + num(c.pur) + '</b> 單</span></div></div>';
        h += chart(w, recipeLog, true, target, '單') + pond(c, p, true, W);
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
        var dl2 = c.cpa - p.cpa;
        h += '<div class="tp-q"><div class="tp-qm"><small>' + W.per + '花</small><b>' + num(c.cpa) + '</b><span>' + (!(p.cpa > 0) || Math.abs(dl2) < 1 ? '＝ 跟前一週一樣' : (dl2 < 0 ? '▼ 比前一週便宜 ' : '▲ 比前一週貴 ') + num(Math.abs(dl2)) + ' 元') + '</span></div>'
          + '<div class="tp-qs"><span>撒飼料 <b>' + wan(c.spend) + '</b></span><span>收到 <b>' + num(c.pur) + '</b> ' + W.unit + W.conv + '</span></div></div>';
        h += chart(w, recipeLog, false, 0, W.unit) + pond(c, p, false, W);
        var rp = g === 'message' ? repeatInfo(d, c.from, c.to) : null;
        if (rp) rows.push(['新客還是舊客', '這 7 天 ' + rp.text, rp.share >= 0.3 ? '舊客偏多' : '新客為主']);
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
    var hold = gd && gd.until >= today, todo = [], todoTail = null;
    function sc(t) { return strip(t).replace(/^(【[^】]+】)[^:]*:/, '$1:'); }      // 活動名只留【】裡那段,手機才不會一行都是名字
    if (urgent) todo.push({ who: '同事', what: strip(urgent.what), why: strip(urgent.why) });
    var dacts = dres ? dres.ads.filter(function (o) { return o.verdict.tone === 'act'; }).sort(function (a, b) { return b.c.spend - a.c.spend; }) : [];
    var gz = null; try { gz = g !== 'purchase' && M.noRoom ? geoTodo(geoRows[d.brand], M.noRoom(d)) : null; } catch (e) { gz = null; }
    if (gz && !hold) todo.push(gz);
    var rp2 = null; try { rp2 = g === 'message' && w ? repeatInfo(d, w.cur.from, w.cur.to) : null; } catch (e) { rp2 = null; }
    if (rp2 && rp2.todo && !hold) todo.push(rp2.todo);
    var wi = null; try { wi = g === 'purchase' && dres && dres.whole ? wholeInfo(dres.whole, rangeText(d)) : null; } catch (e) { wi = null; }
    if (wi) { wi.rows.forEach(function (r) { rows.push(r); }); if (wi.todo && !hold) todoTail = wi.todo; }
    if (hold) {
      todo.push({ who: '同事', what: '先不要動。' + md(gd.date) + ' 剛大改(' + gd.what + '),系統還在探路', why: md(gd.until) + ' 以後再判斷好壞。這幾天不換素材、不開新活動;要加預算一次兩成以內。' + (dacts.length ? '逐支廣告那邊有 ' + dacts.length + ' 支標「要處理」,也等 ' + md(gd.until) + ' 以後再動。' : '') });
    } else {
      acts.forEach(function (a) { if (a.pri === 2) todo.push({ who: '同事', what: sc(a.what), why: strip(a.why) }); });
      dacts.forEach(function (o) { todo.push({ who: o.verdict.who, what: '「' + o.name + '」(' + campShort(o.campaign) + '):' + o.verdict.what, why: o.verdict.ev.join(';') }); });
      //  v2.1 全局那一區(monitor-whole)找到的:掉了還加錢、最拖的素材、花得多又不划算的年齡／版位／時段
      try { var WH = window.MON_WHOLE && window.MON_WHOLE.result ? window.MON_WHOLE.result() : null; if (WH && (WH.todosTop || WH.todos)) (WH.todosTop || WH.todos).forEach(function (x) { todo.push(x); }); } catch (e) {}
      acts.forEach(function (a) { if (a.pri === 1 || a.pri === 2) return; if (dres && (a.pri === 3 || a.pri === 4)) return; todo.push({ who: '同事', what: sc(a.what), why: strip(a.why) }); });
    }
    if (todoTail) todo.splice(Math.min(todo.length, 1), 0, todoTail);      // 結帳流失排第 2:第 1 仍是今天最急的廣告動作
    function li(t, i) { return '<div class="tp-todo"><b>' + (i + 1) + '.</b><span class="tp-who">給' + esc(t.who) + '</span>' + esc(t.what) + (t.why ? '<small>' + esc(t.why) + '</small>' : '') + '</div>'; }
    h += '<div class="tp-act' + (todo.length && !hold ? ' tp-alert' : '') + '"><div class="tp-acth">' + (todo.length && !hold ? '⚠ ' : '') + '今天做什麼' + (todo.length ? '(' + todo.length + ' 件)' : '') + '</div>';
    if (!todo.length) h += '<div class="tp-todo">' + (!dres && dbusy ? '還在看。每一支廣告的線索正在對,好了這裡會列出來。' : dres || g !== 'purchase' || recipeLog ? '不用動。照現在的數字,沒有非動不可的。' : '變動紀錄還在讀,讀完會再更新。') + '</div>';
    else {
      var show = narrow() ? 2 : 3;       // v1.5 手機先列 2 件
      h += todo.slice(0, show).map(li).join('');
      if (todo.length > show) h += '<details class="tp-more"><summary>還有 ' + (todo.length - show) + ' 件' + (narrow() ? '' : '比較不急的') + '</summary>' + todo.slice(show).map(function (t, i) { return li(t, i + show); }).join('') + '</details>';
    }
    if (!dres && todo.length) h += '<div class="tp-wait">' + (dbusy ? '正在把每一支廣告的線索對一遍(約 20–60 秒),好了這裡會自動補上。' : '每一支廣告的線索還沒對完,目前只列得出活動層的做法。') + '</div>';
    h += '</div>';

    //  可信度(沒接也留一行)
    h += '<div class="tp-line"><span class="tp-tag">可信度</span>' + (bi && bi.hasSmr
      ? '已接 SMR 小型流量池。上面是 Meta 的說法,會灌水;真實成交看 <a href="https://smr.rabyai.com/" target="_blank" rel="noopener">SMR</a>。'
      : '沒接 SMR 小型流量池,以上只有 Meta 的說法。' + (g === 'purchase' ? '蝦皮、MOMO、私訊下的單不在裡面;在下面「跟真實訂單對帳」每週貼一次訂單數,就知道 Meta 多算幾成。' : '請客戶每週回報:這些' + W.conv + '裡有幾個是認真的、幾個成交。')) + '</div>';
    rows.push(['這種生意先看什麼', TYPES[ty].hint, TYPES[ty].name]);

    if (rows.length) {
      h += '<details class="tp-why"><summary>為什麼?點開看佐證 ▾</summary>'
        + rows.map(function (r) { return '<div class="tp-row"><div class="a">' + r[0] + '</div><div class="b">' + r[1] + '</div><div class="c">' + r[2] + '</div></div>'; }).join('')
        + '<div class="tp-s">每一列都是「前一週 → 這一週」。最後兩天的單 Meta 還在補,數字之後可能再好一點。一個數字不下結論:至少兩列指同一邊才算數。</div></details>';
    }
    h += chips;
    //  v1.9 私訊／名單型:教室在哪幾區(老闆自己點;存後端,日報也讀這份)。狀態寫字,不靠顏色
    if (g !== 'purchase' && M.place && M.PLACE_ZONES) {
      var pl = M.place(d), nr = M.noRoom(d), has = M.rooms(d) || [], setYet = has.length > 0;
      h += '<details class="tp-tyd"><summary>教室在哪裡:' + (setYet ? has.join('、') : '還沒設定') + '(要改點這裡)</summary><div class="tp-types">'
        + M.PLACE_ZONES.map(function (z) { var on = setYet && has.indexOf(z) >= 0; return '<button type="button" class="tp-ty' + (on ? ' on' : '') + '" data-pz="' + z + '"' + (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + (on ? '✓ ' : '') + z + '</button>'; }).join('')
        + '</div><div class="tp-pzn" id="tpPzNote">' + (!pl.ready ? '讀取設定中…' : !pl.ok ? '後端還沒更新,這裡點了還存不了;現在用的是預設。' : !pl.canEdit ? '只有老闆本人的帳號可以改。' : '打勾的是有教室的地區,可以點好幾個。' + (setYet ? (nr.length ? '現在算沒教室的:' + nr.join('、') + ';錢花到那裡,上面會提醒收地區。' : '四區都有教室,不會提醒收地區。') : '還沒設定,所以不會提醒收地區。')) + '</div></details>';
    }
    h += '<div class="tp-s">只讀數字,不會動任何廣告或預算。下面每一區收著的是細節:點標題才展開。</div></div>';
    return h;
  }

  // ── v1.3 圖:把這裡當股票看 ──────────────────────────────────
  //  走勢圖:每天的數字(細線)＋ 7 天平均(粗線)＋ 標準線(虛線)＋ 哪天大改過(▲)。顏色只用白,靠線型和字分辨(老闆色盲)
  function narrow() { try { return (window.innerWidth || 1000) < 640; } catch (e) { return false; } }
  function bigDays(log) {
    var by = {}; (log || []).forEach(function (x) {
      if (!x || !x.date) return;
      if (/^create_campaign/.test(x.event) || /^create_ad$|creative/.test(x.event) || (/budget/.test(x.event) && !/scheduling_state|toggle/.test(x.event) && x.pct != null && Math.abs(x.pct) > 20)) by[x.date] = 1;
    });
    return by;
  }
  function chart(w, log, sales, target, unit) {
    var ds = w.days, n = ds.length; if (n < 8) return '';
    var val = function (sp, rv, pu) { return sales ? (sp > 0 ? rv / sp : 0) : (pu > 0 ? sp / pu : 0); };
    var daily = [], roll = [];
    ds.forEach(function (x, i) {
      var rv = x.revenue != null ? x.revenue : (x.roas || 0) * (x.spend || 0);
      daily.push(val(x.spend || 0, rv, x.purchases || 0));
      if (i >= 6) { var sp = 0, r2 = 0, pu = 0; for (var k = i - 6; k <= i; k++) { sp += ds[k].spend || 0; pu += ds[k].purchases || 0; r2 += ds[k].revenue != null ? ds[k].revenue : (ds[k].roas || 0) * (ds[k].spend || 0); } roll.push(val(sp, r2, pu)); } else roll.push(null);
    });
    var mx = 0; roll.forEach(function (v) { if (v > mx) mx = v; }); if (sales) mx = Math.max(mx, target); mx = mx * 1.25 || 1;
    var nar = narrow(), W = nar ? 360 : 600, H = nar ? 190 : 170, L = 8, R = nar ? 62 : 70, T = 22, B = 30, pw = W - L - R, ph = H - T - B;
    var X = function (i) { return L + pw * i / (n - 1); }, Y = function (v) { return T + ph * (1 - Math.min(v, mx) / mx); };
    var f1 = function (v) { return sales ? v.toFixed(2) : num(v); };
    var s = '<svg class="tp-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="近 ' + n + ' 天走勢">';
    //  前 7 天、這 7 天兩塊底
    var a0 = X(n - 14) - 4, a1 = X(n - 7) - pw / (n - 1) / 2, a2 = X(n - 1) + 4;
    s += '<rect x="' + a0 + '" y="' + T + '" width="' + (a1 - a0) + '" height="' + ph + '" fill="rgba(255,255,255,.05)"/><rect x="' + a1 + '" y="' + T + '" width="' + (a2 - a1) + '" height="' + ph + '" fill="rgba(255,255,255,.13)"/>';
    s += '<text x="' + ((a0 + a1) / 2) + '" y="' + (T - 7) + '" text-anchor="middle" class="t2">前 7 天</text><text x="' + ((a1 + a2) / 2) + '" y="' + (T - 7) + '" text-anchor="middle" class="t1">這 7 天</text>';
    if (sales) s += '<line x1="' + L + '" x2="' + (W - R + 4) + '" y1="' + Y(target) + '" y2="' + Y(target) + '" stroke="#fff" stroke-width="1.5" stroke-dasharray="7 5"/><text x="' + (W - R + 8) + '" y="' + (Y(target) + 4) + '" class="t1">標準 ' + target + '</text>';
    var pd = daily.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
    s += '<polyline points="' + pd + '" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="1"/>';
    var pr = []; roll.forEach(function (v, i) { if (v != null) pr.push(X(i).toFixed(1) + ',' + Y(v).toFixed(1)); });
    s += '<polyline points="' + pr.join(' ') + '" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    var lastV = roll[n - 1], ly = Y(lastV), ty = sales && Math.abs(ly - Y(target)) < 14 ? ly + (ly > Y(target) ? 16 : -10) : ly + 4;
    s += '<circle cx="' + X(n - 1) + '" cy="' + ly + '" r="5" fill="#fff"/><text x="' + (W - R + 8) + '" y="' + ty + '" class="t0">' + f1(lastV) + '</text>';
    //  哪天大改過
    var big = bigDays(log), nb = 0;
    ds.forEach(function (x, i) { if (!big[x.date]) return; nb++; var xx = X(i), yy = H - B + 4; s += '<path d="M' + xx + ' ' + yy + ' l-5 9 h10 z" fill="#fff"/><line x1="' + xx + '" x2="' + xx + '" y1="' + T + '" y2="' + (H - B) + '" stroke="rgba(255,255,255,.3)" stroke-width="1" stroke-dasharray="2 4"/>'; });
    s += '<text x="' + L + '" y="' + (H - 4) + '" class="t2">' + md(ds[0].date) + '</text><text x="' + X(n - 1) + '" y="' + (H - 4) + '" text-anchor="end" class="t2">' + md(ds[n - 1].date) + '</text></svg>';
    return '<div class="tp-fig">' + s + '<div class="tp-cap">粗線 = 7 天平均的「' + (sales ? '撒 1 元撈回幾元' : '一' + unit + '花多少(越低越好)') + '」,細線 = 每天。' + (sales ? '虛線 = 標準。' : '') + (nb ? '▲ = 那天大改過(新活動、換素材、預算改超過兩成)。' : (log ? '這段期間沒有大改。' : '')) + '</div></div>';
  }
  //  魚池圖:看到 → 游過來 → 咬餌 → 釣起來,河道越來越窄;每一段寫「幾個裡留下幾個」和比前一週變好變差
  function pond(c, p, sales, W_) {
    var st = [['看到', c.imp, p.imp], ['游過來(點擊)', c.clk, p.clk]];
    if (sales && c.atc > 0) st.push(['咬餌(加購)', c.atc, p.atc]);
    st.push([sales ? '釣起來(成交)' : '收到' + W_.conv, c.pur, p.pur]);
    if (!(c.imp > 0) || !(c.clk > 0)) return '';
    var nar = narrow(), n = st.length, W = nar ? 360 : 600, H = 150, pad = nar ? 40 : 46, step = (W - pad * 2) / (n - 1), mid = 62;
    var hh = st.map(function (x) { return 8 + 54 * Math.log(1 + x[1]) / Math.log(1 + st[0][1]); });
    var top = [], bot = []; st.forEach(function (x, i) { var xx = pad + step * i; top.push(xx + ',' + (mid - hh[i] / 2)); bot.unshift(xx + ',' + (mid + hh[i] / 2)); });
    var IC = window.MON_ICON, T = IC ? 34 : 0, icn = ['feed', 'fish'].concat(st.length > 3 ? ['bite'] : []).concat(['catch']);   // v1.6 每一站上面一個圖示(同一套線條)
    var s = '<svg class="tp-chart" viewBox="0 0 ' + W + ' ' + (H + T) + '" role="img" aria-label="魚池漏斗"><g transform="translate(0,' + T + ')"><polygon points="' + top.concat(bot).join(' ') + '" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="1.5"/>';
    var worst = -1, wv = -0.1;
    var rates = st.map(function (x, i) { if (!i) return null; var rc = st[i - 1][1] > 0 ? x[1] / st[i - 1][1] : 0, rp = st[i - 1][2] > 0 ? x[2] / st[i - 1][2] : 0, ch = rp > 0 ? (rc - rp) / rp : 0; if (ch < wv) { wv = ch; worst = i; } return { rc: rc, ch: ch, ok: rp > 0 }; });
    if (IC && IC.gauge) {                                    // v1.6 太空儀表:每一站一個圈,亮線 = 這一段留下的比例跟前一週比
      var gs = st.map(function (x, i) {
        var r = rates[i], per = r && r.rc > 0 ? Math.round(1 / r.rc) : 0;
        return IC.gauge({ n: icn[i], t: nar ? x[0].replace(/\(.*/, '') : x[0], v: x[1] >= 10000 ? (Math.round(x[1] / 1000) / 10) + ' 萬' : num(x[1]),
          e1: r ? (per >= 2 ? (nar ? num(per) + ' 留 1' : '每 ' + num(per) + ' 個留 1 個') : Math.round(r.rc * 100) + '% 留下') : '',
          e: r && r.ok ? (Math.abs(r.ch) < 0.03 ? (nar ? '持平' : '跟前一週差不多') : (r.ch > 0 ? (nar ? '▲ 好 ' : '▲ 比前一週好 ') : (nar ? '▼ 差 ' : '▼ 比前一週差 ')) + Math.round(Math.abs(r.ch) * 100) + '%') : '',
          a: r && r.ok ? Math.min(1, 1 + r.ch) : 1, bad: i === worst && r.ch <= -0.2, scan: i === 0 });
      }).join('');
      return '<div class="tp-fig"><div class="mi-row n' + n + '">' + gs + '</div><div class="tp-cap">魚池儀表(這 7 天):外圈亮線 = 這一段留下來的比例跟前一週比,滿圈 = 沒變差,缺一塊 = 掉了;圈下第二行 = 每幾個留下 1 個。' + (worst > 0 ? '<b>這週掉最多的是「' + st[worst - 1][0].replace(/\(.*/, '') + ' → ' + st[worst][0].replace(/\(.*/, '') + '」這一段。</b>' : '每一段都沒有比前一週差。') + '</div></div>';
    }
    st.forEach(function (x, i) {
      var xx = pad + step * i, anc = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle', tx = i === 0 ? xx - pad + 4 : i === n - 1 ? xx + pad - 4 : xx, lab = nar ? x[0].replace(/\(.*/, '') : x[0];
      s += '<line x1="' + xx + '" x2="' + xx + '" y1="' + (mid - hh[i] / 2) + '" y2="' + (mid + hh[i] / 2) + '" stroke="#fff" stroke-width="2"/>';
      if (IC) s += IC.g(icn[i], (i === 0 ? tx : i === n - 1 ? tx - 28 : xx - 14), -32, 28);
      s += '<text x="' + tx + '" y="14" text-anchor="' + anc + '" class="t1">' + lab + '</text><text x="' + tx + '" y="' + (H - 24) + '" text-anchor="' + anc + '" class="t0">' + (x[1] >= 10000 ? (Math.round(x[1] / 1000) / 10) + ' 萬' : num(x[1])) + '</text>';
      if (i) { var r = rates[i], mx = xx - step / 2, per = r.rc > 0 ? Math.round(1 / r.rc) : 0;
        s += '<text x="' + mx + '" y="' + (mid + 4) + '" text-anchor="middle" class="t1">' + (per >= 2 ? (nar ? num(per) + ' 留 1' : '每 ' + num(per) + ' 個留 1 個') : (Math.round(r.rc * 100)) + '% 留下') + '</text>';
        if (r.ok) s += '<text x="' + mx + '" y="' + (H - 6) + '" text-anchor="middle" class="' + (i === worst ? 't0' + (r.ch <= -0.2 ? ' bk' : '') : 't2') + '">' + (Math.abs(r.ch) < 0.03 ? (nar ? '持平' : '跟前一週差不多') : (r.ch > 0 ? (nar ? '▲ 好 ' : '▲ 比前一週好 ') : (nar ? '▼ 差 ' : '▼ 比前一週差 ')) + Math.round(Math.abs(r.ch) * 100) + '%') + '</text>'; }
    });
    s += '</g></svg>';
    return '<div class="tp-fig">' + s + '<div class="tp-cap">魚池圖(這 7 天):河道越窄代表留下的越少;中間的字 = 每幾個留下 1 個。' + (worst > 0 ? '<b>這週掉最多的是「' + st[worst - 1][0].replace(/\(.*/, '') + ' → ' + st[worst][0].replace(/\(.*/, '') + '」這一段。</b>' : '每一段都沒有比前一週差。') + '</div></div>';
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
    //  v1.7 私訊型而且有設「沒教室的地區」→ 讀一次各縣市花費(跟第 ④ 關同一包,有存檔不會多問 Meta),讀到再重畫
    try {
      if (d && d.ok !== false && M.noRoom && M.diag && M.goal(d) !== 'purchase' && M.noRoom(d).length && geoRows[d.brand] === undefined) {
        var gb = d.brand; geoRows[gb] = null;
        M.diag().then(function (j) { geoRows[gb] = (j && j.region) || []; if (M.state.data && M.state.data.brand === gb) draw(); }, function () { geoRows[gb] = []; });
      }
    } catch (e) {}
    if (d && d.ok !== false) { try { html = build(d, twNow()); } catch (e) { html = ''; if (window.console) console.warn('[monitor-top]', e); } }
    if (!html) { if (el) el.remove(); return; }
    css();
    if (!el) {
      el = document.createElement('div'); el.id = 'mon-top';
      var wrap = document.querySelector('.mn-wrap'); if (!wrap) return;
      var smr = document.getElementById('mnSmr');
      wrap.insertBefore(el, smr && smr.parentNode === wrap ? smr : wrap.firstChild);
      el.addEventListener('click', function (e) {
        var z = e.target.closest ? e.target.closest('[data-pz]') : null;
        if (z && M.setPlace && M.place) {      // v1.9 點地區:有教室的清單加減一個 → 存後端 → 重畫
          var dz = M.state.data; if (!dz) return;
          var st = M.place(dz), note = document.getElementById('tpPzNote'), cur = M.rooms(dz) || [];
          if (!st.ok || !st.canEdit) { if (note) note.textContent = !st.ok ? '後端還沒更新,這次沒有存。' : '只有老闆本人的帳號可以改。'; return; }
          var name = z.getAttribute('data-pz'), i = cur.indexOf(name); if (i >= 0) cur.splice(i, 1); else cur.push(name);
          if (!cur.length) { if (note) note.textContent = '至少要留一個有教室的地區。'; return; }
          if (note) note.textContent = '存檔中…';
          M.setPlace(cur).then(function (j) { if (!(j && j.ok)) { var n2 = document.getElementById('tpPzNote'); if (n2) n2.textContent = '沒存成功:' + ((j && j.error) || '連不到後端') + '。'; } }, function () { var n3 = document.getElementById('tpPzNote'); if (n3) n3.textContent = '沒存成功:連不到後端。'; });
          return;
        }
        var b = e.target.closest ? e.target.closest('[data-tp]') : null; if (!b) return;
        var dd = M.state.data; if (!dd) return;
        var p = {}; p['biz_' + dd.brand] = b.getAttribute('data-tp'); M.setCfg(p);
      });
    }
    var open = [].map.call(el.querySelectorAll('details'), function (x) { return x.open; });      // v1.9 每個收合各自記住開關(原本只記第一個)
    el.innerHTML = html;
    [].forEach.call(el.querySelectorAll('details'), function (x, i) { if (open[i]) x.open = true; });
  }
  function rangeText(d) { var r = (d && d.range) || {}; return r.since && r.until ? md(r.since) + '–' + md(r.until) : ''; }
  M.on('data', draw);
  M.on('brand', function () { recipeLog = null; var el = document.getElementById('mon-top'); if (el) el.remove(); });
  document.addEventListener('mon-deep', function () { draw(); });
  document.addEventListener('mon-whole', function () { draw(); });      // v2.1 全局那一區算完 → 補進今天做什麼      // v1.2 逐支廣告判完 → 把「要處理」的補進今天做什麼
  document.addEventListener('mon-recipe', function (e) { recipeLog = (e.detail && e.detail.selfLog) || []; draw(); });
  if (window.MON_RECIPE && window.MON_RECIPE.last) { try { var j0 = window.MON_RECIPE.last(); if (j0) recipeLog = j0.selfLog || []; } catch (_) {} }
  if (M.state && M.state.data) draw();
  window.MON_TOP = { version: 'monitor-top v2.1', draw: draw, _t: { weeks: weeks, word: word, guard: guard, drag: drag, build: build, geoTodo: geoTodo, wholeInfo: wholeInfo, repeatInfo: repeatInfo } };
})();

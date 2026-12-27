/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-whole.js · v1.0(2026-12-27)全局:錢花在哪、誰划算
   老闆 12/27:「把 Meta API 全部用上,徹徹底底全面分析」「像天眼一樣看全局」「拿到這些資訊要整個盤整最終版本」。
   先用 MOZ(錢花最多)把 137 包全讀過一遍:62 包有資料,其中真的能回答「錢為什麼有效／沒效」的,整理成這一區。

   做什麼(只讀,不動任何廣告、預算、受眾):
   ・每個角度都回答同一題:花了多少、帶來幾單(或幾則私訊)、划不划算(跟整個帳號比)
     新客／舊客、平台、版位、年齡、性別、裝置、時段
   ・同一支廣告裡,哪段影片、哪張圖、哪段文案最拖
   ・哪一支「成績掉了、錢卻越花越多」
   ・影片開頭留不留得住人;有幾支廣告其實沒在投遞
   ・把最漏錢的幾件事交給最上面那張卡的「今天做什麼」

   資料:年齡性別、版位、時段、素材設定 用「逐支廣告」已經讀回來的那幾包(不多問 Meta);
        另外再讀 6 包:新客舊客、裝置、每天走勢、影片素材、圖片素材、文案素材。Meta 說查太多就停,不硬敲。
   購買型一律只算「網站單」(門市回傳的單不算,跟逐支廣告同一個算法)。
   看的日期 = 頁面上選的日期。狀態一律用字寫,不只靠顏色(老闆色盲)。
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON;
  var CSS = '.wh-box{font-size:13px;line-height:1.75;color:#e6e6f0}'
    + '.wh-title{font-size:15px;font-weight:800;color:#fff;margin:2px 0 8px;letter-spacing:.02em}.wh-t2{margin-top:18px;padding-top:14px;border-top:1px solid rgba(255,255,255,.2)}'
    + '.wh-say{font-size:14.5px;font-weight:700;color:#fff;margin:4px 0 10px}'
    + '.wh-hint{font-size:12px;color:#b4b4c6;margin:4px 0 0}'
    + '.wh-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin:0 0 12px}'
    + '.wh-card{padding:12px 14px;border:1px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(255,255,255,.03);min-width:0}'
    + '.wh-card h4{margin:0 0 2px;font-size:13.5px;color:#fff;font-weight:800}'
    + '.wh-card .q{font-size:12px;color:#b4b4c6;margin:0 0 8px}'
    + 'details.wh-card>summary{list-style:none;cursor:pointer;display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline;justify-content:space-between;min-height:32px}details.wh-card>summary::-webkit-details-marker{display:none}'
    + 'details.wh-card>summary h4{margin:0}.wh-sum{font-size:12.5px;font-weight:700;color:#fff}details.wh-card:not([open]) .wh-sum::after{content:"  展開 ▾";font-weight:400;color:#b4b4c6}details.wh-card[open]>summary{margin-bottom:6px}'
    + '.wh-r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:6px 0;border-top:1px solid rgba(255,255,255,.12)}'
    + '.wh-r .n{font-weight:700;color:#fff;overflow-wrap:anywhere}'
    + '.wh-r .v{font-weight:800;white-space:nowrap;text-align:right}'
    + '.wh-r .m{grid-column:1/-1;font-size:12px;color:#c8c8d8;overflow-wrap:anywhere}'
    + '.wh-bar{grid-column:1/-1;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden}'
    + '.wh-bar i{display:block;height:100%;background:#fff}'
    + '.wh-good{color:#fff}.wh-bad{color:#fff;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px}.wh-mid,.wh-few{color:#c8c8d8}'
    + '.wh-list div{padding:6px 0;border-top:1px solid rgba(255,255,255,.12);overflow-wrap:anywhere}.wh-list div:first-child{border-top:0}'
    + '.wh-list small{display:block;font-size:12px;color:#c8c8d8}'
    + '.wh-th{float:left;width:52px;height:52px;object-fit:cover;border-radius:8px;margin:2px 10px 2px 0;border:1px solid rgba(255,255,255,.3);background:#222}.wh-list div::after{content:"";display:block;clear:both}'
    + '@media(max-width:640px){.wh-grid{grid-template-columns:1fr}.wh-card{padding:12px 12px}}';
  function n(v) { var x = parseFloat(v); return isFinite(x) ? x : 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(v) { return Math.round(v || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function wan(v) { v = v || 0; return v >= 10000 ? (Math.round(v / 1000) / 10).toFixed(1) + ' 萬' : num(v) + ' 元'; }
  function pc(x) { return Math.round(x * 100) + '%'; }
  function md(d) { var p = String(d || '').split('-'); return p.length === 3 ? (+p[1]) + '/' + (+p[2]) : ''; }
  function act(x, t) { var a = x && x.actions; if (!a) return 0; for (var i = 0; i < a.length; i++) if (a[i].action_type === t) return n(a[i].value); return 0; }
  function val(x, t) { var a = x && x.action_values; if (!a) return 0; for (var i = 0; i < a.length; i++) if (a[i].action_type === t) return n(a[i].value); return 0; }
  function arr0(a) { return a && a[0] ? n(a[0].value) : 0; }
  var RES_KEY = { purchase: 'purchase', message: 'onsite_conversion.messaging_conversation_started_7d', lead: 'lead' };

  var LABEL = {
    seg: { prospecting: '沒買過的新客', existing: '買過的舊客', engaged: '互動過還沒買的人' },
    plat: { facebook: 'Facebook', instagram: 'Instagram', threads: 'Threads', audience_network: '外部聯播網', messenger: 'Messenger', whatsapp: 'WhatsApp' },
    pos: { facebook_notification: 'FB 通知', feed: '動態牆', facebook_reels: 'FB Reels', instagram_reels: 'IG Reels', threads_feed: 'Threads 動態', instagram_stories: 'IG 限時動態', facebook_stories: 'FB 限時動態',
      instream_video: '影片插播', rewarded_video: '獎勵影片(聯播網)', an_classic: '聯播網橫幅', facebook_reels_overlay: 'Reels 浮層', right_hand_column: '電腦右欄', search: '搜尋結果',
      marketplace: 'Marketplace', video_feeds: '影片動態', instagram_explore: 'IG 探索', instagram_explore_grid_home: 'IG 探索首頁', instagram_profile_feed: 'IG 個人檔案', facebook_profile_feed: 'FB 個人檔案', instagram_search: 'IG 搜尋' },
    gender: { female: '女', male: '男' },
    dev: { iphone: 'iPhone', android_smartphone: 'Android 手機', desktop: '電腦', ipad: 'iPad', android_tablet: 'Android 平板' }
  };
  var SLOT = [['清晨 3–7 點', [3, 4, 5, 6, 7]], ['早上 8–11 點', [8, 9, 10, 11]], ['中午 12–13 點', [12, 13]], ['下午 14–17 點', [14, 15, 16, 17]], ['晚上 18–22 點', [18, 19, 20, 21, 22]], ['深夜 23–2 點', [23, 0, 1, 2]]];

  // ── 主分析(純函式,可以離線測)──────────────────────────────
  //  parts = { ads_full, by_age_gender, by_placement, by_hour, by_segment, by_device, ads_daily, by_video_asset, by_image_asset, by_body_asset, ads }
  //  opt = { goal, today }
  function analyze(parts, opt) {
    opt = opt || {}; parts = parts || {};
    var goal = opt.goal || 'purchase', sales = goal === 'purchase', resKey = RES_KEY[goal] || 'purchase';
    var unit = sales ? '單' : goal === 'message' ? '則私訊' : '筆名單';
    function mk() { return { spend: 0, res: 0, rev: 0, lc: 0, imp: 0 }; }
    function add(o, x) { o.spend += n(x.spend); o.res += act(x, resKey); o.rev += sales ? val(x, 'purchase') : 0; o.lc += n(x.inline_link_clicks); o.imp += n(x.impressions); }
    function score(o) { return sales ? (o.spend > 0 ? o.rev / o.spend : 0) : (o.res > 0 ? o.spend / o.res : 0); }
    var base = mk(); (parts.ads_full || []).forEach(function (x) { if (n(x.spend) > 0) add(base, x); });
    var m0 = score(base), MIN = sales ? 8 : 10, target = parseFloat(opt.target) || 3;
    //  跟帳號比:購買型看撈回(高好),其他看一則成本(低好)
    function judge(o) {
      var m = score(o);
      //  v1.2 量太少時,只有「花了四單以上的錢、成績又真的比帳號差一截」才直接寫不划算;成績其實不差的(例:7 單但撈回比帳號高)照樣寫「單太少」
      if (o.res < MIN) {
        var big = o.spend > 0 && m0 > 0 && o.spend >= (sales ? (base.res > 0 ? base.spend / base.res : 0) * 4 : m0 * 4);
        var poor = sales ? m <= m0 * 0.75 : (o.res > 0 ? m >= m0 * 1.3 : true);
        return big && poor ? 'bad' : 'few';
      }
      if (!(m0 > 0)) return 'mid';
      if (sales) return m >= m0 * 1.2 ? 'good' : m <= m0 * 0.75 ? 'bad' : 'mid';
      return m <= m0 * 0.8 ? 'good' : m >= m0 * 1.3 ? 'bad' : 'mid';
    }
    function shown(o) { return sales ? '撈回 ' + score(o).toFixed(2) + ' 元' : (o.res > 0 ? '一' + unit.charAt(0) + ' ' + num(score(o)) + ' 元' : '0 ' + unit); }
    var WORD = sales ? { good: '划算', bad: '不划算', mid: '普通', few: '單太少' } : { good: '便宜', bad: '貴', mid: '普通', few: '量太少' };

    function dim(id, title, ask, rows, keyFn, labels, minShare) {
      if (!rows || !rows.length) return null;
      var g = {}, tot = 0;
      rows.forEach(function (x) { var k = keyFn(x); if (k == null || k === '') return; var o = g[k] || (g[k] = mk()); add(o, x); tot += n(x.spend); });
      if (!(tot > 0)) return null;
      var list = Object.keys(g).map(function (k) {
        var o = g[k]; o.key = k; o.label = (labels && labels[k]) || (id === 'age' ? (/\+$/.test(k) ? k.replace('+', ' 歲以上') : k.replace('-', '–') + ' 歲') : k); o.share = o.spend / tot; o.tone = judge(o); o.word = WORD[o.tone]; if (sales && o.tone === 'good' && score(o) < target) o.word = '比帳號好';   /* v1.3 沒到標準不寫「划算」 */ o.show = shown(o); return o;
      }).filter(function (o) { return o.spend > 0 && !/^unknown$|^uncategorized$|^other$/i.test(o.key) && o.share >= (minShare || 0.005); })
        .sort(function (a, b) { return b.spend - a.spend; });
      return list.length >= 2 ? { id: id, title: title, ask: ask, rows: list.slice(0, 8), total: tot } : null;
    }
    var dims = [
      dim('seg', '新客還是舊客', '錢花在沒買過的人,還是回頭客?', parts.by_segment, function (x) { return x.user_segment_key; }, LABEL.seg),
      dim('plat', '哪個平台', sales ? 'Facebook、Instagram、Threads 哪邊划算?' : 'Facebook、Instagram、Threads 哪邊一' + unit.charAt(0) + '比較便宜?', parts.by_placement, function (x) { return x.publisher_platform; }, LABEL.plat),
      dim('pos', '哪個版位', sales ? '動態牆、Reels、限時動態哪個划算?' : '動態牆、Reels、限時動態哪個一' + unit.charAt(0) + '比較便宜?', parts.by_placement, function (x) { return x.platform_position; }, LABEL.pos, 0.01),
      dim('age', '哪個年齡', sales ? '哪個年齡層最會買、哪個只點不買?' : '哪個年齡層最會來問、哪個花了錢卻不問?', parts.by_age_gender, function (x) { return x.age; }, null),
      dim('gender', '男生還是女生', '', parts.by_age_gender, function (x) { return x.gender; }, LABEL.gender),
      dim('dev', '用什麼裝置看到', '手機還是電腦?', parts.by_placement, function (x) { return x.impression_device; }, LABEL.dev),
      dim('slot', '什麼時段', '幾點花的錢最不值得?', parts.by_hour, function (x) {
        var h = parseInt(String(x.hourly_stats_aggregated_by_advertiser_time_zone || '').slice(0, 2), 10); if (isNaN(h)) return null;
        for (var i = 0; i < SLOT.length; i++) if (SLOT[i][1].indexOf(h) >= 0) return SLOT[i][0]; return null;
      }, null)
    ].filter(Boolean);
    //  時段照時間順序排
    dims.forEach(function (d) { if (d.id === 'slot') d.rows.sort(function (a, b) { return SLOT.map(function (s) { return s[0]; }).indexOf(a.key) - SLOT.map(function (s) { return s[0]; }).indexOf(b.key); }); });

    var todos = [];
    //  A 每個角度最漏錢的(花得多、又明顯不划算)
    var leaks = [];
    dims.forEach(function (d) {
      d.rows.forEach(function (o) {
        if (o.tone !== 'bad' || o.share < 0.03 || o.spend < 5000) return;
        var lost = sales ? o.spend * (1 - (m0 > 0 ? score(o) / m0 : 0)) : (o.res > 0 ? o.spend - o.res * m0 : o.spend);
        leaks.push({ d: d, o: o, lost: lost });
      });
    });
    leaks.sort(function (a, b) { return b.lost - a.lost; });
    var HOW = { age: '有設受眾的活動把這個年齡排除或降預算', gender: '有設受眾的活動調整性別', plat: '手動選版位的活動先把這個平台拿掉', pos: '手動選版位的活動先把這個版位拿掉',
      dev: '手動選版位的活動改成只投手機', slot: '用總預算(不是日預算)的活動可以排時段避開', seg: '新客這邊撈不回來:先確認再行銷有沒有吃飽,再檢查新客看到的素材和價格' };
    //  B 掉了還加錢(每天走勢:跑完的 7 天 比 前 7 天)
    var drops = [];
    (function () {
      var rows = parts.ads_daily; if (!rows || !rows.length) return;
      var days = {}; rows.forEach(function (x) { days[x.date_start] = 1; });
      var all = Object.keys(days).sort(); if (opt.today && all[all.length - 1] >= opt.today) all = all.filter(function (d) { return d < opt.today; });
      if (all.length < 14) return;
      var cur = all.slice(-7), prev = all.slice(-14, -7), inC = {}, inP = {}; cur.forEach(function (d) { inC[d] = 1; }); prev.forEach(function (d) { inP[d] = 1; });
      var by = {}, totC = 0;
      rows.forEach(function (x) {
        var o = by[x.ad_id] || (by[x.ad_id] = { name: x.ad_name, camp: x.campaign_name, c: mk(), p: mk() });
        if (inC[x.date_start]) { add(o.c, x); totC += n(x.spend); } else if (inP[x.date_start]) add(o.p, x);
      });
      Object.keys(by).forEach(function (id) {
        var o = by[id], mc = score(o.c), mp = score(o.p);
        if (o.c.spend < totC * 0.05 || o.p.res < MIN || !(mp > 0)) return;
        var worse = sales ? mc <= mp * 0.75 : (o.c.res > 0 ? mc >= mp * 1.3 : true);
        if (worse && o.c.spend >= o.p.spend * 1.15) drops.push({ name: o.name, camp: o.camp, c: o.c, p: o.p, mc: mc, mp: mp, from: cur[0], to: cur[6] });
      });
      drops.sort(function (a, b) { return b.c.spend - a.c.spend; });
    })();
    drops.slice(0, 2).forEach(function (o) {
      todos.push({ who: '同事', what: '「' + o.name + '」成績掉了、錢卻越花越多:先把它所在活動的預算降回上週的量,看三天',
        why: (sales ? '撈回 ' + o.mp.toFixed(2) + ' → ' + o.mc.toFixed(2) + ' 元' : '一' + unit.charAt(0) + ' ' + num(o.mp) + ' → ' + num(o.mc) + ' 元') + ',花費 ' + wan(o.p.spend) + ' → ' + wan(o.c.spend) + '(' + md(o.from) + '–' + md(o.to) + ' 比前 7 天)' });
    });

    //  C 同一支廣告裡最拖的素材
    var assets = [];
    (function () {
      var adM = {}; (parts.ads_full || []).forEach(function (x) { if (n(x.spend) > 0) { var o = mk(); add(o, x); adM[x.ad_id] = o; } });
      [['by_video_asset', 'video_asset', '影片', function (a) { return a.video_name || a.name || a.url || a.id; }],
        ['by_image_asset', 'image_asset', '圖片', function (a) { return a.name || a.hash || a.id; }],
        ['by_body_asset', 'body_asset', '文案', function (a) { return a.text || a.id; }]].forEach(function (S) {
        var g = {};
        (parts[S[0]] || []).forEach(function (x) {
          var a = x[S[1]] || {}, k = x.ad_id + '|' + (a.id || S[3](a)); var o = g[k] || (g[k] = mk()); add(o, x);
          o.ad = x.ad_id; o.adName = x.ad_name; o.kind = S[2]; o.full = String(S[3](a) || '').replace(/\s+/g, ' ');
          o.name = /^untitled/i.test(o.full) ? '沒取名的' + S[2] : o.full.slice(0, 26); o.thumb = a.thumbnail_url || (S[1] === 'image_asset' ? a.url : '') || '';
        });
        var perAd = {}; Object.keys(g).forEach(function (k) { (perAd[g[k].ad] || (perAd[g[k].ad] = [])).push(g[k]); });
        Object.keys(perAd).forEach(function (id) {
          var list = perAd[id], ad = adM[id]; if (!ad || list.length < 2) return;
          var am = score(ad), best = null;
          list.forEach(function (o) { if (o.res >= MIN && (!best || (sales ? score(o) > score(best) : score(o) < score(best)))) best = o; });
          list.forEach(function (o) {
            if (o === best || o.spend < Math.max(8000, ad.spend * 0.08)) return;
            var m = score(o), bad = sales ? (o.res < 3 ? o.spend >= (base.res > 0 ? base.spend / base.res : 0) * 4 : m <= am * 0.7) : (o.res < 3 ? o.spend >= m0 * 4 : m >= am * 1.4);
            if (bad && best && !(o.kind === '文案' && o.full === best.full)) {      // 一模一樣的兩段文案不比(差別只是運氣)
              if (o.name === best.name && o.full !== best.full) {      // 兩段文案開頭一樣:改秀不一樣的那一段
                var q = 0; while (q < o.full.length && o.full.charAt(q) === best.full.charAt(q)) q++;
                o.name = '…' + o.full.slice(Math.max(0, q - 4), q + 22); best = Object.assign({}, best, { name: '…' + best.full.slice(Math.max(0, q - 4), q + 22) });
              }
              o.show = shown(o); best.show = shown(best);
              assets.push({ o: o, best: best, ad: ad, am: am });
            }
          });
        });
      });
      assets.sort(function (a, b) { return b.o.spend - a.o.spend; });
    })();
    assets.slice(0, 2).forEach(function (A) {
      var o = A.o;
      todos.push({ who: '同事', what: '「' + o.adName + '」裡的' + o.kind + '「' + o.name + '」最拖:把這個素材從廣告裡拿掉,錢會流到同一支的其他素材',
        why: '它花了 ' + wan(o.spend) + '、' + shown(o) + (sales ? '(' + num(o.res) + ' 單)' : '') + ';同一支裡的「' + A.best.name + '」是 ' + shown(A.best) });
    });

    leaks.slice(0, 3).forEach(function (L) {
      var o = L.o;
      todos.push({ who: '同事', what: '「' + o.label + '」花了 ' + wan(o.spend) + '(' + pc(o.share) + '),' + o.word + ':' + HOW[L.d.id],
        why: o.show + (sales ? '、' + num(o.res) + ' 單' : '') + ',整個帳號是 ' + (sales ? '撈回 ' + m0.toFixed(2) + ' 元' : '一' + unit.charAt(0) + ' ' + num(m0) + ' 元') + '。全自動的活動(ASC)能不能調,要到後台看有沒有那個選項' });
    });

    //  D 影片留不留得住人、有幾支沒在投遞
    var vid = { play: 0, v3: 0, thru: 0 };
    (parts.ads_full || []).forEach(function (x) { if (!(n(x.spend) > 0)) return; vid.play += arr0(x.video_play_actions); vid.v3 += act(x, 'video_view'); vid.thru += arr0(x.video_thruplay_watched_actions); });
    var stuck = (parts.ads || []).filter(function (a) { return a.effective_status === 'WITH_ISSUES'; }).length;

    var todosTop = []; ['成績掉了', '最拖', '花了'].forEach(function (kw) { for (var q = 0; q < todos.length; q++) if (todos[q].what.indexOf(kw) >= 0) { todosTop.push(todos[q]); break; } });
    return { goal: goal, sales: sales, unit: unit, base: base, m0: m0, dims: dims, todos: todos, todosTop: todosTop, drops: drops, assets: assets, vid: vid, stuck: stuck,
      have: { seg: !!(parts.by_segment && parts.by_segment.length), daily: !!(parts.ads_daily && parts.ads_daily.length), asset: !!((parts.by_video_asset || []).length + (parts.by_image_asset || []).length + (parts.by_body_asset || []).length) } };
  }

  // ── 取數 ────────────────────────────────────────────────
  var MORE = [['by_segment', '新客舊客'], ['ads_daily', '每支廣告每天'], ['by_video_asset', '影片素材'], ['by_image_asset', '圖片素材'], ['by_body_asset', '文案素材']];
  var store = {}, busy = false, tried = {};
  function keyNow() { return M.state.brand + '|' + JSON.stringify(M.state.range || {}); }
  function deepParts() { try { var DP = window.MON_DEEP, st = DP && DP._t && DP._t.store ? DP._t.store[keyNow()] : null; return st && st.deep && !st.partial ? st.deep : null; } catch (e) { return null; } }
  function load() {
    if (busy || !M.state.data || !M.deep) return;
    var k = keyNow(); if (tried[k]) return; tried[k] = 1; busy = true;
    var got = {}, i = 0, note = '';
    function done() { busy = false; store[k] = { more: got, note: note, at: Date.now() }; draw(); try { document.dispatchEvent(new CustomEvent('mon-whole')); } catch (e) {} }
    function step() {
      if (k !== keyNow()) { busy = false; delete tried[k]; setTimeout(kick, 0); return; }
      if (i >= MORE.length) return done();
      var p = MORE[i]; draw('正在讀 ' + (i + 1) + '/' + MORE.length + ':' + p[1] + '…');
      M.deep(p[0], null, false).then(function (j) {
        if (j && j.code === 'RATE_LIMIT') { note = 'Meta 說這個帳號查太多了,「' + p[1] + '」之後的先不讀(約 ' + (j.minutes || 10) + ' 分鐘後重新整理再看)。'; return done(); }
        if (j && j.ok && j.rows) got[p[0]] = j.rows; else note = note || '「' + p[1] + '」這次沒讀到。';
        i++; setTimeout(step, j && j.cached ? 300 : 2500);
      }, function () { note = note || '「' + p[1] + '」這次沒讀到。'; i++; setTimeout(step, 2500); });
    }
    step();
  }
  function kick() { if (deepParts() && !store[keyNow()]) load(); else draw(); }

  // ── 畫 ──────────────────────────────────────────────────
  function host() {      // 放在「逐支廣告」那一區的最上面(那一區固定排在第一張卡正下方、預設打開),先看全局再看每一支
    var el = document.getElementById('mon-whole'); if (el) return el;
    var dm = document.getElementById('mon-deep'); if (!dm || !dm.parentNode) return null;
    var wrap = document.createElement('div'); wrap.id = 'mon-whole-wrap';
    wrap.innerHTML = '<div class="wh-title">全局｜錢花在哪、誰划算</div><div id="mon-whole"></div><div class="wh-title wh-t2">逐支廣告｜每一支的做法</div>';
    dm.parentNode.insertBefore(wrap, dm);
    return document.getElementById('mon-whole');
  }
  var last = null;
  function result() { return last; }
  function draw(msg) {
    var el = host(); if (!el) return;
    if (!document.getElementById('wh-css')) { var s = document.createElement('style'); s.id = 'wh-css'; s.textContent = CSS; document.head.appendChild(s); }
    var d = M.state.data, dp = deepParts(), st = store[keyNow()];
    if (!d || d.ok === false) { el.innerHTML = ''; last = null; return; }
    if (!dp) { el.innerHTML = '<div class="wh-box"><div class="wh-hint">等「逐支廣告」那幾包資料到齊,這一區會自動出來。</div></div>'; last = null; return; }
    var parts = {}; Object.keys(dp).forEach(function (k) { parts[k] = dp[k]; }); if (st) Object.keys(st.more).forEach(function (k) { parts[k] = st.more[k]; });
    var goal = M.goal ? M.goal(d) : 'purchase', today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10), r;
    try { r = analyze(parts, { goal: goal, today: today, target: parseFloat((M.state.cfg || {}).roasTarget) || 3 }); } catch (e) { if (window.console) console.warn('[monitor-whole]', e); el.innerHTML = ''; last = null; return; }
    last = st ? r : null;      // 6 包到齊(或確定讀不到)才把「今天做什麼」交出去
    var rg = d.range || {}, per = rg.since ? md(rg.since) + '–' + md(rg.until) : '上面選的日期';
    var bad = 0; r.dims.forEach(function (x) { x.rows.forEach(function (o) { if (o.tone === 'bad' && o.share >= 0.03) bad++; }); });
    var narrow = false; try { narrow = window.matchMedia('(max-width:640px)').matches; } catch (e) {}
    var wasOpen = {}; [].forEach.call(el.querySelectorAll('details.wh-card'), function (x) { var t = x.querySelector('h4'); if (t) wasOpen[t.textContent] = x.open; });
    var h = '<div class="wh-box">';
    h += '<div class="wh-say">' + per + ' 花了 ' + wan(r.base.spend) + ',' + (r.sales ? '網站 ' + num(r.base.res) + ' 單、撈回 ' + r.m0.toFixed(2) + ' 元' : num(r.base.res) + ' ' + r.unit + '、一' + r.unit.charAt(0) + ' ' + num(r.m0) + ' 元')
      + '。從 ' + r.dims.length + ' 個角度看,' + (bad ? '有 ' + bad + ' 個地方花得多又' + (r.sales ? '不划算' : '偏貴') : '沒有哪個角度特別漏錢') + (r.drops.length ? ';' + r.drops.length + ' 支掉了還在加錢' : '') + (r.assets.length ? ';' + r.assets.length + ' 個素材在拖' : '') + '。</div>';
    if (msg) h += '<div class="wh-hint">' + esc(msg) + '</div>';
    if (st && st.note) h += '<div class="wh-hint">' + esc(st.note) + '</div>';
    h += '<div class="wh-grid">';
    r.dims.forEach(function (x) {
      var bads = x.rows.filter(function (o) { return o.tone === 'bad' && o.share >= 0.03; }), goods = x.rows.filter(function (o) { return o.tone === 'good' && o.share >= 0.03; });
      var sum = bads.length ? '▼ ' + bads.map(function (o) { return o.label; }).join('、') + ' ' + bads[0].word : goods.length ? '▲ ' + goods.map(function (o) { return o.label; }).join('、') + ' ' + (goods.every(function (o) { return o.word === goods[0].word; }) ? goods[0].word : '比帳號好') : '＝ 都差不多';
      h += '<details class="wh-card"' + (!narrow || bads.length ? ' open' : '') + '><summary><h4>' + esc(x.title) + '</h4><span class="wh-sum">' + esc(sum) + '</span></summary>' + (x.ask ? '<div class="q">' + esc(x.ask) + '</div>' : '');
      x.rows.forEach(function (o) {
        var mark = o.tone === 'good' ? '▲ ' : o.tone === 'bad' ? '▼ ' : o.tone === 'few' ? '… ' : '＝ ';
        h += '<div class="wh-r"><div class="n">' + esc(o.label) + '</div><div class="v wh-' + o.tone + '">' + mark + o.word + '</div>'
          + '<div class="wh-bar"><i style="width:' + Math.max(1, Math.round(o.share * 100)) + '%"></i></div>'
          + '<div class="m">花 ' + wan(o.spend) + '(' + pc(o.share) + ')・' + num(o.res) + ' ' + r.unit + '・' + o.show + '</div></div>';
      });
      h += '</details>';
    });
    h += '</div>';
    //  素材、走勢、影片、設定
    h += '<div class="wh-grid">';
    h += '<div class="wh-card"><h4>掉了還在加錢的廣告</h4><div class="q">跑完的 7 天比前 7 天:成績變差、花費卻變多</div><div class="wh-list">'
      + (!r.have.daily ? '<div>' + (st ? '每天走勢這次沒讀到。' : '讀取中…') + '</div>' : r.drops.length ? r.drops.slice(0, 5).map(function (o) {
        return '<div><b>' + esc(o.name) + '</b><small>' + (r.sales ? '撈回 ' + o.mp.toFixed(2) + ' → ' + o.mc.toFixed(2) + ' 元' : '一' + r.unit.charAt(0) + ' ' + num(o.mp) + ' → ' + num(o.mc) + ' 元') + '・花費 ' + wan(o.p.spend) + ' → ' + wan(o.c.spend) + '</small></div>'; }).join('') : '<div>沒有。</div>') + '</div></div>';
    h += '<div class="wh-card"><h4>同一支廣告裡最拖的素材</h4><div class="q">花得多、成績又比同一支的其他素材差一截</div><div class="wh-list">'
      + (!r.have.asset ? '<div>' + (st ? '這個帳號沒有可以拆開看的素材(一支廣告只放一個素材),或這次沒讀到。' : '讀取中…') + '</div>' : r.assets.length ? r.assets.slice(0, 5).map(function (A) {
        return '<div>' + (A.o.thumb ? '<img class="wh-th" loading="lazy" referrerpolicy="no-referrer" alt="" src="' + esc(A.o.thumb) + '" onerror="this.style.display=\'none\'">' : '') + '<b>' + esc(A.o.adName) + '</b>・' + A.o.kind + '「' + esc(A.o.name) + '」<small>花 ' + wan(A.o.spend) + '・' + A.o.show + (r.sales ? '(' + num(A.o.res) + ' 單)' : '') + ';同一支最好的「' + esc(A.best.name) + '」' + A.best.show + '</small></div>'; }).join('') : '<div>沒有特別拖的。</div>') + '</div></div>';
    h += '<div class="wh-card"><h4>影片留不留得住人</h4><div class="q">開頭 3 秒決定後面有沒有人看</div><div class="wh-list">'
      + (r.vid.play > 0 ? '<div>開始播的人裡,看滿 3 秒的有 <b>' + pc(r.vid.v3 / r.vid.play) + '</b>,看完(或滿 15 秒)的有 <b>' + (r.vid.thru / r.vid.play * 100).toFixed(1) + '%</b><small>' + (r.vid.v3 / r.vid.play < 0.3 ? '每 10 個有 7 個以上在 3 秒內滑走:重點和商品要放在第一個畫面,而且多數人是靜音看,要上字幕' : '開頭留得住人') + '</small></div>' : '<div>這段期間沒有影片播放的數字。</div>') + '</div></div>';
    h += '<div class="wh-card"><h4>帳號設定</h4><div class="q">開著卻沒在跑的廣告</div><div class="wh-list">'
      + (r.stuck > 0 ? '<div>有 <b>' + r.stuck + '</b> 支廣告狀態是「有問題」(沒在投遞或處理失敗)<small>到後台篩選「有問題」看原因;不用的就關掉,免得以為它在跑</small></div>' : '<div>沒有卡住的廣告。</div>') + '</div></div>';
    h += '</div>';
    h += '<div class="wh-hint">怎麼判:每一類都跟整個帳號比。' + (r.sales ? '撈回比帳號高兩成以上、而且有到標準才寫「划算」,只比帳號高但沒到標準寫「比帳號好」;低 25% 以上寫「不划算」;不到 8 單寫「單太少」先不下結論。只算網站單,門市回傳的不算。' : '一' + r.unit.charAt(0) + '成本比帳號低兩成以上寫「便宜」,高三成以上寫「貴」;不到 10 ' + r.unit + '寫「量太少」。')
      + 'Meta 不給各縣市的成交數,所以這裡沒有地區。只讀數字,不會動任何廣告或預算。</div>';
    h += '</div>';
    el.innerHTML = h;
    [].forEach.call(el.querySelectorAll('details.wh-card'), function (x) { var t = x.querySelector('h4'); if (t && wasOpen[t.textContent] != null) x.open = wasOpen[t.textContent]; });      // 重畫時記住使用者開關
  }

  if (M && M.on) {
    M.on('data', function () { setTimeout(kick, 0); });
    M.on('brand', function () { last = null; var el = document.getElementById('mon-whole'); if (el) el.innerHTML = ''; });
  }
  document.addEventListener('mon-deep', function () { setTimeout(kick, 0); });
  window.MON_WHOLE = { version: 'monitor-whole v1.5', analyze: analyze, result: result, draw: draw, busy: function () { return busy; } };
})();

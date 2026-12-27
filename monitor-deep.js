/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-deep.js · v1.1(2026-12-25)逐支廣告:全部線索一起看(v1.1:開頁自動看一次、排在最上面那張卡下面、手機版、帳號平均跟總覽同一個數字)
   老闆 12/25:「API 抓一大堆線索,所有資料都要對過,找蛛絲馬跡,AI 就是全面看出所有數據然後得出結論。」
   「不能一項就定死,CPA 不好就換素材那種白痴都會。」「一句白話一針見血,讓同事馬上動作。」

   做什麼(只讀,不動任何廣告、預算、受眾):
   ・開頁自動抓一次深層資料 4 包(ads_full 每支廣告全欄位、年齡性別、版位裝置、商品);每個品牌、每段日期只抓一次,Worker 有存檔,不會一直敲 Meta
   ・每一支廣告對 20 幾條線索:挖到哪了、撒 1 元撈回、一單成本、一單多大、曝光價、吸不吸睛、有沒有進站、
     有沒有咬餌(加購)、咬了有沒有釣起來、頻率、近 3 天走勢、影片前 3 秒、Meta 三項評比、誰在看(性別／年齡)、
     版位、裝置、商品、最近動過什麼、出價方式、廣告目的
   ・先拆「為什麼」:撈回 = 一單多大 ÷ 一單成本;一單成本 = 曝光價 ÷ 點擊率 ÷ 成交率 → 找出最偏的那一段
   ・再給一句:誰做 ＋ 做什麼 ＋ 兩個證據。樣本不夠、剛改過 → 寫「先別判」,不硬給結論
   ・Meta 的學習標籤、三項評比只當旁證(實測不準),不單獨當理由

   看的日期 = 頁面上選的日期(跟下面廣告明細同一段,數字對得起來)。
   狀態一律用字寫,不只靠顏色(老闆色盲)。
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON;
  var CSS = '.dp-box{font-size:13px;line-height:1.8;color:#e6e6f0}'
    + '.dp-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 10px}'
    + '.dp-btn{min-height:40px;padding:6px 18px;border-radius:999px;border:2px solid #fff;background:#fff;color:#111;font-size:14px;font-weight:800;font-family:inherit;cursor:pointer}'
    + '.dp-btn[disabled]{opacity:.55;cursor:default}.dp-btn.sub{background:transparent;color:#fff;border-width:1px;font-weight:600;font-size:12.5px;min-height:34px}'
    + '.dp-hint{font-size:12px;color:#b4b4c6}'
    + '.dp-say{font-size:14.5px;font-weight:700;color:#fff;margin:6px 0 10px}'
    + '.dp-acct{margin:0 0 14px;padding:12px 14px;border:1px solid rgba(255,255,255,.28);border-radius:12px}'
    + '.dp-acct h4,.dp-h4{margin:0 0 4px;font-size:13px;color:#fff;font-weight:800}'
    + '.dp-acct div{margin:2px 0}'
    + '.dp-ad{margin:0 0 12px;padding:12px 14px;border:1px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(255,255,255,.03)}'
    + '.dp-ad.held{border:2px dashed rgba(255,255,255,.7)}'
    + '.dp-ad.act{border:2px solid #fff;animation:dpBlink 1.1s ease-in-out infinite}'
    + '@keyframes dpBlink{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,0)}50%{box-shadow:0 0 0 3px rgba(255,255,255,.9),0 0 18px 4px rgba(255,255,255,.45)}}'
    + '@media (prefers-reduced-motion:reduce){.dp-ad.act{animation:none;border-width:4px}}'
    + '.dp-hd{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline}'
    + '.dp-tone{display:inline-block;padding:0 9px;border-radius:6px;border:1px solid #fff;font-size:12px;font-weight:800;color:#fff;white-space:nowrap}'
    + '.dp-tone.act{background:#fff;color:#111}'
    + '.dp-nm{font-size:14px;font-weight:800;color:#fff;word-break:break-all}.dp-cp{font-size:11.5px;color:#a8a8bc}'
    + '.dp-num{font-size:12.5px;color:#d6d6e2;font-variant-numeric:tabular-nums}'
    + '.dp-v{margin:6px 0 4px;padding:9px 12px;border-radius:9px;background:#fff;color:#111;font-size:14.5px;font-weight:800;line-height:1.6}'
    + '.dp-v small{font-weight:600;font-size:12px;color:#444;margin-right:6px}'
    + '.dp-ev{margin:2px 0;font-size:12.5px;color:#e6e6f0}'
    + '.dp-tag{display:inline-block;font-size:10.5px;font-weight:700;padding:0 6px;margin-right:6px;border:1px solid rgba(255,255,255,.45);border-radius:5px;color:#fff;white-space:nowrap}'
    + '.dp-ad details{margin-top:6px}.dp-ad summary,.dp-more summary{cursor:pointer;font-size:12.5px;color:#fff;min-height:32px;line-height:32px}'
    + '.dp-tb{width:100%;border-collapse:collapse;font-size:12px;margin-top:4px}'
    + '.dp-tb td{padding:5px 6px;border-top:1px solid rgba(255,255,255,.12);vertical-align:top}'
    + '.dp-tb td:first-child{white-space:nowrap;color:#c8c8d8;width:1%}.dp-tb td:nth-child(2){white-space:nowrap;font-weight:800;color:#fff;width:1%}'
    + '.dp-trk{position:relative;height:76px;margin:8px 6px 0}.dp-trk .ln{position:absolute;left:0;right:0;top:44px;height:4px;border-radius:2px;background:rgba(255,255,255,.3)}'
    + '.dp-trk .tk{position:absolute;top:36px;width:2px;height:20px;background:#fff;transform:translateX(-1px)}.dp-trk .tk.st{width:0;border-left:2px dashed #fff;background:none}'
    + '.dp-trk .mk{position:absolute;top:37px;width:18px;height:18px;border-radius:50%;background:#fff;border:3px solid #0d0d18;box-shadow:0 0 0 2px #fff;transform:translateX(-9px)}'
    + '.dp-trk .lb{position:absolute;font-size:11.5px;white-space:nowrap;transform:translateX(-50%);color:#d6d6e2}.dp-trk .lb.up{top:0}.dp-trk .lb.up2{top:16px}.dp-trk .lb.me2{top:58px;font-weight:800;color:#fff;font-size:13px}.dp-trk .lb.al{transform:none}.dp-trk .lb.ar{transform:translateX(-100%)}'
    + '.dp-trk.dig{height:34px}.dp-trk.dig .ln{top:14px;height:10px;border-radius:5px;overflow:hidden}.dp-trk.dig .ln i{display:block;height:100%;background:#fff}.dp-trk.dig .me{position:absolute;top:-8px;font-size:20px;transform:translateX(-50%);line-height:0;color:#fff;background:inherit}.dp-stg{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;white-space:nowrap;opacity:.9}.dp-stg .mi{flex:none}'
    + '.dp-vfw{margin:4px 6px 0;max-width:420px}.dp-vf{display:block;width:100%;height:auto}.dp-vf text{font-size:11px;fill:#d6d6e2;font-family:inherit}'
    + '.dp-trkc{font-size:11.5px;color:#b4b4c6;margin:0 6px 4px}'
    + '.dp-log{margin:14px 0;border:1px dashed rgba(255,255,255,.4);border-radius:12px}.dp-log>summary{cursor:pointer;display:flex;justify-content:space-between;gap:10px;align-items:center;min-height:48px;padding:6px 14px;font-size:14px;font-weight:700;color:#fff;list-style:none}.dp-log>summary::-webkit-details-marker{display:none}.dp-log>summary span{font-size:12px;font-weight:400;color:#c8c8d8}.dp-log[open]>summary span{visibility:hidden}.dp-log>.dp-box{padding:0 14px 14px}'
    + '.dp-err{color:#fff;border:1px dashed rgba(255,255,255,.5);border-radius:8px;padding:6px 10px;margin:6px 0;font-size:12.5px}'
    + '@media(max-width:640px){.dp-btn{min-height:44px}.dp-box{font-size:14px}.dp-ad{padding:12px}.dp-nm{font-size:15px}.dp-cp{display:block;width:100%}.dp-num{font-size:13px}.dp-v{font-size:15.5px}.dp-ev{font-size:13.5px}.dp-say{font-size:15.5px}.dp-acct{font-size:13.5px}.dp-hint{font-size:12.5px}.dp-xtra{display:none}'
    + '.dp-tb,.dp-tb tbody,.dp-tb tr,.dp-tb td{display:block;width:auto}.dp-tb tr{padding:6px 0;border-top:1px solid rgba(255,255,255,.14)}.dp-tb td{border:0;padding:1px 0;white-space:normal!important}.dp-tb td:first-child{font-size:12px}.dp-tb td:first-child,.dp-tb td:nth-child(2){display:inline-block;width:auto;margin-right:8px}}';      // v1.13 手機:線索名稱和結果排同一行、說明在下一行(原本寬度被壓成 1% 變成一個字一行)
  function css() { if (document.getElementById('dp-css')) return; var s = document.createElement('style'); s.id = 'dp-css'; s.textContent = CSS; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n(x) { var v = parseFloat(x); return isFinite(v) ? v : 0; }
  function nt(v) { return 'NT$' + Math.round(v || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pc(x, dg) { var k = Math.pow(10, dg == null ? 0 : dg); return (Math.round(x * 100 * k) / k) + '%'; }
  function short(s, m) { s = String(s || ''); m = m || 24; return s.length > m ? s.slice(0, m) + '…' : s; }
  function md(d) { var p = String(d || '').split('-'); return p.length === 3 ? (+p[1]) + '/' + (+p[2]) : String(d || ''); }
  function act(x, t) { var a = x && x.actions; if (!a) return 0; for (var i = 0; i < a.length; i++) if (a[i].action_type === t) return n(a[i].value); return 0; }
  function val(x, t) { var a = x && x.action_values; if (!a) return 0; for (var i = 0; i < a.length; i++) if (a[i].action_type === t) return n(a[i].value); return 0; }
  function arr0(a) { return a && a[0] ? n(a[0].value) : 0; }
  function actK(x, t, k) { var a = x && x.actions; if (!a) return 0; for (var i = 0; i < a.length; i++) if (a[i].action_type === t) return n(a[i][k]); return 0; }
  function valK(x, t, k) { var a = x && x.action_values; if (!a) return 0; for (var i = 0; i < a.length; i++) if (a[i].action_type === t) return n(a[i][k]); return 0; }

  var RES_KEY = { purchase: 'purchase', message: 'onsite_conversion.messaging_conversation_started_7d', lead: 'lead' };
  var CAPPED = /COST_CAP|BID_CAP|MIN_ROAS|TARGET_COST/;
  var PLAT = { facebook: 'FB', instagram: 'IG', audience_network: '聯播網(別人的 App)', messenger: 'Messenger', threads: 'Threads', oculus: 'Oculus', whatsapp: 'WhatsApp' };
  var POS = { feed: '動態', facebook_reels: 'Reels', instagram_reels: 'Reels', facebook_stories: '限時動態', instagram_stories: '限時動態', marketplace: 'Marketplace', video_feeds: '影片動態', instream_video: '影片中插播', search: '搜尋結果',
    right_hand_column: '右欄', instagram_explore: '探索', instagram_explore_grid_home: '探索首頁', instagram_profile_feed: '個人檔案動態', instagram_profile_reels: '個人檔案 Reels', facebook_profile_feed: '個人檔案動態', an_classic: '橫幅／插頁', rewarded_video: '獎勵影片',
    messenger_inbox: '收件匣', messenger_stories: '限時動態', facebook_reels_overlay: 'Reels 上的廣告條', instagram_search: '搜尋結果', threads_feed: '動態', facebook_notification: '通知', biz_disco_feed: '商家探索' };
  function placeName(pf, ps) {
    var a = PLAT[pf] || pf || '不明', b = POS[ps] || String(ps || '').replace(/^(facebook|instagram|messenger|an)_/, '');
    if (pf === 'audience_network') return a;
    return a + ' ' + b;
  }
  function devName(v) { v = String(v || ''); if (/iphone|ipod/.test(v)) return 'iPhone'; if (/ipad/.test(v)) return 'iPad'; if (/android_smartphone/.test(v)) return 'Android 手機'; if (/android_tablet/.test(v)) return 'Android 平板'; if (/desktop/.test(v)) return '電腦'; return '其他裝置'; }
  function genderName(g) { return g === 'female' ? '女' : g === 'male' ? '男' : '性別不明'; }
  var RANK = { ABOVE_AVERAGE: '前段', AVERAGE: '中段', BELOW_AVERAGE_35: '後 35%', BELOW_AVERAGE_20: '後 20%', BELOW_AVERAGE_10: '後 10%' };
  var OBJ = { OUTCOME_SALES: '銷售(轉換)', CONVERSIONS: '銷售(轉換)', PRODUCT_CATALOG_SALES: '目錄銷售', OUTCOME_TRAFFIC: '流量', LINK_CLICKS: '流量', OUTCOME_AWARENESS: '觸及／知名度', REACH: '觸及', BRAND_AWARENESS: '知名度',
    OUTCOME_ENGAGEMENT: '互動', POST_ENGAGEMENT: '互動', VIDEO_VIEWS: '影片觀看', MESSAGES: '訊息', OUTCOME_LEADS: '名單', LEAD_GENERATION: '名單', OUTCOME_APP_PROMOTION: 'App' };

  function core(x, resKey) {
    return { spend: n(x.spend), imp: n(x.impressions), lc: n(x.inline_link_clicks), lpv: act(x, 'landing_page_view'), vc: act(x, 'view_content'), atc: act(x, 'add_to_cart'), co: act(x, 'initiate_checkout'),
      res: act(x, resKey), rev: resKey === 'purchase' ? val(x, 'purchase') : 0 };
  }
  function add(o, c) { for (var k in c) o[k] = (o[k] || 0) + c[k]; return o; }
  function rates(c) {
    return { cpm: c.imp > 0 ? c.spend / c.imp * 1000 : 0, ctr: c.imp > 0 ? c.lc / c.imp : 0, lpvR: c.lc > 0 ? c.lpv / c.lc : 0, atcR: c.lc > 0 ? c.atc / c.lc : 0, buyR: c.atc > 0 ? c.res / c.atc : 0,
      cvr: c.lc > 0 ? c.res / c.lc : 0, aov: c.res > 0 ? c.rev / c.res : 0, cpa: c.res > 0 ? c.spend / c.res : 0, roas: c.spend > 0 ? c.rev / c.spend : 0 };
  }
  //  跟帳號比:回傳 [狀態字, 倍數]。hi = 數字大比較好
  function cmp(v, base, hi) {
    if (!(base > 0) || !(v >= 0)) return ['沒得比', 0];
    var r = v / base, g = hi ? r : (r > 0 ? 1 / r : 0);
    return [g >= 1.2 ? '比帳號好' : g >= 0.8 ? '跟帳號差不多' : g >= 0.5 ? '偏弱' : '很弱', r];
  }
  function times(r) { return r >= 1 ? (Math.round(r * 10) / 10) + ' 倍' : '只有 ' + pc(r); }

  //  把一包拆分資料照某個鍵加總,找「錢花很多卻沒帶單」和「花少帶多」
  function split(rows, keyFn, resKey) {
    var m = {}, list = [];
    rows.forEach(function (x) { var k = keyFn(x); if (k == null) return; var o = m[k]; if (!o) { o = m[k] = { label: k, spend: 0, imp: 0, lc: 0, atc: 0, res: 0, rev: 0 }; list.push(o); }
      o.spend += n(x.spend); o.imp += n(x.impressions); o.lc += n(x.inline_link_clicks); o.atc += act(x, 'add_to_cart'); o.res += act(x, resKey); o.rev += val(x, 'purchase'); });
    list.sort(function (a, b) { return b.spend - a.spend; });
    return list;
  }
  //  機率檢查:照平均應該有 lam 個,實際 ≤ k 個的機率(太小 = 不是運氣)
  function ppois(k, lam) {
    if (k < 0) return 0; if (lam <= 0) return 1;
    if (lam > 200) { var z = (k + 0.5 - lam) / Math.sqrt(lam), t = 1 / (1 + 0.2316419 * Math.abs(z)), dd = 0.3989423 * Math.exp(-z * z / 2), p = dd * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
    var term = Math.exp(-lam), sum = term; for (var i = 1; i <= k; i++) { term *= lam / i; sum += term; } return Math.min(1, sum);
  }
  //  回傳 {sig, leak, gold, enough}。漏 = 花很多卻沒帶單,而且「只是運氣」的機率不到 2%;賺 = 花少帶多,同樣要過機率檢查
  function finding(segs, unitWord) {
    var ts = 0, tr = 0, ta = 0; segs.forEach(function (s) { ts += s.spend; tr += s.res; ta += s.atc; });
    var useAtc = tr < 6, tot = useAtc ? ta : tr, f = { segs: segs, ts: ts, sig: useAtc ? '次加購' : unitWord, enough: ts > 0 && (useAtc ? ta >= 20 : tr >= 6), useAtc: useAtc, top: segs[0] || null };
    if (!f.enough) return f;
    var leak = null, gold = null;
    segs.forEach(function (s) {
      var sh = s.spend / ts, v = useAtc ? s.atc : s.res, ex = sh * tot;
      s.sh = sh; s.v = v; s.vs = v / tot; s.ex = ex;
      if (sh >= 0.15 && ex >= 5 && v <= ex * 0.5 && ppois(Math.round(v), ex) < 0.02) { var w = s.spend * (1 - v / ex); if (!leak || w > leak.w) { leak = s; s.w = w; } }
      if (sh >= 0.05 && v >= 3 && v >= ex * 1.5 && 1 - ppois(Math.round(v) - 1, ex) < 0.02) { var g = v - ex; if (!gold || g > gold.g) { gold = s; s.g = g; } }
    });
    f.leak = leak; f.gold = gold;
    return f;
  }
  function leakTxt(f, what) { var s = f.leak; return what + '「' + s.label + '」花 ' + pc(s.sh) + ' 的錢(' + nt(s.spend) + '),只帶 ' + Math.round(s.v) + ' ' + f.sig + '(照比例該有 ' + Math.round(s.ex) + ')'; }
  function goldTxt(f, what) { var s = f.gold; return what + '「' + s.label + '」花 ' + pc(s.sh) + ' 的錢,帶 ' + Math.round(s.v) + ' ' + f.sig + '(照比例只該有 ' + Math.round(s.ex) + ')'; }

  // ── 主分析 ────────────────────────────────────────────────
  //  d = 儀表板資料;deep = {ads_full, by_age_gender, by_placement, by_product}(各是 rows 陣列,可缺);opt = {goal, target, cap, log, today}
  function analyze(d, deep, opt) {
    opt = opt || {};
    var goal = opt.goal || 'purchase', resKey = RES_KEY[goal] || 'purchase', sales = goal === 'purchase';
    var unit = sales ? '單' : goal === 'message' ? '則私訊' : '筆名單';
    var target = opt.target || 3, capCost = opt.cap || 0, log = opt.log || [], today = opt.today || '';
    var full = deep.ads_full || [], dAds = {}, capSet = {};
    (d.ads || []).forEach(function (a) { dAds[a.id] = a; });
    (d.campaigns || []).forEach(function (c) { if (CAPPED.test(c.bidStrategy || '')) capSet[c.name] = 1; });
    function idx(rows) { var m = {}; (rows || []).forEach(function (x) { (m[x.ad_id] || (m[x.ad_id] = [])).push(x); }); return m; }
    var ag = idx(deep.by_age_gender), pl = idx(deep.by_placement), pr = idx(deep.by_product);
    var setById = {}; (deep.adsets || []).forEach(function (z) { setById[z.id] = z; });
    var adInfo = {}; (deep.ads || []).forEach(function (z) { adInfo[z.id] = z; });
    var hr = idx(deep.by_hour), campBest = {};
    function isGoalAd(x) {
      var ob = x.objective || '', og = x.optimization_goal || '';
      if (goal === 'message') return /REPLIES|CONVERSATIONS|MESSAG/i.test(og) || /MESSAG/i.test(ob);
      if (goal === 'lead') return /LEAD/i.test(og) || /LEAD/i.test(ob) || /OFFSITE_CONVERSIONS/.test(og);
      return /SALES|CONVERSIONS/.test(x.objective || '') && !/LINK_CLICKS|LANDING_PAGE_VIEWS|REACH|IMPRESSIONS|THRUPLAY|POST_ENGAGEMENT|VIDEO_VIEWS/.test(x.optimization_goal || ''); }

    //  帳號基準:只算「以成交為目標」的廣告
    var B = {}, BV = { imp: 0, v3: 0, thru: 0 }, all = {}, camp = {}, campN = {};
    var BX = { res: 0, view: 0, plays: 0, v3: 0, p25: 0, p50: 0, p75: 0, p95: 0, p100: 0, imp: 0, cmt: 0, co: 0, coRes: 0 };      // v1.4 沒用到的資料全部拿來當旁證的基準
    full.forEach(function (x) { var c = core(x, resKey); if (!(c.spend > 0)) return; add(all, c); if (!isGoalAd(x)) return; BX.res += c.res; BX.view += actK(x, resKey, '1d_view'); BX.imp += c.imp; BX.cmt += act(x, 'comment'); if (c.co > 0) { BX.co += c.co; BX.coRes += c.res; }
      var pl0 = arr0(x.video_play_actions); if (pl0 > 0 && act(x, 'video_view') >= c.imp * 0.02) { BX.plays += pl0; BX.v3 += act(x, 'video_view'); BX.p25 += arr0(x.video_p25_watched_actions); BX.p50 += arr0(x.video_p50_watched_actions); BX.p75 += arr0(x.video_p75_watched_actions); BX.p95 += arr0(x.video_p95_watched_actions); BX.p100 += arr0(x.video_p100_watched_actions); }
      if (c.imp >= 5000) { var cb = campBest[x.campaign_id], ct0 = c.lc / c.imp; if (!cb || ct0 > cb.ctr) campBest[x.campaign_id] = { ctr: ct0, id: x.ad_id, name: x.ad_name }; }
      add(B, c); add(camp[x.campaign_id] || (camp[x.campaign_id] = {}), c); campN[x.campaign_id] = (campN[x.campaign_id] || 0) + 1;
      var plays = arr0(x.video_play_actions); if (plays > 0 && act(x, 'video_view') >= c.imp * 0.02) { BV.imp += c.imp; BV.v3 += act(x, 'video_view'); BV.thru += arr0(x.video_thruplay_watched_actions); } });
    var br = rates(B), ra = rates(all);
    if (sales && ra.roas > 0) { br.roas = ra.roas; br.cpa = ra.cpa; br.aov = ra.aov; }      // v1.1 帳號平均用整個帳號(跟總覽同一個數字),不是只算成交型廣告
    br.hook = BV.imp > 0 ? BV.v3 / BV.imp : 0; br.hold = BV.v3 > 0 ? BV.thru / BV.v3 : 0;
    //  v1.11 老闆 12/26:試挖金要看商品價格。購物型 = 花到「一單的售價」還沒成交才算挖夠(照標準撒 1 元撈回 3 元,花一單售價應該來 3 單);訊息／名單沒有售價,維持約 3 則的成本
    //  實測:撈回不到 3 元的帳號,「一單售價」會比「3 單成本」低,只用售價反而更早喊停 → 兩條取高的,只會放寬、不會收緊
    var line0 = br.cpa > 0 ? Math.max(1000, br.cpa * 3, sales ? br.aov : 0) : (capCost > 0 ? Math.max(1000, capCost * 3) : 0);     // 「挖夠了沒礦」那條線:約 3 單的成本(帳號版;每支廣告優先用自己活動的)

    var hasActive = (d.ads || []).length > 0, catalogAd = {};
    var rowsAll = full.filter(function (x) { return n(x.spend) > 0; }).sort(function (a, b) { return n(b.spend) - n(a.spend); });
    var floor = Math.max(300, (all.spend || 0) * 0.005);
    var out = [];
    rowsAll.forEach(function (x) {
      var c = core(x, resKey); if (c.spend < floor) return;
      var r = rates(c), a = dAds[x.ad_id] || {}, goalAd = isGoalAd(x), capped = !!capSet[x.campaign_name] || CAPPED.test(a.bidStrategy || '') || /【\s*CIBS/i.test(x.campaign_name || '');
      var off = hasActive && !dAds[x.ad_id];
      var ck = [], ev = [];          // ck = 全部線索;ev = 可以拿來當證據的(分數大的先講)
      //  比較對象:同一個活動裡的其他廣告(同一批人、同一種出價,差別才是素材本身);不夠多才退回跟帳號比
      var rt = /再行銷|retarget|remarketing/i.test(x.campaign_name || ''), u1 = unit.charAt(0);
      var peer = {}, ct = camp[x.campaign_id]; if (ct) for (var kk in ct) peer[kk] = ct[kk] - (goalAd ? c[kk] : 0);
      var usePeer = goalAd && peer.imp >= 20000 && peer.lc >= 300 && peer.res >= 5;
      var pb = usePeer ? rates(peer) : br, pn = usePeer ? '同活動其他廣告' : '帳號';
      function C(g, s, t, tag) { ck.push({ g: g, s: s, t: t, tag: tag || '有數據' }); }
      function E(w, t) { ev.push({ w: w, t: t }); }

      // 1 挖到哪了(判斷線照這個活動自己的一單成本算:不同商品成本差很多,不能全帳號用同一條線)
      var ctAll = camp[x.campaign_id], own = ctAll && ctAll.res >= 5, pAov = sales ? (own ? ctAll.rev / ctAll.res : br.aov) : 0, pCost = (own ? ctAll.spend / ctAll.res : br.cpa) * 3, byPrice = pAov > pCost && pAov > 1000, line = own ? Math.max(1000, pCost, pAov) : line0, unitCost = ctAll && ctAll.res >= 5 ? ctAll.spend / ctAll.res : br.cpa, lineSrc = ctAll && ctAll.res >= 5 ? '這個活動' : '帳號';
      var stage, stageTxt;
      if (!goalAd) { stage = 'other'; stageTxt = '這支不是用成交在跑的(目的:' + (OBJ[x.objective] || x.objective || '不明') + '),不用成交判'; }
      else if (c.res === 0 && line > 0 && c.spend < line) { stage = 'dig'; stageTxt = '還沒挖夠:花 ' + nt(c.spend) + ',判斷線 ' + nt(line) + '(' + (byPrice ? lineSrc + '一單平均賣的金額:花到一單的售價還沒成交才算挖夠' : lineSrc + '約 3 ' + unit + '的成本') + ',最少 NT$1,000)'; }
      else if (c.res === 0) { stage = 'empty'; stageTxt = '挖夠了沒礦:花 ' + nt(c.spend) + (line > 0 ? '(超過判斷線 ' + nt(line) + ')' : '') + '還是 0 ' + unit; }
      else if (c.res < 3 && line > 0 && unitCost > 0 && ppois(c.res, c.spend / unitCost) < 0.05) { stage = 'pricey'; stageTxt = '有 ' + c.res + ' ' + unit + '但太貴:花 ' + nt(c.spend) + ',照' + lineSrc + '的成本應該有 ' + Math.round(c.spend / unitCost) + ' ' + unit; }
      else if (c.res < 3) { stage = 'vein'; stageTxt = '有礦脈但樣本少:' + c.res + ' ' + unit + ',再多一兩' + unit + '才算數'; }
      else { stage = 'found'; stageTxt = '挖到了:' + c.res + ' ' + unit; }
      C('挖到哪了', stage === 'dig' ? '還沒挖夠' : stage === 'empty' ? '挖夠了沒礦' : stage === 'vein' ? '有礦脈' : stage === 'pricey' ? '有單但太貴' : stage === 'found' ? '挖到了' : '不用成交判', stageTxt);
      // 2 花費占比
      var shr = all.spend > 0 ? c.spend / all.spend : 0;
      C('占帳號多少錢', shr >= 0.3 ? '主力' : shr >= 0.08 ? '中等' : '小量', '這段期間花 ' + nt(c.spend) + ',占整個帳號 ' + pc(shr));
      // 3 撈回 / 成本
      var good = null;      // true 達標、false 沒達、null 判不了
      if (goalAd && sales) {
        if (c.res > 0) { good = r.roas >= target ? true : r.roas >= target * 0.7 ? null : false;
          C('撒 1 元撈回', r.roas >= target ? '達標' : r.roas >= target * 0.7 ? '接近標準' : '沒達標', '撈回 ' + r.roas.toFixed(2) + ' 元(標準 ' + target + ';帳號平均 ' + br.roas.toFixed(2) + ')'); }
        else C('撒 1 元撈回', '0', '還沒有成交,算不出來');
      } else if (goalAd) {
        var std = capCost > 0 ? capCost : br.cpa;
        if (c.res > 0 && std > 0) { var k = r.cpa / std; good = k <= 1 ? true : k <= 1.3 ? null : false;
          C('一' + unit.charAt(0) + '花多少', k <= 1 ? '達標' : k <= 1.3 ? '接近標準' : '太貴', nt(r.cpa) + '(' + (capCost > 0 ? '你設的上限 ' + nt(capCost) : '帳號平均 ' + nt(br.cpa)) + ')'); }
      }
      // 4 一單成本
      if (goalAd && sales && c.res > 0) { var k4 = cmp(r.cpa, br.cpa, false); C('釣一條花多少', k4[0], '一單 ' + nt(r.cpa) + '(帳號平均 ' + nt(br.cpa) + ')'); }
      // 5 一單多大
      var fac = [];        // 拆因:[名稱, 好壞倍數(>1 比較好), 文字]
      if (goalAd && sales && c.res >= 3 && br.aov > 0) { var k5 = cmp(r.aov, br.aov, true); C('一條魚多大', k5[0], '一單平均賣 ' + nt(r.aov) + '(帳號平均 ' + nt(br.aov) + ')'); fac.push(['aov', k5[1], (k5[1] < 1 ? '一單只賣 ' : '一單賣到 ') + nt(r.aov) + '(帳號平均 ' + nt(br.aov) + ')', true]); }
      // 6 曝光價(再行銷池子小,本來就貴,不拿來比)
      if (rt) C('撒飼料的價錢', '不比', '每千次曝光 ' + nt(r.cpm) + '。再行銷的池子小,曝光本來就貴,不拿來跟別人比');
      else if (c.imp >= 2000 && pb.cpm > 0) { var k6 = cmp(r.cpm, pb.cpm, false); C('撒飼料的價錢', k6[0].replace('帳號', pn), '每千次曝光 ' + nt(r.cpm) + '(' + pn + ' ' + nt(pb.cpm) + ')'); if (goalAd) fac.push(['cpm', k6[1] > 0 ? 1 / k6[1] : 0, (k6[1] > 1 ? '曝光比' + pn + '貴,是 ' + times(k6[1]) : '曝光比' + pn + '便宜,' + times(k6[1])) + '(每千次 ' + nt(r.cpm) + ')', true]); }
      else C('撒飼料的價錢', '資料不夠', '曝光不到 2,000 次', '資料不夠');
      // 7 吸不吸睛
      if (c.imp >= 2000 && pb.ctr > 0) { var k7 = cmp(r.ctr, pb.ctr, true); C('魚會不會游過來', k7[0].replace('帳號', pn), '點擊率 ' + pc(r.ctr, 2) + '(' + pn + ' ' + pc(pb.ctr, 2) + ')'); if (goalAd) fac.push(['ctr', k7[1], '點擊率 ' + pc(r.ctr, 2) + ',' + (k7[1] < 1 ? '只有' + pn + '的 ' + pc(k7[1]) : '是' + pn + '的 ' + times(k7[1])), k7[1] >= 1 || ppois(c.lc, c.imp * pb.ctr) < 0.05]); }
      else C('魚會不會游過來', '資料不夠', '曝光不到 2,000 次', '資料不夠');
      // 8 有沒有真的進站
      if (!sales) { /* 訊息／名單廣告不進網站,不看這一條 */ }
      else if (c.lc >= 100 && c.lpv > 0) { var lv = r.lpvR; C('點了有沒有真的進站', lv >= 0.7 ? '正常' : lv >= 0.5 ? '偏弱' : '很弱', c.lc + ' 次點擊、' + c.lpv + ' 次真的開到頁面(' + pc(lv) + ')' + (lv < 0.5 ? ',一半以上沒等到頁面開完:誤點或網頁太慢' : ''));
        if (lv < 0.5) E(3, c.lc + ' 次點擊只有 ' + pc(lv) + ' 真的開到頁面(誤點或網頁太慢)'); }
      else if (c.lc >= 100) C('點了有沒有真的進站', '沒資料', '這個帳號沒回傳「開到頁面」的數字', '資料不夠');
      // 9 咬餌
      if (sales && c.lc >= 100 && pb.atcR > 0) { var k9 = cmp(r.atcR, pb.atcR, true); C('進來有沒有咬餌(加購)', k9[0].replace('帳號', pn), c.lc + ' 次點擊、' + c.atc + ' 次加購(' + pc(r.atcR, 1) + ';' + pn + ' ' + pc(pb.atcR, 1) + ')');
        if (goalAd) fac.push(['atc', k9[1], '點進來的人加購率 ' + pc(r.atcR, 1) + ',' + (k9[1] < 1 ? '只有' + pn + '的 ' + pc(k9[1]) : '是' + pn + '的 ' + times(k9[1])), k9[1] >= 1 || ppois(c.atc, c.lc * pb.atcR) < 0.05]); }
      else if (sales) C('進來有沒有咬餌(加購)', '資料不夠', '點擊不到 100 次(加購 ' + c.atc + ' 次)', '資料不夠');
      // 10 釣起來
      if (sales && c.atc >= 10 && pb.buyR > 0) { var k10 = cmp(r.buyR, pb.buyR, true); C('咬了有沒有釣起來', k10[0].replace('帳號', pn), c.atc + ' 次加購、' + c.res + ' 單(每 ' + (c.res > 0 ? Math.round(c.atc / c.res) : '—') + ' 次加購成 1 單;' + pn + '每 ' + Math.round(1 / pb.buyR) + ' 次)');
        if (goalAd) fac.push(['buy', k10[1], c.atc + ' 次加購' + (k10[1] < 1 ? '只成 ' : '就成 ') + c.res + ' 單(' + pn + '每 ' + Math.round(1 / pb.buyR) + ' 次加購成 1 單)', k10[1] >= 1 || ppois(c.res, c.atc * pb.buyR) < 0.05]); }
      else if (sales) C('咬了有沒有釣起來', '資料不夠', '加購不到 10 次', '資料不夠');
      //  點了之後成交的比例(第 2 層用;訊息／名單品牌直接看這個)
      if (goalAd && c.lc >= 100 && pb.cvr > 0) { var k11 = cmp(r.cvr, pb.cvr, true);
        if (!sales) C('點了會不會' + (goal === 'message' ? '私訊' : '留資料'), k11[0].replace('帳號', pn), c.lc + ' 次點擊、' + c.res + ' ' + unit + '(' + pc(r.cvr, 1) + ';' + pn + ' ' + pc(pb.cvr, 1) + ')');
        fac.push(['cvr2', k11[1], '點了之後只有 ' + pc(r.cvr, 2) + ' 會' + (sales ? '買' : goal === 'message' ? '私訊' : '留資料') + '(' + pn + ' ' + pc(pb.cvr, 2) + ')', k11[1] >= 1 || ppois(c.res, c.lc * pb.cvr) < 0.05]); }
      // 11 頻率
      var fq = n(x.frequency) || n(a.frequency), fqTh = rt ? 8 : 3.5;
      if (fq > 0) { C('同一個人看幾次', fq >= fqTh ? '太多次' : fq >= fqTh * 0.8 ? '偏多' : '正常', '平均每人看 ' + fq.toFixed(1) + ' 次' + (rt ? '(再行銷本來就會看比較多次,超過 8 次才算多)' : fq >= fqTh ? '(同一批人一直看,容易膩)' : '')); if (fq >= fqTh) E(2, '平均每人已經看 ' + fq.toFixed(1) + ' 次'); }
      // 12 近 3 天走勢
      var t = a.trend, drop = 0;
      if (t && t.last3 && t.prev7 && t.last3.impressions >= 1000 && t.prev7.impressions >= 2000 && t.prev7.ctr) {
        drop = (t.prev7.ctr - t.last3.ctr) / t.prev7.ctr;
        C('最近 3 天比前 7 天', drop >= 0.3 ? '明顯變差' : drop >= 0.15 ? '變差' : drop <= -0.15 ? '變好' : '持平', '點擊率' + (drop >= 0 ? '掉 ' : '升 ') + pc(Math.abs(drop)));
        if (drop >= 0.3) E(3, '最近 3 天點擊率比前 7 天掉 ' + pc(drop));
      } else C('最近 3 天比前 7 天', '資料不夠', '近 3 天曝光太少,看不出走勢', '資料不夠');
      // 13–14 影片(真的是影片才看:3 秒觀看至少占曝光 2%)
      var plays = arr0(x.video_play_actions), v3 = act(x, 'video_view'), thru = arr0(x.video_thruplay_watched_actions), hookK = null;
      if (plays > 0 && c.imp >= 2000 && v3 >= c.imp * 0.02 && br.hook > 0) {
        var hook = v3 / c.imp; hookK = cmp(hook, br.hook, true);
        C('影片前 3 秒留不留得住', hookK[0], '每 100 次曝光有 ' + Math.round(hook * 100) + ' 次看超過 3 秒(帳號影片平均 ' + Math.round(br.hook * 100) + ')');
        var hold = v3 > 0 ? thru / v3 : 0, hk = cmp(hold, br.hold, true), aw = arr0(x.video_avg_time_watched_actions);
        C('影片看不看得完', hk[0], '看超過 3 秒的人裡 ' + pc(hold) + ' 看到 15 秒或看完(帳號平均 ' + pc(br.hold) + ')' + (aw ? ',平均看 ' + aw + ' 秒' : ''));
        if (hookK[1] < 0.7) E(2, '影片前 3 秒留人只有帳號影片的 ' + pc(hookK[1]));
      } else C('影片', '不是影片', '這支是圖片或輪播,沒有影片觀看的數字');
      // ── v1.4 以前抓了沒用的,全部拿來對(沒問題就只留在線索表,有問題才講一句) ──
      //  a 歸因:這些成交有多少是「只看到、沒點」就算進來的
      var vw1 = actK(x, resKey, '1d_view'), vShare = c.res > 0 ? vw1 / c.res : 0, bShare = BX.res > 0 ? BX.view / BX.res : 0;
      if (goalAd && c.res >= 5) {
        var clickRoas = sales && c.spend > 0 ? (c.rev - valK(x, 'purchase', '1d_view')) / c.spend : 0;
        C('成交是點了才買,還是只看到', vShare >= 0.4 ? '灌水嫌疑' : vShare >= 0.25 ? '偏多' : '正常', c.res + ' ' + unit + '裡 ' + Math.round(vw1) + ' ' + unit + '(' + pc(vShare) + ')是只看到沒點就算的(帳號平均 ' + pc(bShare) + ')' + (sales ? ';只算有點的,撈回 ' + clickRoas.toFixed(2) + ' 元' : ''));
        if (vShare >= 0.4) E(3, c.res + ' ' + unit + '裡有 ' + pc(vShare) + ' 是「只看到沒點」就算進來的' + (sales ? ',只算有點的撈回 ' + clickRoas.toFixed(2) + ' 元' : ''));
      }
      //  b 門市／離線回傳的單(網站以外)
      var offN = act(x, 'offline_conversion.purchase'), offV = val(x, 'offline_conversion.purchase');
      if (sales && offN > 0) { var omR = c.spend > 0 ? (c.rev + offV) / c.spend : 0;
        var offVw = actK(x, 'offline_conversion.purchase', '1d_view'), offNote = offN > 0 && offVw / offN >= 0.5 ? ';其中 ' + pc(offVw / offN) + ' 是只看到沒點就算的,當參考' : '';
        C('門市回傳的單', '有', '另外有 ' + Math.round(offN) + ' 單是門市(離線)回傳的、' + nt(offV) + ';連門市一起算,撈回 ' + omR.toFixed(2) + ' 元' + offNote);
        if (goalAd && omR >= r.roas * 1.3 && offN >= 3) E(3, '連門市回傳的 ' + Math.round(offN) + ' 單一起算,撈回 ' + omR.toFixed(2) + ' 元(只算網站是 ' + r.roas.toFixed(2) + ')' + offNote); }
      //  c 是不是同一批人一直點、d 點了有沒有真的離開 FB
      var uq = n(x.unique_inline_link_clicks), ob = arr0(x.outbound_clicks), rch = n(x.reach);
      if (c.lc >= 200 && uq > 0) { var ur = uq / c.lc; C('是不是同一批人重複點', ur < 0.6 ? '重複很多' : '正常', c.lc + ' 次點擊來自 ' + Math.round(uq) + ' 個人(平均每人點 ' + (c.lc / uq).toFixed(1) + ' 次)'); if (ur < 0.6) E(2, c.lc + ' 次點擊其實只有 ' + Math.round(uq) + ' 個人,同一批人重複點'); }
      if (sales && c.lc >= 200 && ob > 0) { var orr = ob / c.lc; C('點了有沒有真的離開 FB', orr < 0.7 ? '很多沒出去' : '正常', c.lc + ' 次點擊裡 ' + Math.round(ob) + ' 次真的離開 FB 去網站(' + pc(Math.min(1, orr)) + ')'); if (orr < 0.7) E(2, c.lc + ' 次點擊只有 ' + pc(orr) + ' 真的離開 FB 去網站'); }
      if (rch > 0) C('碰到多少人', '—', '觸及 ' + Math.round(rch) + ' 人,每碰到 1,000 人花 ' + nt(c.spend / rch * 1000));
      //  e 影片黏著度(v1.6:整條留存線都看——開始、1/4、一半、3/4、快看完、看完,加上看到 30 秒的)
      var pl1 = arr0(x.video_play_actions), vcurve = null;
      if (pl1 >= 1000 && act(x, 'video_view') >= c.imp * 0.02 && BX.plays > 0) {
        var PT = [['1/4', 'p25'], ['一半', 'p50'], ['3/4', 'p75'], ['快看完', 'p95'], ['看完', 'p100']];
        var mine = PT.map(function (q) { return arr0(x['video_' + q[1] + '_watched_actions']) / pl1; }), basec = PT.map(function (q) { return BX[q[1]] / BX.plays; });
        var s30 = arr0(x.video_30_sec_watched_actions) / pl1;
        //  每一段留下的比例(這支 vs 帳號影片):前段 = 開始→1/4,中段 = 1/4→3/4,後段 = 3/4→看完
        var seg3 = function (a) { return [a[0], a[0] > 0 ? a[2] / a[0] : 0, a[2] > 0 ? a[4] / a[2] : 0]; };
        var m3 = seg3(mine), b3 = seg3(basec), nm3 = ['前段(一開始)', '中段', '後段(結尾)'], wi = -1, wr = 0.7;
        for (var vi = 0; vi < 3; vi++) { if (b3[vi] > 0 && m3[vi] / b3[vi] < wr && (vi === 0 || mine[vi === 1 ? 0 : 2] * pl1 >= 200)) { wr = m3[vi] / b3[vi]; wi = vi; } }
        var stick = basec[2] > 0 ? mine[2] / basec[2] : 0;       // 黏著度:看到 3/4 的比例,跟帳號影片比
        var line1 = '每 100 個開始看的人:' + PT.map(function (q, i) { return q[0] + ' 剩 ' + (Math.round(mine[i] * 1000) / 10); }).join('、') + (s30 > 0 ? ';看到 30 秒的 ' + (Math.round(s30 * 1000) / 10) + ' 個' : '') + '(帳號影片:' + PT.map(function (q, i) { return (Math.round(basec[i] * 1000) / 10); }).join('／') + ')';
        C('影片黏著度', wi === 0 ? '一開始就滑走' : wi === 1 ? '中段跑掉' : wi === 2 ? '結尾沒人看' : stick >= 2 ? '很黏' : '正常', line1);
        vcurve = { mine: mine, base: basec, labels: PT.map(function (q) { return q[0]; }), worst: wi };
        if (wi === 0) E(3, '影片一開始就被滑走:每 100 個開始看的只有 ' + Math.round(mine[0] * 100) + ' 個看到 1/4(帳號影片 ' + Math.round(basec[0] * 100) + ' 個)。換開頭,後面先不用動');
        else if (wi === 1) E(3, '影片中段留不住:看到 1/4 的人裡只有 ' + pc(m3[1]) + ' 撐到 3/4(帳號影片 ' + pc(b3[1]) + ')。中間太拖,剪短或把重點往前放');
        else if (wi === 2) E(2, '影片結尾沒人看:看到 3/4 的人裡只有 ' + pc(m3[2]) + ' 看完(帳號影片 ' + pc(b3[2]) + ')。價格、優惠、「去哪買」不要放最後');
        else if (stick >= 2 && mine[2] * pl1 >= 200) E(2, '影片很黏:看到 3/4 的比例是帳號影片的 ' + (Math.round(stick * 10) / 10) + ' 倍,這種開頭和節奏可以當範本');
      }
      //  f 留言、分享、收藏
      var cm = act(x, 'comment'), sh = act(x, 'post'), sv = act(x, 'onsite_conversion.post_save'), rc = act(x, 'post_reaction');
      if (c.imp >= 2000 && (cm + sh + sv + rc) > 0) {
        var cmR = cm / c.imp, bCm = BX.imp > 0 ? BX.cmt / BX.imp : 0, many = cm >= 10 && bCm > 0 && cmR >= bCm * 3;
        C('留言、分享、收藏', many ? '留言特別多' : '—', '留言 ' + Math.round(cm) + '、分享 ' + Math.round(sh) + '、收藏 ' + Math.round(sv) + '、按讚等 ' + Math.round(rc));
        if (many && goalAd && !(good === true)) E(3, '留言特別多(' + Math.round(cm) + ' 則,是帳號平均的 ' + (cmR / bCm).toFixed(1) + ' 倍)但成交沒跟上:去看留言在問什麼(價格、尺寸、還是負評)');
      }
      //  g 更細的漏斗:看商品、結帳、填付款資料
      var pay = act(x, 'add_payment_info'), wl = act(x, 'add_to_wishlist'), srch = act(x, 'search');
      if (sales && (c.vc + c.co + pay) > 0) {
        var bCo = BX.co > 0 ? BX.coRes / BX.co : 0, coBad = c.co >= 10 && bCo > 0 && c.res / c.co < bCo * 0.6 && ppois(c.res, c.co * bCo) < 0.05;
        C('看商品、結帳、填付款', coBad ? '卡在結帳' : '—', '看商品 ' + Math.round(c.vc) + ' 次、開始結帳 ' + Math.round(c.co) + ' 次' + (pay ? '、填付款資料 ' + Math.round(pay) + ' 次' : '') + '、成交 ' + c.res + ' 單' + (wl ? ';加入願望清單 ' + Math.round(wl) + ' 次' : '') + (srch ? ';站內搜尋 ' + Math.round(srch) + ' 次' : ''));
        if (coBad) E(4, '走到結帳 ' + Math.round(c.co) + ' 次只成 ' + c.res + ' 單(照帳號比例該有 ' + Math.round(c.co * bCo) + ' 單):卡在付款、運費或結帳頁,請廠商自己走一次');
      }
      //  h 受眾怎麼設的(v1.6:讀廣告組合設定;窄不窄要跟曝光價、頻率一起看才講)
      var aset = setById[x.adset_id], tg = aset && aset.targeting;
      if (tg) {
        var nm = function (a) { return (a || []).map(function (q) { return q.name || q.id; }); };
        var ints = []; (tg.flexible_spec || []).forEach(function (fs) { ['interests', 'behaviors', 'life_events', 'work_positions', 'industries'].forEach(function (k) { ints = ints.concat(nm(fs[k])); }); });
        ints = ints.concat(nm(tg.interests));
        var cas = nm(tg.custom_audiences), exs = nm(tg.excluded_custom_audiences), adv = tg.targeting_automation && tg.targeting_automation.advantage_audience === 1;
        var geo = tg.geo_locations || {}, places = (geo.countries || []).concat(nm(geo.regions), nm(geo.cities));
        var genders = tg.genders && tg.genders.length === 1 ? (tg.genders[0] === 2 ? '只投女' : '只投男') : '男女都投';
        var span = (tg.age_max || 65) - (tg.age_min || 18), narrowSet = (ints.length > 0 || cas.length > 0 || span < 20 || (tg.genders && tg.genders.length === 1)) && !adv;
        var fcpm = null; fac.forEach(function (q) { if (q[0] === 'cpm') fcpm = q; });
        var costly = !rt && fcpm && usePeer && fcpm[1] < 0.77, crowded = fq >= (rt ? 8 : 3.5);
        C('受眾怎麼設的', narrowSet && (costly || crowded) ? '鎖太窄' : narrowSet ? '有鎖條件' : adv ? '交給 Meta 自己找' : '很寬', (tg.age_min || 18) + '–' + (tg.age_max || 65) + ' 歲、' + genders + '、地區 ' + (places.slice(0, 3).join('、') || '沒寫') + ';Advantage+ 受眾' + (adv ? '有開' : '沒開')
          + (ints.length ? ';鎖興趣 ' + ints.length + ' 個(' + ints.slice(0, 4).join('、') + (ints.length > 4 ? '…' : '') + ')' : ';沒鎖興趣') + (cas.length ? ';鎖名單 ' + cas.length + ' 份(' + cas.slice(0, 2).map(function (t) { return short(t, 18); }).join('、') + ')' : '') + (exs.length ? ';排除 ' + exs.length + ' 份名單' : ';沒有排除任何名單'));
        if (narrowSet && !rt && (costly || crowded)) E(3, '受眾鎖得窄(' + (ints.length ? '興趣 ' + ints.length + ' 個' : cas.length ? '名單 ' + cas.length + ' 份' : span < 20 ? '只投 ' + tg.age_min + '–' + tg.age_max + ' 歲' : genders) + '、沒開 Advantage+ 受眾)' + (costly ? ',曝光比同活動貴 ' + times(1 / fcpm[1]) : '') + (crowded ? ',每人已看 ' + fq.toFixed(1) + ' 次' : '') + ':複製一組放寬條件對照');
        var ls = aset.learning_stage_info;
        if (ls && ls.conversions != null) C('這一組學了幾單', '—', 'Meta 記這一組在學習期內累積 ' + ls.conversions + ' 次成交,標「' + (ls.status === 'LEARNING' ? '學習中' : ls.status === 'SUCCESS' ? '學習完成' : ls.status === 'FAIL' ? '學習受限' : ls.status) + '」(標籤只當參考)');
        var asp = aset.attribution_spec || [], vt = asp.filter(function (q) { return /VIEW/.test(q.event_type || ''); });
        if (asp.length) C('成交怎麼算進來的(設定)', vt.length ? '含只看到' : '只算有點', asp.map(function (q) { return (q.event_type === 'CLICK_THROUGH' ? '點了 ' : q.event_type === 'VIEW_THROUGH' ? '只看到 ' : q.event_type === 'ENGAGED_VIDEO_VIEW' ? '看影片超過幾秒 ' : q.event_type + ' ') + q.window_days + ' 天內'; }).join('、') + '成交都算這支的');
      }
      //  j 素材文案(v1.7):只做看得到的比對——開頭寫什麼、多長、有沒有講價格優惠;跟同活動點擊率最高的那支比。不猜「哪一句不好」
      var ai = adInfo[x.ad_id], cr = ai && ai.creative;
      var firstLine = function (t) { var ls = String(t || '').split(/\n+/).map(function (q) { return q.replace(/https?:\/\/\S+/g, '').trim(); }).filter(function (q) { return q.length >= 2; }); return ls[0] || ''; };
      if (cr && (cr.body || cr.title)) {
        var body = String(cr.body || ''), fl = firstLine(body) || String(cr.title || ''), hasPrice = /NT\$|\$\s?\d|\d+\s*元|折|優惠|免運|特價|現省|買.送|限時|\d+%/.test(body), blen = body.replace(/\s+/g, '').length;
        var bst = campBest[x.campaign_id], bcr = bst && bst.id !== x.ad_id && adInfo[bst.id] && adInfo[bst.id].creative, bfl = bcr ? (firstLine(bcr.body) || String(bcr.title || '')) : '';
        var fctr = null; fac.forEach(function (q) { if (q[0] === 'ctr') fctr = q; });
        var weak = fctr && fctr[3] && fctr[1] < 0.85, same = bfl && bfl === fl;
        C('文案開頭寫什麼', weak ? (same ? '文案一樣,差在畫面' : '點擊偏弱') : '—', '開頭:「' + short(fl, 44) + '」;全文約 ' + blen + ' 字;' + (hasPrice ? '有講價格或優惠' : '沒講價格或優惠') + (cr.call_to_action_type ? ';按鈕 ' + cr.call_to_action_type : '') + (bfl && !same ? ';同活動點擊率最高的「' + short(bst.name, 14) + '」開頭:「' + short(bfl, 44) + '」' : ''));
        if (weak && bfl) E(3, same ? '文案跟同活動點擊率最高的「' + short(bst.name, 14) + '」一樣,差的是影片／圖本身:換畫面,文案不用動' : '同活動點擊率最高的「' + short(bst.name, 14) + '」開頭寫「' + short(bfl, 34) + '」;這支寫「' + short(fl, 34) + '」');
      }
      var recs = ai && ai.recommendations;
      if (recs && recs.length) { C('Meta 自己的建議', recs.length + ' 則', recs.slice(0, 3).map(function (q) { return q.title || q.message || ''; }).filter(Boolean).join(';'), 'Meta 的說法'); E(1, 'Meta 建議:' + (recs[0].title || recs[0].message || '')); }
      //  k 這支廣告自己的時段(v1.7)
      var hRows = hr[x.ad_id];
      if (hRows && hRows.length) {
        var HB2 = [['半夜(0–6 點)', 0, 5], ['上午(6–12 點)', 6, 11], ['下午(12–18 點)', 12, 17], ['晚上(18–24 點)', 18, 23]];
        var fh = finding(split(hRows, function (z) { var hh = parseInt(String(z.hourly_stats_aggregated_by_advertiser_time_zone || '').slice(0, 2), 10); for (var bi = 0; bi < 4; bi++) if (hh >= HB2[bi][1] && hh <= HB2[bi][2]) return HB2[bi][0]; return null; }, resKey), unit);
        C('這支幾點有人買', fh.enough ? (fh.leak ? '有漏' : fh.gold ? '有好時段' : '正常') : '資料不夠', fh.segs.map(function (z) { return z.label + ' ' + pc(z.spend / (fh.ts || 1)) + ' 的錢、' + Math.round(fh.useAtc ? z.atc : z.res) + ' ' + fh.sig; }).join(';'), fh.enough ? '有數據' : '資料不夠');
        if (fh.leak) E(3, leakTxt(fh, '時段')); if (fh.gold) E(2, goldTxt(fh, '時段'));
      }
      //  i 跟 Meta 自己除好的數字對一下(共用:對不上就是我或 Meta 其中一邊的算法不一樣,要查)
      var mc = 0; (x.cost_per_action_type || []).forEach(function (q) { if (q.action_type === resKey) mc = n(q.value); });
      if (goalAd && c.res > 0 && mc > 0) { var dif = Math.abs(mc - r.cpa) / mc; C('跟 Meta 自己算的對一下', dif <= 0.02 ? '對得上' : '對不上', '我算的一' + u1 + ' ' + nt(r.cpa) + ',Meta 給的 ' + nt(mc) + (dif > 0.02 ? '(差 ' + pc(dif) + ',這支的數字先打個問號)' : '')); if (dif > 0.02) E(2, '我算的一' + u1 + '成本(' + nt(r.cpa) + ')跟 Meta 給的(' + nt(mc) + ')對不上,這支的數字先打個問號'); }
      // 15–17 Meta 三項評比(只當旁證)
      [['quality_ranking', '素材品質'], ['engagement_rate_ranking', '互動'], ['conversion_rate_ranking', '轉換']].forEach(function (p) {
        var v = x[p[0]];
        if (!v || v === 'UNKNOWN') C('Meta 評比:' + p[1], '沒給', 'Meta 沒給評比(曝光不夠多)', 'Meta 的說法');
        else { C('Meta 評比:' + p[1], RANK[v] || v, '跟搶同一批人的其他廣告比,排在' + (RANK[v] || v) + '(只當旁證,不單獨當理由)', 'Meta 的說法'); if (/BELOW/.test(v)) E(1, 'Meta 評比「' + p[1] + '」排在' + (RANK[v] || v)); }
      });
      // 18–19 誰在看
      var seg = { leak: null, gold: null }, agRows = ag[x.ad_id];
      if (agRows) {
        var fg = finding(split(agRows, function (z) { return genderName(z.gender); }, resKey), unit);
        var fa = finding(split(agRows, function (z) { return z.age ? z.age + ' 歲' : null; }, resKey), unit);
        var fx = finding(split(agRows, function (z) { return genderName(z.gender) + ' ' + (z.age || '') + ' 歲'; }, resKey), unit);
        C('誰在看:性別', fg.enough ? (fg.leak ? '有漏' : '正常') : '資料不夠', fg.segs.slice(0, 3).map(function (s) { return s.label + ' ' + pc(s.spend / (fg.ts || 1)) + ' 的錢、' + Math.round(fg.useAtc ? s.atc : s.res) + ' ' + fg.sig; }).join(';'), fg.enough ? '有數據' : '資料不夠');
        C('誰在看:年齡', fa.enough ? (fa.leak ? '有漏' : '正常') : '資料不夠', fa.segs.slice(0, 4).map(function (s) { return s.label + ' ' + pc(s.spend / (fa.ts || 1)) + ' 的錢、' + Math.round(fa.useAtc ? s.atc : s.res) + ' ' + fa.sig; }).join(';'), fa.enough ? '有數據' : '資料不夠');
        [fx, fa, fg].forEach(function (f) { if (f.leak && (!seg.leak || f.leak.w > seg.leak.s.w)) seg.leak = { f: f, s: f.leak }; if (f.gold && (!seg.gold || f.gold.g > seg.gold.s.g)) seg.gold = { f: f, s: f.gold }; });
        if (seg.leak) E(4, leakTxt(seg.leak.f, ''));
        if (seg.gold) E(3, goldTxt(seg.gold.f, ''));
      } else C('誰在看:性別／年齡', '沒抓到', '這支沒有年齡性別的拆分資料', '資料不夠');
      // 20–21 版位、裝置
      var plc = { leak: null, gold: null }, plRows = pl[x.ad_id];
      if (plRows) {
        var fp = finding(split(plRows, function (z) { return placeName(z.publisher_platform, z.platform_position); }, resKey), unit);
        var fd = finding(split(plRows, function (z) { return devName(z.impression_device); }, resKey), unit);
        C('版位', fp.enough ? (fp.leak ? '有漏' : '正常') : '資料不夠', fp.segs.slice(0, 4).map(function (s) { return s.label + ' ' + pc(s.spend / (fp.ts || 1)) + ' 的錢、' + Math.round(fp.useAtc ? s.atc : s.res) + ' ' + fp.sig; }).join(';'), fp.enough ? '有數據' : '資料不夠');
        C('裝置', fd.enough ? (fd.leak ? '有漏' : '正常') : '資料不夠', fd.segs.slice(0, 3).map(function (s) { return s.label + ' ' + pc(s.spend / (fd.ts || 1)) + ' 的錢、' + Math.round(fd.useAtc ? s.atc : s.res) + ' ' + fd.sig; }).join(';'), fd.enough ? '有數據' : '資料不夠');
        if (fp.leak) { plc.leak = { f: fp, s: fp.leak }; E(4, leakTxt(fp, '版位')); }
        if (fp.gold) { plc.gold = { f: fp, s: fp.gold }; E(2, goldTxt(fp, '版位')); }
        if (fd.leak) E(3, leakTxt(fd, '裝置'));
      } else C('版位／裝置', '沒抓到', '這支沒有版位的拆分資料', '資料不夠');
      // 22 商品
      var prod = null, prRows = pr[x.ad_id];
      var prSum = 0; (prRows || []).forEach(function (z) { prSum += n(z.spend); });
      if (prRows && prRows.length >= 3 && prSum >= c.spend * 0.5) {
        catalogAd[x.ad_id] = 1;
        var ps = split(prRows, function (z) { var s = String(z.product_id || ''), i = s.indexOf(','); return (i > 0 ? s.slice(i + 1) : s).trim() || null; }, resKey);
        var withSpend = ps.filter(function (s) { return s.spend >= 50; }), sold = ps.filter(function (s) { return s.res > 0; }), best = ps.slice().sort(function (p, q) { return q.res - p.res || q.spend - p.spend; })[0], topS = ps[0], pts = 0;
        ps.forEach(function (s) { pts += s.spend; });
        prod = { top: topS, best: best, n: withSpend.length, sold: sold.length };
        var ptxt = '目錄廣告,' + withSpend.length + ' 個商品有花到錢、' + sold.length + ' 個有帶單。錢最多:「' + short(topS.label, 22) + '」' + pc(topS.spend / (pts || 1)) + '、' + Math.round(topS.res) + ' ' + unit
          + (best && best !== topS && best.res > 0 ? ';帶單最多:「' + short(best.label, 22) + '」' + Math.round(best.res) + ' ' + unit + '、只花 ' + pc(best.spend / (pts || 1)) : '');
        C('商品', best && best !== topS && best.res >= 2 && topS.res < best.res ? '錢和單不在同一個商品' : '正常', ptxt);
        if (best && best !== topS && best.res >= 3 && topS.res < best.res * 0.5 && topS.spend / (pts || 1) >= 0.15) E(3, '錢最多花在「' + short(topS.label, 18) + '」(' + pc(topS.spend / (pts || 1)) + '、' + Math.round(topS.res) + ' ' + unit + '),帶單最多的卻是「' + short(best.label, 18) + '」(' + Math.round(best.res) + ' ' + unit + ')');
      }
      else C('商品', '不是目錄廣告', '這支只賣固定的商品,沒有「哪個商品」的拆分');
      // 23 上線幾天、學習標籤
      if (a.ageDays != null) C('上線幾天', a.ageDays <= 3 ? '剛上' : a.ageDays >= 30 ? '老素材' : '正常', '上線 ' + a.ageDays + ' 天' + (a.learning ? ';Meta 標「' + (a.learning === 'LEARNING' ? '學習中' : a.learning === 'SUCCESS' ? '學習完成' : a.learning === 'FAIL' ? '學習受限' : a.learning) + '」(實測這個標籤不準,只當參考)' : ''));
      // 24 最近動過什麼
      var recent = null;
      log.forEach(function (e) { if (!e || !e.date || !today) return; var gap = (new Date(today + 'T00:00:00Z') - new Date(e.date + 'T00:00:00Z')) / 86400000;
        if (gap < 0 || gap > 7) return; var nm = e.name || ''; if (nm && (nm === x.ad_name || nm === x.adset_name || nm === x.campaign_name)) { if (!recent || e.date > recent.date) recent = { date: e.date, zh: e.zh || e.event || '改過設定', gap: gap, pct: e.pct }; } });
      C('最近 7 天動過什麼', recent ? (recent.gap <= 3 ? '剛改過' : '改過') : '沒動', recent ? md(recent.date) + ' ' + recent.zh : '這支、它的組合和活動 7 天內都沒改過');
      // 25 出價方式、26 目的
      C('出價方式', capped ? '成本上限類' : '自動出價', capped ? '有設成本／出價上限:買不到便宜的量就不花,花不出去是設計,不是壞掉' : '最高流量(自動出價)');
      C('廣告目的', goalAd ? '成交' : '不是成交', (OBJ[x.objective] || x.objective || '不明') + (x.optimization_goal ? ';最佳化:' + x.optimization_goal : ''));

      // ── 拆因:一層一層往下找最偏的那一段 ──
      //  第 1 層:撈回 = 一單多大 ÷ 一單成本(跟帳號比)。第 2 層:一單成本 = 曝光價 ÷ 點擊率 ÷ 成交率(跟同活動其他廣告比)。第 3 層:成交率 = 加購率 × 加購後買完的比例
      var F = {}; fac.forEach(function (f) { F[f[0]] = f; });
      function bad(f) { return f && f[3] && f[1] > 0 && f[1] < 0.85; }       // 偏弱而且不是運氣(過機率檢查)
      var cause = null;
      if (goalAd && c.res >= 1 && stage !== 'vein') {
        //  第 1 層:一單成本不比別人貴、卻還是沒達標 → 卡在「一單賣多少」,不是廣告
        var cpaRef = pb.cpa > 0 ? pb.cpa : br.cpa, cpaK = r.cpa > 0 && cpaRef > 0 ? cpaRef / r.cpa : 0;
        if (sales && c.res >= 3 && r.roas < target && cpaK >= 0.9) cause = ['aov', r.roas / target, '一單只賣 ' + nt(r.aov) + ':要撈回 ' + target + ' 元,一單成本得壓到 ' + nt(r.aov / target) + ',現在 ' + nt(r.cpa) + '(' + pn + ' ' + nt(cpaRef) + ',' + (cpaK >= 1 ? '已經比較便宜' : '差不多') + ')', true];
        else {
          var l2 = [F.ctr, F.cvr2].concat(rt || !usePeer ? [] : [F.cpm]).filter(bad).sort(function (p, q) { return p[1] - q[1]; })[0];
          if (l2 && l2[0] === 'cvr2' && sales) { var l3 = [F.atc, F.buy].filter(bad).sort(function (p, q) { return p[1] - q[1]; })[0]; cause = l3 || l2; }
          else cause = l2 || null;
        }
      }
      var bestF = null; fac.forEach(function (f) { if (f[0] !== 'cvr2' && f[1] >= 1.2 && f[1] < 50 && (!bestF || f[1] > bestF[1])) bestF = f; });
      ev.sort(function (p, q) { return q.w - p.w; });
      function pick(k, skip, minW) { var o = []; ev.forEach(function (e) { if (o.length < k && e.w >= (minW || 2) && (skip || []).indexOf(e.t) < 0) o.push(e.t); }); return o; }

      // ── 一句結論 ──
      var V = { tone: 'wait', who: '同事', what: '', ev: [] };
      var head = sales ? '撈回 ' + r.roas.toFixed(2) + ' 元(標準 ' + target + ';帳號平均 ' + br.roas.toFixed(2) + ')、' + c.res + ' 單' : '一' + u1 + ' ' + nt(r.cpa) + '(帳號平均 ' + nt(br.cpa) + ')、' + c.res + ' ' + unit;
      var boost = (campN[x.campaign_id] || 0) > 1 ? '它跟別支擠在同一個活動裡搶不到預算:複製一支出來單獨給小預算跑,原本那支不要動' : '日預算加 20%(一次只加 20%,3 天內不要再加)';
      var lk = seg.leak || plc.leak, tiredTh = rt ? 8 : 3.5;
      //  v1.16 老闆 12/28:成本上限(CIBS)剛上線或剛改過的第一週,成本會先衝到上限的 2～3 倍再慢慢降(Meta 原廠的說法,正常)→ 這一週完全不評好壞
      var capStart = capped ? (recent ? recent.date : (a.ageDays != null && a.ageDays <= 7 && today ? new Date(new Date(today + 'T00:00:00Z') - a.ageDays * 86400000).toISOString().slice(0, 10) : '')) : '';
      if (capStart) {
        var capTill = new Date(new Date(capStart + 'T00:00:00Z').getTime() + 7 * 86400000).toISOString().slice(0, 10);
        V.tone = 'hold'; V.what = '先不要動:成本上限(CIBS)' + (recent ? md(recent.date) + ' 才改過' : '才上線 ' + a.ageDays + ' 天') + ',第一週成本會先衝到上限的 2～3 倍再慢慢降,這是正常的。' + md(capTill) + ' 以後再看好壞;這一週不要動上限、不要關';
        V.ev = [head, recent ? md(recent.date) + ' ' + recent.zh : '上線 ' + a.ageDays + ' 天'];
      } else if (recent && recent.gap <= 3) {
        V.tone = 'hold'; V.what = '先不要動:' + md(recent.date) + ' 才改過,至少再跑 3 天再判';
        V.ev = [md(recent.date) + ' ' + recent.zh, stageTxt];
      } else if (!goalAd) {
        //  流量／觸及／互動:看帶來的人會不會加購
        var per = c.vc > 0 ? c.spend / c.vc : 0, bper = B.vc > 0 ? B.spend / B.vc : 0;
        if (!sales) { V.tone = 'wait'; V.what = '這支是' + (OBJ[x.objective] || '曝光') + '廣告,不是用' + unit.slice(1) + '在跑的,不拿' + unit.slice(1) + '成本判。有沒有幫到後面的' + unit.slice(1) + ',目前還沒驗'; V.ev = ['花 ' + nt(c.spend) + '、曝光 ' + Math.round(c.imp) + ' 次、點擊 ' + c.lc + ' 次、' + Math.round(c.res) + ' ' + unit, '要驗的話:看它開跑前後,整個帳號每天的' + unit.slice(1) + '數有沒有變多']; }
        else if (sales && c.lc >= 200 && br.atcR > 0 && r.atcR < br.atcR * 0.35) { V.tone = 'act'; V.what = '這支帶來的人不買:關掉把錢還給成交廣告,或只留很小的預算當曝光'; V.ev = [c.lc + ' 次點擊只有 ' + c.atc + ' 次加購(' + pc(r.atcR, 1) + ';成交廣告 ' + pc(br.atcR, 1) + ')', '花 ' + nt(c.spend) + ',' + Math.round(c.res) + ' 單']; }
        else if (sales && c.lc >= 200 && br.atcR > 0 && r.atcR >= br.atcR * 0.8) { V.tone = 'keep'; V.what = '這支帶來的人會加購,不是只做心安的,可以留'; V.ev = ['加購率 ' + pc(r.atcR, 1) + '(成交廣告 ' + pc(br.atcR, 1) + ')', per > 0 && bper > 0 ? '帶一個人看商品 ' + nt(per) + '(成交廣告 ' + nt(bper) + ')' : '花 ' + nt(c.spend)]; }
        else { V.tone = 'wait'; V.what = '不用成交判;點擊還不夠多,看不出帶來的人會不會買'; V.ev = [stageTxt, c.lc + ' 次點擊、' + c.atc + ' 次加購']; }
      } else if (capped && c.res === 0 && c.spend < (line || 1e9)) {
        V.tone = 'wait'; V.what = '成本上限活動,花不出去是正常的,不用處理'; V.ev = [stageTxt, '有設上限:市價買不到就不花'];
      } else if (stage === 'dig') {
        var bite = sales && c.lc >= 100 && c.atc === 0;
        V.tone = 'wait';
        V.what = bite ? '再跑到 ' + nt(line) + ' 就判;目前一次加購都沒有,先準備替補素材' : (sales && c.atc >= 10 && (!F.atc || F.atc[1] >= 0.8) ? '有人咬餌(' + c.atc + ' 次加購),值得挖完:花到 ' + nt(line) + ' 還是 0 ' + unit + '再關' : '繼續跑,還不能判;花到 ' + nt(line) + ' 還是 0 ' + unit + '再關');
        V.ev = [stageTxt, sales ? (c.lc + ' 次點擊、' + c.atc + ' 次加購' + (F.atc ? '(加購率是' + pn + '的 ' + pc(F.atc[1]) + ')' : '')) : (c.lc + ' 次點擊')];
      } else if (stage === 'empty') {
        V.tone = 'act';
        if (sales && c.atc >= 8 && (!F.atc || F.atc[1] >= 0.7)) {
          V.who = '廠商'; V.what = '有人加購卻沒人買完,先別怪素材:請廠商查這個商品的庫存、價格、運費和結帳能不能走完';
          V.ev = [c.atc + ' 次加購、0 單' + (pb.buyR > 0 ? '(照' + pn + '的比例應該有 ' + Math.max(1, Math.round(c.atc * pb.buyR)) + ' 單)' : ''), '花 ' + nt(c.spend) + ',超過判斷線 ' + nt(line)];
        } else if (F.ctr && F.ctr[1] >= 0.8) {
          V.what = '關掉這支:會點不會買,吸到的人不對' + (lk ? ';同一個素材要再試,換一組避開「' + lk.s.label + '」' : '');
          V.ev = ['點擊率 ' + pc(r.ctr, 2) + '(跟' + pn + '差不多)但 ' + c.lc + ' 次點擊只有 ' + c.atc + ' 次加購、0 單', lk ? leakTxt(lk.f, '') : '花 ' + nt(c.spend) + ',超過判斷線 ' + nt(line)];
        } else if (!F.ctr) {
          V.what = '關掉這支:花超過判斷線還是 0 ' + unit + '。曝光還太少,看不出是素材還是受眾的問題,要再試就換一個開頭重上';
          V.ev = ['花 ' + nt(c.spend) + '(超過判斷線 ' + nt(line) + ')0 ' + unit, '曝光 ' + Math.round(c.imp) + ' 次、點擊 ' + c.lc + ' 次'];
        } else {
          V.what = '關掉這支:沒人想點,素材本身不吸引人';
          V.ev = ['花 ' + nt(c.spend) + '(超過判斷線 ' + nt(line) + ')0 ' + unit, F.ctr ? F.ctr[2] : '點擊 ' + c.lc + ' 次'];
        }
      } else if (stage === 'pricey') {
        V.tone = 'act'; V.what = cause && cause[0] !== 'aov' ? '有單但貴到不划算,先降預算或關掉;' + (cause[0] === 'ctr' ? '素材不吸睛' : cause[0] === 'cpm' ? '曝光買貴了' : cause[0] === 'buy' ? '加購多、買完少(請廠商查結帳)' : '點進來的人不買') : '有單但貴到不划算:先降預算或關掉,把錢讓給同活動其他廣告';
        V.ev = [stageTxt, cause ? cause[2] : (pick(1)[0] || head)];
      } else if (stage === 'vein') {
        V.tone = 'wait'; V.what = '有成交但只有 ' + c.res + ' ' + unit + ',先留著不動,累積到 3 ' + unit + '以上再判';
        V.ev = [stageTxt, sales ? '撈回 ' + r.roas.toFixed(2) + ' 元(標準 ' + target + '),單數太少這個數字會亂跳' : '一' + u1 + ' ' + nt(r.cpa)];
        if (sales && r.roas >= target * 1.3 && shr < 0.1) V.what = '黑馬候選:花很少就有成交,先留著;再成交 1–2 ' + unit + '就複製到主力活動';
      } else {
        //  有 3 單以上:先分「達標／帳號裡算好的／跟帳號差不多／在拖」
        var rel = sales ? (br.roas > 0 ? r.roas / br.roas : 1) : (r.cpa > 0 && br.cpa > 0 ? br.cpa / r.cpa : 1);
        var noStd = !sales && !(capCost > 0);        // 訊息／名單品牌還沒設「一則最多花多少」:沒有絕對標準,只能跟帳號平均比
        var cls = noStd ? (rel >= 1.2 ? 'better' : rel < 0.8 ? 'drag' : 'mid') : good === true ? 'good' : rel >= 1.2 ? 'better' : (rel < 0.8 || shr >= 0.15) ? 'drag' : 'mid';
        var tired = fq >= tiredTh || drop >= 0.3, tiredTxt = fq >= tiredTh ? '平均每人已經看 ' + fq.toFixed(1) + ' 次' : '最近 3 天點擊率比前 7 天掉 ' + pc(drop);
        if (cls === 'good') {
          V.tone = 'keep';
          if (tired) { V.what = '留著不要動,但開始變膩了:這週先備好 2–3 支接棒素材'; V.ev = [head, tiredTxt]; }
          else if (shr < 0.1 && c.res >= 5 && !capped) { V.tone = 'act'; V.what = '黑馬:只花帳號 ' + pc(shr) + ' 的錢就達標。' + boost; V.ev = [head, bestF ? bestF[2] : (seg.gold ? goldTxt(seg.gold.f, '') : '花 ' + nt(c.spend))]; }
          else { V.what = capped ? '留著,不要動它(成本上限活動,量不大是正常的)' : '留著,不要動它'; V.ev = [head, bestF ? bestF[2] : (seg.gold ? goldTxt(seg.gold.f, '') : '占帳號 ' + pc(shr) + ' 的錢')]; }
        } else if (cls === 'better') {
          V.tone = 'keep';
          if (noStd && shr < 0.1 && c.res >= 5 && !capped && !tired) { V.tone = 'act'; V.what = '黑馬:一' + u1 + '比帳號平均便宜 ' + pc(1 - r.cpa / br.cpa) + ',卻只拿到 ' + pc(shr) + ' 的錢。' + boost; }
          else V.what = (sales && r.roas >= target * 0.85 ? '接近標準,留著不要動' : '帳號裡算好的,留著') + (tired ? ';開始變膩了,先備接棒素材' : '') + (sales ? '。離標準的差距是整個帳號的問題,不是它' : '');
          V.ev = [head, tired ? tiredTxt : (bestF ? bestF[2] : (seg.gold ? goldTxt(seg.gold.f, '') : '占帳號 ' + pc(shr) + ' 的錢'))];
        } else if (cls === 'mid' && !(cause && cause[0] !== 'aov' && cause[1] < 0.6)) {
          V.tone = 'hold'; V.what = '不是這支在拖:它跟帳號平均差不多,先不動' + (lk ? '。有一處漏錢可以另開一組對照' : '') + (tired ? '。開始變膩了,先備接棒素材' : '');
          V.ev = [head, lk ? leakTxt(lk.f, '') : (cause ? cause[2] : '曝光價、點擊率、成交率都在' + pn + '的 85% 以上')];
        } else {
          V.tone = 'act';
          var k0 = cause ? cause[0] : '';
          var pRoas = usePeer && sales ? pb.roas : 0;
          if (k0 !== 'buy' && pRoas > 0 && c.res >= 5 && r.roas < pRoas * 0.7) {
            var campShr = ctAll && ctAll.spend > 0 ? c.spend / ctAll.spend : 0;
            if (campShr >= 0.5) V.what = '這個活動 ' + pc(campShr) + ' 的錢都壓在它身上,卻是裡面最不划算的。不要一次關(會斷量):先把這個活動的日預算降 20–30%,同時把同活動撈回比較好的那幾支複製出來單獨養';
            else V.what = '這支是同一個活動裡最不划算的:' + (/ASC|advantage\+/i.test(x.campaign_name || '') ? '關掉它(ASC 不能單獨降一支的預算),錢會自己流到同活動其他廣告' : '預算先砍一半,把錢讓給同活動其他廣告');
            V.ev = ['撈回 ' + r.roas.toFixed(2) + ' 元,同活動其他廣告 ' + pRoas.toFixed(2) + ' 元(花了 ' + nt(c.spend) + '、' + c.res + ' 單)', cause ? cause[2] : (pick(1)[0] || '一單 ' + nt(r.cpa) + '(同活動其他廣告 ' + nt(pb.cpa) + ')')];
          }
          else if (k0 === 'aov') { V.who = '同事＋廠商'; V.what = '有成交,但一單賣太少、賺不回廣告費:別換素材,改主打高單價商品,或做組合／滿額把一單拉大'; V.ev = [cause[2], '賣一單扣掉廣告費只剩 ' + nt(r.aov - r.cpa) + '(還沒扣商品成本)']; }
          else if (k0 === 'buy') { V.who = '廠商'; V.what = '加購的人多、買完的人少,不是素材問題:請廠商查庫存、運費門檻、結帳流程,或補一個限時優惠推一把'; V.ev = [cause[2], pick(1)[0] || head]; }
          else if (k0 === 'atc' || k0 === 'cvr2') {
            if (lk) { V.what = '人不對:錢大多花在不買的人身上。這支先降預算,另開一組鎖' + (seg.gold ? '「' + seg.gold.s.label + '」' : '會買的那群') + '對照'; V.ev = [leakTxt(lk.f, ''), seg.gold ? goldTxt(seg.gold.f, '') : cause[2]]; }
            else if (goal === 'message') { V.who = '同事'; V.what = '會點進來但不私訊:請點進這支的對話看一遍——是不是一進去就貼公版大圖或超長公版文、一直叫人加 LINE 跳來跳去、價格或對象沒講清楚'; V.ev = [cause[2], pick(1)[0] || head]; }      // v1.14 老闆 12/26:私訊廣告沒有落地頁,問題在對話那一段;對話內容 Meta 不給,只能請人看
            else { V.who = '同事＋廠商'; V.what = '會點進來但不' + (sales ? '加購' : '留資料') + ':素材講的和點進去看到的對不上,先對價格、主圖、落地頁第一屏'; V.ev = [cause[2], pick(1)[0] || head]; }
          }
          else if (k0 === 'ctr') { V.what = '不夠吸睛:換開頭(前 3 秒／第一張圖),商品和受眾先不要動'; V.ev = [cause[2], hookK && hookK[1] < 0.8 ? '影片前 3 秒留人只有' + pn + '影片的 ' + pc(hookK[1]) : (pick(1)[0] || head)]; }
          else if (k0 === 'cpm' && ((hookK && hookK[1] < 0.7) || /BELOW/.test(x.engagement_rate_ranking || '') || /BELOW/.test(x.quality_ranking || ''))) { V.what = '曝光買貴了,而且素材留不住人(沒人停下來看的素材,Meta 會收比較貴):換開頭,受眾先不要動'; V.ev = [cause[2], hookK && hookK[1] < 0.7 ? '影片前 3 秒留人只有帳號影片的 ' + pc(hookK[1]) : (pick(1, null, 1)[0] || head)]; }
          else if (k0 === 'cpm') { V.what = '曝光買貴了,不是素材差:先看第 ③ 關是不是大家一起貴、有沒有自己人互搶,再決定要不要放寬受眾'; V.ev = [cause[2], pick(1)[0] || head]; }
          else if (lk) { V.what = '每一段都不算差,但錢漏在不買的地方:另開一組避開「' + lk.s.label + '」對照'; V.ev = [leakTxt(lk.f, ''), head]; }
          else { V.tone = 'hold'; V.what = '成績比帳號差,但每一段都找不到明顯壞掉的地方:先不動,看第 ③ 關大盤和檔期'; V.ev = [head, '曝光價、點擊率、成交率都在' + pn + '的 85% 以上']; }
          if (good === null && V.tone === 'act' && shr < 0.15) V.tone = 'hold';
        }
      }
      //  已經關掉的(不在「進行中廣告」裡):不給動作,只回頭看關得對不對
      if (off) {
        var was = V.tone; V.tone = 'off'; V.who = '回頭看';
        if (stage === 'found' && good === true) { V.what = '已經關了,但關的時候是達標的:可以重開,或複製一支再跑'; V.early = 1; }
        else if (stage === 'found' || stage === 'pricey') V.what = '已經關了,關得合理' + (cause ? ':' + (cause[0] === 'aov' ? '沒到標準,一單成本也壓不下去' : cause[0] === 'ctr' ? '不夠吸睛' : cause[0] === 'cpm' ? '曝光買貴' : cause[0] === 'buy' ? '加購多、買完少' : '點進來的人不買') : (was === 'keep' ? '?它在帳號裡其實算好的,有需要可以再開' : ''));
        else if (stage === 'empty') V.what = '已經關了,關得合理:花超過判斷線還是 0 ' + unit;
        else if (stage === 'dig') V.what = '已經關了:還沒花到判斷線就關,看不出好壞' + (sales && c.atc >= 5 ? ';當時有 ' + c.atc + ' 次加購,缺素材時可以再給它一次機會' : '');
        else if (stage === 'vein') V.what = '已經關了:只有 ' + c.res + ' ' + unit + ',樣本太少看不出好壞';
        else V.what = '已經關了(不是用成交在跑的廣告)';
        V.ev = [goalAd && c.res > 0 ? head : stageTxt, cause ? cause[2] : (goalAd && c.res > 0 ? stageTxt : (pick(1)[0] || '花 ' + nt(c.spend)))];
      }
      if (V.ev.length < 2) { var more = pick(2 - V.ev.length, V.ev); V.ev = V.ev.concat(more); }
      V.ev = V.ev.filter(Boolean).slice(0, 2);
      //  v1.2 每支一條「位置條」:像股票的區間條,一眼看出這支站在哪(帳號平均、標準各一個刻度)
      var viz = null;
      if (goalAd && c.res === 0 && line > 0) viz = { k: 'dig', v: c.spend, line: line };
      else if (goalAd && sales && c.res > 0) viz = { k: 'roas', v: r.roas, avg: br.roas, std: target };
      else if (goalAd && c.res > 0) viz = { k: 'cost', v: r.cpa, avg: br.cpa, std: capCost };
      out.push({ stage: stage, vcurve: vcurve, viz: viz, sales: sales && goalAd, id: x.ad_id, name: x.ad_name, campaign: x.campaign_name, adset: x.adset_name, c: c, r: r, share: shr, stage: stage, verdict: V, checks: ck, extra: pick(3, V.ev, 1) });
    });

    //  整個帳號:錢花在哪、單從哪來
    var acct = [];
    var alerts = [];
    function segLine(segs, what) { var f = finding(segs, unit); if (!f.ts) return;
      var s = what + ':' + f.segs.slice(0, 3).map(function (z) { return z.label + ' ' + pc(z.spend / f.ts) + ' 的錢、' + Math.round(f.useAtc ? z.atc : z.res) + ' ' + f.sig + (!f.useAtc && z.res > 0 ? '(一' + unit.charAt(0) + ' ' + nt(z.spend / z.res) + ')' : ''); }).join(';') + '。';
      if (f.leak) { s += '<b>漏:' + esc(leakTxt(f, '')) + '。</b>'; alerts.push(what + '有漏:' + leakTxt(f, '')); }
      if (f.gold) { s += '<b>賺:' + esc(goldTxt(f, '')) + '。</b>'; alerts.push(what + '有賺:' + goldTxt(f, '')); }
      acct.push(s); }
    function acctLine(rows, keyFn, what) { if (!rows || !rows.length) return; segLine(split(rows, keyFn, resKey), what); }
    acctLine(deep.by_age_gender, function (z) { return genderName(z.gender) + ' ' + (z.age || '') + ' 歲'; }, '誰在買');
    acctLine(deep.by_placement, function (z) { return placeName(z.publisher_platform, z.platform_position); }, '在哪裡看到');
    acctLine(deep.by_placement, function (z) { return devName(z.impression_device); }, '用什麼裝置');
    acctLine((deep.by_product || []).filter(function (z) { return catalogAd[z.ad_id]; }), function (z) { var s = String(z.product_id || ''), i = s.indexOf(','); return short((i > 0 ? s.slice(i + 1) : s).trim(), 20) || null; }, '賣了什麼(目錄廣告)');
    //  v1.4 時段、地區(帳號層;來自 CPA 診斷那包,不另外敲 Meta)
    var dg = deep.diag, rk = sales ? 'purchases' : goal === 'message' ? 'messages' : 'leads';
    if (dg && dg.hourly && dg.hourly.length) {
      var HB = [['半夜(0–6 點)', 0, 5], ['上午(6–12 點)', 6, 11], ['下午(12–18 點)', 12, 17], ['晚上(18–24 點)', 18, 23]];
      segLine(HB.map(function (b) { var o = { label: b[0], spend: 0, res: 0, atc: 0 }; dg.hourly.forEach(function (h) { if (h.hour >= b[1] && h.hour <= b[2]) { o.spend += h.spend || 0; o.res += h[rk] || 0; } }); return o; }).sort(function (p, q) { return q.spend - p.spend; }), '幾點成交');
    }
    if (dg && dg.region && dg.region.length) {
      var RN = { Taipei: '台北', 'New Taipei': '新北', Taoyuan: '桃園', Taichung: '台中', Tainan: '台南', Kaohsiung: '高雄', Hsinchu: '新竹', Changhua: '彰化', Pingtung: '屏東', Yilan: '宜蘭', Miaoli: '苗栗', Yunlin: '雲林', Nantou: '南投', Chiayi: '嘉義', Keelung: '基隆', Hualien: '花蓮', Taitung: '台東', Penghu: '澎湖', Kinmen: '金門', Lienchiang: '連江' };
      var rname = function (k) { var b = String(k || '').replace(/ (City|County)$/, ''); return RN[b] || k; };
      var rs = dg.region.filter(function (z) { return z.cur; }).map(function (z) { return { label: rname(z.key), spend: z.cur.spend || 0, res: z.cur[rk] || 0, atc: 0, clk: z.cur.clicks || 0 }; }).sort(function (p, q) { return q.spend - p.spend; });
      var rres = 0, rsp = 0; rs.forEach(function (z) { rres += z.res; rsp += z.spend; });
      if (rres > 0) segLine(rs, '哪個縣市');
      else if (rsp > 0) acct.push('哪個縣市:' + rs.slice(0, 4).map(function (z) { return z.label + ' ' + pc(z.spend / rsp) + ' 的錢'; }).join('、') + '。Meta 不回傳各縣市的成交數,只看得到錢花在哪,所以這一項沒辦法判好壞。');
    }
    var note = '';
    if (sales && br.roas > 0 && br.roas < target * 0.7) note = '整個帳號撒 1 元撈回 ' + br.roas.toFixed(2) + ' 元,離標準 ' + target + ' 還有一段。這不是換掉哪一支就補得回來的,所以下面「要處理」只挑真的在拖、或有明確漏洞的;跟帳號差不多的寫「先別動」。';
    else if (sales && br.roas >= target) note = '整個帳號撒 1 元撈回 ' + br.roas.toFixed(2) + ' 元,已經到標準 ' + target + '。';
    if (sales && br.roas > 0 && br.roas < target && br.aov > 0) note += '帳號平均一單賣 ' + nt(br.aov) + '、一單成本 ' + nt(br.cpa) + ':要撈回 ' + target + ' 元,一單成本得壓到 ' + nt(br.aov / target) + '。';
    if (!sales && !(capCost > 0) && br.cpa > 0) note = '你還沒設「一' + unit + '最多花多少」,所以先跟帳號平均比(一' + unit.charAt(0) + ' ' + nt(br.cpa) + ')。在總覽右上角填單價和成交率,就會改用你的標準判。';
    var cnt = { act: 0, hold: 0, keep: 0, wait: 0, off: 0 }; out.forEach(function (o) { cnt[o.verdict.tone]++; });
    //  v1.15 整個帳號的全貌(每一支有花錢的廣告都算,不只判的那幾支):網站單／門市單分開、從點擊到買完每一關剩多少
    var whole = { spend: 0, buy: 0, rev: 0, offN: 0, offV: 0, lc: 0, lpv: 0, atc: 0, ic: 0 };
    full.forEach(function (x) {
      var sp = n(x.spend); if (!(sp > 0)) return;
      whole.spend += sp; whole.buy += act(x, 'purchase'); whole.rev += val(x, 'purchase');
      whole.offN += act(x, 'offline_conversion.purchase'); whole.offV += val(x, 'offline_conversion.purchase');
      whole.lc += act(x, 'link_click') || n(x.inline_link_clicks); whole.lpv += act(x, 'landing_page_view'); whole.atc += act(x, 'add_to_cart');
      whole.ic += act(x, 'initiate_checkout') || act(x, 'offsite_conversion.fb_pixel_initiate_checkout');
    });
    return { ads: out, acct: acct, base: br, line: line0, count: cnt, nAll: rowsAll.length, unit: unit, floor: floor, note: note, alerts: alerts, whole: whole };
  }

  // ── 畫面 ────────────────────────────────────────────────
  var PARTS = [['ads_full', '每支廣告全欄位'], ['by_age_gender', '年齡性別'], ['by_placement', '版位裝置'], ['by_product', '商品'], ['adsets', '廣告組合設定(受眾)'], ['ads', '素材文案、Meta 的建議'], ['by_hour', '每支廣告的時段']];
  var TONE = { act: '要處理', hold: '先別動', keep: '留著', wait: '再等等', off: '已關掉' };
  var store = {}, busy = false, recipeLog = [];
  function keyNow() { return M.state.brand + '|' + JSON.stringify(M.state.range || {}); }
  function host() { return document.getElementById('mon-deep'); }
  function rangeTxt() { var d = M.state.data, r = d && d.range; return r && r.since ? md(r.since) + '–' + md(r.until) : '上面選的日期'; }
  function twToday() { return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); }
  function callDeep(part, fresh) {
    if (M.deep) return M.deep(part, null, fresh);
    return Promise.resolve({ ok: false, error: '這一版還沒有接上深層資料' });
  }
  function load(fresh) {
    if (busy || !M.state.data) return; busy = true;
    var k = keyNow(), got = {}, errs = [], i = 0, stamp = null, trunc = [], meta = [];
    function step() {
      if (k !== keyNow()) { busy = false; delete tried[k]; if (store[k] && store[k].partial) delete store[k]; auto(); return; }      // v1.5 抓到一半換品牌／換日期:改抓新的那個(之前會卡在「這次沒抓到」)
      if (i >= PARTS.length && !got._diag) { got._diag = 1; draw('快好了:時段和地區…'); (M.diag ? M.diag() : Promise.resolve(null)).then(function (j) { meta.push({ name: '時段、縣市、年齡(CPA 診斷那包)', part: 'diagnose', ok: !!(j && j.ok), rows: j && j.ok ? ((j.hourly || []).length + (j.region || []).length) : 0, at: j && j.fetchedAt || '', cached: !!(j && j.cached), age: j && j.ageSec, err: j && j.error ? String(j.error).slice(0, 60) : '' }); if (j && j.ok) got.diag = j; step(); }, function () { step(); }); return; }
      if (i >= PARTS.length) { busy = false; store[k] = { deep: got, errs: errs, at: Date.now(), fetched: stamp, trunc: trunc, meta: meta }; draw(); return; }
      var p = PARTS[i];
      //  v1.7 邊抓邊顯示:每支廣告那包到了就先判,後面幾包到了再補線索(不用等全部)
      if (got.ads_full) store[k] = { deep: got, errs: errs, at: Date.now(), fetched: stamp, trunc: trunc, meta: meta, partial: 1 };
      draw('正在補 ' + (i + 1) + '/' + PARTS.length + ':' + p[1] + '…' + (got.ads_full ? '(下面先用已經到的資料判,到齊會再更新)' : '(第一次要等 Meta,大約 20–60 秒)'));
      callDeep(p[0], fresh).then(function (j) {
        meta.push({ name: p[1], part: p[0], ok: !!(j && j.ok && j.rows), rows: j && j.rows ? j.rows.length : 0, at: j && j.fetchedAt || '', cached: !!(j && j.cached), age: j && j.ageSec, trunc: !!(j && j.truncated), err: j && j.error ? String(j.error).slice(0, 60) : '' });
        if (j && j.ok && j.rows) { got[p[0]] = j.rows; if (j.truncated) trunc.push(p[1]); if (j.fetchedAt && (!stamp || j.fetchedAt < stamp)) stamp = j.fetchedAt; }
        else errs.push(p[1] + '沒抓到' + (j && j.error ? '(' + String(j.error).slice(0, 40) + ')' : ''));
        //  v1.9 護欄:Meta 一說「查太多次」就整串停下來,剩下的包不再抓(不硬闖,免得帳號被擋更久);要再抓由人按「重抓一次」
        if (j && j.code === 'RATE_LIMIT') {
          errs.push('Meta 暫時限制這個帳號的查詢次數(約 ' + (j.minutes || 10) + ' 分鐘),剩下的資料先不抓。下面用已經到的資料判;過幾分鐘再按「重抓一次」');
          busy = false; store[k] = { deep: got, errs: errs, at: Date.now(), fetched: stamp, trunc: trunc, meta: meta, limited: 1 }; draw(); return;
        }
        i++; setTimeout(step, j && j.cached ? 150 : 2500);       // 真的敲了 Meta 的,中間停 2.5 秒再抓下一包
      }, function () { errs.push(p[1] + '沒抓到'); i++; step(); });
    }
    step();
  }
  //  v1.10 挖到哪了:圖示＋字(圖示只是輔助,狀態看字)
  var STG = { dig: ['dig', '還沒挖夠'], empty: ['empty', '挖夠了沒礦'], vein: ['vein', '有礦脈'], pricey: ['vein', '有單但太貴'], found: ['found', '挖到了'] };
  function stg(o) { var s = STG[o.stage]; if (!s || !window.MON_ICON) return ''; return '<span class="dp-stg">' + MON_ICON.svg(s[0], 18, '', true) + s[1] + '</span>'; }
  function track(o) {
    var z = o.viz; if (!z) return '';
    var cl = function (x) { return Math.max(3, Math.min(97, x)); };
    if (z.k === 'dig') {
      var pct = Math.min(100, z.v / z.line * 100);
      return '<div class="dp-trk dig"><div class="ln"><i style="width:' + pct + '%"></i></div><span class="me" style="left:' + cl(pct) + '%">' + (window.MON_ICON ? MON_ICON.svg(z.v >= z.line ? 'empty' : 'dig', 26, '', true) : '⛏') + '</span></div>'
        + '<div class="dp-trkc">挖礦進度:已花 ' + nt(z.v) + ' ／ 判斷線 ' + nt(z.line) + '(' + (z.v >= z.line ? '挖到底了,還是 0 ' + esc(o.unit) : Math.round(pct) + '%') + ')</div>';
    }
    var mx = Math.max(z.v, z.avg || 0, z.std || 0) * 1.12 || 1, P = function (x) { return cl(x / mx * 100); };
    var f = z.k === 'roas' ? function (x) { return x.toFixed(2); } : function (x) { return nt(x); };
    var h = '<div class="dp-trk"><div class="ln"></div>';
    //  v1.12 三個字各佔一排(帳號平均／標準或上限／這支),數字再接近也不會疊在一起;靠邊的字改成靠左或靠右,手機不會被切掉
    var L = function (cls, x, t) { var p = P(x); return '<span class="lb ' + cls + (p < 25 ? ' al' : p > 75 ? ' ar' : '') + '" style="left:' + p + '%">' + t + '</span>'; };
    if (z.avg > 0) h += '<i class="tk" style="left:' + P(z.avg) + '%"></i>' + L('up', z.avg, '帳號平均 ' + f(z.avg));
    if (z.std > 0) h += '<i class="tk st" style="left:' + P(z.std) + '%"></i>' + L('up2', z.std, (z.k === 'roas' ? '標準 ' : '上限 ') + f(z.std));
    h += '<b class="mk" style="left:' + P(z.v) + '%"></b>' + L('me2', z.v, '這支 ' + f(z.v)) + '</div>';
    return h + '<div class="dp-trkc">' + (z.k === 'roas' ? '● = 這支撒 1 元撈回幾元,越右邊越好' : '● = 這支一' + esc(o.unit.charAt(0)) + '花多少,越左邊越便宜') + '</div>';
  }
  //  影片留存線:粗線 = 這支,虛線 = 帳號影片平均;有問題的那一段加底色。只有影片廣告才畫
  function vfig(o) {
    var v = o.vcurve; if (!v) return '';
    var W = 320, H = 92, L = 8, R = 8, T = 10, B = 24, pts = [1].concat(v.mine), bs = [1].concat(v.base), n = pts.length, lab = ['開始'].concat(v.labels);
    var X = function (i) { return L + (W - L - R) * i / (n - 1); }, Y = function (p) { return T + (H - T - B) * (1 - Math.sqrt(Math.max(0, Math.min(1, p)))); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="dp-vf" role="img" aria-label="影片留存線">';
    if (v.worst >= 0) { var r0 = [0, 1, 3][v.worst], r1 = [1, 3, 5][v.worst]; s += '<rect x="' + X(r0) + '" y="' + T + '" width="' + (X(r1) - X(r0)) + '" height="' + (H - T - B) + '" fill="rgba(255,255,255,.16)"/>'; }
    s += '<polyline points="' + bs.map(function (p, i) { return X(i).toFixed(1) + ',' + Y(p).toFixed(1); }).join(' ') + '" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="4 4"/>';
    s += '<polyline points="' + pts.map(function (p, i) { return X(i).toFixed(1) + ',' + Y(p).toFixed(1); }).join(' ') + '" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>';
    lab.forEach(function (t, i) { s += '<text x="' + X(i) + '" y="' + (H - 7) + '" text-anchor="' + (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle') + '">' + t + '</text>'; });
    return '<div class="dp-vfw">' + s + '</svg><div class="dp-trkc">影片留存線:粗線 = 這支、虛線 = 帳號影片平均' + (v.worst >= 0 ? ';有底色的那一段掉最多' : '') + '</div></div>';
  }
  function adCard(o, open, heldTill) {
    var V = o.verdict, c = o.c, sales = o.sales, held = heldTill && V.tone === 'act';
    var h = '<div class="dp-ad ' + (held ? 'held' : V.tone) + '"><div class="dp-hd"><span class="dp-tone ' + V.tone + '">' + TONE[V.tone] + (held ? '(' + md(heldTill) + ' 以後再動)' : '') + '</span>' + stg(o) + '<span class="dp-nm">' + esc(o.name) + '</span><span class="dp-cp">' + esc(short(o.campaign, 34)) + '</span></div>'
      + '<div class="dp-num">花 ' + nt(c.spend) + '(占 ' + pc(o.share) + ')・' + Math.round(c.res) + ' ' + esc(o.unit) + (sales ? '・撈回 ' + o.r.roas.toFixed(2) + ' 元' : (c.res > 0 ? '・一' + esc(o.unit.charAt(0)) + ' ' + nt(o.r.cpa) : '')) + '</div>'
      + track(o) + (o.vcurve && (o.vcurve.worst >= 0) ? vfig(o) : '')
      + '<div class="dp-v"><small>' + (V.tone === 'off' ? '回頭看' : '給' + esc(V.who)) + '</small>' + esc(V.what) + '</div>';
    V.ev.forEach(function (e) { h += '<div class="dp-ev"><span class="dp-tag">證據</span>' + esc(e) + '</div>'; });
    if (o.extra.length) h += '<div class="dp-ev dp-xtra"><span class="dp-tag">還看到</span>' + o.extra.map(esc).join(';') + '</div>';
    h += '<details' + (open ? ' open' : '') + '><summary>看這支的全部 ' + o.checks.length + ' 條線索</summary><table class="dp-tb">';
    o.checks.forEach(function (k) { h += '<tr><td>' + esc(k.g) + '</td><td>' + esc(k.s) + '</td><td>' + esc(k.t) + ' <span class="dp-tag">' + esc(k.tag) + '</span></td></tr>'; });
    h += '</table></details></div>';
    return h;
  }
  function draw(status) {
    var el = host(); if (!el) return; css(); try { place(); } catch (_) {}
    var d = M.state.data;
    if (!d) { el.innerHTML = '<div class="dp-box dp-hint">資料載入中…</div>'; return; }
    var st = store[keyNow()], h = '<div class="dp-box">';
    h += '<div class="dp-bar"><button type="button" class="dp-btn' + (st ? ' sub' : '') + '" id="dpGo"' + (busy ? ' disabled' : '') + '>' + (busy ? '抓資料中…' : st ? '重抓一次' : '把所有線索看一遍') + '</button>'
      + '<span class="dp-hint">看的日期:' + esc(rangeTxt()) + '(跟上面選的一樣)。開頁自動看一次,之後不會自己一直抓。只讀,不會動任何廣告。</span></div>';
    if (status) h += '<div class="dp-say">' + esc(status) + '</div>';
    if (!st && !status) h += '<div class="dp-say">這次沒抓到。按上面的按鈕再試一次,我會把每一支廣告的年齡性別、版位、裝置、商品、漏斗、影片、Meta 評比、最近改過什麼一起對過,再給每支一句做法。</div>';
    if (st) {
      var W = M.goal ? M.goal(d) : 'purchase';
      var res = analyze(d, st.deep, { goal: W, target: parseFloat((M.state.cfg || {}).roasTarget) || 3, cap: M.cap ? M.cap(d) : 0, log: recipeLog, today: twToday() });
      res.ads.forEach(function (o) { o.unit = res.unit; });
      st.res = res;
      var cn = res.count, nck = res.ads[0] ? res.ads[0].checks.length : 0;
      if (!st.deep.ads_full) h += '<div class="dp-err">每支廣告的資料沒抓到,這次沒辦法判。等一下再按一次「重看一次」。</div>';
      else {
        var on = res.ads.filter(function (o) { return o.verdict.tone !== 'off'; }), offs = res.ads.filter(function (o) { return o.verdict.tone === 'off'; });
        h += '<div class="dp-say">看了 ' + on.length + ' 支進行中的廣告,每支對 ' + nck + ' 條左右的線索:要處理 ' + cn.act + ' 支、先別動 ' + cn.hold + ' 支、留著 ' + cn.keep + ' 支、再等等 ' + cn.wait + ' 支。' + (offs.length ? '另外回頭看了 ' + offs.length + ' 支這段期間已經關掉的。' : '') + '</div>';
        if (res.note) h += '<div class="dp-ev"><span class="dp-tag">有數據</span>' + esc(res.note) + '</div>';
        res.alerts.slice(0, 4).forEach(function (t) { h += '<div class="dp-ev"><span class="dp-tag">整個帳號</span>' + esc(t) + '</div>'; });
        if (res.acct.length) { h += '<details class="dp-more dp-acct"><summary>整個帳號:誰在買、在哪看到、幾點、哪個縣市(點開看)</summary>'; res.acct.forEach(function (s) { h += '<div>' + s + '</div>'; }); h += '</details>'; }
        var order = { act: 0, hold: 1, keep: 2, wait: 3 };
        var list = on.slice().sort(function (a, b) { return order[a.verdict.tone] - order[b.verdict.tone] || b.c.spend - a.c.spend; });
        var nAct = list.filter(function (o) { return o.verdict.tone === 'act' || o.verdict.tone === 'hold'; }).length, cut = Math.max(3, Math.min(8, nAct));     // 先攤開「要處理／先別動」的,其他收著
        var first = list.slice(0, cut), rest = list.slice(cut);
        //  v1.5 帳號剛大改(最上面寫「先不要動」)時,這裡的「要處理」不閃,並註明幾號以後再動,上下才不會打架
        var heldTill = null; try { var gd = window.MON_TOP && window.MON_TOP._t.guard ? window.MON_TOP._t.guard(recipeLog, twToday()) : null; if (gd && gd.until >= twToday()) heldTill = gd.until; } catch (_) {}
        if (heldTill) h += '<div class="dp-ev"><span class="dp-tag">先別動</span>帳號 ' + md(gd.date) + ' 剛大改,下面標「要處理」的先記著,' + md(heldTill) + ' 以後再動。</div>';
        first.forEach(function (o) { h += adCard(o, false, heldTill); });
        if (rest.length) { h += '<details class="dp-more"><summary>再看其他 ' + rest.length + ' 支進行中的(留著的、還在等的)</summary>'; rest.forEach(function (o) { h += adCard(o, false, heldTill); }); h += '</details>'; }
        if (offs.length) {
          offs.sort(function (a, b) { return (b.verdict.early || 0) - (a.verdict.early || 0) || b.c.spend - a.c.spend; });
          var early = offs.filter(function (o) { return o.verdict.early; }).length;
          h += '<details class="dp-more"><summary>這段期間已經關掉的 ' + offs.length + ' 支:回頭看關得對不對' + (early ? '(有 ' + early + ' 支關的時候是達標的)' : '') + '</summary>'; offs.forEach(function (o) { h += adCard(o, false); }); h += '</details>';
        }
        if (res.nAll > res.ads.length) h += '<div class="dp-hint">另外 ' + (res.nAll - res.ads.length) + ' 支花不到 ' + nt(res.floor) + ',沒有列。</div>';
      }
      var bi = M.brandInfo ? M.brandInfo() : null;
      h += '<div class="dp-ev"><span class="dp-tag">可信度</span>' + (bi && bi.hasSmr ? '這個品牌有接 SMR 小型流量池;這一區的成交先用 Meta 記的,跟真實訂單的差距看第 ① 關。' : '這個品牌沒接 SMR 小型流量池:這一區的成交都是 Meta 自己記的。客人私下下單(LINE、私訊、門市、電話)這裡看不到,實際通常比這裡好。') + '</div>';
      st.errs.forEach(function (e) { h += '<div class="dp-err">' + esc(e) + ',這一項先當「資料不夠」。</div>'; });
      if (st.trunc.length) h += '<div class="dp-hint">' + esc(st.trunc.join('、')) + '的資料太多,Meta 只回一部分,拆分的占比是用拿到的部分算的。</div>';
      h += '<div class="dp-hint">判斷線 = ' + (W === 'purchase' ? '「約 3 單的成本」和「一單的售價」取高的那個' : '約 3 ' + esc(res.unit) + '的成本') + '、最少 NT$1,000(帳號版 ' + (res.line > 0 ? nt(res.line) : '還沒有成交,算不出來') + ';每支廣告優先用自己活動的算,因為不同商品差很多);' + (W === 'purchase' ? '標準 = 撒 1 元撈回 ' + (parseFloat((M.state.cfg || {}).roasTarget) || 3) + ' 元。' : '') + '「跟帳號比」都是跟這個帳號同一段日期、以成交為目標的廣告平均比。</div>';
      if (st.sent !== res.ads.length + '|' + cn.act) { st.sent = res.ads.length + '|' + cn.act; try { document.dispatchEvent(new CustomEvent('mon-deep', { detail: { count: cn, ads: res.ads.length } })); } catch (_) {} }
    }
    h += '</div>';
    el.innerHTML = h;
    try { logPanel(); } catch (e) { if (window.console) console.warn('[monitor-deep log]', e); }
    var b = document.getElementById('dpGo'); if (b) b.onclick = function () { delete store[keyNow()]; load(true); };
  }

  // ── v1.5 資料來源紀錄(只有主帳號看得到):這一頁的結論是拿哪些資料、怎麼組出來的 ──
  var USES = [
    ['成效那一句、大數字、走勢圖', '每天的花費、營收、成交數(28 天);跑完的 7 天比再前 7 天'],
    ['魚池圖', '每天的曝光、連結點擊、加購、成交'],
    ['今天做什麼(活動層)', '每個活動的日預算、今天花了幾成、出價方式、這段期間的花費和成交'],
    ['今天做什麼(廣告層)＝每支廣告那一句', '下面全部:每支廣告全欄位、年齡性別、版位裝置、商品、變動紀錄'],
    ['挖到哪了、判斷線', '這支的花費、成交數;同一個活動的一單成本 × 3(最少 NT$1,000)'],
    ['撒 1 元撈回、一單成本、一單多大', '花費、成交數、成交金額'],
    ['曝光價、吸不吸睛', '花費、曝光、連結點擊;跟同一個活動裡其他廣告比'],
    ['有沒有進站、咬餌、釣起來', '連結點擊、開到頁面、加購、成交'],
    ['看商品、結帳、填付款', '瀏覽商品、開始結帳、填付款資料、加入願望清單、站內搜尋'],
    ['成交是點了才買還是只看到', '成交數裡「1 天內只看到」「點了 7 天內」各幾筆'],
    ['門市回傳的單', '離線成交的筆數和金額'],
    ['同一批人重複點、有沒有離開 FB、碰到多少人', '不重複點擊人數、離站點擊、觸及人數、頻率'],
    ['影片黏著度', '播放數、看超過 3 秒、看到 1/4、一半、3/4、95%、看完、看到 15 秒、看到 30 秒、平均看幾秒'],
    ['留言、分享、收藏', '留言、分享、收藏、按讚等互動次數'],
    ['Meta 評比(只當旁證)', '素材品質、互動、轉換三項排名'],
    ['受眾怎麼設的、是不是鎖太窄', '廣告組合設定:年齡、性別、地區、興趣、名單、排除名單、Advantage+ 受眾、歸因設定、學習期累積單數;跟曝光價和頻率一起看'],
    ['文案開頭寫什麼', '每支廣告的文案全文、標題、按鈕;跟同活動點擊率最高那支的開頭比(只比對,不評內容好壞)'],
    ['Meta 自己的建議', 'Meta 對每支廣告給的建議(只當旁證)'],
    ['這支幾點有人買', '每支廣告每小時的花費、加購、成交'],
    ['跟 Meta 自己算的對一下', 'Meta 除好的「每一次成本」跟我用原始數字算的互相核對'],
    ['誰在看、在哪看、用什麼裝置', '年齡 × 性別、平台 × 版位 × 裝置的花費和成交;過機率檢查才講'],
    ['商品', '目錄廣告每個商品的花費和成交'],
    ['幾點成交、哪個縣市', '每小時的花費和成交;各縣市的花費(Meta 不給縣市的成交)'],
    ['最近動過什麼、先不要動', '變動紀錄:新活動、加／換素材、預算改超過兩成'],
    ['上線幾天、學習標籤、出價方式、廣告目的', '廣告設定(學習標籤只當參考)']
  ];
  function isOwner() { var me = M.state.me || {}; return me.role === 'owner'; }
  function logPanel() {
    var el = document.getElementById('mon-log'), foot = document.getElementById('mnFoot'), d = M.state.data, st = store[keyNow()];
    if (!isOwner() || !foot || !d) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('details'); el.id = 'mon-log'; el.className = 'dp-log'; foot.parentNode.insertBefore(el, foot); }
    var tm = function (t) { if (!t) return '—'; var x = new Date(t); if (isNaN(x)) return String(t); x = new Date(x.getTime() + 8 * 3600 * 1000); return (x.getUTCMonth() + 1) + '/' + x.getUTCDate() + ' ' + ('0' + x.getUTCHours()).slice(-2) + ':' + ('0' + x.getUTCMinutes()).slice(-2); };
    var rg = d.range || {}, h = '<summary>資料來源紀錄(只有主帳號看得到)<span>展開 ▾</span></summary><div class="dp-box">';
    h += '<div class="dp-h4">這次讀了哪幾包資料</div><table class="dp-tb"><tr><td>主資料(每天、活動、進行中廣告)</td><td>' + ((d.days || []).length) + ' 天、' + ((d.campaigns || []).length) + ' 個活動、' + ((d.ads || []).length) + ' 支廣告</td><td>日期 ' + esc(rangeTxt()) + ';Meta 抓的時間 ' + tm(d.fetchedAt) + (d.cached ? '(存檔)' : '') + '</td></tr>';
    (st ? st.meta || [] : []).forEach(function (m) { h += '<tr><td>' + esc(m.name) + '</td><td>' + (m.ok ? m.rows + ' 筆' : '沒抓到') + '</td><td>' + (m.ok ? 'Meta 抓的時間 ' + tm(m.at) + (m.cached ? '(用存檔,沒有另外敲 Meta' + (m.age != null ? ',' + Math.round(m.age / 60) + ' 分鐘前存的' : '') + ')' : '(這次現抓)') + (m.trunc ? ';資料太多只拿到一部分' : '') : esc(m.err || '')) + '</td></tr>'; });
    h += '<tr><td>變動紀錄</td><td>' + (recipeLog ? recipeLog.length + ' 筆' : '還在讀') + '</td><td>誰在什麼時候改了什麼(新活動、素材、預算)</td></tr></table>';
    if (!st) h += '<div class="dp-hint">每支廣告的深層資料還在抓,抓好這裡會補上。</div>';
    if (st && st.res) { var b = st.res.base, sales = (M.goal ? M.goal(d) : 'purchase') === 'purchase';
      h += '<div class="dp-h4" style="margin-top:12px">這次算出來的基準(每支廣告都跟這些比)</div><div>' + (sales ? '帳號平均撒 1 元撈回 ' + b.roas.toFixed(2) + ' 元、一單成本 ' + nt(b.cpa) + '、一單賣 ' + nt(b.aov) + ';' : '帳號平均一' + esc(st.res.unit) + ' ' + nt(b.cpa) + ';') + '每千次曝光 ' + nt(b.cpm) + '、點擊率 ' + pc(b.ctr, 2) + (sales ? '、加購率 ' + pc(b.atcR, 1) + '、每 ' + (b.buyR > 0 ? Math.round(1 / b.buyR) : '—') + ' 次加購成 1 單' : '') + ';帳號判斷線 ' + nt(st.res.line) + ';標準 ' + (sales ? '撈回 ' + (parseFloat((M.state.cfg || {}).roasTarget) || 3) + ' 元' : (M.cap && M.cap(d) > 0 ? '一' + esc(st.res.unit) + '最多 ' + nt(M.cap(d)) : '還沒設')) + '。</div>';
      h += '<div class="dp-hint">判了 ' + st.res.ads.length + ' 支(花費 ' + nt(st.res.floor) + ' 以上),另外 ' + (st.res.nAll - st.res.ads.length) + ' 支花太少沒判。</div>'; }
    h += '<div class="dp-h4" style="margin-top:12px">每個結論用了哪些資料</div><table class="dp-tb">' + USES.map(function (u) { return '<tr><td>' + u[0] + '</td><td colspan="2" style="font-weight:400;white-space:normal;color:#e6e6f0">' + u[1] + '</td></tr>'; }).join('') + '</table>';
    h += '<div class="dp-hint">Meta 不給的:各縣市的成交數;曝光太少的廣告沒有三項評比。這一區是用登入身分判斷的,其他帳號的畫面不會出現。</div></div>';
    var open = el.open; el.innerHTML = h; el.open = open;
  }
  function result() { var st = store[keyNow()]; return st && st.res ? st.res : null; }
  function place() {       // v1.1 這一區排在最上面那張卡的正下方(開頁就看得到,不用往下找)
    var sec = document.getElementById('mon-deep-sec'), top = document.getElementById('mon-top'); if (!sec || !top || top.parentNode !== sec.parentNode) return;
    if (top.nextElementSibling !== sec) top.parentNode.insertBefore(sec, top.nextSibling);
    //  v1.8 燈號列固定排在這一區後面(之前有時會跑到最上面那張卡的上方,把結論往下擠)
    var ft = document.getElementById('fdTop'); if (ft && ft.parentNode === sec.parentNode && sec.nextElementSibling !== ft) sec.parentNode.insertBefore(ft, sec.nextSibling);
  }
  window.MON_DEEP = { version: 'monitor-deep v1.16', draw: draw, analyze: analyze, result: result, busy: function () { return busy; }, _t: { split: split, finding: finding, store: store } };
  if (!M) return;
  //  v1.1 開頁自動看一次(每個品牌、每段日期只抓一次;Worker 有存檔,不會每次都敲 Meta)。老闆 12/25:「我要開啟一頁就可以全部看,按這麼多按鍵要幹嘛」
  var tried = {};
  function auto() { place(); if (busy) return; var k = keyNow(); if (!store[k] && !tried[k] && M.state.data && M.state.data.ok !== false) { tried[k] = 1; load(); } else draw(); }
  M.on('data', auto);
  M.on('brand', function () { if (!busy) draw(); });
  if (M.on) M.on('me', function () { try { logPanel(); } catch (_) {} });
  document.addEventListener('mon-recipe', function (e) { recipeLog = (e.detail && e.detail.selfLog) || []; if (!busy && store[keyNow()]) draw(); });
  if (window.MON_RECIPE && window.MON_RECIPE.last) { try { var j0 = window.MON_RECIPE.last(); if (j0) recipeLog = j0.selfLog || []; } catch (_) {} }
  if (M.state.data) auto();
})();

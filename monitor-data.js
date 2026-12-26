/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-data.js · v1.8(2026-12-04)— v1.8:切換品牌/日期不再清空畫面,改發 'switching' 事件;v1.7:只讀請求網路失敗自動重試 1 次;v1.5:每個品牌的主要目標(購物 / 訊息 / 名單,後台設定)→ MON.goal() / MON.W() 字詞 / MON.T() 換字 / MON.cap() 一則上限;v1.4:開頁 0 秒先秀上次看的數據(只限同一次登入),Loading 一開頁就出現,身分和數據同時抓;v1.3:加 MON.market() 大盤;v1.2:加 MON.diag() 診斷包;v1.1:Worker 回舊資料(stale)時,15 秒後自動換新的;自動更新不硬敲 Meta
   新版廣告監控頁的「資料管家」——整頁只有這支檔跟後台講話。
   其他區塊檔(總覽 / ASC / 廣告列表 / 小幫手)只跟這支拿資料,不自己打 API。

   做的事:
   ① 跟 ads-monitor Worker 拿數據(登入通行證自動帶)
   ② 記住看過的品牌 + 區間 → 切回來 0 秒(5 分鐘內有效)
   ③ 第一個品牌載完,背景偷偷先載其他品牌 → 切換幾乎不用等
   ④ 通知各區塊「資料到了」→ 各區塊自己重畫
   ⑤ 共用小工具:金額 / 百分比 / 漲跌 / 行銷活動分組(ASC / CIBS / 再行銷)

   用法(其他檔):
     MON.on('data', function (d) { ... });   // 每次換品牌或區間,資料到了就叫你
     MON.on('loading', function (info) { ... });
     MON.on('error', function (msg) { ... });
     MON.setBrand('cf');  MON.setRange({ preset: '30d' });  MON.refresh();
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var API = 'https://ads-monitor.calm-sunset-6b66.workers.dev';
  var MEM_TTL = 5 * 60 * 1000;      // 前端記憶 5 分鐘(跟 Worker 暫存同步)
  var LS_BRAND = 'mon2_brand';
  var LS_RANGE = 'mon2_range';
  var LS_CFG = 'mon2_cfg';

  //  警戒值預設(設定面板可改,存在這台電腦)
  var CFG_DEFAULT = {
    roasTarget: 3.0,     // ROAS 目標
    cpaWarn: 1500,       // 單次購買成本警戒
    freqWarn: 3.5,       // 頻率過高(素材疲乏)
    ctrWarn: 0.8,        // 點擊率過低(%)
    cpmWarn: 300,        // 千次曝光成本過高
    cibsOverWarn: 1.5    // CIBS 今日花費超過日預算幾倍要提醒
  };

  // ── 小工具 ───────────────────────────────────────────────
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (_) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function token() {
    try { return sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; }
    catch (_) { return ''; }
  }
  function rangeKey(r) {
    r = r || {};
    return r.preset ? r.preset : (String(r.since || '') + '~' + String(r.until || ''));
  }

  // ── 事件 ────────────────────────────────────────────────
  var handlers = {};
  function on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); }
  function emit(ev, payload) {
    (handlers[ev] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { console.error('[MON] ' + ev + ' 區塊出錯', e); }
    });
  }

  // ── 跟 Worker 講話 ───────────────────────────────────────
  //  v1.5 同一個分頁裡的登入通行證(sessionStorage)過期、但這台電腦存的(localStorage)是新的 → 換新的再問一次,不要直接踢回登入頁
  //  v1.7 網路閃一下 / Meta 一時沒回:只讀的動作自動再試 1 次(2 秒後);寫入類(_set)不重試,避免重複存
  function isNetFail(j) { return j && j.ok === false && /網路連不上|等太久了/.test(String(j.error || '')); }
  function post(body, timeoutMs) {
    var act0 = String(body.action || '');
    var canRetry = !/_set$/.test(act0);
    return post1(body, timeoutMs).then(function (j0) {
      if (!canRetry || !isNetFail(j0)) return j0;
      return new Promise(function (r) { setTimeout(r, 2000); }).then(function () { return post1(body, timeoutMs); });
    }).then(function (j) {
      if (!j || j.code !== 'NEED_LOGIN') return j;
      var ss = '', ls = '';
      try { ss = sessionStorage.getItem('bs_auth_token') || ''; ls = localStorage.getItem('bs_auth_token') || ''; } catch (_) {}
      if (!ss || !ls || ss === ls) return j;
      try { sessionStorage.removeItem('bs_auth_token'); } catch (_) {}
      return post1(body, timeoutMs);
    });
  }
  //  v1.6 晚到的區塊各自顯示自己的細能量條(不擋主畫面):哪個動作在抓 → 那一區加 mon-busy
  var BUSY_SEC = { overlap: 'mon-overlap-sec', meta_signals: 'mon-overlap-sec', ov_mark: 'mon-overlap-sec', recon: 'mon-recon-sec',
    raby_index: 'mon-index-sec', intl: 'sec-intl', diagnose: 'sec-diag', cpm_recipe: 'mon-fatigue-sec', deep: 'mon-deep-sec' };
  var busyN = {};
  function secBusy(action, d) {
    var id = BUSY_SEC[action]; if (!id) return;
    busyN[id] = Math.max(0, (busyN[id] || 0) + d);
    var el = document.getElementById(id);
    if (el) el.classList.toggle('mon-busy', busyN[id] > 0);
  }
  function post1(body, timeoutMs) {
    var ctl = new AbortController();
    var tm = setTimeout(function () { ctl.abort(); }, timeoutMs || 30000);
    var act = String(body.action || ''); secBusy(act, 1);
    body.token = token();
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: '伺服器回傳格式不對(' + r.status + ')' }; });
    }).catch(function (e) {
      return { ok: false, error: e && e.name === 'AbortError' ? '等太久了,Meta 沒回應,請按重新整理' : '網路連不上,請檢查網路' };
    }).finally(function () { clearTimeout(tm); secBusy(act, -1); });
  }

  // ── 狀態 ────────────────────────────────────────────────
  var state = {
    me: null,               // { email, role, all, brands:[{id,name,hasSmr,tier}] }
    brand: lsGet(LS_BRAND, ''),
    range: (function () { try { return JSON.parse(lsGet(LS_RANGE, '')) || { preset: '7d' }; } catch (_) { return { preset: '7d' }; } })(),
    data: null,
    cfg: (function () {
      var c = {};
      try { c = JSON.parse(lsGet(LS_CFG, '{}')) || {}; } catch (_) {}
      return Object.assign({}, CFG_DEFAULT, c);
    })()
  };
  var mem = {};        // 'brand|range' → { at, data }
  var inflight = {};   // 同一包正在抓,就共用同一個等待
  var seq = 0;         // 最後一次要求的編號(舊的回來就丟掉)

  function memGet(k) {
    var x = mem[k];
    return x && (Date.now() - x.at < MEM_TTL) ? x.data : null;
  }

  //  v1.4 開頁秒開:上次看的數據存在這台電腦(只認同一張登入通行證;換人登入就不會看到)
  var LS_SNAP = 'mon2_snap';
  function tk() { return token().slice(-24); }
  function snapRead() {
    try { var s = JSON.parse(lsGet(LS_SNAP, '') || 'null'); return (s && s.tk && s.tk === tk()) ? s : null; } catch (_) { return null; }
  }
  function snapWrite(patch) {
    try {
      var s = snapRead() || { tk: tk(), dash: {} };
      if (patch.me) s.me = patch.me;
      if (patch.k) {
        s.dash[patch.k] = { at: Date.now(), data: patch.data };
        var ks = Object.keys(s.dash).sort(function (a, b) { return s.dash[b].at - s.dash[a].at; });
        ks.slice(6).forEach(function (k) { delete s.dash[k]; });   // 最多留 6 包,約 200KB
      }
      lsSet(LS_SNAP, JSON.stringify(s));
    } catch (_) {}
  }
  var snapShown = {};   // 'brand|range' → 這次開頁已經先秀了上次的數據(背景更新時不再蓋 Loading)

  function fetchDash(brand, range, fresh) {
    var k = brand + '|' + rangeKey(range);
    if (!fresh) {
      var hit = memGet(k);
      if (hit) return Promise.resolve(hit);
      if (inflight[k]) return inflight[k];
    }
    var p = post({ action: 'dashboard', brand: brand, range: range, fresh: !!fresh }, 45000).then(function (j) {
      delete inflight[k];
      if (j && j.ok) { mem[k] = { at: Date.now(), data: j }; if (brand === state.brand) snapWrite({ k: k, data: j }); }
      return j;
    });
    inflight[k] = p;
    return p;
  }

  function handleFail(j) {
    if (j && j.code === 'NEED_LOGIN') {
      emit('error', '登入已過期,3 秒後帶你回登入頁');
      setTimeout(function () { location.href = 'index.html'; }, 3000);
      return;
    }
    emit('error', (j && j.error) || '讀不到資料');
  }

  //  主流程:載目前品牌 + 區間
  //  v1.6 舊資料(不管多舊):這次開頁抓過的 → 這台電腦存的上次數據
  function staleGet(k) {
    var x = mem[k]; if (x && x.data) return { data: x.data, at: x.at };
    var s = snapRead(); var h = s && s.dash && s.dash[k];
    return h && h.data ? { data: h.data, at: h.at } : null;
  }
  var everShown = false;   // 這次開頁已經秀過任何數字(之後切換就不再蓋艙門)
  var T_PAGE = (window.performance && performance.timeOrigin) ? performance.timeOrigin : Date.now();
  state.timing = null;     // { first: 第一次有數字幾毫秒, via: '暫存'|'舊資料'|'Meta', fresh: 新資料幾毫秒 }
  function load(fresh) {
    if (!state.brand) return Promise.resolve(null);
    var my = ++seq;
    var k = state.brand + '|' + rangeKey(state.range);
    var t0 = everShown ? Date.now() : T_PAGE;   // 開頁第一次:從打開網頁算起
    var cachedNow = !fresh && memGet(k);
    var tim = { first: null, via: '', fresh: null };
    if (!cachedNow) {
      //  ① 有暫存(就算是舊的)先秀,右上標「更新中…」,背景再換新的
      var old = !fresh && !snapShown[k] && staleGet(k);
      if (old && !(state.data && state.data === old.data)) {
        state.data = Object.assign({}, old.data, { stale: true, cached: true, fetchedAt: old.data.fetchedAt, loadMs: null });
        tim.first = Date.now() - t0; tim.via = '舊資料'; state.timing = tim;
        snapShown[k] = true; everShown = true;
        emit('data', state.data);
        emit('busy', true);
      } else if (snapShown[k] || fresh) {
        emit('busy', true);
      } else if (everShown) {
        //  v1.8 切換品牌/日期、這組還沒有資料:不清空畫面(各區塊不畫骨架),上一個畫面變淡留著,中間秀「正在讀取 X 秒」
        emit('switching', { brand: state.brand, range: state.range });
        emit('busy', true);
      } else {
        //  ② 完全沒有資料:第一次進頁才開艙門
        emit('loading', { brand: state.brand, range: state.range, first: true });
        emit('busy', true);
      }
    }
    return fetchDash(state.brand, state.range, fresh).then(function (j) {
      if (my !== seq) return null;           // 中途又切了品牌,這包作廢
      emit('busy', false);
      if (!j || !j.ok) { handleFail(j); return null; }
      j.loadMs = Date.now() - t0;
      if (tim.first == null) { tim.first = j.loadMs; tim.via = cachedNow ? '暫存' : (j.cached ? '暫存' : 'Meta'); }
      tim.fresh = j.loadMs; state.timing = tim; everShown = true; snapShown[k] = true;
      state.data = j;
      emit('data', j);
      if (j.warn) emit('warn', j.warn);
      //  Worker 先給了舊資料、背景在重抓 → 15 秒後再拿一次(那時暫存已是新的)
      if (j.stale && !j.warn) {
        var k = state.brand + '|' + rangeKey(state.range);
        setTimeout(function () {
          if (state.brand + '|' + rangeKey(state.range) !== k) return;
          delete mem[k];
          load(false);
        }, 15000);
      }
      prefetchOthers();
      return j;
    });
  }

  //  背景先載其他品牌(同區間),一次一個,不搶頻寬
  var prefetching = false;
  function prefetchOthers() {
    if (prefetching || !state.me) return;
    var todo = state.me.brands.map(function (b) { return b.id; }).filter(function (id) {
      return id !== state.brand && !memGet(id + '|' + rangeKey(state.range));
    });
    if (!todo.length) return;
    prefetching = true;
    var range = state.range;
    (function next() {
      var id = todo.shift();
      if (!id || rangeKey(range) !== rangeKey(state.range)) { prefetching = false; return; }
      fetchDash(id, range, false).then(function () { setTimeout(next, 300); });
    })();
  }

  // ── 對外 ────────────────────────────────────────────────
  function init() {
    if (!token()) { location.href = 'index.html'; return Promise.resolve(null); }
    //  v1.4 ① 一開頁就秀 Loading(以前要等身分查完才出現,中間空白像當掉)
    //       ② 同一次登入看過 → 先秀上次的數據,背景換新的
    //       ③ 身分和數據同時抓(以前先查身分、再抓數據,排隊多等一輪)
    var snap = snapRead(), k0 = state.brand + '|' + rangeKey(state.range);
    var hit = snap && snap.me && state.brand && snap.dash && snap.dash[k0];
    if (hit) {
      state.me = snap.me; snapShown[k0] = true; everShown = true;
      state.timing = { first: Date.now() - T_PAGE, via: '舊資料', fresh: null };
      emit('me', snap.me);
      state.data = Object.assign({}, hit.data, { stale: true, cached: true, fetchedAt: hit.data.fetchedAt });
      emit('data', state.data);
    } else {
      emit('loading', { brand: state.brand, range: state.range, first: true });
    }
    if (state.brand) fetchDash(state.brand, state.range, false);   // 先跑,身分查完直接接上(沒權限的品牌 Worker 會擋,結果丟掉)
    return post({ action: 'me' }, 15000).then(function (j) {
      if (!j || !j.ok) { handleFail(j); return null; }
      if (!j.brands || !j.brands.length) { emit('error', '這個帳號目前沒有可以看的品牌廣告數據'); return null; }
      state.me = j; snapWrite({ me: j });
      var ids = j.brands.map(function (b) { return b.id; });
      if (ids.indexOf(state.brand) < 0) state.brand = ids[0];
      emit('me', j);
      return load(false);
    });
  }
  function setBrand(id) {
    if (!state.me || !state.me.brands.some(function (b) { return b.id === id; })) return;
    state.brand = id; lsSet(LS_BRAND, id);
    emit('brand', id);
    return load(false);
  }
  function setRange(r) {
    state.range = r && (r.preset || r.since) ? r : { preset: '7d' };
    lsSet(LS_RANGE, JSON.stringify(state.range));
    emit('range', state.range);
    return load(false);
  }
  function setCfg(patch) {
    state.cfg = Object.assign({}, state.cfg, patch || {});
    lsSet(LS_CFG, JSON.stringify(state.cfg));
    if (state.data) emit('data', state.data);
  }
  //  診斷包(CPA 為什麼變貴):跟主畫面分開抓,主畫面先出來
  var diagMem = {};
  function diag() {
    var brand = state.brand, range = state.range, k = brand + '|' + rangeKey(range);
    var x = diagMem[k];
    if (x && Date.now() - x.at < MEM_TTL) return Promise.resolve(x.data);
    return post({ action: 'diagnose', brand: brand, range: range }, 45000).then(function (j) {
      if (j && j.ok) diagMem[k] = { at: Date.now(), data: j };
      return j;
    });
  }
  //  大盤(跨品牌 CPM 擁擠度):一天抓一次就夠,失敗就當沒有(客戶帳號在品牌不足時本來就拿不到)
  var mkt = null;
  function market() {
    if (mkt && Date.now() - mkt.at < 30 * 60 * 1000) return Promise.resolve(mkt.data);
    return post({ action: 'market' }, 30000).then(function (j) {
      if (j && j.ok) { mkt = { at: Date.now(), data: j }; return j; }
      return null;
    });
  }
  //  同品牌跨帳號互搶(2026-11-22;Worker v2.8 action 'overlap',只讀):跟主畫面分開抓,30 分鐘記一次
  var ovMem = {};
  function overlap() {
    var brand = state.brand, range = state.range, k = brand + '|' + rangeKey(range);
    var x = ovMem[k];
    if (x && Date.now() - x.at < 30 * 60 * 1000) return Promise.resolve(x.data);
    return post({ action: 'overlap', brand: brand, range: range }, 60000).then(function (j) {
      if (j && j.ok) ovMem[k] = { at: Date.now(), data: j };
      return j;
    });
  }
  //  互搶「老闆手動標記」(2026-11-22 交代 2106;Worker action 'ov_mark' 讀、'ov_mark_set' 寫/撤,只有管理員能寫)
  function ovMark() { return post({ action: 'ov_mark', brand: state.brand }, 20000).then(function (j) { return j && j.ok ? j : null; }, function () { return null; }); }
  function ovMarkSet(m) {
    var b = state.brand;
    return post(Object.assign({ action: 'ov_mark_set', brand: b }, m || {}), 20000).then(function (j) {
      if (j && j.ok) Object.keys(ovMem).forEach(function (k) { if (k.indexOf(b + '|') === 0) delete ovMem[k]; });
      return j;
    });
  }
  //  互搶「我們操作的帳號」(2026-11-23 交代 0104;Worker 'ov_ours' 讀、'ov_ours_set' 寫,只有管理員能寫)
  function ovOurs() { return post({ action: 'ov_ours', brand: state.brand }, 20000).then(function (j) { return j && j.ok ? j : null; }, function () { return null; }); }
  function ovOursSet(m) {
    var b = state.brand;
    return post(Object.assign({ action: 'ov_ours_set', brand: b }, m || {}), 20000).then(function (j) {
      if (j && j.ok) Object.keys(ovMem).forEach(function (k) { if (k.indexOf(b + '|') === 0) delete ovMem[k]; });
      return j;
    });
  }
  //  Meta 自己的拍賣重疊訊號(2026-11-22 交代 2109;Worker action 'meta_signals',只讀):30 分鐘記一次;舊版 Worker 沒這個動作就回 null
  var msMem = {};
  function metaSignals() {
    var brand = state.brand, x = msMem[brand];
    if (x && Date.now() - x.at < 30 * 60 * 1000) return Promise.resolve(x.data);
    return post({ action: 'meta_signals', brand: brand }, 60000).then(function (j) {
      if (j && j.ok) msMem[brand] = { at: Date.now(), data: j };
      return j && j.ok ? j : null;
    }, function () { return null; });
  }
  //  國際對標資料包(2026-11-22;Worker v2.9 action 'intl',只讀):年齡×性別、國家、平台×裝置、歸因窗口、每支廣告 14 天走勢;10 分鐘記一次
  var inMem = {};
  function intl() {
    var brand = state.brand, range = state.range, k = brand + '|' + rangeKey(range);
    var x = inMem[k];
    if (x && Date.now() - x.at < 10 * 60 * 1000) return Promise.resolve(x.data);
    return post({ action: 'intl', brand: brand, range: range }, 60000).then(function (j) {
      if (j && j.ok) inMem[k] = { at: Date.now(), data: j };
      return j;
    });
  }
  //  v1.9 深層資料(2026-12-25;Worker action 'deep',只讀):每支廣告全欄位／年齡性別／版位裝置／商品。使用者按了才抓,Worker 自己有存檔
  function deep(part, range, fresh) { var b = { action: 'deep', brand: state.brand, part: part, range: range || state.range }; if (fresh) b.fresh = true; return post(b, 120000); }      // v2.0 fresh = 使用者自己按「重抓」:叫 Worker 不要用存檔
  //  跟真實訂單對帳(2026-11-22;Worker action 'recon' 只讀 Meta、'orders_set' 存客戶後台的訂單數):每次都問 Worker(它自己記 30 分鐘)
  //  2026-11-23 交代 0110:互搶成本異常配方(cpmrecipe.js v2.1,只讀;kind=fatigue → 素材疲勞黃燈)
  function cpmRecipe(since, until) {
    return post({ action: 'cpm_recipe', brand: state.brand, since: since || '', until: until || '' }, 45000).then(function (j) { return j && j.ok ? j : null; }, function () { return null; });
  }
  //  2026-11-24 交代 0120:老闆確認「對方已停」(Worker v2.14 ov_end／ov_end_set;只存 KV,不碰 Meta)
  function ovEnd() { return post({ action: 'ov_end', brand: state.brand }, 20000).then(function (j) { return j && j.ok ? j : null; }, function () { return null; }); }
  function ovEndSet(m) { return post(Object.assign({ action: 'ov_end_set', brand: state.brand }, m || {}), 20000); }
  function cpmRecipeFresh() { return post({ action: 'cpm_recipe', brand: state.brand, since: '', until: '', fresh: true }, 60000).then(function (j) { return j && j.ok ? j : null; }, function () { return null; }); }
  function recon(cut) {
    return post({ action: 'recon', brand: state.brand, range: state.range, cut: cut || '' }, 60000);
  }
  function ordersSet(rows) {
    return post({ action: 'orders_set', brand: state.brand, rows: rows }, 30000);
  }
  //  芮比大盤指數(2026-11-22;Worker action 'raby_index',只讀;只拿得到指數,拿不到別家數字):每個品牌 30 分鐘記一次
  var ixMem = {};
  function rabyIndex() {
    var brand = state.brand, x = ixMem[brand];
    if (x && Date.now() - x.at < 30 * 60 * 1000) return Promise.resolve(x.data);
    return post({ action: 'raby_index', brand: brand }, 60000).then(function (j) {
      if (j && j.ok) ixMem[brand] = { at: Date.now(), data: j };
      return j;
    });
  }
  function brandInfo(id) {
    id = id || state.brand;
    return (state.me && state.me.brands.filter(function (b) { return b.id === id; })[0]) || null;
  }

  // ── 共用格式 ────────────────────────────────────────────
  var fmt = {
    money: function (n) { return 'NT$' + Math.round(n || 0).toLocaleString('zh-TW'); },
    num: function (n) { return Math.round(n || 0).toLocaleString('zh-TW'); },
    pct: function (n, d) { return (n || 0).toFixed(d == null ? 2 : d) + '%'; },
    x: function (n) { return (n || 0).toFixed(2) + 'x'; },
    //  漲跌:回 { text:'▲12.3%', dir:'up'|'down'|'flat' };上一期是 0 就回 '—'
    delta: function (cur, prev) {
      if (!prev) return { text: '—', dir: 'flat' };
      var p = (cur - prev) / prev * 100;
      if (Math.abs(p) < 0.05) return { text: '持平', dir: 'flat' };
      return { text: (p > 0 ? '▲' : '▼') + Math.abs(p).toFixed(1) + '%', dir: p > 0 ? 'up' : 'down' };
    },
    weekday: function (ymd) { return '日一二三四五六'.charAt(new Date(ymd + 'T00:00:00+08:00').getDay()); }
  };

  //  v1.5 主要目標:購物 / 訊息 / 名單(後台「廣告監控綁定」設定)
  //  ads-monitor v2.1 起,訊息 / 名單品牌回來的 purchases / cpa 已經換成私訊數 / 一則成本,各區塊照原本的算法算,只要換字。
  var WORDS = {
    purchase: { key: 'purchase', conv: '購買', unit: '單', cpa: 'CPA', cpaLong: 'CPA 單次購買成本', per: '一單', rate: '購買率', rateLong: '點進來會買', name: '購物' },
    message:  { key: 'message', conv: '私訊', unit: '則', cpa: '一則私訊成本', cpaLong: '一則私訊成本', per: '一則', rate: '私訊率', rateLong: '點進來會私訊', name: '訊息' },
    lead:     { key: 'lead', conv: '名單', unit: '筆', cpa: '一筆名單成本', cpaLong: '一筆名單成本', per: '一筆', rate: '留單率', rateLong: '點進來會留資料', name: '名單' }
  };
  function goal(d) {
    d = d || state.data;
    var g = (d && d.goal) || ((brandInfo(d && d.brand) || {}).goal) || 'purchase';
    return WORDS[g] ? g : 'purchase';
  }
  function W(d) { return WORDS[goal(d)]; }
  //  一則 / 一筆最多能花多少 = 單價 × 成交率(總覽右上角填,每個品牌分開記)
  //  2026-12-26 老闆訂:沒填單價和成交率時,訊息型品牌先用這個上限(空瑪那、洳意各 160;依據 11/29–12/25 每則成本)
  //  2026-12-26 傍晚老闆更正:私訊型不能用「一則花多少」判好壞(洳意一則最便宜、業績最差;空瑪那一則較貴、業績很好;高單價靠後面電話成交,拿不到業績)→ 預設上限拿掉
  var CAP_DEFAULT = {};
  //  老闆 12/26:洳意在南部(高雄、台南)沒有教室 → 錢花在那裡要提醒。只寫老闆講過的;空瑪那在台中,但沒說哪裡不收,先不設
  //  12/26 晚老闆更正:洳意的教室只有中部和北部 → 南部、東部和離島都算沒教室。這張表只在「後端還沒存過設定」時當預設
  var NO_ROOM_DEFAULT = { ry: ['南部', '東部和離島'] };
  //  fh-2.5 教室在哪幾區:老闆在頁面上自己點,存後端(place_get / place_set,後端 v2.20),手機、電腦、同事、LINE 日報讀同一份。
  //  後端還沒更新時 place_get 會回「不認得的動作」→ 用上面的預設,選項會寫明還存不了
  var PLACE_ZONES = ['北部', '中部', '南部', '東部和離島'];
  var placeMem = {};
  function loadPlace(brand) {
    if (!brand || placeMem[brand]) return;
    placeMem[brand] = { zones: null, canEdit: false, ready: false, ok: false };
    post({ action: 'place_get', brand: brand }, 20000).then(function (j) {
      placeMem[brand] = { zones: j && j.ok && Array.isArray(j.zones) ? j.zones : null, canEdit: !!(j && j.ok && j.canEdit), ready: true, ok: !!(j && j.ok) };
      if (state.brand === brand && state.data) emit('data', state.data);
    }, function () { placeMem[brand] = { zones: null, canEdit: false, ready: true, ok: false }; });
  }
  function place(d) { var b = (d || state.data || {}).brand; if (b) loadPlace(b); return placeMem[b] || { zones: null, canEdit: false, ready: false, ok: false }; }
  function setPlace(zones) {
    var b = state.brand;
    return post({ action: 'place_set', brand: b, zones: zones }, 20000).then(function (j) {
      if (j && j.ok) { placeMem[b] = { zones: j.zones, canEdit: true, ready: true, ok: true }; if (state.brand === b && state.data) emit('data', state.data); }
      return j;
    });
  }
  //  有教室的地區:後端存過就用存的;沒有就從預設反推;都沒有 = null(還沒設定)
  function rooms(d) {
    var b = (d || state.data || {}).brand, p = placeMem[b], df = NO_ROOM_DEFAULT[b];
    if (p && p.zones && p.zones.length) return p.zones.slice();
    return df ? PLACE_ZONES.filter(function (z) { return df.indexOf(z) < 0; }) : null;
  }
  //  沒教室的地區 = 四區扣掉有教室的;後端沒設定過就用預設
  function noRoom(d) {
    var b = (d || state.data || {}).brand, p = placeMem[b];
    if (p && p.zones && p.zones.length) return PLACE_ZONES.filter(function (z) { return p.zones.indexOf(z) < 0; });
    return NO_ROOM_DEFAULT[b] || [];
  }
  function cap(d) {
    d = d || state.data; if (!d) return 0;
    var pr = parseFloat(state.cfg['price_' + d.brand]) || 0, cr = parseFloat(state.cfg['close_' + d.brand]) || 0;
    return pr > 0 && cr > 0 ? pr * cr / 100 : (CAP_DEFAULT[d.brand] || 0);
  }
  //  換字:購物版寫好的畫面,訊息 / 名單品牌套這個就會講對的話(長的詞先換)
  var SWAP = {
    message: [
      ['CPA 為什麼變貴', '一則私訊為什麼變貴'], ['CPA 診斷', '私訊成本診斷'], ['CPA 單次購買成本', '一則私訊成本'],
      ['點進來的人不買了。看價格 / 優惠有沒有變、商品頁、運費門檻、缺貨、競品在打折,或季節需求下降', '點進來的人不私訊了。看自動回覆、開場白、回覆速度,以及粉專上的課程資訊有沒有寫清楚'],
      ['和網站(購買率)', '和私訊回覆(私訊率)'], ['購買率(點進來會不會買)', '私訊率(點進來會不會私訊)'],
      ['哪個時段出單', '哪個時段有人私訊'], ['出單很穩', '私訊很穩'], ['出單多', '私訊多'], ['出單', '來私訊'],
      ['還在補單', '還在補私訊'], ['回補', '回補'], ['網站購買數', '私訊數'], ['佔成交', '佔私訊'], ['沒有成交', '沒有私訊'], ['成交', '私訊'],
      ['購買率', '私訊率'], ['購買數', '私訊數'], ['購買', '私訊'], ['單數', '私訊數'], ['單次', '一則'],
      ['一週 50 次轉換', '一週 50 則私訊'], ['50 次轉換', '50 則私訊'], ['轉換', '私訊'],
      ['CPA 變', '一則成本變'], ['CPA 的', '一則成本的'], ['CPA', '一則成本'], [' 單,', ' 則,'], [' 單)', ' 則)'], [' 單。', ' 則。'], [' 單 ', ' 則 '], [' 單<', ' 則<'], ['0 單', '0 則']
    ],
    lead: [
      ['CPA 為什麼變貴', '一筆名單為什麼變貴'], ['CPA 診斷', '名單成本診斷'], ['CPA 單次購買成本', '一筆名單成本'],
      ['點進來的人不買了。看價格 / 優惠有沒有變、商品頁、運費門檻、缺貨、競品在打折,或季節需求下降', '點進來的人不留資料了。看表單欄位是不是太多、贈品 / 誘因夠不夠、表單開頭有沒有講清楚'],
      ['和網站(購買率)', '和表單(留單率)'], ['購買率(點進來會不會買)', '留單率(點進來會不會留資料)'],
      ['哪個時段出單', '哪個時段有人留資料'], ['出單很穩', '名單很穩'], ['出單多', '名單多'], ['出單', '來名單'],
      ['還在補單', '還在補名單'], ['網站購買數', '名單數'], ['佔成交', '佔名單'], ['沒有成交', '沒有名單'], ['成交', '名單'],
      ['購買率', '留單率'], ['購買數', '名單數'], ['購買', '名單'], ['單數', '名單數'], ['單次', '一筆'],
      ['50 次轉換', '50 筆名單'], ['轉換', '名單'],
      ['CPA 變', '一筆成本變'], ['CPA 的', '一筆成本的'], ['CPA', '一筆成本'], [' 單,', ' 筆,'], [' 單)', ' 筆)'], [' 單。', ' 筆。'], [' 單 ', ' 筆 '], [' 單<', ' 筆<'], ['0 單', '0 筆']
    ]
  };
  function T(html, d) {
    var list = SWAP[goal(d)]; if (!list || !html) return html;
    for (var i = 0; i < list.length; i++) html = html.split(list[i][0]).join(list[i][1]);
    return html;
  }

  //  行銷活動分組:新版 Advantage+ 不回 ASC 標記,改看名稱與出價方式
  function campaignGroup(c) {
    var n = String((c && c.name) || '');
    if (c && c.asc) return 'asc';
    if (/【\s*CIBS/i.test(n) || String((c && c.bidStrategy) || '') === 'LOWEST_COST_WITH_MIN_ROAS') return 'cibs';
    if (/【\s*ASC/i.test(n) || /advantage\+/i.test(n)) return 'asc';
    if (/再行銷|retarget|remarketing/i.test(n)) return 'rt';
    return 'other';
  }
  var GROUP_LABEL = { asc: 'ASC 高效推廣', cibs: 'CIBS 超額預算', rt: '再行銷', other: '其他' };

  window.MON = {
    version: 'monitor-data v2.0',
    goal: goal, W: W, T: T, cap: cap, noRoom: noRoom, rooms: rooms, place: place, setPlace: setPlace, PLACE_ZONES: PLACE_ZONES, WORDS: WORDS,
    on: on, init: init,
    refresh: function () { return load(true); },                                          // 使用者按「重抓最新」
    softRefresh: function () { delete mem[state.brand + '|' + rangeKey(state.range)]; return load(false); },   // 自動更新:讓 Worker 決定要不要敲 Meta
    setBrand: setBrand, setRange: setRange, setCfg: setCfg,
    brandInfo: brandInfo, state: state, fmt: fmt, diag: diag, market: market, overlap: overlap, ovMark: ovMark, ovMarkSet: ovMarkSet, ovOurs: ovOurs, ovOursSet: ovOursSet, metaSignals: metaSignals, intl: intl, recon: recon, cpmRecipe: cpmRecipe, ovEnd: ovEnd, ovEndSet: ovEndSet, cpmRecipeFresh: cpmRecipeFresh, ordersSet: ordersSet, rabyIndex: rabyIndex, deep: deep,
    campaignGroup: campaignGroup, GROUP_LABEL: GROUP_LABEL,
    CFG_DEFAULT: CFG_DEFAULT
  };
})();

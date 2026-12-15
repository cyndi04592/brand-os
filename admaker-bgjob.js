/* ═══════════════════════════════════════════════════════════════════════
   admaker-bgjob.js  v1.1  (2026-12-15)  🎨 廣告圖「背景生成」——送出後可以關視窗去做別的事
   ───────────────────────────────────────────────────────────────────────
   RA 拍板:「放在畫面等也不是辦法,客戶可以按 X 去做別的事。」
   做什麼:
     ① 送出廣告圖後,左下角出現一顆小膠囊「⏳ 廣告圖生成中 mm:ss」(視窗關著才顯示)
     ② 完成 → 膠囊變「✅ 廣告圖完成 · 點這裡看」+ 跳通知 + 分頁標題加 ✅
        點一下 → 把廣告視窗打開,圖就在畫布上
     ③ 失敗 → 膠囊變紅色,講原因(點數照原本機制退)
     ④ 客人把整個頁面關掉 / 重新整理 → 下次打開,膠囊繼續等;雲端 webhook 會把圖存進素材庫,
        找到了就通知「圖已存進素材庫」
   怎麼接:純外掛。不改 admaker.js 一個字,只包住 callWorker / setPrStatus 兩個全域函式。
     ⑤ v1.1 RA:「選做15秒影片可以選上一張做的照片?還是跳出素材庫,影片做獨立功能?」
        → 「變影片」找不到上一張廣告圖(重新整理 / 換頁後都會不見)時,不再報錯,
          改成跳出素材庫的【廣告圖】讓客人挑一張,挑完直接進 10 / 15 秒運鏡選單。
          視窗裡另外加一顆常駐按鈕「🎬 從素材庫選廣告圖做影片」。挑圖本身不扣點,送出影片才扣(原機制)。
   安全:
     • 包住的函式一律原封不動轉呼叫原版,任何錯誤都吞掉,絕不擋原本的生成流程
     • 不碰扣點 / 退點(那一段在 Worker)
     • 沒有 #adMakerModal 或沒有這兩個函式 → 什麼都不做
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.AmBgJob) return;

  var LS = 'am_bgjob_v1';
  var RELOAD_MAX_MS = 15 * 60 * 1000;   // 重新整理後最多繼續等 15 分鐘
  var job = null;                        // { reqid, brandId, label, t0, state:'run'|'done'|'fail'|'saved', msg, resume }
  var chip = null, tick = null, poll = null;

  function lsGet() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
  function lsSet(v) { try { if (v) localStorage.setItem(LS, JSON.stringify(v)); else localStorage.removeItem(LS); } catch (e) {} }
  function modal() { return document.getElementById('adMakerModal'); }
  function modalOpen() { var m = modal(); return !!m && getComputedStyle(m).display !== 'none'; }
  function mmss(ms) { var s = Math.max(0, Math.round(ms / 1000)); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); }

  // ── 小提示(這個頁面本來沒有 toast,自己做一個) ──
  function toast(msg, ok) {
    try {
      var t = document.createElement('div');
      t.style.cssText = 'position:fixed;left:50%;top:22px;transform:translateX(-50%) translateY(-10px);z-index:100000;max-width:90vw;padding:12px 18px;border-radius:12px;font-size:14px;font-weight:700;color:#fff;'
        + 'background:' + (ok === false ? 'rgba(200,60,60,.96)' : 'rgba(40,150,110,.96)') + ';box-shadow:0 10px 40px rgba(0,0,0,.5);opacity:0;transition:all .25s;cursor:pointer;';
      t.textContent = msg;
      t.onclick = function () { t.remove(); onChipClick(); };
      document.body.appendChild(t);
      requestAnimationFrame(function () { t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(0)'; });
      setTimeout(function () { t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 400); }, 7000);
    } catch (e) {}
  }

  // ── 膠囊 ──
  function ensureChip() {
    if (chip && document.body.contains(chip)) return chip;
    chip = document.createElement('div');
    chip.id = 'amBgChip';
    chip.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:9000;display:none;align-items:center;gap:10px;padding:10px 16px;border-radius:999px;'
      + 'font-size:13px;font-weight:700;color:#fff;cursor:pointer;box-shadow:0 8px 30px rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(8px);max-width:calc(100vw - 32px);';
    chip.onclick = onChipClick;
    document.body.appendChild(chip);
    return chip;
  }
  function paint() {
    var c = ensureChip();
    if (!job) { c.style.display = 'none'; return; }
    // 視窗開著時,視窗裡自己就有進度條 → 膠囊只在「視窗關著」或「重新整理後接手」時出現
    if (job.state === 'run' && modalOpen() && !job.resume) { c.style.display = 'none'; return; }
    var bg = job.state === 'fail' ? 'rgba(190,55,55,.95)' : (job.state === 'run' ? 'rgba(60,50,150,.95)' : 'rgba(30,140,100,.96)');
    var txt;
    if (job.state === 'run') txt = '⏳ ' + (job.resume ? '上一張廣告圖還在雲端生成' : '廣告圖生成中') + ' ' + mmss(Date.now() - job.t0) + ' · 可以先去做別的事';
    else if (job.state === 'done') txt = '✅ 廣告圖完成 · 點這裡看';
    else if (job.state === 'saved') txt = '✅ 廣告圖已存進素材庫 · 點一下關閉';
    else txt = '❌ ' + (job.msg || '廣告圖生成失敗') + '(點一下關閉)';
    c.style.background = bg;
    c.textContent = txt;
    c.style.display = 'flex';
  }
  function onChipClick() {
    if (!job) return;
    if (job.state === 'done') {
      var m = modal(); if (m) m.style.display = 'block';
      clearJob(); return;
    }
    if (job.state === 'saved' || job.state === 'fail') { clearJob(); return; }
    // 還在跑 → 打開視窗看進度(如果是這次頁面送的)
    if (!job.resume) { var m2 = modal(); if (m2) m2.style.display = 'block'; paint(); }
  }
  function clearJob() {
    job = null; lsSet(null);
    if (tick) { clearInterval(tick); tick = null; }
    if (poll) { clearInterval(poll); poll = null; }
    if (document.title.indexOf('✅ ') === 0) document.title = document.title.slice(2);
    paint();
  }
  function startTick() { if (!tick) tick = setInterval(paint, 1000); }

  // ── 工作生命週期 ──
  function start(info) {
    job = { reqid: String(info.reqid || ''), brandId: info.brandId || '', label: info.label || '', t0: Date.now(), state: 'run', msg: '', resume: false };
    lsSet({ reqid: job.reqid, brandId: job.brandId, label: job.label, t0: job.t0 });
    startTick(); paint(); hint(true);
  }
  function finish(state, msg) {
    if (!job || job.state !== 'run') return;
    job.state = state; job.msg = msg || '';
    lsSet(null);                       // 結案就不用再接手了
    if (tick) { clearInterval(tick); tick = null; }
    if (poll) { clearInterval(poll); poll = null; }
    hint(false);
    if (!modalOpen()) {
      if (state === 'done') { toast('✅ 廣告圖完成了!點這裡看', true); try { document.title = '✅ ' + document.title.replace(/^✅ /, ''); } catch (e) {} }
      else if (state === 'fail') toast('❌ ' + (msg || '廣告圖生成失敗'), false);
      paint();
    } else {
      // 視窗開著 → 客人正在看,不用打擾;直接收掉
      job = null; paint();
    }
  }

  // ── 視窗裡加一句提示 ──
  function hint(on) {
    try {
      var el = document.getElementById('amBgHint');
      if (!on) { if (el) el.remove(); return; }
      var st = document.getElementById('prStatus'); if (!st || el) return;
      el = document.createElement('div');
      el.id = 'amBgHint';
      el.style.cssText = 'margin-top:6px;font-size:11.5px;line-height:1.6;color:rgba(255,255,255,.62);';
      el.textContent = '💡 不用在這裡等:可以按右上角 ✕ 關掉視窗去做別的事,完成會通知你,圖也會自動存進素材庫。';
      st.parentNode.insertBefore(el, st.nextSibling);
    } catch (e) {}
  }

  // ── 包住 callWorker:偵測「廣告圖送出成功」 ──
  function wrapCallWorker() {
    if (typeof window.callWorker !== 'function' || window.callWorker.__bg) return typeof window.callWorker === 'function';
    var orig = window.callWorker;
    var w = function (params) {
      var p = orig.apply(this, arguments);
      try {
        if (params && params.action === 'gpt_poster_edit_submit') {
          Promise.resolve(p).then(function (r) {
            try {
              if (r && r.ok) {
                var lbl = '';
                try { lbl = (window.S && window.S.prod && window.S.prod.name) || ''; } catch (e) {}
                start({ reqid: params.reqid, brandId: params.brandId, label: lbl });
              }
            } catch (e) {}
          }, function () {});
        }
      } catch (e) {}
      return p;
    };
    w.__bg = true;
    window.callWorker = w;
    return true;
  }

  // ── 包住 setPrStatus:偵測完成 / 失敗 ──
  function wrapStatus() {
    if (typeof window.setPrStatus !== 'function' || window.setPrStatus.__bg) return typeof window.setPrStatus === 'function';
    var orig = window.setPrStatus;
    var w = function (msg, color) {
      try {
        var s = String(msg == null ? '' : msg);
        if (job && job.state === 'run' && !job.resume) {
          if (s.indexOf('✅ 完成') === 0) finish('done');
          else if (s.indexOf('❌') === 0) finish('fail', s.replace(/^❌\s*/, '').slice(0, 80));
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    w.__bg = true;
    window.setPrStatus = w;
    return true;
  }

  // ── 重新整理後接手 ──
  function resumeIfAny() {
    var saved = lsGet();
    if (!saved || !saved.reqid) return;
    if (Date.now() - (saved.t0 || 0) > RELOAD_MAX_MS) { lsSet(null); return; }
    if (job) return;
    job = { reqid: saved.reqid, brandId: saved.brandId, label: saved.label || '', t0: saved.t0, state: 'run', msg: '', resume: true };
    startTick(); paint();
    var busy = false;
    poll = setInterval(async function () {
      if (busy || !job || !job.resume) return;
      if (Date.now() - job.t0 > RELOAD_MAX_MS) {
        job.state = 'fail'; job.msg = '等太久了,圖可能沒生成成功。請到素材庫確認,沒有圖請聯絡我們處理';
        lsSet(null); clearInterval(poll); poll = null; clearInterval(tick); tick = null; paint(); return;
      }
      busy = true;
      try {
        var r = await window.callWorker({ action: 'query_ai_image', brandId: job.brandId, reqid: job.reqid });
        if (r && r.found) {
          job.state = 'saved'; lsSet(null);
          clearInterval(poll); poll = null; clearInterval(tick); tick = null;
          toast('✅ 廣告圖已存進素材庫', true); paint();
        }
      } catch (e) {}
      busy = false;
    }, 12000);
  }

  // ── 視窗被關 / 被打開時,膠囊要跟著出現 / 消失 ──
  function watchModal() {
    var m = modal(); if (!m) return;
    try { new MutationObserver(function () { paint(); }).observe(m, { attributes: true, attributeFilter: ['style', 'class'] }); } catch (e) {}
  }


  // ═══════════════ v1.1 從素材庫挑廣告圖做影片 ═══════════════
  var adCache = {};   // brandId → [{url,thumb,name,ts}]
  function authInfo() {
    var tk = '', em = '';
    try { tk = sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; } catch (e) {}
    try { em = localStorage.getItem('bs_sso_email') || sessionStorage.getItem('bs_email') || (typeof _userEmail === 'string' ? _userEmail : '') || ''; } catch (e) {}
    return { tk: tk, em: em };
  }
  function thumbOf(u) {
    return /^https:\/\/cdn\.raby(?:ai\.com|\.com\.tw)\//.test(u)
      ? u.replace(/^(https:\/\/cdn\.raby(?:ai\.com|\.com\.tw))(\/.*)$/, '$1/cdn-cgi/image/width=400,quality=80,format=auto$2') : u;
  }
  async function loadAds(brandId, force) {
    if (!force && adCache[brandId]) return adCache[brandId];
    var KU = (typeof KOL_WORKER_URL !== 'undefined' && KOL_WORKER_URL) ? KOL_WORKER_URL : 'https://kol-proxy.calm-sunset-6b66.workers.dev';
    var a = authInfo();
    var r = await (await fetch(KU, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'list_assets', password: (typeof GAS_PASSWORD !== 'undefined' ? GAS_PASSWORD : ''), brandId: brandId, limit: 300, email: a.em, token: a.tk })
    })).json();
    if (!r || !r.ok) throw new Error((r && r.error) || '素材庫讀取失敗');
    var list = (r.items || []).filter(function (i) {
      return i && i.category === '廣告圖' && /^https:\/\//.test(String(i.url || '')) && !/video|mp4|webm|mov/i.test(String(i.mime || '') + String(i.url || '').split('?')[0].slice(-5));
    }).map(function (i) { return { url: i.url, thumb: thumbOf(i.url), name: i.name || '', ts: i.ts || '' }; });
    list.sort(function (x, y) { return String(y.ts).localeCompare(String(x.ts)); });
    adCache[brandId] = list;
    return list;
  }
  function setPoster(url) {
    try { LAST_POSTER_URL = url; } catch (e) {}
    try { LAST_POSTER_PHOTO = null; } catch (e) {}   // null = 不判定「商品照換了」
    var b = document.getElementById('posterToVideoBtn');
    if (b) { b.style.display = 'block'; b.disabled = false; }
  }
  function hasPoster() { try { return !!LAST_POSTER_URL; } catch (e) { return false; } }

  function openAdPicker(onPick) {
    var bid = (window.S && window.S.brandId) || '';
    if (!bid) { toast('請先選好品牌與商品,再選廣告圖做影片', false); return; }
    var old = document.getElementById('amAdPickMask'); if (old) old.remove();
    var mask = document.createElement('div');
    mask.id = 'amAdPickMask';
    mask.style.cssText = 'position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;';
    var box = document.createElement('div');
    box.style.cssText = 'width:100%;max-width:720px;max-height:88vh;overflow:auto;background:#16161f;border:1px solid #7c6dfa;border-radius:14px;padding:16px;color:#e8e8f0;font-size:14px;';
    var head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;';
    head.innerHTML = '<b style="font-size:15px">🎬 選一張廣告圖來做影片</b>';
    var x = document.createElement('button');
    x.type = 'button'; x.textContent = '✕'; x.style.cssText = 'background:none;border:none;color:#fff;font-size:20px;cursor:pointer;padding:4px 8px;';
    x.onclick = function () { mask.remove(); };
    head.appendChild(x);
    var sub = document.createElement('div');
    sub.style.cssText = 'font-size:12px;color:#9a9aa8;margin-bottom:10px;';
    sub.textContent = '這個品牌素材庫裡做過的廣告圖(最新的在前面)。挑圖不扣點,下一步選運鏡、送出影片才扣。';
    var grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;';
    grid.textContent = '載入中…';
    box.appendChild(head); box.appendChild(sub); box.appendChild(grid); mask.appendChild(box);
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.remove(); });
    document.body.appendChild(mask);
    loadAds(bid).then(function (list) {
      grid.textContent = '';
      if (!list.length) { grid.textContent = '這個品牌的素材庫還沒有廣告圖,請先生成一張廣告圖。'; return; }
      list.slice(0, 150).forEach(function (it) {
        var c = document.createElement('div');
        c.style.cssText = 'aspect-ratio:1/1;border-radius:8px;overflow:hidden;cursor:pointer;border:2px solid transparent;background:#0c0c12;';
        var im = document.createElement('img');
        im.loading = 'lazy'; im.src = it.thumb; im.alt = it.name;
        im.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
        im.onerror = function () { if (im.src !== it.url) im.src = it.url; };
        c.appendChild(im);
        c.onmouseenter = function () { c.style.borderColor = '#7c6dfa'; };
        c.onmouseleave = function () { c.style.borderColor = 'transparent'; };
        c.onclick = function () { mask.remove(); try { onPick(it); } catch (e) { console.warn('[AmBgJob] onPick', e); } };
        grid.appendChild(c);
      });
    }).catch(function (e) { grid.textContent = '讀取失敗:' + (e && e.message || e); });
  }

  // 沒有「上一張廣告圖」時,按「變影片」改成跳素材庫(有的話照舊)
  function wrapVideo() {
    if (typeof window.posterToVideo !== 'function') return false;
    if (window.posterToVideo.__bgv) return true;
    var orig = window.posterToVideo;
    var w = function () {
      var self = this, args = arguments;
      try {
        if (!hasPoster()) {
          openAdPicker(function (it) { setPoster(it.url); orig.apply(self, args); });
          return;
        }
      } catch (e) {}
      return orig.apply(this, args);
    };
    w.__bgv = true;
    w.__motionDir = true;   // ad-director 每 3 秒會檢查這個旗標;沒有的話它會再包一層,疊到無限多層
    window.posterToVideo = w;
    return true;
  }
  // 視窗裡常駐一顆「從素材庫選廣告圖做影片」
  function addLibButton() {
    try {
      var b = document.getElementById('posterToVideoBtn');
      if (!b || document.getElementById('amBgLibVideoBtn')) return;
      var n = document.createElement('button');
      n.type = 'button'; n.id = 'amBgLibVideoBtn';
      n.textContent = '🎬 從素材庫選廣告圖做影片(10 / 15 秒)';
      n.style.cssText = 'display:block;width:100%;padding:10px;border-radius:8px;background:rgba(124,109,250,0.10);border:1.5px dashed rgba(124,109,250,0.6);color:#E8DCFF;font-size:12px;font-weight:900;cursor:pointer;letter-spacing:1.5px;margin-top:6px;';
      n.onclick = function () {
        openAdPicker(function (it) { setPoster(it.url); if (typeof window.posterToVideo === 'function') window.posterToVideo(); });
      };
      b.parentNode.insertBefore(n, b.nextSibling);
    } catch (e) {}
  }

  // 等 admaker.js 的函式出現再接(同一支頁面載入順序不確定,最多等 30 秒)
  var tries = 0;
  var boot = setInterval(function () {
    var ok1 = wrapCallWorker(), ok2 = wrapStatus();
    try { wrapVideo(); addLibButton(); } catch (e) {}
    if ((ok1 && ok2) || ++tries > 60) {
      clearInterval(boot);
      if (ok1 && ok2) { watchModal(); resumeIfAny(); }
    }
  }, 500);

  // posterToVideo 可能被別的檔案晚一步換掉(ad-director 會重包),每 3 秒確認一次我們還在最外層;按鈕被重畫也補回來
  setInterval(function () { try { wrapVideo(); addLibButton(); } catch (e) {} }, 3000);

  window.AmBgJob = { version: '1.1', _openAdPicker: openAdPicker, _hasPoster: hasPoster, _start: start, _finish: finish, _clear: clearJob, _job: function () { return job; } };
  console.log('[AmBgJob] v1.1 廣告圖背景生成 + 素材庫選圖做影片');
})();

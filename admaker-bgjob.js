/* ═══════════════════════════════════════════════════════════════════════
   admaker-bgjob.js  v1.0  (2026-12-15)  🎨 廣告圖「背景生成」——送出後可以關視窗去做別的事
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

  // 等 admaker.js 的函式出現再接(同一支頁面載入順序不確定,最多等 30 秒)
  var tries = 0;
  var boot = setInterval(function () {
    var ok1 = wrapCallWorker(), ok2 = wrapStatus();
    if ((ok1 && ok2) || ++tries > 60) {
      clearInterval(boot);
      if (ok1 && ok2) { watchModal(); resumeIfAny(); }
    }
  }, 500);

  window.AmBgJob = { version: '1.0', _start: start, _finish: finish, _clear: clearJob, _job: function () { return job; } };
  console.log('[AmBgJob] v1.0 廣告圖背景生成');
})();

/* ═══════════════════════════════════════════════════════════════════════
   kol-camref.js  v1.0  (2026-12-15)  🎥 運鏡參考影片(KOL 數字人工作室)
   ───────────────────────────────────────────────────────────────────────
   做什麼:客人挑一支「只有運鏡」的參考影片,Seedance 2.0 只抄它的鏡頭怎麼動,
           內容(人、商品、場景)照原本的設定。
   怎麼接:  ① 本檔載入後,在 STEP2 / STEP3 的生成按鈕上方自己長出一個選擇區
            ② 包住全域 api():送 seedance_submit 時,自動補上 videoUrls + 一句運鏡提示
            ③ kol.html 只需要多一行 <script src="kol-camref.js">,其餘一個字不動
   安全設計:
     • 沒挑影片 → api() 原封不動放行(現有所有影片行為一字不變)
     • 接片(kol-stitch)送出的請求帶 requestId → 一律不碰
     • 有臉模式(PiAPI 側門)後端還沒支援前 → 略過並明講,不假裝有套用
   限制(官方文件):
     • Seedance 2.0 不收「含真人臉」的參考影片 → 請挑空鏡 / 商品 / 場景運鏡
     • 最多 15 秒;fal 要求解析度約 480p~720p
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.KolCamRef) return;

  //  ⚠️ 有臉模式走 PiAPI,後端(kol-proxy seedance_submit 的 PiAPI 分支)補上 video_urls 並部署後,
  //     把這個值改成 true。在那之前有臉模式會明講「這次沒套用」。
  var PIAPI_READY = false;

  var MAX_SEC = 15, MIN_SEC = 2;
  var MIN_PX = 640 * 640, MAX_PX = 834 * 1112 * 1.05;   // fal 文件:每支約 480p~720p
  var ref = { url: '', name: '', dur: 0, w: 0, h: 0 };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function say(msg, kind) { try { if (typeof window.toast === 'function') window.toast(msg, kind || 'info'); } catch (e) {} }
  function isVideoUrl(u) { return /\.(mp4|mov|webm|m4v)(\?|$)/i.test(String(u || '')); }

  // ── 讀影片長度 / 解析度 ──
  function readMeta(url) {
    return new Promise(function (resolve) {
      var v = document.createElement('video'), done = false;
      function fin(m) { if (done) return; done = true; try { v.src = ''; } catch (e) {} resolve(m); }
      v.preload = 'metadata'; v.muted = true; v.crossOrigin = 'anonymous';
      v.onloadedmetadata = function () { fin({ dur: v.duration || 0, w: v.videoWidth || 0, h: v.videoHeight || 0 }); };
      v.onerror = function () { fin(null); };
      setTimeout(function () { fin(null); }, 9000);
      v.src = url;
    });
  }

  // ── 挑出來的影片能不能用 → 回 '' = 可以;否則回原因 ──
  function verdict(m) {
    if (!m) return '讀不到這支影片的長度,請換一支(或確認網址能直接播放)';
    if (m.dur > MAX_SEC + 0.4) return '這支 ' + m.dur.toFixed(1) + ' 秒,超過 ' + MAX_SEC + ' 秒上限';
    if (m.dur < MIN_SEC) return '這支只有 ' + m.dur.toFixed(1) + ' 秒,至少要 ' + MIN_SEC + ' 秒';
    var px = m.w * m.h;
    if (px && px > MAX_PX) return '解析度 ' + m.w + '×' + m.h + ' 太高(上限約 720p),請換一支或先壓小';
    if (px && px < MIN_PX * 0.9) return '解析度 ' + m.w + '×' + m.h + ' 太低(至少約 480p)';
    return '';
  }

  async function setRef(url, name) {
    var m = await readMeta(url);
    var bad = verdict(m);
    if (bad) { say('🎥 ' + bad, 'error'); return false; }
    ref = { url: url, name: name || '', dur: m.dur, w: m.w, h: m.h };
    render();
    say('🎥 已選運鏡參考(' + m.dur.toFixed(1) + ' 秒)', 'success');
    return true;
  }
  function clearRef() { ref = { url: '', name: '', dur: 0, w: 0, h: 0 }; render(); }

  // ── 素材庫挑片 ──
  async function openPicker() {
    closePicker();
    var ov = document.createElement('div');
    ov.id = 'kcrPick';
    ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(5,6,12,0.82);display:flex;align-items:center;justify-content:center;padding:18px;';
    ov.innerHTML = '<div style="width:min(760px,100%);max-height:86vh;overflow:auto;background:#12131c;border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:16px;">'
      + '<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;"><div style="font-size:15px;font-weight:800;color:#fff;flex:1;">挑一支運鏡參考影片</div>'
      + '<button type="button" onclick="KolCamRef.closePicker()" style="background:none;border:none;color:#aaa;font-size:20px;cursor:pointer;">✕</button></div>'
      + '<div style="font-size:11px;color:#9aa;line-height:1.6;margin-bottom:10px;">請挑<b style="color:#ffce6b">沒有真人臉</b>的影片(商品 / 場景 / 空鏡運鏡)。長度 ' + MIN_SEC + '~' + MAX_SEC + ' 秒、解析度約 480p~720p。</div>'
      + '<div id="kcrGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;"><div style="color:#889;font-size:12px;">讀取素材庫…</div></div>'
      + '<div style="margin-top:12px;display:flex;gap:8px;"><input id="kcrUrl" placeholder="或貼影片網址(.mp4 / .mov)" style="flex:1;padding:9px 11px;border-radius:9px;border:1px solid rgba(255,255,255,0.14);background:#0b0c13;color:#fff;font-size:12px;">'
      + '<button type="button" onclick="KolCamRef.useUrl()" style="padding:9px 14px;border-radius:9px;border:none;background:#7C6DFA;color:#fff;font-weight:700;cursor:pointer;">使用</button></div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) closePicker(); });
    document.body.appendChild(ov);

    var grid = document.getElementById('kcrGrid');
    try {
      var res = await window.api('list_assets', { brandId: (window.S && window.S.currentBrandId) || '', limit: 300 });
      var vids = ((res && res.items) || []).filter(function (it) { return it && it.url && isVideoUrl(it.url); });
      if (!vids.length) { grid.innerHTML = '<div style="color:#889;font-size:12px;line-height:1.7;grid-column:1/-1;">這個品牌的素材庫還沒有影片。<br>可以先到素材庫上傳一支運鏡影片,或在下面貼網址。</div>'; return; }
      grid.innerHTML = vids.map(function (it, i) {
        return '<div data-i="' + i + '" style="cursor:pointer;border:1.5px solid rgba(255,255,255,0.10);border-radius:11px;overflow:hidden;background:#0b0c13;">'
          + '<video src="' + esc(it.url) + '#t=0.5" muted preload="metadata" playsinline style="width:100%;aspect-ratio:9/16;object-fit:cover;display:block;background:#000;pointer-events:none;"></video>'
          + '<div style="padding:6px 8px;font-size:10.5px;color:#cbd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(it.name || '影片') + '</div></div>';
      }).join('');
      Array.prototype.forEach.call(grid.querySelectorAll('[data-i]'), function (el) {
        el.addEventListener('click', async function () {
          var it = vids[+el.getAttribute('data-i')];
          el.style.opacity = '0.5';
          var ok = await setRef(it.url, it.name);
          el.style.opacity = '1';
          if (ok) closePicker();
        });
      });
    } catch (e) {
      grid.innerHTML = '<div style="color:#f88;font-size:12px;">讀取素材庫失敗:' + esc(e && e.message) + '</div>';
    }
  }
  function closePicker() { var o = document.getElementById('kcrPick'); if (o && o.parentNode) o.parentNode.removeChild(o); }
  async function useUrl() {
    var u = ((document.getElementById('kcrUrl') || {}).value || '').trim();
    if (!/^https?:\/\//i.test(u)) { say('🎥 請貼 https 開頭的影片網址', 'error'); return; }
    if (await setRef(u, '貼上的網址')) closePicker();
  }

  // ── 畫面:選擇區 ──
  function boxHtml() {
    if (!ref.url) {
      return '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">'
        + '<div style="font-size:12.5px;font-weight:700;color:var(--text,#fff);">🎥 運鏡參考 <span style="font-weight:400;opacity:.6;">(選填)</span></div>'
        + '<button type="button" onclick="KolCamRef.openPicker()" style="padding:6px 12px;border-radius:8px;border:1px dashed rgba(124,109,250,0.6);background:rgba(124,109,250,0.08);color:#d8d0ff;font-size:12px;cursor:pointer;">＋ 挑一支影片</button>'
        + '</div><div style="font-size:10.5px;opacity:.55;margin-top:4px;line-height:1.5;">只抄鏡頭怎麼動,人和商品照你的設定。參考片請勿含真人臉。</div>';
    }
    return '<div style="display:flex;align-items:center;gap:10px;">'
      + '<video src="' + esc(ref.url) + '#t=0.5" muted preload="metadata" playsinline style="width:38px;height:56px;object-fit:cover;border-radius:6px;background:#000;"></video>'
      + '<div style="flex:1;min-width:0;"><div style="font-size:12.5px;font-weight:700;color:var(--text,#fff);">🎥 運鏡參考已選</div>'
      + '<div style="font-size:10.5px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(ref.name || '影片') + ' · ' + ref.dur.toFixed(1) + ' 秒 · ' + ref.w + '×' + ref.h + '</div></div>'
      + '<button type="button" onclick="KolCamRef.openPicker()" style="padding:5px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.2);background:none;color:#ddd;font-size:11px;cursor:pointer;">換</button>'
      + '<button type="button" onclick="KolCamRef.clear()" style="padding:5px 10px;border-radius:7px;border:1px solid rgba(255,120,120,0.4);background:none;color:#ff9a9a;font-size:11px;cursor:pointer;">移除</button></div>';
  }
  function render() {
    Array.prototype.forEach.call(document.querySelectorAll('.kcr-box'), function (b) { b.innerHTML = boxHtml(); });
  }
  function makeBox() {
    var d = document.createElement('div');
    d.className = 'kcr-box';
    d.style.cssText = 'margin:10px 0;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,0.10);background:rgba(255,255,255,0.03);';
    d.innerHTML = boxHtml();
    return d;
  }
  function mount() {
    try {
      // STEP2:生成電影鏡頭按鈕上方
      var b2 = document.getElementById('create-seedance-btn');
      if (b2 && b2.parentNode && !b2.parentNode.querySelector(':scope > .kcr-box')) b2.parentNode.insertBefore(makeBox(), b2);
      // STEP3(動態長出來):全套生成那一排上方
      var all = document.getElementById('ep-btn-all');
      var row = all && all.parentNode && all.parentNode.parentNode;
      if (row && !row.querySelector(':scope > .kcr-box')) row.insertBefore(makeBox(), all.parentNode);
    } catch (e) {}
  }

  // ── 送出時補資料 ──
  var SENTENCE = '\nCamera movement follows [Video1].';
  function decorate(action, extra) {
    if (action !== 'seedance_submit' || !extra || !ref.url) return extra;
    if (extra.requestId || extra.videoUrls) return extra;            // 接片 / 已有影片參考 → 不碰
    var prov = String(extra.provider || '');
    if (prov !== 'fal' && !PIAPI_READY) {
      say('🎥 這次是有臉模式,運鏡參考還不支援,已略過(無臉模式可用)', 'info');
      return extra;
    }
    var out = {}; for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) out[k] = extra[k];
    out.videoUrls = [ref.url];
    out.prompt = String(out.prompt || '') + SENTENCE;
    return out;
  }
  function install() {
    if (typeof window.api !== 'function' || window.api.__kcr) return !!(window.api && window.api.__kcr);
    var orig = window.api;
    var wrapped = function (action, extra) {
      var a = Array.prototype.slice.call(arguments);
      try { a[1] = decorate(action, extra); } catch (e) {}
      return orig.apply(this, a);
    };
    wrapped.__kcr = true;
    window.api = wrapped;
    return true;
  }

  window.KolCamRef = {
    version: '1.0', openPicker: openPicker, closePicker: closePicker, useUrl: useUrl, clear: clearRef,
    get: function () { return ref.url ? Object.assign({}, ref) : null; },
    _decorate: decorate, _verdict: verdict, _setForTest: function (o) { ref = Object.assign({ url: '', name: '', dur: 0, w: 0, h: 0 }, o || {}); },
    setPiapiReady: function (v) { PIAPI_READY = !!v; }
  };

  var tries = 0;
  var timer = setInterval(function () {
    install(); mount();
    if (++tries > 4000) clearInterval(timer);     // 約 100 分鐘後停止(頁面存活期間 STEP3 重畫都會補回)
  }, 1500);
  install(); mount();
  console.log('[KolCamRef] v1.0 運鏡參考 · 無臉模式可用 · 有臉模式待後端');
})();

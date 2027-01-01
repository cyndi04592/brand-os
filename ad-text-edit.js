/* ═══════════════════════════════════════════════════════════════════════
   ✏️ 廣告圖「打開改字」 ad-text-edit.js  v1（2027-01-01）
   ───────────────────────────────────────────────────────────────────────
   做什麼：廣告圖生好之後，按「✏️ 打開改字（不扣點）」→ 跳出編輯窗：
     · 底圖一層、每段文字各一層，可以拖位置、改字、換字型、大小、顏色、對齊、陰影、描邊
     · 可以新增第二、第三段文字（副標、價格、活動日期）
     · 按「套用到廣告圖」→ 畫面上的廣告圖換成新版，原本的「下載廣告圖」就會下載新版
     · 「下載其他尺寸」：正方、4:5、9:16、橫幅，從同一張底圖裁切、文字自動縮放
   為什麼不扣點：只在瀏覽器裡重畫字，完全不呼叫 Worker、不呼叫任何 AI。
   怎麼接上去：index.html 在 admaker.js 後面多一行
       <script src="ad-text-edit.js?v=20270101a"></script>
     （一定要在 admaker.js 後面，因為要接手 admaker.js 的 drawOverlay）
   安全設計：
     · 沒打開過編輯窗 → 完全走原本的 drawOverlay，一個像素都不變
     · 換了新的廣告圖、或改了左邊標題欄 → 自動丟掉改過的字，回到原本的畫法
     · 出任何錯 → 退回原本的 drawOverlay，不會讓廣告圖畫不出來
   加自己的字型（例如芮字）：在 index.html 這行「前面」放
       <script>window.RABY_EXTRA_FONTS=[{label:'芮字 衝刺體',family:'RuiSprint',url:'https://cdn.rabyai.com/fonts/ruisprint.woff2',weight:700}];</script>
     沒放就只有原本那四種字型。
   規矩：不用 regex lookbehind（舊 Safari 會整支壞掉）。
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.RabyTextEdit) return;
  if (typeof window.drawOverlay !== 'function') {
    console.warn('[改字] 找不到 drawOverlay，ad-text-edit.js 要放在 admaker.js 後面');
    return;
  }

  var ORIG_DRAW = window.drawOverlay;
  var STATE = null;        // 套用後的編輯結果（null = 用原本畫法）
  var CAPTURE = false;     // true = 正在抓「沒有字的底圖」
  var ED = null;           // 編輯窗的暫存狀態

  // 讀 admaker.js 的全域 let 變數（它們不在 window 上，但同一頁的程式可以直接用名字讀）
  function g(name) {
    try {
      switch (name) {
        case 'AM':         return typeof AM !== 'undefined' ? AM : undefined;
        case 'PR_BG_IMG':  return typeof PR_BG_IMG !== 'undefined' ? PR_BG_IMG : undefined;
        case 'TEXT_ALIGN': return typeof TEXT_ALIGN !== 'undefined' ? TEXT_ALIGN : undefined;
        case 'TEXT_FONT':  return typeof TEXT_FONT !== 'undefined' ? TEXT_FONT : undefined;
      }
    } catch (e) {}
    return undefined;
  }
  function curW() { var am = g('AM'); return (am && am.w) || 1080; }
  function curH() { var am = g('AM'); return (am && am.h) || 1080; }
  function titleNow() { var el = document.getElementById('amTitle'); return el ? el.value : ''; }

  /* ── 字型 ── */
  var FONTS = [
    { key: 'bold',   label: '黑體（粗）', family: "'Noto Sans TC', sans-serif", weight: 900, ls: 0 },
    { key: 'light',  label: '黑體（細）', family: "'Inter', 'Noto Sans TC', sans-serif", weight: 300, ls: 0.05 },
    { key: 'serif',  label: '明體',       family: "'Playfair Display', 'Cormorant Garamond', 'Noto Serif TC', serif", weight: 500, ls: 0.02 },
    { key: 'script', label: '手寫',       family: "'Caveat', 'Noto Serif TC', cursive", weight: 700, ls: 0 }
  ];
  (window.RABY_EXTRA_FONTS || []).forEach(function (f, i) {
    if (!f || !f.family) return;
    var item = { key: 'x' + i, label: f.label || f.family, family: "'" + f.family + "', 'Noto Sans TC', sans-serif", weight: f.weight || 700, ls: 0 };
    FONTS.push(item);
    if (f.url && window.FontFace) {
      try {
        var ff = new FontFace(f.family, 'url(' + f.url + ')', { weight: String(item.weight) });
        ff.load().then(function (x) { document.fonts.add(x); }).catch(function () { console.warn('[改字] 字型載入失敗：' + f.url); });
      } catch (e) {}
    }
  });
  function fontOf(key) { for (var i = 0; i < FONTS.length; i++) if (FONTS[i].key === key) return FONTS[i]; return FONTS[0]; }

  /* ── 斷行（跟原本 autoLines 一樣逐字量寬度，另外支援手動換行） ── */
  function wrap(ctx, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      if (!para) { out.push(''); return; }
      var cur = '';
      for (var i = 0; i < para.length; i++) {
        var c = para.charAt(i);
        if (ctx.measureText(cur + c).width > maxW && cur) { out.push(cur); cur = c; }
        else cur += c;
      }
      out.push(cur);
    });
    return out;
  }

  /* ── 依編輯狀態畫字（W、H 是目標畫布大小） ── */
  function drawState(ctx, st, W, H, keepBoxes) {
    var k = Math.min(W / st.w, H / st.h);
    if (st.grad && st.grad.on) {
      var s = st.grad.start, a = st.grad.strength;
      var gr = ctx.createLinearGradient(0, H * s, 0, H);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(0.35, 'rgba(0,0,0,' + (Math.round(a * 0.65 * 100) / 100) + ')');
      gr.addColorStop(1, 'rgba(0,0,0,' + a + ')');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
    st.layers.forEach(function (L) {
      if (!L.text) { if (keepBoxes) L._box = null; return; }
      var f = fontOf(L.font);
      var size = Math.max(6, Math.round(L.size * k));
      ctx.save();
      ctx.font = f.weight + ' ' + size + 'px ' + f.family;
      ctx.textAlign = L.align;
      ctx.textBaseline = 'alphabetic';
      var ls = (L.ls != null ? L.ls : f.ls);
      if (ctx.letterSpacing !== undefined) ctx.letterSpacing = ls + 'em';
      var lines = wrap(ctx, L.text, W * L.maxW);
      var lh = size * L.lh;
      var x = W * L.x, y = H * L.y;
      var maxLine = 0;
      lines.forEach(function (ln) { maxLine = Math.max(maxLine, ctx.measureText(ln).width); });
      lines.forEach(function (ln, i) {
        var yy = y + i * lh;
        if (L.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 20 * k; ctx.shadowOffsetY = 4 * k; }
        else { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
        if (L.stroke) {
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(1, size * 0.08);
          ctx.strokeStyle = L.strokeColor || '#000000';
          ctx.strokeText(ln, x, yy);
          ctx.shadowColor = 'transparent';
        }
        ctx.fillStyle = L.color || '#FFFFFF';
        ctx.fillText(ln, x, yy);
      });
      if (keepBoxes) {
        var left = L.align === 'left' ? x : L.align === 'right' ? x - maxLine : x - maxLine / 2;
        L._box = { x: left - 8, y: y - size - 4, w: maxLine + 16, h: lh * (lines.length - 1) + size * 1.25 + 8 };
      }
      ctx.restore();
    });
  }

  /* ── 接手 drawOverlay ── */
  window.drawOverlay = function (ctx, title, accent) {
    try {
      if (CAPTURE) return;                              // 抓底圖：一個字都不畫
      if (STATE) {
        var stale = (STATE.bg !== g('PR_BG_IMG')) || (STATE.title !== (title || '')) ||
                    (STATE.w !== curW()) || (STATE.h !== curH());
        if (stale) { STATE = null; updateBadge(); }
        else { drawState(ctx, STATE, curW(), curH(), false); return; }
      }
    } catch (e) {
      console.warn('[改字] 出錯，改用原本的畫法：', e && e.message);
      STATE = null;
    }
    return ORIG_DRAW.apply(this, arguments);
  };

  /* ── 從目前左邊的設定，做出第一段文字圖層（位置、大小跟原本一模一樣） ── */
  function layersFromCurrent() {
    var W = curW(), H = curH();
    var title = titleNow();
    var fs = parseInt((document.getElementById('amFontSize') || {}).value || 94, 10);
    var ty = parseInt((document.getElementById('amTextY') || {}).value || 80, 10) / 100;
    var align = g('TEXT_ALIGN') || 'left';
    var fkey = g('TEXT_FONT') || 'bold';
    var f = fontOf(fkey);
    var lh = (fkey === 'script') ? 1.1 : 1.18;
    var c = document.createElement('canvas').getContext('2d');
    c.font = f.weight + ' ' + fs + 'px ' + f.family;
    var n = title ? wrap(c, title, W * 0.86).length : 1;
    var firstY = (H * ty - (n - 1) * fs * lh) / H;
    var layers = [];
    if (title) layers.push(newLayer({ text: title, font: fkey, size: fs, align: align, lh: lh, y: firstY,
      x: align === 'left' ? 0.07 : align === 'right' ? 0.93 : 0.5 }));
    return {
      w: W, h: H, layers: layers,
      grad: { on: !!title,
              start: parseInt((document.getElementById('amGradStart') || {}).value || 38, 10) / 100,
              strength: parseInt((document.getElementById('amGradStrength') || {}).value || 85, 10) / 100 }
    };
  }
  var _id = 0;
  function newLayer(o) {
    var L = { id: ++_id, text: '新的文字', x: 0.5, y: 0.5, size: 64, font: 'bold', color: '#FFFFFF', align: 'center',
              shadow: true, stroke: false, strokeColor: '#000000', ls: null, lh: 1.18, maxW: 0.86 };
    for (var k in (o || {})) L[k] = o[k];
    return L;
  }
  function clone(st) {
    return { w: st.w, h: st.h, bg: st.bg, title: st.title,
      grad: { on: st.grad.on, start: st.grad.start, strength: st.grad.strength },
      layers: st.layers.map(function (L) { var c = {}; for (var k in L) if (k !== '_box') c[k] = L[k]; return c; }) };
  }

  /* ── 抓沒有字的底圖（含 Logo） ── */
  async function captureBase() {
    if (typeof window.renderAdCanvas !== 'function') throw new Error('找不到 renderAdCanvas');
    var src = document.getElementById('adCanvas');
    CAPTURE = true;
    try { await window.renderAdCanvas(); } finally { CAPTURE = false; }
    var b = document.createElement('canvas');
    b.width = src.width; b.height = src.height;
    b.getContext('2d').drawImage(src, 0, 0);
    await window.renderAdCanvas();   // 把畫面還原成原本的樣子
    return b;
  }

  /* ── 編輯窗 ── */
  var CSS = ''
    + '#rteMask{position:fixed;inset:0;background:rgba(5,5,10,.78);z-index:99990;display:flex;align-items:center;justify-content:center;padding:14px}'
    + '#rteBox{background:#15151f;color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:10px;width:min(1080px,100%);max-height:96vh;overflow:auto;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(280px,1fr);gap:18px;padding:18px;font-family:"Noto Sans TC",sans-serif;font-size:13.5px}'
    + '#rteBox h3{font-size:16px;font-weight:900;margin:0 0 4px}'
    + '#rteBox .rte-sub{color:rgba(255,255,255,.5);font-size:12.5px;margin-bottom:10px}'
    + '#rteCv{width:100%;height:auto;display:block;border-radius:6px;background:#000;touch-action:none;cursor:move}'
    + '#rteBox label{display:block;color:rgba(255,255,255,.6);font-size:12px;margin:10px 0 4px}'
    + '#rteBox textarea,#rteBox select,#rteBox input[type=text]{width:100%;box-sizing:border-box;background:#0d0d14;color:#fff;border:1px solid rgba(255,255,255,.16);border-radius:5px;padding:8px;font:inherit}'
    + '#rteBox textarea{min-height:64px;resize:vertical}'
    + '#rteBox input[type=range]{width:100%}'
    + '#rteBox .rte-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}'
    + '#rteBox button{font:inherit;font-weight:700;border-radius:5px;border:1px solid rgba(255,255,255,.18);background:#1f1f2c;color:#fff;padding:7px 11px;cursor:pointer}'
    + '#rteBox button.on{background:#7c6cff;border-color:#7c6cff}'
    + '#rteBox button.main{background:linear-gradient(135deg,#7c6cff,#ff7ac3);border:none;padding:11px 14px}'
    + '#rteBox .rte-layers{display:flex;flex-direction:column;gap:6px;max-height:150px;overflow:auto}'
    + '#rteBox .rte-layer{text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '#rteBox .rte-foot{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;border-top:1px solid rgba(255,255,255,.1);padding-top:12px}'
    + '#rteBox .rte-note{color:rgba(255,255,255,.45);font-size:12px;margin-top:8px;line-height:1.6}'
    + '@media (max-width:760px){#rteBox{grid-template-columns:1fr}}';

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  async function openEditor() {
    var src = document.getElementById('adCanvas');
    if (!src || !src.width || (!g('PR_BG_IMG') && !titleNow())) { alert('先生成一張廣告圖，再來改字'); return; }
    if (document.getElementById('adVideoPreview') &&
        !confirm('打開改字會先關掉畫面上的影片預覽，回到廣告圖。要繼續嗎？')) return;
    var base;
    try { base = await captureBase(); }
    catch (e) { alert('讀不到廣告圖底圖，請重新整理後再試一次'); console.warn('[改字]', e); return; }

    var st = STATE ? clone(STATE) : layersFromCurrent();
    st.bg = g('PR_BG_IMG'); st.title = titleNow();
    ED = { st: st, base: base, sel: st.layers.length ? st.layers[0].id : null, drag: null };

    if (!document.getElementById('rteStyle')) document.head.appendChild(el('style', { id: 'rteStyle' }, CSS));
    var mask = el('div', { id: 'rteMask' });
    mask.innerHTML = ''
      + '<div id="rteBox" role="dialog" aria-label="廣告圖改字">'
      + '  <div><h3>✏️ 改字（不扣點）</h3><div class="rte-sub">在圖上直接拖文字換位置；改好按「套用到廣告圖」。</div>'
      + '    <canvas id="rteCv"></canvas>'
      + '    <div class="rte-note">這裡只重畫字，不會重新生成圖片，也不會扣點。</div></div>'
      + '  <div>'
      + '    <label>文字圖層</label><div class="rte-layers" id="rteLayers"></div>'
      + '    <div class="rte-row" style="margin-top:6px"><button id="rteAdd">＋ 新增一段文字</button><button id="rteDel">刪除這段</button><button id="rteUp">往上一層</button></div>'
      + '    <div id="rteProps"></div>'
      + '    <label><input type="checkbox" id="rteGradOn"> 底部加暗色漸層（讓白字更清楚）</label>'
      + '    <div class="rte-row"><span style="width:52px">起點</span><input type="range" id="rteGradStart" min="0" max="90"></div>'
      + '    <div class="rte-row"><span style="width:52px">濃度</span><input type="range" id="rteGradStr" min="0" max="100"></div>'
      + '  </div>'
      + '  <div class="rte-foot">'
      + '    <button id="rteReset">還原成原本的字</button>'
      + '    <select id="rteSize" style="width:auto"><option value="">下載其他尺寸…</option><option value="1080x1080">正方 1080×1080</option><option value="1080x1350">直式 4:5 1080×1350</option><option value="1080x1920">限動 9:16 1080×1920</option><option value="1200x628">橫幅 1200×628</option></select>'
      + '    <button id="rteClose">取消</button>'
      + '    <button class="main" id="rteApply">套用到廣告圖</button>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(mask);

    var cv = document.getElementById('rteCv');
    cv.width = base.width; cv.height = base.height;

    document.getElementById('rteAdd').onclick = function () {
      var L = newLayer({ text: '輸入文字', y: 0.2, size: Math.round(ED.st.w * 0.06) });
      ED.st.layers.push(L); ED.sel = L.id; refresh();
    };
    document.getElementById('rteDel').onclick = function () {
      ED.st.layers = ED.st.layers.filter(function (L) { return L.id !== ED.sel; });
      ED.sel = ED.st.layers.length ? ED.st.layers[ED.st.layers.length - 1].id : null; refresh();
    };
    document.getElementById('rteUp').onclick = function () {
      var a = ED.st.layers, i = indexOfSel();
      if (i >= 0 && i < a.length - 1) { var t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; refresh(); }
    };
    var gOn = document.getElementById('rteGradOn'), gS = document.getElementById('rteGradStart'), gT = document.getElementById('rteGradStr');
    gOn.checked = ED.st.grad.on; gS.value = Math.round(ED.st.grad.start * 100); gT.value = Math.round(ED.st.grad.strength * 100);
    gOn.onchange = function () { ED.st.grad.on = gOn.checked; paint(); };
    gS.oninput = function () { ED.st.grad.start = gS.value / 100; paint(); };
    gT.oninput = function () { ED.st.grad.strength = gT.value / 100; paint(); };
    document.getElementById('rteClose').onclick = closeEditor;
    document.getElementById('rteReset').onclick = async function () {
      STATE = null; updateBadge(); closeEditor();
      try { await window.renderAdCanvas(); } catch (e) {}
    };
    document.getElementById('rteApply').onclick = async function () {
      STATE = clone(ED.st); STATE.bg = g('PR_BG_IMG'); STATE.title = titleNow();
      closeEditor(); updateBadge();
      try { await window.renderAdCanvas(); } catch (e) { console.warn('[改字]', e); }
    };
    document.getElementById('rteSize').onchange = function () {
      var v = this.value; this.value = '';
      if (!v) return;
      var p = v.split('x'); exportSize(+p[0], +p[1]);
    };
    mask.addEventListener('click', function (e) { if (e.target === mask) closeEditor(); });

    bindDrag(cv);
    refresh();
  }

  function closeEditor() { var m = document.getElementById('rteMask'); if (m) m.remove(); ED = null; }
  function indexOfSel() { for (var i = 0; i < ED.st.layers.length; i++) if (ED.st.layers[i].id === ED.sel) return i; return -1; }
  function selLayer() { var i = indexOfSel(); return i >= 0 ? ED.st.layers[i] : null; }

  function paint() {
    if (!ED) return;
    var cv = document.getElementById('rteCv'); if (!cv) return;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(ED.base, 0, 0);
    drawState(ctx, ED.st, cv.width, cv.height, true);
    var L = selLayer();
    if (L && L._box) {
      ctx.save();
      ctx.setLineDash([10, 8]); ctx.lineWidth = Math.max(2, cv.width / 400);
      ctx.strokeStyle = '#7CFFB2';
      ctx.strokeRect(L._box.x, L._box.y, L._box.w, L._box.h);
      ctx.restore();
    }
  }

  function refresh() {
    var box = document.getElementById('rteLayers'); if (!box) return;
    box.innerHTML = '';
    if (!ED.st.layers.length) box.innerHTML = '<div class="rte-note">還沒有文字，按「新增一段文字」。</div>';
    ED.st.layers.slice().reverse().forEach(function (L) {
      var b = el('button', { 'class': 'rte-layer' + (L.id === ED.sel ? ' on' : '') }, esc(L.text || '（空白）'));
      b.onclick = function () { ED.sel = L.id; refresh(); };
      box.appendChild(b);
    });
    renderProps();
    paint();
  }

  function renderProps() {
    var P = document.getElementById('rteProps'); if (!P) return;
    var L = selLayer();
    if (!L) { P.innerHTML = ''; return; }
    var fontOpts = FONTS.map(function (f) { return '<option value="' + f.key + '"' + (f.key === L.font ? ' selected' : '') + '>' + esc(f.label) + '</option>'; }).join('');
    var maxSize = Math.round(ED.st.w * 0.2);
    P.innerHTML = ''
      + '<label>文字（Enter 可以換行）</label><textarea id="rteText">' + esc(L.text) + '</textarea>'
      + '<label>字型</label><select id="rteFont">' + fontOpts + '</select>'
      + '<label>大小</label><div class="rte-row"><input type="range" id="rteSz" min="12" max="' + maxSize + '" value="' + L.size + '"></div>'
      + '<div class="rte-row" style="margin-top:8px">'
      + '  <span>顏色</span><input type="color" id="rteColor" value="' + esc(L.color) + '">'
      + '  <button data-al="left"' + (L.align === 'left' ? ' class="on"' : '') + '>靠左</button>'
      + '  <button data-al="center"' + (L.align === 'center' ? ' class="on"' : '') + '>置中</button>'
      + '  <button data-al="right"' + (L.align === 'right' ? ' class="on"' : '') + '>靠右</button>'
      + '</div>'
      + '<div class="rte-row" style="margin-top:8px">'
      + '  <label style="margin:0;color:#fff"><input type="checkbox" id="rteShadow"' + (L.shadow ? ' checked' : '') + '> 陰影</label>'
      + '  <label style="margin:0;color:#fff"><input type="checkbox" id="rteStroke"' + (L.stroke ? ' checked' : '') + '> 描邊</label>'
      + '  <input type="color" id="rteStrokeC" value="' + esc(L.strokeColor || '#000000') + '">'
      + '</div>'
      + '<label>字距</label><input type="range" id="rteLs" min="0" max="30" value="' + Math.round(((L.ls != null ? L.ls : fontOf(L.font).ls)) * 100) + '">'
      + '<label>最寬到畫面的幾成（超過就換行）</label><input type="range" id="rteMaxW" min="20" max="96" value="' + Math.round(L.maxW * 100) + '">';
    var on = function (id, ev, fn) { var x = document.getElementById(id); if (x) x[ev] = fn; };
    on('rteText', 'oninput', function () { L.text = this.value; paint(); var b = document.querySelector('#rteLayers .on'); if (b) b.textContent = L.text || '（空白）'; });
    on('rteFont', 'onchange', function () { L.font = this.value; L.ls = null; renderProps(); paint(); });
    on('rteSz', 'oninput', function () { L.size = +this.value; paint(); });
    on('rteColor', 'oninput', function () { L.color = this.value; paint(); });
    on('rteShadow', 'onchange', function () { L.shadow = this.checked; paint(); });
    on('rteStroke', 'onchange', function () { L.stroke = this.checked; paint(); });
    on('rteStrokeC', 'oninput', function () { L.strokeColor = this.value; paint(); });
    on('rteLs', 'oninput', function () { L.ls = this.value / 100; paint(); });
    on('rteMaxW', 'oninput', function () { L.maxW = this.value / 100; paint(); });
    Array.prototype.forEach.call(P.querySelectorAll('[data-al]'), function (b) {
      b.onclick = function () {
        var box = L._box, cv = document.getElementById('rteCv');
        var al = b.getAttribute('data-al');
        if (box && cv) {   // 換對齊時，字留在原地不跳走
          var left = box.x + 8, w = box.w - 16;
          L.x = (al === 'left' ? left : al === 'right' ? left + w : left + w / 2) / cv.width;
        }
        L.align = al; renderProps(); paint();
      };
    });
  }

  function bindDrag(cv) {
    function pos(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
    }
    cv.addEventListener('pointerdown', function (e) {
      if (!ED) return;
      var p = pos(e), hit = null;
      for (var i = ED.st.layers.length - 1; i >= 0; i--) {
        var b = ED.st.layers[i]._box;
        if (b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { hit = ED.st.layers[i]; break; }
      }
      if (!hit) return;
      ED.sel = hit.id;
      ED.drag = { id: hit.id, px: p.x, py: p.y, x0: hit.x, y0: hit.y };
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      refresh();
      e.preventDefault();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!ED || !ED.drag) return;
      var p = pos(e), L = selLayer(); if (!L) return;
      L.x = Math.min(1, Math.max(0, ED.drag.x0 + (p.x - ED.drag.px) / cv.width));
      L.y = Math.min(1.05, Math.max(0, ED.drag.y0 + (p.y - ED.drag.py) / cv.height));
      paint();
    });
    var end = function () { if (ED) ED.drag = null; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }

  /* ── 多尺寸匯出：底圖置中裁切填滿，字照比例縮放 ── */
  function exportSize(W, H) {
    if (!ED) return;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    var b = ED.base, s = Math.max(W / b.width, H / b.height);
    ctx.drawImage(b, Math.round((W - b.width * s) / 2), Math.round((H - b.height * s) / 2), b.width * s, b.height * s);
    drawState(ctx, ED.st, W, H, false);
    var name = 'ad_' + W + 'x' + H + '.jpg';
    try {
      var brands = window.BRANDS || [], S = window.S || {};
      var br = brands.filter(function (x) { return x.id === S.brandId; })[0];
      name = ((br && br.name) || 'ad') + '_' + ((S.prod && S.prod.name) || 'img') + '_' + W + 'x' + H + '.jpg';
      name = name.replace(/[^\w\u4e00-\u9fff\-_.]/g, '_');
    } catch (e) {}
    try {
      var a = document.createElement('a');
      a.download = name; a.href = c.toDataURL('image/jpeg', 0.92); a.click();
      if (s > 1.35) setTimeout(function () { alert('這個尺寸是從原圖裁切放大的，畫質會比原尺寸差一點。\n要最清楚的版本，請在左邊選這個尺寸重新生成。'); }, 300);
    } catch (e) {
      alert('因為瀏覽器的安全限制，這張圖沒辦法直接下載。\n請先按「套用到廣告圖」，再用原本的下載按鈕，或重新生成一次。');
    }
  }

  /* ── 按鈕 ── */
  function updateBadge() {
    var b = document.getElementById('rteOpenBtn');
    if (b) b.textContent = STATE ? '✏️ 改字（已套用你的版本）' : '✏️ 打開改字（不扣點）';
  }
  function mountButton() {
    if (document.getElementById('rteOpenBtn')) return;
    var dl = document.getElementById('adDownloadBtn');
    if (!dl || !dl.parentNode) return;
    var b = el('button', { id: 'rteOpenBtn', type: 'button' });
    b.style.cssText = 'width:100%;margin-top:8px;padding:10px;border-radius:9px;background:transparent;border:1px solid rgba(255,255,255,.22);color:#fff;font-family:"Noto Sans TC";font-size:12px;font-weight:900;cursor:pointer;letter-spacing:1px;flex-shrink:0;';
    b.onclick = openEditor;
    dl.parentNode.insertBefore(b, dl.nextSibling);
    updateBadge();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountButton);
  else mountButton();

  window.RabyTextEdit = {
    open: openEditor,
    reset: function () { STATE = null; updateBadge(); },
    get state() { return STATE ? clone(STATE) : null; }
  };
})();

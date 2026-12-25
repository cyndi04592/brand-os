/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-layout.js · v1.0(2026-12-25)老闆版 / 操盤手版
   老闆 12/25:「數據太多,開頭要一目了然,細節按箭頭才出來」「整個要整合,上面跟下面要對得起來」。

   同一頁兩種深度(只管顯示,不碰任何數字,不多問 Meta,不動廣告):
   · 老闆版(預設):最上面一句結論 ＋ 今天做什麼 ＋ 幾個關卡(每一關收成一行白話)。
                    操盤手才需要的區塊藏起來:帳號互搶與成本異常紀錄、素材疲勞、每個活動的漏斗表、
                    預算與學習期、進行中廣告明細、大品牌 5 件事、學習期護欄卡(開頭那句已經講了)。
   · 操盤手版:全部明細都在,跟以前一樣。
   選哪一版記在這台裝置(cfg viewMode)。第一次進老闆版會把各區收起來一次(之後照你自己開合的記)。
   區塊順序與標題(7 關)在 monitor.html;收合由 monitor-fold.js 管。
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var HIDE_SEC = ['#mon-overlap-sec', '#mon-fatigue-sec', '#mon-asc-sec', '#mon-ads-sec', '#mon-intl-sec'];
  var HIDE_LAMP = ['sec-overlap', 'sec-fatigue', 'sec-asc', 'sec-ads'];
  var CSS = '.mn-mode{padding:5px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#c8c8d8;font-size:11px;font-family:inherit;cursor:pointer;min-height:28px}'
    + '.mn-mode.on{border:2px solid #fff;color:#fff;font-weight:800;background:rgba(255,255,255,.12)}'
    + HIDE_SEC.map(function (s) { return '.mn-wrap.mode-boss > ' + s; }).join(',') + ',.mn-wrap.mode-boss #mon-funnel,.mn-wrap.mode-boss #mon-learnguard{display:none!important}'
    + HIDE_LAMP.map(function (k) { return '.mn-wrap.mode-boss .fd-lamp[data-go="' + k + '"]'; }).join(',') + ',.mn-wrap.mode-boss .fd-lamp[data-go^="intl-"]{display:none}'
    + 'body.mode-boss .mn-tab[href="#sec-asc"],body.mode-boss .mn-tab[href="#sec-ads"],body.mode-boss .mn-tab[href="#sec-intl"]{display:none}'
    + '.ly-note{margin:0 0 14px;font-size:12.5px;line-height:1.7;color:#d6d6e2}.ly-note b{color:#fff}'
    + '.ly-note button{margin-left:6px;padding:2px 10px;min-height:30px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;font-size:12px;font-family:inherit;cursor:pointer}'
    + '@media(max-width:640px){.mn-mode{min-height:40px}.ly-note button{min-height:40px}}';
  function css() { if (document.getElementById('ly-css')) return; var s = document.createElement('style'); s.id = 'ly-css'; s.textContent = CSS; document.head.appendChild(s); }
  function mode() { return (M.state.cfg || {}).viewMode === 'op' ? 'op' : 'boss'; }

  function buttons() {
    var bar = document.querySelector('.mn-bar'); if (!bar || document.getElementById('mnModeBoss')) return;
    var meta = bar.querySelector('.mn-meta');
    var sep = document.createElement('span'); sep.className = 'mn-sep';
    var b1 = document.createElement('button'); b1.type = 'button'; b1.id = 'mnModeBoss'; b1.className = 'mn-mode'; b1.setAttribute('data-m', 'boss'); b1.textContent = '老闆版';
    var b2 = document.createElement('button'); b2.type = 'button'; b2.id = 'mnModeOp'; b2.className = 'mn-mode'; b2.setAttribute('data-m', 'op'); b2.textContent = '操盤手版';
    [sep, b1, b2].forEach(function (x) { bar.insertBefore(x, meta || null); });
  }
  var collapsed = false;
  function apply() {
    css(); buttons();
    var wrap = document.querySelector('.mn-wrap'); if (!wrap) return;
    var boss = mode() === 'boss';
    wrap.classList.toggle('mode-boss', boss); document.body.classList.toggle('mode-boss', boss);
    var b1 = document.getElementById('mnModeBoss'), b2 = document.getElementById('mnModeOp');
    if (b1) { b1.classList.toggle('on', boss); b1.setAttribute('aria-pressed', boss ? 'true' : 'false'); }
    if (b2) { b2.classList.toggle('on', !boss); b2.setAttribute('aria-pressed', boss ? 'false' : 'true'); }
    //  說明這一版看得到什麼(放在開頭那張卡下面)
    var note = document.getElementById('mon-mode-note'), top = document.getElementById('mon-top');
    if (!note) { note = document.createElement('div'); note.id = 'mon-mode-note'; note.className = 'ly-note'; }
    var want = top && top.parentNode === wrap ? top.nextSibling : wrap.firstChild;
    if (note.parentNode !== wrap || note.previousSibling !== top) wrap.insertBefore(note, want);
    var txt = boss
      ? '<b>現在是老闆版</b>:只留結論、今天做什麼和幾個關卡,每一關點一下才展開。廣告明細、預算與學習期、帳號互搶這些操盤用的先收起來。<button type="button" data-m="op">看全部明細</button>'
      : '<b>現在是操盤手版</b>:所有明細都在。<button type="button" data-m="boss">回老闆版</button>';
    if (note.getAttribute('data-m') !== mode()) { note.setAttribute('data-m', mode()); note.innerHTML = txt; }
    //  第一次進老闆版:把各區收起來一次(之後尊重使用者自己開合的紀錄)
    if (boss && !(M.state.cfg || {}).bossInit && !collapsed && M.state.data) {
      collapsed = true;
      setTimeout(function () {
        var all = document.querySelector('.fd-act[data-all="0"]'); if (all) all.click();
        M.setCfg({ bossInit: 1 });
      }, 900);
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-m]') : null; if (!b) return;
    if (!b.classList.contains('mn-mode') && !(b.parentNode && b.parentNode.id === 'mon-mode-note')) return;
    var m = b.getAttribute('data-m') === 'op' ? 'op' : 'boss';
    if (m !== mode()) M.setCfg({ viewMode: m });
    apply();
    try { window.dispatchEvent(new Event('resize')); } catch (_) {}
  });
  M.on('data', function () { setTimeout(apply, 0); });
  M.on('me', apply);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
  window.MON_LAYOUT = { version: 'monitor-layout v1.0', mode: mode, apply: apply };
})();

/* ═══════════════════════════════════════════════════════════════
   Brand OS · monitor-bindhint.js · v1.0(2026-12-28)有新廣告帳號等綁定時,在監控頁最上面提醒老闆
   ・老闆要的:新廠商把廣告帳號授權給芮比之後,她一打開監控就知道「有新帳號進來了」,不用自己去後台翻
   ・只有主帳號(owner)會看到;只讀後端 accounts(系統帳號看得到哪些廣告帳號),不動任何廣告、不綁定
   ・省次數:同一個分頁 30 分鐘內只問一次;按「知道了」這個分頁就不再出現
   ・真的綁定還是到後台「廣告監控綁定」按——綁好之後監控頁、LINE 日報、半夜先讀都會自動有這個品牌
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var VERSION = 'monitor-bindhint v1.0';
  var API = 'https://ads-monitor.calm-sunset-6b66.workers.dev';
  var KEY = 'mon_bindhint_v1', asked = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token() { try { return sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; } catch (e) { return ''; } }
  function ss(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null'); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }

  //  還沒綁、而且帳號是正常狀態的才算(停用中的不吵)
  function pick(list) { return (list || []).filter(function (a) { return a && !a.inBrandOs && (a.status == null || a.status === 1); }); }

  function show(free) {
    var old = document.getElementById('mon-bindhint'); if (old) old.remove();
    if (!free || !free.length) return;
    var wrap = document.querySelector('.mn-wrap'); if (!wrap) return;
    if (!document.getElementById('mon-bindhint-css')) {
      var st = document.createElement('style'); st.id = 'mon-bindhint-css';
      st.textContent = '#mon-bindhint{margin:0 0 14px;padding:12px 14px;border:1px solid rgba(250,204,21,.55);border-radius:12px;background:rgba(250,204,21,.08);color:#f4f4f5;font-size:14px;line-height:1.6;overflow-wrap:anywhere}'
        + '#mon-bindhint b{font-weight:700}#mon-bindhint .bh-sub{font-size:12.5px;opacity:.8;margin-top:4px}'
        + '#mon-bindhint .bh-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}'
        + '#mon-bindhint a,#mon-bindhint button{font:inherit;font-size:13px;min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:transparent;color:inherit;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center}'
        + '#mon-bindhint a{background:rgba(250,204,21,.9);color:#111;border-color:transparent;font-weight:700}';
      document.head.appendChild(st);
    }
    var names = free.slice(0, 3).map(function (a) { return '「' + esc(a.name || a.id) + '」'; }).join('、') + (free.length > 3 ? ' 等' : '');
    var el = document.createElement('div'); el.id = 'mon-bindhint';
    el.innerHTML = '<b>⚠ 有 ' + free.length + ' 個新廣告帳號等你綁定:</b>' + names
      + '<div class="bh-sub">到後台「廣告監控綁定」選目標、按綁定;綁好之後監控頁、LINE 日報都會自動有這個品牌。(只有你看得到這一條)</div>'
      + '<div class="bh-row"><a href="/admin">去後台綁定</a><button type="button" id="mon-bindhint-x">知道了</button></div>';
    wrap.insertBefore(el, wrap.firstChild);
    document.getElementById('mon-bindhint-x').onclick = function () { ss(KEY + '_hide', 1); el.remove(); };
  }

  function check() {
    if (asked) return; var me = M.state && M.state.me;
    if (!me || me.role !== 'owner') return;
    asked = true;
    if (ss(KEY + '_hide')) return;
    var c = ss(KEY);
    if (c && c.at && Date.now() - c.at < 30 * 60000) { show(c.free); return; }
    var tk = token(); if (!tk) return;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'accounts', token: tk }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || j.ok === false) return;
        var list = (j.data && j.data.accounts) || j.accounts || [];
        var free = pick(list).map(function (a) { return { id: a.id, name: a.name }; });
        ss(KEY, { at: Date.now(), free: free }); show(free);
      }).catch(function () {});
  }
  M.on('data', check);
  if (document.readyState !== 'loading') setTimeout(check, 1500); else document.addEventListener('DOMContentLoaded', function () { setTimeout(check, 1500); });
  window.MON_BINDHINT = { version: VERSION, _t: { pick: pick, show: show } };
})();

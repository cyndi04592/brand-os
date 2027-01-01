/* admin-socialbind.js v1.0(2027-01-02)後台「發文綁定」分頁
   ・哪個品牌用哪個臉書粉專(IG 跟著粉專走)排程發文,在這裡按,不用改程式。做法同「廣告監控綁定」
   ・資料:social-proxy bind_list / bind_set / bind_off。只有主帳號看得到,後端也會擋 */
(function () {
  'use strict';
  const API = 'https://social-proxy.calm-sunset-6b66.workers.dev';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function isOwner() { try { return typeof ADMIN_USER_ROLE !== 'undefined' && ADMIN_USER_ROLE === 'owner'; } catch (e) { return false; } }
  function token() {
    try { if (window._bsAuthToken) return window._bsAuthToken(); } catch (e) {}
    try { return sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; } catch (e) { return ''; }
  }
  function brands() { try { return (typeof DB !== 'undefined' && DB.brands) ? DB.brands.filter(b => b && b.id) : []; } catch (e) { return []; } }
  async function call(action, extra) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action: action, token: token(), password: (typeof PASSWORD !== 'undefined' ? PASSWORD : '') }, extra || {})) });
    const j = await r.json().catch(() => ({ ok: false, error: '回應格式不對' }));
    if (!j.ok) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  }

  let S = { binds: [], pages: [] };
  function say(t, bad) { const m = $('sbMsg'); if (m) { m.textContent = t; m.style.color = bad ? '#e5487d' : 'var(--t2)'; } }

  function mount() {
    const tabs = document.querySelector('.tabs'), anySec = document.querySelector('.section');
    if (!tabs || !anySec || $('tab-socialbind')) return;
    const t = document.createElement('div');
    t.className = 'tab'; t.id = 'tab-socialbind'; t.textContent = '發文綁定';
    t.style.display = isOwner() ? '' : 'none';
    t.onclick = show;
    tabs.appendChild(t);
    const sec = document.createElement('div');
    sec.className = 'section'; sec.id = 'sec-socialbind';
    sec.innerHTML = '<div id="sbRoot"></div>';
    anySec.parentNode.appendChild(sec);
    tabs.addEventListener('click', function (e) {
      const tb = e.target.closest('.tab');
      if (tb && tb !== t) { t.classList.remove('active'); sec.classList.remove('active'); }
    });
  }
  function show() {
    if (!isOwner()) return;
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x.id === 'tab-socialbind'));
    document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 'sec-socialbind'));
    load();
  }

  async function load() {
    const root = $('sbRoot'); if (!root) return;
    root.innerHTML = '<div class="section-header" style="flex-wrap:wrap;gap:10px;"><h2>發文綁定</h2>'
      + '<button class="btn-refresh" onclick="AdminSocialBind.load()">重新整理</button></div>'
      + '<div style="font-size:12px;color:var(--t3);margin-bottom:14px;line-height:1.8;">新客戶:請廠商把粉專分享給芮比,再分給系統帳號 RB Brand OS Publisher(要能發貼文)。'
      + '分好後下面就看得到,選品牌、按綁定。IG 跟著粉專走。沒綁的品牌不能排程發文。</div>'
      + '<div id="sbMsg" style="font-size:12px;margin-bottom:10px;color:var(--t2)">讀取中...</div><div id="sbList"></div>';
    try {
      const j = await call('bind_list'); S.binds = j.binds; S.pages = j.pages; say(''); render();
    } catch (e) { say('讀取失敗:' + e.message, true); }
  }

  function render() {
    const name = id => (brands().find(b => String(b.id) === id) || {}).name || id;
    const boundPages = new Set(S.binds.map(b => b.page_id)), boundBrands = new Set(S.binds.map(b => b.brand_id));
    const opts = brands().filter(b => !boundBrands.has(String(b.id)))
      .map(b => '<option value="' + esc(b.id) + '">' + esc(b.name || b.id) + '(' + esc(b.id) + ')</option>').join('');
    const free = S.pages.filter(p => !boundPages.has(p.id));
    $('sbList').innerHTML = '<h3 style="font-size:14px;margin:6px 0 8px">已綁定</h3>'
      + (!S.binds.length ? '<div class="empty-state"><p>還沒有綁定任何品牌</p></div>'
        : '<div class="table-wrap"><table><thead><tr><th>品牌</th><th>臉書粉專</th><th>IG</th><th></th></tr></thead><tbody>'
        + S.binds.map((b, i) => '<tr><td>' + esc(name(b.brand_id)) + '</td><td>' + esc(b.page_name) + '</td><td>' + esc(b.ig_name ? '@' + b.ig_name : '沒有連 IG') + '</td>'
          + '<td><button class="btn-refresh" onclick="AdminSocialBind.off(' + i + ')">解除</button></td></tr>').join('') + '</tbody></table></div>')
      + '<h3 style="font-size:14px;margin:22px 0 8px">還沒綁的粉專</h3>'
      + (!free.length ? '<div class="empty-state"><p>看得到的粉專都綁好了</p></div>'
        : '<div class="table-wrap"><table><thead><tr><th>臉書粉專</th><th>IG</th><th>綁到品牌</th><th></th></tr></thead><tbody>'
        + free.map((p, i) => '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.ig ? '@' + p.ig : '沒有連 IG') + '</td>'
          + '<td><select class="field-input" id="sbB' + i + '" style="padding:6px 8px;min-width:170px"><option value="">請選品牌</option>' + opts + '</select></td>'
          + '<td><button class="btn-refresh" onclick="AdminSocialBind.bind(' + i + ',\'' + esc(p.id) + '\')">綁定</button></td></tr>').join('') + '</tbody></table></div>');
  }

  async function bind(i, pageId) {
    const brand = ($('sbB' + i) || {}).value;
    if (!brand) return say('請先選品牌', true);
    try { await call('bind_set', { brand: brand, pageId: pageId }); await load(); }
    catch (e) { say('綁定失敗:' + e.message, true); }
  }
  async function off(i) {
    const b = S.binds[i]; if (!b) return;
    if (!confirm('解除「' + b.page_name + '」?還沒發出去的排程會發不出去。')) return;
    try { await call('bind_off', { brand: b.brand_id }); await load(); }
    catch (e) { say('解除失敗:' + e.message, true); }
  }

  function tick() {
    mount();
    const t = $('tab-socialbind'), want = isOwner() ? '' : 'none';
    if (t && t.style.display !== want) t.style.display = want;
  }
  let _n = 0; const _iv = setInterval(function () { tick(); if (++_n > 300 || ($('tab-socialbind') && isOwner())) clearInterval(_iv); }, 1000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();

  window.AdminSocialBind = { load: load, bind: bind, off: off, version: '1.0' };
})();

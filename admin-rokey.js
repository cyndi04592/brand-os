/* admin-rokey.js — 後台「產生 地端唯讀鑰匙」(2026-12-19 RA:客人用 Brand OS 出的廣告圖,讓地端免費學)
   ・只有管理員(owner)看得到;真正的權限在 kol-proxy Worker(rokey_* 只認 owner 的登入碼)。
   ・鑰匙只顯示一次,旁邊「複製」;再產生 = 舊的作廢;有效 180 天;可「作廢」。
   ・這把鑰匙只能讀「出圖紀錄」「素材庫清單」,其他動作一律被擋。
   ・按鈕放在「廣告監控綁定」分頁標題列(RADAR 鑰匙按鈕旁);沒有就放「員工白名單」標題列。 */
(function () {
  'use strict';
  if (window.AdminRoKey) return;
  const W = 'https://kol-proxy.calm-sunset-6b66.workers.dev';
  const PW = 'raby2026';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function isOwner() { try { return typeof ADMIN_USER_ROLE !== 'undefined' && ADMIN_USER_ROLE === 'owner'; } catch (e) { return false; } }
  function token() {
    try { if (window._bsAuthToken) return window._bsAuthToken(); } catch (e) {}
    try { return sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; } catch (e) { return ''; }
  }
  async function call(action) {
    try {
      const em = (typeof ADMIN_USER_EMAIL !== 'undefined' && ADMIN_USER_EMAIL) ? ADMIN_USER_EMAIL : '';
      const r = await fetch(W, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: action, password: PW, email: em, token: token() }) });
      return await r.json();
    } catch (e) { return { ok: false, error: '連線失敗' }; }
  }
  const day = (ms) => { if (!ms) return '—'; const d = new Date(ms); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(); };
  function say(html, color) { const m = $('roMsg'); if (m) { m.style.color = color || 'var(--t2,#ddd)'; m.innerHTML = html; } }
  function statusLine(k) {
    if (!k || !k.at) return '目前還沒有鑰匙。';
    return '目前有一把:' + day(k.at) + ' 產生,到 ' + day(k.exp) + ' 有效' + (k.tail ? ',結尾 …' + esc(k.tail) : '') + '。';
  }
  function mountBtn() {
    if ($('roKeyBtn')) return true;
    const sec = $('sec-adbind') || $('sec-staff'); if (!sec) return false;
    const hd = sec.querySelector('.section-header'); if (!hd) return false;
    const b = document.createElement('button');
    b.id = 'roKeyBtn'; b.className = 'btn-refresh'; b.type = 'button';
    b.textContent = '🔑 產生 地端唯讀鑰匙';
    b.title = '給主機每天自動學客人出的廣告圖用:只能讀、不能改';
    b.style.cssText = 'margin-right:8px;border-color:#6DFAC2;color:#6DFAC2;' + (isOwner() ? '' : 'display:none;');
    b.onclick = open;
    hd.insertBefore(b, hd.querySelector('.btn-refresh'));
    return true;
  }
  async function open() {
    if (!isOwner()) return;
    const old = $('roMask'); if (old) old.remove();
    const mask = document.createElement('div');
    mask.id = 'roMask';
    mask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    mask.innerHTML =
      '<div style="background:var(--bg2,#16161d);border:1px solid var(--line,#2e2e3a);border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:20px;">'
      + '<div style="font-size:16px;font-weight:700;color:#6DFAC2;margin-bottom:6px;">地端唯讀鑰匙</div>'
      + '<div style="font-size:12px;color:var(--t3);line-height:1.8;margin-bottom:12px;">給主機每天自動讀「客人出的廣告圖」和素材庫,讓地端老師學習用。<br>'
      + '・只能讀出圖紀錄和素材庫,其他動作一律被擋<br>・有效 180 天;再產生一次,舊的馬上作廢</div>'
      + '<div id="roStatus" style="font-size:13px;margin-bottom:12px;color:var(--t2,#ddd)">讀取中…</div>'
      + '<div id="roKeyBox" style="display:none;margin-bottom:12px;">'
      + '<div style="font-size:12px;color:#FAD46D;margin-bottom:6px;">⚠ 這串只顯示這一次,關掉就看不到了。按「複製」,再到主機雙擊「存地端唯讀鑰匙.bat」。</div>'
      + '<div style="display:flex;gap:8px;align-items:center;"><input id="roKey" class="field-input" readonly style="flex:1;font-family:monospace;font-size:12px;" data-no-dirty>'
      + '<button id="roCopy" type="button" style="padding:9px 14px;border-radius:8px;border:none;background:#6DFAC2;color:#0b0b12;font-weight:700;cursor:pointer;">複製</button></div></div>'
      + '<div id="roMsg" style="font-size:13px;line-height:1.7;min-height:20px;margin-bottom:12px;"></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">'
      + '<button id="roRevoke" type="button" style="padding:10px 14px;border-radius:8px;border:1px solid #FA6D6D;background:none;color:#FA6D6D;cursor:pointer;font-size:13px;">作廢</button>'
      + '<button id="roClose" type="button" style="padding:10px 16px;border-radius:8px;border:1px solid var(--line);background:none;color:var(--t3);cursor:pointer;font-size:13px;">關閉</button>'
      + '<button id="roNew" type="button" style="padding:10px 20px;border-radius:8px;border:none;background:linear-gradient(135deg,#7C6DFA,#6DFAC2);color:#0b0b12;font-weight:700;cursor:pointer;font-size:13px;">產生鑰匙</button>'
      + '</div></div>';
    document.body.appendChild(mask);
    const close = () => { const k = $('roKey'); if (k) k.value = ''; mask.remove(); };
    mask.onclick = (e) => { if (e.target === mask) close(); };
    $('roClose').onclick = close;
    $('roCopy').onclick = async () => {
      const v = $('roKey').value; if (!v) return;
      try { await navigator.clipboard.writeText(v); say('✅ 已複製。到主機雙擊「存地端唯讀鑰匙.bat」。', '#6DFAC2'); }
      catch (e) { $('roKey').select(); say('瀏覽器不讓自動複製,已幫您選好,請按 Ctrl+C。', '#FAD46D'); }
    };
    $('roNew').onclick = async () => {
      const has = $('roStatus').dataset.has === '1';
      if (has && !confirm('已經有一把鑰匙了。產生新的,舊的會馬上作廢,主機要重存一次。確定?')) return;
      say('產生中…');
      const j = await call('rokey_create');
      if (!j || !j.ok || !j.key) { say('產生失敗:' + esc((j && j.error) || '沒有回應'), '#FA6D6D'); return; }
      $('roKeyBox').style.display = ''; $('roKey').value = j.key; $('roNew').textContent = '再產生一把(舊的作廢)';
      $('roStatus').innerHTML = '剛產生好,有效到 ' + day(j.exp) + '。'; $('roStatus').dataset.has = '1';
      say('產生好了。');
    };
    $('roRevoke').onclick = async () => {
      if (!confirm('作廢後主機就讀不到客人的出圖紀錄,要重新產生、重存才會恢復。確定作廢?')) return;
      const j = await call('rokey_revoke');
      if (!j || !j.ok) { say('作廢失敗:' + esc((j && j.error) || '沒有回應'), '#FA6D6D'); return; }
      $('roKeyBox').style.display = 'none'; $('roKey').value = '';
      $('roStatus').innerHTML = '目前沒有鑰匙(已作廢)。'; $('roStatus').dataset.has = '0';
      say('已作廢。', '#FAD46D');
    };
    const s = await call('rokey_status');
    const box = $('roStatus'); if (!box) return;
    if (!s || !s.ok) { box.innerHTML = '讀不到鑰匙狀態(' + esc((s && s.error) || '沒有回應') + ')'; return; }
    const k = s.key || s.meta || s;
    box.innerHTML = statusLine(k); box.dataset.has = k && k.at ? '1' : '0';
    if (k && k.at) $('roNew').textContent = '再產生一把(舊的作廢)';
  }
  let tries = 0;
  (function boot() {
    const ok = mountBtn();
    const b = $('roKeyBtn'); if (b) b.style.display = isOwner() ? '' : 'none';
    if ((!ok || !isOwner()) && tries++ < 60) setTimeout(boot, 1000);
  })();
  window.AdminRoKey = { open: open, version: '1.0' };
})();

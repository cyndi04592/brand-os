/* 🌏 admin-domains.js v1.0(2027-01-02)後台「網域」分頁(只限管理者)
   ・主網域不變;各國代理商各用自己的網域,都是同一套系統
   ・要加一個國家:在下面 LIST 多加一行就好
   ・「現在打不打得開」是打開這頁時當場去試,不是手動填的 */
(function () {
  'use strict';
  const LIST = [
    { area: '台灣(主網域)', host: 'ai.rabyai.com', who: '芮比' },
    { area: '香港', host: 'ai.owoh.com.hk', who: '香港代理商' }
  ];
  const $ = (id) => document.getElementById(id);
  function isOwner() { try { return typeof ADMIN_USER_ROLE !== 'undefined' && ADMIN_USER_ROLE === 'owner'; } catch (e) { return false; } }

  function mount() {
    const tabs = document.querySelector('.tabs');
    const anySec = document.querySelector('.section');
    if (!tabs || !anySec || $('tab-domains')) return !!$('tab-domains');
    const t = document.createElement('div');
    t.className = 'tab'; t.id = 'tab-domains'; t.textContent = '🌏 網域';
    t.style.display = isOwner() ? '' : 'none';
    t.onclick = show;
    tabs.appendChild(t);
    const sec = document.createElement('div');
    sec.className = 'section'; sec.id = 'sec-domains';
    anySec.parentNode.appendChild(sec);
    tabs.addEventListener('click', function (e) {
      const tb = e.target.closest('.tab');
      if (tb && tb !== t) { t.classList.remove('active'); sec.classList.remove('active'); }
    });
    return true;
  }

  //  抓對方網址上的 LOGO:抓得到 = 打得開
  function probe(host, cell) {
    const img = new Image();
    let done = false;
    function set(ok) {
      if (done) return; done = true;
      cell.textContent = ok ? '🟢 打得開' : '🔴 打不開(還沒接好)';
    }
    img.onload = function () { set(true); };
    img.onerror = function () { set(false); };
    setTimeout(function () { set(false); }, 8000);
    img.src = 'https://' + host + '/logo.webp?t=' + Date.now();
  }

  function render() {
    const sec = $('sec-domains');
    sec.innerHTML =
      '<div class="section-header"><h2>🌏 網域</h2><button class="btn-refresh" id="dmReload" type="button">重新檢查</button></div>' +
      '<div style="font-size:12px;color:var(--t3);margin-bottom:14px;line-height:1.8;">每個國家的代理商用自己的網址,背後是同一套系統。主網域不變。</div>' +
      '<div class="table-wrap"><table><thead><tr><th>地區</th><th>網址</th><th>誰在用</th><th>狀態</th></tr></thead><tbody>' +
      LIST.map(function (x, i) {
        return '<tr><td>' + x.area + '</td><td><a href="https://' + x.host + '" target="_blank" rel="noopener">' + x.host + '</a></td><td>' + x.who + '</td><td id="dmState' + i + '">檢查中…</td></tr>';
      }).join('') + '</tbody></table></div>';
    $('dmReload').onclick = render;
    LIST.forEach(function (x, i) { probe(x.host, $('dmState' + i)); });
  }

  function show() {
    if (!isOwner()) return;
    document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('active', x.id === 'tab-domains'); });
    document.querySelectorAll('.section').forEach(function (s) { s.classList.toggle('active', s.id === 'sec-domains'); });
    render();
  }

  //  登入身分確定前每秒看一次(最多 2 分鐘)
  function tick() { mount(); const t = $('tab-domains'); if (t) t.style.display = isOwner() ? '' : 'none'; }
  let n = 0; const iv = setInterval(function () { tick(); if (++n > 120 || (isOwner() && $('tab-domains'))) clearInterval(iv); }, 1000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();

  window.AdminDomains = { show: show, version: '1.0' };
})();

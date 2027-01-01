/* ═══════════════════════════════════════════════════════════════
   admin-adbind.js v1.8(2027-01-02)公司自有品牌不提醒廣告帳號;待按清單直接有接上按鈕;v1.7 不靠顏色分,改用字、驚嘆號、閃爍框;v1.6 提醒分「API 沒接」和「只差按接上」;v1.5 頁面最上面提醒哪些客戶還沒接好;v1.4 廣告監控和排程發文併成一頁「客戶綁定」,綁一次兩個都開;v1.3(2026-11-13)v1.3 綁定可以不選品牌(只做廣告監控),名稱自動用廣告帳號名稱;v1.2 廣告帳號清單每次都抓最新(剛分給系統帳號的馬上看得到);v1.1 登入通行證過期自動換新的再試;v1.0後台「廣告監控綁定」分頁
   ・哪個品牌對到哪個 Meta 廣告帳號、主要看什麼目標(購物 / 訊息 / 名單),在這裡設,不用再改程式
   ・資料來源:ads-monitor v2.0 bind_list / bind_set / bind_off + accounts(系統帳號看得到的廣告帳號)
   ・只有 RA 本人(owner)看得到這個分頁;Worker 也會擋
   ・流程:員工從芮比 BM 申請存取 → 廠商同意 → 芮比 BM 把廣告帳號分給系統帳號 RB Brand OS Publisher
          → 這頁「還沒綁的廣告帳號」就會出現 → 選品牌、選目標、按綁定
   ・一個檔案一個職責:admin.html 已 4,000+ 行,這支自己掛分頁,由 admin-consent.js 順便載入
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const API = 'https://ads-monitor.calm-sunset-6b66.workers.dev';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function isOwner() { try { return typeof ADMIN_USER_ROLE !== 'undefined' && ADMIN_USER_ROLE === 'owner'; } catch (e) { return false; } }
  function token() {
    try { if (window._bsAuthToken) return window._bsAuthToken(); } catch (e) {}
    try { return sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; } catch (e) { return ''; }
  }
  function osBrands() { try { return (typeof DB !== 'undefined' && DB.brands) ? DB.brands : []; } catch (e) { return []; } }
  async function call(action, extra) {
    const send = async (tk) => {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ action: action, token: tk }, extra || {})) });
      return { r: r, j: await r.json().catch(() => ({ ok: false, error: '回應格式不對' })) };
    };
    let { r, j } = await send(token());
    //  v1.1 分頁裡的通行證過期、這台電腦存的是新的 → 換新的再問一次
    if (j && j.code === 'NEED_LOGIN') {
      let ls = ''; try { ls = localStorage.getItem('bs_auth_token') || ''; } catch (e) {}
      if (ls && ls !== token()) ({ r, j } = await send(ls));
    }
    if (!j.ok && !j.accounts) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  }

  //  v1.4 排程發文(social-proxy):粉專綁品牌。讀不到時廣告監控照常用
  const SOCIAL = 'https://social-proxy.calm-sunset-6b66.workers.dev';
  async function social(action, extra) {
    const r = await fetch(SOCIAL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ action: action, token: token(), password: (typeof PASSWORD !== 'undefined' ? PASSWORD : '') }, extra || {})) });
    const j = await r.json().catch(() => ({ ok: false, error: '回應格式不對' }));
    if (!j.ok) throw new Error(j.error || ('HTTP ' + r.status));
    return j;
  }
  let P = { binds: [], pages: [], err: '' };
  const osId = (id) => { const b = osBrands().filter(x => x && x.id && String(x.id).toLowerCase() === String(id).toLowerCase())[0]; return b ? String(b.id) : ''; };
  const postOf = (brand) => P.binds.filter(x => String(x.brand_id).toLowerCase() === String(brand).toLowerCase())[0];
  const freePages = () => { const used = new Set(P.binds.map(x => x.page_id)); return P.pages.filter(p => !used.has(p.id)); };
  function pageSel(id, none) {
    return '<select class="field-input" id="' + id + '" style="padding:6px 8px;min-width:180px"><option value="">' + esc(none) + '</option>'
      + freePages().map(p => '<option value="' + esc(p.id) + '">' + esc(p.name) + (p.ig ? '(@' + esc(p.ig) + ')' : '(沒有連 IG)') + '</option>').join('') + '</select>';
  }

  let S = { brands: [], off: [], goals: { purchase: '購物', message: '訊息', lead: '名單' }, accounts: [], canEdit: false };

  // ── 掛分頁 ──
  function mount() {
    const tabs = document.querySelector('.tabs');
    const anySec = document.querySelector('.section');
    if (!tabs || !anySec || $('tab-adbind')) return !!$('tab-adbind');
    const t = document.createElement('div');
    t.className = 'tab'; t.id = 'tab-adbind'; t.textContent = '客戶綁定';
    t.style.display = isOwner() ? '' : 'none';
    t.onclick = show;
    tabs.appendChild(t);
    const sec = document.createElement('div');
    sec.className = 'section'; sec.id = 'sec-adbind';
    sec.innerHTML = '<div id="adbindRoot"></div>';
    anySec.parentNode.appendChild(sec);
    tabs.addEventListener('click', function (e) {
      const tb = e.target.closest('.tab');
      if (tb && tb !== t) { t.classList.remove('active'); sec.classList.remove('active'); }
    });
    return true;
  }
  function show() {
    if (!isOwner()) return;
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x.id === 'tab-adbind'));
    document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 'sec-adbind'));
    load(false);
  }

  function goalSel(id, cur, dis) {
    return '<select class="field-input" id="' + id + '" style="padding:6px 8px;min-width:90px"' + (dis ? ' disabled' : '') + '>'
      + Object.keys(S.goals).map(k => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(S.goals[k]) + '</option>').join('') + '</select>';
  }
  function brandSel(id) {
    const used = new Set(S.brands.map(b => b.id));
    const opts = osBrands().filter(b => b && b.id && !used.has(String(b.id).toLowerCase()))
      .map(b => '<option value="' + esc(String(b.id).toLowerCase()) + '" data-name="' + esc(b.name || b.id) + '">' + esc(b.name || b.id) + '(' + esc(b.id) + ')</option>').join('');
    return '<select class="field-input" id="' + id + '" style="padding:6px 8px;min-width:170px"><option value="">不用選(只做廣告監控)</option>' + opts + '<option value="__new">其他:自己取名稱和代號</option></select>';
  }

  function shell(msg) {
    $('adbindRoot').innerHTML = `
      <div class="section-header" style="flex-wrap:wrap;gap:10px;"><h2>客戶綁定</h2>
        <button class="btn-refresh" onclick="AdminAdBind.load(true)">重新整理</button></div>
      <div style="font-size:12px;color:var(--t3);margin-bottom:14px;line-height:1.8;">
        綁一次,廣告監控和排程發文兩個一起開。新客戶:廠商把粉專(連著 IG)和廣告帳號分享給芮比,在芮比 BM 一起分給系統帳號 RB Brand OS Publisher
        (粉專要能發貼文;廣告帳號勾「管理行銷活動、查看成效」)。分好後在下面選品牌、粉專、目標,按綁定。IG 跟著粉專走。<br>
        主要目標:<b>購物</b> 看訂單和營收;<b>訊息</b> 看私訊對話數(賣課程、預約類);<b>名單</b> 看留資料的人數。
      </div>
      <div id="abTodo"></div>
      <div id="abMsg" style="font-size:12px;margin-bottom:10px;color:var(--t2)">${esc(msg || '')}</div>
      <h3 style="font-size:14px;margin:6px 0 8px">已綁定</h3>
      <div class="table-wrap" id="abBound"><div class="empty-state"><p>載入中...</p></div></div>
      <h3 style="font-size:14px;margin:22px 0 8px">還沒綁的廣告帳號(系統帳號看得到的)</h3>
      <div class="table-wrap" id="abFree"><div class="empty-state"><p>載入中...</p></div></div>
      <div id="abPageWrap"></div>
      <div id="abOffWrap"></div>`;
  }

  async function load(fresh) {
    if (!$('adbindRoot')) return;
    shell(fresh ? '重新讀取中,廣告帳號清單要問 Meta,大約 5 秒...' : '');
    try {
      const [b, a, p] = await Promise.all([call('bind_list'), call('accounts', { fresh: true }).catch(e => ({ accounts: [], _err: e.message })),
        social('bind_list').catch(e => ({ binds: [], pages: [], _err: e.message }))]);
      P = { binds: p.binds || [], pages: p.pages || [], err: p._err || '' };
      S.brands = b.brands || []; S.off = b.off || []; S.goals = b.goals || S.goals; S.canEdit = !!b.canEdit;
      S.accounts = (a.data && a.data.accounts) || a.accounts || [];
      $('abMsg').textContent = [a._err ? '廣告帳號清單讀取失敗:' + a._err : '', P.err ? '粉專清單讀取失敗:' + P.err : ''].filter(Boolean).join(' / ');
      render();
    } catch (e) {
      $('abBound').innerHTML = '<div class="empty-state"><p>讀取失敗:' + esc(e.message) + '</p></div>';
      $('abFree').innerHTML = '';
    }
  }

  //  v1.5 哪些客戶還沒接好(粉專讀不到時不提醒,免得誤報)
  const BANG = '<span style="display:inline-block;width:16px;height:16px;line-height:16px;border-radius:50%;background:#e5484d;color:#fff;font-size:12px;font-weight:700;text-align:center;margin-left:6px">!</span>';
  //  v1.8 公司自己的品牌:廣告用芮比任一廣告帳號下,不用單獨接(芮比、LACEZ、RADESIGN)
  const OWN = ['rb', 'la', 'ra'];
  const isOwn = (id) => OWN.indexOf(String(id).toLowerCase()) >= 0;
  function missing(id) {
    if (P.err) return [];
    const ad = S.brands.some(x => String(x.id).toLowerCase() === String(id).toLowerCase());
    const post = postOf(id), miss = [];
    if (!ad && !post) return miss;
    if (!post) { if (osId(id)) miss.push('沒接粉專(臉書、IG 都不能自動發)'); }
    else if (!post.ig_name) miss.push('粉專沒連 IG(只能發臉書)');
    if (!ad && !isOwn(id)) miss.push('沒接廣告帳號(看不到廣告成效)');
    return miss;
  }
  function bang(id) { const m = missing(id); return m.length ? BANG.replace('<span ', '<span title="' + esc(m.join('、')) + '" ') : ''; }
  function tabBang() {
    const t = $('tab-adbind'); if (!t) return;
    const any = osBrands().some(b => b && b.id && missing(b.id).length);
    t.innerHTML = '客戶綁定' + (any ? BANG : '');
  }
  //  還沒點進分頁,也先看一次有沒有缺的
  let _peeked = false;
  async function peek() {
    if (_peeked || !isOwner() || !$('tab-adbind') || !osBrands().length) return;
    _peeked = true;
    try {
      const [b, p] = await Promise.all([call('bind_list'), social('bind_list')]);
      S.brands = b.brands || []; P = { binds: p.binds || [], pages: p.pages || [], err: '' };
      tabBang();
    } catch (e) {}
  }

  //  v1.6 分清楚:粉專根本沒連進來(API 沒接) vs 連進來了只差按「接上」
  const norm = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g, '');
  function guessPage(b) {
    const n = norm(b.name || b.id); if (n.length < 3) return null;
    const head = n.slice(0, 4);
    return freePages().filter(p => norm(p.name).indexOf(head) >= 0 || norm(p.ig).indexOf(head) >= 0)[0] || null;
  }
  //  v1.7 不靠顏色分:用字、驚嘆號、閃爍框
  function blinkCss() {
    if ($('abBlinkCss')) return;
    const st = document.createElement('style'); st.id = 'abBlinkCss';
    st.textContent = '@keyframes abBlink{0%,100%{border-color:#ff3b3b;box-shadow:0 0 10px #ff3b3b}50%{border-color:transparent;box-shadow:none}}'
      + '.ab-blink{border:3px solid #ff3b3b!important;animation:abBlink 1s infinite}';
    document.head.appendChild(st);
  }
  function renderTodo() {
    blinkCss();
    const box = $('abTodo'); if (!box) return;
    if (P.err) { box.innerHTML = ''; return; }
    const press = [], noApi = [], other = [];
    const line = (name, text) => '<div>' + BANG + ' <b>' + esc(name) + '</b>:' + esc(text) + '</div>';
    osBrands().filter(b => b && b.id).forEach(b => {
      const name = b.name || b.id, post = postOf(b.id);
      const ad = S.brands.some(x => String(x.id).toLowerCase() === String(b.id).toLowerCase());
      if (post) {
        const m = [];
        if (!post.ig_name) m.push('粉專沒連 IG(只能發臉書)');
        if (!ad && !isOwn(b.id)) m.push('廣告帳號沒接(看不到廣告成效)');
        if (m.length) other.push(line(name, m.join('、')));
        return;
      }
      const g = guessPage(b);
      if (g) press.push('<div style="margin:4px 0">' + BANG + ' <b>' + esc(name) + '</b>' + (isOwn(b.id) ? '(公司自己的品牌)' : '') + ':粉專「' + esc(g.name) + '」'
        + (S.canEdit ? ' <button class="btn-refresh ab-blink" onclick="AdminAdBind.quick(\'' + esc(b.id) + '\',\'' + esc(g.id) + '\')">❗ 按這裡接上</button>' : '') + '</div>');
      else noApi.push({ name: name, ad: ad });
    });
    const head = (t) => '<div style="font-weight:700;font-size:15px;margin-bottom:4px">' + t + '</div>';
    const card = (cls, body) => '<div class="' + cls + '" style="border:1px solid var(--t3);border-radius:6px;padding:10px 12px;margin-bottom:12px;font-size:13px;line-height:1.9">' + body + '</div>';
    const withAd = noApi.filter(x => x.ad), rest = noApi.filter(x => !x.ad);
    box.innerHTML = (!noApi.length ? '' : card('ab-blink', head('❗ 沒接 API(粉專沒連進來,老闆處理)— ' + noApi.length + ' 家')
        + withAd.map(x => line(x.name, '只有廣告監控,粉專沒接')).join('')
        + (rest.length ? '<div style="color:var(--t3)">' + esc(rest.map(x => x.name).join('、')) + '</div>' : '')))
      + (!press.length ? '' : card('', head('👉 待按「接上」(已經連進來,員工處理)— ' + press.length + ' 家') + press.join('')))
      + (!other.length ? '' : card('', head('接好了,但還缺一點') + other.join('')))
      + (!noApi.length && !press.length && !other.length ? card('', '✅ 全部都接好了') : '');
  }

  function render() {
    const ed = S.canEdit;
    renderTodo(); tabBang();
    const acName = {}; S.accounts.forEach(x => { acName[x.id] = x.name; });
    $('abBound').innerHTML = !S.brands.length ? '<div class="empty-state"><p>還沒有綁定任何品牌</p></div>'
      : '<table><thead><tr><th>品牌</th><th>代號</th><th>廣告帳號</th><th>主要目標</th><th>發文粉專</th><th></th></tr></thead><tbody>'
      + S.brands.map((b, i) => '<tr>'
        + '<td>' + esc(b.name) + bang(b.id) + '</td><td style="font-family:var(--font-mono);font-size:12px">' + esc(b.id) + '</td>'
        + '<td>' + esc(acName[b.account] || '') + '<div style="font-size:11px;color:var(--t3);font-family:var(--font-mono)">' + esc(b.account) + '</div></td>'
        + '<td>' + goalSel('abG' + i, b.goal, !ed) + '</td>'
        + '<td>' + postCell(b, i) + '</td>'
        + '<td style="white-space:nowrap">' + (ed ? '<button class="btn-refresh" onclick="AdminAdBind.saveGoal(' + i + ')">存目標</button> '
          + '<button class="btn-refresh" onclick="AdminAdBind.off(' + i + ')">停用</button>' : '') + '</td>'
        + '</tr>').join('') + '</tbody></table>';

    const bound = new Set(S.brands.map(b => b.account));
    const free = S.accounts.filter(x => !bound.has(x.id));
    $('abFree').innerHTML = !free.length ? '<div class="empty-state"><p>系統帳號看得到的廣告帳號都綁好了。新客戶的帳號要先在芮比 BM 分給系統帳號,才會出現在這裡。</p></div>'
      : '<table><thead><tr><th>廣告帳號</th><th>所屬企業管理平台</th><th>綁到品牌</th><th>發文粉專</th><th>主要目標</th><th></th></tr></thead><tbody>'
      + free.map((x, i) => '<tr>'
        + '<td>' + esc(x.name) + '<div style="font-size:11px;color:var(--t3);font-family:var(--font-mono)">' + esc(x.id) + (x.status && x.status !== 1 ? ' · 帳號停用中' : '') + '</div></td>'
        + '<td>' + esc(x.business || '') + '</td>'
        + '<td>' + (ed ? brandSel('abB' + i) : '') + '</td>'
        + '<td>' + (ed ? pageSel('abP' + i, '先不接發文') : '') + '</td>'
        + '<td>' + (ed ? goalSel('abF' + i, 'purchase', false) : '') + '</td>'
        + '<td>' + (ed ? '<button class="btn-refresh" onclick="AdminAdBind.bind(' + i + ',\'' + esc(x.id) + '\')">綁定</button>' : '') + '</td>'
        + '</tr>').join('') + '</tbody></table>';

    renderPages();

    $('abOffWrap').innerHTML = !S.off.length ? '' : '<h3 style="font-size:14px;margin:22px 0 8px">已停用</h3><div class="table-wrap"><table><tbody>'
      + S.off.map((b, i) => '<tr><td>' + esc(b.name) + '</td><td style="font-family:var(--font-mono);font-size:12px">' + esc(b.account) + '</td><td>'
        + (ed ? '<button class="btn-refresh" onclick="AdminAdBind.on(' + i + ')">重新啟用</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
  }

  function postCell(b, i) {
    const have = postOf(b.id);
    if (have) return esc(have.page_name) + '<div style="font-size:11px;color:var(--t3)">' + esc(have.ig_name ? '@' + have.ig_name : '沒有連 IG')
      + ' <a href="#" onclick="AdminAdBind.postOff(\'' + esc(have.brand_id) + '\');return false">解除發文</a></div>';
    if (P.err || !osId(b.id)) return '<span style="font-size:11px;color:var(--t3)">' + (P.err ? '讀不到' : '只做廣告監控') + '</span>';
    const todo = guessPage({ id: b.id, name: b.name });
    return pageSel('abQ' + i, '選粉專') + ' <button class="btn-refresh' + (todo ? ' ab-blink' : '') + '" onclick="AdminAdBind.postOn(' + i + ')">' + (todo ? '❗ 按這裡接上' : '接上') + '</button>';
  }
  //  沒有廣告帳號的客戶:只接發文
  function renderPages() {
    const pages = freePages();
    const opts = osBrands().filter(b => b && b.id && !postOf(b.id))
      .map(b => '<option value="' + esc(b.id) + '">' + esc(b.name || b.id) + '(' + esc(b.id) + ')</option>').join('');
    const only = P.binds.filter(x => !S.brands.some(b => String(b.id).toLowerCase() === String(x.brand_id).toLowerCase()));
    const name = (id) => (osBrands().filter(b => b && String(b.id) === id)[0] || {}).name || id;
    $('abPageWrap').innerHTML = (!only.length ? '' : '<h3 style="font-size:14px;margin:22px 0 8px">只接了發文(沒有廣告監控)</h3><div class="table-wrap"><table><tbody>'
        + only.map(x => '<tr><td>' + esc(name(x.brand_id)) + bang(x.brand_id) + '</td><td>' + esc(x.page_name) + '</td><td>' + esc(x.ig_name ? '@' + x.ig_name : '沒有連 IG') + '</td><td>'
          + '<button class="btn-refresh" onclick="AdminAdBind.postOff(\'' + esc(x.brand_id) + '\')">解除發文</button></td></tr>').join('') + '</tbody></table></div>')
      + (!pages.length ? '' : '<h3 style="font-size:14px;margin:22px 0 8px">還沒接的粉專(沒有廣告帳號的客戶在這裡接發文)</h3><div class="table-wrap"><table><tbody>'
        + pages.map((p, i) => '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.ig ? '@' + p.ig : '沒有連 IG') + '</td>'
          + '<td><select class="field-input" id="abR' + i + '" style="padding:6px 8px;min-width:170px"><option value="">請選品牌</option>' + opts + '</select></td>'
          + '<td><button class="btn-refresh" onclick="AdminAdBind.pageOnly(' + i + ',\'' + esc(p.id) + '\')">接上發文</button></td></tr>').join('') + '</tbody></table></div>');
  }
  async function postRun(label, fn) {
    say(label + '中...');
    try { await fn(); await load(false); say(label + '完成'); }
    catch (e) { say(label + '失敗:' + e.message, true); }
  }
  async function postOn(i) {
    const b = S.brands[i], page = ($('abQ' + i) || {}).value; if (!b) return;
    if (!page) return say('請先選粉專', true);
    await postRun('接上發文', () => social('bind_set', { brand: osId(b.id), pageId: page }));
  }
  //  清單上直接接:名字是系統猜的,按下去先問一次
  async function quick(brand, pageId) {
    const p = P.pages.filter(x => x.id === pageId)[0]; if (!p) return;
    const name = (osBrands().filter(b => b && String(b.id) === String(brand))[0] || {}).name || brand;
    if (!confirm('把粉專「' + p.name + '」' + (p.ig ? '(IG @' + p.ig + ')' : '(沒有連 IG)') + '接給「' + name + '」?')) return;
    await postRun('接上發文', () => social('bind_set', { brand: brand, pageId: pageId }));
  }
  async function pageOnly(i, page) {
    const brand = ($('abR' + i) || {}).value;
    if (!brand) return say('請先選品牌', true);
    await postRun('接上發文', () => social('bind_set', { brand: brand, pageId: page }));
  }
  async function postOff(brand) {
    if (!confirm('解除這個品牌的發文粉專?還沒發出去的排程會發不出去。廣告監控不受影響。')) return;
    await postRun('解除發文', () => social('bind_off', { brand: brand }));
  }

  function say(t, bad) { const m = $('abMsg'); if (m) { m.textContent = t; m.style.color = bad ? '#e5487d' : 'var(--t2)'; } }
  async function run(label, fn) {
    say(label + '中...');
    try { await fn(); say(label + '完成,廣告監控頁重新整理就看得到(最多約 30 秒生效)'); await load(false); say(label + '完成,廣告監控頁重新整理就看得到(最多約 30 秒生效)'); }
    catch (e) { say(label + '失敗:' + e.message, true); }
  }

  async function bind(i, account) {
    const sel = $('abB' + i); if (!sel) return;
    let brand = sel.value, name = brand ? (sel.options[sel.selectedIndex].getAttribute('data-name') || brand) : '';
    //  v1.3 不選品牌 = 只做廣告監控:名稱用廣告帳號名稱(去掉 Shopline- / 廣告帳號 這類字),代號自動取 ad + 帳號末 6 碼
    if (!brand) {
      const acc = S.accounts.filter(x => x.id === account)[0] || {};
      name = String(acc.name || account).replace(/^Shopline[-\s]*/i, '').replace(/[-\s]*廣告帳號\s*$/, '').trim() || account;
      brand = 'ad' + String(account).slice(-6);
    }
    if (brand === '__new') {
      name = (prompt('品牌名稱(監控頁上顯示的名字)') || '').trim(); if (!name) return;
      brand = (prompt('品牌代號(英文小寫或數字,例:ww;客戶帳號白名單要填同一個代號)') || '').trim().toLowerCase(); if (!brand) return;
    }
    const goal = ($('abF' + i) || {}).value || 'purchase';
    const page = ($('abP' + i) || {}).value || '';
    if (page && !osId(brand)) return say('要接發文,「綁到品牌」請選 Brand OS 裡的品牌', true);
    let postErr = '';
    await run('綁定', async () => {
      await call('bind_set', { brand: brand, name: name, account: account, goal: goal });
      if (page) { try { await social('bind_set', { brand: osId(brand), pageId: page }); } catch (e) { postErr = e.message; } }
    });
    if (postErr) say('廣告監控綁好了,但發文沒接上:' + postErr, true);
  }
  async function saveGoal(i) {
    const b = S.brands[i]; if (!b) return;
    await run('儲存目標', () => call('bind_set', { brand: b.id, name: b.name, account: b.account, goal: $('abG' + i).value }));
  }
  async function off(i) {
    const b = S.brands[i]; if (!b) return;
    if (!confirm('停用「' + b.name + '」的廣告監控?之後在「已停用」可以重新啟用,資料不會刪掉。')) return;
    await run('停用', () => call('bind_off', { brand: b.id }));
  }
  async function on(i) {
    const b = S.off[i]; if (!b) return;
    await run('重新啟用', () => call('bind_set', { brand: b.id, name: b.name, account: b.account, goal: b.goal }));
  }

  //  登入完成前 .tabs 可能還沒好、角色也還沒確定 → 盯著補掛、補顯示
  let _t = 0;
  function tick() {
    mount();
    peek();
    const t = $('tab-adbind'); const want = isOwner() ? '' : 'none';
    if (t && t.style.display !== want) t.style.display = want;
  }
  new MutationObserver(function () { clearTimeout(_t); _t = setTimeout(tick, 200); }).observe(document.documentElement, { childList: true, subtree: true });
  let _n = 0; const _iv = setInterval(function () { tick(); if (++_n > 120 || _peeked) clearInterval(_iv); }, 1000);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();

  window.AdminAdBind = { quick: quick, postOn: postOn, pageOnly: pageOnly, postOff: postOff, load: load, show: show, bind: bind, saveGoal: saveGoal, off: off, on: on, version: '1.8' };
})();

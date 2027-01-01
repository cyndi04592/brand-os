// ══════════════════════════════════════════
//  brands.js — 左側品牌樹、商品列表、Nav品牌按鈕
//  v8.8: 📱 品牌只有一個系列 → 點品牌就直接選好系列、商品馬上出現;商品卡小字跟系列同名就不重複寫
//  v8.7: 📱 手機改成由上往下三步(品牌 → 系列 → 商品大卡片),桌機不變
//  v8.6: ★ 商品改成「子系列下方展開」(3 層樹狀:品牌 › 系列 › 商品)
//  v8.5: 點品牌自動收合其他品牌(這版保留)
//  v8.4: 移除 emoji icon 渲染(試算表 icon 欄位保留不動)
// ══════════════════════════════════════════

// 🔒 2027-01-01:品牌、系列、商品名稱是客人自己填的,畫到畫面前先跳脫(以前直接塞進 HTML,名稱裡藏程式就會在老闆的畫面上執行)
function _bEsc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

function renderNavBrands() {
  const el = document.getElementById('navBrands');
  if (!el) return;
  el.innerHTML = window.BRANDS.map(b =>
    `<button class="nb ${b.navColor||'gold'} ${window.S.brandId===b.id?'on':''}"
      onclick="clickBrand('${b.id}')">${_bEsc(b.name)}</button>`
  ).join('');
}

// ══════════════════════════════════════════
//  📱 v8.7(2026-11-15 RA:手機選商品不直覺,重新設計)
//   以前手機上是「橫向滑軌」:品牌、系列、商品擠在同一條往右長,商品長在螢幕外面,
//   客人不知道要往右滑,系列名稱也被切掉。
//   現在手機改成「由上往下三步」:
//     ① 品牌(一排小膠囊,可左右滑)→ ② 系列(膠囊自動換行)→ ③ 商品(整排大卡片,一列一個,好點)
//   最上面一行顯示「目前選到哪裡」。點擊照用原本的 clickBrand / clickSub / clickProd,其他程式不用改。
//   桌機(> 768px)完全照舊。
// ══════════════════════════════════════════
function _btIsMobile() {
  try { return !!(window.matchMedia && window.matchMedia('(max-width: 768px)').matches); } catch (e) { return false; }
}
function _btCss() {
  if (document.getElementById('bt-m-css')) return;
  var s = document.createElement('style');
  s.id = 'bt-m-css';
  s.textContent = '@media (max-width:768px){'
    + '#brandTree{display:block!important;overflow:visible!important;white-space:normal!important;width:100%!important}'
    + '.btm{display:flex;flex-direction:column;gap:10px;width:100%}'
    + '.btm-path{font-size:13px;color:var(--t2,#b9b9c8);line-height:1.5;padding:2px 2px 4px}'
    + '.btm-path b{color:var(--t1,#fff)}'
    + '.btm-lbl{font-size:12px;font-weight:700;letter-spacing:1px;color:var(--t3,#8a8aa0);margin-top:4px}'
    + '.btm-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;-webkit-overflow-scrolling:touch;scrollbar-width:none}'
    + '.btm-chips::-webkit-scrollbar{display:none}'
    + '.btm-chips.wrap{flex-wrap:wrap;overflow:visible}'
    + '.btm-chip{flex:0 0 auto;padding:9px 14px;border-radius:999px;border:1px solid var(--line,rgba(255,255,255,.12));background:rgba(255,255,255,.03);color:var(--t1,#f0f0f8);font:600 14px "Noto Sans TC",sans-serif;cursor:pointer;white-space:nowrap}'
    + '.btm-chip span{margin-left:6px;font-size:12px;color:var(--t3,#8a8aa0)}'
    + '.btm-chip.on{border-color:var(--accent,#7c6dfa);background:rgba(124,109,250,.16);color:#fff}'
    + '.btm-list{display:flex;flex-direction:column;gap:8px}'
    + '.btm-prod{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:13px 14px;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.12));background:rgba(255,255,255,.03);color:var(--t1,#f0f0f8);cursor:pointer;font-family:"Noto Sans TC",sans-serif}'
    + '.btm-prod .tx{flex:1;min-width:0}'
    + '.btm-prod .n{display:block;font-size:15px;font-weight:700;line-height:1.4}'
    + '.btm-prod .t{display:block;font-size:12.5px;color:var(--t3,#8a8aa0);margin-top:2px}'
    + '.btm-prod .ck{flex:0 0 22px;height:22px;border-radius:50%;border:1.5px solid var(--line,rgba(255,255,255,.25));display:flex;align-items:center;justify-content:center;font-size:13px;color:transparent}'
    + '.btm-prod.on{border-color:rgba(91,200,200,.6);background:rgba(91,200,200,.10)}'
    + '.btm-prod.on .ck{background:#5bc8c8;border-color:#5bc8c8;color:#0a0a0b}'
    + '.btm-hint{font-size:13px;color:var(--t3,#8a8aa0);padding:4px 2px}'
    + '}';
  document.head.appendChild(s);
}
function renderBrandTreeMobile() {
  _btCss();
  var S = window.S, list = window.BRANDS || [];
  var brand = list.find(function (b) { return b.id === S.brandId; });
  var sub = brand && brand.subs.find(function (s) { return s.id === S.subId; });
  var h = '<div class="btm">';
  h += '<div class="btm-path">' + (brand
        ? _bEsc(brand.name) + (sub ? ' › ' + _bEsc(sub.name) : '') + (S.prod ? ' › <b>' + _bEsc(S.prod.name) + '</b>' : '')
        : '先選品牌') + '</div>';
  h += '<div class="btm-lbl">① 品牌</div><div class="btm-chips" id="btmBrands">'
     + list.map(function (b) {
         return '<button type="button" class="btm-chip' + (S.brandId === b.id ? ' on' : '') + '" onclick="clickBrandM(\'' + b.id + '\')">' + _bEsc(b.name) + '</button>';
       }).join('') + '</div>';
  if (brand) {
    h += '<div class="btm-lbl">② 系列</div><div class="btm-chips wrap">'
       + brand.subs.map(function (sb) {
           return '<button type="button" class="btm-chip' + (S.subId === sb.id ? ' on' : '') + '" onclick="clickSub(\'' + brand.id + '\',\'' + sb.id + '\')">' + _bEsc(sb.name) + '<span>' + ((sb.prods || []).length) + '</span></button>';
         }).join('') + '</div>';
    if (sub) {
      h += '<div class="btm-lbl">③ 商品</div><div class="btm-list">'
         + (sub.prods || []).map(function (p) {
             var on = S.prod && S.prod.id === p.id;
             return '<button type="button" class="btm-prod' + (on ? ' on' : '') + '" onclick="clickProd(\'' + sub.id + '\',\'' + p.id + '\')">'
               + '<span class="tx"><span class="n">' + _bEsc(p.name) + '</span>' + (p.tag && p.tag !== sub.name ? '<span class="t">' + _bEsc(p.tag) + '</span>' : '') + '</span>'
               + '<span class="ck">✓</span></button>';
           }).join('') + '<button type="button" class="btm-prod" style="border-style:dashed" onclick="addProdOpen(\'' + brand.id + '\',\'' + sub.id + '\')"><span class="tx"><span class="n">＋ 新增商品</span></span></button></div>';
    } else {
      h += '<div class="btm-hint">選一個系列,商品就會出現在下面</div>';
    }
  }
  h += '</div>';
  document.getElementById('brandTree').innerHTML = h;
  try {   // 選到的品牌滑進畫面(品牌多時)
    var on = document.querySelector('#btmBrands .btm-chip.on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  } catch (e) {}
  updateCtx();
}
//  手機上點已選的品牌 → 維持選取(桌機那邊是「再點一次收合」,手機不需要收合)
function clickBrandM(id) {
  if (window.S.brandId === id) { renderBrandTree(); return; }
  clickBrand(id);
  //  v8.8 只有一個系列 → 不用再多點一次,直接選好
  try {
    var b = (window.BRANDS || []).find(function (x) { return x.id === id; });
    if (b && b.subs && b.subs.length === 1 && window.S.brandId === id && !window.S.subId) clickSub(id, b.subs[0].id);
  } catch (e) {}
}
//  轉螢幕 / 視窗大小跨過 768 時重畫一次
try {
  if (window.matchMedia) {
    var _btMq = window.matchMedia('(max-width: 768px)');
    var _btRe = function () { try { if (window.BRANDS && window.S) renderBrandTree(); } catch (e) {} };
    if (_btMq.addEventListener) _btMq.addEventListener('change', _btRe); else if (_btMq.addListener) _btMq.addListener(_btRe);
  }
} catch (e) {}

function renderBrandTree() {
  if (_btIsMobile()) { renderBrandTreeMobile(); return; }
  document.getElementById('brandTree').innerHTML = window.BRANDS.map(b => {
    const isOpen = window.S.openBrand === b.id;

    const subRows = isOpen ? b.subs.map(sb => {
      const isSubOpen = window.S.subId === sb.id;
      const sc = getColor(sb.color);

      let prodRows = '';
      if (isSubOpen) {
        prodRows = sb.prods.map(p =>
          `<div class="prod-row-inline ${window.S.prod?.id===p.id?'on':''}"
            onclick="event.stopPropagation();clickProd('${sb.id}','${p.id}')"
            style="margin:3px 0 3px 36px;padding:6px 10px;border-radius:6px;cursor:pointer;
                   background:${window.S.prod?.id===p.id?'rgba(91,200,200,0.10)':'transparent'};
                   border:1px solid ${window.S.prod?.id===p.id?'rgba(91,200,200,0.35)':'transparent'};
                   transition:all 0.15s;">
            <div style="display:flex;align-items:flex-start;gap:7px;">
              <div style="width:5px;height:5px;border-radius:50%;background:${sc.c};margin-top:6px;flex-shrink:0;"></div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:11px;font-weight:600;color:#FAFAFA;letter-spacing:0.3px;line-height:1.4;">${_bEsc(p.name)}</div>
                <div style="font-size:9px;color:#6A6860;margin-top:1px;letter-spacing:0.3px;">${_bEsc(p.tag)}</div>
              </div>
            </div>
          </div>`
        ).join('') + `<div class="prod-add-row" onclick="event.stopPropagation();addProdOpen('${b.id}','${sb.id}')"
            style="margin:3px 0 3px 36px;padding:6px 10px;border-radius:6px;cursor:pointer;border:1px dashed rgba(91,200,200,0.45);
                   color:#8fd6d6;font-size:11px;font-weight:600;letter-spacing:0.5px;">＋ 新增商品</div>`;
      }

      return `<div class="sub-brand-row ${isSubOpen?'on':''}"
        onclick="clickSub('${b.id}','${sb.id}')">
        <div class="dot"></div>${_bEsc(sb.name)}<span title="新增商品" onclick="event.stopPropagation();addProdOpen('${b.id}','${sb.id}')" style="float:right;margin-left:8px;padding:0 8px;border:1px dashed rgba(91,200,200,0.6);border-radius:6px;color:#8fd6d6;font-size:13px;font-weight:700;line-height:18px;cursor:pointer;">＋</span>
      </div>
      ${prodRows ? `<div class="prod-stack">${prodRows}</div>` : ''}`;
    }).join('') : '';

    return `<div>
      <div class="brand-row ${window.S.brandId===b.id&&!window.S.subId?'on':''}" data-bid="${b.id}"
        onclick="clickBrand('${b.id}')">
        <div class="br-info">
          <div class="br-name">${_bEsc(b.name)}</div>
          <div class="br-sub">${b.subs.length}個系列</div>
        </div>
        <span style="color:var(--t3);font-size:11px;${isOpen?'transform:rotate(90deg);display:inline-block':''}">›</span>
      </div>
      ${subRows}
    </div>`;
  }).join('');

  // 🩹 2026-08-08 修正:頁面剛載入時 updateCtx() 從來沒被呼叫過
  //   (它原本只掛在「點品牌／點子品牌／點商品」三個事件上),
  //   所以 need-brand 這個狀態 class 根本沒機會加上去 —— 一進站是全亮的,
  //   等於狀態引導完全沒作用。
  //   renderBrandTree() 是初始化一定會跑到的地方(auth.js 三處都會呼叫),
  //   在這裡補叫一次,進站當下就會正確判斷該亮還是該暗。
  updateCtx();
  try { window.AdShootBadge && window.AdShootBadge.paint(); } catch (_) {}
}

// 🎬 2026-11-21 RA:「有美術指導的品牌要有一層框框,我一眼就知道它有沒有」
//   判斷標準只有一個:正式站上有沒有這個品牌的拍法檔(/shoots/<品牌ID>.json)而且裡面定了頂級拍攝類型(genre)。
//   有 → 品牌卡加一圈太空科技感的發光框(不寫字;拍攝類型在後台看);沒有 → 維持原樣(新品牌當晚補好、23:15 上線後自動出現)。
//   每個品牌一小時只問一次,結果記在這次開頁的記憶裡,不會每次重畫都重抓。
window.AdShootBadge = (function () {
  var C = {}, Q = [], busy = 0;
  function css() {
    if (document.getElementById('adShootBadgeCss')) return;
    var st = document.createElement('style'); st.id = 'adShootBadgeCss';
    //  v2(RA 00:34「不要寫字,太空科技感的框框就好」):發光的霓虹框 + 四個角的 HUD 括號 + 一道慢慢掃過的光。不放任何字。
    st.textContent = '.brand-row.has-ad{position:relative;border-color:rgba(150,130,255,.95) !important;'
      + 'box-shadow:0 0 0 1px rgba(150,130,255,.55),0 0 14px rgba(124,109,250,.55),0 0 34px rgba(90,200,255,.16),inset 0 0 18px rgba(124,109,250,.14);overflow:hidden}'
      + '.brand-row.has-ad::before{content:"";position:absolute;inset:3px;pointer-events:none;border-radius:inherit;'
      + 'background:linear-gradient(#bfe9ff,#bfe9ff) left top/14px 2px no-repeat,linear-gradient(#bfe9ff,#bfe9ff) left top/2px 14px no-repeat,'
      + 'linear-gradient(#bfe9ff,#bfe9ff) right top/14px 2px no-repeat,linear-gradient(#bfe9ff,#bfe9ff) right top/2px 14px no-repeat,'
      + 'linear-gradient(#bfe9ff,#bfe9ff) left bottom/14px 2px no-repeat,linear-gradient(#bfe9ff,#bfe9ff) left bottom/2px 14px no-repeat,'
      + 'linear-gradient(#bfe9ff,#bfe9ff) right bottom/14px 2px no-repeat,linear-gradient(#bfe9ff,#bfe9ff) right bottom/2px 14px no-repeat;'
      + 'filter:drop-shadow(0 0 4px rgba(120,200,255,.9));opacity:.9}'
      + '.brand-row.has-ad::after{content:"";position:absolute;top:0;bottom:0;left:-40%;width:34%;pointer-events:none;'
      + 'background:linear-gradient(100deg,transparent,rgba(170,150,255,.16),rgba(140,220,255,.10),transparent);animation:adHudSweep 5.5s linear infinite}'
      + '@keyframes adHudSweep{0%{left:-40%}55%,100%{left:120%}}'
      + '@media (prefers-reduced-motion:reduce){.brand-row.has-ad::after{animation:none;display:none}}';
    document.head.appendChild(st);
  }
  function apply(row, info) {
    if (!row || !info) return;
    row.classList.add('has-ad');   // 只加框,不寫字(哪個品牌用哪個拍攝類型,在後台看)
  }
  function pump() {
    while (busy < 4 && Q.length) {
      (function (bid) {
        busy++;
        fetch('/shoots/' + encodeURIComponent(bid) + '.json?v=' + Math.floor(Date.now() / 3600000))
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            var g = j && j.genre;
            C[bid] = (g && g.en) ? { zh: String(g.zh || g.en).split(/[(\uFF08]/)[0].trim().slice(0, 18), n: Object.keys(j.products || {}).length } : false;
          })
          .catch(function () { C[bid] = false; })
          .then(function () { if (C[bid] === false) SQ.push(bid); busy--; paint(); pump(); });
      })(Q.shift());
    }
    if (!busy && !Q.length && SQ.length) srv();
  }
  //  \uD83D\uDCE6 2026-11-21 shoots \u6A94\u9084\u6C92\u6709\u7684\u54C1\u724C,\u518D\u554F\u4F3A\u670D\u5668(kol-proxy v8.09 brand_genre_get_many):\u7576\u5929\u7F8E\u8853\u6307\u5C0E\u5B9A\u597D\u7684\u4E5F\u4EAE\u6846
  var SQ = [];
  function srv() {
    var ids = SQ.splice(0, 60);
    var tk = ''; try { tk = sessionStorage.getItem('bs_auth_token') || localStorage.getItem('bs_auth_token') || ''; } catch (e) {}
    fetch('https://kol-proxy.calm-sunset-6b66.workers.dev', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'brand_genre_get_many', password: (typeof GAS_PASSWORD !== 'undefined') ? GAS_PASSWORD : '', token: tk, brandIds: ids }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var m = (d && d.ok && d.genres) || {};
        ids.forEach(function (b) { if (m[b] && m[b].genre) C[b] = { zh: String(m[b].genre).split(/[\u2014(\uFF08]/)[0].trim().slice(0, 18), n: 0, srv: true }; });
      })
      .catch(function () {})
      .then(function () { paint(); });
  }
  function paint() {
    css();
    var rows = document.querySelectorAll('.brand-row[data-bid]');
    for (var i = 0; i < rows.length; i++) {
      var bid = rows[i].getAttribute('data-bid');
      if (C[bid] === undefined) { C[bid] = null; Q.push(bid); }
      else if (C[bid]) apply(rows[i], C[bid]);
    }
    pump();
  }
  return { paint: paint, cache: C };
})();

function renderProds() {
  const el = document.getElementById('prodList');
  if (!el) return;
  el.innerHTML = '';
}

function clickBrand(id) {
  window.S.openBrand = window.S.openBrand === id ? null : id;
  window.S.brandId = id;
  window.S.subId = null;
  window.S.prod = null;

  renderNavBrands();
  renderBrandTree();
  renderProds();
  updateCtx();

  const f = window.BRAND_FOLDERS[id];
  if (f) {
    const photoInput = document.getElementById('inPhotoFolder');
    const videoInput = document.getElementById('inVideoFolder');
    if (photoInput) photoInput.value = f.photo || '';
    if (videoInput) videoInput.value = f.video || '';
  }

  autoFetchAssets(id);
  _mobileReveal('.sub-brand-row');
}

//  📱 2026-10-07 手機巡站(Claude 從 RA 的 Chrome 用 390 寬實測):
//   手機上品牌是橫向滑軌。點了品牌之後,系列和商品是長在【螢幕右邊外面】(實測 x=396、488,螢幕才 390),
//   畫面看起來什麼都沒變 —— 客人不知道要往右滑,以為點了沒反應。
//   ★ 修法:手機上點完品牌/系列,自動把下一步要點的東西滑進畫面。桌機完全不動。
function _mobileReveal(sel) {
  try {
    if (!window.matchMedia || !window.matchMedia('(max-width: 768px)').matches) return;
    setTimeout(function () {
      var tree = document.getElementById('brandTree') || document;
      var el = tree.querySelector(sel);
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }, 60);
  } catch (e) {}
}

function clickSub(brandId, subId) {
  if (window.S.subId === subId && window.S.brandId === brandId) {
    window.S.subId = null;
    window.S.prod = null;
  } else {
    window.S.brandId = brandId;
    window.S.subId = subId;
    window.S.prod = null;
    window.S.openBrand = brandId;
  }
  renderNavBrands();
  renderBrandTree();
  renderProds();
  updateCtx();
  if (window.S.subId) _mobileReveal('.prod-stack');
}

function clickProd(subId, prodId) {
  const brand = window.BRANDS.find(b => b.id === window.S.brandId);
  const sub   = brand?.subs.find(s => s.id === subId);
  const prod  = sub?.prods.find(p => p.id === prodId);
  if (!prod) return;
  window.S.subId = subId;
  window.S.prod  = prod;
  renderBrandTree();
  renderProds();
  updateCtx();
  //  📦 2026-11-21 換商品 → 素材列重排(屬於這個商品的照片排最前面)
  try { if (typeof renderAssets === 'function' && document.getElementById('assetGrid')) renderAssets(); } catch (_) {}
}

function updateCtx() {
  const brand = window.BRANDS.find(b => b.id === window.S.brandId);
  const sub   = brand?.subs.find(s => s.id === window.S.subId);
  const sc    = getColor(sub?.color || brand?.navColor);
  const bEl   = document.getElementById('gbBrand');
  const pEl   = document.getElementById('gbProd');
  // 🆕 2026-08-08:這兩個顯示元素已從 index.html 移除
  //   (客戶登入只看得到自己的品牌,「尚未選擇品牌」是多餘的提示)。
  //   ⚠️ 原本這裡是裸的 bEl.textContent = ... —— 元素不在就會噴 null,
  //     而 updateCtx() 每次切品牌都會跑,等於整頁功能連鎖失效。
  //   保留賦值邏輯是為了「哪天想把狀態列加回來」時不用再改這裡。
  // 🆕 2026-08-08:狀態引導。沒選品牌時,中間欄與右欄整片暗掉、不可點,
  //   客戶自然只會去點左邊亮著的品牌 —— 比寫「① 選品牌 → ②…」有效得多,
  //   而且不佔版面。選了品牌就自動亮回來。
  //   ★ 用 class 開關,樣式全在 style.css;這裡只負責「現在該亮還是暗」。
  //   ★ 預設不加 class → 萬一這段沒跑到,畫面是正常的(不會把客戶鎖在外面)。
  document.body.classList.toggle('need-brand', !brand);

  if (!bEl || !pEl) return;
  if (!brand) {
    bEl.textContent = '尚未選擇品牌'; bEl.style.color = 'var(--t3)';
    pEl.textContent = '← 先選商品';   pEl.style.color = 'var(--t3)';
    return;
  }
  bEl.style.color = sc.c;
  bEl.textContent = `${brand.name}${sub ? ' › ' + sub.name : ''}`;
  pEl.style.color   = window.S.prod ? 'var(--t1)' : 'var(--t3)';
  pEl.textContent   = window.S.prod ? window.S.prod.name : '← 先選商品';
}


// ═══ 🆕 2026-12-21 左側「＋ 新增商品」(RA 開工)═══════════════════════
//  只填名稱(標籤選填),其餘欄位先空著,之後在素材庫/商品設定補。
//  寫入走 kol-proxy 既有的 adminAddProduct(單筆建立,不碰整表)。目前只有管理者身分寫得進去;
//  客人身分會收到「尚未開放」的訊息,等 Worker 加上「只能新增自己品牌」的權限檢查才開放。
function _apSafeName(v) { return String(v || '').replace(/[<>"'&`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); }
function _apNextId(sub) {
  var prods = (sub && sub.prods) || [], pre = '', w = 2, max = 0;
  prods.forEach(function (p) {
    var m = /^(.*?)(\d+)$/.exec(String(p.id || ''));
    if (m) { if (!pre) { pre = m[1]; w = m[2].length; } if (m[1] === pre) max = Math.max(max, parseInt(m[2], 10)); }
  });
  if (!pre) pre = String((sub && sub.id) || 'p');
  var n = max + 1, id;
  do { id = pre + String(n).padStart(w, '0'); n++; } while (prods.some(function (p) { return p.id === id; }));
  return id;
}
function addProdOpen(brandId, subId) {
  var old = document.getElementById('apOverlay'); if (old) old.remove();
  var o = document.createElement('div'); o.id = 'apOverlay';
  o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99999;display:flex;align-items:center;justify-content:center';
  o.innerHTML = '<div style="background:#14141c;border:1px solid rgba(91,200,200,.4);border-radius:12px;padding:20px;width:min(360px,90vw);color:#eee;font-size:13px">'
    + '<div style="font-weight:700;font-size:14px;margin-bottom:12px">＋ 新增商品</div>'
    + '<div style="opacity:.7;margin-bottom:4px">商品名稱(必填)</div><input id="apName" maxlength="40" style="width:100%;box-sizing:border-box;padding:8px;border-radius:6px;border:1px solid #444;background:#0b0b10;color:#fff">'
    + '<div style="opacity:.7;margin:10px 0 4px">標籤(選填,例:新品)</div><input id="apTag" maxlength="12" value="新品" style="width:100%;box-sizing:border-box;padding:8px;border-radius:6px;border:1px solid #444;background:#0b0b10;color:#fff">'
    + '<div id="apMsg" style="min-height:18px;margin-top:8px;color:#ff8a8a"></div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button id="apCancel" style="padding:7px 14px;border-radius:6px;border:1px solid #555;background:transparent;color:#ccc;cursor:pointer">取消</button>'
    + '<button id="apOk" style="padding:7px 14px;border-radius:6px;border:0;background:#34C759;color:#000;font-weight:700;cursor:pointer">建立</button></div></div>';
  document.body.appendChild(o);
  document.getElementById('apCancel').onclick = function () { o.remove(); };
  document.getElementById('apOk').onclick = function () { addProdSubmit(brandId, subId); };
  document.getElementById('apName').focus();
}
async function addProdSubmit(brandId, subId) {
  var ok = document.getElementById('apOk'), msg = document.getElementById('apMsg');
  var name = _apSafeName((document.getElementById('apName') || {}).value), tag = _apSafeName((document.getElementById('apTag') || {}).value);
  var brand = (window.BRANDS || []).find(function (b) { return b.id === brandId; });
  var sub = brand && brand.subs.find(function (s) { return s.id === subId; });
  if (!sub) { msg.textContent = '找不到這個系列,請重新整理頁面'; return; }
  if (!name) { msg.textContent = '請填商品名稱'; return; }
  if ((sub.prods || []).some(function (p) { return p.name === name; })) { msg.textContent = '這個系列已經有同名商品'; return; }
  var email = ''; try { email = localStorage.getItem('bs_sso_email') || sessionStorage.getItem('bs_email') || (typeof _userEmail === 'string' ? _userEmail : '') || ''; } catch (e) {}
  if (!email) { msg.textContent = '請先登入'; return; }
  var id = _apNextId(sub);
  var row = { brandId: brandId, subId: subId, subName: sub.name, subColor: sub.color || 'gold', prodId: id, prodName: name, prodTag: tag || '新品', spec: '', feature: '', placement: '', placeNote: '', productMode: '' };
  ok.disabled = true; ok.textContent = '建立中…'; msg.textContent = '';
  var j = null;
  try { j = await _wWrite('customerAddProduct', { email: email, row: row }); } catch (e) { j = null; }
  if (!j || !j.ok) {
    ok.disabled = false; ok.textContent = '建立';
    msg.textContent = ((j && (j.error || j.message)) ? (j.error || j.message) : '新增失敗,請稍後再試或聯絡芮比');
    return;
  }
  sub.prods.push({ id: id, name: name, tag: row.prodTag, spec: '', feature: '', placement: '', placeNote: '', realSize: '', contentsLook: '' });
  var o = document.getElementById('apOverlay'); if (o) o.remove();
  try { renderBrandTree(); } catch (e) {}
  try { clickProd(subId, id); } catch (e) {}
}

/* ══════════════════════════════════════════════════════════════
   Brand OS · monitor-funnel.js · v1.0(2026-12-20)每個活動自己的漏斗
   老闆 12/20 23:01 圈了 Meta 後台「轉換次數」那個浮窗:「像這種我們都監控不到」。
   說明:只讀。把每支廣告已經抓好的 瀏覽→加購→結帳→購買(＋訊息、名單)
         依「活動」加總,一個活動一列;不多問 Meta、不動任何廣告或預算。
   對帳:12/20 實測【ASC/桑拿】1219 加總 加購133／結帳6／購買5／訊息3,與 Meta 後台一致。
   「以後所有綁在上面的都要」:目前顯示後端已提供的全部轉換事件(內容瀏覽、加購、
         結帳、購買、訊息、名單)。後端若之後多回別的事件,只要在 EVENTS 加一行。
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var M = window.MON; if (!M) return;
  var CSS = '.fn-card{margin:0 0 14px;padding:16px 18px;border-radius:14px;border:1px solid rgba(109,250,194,.45);background:rgba(109,250,194,.06);font-size:12.5px;line-height:1.7;color:var(--t1,#fff)}'
    + '.fn-h{font-size:14.5px;font-weight:800;margin-bottom:2px}.fn-h small{font-size:11px;font-weight:400;color:var(--t3,#8a8aa0);margin-left:6px}'
    + '.fn-wrap{overflow-x:auto;margin-top:8px}.fn-t{border-collapse:collapse;width:100%;min-width:640px}'
    + '.fn-t th{font-size:11px;font-weight:700;color:var(--t3,#8a8aa0);text-align:right;padding:4px 8px;border-bottom:1px solid rgba(255,255,255,.12);white-space:nowrap}'
    + '.fn-t td{text-align:right;padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.06);white-space:nowrap}'
    + '.fn-t th:first-child,.fn-t td:first-child{text-align:left;white-space:normal;min-width:180px}'
    + '.fn-t tr.fn-sum td{font-weight:800;border-top:1px solid rgba(255,255,255,.18)}'
    + '.fn-rate{display:block;font-size:10.5px;color:var(--t3,#8a8aa0)}'
    + '.fn-low{color:#FA6D9B;font-weight:700}.fn-ok{color:#6DFAC2}.fn-dim{color:var(--t3,#8a8aa0)}'
    + '.fn-s{font-size:11px;color:var(--t3,#8a8aa0);margin-top:10px}';
  function css() { if (document.getElementById('fn-css')) return; var s = document.createElement('style'); s.id = 'fn-css'; s.textContent = CSS; document.head.appendChild(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function nt(n) { return 'NT$' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function num(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pc(x) { return (Math.round(x * 1000) / 10) + '%'; }
  //  要顯示的轉換事件(key 對應後端 ads[] 的欄位)。以後後端多給事件,加一行即可。
  var EVENTS = [
    { k: 'linkClicks', t: '點擊' },
    { k: 'viewContent', t: '內容瀏覽' },
    { k: 'addToCart', t: '加購' },
    { k: 'checkout', t: '開始結帳' },
    { k: 'purchases', t: '購買' },
    { k: 'messages', t: '訊息' },
    { k: 'leads', t: '名單' }
  ];
  //  把 ads[] 依活動加總(只看有資料的活動)
  function aggregate(d) {
    var by = {}, order = [], tot = { spend: 0, revenue: 0 };
    EVENTS.forEach(function (e) { tot[e.k] = 0; });
    ((d && d.ads) || []).forEach(function (a) {
      var key = a.campaign || '(未分類)';
      var o = by[key];
      if (!o) { o = by[key] = { name: key, spend: 0, revenue: 0 }; EVENTS.forEach(function (e) { o[e.k] = 0; }); order.push(key); }
      o.spend += a.spend || 0; o.revenue += a.revenue || 0;
      tot.spend += a.spend || 0; tot.revenue += a.revenue || 0;
      EVENTS.forEach(function (e) { o[e.k] += a[e.k] || 0; tot[e.k] += a[e.k] || 0; });
    });
    var rows = order.map(function (k) { return by[k]; }).filter(function (o) {
      var any = o.spend > 0; EVENTS.forEach(function (e) { if (o[e.k] > 0) any = true; }); return any;
    });
    rows.sort(function (a, b) { return b.spend - a.spend; });
    return { rows: rows, tot: tot };
  }
  function cell(v, prev, red) {
    //  prev=上一格數字,算「從上一步剩幾成」;只有上一步夠多(>=20)才標紅,避免小數字亂紅
    var h = num(v);
    if (prev != null && prev > 0) {
      var r = v / prev; var low = red && prev >= 20 && r < 0.1;
      h += '<span class="fn-rate ' + (low ? 'fn-low' : '') + '">剩 ' + pc(r) + '</span>';
    }
    return h;
  }
  function build(d) {
    var g = aggregate(d); if (!g.rows.length) return '';
    //  整個帳號都沒有的事件,整欄不顯示
    var cols = EVENTS.filter(function (e) { return g.tot[e.k] > 0; });
    if (!cols.length) return '';
    var r = d.range || {};
    var h = '<div class="fn-card"><div class="fn-h">每個活動的漏斗<small>' + esc(r.since || '') + (r.until && r.until !== r.since ? ' ~ ' + esc(r.until) : '') + ' · 只讀,不動廣告</small></div>'
      + '<div class="fn-wrap"><table class="fn-t"><tr><th>活動</th><th>花費</th>' + cols.map(function (e) { return '<th>' + e.t + '</th>'; }).join('') + '<th>ROAS</th></tr>';
    function row(o, isSum) {
      var tds = '<td>' + (isSum ? '全部加總' : esc(o.name)) + '</td><td>' + nt(o.spend) + '</td>';
      cols.forEach(function (e, i) {
        var prev = null, red = false;
        //  漏斗只對「瀏覽→加購→結帳→購買」這條主線算剩幾成
        if (e.k === 'addToCart') { prev = o.viewContent; red = false; }
        if (e.k === 'checkout') { prev = o.addToCart; red = !(o.purchases > 0 && o.purchases >= o.checkout * 0.9); }   // v1.1 購買跟結帳幾乎一樣多 = 結帳事件疑似漏記,不標粉紅
        if (e.k === 'purchases') { prev = o.checkout; red = false; }
        tds += '<td>' + cell(o[e.k], prev, red) + '</td>';
      });
      tds += '<td>' + (o.spend > 0 && o.revenue > 0 ? (o.revenue / o.spend).toFixed(2) : '<span class="fn-dim">—</span>') + '</td>';
      return '<tr' + (isSum ? ' class="fn-sum"' : '') + '>' + tds + '</tr>';
    }
    g.rows.forEach(function (o) { h += row(o, false); });
    if (g.rows.length > 1) h += row(g.tot, true);
    h += '</table></div>'
      + '<div class="fn-s">每格下面的「剩 N%」= 從上一步剩下多少。粉紅色 = 加購之後不到一成走到結帳(加購至少 20 次才標);如果購買數跟結帳數幾乎一樣多,代表「結帳」這個追蹤事件疑似漏記,那一列不標粉紅。數字由每支廣告加總而來,和 Meta 後台「轉換次數」浮窗相同;更新時間跟著頁面。</div></div>';
    return h;
  }
  function draw() {
    var el = document.getElementById('mon-funnel');
    var d = M.state && M.state.data, html = '';
    if (d && d.ok !== false) { try { html = build(d); } catch (e) { html = ''; if (window.console) console.warn('[monitor-funnel]', e); } }
    if (!html) { if (el) el.remove(); return; }
    css();
    if (!el) {
      el = document.createElement('div'); el.id = 'mon-funnel';
      var ov = document.getElementById('mon-overview'); var host = ov && ov.closest ? ov.closest('section') : null;
      if (!host || !host.parentNode) return;
      //  放在總覽那一區的正下方
      host.parentNode.insertBefore(el, host.nextSibling);
    }
    el.innerHTML = html;
  }
  M.on('data', draw);
  M.on('brand', function () { var el = document.getElementById('mon-funnel'); if (el) el.remove(); });
  if (M.state && M.state.data) draw();
  window.MON_FUNNEL = { version: 'monitor-funnel v1.1', draw: draw, _t: { aggregate: aggregate, build: build } };
})();

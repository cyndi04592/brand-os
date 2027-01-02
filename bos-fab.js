// 給沒有載入 loader.js 的頁面(素材庫、入駐書)用:跟 loader.js 最後那段一樣
/* 2026-11-24 16:44 老闆:左下「教學」「語言」兩顆浮動鈕太佔位置(小螢幕電腦、手機都是)
   → 收成一顆小圓鈕,點了才展開那兩顆;點別的地方自動收回。樣式在 brandos-space.css「bos-fab」那段。 */
(function(){
  if (window.__bosFab) return; window.__bosFab = true;
  function init(){
    if (!document.body || document.getElementById('bos-fab')) return;
    var b = document.createElement('button');
    b.id = 'bos-fab'; b.type = 'button';
    b.setAttribute('aria-label', '教學與語言'); b.title = '教學・語言';
    b.innerHTML = '<span></span>';
    b.addEventListener('click', function(e){ e.stopPropagation(); document.body.classList.toggle('bos-fab-open'); });
    document.addEventListener('click', function(e){
      if (!document.body.classList.contains('bos-fab-open')) return;
      // 2026-11-24 20:05 老闆:點「日本語」選單會先被收起來,要再開一次才看得到三個語言
      // 原因:語言鈕點下去會重畫自己,點到的那顆被拿掉 → closest 找不到 → 誤判成點外面。改看事件當下的路徑
      var path = e.composedPath ? e.composedPath() : [];
      for (var i = 0; i < path.length; i++) { if (path[i] && path[i].id === 'bos-lang-sw') return; }
      if (e.target.closest && e.target.closest('#bos-lang-sw')) return;
      document.body.classList.remove('bos-fab-open');
    });
    document.body.appendChild(b);
    document.body.classList.add('has-bos-fab');   // 有這顆小圓鈕的頁面,才把「教學/語言」收進去
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

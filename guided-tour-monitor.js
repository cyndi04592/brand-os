// ═══════════════════════════════════════════════════════════════
//  🧭 guided-tour-monitor.js v1.0(2027-01-02)廣告監控 新手導覽
//  需要先載入 guided-tour.js v2.4+(提供 BosTour:黃框 + 白卡 + 建議/注意 + 中/日/英)
//  只放導覽,不碰廣告監控任何功能;導覽不會重抓資料(避免撞到 Meta 查詢次數限制)。
// ═══════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (window.__bosTourMon) return;
  window.__bosTourMon = true;

  function shown(id) {
    var e = document.getElementById(id); if (!e) return false;
    var r = e.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && window.getComputedStyle(e).display !== 'none';
  }

  function register() {
    var T = BosTour.T, TIP = BosTour.TIP, PIT = BosTour.PIT;
    BosTour.register('mon', function () { return [
      { t: ['#mnBsel', '#mnBrands'],
        title: T('先選要看哪一家', 'まずブランドを選ぶ', 'Pick the brand'),
        body: T('這裡選品牌,下面的數字全部跟著換。', 'ブランドを選ぶと、下の数字がすべて切り替わります。', 'Choose a brand; everything below follows.') +
          TIP('看不到數字 = 廣告帳號還沒接上。請把廣告帳號分享給芮比,再請管理員綁定。',
              '数字が出ないときは広告アカウント未連携です。RABY に共有して管理者に連携を依頼してください。',
              'No numbers? The ad account isn\'t connected yet — share it with RABY and ask the admin to link it.') },
      { t: '#mnSince', rect: function (el) { return el.parentElement.getBoundingClientRect(); },
        title: T('要看哪幾天', '期間を選ぶ', 'Pick the dates'),
        body: T('按<b>今天、昨天、近 7 天</b>…,或自己填日期。', '<b>今日・昨日・直近7日</b>などを押すか、日付を入力します。', 'Tap <b>today, yesterday, last 7 days</b>… or type dates.') +
          PIT('最上面那張「成效」固定看跑完的 7 天,不會跟著這裡變。', '一番上のまとめは常に直近の完了した7日間です。', 'The summary card at the top always shows the last 7 complete days.') },
      { t: '#mnRefresh',
        title: T('重抓最新', '最新を取得', 'Refresh'),
        body: T('打開會先顯示上次抓的數字,要最新的才按這顆。', '開くと前回の数字を表示します。最新が必要なときだけ押します。', 'The page shows the last fetch; tap only when you need fresh numbers.') +
          PIT('不要連續按,Meta 會暫時不給查,要等大約 10 分鐘。', '連打すると Meta が一時的に制限します(約10分)。', 'Don\'t tap repeatedly — Meta throttles for about 10 minutes.') },
      { t: '#mon-top',
        title: T('先看這一張就好', 'まずこの1枚', 'Start with this card'),
        body: T('一句話告訴你<b>成效好不好</b>。「撒 1 元撈回」= 花 1 元廣告費,賣回幾元。旁邊有你的標準。',
                '成果の良し悪しが一目で分かります。「撒 1 元撈回」は広告費1元あたりの売上です。',
                'One line says <b>how you\'re doing</b>. "撒 1 元撈回" = revenue per 1 dollar of ads, next to your target.') },
      { t: '#sec-deep', rect: function () { return document.getElementById('mon-deep-sec').getBoundingClientRect(); },
        title: T('是哪一支廣告拖累', 'どの広告が原因か', 'Which ad is dragging'),
        body: T('每支廣告直接分好:<b>要處理、先別動、留著、再等等</b>。<br>下面另外有「錢花在哪、誰划算」。',
                '広告ごとに<b>対応・様子見・継続・待つ</b>に分類されます。',
                'Each ad is sorted: <b>fix, hold, keep, wait</b>. Below: where the money goes.') +
          TIP('這裡只看不動,不會改到你的廣告。', '閲覧のみで、広告は変更されません。', 'Read-only: nothing changes your ads.') },
      { t: '#mon-learnguard',
        title: T('學習期提醒', '学習期間のお知らせ', 'Learning-phase notice'),
        body: T('最近自己改太多時會提醒:<b>幾號以前先不要動</b>廣告。', '変更が多いと、いつまで触らない方がよいかを知らせます。', 'If you changed a lot lately, it says <b>until when to leave ads alone</b>.') },
      { t: '#mon-wx',
        title: T('天氣', '天気', 'Weather'),
        body: T('天氣變化會影響買氣時,在這裡提醒。', '売れ行きに影響する天気をお知らせします。', 'Flags weather that may affect sales.') },
      { t: '#mon-fest',
        title: T('檔期提醒', 'セール時期', 'Upcoming campaigns'),
        body: T('快到的節日、檔期,先看到先準備。', '近づく行事を早めに確認できます。', 'See upcoming holidays early and prepare.') },
      { t: '#mon-ov-sec',
        title: T('想看更多,點標題打開', '詳しくは見出しを開く', 'Open a title for more'),
        body: T('下面每一排是收起來的詳細資料,按<b>「展開」</b>才打開。有問題的會在標題上標出來,先開那幾排。',
                '下の各行は詳細です。<b>「展開」</b>で開きます。問題がある行は見出しに表示されます。',
                'Each row below is detail; tap <b>"展開"</b>. Rows with problems are marked — open those first.') }
    ]; });
  }

  function done() { try { return !!localStorage.getItem('bos_tour_done_mon'); } catch (e) { return true; } }
  var registered = false, tried = false;
  setInterval(function () {
    if (!(window.BosTour && window.BosTour.register && window.BosTour.T)) return;
    if (!registered) { register(); registered = true; }
    var p = document.getElementById('bt-tour-pill-mon');
    if (!p) {
      p = document.createElement('button');
      p.id = 'bt-tour-pill-mon'; p.type = 'button'; p.setAttribute('data-i18n-skip', '');
      p.textContent = BosTour.ui().pill;
      p.style.cssText = 'position:fixed;z-index:99997;left:calc(12px + env(safe-area-inset-left,0px));' +
        'bottom:calc(54px + env(safe-area-inset-bottom,0px));border:1px solid rgba(255,255,255,.18);background:rgba(20,20,24,.85);' +
        'color:#f5c542;font:800 13px/1 "Noto Sans TC",system-ui,sans-serif;border-radius:999px;padding:9px 13px;cursor:pointer';
      p.onclick = function () { BosTour.start('mon', true); };
      document.body.appendChild(p);
    }
    p.style.display = shown('mnRefresh') ? '' : 'none';
    if (!tried && !done() && shown('mon-top')) { tried = true; setTimeout(function () { BosTour.start('mon', false); }, 1500); }
  }, 800);
})();

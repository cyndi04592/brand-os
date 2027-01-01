// ═══════════════════════════════════════════════════════════════
//  🧭 guided-tour-kol.js v2.1(2026-11-15)KOL 數字人工作室 新手導覽
//  需要先載入 guided-tour.js v2.0+(提供 BosTour:黃框 + 白卡 + 紅字建議/注意 + 中/日/英)
//
//  四段導覽(2027-01-02 加 kol3:STEP 3 經營與排程發文):
//   · kol1   剛進來:品牌 → 形象庫(已經選好 KOL 時,連人設、參考照、拍片鈕一起教)
//   · kol1b  點了某位 KOL 之後:人設 → 多角度參考照 → 用這位角色拍片
//   · kol2   拍電影鏡頭(STEP 2):主角 → 風格 → AI 分鏡 → 商品照 → 呈現方式 → 場景 → 規格 → 生成
//  文字跟著網站語言(中文 / 日本語 / English)。第一次自動跑一次;左下角按鈕可以重看。
//  只放導覽,不碰 kol.html 任何功能(kol.html 已超過 1,500 行,不往裡面塞)。
// ═══════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (window.__bosTourKol) return;
  window.__bosTourKol = true;
  var VERSION = '2.4';

  function shown(id) {
    var e = document.getElementById(id); if (!e) return false;
    var r = e.getBoundingClientRect();
    if (!(r.width > 4 && r.height > 4 && window.getComputedStyle(e).display !== 'none')) return false;
    //  底部那條平常滑在畫面外藏著,露出來才算
    if (window.getComputedStyle(e).position === 'fixed' && (r.top >= window.innerHeight - 1 || r.bottom <= 1)) return false;
    return true;
  }
  function ready() { return !!(window.BosTour && window.BosTour.register && window.BosTour.T); }

  function registerAll() {
    var T = BosTour.T, TIP = BosTour.TIP, PIT = BosTour.PIT;

    function picked() { return [
      { t: ['#rs-persona-panel', '#rs-ab-edit'],
        title: T('人設:決定他怎麼講話', 'キャラ設定:話し方が決まる', 'Persona: how they talk'),
        body: T('年紀、住哪、做什麼工作、在意什麼。<br>AI 寫台詞時會照這個人設說話。',
                '年齢、住まい、仕事、大切にしていること。<br>AI はこの設定どおりにセリフを書きます。',
                'Age, where they live, their job, what they care about.<br>The AI writes lines in this persona\'s voice.') +
          TIP('人設寫得越具體,台詞越像真人,不像在念廣告。要改按「編輯人設」。',
              '設定が具体的なほど、広告っぽくない自然なセリフになります。変更は「キャラ設定を編集」から。',
              'The more specific the persona, the more natural the lines sound. Change it with "Edit persona".') },
      { t: '#look-picker',
        title: T('多角度參考照', 'マルチアングル参考写真', 'Multi-angle reference photos'),
        body: T('正臉、側臉這幾張是<b>拍影片時自動用的參考照</b>,讓每一個鏡頭都是同一張臉。',
                '正面・横顔などの写真は<b>撮影時に自動で使う参考写真</b>です。どのカットでも同じ顔になります。',
                'Front and side shots are <b>used automatically when filming</b>, so every shot has the same face.') +
          TIP('系統會自己挑,不用動它。', 'システムが自動で選ぶので、触らなくてOKです。', 'The system picks them for you — no need to touch.') },
      { t: '#rs-actionbar',
        title: T('選好就按「用這位角色拍片 →」', '決まったら「このキャラで撮影 →」', 'Then tap "Shoot with this character →"'),
        body: T('按右邊那顆,就會進到 <b>STEP 2 拍電影鏡頭</b>。',
                '右のボタンで <b>STEP 2 シネマ撮影</b>に進みます。',
                'The button on the right takes you to <b>STEP 2: cinematic shoot</b>.') }
    ]; }

    // ── STEP 1:建立 KOL 角色 ──────────────────────────────────
    BosTour.register('kol1', function () { return [
      { t: '#brand-switcher',
        title: T('先選品牌', 'まずブランドを選ぶ', 'Pick your brand'),
        body: T('這裡選<b>要拍哪個品牌</b>,下面會自動載入這個品牌的 KOL 和素材。',
                'ここで<b>撮影するブランド</b>を選ぶと、そのブランドの KOL と素材が読み込まれます。',
                'Choose <b>which brand you\'re shooting for</b>; its KOLs and assets load below.') +
          PIT('選錯品牌,角色和商品照都會是別家的。', 'ブランドを間違えると、キャラも商品写真も別ブランドのものになります。', 'Pick the wrong brand and you get another brand\'s characters and product photos.') },
      { t: '#rs-roster',
        title: T('選一位 KOL 當主角', 'KOL を1人選ぶ', 'Pick a KOL as the lead'),
        body: T('這是品牌的 <b>KOL 形象庫</b>,點一位就選好了。<br>沒有合適的,按<b>「＋ 建新角色」</b>讓 AI 做新面孔。',
                '<b>KOL キャラライブラリ</b>です。1人タップで選択。<br>いなければ<b>「＋ 新しいキャラを作成」</b>。',
                'The brand\'s <b>KOL library</b>. Tap one to select.<br>No one fits? Tap <b>"+ New character"</b>.') +
          TIP('「＋ 使用自己建立」是用你自己的照片,當品牌代言人最有說服力。',
              '自分の写真で作ると、ブランドの顔として一番説得力があります。',
              '"+ Use my own" uses your photo — the most convincing ambassador.') }
    ].concat(picked()); });

    // ── 點了某位 KOL 之後 ───────────────────────────────────────
    BosTour.register('kol1b', picked);

    // ── STEP 2:拍電影鏡頭 ─────────────────────────────────────
    BosTour.register('kol2', function () { return [
      { t: '#kol-list-cine',
        title: T('主角', '主役', 'Lead character'),
        body: T('這支影片的<b>主角</b>,第一個選的就是他。', 'この動画の<b>主役</b>です。最初に選んだ人が主役になります。', 'The <b>lead</b> of this video — whoever you picked first.') },
      { t: '#kolmode',
        title: T('影片風格', '動画スタイル', 'Video style'),
        body: T('<b>寫實真人</b>:跟真的拍的一樣。<br><b>動畫</b>:選了才會展開動畫風格。',
                '<b>リアル</b>:実写そのもの。<br><b>アニメ</b>:選ぶとアニメのスタイルが開きます。',
                '<b>Realistic</b>: looks like real footage.<br><b>Animation</b>: opens the animation styles.') +
          TIP('第一次拍,先用「寫實真人」。', '初めての撮影は「リアル」がおすすめです。', 'First time? Start with "Realistic".') },
      { t: '#cine-sbp-entry',
        title: T('第一步:用 AI 分鏡寫腳本', 'まず AI 絵コンテで台本を作る', 'First: write the script with AI storyboard'),
        body: T('把想講的內容丟進去,AI 會寫成<b>有台詞、時間對得上</b>的腳本,也可以自己在分鏡卡上改。',
                '伝えたい内容を入れると、AI が<b>尺の合ったセリフ付き</b>台本にします。',
                'Type what you want to say; the AI writes a script <b>with lines that fit the time</b>.') +
          PIT('自己硬塞很長的台詞,影片時間不夠會被切掉。用 AI 分鏡,系統會自動鎖好時長。',
              '長いセリフは途中で切れます。AI 絵コンテなら尺を自動調整。',
              'Long lines get cut off. The AI storyboard fits the timing for you.') },
      { t: ['#ref-panel-drive', '#ref-tab-drive'],
        title: T('選商品照', '商品写真を選ぶ', 'Pick product photos'),
        body: T('從素材庫點<b>這支要推的商品照</b>,外包裝和內容物都放。', '<b>宣伝する商品の写真</b>をタップ(パッケージと中身の両方)。', 'Tap the <b>product photos</b> to use — both package and contents.') +
          PIT('商品尺寸要在後台填對,填錯 AI 就會把商品畫太大或太小。', '商品サイズが間違っていると、大きさがおかしく描かれます。', 'A wrong product size makes it drawn too big or small.') },
      { t: '#product-mode-s2',
        title: T('商品呈現方式', '商品の見せ方', 'How the product appears'),
        body: T('告訴 AI 你賣的是<b>「東西」還是「體驗」</b>:手拿小物、包裝零食、盛盤料理、穿戴…',
                '売っているのが<b>モノ</b>か<b>体験</b>かを選びます(小物、袋菓子、料理、身につける物…)。',
                'Tell the AI whether you sell <b>a "thing" or an "experience"</b>: handheld items, packaged snacks, plated food, wearables…') +
          PIT('選錯,拿法和擺法就會錯(例如把衣服拿在手上晃)。不確定就選「自動」。',
              '間違えると持ち方がおかしくなります。迷ったら「自動」。',
              'Pick wrong and it\'s held or placed oddly (like waving clothes around). Unsure? Choose "Auto".') },
      { t: ['#scene-grid-cine', '#scn-lib-s2', '#scene-card-fold > summary'],
        title: T('場景:在哪裡拍', 'シーン:どこで撮る?', 'Scene: where to shoot'),
        body: T('<b>場景一定要選</b>:放自己店裡的實景照,或點一個內建場景(客廳、門市、教室…)。',
                '<b>シーンは必須</b>です。自分のお店の実景写真か、内蔵シーン(リビング、店舗、教室など)を選びます。',
                '<b>A scene is required</b>: a real photo of your place, or a built-in scene (living room, shop, classroom…).') +
          TIP('上傳自己門市、店面的實景照當場景,影片會直接用真的背景,最有說服力。',
              '自分のお店の実景写真をアップすると、本物の背景で撮影でき、一番説得力があります。',
              'Upload real photos of your own shop and the video uses your actual space — most convincing.') },
      { t: '#cine-lock-zone',
        title: T('解析度、秒數、比例', '解像度・秒数・比率', 'Resolution, length, ratio'),
        body: T('IG / 抖音用 <b>9:16</b>;YouTube 用 16:9。', 'IG・TikTok は <b>9:16</b>、YouTube は 16:9。', 'Instagram / TikTok: <b>9:16</b>; YouTube: 16:9.') +
          PIT('「生成聲音」關掉,影片完全沒聲音,連台詞都不會唸!', '「音声を生成」オフ=無音、セリフも出ません!', '"Generate audio" off = silent video, no spoken lines!') +
          PIT('解析度越高、秒數越長,扣點越多。', '高画質・長尺ほどポイント増。', 'Higher resolution and longer clips cost more points.') },
      { t: '#create-seedance-btn',
        title: T('最後:按這顆開始拍', '最後:このボタンで撮影開始', 'Last step: tap to shoot'),
        body: T('按鈕上會寫<b>這支拍幾秒、扣幾點</b>,按了還會再問一次。<br>大約 <b>5–10 分鐘</b>出片,可以先去做別的事。',
                'ボタンに<b>秒数と消費ポイント</b>が出ます。完成まで約 <b>5〜10 分</b>。',
                'The button shows <b>the length and points</b>, and asks you to confirm. About <b>5–10 minutes</b>.') +
          PIT('確認送出就扣點,先往上看一遍:主角、商品照、場景、聲音都對了。',
              '確定するとポイントが消費されます。主役・商品写真・シーン・音声を確認してから。',
              'Points are used once you confirm. Check the lead, product photos, scene and audio first.') }
    ]; });

    // ── STEP 3:經營社群、排程發文 ─────────────────────────────
    BosTour.register('kol3', function () { return [
      { t: '#system-kol-switcher',
        title: T('要經營哪一位 KOL', '運用する KOL を選ぶ', 'Which KOL to run'),
        body: T('點一位,下面的人設、日曆、企劃都會換成他的。', '1人タップすると、下の設定・カレンダー・企画が切り替わります。', 'Tap one; the persona, calendar and plan below switch to them.') +
          TIP('STEP 2 拍到滿意了,再來這裡經營。', 'STEP 2 で満足できる動画が撮れてからどうぞ。', 'Come here once you like what STEP 2 produces.') },
      { t: ['#system-persona-card', '#system-persona-title'],
        title: T('人設書', 'キャラ設定書', 'Persona book'),
        body: T('他的背景、個性、口頭禪、不能講的話。AI 寫每一集都照這個。<br>要改按右上角<b>「編輯」</b>。',
                '背景・性格・口ぐせ・禁止ワード。毎回この設定で書きます。<br>変更は<b>「編集」</b>から。',
                'Background, personality, catchphrases, banned words. Every episode follows it. Change it with <b>"Edit"</b>.') },
      { t: '#system-calendar-wrap',
        title: T('內容日曆', 'コンテンツカレンダー', 'Content calendar'),
        body: T('看哪一天做了什麼、排了什麼,可以<b>翻上一個月、下一個月</b>。<br>點<b>有寫時間的那一格</b>,可以改時間或取消排程。',
                'いつ何を作り、何を予約したかを確認。<b>前後の月</b>も見られます。<br><b>時刻のあるマス</b>を押すと変更・取り消しできます。',
                'See what was made and scheduled, and flip <b>between months</b>.<br>Tap a day <b>showing a time</b> to change or cancel it.') },
      { t: ['#scn-lib-s3', '#ep-scene-fold'],
        title: T('這一集在哪裡拍', 'この回の撮影場所', 'Where this episode happens'),
        body: T('選<b>自己的實景照</b>或內建場景。', '<b>自分の実景写真</b>か内蔵シーンを選びます。', 'Pick <b>your own real photo</b> or a built-in scene.') +
          PIT('場景一定要選,沒選不能拍。', 'シーンを選ばないと撮影できません。', 'No scene, no shoot.') },
      { t: '#ep-product-picker',
        title: T('這一集要帶哪個商品', 'この回に登場する商品', 'Which product appears'),
        body: T('點要出現在影片裡的商品照。', '動画に登場させる商品写真を選びます。', 'Tap the product photos to show in the video.') },
      { t: '#ep-btn-all',
        title: T('生成這一集', 'この回を生成', 'Generate the episode'),
        body: T('<b>全套生成</b> = 影片 + IG、脆、臉書三份貼文。<br>也可以只做影片,或只寫貼文。',
                '<b>全部生成</b> = 動画 + Instagram・Threads・Facebook の投稿文。<br>動画だけ、投稿文だけも可。',
                '<b>Full set</b> = video + Instagram, Threads and Facebook posts. Or just one of them.') +
          PIT('生成影片會扣點,按之前先看清楚。', '動画の生成はポイントを消費します。', 'Video generation uses points.') },
      { t: '#kol-schedule-card', always: true,
        title: T('排程發文:按一下就自動發', '予約投稿:ボタン1つ', 'Scheduled posting'),
        body: T('生好以後,貼文下面會出現<b>「排程發文」</b>。<br>① 勾要發的地方 ② 選時間 ③ 按<b>「按一下排好發文」</b>。時間到系統自己發。',
                '生成後、投稿文の下に<b>「排程發文」</b>が出ます。<br>① 投稿先を選ぶ ② 時間を選ぶ ③ ボタンを押す。時間になると自動投稿します。',
                'After generating, <b>"排程發文"</b> appears under the posts.<br>1) Tick where 2) pick a time 3) press the button. It posts by itself.') +
          PIT('勾不了的 = 那個帳號還沒接上,旁邊會寫原因,請管理員處理。',
              'チェックできない場合は未連携です。横の理由を管理者に伝えてください。',
              'Can\'t tick it? That account isn\'t connected — the reason is shown beside it; ask your admin.') },
      { t: '#system-queue-wrap',
        title: T('他做過的每一集', 'これまでの全エピソード', 'Every episode so far'),
        body: T('每一集都存在這裡,AI 寫下一集時會記得前面發生過什麼。', '過去の回はここに保存され、次の回はそれを踏まえて書かれます。', 'Past episodes are kept here; the AI remembers them when writing the next.') }
    ]; });
  }

  // ── 左下角「? 教學」──────────────────────────────────────────
  function pill() {
    var p = document.getElementById('bt-tour-pill-kol');
    if (!p) {
      p = document.createElement('button');
      p.id = 'bt-tour-pill-kol'; p.type = 'button'; p.setAttribute('data-i18n-skip', '');
      p.textContent = BosTour.ui().pill;
      p.style.cssText = 'position:fixed;z-index:99997;left:calc(12px + env(safe-area-inset-left,0px));' +
        'border:1px solid rgba(255,255,255,.18);background:rgba(20,20,24,.85);color:#f5c542;' +
        'font:800 13px/1 "Noto Sans TC",system-ui,sans-serif;border-radius:999px;padding:9px 13px;cursor:pointer';
      p.onclick = function () { BosTour.start(shown('main-layout-system') ? 'kol3' : shown('main-layout-cinematic') ? 'kol2' : (shown('rs-actionbar') ? 'kol1b' : 'kol1'), true); };
      document.body.appendChild(p);
    }
    //  底下那條「已選定 · 用這位角色拍片」出現時,往上讓開
    var ab = document.getElementById('rs-actionbar');
    var abH = (ab && shown('rs-actionbar')) ? ab.getBoundingClientRect().height : 0;
    p.style.bottom = 'calc(' + (54 + abH) + 'px + env(safe-area-inset-bottom,0px))';
    p.style.display = shown('main-layout-system') || shown('main-layout-cinematic') || shown('main-layout-talking') ? '' : 'none';
  }

  // ── 什麼時候自動跑 ───────────────────────────────────────────
  var registered = false, tried = {};
  function done(n) { try { return !!localStorage.getItem('bos_tour_done_' + n); } catch (e) { return true; } }
  function setDone(n) { try { localStorage.setItem('bos_tour_done_' + n, '1'); } catch (e) {} }
  function tryStart(name) {
    if (tried[name]) return;
    var c = document.querySelector('.bt-card');
    if (c && c.style.display !== 'none') return;          // 別的導覽還在跑,等它跑完
    tried[name] = true;
    setTimeout(function () { BosTour.start(name, false); }, 1200);
  }
  setInterval(function () {
    if (!ready()) return;
    if (!registered) { registerAll(); registered = true; }
    pill();
    var roster = document.getElementById('rs-roster');
    if (shown('main-layout-system')) { if (shown('system-persona-card') && shown('ep-btn-all')) tryStart('kol3'); }
    else if (shown('main-layout-cinematic')) tryStart('kol2');
    else if (shown('main-layout-talking') && roster && roster.children.length) {
      //  先跑完整的 kol1;那時已經選好 KOL(人設、拍片鈕都在)就一起教,kol1b 不再重複
      if (!done('kol1')) { if (!tried.kol1 && shown('rs-actionbar')) setDone('kol1b'); tryStart('kol1'); }
      else if (shown('rs-actionbar') && !done('kol1b')) tryStart('kol1b');
    }
  }, 800);

  console.log('[BosTour] 🧭 KOL 導覽 v' + VERSION + ' 就緒');
})();

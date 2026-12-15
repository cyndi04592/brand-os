// ═══════════════════════════════════════════════════════════════════════
//  ad-layouts-extra.js · v1.4 (2026-11-15)
//  v1.4 RA 11-15 長榮桂冠:新婚之夜房(前一晚入住、隔天在飯店辦婚禮)+ 訪台旅客(日本 / 外國旅客)
//       拍法在 photoroom-proxy adlean v2.32;飯店類整體改走日系飯店攝影的氣質(安靜、自然光、在地感)
//  v1.3 ↓
//  v1.3 RA 11-15 長榮桂冠(上市公司)要推住房與婚宴 → 新增「飯店住宿與婚宴」+ 8 種版型
//       客房實景 / 浴室細節 / 入住時光 / 早餐時光 / 宴會廳佈置 / 新人入場 / 婚宴餐桌 / 新娘房
//       真正的拍法在 photoroom-proxy 的 adlean.js SVC.hotel(同一天一起上)
//  v1.2 ↓
//  v1.2 RA 11-15 兆亨車業實測:「⓪ 我要拍的是什麼」沒有汽車類,只能硬選「專業形象」→ 會拍成辦公室裡的律師
//       → 新增「汽車買賣與服務」+ 5 種版型(估價檢車 / 車主洽談 / 交車儀式 / 車輛主角 / 展間門面)
//       真正的拍法在 photoroom-proxy 的 adlean.js SVC.auto(同一天一起上)
//       + 服務類行業的 ③ 情境收起只屬於實體商品的那幾個(日本直送、藥妝掃貨、免稅店、限量現貨、每日保養、開箱時刻)
//  v1.1 RA 11-12「前後對比、多格、條列這三種排版圖,不如刪除」→ 從 ① 選單收起(程式仍認得,要恢復把 key 從 HIDE 拿掉)
//       以前存過這三種的選擇也一併清掉,不會在畫面空白時偷偷生出舊排版圖
//  廣告圖「新增照片版型」—— 參考韓國醫美 / 日本旅遊 / IG 大品牌常見拍法補進 ① 版型選單
//
//  為什麼另開一個檔:admaker.js 已約 4,880 行(紅線 1,500),新功能一律不塞進去。
//  做法:只往 admaker.js 的兩個全域加東西,不改它任何一行:
//    · LAYOUT_TEMPLATES   → 每個新版型的名字 / 說明 / 一段最簡短的備用構圖
//    · LAYOUT_BY_PRODTYPE → 把新版型放進各行業的分組
//  真正的拍攝提示詞在 photoroom-proxy Worker(v11.42 起)的 SVC 設定裡;
//  這裡的 composition 只在 Console 關掉精簡引擎(window.AD_LEAN=false)時才會用到。
//
//  載入順序:index.html 在 ad-logotap.js 之後、adlean.js 之前。
//  要收起某個版型:把它的 key 從下面 GROUPS 拿掉即可(程式仍認得)。
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (typeof LAYOUT_TEMPLATES === 'undefined' || typeof LAYOUT_BY_PRODTYPE === 'undefined') {
    console.warn('[版型+] 找不到 admaker.js 的版型表,略過');
    return;
  }
  if (window._adLayoutsExtra) return;   // 重複載入保護
  window._adLayoutsExtra = '1.5';

  var NO_TEXT = '\n- Photograph only; no lettering is added to the image (the customer types any text later).';
  function T(label, desc, comp) { return { label: label, desc: desc, composition: comp + NO_TEXT }; }

  // ── 版型名字與說明(客人在 ① 看到的字)────────────────────────────
  Object.assign(LAYOUT_TEMPLATES, {
    // 🏠 v1.5 房屋買賣與租賃(RA 2026-11-20 賣房 / 代管 / 租屋)—— 物件攝影:空間照原樣、垂直線直、自然光、窗景也曝光正確
    re_room:     T('室內空間型', '上傳客廳 / 臥室照片 → 拍出物件攝影的質感(空間照原樣)', 'An architectural photograph of the same room, kept exactly as it is, level camera, straight verticals, soft daylight.'),
    re_kitchen:  T('廚房衛浴型', '上傳廚房 / 浴室照片 → 乾淨明亮、線條筆直', 'An architectural photograph of the same kitchen or bathroom, kept exactly as it is, clean and bright.'),
    re_exterior: T('建築外觀型', '上傳外觀照片 → 藍調時刻、窗戶亮燈', 'The same building kept exactly as it is, seen straight and level at blue hour, windows glowing.'),
    re_view:     T('採光窗景型', '窗景與採光當主角,室內和窗外都清楚', 'The same room with its window and view, both correctly exposed in soft daylight.'),
    re_agent:    T('經紀人形象型', '房仲 / 代管人員形象照(上傳本人照片)', 'An environmental portrait of the same agent in a bright, empty home.'),
    re_handover: T('交屋鑰匙型', '鑰匙交到新屋主 / 房客手上的那一刻', 'The agent handing house keys to the new owner at the front door, warm daylight.'),
    re_life:     T('入住生活型', '一家人 / 房客在家裡生活的樣子(新面孔)', 'Everyday life in a bright home: breakfast by the window, reading on the sofa.'),
    re_area:     T('周邊生活圈型', '上傳街道 / 公園照片 → 生活機能感', 'The same real neighbourhood street or park, a resident walking past, soft daylight.'),
    // 🎫 v1.5 活動與票券(RA 2026-11-20 演唱會門票)—— 觀眾剪影對舞台燈、手機燈海、票在前景;不畫可辨認的藝人
    ev_crowd:  T('現場人潮型', '舉手、手機燈海、舞台光 —— 演唱會的熱度', 'Inside the crowd at a live concert, raised hands in silhouette against stage light.'),
    ev_ticket: T('票券手持型', '手上一張票,後面是糊開的舞台燈', 'A hand holding a plain ticket up toward a blurred, glowing stage.'),
    ev_stage:  T('舞台燈光型', '整個舞台的燈光與煙霧,觀眾在前景', 'A wide view of a huge stage in coloured beams and haze, the crowd in silhouette.'),
    ev_venue:  T('場館外觀型', '上傳場館照片 → 開演前排隊的期待感', 'The same real venue at dusk, fans queueing outside, the entrance glowing.'),
    ev_fans:   T('粉絲應援型', '拿應援物、穿應援衣的歌迷(新面孔)', 'Fans with light sticks and matching shirts outside the venue at dusk.'),
    // 💅 美業
    bt_hand_result: T('手部成果型', '指尖、手勢帶出成果(美甲、手部保養)', 'A close beauty shot of the hands showing the finished work, an elegant natural gesture, soft daylight.'),
    bt_profile:     T('側臉輪廓型', '側臉看眉型、睫毛翹度最清楚', 'A close side profile from brow to chin, the finished brows and lashes reading clearly, soft daylight.'),
    bt_studio:      T('工作室氛圍', '上傳工作室照片 → 拍出店裡的質感', 'An architectural photograph of the same studio, kept exactly as it is, soft daylight, tidy and calm.'),
    // 🏥 醫美(參考韓國)
    med_hands:  T('醫師手部型', '醫師的手輕觸肌膚,不露臉也有信任感', 'The doctor\'s hand gently checking the client\'s skin in a calm clinic room, faces mostly out of frame.'),
    med_device: T('儀器細節型', '上傳儀器照片 → 拍出高級感特寫', 'The same treatment device kept exactly as it is, photographed close in a calm clinic room.'),
    med_room:   T('療程室型', '上傳療程室照片 → 韓系乾淨質感', 'An architectural photograph of the same treatment room, kept exactly as it is, soft daylight.'),
    // 🧘 課程
    co_tools: T('器材靜物型', '頌缽、瑜珈墊、蠟燭 —— 上課的器材', 'The same class tools kept exactly as they are, a calm still life in the studio, soft daylight.'),
    co_after: T('課後片刻型', '課後喝茶、聊天、放鬆的片刻', 'A quiet moment after class: students resting with tea in the studio, soft daylight.'),
    // 🔮 命理
    my_tea:   T('茶席與香型', '茶具、香、桌面的安靜氛圍', 'The same tea set and incense kept exactly as they are, a quiet still life on the reading table.'),
    my_after: T('諮詢後片刻', '諮詢完放鬆、安心的神情', 'A calm moment after a reading: the client relaxed with a cup of tea, the room softly lit.'),
    // ✈️ 旅遊(參考日本)
    tr_breakfast: T('住宿早餐型', '旅宿的早餐 / 晚餐,日系旅宿最愛拍', 'The same lodging\'s breakfast laid out by the window, morning light, the place kept real.'),
    tr_back:      T('旅人背影型', '旅人走進風景的背影', 'A traveller walking away into the same real place, soft daylight.'),
    tr_market:    T('在地市集型', '市集、小店、街邊攤的在地感', 'The same real local market or street stalls, lively but calm, natural light.'),
    // 🏭 機台
    eq_operator: T('工程師操作型', '工程師操作機台,看得出專業', 'An engineer operating the same machine, kept exactly as it is, in a clean factory.'),
    eq_qc:       T('品管檢測型', '量測、檢查細節,強調品質', 'A close quality-check moment on the same machine, kept exactly as it is.'),
    // 💻 螢幕畫面
    sc_in_use: T('有人在用型', '有人正在用你的畫面,生活感', 'A person using the same screen content on a laptop, the screen unchanged and readable.'),
    sc_multi:  T('多裝置型', '電腦 + 手機一起秀', 'The same screen content on a laptop with a phone beside it, both unchanged and readable.'),
    // ⚖️ 專業(參考國際 / 日本事務所)
    pr_meeting: T('客戶洽談型', '跟客戶討論中的自然瞬間', 'The same professional in a calm meeting with a client, faces natural, soft window light.'),
    pr_daily:   T('工作日常型', '看資料、寫字、走在辦公室', 'The same professional at work in their office, a natural unposed moment, soft window light.'),
    pr_object:  T('靈魂物件型', '鋼筆、印章、書本 —— 不露臉的質感照', 'A still life of the tools of this profession on a desk, soft window light.'),
    // 🚗 v1.2 汽車買賣與服務(中古車行、估價收購、交車)
    au_appraise: T('估價檢車型', '專員檢查車況、看里程、看輪胎 —— 專業又透明', 'A dealership staff member carefully inspecting a car for appraisal, tablet in hand, in a bright tidy showroom.'),
    au_consult:  T('車主洽談型', '跟車主坐下來談價格的自然瞬間', 'A dealership staff member talking a car owner through the price at a small table, a car softly behind.'),
    au_handover: T('交車儀式型', '鑰匙交到客人手上、車子洗得發亮', 'Car keys being handed over beside a freshly cleaned car in the showroom, a warm natural moment.'),
    au_car:      T('車輛主角型', '上傳車子照片 → 換個場景重拍這台車', 'The same car kept exactly as it is, photographed from a low three-quarter angle in a clean setting.'),
    // 🏨 v1.3 飯店住宿與婚宴
    ht_room:      T('客房實景型', '上傳客房照片 → 拍出五星飯店等你入住的樣子', 'An architectural photograph of the same hotel room, kept exactly as it is, the bed freshly made, soft daylight.'),
    ht_bath:      T('浴室細節型', '上傳浴室照片 → 浴缸、備品、毛巾的質感特寫', 'An architectural photograph of the same hotel bathroom, kept exactly as it is, fresh towels and amenities set out.'),
    ht_stay:      T('入住時光型', '房客在房間放鬆、一家人入住的片刻', 'Guests relaxing in a calm five-star hotel room, soft window light, faces partly turned.'),
    ht_breakfast: T('早餐時光型', '靠窗的早餐、自助早餐的豐盛', 'Breakfast by the window at a five-star hotel, coffee and pastries, soft morning light.'),
    wd_hall:      T('宴會廳佈置型', '上傳宴會廳照片 → 佈置成婚宴當天的樣子', 'An architectural photograph of the same banquet hall, dressed for a wedding with flowers and set tables.'),
    wd_couple:    T('新人入場型', '新人牽手入場、舉杯的那一刻(新面孔,不用真新人的臉)', 'A bride and groom walking into a hotel ballroom under warm stage light, faces partly turned.'),
    wd_table:     T('婚宴餐桌型', '花藝、餐具、菜色的婚宴桌面特寫', 'A close still life of a wedding banquet table: flowers, plates and a plated course, the hall softly lit behind.'),
    wd_night:     T('新婚之夜房型', '上傳客房照片 → 佈置成新婚之夜(玫瑰花瓣、香檳、暖光),前一晚入住隔天辦婚禮', 'The same hotel room kept as it is, dressed for a wedding night with rose petals, champagne and warm lamplight.'),
    ht_visitor:   T('訪台旅客型', '外國旅客攤開地圖、窗外台中市景,或在早餐嚐台灣味(新面孔)', 'Travellers from abroad in a calm hotel room with a city map and the skyline outside, faces partly turned.'),
    wd_bridal:    T('新娘房型', '婚禮當天早上,新娘在套房準備的畫面', 'The bride getting ready by the suite window on the wedding morning, soft daylight, faces partly turned.'),
    au_showroom: T('展間門面型', '上傳店面 / 展場照片 → 拍出整齊有氣勢的門面', 'An architectural photograph of the same dealership front, kept exactly as it is, cars lined up neatly.'),
  });

  // ── 放進各行業的分組 ─────────────────────────────────────────────
  //   [行業, 分組名(已存在就接在後面,沒有就新增一組), [新版型]]
  var GROUPS = [
    ['beauty',  '成果呈現',   ['bt_hand_result', 'bt_profile']],
    ['beauty',  '信任感',     ['bt_studio']],
    ['medical', '信任感',     ['med_hands', 'med_room']],
    ['medical', '療程細節',   ['med_device']],
    ['course',  '練習與環境', ['co_tools', 'co_after']],
    ['mystic',  '諮詢現場',   ['my_tea']],
    ['mystic',  '人與空間',   ['my_after']],
    ['travel',  '目的地',     ['tr_breakfast']],
    ['travel',  '旅途中',     ['tr_back', 'tr_market']],
    ['equip',   '實績與場域', ['eq_operator', 'eq_qc']],
    ['screen',  '裝置外框',   ['sc_multi']],
    ['screen',  '生活情境',   ['sc_in_use']],
    ['pro',     '人物',       ['pr_meeting', 'pr_daily']],
    ['pro',     '空間',       ['pr_object']],
  ];

  // 🚗 v1.2 新行業:汽車買賣與服務 —— 加進 ⓪ 選單(接在「旅遊與行程」後面)+ 自己的版型分組
  if (typeof PRODTYPE_OPTIONS !== 'undefined' && Array.isArray(PRODTYPE_OPTIONS) && !PRODTYPE_OPTIONS.some(function (o) { return o.value === 'auto'; })) {
    var _ti = PRODTYPE_OPTIONS.findIndex(function (o) { return o.value === 'travel'; });
    PRODTYPE_OPTIONS.splice(_ti >= 0 ? _ti + 1 : PRODTYPE_OPTIONS.length, 0,
      { value: 'auto', label: '汽車買賣與服務 — 中古車 / 車行 / 估價收購 / 交車' });
    var _pts = document.getElementById('prodTypeSel');
    if (_pts) delete _pts.dataset.rendered;   // 選單若已畫過,下次打開重畫
  }
  // 🏨 v1.3 飯店住宿與婚宴(接在汽車後面)
  if (typeof PRODTYPE_OPTIONS !== 'undefined' && Array.isArray(PRODTYPE_OPTIONS) && !PRODTYPE_OPTIONS.some(function (o) { return o.value === 'hotel'; })) {
    var _ai = PRODTYPE_OPTIONS.findIndex(function (o) { return o.value === 'auto'; });
    PRODTYPE_OPTIONS.splice(_ai >= 0 ? _ai + 1 : PRODTYPE_OPTIONS.length, 0,
      { value: 'hotel', label: '飯店住宿與婚宴 — 客房 / 婚宴 / 宴會廳 / 早餐' });
    var _pts2 = document.getElementById('prodTypeSel');
    if (_pts2) delete _pts2.dataset.rendered;
  }
  if (!LAYOUT_BY_PRODTYPE.hotel) LAYOUT_BY_PRODTYPE.hotel = [
    { group: '住宿', keys: ['ht_room', 'ht_bath', 'ht_stay', 'ht_breakfast', 'ht_visitor'] },
    { group: '婚宴', keys: ['wd_hall', 'wd_couple', 'wd_table', 'wd_bridal', 'wd_night'] },
  ];
  if (!LAYOUT_BY_PRODTYPE.auto) LAYOUT_BY_PRODTYPE.auto = [
    { group: '服務過程', keys: ['au_appraise', 'au_consult', 'au_handover'] },
    { group: '車與場地', keys: ['au_car', 'au_showroom'] },
  ];

  // v1.2 服務類行業:③ 情境收起只屬於「實體商品」的檔期(醫美原本的合規清單照舊,只往裡面加)
  if (typeof CONTEXT_BLOCKED_BY_PRODTYPE !== 'undefined') {
    var GOODS_ONLY = ['jp_direct', 'jp_drugstore_haul', 'duty_free', 'limited_stock', 'daily_supplement', 'unboxing'];
    ['beauty', 'medical', 'course', 'mystic', 'travel', 'equip', 'screen', 'pro', 'auto', 'hotel'].forEach(function (pt) {
      var cur = CONTEXT_BLOCKED_BY_PRODTYPE[pt] || [];
      GOODS_ONLY.forEach(function (k) { if (cur.indexOf(k) === -1) cur.push(k); });
      CONTEXT_BLOCKED_BY_PRODTYPE[pt] = cur;
    });
  }
  GROUPS.forEach(function (g) {
    var list = LAYOUT_BY_PRODTYPE[g[0]];
    if (!Array.isArray(list)) return;
    var grp = list.find(function (x) { return x.group === g[1]; });
    if (!grp) { grp = { group: g[1], keys: [] }; list.push(grp); }
    g[2].forEach(function (k) { if (LAYOUT_TEMPLATES[k] && grp.keys.indexOf(k) === -1) grp.keys.push(k); });
  });

  // 🏠🎫 v1.5 新行業:房屋買賣與租賃、活動與票券(接在飯店後面)
  [['realty', '房屋買賣與租賃 — 賣房 / 房屋代管 / 租屋 / 建案'], ['event', '活動與票券 — 演唱會 / 展演 / 市集 / 售票']].forEach(function (o, i) {
    if (typeof PRODTYPE_OPTIONS === 'undefined' || !Array.isArray(PRODTYPE_OPTIONS) || PRODTYPE_OPTIONS.some(function (x) { return x.value === o[0]; })) return;
    var at = PRODTYPE_OPTIONS.findIndex(function (x) { return x.value === (i ? 'realty' : 'hotel'); });
    PRODTYPE_OPTIONS.splice(at >= 0 ? at + 1 : PRODTYPE_OPTIONS.length, 0, { value: o[0], label: o[1] });
    var el = document.getElementById('prodTypeSel'); if (el) delete el.dataset.rendered;
  });
  LAYOUT_BY_PRODTYPE.realty = [
    { group: '物件空間', keys: ['re_room', 're_kitchen', 're_view', 're_exterior'] },
    { group: '人與生活', keys: ['re_agent', 're_handover', 're_life', 're_area'] },
  ];
  LAYOUT_BY_PRODTYPE.event = [
    { group: '現場', keys: ['ev_crowd', 'ev_stage', 'ev_fans'] },
    { group: '票與場館', keys: ['ev_ticket', 'ev_venue'] },
  ];
  if (typeof CONTEXT_BLOCKED_BY_PRODTYPE !== 'undefined') ['realty', 'event'].forEach(function (pt) {
    CONTEXT_BLOCKED_BY_PRODTYPE[pt] = ['jp_direct', 'jp_drugstore_haul', 'duty_free', 'limited_stock', 'daily_supplement', 'unboxing'];
  });

  // ✂️ v1.5 版型總盤點(RA 2026-11-20「根本不符合版型的就刪除」,以 MOZ 質感為準)
  //   ① 一張照片做不到 MOZ 質感的:多格、前後對比、條列、規格圖、大字宣言、問句 / 名片 / 預約資訊這種「以字為主」的圖
  //      (字一律由文字層後製,AI 不畫字) ② 刻意拍不精緻的:鏡子自拍
  //   ③ 依類型重排選單:服飾不給美食版 / 飛濺 / 手持;水晶養生不給美食版
  var DROP = ['before_after', 'grid_showcase', 'checklist_info', 'spec_breakdown', 'big_statement', 'beauty_before_after', 'hero_side_grid',
              'question_headline', 'booking_info', 'med_education', 'eq_spec_hero', 'sc_code_split', 'sc_feature_tile', 'pr_namecard',
              'pr_viewpoint', 'mystic_headline', 'itinerary_grid', 'mirror_selfie'];
  DROP.forEach(function (k) { delete LAYOUT_TEMPLATES[k]; });
  var GOODS = [
    { group: '', keys: ['minimal_poster'] },
    { group: '攝影棚', keys: ['white_studio'] },
    { group: '餐飲專用', keys: ['food_special'] },
    { group: '經典版式', keys: ['scene_lifestyle', 'magazine_cover', 'dramatic_splash', 'hand_hold'] },
  ];
  var WEAR = [
    { group: '', keys: ['minimal_poster'] },
    { group: '攝影棚', keys: ['white_studio'] },
    { group: '經典版式', keys: ['scene_lifestyle', 'magazine_cover'] },
  ];
  var WELL = [
    { group: '', keys: ['minimal_poster'] },
    { group: '攝影棚', keys: ['white_studio'] },
    { group: '經典版式', keys: ['scene_lifestyle', 'magazine_cover', 'hand_hold'] },
  ];
  function _clone(g) { return g.map(function (x) { return { group: x.group, keys: x.keys.slice() }; }); }
  LAYOUT_BY_PRODTYPE.physical = _clone(GOODS);
  LAYOUT_BY_PRODTYPE.physical_reshoot = _clone(GOODS);
  LAYOUT_BY_PRODTYPE.physical_use = _clone(GOODS);   // 🆕 2026-12-15
  LAYOUT_BY_PRODTYPE.apparel = _clone(WEAR);
  LAYOUT_BY_PRODTYPE.apparel_keep = _clone(WEAR);
  LAYOUT_BY_PRODTYPE.wellness = _clone(WELL);
  //  🍽🎯 v1.6 RA 11-20:餐廳客人都選成「商品實拍」+ 美食版、生存遊戲一直被擋 → 兩個行業自己一個選項
  //   餐廳與餐飲 = 菜上桌(連盤子)、店裡的光;生存遊戲 = 一律用電影劇照方式拍(過審)
  [['dining', '餐廳與餐飲 — 餐廳 / 餐酒館 / 咖啡廳 / 小吃 / 手搖飲'], ['airsoft', '生存遊戲 — 電動槍 / 瓦斯槍 / 配件 / 戰術裝備(用電影劇照的方式拍)']].forEach(function (o, i) {
    if (typeof PRODTYPE_OPTIONS === 'undefined' || !Array.isArray(PRODTYPE_OPTIONS) || PRODTYPE_OPTIONS.some(function (x) { return x.value === o[0]; })) return;
    var at = PRODTYPE_OPTIONS.findIndex(function (x) { return x.value === (i ? 'dining' : 'wellness'); });
    PRODTYPE_OPTIONS.splice(at >= 0 ? at + 1 : PRODTYPE_OPTIONS.length, 0, { value: o[0], label: o[1] });
    var el = document.getElementById('prodTypeSel'); if (el) delete el.dataset.rendered;
  });
  LAYOUT_BY_PRODTYPE.dining = [
    { group: '餐飲專用', keys: ['food_special'] },
    { group: '經典版式', keys: ['scene_lifestyle', 'magazine_cover', 'dramatic_splash', 'hand_hold'] },
    { group: '', keys: ['minimal_poster'] },
  ];
  LAYOUT_BY_PRODTYPE.airsoft = [
    { group: '電影劇照', keys: ['scene_lifestyle', 'magazine_cover', 'hand_hold'] },
    { group: '', keys: ['minimal_poster'] },
    { group: '攝影棚', keys: ['white_studio'] },
  ];
  var HIDE = DROP;
  Object.keys(LAYOUT_BY_PRODTYPE).forEach(function (pt) {
    var list = LAYOUT_BY_PRODTYPE[pt];
    if (!Array.isArray(list)) return;
    list.forEach(function (g) { if (g && Array.isArray(g.keys)) g.keys = g.keys.filter(function (k) { return HIDE.indexOf(k) === -1; }); });
  });
  //  以前選過 / 從紀錄還原成這三種 → 清成「還沒選」,客人重選一次(生成前的必選檢查會提醒)
  setInterval(function () {
    try {
      if (typeof SELECTED_LAYOUT !== 'undefined' && HIDE.indexOf(SELECTED_LAYOUT) !== -1) {
        SELECTED_LAYOUT = '';
        if (typeof _syncSteps === 'function') _syncSteps();
        console.log('[版型+] 這個版型已收起,請重選 ① 排版');
      }
    } catch (e) {}
  }, 800);

  // 選單若已畫過,讓它下次重畫(admaker 用 dataset.pt 記住畫過哪一類)
  var sel = document.getElementById('layoutSel');
  if (sel) delete sel.dataset.pt;

  console.log('[版型+] v1.5 已載入:照片版型(含汽車、飯店婚宴、房屋買賣租賃、活動票券)· 刪除 18 種做不到 MOZ 質感的版型 · 選單依類型重排');
})();

/* ═══════════════════════════════════════════════════════════════
   🗂 product-slots.js v1.0(2026-12-13)商品照分槽 —— 廣告圖與 KOL 共用同一份槽表
   病灶(RA 2026-12-13 指正):KOL 工作室有「商品照分槽」——
     選了商品呈現方式,槽名就跟著換(外包裝/內容物 → 機台·設備/加工件·成品 →
     裝置外觀/螢幕截圖 → 正面照/背面照),每個槽固定對應 [Image2] / [Image3],
     道具師再照槽名點名給 AI。
     廣告圖這邊【完全沒有槽】:21 支 JS 裡 MODE_SLOTS / 目標槽 / productRefRole 都是 0。
     後果:多視角只是「同一個商品 id 的另外幾張照片」,AI 不知道第二張是
     「同一雙的背面」還是「另一雙鞋」→ 取平均 → 兩隻鞋合成一隻(2026-12-12 老爹鞋實測)。
   做法:
     ① 槽表 MODE_SLOTS 從 kol.html 原文搬出來,【只留這一份】,兩邊都讀這支
        (跟 product-placement.js / product-size.js 同一個模式:一個檔案一個職責)
     ② role 決定它是 [Image2] 還是 [Image3](PRODUCT_ROLE_ORDER,不發明新 key)
     ③ 廣告圖挑圖時先點槽,再點照片 → 照片落進那個槽
     ④ 提示詞照槽名點名,不再靠猜角度
   ⚠️ KOL 今天不動:kol.html 還是用它自己那份,等廣告圖驗完再換它讀這支(第二階段)。
   🔩 老闆 12/14 兩句關鍵話,寫在這裡免得被改掉:
      ①「五金 AI 都亂用」—— 扣環、拉鍊頭、D 環上面常印品牌字,
         不給近拍它就畫通用款或自己編一個 logo。所以五金那格的英文
         明寫 with whatever is stamped on them。
      ②「內裡跟外裡通常設計材質是不一樣」—— 外面毛茸茸、裡面不是,
         這是常態不是例外。只給外觀,AI 會把外層材質一路畫進內袋。
   👟 穿戴那一格是這次補的(KOL 的 MODE_SLOTS 本來就沒有):
      老闆 12/13 拍板 —— 鞋子用【鞋側面 + 鞋底】,其他穿戴用【正面 + 背面】。
      要改槽名只改這一個地方,兩邊同時變。
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.ProductSlots) return;

  // ── ① 槽表(kol.html MODE_SLOTS 原文;只借用既有四個 role key,不發明新 key) ──
  //    role 只能是 packaging / contents / main / dish —— 它決定 [Image2] / [Image3] 的排序
  var MODE_SLOTS = {
    //  🪡 老闆 12/14:貼身衣物與衣服的蕾絲、車縫是設計本身 ——
    //    不給近拍,AI 會把蕾絲抹平或自己編一組花樣,那就不是客人的貨了。
    innerwear: [{ role: 'packaging', label: '正面照' },
                { role: 'contents',  label: '背面照 · 選填(肩帶/背扣會更準)' },
                { role: 'ext1',      label: '蕾絲 / 車縫近拍 · 選填' }],
    service:    [{ role: 'main', label: '成果照 · 做完的樣子' },
                { role: 'contents', label: '施作過程 · 選填' },
                { role: 'ext1', label: '設備 / 工具 · 選填' }],
    equip:      [{ role: 'main', label: '機台 / 設備' },
                { role: 'contents', label: '加工件 / 成品' },
                { role: 'ext1', label: '產線 / 廠房 · 選填' },
                { role: 'ext2', label: '加工細節 · 選填' }],
    screen:     [{ role: 'main', label: '裝置外觀 · 筆電/手機' },
                { role: 'contents', label: '螢幕截圖 · 要自己提供' },
                { role: 'ext1', label: '另一個畫面 · 選填' },
                { role: 'ext2', label: '手持使用 · 選填' }],
    pro:        [{ role: 'main', label: '情境照' },
                { role: 'contents', label: '辦公室 / 門面 · 選填' },
                { role: 'ext1', label: '團隊 / 本人 · 選填' }],
    digital:    [{ role: 'main', label: '情境照' },
                { role: 'contents', label: '介面 / 畫面 · 選填' }],
    agency:     [{ role: 'main', label: '工作情境' },
                { role: 'contents', label: '成果 / 案例 · 選填' }],
    medical:   [{ role: 'main',     label: '環境 / 診間' },
                { role: 'contents', label: '設備 / 儀器 · 做什麼療程就給哪一台' },
                { role: 'ext1',     label: '療程進行中 · 選填' }],
    course:    [{ role: 'main',     label: '上課情境' },
                { role: 'contents', label: '教室 / 場地 · 選填' },
                { role: 'ext1',     label: '教材 / 器具 · 選填' }],
    mystic:     [{ role: 'main', label: '桌面 / 牌卡' },
                { role: 'contents', label: '空間 / 場地 · 選填' },
                { role: 'ext1', label: '老師 / 師父 · 選填' }],
    travel:    [{ role: 'main',     label: '地點照 · 必須是真實地點' },
                { role: 'contents', label: '住宿 · 選填' },
                { role: 'ext1',     label: '餐食 / 交通 · 選填' }],
    wellness:   [{ role: 'main', label: '商品照' },
                { role: 'contents', label: '配戴 / 擺放照' },
                { role: 'ext1', label: '材質近拍 · 選填' }],
    //  ── 2026-12-13 老闆拍板補上的四格 ──────────────────────────
    //    這四種以前在 KOL 的表裡【沒有槽】,會掉回「外包裝 / 內容物」:
    //    等於系統問 AI「這雙鞋的外包裝長怎樣」—— 它只好亂猜,
    //    兩張照片就被取平均,生出市面上沒有的第三雙(2026-12-12 老爹鞋實測)。
    //  👟 鞋的辨識重點散在四面:側面定輪廓、鞋底是齒紋、後跟是品牌標、鞋頭看楦型。
  //    只給側面,其餘三面模型全靠編 —— 這就是老爹鞋變成兩隻黏在一起的原因。
  //    ⚠️ 四格都是選填,放幾張就送幾張;廣告圖這邊的參考圖是陣列,不像 KOL 只能到 Image3。
    //  📦 老闆 12/14:鞋盒也要有一格 —— 不給盒,AI 會自己畫一個,
    //    畫出來是別人家的盒子(跟鞋底亂編齒紋同一個病)。設選填,沒拍盒的客人不受影響。
    shoe:      [{ role: 'packaging', label: '鞋側面' },
                { role: 'contents',  label: '鞋底' },
                { role: 'ext1',      label: '後跟 · 選填' },
                { role: 'ext2',      label: '鞋頭 / 正面 · 選填' }],
    //  👜 其他穿戴(包 / 衣 / 錶 / 飾品)
    //  👜 老闆 12/14:鞋、包、衣、錶要拆開 —— 它們要看的面根本不一樣。
    //    包:內裡跟五金是決定買不買的關鍵,只給正面背面等於沒講
    //  👜 手提 / 後背 / 腰包 / 小廢包【不另外分類】——
    //    它們差的只有「哪一根帶子」跟「怎麼背」,五格就蓋得住,拆四種只會讓選單變長。
    //    ★ 內裡那格很重要:老闆舉的例子 —— 背包外面毛茸茸、裡面不是。
    //      只給外觀,AI 會把毛茸茸一路畫進袋內。
    bag:       [{ role: 'packaging', label: '正面' },
                { role: 'contents',  label: '背面 · 連背帶 / 腰帶那一面' },
                { role: 'ext1',      label: '內裡 / 隔層 · 選填(外面跟裡面材質不同就一定要給)' }],
    //    錶:錶面、錶帶、錶冠是三個不同的買點
    watch:     [{ role: 'packaging', label: '錶面' },
                { role: 'contents',  label: '錶帶' }],
    //    wear 留著當通用退路:認不出是鞋/包/錶的穿戴類才用
    wear:      [{ role: 'packaging', label: '正面' },
                { role: 'contents',  label: '背面' },
                { role: 'ext1',      label: '材質近拍 · 選填' }],
    //  💄 手持小物:正面看不到成分與容量,那些字客人最在意
    held:       [{ role: 'packaging', label: '瓶身正面' },
                { role: 'contents', label: '成分標示 / 背標' },
                { role: 'ext1', label: '握在手上的大小 · 選填' }],
    //  🛋 主角大物:整台的比例 + 近看的材質,兩個都給才不會糊
    //  🧩 2026-12-16 老闆:「槽只能一件事,額外的都用＋補」。桑拿機中的就是這兩格:
    //    「把手 / 面板 / 材質」一格叫三件事,AI 去發明沒有的把手;「擺在空間裡」寫死 room。
    //    現在固定槽只留正面全貌 + 場景,面板 / 把手 / 材質 / 側面 / 背面 一律用下面的「＋」一次加一個。
    hero:       [{ role: 'packaging', label: '正面全貌' },
                { role: 'ext1', label: '擺在場景裡 · 選填' }],
    //  🖐 操作示範:光有商品不知道怎麼用,光有手不知道是什麼
    demo:       [{ role: 'packaging', label: '商品本體' },
                { role: 'contents', label: '使用中的樣子' },
                { role: 'ext1', label: '使用後的效果 · 選填' }],
    //  🍱 包裝商品維持原樣(本來就對,不動)
    packaged:  [{ role: 'packaging', label: '外包裝 · 沒開封、飽滿的樣子' },
                { role: 'contents',  label: '內容物 · 倒出來' },
                { role: 'ext1',      label: '單片特寫 · 選填' },
                { role: 'ext2',      label: '吃到一半 · 包裝乾扁的樣子 · 選填' }],
    dish:       [{ role: 'dish', label: '成品照' },
                { role: 'contents', label: '整桌 / 另一道 · 選填' },
                { role: 'ext1', label: '食材 · 選填' }],
    //  ── 2026-12-13 廣告圖 ⓪ 有、KOL 槽表沒有的 8 類(老闆 12/13 點出:請請餐廳就卡在這) ──
    //    這些以前全部掉回「外包裝 / 內容物」或只有一格,等於拍餐廳只給一盤菜、
    //    拍飯店只給一張房間 —— 畫面要的空間感模型只能自己編。
    //  🍽 餐廳:一盤菜撐不起一支廣告,店裡長什麼樣才是客人要看的
    dining:    [{ role: 'dish',     label: '招牌菜 · 已上桌的樣子' },
                { role: 'contents', label: '店內環境 · 座位 / 吧台' },
                { role: 'ext1',     label: '門面 / 招牌 · 選填' },
                { role: 'ext2',     label: '包廂 / 另一區 · 選填' }],
    //  👗 服飾穿搭:跟穿戴同一組
    apparel:   [{ role: 'packaging', label: '正面' },
                { role: 'contents',  label: '背面' },
                { role: 'ext1',      label: '布料 / 車縫近拍 · 選填' },
                { role: 'ext2',      label: '穿在身上 · 選填' }],
    //  💅 美業:成果在細節,但客人也在看是什麼樣的店
    beauty:    [{ role: 'packaging', label: '成果特寫 · 做完的樣子' },
                { role: 'contents',  label: '施作環境 · 店內' },
                { role: 'ext1',      label: '設備 / 工具 · 選填' }],
    //  🔫 生存遊戲:配件單看認不出來,要看裝在槍上(product-placement.js 已有 Red hammer 那套知識)
    airsoft:    [{ role: 'packaging', label: '商品本體' },
                { role: 'contents', label: '裝在槍上的樣子' },
                { role: 'ext1', label: '做工 / 刻字細節 · 選填' }],
    //  🚗 汽車:外觀賣型,內裝賣質感,兩張都要
    auto:      [{ role: 'packaging', label: '車身外觀' },
                { role: 'contents',  label: '內裝 · 座艙' },
                { role: 'ext1',      label: '後廂 / 空間 · 選填' },
                { role: 'ext2',      label: '輪圈 / 車燈細節 · 選填' }],
    //  🏨 飯店:房間 + 公共空間,只有房間會像租屋廣告
    hotel:     [{ role: 'packaging', label: '房間' },
                { role: 'contents',  label: '衛浴' },
                { role: 'ext1',      label: '大廳 / 公共空間 · 選填' },
                { role: 'ext2',      label: '外觀 · 選填' },
                { role: 'ext3',      label: '早餐 / 餐廳 · 選填' }],
    //  🏠 房地產:外觀定位置,室內定價值
    realty:    [{ role: 'packaging', label: '建物外觀' },
                { role: 'contents',  label: '客廳 / 主空間' },
                { role: 'ext1',      label: '臥室 · 選填' },
                { role: 'ext2',      label: '廚房 / 衛浴 · 選填' },
                { role: 'ext3',      label: '公設 / 中庭 · 選填' }],
    //  🎪 活動:現場的氣氛 + 主視覺
    event:      [{ role: 'packaging', label: '活動現場' },
                { role: 'contents', label: '主視覺 / 舞台' },
                { role: 'ext1', label: '入口 / 報到 · 選填' },
                { role: 'ext2', label: '人潮 · 選填' }],
    //  ══ 2026-12-14 C 組:老闆點名要先列好的後續類型 ══════════════
    //    原則一樣:商品有幾面是「看不到就會被編出來」的,就給幾格。
    //    必填只給【非給不可】的;其餘一律選填,免得客人被退回自動。
    //  💊 保健品:客人想知道是錠還是膠囊,光看瓶身看不出來
    supplement: [{ role: 'packaging', label: '瓶身正面' },
                { role: 'contents', label: '營養標示 / 成分表' },
                { role: 'ext1', label: '錠劑 / 膠囊本體 · 選填' },
                { role: 'ext2', label: '每日份量 · 選填' }],
  //  💄 美妝賣的是質地,不是成分表 —— Image3 給膏體塗開的樣子
    beautyprod: [{ role: 'packaging', label: '瓶身 / 管身' },
                { role: 'contents', label: '質地 · 膏體塗開的樣子' },
                { role: 'ext1', label: '塗在肌膚上 · 選填' }],
    perfume:    [{ role: 'packaging', label: '瓶身' },
                { role: 'contents', label: '噴頭 / 瓶蓋細節 · 選填' },
                { role: 'ext1', label: '香調意象 · 選填' }],
    tech:       [{ role: 'packaging', label: '本體正面' },
                { role: 'contents', label: '接口' },
                { role: 'ext1', label: '背面 · 選填' },
                { role: 'ext2', label: '使用中 · 選填' }],
    jewelry:    [{ role: 'packaging', label: '主石 / 正面特寫' },
                { role: 'contents', label: '配戴在身上' },
                { role: 'ext1', label: '側面 · 選填' }],
    liquor:     [{ role: 'packaging', label: '瓶身' },
                { role: 'contents', label: '倒進杯中的酒液' },
                { role: 'ext1', label: '酒標近拍 · 選填' }],
    tea:        [{ role: 'packaging', label: '包裝' },
                { role: 'contents', label: '茶湯 / 沖煮' },
                { role: 'ext1', label: '原葉 / 原豆 · 選填' }],
    produce:    [{ role: 'packaging', label: '原貌' },
                { role: 'contents', label: '處理後 / 入菜' },
                { role: 'ext1', label: '產地 / 田間 · 選填' }],
    tools:      [{ role: 'packaging', label: '工具本體' },
                { role: 'contents', label: '使用中' },
                { role: 'ext1', label: '配件 / 刀頭 · 選填' }],
    pet:        [{ role: 'packaging', label: '商品' },
                { role: 'contents', label: '寵物在用' },
                { role: 'ext1', label: '尺寸對照 · 選填' }],
    baby:       [{ role: 'packaging', label: '商品' },
                { role: 'contents', label: '使用情境' },
                { role: 'ext1', label: '材質近拍 · 選填' }],
    carpart:    [{ role: 'packaging', label: '零件本體' },
                { role: 'contents', label: '裝在車上' },
                { role: 'ext1', label: '做工 / 細節 · 選填' }],
    construction: [{ role: 'main', label: '完工' },
                { role: 'contents', label: '施工中 · 選填' },
                { role: 'ext1', label: '施工前 · 選填' },
                { role: 'ext2', label: '建材 / 細節 · 選填' }],
    repair:     [{ role: 'main', label: '作業中' },
                { role: 'contents', label: '完成 · 選填' },
                { role: 'ext1', label: '故障處 · 選填' },
                { role: 'ext2', label: '工具 / 廠房 · 選填' }],
    cleaning:   [{ role: 'main', label: '現場' },
                { role: 'contents', label: '人員作業 · 選填' },
                { role: 'ext1', label: '完成後 · 選填' },
                { role: 'ext2', label: '設備 / 機具 · 選填' }],
    photo:      [{ role: 'main', label: '作品' },
                { role: 'contents', label: '拍攝現場 · 選填' },
                { role: 'ext1', label: '器材 · 選填' }],
    drink:      [{ role: 'dish', label: '杯裝成品' },
                { role: 'contents', label: '店面 / 吧台 · 選填' },
                { role: 'ext1', label: '製作過程 · 選填' },
                { role: 'ext2', label: '菜單 / 品項 · 選填' }],
    gym:       [{ role: 'main',      label: '器材' },
                { role: 'contents',  label: '空間 · 選填' },
                { role: 'ext1',      label: '更衣室 / 淋浴 · 選填' }],
    temple:     [{ role: 'main', label: '主祀神像 / 正殿' },
                { role: 'contents', label: '參拜情境 · 選填' },
                { role: 'ext1', label: '廟宇外觀 · 選填' },
                { role: 'ext2', label: '文物 / 匾額 · 選填' }],
    retail:     [{ role: 'main', label: '陳列' },
                { role: 'contents', label: '門面 · 選填' },
                { role: 'ext1', label: '熱銷商品 · 選填' }],
    game:       [{ role: 'main', label: '遊戲畫面' },
                { role: 'contents', label: '角色 / 主視覺 · 選填' },
                { role: 'ext1', label: 'UI / 介面 · 選填' },
                { role: 'ext2', label: '場景 · 選填' }],
    download:   [{ role: 'main', label: '字樣 / 樣張' },
                { role: 'contents', label: '用在哪的情境 · 選填' },
                { role: 'ext1', label: '字重 / 字族 · 選填' }],
    secondhand: [{ role: 'packaging', label: '商品' },
                { role: 'contents', label: '細節 / 瑕疵' },
                { role: 'ext1', label: '配件 / 盒裝 · 選填' }],
  };

  // ── 商品呈現方式下拉(跟 kol.html PRODUCT_MODE_OPTS 同一份,順序與字也一樣) ──
  //    ⚠️ 老闆 12/14 指正:KOL 本來就有「自動 · 依商品判斷」這一項,
  //      廣告圖這邊也要有 —— 不要逼客人一定要選一個類型。
  //      自動 = 靠商品名判斷,判斷不出來就【不顯示槽】,整條回到今天以前的行為。
  var MODE_OPTS = [
    { v: '', label: '自動 · 依商品判斷' },
    { grp: '實體商品', opts: [
      { v: 'held',      label: '手持小物(口紅 / 保健品 / 小瓶罐)' },
      { v: 'packaged',  label: '包裝商品(海苔 / 零食 / 盒裝)' },
      { v: 'dish',      label: '盛盤食物(料理 / 飲品)' },
      { v: 'shoe',      label: '鞋(球鞋 / 靴 / 涼鞋)' },
      { v: 'bag',       label: '包款(後背 / 托特 / 側背 / 皮夾)' },
      { v: 'watch',     label: '錶' },
      { v: 'wear',      label: '其他穿戴(認不出來的)' },
      { v: 'innerwear', label: '貼身衣物(內衣 / 內褲 / 塑身衣)' },
      { v: 'hero',      label: '主角大物(家具 / 家電 / 大型品)' },
      { v: 'demo',      label: '操作示範(噴霧 / 上妝 / 烹調 / 安裝)' },
      { v: 'supplement',label: '保健食品 / 營養品' },
      { v: 'beautyprod',label: '美妝保養(看質地)' },
      { v: 'perfume',   label: '香水' },
      { v: 'tech',      label: '3C / 配件' },
      { v: 'jewelry',   label: '珠寶 / 精品' },
      { v: 'liquor',    label: '酒類' },
      { v: 'tea',       label: '茶葉 / 咖啡豆' },
      { v: 'produce',   label: '農產 / 生鮮' },
      { v: 'tools',     label: '五金工具' },
      { v: 'pet',       label: '寵物用品' },
      { v: 'baby',      label: '母嬰用品' },
      { v: 'carpart',   label: '汽機車精品 / 改裝' },
      { v: 'secondhand',label: '二手 / 選物' },
    ] },
    { grp: '服務・成果', opts: [
      { v: 'service', label: '服務成果(美睫 / 美甲 / 美髮 / 健身)' },
      { v: 'beauty',  label: '美業(店內施作)' },
      { v: 'equip',   label: '設備製程(CNC / 半導體 / 工廠加工)' },
      { v: 'screen',  label: '螢幕成果(軟體 / 網站 / 後台畫面)' },
      { v: 'pro',     label: '專業服務(律師 / 醫生 / 商標專利)' },
      { v: 'digital', label: '其他數位服務(訂閱 / 會員)' },
      { v: 'agency',  label: '行銷代操 / 系統服務' },
      { v: 'construction', label: '工程 / 裝修' },
      { v: 'repair',  label: '維修 / 保養' },
      { v: 'cleaning',label: '清潔 / 搬家' },
      { v: 'photo',   label: '攝影 / 婚攝' },
    ] },
    { grp: '店面・空間', opts: [
      { v: 'dining', label: '餐飲 / 餐廳' },
      { v: 'hotel',  label: '飯店 / 民宿' },
      { v: 'realty', label: '房地產' },
      { v: 'event',  label: '活動 / 展覽' },
      { v: 'drink',  label: '手搖 / 咖啡' },
      { v: 'gym',    label: '健身房 / 場館' },
      { v: 'temple', label: '廟宇 / 宗教' },
      { v: 'retail', label: '零售店面 / 選物店' },
    ] },
    { grp: '受法規管的行業', opts: [
      { v: 'medical',  label: '醫美診所' },
      { v: 'course',   label: '課程與體驗' },
      { v: 'mystic',   label: '命理占卜' },
      { v: 'travel',   label: '旅遊行程' },
      { v: 'wellness', label: '養生能量商品' },
    ] },
    { grp: '其他', opts: [
      { v: 'airsoft', label: '生存遊戲' },
      { v: 'auto',    label: '汽車' },
      { v: 'apparel', label: '服飾穿搭' },
      { v: 'game',    label: '遊戲' },
      { v: 'download',label: '數位下載(字型 / 音樂 / 素材)' },
    ] },
  ];
  // ── 🎚 一般版 / 進階版(老闆 12/14) ────────────────────────────
  //    老闆:「這就不是懶人做法了,是請客人自己去找參考圖丟進來 ——
  //          應該算是進階版本,後續可以在 Brand OS、KOL 數字人有一個滑鈕。」
  //    一般版(預設)= 懶人:不顯示分槽,系統自己挑參考圖、不跟 AI 講哪張是哪一面。
  //      不會講錯,但每次挑到的不一定一樣。這條跟今天以前的行為完全相同。
  //    進階版 = 客人自己把照片放進有名字的槽,AI 才知道第二張是哪一面。
  //    ⚠️ 預設一定要是一般版 —— 廣告圖的賣點就是「懶人」,
  //      開進階是客人主動要精準,不是我們強迫他做功課。
  var _adv = {};  var _swAdv = null;  var _mat = {}; var MAT = { '毛絨 / 毛茸茸': 'brushed plush pile', '絨布': 'velvet', '棉': 'cotton', '針織': 'knit', '牛仔': 'denim', '皮革': 'smooth leather', '鹿皮 / 麂皮': 'suede', '尼龍': 'nylon', '帆布': 'canvas', '網布': 'mesh', '橡膠': 'rubber', '矽膠': 'silicone', '金屬': 'brushed metal', '塑膠': 'moulded plastic', '玻璃': 'glass', '陶瓷': 'glazed ceramic', '木': 'wood', '紙 / 卡紙': 'printed card', '壓克力': 'acrylic' }; function matOf(role) { try { return (_mat[prodKey()] || {})[role] || ''; } catch (e) { return ''; } } function setMat(role, v) { try { var k = prodKey(); if (!_mat[k]) _mat[k] = {}; _mat[k][role] = v || ''; } catch (e) {} }
  function advanced(v) {
    var k = prodKey();
    if (v === undefined) return !!_adv[k];
    var _was = !!_adv[k]; _adv[k] = !!v; _target = ''; if (_adv[k]) { try { _target = _firstEmpty(); } catch (e) {} } _swAdv = _was; paint(); _swAdv = null; var _on = !!_adv[k]; setTimeout(function () { try { var kn = document.getElementById('psKnob'), tr = document.getElementById('psTrack'); if (kn) kn.style.left = _on ? '20px' : '2px'; if (tr) tr.style.background = _on ? '#7C6DFA' : 'rgba(255,255,255,0.16)'; } catch (e) {} }, 20);
  }

  // ── ➕ 外包裝是「按需要才加」的一格(老闆 12/14) ──────────────
  //    老闆:「外盒不是必備,都是有做開箱才需要。可以做一個 + 新增外包裝,
  //          只要超出參考圖數量就跟他說不能再新增。」
  //    為什麼不寫死在槽表:槽擺在那裡就是在暗示「你應該填」——
  //      不做開箱的客人看到「外盒」會以為自己少拍了東西。
  //    ⚠️ MAX_REFS 是【含主圖】的總張數。gpt-image-2 官方沒有公開硬上限,
  //      6 是照 KOL 那邊的商品額度(MAX_PRODUCT_REFS = 6)抓的保守值。
  //      之後實測得出真正的上限,改這一個數字就好。
  //  📐 兩邊的參考圖上限【不一樣】(老闆 12/14:KOL 走 Seedance 2.0 比較嚴格)
  //    ad  = 廣告圖(gpt-image-2):官方沒公開硬上限,6 是保守值,含主圖
  //    kol = KOL 影片(Seedance 2.0):比 2.5 嚴格。4 是我先放的保守值 ——
  //          ⚠️ 真正的數字只有老闆手上有,她給了就改這一個地方。
  //    槽表是共用的,上限各自管:額度不夠時【必填的先進去,選填的從後面砍】。
  var MAX_REFS_BY = { ad: 6, kol: 6 };
  var MAX_REFS = MAX_REFS_BY.ad;
  function maxRefs(platform) { return MAX_REFS_BY[platform] || MAX_REFS_BY.ad; }
  //  照平台額度裁切:必填留著,選填從最後一個開始砍
  function fit(slots, platform) {
    var cap = maxRefs(platform) - 1;          // -1 = 主圖
    if (slots.length <= cap) return slots.slice();
    var req = slots.filter(function (x) { return !isOptional(x.label); });
    var opt = slots.filter(function (x) { return isOptional(x.label); });
    var room = Math.max(0, cap - req.length);
    return req.concat(opt.slice(0, room));
  }
  //  📦 老闆 12/14:外包裝要分兩種 ——
  //    ① 商品外盒:保養品、口紅自己的零售盒 → 賣的是精品感、貨架感
  //    ② 寄貨包材:牛皮紙箱、破壞袋、宅配箱 → 賣的是「收到包裹那一刻」,
  //       而且很多品牌會把自己的 logo 印在上面。
  //    不給寄貨包材,AI 就畫一個沒有品牌的素面紙箱,或自己編一個 logo 上去。
  //    兩種可以同時加(各一格),都算進 MAX_REFS。
  var EXTRA_KINDS = {
    box:  '商品外盒 · 做開箱才要',
    ship: '寄貨包材 · 紙箱 / 破壞袋 / 牛皮袋',
    //  🧩 2026-12-16 老闆:「槽只能一件事,額外的都用＋補」—— 零件一次加一個,一個只叫一件事。
    //    ⚠️ 標籤要含「選填」(加了沒放照片不擋生成);每個標籤都要在下面 EN 有一句。
    panel:    '面板近拍 · 選填',
    handle:   '把手近拍 · 選填',
    material: '材質近拍 · 選填',
    side:     '側面 · 選填',
    back:     '背面 · 選填',
    hardware: '五金近拍 · 選填',
    strap:    '背帶近拍 · 選填',
    carry:    '背在身上 · 選填',
    clasp:    '扣環近拍 · 選填',
    crown:    '錶冠近拍 · 選填',
    wrist:    '戴在手上 · 選填',
  };
  //  每一類商品有哪些「＋」可以加(box / ship 每類都有,不在這裡)
  var ADDON_BY_MODE = {
    hero:    ['panel', 'handle', 'material', 'side', 'back'],
    bag:     ['hardware', 'strap', 'carry'],
    watch:   ['clasp', 'crown', 'wrist', 'side'],
    jewelry: ['clasp'],
    wear:    ['hardware'],
  };
  function addonKinds(mode) { return ['box', 'ship'].concat(ADDON_BY_MODE[mode] || []); }
  var _extra = {};
  function allowedExtras(mode) { var ok = addonKinds(mode); return extras().filter(function (x) { return ok.indexOf(x.kind) >= 0; }); }
  function extras() { var k = prodKey(); return _extra[k] || (_extra[k] = []); }
  function addExtra(kind) {
    kind = EXTRA_KINDS[kind] ? kind : 'box';
    var e = extras();
    if (e.some(function (x) { return x.kind === kind; })) { alert('「' + EXTRA_KINDS[kind].split(' · ')[0] + '」已經加過了。'); return; }
    var pt = ''; try { pt = (document.getElementById('prodTypeSel') || {}).value || ''; } catch (err) {}
    if (addonKinds(modeOf(pt, curProd())).indexOf(kind) < 0) return;
    var now = slotsFor(pt, curProd()).length + 1;        // +1 = 主圖
    if (now >= MAX_REFS) {
      alert('參考圖已經到上限了(' + MAX_REFS + ' 張,含主圖)。\n\n要再加的話,先把下面某一格的照片移除。');
      return;
    }
    e.push({ role: kind === 'ship' ? 'extra2' : kind === 'box' ? 'extra1' : 'x_' + kind, kind: kind, label: EXTRA_KINDS[kind] });
    paint();
  }
  function dropExtra(kind) {
    var e = extras();
    var i = kind ? e.map(function (x) { return x.kind; }).indexOf(kind) : e.length - 1;
    if (i >= 0) { clearPick(e[i].role); e.splice(i, 1); paint(); }
  }

  //  客人自己選的(按品牌＋商品記,跟 KOL 的 productModeOverride 同一個做法)
  var _modeOv = {};
  function modeOverride(v) { if (v === undefined) return _modeOv[prodKey()] || ''; _modeOv[prodKey()] = v; _target = ''; paint(); }

  // role → 排序(packaging / dish / main = Image2,contents = Image3)
  var PRODUCT_ROLE_ORDER = { packaging: 0, dish: 0, main: 0, contents: 1, ext1: 2, ext2: 3, ext3: 4, extra1: 8, extra2: 9 };
  var _xOrd = { panel: 10, handle: 11, material: 12, side: 13, back: 14, hardware: 15, strap: 16, carry: 17, clasp: 18, crown: 19, wrist: 20 };
  function ord(r) { r = String(r || ''); if (PRODUCT_ROLE_ORDER[r] !== undefined) return PRODUCT_ROLE_ORDER[r]; return r.indexOf('x_') === 0 ? (_xOrd[r.slice(2)] || 30) : 0; }
  //  ⚠️ ext1 / ext2 只有廣告圖用得到 —— 它的參考圖是陣列,想放幾張就幾張。
  //    KOL 那條線只吃到 Image3,所以 KOL 的模式不要用這兩個 role。

  // ── ② 廣告圖 ⓪「我要拍的是什麼」→ 槽表的鍵 ──
  //    ⚠️ 名稱一樣的直接對上(equip/screen/pro/medical/course/mystic/travel/wellness)。
  //    實體商品那幾類沒有自己的槽,靠「📦 擺放方式」分:穿戴 → wear,其餘走預設。
  function modeOf(prodType, prod) {
    //  ① 客人自己選了 → 尊重他選的(跟 KOL 一樣:自動時才去猜)
    var ov = modeOverride();
    if (ov && MODE_SLOTS[ov]) return ov;
    if (ov === '__auto__') return '';
    var t = String(prodType || '').trim();
    if (MODE_SLOTS[t]) return t;
    if (t === 'service') return 'service';
    // 實體商品:看擺放方式
    var place = '';
    try {
      if (window.ProductPlace && typeof window.ProductPlace.sizeOf === 'function') {
        place = String((prod && (prod.placement || prod.place)) || '').trim();
      }
    } catch (e) {}
    if (!place) { try { place = String((prod && prod.placement) || '').trim(); } catch (e) {} }
    //  擺放方式 → 槽(跟 product-placement.js 的 8 個代號對上)
    if (place === 'wear')    return isShoe(prod) ? 'shoe'
                                  : isBag(prod)   ? 'bag'
                                  : isWatch(prod) ? 'watch'
                                  : isCloth(prod) ? 'apparel' : 'wear';
    if (place === 'service') return 'service';
    if (place === 'tip' || place === 'palm')  return 'held';
    if (place === 'floor' || place === 'large' || place === 'flat') return 'hero';
    if (place === 'table')   return 'packaged';
    //  👟 沒設擺放方式,但商品名看得出是鞋 → 一樣給鞋的槽(跟 kol-product.js resolveMode 同一個做法:靠商品名自動認)
    //  沒設擺放方式也靠商品名救(跟 kol-product.js resolveMode 同一個做法)
    if (isShoe(prod))  return 'shoe';
    if (isBag(prod))   return 'bag';
    if (isWatch(prod)) return 'watch';
    if (isCloth(prod)) return 'apparel';
    if (/項鍊|手鍊|戒指|耳環|飾品|珠寶|necklace|ring|earring/i.test(pname(prod))) return 'jewelry';
    return '';   // 真的認不出來 → 走預設槽
  }

  //  商品名含鞋/靴/sneaker/boot → 當鞋處理(客人沒選擺放方式也救得回來)
  function pname(prod) { try { return String((prod && (prod.name || prod.prodName)) || ''); } catch (e) { return ''; } }
  function isShoe(prod)  { return /鞋|靴|sneaker|boot|shoe/i.test(pname(prod)); }
  function isBag(prod)   { return /包(?!裝)|袋(?!裝)|背包|後背|托特|肩背|側背|錢包|皮夾|bag|tote|backpack|purse|wallet/i.test(pname(prod)); }
  function isWatch(prod) { return /錶|表(?!面處理)|watch/i.test(pname(prod)); }
  function isCloth(prod) { return /衣|褲|裙|外套|襯衫|T恤|上衣|洋裝|夾克|shirt|jacket|dress|pants/i.test(pname(prod)); }

  //  預設槽(跟 kol.html productSlots() 的 fallback 一字不差:外包裝 + 內容物)
  function defaultSlots() {
    return [{ role: 'packaging', label: '外包裝 / 主視角' },
            { role: 'contents',  label: '內容物 / 另一面 · 選填' }];
  }

  function slotsFor(prodType, prod) {
    var m = modeOf(prodType, prod);
    var s = MODE_SLOTS[m];
    if (s) return s.slice().concat(allowedExtras(m));
    //  自動但認不出來 → 【不給槽】。硬塞「外包裝 / 內容物」就是今天老闆抓到的那個病:
    //  叫客人去找一張鞋子的外包裝照。沒把握就不要問,整條回到舊行為。
    return modeOverride() ? defaultSlots().slice().concat(allowedExtras('')) : [];
  }

  // ── ③ 這一張照片放在哪一槽(存在記憶體,跟著商品走) ──
  //    key = subId/prodId,值 = { role: assetIdOrIndex }
  var _slotPick = {};
  function prodKey() {
    try {
      var S = window.S || {};
      return (S.subId || '') + '/' + ((S.prod && S.prod.id) || '');
    } catch (e) { return ''; }
  }
  function picks() {
    var k = prodKey();
    if (!_slotPick[k]) _slotPick[k] = {};
    return _slotPick[k];
  }
  function setPick(role, photoIndex) {
    var p = picks();
    // 同一張不能占兩格
    Object.keys(p).forEach(function (r) { if (p[r] === photoIndex && r !== role) delete p[r]; });
    p[role] = photoIndex;
  }
  function clearPick(role) { delete picks()[role]; }

  var _target = '';            // 目前的目標槽
  function target(prodType, prod) {
    var s = slotsFor(prodType, prod);
    var roles = s.map(function (x) { return x.role; });
    if (_target && roles.indexOf(_target) !== -1) return _target;
    return '';
  }
  function setTarget(role) { _target = role; paint(); }  function pick(role) { _target = role; paint(); try { var old = document.getElementById('psPick'); if (old && old.parentNode) old.parentNode.removeChild(old); var photos = (window.S && window.S.photos) || []; if (!photos.length) return; var k = prodKey(); var mine = [], rest = []; photos.forEach(function (p, i) { var ids = (p && p.productIds) || []; ((Array.isArray(ids) && ids.indexOf(k) !== -1) ? mine : rest).push(i); }); var order = mine.concat(rest).filter(function (ix) { try { if (ix === (window.S || {}).selPhoto) return false; var _pk = picks(); for (var _r in _pk) { if (_r !== role && _pk[_r] === ix) return false; } } catch (e) {} return true; }); /* 🚫 2026-12-19 同一張不能送兩次:主圖 + 已放在別格的照片不給選 */ var pt = ''; try { pt = (document.getElementById('prodTypeSel') || {}).value || ''; } catch (e) {} var lab = ''; slotsFor(pt, curProd()).forEach(function (x) { if (x.role === role) lab = x.label; }); var cell = function (i) { var p = photos[i] || {}; var u = p.thumb || p.src || p.hiRes || ''; var own = mine.indexOf(i) !== -1; return '<div onclick="ProductSlots.put(\'' + role + '\',' + i + ')" style="position:relative;width:88px;height:88px;border-radius:8px;overflow:hidden;cursor:pointer;border:1.5px solid ' + (own ? 'rgba(109,250,194,0.55)' : 'rgba(255,255,255,0.12)') + ';background:#14121f;">' + '<img src="' + u + '" style="width:100%;height:100%;object-fit:cover;">' + (p.angle ? '<div style="position:absolute;left:0;right:0;bottom:0;font-size:9px;padding:2px 4px;background:rgba(0,0,0,0.62);color:#6dfac2;">' + p.angle + '</div>' : '') + '</div>'; }; var box = document.createElement('div'); box.id = 'psPick'; box.setAttribute('style', 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:99999;background:rgba(6,5,14,0.84);display:flex;align-items:center;justify-content:center;padding:20px;'); box.onclick = function (ev) { if (ev.target === box && box.parentNode) box.parentNode.removeChild(box); }; box.innerHTML = '<div style="max-width:720px;max-height:80vh;overflow:auto;background:#0e0c18;border:1px solid rgba(124,109,250,0.35);border-radius:14px;padding:16px 18px;">' + '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;"><div style="font-size:13.5px;font-weight:800;color:#E8DCFF;">挑一張放進「' + lab + '」</div>' + '<div onclick="ProductSlots.closePick()" style="cursor:pointer;font-size:12px;color:var(--t3);padding:4px 8px;">關閉</div></div>' + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">' + '<span style="font-size:10.5px;color:var(--t3);white-space:nowrap;">這一格的材質</span>' + '<select onchange="ProductSlots.setMat(\'' + role + '\', this.value)" style="flex:1;padding:6px 8px;border-radius:7px;border:1px solid rgba(124,109,250,0.3);background:rgba(20,16,38,0.9);color:#E8DCFF;font-size:11.5px;font-family:inherit;cursor:pointer;">' + '<option value="">不指定</option>' + Object.keys(MAT).map(function (q) { return '<option value="' + q + '"' + (matOf(role) === q ? ' selected' : '') + '>' + q + '</option>'; }).join('') + '</select></div>' + '<div style="font-size:10.5px;color:var(--t3);margin-bottom:10px;">綠框 = 已挂在這個商品底下的照片，排在前面</div>' + '<div style="display:flex;flex-wrap:wrap;gap:8px;">' + order.map(cell).join('') + '</div></div>'; document.body.appendChild(box); } catch (e) { console.warn('[分槽] 挑圖彈窗跳過:', e.message); } }  function closePick() { try { var m = document.getElementById('psPick'); if (m && m.parentNode) m.parentNode.removeChild(m); } catch (e) {} }  function put(role, i) { try { if (i === (window.S || {}).selPhoto) { alert('這張已經是主圖了,不能再放進參考格(同一張圖不能送兩次)。'); return; } var _pk2 = picks(); for (var _r2 in _pk2) { if (_r2 !== role && _pk2[_r2] === i) { alert('這張已經放在別的格子了,同一張圖不能送兩次。'); return; } } } catch (e) {} setPick(role, i); _target = ''; try { _target = _firstEmpty(); } catch (e) {} closePick(); paint(); }  function _firstEmpty() { var pt = ''; try { pt = (document.getElementById('prodTypeSel') || {}).value || ''; } catch (e) {} var s = slotsFor(pt, curProd()).slice().sort(function (a, b) { return ord(a.role) - ord(b.role); }); var pk = picks(); for (var i = 0; i < s.length; i++) { if (typeof pk[s[i].role] !== 'number') return s[i].role; } return ''; }  (function hookKol() { try { if (typeof window.composeSeedancePrompt !== 'function') { setTimeout(hookKol, 600); return; } if (window.composeSeedancePrompt.__slots) return; var _o = window.composeSeedancePrompt; var f = function () { var p = _o.apply(this, arguments); try { if (typeof p === 'string' && p) { var urls = (typeof window.orderedProductUrls === 'function') ? (window.orderedProductUrls() || []) : []; if (urls.length >= 3) { var sl = (typeof window.productSlots === 'function') ? (window.productSlots() || []) : []; var by = {}; sl.forEach(function (x) { by[x.role] = x.label; }); var R = (window.S && window.S.productRefRole) || {}; var lb = urls.map(function (u) { return { label: by[R[u]] || '', angle: '' }; }); var line = nameLinesFrom(lb, true).replace('Image 1 is the view the finished photograph keeps; ', ''); if (line) { p = line + p; console.log('[分槽] KOL 提示詞照槽名點名:', urls.length, '張'); } } } } catch (e) { console.warn('[分槽] KOL 點名跳過:', e.message); } return p; }; f.__slots = 1; window.composeSeedancePrompt = f; } catch (e) {} })();

  // ── ④ 給多視角用:照 role 排序回傳已選的照片 index ──
  //    回 [{ index, role, label }],Image1 = 主圖(不在這裡),Image2 起算
  //  ── 沒填好就退回自動(老闆 12/14 拍板) ──────────────────────
  //    老闆:「只要沒填好槽,應該都要把他退回自動,並且加警語給客戶。」
  //    為什麼:半套的槽比沒有槽更危險 —— 填了鞋側面、沒填鞋底,
  //      提示詞只講一面,AI 以為另一面隨便它發揮,結果跟沒分槽一樣爛,
  //      但我們還白白讓客人花了時間去點。
  //    ★ 標「選填 / 可不放」的不算必填;其餘都算。
  //  ⚠️ 老闆 12/14:外盒一律不是必備 —— 只有做開箱的客人才需要。
  //    所以「做開箱才要」跟「選填」一樣,都不算必填,缺了不會退回自動。
  function isOptional(label) { return /選填|可不放|才要/.test(String(label || '')); }
  function missingSlots(prodType, prod) {
    var sl = slotsFor(prodType, prod);
    if (!sl.length) return [];                       // 本來就不分槽 → 不是沒填好
    var p = picks();
    return sl.filter(function (x) {
      return !isOptional(x.label) && typeof p[x.role] !== 'number';
    }).map(function (x) { return x.label.split(' · ')[0]; });
  }
  function hasAnyPick(prodType, prod) { var p = picks(); return slotsFor(prodType, prod).some(function (x) { return typeof p[x.role] === 'number'; }); }
  function isComplete(prodType, prod) { return slotsFor(prodType, prod).length > 0 && !missingSlots(prodType, prod).length; }

  // ── 🤖 一般版:系統自己把照片分進槽(老闆 12/14) ────────────────
  //    老闆:「一般是懶人與小白用,但一般的只要沒有商品槽,生成出來的又是抽卡,兩難阿。」
  //    解法:一般版不等於「沒有槽」,而是【系統自己填槽,客人零動作】。
  //      素材上本來就有 AI 標的角度(第 1~3 階段做的),拿它對照槽名就能自動歸位。
  //    ★ 只收【角度對得起來】的 —— 對不上或沒標的就不碰,那張照舊不點名。
  //      所以最壞情況 = 今天以前的行為,不會更糟。
  //    ⚠️ 這條的威力完全看素材有沒有標角度。現在整個素材庫只有 6 張有標,
  //      所以「補標 334 張」那件事不只是防呆,它才是讓一般版不抽卡的關鍵。
  function autoFill(prodType, prod) {
    var sl = slotsFor(prodType, prod);
    if (!sl.length) return [];
    var S = window.S || {}, k = prodKey();
    var pool = (S.photos || []).map(function (p, i) { return { p: p, i: i }; })
      .filter(function (x) {
        return x.i !== S.selPhoto && Array.isArray(x.p.productIds) && x.p.productIds.indexOf(k) !== -1;
      });
    var used = {}, out = [];
    sl.forEach(function (slot) {
      var want = SLOT_ANGLE[slot.label];
      if (!want) return;                       // 這個槽沒有對應角度 → 自動填不了
      for (var j = 0; j < pool.length; j++) {
        if (used[pool[j].i]) continue;
        if (String(pool[j].p.angle || '') !== want) continue;
        used[pool[j].i] = 1;
        out.push({ index: pool[j].i, role: slot.role, label: slot.label });
        break;
      }
    });
    return out;
  }

  function refs(prodType, prod) {
    //  🎚 一般版:不叫客人填,系統自己照角度標籤歸位。對不上的不碰 → 最壞等於舊行為
    if (!advanced()) return autoFill(prodType, prod);
    //  🔙 一格都沒放 → 回空陣列 = 廣告圖那邊自動走回舊路(自己挑圖、不點名)
    //  🧩 2026-12-16 老闆:進階版不一定要全放 —— 放幾格就照幾格(每一格都是「放了才點名」,不會講錯),
    //    沒放的格子不擋、也不再整組退回自動辨識。
    if (!hasAnyPick(prodType, prod)) return [];
    var s = slotsFor(prodType, prod);
    var p = picks();
    return s.slice()
      .sort(function (a, b) {
        return ord(a.role) - ord(b.role);
      })
      .filter(function (x) { return typeof p[x.role] === 'number'; })
      .map(function (x) { return { index: p[x.role], role: x.role, label: x.label }; });
  }

  // ── ⑤ 給提示詞用:逐張點名 + v5.46 同一件那句 ──
  //  ✂️ 2026-12-13 照老闆的規矩收短(kol-product.js v5.38~v5.49 整部版本史都在砍字):
  //    ① 每一格只給【一個名詞片語】,不寫句子
  //    ② 「同一件 / 不要畫成兩個」只由下面 SAME_ITEM 講一次 —— 以前每行都講,等於同一句說三遍
  //    ③ 不寫 never / not —— 點名即召喚,講「不要畫第二隻鞋」反而把第二隻叫出來
  //    舊版 ~90 字 → 現在 ~50 字,語意一句沒掉
  var EN = {
    '背面 · 連背帶 / 腰帶那一面': 'its back, with the strap or belt',
    '內裡 / 隔層 · 選填(外面跟裡面材質不同就一定要給)': 'its lining and compartments, whose material differs from the outside',
    '內裡 / 隔層 · 選填': 'its lining and compartments',
    '五金 / 提把近拍 · 選填': 'its hardware and handles up close',
    '背在身上 · 選填': 'it carried on the body',
    '錶面': 'the dial',
    '錶帶': 'the strap',
    '戴在手上 · 選填': 'it worn on the wrist',
    '穿在身上 · 選填': 'it worn on the body',
    '施作過程 · 選填': 'the work being done',
    '產線 / 廠房 · 選填': 'the line and factory floor',
    '加工細節 · 選填': 'the machining detail up close',
    '另一個畫面 · 選填': 'another screen of it',
    '手持使用 · 選填': 'it held and used',
    '情境照': 'the setting',
    '辦公室 / 門面 · 選填': 'the office or its frontage',
    '團隊 / 本人 · 選填': 'the person or team',
    '介面 / 畫面 · 選填': 'its interface',
    '工作情境': 'the working setting',
    '成果 / 案例 · 選填': 'a finished piece of work',
    '空間 / 場地 · 選填': 'its place, as this photo shows it',
    '老師 / 師父 · 選填': 'the reader at the table',
    '材質近拍 · 選填': 'its material up close',
    '握在手上的大小 · 選填': 'it held in a hand for scale',
    '擺在場景裡 · 選填': 'it placed in its real setting, as this photo shows it',
    '面板近拍 · 選填': 'its control panel up close, its displays and buttons exactly as photographed',
    '把手近拍 · 選填': 'its handle up close',
    '側面 · 選填': 'its side',
    '背面 · 選填': 'its back',
    '五金近拍 · 選填': 'its hardware up close, with whatever is stamped on it',
    '背帶近拍 · 選填': 'its strap up close',
    '扣環近拍 · 選填': 'its clasp up close, with whatever is stamped on it',
    '錶冠近拍 · 選填': 'its crown up close',
    '使用後的效果 · 選填': 'the result after use',
    '整桌 / 另一道 · 選填': 'the full table or a second dish',
    '食材 · 選填': 'its raw ingredients',
    '做工 / 刻字細節 · 選填': 'its finish and engraving up close',
    '入口 / 報到 · 選填': 'the entrance and check-in',
    '人潮 · 選填': 'the crowd',
    '每日份量 · 選填': 'a daily serving',
    '塗在肌膚上 · 選填': 'it applied on skin',
    '噴頭 / 瓶蓋細節 · 選填': 'its cap and sprayer up close',
    '香調意象 · 選填': 'the mood of its scent',
    '配戴在身上': 'it worn on the body',
    '倒進杯中的酒液': 'the liquid poured into a glass',
    '酒標近拍 · 選填': 'its label up close',
    '茶湯 / 沖煮': 'the brewed liquor in a cup',
    '處理後 / 入菜': 'it prepared or cooked',
    '產地 / 田間 · 選填': 'the field it comes from',
    '使用中': 'it in use',
    '配件 / 刀頭 · 選填': 'its bits and attachments',
    '寵物在用': 'a pet using it',
    '尺寸對照 · 選填': 'it beside something for scale',
    '使用情境': 'it in use',
    '做工 / 細節 · 選填': 'its finish up close',
    '施工前 · 選填': 'the same place before the work',
    '建材 / 細節 · 選填': 'the materials up close',
    '故障處 · 選填': 'the fault itself',
    '工具 / 廠房 · 選填': 'the tools and workshop',
    '完成後 · 選填': 'the same place once finished',
    '設備 / 機具 · 選填': 'the equipment used',
    '器材 · 選填': 'the camera gear',
    '製作過程 · 選填': 'it being made',
    '菜單 / 品項 · 選填': 'the menu board',
    '參拜情境 · 選填': 'worshippers at the hall',
    '廟宇外觀 · 選填': 'the temple exterior',
    '文物 / 匾額 · 選填': 'its plaques and relics',
    '熱銷商品 · 選填': 'its best-selling items',
    'UI / 介面 · 選填': 'its on-screen interface',
    '場景 · 選填': 'a game environment',
    '字重 / 字族 · 選填': 'its weights across the family',
    '配件 / 盒裝 · 選填': 'its accessories and box',
    '正面照': 'the front',
    '背面照 · 選填(肩帶/背扣會更準)': 'the back',
    '成果照 · 做完的樣子': 'the finished result',
    '機台 / 設備': 'the machine',
    '加工件 / 成品': 'the component it produces',
    '裝置外觀 · 筆電/手機': 'the device',
    '螢幕截圖 · 要自己提供': 'the screen content',
    '情境照 · 可不放': 'the setting',
    '工作情境 · 可不放': 'the working setting',
    '環境 / 情境照': 'the setting, as this photo shows it',
    '上課情境': 'the class',
    '桌面 / 牌卡': 'the table and cards',
    '地點照 · 必須是真實地點': 'the real location',
    '商品照': 'the product',
    '配戴 / 擺放照': 'it worn or placed in use',
    '鞋側面': 'its side',
    '鞋底': 'the sole and its tread',
    '鞋盒 · 做開箱才要': 'its own shoe box, exactly as printed',
    '蕾絲 / 車縫近拍 · 選填': 'the lace and stitching up close, read exactly as photographed',
    '布料 / 車縫近拍 · 選填': 'the fabric weave and stitching up close, read exactly as photographed',
    '外盒 / 吊牌 · 做開箱才要': 'its own box or hang tag, exactly as printed',
    '瓶身 / 管身': 'the tube or bottle',
    '質地 · 膏體塗開的樣子': 'its texture, swatched and spread out',
    '營養標示 / 成分表': 'the nutrition panel and its wording',
    '錠劑 / 膠囊本體 · 選填': 'the tablets or capsules themselves',
    '瓶身': 'the bottle',
    '本體正面': 'the unit front',
    '接口': 'its ports up close',
    '主石 / 正面特寫': 'the stone and setting up close',
    '配戴在身上 · 選填': 'it worn on the body',
    '絨盒 · 做開箱才要': 'its own presentation box, exactly as made',
    '禮盒 · 做開箱才要': 'its own gift box, exactly as printed',
    '倒進杯中的酒液 · 選填': 'the liquid poured into a glass',
    '包裝': 'the packaging',
    '茶湯 / 沖煮 · 選填': 'the brewed liquor in a cup',
    '原葉 / 原豆 · 選填': 'the loose leaf or beans',
    '原貌': 'the raw produce',
    '處理後 / 入菜 · 選填': 'it prepared or cooked',
    '工具本體': 'the tool',
    '使用中 · 選填': 'it in use',
    '商品': 'the product, exactly as photographed',
    '寵物在用 · 選填': 'a pet using it',
    '使用情境 · 選填': 'it in use',
    '零件本體': 'the part',
    '裝在車上': 'the part fitted to the vehicle',
    '完工': 'the finished work',
    '施工中 · 選填': 'the work in progress',
    '作業中': 'the work being done',
    '完成 · 選填': 'the finished result',
    '現場': 'the site',
    '人員作業 · 選填': 'the crew working',
    '作品': 'the finished photograph',
    '拍攝現場 · 選填': 'the shoot in progress',
    '杯裝成品': 'the drink in its cup',
    '店面 / 吧台 · 選填': 'the shopfront or counter',
    '器材': 'the equipment',
    '空間 · 選填': 'the venue space, as this photo shows it',
    '主祀神像 / 正殿': 'the main deity statue and hall',
    '參拜情境 / 外觀 · 選填': 'worshippers at the temple, or its exterior',
    '陳列': 'the shelf display',
    '門面 · 選填': 'the shopfront',
    '遊戲畫面': 'the game screen',
    '角色 / 主視覺 · 選填': 'the character or key art',
    '字樣 / 樣張': 'the type specimen',
    '用在哪的情境 · 選填': 'it applied in a real layout',
    '細節 / 瑕疵': 'its close detail and any wear',
    '招牌菜 · 已上桌的樣子': 'the signature dish as served',
    '店內環境 · 座位 / 吧台 / 門面': 'the dining space, as this photo shows it',
    '吊牌 / 外盒 · 做開箱才要': 'its own hang tag or box, exactly as printed',
    '成果特寫 · 做完的樣子': 'the finished work up close',
    '施作環境 · 店內': 'the treatment space, as this photo shows it',
    '裝在槍上的樣子': 'it fitted to the replica',
    '車身外觀': 'the body of the car',
    '內裝 · 座艙': 'the cabin',
    '房間': 'a guest room',
    '公共空間 / 外觀': 'the public areas or exterior',
    '建物外觀': 'the building exterior',
    '客廳 / 主空間': 'the living room',
    '臥室 · 選填': 'the bedroom',
    '廚房 / 衛浴 · 選填': 'the kitchen and bathroom',
    '公設 / 中庭 · 選填': 'the shared facilities or courtyard',
    '衛浴': 'the bathroom',
    '大廳 / 公共空間 · 選填': 'the lobby and public areas',
    '外觀 · 選填': 'the building exterior',
    '早餐 / 餐廳 · 選填': 'the breakfast service',
    '環境 / 診間': 'the treatment room',
    '設備 / 儀器 · 做什麼療程就給哪一台': 'the machine used for this treatment, exactly as it looks',
    '療程進行中 · 選填': 'the treatment under way',
    '外包裝 · 沒開封、飽滿的樣子': 'the sealed pack, full and plump',
    '內容物 · 倒出來': 'its contents tipped out',
    '單片特寫 · 選填': 'one piece up close',
    '吃到一半 · 包裝乾扁的樣子 · 選填': 'the same pack part-eaten, slack and creased',
    '設備 / 工具 · 選填': 'the tools and equipment used',
    '店內環境 · 座位 / 吧台': 'the dining space, as this photo shows it',
    '門面 / 招牌 · 選填': 'the shopfront and its sign',
    '包廂 / 另一區 · 選填': 'a private room or second area',
    '教室 / 場地 · 選填': 'the studio itself',
    '教材 / 器具 · 選填': 'the materials and equipment used',
    '住宿 · 選填': 'the accommodation',
    '餐食 / 交通 · 選填': 'the meals or transport',
    '後廂 / 空間 · 選填': 'the boot and cabin space',
    '輪圈 / 車燈細節 · 選填': 'the wheels and lamps up close',
    '更衣室 / 淋浴 · 選填': 'the changing room and showers',
    '活動現場': 'the event floor',
    '主視覺 / 舞台': 'the key visual or stage',
    '外盒 · 做開箱才要': 'its own outer box, exactly as printed',
    '商品外盒 · 做開箱才要': 'its own retail box, exactly as printed',
    '寄貨包材 · 紙箱 / 破壞袋 / 牛皮袋': 'the shipping box or mailer bag it arrives in, with its own printed branding',
    '後跟 · 選填': 'the heel',
    '鞋頭 / 正面 · 選填': 'the toe',
    '正面': 'its front',
    '背面': 'its back',
    '瓶身正面': 'the bottle front',
    '成分標示 / 背標': 'the back label and its wording',
    '正面全貌': 'the whole machine from the front, exactly as photographed',
    '商品本體': 'the product, exactly as photographed',
    '使用中的樣子': 'it in use',
    '外包裝': 'the outer packaging',
    '內容物': 'what is inside',
    '成品照': 'the plated dish',
    '外包裝 / 主視角': 'the outer packaging',
    '內容物 / 另一面 · 選填': 'what is inside',
  };

  //  🥿 kol-product.js v5.46 原句,一字不改 —— 治「兩雙鞋合成第三雙」
  var SAME_ITEM = 'the product reference images are the SAME single item photographed from '
    + 'different angles, not different items — keep it as one consistent item and never blend '
    + 'features from two of them into a new variant';
  //  🏠 2026-12-30 哪些格子放的是「地方」不是「商品」(只看槽名;要加新的場地格,在這裡補一個詞)
  var PLACE_RE = /環境|空間|場地|門面|包廂|店內|診間|教室|外觀|大廳|公共|廠房|產線|辦公室|中庭|場景|地點/;

  //  回傳要插進提示詞的那一段(沒有第二張就回空字串)
  function nameLines(prodType, prod, n) {
    var list = refs(prodType, prod);
    if (!list.length || n < 2) return '';
    //  ✂️ 一句話把每張點完,不每行重複「不要畫成另一個」——
    //    那件事由下面 SAME_ITEM 講一次就夠(重複講等於浪費字,還把否定詞唸出來)
    var parts = list.map(function (x, i) {
      return 'Image ' + (i + 2) + ' is ' + (EN[x.label] || 'another side of it');
    });
    return 'REFERENCE PHOTOS — Image 1 is the view the finished photograph keeps; '
      + parts.join('; ') + '. ' + SAME_ITEM + '.' + String.fromCharCode(10);
  }


  //  ⚠️ 2026-12-13 填錯槽的防呆(老闆問:「只有一張整雙鞋的照片,他拿去填鞋底會怎樣?」)
  //    會怎樣:提示詞跟 AI 說「Image 2 是鞋底和齒紋」,圖其實是整隻鞋 ——
  //    這比不講還糟,以前只是沒資訊,現在是【給錯資訊】,AI 會把齒紋畫到鞋側面上。
  //    ★ 槽是一個承諾。填錯的槽比空的槽傷害大。
  //    擋法:素材上本來就有 AI 標的角度(第 1~3 階段做的)。槽名跟角度對不上 →
  //      這一張【不點名】,它還是會送進去當參考圖,只是不告訴 AI 它是哪一面。
  //      少講一張,總比講錯一張好。沒標角度的照片不擋(大部分舊照片都沒標)。
  var SLOT_ANGLE = {
    '鞋側面': 'side', '鞋底': 'sole', '後跟 · 選填': 'back', '鞋頭 / 正面 · 選填': 'front',
    '正面': 'front', '背面': 'back', '正面照': 'front', '背面照 · 選填(肩帶/背扣會更準)': 'back',
  };
  //  回 true = 這張跟槽對不上,不要點名
  function mismatched(label, photoAngle) {
    var want = SLOT_ANGLE[label];
    var got = String(photoAngle || '');
    if (!want || !got) return false;      // 槽沒有對應角度、或照片沒標 → 不擋
    return want !== got;
  }

  //  🔒 2026-12-13 照【真的上傳成功的那幾張】點名,不是照槽的清單。
  //    病灶(老闆 12/13 問「真的會送進去嗎,混在一起就完了」):
  //      上傳迴圈有兩條路會跳掉照片(拿不到圖 / 逾時),跳掉的那張不會進 _refUrls,
  //      但如果提示詞還照槽的清單寫,編號就整個往前錯一格 ——
  //      Image 3 實際是後跟,提示詞卻跟 AI 說「這是鞋底」。
  //    ★ 寧可少講一張,也不能講錯一張。
  //  labels 可以是字串,也可以是 { label, angle } —— 有帶 angle 就會做對不上的防呆
  function nameLinesFrom(labels, _forVideo) {
    var list = (labels || []).map(function (x, i) {
      var lb = (x && typeof x === 'object') ? x.label : x;
      var ang = (x && typeof x === 'object') ? x.angle : '';
      return { i: i, label: lb || '', bad: mismatched(lb, ang) };
    });
    if (!list.filter(function (x) { return x.label; }).length) return '';
    var _r2 = {}; try { var _pt2 = (document.getElementById('prodTypeSel') || {}).value || ''; slotsFor(_pt2, curProd()).forEach(function (q) { _r2[q.label] = q.role; }); } catch (e) {}    var parts = list.filter(function (x) { return x.label && !x.bad; }).map(function (x) {
      var _mm = MAT[matOf(_r2[x.label])] || ''; return 'Image ' + (x.i + 2) + ' is ' + (EN[x.label] || 'another side of it') + (_mm ? ', in ' + _mm : '');
    });
    list.filter(function (x) { return x.bad; }).forEach(function (x) {
      console.warn('[分槽] Image ' + (x.i + 2) + ' 放在「' + x.label + '」但照片標的角度對不上 → 這張不點名(還是會送出去當參考)');
    });
    if (!parts.length) return '';
    //  📦 盒子不是商品本身。沒切開的話,結尾那句「全部都是同一件」會把盒子也算進去,
    //    AI 就可能把盒子的形狀、印刷融進商品裡。有盒才加這一句(9 個字,不常出現)。
    //  📦 包裝不是商品本身。一個 → the box;兩個(零售盒＋寄貨包材) → 要講複數,
    //    不然 AI 會以為只有一個盒子,把兩張疊成同一個。
    var nPack = list.filter(function (x) { return x.label && !x.bad && /盒|吊牌|包材|袋|箱/.test(x.label); }).length;
    var packLine = nPack === 0 ? ''
      : nPack === 1 ? '; the box is its own separate object beside it'
      : '; the box and the mailer are separate objects beside it, each its own';
    //  🏠 2026-12-30 場地照不是商品的另一面(客人實測:餐廳放了店內環境照,廣告圖裡沒有環境)。
    //    病灶:這一段最後那句 SAME_ITEM 把【每一張】都說成「同一件商品的不同角度」,
    //      店內環境、門面、包廂也被算進去;而且整段沒有一句叫 AI「拍在這個地方」。
    //      結果 = 環境照有送出去、也有點名,但 AI 只把它當成看商品細節用的照片。
    //    改法:① 有場地照時,「同一件」只講到真的是商品的那幾張
    //          ② 標成「as this photo shows it」的那一格(店內環境 / 施作環境 / 空間場地)
    //             多一句:成品就拍在這張照片的地方
    //    ⚠️ 沒放場地照的商品(鞋、包、包裝食品…)走原本那句,一個字都沒變。
    //    ⚠️ KOL 影片那條(下面 hookKol)帶 _forVideo=true → 照舊,場景由實景照管。
    if (!_forVideo) {
      var _named = list.filter(function (x) { return x.label && !x.bad; });
      var _places = _named.filter(function (x) { return PLACE_RE.test(x.label); });
      if (_places.length) {
        var _items = [1].concat(_named.filter(function (x) {
          return !PLACE_RE.test(x.label) && !/盒|吊牌|包材|袋|箱/.test(x.label);
        }).map(function (x) { return x.i + 2; }));
        var _same = _items.length > 1
          ? 'Images ' + _items.join(' and ') + ' show the SAME single item photographed from different angles — keep it as one consistent item'
          : '';
        var _set = _named.filter(function (x) { return /as this photo shows it/.test(EN[x.label] || ''); })[0];
        var _setLine = _set
          ? 'The finished photograph is taken inside the place Image ' + (_set.i + 2) + ' shows: its room, furniture, surfaces and light are the setting around the product, and this real place replaces any other setting described below'
          : '';
        return 'REFERENCE PHOTOS — Image 1 is the view the finished photograph keeps; '
          + parts.join('; ') + '. '
          + [_same + (_same ? packLine : ''), _setLine].filter(Boolean).join('. ')
          + '.' + String.fromCharCode(10);
      }
    }
    return 'REFERENCE PHOTOS — Image 1 is the view the finished photograph keeps; '
      + parts.join('; ') + '. ' + SAME_ITEM
      + packLine + '.' + String.fromCharCode(10);
  }

  // ── ⑥ 畫面:掛在 ⓪ 底下,長得跟 KOL 工作室那組一樣 ──
  function host() {
    var sel = document.getElementById('prodTypeSel');
    if (!sel) return null;
    var box = document.getElementById('amSlotBox');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'amSlotBox';
    box.style.cssText = 'margin-top:10px;';
    (sel.parentElement || sel).appendChild(box);
    return box;
  }

  function curProd() { try { return (window.S && window.S.prod) || null; } catch (e) { return null; } }

  function paint() {
    var box = host(); if (!box) return;
    var md = document.getElementById('adMakerModal');
    if (!md || md.style.display === 'none') { box.innerHTML = ''; return; }
    var pt = '';
    try { pt = (document.getElementById('prodTypeSel') || {}).value || ''; } catch (e) {}
    if (!pt) { box.innerHTML = ''; return; }

    var prod = curProd();

    //  🎚 滑鈕永遠在最上面,一般/進階都看得到
    var adv = advanced();
    var btn = function (on, label, hint) {
      return '<div onclick="ProductSlots.advanced(' + (on ? 'true' : 'false') + ')" '
        + 'style="flex:1;padding:7px 9px;border-radius:7px;cursor:pointer;text-align:center;'
        + 'border:1.5px solid ' + (adv === on ? 'rgba(124,109,250,0.75)' : 'rgba(255,255,255,0.10)') + ';'
        + 'background:' + (adv === on ? 'rgba(124,109,250,0.14)' : 'rgba(255,255,255,0.03)') + ';">'
        + '<div style="font-size:12px;font-weight:800;color:' + (adv === on ? '#E8DCFF' : 'var(--t3)') + ';">' + label + '</div>'
        + '<div style="font-size:9.5px;color:var(--t3);margin-top:2px;">' + hint + '</div></div>';
    };
    var _a0 = (_swAdv === null) ? adv : _swAdv; var sw = '<div style="display:flex;align-items:center;gap:10px;margin:3px 0 11px;">' + '<span onclick="ProductSlots.advanced(false)" style="cursor:pointer;white-space:nowrap;font-size:12.5px;font-weight:700;color:' + (adv ? 'var(--t3)' : '#ffffff') + ';">一般</span>' + '<div id="psTrack" onclick="ProductSlots.advanced(' + (adv ? 'false' : 'true') + ')" style="position:relative;width:46px;height:28px;flex:0 0 46px;border-radius:999px;cursor:pointer;background:' + (_a0 ? '#7C6DFA' : 'rgba(255,255,255,0.16)') + ';box-shadow:inset 0 0 0 1px rgba(255,255,255,0.07);transition:background 0.22s cubic-bezier(0.4,0,0.2,1);">' + '<div id="psKnob" style="position:absolute;top:2px;left:' + (_a0 ? '20px' : '2px') + ';width:24px;height:24px;border-radius:50%;background:#ffffff;box-shadow:0 1px 2px rgba(0,0,0,0.3),0 2px 6px rgba(0,0,0,0.22);transition:left 0.22s cubic-bezier(0.4,0,0.2,1);"></div></div>' + '<span onclick="ProductSlots.advanced(true)" style="cursor:pointer;white-space:nowrap;font-size:12.5px;font-weight:700;color:' + (adv ? '#ffffff' : 'var(--t3)') + ';">進階</span>' + '</div>'; var _oldsw = ''
      + '';

    if (!adv) {
      var auto = autoFill(pt, prod);
      box.innerHTML = sw + '<div style="font-size:10.5px;color:var(--t3);line-height:1.6;">'
        + (auto.length
            ? '系統已經自己認出 <b style="color:#6dfac2">' + auto.length + ' 張</b>:'
              + auto.map(function (x) { return x.label.split(' · ')[0]; }).join('、')
              + '<br>妳什麼都不用做。要再準一點,切「進階」自己放。'
            : '系統會自己挑同商品的照片當參考。<b style="color:#ffce6b">這個商品的照片還沒標角度</b>,'
              + '所以只能挑、不能認 —— 每次結果會有落差。<br>切「進階」自己放,或等素材補標角度。')
        + '</div>';
      return;
    }

    var slots = slotsFor(pt, prod);
    var p = picks();
    var tg = target(pt, prod);
    var photos = (window.S && window.S.photos) || [];

    //  商品呈現方式(自動擺第一個,跟 KOL 一樣)
    var cur = modeOverride();
    var opt = function (v, l) {
      return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>';
    };
    var optHtml = MODE_OPTS.map(function (g) {
      if (!g.grp) return opt(g.v, g.label);
      return '<optgroup label="' + g.grp + '">' + g.opts.map(function (o) { return opt(o.v, o.label); }).join('') + '</optgroup>';
    }).join('');
    var sel = '<div style="font-size:10.5px;color:var(--t3);margin:2px 0 5px;">商品呈現方式 · 你賣的是「東西」還是「體驗」?</div>'
      + '<select onchange="ProductSlots.modeOverride(this.value)" '
      + 'style="width:100%;padding:9px 11px;border-radius:9px;margin-bottom:9px;'
      + 'border:1.5px solid rgba(124,109,250,0.35);background:rgba(20,16,38,0.9);color:#E8DCFF;'
      + 'font-size:12.5px;font-weight:700;font-family:inherit;cursor:pointer;">' + optHtml + '</select>';

    if (!slots.length) {
      box.innerHTML = sw + sel + '<div style="font-size:10.5px;color:var(--t3);line-height:1.6;">'
        + '自動判斷不出來,<b style="color:#6dfac2">這個商品不分槽</b> —— 系統會自己挑參考圖,'
        + '不會跟 AI 講哪張是哪一面。想更準就從上面選一個類型。</div>';
      return;
    }

    var _miss = missingSlots(pt, prod);
    var _any = hasAnyPick(pt, prod);
    var state = (_miss.length && _any)
      ? ''
      : _miss.length
      ? '<div style="font-size:10.5px;line-height:1.6;margin:2px 0 7px;padding:7px 9px;border-radius:7px;'
        + 'background:rgba(255,206,107,0.08);border:1px solid rgba(255,206,107,0.3);color:#ffce6b;">'
        + '目前走<b>自動辨識</b>(還缺:' + _miss.join('、') + ')<br>'
        + '<span style="color:var(--t3)">系統會自己挑圖、不跟 AI 講哪張是哪一面 —— 不會講錯,但成品有機會不準。補滿就會改走分槽。</span></div>'
      : '<div style="font-size:10.5px;line-height:1.6;margin:2px 0 7px;padding:7px 9px;border-radius:7px;'
        + 'background:rgba(109,250,194,0.08);border:1px solid rgba(109,250,194,0.3);color:#6dfac2;">'
        + '✅ 分槽已填滿 —— 每張照片都會跟 AI 講清楚是哪一面</div>';

    var head = sw + sel + state + '<div style="font-size:10.5px;color:var(--t3);margin:2px 0 7px;line-height:1.6;">'
      + '<b style="color:#ffce6b">先點槽,再點上面的照片</b>,那張就落進這一格</div>';

    var cards = slots.sort(function (a, b) {
      return ord(a.role) - ord(b.role);
    }).map(function (s, i) {
      var isT = s.role === tg;
      var idx = p[s.role];
      var has = typeof idx === 'number' && photos[idx];
      var name = has ? photos[idx].name : '';
      return '<div onclick="ProductSlots.pick(\'' + s.role + '\')" '
        + 'style="padding:9px 11px;border-radius:9px;margin-bottom:7px;cursor:pointer;'
        + 'border:1.5px solid ' + (isT ? 'rgba(124,109,250,0.75)' : 'rgba(255,255,255,0.10)') + ';'
        + 'background:' + (isT ? 'rgba(124,109,250,0.10)' : 'rgba(255,255,255,0.03)') + ';">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">'
        + '<span style="font-size:12.5px;font-weight:800;color:#E8DCFF;">' + s.label
        + (s.required ? ' <span style="font-size:9px;color:#ff9d9d;font-weight:700;">必放</span>' : '')
        + '</span>'
        + '<span style="font-size:9.5px;color:var(--t3);white-space:nowrap;">Image' + (i + 2)
        + (isT ? ' · 目標槽 ✓' : '') + '</span></div>'
        + '<div style="font-size:10.5px;margin-top:3px;color:' + (has ? '#6dfac2' : 'var(--t3)') + ';">'
        + (has ? ('✅ ' + name + ' <span onclick="event.stopPropagation();ProductSlots.clearPick(\'' + s.role + '\');ProductSlots.paint();" style="color:#ff9d9d;cursor:pointer;margin-left:6px;">✕ 移除</span>')
               : '尚未選圖 · 點此設為目標槽')
        + '</div></div>';
    }).join('');

    var ex = extras();
    var had = function (k) { return ex.some(function (x) { return x.kind === k; }); };
    var mk = function (k, txt) {
      return had(k)
        ? '<div onclick="ProductSlots.dropExtra(\'' + k + '\')" style="flex:1;padding:8px;border-radius:8px;cursor:pointer;text-align:center;'
          + 'border:1px solid rgba(255,157,157,0.35);color:#ff9d9d;font-size:11.5px;">✕ ' + txt + '</div>'
        : '<div onclick="ProductSlots.addExtra(\'' + k + '\')" style="flex:1;padding:8px;border-radius:8px;cursor:pointer;text-align:center;'
          + 'border:1px dashed rgba(124,109,250,0.45);color:#b9a8ee;font-size:11.5px;font-weight:700;">＋ ' + txt + '</div>';
    };
    var _ak = addonKinds(modeOf(pt, prod));
    var _rows = '';
    for (var _i = 0; _i < _ak.length; _i += 3) {
      _rows += '<div style="display:flex;gap:7px;margin-top:' + (_i ? 6 : 2) + 'px;">'
        + _ak.slice(_i, _i + 3).map(function (k) { return mk(k, EXTRA_KINDS[k].split(' · ')[0]); }).join('') + '</div>';
    }
    var addBtn = _rows
      + '<div style="font-size:9.5px;color:var(--t3);margin-top:5px;line-height:1.5;">'
      + '參考圖上限 ' + MAX_REFS + ' 張(含主圖),目前 ' + (slots.length + 1) + ' 張。<br>商品外盒 = 零售盒;寄貨包材 = 牛皮紙箱 / 破壞袋,上面印的 logo 會照著畫。</div>';
    box.innerHTML = head + cards + addBtn;
  }

  //  照片被點到時:【只有客人剛剛點過槽】才落進去,否則照廣告圖原本的「選主圖」走。
  //  ⚠️ 不能用 target() —— 它沒點過也會回第一格,那樣每次挑主圖都會被吃進 Image2。
  function assign(photoIndex) {
    if (!_target) return false;
    setPick(_target, photoIndex);
    _target = ''; try { _target = _firstEmpty(); } catch (e) {}
    paint();
    return true;
  }

  //  ⓪ 換了型態 → 槽名要跟著換
  (function hookType() {
    var sel = document.getElementById('prodTypeSel');
    if (!sel) { setTimeout(hookType, 500); return; }
    sel.addEventListener('change', function () { _target = ''; paint(); });
    paint();
  })();

  //  編輯器開著時才重畫(跟 product-placement.js 同一個節奏,省電)
  var _sig = '';
  setInterval(function () {
    var md = document.getElementById('adMakerModal');
    if (!md || md.style.display === 'none') { _sig = ''; return; }
    var pt = ''; try { pt = (document.getElementById('prodTypeSel') || {}).value || ''; } catch (e) {}
    var sig = prodKey() + '|' + pt + '|' + JSON.stringify(picks()) + '|' + _target;
    if (sig !== _sig) { _sig = sig; paint(); }
  }, 800);

  // ── ⑦ 生成前的閘(照 kol.html _missingRequiredSlots 的樣子,老闆 12/14 指定) ──
  //    老闆:「也沒辦法防呆阿 —— 他只有一張照片但商品選鞋子,就得提醒他這鞋照片有問題,
  //          或是請客人改選自動。」
  //    ★ 提示詞層的防呆只能【少講一句】,救不了「根本沒有那張照片」。
  //      真正要擋的點是【按下去之前】,因為按下去就扣點了。
  //    ★ 跟 KOL 一樣是提醒不是硬擋 —— 客人說要繼續就繼續,我們只負責讓他知道。
  function photosOfThisProduct() {
    try {
      var S = window.S || {};
      var k = prodKey();
      return (S.photos || []).filter(function (p) {
        return Array.isArray(p.productIds) && p.productIds.indexOf(k) !== -1;
      }).length;
    } catch (e) { return 0; }
  }

  function warnings(prodType, prod) {
    var out = [];
    if (!advanced()) return out;         // 🎚 一般版本來就不分槽,不要唸客人
    try {
      var sl = slotsFor(prodType, prod);
      if (!sl.length) return out;                    // 不分槽 → 本來就是自動,不用唸
      var miss = missingSlots(prodType, prod);
      if (!miss.length) return out;                  // 填好了 → 安靜
      if (hasAnyPick(prodType, prod)) {              // 🧩 老闆 12/16:只要跳警示視窗 —— 放了幾格就照幾格,沒放的只提醒一下
        out.push('這幾格沒放:' + miss.join('、') + '。');
        out.push('👉 照放了的那幾張去畫,每張都會跟 AI 講清楚是哪一面;沒放的不影響生成。');
        return out;
      }
      var n = photosOfThisProduct();
      out.push('商品照分槽還缺:' + miss.join('、'));
      if (n <= 1) out.push('這個商品只有 ' + n + ' 張照片,湊不滿這些面。');
      out.push('👉 已退回「自動辨識」—— 系統自己挑參考圖,不會跟 AI 講哪張是哪一面。');
      out.push('   好處是不會講錯;壞處是每次挑到的不一定一樣,成品有機會不準。');
      out.push('想要穩定的話:把缺的那幾張補進槽,或改拍。');
    } catch (e) {}
    return out;
  }

  //  包住生成函式(跟 product-placement.js 同一招,所以 admaker.js 一行都不用改)
  function hookGen() {
    if (typeof window.generateGptPoster !== 'function') return false;
    if (window.generateGptPoster._pslot) return true;
    var orig = window.generateGptPoster;
    var wrapped = async function () {
      try {
        var pt = (document.getElementById('prodTypeSel') || {}).value || '';
        if (pt) {
          var w = warnings(pt, curProd());
          if (w.length && !confirm('⚠️ 商品照分槽\n\n' + w.join('\n\n') + '\n\n還是要繼續生成?')) return;
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    wrapped._pslot = true;
    window.generateGptPoster = wrapped;
    return true;
  }
  var _hn = 0; var _hiv = setInterval(function () { if (hookGen() || ++_hn > 60) clearInterval(_hiv); }, 500);

  window.ProductSlots = {
    MODE_SLOTS: MODE_SLOTS, PRODUCT_ROLE_ORDER: PRODUCT_ROLE_ORDER,
    slotsFor: slotsFor, modeOf: modeOf,
    refs: refs, nameLines: nameLines, nameLinesFrom: nameLinesFrom, mismatched: mismatched, SAME_ITEM: SAME_ITEM,
    setTarget: setTarget, pick: pick, put: put, closePick: closePick, setMat: setMat, matOf: matOf, MAT: MAT, clearPick: clearPick, assign: assign, paint: paint,
    picks: picks, warnings: warnings, maxRefs: maxRefs, fit: fit, autoFill: autoFill, addExtra: addExtra, dropExtra: dropExtra, advanced: advanced, MAX_REFS: MAX_REFS, modeOverride: modeOverride, MODE_OPTS: MODE_OPTS, version: '1.8'
  };
  console.log('[ProductSlots] v1.8 商品照分槽(槽表與 KOL 同一份)· 自動優先 · 沒填滿自動退回自動辨識');
})();

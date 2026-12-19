// ==========================================================================
// kol-stitch.js — 自動接片引擎 v6.85
// v6.85:🎬 match cut 預設開(刺蝟星球「鎖住結尾、下一段換角度接」)— 鏡頭之間改「同一瞬間換角度、不重演」;
//        多約 100 字,總長仍由 3800 牆修剪器把關(PiAPI 上限 4000);look 不再因此砍到 300。關:window.KOL_MATCHCUT=false
// v6.75:📊 併發上限改成照方案查表(PiAPI 官方:Free 2 / Creator 5 / Pro 20 / Enterprise 30)
//        之前的 2 是從失敗次數猜的,現在有官方依據且實測吻合。
//        ⚠️ 升級方案後要改 PIAPI_PLAN 那一行,否則升了也沒用。
// v6.74:🔁 重試分兩套(429排隊 8 次 / 對方壞了 2 次)+ 冪等識別碼 requestId
//        舊版一律 8 次:對方壞掉時最壞一段卡快兩小時;而且重送沒帶識別碼,
//        「網路斷但對方其實跑成功」會變成重複生成、重複扣點。
// v6.73:🏚 場景標註加一句「這裡有人在用,東西留在上一次被放下的位置」——
//        舊句只【允許】裡面的生活變動,那是被動的,模型照樣演成樣品屋。
// v6.72:✂️ 送進算力機那份再瘦身(RA:「提示詞不是越多越好」)——
//        場景九宮格 252→175、主旨句 166→85、商品尺寸鎖的重複說法收斂。
//        砍的全是「同一件事用好幾個說法講」,機制一個沒少。
// v6.71:✂️ 抓拍框感四個動詞→兩件事(212→128字)
// v6.70:🛑 商品接觸鏈停用(保險絲 window.KOL_CONTACT_CHAIN,預設關)
//        v6.68 把它搬到商品互動區 → 權重拉高 → 模型很用力演手指抓握 → 手部姿勢異常
//        而內衣這類穿著型商品根本不拿在手上,這組規則用不到卻一直在干擾
//        恢復時要改成「這一格真的有商品在手上才注入」,不是整支無條件送
// v6.69:🔁 算力機【內部錯誤 code 10000】也自動重送(舊版只認 429 → 一次內部錯誤整支不接片、
//        客戶得自己按重來;RA 手動重送一次就過,證明是暫時性的。內部錯誤不扣點,成本是時間)
//        同時涵蓋 5xx / gateway / timeout / socket
// v6.68:🤳 抓拍框感 + 🤝 商品接觸鏈救回送出路徑(色板一開就被整包覆蓋,從來沒送過)
//        🎭 表演通則移交 Worker(第18/22條已規定·跨層重複)· 只留接地那條渲染約束
//        📐 詞序:接觸鏈放【商品互動區】不放末尾風格區(RA 詞序黃金法則·搬到低權重=悄悄降權)
//        🧹 無字幕重複拿掉一份(tail 有更完整的含 watermark)
//        ⚠️ 兩段新規則跟 _LIGHT_SOURCE 同級,三層讓位都不犧牲。
// v6.67:🎨 色板截斷 200→400 —— 舊上限把「亮部可過曝/暗部有雜訊/不要HDR/沒調過色」整段切掉,那是壓飽和的關鍵句。
// v6.66:🎨 皮膚【紋理】非毛孔(避免畫成規律毛孔=3D建模感)+ 主旨句與標註區去重 + 服裝標註逐項列舉去重。
// v6.65:📍 自動空間錨點 —— 第二格起若沒寫位置,程式自動從第一格補上(治「每次都要手改 Beat 2」)。
// v6.64:🪑 拿掉執行時的 200 字扣除(那是誤解)——改成【設計目標】:規則要寫到留 200 字餘裕。
// v6.62:🩳 光學段 669→290(只砍解釋性展開,直線/加色兩機制完整保留)
// v6.61:🩳 光學段壓掉與鐵律重複的部分;直線/加色兩個機制一字不動。
// v6.60:🪆 去木偶化(RA 嚴查:提示詞反而在叫 AI 做木偶)
//        ① 拿掉 'Matte skin with no oily specular sheen' —— matte=霧面消光=塑膠/蠟像。
//           真皮膚油水共存、會反光;RA 看鞋店那支時親口說「額頭鼻樑有自然油光,不要修」,
//           這句正好在禁止它。AI 油光(整片均勻塑膠反光)與真人油光(局部不規則)是兩件事,
//           這句沒分辨,把兩個一起殺掉。其餘鐵律(照原圖/不濾鏡/不平滑/不修圖/非廣告模特兒)一字未動。
//        ② 'shots end settled and still' → 每顆鏡頭都停在靜止 = 木偶定格,真人不會剛好在切點不動。
//        ③ 'steady camera' 拿掉 —— 與同系統的「手持 iPhone vlog、對焦會晃」直接矛盾。
// v6.59:💡 光改成【物理法則】(直線前進/朝向亮/背對暗/擋住投影)取代「不准亮在鼻樑」的列舉;
//        臉改成【定義】(這就是她天生的皮膚、她自己的深淺與膚況)取代「不准磨皮」的禁令。
//        治:AI 固定在鼻樑顴骨額頭打修飾光、磨皮、膚色被統一成韓系混血。
// v6.58:💡 光源規則改寫成【物理】:加色法混色 + 環境反彈染色。
//        舊版「每個光源保持自己的顏色」物理上是錯的(光重疊本來就會混成第三色),
//        而且完全沒有環境反彈 —— 那才是「像塗一層粉/AI 油光」的上游。
// v6.57:🌐 公版鐵律全面掃描(RA:我從頭到尾都說公版)——
//        送出的提示詞裡不准出現寫死的具體名詞:
//        room/cafe/window/lamp/table/street/kitchen → 一律 scene / space / location
//        studio lighting → whatever lighting is baked in(不預設是棚拍,可能手機自拍/外拍)
//        人物一律 the subject / she(依 _pron),不寫死身分。
//        ⚠️ 以後新增任何句子,先問:這句放到夜市、車上、無塵室還成立嗎?
// v6.56:🩳 照 RA 的原則全面重寫:【講機制,不寫流水帳】。
//        RA 原話:走路到一中,不要寫成「出門拿背包、忘鑰匙、去超商買牛奶」。
//        光源 902→170(且不再寫死 room/window/lamp,戶外夜市車上都成立)
//        表演 932→300 · 場景 349→160 · 商品鎖 162→60 · 標註/台詞鐵律再壓 ~120
//        🚧 硬牆補上最後一道:縮四輪仍超標就整組拿掉商品鐵律,絕不送出超標內容。
//           (舊版縮不下去就放棄、照樣送出 → 400 退貨,保險絲燒斷卻讓電流通過)
//        ⚠️ 機制一個都沒少,砍的全是「被別句涵蓋」與「解釋性贅述」。
// v6.55:🩹 修 ReferenceError: fitRules is not defined —— v6.46 硬牆重算在 fitRules 的
//        作用域外面呼叫它,整支片直接生不出來(點數未扣)。改由 _capCtx 帶函式出去。
// v6.54:🧴 補漏 —— 色板路徑(_lookFront)也有那盞衝突的柔光,v6.53 只改到 _leanFront。
//        綁色板的品牌走的是色板路徑,所以前一版對他們等於沒生效。
// v6.53:🩳 統整去重(RA:不要一直亂加,不然提示詞 10000 行)
//        ① 拿掉 'Soft diffused natural light' —— 光線混在防油光鐵律裡,正面抵銷 v6.52
//           的主光/副光規則。膚質五句一字未動。
//        ② 表演層三句合一;「不准正對鏡頭」刪(Worker 已有三處,跨層重複)
//        ③ 商品「different shots show the specified products」刪(標註區已說)
//        🎯 加一句主旨定調:連 AI 都看不出來是生成的 —— 一句話勝過五條規則。
// v6.52:💡 光源規則升級兩件(RA 攝影專業判讀):
//        ① 明講「臉圖自帶棚燈,不要複製」—— 實測參考照左右差 46-59 全是右前方打光,
//           模型照抄過來跟房間光打架,互相抵銷變平光。
//        ② 單一光源 → 主光/副光混光:主光定明暗、副光只描邊、交界處顏色要過渡,
//           冷窗側與暖燈側可以同時出現在一張臉上,不准平均成一個色調。
// v6.51:💡 光源同源接進 lean 路徑 —— v5.33 那 8 條【從來沒進過實際 prompt】,
//        所以臉一直是完全平光(光差 0.3-0.9,鞋店基準 13.6)。
//        🧴 讓位不再縮寫防油光鐵律(違反 v5.22「永不縮寫」,是 RA 回報磨皮感的元兇)。
// v6.50:🎭 把 RA 2026-06「笑要有動機與種類」+ 2026-07「一閃而過的一拍/眼神隨話流動」補回來,
//        並加上【強情緒同步爆發】。刪掉「反應按順序:手→視線→頭→表情」——
//        查無出處,而且與「一閃而過」直接打架,是僵硬/機器人感的來源。
// v6.49:🎭 情緒指名+動機、眼神流動(RA 指正)。
//        砍:「反應按順序 手→視線→頭→表情」(查無出處)、「每2-3秒眨一次眼」(機械計時=機器人感)。
//        換上 RA 自己打磨過的眼神塊 —— 它原本擱在已停用的 kol-engine-kling.js 裡沒被使用。
// v6.48:🩳 瘦身 ~590 字(RA:4000 上限是所有人一樣的,差別在規則佔多少)。
//        實測拆解:4000 字裡只有 7% 在講「她要做什麼」,93% 是規則。
//        ① SCENE_IMG 789→345:功能子句一條不少,只砍解釋性贅述
//        ② 台詞封鎖行 124 字整條刪:與對嘴行前半完全重複
//        ③ 「She holds some of it back」26 字:無法執行的抽象詞
//        ⚠️ 沒有動:資產標註、商品鐵律、v5.33 光源同源、九宮格挑格規則(v6.34 已驗證有效)
// v6.47:🏷 白牌清洗器 _scrub() —— 失敗彈窗的「技術訊息」不再洩漏供應商。
//        PiAPI / Seedance / fal / Kling / Anthropic / 內部網址一律抹成「算力機」。
//        錯誤碼保留(工程師要用),但客戶看不到我們接了誰、用什麼模型。
// v6.46:🚧 最終硬牆 3980 —— 組完 prompt 後量【真實長度】,超過就重算並縮 tail(最多四輪)。
//        病:v6.45 的預算用 _probe 估算,但 prompt 組完後還會追加對嘴行等區塊,
//        漏算幾百字;語速修好後台詞 44→67 字,兩個一疊就送出 5139 字,
//        PiAPI 直接回 400 Invalid input(prompt exceeds 4000)。
//        教訓:預算用估算值推就一定會漏,要用組完後的真實長度守門。
// v6.45:🥇 全域權重讓位 —— tail 需要多少就給多少(上限1400),不夠就依詞序法反序讓位:
//        ① front(抽象風格)瘦身 → ② colorLine 退出。動作/台詞/標註/對嘴行永不犧牲。
//        治「前面照吃、tail 吃剩菜」,讓 3950 字內的規則真的全部送得進去。
// v6.44:🛡 商品鐵律預算保障下限 900 字 + 牆 3800→3950。
//        病:預算 = 總牆 − 前面全部,商品鐵律吃剩菜 → 前面一長它就餓死,
//        砍別的地方也沒用(砍 315 字,預算反而 708→677)。實測 10 條只送 3 條。
// v6.43:🏷 白牌文案 —— 客戶畫面上的「上游」改成「算力」。
//        白牌鐵律:客戶不該知道我們背後接了誰,也不該看到工程術語。
//        註解與 _dbg 內部訊息不動(客戶看不到,KOL_DEBUG 預設關)。
// v6.42:🚪 併發閘門 —— 同時最多 N 段(預設 2),沒位子就不送,不再送出去被 429 拒。
//        要等的是「前面跑完」(5-6 分鐘),不是「送完」—— 拉長提交間隔治不了。
//        計數用我們自己的輪詢(送出+1 / 輪詢結束-1):PiAPI 的 active_tasks 端點
//        實測【不含 seedance】,靠不住。上限可用 window.KOL_MAX_INFLIGHT 臨時覆寫。
// v6.41:⏳ 429 改成【排隊】而非放棄 —— 退避階梯 100 秒 → 約 12 分鐘。
//        病根:位子要等前面段落跑完(5-6 分鐘)才會空,但舊階梯 100 秒就放棄。
//        429 不扣點,多等沒成本;放棄卻讓前面已付費的段落整支報廢。
//        排隊訊息改成畫面可見(原本藏在 KOL_DEBUG 裡,客戶只會看到一片空白)。
// v6.40:👗 沒有服裝參考圖時,prompt 完全不提 [OUTFIT_IMG](治「LACEZ 影片裡她只穿內衣」)。
//        病根:服裝圖生成失敗被 catch 靜默吞掉,但四句「wearing [OUTFIT_IMG]」照寫 ——
//        模型找不到那張圖不會放棄,改抓場上唯一剩下的參考:商品照(內衣)。
//        順修:服裝圖失敗改成會喊(console + 畫面提示),不再默默過去。
// v6.39:🛑 提交失敗即中止後續段落(段2送不進去就不送段3 —— 那筆錢必定白花)
//        🕳 缺任何一段【完全不接片】,改交出已生成的分段檔(RA:少一段接起來牛頭不對馬尾)
//        ⏱ 提交間隔 1.5s→10s、退避 3/8/20s→10/30/60s(RA 實測定案)
// v6.38:🕳 缺口不跨接 —— 中間段掉了,不再把前後硬接在一起(缺尾巴是短了,缺中間是壞了)。
//        只接到第一個缺口為止;缺口後已生成的段落仍列在 segmentUrls,不會不見。
// v6.37:🕒 提交節流(1.5 秒)+ 429 退避重試(3s/8s/20s)—— 治「45 秒三段有一段 429 直接被放棄,
//        客戶付 45 秒拿到 30 秒」。429 是暫時性錯誤,不該判死。段數越多越需要(90 秒 6 段)。
//        順修錯誤抽取:JSON 後面接中文會讓 JSON.parse 爆掉,真正的失敗原因印不出來。
// v6.36:📐 詞序重排 —— 依「首要渲染機制」把提示詞排成 [主體]+[動作]+[光影/環境]+[末尾抽象]。
//        舊版 shared.front(抽象風格詞)排第一行,吃掉最高權重,主體被推到上千字後。
//        本次一個字都沒改,只換位置:文字零風險,純詞序實驗,可用 _testMultiShoe() 免費驗。
// v6.35:🔒 seed 斷鏈修復 —— 接片端(kol.html)算好的 runSeed 掛在每個 beat 上,
//        但 chunks 在 else 分支只複製 {beats},seed 被丟掉;opts 也沒帶 seed,
//        所以 stitchSeed 每次都掉進 Math.random() —— 「填號碼重現舊片」從來沒生效過。
//        修法:else 分支 push 時把 cur[0].seed 一起帶上;console 加印 seed 來源。
// v6.20:🧴 防油光「照抄 v5.22 驗過的完整原文」— v6.19 只抄前半(matte/no specular),漏掉後半語意錨
//        (no beauty filter/no smoothing/no retouching/an ordinary real person not a polished commercial)
//        =真正壓油光的那半。補完整措辭到 lean 兩條 front,不綁開關。保留自然光(soft diffused)只拔油光。
// v6.19:🧴 防油光護欄「永遠在」— 舊版把「霧面膚質·無油光」綁在 _lookFront(色板師開關),
//        色板一關(如驗場景時)臉就上 AI 油光。改成 lean 路兩條 front(色板 look / 陽春 generic)
//        都固定帶「柔散自然光·霧面膚質·無油光 specular·無硬高光」——依 v5.22 驗證措辭,只拔油光、
//        保留自然光影(不是把光全消)。修「接 PiAPI 後臉油亮」的回歸。
// v6.18:🎯 智能資產選配器 Phase 1b(臉角度)— 保險絲 window.KOL_FACEANGLES(預設關=單張正臉不變)。
//        開啟:讀 beats 的 angle → resolveKolSheet 挑對應角度臉 → 傳 kolFaceDriveIds(Worker 排最後幾格·9格自動停);
//        每 beat 臉前綴 [Image1]→[FACE_角度]佔位(Worker 換真 [ImageN],沒對應退 [Image1])。殺抽卡:角度有真圖可抄。
//        🔴 商品(collectBeatProducts)/場景(自傳優先)一律不動。沒 _sheet 的 KOL 自動退單張。
// v6.17:🗺️ 場景九宮格接線 — 保險絲 window.KOL_SCENEGRID(預設關=生產走單張場景圖不變)。
//        開啟時:runStitchFlow 改叫 environment.generateSceneGrid(藍圖→8角度空間庫),失敗自動退單張;
//        [SCENE_IMG] 標註升級成「多角度空間庫·提取佈局·別把格線畫進畫面」。修「場景跨段飄」。
//        ⚠️ 標註較長,PiAPI 主力路開九宮格會貼/爆牆 → 測九宮格建議走 fal 路(provider=fal,無牆)。
// v6.16:🎬 結尾停+硬切(match cut)— 保險絲 window.KOL_MATCHCUT(預設關=生產零影響)。
//        開啟時:分鏡標記 Hard cut→Match cut + 交棒句「同一瞬間·換角度·不重演·結尾停settled」;
//        且 look 上限自動降 200→150 讓位交棒句(不撞牆)。解「動作趕/硬切跳」,match cut=同一
//        故事瞬間兩視角(非舊接棒的「繼續做動作」→不會重演)。付費批次 A/B 驗,建議先在 ly(短look)測。
// v6.15:🎨 色板師 A案2.0 — 品牌 look 改「當 front 取代 generic realism」(不再塞色板行到 LOCKED 後)。
//        取代≠疊加 → 省字;look 來源=brand_packs.photography_style(沒設→iPhone 原生預設)。
//        固定加膚色護欄(業界:膚色另一道,防高對比款把臉搞油);look 上限 200 字(字界切)防撞牆。
//        呼叫 KolColorboard.resolveLookLine。保險絲 KOL_COLORBOARD=false → 退回 generic。
// v6.14:🩳 1700 牆瘦身 — 色板師接線後 PiAPI(開語音)真實送出 ~2046 字已爆牆。
//        瘦 4 處固定開銷:LOCKED 標註區塊(-145)/prodRule(-116)/PiAPI 語音行(-78)/
//        台詞封鎖行(-44),含色板落 ~1663 字(距牆 ~37)。鐵律意思全保留(各參考圖角色鎖、
//        只講台詞、沒台詞不講話、不定格、同物件同尺度、口音 _accent 不動)。
//        ⚠️ 餘裕不寬:真實分鏡台詞很長那段仍可能貼牆 → 保險絲 window.KOL_COLORBOARD=false
//        當場 A/B;若常態貼牆再瘦 kol-colorboard.js 色板行(-36,下一檔)或走 B 案(色板圖當參考圖)。
// v6.13:🎨 色板師接線 — generateSegment 內 await KolColorboard.resolveColorLine(brandId 直綁 brand_packs)
//        → 塞 opts.shared.colorLine → buildMultiShotPrompt(A/B 兩路)插入「整體色調傾向品牌色卡」一行
//        (soft/natural·不加對比·不招烤肉紋)。PiAPI lean 重組補帶 colorLine 不掉色板。
//        保險絲 window.KOL_COLORBOARD=false。⚠️ 色板行 ~241 字 → 注意總 prompt 撞 1700 牆,爆牆換標註瘦身版。
//        (檔頭版本先前 lag 在 v6.4,實際內容已到 v6.12 鎖臉;本次一併更正)
// v6.2：照分鏡秒數切 15 秒 chunk + 每個 chunk 用自己的角度圖 + beat 當 Shot(對齊 STEP2/STEP3 的 plan)。每段 = 多鏡頭 reference-to-video,原始 KOL 照當 [Image1] 鎖臉
//       Seedance 2.0 reference-to-video,臉由模型層鎖死 → 跨段同一個又晴本人(不重畫、不換臉)。
//         · [Image1] = 又晴原圖   → 鎖臉(這是她舊片臉永遠對的原因)
//         · [SCENE_IMG]→[ImageN]  → 鎖家具/背景(空場景參考圖)
//         · [OUTFIT_IMG]→[ImageN] → 鎖服裝(無臉假人圖)
//         · 商品照            → 一起餵,鎖商品
//       走 seedance_submit(Worker 既有 reference-to-video action)+ webhook(episode_result)。
//       ⛔ 棄用:v5.x 的 nanobanana compose / image-to-video / 定裝照 anchor / pixverse 換臉 ——
//          那條會「每段重畫臉」→ 變不同人/第三個人(本場實測全失敗)。臉永遠交給原圖,不重畫。
// --------------------------------------------------------------------------
// v4.1：口音鐵律鎖 —— 在所有分段的唯一出海口送 fal 前,自動補口音(擋大陸腔)。
// v4.0：webhook 背景生成。v3.0：平行 —— 每段彼此不依賴 → 全部同時送、同時跑。
// --------------------------------------------------------------------------
// 設計原則:底層一次做對,半自動 / 全自動共用同一套。UI 只是薄薄一層。
// ==========================================================================
window.KolStitch = (function () {
  'use strict';

  // 🎯 v6.8:B(精簡敘事)定案為唯一預設路徑 —— 沒人手動關,接片就一律走 B。
  //   kol.html 那兩處 _shared 讀的是 window.LEAN_STITCH;這裡載入時補上預設 = true,
  //   所以 kol.html 一個字都不用改。(臨時要退回 A 版除錯才在 Console 設 window.LEAN_STITCH = false)
  if (typeof window !== 'undefined' && window.LEAN_STITCH === undefined) window.LEAN_STITCH = true;

  // ═══════════════════════════════════════════════════════════════════════
  //  🔒 v6.24 診斷保險絲 · window.KOL_DEBUG(預設關)
  //  ─────────────────────────────────────────────────────────────────────
  //  ★ 為什麼要有這個:客戶按 F12 就看得到 Console。原本這裡有多行 log 會印出
  //    後端供應商名稱、引擎名稱、[Image1] 這類內部術語,以及臉圖/商品圖的原始
  //    網址 —— 等於把整套生成配方攤開給人看,違反白標鐵律。
  //  ★ 做法:所有「內部診斷」一律走 _dbg(),預設完全靜音;
  //    RA 自己要看時在 Console 打一行:window.KOL_DEBUG = true
  //  ★ 客戶會看到的「進度文字」不受影響(那條走 onTick,本來就中性)。
  //  ★ 真正的錯誤訊息(throw / console.error)不關,否則出事查不到。
  // ═══════════════════════════════════════════════════════════════════════
  function _dbgOn() {
    return (typeof window !== 'undefined' && window.KOL_DEBUG === true);
  }
  function _dbg() {
    if (!_dbgOn()) return;
    try { console.log.apply(console, arguments); } catch (_) {}
  }

  // ---- 設定 ---------------------------------------------------------------
  const cfg = {
    workerUrl: 'https://kol-proxy.calm-sunset-6b66.workers.dev',
    password: 'raby2026', // Worker 每個 POST 都驗密碼,少了會被擋「密碼錯誤」
    pollIntervalMs: 5000,
    pollMaxTries: 240,
    // ═══════════════════════════════════════════════════════════════
    //  ⏱ 2026-09-12 v6.34:接片的計時要獨立,不跟生成共用
    //  ★ 病(RA 2026-09-12 實例):兩段同時送出,第二段跑了 9 分 2 秒,
    //    接片還沒開始就已經吃掉大半額度;fal 那邊排隊一慢就爆。
    //    30 秒都這樣,90 秒六段會更嚴重 —— 越長的片越容易在最後一步死掉。
    //  ★ 修法:接片自己算自己的 10 分鐘(120 × 5s),從接片開始才起算。
    //    ffmpeg 接片本來就快,10 分鐘綽綽有餘;分開算才不會被生成拖累。
    // ═══════════════════════════════════════════════════════════════
    composeMaxTries: 120,    // 5s × 240 = 20 分鐘上限
    pollTask: null,
  };
  function init(options) { Object.assign(cfg, options || {}); return cfg; }

  // ---- 底層工具 -----------------------------------------------------------

  // 打 Worker(所有 action 共用同一條)
  async function api(action, params) {
    const payload = Object.assign({ action }, params || {});
    payload.password = cfg.password;   // 每個請求都要帶密碼
    const res = await fetch(cfg.workerUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    let data;
    try { data = await res.json(); }
    catch (e) { throw new Error(_scrub(`[${action}] 回應不是 JSON（HTTP ${res.status}）`)); }
    if (data && data.ok === false) {
      // 🔬 v6.12.5 診斷:把 PiAPI 真正的原因(logs/detail)「單獨抽出來印一行」。
      //   之前 error 字串太長(含整段 prompt),logs 被擠到後面看不到 → 抽出來就短、會完整顯示。
      try { console.log('[KolStitch] 🔬 完整錯誤物件:', data); } catch (_) {}
      try {
        var _s = String(data.error || '');
        var _at = _s.indexOf('{');
        if (_at >= 0) {
          //  🩹 v6.37:舊寫法 slice(_at) 會把 JSON 後面的中文(如「(本次消耗的點數已自動退還)」)
          //    一起丟進 JSON.parse → SyntaxError → 真正的失敗原因印不出來(RA 2026-09-13 踩到)。
          var _endAt = _s.lastIndexOf('}');
          var _pi = JSON.parse(_endAt > _at ? _s.slice(_at, _endAt + 1) : _s.slice(_at));
          var _d = (_pi && _pi.data) || {};
          console.log('%c[KolStitch] 🔬 生成服務回傳的原因 logs =', 'color:#e11;font-weight:bold', _d.logs);
          console.log('[KolStitch] 🔬 detail =', _d.detail, '· code =', _pi.code, '· status =', _d.status);
        }
      } catch (_e) { console.log('[KolStitch] 🔬 抽取失敗原因失敗(把上面完整錯誤物件截圖即可):', _e); }
      try { _dbg('[KolStitch] 🔬 r2Refs(實際抓到的參考圖) =', data.r2Refs); } catch (_e2) {}
      //  💳 2026-10-16:方案限制(PLAN_LIMIT)要讓呼叫端認得出來 —— 不能被當成「Worker 抖動」而退回舊路照跑
      if (data.code === 'PLAN_LIMIT') {
        const _pe = new Error(data.message || data.error || '您的方案不支援這個長度,升級方案即可解鎖');
        _pe.code = 'PLAN_LIMIT';
        throw _pe;
      }
      throw new Error(_scrub(`[${action}] ${data.error || '未知錯誤'}`));
    }
    return data;
  }

  // 從任意回傳撈 URL：fal_poll 對不同任務用不同欄位（videoUrl / imageUrl / rawResult）
  // ═══════════════════════════════════════════════════════════════════
  //  🏷 v6.47 白牌清洗器(RA 2026-09-13:技術訊息也不准出現供應商名稱)
  //  ★ 病:失敗彈窗的「技術訊息」直接把上游原文貼出來 ——
  //    「PiAPI 提交失敗 [400]: {...seedance-2-fast-less-restriction...}」
  //    等於把我們接了誰、用什麼模型、webhook 網址全部給客戶看。
  //  ★ 一律改稱【算力機】。錯誤碼保留(工程師要用),供應商與模型名稱一律抹掉。
  //  ★ 這是最後一道關:不管上游回什麼、不管哪一層丟出來,只要會顯示給人看就先過這裡。
  // ═══════════════════════════════════════════════════════════════════
  function _scrub(t) {
    try {
      return String(t == null ? '' : t)
        .replace(/https?:\/\/[^\s"'\\)]+/gi, '(內部位址)')
        .replace(/seedance[-\w.]*/gi, '算力機')
        .replace(/\bpiapi\b/gi, '算力機')
        .replace(/\bfal(\.ai|_\w+|\.media)?\b/gi, '算力機')
        .replace(/\bkling\b/gi, '算力機')
        .replace(/\bheygen\b/gi, '算力機')
        .replace(/\bbytedance\b/gi, '算力機')
        .replace(/\banthropic\b|\bclaude[-\w.]*/gi, '文案引擎')
        .replace(/\bphotoroom\b/gi, '去背服務')
        .replace(/(算力機\s*){2,}/g, '算力機 ');
    } catch (_) { return String(t || ''); }
  }

  function pickUrl(r) {
    if (!r) return null;
    var u = r.videoUrl || r.imageUrl ||
            (r.video && r.video.url) || r.video_url ||
            (r.images && r.images[0] && r.images[0].url) ||
            (r.image && r.image.url) ||
            (r.output && r.output.video && r.output.video.url) ||
            r.url || null;
    if (u) return u;
    if (r.rawResult) {
      try {
        var o = JSON.parse(r.rawResult);
        return o.video_url ||
               (o.video && o.video.url) ||
               (o.images && o.images[0] && o.images[0].url) ||
               (o.image && o.image.url) || null;
      } catch (e) {}
    }
    return null;
  }

  // webhook 輪詢 —— 問 episode_result(seedance_submit / kling_submit / video_compose 共用)。
  // 🆕 v6.7:R2 還沒結果時,每 4 輪順手問一次 fal_poll 拿真實狀態,把「pending」翻成人話。
  //   動機:客戶只看到 pending×100 會以為壞了(Wishlist⑤ STEP2 生成無回饋 = 最高商業風險)。
  //   ⚠️ 不露引擎名(商業鐵律):只講「排隊中/生成中」,不講 fal / Kling / Seedance。
  const _STATUS_TEXT = {
    IN_QUEUE: '排隊中…(前面還有工作)',
    IN_PROGRESS: '生成中…',
    COMPLETED: '收尾中…',
  };
  async function pollEpisode(reqId, brandId, onTick, endpoint, maxTries) {
    if (!reqId) throw new Error('pollEpisode 缺少 reqId');
    const brand = brandId || 'unknown';
    const _tries = maxTries || cfg.pollMaxTries;   // ⏱ v6.34:呼叫端可給自己的額度
    let lastReal = '';
    for (let i = 0; i < _tries; i++) {
      try {
        const r = await api('episode_result', { brandId: brand, reqId });
        const st = String(r.status || 'pending').toLowerCase();
        if (st === 'done' && r.videoUrl) return r.videoUrl;
        if (st === 'failed') throw new Error('生成失敗：' + (r.error || '未知'));

        // 每 4 輪問一次真實狀態(輕量查詢,不燒點數);查失敗就沿用上一次的字。
        // ═══════════════════════════════════════════════════════════
        //  🛟 2026-09-12 v6.33:主動問上游【拿到成品就直接用】
        //  ★ 病(RA 2026-09-12 實例):PiAPI 09:23:57 就顯示「完成的」,
        //    前端卻一路空等到 20 分鐘逾時。RA 手動打一次 fal_poll,
        //    立刻回 COMPLETED + videoUrl —— 東西一直都在,只是沒人去拿。
        //  ★ 病因:舊版每 4 次確實會問上游,但【只讀 status 拿去顯示文字】,
        //    把回傳裡的 videoUrl 丟掉。等於拿到鑰匙卻沒開門。
        //    webhook 一掉,episode_result 永遠 pending → 撐滿 240 次。
        //  ★ 修法:同一個呼叫,多看一眼有沒有成品,有就直接 return。
        //    webhook 正常時行為不變(episode_result 會先回),
        //    webhook 掉包時這條救得回來。零額外成本。
        // ═══════════════════════════════════════════════════════════
        if (endpoint && i % 4 === 0) {
          try {
            const fp = await api('fal_poll', { requestId: reqId, endpoint: endpoint });
            const raw = String((fp && fp.status) || '').toUpperCase();
            if (raw) lastReal = _STATUS_TEXT[raw] || raw;
            const rescued = (fp && (fp.videoUrl || fp.video_url || fp._url)) || '';
            if (rescued && raw === 'COMPLETED') {
              _dbg('[KolStitch] 🛟 webhook 沒回來,改從上游直接取回成品 →', rescued);
              return rescued;
            }
          } catch (_) {}
        }
        if (onTick) onTick(i, lastReal || '準備中…');
      } catch (e) {
        if (String((e && e.message) || '').indexOf('生成失敗') !== -1) throw e;
      }
      await new Promise(res => setTimeout(res, cfg.pollIntervalMs));
    }
    throw new Error('等待逾時(超過 ' + (_tries * cfg.pollIntervalMs / 60000) + ' 分鐘還沒回來)');
  }

  // fal_poll 輪詢 —— 舊路徑/extractLastFrame 用(v5.1 的 i2v 已改 webhook,這條保留不刪)。
  async function defaultPoll(submitResult, onTick) {
    const { requestId, endpoint, statusUrl, responseUrl } = submitResult;
    for (let i = 0; i < cfg.pollMaxTries; i++) {
      const s = await api('fal_poll', { requestId, endpoint, statusUrl, responseUrl });
      const url = pickUrl(s);
      if (url) return Object.assign({}, s, { _url: url });
      const status = String(s.status || '').toUpperCase();
      if (status === 'FAILED' || status === 'ERROR')
        throw new Error('生成失敗：' + JSON.stringify(s).slice(0, 300));
      if (onTick) onTick(i, status || 'IN_PROGRESS');
      await new Promise(r => setTimeout(r, cfg.pollIntervalMs));
    }
    throw new Error('輪詢逾時（超過 ' + (cfg.pollMaxTries * cfg.pollIntervalMs / 60000) + ' 分鐘）');
  }
  function poll(submitResult, onTick) {
    return (cfg.pollTask || defaultPoll)(submitResult, onTick);
  }

  // ---- 積木 ---------------------------------------------------------------

  // 抽尾幀（舊路徑用,保留）
  async function extractLastFrame(videoUrl, onTick) {
    const sub = await api('extract_frame', { videoUrl, frameType: 'last' });
    const done = await poll(sub, onTick);
    const url = pickUrl(done);
    if (!url) throw new Error('抽尾幀沒拿到圖片 URL');
    return url;
  }

  // v6.2 多鏡頭 prompt:一次生成、內含多個 Shot(角度切換),家具/臉跨鏡頭鎖。
  //   beats = [{prompt, durationSec}] 或字串陣列;timecode 照每個 beat 的真實秒數排(尊重分鏡)。
  //   [Image1]=KOL角度圖(臉錨)· [SCENE_IMG]=同一間房 · [OUTFIT_IMG]=同一件衣服(Worker 換成真 [ImageN])。
  // 🆕 分段綁圖:從 beats 收集「每段各自的商品圖」,去重保序,回傳 url→[ImageN] 對照。
  //   [Image1] 固定是臉 → 商品從 [Image2] 起算,順位 k 的商品 = [Image(k+2)]。
  //   沒有 beat 帶 productUrl → 走原本「全片一個商品」舊路(向後相容)。
  //  ═══════════════════════════════════════════════════════════════
  //  🤝 v6.68 商品接觸鏈 —— 位置照【詞序黃金法則】(RA 2026-09-14 拍板)
  //   ★ 主體最前 → 動作/商品互動 → 光影/環境 → 抽象風格墊底。
  //     接觸鏈講的是【她怎麼碰這個商品】= 商品互動,不是風格,
  //     所以它跟商品鐵律(不准變大小)相鄰,不能墊到最末尾跟色板混在一起 ——
  //     同一句話搬到低權重區,等於悄悄降權,看起來有寫其實沒份量。
  //   ★ 抓拍框感則相反:那是全局調性,留在末尾 front 是對的。
  //  ═══════════════════════════════════════════════════════════════
  //  ═══════════════════════════════════════════════════════════════
  //  🛑 v6.70(2026-09-14)接觸鏈【停用】—— 保險絲 window.KOL_CONTACT_CHAIN(預設關)
  //   病灶(RA 2026-09-14 實測):v6.68 把這句從被覆蓋的 front 搬到【商品互動區】,
  //     權重整個拉高。它要求模型「點名哪隻手、哪幾根手指、抓在商品的哪個位置」——
  //     模型於是很用力去演手指的抓握,身體姿勢跟著扭曲,出現這之前從沒發生過的手部異常。
  //   ★ 更關鍵的是【今天的商品根本不拿在手上】(內衣是穿的),
  //     這組規則對這類商品完全用不到,卻還佔著高權重位置在干擾畫面。
  //   ★ RA 鐵律:人本來就會拿東西,不需要教。寫了反而讓它去「處理手」。
  //   ★ 未來要恢復,正確做法是【這一格真的有商品在手上時才注入】,
  //     而不是整支片無條件送。
  //  ═══════════════════════════════════════════════════════════════
  const _CONTACT_CHAIN =
    (typeof window !== 'undefined' && window.KOL_CONTACT_CHAIN === true)
      ? 'when she handles it, it answers to gravity and its material, travels visibly in her hand, and is set down before released; '
      : '';

  function collectBeatProducts(beats) {
    const list = (beats || []).map(function (b) { return (typeof b === 'string') ? {} : (b || {}); });
    const urls = []; const idx = {};
    list.forEach(function (b) {
      const u = b.productUrl;
      if (u && idx[u] === undefined) { idx[u] = urls.length; urls.push(u); }
    });
    return {
      urls: urls,
      has: urls.length > 0,
      tagOf: function (u) { return (u && idx[u] !== undefined) ? ('[Image' + (idx[u] + 2) + ']') : ''; }
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  //  🔊 v6.25 語音／對嘴行(抽成函式)
  //  ★ 為什麼要抽出來:原本這段是在 prompt 全部組完【之後】才 += 上去的,
  //    所以它永遠排在最尾巴 —— 而 1700 超標時就是從尾巴切。
  //    等於「對嘴指令」是每次超標的第一個犧牲者,人沒開口卻有旁白就是這樣來的。
  //  ★ 抽成函式後可以【提早算長度】,讓預算把它算進去,並【提早插入】到台詞旁邊。
  //  ⚠️ 文字內容一字未改,只改「算的時機」與「站的位置」。
  // ═══════════════════════════════════════════════════════════════════════
  // ════════════════════════════════════════════════════════════════
  //  🫀 _lifeLine() 生命感層 · v6.27 · 2026-09-12
  //  ───────────────────────────────────────────────────────────────
  //  ★ 為什麼拆出來：2026-09-12 實拍 30 秒二段實測，同一行裡的八個要求，
  //    【越靠前的越被執行，越靠後的越被無視】：
  //      照台詞念、對嘴準（最前面）    → ✅ 做到
  //      手勢（中段）                  → ⚠️ 只有前臂在飄
  //      眨眼 / 視線 / 眼裡有光（中後段） → ❌ 10 秒零次眨眼、瞳孔不動、眉毛不動
  //      關節 / 重心過髖（最尾巴）      → ❌ 腳釘死、髖不動
  //    → 對嘴是【技術規格】，眨眼重心是【表演】，擠在一行必死。拆成兩個區塊。
  //
  //  ★ 全面改正面描述：舊版寫 'Never statue-still'、'never jerky or puppet-like'——
  //    本檔 541 行的教訓寫得很清楚【影片模型對否定句極不敏感，點名即召喚】。
  //    我們對模型講了兩次 puppet，它就給了一個 puppet。
  //    → 一個否定字都不留，全部改成【她到底在做什麼】。
  //
  //  ★ 寫得可數：'every two to three seconds' 比 'relaxed blinking' 有效。
  //    模型對【频率數字】有反應，對【形容詞】沒反應。
  //    2026/9 提示詞邏輯：少寫「AI 已經會的」，多寫「你到底要拍什麼」。
  //
  //  ★ 順序：【眼睛在最前面】。RA 的痛點是眼神，而這行尾巴還是會被稀釋，
  //    所以最想要的排第一句。身體/重心排後面。
  //
  //  ⚠️ 尚未修的洞（原注解已記，本次不動）：_buildVoiceLine 開頭
  //     generateAudio !== true 就 return ''，代表【關掉聲音時連生命感層也沒了】。
  //     要治得把 _lifeLine() 搬到該 return 之前的共用層，動到呼叫端，另案。
  // ════════════════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════════════════════════
  //  🏠 _groundLine() 空間落地 · v6.30 · 2026-09-12
  //  ─────────────────────────────────────────────────────────────────────────
  //  ★ 病(RA 2026-09-12 實測,她講了三次我才聽懂):
  //    同一支 30 秒,第 1 段 75 分、第 2 段 10 分。第 2 段是「殭屍視訊鏡頭」——
  //    正面、置中、臉佔滿畫面、背景糊成一團。
  //  ★ 本機把兩段真正送出的字組出來對照:2364 字 vs 2351 字,
  //    2200 多字【一模一樣】(front/資產標記/Voice/Performance/tail 全同),
  //    唯一差別是那一行分鏡中文。逐詞量化:
  //        空間物件  第1段 4(座位/桌面/窗/杯)  第2段 0
  //        身體接觸  第1段 3(撐/托/坐)        第2段 0
  //        臉部細節  第1段 2                   第2段 5
  //        景別      中遠景                     特寫
  //  ★ 所以【資產每段都有帶,但第2段沒有任何一句去調用它】。
  //    RA 的口訣第二句就是答案:資產負責穩定,【標註負責調用】,提示詞負責鏡頭。
  //    場景圖給了,沒有話叫它去用,模型就只能照 [Image1] 那張正面臉照畫。
  //  ★ 而且這是結構性的,不是運氣:「收尾」那格本來就在寫反應與表情,
  //    寫臉就不寫空間 → 不寫空間就退回臉照。90 秒六段會連爛五次。
  //  ★ 修法放共用層:STEP2 與 STEP3 共用 buildMultiShotPrompt,
  //    寫在這裡 = 第 1 到第 6 段每一段都有,不用抽取、不用傳遞、不會漏。
  //  ★ 公版原則(RA 指正過兩次,務必守住):
  //    ① 不指定場景 —— 咖啡廳/辦公室/湖邊/機場/操場 都要成立,
  //       所以只講「跟現場真實存在的東西有接觸」,不寫「窗邊」這種咖啡廳答案。
  //    ② 不指定位置 —— 她可以走動、換位子,走路也算接觸(腳踩在地上、經過旁邊)。
  //    ③ 不帶動作過去 —— 只講靜態關係,不帶上一段的動詞,
  //       否則踩 storywriter v5.18 那個雷(接棒句造成後段重演)。
  //    ④ 商品沿用既有機制 —— 第 11 條已管狀態進度(拿出來只能一次),
  //       這裡只說「已經在手上/桌上的就維持著」,不叫她重新拿。
  // ═══════════════════════════════════════════════════════════════════════════
  function _groundLine() { return ''; }   // v6.31:已併入 _lifeLine,保留空殼避免外部呼叫出錯

  // 🏠 v6.31:Grounding 與 Performance 合併成一塊。
  //   兩者重疊(都在講她的身體與手上的東西),分開寫多花 175 字,
  //   而那 175 字剛好把【背景生活】那條規則擠出預算 —— 那條是今天剛驗證
  //   路人回來的功臣,不能為了新規則犧牲舊戰果。合併後意思一字不減。
  function _lifeLine() {
    const P = _pron();
    //  🩳 v6.53 整併:原本三句講同一件事(在場景裡/碰到東西/特寫留環境)合成一句;
    //    「Never planted centre-frame squared to the lens」刪除 —— Worker 第10/18條
    //    已經有三處在管「不准看鏡頭、不准死盯」,跨層重複(RA 要求統整)。
    //  🎭 v6.56 表演(同一個原則:講機制,不逐條展開)
    //  ★ 舊版 932 字寫了六句:接地/指名情緒/一閃而過/同步爆發/眼裡有光/視線飄開。
    //    其中「一閃而過」與「同步爆發」是同一件事的兩面,眼神那兩句可以併成一句。
    //  ★ 保留的機制一個都沒少:
    //    ① 在場景裡不漂浮 ② 情緒要有理由(哪一種、為什麼)
    //    ③ 來得快去得快、不准掛著同一個表情 ④ 強情緒同時發生不是分解動作
    //    ⑤ 眼神跟著話走、想事情時飄開再回到對方
    //  ⚠️ ③④ 是 RA 2026-07 打磨出來的反浮誇機制,⑤ 是反眼神空洞,不准再砍。
    //  🩳 v6.67:「is inside the location, not in front of it」與光學段「光照到她的方式跟照到
    //    其他東西一樣」講同一件事,刪掉;只留可執行的兩項。省約 70 字。
    //  🎭 v6.68:表演三句壓成機制版(RA 的尺:講機制,不寫流水帳)。
    //   ★ 舊版 386 字把「表情要有理由→哪一種笑→為什麼→來得快去得快→不是分解動作→
    //     不准整段同一個表情→眼裡有光→強調字變亮→視線飄開再回來」一步一步寫。
    //   ★ 機制其實只有兩條:①表情有起因、快來快走、全身同時發生 ②視線跟著話走、有落點。
    //     模型本來就懂這些詞,不需要被教定義。實測用不到一半的字講同一件事。
    //   ★ 接地句保留:那是【她】的身體接地,跟商品接觸鏈是兩件事,不是重複。
    //  🎭 v6.68:表演【通則】移交內容層 —— 只留「接地」這條渲染約束。
    //   ★ 病(跨層重複):Worker storyboard_expand 第 18 條已規定鏡頭欄要寫微動作鏈、
    //     情緒用演的不用說的;第 22 條規定有台詞的 beat 要標「怎麼說」。
    //     而這裡又寫一次「表情要有理由/眼裡有光/視線飄開再回來」—— 同一件事兩層各一份。
    //   ★ 誰該擁有它:分鏡知道【這一集演什麼】,front 只能寫通則。通則寫在這裡是稀釋,
    //     而且它佔的字正好是抓拍框感與接觸鏈需要的空間(RA 2026-09-14 拍板:那兩個必須救)。
    //   ★ 留下的接地句不是表演指導,是【渲染約束】:身體要碰到真的東西、特寫也要留一點環境,
    //     那治的是「人浮在畫面上」,Worker 管不到。
    return 'Performance: ' + P.p + ' body always touches something really there, and even the tightest close-up keeps a piece of the place in frame.';
  }

  function _buildVoiceLine(opts) {
    if (!opts || opts.generateAudio !== true) return '';
    const _nat = opts.nationality
      || (window.S && window.S.selectedKol && window.S.selectedKol.persona && window.S.selectedKol.persona.nationality)
      || 'tw';
    const _accent = (typeof window.natToAccent === 'function') ? window.natToAccent(_nat) : 'Taiwanese Mandarin';
    // ═══════════════════════════════════════════════════════════════
    //  🫀 2026-09-11 · 生命感層補回 PiAPI 路(RA 現場抓到:眼珠死掉)
    //  ───────────────────────────────────────────────────────────────
    //  ★ 病:這條 PiAPI 分支是【瘦身版】,把 fal 版的生命感層整組砍了 ——
    //    眨眼、視線流轉、手勢、重心轉移、點頭,全部只剩一句
    //    「Never statue-still」。等於只告訴模型「動就對了」,沒說怎麼動。
    //    現場症狀:①眼珠像死的/快掉出來 ②跳舞動作僵硬像猴子。
    //
    //  ★ 病因查證(2026-09-11 翻 git 歷史,不是推測):
    //    比對 50f4915c(07-21)· 9b835190(08-21)· dc6b885f(08-23)
    //    · 87fc1efe(09-05)四個版本 —— PiAPI 這行【從頭到尾都是短的】,
    //    一字未改。所以它不是被砍掉的,是【從來沒有過】。
    //    生命感層一直只長在 fal 那條路上。
    //    → 真正發生的事:v6.9 把預設引擎從 fal 換成 PiAPI 的那一刻,
    //      生命感層就跟著消失了 —— 換路的時候沒有人把這段文字帶過去。
    //      RA 記得「以前眼珠有生命」是對的,那些是 fal 生的影片。
    //  ★ 補回來不會撞牆:2026-09-05 已查證【1700 不是牆】(見下方
    //    _WALL:實測 2046 字照樣成功,error code 0、點數正常扣),牆是 3000。
    //
    //  ★ 補回來的量:整行 277 → 510 字(fal 完整版是 544)。
    //    沒有照抄 fal 版全文 —— fal 那版前半在講台詞限制,PiAPI 這版
    //    已經用更短的句子講完了。只補【身體與眼神】那半。
    //  ★ 另外針對「猴子」補了關節/重心/不准像木偶,fal 版沒有這句 ——
    //    版本記錄裡的「步態骨骼」在 PiAPI 路上從來沒有過。
    //
    //  🩹 2026-09-11 當日回修:原本寫 'when she moves or dances' ——
    //    這行是 shared.voiceLine,【每一段都會帶】。實測 2 beat:
    //    Beat 2 的分鏡明明寫「慣性停下來、微微喘氣」,結果她又轉了一圈。
    //    病因:'dances' 被模型當成【要演的動作】,不是條件句。
    //    跟第 1070 行 v7.1 關掉文字接棒是同一種錯 —— 描述性的字
    //    寫進 prompt 就會變成指令。改成中性的 'shifts or turns',
    //    要跳舞由分鏡卡自己講,通則不准指定動作種類。
    //
    //  ⚠️ 已知的另一個洞(這次沒動):整支 _buildVoiceLine 開頭是
    //    generateAudio !== true 就 return '' —— 也就是【關掉語音時,
    //    兩條路都完全沒有生命感層】。那要把身體那半搬出這個函式才行,
    //    動的範圍比較大,另案處理。
    // ═══════════════════════════════════════════════════════════════
    if ((opts.provider || 'piapi') === 'piapi') {
      return 'Voice & lip-sync: ' + _pron().s + ' speaks the written dialogue word for word in natural ' + _accent + ', nothing added or changed, accurate lip-sync; shots with no line stay silent, mouth still.\n' + _lifeLine();
    }
    return 'Voice & lip-sync: ' + _pron().s + ' speaks ONLY the written dialogue, word for word in natural ' + _accent + ' — never improvise, add, drop, repeat or change any words, numbers or prices; clear articulation, accurate lip-sync, natural conversational pace. In any shot with no written line (eating, tasting, holding or showing the product, reacting) ' + _pron().s + ' stays silent, mouth still, only ambient sound.\n' + _lifeLine();
  }

  //  👗 v6.40 服裝鎖旗標 —— 沒有服裝參考圖時,prompt 裡【完全不出現 [OUTFIT_IMG]】。
  //  ★ 病(RA 2026-09-13 實測·LACEZ 內衣品牌):服裝參考圖沒生出來(1192 行的 catch 把錯誤吞了),
  //    outfitImageUrl = null,但 prompt 照樣寫了四句「wearing the exact outfit of [OUTFIT_IMG]」。
  //    模型讀到「穿著〔指向空無的東西〕」不會放棄,它會自己找一張圖來填 ——
  //    而身上唯一剩下的參考是商品照,商品照就是內衣,於是她在咖啡廳只穿內衣。
  //  ★ 為什麼不是補一句「請穿外衣」:那是加規則。懸空的指令比沒有指令更危險,
  //    正解是【拿掉打架的那一方】—— 沒有服裝圖就別提服裝,讓臉圖決定她穿什麼(臉圖裡她穿著衣服)。
  //  ★ 旗標在 generateSegment 開頭設定;prompt 是同步組的,不會跨段互相污染,
  //    而且整支片共用同一個 outfitImageUrl,即使同時組也是同一個值。
  let _segHasOutfit = true;
  //  v6.86(2026-12-19)本段有沒有商品參考圖。沒有 → 不寫「[Image2] = the product」標註與「Also keep the product locked」,
  //  否則 PiAPI 只收到 臉+場景 兩張圖時,[Image2] 同時被說成商品和場景。有商品圖 → 行為與 v6.85 完全相同。
  let _segHasProduct = true;

  function buildMultiShotPrompt(beats, totalSec, shared, continuityFrom) {
    const list = beats.map(function (b) { return (typeof b === 'string') ? { prompt: b } : b; });
    const n = Math.max(1, list.length);
    const dur = totalSec || 15;
    const pad = function (x) { return String(Math.round(x)).padStart(2, '0'); };
    const bp = collectBeatProducts(list);   // 🆕 分段綁圖

    const carry = continuityFrom
      ? ('Continuing seamlessly from the previous moment — ' + _pron().s + ' has just ' + continuityFrom
         + '. Pick up the action naturally from exactly that point; do NOT restart, reset or re-establish the scene.\n\n')
      : '';

    if (shared && shared.front) {
      const prodRule = bp.has
        ? ('the product is never zoomed or resized within a shot; ' + _CONTACT_CHAIN)   /* v6.56:shape/proportions 已在標註區,這裡只留「鏡頭內不准變大小」*/   /* v6.53:刪「different shots show…」,標註區已說 each shot names the one it uses */
        //  ✂️ v6.72:193 → 115 字。舊句用七個說法講「不變大小」,收成一句。
        //  ⚠️ 但【hand-scale(手掌當比例尺)一定要留】—— RA 指正:那是當初為了治
        //    「商品在鏡頭之間亂變大小」特地加的。模型沒有絕對尺寸的概念,
        //    但它知道手有多大 —— 用手當參照,商品大小才穩得住。
        : (_pron().s + ' holds the same product at its true size against her hand in every shot, never resized between cuts; ' + _CONTACT_CHAIN);
      //  📦 2026-09-05:商品圖【一直沒有在清單裡被宣告】。
      //    實測任務 03c0171d:清單宣告了 Image1=身份 / Image3=服裝 / Image4=場景,
      //    但商品是 [Image2],全篇只在最後一句 PROP 出現一次,前面模型完全不知道它是什麼。
      //    ★ 刺蝟星球實務指南明確警告:「圖片順序和提示詞引用對不上,
      //      很容易出現人物拿錯道具、場景識別錯誤」——這正是那個坑。
      //    ★ [Image1] 固定是臉,商品從 [Image2] 起算(見 collectBeatProducts),
      //      所以這裡宣告 [Image2] 一定對得上。
      const prodDecl = bp.has
        ? '[Image2] onward = the products (each shot names the one it uses; keep every detail of each identical). '
        : (_segHasProduct ? '[Image2] = the product (keep its shape, proportions, colour, material and any logo identical; never mirrored or flipped). ' : '');
      const _mc = (typeof window === 'undefined' || window.KOL_MATCHCUT !== false);  // 🎬 v6.85 match cut 改預設開(RA 10/31);window.KOL_MATCHCUT=false 才關
      // 🗺️ 場景九宮格 —— 2026-08-23 改為【預設開】。
      //   理由:跨段場景飄移是已知的老問題,九宮格本來就是為它做的,
      //   沒必要再測一輪確認「文字擋不住」。
      //   ★ 保險絲反轉:預設開,顯式 window.KOL_SCENEGRID = false 才關。
      const _sg = (typeof window === 'undefined' || window.KOL_SCENEGRID !== false);
      const _fa = (typeof window !== 'undefined' && window.KOL_FACEANGLES === true);  // 🎯 v6.18 多角度臉選配保險絲,預設關(每 beat 臉前綴用)
      //  📐 v6.36 詞序重排(黃金公式:[主體]+[動作]+[光影/環境]+[末尾抽象風格])
      //  ★ 病因:模型有「首要渲染機制」—— 排前面的詞權重高,排後面的被稀釋。
      //    舊版把 shared.front(真實度/膚質/防油光 = 純抽象風格詞)放【第一行】,
      //    等於讓抽象詞吃掉最高權重,而主體與動作被推到上千字之後。
      //  ★ 本次【一個字都沒改】,只換位置 —— 文字內容零風險,純詞序實驗。
      //    (防油光原文屬 v5.22 鐵律,禁止改寫;搬家不算改寫。)

      // ═══ ① 主體(最前·錨定視覺焦點)═══
      let bodyB = 'Reference images are LOCKED assets, each the single source of truth for its element — keep identical in every shot: '
        + '[Image1] = identity (same face, hair, body proportions, vibe; one person). '
        + (_segHasOutfit ? '[OUTFIT_IMG] = outfit (same garment throughout; do not restyle). '   /* v6.66:fabric/pattern/colour/cut 逐項列舉與第一句 keep identical in every shot 重複 */ : '')
        + prodDecl
        + (_mc ? 'Match cuts only — same moment, new angle, no re-perform; a shot can cut while she is still moving. ' : '')
        + '\n\n'
        + carry;

      // ═══ ② 動作與台詞(緊接主體)═══
      let tb = 0;
      for (let i = 0; i < n; i++) {
        const bSecB = list[i].durationSec || Math.max(1, Math.round(dur / n));
        const tb0 = tb, tb1 = (i === n - 1) ? dur : Math.min(dur, tb + bSecB);
        const markerB = (i === 0) ? 'Shot 1' : ((_mc ? 'Match cut to Shot ' : 'Hard cut to Shot ') + (i + 1));
        const _tagB = bp.tagOf(list[i].productUrl);
        const _prodB = _tagB ? (' ' + _pron().S + ' is holding ' + _tagB + ' — this exact product in this shot.') : '';
        bodyB += '[00:' + pad(tb0) + '-00:' + pad(tb1) + '] ' + markerB + ': ' + ((_fa && list[i].angle && String(list[i].angle).toLowerCase() !== 'front') ? ('[FACE_' + String(list[i].angle).toUpperCase().replace(/[^A-Z0-9]/g, '') + ']') : '[Image1]') + ' ' + (list[i].prompt || '') + _prodB + '\n';
        tb = tb1;
      }
      //  🩳 v6.48:這句與對嘴行前半完全重複(兩句都在講「只講寫好的台詞、不准即興、不准編價格」),
      //    而對嘴行那份還多帶了口音與「沒台詞就閉嘴」。留一份就好,省 124 字。
      //  🔊 v6.25 對嘴行搬家:緊貼台詞規則(引號講的就是它)。v6.36 維持緊貼不動。
      if (shared.voiceLine) bodyB += '\n' + shared.voiceLine;

      // ═══ ③ 光影與環境(中段·在主體穩定後才建模)═══
      bodyB += '\n\n'
        + ((_sg && _sceneMode !== 'photo')   // 🏕 v6.80:客戶原照走下面那句(保留照片裡的人)
           //  ✂️ v6.72:252 → 175 字。「鎖佈局/材質/顏色」與「每顆挑符合景別的那一格並保持不動」併句。
           //  🏚 v6.73(2026-09-15)加一句【有人在用的痕跡】—— RA 指出舊句只是【允許】
           //    裡面的生活變動(the life inside it does not stay fixed),那是被動的:
           //    允許 ≠ 會發生,模型沒被要求就照九宮格那張乾淨的圖演,結果還是像樣品屋。
           //    ★ 改成一句事實:「東西留在上一次被放下的位置」——
           //      它同時涵蓋杯子沒收、紙巾揉著、椅子沒推回去、袋子掛在椅背、桌上有水痕,
           //      但【一個物件都沒點名】。列物件反而會每支片都出現同樣那幾樣,變成新的樣品屋。
           //    ⚠️ 九宮格【生成端】的生活痕跡在 kol-environment v5.27,這句是補在【影片端】,
           //      讓它不要把那些痕跡整理掉。
           ? '[SCENE_IMG] = one location seen from several camera positions; its layout, materials and colours stay fixed while the life inside it does not; the place is in use rather than staged, things sitting where they were last put down; each shot holds the panel matching its size; the grid lines never appear in the video. '
           //  🧍 v6.79(2026-09-18)RA 實測:「我提供的照片本身有人啊?」——
          //   舊句寫死「這張只給空的空間、裡面的活動不鎖」,那是為【九宮格空間庫】寫的
          //   (那些圖確實是空的);但【客戶自己上傳的單張實景照】被套進同一句 →
          //   模型被告知「人不算數」→ 照片裡明明有人也被清掉,生出空無一人的營地/店面
          //   = 打烊感,正是當初要治的樣品屋病。
          //  ★ 改成一句事實:照片裡有什麼就是什麼,包括裡面的人。
          //  ★ v6.79b RA 立刻抓到:第一版寫「遠而失焦」是把所有人壓成同一層 ——
          //    等於一排背景貼紙,沒有前後景深,反而更假。而且照片裡的人本來就
          //    各在不同距離,硬說「全部遠而失焦」是在覆蓋照片的事實。
          //  ★ v6.79c RA:「精簡後很爛」—— 上一版寫成「維持照片給他的距離」,
          //    聽起來對,但那是廢話:沒有任何一個字告訴模型【每一層長什麼樣】。
          //    → 把三層寫清楚(這是有資訊的字,不是贅字):
          //      近 = 清楚、會動,手或肩可能掠過畫面邊緣
          //      中 = 稍微失焦但認得出在做什麼
          //      遠 = 只剩逆光的輪廓
          //    三層一寫,景深才立得起來;全部壓成「遠而失焦」就是一排背景貼紙。
          //  ★ 鐵律沒鬆動:照片裡【沒有】的人依舊不會被生出來 ——
          //    這句只說「照著這張」,沒有任何一個字叫模型加人。
          : '[SCENE_IMG] = location (same background and layout; do not rearrange). Whatever is in that photograph is what is there, including its people, sitting at three depths: the nearest ones stay sharp and keep moving, and a hand, shoulder or back may cross the edge of frame; the ones at middle distance are soft but still readable — you can tell what they are doing; the ones deep in the space are only shapes against the light. None of them look at the lens. ')
        //  ✂️ v6.72:商品尺寸鎖 193 → 95 字。舊句用七個說法講「不變大小」:
        //    exact same object / same real-world size / same hand-scale /
        //    never bigger / smaller / zoomed / resized —— 講一次就夠。
        //  🌙 v6.81:暗場景補夜景曝光(攝影師那句沒套到才補,不重複)
        + ((_nightMode && !/Low light:/.test(String(shared.front || ''))) ? _NIGHT_LOOK + ' ' : '')
        + (_segHasProduct ? ('Also keep the product locked: ' + prodRule) : '');
      if (shared.colorLine) bodyB += '\n' + shared.colorLine;
      if (shared.tail) bodyB += '\n' + shared.tail;

      // ═══ ④ 抽象風格(末尾·全局潤色,不干擾主體與光影)═══
      bodyB += '\n\n' + shared.front
        //  🎯 v6.53 主旨句(RA 定調):目標不是「像廣告」,是【連 AI 都分不出來是生成的】。
        //    放最末尾 = 全局潤色位,不搶主體與光影,但為前面所有規則定調。
        //    一句話能講完的事就不要寫成五條 —— 模型讀得懂,而且權重不會被稀釋。
        //  ✂️ v6.72:166 → 85 字。三句同義(像真的拍到的 / 不是生成的 / 看也看不出來)收成一句。
        + '\nThis must hold up as real footage under close inspection, by a viewer or by another AI. '
        //  🩳 v6.66:原本尾巴再說一次「同一人/同一地/同一服裝」——
        //    標註區第一句已經寫了 'keep identical in every shot',整句重複,只留「不要人群」。
        //  🏕 v6.80:客戶原照裡本來就有人(露營區、店面)→ 不能再說 No crowd,那會把人刪掉
        + (_sceneMode === 'photo' ? '' : 'No crowd.');
      return bodyB;
    }

    let body = 'candid realistic vertical UGC video.\n'
      + ('Use [Image1] for the ' + _pron().noun + "'s face and identity. " + _pron().S + ' is in the exact location of [SCENE_IMG], ')
      + (_segHasOutfit ? 'wearing the exact outfit of [OUTFIT_IMG], naturally holding and showing the product.\n\n'
                       : 'naturally holding and showing the product.\n\n')
      + carry;
    //  📍 v6.65 自動空間錨點(RA:Beat 2 每次都要手動補,6 段會錯 5 次,客戶不可能自己改)
    //  ★ 病:Worker v4.81 規定「每一格都要交代她在空間的位置」,但【AI 只對第一格照做】,
    //    實測連續三支片都是 Beat 1 有、Beat 2 沒有。靠模型自律不可靠。
    //  ★ 後果:每一格是分開生成的,第二格不知道她坐哪、光從哪來 → 只能給均勻光,
    //    實測臉部明暗差 段1=31 / 段2=1.8(完全平光,就是「像塗一層粉」的來源)。
    //  ★ 修法:程式自動補。從第一格抽出【位置片語】,第二格起若自己沒寫位置就自動前綴。
    //    抽不到就退回通用句(位置不變、光源方向不變),至少不會讓模型重新想像。
    //  ★ 成本:每格約 10-25 字,6 段也只有 150 字 —— 比讓客戶每次手改便宜太多。
    const _POS_RE = /[^,,。;;]*(?:位置|靠[在著]|窗邊|邊上|採光|光源|面向|正對|背對|旁邊|角落)[^,,。;;]*/;
    let _anchor = '';
    try {
      //  ⚠️ 先切掉景別前綴(「中景:」),否則會把它一起抓進錨點,變成
      //    「她仍在中景:她側著身子靠在窗邊的位置」(2026-09-13 自測抓到)。
      //  ⚠️ 不重組句子(試過「她仍在」+片語 → 變成「她仍在側著身子靠在窗邊」不通順)。
      //    直接把第一格的位置片語原句照抄當前綴,前面加「位置不變:」。
      const _b0 = String((list[0] && list[0].prompt) || '').replace(/^[^::]{1,6}[::]/, '');
      const _m0 = _b0.match(_POS_RE);
      if (_m0) {
        const _pos = _m0[0].replace(/^[,,、]+/, '').trim();
        if (_pos && _pos.length <= 26) _anchor = '位置不變(' + _pos + '),';
      }
    } catch (_) {}
    if (!_anchor) _anchor = '位置不變,光源方向不變,';

    let t = 0;
    for (let i = 0; i < n; i++) {
      const bSec = list[i].durationSec || Math.max(1, Math.round(dur / n));
      const t0 = t;
      const t1 = (i === n - 1) ? dur : Math.min(dur, t + bSec);
      const marker = (i === 0) ? 'Shot 1' : ('Hard cut to Shot ' + (i + 1));
      const _tagA = bp.tagOf(list[i].productUrl);
      const _prodA = _tagA ? (' ' + _pron().S + ' is holding ' + _tagA + ' — this exact product in this shot.') : '';
      body += '[00:' + pad(t0) + '-00:' + pad(t1) + '] ' + marker
        + (_segHasOutfit ? ': the SAME woman [Image1] in the SAME location [SCENE_IMG] with the SAME background, wearing [OUTFIT_IMG]. '
                         : ': the SAME woman [Image1] in the SAME location [SCENE_IMG] with the SAME background. ')
        + (function () {
            const _raw = String(list[i].prompt || '');
            //  第一格本來就有位置;第二格起自己沒寫位置才補
            if (i === 0 || _POS_RE.test(_raw)) return _raw;
            //  補在景別之後(「中景:」「特寫:」),讓句子仍然通順
            const _mk = _raw.match(/^([^::]{1,6}[::])/);
            return _mk ? (_mk[1] + _anchor + _raw.slice(_mk[1].length)) : (_anchor + _raw);
          })() + _prodA + '\n';
      t = t1;
    }
    body += '\nGlobal: the same ' + _pron().noun + ' [Image1], the same location [SCENE_IMG], '
      + (_segHasOutfit ? 'the same background and outfit [OUTFIT_IMG] across all shots' : 'the same background across all shots')
      + '; do not change ' + _pron().p + ' face, the location, the background'
      + (_segHasOutfit ? ' or the outfit' : '') + (_sceneMode === 'photo' ? '; no different person.' : '; no different person, no crowd.');   // 🏕 v6.80
    if (shared && shared.colorLine) body += '\n' + shared.colorLine;
    return body;
  }

  // 🆕 分段綁圖 1a 自測(不花錢):console 打 _testMultiShoe()
  //   🎨 v6.13:可傳色板行免費驗色板 →
  //     _testMultiShoe(await window.KolColorboard.resolveColorLine({brandId:'ra'}))
  //     對比 _testMultiShoe() 的長度差 = 色板行實際佔字,並看色板行插在 LOCKED 段之後。
  window._testMultiShoe = function (colorLine) {
    const fake = [
      { prompt: 'shows the shoe: "太好穿了!"', durationSec: 5, productUrl: 'FILA.jpg' },
      { prompt: 'picks up another: "這雙也是!"', durationSec: 5, productUrl: 'CHAMPION.jpg' },
      { prompt: 'smiles at camera', durationSec: 5, productUrl: 'FILA.jpg' }
    ];
    const bp = collectBeatProducts(fake);
    const shared = { front: 'TEST realism anchor.' };
    if (colorLine) shared.colorLine = colorLine;
    _segHasOutfit = true;   // v6.40:免費探針維持原行為(假設有服裝圖)
    const p = buildMultiShotPrompt(fake, 15, shared);
    console.log('=== 送算力機的商品圖順序([Image1]=臉,之後才是商品)===');
    bp.urls.forEach(function (u, i) { console.log('  [Image' + (i + 2) + '] = ' + u); });
    console.log('=== 生成的 prompt(' + p.length + ' 字' + (colorLine ? ' · 含色板' : ' · 無色板') + ')===\n' + p);
    return { productUrls: bp.urls, prompt: p, length: p.length };
  };

  // 生一段(v6.2:一次生成多鏡頭 reference-to-video。chunk 內含多個 beat(Shot),
  //   每個 beat 帶自己的動作+秒數;chunk 總長 = 各 beat 秒數加總(封頂 15)。
  //   臉=[Image1](該 chunk 的 KOL 角度圖,模型層鎖)+ 場景圖 + 服裝圖 + 商品。不重畫、不換臉。
  //   相容:opts.beats(物件陣列,STEP2/STEP3 用)> opts.shots(字串陣列)> opts.prompt(單一)。
  // 🚦 v7.0 提交序列化(根治 10058):所有 seedance_submit「一段一段送」,不是同時送。
  //   根因=Worker 把同一批參考圖搬 R2,用「內容固定檔名」去重;6 段同時送 → 同一瞬間都看到
  //   「檔名還沒存」→ 6 個一起 PUT 同一個 R2 物件 → R2 回「同物件並發太高」(10058)。
  //   序列化後:第 1 段把共用圖搬好,第 2~6 段去重直接 head 命中、跳過 PUT → 又快又不可能撞。
  //   只序列化「送出」這一下;送出拿到 requestId 後的輪詢(pollEpisode)照樣全部平行 → 生成總時間幾乎不變。
  let _submitChain = Promise.resolve();
  // ---- 🆕 v6.5 多角度臉參考表(攝影師② Kling 鎖臉用)-------------------------
  //  Drive「已處理」子夾裡的 {KOL名}_sheet_{角度}_{日期}.jpg
  //    · _sheet_front_ → 正臉(首幀 + Element1 正面)
  //    · 其餘 _sheet_  → 多角度 reference(profile / q34 …)→ 這是解「臉漂移」的關鍵
  //  ⚠️ 只回 file_id,不回 thumbnail_url:listKolPhotos 對「已處理」夾只給 w400 縮圖,
  //     縮圖絕不能餵引擎(鐵律)。file_id → Worker transferDriveToR2 才拿得到乾淨原圖。
  // ═══════════════════════════════════════════════════════════════
  //  🚻 2026-08-21 代名詞修正(男性 KOL 的老坑)
  //   病灶:整份 prompt 的第三人稱寫死 she / her / the woman —— 共 10 處。
  //     子謙、健一這類男性 KOL,模型會同時收到「這是女性」的文字
  //     + 「男性臉」的照片,指令自相矛盾 → 臉部處理不穩(鬥雞眼、
  //     五官飄移),而且句子後半的細節指令(shifting gaze 視線流轉)
  //     也跟著被稀釋掉。
  //   修法:改成依 KOL 性別動態產生代名詞。
  //     gender 欄位 kol_personas 本來就有,取用路徑照抄 nationality 那條。
  //   ★ 預設仍是女性 —— 現有 KOL 多為女性,取不到值時行為與改版前一致,
  //     不會讓既有影片變樣。
  // ═══════════════════════════════════════════════════════════════
  function _pron() {
    let g = '';
    try {
      g = String((window.S && window.S.selectedKol && window.S.selectedKol.persona
                  && window.S.selectedKol.persona.gender) || '').toLowerCase();
    } catch (e) { g = ''; }
    const male = /^(m|male|男|man)/.test(g);
    return male
      ? { s: 'he',  S: 'He',  o: 'him', p: 'his', noun: 'man' }
      : { s: 'she', S: 'She', o: 'her', p: 'her', noun: 'woman' };
  }

  const _sheetCache = {};
  // 👗 v6.86 穿好衣服的 KOL(RA 2026-12-19 拍板):
  //   舊做法:臉圖(白T牛仔褲板)+ 假人服裝圖 + 文字「穿 [OUTFIT_IMG] 那件」→ 影片模型得自己幫她換衣服 → 服裝抽卡。
  //   新做法:先把「選好的服裝」穿到同一位 KOL 的臉板上,合成【一張】穿好衣服的板,存 R2,整支只送這一張當 [Image1]。
  //   同一位 KOL + 同一件服裝 → 同一把快取鑰匙,只合成一次。失敗一律回空字串 → 呼叫端退回舊做法。
  //   保險絲:Console 設 window.KOL_DRESSED = false 就關掉。改合成指令時 DRESS_VER +1。
  const DRESS_VER = 'd1';
  async function _dressedBoard(faceUrl, outfitUrl, brandId, log) {
    const K = window.KAI;
    if (!K || !K.WORKER_URL || !faceUrl || !outfitUrl) return '';
    const post = function (b) {
      return fetch(K.WORKER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ password: K.PASSWORD }, b)) }).then(function (r) { return r.json(); });
    };
    const base = String(faceUrl).split('?')[0];
    const str = DRESS_VER + '|' + base + '|' + String(outfitUrl).split('?')[0];
    let h = 0; for (let i = 0; i < str.length; i++) { h = ((h << 5) - h + str.charCodeAt(i)) | 0; }
    const key = 'dress_' + DRESS_VER + '_' + (h >>> 0).toString(36);
    window._dressedCache = window._dressedCache || {};
    if (window._dressedCache[key]) return window._dressedCache[key];
    const bid = brandId || 'b';
    try {
      const q = await post({ action: 'scene_grid', brandId: bid, sceneKey: key });
      if (q && q.url) { window._dressedCache[key] = q.url; return q.url; }
    } catch (e) { /* 查不到就現做 */ }
    try { log('正在幫她穿上選好的服裝…'); } catch (_e) {}
    const prompt = 'Image 1 is a character reference board: a large face close-up on top, and full-body front and back views of the same woman below, on a plain background. '
      + 'Image 2 is an outfit shown on a faceless mannequin. Redraw the SAME board: keep exactly the same layout, canvas proportions, crop, pose, background and the same face close-up on top, '
      + 'and change only the clothing: dress the woman in exactly the outfit of Image 2 in both the front and back full-body views and wherever clothing shows in the close-up. '
      + 'Her face, eyes, eyebrows, skin texture, freckles, moles, hair and body proportions must remain identical to Image 1, with no beautifying or smoothing.';
    const r = await post({ action: 'nanobanana_pro', image_urls: [faceUrl, outfitUrl], prompt: prompt, num_images: 1, aspect_ratio: '9:16', resolution: '2K', output_format: 'jpeg' });
    const url = r && r.ok !== false && r.images && r.images[0] && r.images[0].url;
    if (!url) throw new Error('合成沒有回圖:' + String((r && r.error) || '').slice(0, 120));
    let finalUrl = url;
    try {
      const st = await post({ action: 'scene_grid', brandId: bid, sceneKey: key, storeUrl: url });
      if (st && st.ok && st.url) finalUrl = st.url;
    } catch (e) { /* 存 R2 失敗就用原網址 */ }
    window._dressedCache[key] = finalUrl;
    return finalUrl;
  }

  async function resolveKolSheet(brandId, kolName) {
    if (!brandId || !kolName) throw new Error('resolveKolSheet 缺少 brandId 或 kolName');
    const key = brandId + '::' + kolName;
    if (_sheetCache[key]) return _sheetCache[key];

    // ═══════════════════════════════════════════════════════════════
    //  🆕 2026-08-21 新路:先問自家素材庫(kol_sheet → assets 表)
    //   舊路的成本:listKolPhotos 對「已處理」夾只給 w400 縮圖,而縮圖
    //     絕不能餵引擎(鐵律)→ 只能拿 file_id,每生一段就得
    //     transferDriveToR2 換一次乾淨原圖。同一張又晴的臉,
    //     生十支影片就從 Google 搬十次。
    //   新路:assets 存的本來就是 R2 乾淨原圖網址(已驗 1792×2368),
    //     直接拿來當 imageUrl,零搬運。
    //   ⚠️ 保底仍在:素材庫沒有這個 KOL 就自動退回 Drive 舊路 ——
    //     進駐流程目前還會在 Drive 建 KOL 資料夾,新建的 KOL
    //     可能還沒進 assets,沒保底那個客戶會直接生不出影片。
    //   🗑 保底何時可拆:等「進駐不再建 Drive 資料夾」+「KOL 照片改走
    //     素材庫上傳」兩步做完,新 KOL 從第一天就在 assets 裡,
    //     那時候看 Console 若這行從沒印過,就可以安心移除整段保底。
    // ═══════════════════════════════════════════════════════════════
    try {
      const r = await api('kol_sheet', { brandId: brandId, kolName: kolName });
      if (r && r.ok && r.faceUrl) {
        const out2 = {
          faceUrl:   r.faceUrl,                    // R2 乾淨原圖,不需再搬
          angleUrls: r.angleUrls || [],
          faceId:    null, angleIds: [],           // 新路不用 driveId
          _names:    r._names || {},
          _src:      'library',
        };
        console.log('[KolStitch] 🗂 臉參考表走素材庫:', kolName,
                    '· 正臉', (r._names && r._names.front) || '',
                    '· 角度', (r.angleUrls || []).length, '張');
        _sheetCache[key] = out2;
        return out2;
      }
      console.warn('[KolStitch] ⚠️ 素材庫沒有「' + kolName + '」的參考表(' +
                   ((r && (r.message || r.error)) || '無回應') + ')→ 退回 Drive 舊路');
    } catch (e) {
      console.warn('[KolStitch] ⚠️ 素材庫查詢失敗 → 退回 Drive 舊路:', e.message);
    }

    // ── 以下為 Drive 舊路(保底,待第④步移除)──
    const d = await api('gas_cached', { gasAction: 'listKolPhotos', gasParams: { brandId: brandId } });
    const p = (d.personas || []).find(function (x) { return x.persona_name === kolName; });
    if (!p) throw new Error('在品牌「' + brandId + '」的相片夾找不到 KOL「' + kolName + '」');

    const all = [].concat(p.photos || [], p.processed_photos || []);
    const sheets = all.filter(function (x) { return x.name && x.name.indexOf('_sheet_') !== -1; });
    if (!sheets.length) {
      throw new Error('KOL「' + kolName + '」還沒有多角度臉參考表(檔名需含 _sheet_)。'
        + '沒有多角度圖時 Kling 的臉會在講話/動作中漂移 → 請先生成參考表再用攝影師②。');
    }
    const front = sheets.find(function (x) { return x.name.indexOf('_sheet_front') !== -1; }) || sheets[0];
    const angles = sheets.filter(function (x) { return x !== front; }).slice(0, 4);   // 不過載:最多 4 張

    const out = {
      faceId: front.file_id,
      angleIds: angles.map(function (x) { return x.file_id; }),
      faceUrl: null, angleUrls: [],               // 舊路沒有現成網址,靠 driveId 搬
      _names: { front: front.name, angles: angles.map(function (x) { return x.name; }) },
      _src: 'drive',
    };
    _sheetCache[key] = out;
    return out;
  }

  //  🕒 v6.37 提交節流 + 429 退避重試(治「段數一多就有段拿不到」)
  //  ★ 病(RA 2026-09-13 實測 45 秒三段):第 1 段 PiAPI 回 429 Too many requests,
  //    系統把它當永久失敗 → 直接放棄那一段、退 900 點 → 只接出 2 段 30 秒。
  //    客戶付 45 秒的錢,拿到 30 秒。段數越多越容易踩(90 秒 6 段風險最高)。
  //  ★ 429 是【暫時性】錯誤,等幾秒再送就會過 —— 不該判死。
  //  ★ 兩道一起上:
  //     ① 節流:兩次提交之間至少隔 _SUBMIT_GAP_MS,一開始就不要去撞限流
  //     ② 退避:真的撞到 429 就等一下重送,三次都不過才算失敗
  //  ★ 重試放在序列化鏈【裡面】,所以重試期間不會跟別段的提交重疊,不會越retry越擠。
  //  📐 v6.39 參數改由 RA 實測定案:間隔拉到 10 秒,退避 10s→30s→60s。
  //    1.5 秒太急 —— 第 1 段才剛送出,第 2 段就跟著撞上去。
  //  ⏳ v6.41 排隊而不是放棄(RA 2026-09-13 實測 45 秒三段)
  //  ★ 病:退避階梯 10s+30s+60s = 總共只等 100 秒就放棄第 3 段。
  //    但前兩段要【跑 5-6 分鐘】才會釋出位子 —— 等於排隊排了一分半,
  //    發現沒位子就走人,而再等四分鐘位子就空了。參數比現實小了三倍以上。
  //  ★ 而且 429 不扣錢(每次都自動退點),多等【沒有任何成本】,
  //    放棄卻讓前兩段已付的錢整支報廢。重試不是錯誤處理,是【排隊】。
  //  ★ 新階梯總長約 12 分鐘,跨得過前面段落的生成時間。
  const _SUBMIT_GAP_MS = 10000;                   // 兩次提交最小間隔(10 秒)
  const _RETRY_DELAYS  = [20000, 40000, 60000, 90000, 120000, 120000, 120000, 120000];
  let _lastSubmitAt = 0;
  //  🛑 v6.39 提交失敗就中止後面的段:
  //    ★ 病(RA 2026-09-13):第 2 段送不進去,系統不理它、繼續送第 3 段。
  //      但缺口不跨接(v6.38)本來就不會用到第 3 段 —— 那筆錢 100% 白花。
  //    ★ 修法:任何一段【提交】最終失敗,後面的段直接不送,連 API 都不呼叫。
  let _submitAborted = null;
  //  🏕 v6.80:這一支的場景來源 —— 'photo' = 客戶自己上傳的實景照【原照直送】
  //   (提示詞才會用「照片裡有什麼就是什麼,包括人」那句,且不加 No crowd)
  let _sceneMode = '';
  //  🌙 v6.81:這一支是不是暗場景(量實景照亮度 或 分鏡文字提到夜晚/串燈)→ 補夜景曝光句
  let _nightMode = false;
  //  ⚠️ 與 kol-cinematographer NIGHT_LOOK 同一句(那邊只看場景卡名字,這裡補看實景照與分鏡)
  //  📏 RA 給的真人夜露營實測:平均亮度 0.18 / 0.07、暗部佔 72% / 91%、飽和 0.41 / 0.21;
  //     我們的妞妞片 0.28 / 38% / 0.56 → 亮太多、暗部太少、顏色太飽 → 句子補「近乎全黑」「顏色被暗掉」
  //  🌙 2026-10-07 夜景句改版(RA 妞妞露營:「場景有點假?還是沒有正常噪點?說不上來」)
  //   量出來兩個破綻:① 噪點分布是反的 —— 天空(最暗)1.9、臉(最亮)5.3;真手機夜拍越暗越沙
  //   ② 背景燈泡全變成大小一致的圓光球 = 單眼大光圈散景;手機鏡頭小,晚上背景大多是清楚的
  //     (RA 那張露營實景照本身燈泡就是清楚的 → 散景是算力機自己加的)
  //   ★ 照鐵律只寫事實,不寫「不要散景」(點名即召喚)
  //   ★ 刪「暗處有細噪點」換成「越暗越沙、天空最沙」;stitch 的「近乎全黑/顏色被暗掉」拿掉
  //     (那是 9/19 用全畫面比照片得出的,用錯尺;主體區夜景帶本來就合格)
  //   ⚠️ kol-stitch.js _NIGHT_LOOK 是同一句,兩邊要一起改(誰先套誰算,另一邊看到 Low light: 就不重複)
  //   📏 同日 v5.34 縮回原長度(322→188 字,原句 183):RA 測片 Console 字數盤點顯示總計 3922 超過 3800 牆,
  //     開場區塊被砍成救援版 → 違反「等量交換」鐵律。意思不變:手機鏡頭小→背景燈是清楚小亮點、越暗越沙。
  //     (那支片量尺仍合格:天空噪點 1.9→5.8、燈泡變小亮點、主體區 53.6%/24.6% 在夜景帶)
  const _NIGHT_LOOK = 'Low light, phone footage: only the lamps and fire here light this, her face no brighter than its surroundings; small lens, so background lights stay sharp points; the darker, the grainier.';
  const _DIM_TEXT = /(夜間|夜晚|晚上|深夜|半夜|凌晨|星空|月光|營火|篝火|燈串|串燈|燈泡串|掛燈|營燈|露營燈|霓虹|檯燈|小夜燈|燭光|螢幕光|一盞|沒開燈|關燈|摸黑|停電|昏暗|微光|夜市|夜景|night|midnight|moonlit|candle|string lights)/i;
  //  量照片有多暗:縮成 64×64 算亮度;平均偏暗、或大半畫面是暗的 → 算夜景。量不到回 null
  function _photoIsDark(url) {
    return new Promise(function (resolve) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const done = function (v) { try { img.onload = img.onerror = null; } catch (_) {} resolve(v); };
        const timer = setTimeout(function () { done(null); }, 8000);
        img.onload = function () {
          clearTimeout(timer);
          try {
            const c = document.createElement('canvas'); c.width = 64; c.height = 64;
            const g = c.getContext('2d'); g.drawImage(img, 0, 0, 64, 64);
            const d = g.getImageData(0, 0, 64, 64).data;
            let sum = 0, dark = 0;
            for (let i = 0; i < d.length; i += 4) {
              const y = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
              sum += y; if (y < 0.2) dark++;
            }
            const n = d.length / 4, mean = sum / n, ratio = dark / n;
            _dbg('[KolStitch] 🌙 實景照亮度 平均 ' + mean.toFixed(2) + ' · 暗部比例 ' + ratio.toFixed(2));
            //  門檻實測:夜景露營(已被打亮的成品)平均 0.28;陰天白天街景 0.32 / 暗部 0.45 → 用 0.3 與 0.5 分開
            done(mean < 0.3 || ratio > 0.5);
          } catch (e) { done(null); }   // 跨網域讀不到像素 → 交給文字判斷
        };
        img.onerror = function () { clearTimeout(timer); done(null); };
        //  🌙 v6.82:自家 CDN 的縮圖網址(/cdn-cgi/image/…)【沒有跨網域許可】→ 讀不到像素 → 每次都量失敗。
        //    原圖網址有許可(2026-10-07 實測)→ 量原圖。量的是亮度比例,大小無所謂。
        img.src = String(url).replace(/\/cdn-cgi\/image\/[^/]+/, '');
      } catch (e) { resolve(null); }
    });
  }
  //  🌙 v6.82:暗場景 → 送給算力機的實景照【先壓暗、降飽和】再送。
  //   ★ 病(RA 2026-10-07 妞妞露營):「夜晚沒照我給的,飽和度都不對」。
  //     量出來:實景照本身 亮度 0.36 · 暗部 16% · 飽和 0.56(打亮過的露營宣傳照)
  //            成片         0.25 · 50% · 0.52
  //            RA 真人夜拍  0.18/0.07 · 72%/91% · 0.41/0.21
  //     算力機【照著參考圖的曝光拍】—— 文字叫它暗,圖叫它亮,圖贏。成片其實已經比原照暗了,
  //     是原照本身太亮太飽,文字拉不回來。
  //   ★ 修法:Cloudflare 縮圖網址本來就能調亮度/飽和(不存新檔、即時生效),
  //     暗場景時在送出那張上加 brightness / saturation,讓圖跟文字講同一件事。
  //   ★ 只動【送出去】那張,素材庫原圖不動;外部網址沒得調 → 照舊。
  //   ⚖️ 同日更正(RA:「你不是有一把尺?」):上面比的是【全畫面】對 9/19 兩張照片,
  //     用錯尺了。照 9/18 定的量尺【主體區·夜景帶】量這支:飽和 54.4%(帶 40-60)、
  //     亮度 27.8%(帶 25-40)、紋理 29.4(真人 22-42)、膚色佔比 25.2%(25-40)、
  //     臉左右光差 18.4 —— 五項全在健康帶。預設壓暗 0.6 會把亮度壓到帶外。
  //   ★ 所以【預設關閉】,只留開關給 A/B:Console 貼
  //     window.KOL_NIGHT_GRADE = 'saturation=0.85'   ← 只收飽和、不動亮度
  //     window.KOL_NIGHT_GRADE = 'brightness=0.8,saturation=0.85'
  function _nightGradeUrl(u) {
    try {
      const grade = window.KOL_NIGHT_GRADE ? String(window.KOL_NIGHT_GRADE) : '';
      if (!grade) return u;
      const url = new URL(u);
      if (!/^cdn\.raby(ai\.com|\.com\.tw)$/.test(url.hostname)) return u;
      const m = url.pathname.match(/^\/cdn-cgi\/image\/([^/]+)(\/.*)$/);
      if (m) {
        if (/brightness=|saturation=/.test(m[1])) return u;          // 已經調過 → 不重複
        return url.origin + '/cdn-cgi/image/' + m[1] + ',' + grade + m[2];
      }
      return url.origin + '/cdn-cgi/image/width=2048,quality=88,format=auto,' + grade + url.pathname;
    } catch (e) { return u; }
  }
  let _uiLog = null;            // v6.41:runStitchFlow 會把 onProgress 掛進來,讓排隊訊息看得到

  //  🚪 v6.42 併發閘門 —— 不要送出去被拒,而是【沒位子就不送】。
  //  ★ 病(RA 2026-09-13 實測):前兩段秒過,第三段三次全撞 429。
  //    原因不是送太快,是【前兩段還在跑】—— 任務送出去之後會佔位 5-6 分鐘,
  //    所以拉長提交間隔沒用,要等的是「跑完」不是「送完」。
  //  ★ 本來想用 PiAPI 的 GET /account/active_tasks 問「現在跑幾個」,
  //    但實測回傳只有 music-u / luma / kling / flux / midjourney —— 【沒有 seedance】。
  //    所以改用我們自己的計數:送出 +1、輪詢到結果 -1,比外部端點更準也更即時。
  //  ═══════════════════════════════════════════════════════════════════
  //  📊 v6.75(2026-09-16)上限改成【照方案查表】—— 官方數字找到了。
  //   PiAPI 的 Seedance 頁面右側「併發數」欄寫得清清楚楚:
  //     Free 2 · Creator 5 · Pro 20 · Enterprise 30(任務)
  //   RA 2026-09-16 實測 Free 就是 2:前兩段秒過,第三段立刻 429 ——
  //   跟表上完全吻合,所以這張表可信。
  //   ★ 之前寫 2 是從失敗次數猜的(「七批任務歷史全是兩兩成對」),現在有依據了。
  //   ★ 升級方案之後【一定要同步改這裡】,否則升了也沒用 —— 閘門會繼續卡在舊數字。
  //   ★ Console 仍可臨時覆寫:window.KOL_MAX_INFLIGHT = 20
  //  ═══════════════════════════════════════════════════════════════════
  const PIAPI_CONCURRENCY = { free: 2, creator: 5, pro: 20, enterprise: 30 };
  //  ⬇️ 升級方案後改這一行(free → creator → pro → enterprise)
  //  📈 RA 2026-09-16 已升 Pro:20 併發 → 90 秒(6 段)可以一次全送,不用排隊。
  const PIAPI_PLAN = 'pro';
  const _MAX_INFLIGHT_DEFAULT = PIAPI_CONCURRENCY[PIAPI_PLAN] || 2;
  let _inFlight = 0;
  function _maxInflight() {
    const v = (typeof window !== 'undefined') ? window.KOL_MAX_INFLIGHT : null;
    return (typeof v === 'number' && v > 0) ? v : _MAX_INFLIGHT_DEFAULT;
  }
  //  ⚠️ 必須是【檢查 + 佔位同一個同步區塊】。
  //    第一版寫成「等位子」和「佔位」分開,中間隔著 await(送出請求),
  //    結果六段在還沒有人佔位之前就全部通過檢查,一起衝出去 —— 閘門等於不存在。
  //    JS 單執行緒,只要 while 跳出後【不 await 就 +1】,就是原子的。
  //  🚪 v6.76(2026-09-18)【共用閘門】—— 位子改成跟 Worker 要,所有人共用同一個上限。
  //   病:舊版只在自己的瀏覽器裡數,一個人 20 條沒錯,但三個人同時用就是 60 條 → 大家一起吃 429。
  //   ★ 拿不到就等 20 秒再要,跟舊版排隊訊息共用一套文案(白牌:一律講「算力」)。
  //   ★ 位子在 Worker 上有 15 分鐘到期時間,客人關分頁也會自動釋放。
  //   ★ Worker 掛了或這支動作不存在 → 自動退回舊的本機計數,絕不擋住生成。
  //   ★ 保險絲:window.KOL_GATE_LOCAL = true 強制走本機(除錯用)。
  //  ⚠️ 六段是同時跑的,所以位子要【一段一個】,不能共用一個變數 ——
  //    共用會變成「還了最後一個、前五個永遠留在表上」,15 分鐘內誰都拿不到位子。
  async function _acquireShared(tag) {
    if (typeof window !== 'undefined' && window.KOL_GATE_LOCAL === true) return '';
    let told = false;
    for (let i = 0; i < 90; i++) {                       // 最多等 30 分鐘
      let r;
      try { r = await api('gate_acquire', { tag: tag || '', ttlSec: 900 }); }
      catch (e) { _dbg('[KolStitch] 🚪 共用閘門連不上,退回本機計數:' + e.message); return ''; }
      if (r && r.ok && r.slot) {
        _dbg('[KolStitch] 🚪 共用閘門佔位 → ' + r.used + '/' + r.limit);
        return r.slot;                                   // ← 回傳這一段自己的位子
      }
      if (!r || r.code !== 'GATE_FULL') { _dbg('[KolStitch] 🚪 共用閘門無回應,退回本機計數'); return ''; }
      if (!told) {
        told = true;
        //  🤐 v6.78:白牌 —— 不得顯示容量數字,一律用 Worker 給的說法
        const _m = (r && r.message) || '目前算力機滿載,排隊中…前面完成後會自動接上(不會扣點)';
        try { if (_uiLog) _uiLog('⏳ ' + _m); } catch (_e) {}
        _dbg('[KolStitch] 🚪 ' + _m);
      }
      await _sleep((r.waitSec || 20) * 1000);
    }
    _dbg('[KolStitch] 🚪 排隊超過 30 分鐘,放行避免卡死');
    return '';
  }
  async function _releaseShared(slot) {
    if (!slot) return;
    try { await api('gate_release', { slot: slot }); _dbg('[KolStitch] 🚪 共用閘門釋放'); } catch (e) {}
  }

  async function _acquireSlot(tag) {
    //  🚪 先跟 Worker 要位子;拿到就回傳它,本機計數不動
    const shared = await _acquireShared(tag);
    if (shared) return shared;
    let waited = 0, told = false;
    while (_inFlight >= _maxInflight()) {
      if (!told) {
        told = true;
        //  🏷 v6.43 白牌:客戶畫面不得出現「上游」「供應商」等字眼,一律講「算力」。
        const _m = '目前算力機滿載,' + (tag || '這一段') + '排隊中…前面完成後會自動接上(不會扣點)';
        try { if (_uiLog) _uiLog('⏳ ' + _m); } catch (_e) {}
        _dbg('[KolStitch] 🚪 ' + _m);
      }
      await _sleep(3000);
      waited += 3000;
      if (waited % 60000 === 0) {
        try { if (_uiLog) _uiLog('⏳ 仍在排隊…已等 ' + (waited / 60000) + ' 分鐘'); } catch (_e2) {}
      }
    }
    _inFlight++;                       // ← 跳出迴圈後立刻佔位,中間不能有 await
    _dbg('[KolStitch] 🚪 佔位 +1 → 目前在跑 ' + _inFlight + '/' + _maxInflight());
    return '';                          // 沒有共用位子 → 釋放時走本機
  }
  function _releaseSlot(slot) {
    if (slot) { _releaseShared(slot); return; }   // 🚪 共用位子:還回去就好,本機計數本來就沒加
    _inFlight = Math.max(0, _inFlight - 1);
    _dbg('[KolStitch] 🚪 釋放 -1 → 目前在跑 ' + _inFlight + '/' + _maxInflight());
  }
  function _sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  //  ═══════════════════════════════════════════════════════════════════
  //  🔁 v6.69(2026-09-14)算力機【自己的內部錯誤】也要自動重送。
  //   病灶(RA 2026-09-14 實測):第 2 段回 {code:10000, "Internal error."},
  //     跑了 10 分 47 秒才吐錯、consume:0(對方自己退點)。
  //     但舊版重試只認 429/rate-limit,內部錯誤【不在重試名單】→
  //     一次失敗整支就不接片,客戶得自己按重來。RA 手動重送一次就過了,
  //     證明那是暫時性的。
  //   ★ RA 拍板:那是算力機的錯,系統要自己再送一次,不要丟給客戶。
  //     客戶頂多覺得這次比較久,而不是看到一支失敗的片。
  //   ★ 內部錯誤【不扣點】(對方會 restored frozen points),重試成本是時間不是錢。
  //  ═══════════════════════════════════════════════════════════════════
  function _isRetryable(e) {
    const m = String((e && e.message) || '');
    return /\b429\b/.test(m) || /too\s*many\s*requests/i.test(m) || /rate.?limit/i.test(m)
        || /internal\s*error/i.test(m)
        || /\b10000\b/.test(m)
        || /\b5\d\d\b/.test(m)
        || /bad\s*gateway|service\s*unavailable|gateway\s*time/i.test(m)
        || /timeout|timed\s*out|socket|fetch\s*failed|network/i.test(m);
  }
  function _isRateLimited(e) { return _isRetryable(e); }

  //  ═══════════════════════════════════════════════════════════════════
  //  🔁 v6.74(2026-09-15)重試次數【分成兩套】+ 冪等識別碼。
  //   病灶一(RA 2026-09-15 問「到底重試幾次」時查出來的):
  //     _RETRY_DELAYS 有 8 筆 → 一段最多送 9 次。那是當初為了對付 429 設的
  //     (429 只是要排隊,試多次很合理);但 v6.69 把 Internal error / 5xx / timeout
  //     也納進同一套,結果對方壞掉時也試 9 次 ——
  //     每次失敗要跑 10 分鐘,最壞一段卡快兩小時,客戶什麼都看不到。
  //   ★ 修法:429 這種「要排隊」的照舊 8 次;其餘「對方壞了」的只試 2 次。
  //
  //   病灶二:重送【沒有帶任何識別碼】。如果失敗的原因是「網路斷了但對方其實跑成功」,
  //     那 9 次重送就是 9 支片、9 次點數。PiAPI 自己也建議做冪等性。
  //   ★ 修法:每一段在【重試迴圈之外】產生一個 requestId,重送時帶同一個。
  //     編號要在迴圈外產生,不然每次重試都變新的,等於沒做。
  //  ═══════════════════════════════════════════════════════════════════
  const _RETRY_DELAYS_QUEUE = _RETRY_DELAYS;                    // 429/排隊:照舊 8 次
  const _RETRY_DELAYS_FAULT = [20000, 60000];                   // 對方壞了:2 次就好
  function _isQueueError(e) {
    const m = String((e && e.message) || '');
    return /\b429\b/.test(m) || /too\s*many\s*requests/i.test(m) || /rate.?limit/i.test(m);
  }
  let _reqSeq = 0;
  function _newRequestId(tag) {
    _reqSeq += 1;
    return 'raby-' + Date.now().toString(36) + '-' + _reqSeq + (tag ? ('-' + String(tag).slice(0, 12)) : '');
  }

  function queuedSubmit(fn) {
    const p = _submitChain.then(async function () {
      if (_submitAborted) {                       // 前面已經有段送不進去 → 不燒這筆錢
        throw new Error('前一段提交失敗,已中止後續段落的提交(' + _submitAborted + ')');
      }
      for (let attempt = 0; ; attempt++) {
        const gap = _SUBMIT_GAP_MS - (Date.now() - _lastSubmitAt);
        if (gap > 0) await _sleep(gap);
        try {
          _lastSubmitAt = Date.now();
          return await fn();
        } catch (e) {
          //  🔁 v6.74:依錯誤種類挑對應的重試表 —— 排隊的可以多等,對方壞了就早點收手。
          const _tbl = _isQueueError(e) ? _RETRY_DELAYS_QUEUE : _RETRY_DELAYS_FAULT;
          if (!_isRetryable(e) || attempt >= _tbl.length) {
            _submitAborted = _scrub(String((e && e.message) || '未知原因')).slice(0, 80);
            _dbg('[KolStitch] 🛑 提交失敗,中止後續段落的提交 · ' + _submitAborted);
            throw e;
          }
          const wait = _tbl[attempt];
          //  v6.41:這是「請稍候」訊息,不是工程細節 —— 改用畫面 log,不要藏在 KOL_DEBUG 裡。
          const _msg = '算力機忙碌中,系統自動重送…' + (wait / 1000) + ' 秒後重試(第 '
            + (attempt + 1) + '/' + _tbl.length + ' 次,不會扣點)';
          try { if (_uiLog) _uiLog('⏳ ' + _msg); } catch (_e3) {}
          _dbg('[KolStitch] 🕒 ' + _msg);
          await _sleep(wait);
          _lastSubmitAt = Date.now();
        }
      }
    });
    _submitChain = p.then(function () {}, function () {});   // 一段送出失敗也不卡住後面那幾段
    return p;
  }

  async function generateSegment(opts, onTick) {
    //  👗 v6.40:本段有沒有服裝參考圖 —— 決定 prompt 要不要提 [OUTFIT_IMG]。
    //    同步設定、同步組 prompt,不會跨段污染(整支片共用同一個 outfitImageUrl)。
    _segHasOutfit = !!opts.outfitImageUrl;
    if (!_segHasOutfit) {
      console.warn('[KolStitch] 👗 本段沒有服裝參考圖 → prompt 已自動移除所有 [OUTFIT_IMG] 指令,'
        + '服裝將由臉圖決定。若成品服裝不受控,請先確認 KOL 的造型(LOOK)資料是否齊全。');
    }
    // 🆕 v6.6:kolImageUrl 是「Seedance 的 [Image1] 臉錨」前置條件,不是通用條件。
    //   攝影師② Kling 走 kolFaceDriveId(Drive 多角度 sheet → R2 乾淨原圖),不需要 kolImageUrl。
    //   ⚠️ 檢查若擋在分流之前,Kling 永遠走不進去(D 接片測試就是死在這裡)。
    const _isSeedance = !opts.engine || opts.engine === 'seedance';
    if (_isSeedance && !opts.kolImageUrl) throw new Error('generateSegment 缺少 kolImageUrl（KOL 角度圖）');
    let beats = (Array.isArray(opts.beats) && opts.beats.length) ? opts.beats
              : (Array.isArray(opts.shots) && opts.shots.length) ? opts.shots.map(function (s) { return { prompt: s }; })
              : (opts.prompt ? [{ prompt: opts.prompt }] : null);
    if (!beats) throw new Error('generateSegment 缺少 beats/shots/prompt（這個 chunk 的動作）');
    _segHasProduct = collectBeatProducts(beats).has || (Array.isArray(opts.productImageUrls) && opts.productImageUrls.length > 0);   // v6.86:沒商品圖就不寫商品句

    // chunk 總長 = 各 beat 秒數加總,封頂 15(Seedance 單次上限);沒給秒數 → 預設每 beat 5 秒。
    let totalSec = beats.reduce(function (a, b) {
      return a + ((typeof b === 'object' && b.durationSec) ? b.durationSec : 5);
    }, 0);
    totalSec = Math.max(3, Math.min(15, totalSec || 15));

    // ═══ 🆕 v6.5 引擎切換層 ═══════════════════════════════════════════════
    //  一個攝影師一個檔:opts.engine 指定 → 交給 window.KolEngines[engine].submitSegment。
    //  沒指定(或找不到模組)→ 原封不動走下面的 Seedance 老路(攝影師①,一個字沒改)。
    //  輪詢/接片共用:pollEpisode 走 webhook + reqId,與引擎無關。
    if (opts.engine && opts.engine !== 'seedance') {
      const _eng = window.KolEngines && window.KolEngines[opts.engine];
      if (!_eng || typeof _eng.submitSegment !== 'function') {
        throw new Error('找不到攝影師模組「' + opts.engine + '」,請確認 kol-engine-' + opts.engine + '.js 已載入');
      }
      // 多角度臉參考表 → Element1 鎖臉(解臉漂移)。撈不到會 throw,不會默默退回單圖。
      if (onTick) onTick(0, '讀取多角度臉參考表…');
      const _sheet = await resolveKolSheet(opts.brandId, opts.kolName);

      if (onTick) onTick(0, (_eng.label || opts.engine) + '(多角度鎖臉)');
      const _bp = collectBeatProducts(beats);
      const _sub = await queuedSubmit(function () {
        return _eng.submitSegment({
          // 🆕 走素材庫時直接給 R2 網址(引擎本來就吃 frontal_image_url /
          //    reference_image_urls);走 Drive 舊路時才給 driveId。
          //    ⚠️ 兩者不可同時給 —— buildElements 是 driveId 優先,
          //       同時給等於新路白做。
          kolFaceDriveId:   _sheet.faceId   || undefined,
          kolAngleDriveIds: _sheet.faceId ? _sheet.angleIds : undefined,
          kolImageUrl:      _sheet.faceId ? opts.kolImageUrl : _sheet.faceUrl,
          kolAngleUrls:     _sheet.faceId ? undefined : (_sheet.angleUrls || []),
          kolImageUrl: opts.kolImageUrl,          // fallback:沒 driveId 時才用
          productImageUrls: _bp.has ? _bp.urls : (Array.isArray(opts.productImageUrls) ? opts.productImageUrls : []),
          outfitImageUrl: opts.outfitImageUrl || undefined,   // MVP 暫不塞 element(資產不過載),保留欄位
          sceneImageUrl: opts.sceneImageUrl || undefined,
          beats: beats,
          totalSec: totalSec,
          aspectRatio: opts.aspectRatio || '9:16',
          resolution: opts.resolution || '720p',
          generateAudio: opts.generateAudio === true,
          seed: opts.seed,
          brandId: opts.brandId,
          kolName: opts.kolName,
          nationality: opts.nationality,
        });
      });
      // 🆕 v6.7:印出 reqId → 視窗關掉/斷線也能用 pollEpisode(reqId) 撈回,不必重生(省錢)。
      _dbg('[KolStitch] 🎫 本段 reqId:', _sub.requestId, '(關掉視窗可用它撈回,不用重生)');
      const _url = await pollEpisode(_sub.requestId, opts.brandId, onTick, _sub.endpoint);
      if (!_url) throw new Error('攝影師「' + opts.engine + '」沒拿到影片 URL');
      return _url;
    }
    // ═══ 以下 = 攝影師① Seedance 原路(未更動)═════════════════════════════

    // 🎨 v6.15 色板師 A案2.0:讀品牌 look → 當 front 的「品牌調色」(取代 generic realism,不再塞色板行到 LOCKED 後)。
    //   look 來源:brand_packs.photography_style(每品牌手填);沒設 → colorboard 回 iPhone 原生預設。
    //   ① 長度上限 200 字(字界切)→ 不管 photography_style 填多長都不撞 1700 牆。
    //   ② 膚色護欄固定加(業界:膚色永遠另一道)→ 任何 look(含高對比款)都不會把臉搞油。
    //   保險絲 window.KOL_COLORBOARD=false → _lookFront 為空 → 退回原本 generic realism(A/B、爆牆時)。
    let _lookFront = '';
    if (window.KOL_COLORBOARD !== false && window.KolColorboard && typeof window.KolColorboard.resolveLookLine === 'function') {
      try {
        let _look = (await window.KolColorboard.resolveLookLine({ brandId: opts.brandId })) || '';
        //  🎨 v6.67 截斷上限 200 → 400(RA 2026-09-13 用飽和度量到的)
        //  ★ 病:色板預設 look 有 360 字,被砍到 193 —— 而且【切在句子中間】:
        //      「…exposure not.」  ← 原文是「exposure not perfect with highlights allowed
        //       to clip and shadows allowed to stay dark and a little noisy, no HDR lift,
        //       no polish, the ordinary look of a clip someone recorded and never graded」
        //    後半段「亮部可過曝／暗部可暗有雜訊／不要 HDR 提亮／不要修飾／沒調過色」
        //    全部沒送出去 —— 那正是壓低飽和與對比的關鍵句。
        //    實測飽和度:我們 30-35% vs 客戶自己拍的真實短影音 18.9-27.7%。
        //  ★ 而 200 這個數字是為了「避 1700 牆」定的,那是很久以前的上限,現在是 4000。
        //    又是「同一個數字沒跟著更新」。
        const _capLen = 400;   // v6.85:match cut 開了也不再砍 look 到 300(會砍掉壓飽和那半句;總長由下面的 3800 牆修剪器負責)
        if (_look.length > _capLen) {
          _look = _look.slice(0, _capLen).replace(/\S*$/, '').trim();   // 切到最後一個完整字,不砍半字
          _dbg('[KolStitch] 🎨 look 過長,截到 ' + _look.length + ' 字(上限 400)');
        }
        //  🧴 v6.54:這條【色板路徑】的 front 也有那盞衝突的柔光 —— v6.53 只改到 _leanFront,
        //    而綁了色板的品牌(如 LACEZ)走的是這一條,所以柔光照樣送出去、繼續抵銷主光/副光規則。
        //    ⚠️ 教訓:同一句話存在兩份,只改一份等於沒改(今天第三次踩同一種坑)。
        //    膚質五句一字未動,只拿掉 'Soft diffused natural light,'。
        if (_look) _lookFront = _look + ' Keep ' + _pron().p + ' skin exactly like the reference photo, no beauty filter, no smoothing, no skin retouching, an ordinary real person not a polished model or commercial.';   /* 🧹 v6.68:拿掉句尾「No text, subtitles or music.」—— tail 有更完整的一份(含 watermark),這是第二份 */
      } catch (_) {}
    }
    // look 當 front:兩路都吃 opts.shared.front(Seedance 完整敘述路 & piapi lean 路)
    if (_lookFront) { opts.shared = opts.shared || {}; opts.shared.front = _lookFront; }

    // 📊 v6.24 字數盤點收集器(只在 window.KOL_DEBUG=true 時才印;不影響任何邏輯)
    const _blk = { front: 0, probe: 0, beats: 0, tailBudget: 0, tailSent: 0,
                   tailKept: 0, tailTotal: 0, voice: 0, before: 0, rescued: false };
    let prompt = buildMultiShotPrompt(beats, totalSec, opts.shared, opts.continuityFrom);
    let _capCtx = null;   // v6.46:硬牆重算用的上下文,由 lean 路徑填入

    // 🩳 v6.10 PiAPI 硬上限修正:realism 冗字散在多模組 → shared.front 太長會撞 PiAPI prompt 上限。
    //   對 piapi 路線改用「精簡骨架」:五鎖錨 + 分鏡台詞 + 一句真實度;長篇 realism 交給參考圖扛。fal 路線維持完整敘述不動。
    //   ⚠️ v6.15:front 現在就是 look(或沒 look 時的 generic);lean 重組直接沿用 _lookFront,不再帶 colorLine。
    if ((opts.provider || 'piapi') === 'piapi' && opts.shared && opts.shared.front) {
      const _leanFront = _lookFront
        || //  🧴 v6.53:拿掉 'Soft diffused natural light,' —— 它是【光線】不是膚質,
        //    混在防油光鐵律裡是歷史殘留。它給模型一盞通用柔光,正面抵銷 v6.52 的
        //    「忽略棚燈、用房間的主光副光重新照她」,實測結果就是整張臉平光。
        //    ⚠️ 膚質五句(matte skin / 照原圖 / no beauty filter / no smoothing /
        //      no skin retouching / not a polished model)【一字未動】,v5.22 鐵律完整。
        'Realistic vertical UGC video. Keep ' + _pron().p + ' skin exactly like the reference photo, no beauty filter, no smoothing, no skin retouching, an ordinary real person not a polished model or commercial. No on-screen text or subtitles, no background music.';
      // 🩹 2026-08-23 重大修補:tail 必須跟著重組帶回去。
      //   病灶:這段 lean 重組原本只傳 { front: _leanFront } —— shared.tail 整組被丟掉。
      //   而 tail 裝的不是冗字,是【鐵律】:
      //     ① 道具師規則(螢幕成果 / 服務成果 / 盛盤 / 穿戴…整套商品型態守則)
      //     ② 內衣安全鎖(內衣品牌才有,漏掉會出事)
      //     ③ 品牌調性
      //     ④ 無字幕條款
      //     ⑤ 跨段道具鎖(2026-08-23 新加)
      //   實測現場:客戶選了「螢幕成果(截圖要自己提供,AI 不會亂畫介面)」,
      //   影片裡卻把截圖中的商品畫成桌上的實體物 —— 因為那條規則根本沒送出去。
      //   ★ 註解原意是「長篇 realism 交給參考圖扛」,那說的是 front 的膚質光影冗字;
      //     作者沒注意到 tail 裡是商品鐵律,不是冗字。
      //   ★ 保留字數保險:tail 若過長就截,但【永遠不整組丟掉】——
      //     有一半鐵律,遠好過一條都沒有。
      //  ⚠️ 不能只是「加回去」:現場實測無 tail 已經 1690 字,tail 本身 ~317 字,
      //    直接加會變 ~2007 → 撞 PiAPI 1700 牆 → 整支提交失敗。
      //    所以改成【總量預算】:先組一次量出實際長度,再算 tail 能放多少。
      // ★★ 截斷紀律:【按規則切,不按字元切】
      //   RA 2026-08-23:「不能亂切啊 —— 我吃飽了,你不能切成『我吃』,語意根本不一樣。」
      //   舊寫法 slice(0,n).replace(/[^.;]*$/,'') 是【先砍字元再往回補救】,
      //   兩個致命缺陷:
      //     ① 先切成半句才回頭找句號 —— 中間過程就是壞的
      //     ② 萬一整段只有一個句號,replace 會把【全部】清空 → 一條鐵律都不剩
      //   正解:tail 本來就是一條一條規則 join('. ') 起來的 →
      //     拆回陣列 → 依重要性由前往後放 → 放不下的【整條不放】,絕不切半條。
      //   ★ 順序已由 composeStitchShared 定好:道具師規則第一、內衣安全鎖第二,
      //     所以由前往後放 = 自動優先保住最重要的鐵律。
      function fitRules(tailStr, budget) {
        //  ⚠️ 切點必須含【分號】,不能只認句號。
        //    實測:packaged / worn / dish 這三種模式的規則是用「;」串子句的,
        //    只認句號會把 600 多字當成【不可切的一整塊】→ 預算不足時
        //    一條都塞不進去 = 那三種模式完全失效。
        //    而海苔正是 packaged —— 這就是它被畫成桌上實體物的原因之一。
        const rules = String(tailStr || '')
          .split(/(?:\.|;)\s+/)
          .map(function (x) { return x.trim().replace(/[.;]+$/, ''); })
          .filter(Boolean);
        const kept = [];
        const dropped = [];   // 🩳 2026-08-23:記下被丟掉的,印出來給人看
        let used = 0;
        for (let i = 0; i < rules.length; i++) {
          const cost = rules[i].length + 2;          // +2 = '; ' 分隔
          //  ★ 保底:第一條是道具師規則的主句(定義「這是什麼東西」),
          //    再長也一定要送 —— 沒有它,後面所有子句都失去主詞。
          //    例:「keep the packaging in [Image2] consistent…」少了前面那句
          //    「PROP (a supporting product she is holding…)」,模型不知道在講誰。
          if (i === 0) { kept.push(rules[i]); used += cost; continue; }
          if (used + cost > budget) { dropped.push(rules[i]); continue; }   // 整條跳過,不切半句
          kept.push(rules[i]); used += cost;
        }
        return { text: kept.join('; '), kept: kept.length, total: rules.length, dropped: dropped };
      }

      //  🔊 v6.25 修正一個算術錯誤:原本 _SAFE = 40,意思是「留 40 字給語音行後續追加」,
      //    但語音行實際 278 字 —— 短少 238 字,所以每支都固定超標。
      //    現在改成把語音行【真的算進 probe】,預算自然含它,_SAFE 只留零頭。
      const _voiceLine = _buildVoiceLine(opts);
      // ═══════════════════════════════════════════════════════════════
      //  🧱 2026-09-05 _WALL 1700 → 3000(查證後修正,不是放寬)
      //  ─────────────────────────────────────────────────────────────
      //  ★ 1700 這個數字【查不到任何官方依據】。全檔 12 處提到它,
      //    全部都是註解裡的斷言,沒有一條引用 PiAPI 文件。
      //  ★ 它極可能是 fal.ai 時代留下的:版本紀錄「修400 prompt exceeds」
      //    出現在 v7.7,而 PiAPI 是 v6.11 才切過去的 —— 換引擎後沒人重驗。
      //  ★ 官方文件實查(piapi.ai/docs/seedance-api/seedance-2):
      //    列了時長 4-15s、圖 9 / 影片 3 / 音檔 3、比例、解析度、審核、@語法,
      //    【完全沒有提示詞長度限制】。Seedance 2.5 規格頁寫的是 4,000 字元。
      //  ★ 實測反證:2026-09-05 任務 03c0171d 送出 1,956 字 → completed,
      //    error code 0,點數正常扣。1700 不是牆。
      //  ★ 代價很實際:這道假牆每天把 front 砍成 113 字救援版,
      //    丟掉 no oily specular sheen + 膚色鎖 → 客戶看到油光與膚色漂移。
      //  ⚠️ 保守設 3000 不是 4000:太長可能稀釋模型注意力(不是被退件)。
      //    若之後實測 3000 仍穩,再往上調;若出現 400,退回 2200 觀察。
      // ═══════════════════════════════════════════════════════════════
      // ═══════════════════════════════════════════════════════════════════
      //  📏 2026-09-12 v6.32:_WALL 3000 → 3800(PiAPI 官方硬上限 4000)
      //  ───────────────────────────────────────────────────────────────────
      //  ★ 查證:PiAPI Seedance API 規格明寫 prompt (string, required,
      //    max 4000 chars)。我們設 3000 是沿用舊估值,平白少了 1000 字。
      //  ★ 代價:今天(2026-09-12)因為預算不夠,被 fitRules 整條丟掉的有
      //    「背景生活的移動許可」「商品尺度鎖」「品牌色板」——
      //    那些都是已經驗證有效的規則,丟掉純粹是浪費。
      //  ★ 留 200 字安全邊界(3800 而非 4000):@imageN 佔位符會被 Worker
      //    替換成實際編號,長度會變動;超過上限是整則被拒,不是截斷。
      //  ⚠️ 但這只是止血,不是治療:官方寫法建議是 60–100 個英文字
      //     (約 400–700 字元),我們送 2900+ 已是建議值的四到五倍。
      //     今天實測三次「寫了但被無視」(對嘴行的眨眼、路人規則、
      //     CANDID_FRAME 被一行中文蓋掉)——那不是被丟掉,是注意力不夠。
      //     放寬讓我們「別再丟掉寫好的」,治不了重點稀釋。
      //     真正的解法是砍到 100 字級距,那是公版重構的事。
      // ═══════════════════════════════════════════════════════════════════
      //  📏 v6.44:牆 3800 → 3950。PiAPI 硬上限 4000,舊版留 200 邊界過度保守,
      //    白白浪費 150 字 —— 而那 150 字正是商品鐵律一直不夠用的量。
      //  🪑 v6.63 固定預留劇情空位(RA 2026-09-13)
      //  ★ 病:舊版把牆用到滿(3950),規則剛好塞得下 —— 但【客戶的大綱不是固定的】。
      //    大綱寫長一點 → 分鏡動作+台詞變長 → 直接撞 4000 被退貨(今天實測 400 過兩次)。
      //  ★ RA 要求:固定留 200 字空位給劇情,不是每次算剛好。
      //    所以有效牆 = 3950 − 200 = 3750,規則只能在這個範圍內分配;
      //    多出來的 200 字永遠留給分鏡動作與台詞浮動。
      const _WALL = 3950, _SAFE = 20;
      //  ⚠️ v6.64:曾加過 _STORY_HEADROOM = 200 在執行時扣除 —— RA 指正那是誤解。
      //    執行時扣除反而讓 tail 被砍更兇(實測 tail 1103 → 903)。
      //    RA 的意思是【設計目標】:規則本身要寫到「總長還剩 200 字餘裕」的程度,
      //    不是加一道門檻去卡它。所以扣除拿掉,改成驗收標準寫在註解裡:
      //    ★ 驗收:一般情境(2 段)組完 prompt 應 ≤ 3780,亦即離 3980 硬牆至少留 200 字。
      //      超過就代表規則又寫肥了,回頭砍重複,不是調門檻。
      const _rawTail = String((opts.shared && opts.shared.tail) || '');
      //  💡 v6.51 接上光源同源(RA 2026-09-13 實測「臉完全平光、像被磨皮」)
      //  ★ 病灶(今天最大的一隻):kol-cinematographer.js 的 SCENE_REALISM —— 含 v5.33
      //    「她只被這個房間裡看得見的燈和窗照亮」那 8 條 —— 【從來沒有進過 piapi 這條路】。
      //    實測 prompt 裡一個字都找不到。難怪臉左右光差只有 0.3-0.9(鞋店基準 13.6)=
      //    完全平光,沒有任何規則在告訴模型光從哪裡來。
      //  ★ 只取【光源同源】那幾句,不整段搬 SCENE_REALISM(它有 1086 字會撐爆牆,
      //    而且結構鎖那部分九宮格圖已經在做)。
      //  ★ 放在 front 裡 = 詞序末尾,權重最低但一定送得到 —— 這是抽象風格層該在的位置。
      //  💡 v6.52 兩個新發現(RA 2026-09-13,她是攝影出身,一眼看出來的):
      //  ★ 發現①【臉圖自帶一盞棚燈,影片把它繼承下來】
      //    實測欣怡三張角度照:左右亮度差 46 / 51 / 59,全部是【右前方打光】——
      //    那是拍參考照時就烤進去的棚燈。模型分不出「這是拍照棚燈」還是「這是現場光」,
      //    於是照抄過來,不管場景裡的窗在哪一邊。
      //    結果:棚燈方向與房間光互相打架 → 兩邊抵銷 → 【整張臉變平光】(實測光差 0.6,鞋店 13.6)。
      //    → 修法:明講「參考照的光是拍攝棚燈,不要複製,改用這個房間的光重新照她」。
      //  ★ 發現②【現實是混光,規則卻只寫單一光源】
      //    咖啡廳現場:右前方一大片落地窗(冷、柔、大面積)+ 左後方咖啡機吊燈(暖、小、方向強)。
      //    舊規則只寫「亮側朝光源、暗側背對」= 一盞燈的邏輯,模型只能二選一,
      //    兩邊都不敢做就乾脆都不做 → 又是平光。
      //    → 修法:分【主光 / 副光】。主光決定亮面與明暗;副光只在背對主光那側描邊;
      //      兩種光交會處(鼻樑、顴骨)顏色要看得出來在過渡 —— 那條交界線就是真實感所在。
      //  ⚠️ 全程只用光源/方向/顏色詞,不碰 contact shadow / light field / optical depth /
      //    spilling / microtexture —— 那些是 v5.17 驗過的烤肉紋兇手,禁止復活。
      //  💡 v6.56 光源(RA 重寫原則:講機制,不寫流水帳;不准寫死場所)
      //  ★ 舊版 902 字,七句話把「先讀房間→最大最柔當主光→主光決定明暗→副光只碰髮緣→
      //    每個光源保持顏色→冷暖在鼻樑交會→不准有來源不明的光」一步一步寫,
      //    等於 RA 說的「走路到一中卻寫成出門拿背包、忘鑰匙、去超商」的流水帳。
      //  ★ 而且寫死「room / window / lamp」—— 戶外、夜市、車上、無塵室全部不成立。
      //  ★ 改寫成【機制】:她身上的光要對應場景自己的光源(方向+色溫),
      //    模型自然知道要去看場景圖;四個病(平光/混光/棚燈繼承/不知道去哪看)全都還在治。
      //  💡 v6.58 改寫成【光學物理】(RA 是攝影+繪畫專業,2026-09-13 指正)
      //  ★ 舊版寫「each source keeps its own colour rather than averaging into one flat tone」
      //    —— 那在物理上是【錯的】。光是加色法:兩個光源重疊的地方本來就會混成第三種顏色
      //    (黃光 R+G 疊綠光 G = R+2G,偏亮的黃綠),不是各佔一邊互不相干。
      //    我為了治平光而矯枉過正,叫模型把光分開,它反而不知道交界怎麼處理。
      //  ★ 更關鍵的是舊版【完全沒有環境反彈】:真實的人會被周圍的表面染色 ——
      //    木檯面反黃到下巴、有色牆面反到臉頰、她自己的衣服反色到脖子。
      //    實測:鞋店那支(RA 評 100 分)膚色色相散布 2.348,我們的成品只有 1.692,
      //    而高光佔比兩者幾乎相同(16.0% vs 16.4%)——
      //    所以「像塗一層粉」不是沒光澤,是【所有反光都同一個顏色】。
      //    再誇張一點就變成 RA 說的 AI 油光感。上游只有一個:光沒有分開的來源。
      //  ★ 驗收:膚色色相散布 1.69 → 2.3;膚色與環境的色偏差 1.02 → 0.4。
      //  ⚠️ 只用光學/顏色詞,不碰 contact shadow / light field / optical depth / spilling。
      //  💡 v6.59 光=物理法則 + 臉=天生的(RA 2026-09-13,攝影/繪畫專業判讀)
      //  ★ 為什麼不列禁令:舊版想寫「高光不准落在鼻樑/顴骨/額頭」——
      //    那是【列舉】不是法則,模型換個角度就改亮在下巴,一樣是修飾光。
      //    RA:那三個點是棚拍技巧(打亮鼻樑讓鼻子挺、顴骨讓臉立體),不是自然現象。
      //    改成講【光走直線】:朝向光的亮、背對的暗、中間擋住的投影 ——
      //    物理會自己算出正確答案,包括她轉頭時亮的位置自己換、髮絲會投影、
      //    低頭時額頭暗。一條法則取代所有列舉。
      //  ★ 臉的部分同理:不寫「不准磨皮」(那是禁令,模型要猜到什麼程度算違規),
      //    改成【定義】:這就是她天生的皮膚。RA 指出 Kling/Seedance 都會磨皮,
      //    因為訓練資料裡的人臉幾乎都修過 —— 所以要把來源講死,不是下禁令。
      //    實測:成品毛孔細節 8.5,真人照片 12.8(RA 提供五張),差 40%。
      //  ★ 膚色不准變成「韓系混血」:每個人本來就有自己的深淺與膚況。
      //  ⚠️ 'casts that shadow' 是物理投影,不是 v5.17 拔掉的 contact shadow
      //    (那個是叫模型【合成】接觸處細微陰影 → 烤肉紋)。兩者不同,不碰雷區。
      //  ★ 驗收:色偏差 ≤0.45(真人 0.23-0.50)· 光差隨鏡頭變動而非固定 · 膚色不被統一化。
      //  💡 v6.61 壓掉重複,兩個機制一字不動(RA 2026-09-13)
      //  ★ 病:v6.59 把光學物理塞進 front,開場區塊 113 → 1054 字(+941),
      //    把 tail 的預算從 955 擠到 451 → 商品鐵律只保留 2/6,
      //    被丟掉的是結構鎖、單一連續空間、去背邊。又是「我加的把別人擠出去」。
      //  ★ RA 指正:直線是【物理現象】、加色是【顏色】,兩者不同,不准合併。→ 兩句都完整保留。
      //  ★ 真正該砍的是【與 front 鐵律整句重複】的那段:
      //    我寫的「no one has retouched it / keeping whatever texture it came with」
      //    跟鐵律的「no skin retouching / keep her skin exactly like the reference photo」
      //    是同一件事講兩次。只留鐵律沒有的部分:沒為鏡頭打光上妝、她自己的深淺與膚況。
      //  💡 v6.62 壓到 290 字(RA:tail 被擠到只剩 2/6 條)
      //  ★ 兩個機制【完全保留】,RA 指正過:直線是物理現象、加色是顏色,不同的東西不准合併。
      //  ★ 砍的是每句裡的【解釋性展開】:
      //    「from wherever it is in this place」「anything in between blocks it and」
      //    「where one reaches her alone that side carries its own colour」
      //    「so her skin is the sum of what surrounds her rather than one even tone」
      //    —— 這些是把法則再講一遍白話,模型本來就懂物理,不需要教學。
      //  ★ 膚質那句與 front 鐵律重複的部分已在 v6.61 移除,這裡只留鐵律沒有的。
      //  ═══════════════════════════════════════════════════════════════
      //  🤳 v6.68(2026-09-14)抓拍框感 + 商品接觸鏈 —— 從被覆蓋的那一包救回來。
      //   ★ 病:這兩段原本住在 kol-crew-director / kol-cinematographer 的 front,
      //     但 v6.15 起只要品牌有色板,_lookFront 會【整包取代】opts.shared.front,
      //     所以它們從來沒送進引擎過。RA 2026-09-14:「短影音本來就是這樣跑,我要真實拍攝感」。
      //   ★ 跟 _LIGHT_SOURCE 同待遇:接在它後面,三層讓位都保,不參與犧牲。
      //   ★ 壓成機制版(RA 的尺):原文 623 + 476 = 1099 字,這裡各約 200 —— 砍的是
      //     逐項舉例(soft things bend / liquid shifts / heavy things make the wrist dip),
      //     機制(重量與材質要有反應、不准瞬移、放下才鬆手)一條不少。
      //   ★ 單側光不重寫:_LIGHT_SOURCE 的「朝向光的亮、背光的暗」已經是它的物理版。
      //  ═══════════════════════════════════════════════════════════════
      //  ✂️ v6.71(2026-09-15)抓拍框感:四個詞講「畫面不穩」→ 收成兩件事。
      //   舊句:drifts / tilts / reframes / focus slipping and settling —— 四個動詞同一件事;
      //   後半 off-centre / clipped by the edge / never squared to the lens —— 三個詞同一件事。
      //   機制只有兩件:① 有人拿手機跟著她 ② 她不在正中間、會被邊緣切到。
      const _CANDID_FRAME =
        'Someone is filming her on a phone and keeping up with her by hand; she sits off-centre and is often clipped by the frame edge. ';

      const _LIGHT_SOURCE =
          'Light travels in straight lines: surfaces facing it are bright, surfaces facing away fall into shadow, '
        + 'and whatever stands between casts its shadow onto her. '
        + 'Light adds \u2014 two sources overlapping on her blend into a third colour, and nearby surfaces bounce '
        + 'their own colour back onto her skin. '
        + //  🧴 v6.66 皮膚【紋理】而非【毛孔】(RA 2026-09-13 定調)
        //   ★ 不能寫 pores:那是【具體物件】,模型會去畫 → 畫出規律均勻的毛孔 →
        //     變成 3D 建模/遊戲角色的皮膚,比磨皮更假(RA 原話:太誇張就是 AI 遊戲)。
        //   ★ 改寫 texture:那是【表面性質】,模型只會【保留】不會編造。
        //     實測毛孔細節:原圖 17.1 → 成品 10.0(真人 12.4-14.7),磨皮感從 90% 降到 30%。
        'Her face was not lit or made up for a camera; this is her own depth of tone and her own condition, '
        + 'her skin carrying its own texture rather than reading as one smooth film. ';
      let _useFront = _LIGHT_SOURCE + _CANDID_FRAME + _leanFront;
      let _probe = buildMultiShotPrompt(beats, totalSec, { front: _useFront, voiceLine: _voiceLine }, opts.continuityFrom);
      let _budget = _WALL - _SAFE - _probe.length;

      //  🛡 v6.44 保障下限(治「不管砍多少字,商品鐵律永遠只拿 677」):
      //  ★ 病(RA 2026-09-13 實測):預算是「總牆 − 前面全部」,商品鐵律【最後才分配,
      //    吃前面吃剩的】。所以前面任何一塊變長,它就變短 —— 今天砍了 315 字,
      //    預算反而從 708 掉到 677,因為省下的字被別的區塊補回去了。
      //    結果是不管怎麼調,被犧牲的永遠是同一塊(而且裡面正是「背景要活著」那組)。
      //  ★ 修法:給它一個【保障下限】。不夠就讓 front 瘦身把空間讓出來,
      //    而不是讓它自己餓死。門檻從 120 拉到 _TAIL_FLOOR。
      //  ★ 為什麼犧牲 front:front 是膚質光影形容詞,參考圖本來就扛得住;
      //    tail 是商品鐵律(形狀/材質/logo/穿戴方式),參考圖扛不住。
      //  🥇 v6.45 全域權重讓位(RA:「3950 內都要收得進去,不是只有 tail 內部排序」)
      //  ★ 病:舊版是「前面照吃、tail 吃剩菜」,只在 tail【內部】有優先級,
      //    整體分配則是純粹的先來後到 —— 前面一長,tail 就餓死,
      //    而 tail 裡放的是商品鐵律與「背景要活著」,恰恰是最不能少的。
      //  ★ 修法:下限不再是拍腦袋的 900,而是【tail 實際需要多少就給多少】(上限 1400)。
      //    不夠就依【詞序法的權重反序】讓位 —— 抽象風格最先犧牲,內容永不犧牲:
      //      第 1 段:front(真實度/膚質形容詞)瘦身 —— 抽象詞,參考圖本來就扛得住
      //      第 2 段:colorLine(品牌色板)退出 —— 有品牌圖與商品圖在扛
      //    動作、台詞、資產標註、對嘴行【永遠不動】,那是內容不是規則。
      //  ★ 兩段讓位都會在 console 明講,不會再有「默默被砍」的情況。
      //  🛡 v6.62:下限跟著 tail 實際需求走(上限拉到 1500)。
      //  ★ RA 2026-09-13 實測:tail 需要 955,只拿到 451 → 商品鐵律 2/6,
      //    被丟掉的是結構鎖、單一連續空間、去背邊 —— 全是影片層必需的。
      //    舊上限 1400 沒問題,問題是【讓位只做了一段】(front 瘦身),
      //    瘦完仍不夠就直接放棄。現在補第三段:色板行退出。
      //    優先序照詞序法反序:抽象風格 → 色板 → (內容永不動)。
      const _TAIL_FLOOR = Math.min(_rawTail.length + 8, 1500);
      if (_budget < _TAIL_FLOOR) {
        _blk.rescued = true;
        _dbg('[KolStitch] 🥇 讓位① front 瘦身:tail 需要 ' + _TAIL_FLOOR + ' 字,目前只有 ' + _budget);
        //  ⚠️ v6.51:舊版這裡把 front 換成【縮寫版】防油光 —— 那直接違反 v5.22 鐵律
        //    (「照抄完整原文、永不縮寫」,v6.19 抄一半的前科就是臉全油)。
        //    實測後果:no smoothing / no skin retouching / exactly like the reference photo
        //    三句被砍掉 → RA 回報「人臉都有被 AI 整個磨皮過」。
        //  ★ 改法:讓位時只砍【可有可無的開場風格句】,防油光與光源同源一個字都不動。
        _useFront = _LIGHT_SOURCE + _CANDID_FRAME + (_lookFront || _leanFront)
          .replace('Realistic vertical UGC video. ', '')
          .replace('No on-screen text or subtitles, no background music.', '');
        _probe = buildMultiShotPrompt(beats, totalSec, { front: _useFront, voiceLine: _voiceLine }, opts.continuityFrom);
        _budget = _WALL - _SAFE - _probe.length;
      }
      //  讓位②:色板行退出(品牌調性有品牌圖與商品圖在扛;走實景照時場景光線本來就已略過)
      if (_budget < _TAIL_FLOOR && _lookFront) {
        _blk.lookDropped = true;
        _dbg('[KolStitch] 🛡 讓位② 色板行退出:tail 仍差 ' + (_TAIL_FLOOR - _budget) + ' 字');
        _useFront = _LIGHT_SOURCE + _CANDID_FRAME + 'Keep ' + _pron().p + ' skin exactly like the reference photo, no beauty filter, no smoothing, no skin retouching, an ordinary real person not a polished model or commercial. No text, subtitles or music.';
        _probe = buildMultiShotPrompt(beats, totalSec, { front: _useFront, voiceLine: _voiceLine }, opts.continuityFrom);
        _budget = _WALL - _SAFE - _probe.length;
      }
      if (_budget < _TAIL_FLOOR && opts.shared && opts.shared.colorLine) {
        //  色板退出:品牌調性由品牌圖與商品圖承擔,文字版是加分項不是必需品。
        _blk.colorDropped = true;
        _dbg('[KolStitch] 🥇 讓位② 色板行退出:tail 仍差 ' + (_TAIL_FLOOR - _budget) + ' 字');
        opts = Object.assign({}, opts, { shared: Object.assign({}, opts.shared, { colorLine: '' }) });
        _probe = buildMultiShotPrompt(beats, totalSec, { front: _useFront, voiceLine: _voiceLine }, opts.continuityFrom);
        _budget = _WALL - _SAFE - _probe.length;
      }
      _dbg('[KolStitch] 🥇 tail 需要 ' + _TAIL_FLOOR + ' 字 · 實得 ' + _budget + ' 字 '
        + (_budget >= _TAIL_FLOOR ? '✅ 全部收得進去' : '⚠️ 仍不足,會砍最低優先的幾條'));

      const _fit = fitRules(_rawTail, Math.max(0, _budget));
      _blk.front = _useFront.length;
      _blk.probe = _probe.length;
      _blk.beats = beats.reduce(function (a, b) {
        return a + String((b && typeof b === 'object') ? (b.prompt || '') : (b || '')).length;
      }, 0);
      _blk.tailBudget = _budget;
      _blk.tailSent = _fit.text.length;
      _blk.tailKept = _fit.kept;
      _blk.tailTotal = _fit.total;
      if (_fit.kept < _fit.total) {
        _dbg('[KolStitch] 🩳 商品鐵律保留 ' + _fit.kept + '/' + _fit.total
          + ' 條(預算 ' + _budget + ' 字)· 放不下的整條略過,不切半句');
        //  🩳 2026-08-23:光看「2/10 條」看不出【丟掉的是哪幾條】——
        //    現場實測才發現「跨段道具鎖」與「無字幕條款」原本排在最後,
        //    等於一次都沒送出去過,而畫面上完全看不出來。
        //    ★ 只印前 40 字當指紋,不洗版;要看全文自己展開。
        try {
          _dbg('[KolStitch] 🩳 ✅ 有送出:',
            _fit.text.split('; ').map(function (x, i) { return (i + 1) + '. ' + x.slice(0, 40); }));
          if (_fit.dropped && _fit.dropped.length) {
            _dbg('[KolStitch] 🩳 ❌ 被丟掉:',
              _fit.dropped.map(function (x, i) { return (i + 1) + '. ' + x.slice(0, 40); }));
          }
        } catch (_) {}
      }
      prompt = buildMultiShotPrompt(beats, totalSec,
        { front: _useFront, tail: _fit.text, voiceLine: _voiceLine }, opts.continuityFrom);
      _blk.voice = _voiceLine.length;   // 📊 已提早插入,探針直接記長度
      //  v6.46:把重算硬牆時需要的三個值帶到外層(這個區塊結束後就取不到了)
      //  🩹 v6.55:fitRules 宣告在這個 if 區塊【裡面】,而 v6.46 的硬牆重算在區塊【外面】,
      //    直接呼叫會 ReferenceError: fitRules is not defined → 整支片生不出來(RA 2026-09-13 踩到)。
      //    ⚠️ node --check 只驗語法,抓不到這種跨作用域問題 —— 今天第二次踩(前一次是 _envNoun)。
      //    修法:把函式本身也放進 _capCtx 帶出去,不要跨作用域抓。
      _capCtx = { rawTail: _rawTail, front: _useFront, voice: _voiceLine, fit: fitRules };
    }

    //  v6.46:硬牆重算需要的上下文(lean 路徑才會填;其他路徑維持 null → 不觸發重算)
    // 🔒 口音 + 口型鐵律(v6.4):開語音時,只有「有台詞的鏡頭」才說話+對嘴;
    //   沒台詞的鏡頭(吃/咀嚼/拿商品/純反應)→ 不講話、嘴不動、只有環境音 → 解決「邊吃邊有人聲」desync。
    _blk.before = prompt.length;
    if (opts.generateAudio === true && !/lip-sync/i.test(prompt)) {
      //  lean 路徑已在組裝時插入 → prompt 已含 lip-sync → 上面的 if 會自動跳過這裡。
      //  這裡只服務「非 lean / 非 piapi」的舊路徑,文字與 lean 路徑共用同一個函式,不再兩份。
      const _vl = _buildVoiceLine(opts);
      if (_vl) prompt += '\n' + _vl;
    }

    // reference-to-video:KOL臉=[Image1] 鎖身份 + 商品 + 服裝 + 場景(最多9張)。
    //   Worker 自動把 [OUTFIT_IMG]/[SCENE_IMG] 換成真實 [ImageN]。
    var _provNow = (typeof window !== 'undefined' && window.KOL_PROVIDER) ? window.KOL_PROVIDER : (opts.provider || 'piapi');
    _dbg('[KolStitch] 🔀 本段引擎 =', _provNow);
    if (!_blk.voice) _blk.voice = prompt.length - _blk.before;

    // ═══════════════════════════════════════════════════════════════════
    //  🚧 v6.46 最終硬牆(RA 2026-09-13:PiAPI 回 400 — 送出 5139 字,超過 4000)
    //  ★ 病:v6.45 把預算改成「tail 需要多少給多少」,但預算是用 _probe 的長度推算的,
    //    而【prompt 組完之後還會再追加東西】(對嘴行等),probe 沒算到那幾百字。
    //    再加上語速修好後台詞從 44 字變 67 字,分鏡區塊同時變長 —— 兩個一疊就爆 4000。
    //    PiAPI 直接回 400 Invalid input,整支片生不出來(點數有退)。
    //  ★ 教訓:預算用「估算值」推,就一定會有漏算的區塊。
    //    正解是【組完之後量真的長度】,超過就重算 —— 不管漏算的是誰都攔得住。
    //  ★ 砍的順序照詞序法權重反序:tail 最低優先的規則先讓,內容(動作/台詞)永不動。
    //    每輪重算都會重新 fitRules,所以砍掉的一定是排最後的那幾條。
    const _HARD_CAP = 3980;            // PiAPI 硬限 4000,留 20 字安全邊距
    let _capRounds = 0;
    //  🚧 v6.56:拿掉 _capCtx 條件 —— 它只有 lean 路徑會填,綁色板的品牌走另一條路,
    //    等於硬牆【只裝在一半的線上】,LACEZ 送出 4590 字直接被退貨(RA 2026-09-13 實測 400)。
    //    改成:只要有上下文就重算;沒有上下文也至少印警告,不會靜悄悄超標。
    if (!_capCtx && prompt.length > _HARD_CAP) {
      _dbg('[KolStitch] 🚧 ⚠️ 超過硬牆 ' + prompt.length + '/' + _HARD_CAP
        + ' 但這條路徑沒有重算上下文 —— 送出去會被退貨,請檢查固定區塊長度');
    }
    while (_capCtx && prompt.length > _HARD_CAP && _capRounds < 4) {
      _capRounds++;
      const _over2 = prompt.length - _HARD_CAP;
      const _newBudget = Math.max(0, (_blk.tailBudget || 0) - _over2 - 8);
      const _fit2 = _capCtx.fit(_capCtx.rawTail, _newBudget);
      _dbg('[KolStitch] 🚧 超過硬牆 ' + prompt.length + '/' + _HARD_CAP
        + ' → 第 ' + _capRounds + ' 輪縮減:商品鐵律預算 ' + _blk.tailBudget + ' → ' + _newBudget
        + '(保留 ' + _fit2.kept + '/' + _fit2.total + ' 條)');
      _blk.tailBudget = _newBudget;
      _blk.tailSent = _fit2.text.length;
      _blk.tailKept = _fit2.kept;
      _blk.tailTotal = _fit2.total;
      prompt = buildMultiShotPrompt(beats, totalSec,
        { front: _capCtx.front, tail: _fit2.text, voiceLine: _capCtx.voice }, opts.continuityFrom);
      if (opts.generateAudio === true && !/lip-sync/i.test(prompt)) {
        const _vl2 = _buildVoiceLine(opts);
        if (_vl2) prompt += '\n' + _vl2;
      }
    }
    //  🚧 v6.56 最後一道:四輪縮 tail 還壓不下去 → 直接砍掉整個 tail 再組一次。
    //  ★ 病(RA 2026-09-13 實測 400):硬牆只會縮 tail,縮到 0 仍不夠時就放棄,
    //    然後【照樣把 4590 字送出去】被退貨,整支片生不出來。
    //    保險絲燒斷了卻讓電流通過,等於沒裝。
    //  ★ 寧可少幾條商品鐵律,也不要整支片失敗 —— 失敗是 0 分,少規則還有 80 分。
    if (_capCtx && prompt.length > _HARD_CAP) {
      _dbg('[KolStitch] 🚧 四輪仍超標(' + prompt.length + '),改為整組拿掉商品鐵律再組一次');
      prompt = buildMultiShotPrompt(beats, totalSec,
        { front: _capCtx.front, tail: '', voiceLine: _capCtx.voice }, opts.continuityFrom);
      if (opts.generateAudio === true && !/lip-sync/i.test(prompt)) {
        const _vl3 = _buildVoiceLine(opts);
        if (_vl3) prompt += '\n' + _vl3;
      }
      _blk.tailSent = 0; _blk.tailKept = 0;
    }
    if (_capCtx && prompt.length > _HARD_CAP) {
      //  四輪還壓不下去 → 連 tail 全砍都不夠,問題在前面的固定區塊。
      //  寧可明講也不要送出去被 400 打回來(那會讓整支片失敗)。
      _dbg('[KolStitch] 🚧 ⚠️ 四輪縮減後仍有 ' + prompt.length + ' 字,超過硬牆 '
        + (prompt.length - _HARD_CAP) + ' 字 —— 固定區塊本身過長,需要人工處理');
    }
    // ═══════════════════════════════════════════════════════════════════
    //  📊 v6.24 字數分項盤點探針(window.KOL_DEBUG = true 才印)
    //  ★ 只讀不寫:所有數字都是已經算好的變數,一個字都沒改 prompt。
    //  ★ 回答四個問題:
    //     ① 這一段總共送出幾字?超過 1700 嗎?超多少?
    //     ② 1700 被誰吃掉的?(開場光線膚質 / 五鎖骨架 / 分鏡台詞 / 商品鐵律 / 對嘴)
    //     ③ 商品鐵律被丟掉幾條?
    //     ④ 圖片 9 格夠不夠?服裝圖跟場景圖有沒有搶到格位?
    // ═══════════════════════════════════════════════════════════════════
    if (_dbgOn()) {
      try {
        const _WALL_SHOW = 3800;   // 與 _WALL 同步(探針在外層,取不到區塊內常數)
        const _over = prompt.length - _WALL_SHOW;
        //  五鎖骨架 = probe 扣掉開場白、扣掉分鏡文字後剩下的固定結構
        //  🩹 2026-09-05:voiceLine 現在包含在 probe 裡,要扣掉,否則「五鎖骨架」
        //    會把對嘴那 277 字重複算一次,表面上看起來像加錯。
        const _frame = Math.max(0, _blk.probe - _blk.front - _blk.beats - _blk.voice);
        const _rows = [
          { '區塊': '① 開場(光線/膚質/防油光)', '字數': _blk.front, '備註': _blk.rescued ? '⚠️ 已被砍成救援版,防油光與膚色鎖沒送出' : '' },
          { '區塊': '② 五鎖骨架(臉/場景/服裝/商品)', '字數': _frame, '備註': '固定成本,每段都付一次' },
          { '區塊': '③ 分鏡動作＋台詞', '字數': _blk.beats, '備註': beats.length + ' 個鏡頭' },
          { '區塊': '④ 商品鐵律', '字數': _blk.tailSent, '備註': '保留 ' + _blk.tailKept + '/' + _blk.tailTotal + ' 條 · 預算 ' + _blk.tailBudget + ' 字' },
          { '區塊': '⑤ 對嘴／語音規則', '字數': _blk.voice, '備註': _blk.voice ? '✅ 已搬到台詞旁,且已納入預算' : '(本段未開語音)' },
          { '區塊': '＝ 總計', '字數': prompt.length, '備註': _over > 0 ? ('🔴 超過 ' + _WALL_SHOW + ' 共 ' + _over + ' 字') : ('🟢 牆內,還剩 ' + (-_over) + ' 字') },
        ];
        console.log('%c[KolStitch] 📊 本段字數盤點', 'color:#0a7;font-weight:bold');
        if (console.table) console.table(_rows); else console.log(_rows);

        //  圖片格位:Worker 端順序 = 臉 → 商品(貪心塞到 9) → 服裝 → 場景 → 角度臉
        const _bpDbg = collectBeatProducts(beats);   // 自己算,不依賴後面才宣告的變數
        const _nProd = (_bpDbg && _bpDbg.has)
          ? _bpDbg.urls.length
          : (Array.isArray(opts.productImageUrls) ? opts.productImageUrls.length : 0);
        const _wantOutfit = !!opts.outfitImageUrl, _wantScene = !!opts.sceneImageUrl;
        let _used = 1 + _nProd;                       // 1 = 正臉
        const _outfitGot = _wantOutfit && _used < 9;  if (_outfitGot) _used++;
        const _sceneGot  = _wantScene  && _used < 9;  if (_sceneGot)  _used++;
        console.log('[KolStitch] 🖼 圖片格位 ' + _used + '/9 · 正臉1 + 商品' + _nProd
          + ' · 服裝' + (!_wantOutfit ? '(未指定)' : (_outfitGot ? '✅有格位' : '🔴 被商品擠掉,服裝鎖失效'))
          + ' · 場景' + (!_wantScene ? '(未指定)' : (_sceneGot ? '✅有格位' : '🔴 被商品擠掉,場景鎖失效')));

        //  要看完整 prompt 原文時自己展開(預設收合,不洗版)
        console.groupCollapsed('[KolStitch] 📜 本段完整 prompt 原文(點開)');
        console.log(prompt);
        console.groupEnd();
      } catch (_e) { console.log('[KolStitch] 📊 盤點探針失敗(不影響生成):', _e); }
    }
    _dbg('[KolStitch] 🔬 診斷 · 本段送出臉圖 =', opts.kolImageUrl,
      '· outfit=', opts.outfitImageUrl || '(無)', '· scene=', opts.sceneImageUrl || '(無)',
      '· 商品數=', (Array.isArray(opts.productImageUrls) ? opts.productImageUrls.length : 0));
    if (onTick) onTick(0, '影片生成中(多鏡頭)…');
    const _segProducts = collectBeatProducts(beats);   // 🆕 分段綁圖:beats 帶鞋 → 用它組圖(順序對齊 prompt)
    _dbg('[KolStitch] 🔬 診斷 · 本段實送商品圖 =',
      _segProducts.has ? _segProducts.urls : (Array.isArray(opts.productImageUrls) ? opts.productImageUrls : []));
    // 🎯 v6.18 選配器 Phase 1b:多角度臉選配(fuse window.KOL_FACEANGLES 預設關)
    //   讀這段 beats 的 angle → 從 resolveKolSheet 挑對應角度臉 → 傳 kolFaceDriveIds(Worker 排最後幾格)。
    //   沒 _sheet / 沒 brandId+kolName / fuse 關 → 空陣列 → 走原本單張正臉 [Image1](向下相容)。
    //   9 格預算:臉角度排最後,Worker 到 9 張自動停 → 超額時角度臉先被丟(商品/場景優先),殘留 [FACE_*] 退 [Image1]。
    let _faceDriveIds = [];
    if (window.KOL_FACEANGLES === true && opts.brandId && opts.kolName) {
      try {
        const _wantAngles = [];
        beats.forEach(function (b) {
          const a = (b && typeof b === 'object' && b.angle) ? String(b.angle).toLowerCase() : '';
          if (a && a !== 'front' && _wantAngles.indexOf(a) === -1) _wantAngles.push(a);
        });
        if (_wantAngles.length) {
          const _sheet = await resolveKolSheet(opts.brandId, opts.kolName);
          // 新路沒有 driveId,角度選配器暫時只在舊路生效
          //   🗑 待第④步:Worker 端 kolFaceDriveIds 支援網址後,這裡一併改掉。
          const _angleMap = {};
          ((_sheet._names && _sheet._names.angles) || []).forEach(function (nm, k) {
            const m = /_sheet_([a-z0-9]+)/i.exec(nm || '');
            const id = (_sheet.angleIds || [])[k];
            if (m && id) _angleMap[m[1].toLowerCase()] = id;
          });
          _wantAngles.forEach(function (a) {
            if (_angleMap[a]) _faceDriveIds.push({ driveId: _angleMap[a], angle: a });
          });
          if (_faceDriveIds.length) console.log('[KolStitch] 🎯 本段裝角度臉:', _faceDriveIds.map(function (f) { return f.angle; }).join('/'));
        }
      } catch (e) { console.warn('[KolStitch] 多角度臉選配略過(退單張正臉):', e.message); _faceDriveIds = []; }
    }
    //  🚪 v6.42:先取得位子才送。佔位涵蓋【提交 + 輪詢】整段,失敗也會在 finally 釋放。
    //  🍽 v6.77:整支已經訂好位(bookedSlot)→ 直接用那張號碼牌,不再自己排隊
    const _mySlot = opts.bookedSlot
      ? opts.bookedSlot
      : await _acquireSlot(opts.kolName ? ('「' + opts.kolName + '」的這一段') : null);
    try {
    //  🔁 v6.74 冪等識別碼:在【重試迴圈外面】產生,整段的每一次重送都帶同一個。
    //    放進迴圈裡就會每次都變新的,等於沒做冪等。
    const _reqId = _newRequestId(opts.kolName || opts.brandId || '');
    _dbg('[KolStitch] 🔖 本段 requestId = ' + _reqId);
    const sub = await queuedSubmit(function () { return api('seedance_submit', {
      requestId: _reqId,                                                   // 🔖 v6.74 冪等:重送時帶同一個
      kolImageUrl: opts.kolImageUrl,                                       // → [Image1] 臉錨(整支同一張身份臉錨·v6.12鎖臉)
      productImageUrls: _segProducts.has ? _segProducts.urls : (Array.isArray(opts.productImageUrls) ? opts.productImageUrls : []),
      outfitImageUrl: opts.outfitImageUrl || undefined,                    // → [OUTFIT_IMG]→[ImageN]
      sceneImageUrl: opts.sceneImageUrl || undefined,                      // → [SCENE_IMG]→[ImageN]
      kolFaceDriveIds: _faceDriveIds.length ? _faceDriveIds : undefined,   // 🎯 v6.18 多角度臉 → [FACE_角度]→[ImageN]
      prompt: prompt,
      brandId: opts.brandId,
      kolName: opts.kolName,
      duration: String(totalSec),                                          // v6.2:照分鏡秒數加總(封頂 15)
      aspectRatio: opts.aspectRatio || '9:16',
      resolution: opts.resolution || '720p',
      generateAudio: opts.generateAudio === true,
      tier: opts.tier || 'fast',
      seed: opts.seed,
      provider: (typeof window !== 'undefined' && window.KOL_PROVIDER) ? window.KOL_PROVIDER : (opts.provider || 'piapi'),   // 🆕 v6.9 畫質主力預設 PiAPI(側門·吃真人臉);🔬 Console 設 window.KOL_PROVIDER='fal' 切官方 fal 引擎(測 PiAPI 側門 500 是否引擎專屬)
      // 不傳 episodeId → 每段 keyed by 自己 reqId,平行不撞 key
    }); });

    // 🛟 v6.33:補上 endpoint —— 沒帶的話 pollEpisode 連「主動問上游」那條
    //    備援都不會啟動,只能純等 webhook。這就是 2026-09-12 第二段
    //    明明生完卻空等到逾時的直接原因。
    const videoUrl = await pollEpisode(sub.requestId, opts.brandId, onTick, sub.endpoint);
    if (!videoUrl) throw new Error('reference-to-video 沒拿到影片 URL');
    return videoUrl;
    } finally { _releaseSlot(_mySlot); }
  }

  // 接片：多段 → 一條(webhook,不變)
  async function composeSegments(segments, brandId, onTick) {
    if (typeof brandId === 'function') { onTick = brandId; brandId = undefined; }
    if (!Array.isArray(segments) || segments.length < 2)
      throw new Error('composeSegments 至少要 2 段');
    const sub = await api('video_compose', { segments, brandId: brandId });
    // ⏱ v6.34:傳 endpoint(啟動 webhook 掉包救援)+ 用接片自己的計時額度
    const url = await pollEpisode(sub.requestId, brandId, onTick, sub.endpoint, cfg.composeMaxTries);
    if (!url) throw new Error('接片沒拿到影片 URL');
    return url;
  }

  // 成品搬 R2(不變)
  async function toR2(videoUrl, brandId, nameHint) {
    try {
      const r = await api('video_to_r2', {
        videoUrl,
        brandId: brandId || 'stitch',
        nameHint: nameHint || 'final',
      });
      return (r && r.url) ? r.url : videoUrl;
    } catch (e) {
      console.warn('[KolStitch] R2 存檔失敗,改用原網址', e);
      return videoUrl;
    }
  }

  // ---- 流程控制：半自動 / 全自動共用 ---------------------------------------
  // plan: [{ prompt(這段動作), durationSec?, seed?, kolImageUrl? }, ...]
  // 🚩 2026-08-22:接片期間舉旗 —— 中途那些 15 秒分段不算成品,不進倉庫、不上素材庫牆。
  //   為什麼不存分段:存了也沒有取用的路徑,還得再做一個「續接上次失敗」的功能,
  //   那是另一個坑。接片失敗就重來 —— RA 的決定。
  //   ⚠️ 一定要在 finally 放旗,不然中途丟例外會讓旗子卡著,
  //      之後單支影片也不會被存(而且完全沒有錯誤訊息,最難查)。
  async function runStitchFlow(plan, opts) {
    opts = opts || {};
    window._kolStitchRunning = true;
    _submitAborted = null;      // v6.39:每次重跑都重置中止旗標
    _uiLog = opts.onProgress || null;   // v6.41:排隊訊息顯示到畫面上
    _inFlight = 0;                      // v6.42:重置併發計數
    const log = opts.onProgress || function () {};
    const kolImg = opts.kolImageUrl || opts.startImageUrl;
    // 🆕 v6.6:同上 — 只有 Seedance 需要 kolImageUrl 當每段錨點;Kling 用 resolveKolSheet 的 driveId。
    if (!kolImg && (!opts.engine || opts.engine === 'seedance')) {
      throw new Error('缺少 kolImageUrl(原始 KOL 照,每段都當錨點)');
    }
    if (!Array.isArray(plan) || plan.length < 1) throw new Error('plan 至少要 1 段');

    // v6.2:把分鏡整理成 chunks —— 照「累積秒數 ≤15s 且 Shot 數 ≤maxShots」切,每個 chunk = 一次多鏡頭生成。
    //   傳 [{shots:[...]}] 直接用;傳一串 beat 物件(STEP2/STEP3:{prompt,durationSec,kolImageUrl,...})→ 照秒數併。
    const MAX_CHUNK_SEC = opts.maxChunkSec || 15;   // 一個 chunk 上限 15 秒(Seedance 單次上限)
    const MAX_SHOTS = opts.shotsPerChunk || 4;      // 一個 chunk 最多幾個 Shot(避免太碎)
    let chunks;
    if (plan[0] && Array.isArray(plan[0].shots)) {
      chunks = plan.map(function (c) {
        return { beats: c.shots.map(function (s) { return (typeof s === 'string') ? { prompt: s } : s; }), kolImageUrl: c.kolImageUrl, seed: c.seed };
      });
    } else {
      const beatObjs = plan.map(function (p) { return (typeof p === 'string') ? { prompt: p } : p; })
                           .filter(function (b) { return b && b.prompt; });
      chunks = [];
      let cur = [], curSec = 0;
      beatObjs.forEach(function (b) {
        const bSec = b.durationSec || 5;
        if (cur.length && (curSec + bSec > MAX_CHUNK_SEC || cur.length >= MAX_SHOTS)) {
          chunks.push({ beats: cur, seed: (cur[0] && cur[0].seed) }); cur = []; curSec = 0;
        }
        cur.push(b); curSec += bSec;
      });
      if (cur.length) chunks.push({ beats: cur, seed: (cur[0] && cur[0].seed) });
    }

    // 🛡️ 90 秒總長硬上限(2026-08-23 新增)
    //   病灶:v6.4 的註解寫著「擋掉誤燒 90 秒=6 段 fal 額度」,
    //   但實際上只把總秒數【顯示】在確認視窗裡,從來沒有真的擋 ——
    //   客戶把分鏡拉到 10 段,按下去就是 10 段的錢,而且要等很久。
    //   ★ 90 秒是刻意的產品邊界:再長的內容應該拆成多支,
    //     不是硬串成一支 —— 接片段數越多,臉的一致性風險越高。
    //   ★ 擋在這裡(chunks 算完之後、確認視窗之前),
    //     所以程式化呼叫 confirmed:true 也一樣擋得到。
    const MAX_TOTAL_SEC = opts.maxTotalSec || 90;
    const _allSec = chunks.reduce(function (t, c) {
      return t + ((c.beats || []).reduce(function (a, b) { return a + (b.durationSec || 5); }, 0) || 0);
    }, 0);
    if (_allSec > MAX_TOTAL_SEC) {
      // ⚠️ 這裡量的是【成品影片的播放長度】(每段分鏡秒數相加),
      //    不是「生成要跑多久」—— 兩者常被混淆。
      //    產品定義:單支成品上限 90 秒;更長的內容拆成多支。
      log('🛑 影片長度 ' + _allSec + ' 秒,超過單支上限 ' + MAX_TOTAL_SEC + ' 秒。');
      throw new Error('這支影片會有 ' + _allSec + ' 秒,超過單支上限 '
        + MAX_TOTAL_SEC + ' 秒(播放長度,不是製作時間)。'
        + '請刪掉幾段分鏡,或拆成兩支影片分開做。');
    }

    // 🛡️ v6.4 防呆:分鏡未確認前,先攤開「要生幾段·幾秒·每段開頭」給看,留一次喊停的機會。
    //    程式化呼叫(無 UI)可傳 opts.confirmed = true 略過此檢查。
    if (!opts.confirmed && typeof window !== 'undefined' && typeof window.confirm === 'function') {
      const _segSec = chunks.map(function (c) {
        return (c.beats || []).reduce(function (a, b) { return a + (b.durationSec || 5); }, 0) || 0;
      });
      const _totalSec = _segSec.reduce(function (a, b) { return a + b; }, 0);
      const _lines = chunks.map(function (c, i) {
        const _head = (((c.beats && c.beats[0] && c.beats[0].prompt) || '(空)') + '').slice(0, 30);
        return '  第' + (i + 1) + '段(' + _segSec[i] + 's):' + _head + '…';
      }).join('\n');
      const _ok = window.confirm(
        '⚠️ 確認分鏡再生成(會消耗 fal 額度)\n\n' +
        '共 ' + chunks.length + ' 段、約 ' + _totalSec + ' 秒:\n' + _lines +
        '\n\n確定用這個分鏡開始生成嗎?'
      );
      if (!_ok) {
        log('已取消,沒有產生任何費用。');
        throw new Error('STORYBOARD_NOT_CONFIRMED');  // 呼叫端 try/catch 接住 → 顯示「已取消」即可
      }
      log('開始製作…');   // 🩹 客戶可見:不提「分鏡確認」這種內部步驟
    }

    const total = chunks.length;
    let doneCount = 0;
    // 🆕 v6.7 引擎中性文案(不露 reference-to-video / [Image1] / 平行 等後端術語)
    log(`共 ${total} 段,開始生成…(臉部鎖定 · 場景鎖定 · 服裝鎖定)`);

    // 整支共用同一 seed → 6 張 keyframe 彼此更一致
    const stitchSeed = (opts.seed != null && opts.seed !== '')
      ? parseInt(opts.seed)
      : ((chunks[0] && chunks[0].seed != null && chunks[0].seed !== '')
          ? parseInt(chunks[0].seed)
          : Math.floor(Math.random() * 2000000000));
    // 🩹 seed 是引擎參數,客戶看到只會困惑 → 留在 console,不進進度條
    const _seedSrc = (opts.seed != null && opts.seed !== '') ? 'opts'
      : ((chunks[0] && chunks[0].seed != null && chunks[0].seed !== '') ? '分鏡卡(沿用接片端)' : '本次新抽');
    console.log('[KolStitch] 本支共用 seed:' + stitchSeed + ' · 來源:' + _seedSrc);

    // 服裝參考圖(整支生一次,當 compose 的輸入之一)
    let outfitImageUrl = opts.outfitImageUrl || null;
    try {
      if (!outfitImageUrl && window.KolWardrobe && typeof window.KolWardrobe.generateOutfitRefImage === 'function') {
        const outfitCtx = opts.outfitCtx || {
          outfitBrand: (window.S && window.S.selectedOutfitBrand) || '',
          sceneId: (window.S && window.S.selectedSceneId) || '',
        };
        log('正在準備服裝造型…');
        outfitImageUrl = await window.KolWardrobe.generateOutfitRefImage(outfitCtx);
      }
    } catch (e) {
      //  👗 v6.40:舊版這裡是 `catch (e) { outfitImageUrl = null; }` —— 錯誤被整個吞掉,
      //    沒有 log、沒有警告、沒有中斷,照樣生片。RA 因此看不出服裝鎖從頭到尾沒上。
      outfitImageUrl = null;
      console.warn('[KolStitch] 👗 服裝參考圖生成失敗,這支片不會鎖服裝:', (e && e.message) || e);
      try { log('⚠️ 服裝參考圖沒生出來,這支影片的服裝將由人物照決定(不受控)'); } catch (_e2) {}
    }

    // 場景參考圖(整支生一次,當 compose 的輸入之一)
    // 🔬 診斷開關:Console 設 window.KOL_DROP_SCENE = true → 這支不帶場景圖。
    //   用途:外部圖床(ibb.co)場景圖被 PiAPI 伺服器抓取擋掉 → 提交 500。
    //   跳過場景可隔離該問題、純驗鎖臉(臉仍鎖 [Image1],背景不鎖而已)。場景之後系統性搬 R2 再開回。
    let sceneImageUrl = opts.sceneImageUrl || null;
    const _dropScene = (typeof window !== 'undefined' && window.KOL_DROP_SCENE === true);
    if (_dropScene) {
      sceneImageUrl = null;
      console.log('[KolStitch] 🔬 診斷:本支跳過場景圖(KOL_DROP_SCENE=on)');
    }
    // 🛡️ 2026-08-23:先把客戶原本那張實景照存起來。
    //   病灶:下面那個 catch 是 `sceneImageUrl = null` —— 九宮格只要丟出任何例外
    //   (網路、逾時、fal 回錯),連【客戶自己上傳的照片】都會被一起清掉,
    //   場景整個消失、影片變成隨機背景。客戶會說「我明明有放照片」。
    //   ★ 九宮格是加分項,失敗最多退回原照,絕不能讓原照跟著陪葬。
    const _userScene = sceneImageUrl || null;
    try {
      // 🆕 2026-08-23:條件從「沒有場景圖才進來」改成「沒被關掉就進來」。
      //   病灶:舊條件 !sceneImageUrl 表示【客戶一旦上傳實景照就整段跳過】,
      //   九宮格永遠不會跑 —— 而客戶自己的空間正是最需要多角度的那個。
      //   ★ 現在:有實景照 → 用它當輸入生同空間多角度(image-to-image);
      //     沒有 → 照舊走文字 → 藍圖 → 九宮格。
      //   ★ 任何一步失敗都退回客戶原本那張實景照,絕不用想像的空間蓋掉它。
      if (!_dropScene && window.KolEnvironment) {
        const sceneCtx = opts.sceneCtx || {
          brandId: opts.brandId || (window.S && window.S.currentBrandId) || '',
          sceneId: (window.S && window.S.selectedSceneId) || '',
          locationId: (window.S && window.S.selectedLocationId) || 'none',
          sceneImageUrl: sceneImageUrl || '',   // 🆕 傳給 generateSceneGrid 走 image-to-image
        };
        // 🗺️ v6.17 場景九宮格保險絲(預設關):on → 生九宮格(多角度空間庫);失敗或關 → 退回單張場景圖
        // 🗺️ 預設開(見上方 230 行說明)。任何一步失敗都會退回客戶原本那張實景照,
        //   絕不會讓場景消失或被想像的空間蓋掉 —— 這是敢預設開的前提。
        //  🏕 v6.80(2026-09-19)RA 實測妞妞露營片:「照片後面露營的人還是被刪除了,大問題」
        //   病:客戶上傳實景照 → 下面會拿它生九宮格,而九宮格指令寫
        //     「IDENTICAL empty place… no people, no person in any panel」(kol-environment)
        //     → 影片看到的是【已經被清空的九宮格】,不是原照;
        //     v6.79 那句「照片裡有什麼就是什麼,包括裡面的人」只在九宮格【失敗】時才送,
        //     九宮格預設開 → 那句從來沒被送出去過,人還是被刪。
        //   ★ 修法:有客戶實景照 → 直接用原照,不轉九宮格。照片是事實,人也是事實。
        //   ★ 代價:多段影片的背景少了多角度參考(只剩一張原照)。
        //     要回到舊行為:Console 設 window.KOL_REALPHOTO_GRID = true。
        const _photoDirect = !!_userScene && !(typeof window !== 'undefined' && window.KOL_REALPHOTO_GRID === true);
        const _wantGrid = !_photoDirect && (typeof window === 'undefined' || window.KOL_SCENEGRID !== false);
        if (_photoDirect) log('使用你上傳的實景照當背景…');
        if (_wantGrid && typeof window.KolEnvironment.generateSceneGrid === 'function') {
          log('正在準備拍攝場景…');
          const _grid = await window.KolEnvironment.generateSceneGrid(sceneCtx);
          if (_grid) sceneImageUrl = _grid;   // 失敗就保留客戶原本那張實景照
        }
        if (!sceneImageUrl && typeof window.KolEnvironment.generateSceneRefImage === 'function') {
          log(_wantGrid ? '九宮格未生成,退回單張場景圖…' : '生成場景參考圖中…(鎖跨段背景,整支只生一次)');
          sceneImageUrl = await window.KolEnvironment.generateSceneRefImage(sceneCtx);
        }
      }
    } catch (e) {
      // 🛡️ 退回客戶原照(而不是 null)。只有客戶本來就沒給照片時才會是 null。
      console.warn('[KolStitch] 場景處理失敗,退回客戶原本的實景照:', e && e.message);
      sceneImageUrl = _userScene;
    }
    if (!sceneImageUrl && _userScene) sceneImageUrl = _userScene;   // 雙保險
    //  🏕 v6.80:最後送出去的就是客戶原照 → 提示詞走「保留照片裡的人」那句
    _sceneMode = (_userScene && sceneImageUrl === _userScene) ? 'photo' : (sceneImageUrl ? 'generated' : '');
    //  🌙 v6.81(2026-09-19)RA 實測妞妞露營夜景:「晚上噪點太少」。
    //   病:夜景曝光句(暗部保留、臉不比周圍亮、手機噪點)在攝影師那裡【只看場景卡名字】——
    //     場景卡叫「露營營地」沒有「夜」字 → 判成白天 → 整套沒套;實景照明明是夜晚串燈,它沒看。
    //     關鍵字也只有「燈串」,分鏡寫的是「串燈」。
    //   ★ 修法:① 有客戶實景照 → 直接量照片亮度(照片是事實)② 量不到就看分鏡文字
    //   ★ 判的是【光夠不夠】(RA 定調),不是室內室外。
    _nightMode = false;
    try {
      let _dk = null;
      if (_userScene) _dk = await _photoIsDark(_userScene);
      if (_dk === null) {
        const _txt = (plan || []).map(function (p) { return (typeof p === 'string') ? p : ((p && (p.prompt || p.shotDesc)) || ''); }).join(' ');
        _dk = _DIM_TEXT.test(_txt);
      }
      _nightMode = !!_dk;
      if (_nightMode) log('夜景:照暗場景的光來拍…');
      //  🌙 v6.82:暗場景 + 客戶實景照 → 送出去那張先壓暗、降飽和(圖跟文字講同一件事)
      if (_nightMode && _sceneMode === 'photo' && sceneImageUrl) {
        const _graded = _nightGradeUrl(sceneImageUrl);
        if (_graded !== sceneImageUrl) {
          sceneImageUrl = _graded;
          try { console.log('[KolStitch] 🌙 夜景:實景照已調色送出(' + window.KOL_NIGHT_GRADE + ')'); } catch (_) {}
        }
      }
      _dbg('[KolStitch] 🌙 夜景判斷 → ' + (_nightMode ? '暗場景(補夜景曝光)' : '亮場景'));
    } catch (e) { _nightMode = false; }

    log(`參考圖鎖定完成 ✓ · ${total} 段生成中…(同一張臉 · 同一件衣服 · 同一個場景 · 跨段不飄)`);

    // 🔗 v6.8 接棒:取某 chunk 最後一個 beat 的「動作摘要」(來自分鏡文字),餵給下一段開頭。
    function lastActionText(chunk) {
      if (!chunk || !Array.isArray(chunk.beats) || !chunk.beats.length) return null;
      const b = chunk.beats[chunk.beats.length - 1];
      let t = (typeof b === 'string') ? b : (b.action || b.situation || b.shotDesc || b.prompt || '');
      t = String(t).replace(/\s+/g, ' ').trim();
      if (t.length > 120) t = t.slice(0, 120);   // 只取動作摘要,別把整段塞進去
      return t || null;
    }

    // 🔒 v6.12.1 鎖臉:整支共用「同一張身份臉錨」當 [Image1](修「兩段臉不一樣」)。
    //   病根:v6.2 讓每個 chunk 各挑各的「角度圖」當 [Image1] → Seedance 各段獨立生成 → 每段臉不同。
    //   修法:整支鎖「第一個有角度圖的 beat」那張——它是 STEP2/STEP3 挑好、PiAPI 已證明能送的 URL。
    //         哲學同 v6.11「相信臉圖」——只是確保每段相信的是「同一張」臉;鏡頭角度照樣由 prompt 的 Shot 描述決定。
    //   ⚠️ v6.12 舊版誤鎖 opts.kolImageUrl(主肖像·多為 Drive/縮圖)→ PiAPI auto_upload 抓不到 → 提交 500。
    //      本版改鎖「第一段角度圖」根治;想自訂可傳 opts.identityImageUrl。
    //   保險絲:Console 打 window.KOL_LOCK_FACE = false → 退回 v6.2 逐段角度圖(除錯用)。
    const _lockFace = (typeof window === 'undefined' || window.KOL_LOCK_FACE !== false);
    let _identityFace = opts.identityImageUrl || '';
    if (!_identityFace) {
      for (let _ci = 0; _ci < chunks.length && !_identityFace; _ci++) {
        const _cb = chunks[_ci].beats && chunks[_ci].beats[0];
        _identityFace = (_cb && _cb.kolImageUrl) || chunks[_ci].kolImageUrl || '';
      }
    }
    if (!_identityFace) _identityFace = kolImg;   // 最後退路(無角度圖時,行為同 v6.2 全域圖)
    if (_lockFace) {
      log('正在確認人物一致性…');
      _dbg('[KolStitch] 🔬 診斷 · 鎖臉錨 =', _identityFace,
        '· 是否退回主肖像 kolImg(=可能抓不到的 Drive 圖):', (_identityFace === kolImg));
    }
    // 👗 v6.86 穿好衣服的 KOL:有服裝圖就先把衣服穿到臉板上,整支只送這一張;失敗退回舊做法(臉板 + 服裝圖)
    try {
      if (_lockFace && outfitImageUrl && !(typeof window !== 'undefined' && window.KOL_DRESSED === false)) {
        const _dressed = await _dressedBoard(_identityFace, outfitImageUrl, opts.brandId, log);
        if (_dressed) {
          _identityFace = _dressed;
          outfitImageUrl = null;   // 衣服已經穿在人身上 → 不再另送假人服裝圖、prompt 也不再寫 [OUTFIT_IMG]
          console.log('[KolStitch] 👗 已改送「穿好衣服的 KOL」單張 → ' + _dressed);
        }
      }
    } catch (e) {
      console.warn('[KolStitch] 👗 穿衣合成失敗,退回舊做法(臉板+服裝圖):', (e && e.message) || e);
    }

    //  🍽 v6.77(2026-09-18)【訂位制:全有全無】RA:「像訂位一樣」
    //   六段是一支片,少一段整支報廢 —— 所以不能六段各自排隊、先跑一半。
    //   ★ 整支開跑前一次要 N 個位子:湊得齊一次發、湊不齊整支等。
    //   ★ 拿到的號碼牌分給每一段,段落跑完各自還;沒拿到(Worker 連不上等)就退回舊行為。
    let _bookedSlots = [];
    try {
      const _need = chunks.length;
      for (let t = 0; t < 90 && !_bookedSlots.length; t++) {          // 最多等 30 分鐘
        const r = await api('gate_acquire', { pool: 'video', need: _need, ttlSec: 1800,
                                              tag: (opts.kolName || '') + ' ' + _need + ' 段' });
        if (r && r.ok && Array.isArray(r.slots) && r.slots.length) {
          _bookedSlots = r.slots;
          _dbg('[KolStitch] 🍽 訂位成功 ' + _need + ' 段 → ' + r.used + '/' + r.limit);
          break;
        }
        if (!r || r.code !== 'GATE_FULL') { _dbg('[KolStitch] 🍽 訂位無回應,退回逐段模式'); break; }
        if (t === 0) {
          try { if (_uiLog) _uiLog('⏳ ' + ((r && r.message) || '目前算力機滿載,排隊中…會自動接上(不會扣點)')); } catch (_e) {}
        }
        //  每 2 分鐘回報一次還在排隊,客戶才知道系統沒當機
        if (t > 0 && t % 6 === 0) { try { if (_uiLog) _uiLog('⏳ 仍在排隊…已等 ' + Math.round(t * 20 / 60) + ' 分鐘,輪到就會自動開始'); } catch (_e) {} }
        await _sleep((r.waitSec || 20) * 1000);
      }
    } catch (e) {
      //  💳 2026-10-16:方案不允許這個長度 → 整支停下來、告訴客人原因(不扣點,還沒送出任何一段)
      //    ⚠️ 不能退回逐段模式:那等於繞過方案限制,照樣把超長的片拍出來。
      if (e && e.code === 'PLAN_LIMIT') {
        try { if (_uiLog) _uiLog('🔒 ' + e.message); } catch (_e) {}
        throw e;
      }
      _dbg('[KolStitch] 🍽 訂位失敗,退回逐段模式:' + e.message);
    }

    const tasks = chunks.map(function (chunk, i) {
      const beats = chunk.beats || [];
      const continuityFrom = null;   // 🔗 v7.1 接棒關閉:文字接棒「she has just …上一段動作」會被模型當成「要演的動作」→ 連續重演(連開好幾次箱)。連貫改靠「分鏡本身是連續故事 + 視覺鎖定(同人/同景/同服裝/同seed)」。lastActionText 保留待日後改成「狀態接棒」再開。
      const chunkSec = Math.min(15, Math.max(3, beats.reduce(function (a, b) { return a + (b.durationSec || 5); }, 0) || 15));
      // 🔒 v6.12.7 鎖臉:整支鎖「同一張臉」,但每段加不同的 query 尾巴讓「網址不同」。
      //   病根(RA 實測定位):PiAPI 側門對「兩段幾乎同時、指向完全相同的圖片網址」會當成重複資產
      //     → auto_upload 撞在一起 → 提交 500。舊做法每段圖網址不同所以沒事;一鎖成同一網址就踩雷。
      //   修法:鎖同一張臉(臉一致)+ 每段 ?lockseg=i(R2 忽略未知 query、仍回同一張圖 → 網址不撞、臉不變)。
      //   _lockFace=false(Console 設 window.KOL_LOCK_FACE=false)→ 退回 v6.2 逐段角度圖。
      const _lockedFace = _identityFace + (_identityFace.indexOf('?') >= 0 ? '&' : '?') + 'lockseg=' + i;
      const chunkKol = _lockFace
        ? _lockedFace
        : ((beats[0] && beats[0].kolImageUrl) || chunk.kolImageUrl || kolImg);
      return generateSegment({
        engine: opts.engine,                       // 🆕 v6.5 攝影師選擇(未傳 → Seedance 原路)
        shared: opts.shared,                       // 🆕 B 版共用區塊(front/tail);沒傳就走 A 版
        continuityFrom: continuityFrom,            // 🔗 v6.8 接棒:上一段結尾動作 → 這段接著演(不從頭)
        kolImageUrl: chunkKol,                     // 🔒 v6.12:整支同一張身份臉錨當 [Image1](鎖臉;原 v6.2 為逐段角度圖)
        productImageUrls: opts.productImageUrls,
        beats: beats,                              // v6.2:整個 chunk 的 beat 物件(含動作+秒數)→ 多 Shot
        aspectRatio: opts.aspectRatio,
        resolution: opts.resolution,
        generateAudio: opts.generateAudio,
        tier: opts.tier,
        seed: stitchSeed,
        brandId: opts.brandId,
        kolName: opts.kolName,
        nationality: opts.nationality || (beats[0] && beats[0].nationality),
        outfitImageUrl: outfitImageUrl,            // → [OUTFIT_IMG](整支共用,鎖同一件衣服)
        sceneImageUrl: sceneImageUrl,              // → [SCENE_IMG](整支共用,鎖同一間房 → 跨段家具一致)
        bookedSlot: _bookedSlots[i] || '',         // 🍽 v6.77 訂位號碼牌:有就不用再各自排隊
      }, function () {}).then(function (segUrl) {
        doneCount++;
        log(`${doneCount}/${total} 段完成…`);
        if (opts.onSegmentDone) opts.onSegmentDone(i, segUrl);
        return { url: segUrl, durationSec: chunkSec };
      });
    });

    // ═══════════════════════════════════════════════════════════════════
    //  🧯 2026-09-12 v6.33:Promise.all → allSettled(一段掛掉不要全毀)
    //  ★ 病:舊版只要任一段 throw,整個流程立刻中斷,
    //    composeSegments 那行【永遠不會被執行】—— 所以 fal 後台查無紀錄,
    //    但前端顯示的是「接片失敗」,訊息完全誤導方向(RA 因此懷疑接片壞掉)。
    //  ★ 代價更痛:兩段都已經生成成功、都已經付錢,客戶卻什麼都拿不到。
    //  ★ 修法:改 allSettled,成功的段先留著;
    //    只有【全部都掛】才整個失敗,否則有幾段就接幾段。
    //  ★ 錯誤訊息也一併改成講實話:是哪一段沒回來,不要再叫「接片失敗」。
    // ═══════════════════════════════════════════════════════════════════
    const _settled = await Promise.allSettled(tasks);
    const segments = [];
    const _lostIdx = [];
    _settled.forEach(function (r, i) {
      if (r.status === 'fulfilled' && r.value && r.value.url) segments.push(r.value);
      else _lostIdx.push(i + 1);
    });
    if (!segments.length) {
      const _why = (_settled[0] && _settled[0].reason && _settled[0].reason.message) || '未知原因';
      throw new Error('全部段落都沒生成成功:' + _why);
    }
    //  🕳 v6.39 不完整就不接片(RA 2026-09-13 定案,取代 v6.38 的「接到缺口為止」)
    //  ★ RA 原話:「FAL 一定要有完整三段才接片,不然接出來的也不對,牛頭不對馬尾。」
    //  ★ 缺任何一段 → 【不呼叫 fal 接片】,直接把已生成的分段交出去讓 RA 自己判斷。
    //    理由:少一段的成品一定是錯的,交出去就是交一支不能用的片給客戶;
    //    但已經付錢生成的段落也不能人間蒸發 —— 所以交檔案,不交成品。
    //  ★ 跟 v6.38 的差別:v6.38 會接出「前面連續的那幾段」,v6.39 完全不接。
    const _allUrls = segments.map(function (x) { return x.url; });
    if (_lostIdx.length) {
      log('⚠️ 第 ' + _lostIdx.join('、') + ' 段沒生成成功,這支不接片。'
        + '缺一段接出來的影片故事會斷掉,寧可不出。'
        + '已完成的 ' + segments.length + ' 段分段檔在下面,沒生成的那幾段點數已自動退還。');
      _dbg('[KolStitch] 🕳 缺段不接片 · 缺:', _lostIdx, '· 可用分段:', segments.length);
      return { finalUrl: null, incomplete: true, lostSegments: _lostIdx, segmentUrls: _allUrls };
    }   // 順序照 plan 保留

    if (segments.length === 1) {
      log('正在儲存影片…');
      const only = await toR2(segments[0].url, opts.brandId, (opts.kolName || 'stitch') + '-1seg');
      log('完成!');
      return { finalUrl: only, segmentUrls: _allUrls.length ? _allUrls : [segments[0].url] };
    }

    // 🩹 2026-08-23:合成階段回報真實階段名。
    //   病灶(現場實測):兩段都生完後,進度條停在 99% 十幾分鐘 ——
    //   因為合成跑在瀏覽器端(下載兩段 720p → 解碼 → 串接 → 上傳 R2),
    //   期間沒有任何回饋,動畫空轉到 99% 就停住。
    //   ★ 畫面上寫著「關掉視窗會找不到成品」,但卡住十幾分鐘,
    //     任何人都會以為壞了而關掉 —— 那兩段的點數就白花了。
    //   ★ 這裡把 composeSegments 的階段名轉成客戶看得懂的話,
    //     並讓 UI 端據此推進最後 20%。
    const _MERGE_STEP = {
      download: '正在下載畫面…', decode: '正在處理畫面…',
      concat: '正在合成影片…', encode: '正在輸出影片…', upload: '正在上傳…',
    };
    log('畫面製作完成,正在合成…');
    // ═══════════════════════════════════════════════════════════════════
    //  🎁 2026-09-12 v6.34:接片失敗也要把已生成的分段交出去
    //  ★ 病(RA 2026-09-12 實例):兩段都生成成功、各付 2.64 美元、
    //    檔案都好好躺在雲端,接片一失敗 → 客戶什麼都拿不到,
    //    畫面只寫「接片失敗」。客戶會以為錢全白花,實際上東西都在。
    //  ★ 修法:接片 throw 的時候不要讓它直接往上冒,
    //    改成回傳第一段當成品,並把所有分段網址一起帶回去,
    //    呼叫端已經在用 segmentUrls,所以介面拿得到全部分段。
    //  ★ 只有一段的情況本來就已經處理過(上面 segments.length === 1),
    //    這裡處理的是「多段生成成功但接不起來」。
    // ═══════════════════════════════════════════════════════════════════
    let finalUrl;
    try {
      finalUrl = await composeSegments(segments, opts.brandId, function (n, st) {
        const _k = String(st || '').toLowerCase();
        let _msg = '';
        for (const k in _MERGE_STEP) { if (_k.indexOf(k) !== -1) { _msg = _MERGE_STEP[k]; break; } }
        log(_msg || '正在合成影片…');
      });
    } catch (e) {
      // 🎁 v6.34:接片掛了,但分段都在 —— 交出去,不要讓客戶以為錢白花
      const _urls = segments.map(function (x) { return x.url; });
      log('⚠️ 接片沒成功(' + ((e && e.message) || '未知') + '),但 ' + _urls.length + ' 段影片都已生成完成,先給你分段檔');
      _dbg('[KolStitch] 🎁 接片失敗但保留分段 →', _urls);
      window._kolStitchRunning = false;
      return { finalUrl: _urls[0], segmentUrls: _urls, composeFailed: true, composeError: (e && e.message) || '' };
    }
    log('正在儲存影片…');
    finalUrl = await toR2(finalUrl, opts.brandId, (opts.kolName || 'stitch') + '-' + segments.length + 'seg');
    log('完成!');
    window._kolStitchRunning = false;      // 🚩 成品要進倉庫,旗子先放下
    return { finalUrl, segmentUrls: segments.map(function (s) { return s.url; }) };
  }

  _dbg('[KolStitch] 🎬 v6.85 match cut 預設開 繚 🌙 v6.84 夜景句縮回188字(總長超3800牆) 繚 🌙 v6.83 夜景句同步 cine v5.33(手機鏡頭背景清楚+越暗越沙) 繚 🌙 v6.82 量亮度改量原圖(縮圖網址無跨網域許可→以前每次量失敗)+夜景實景照調色開關 window.KOL_NIGHT_GRADE(預設關·量尺五項在帶內)(縮圖網址無跨網域許可→以前每次量失敗) 繚 🌙 v6.81 夜景判斷改看實景照亮度＋分鏡文字(攝影師只看場景卡名字,露營營地判成白天→沒噪點)·噪點句加強 繚 🏕 v6.80 客戶實景照原照直送(不轉九宮格·不加No crowd·照片裡的人留著;舊行為 window.KOL_REALPHOTO_GRID=true) 繚 🧍 v6.79 實景照裡的人會留著(舊句寫死「只給空的空間」→ 照片有人也被清掉、生出打烊感;照片沒人依舊不會憑空生) 繚 v6.78 排隊文案不露容量(白牌·改說「算力機滿載+預計X分鐘」) 繚 v6.77 訂位制(整支一次要 N 個位子·湊不齊整支等·不先跑一半) 繚 v6.76 共用閘門(位子跟 Worker 要·所有人同一個上限·15分鐘自動釋放·連不上自動退回本機) 繚 v6.34 🗺九宮格角度跟著景別走(不再讓模型隨機挑格)+⏱接片計時獨立10分鐘(不被生成吃掉)+🎁接片失敗仍交出分段(治「兩段都付錢卻拿不到東西」) · v6.33 🛟webhook掉包救援(主動問上游拿到成品就直接用·seedance段補endpoint)+🧯缺段續行(allSettled·一段掛掉不再整包毀掉·兩段錢都付了卻拿不到東西) · v6.32 📏字牆3000→3800(PiAPI官方上限4000·留200邊界·治「已驗證的規則被白白丟掉」) · v6.31 🏠空間落地併入表演層(每段強制調用場景·身體要跟現場的東西有接觸·特寫也要帶一角空間·不准正面置中·治「第2段起變殭屍視訊鏡頭」)· v6.30 舊(每段強制調用場景·身體要跟現場的東西有接觸·特寫也要帶一角空間·不准正面置中·治「第2段起變殭屍視訊鏡頭」) · v6.29 🚶[SCENE_IMG]標註補「只鎖空房間不鎖裡面的生活」(配合 crew v5.36 背景生活赦免) · v6.28 🎭反向表演(表演原則取代微表情清單·大動作藏小反應+反應有先後順序:手停→視線→頭→表情·治「會動的照片」) · v6.27 🫀生命感層拆行(眨眼/視線/眉毛/重心從對嘴行搬出成獨立Performance區塊·治「上半臉凍結」)+🚫拔光否定句(statue-still/puppet-like→正面可數描述·治點名即召喚) · v6.26 🧱1700假牆→3000(查證PiAPI官方無字數上限·油光/膚色鎖不再被砍)+📦商品圖進參考清單(Image2有身分) · v6.25 🔊對嘴行搬家+預算納入(治旁白) · v6.24 📊字數分項盤點探針+🔒KOL_DEBUG保險絲(客戶端Console全靜音·不再露供應商/引擎/圖片網址) · v6.23 🩳tail丟棄清單可視化(看得出被砍的是哪幾條) · v6.22 🚻代名詞依KOL性別(she/her寫死10處→男性KOL不再收到矛盾指令·預設仍女性) · v6.21 🗂臉參考表優先走素材庫(assets→R2乾淨原圖·零搬運·Drive保底待拆) · v6.20 🧴防油光照抄v5.22完整原文(補回no beauty filter/no smoothing/一個普通真人非精緻廣告=真正壓油那半·不綁開關) · v6.19 護欄永遠在 · v6.18 🎯選配器Phase1b臉角度(保險絲window.KOL_FACEANGLES預設關·讀beats.angle→resolveKolSheet挑角度→kolFaceDriveIds排最後·[FACE_角度]佔位·商品/場景不動·殺抽卡) · v6.17 🗺️場景九宮格接線(保險絲window.KOL_SCENEGRID預設關·開→generateSceneGrid多角度空間庫+標註防畫格線·失敗退單張·測建議走fal路) · v6.16 🎬結尾停+硬切match cut · v6.15 🎨色板師A案2.0 · v6.14 🩳1700牆瘦身(LOCKED/prodRule/語音行/台詞封鎖行精簡·含色板落~1663字·鐵律意思全保留) · v6.13 🎨色板師接線(整體色調傾向品牌色卡·soft/natural·不加對比·brandId直綁brand_packs·保險絲window.KOL_COLORBOARD=false·_testMultiShoe(colorLine)可免費驗) · v6.12.7 🔒鎖臉修正(鎖同一張臉+每段?lockseg=i讓網址不撞·根治PiAPI側門「兩段同網址→重複資產→提交500」·臉一致又能生)· 🔀引擎開關window.KOL_PROVIDER · 場景隔離window.KOL_DROP_SCENE · window.KOL_LOCK_FACE=false退回逐段角度圖(整支共用同一張身份臉錨當[Image1]=第一段角度圖;window.KOL_LOCK_FACE=false退回v6.2逐段角度圖)· v6.11(引擎切換層·🆕provider預設PiAPI畫質主力·可傳provider=fal切回)· 🆕真實狀態顯示(排隊中/生成中·不再只印pending) · 🎫每段印reqId(斷線可撈回免重生) · 🏷進度文案引擎中性化(不露[Image1]/reference-to-video) · kolImageUrl檢查改Seedance專屬(Kling走driveId) · 🎥攝影師分流:opts.engine → window.KolEngines[id](未傳=Seedance原路·零改動)· 📐多角度臉參考表 resolveKolSheet(_sheet_ → driveId 乾淨原圖·不走w400縮圖)· v7.7 · 🩳精簡prompt v6.11(拔光影/膚質浮動形容詞·對齊5秒自然光·相信臉圖·色板師之前的過渡)·📏送出長度探針·修400 prompt exceeds · 多鏡頭 reference-to-video(已驗證五鎖) · 照分鏡秒數切chunk + beat當Shot · 場景圖跨段鎖 + 光向鎖(通用) + 📦商品尺度跨段鎖(同物件同大小·不放大縮小) · 口型綁台詞(沒台詞不講話·只環境音) · 共用seed · 🛡️分鏡防呆 · 🎬精簡敘事B版(shared front/tail·真實度擺最前) · 🫀生命感層(手勢/重心/視線/眨眼/步態骨骼) · 🔗接棒暫關(文字接棒會讓模型重演上一段動作→連貫改靠分鏡順序+視覺鎖定) · 🚦提交序列化(submit一段一段送·根治Worker同物件並發10058·輪詢仍全平行)');

  // ---- 對外 ---------------------------------------------------------------
  return {
    init,
    extractLastFrame,
    generateSegment,
    composeSegments,
    // 🚩 對外一律走這層:不管成功失敗都保證把接片旗子放下。
    //   直接暴露 runStitchFlow 的話,中途丟例外旗子會卡著 ——
    //   之後單支影片也不會進倉庫,而且完全沒有錯誤訊息,最難查。
    runStitchFlow: async function (plan, opts) {
      try { return await runStitchFlow(plan, opts); }
      finally { window._kolStitchRunning = false; }
    },
    pickUrl,
    pollEpisode,
    resolveKolSheet,     // 🆕 v6.5:Console 可單獨驗多角度表(不送 fal、不燒點數)
    _api: api,
  };
})();

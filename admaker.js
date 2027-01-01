// ══════════════════════════════════════════════════════════════
//  BRAND OS · AD Maker  (v10.5)
//  變更紀錄:
//    [v10.5] ★ 整合 CMAP 動態擴充
//             - fetchAndMergeBrandPacksFromGAS 載入後自動呼叫
//               registerBrandPackColors(packs) 注入 CMAP
//             - 之後 GAS brands.navColor='brand_xxx' 就能生效
//    [v10.3] ★ 加 gas_brand_packs_fetch + 5 分鐘快取
//             - BRAND_STYLE_PACKS 改成 let 可動態覆蓋
//             - GAS 失敗自動 fallback 內建預設
//    [v10.2] ★ 5 版式骨架系統 (LAYOUT_TEMPLATES)
//             - 雜誌封面型 / 規格分解型 / 情境寫真型 / 戲劇飛濺型 / 極簡海報型
//    [v10.2] ★ 品牌風格包 (BRAND_STYLE_PACKS)
//             - 巧福 CF 墨綠美學 / 咖啡店日系 / LACEZ 法式精品 / RADESIGN 街頭
//             - 沒匹配到品牌時走 default_clean
//    [v10.2] ★ 重組 buildPosterPrompt:版式 × 品牌包 × 風土 × 情境 四維合成
//    [v10.2] ★ 修 bug:setPrMode 切到 gpt_poster 清乾淨靈感鍵選中狀態
//    [v10.2] ★ UI:風格靈感區改為「版式骨架 + 風土調味」二段式選擇
//    [v10.1] 8 靈感鍵 + GPT Image 2 edit 模式(保留作備援)
//    [2026-10-21] 「變 5 秒影片」改成帶客人去 KOL 工作室無臉模式(Kling 版留在 _posterToVideoKling)
//    [v10.1] 海報→5秒影片 (Kling v2.1)
//    [v9.1] 字體系統 + 場景擴增
// ══════════════════════════════════════════════════════════════

const PRESERVE_SUBJECT =
  'CRITICAL: Do NOT modify any product, person body proportions, clothing details, or accessories. Keep all subjects pixel-perfect identical to the original. Only modify the background, environment, and ambient lighting.';

const FACE_LOCK =
  ' ULTRA CRITICAL FACE LOCK: The person face must be 100% identical to the original - preserve exact eye shape and position, nose shape, mouth shape, jawline, cheekbones, face proportions, skin tone, freckles, moles, eyebrows, and all micro facial features. Treat the face as a protected frozen region that MUST NOT be regenerated or altered in any way. The person must look like the exact same individual.';

const NO_ASIAN_TEXT =
  ' STRICTLY NO Chinese, Japanese, Korean, or any East Asian characters anywhere in the image. Use ONLY English letters, numbers, or pure abstract neon shapes and glowing light patterns. Any visible signage must be in clear English only or be non-textual light glows.';

const COMMERCIAL_CONTEXT =
  'Professional commercial product advertisement, mainstream retail catalog photography, ' +
  'acceptable for major retailers and department stores. ';

const CAM_DEFAULT = 'Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.';
const CAM_PORTRAIT = 'Shot on Nikon Z9 with NIKKOR Z 85mm f/1.2 S at f/2.8, lit by a Profoto B10X softbox / beauty dish for flattering skin and creamy bokeh.';
const CAM_MACRO = 'Shot on Nikon Z9 with NIKKOR Z MC 105mm f/2.8 VR S macro, twin/ring macro flash for even crisp detail.';
const CAM_PROBE = 'Shot on Nikon Z9 with LAOWA 24mm T/14 2x Macro Periprobe — an ultra-wide 2x macro periscope lens that can dive right into liquids, sauces, drinks and product interiors for dramatic immersive bug-eye macro angles, lit with continuous LED — the secret weapon for food & beverage hero details.';
const CAM_FREEZE = 'Shot on Nikon Z9 using its fast electronic shutter (1/8000s up to 1/32000s, zero rolling shutter) together with a Godox AD600 high-speed-sync strobe to freeze splashes, droplets and flying particles razor-sharp, NIKKOR Z 50mm f/1.2 S or MC 105mm macro.';

// ★ v11.1 設計師工法層 (DESIGNER_POLISH) — 具體反 AI 指紋版(相機/佈光 + 品類 + 單一促銷 + 真材質),風格分流、不碰選定風格
// 🩹 2026-09-27 人味只加在「設計師」這一句(參考《設計的法則200》閉合原則/三分定律)
//   RA:攝影師、燈光、場景、品牌包、排版、設計風格、情境一律不動 —— 那些是本質;
//   AI 感的來源是「版面排得太完美」,所以只讓設計師的手變得像人:
//   不對稱、偏離中心、標題或一個圖形元素局部藏到商品後方或出框,讓眼睛自己補完。
//   護欄:字一定讀得到、商品絕不被蓋住。
//   2026-09-27 晚 融會貫通版(同一句重寫,不加句):一句話同時做到
//     067 圖形─背景(商品是圖,其餘是底)· 152 接近(相關資訊聚成一兩組)
//     006 對齊(對齊同一條邊,不是全部置中)· 086 古騰堡圖表(標題→商品的閱讀路徑)
//     160 三分 / 183 對稱反用(偏離中心)· 027 閉合(藏到商品後/出框)
//     170 訊噪比 / 092 恐懼留白 / 148 漸進減法(版型沒要的不加,留白保持安靜)
//     107 容易識別(字讀得到)
//   ⚠️ 刻意不寫 wabi-sabi(195 侘寂):AI 會直接變日式禪風,毀掉品牌本質。
//   2026-09-27 RA:AI 很愛在字前面加小圖示(人類設計師不太這樣做)。
//     原句「icons form one set of identical weight」預設了圖示存在 → AI 讀到就畫。
//     改成:特色字用純文字排,靠字級/粗細/間距區分,旁邊不配圖案。
const DESIGNER_POLISH =
'Real human-made commercial work. ' +
'PHOTOGRAPHIC styles: Nikon Z9 with a fast NIKKOR Z S-line prime suited to the subject (35–50mm scenes, 85mm portraits, 105mm macro for food and detail), f/1.4–f/2.8, ISO 100–200, softbox key plus natural fill; surfaces carry fine grain, slight asymmetry and honest material imperfection in a matte finish. ' +
'ILLUSTRATION, ink or graphic styles: the authentic medium — real ink bleed, paint body, print registration, collage tooth — with the visible hand of a designer. ' +
'Decoration comes from the product own category. Exactly ONE promotional message, in one place. All text real, meaningful and correctly spelled; feature words are set as plain type, carried by size, weight and spacing alone, with no pictogram beside them. ONE focal hierarchy, laid out by a human designer rather than a template: the product is the figure and everything else the ground; related text and small info sit together in one or two tight groups aligned to a shared edge, read along a natural path from the headline to the product; the balance is slightly asymmetric and off-centre, and where the layout allows, the headline or one graphic element tucks partly behind the product or runs off the canvas edge so the eye completes it. Nothing beyond what this layout asks for, the empty space left calm. Every word fully readable, the product never covered.';

// 🆕 v11.6 情境質感準則:台灣精緻電商 + 韓日質感,避開大陸俗豔。只在有選情境時注入。
const CONTEXT_QUALITY =
'=== AESTHETIC QUALITY STANDARD (applies to the promotional / seasonal context above) ===\n' +
'Render the context with a refined, restrained, editorial sensibility — premium Taiwan e-commerce elevated with Korean and Japanese quality: clean, calm, tasteful, high-end, generous breathing space. ' +
'Keep the palette to the brand colours plus ONE modest festive accent. Festival cues arrive through material, light and a single well-chosen object rather than through massed ornament. ' +
'Sale and festival contexts stay elegant, breathable and well-composed.\n\n';

// ═══════════════════════════════════════════════════════════════════════
//  v11.4 ★ FOOD_CRAFT 餐飲呈現準則 —— 只在食物場景(SELECTED_FLAVOR 以 food_ 開頭)注入
//    來源:華邑/洲際/MO 等專業餐飲海報拆解,解「產品貼在背景上」的合成感。
//    核心 = 淺景深把背景柔化 → 光差藏起來 → 場景自然融合。
//    不碰其他品類;非食物場景不觸發。
// ═══════════════════════════════════════════════════════════════════════
const FOOD_CRAFT =
'=== FOOD PLATING (in addition to the physical integration above) ===\n' +
'- FOREGROUND OCCLUSION: a few out-of-focus edibles — herbs, a sauce dish, chopsticks, scattered spice — overlap the lower or side edge, seating the hero dish between soft foreground and soft background.\n' +
'- ABUNDANT IN-CATEGORY PROPS softly out of focus, warm and generous like HUALUXE / InterContinental / Michelin hotel-dining editorials.\n' +
'- RESTAURANT ATMOSPHERE: warm directional key with soft falloff, deep shadows that still hold detail, faint appetizing steam rising off the food itself.\n\n';

// ═══════════════════════════════════════════════════════════════════════
//  2026-09-16 ★ 視覺錨偵測(mood 欄位護欄)
//    病灶:mood 是品牌包裡最抽象的欄位,卻常被寫進最具體的視覺指定:
//      · 年代:Showa-era(巧福)、古早味(旺味)
//      · 參考品牌:lululemon × Aesop(KA)、AAPE / HUMAN MADE(RADESIGN)、
//                 La Perla / Eres(LACEZ)、IKEA × Fjällräven(MOZ)
//    品牌名與年代是全場最強的視覺錨,比場景和光都強 —— 寫「lululemon × Aesop」
//    等於叫模型去複製那三個品牌的官網,換房間換光都跳不出來。
//    巧福最冤:昭和年代寫在「品牌」層,所以現代捕蚊器也被丟進昭和。
//    修法(不是刪掉,是搬家):把錨從情緒句抽出來,改成「有條件的品牌淵源參照」,
//    明講年代與流派由商品本身的規格和②設計風格決定。
//    ⚠️ 品牌包沒有編輯介面 —— 這道護欄在程式端,以後誰寫、寫什麼都自動保護。
// ═══════════════════════════════════════════════════════════════════════
const _MOOD_ERA_RE    = /(Showa[- ]?era|Sh\u014dwa|昭和|古早味|old-time|\b(?:19|20)\d0s\b|mid-century|Edo period|Meiji|Taish[o\u014d]|Victorian|Art Deco)/gi;
const _MOOD_PARENS_RE = /\s*\(([^)]*[\u00d7x\/][^)]*)\)/g;
const _MOOD_BRAND_RE  = /\b[A-Z][A-Za-z&'\u2019]*(?:\s+[A-Z][A-Za-z&'\u2019]*){0,3}(?:\s*[\/\u00d7]\s*[A-Z][A-Za-z&'\u2019]*(?:\s+[A-Z][A-Za-z&'\u2019]*){0,3})+/g;

function _splitMoodAnchors(mood) {
  const anchors = [];
  let t = String(mood || '');
  t = t.replace(_MOOD_PARENS_RE, function (m, g) {
    anchors.push(g.replace(/\s*(feel|style|vibe)\s*$/i, '').trim());
    return '';
  });
  t = t.replace(_MOOD_BRAND_RE, function (m, off, str) {
    const segs = m.split(/\s*[\/\u00d7]\s*/);
    if (segs.length < 2) return m;
    // 尾段後面接小寫字(例:French boudoir editorial)→ 那段不是品牌名,還給文字
    let keepTail = '';
    if (/^\s+[a-z]/.test(str.slice(off + m.length)) && segs.length > 2) keepTail = segs.pop();
    anchors.push(segs.join(' / '));
    return keepTail;
  });
  t = t.replace(_MOOD_ERA_RE, function (m) { anchors.push(m.trim()); return ''; });
  t = t.replace(/\(\s*[^)]{0,6}\s*\)/g, '')
       .replace(/\s*,\s*(?=,)/g, '').replace(/,\s*;/g, ';')
       .replace(/\s{2,}/g, ' ').replace(/\s+([,;.])/g, '$1')
       .replace(/\b(\w[\w-]*)\b([ ,]+)\1\b/gi, '$1')
       .replace(/^[\s,;:\u2013\u2014-]+|[\s,;:\u2013\u2014-]+$/g, '').trim();
  return { emotion: t, anchors: anchors.filter(function (a, i, arr) { return a && a.length > 1 && arr.indexOf(a) === i; }) };
}

// ═══════════════════════════════════════════════════════════════════════
//  2026-09-07 ★ HUMAN_TOUCH 接觸物理層
//    病灶:客戶生出來的廚師「手懸空」,沒有真的拿盤子/蒸籠,像貼上去的假手。
//    真因:全檔沒有任何「接觸受力」指令,而 food_chef 還寫著 MUST NOT touch。
//    修法:只要場景會出現手/人,就強制寫明接觸點、受力、遮擋、同一光場。
// ═══════════════════════════════════════════════════════════════════════
const HUMAN_TOUCH =
'=== HANDS & PHYSICAL CONTACT (whenever a hand, arm or person appears) ===\n' +
'- REAL GRIP: a hand presenting a plate, bowl, steamer basket, tray, cup or package has its fingers physically wrapped around the rim, handle or underside, carrying the actual weight — fingertips and pads flattened and compressed against the surface, nail beds paling under pressure, thumb hooked over the rim while the fingers support from beneath.\n' +
'- CONTACT SHADOW & OCCLUSION: tight ambient occlusion exactly where skin meets the object, and the object edge correctly overlapping and hiding the fingers behind it. Skin and object touch along a continuous shared edge.\n' +
'- WEIGHT READS THROUGH THE BODY: tendons and knuckles engaged, wrist angled to balance the load, forearm subtly tensed, sleeve or cuff falling with gravity. The object reads as heavy and real.\n' +
'- SAME LIGHT AS THE SCENE: skin lit by the identical key, fill and colour temperature as the room, picking up the same rim light and bounced colour from nearby surfaces.\n' +
'- REAL HUMAN SKIN: visible pores, fine hairs, knuckle creases, slight redness at the joints, natural nail shape, faint veins — living skin.\n' +
'- CORRECT ANATOMY: exactly five fingers on each hand, each with correct joint direction and proportion, both hands consistent with each other and with the body they belong to.\n' +
'- NATURAL POSE: the gesture is one a real working person makes while serving or presenting — relaxed, purposeful, slightly asymmetric.\n\n';

// ═══════════════════════════════════════════════════════════════════════
//  2026-09-07 ★ SCENE_INTEGRATION 場景融合層(全品類通用)
//    背景:FOOD_CRAFT 裡治「貼上去」的那幾條(統一光場/接觸陰影/邊緣融光)
//    以前只有餐飲吃得到。但機台放進廠房、律師放進辦公室、美睫客人放進沙龍
//    —— 全部是同一種合成,同樣會露餡,而且人臉/髮絲邊緣比食物更明顯。
//    所以抽成通用層:餐飲走 FOOD_CRAFT(更完整),其餘全部走這層。
//    ⚠️ 螢幕截圖類(screen)不注入 —— 重新打光會把 UI 染色。
//    ⚠️ 插畫疊加風格不注入 —— 那本來就不是要寫實融合。
// ═══════════════════════════════════════════════════════════════════════
const SCENE_INTEGRATION =
'=== PHYSICAL INTEGRATION (one photograph, taken inside this environment) ===\n' +
'- ONE CAMERA: read the supplied subject viewpoint — overhead, low three-quarter, eye level — and build every prop, surface, wall and window from that same position and lens. An overhead subject makes the whole frame an overhead flat-lay.\n' +
'- ONE LIGHT FIELD: re-light the subject so its highlight direction, shadow direction, shadow hardness and colour temperature are produced by this room own light, and model it with that key — lit side and shadow side readable, crevices genuinely darker.\n' +
'- GROUNDED ON A REAL SURFACE: the subject rests on a physical surface whose material continues to the frame edge. Its contact shadow sits darkest and tightest at the contact line and softens outward; reflective surfaces carry a faint reflection beneath.\n' +
'- SELF-SHADOWING: each element sitting on that plate, tray or table casts its own shadow onto it, all in the same direction and softness as the key.\n' +
'- EDGE INTEGRATION: silhouette edges — rim, housing, shoulders, hair, fabric — pick up ambient and rim light in the room own colour, fine detail blending into the tones behind it.\n' +
'- SHARED ATMOSPHERE: one colour grade, contrast curve, grain and lens character across subject and background; room haze, dust or steam also passes in front of the subject.\n' +
'- TRUE SCALE: every prop sized to the subject real-world scale, shrinking correctly with distance.\n' +
'- DEPTH: subject tack-sharp, background in believable optical defocus at the same aperture, with natural bokeh shapes.\n' +
'- EFFECTS ATTACH: steam, smoke, splash, dust or petals originate from the subject, curl around its form and catch the same light.\n\n';

// ═══════════════════════════════════════════════════════════════════════
//  2026-09-07 ★ CAMERA_LOCK 視角鎖(FOOD_CRAFT 與 SCENE_INTEGRATION 共用)
//    病灶(RA 圖2/圖3):商品照是俯拍的,AI 卻在旁邊蓋了一個平視的房間
//    → 兩個相機打架 = 說不上來的合成感。盤子還糊在漸層裡沒有落地,
//      菜也沒有把影子投在自己的盤面上,像貼紙。
//    修法:先讀商品照的相機角度,整個場景照那個角度蓋。
// ═══════════════════════════════════════════════════════════════════════
const CAMERA_LOCK = '';   // 2026-09-16 已併入 SCENE_INTEGRATION,避免同一條物理講兩次

// ═══════════════════════════════════════════════════════════════════════
//  v10.2 ★ PRODUCT_SCENES (情境生成模式專用,維持 v9.1 原樣)
// ═══════════════════════════════════════════════════════════════════════
const PRODUCT_SCENES = {
  studio_white:
    `${COMMERCIAL_CONTEXT}Replace the entire background with a clean seamless white studio backdrop, subtle gradient from bright white at top to soft grey shadow at base. Professional commercial product photography lighting with soft directional key light from upper left. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/8, studio strobe.`,

  dark_luxury:
    `${COMMERCIAL_CONTEXT}Replace the background with a rich deep charcoal-to-black gradient (NOT pure black void - keep it visible and atmospheric). Add strong warm golden rim lighting wrapping around the product and subject edges, plus a soft key light from upper left to keep the subject clearly illuminated and well-exposed. The overall image must remain BRIGHT and READABLE - the face and product must be clearly visible. Luxury magazine advertisement aesthetic with rich golden highlights. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/4, dramatic but well-lit.`,

  marble_premium:
    `${COMMERCIAL_CONTEXT}Replace the scene: foreground surface becomes polished Italian Calacatta marble with natural grey veining, background becomes dark charcoal gradient wall. Add warm golden accent rim lighting from upper right. Luxury product photography aesthetic. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT}`,

  minimal_grey:
    `${COMMERCIAL_CONTEXT}Replace the background with a smooth light-to-medium grey seamless gradient, no texture. Soft diffused softbox lighting from above creating gentle shadow beneath product. Minimalist Scandinavian aesthetic. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT}`,

  forest_outdoor:
    `${COMMERCIAL_CONTEXT}Replace the background with a lush atmospheric forest scene. Choose a natural variation: either Japanese cedar with morning mist, or temperate deciduous forest with autumn light, or tropical jungle with dense green foliage. Dappled golden sunlight filtering through canopy creating bokeh highlights. Visible depth with blurred trees in far background. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/2.8, shallow depth of field.`,

  night_city:
    `${COMMERCIAL_CONTEXT}Replace the background with a cinematic futuristic night cityscape. Blurred abstract neon light streaks and glowing orbs in warm orange, cool blue, electric magenta, and cyan creating rich bokeh. Wet reflective street surface if visible. Cyberpunk atmospheric haze with colored fog. Neon rim light naturally illuminating product and subject edges.${NO_ASIAN_TEXT} ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 50mm f/1.2 S, f/1.4, heavy bokeh.`,

  lifestyle_home:
    `${COMMERCIAL_CONTEXT}Replace the scene with a warm Scandinavian home interior. Aged light oak wooden surface in foreground, soft-focus background showing white linen curtains with morning sunlight filtering through, hint of potted green plants. Warm 4000K natural lighting, cozy hygge atmosphere. ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 35mm f/1.8 S, f/2.8.`,

  tech_space:
    `${COMMERCIAL_CONTEXT}Replace the background with a deep space atmosphere. Earth curvature softly glowing at lower horizon, dark cosmic backdrop with subtle star field, purple-to-blue atmospheric gradient rim light. Flagship tech product photography aesthetic, clean futuristic. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT}`,

  fashion_minimal:
    `${COMMERCIAL_CONTEXT}Replace the background with clean off-white to warm beige seamless studio gradient. Soft natural light from large window on the left creating gentle falloff. High-end fashion editorial aesthetic. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_PORTRAIT}`,

  fashion_outdoor:
    `${COMMERCIAL_CONTEXT}Replace the background with a golden hour urban or natural street scene. Choose a natural variation: either European cobblestone alley, or New York SoHo brownstone, or Parisian boulevard, or London South Bank, or California palm-lined street. Warm backlight creating natural halo, bokeh environment.${NO_ASIAN_TEXT} Editorial lifestyle fashion aesthetic. ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 85mm f/1.4 S, f/2, shallow depth.`,

  pet_home:
    `${COMMERCIAL_CONTEXT}Replace the scene with a warm cozy home interior. Light wood floor with natural grain, soft-focus background of white walls with hanging green plants, morning window light from the side creating warm highlights. Gentle 4500K ambient atmosphere. ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 35mm f/1.8 S, f/2.8.`,

  pet_outdoor:
    `${COMMERCIAL_CONTEXT}Replace the background with a sunny outdoor park scene. Fresh bright green grass foreground, blurred trees and soft sunlight flares in background, natural daylight from upper left. ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 85mm f/1.4 S, f/2.8, bokeh background.`,

  yoga_zen:
    `${COMMERCIAL_CONTEXT}Replace the scene with a serene Japanese zen environment. Choose a variation: either a tatami room with shoji paper screens and soft diffused morning light, or an outdoor bamboo garden with stone path, or a minimal rock garden with raked sand. Peaceful atmospheric. ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 35mm f/1.8 S.`,

  wellness_bright:
    `${COMMERCIAL_CONTEXT}Replace the scene with a bright airy wellness studio. Large floor-to-ceiling windows with soft natural morning sunlight streaming in, white walls with subtle shadow of green plants, light wood or white floor. Fresh minimalist wellness aesthetic. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT}`,

  snack_playful:
    `${COMMERCIAL_CONTEXT}Replace the background with a bold colorful flat surface. Choose a variation: either bright warm yellow, or coral pink, or mint green, or vibrant turquoise. Add playful scattered ingredient props (nuts, fruit slices, splashes) arranged artistically. Bright fun commercial food photography. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_MACRO}`,

  sport_energy:
    `${COMMERCIAL_CONTEXT}Replace the background with a bold dynamic gradient. Choose a variation: deep navy to electric orange, or black to neon green, or crimson to gold. Add subtle motion blur lines, energetic atmospheric haze. Athletic commercial photography aesthetic. ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 70-200mm f/2.8 S.`,

  jewelry_dark:
    `${COMMERCIAL_CONTEXT}Replace the background with pure black velvet texture. Add single dramatic overhead spotlight creating strong focused beam, subtle teal-blue reflection on dark polished glass surface below. Luxury jewelry photography aesthetic. Keep the product EXACTLY unchanged. Shot on Nikon Z9 NIKKOR Z 85mm f/1.4 S, f/5.6, high-key contrast.`,

  design_editorial:
    `${COMMERCIAL_CONTEXT}Replace the scene with a minimalist editorial design magazine aesthetic. Soft off-white paper-textured background with subtle beige and sage green tones, warm natural window light from the side. Add subtle design elements like thin decorative lines and delicate paper grain texture. Clean asymmetric composition with generous negative space, Kinfolk magazine aesthetic, Japanese editorial design influence. Muted desaturated color palette.${NO_ASIAN_TEXT} ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_PORTRAIT}`,

  summer_hot:
    `${COMMERCIAL_CONTEXT}Replace the background with a vibrant hot summer scene. Choose a natural variation: either a sunny tropical beach with turquoise water and palm tree shadows, or a poolside with crystal blue water and bright white tiles, or a bright summer garden with cicada-loud greenery and flare highlights. Intense golden sunlight creating strong warm highlights, visible sun flare, shimmering heat haze. Saturated tropical color palette with azure blues, sun yellows, and coral pinks. Refreshing atmospheric feel. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/4, bright summer daylight.`,

  tropical_resort:
    `${COMMERCIAL_CONTEXT}Swimwear and beach lifestyle photography. Replace the background with a luxurious tropical resort beach scene. Choose from: Maldives overwater villa deck with crystal turquoise water, or Bali private beach with white sand and coconut palms, or Phuket infinity pool edge with ocean horizon. Warm golden afternoon sunlight, gentle ocean breeze atmosphere, soft palm shadow patterns. Sophisticated resort wear catalog aesthetic, similar to Victoria's Secret Swim campaign or Seafolly lookbook. Saturated azure and teal ocean tones, warm sand neutrals. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/4, bright resort daylight.`,

  poolside_luxe:
    `${COMMERCIAL_CONTEXT}Poolside swimwear editorial photography. Replace the background with a modern luxury villa poolside scene. Choose from: Beverly Hills modernist villa pool with white stone deck and tropical plants, or Miami Art Deco hotel poolside with pastel blue tiles, or LA Hollywood Hills pool with city view in background. Bright midday sunlight creating sparkling water reflections and crisp shadows, clean minimal architecture, turquoise pool water. High-end swimwear campaign aesthetic like La Perla or Eres catalog. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/5.6, sharp bright daylight.`,

  okinawa_beach:
    `${COMMERCIAL_CONTEXT}Okinawa beach resort morning lifestyle photography, swimwear and beachwear aesthetic. Replace the background with an authentic Okinawa beach scene. Choose from: Okinawa main island Emerald Beach with white coral sand and turquoise ocean at sunrise, or Ishigaki Island beach with coconut palm trees silhouettes against pastel morning sky, or Miyakojima beach with crystal clear shallow water reflecting soft pink dawn clouds. Gentle morning sunlight with soft warm glow, tropical sea breeze atmosphere, subtle pastel color palette (pale blue, coral pink, warm cream). Luxury Japanese resort magazine aesthetic like LEON or CLASSY, or Ryokan Rinka-Iwa campaign. Include subtle props: a white beach towel on pale wood deck, a shell. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/4, soft morning daylight.`,

  bali_sunrise:
    `${COMMERCIAL_CONTEXT}Bali sunrise beach resort swimwear lifestyle photography. Replace the background with a picturesque Bali beach scene. Choose from: Uluwatu cliff edge with infinity ocean view and golden sunrise rays, or Nusa Dua private beach with white sand and distant palm grove silhouettes, or Seminyak beach deck with sea-facing daybed and early morning golden haze. Warm tropical golden hour lighting, lens flare from rising sun, saturated warm tones (amber gold, teal ocean, coral sky). High-end tropical resort campaign aesthetic like COMO Shambhala or Bulgari Bali lookbook. Soft atmospheric haze, palm frond shadows. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/4, warm sunrise light.`,

  japan_premium:
    `${COMMERCIAL_CONTEXT}Transform the entire scene into premium Japanese wabi-sabi aesthetic. Replace surface with aged hinoki cypress wood or dark charcoal stone slate, replace background with soft washi paper texture or blurred shoji screen with warm interior light behind. Add subtle Japanese design elements: a small ceramic tea cup in the far background bokeh, a single dried branch or bamboo leaf. Soft diffused side lighting 4000K, low saturation, muted earth tones (beige, sumi black, soft green), contemplative mono-no-aware atmosphere.${NO_ASIAN_TEXT} ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 50mm f/1.2 S, f/2.`,

  kpop_korea:
    `${COMMERCIAL_CONTEXT}Transform the entire scene into trendy Korean K-POP music video aesthetic. Replace background with a dreamy gradient of pastel pink, lavender purple, and soft sky blue, with subtle sparkle bokeh and soft neon light streaks. Add Y2K-inspired elements: subtle holographic light flares, soft pink and blue rim lighting on product and subject edges, dreamy atmospheric glow. High-key bright exposure, glossy aesthetic, youthful Seoul fashion magazine vibe.${NO_ASIAN_TEXT} ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 50mm f/1.2 S, f/1.8, dreamy bokeh.`,

  american_wild:
    `${COMMERCIAL_CONTEXT}Transform the entire scene into American wild west / Route 66 aesthetic. Replace background with a vast dramatic landscape: choose from either Arizona red rock desert at golden hour, or Texas highway with dusty horizon and lens flare, or Californian canyon with rugged cliffs. Warm amber-orange sunset lighting with long dramatic shadows, slight dust haze atmosphere, vintage film grain texture. Masculine rugged aesthetic, Marlboro campaign influence, cinematic wide depth. Slightly desaturated cinematic color grade (teal shadows, orange highlights). ${PRESERVE_SUBJECT}${FACE_LOCK} Shot on Nikon Z9 NIKKOR Z 35mm f/1.8 S, f/5.6, sweeping landscape.`,

  hk_banquet_gold:
    `${COMMERCIAL_CONTEXT}Transform the entire scene into Hong Kong top-tier Cantonese banquet aesthetic (Fook Lam Moon / Lung King Heen level). Replace surface with pristine white tablecloth with delicate gold trim embroidery, replace background with softly blurred warm amber interior showing hints of gold filigree wall panels and red lacquered details. Add an elegant Chinese porcelain tea set and a pair of ivory chopsticks with gold tips as subtle props. Warm golden chandelier lighting from above (3000K), creating a bright luxurious atmosphere - the dish must be clearly lit and visible, NOT dark or moody. Rich gold and deep red color palette, Michelin banquet magazine aesthetic, business-entertainment dining class. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/4, bright and luxurious.`,

  tw_retro_ad:
    `${COMMERCIAL_CONTEXT}Transform the entire scene into authentic 1970s-1980s Taiwanese print advertisement aesthetic. Replace background with a warmly-lit vintage Taiwanese living room scene: floral-patterned fabric sofa in soft focus, terrazzo floor tiles, wooden venetian blinds with late afternoon golden sunlight creating dappled dramatic shadows, a glass of iced barley tea on a round wooden side table as prop. Warm sepia-amber color grading with slightly faded highlights, visible paper grain texture overlay, subtle film halation, Kodachrome film tones, soft edge vignetting. Looks like a scanned vintage magazine page from 1975 Taiwan. Nostalgic warm mood. ${PRESERVE_SUBJECT}${FACE_LOCK} ${CAM_DEFAULT} f/2.8, warm vintage film look.`,

  food_drama:
    `${COMMERCIAL_CONTEXT}Transform the scene into a Michelin 3-star restaurant advertisement. Replace background with deep charcoal gradient (not pure black), replace surface with dark slate. Add dramatic single overhead spotlight from above, atmospheric steam wisps rising from food, warm golden rim light on dish edges. The food must remain BRIGHT and clearly visible. Keep all food, dishes, and hands EXACTLY unchanged in position and details. ${CAM_DEFAULT} f/4, dramatic but well-lit.`,

  food_japanese:
    `${COMMERCIAL_CONTEXT}Transform the scene into Japanese kappo fine dining aesthetic. Replace surface with dark charcoal aged stone slate with rough texture, replace background with deep shadowed wood wall. Soft single-source cool side lighting 4000K, wabi-sabi minimal atmosphere. Keep all food, dishes, and hands EXACTLY unchanged. ${CAM_MACRO}`,

  food_cantonese:
    `${COMMERCIAL_CONTEXT}Transform the scene into Hong Kong Cantonese banquet aesthetic. Replace surface with dark lacquered rosewood table, replace background with deep red-gold wall with subtle abstract pattern. Warm amber pendant light from above creating rich golden glow, traditional opulent atmosphere. Keep all food, dishes, and hands EXACTLY unchanged. ${CAM_DEFAULT}`,

  food_korean:
    `${COMMERCIAL_CONTEXT}Transform the scene into Korean BBQ restaurant atmosphere. Replace surface with dark volcanic stone or cast iron plate, replace background with moody dark wood with hint of charcoal grill glow. Dramatic warm backlight from behind creating orange-red rim glow on food edges, atmospheric steam. Keep all food, dishes, and hands EXACTLY unchanged. Shot on Nikon Z9 NIKKOR Z 35mm f/1.8 S.`,

  food_taiwanese:
    `${COMMERCIAL_CONTEXT}Transform the scene into Taiwanese traditional comfort food aesthetic. Replace surface with warm aged teak wood table with natural grain, replace background with blurred vintage tile wall or wooden partition. Soft 3800K tungsten overhead light creating warm nostalgic glow, traditional ceramic tea cup and chopsticks as props. Keep all food, dishes, and hands EXACTLY unchanged. Shot on Nikon Z9 NIKKOR Z 35mm f/1.8 S.`,

  food_french:
    `${COMMERCIAL_CONTEXT}Transform the scene into French fine dining editorial. Replace surface with deep navy blue linen tablecloth, replace background with soft blurred restaurant ambience. Add silver cutlery and crystal glassware as props, soft cool natural window light 5500K creating clean elegant atmosphere. Keep all food, dishes, and hands EXACTLY unchanged. ${CAM_MACRO}`,

  food_outdoor:
    `${COMMERCIAL_CONTEXT}Transform the scene into an outdoor golden hour picnic. Replace surface with rustic wooden board or checkered cloth on grass, replace background with natural green meadow with warm sunset backlight creating halo. Rustic wooden utensil props. Keep all food, dishes, and hands EXACTLY unchanged. Shot on Nikon Z9 NIKKOR Z 85mm f/1.4 S, f/2, shallow depth.`,

  food_bright:
    `${COMMERCIAL_CONTEXT}Transform the scene into bright Nordic brunch aesthetic. Replace surface with clean white Carrara marble, replace background with bright white wall with soft natural morning window light 6000K streaming from the side. Add fresh herb sprigs and citrus slice props. Keep all food, dishes, and hands EXACTLY unchanged. Shot on Nikon Z9 NIKKOR Z 35mm f/1.8 S.`,
};


// ═══════════════════════════════════════════════════════════════════════
// ★ v10.2 核心:5 版式骨架 (LAYOUT_TEMPLATES)
//   每個版式描述「畫面長什麼樣」——商品位置 / 文字位置 / 裝飾元素 / 構圖規則
//   不寫死美感(那部分由 BRAND_STYLE_PACKS 注入)
// ═══════════════════════════════════════════════════════════════════════
const LAYOUT_TEMPLATES = {
  // 1. 雜誌封面型 (圖 2 BREW / 巧福串圖-05 致敬)
  magazine_cover: {
    label: '雜誌封面型',
    desc: '人物+商品+大字標題+引言區,封面雜誌排版',
    composition: `Editorial magazine cover composition layout:
- Top-left corner: large display title in elegant typography (the headline)
- Upper area: small kicker text or category label above the title
- Right or center area: the product placed as hero focal point with the model interacting naturally
- Mid-left or bottom: short body paragraph (3-4 lines) describing the product story
- Bottom strip: brand signature, issue/season label, and category tags
- Generous negative space (35-45% empty area) for breathing room
- Asymmetric grid layout, magazine spread feel
- Use a real magazine layout grid, NOT a poster collage
Reference aesthetic: Japanese lifestyle magazines (BRUTUS, &Premium, POPEYE), Kinfolk editorial spreads`
  },

  // 2. 規格分解型 (圖 3 COCONUT MILK / 巧福串圖-04 編號功能 / 巧福串圖-03 規格頁)
  spec_breakdown: {
    label: '規格分解型',
    desc: '商品+功能編號圈+規格說明,科普展示',
    composition: `Product spec breakdown layout:
- Center: the product placed prominently as hero
- Around the product: 4 numbered feature callouts (01, 02, 03, 04) in circular badges with thin connecting lines pointing to specific parts
- Each callout has a short feature title + 1-2 line description in small text
- Top: large product name or category title
- Bottom: technical specifications row (size, weight, power, color options) in clean horizontal layout
- Use thin elegant lines, small geometric icons, refined typography
- Could include exploded/floating ingredient or component visualization above the product
Reference aesthetic: Japanese food/appliance ad spreads (UCC, Muji), Tesla spec sheets, e-commerce detail pages`
  },

  // 3. 情境寫真型 (圖 4 椰子場景 / 圖 7 木頭+植物 / 巧福串圖-05 沙發場景)
  scene_lifestyle: {
    label: '情境寫真型',
    desc: '商品+情境道具+人物互動,生活場景',
    composition: `Lifestyle scene photography layout:
- Product placed naturally within a curated everyday scene
- Surround the product with thematically related supporting props (e.g. for fans: vintage radio, books, plants, ceramic vase, woven basket; for coffee: beans, cloth, fruit, ceramic cup)
- 45-degree elevated camera angle, shallow depth of field with bokeh background
- Soft natural directional window light from upper-left at 4000-5000K
- Optional: a model interacting with the product naturally (sitting beside, holding, looking at it)
- Title text overlaid on the upper third with generous space, body text on the side
- Brand mark small at bottom corner
- The scene must feel REAL, not staged — like a documentary lifestyle photo
Reference aesthetic: Kinfolk lifestyle photography, Muji homeware catalogs, Japanese living magazines`
  },

  // 4. 戲劇飛濺型 (圖 5 椰子飛濺 / 圖 3 上半部材料噴飛)
  dramatic_splash: {
    label: '戲劇飛濺型',
    desc: '商品懸浮+材料飛濺,動態爆發力',
    composition: `Dramatic splash hero photography layout:
- Product is the absolute center hero, visually prominent and razor-sharp
- Liquid splashes, ingredient particles, or component pieces frozen mid-air around the product as if exploding outward
- Optional: product appears to be floating or suspended (no visible support)
- Frozen high-speed motion: water droplets, splash crowns, particle bursts
- Dramatic single key light from one side creating strong rim lighting
- Atmospheric color saturation pumped up
- Background can be either a contextual nature scene (foliage, wood) or a clean gradient
- Minimal text — just a bold short product name on top, optional one-line tagline
- High contrast, cinematic punch
- CAMERA: Nikon Z9 with fast electronic shutter (1/8000s or faster) to freeze the splash tack-sharp, high-speed flash sync, NIKKOR Z 50mm or 105mm macro — genuine high-speed freeze photography, every droplet and splash crown crisp and frozen.
Reference aesthetic: Pinterest food photography hero shots, premium beverage commercials, Japanese drink ads`
  },

  // 5. 極簡海報型 (圖 6 Creamy Layer / 巧福串圖-05 大字版)
  // ══ 2026-08-18 新增排版 ══
  before_after: {
    label: '前後對比型',
    desc: '左右或上下分割,呈現使用前後差異',
    composition: 'SPLIT COMPARISON LAYOUT: divide the canvas into two clean halves (left/right or top/bottom) with a crisp dividing line. Same framing and lighting on both sides so the difference reads instantly. Small label zones for BEFORE / AFTER text. Product or subject centered within each half.'
  },
  grid_showcase: {
    label: '多格展示型',
    desc: '2x2 或 3x3 方格,一次呈現多角度或多品項',
    composition: 'GRID SHOWCASE LAYOUT: even modular grid (2x2 or 3x3) with consistent gutters. Each cell holds one clean shot of the product from a different angle or one item of the set. Uniform background and lighting across all cells. Thin caption strip under the grid.'
  },
  big_statement: {
    label: '大字宣言型',
    desc: '超大標語佔畫面一半,商品退為配角',
    composition: 'BIG STATEMENT LAYOUT: oversized typographic headline occupying roughly half the canvas, product placed small and deliberate in the remaining space. High contrast between type block and image area. Bold confident poster energy, generous negative space.'
  },
  checklist_info: {
    label: '重點條列型',
    desc: '商品在側,右側條列賣點,像資訊圖',
    composition: 'CHECKLIST INFO LAYOUT: product anchored on one side, the other side reserved for a vertical stack of 3-5 short benefit lines, each led by a simple small bullet dot. Clean aligned baseline grid, infographic clarity, plenty of breathing room.'
  },
  hand_hold: {
    label: '手持實拍型',
    desc: '手拿著商品,貼近真實使用感',
    composition: 'HAND-HELD LAYOUT: a hand holding or presenting the product at natural angle, shallow depth of field, authentic user-generated-content feeling, casual everyday background slightly blurred, warm natural light.'
  },

  minimal_poster: {
    label: '極簡海報型',
    desc: '商品大特寫+大字標題+極簡裝飾',
    composition: `Minimal poster layout:
- Product centered, slightly off-axis (rule of thirds), occupying 40-55% of vertical canvas
- Single large bold display headline (Serif or strong Sans) at top, 2 lines maximum
- Subtitle in smaller refined typography below headline
- Tiny brand logo signature at top-center or bottom-center
- Very minimal supporting elements: at most a thin decorative line
- Bottom: 3-4 short product feature tags separated by middle-dots or thin vertical bars
- Generous negative space (50%+ empty)
- Soft natural directional lighting on product
- Background is plain or near-plain (single color wash, soft gradient, paper texture)
Reference aesthetic: Apple product posters, Blue Bottle Coffee posters, Muji store displays, Aesop magazine ads`
  },

  // 🆕 v11.4 餐廳・小吃專用美食版:版面 + 餐飲場景一次打包。
  //    選了它 → buildPosterPrompt 自動疊上 FOOD_CRAFT 淺景深融合手法(見觸發判斷)。
  food_special: {
    label: '美食版',
    desc: '必比登餐廳級(如福臨門)｜暖光淺景深融合,小吃也適用',
    composition: `Fine-dining / Bib Gourmand restaurant food poster (Fook Lam Moon calibre — refined, upscale, elegant plating; also works for elevated street food but default to premium restaurant quality):
- Hero dish shot large and appetizing, occupying 45-60% of the canvas, placed on the rule-of-thirds
- Warm inviting restaurant atmosphere: soft wooden, stone or linen table surface, dining background softly blurred behind
- Surround the dish with in-category fresh ingredients and garnishes as tasteful props (herbs, spices, citrus, aromatics, sauces), all kept in soft focus so they never compete
- Single bold appetizing headline (elegant Serif or confident brush calligraphy) in the upper third or one clean side, 2 lines maximum, sitting on a calm negative-space area
- Small refined subtitle below the headline; tiny brand signature tucked in a quiet corner
- Warm golden key lighting with a gentle rim light on the dish edge, deep but not pure-black shadows, faint appetizing steam where it fits — cinematic and mouth-watering
- Generous calm negative space reserved so a designer can set typography later
Reference aesthetic: Michelin restaurant posters, HUALUXE / InterContinental hotel dining promotions, premium 小紅書 food editorial covers
- Shot on a professional body (Nikon Z9) with a 90-100mm macro or 85mm lens, f/2.8-f/4, ISO 200, warm restaurant key lighting — real food photography, never an AI render`
  },

  // 🆕 v11.5 白棚攝影:替代進棚拍白棚,電商首圖高質感主圖。無縫背景+專業棚燈+光影質感。
  white_studio: {
    label: '白棚攝影',
    desc: '電商首圖｜無縫白棚+專業棚燈,替代進棚拍攝',
    composition: `Seamless white studio (infinity cove) e-commerce product photography layout:
- Pure seamless white or very light warm-grey studio backdrop where the back wall curves smoothly into the floor with NO visible edge, seam or horizon line (professional infinity cove / seamless paper cyclorama) — exactly like a real e-commerce photo studio.
- The product (or model) is the hero, placed on the rule-of-thirds, tack-sharp, clean and centred in generous space.
- Optional minimal white geometric riser / plinth / pedestal to elevate the product (clean Korean e-commerce styling).
- PROFESSIONAL STUDIO STROBE LIGHTING: a large Profoto/Broncolor softbox key from one side plus a broad fill and a subtle rim/hair light — soft directional light that sculpts the product with gentle tonal gradients and reveals real material texture. NEVER flat, even, shadowless lighting.
- Light is the hero: capture the exact moment directional studio light wraps the form, giving dimensional highlight-to-shadow falloff and a premium sculpted look.
- Soft realistic contact shadow beneath the product and a faint reflection on the clean floor, grounding it naturally.
- Bright airy high-key exposure, clean neutral-to-warm white balance, 50%+ calm negative space reserved for later typography.
- The mood of a premium brand's e-commerce hero / main product image — the kind a brand would pay a studio day to shoot.
Reference aesthetic: Korean minimal e-commerce product photography (Aesop, Tamburins, wisely), premium beauty catalog studio shots, seamless white cove fashion lookbook`
  }
};


// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
// ★ v10.3 核心:品牌風格包 (BRAND_STYLE_PACKS)
// ═══════════════════════════════════════════════════════════════════════
let BRAND_STYLE_PACKS = {
  chiaofu: {
    matchKeywords: ['chiaofu', 'chiao fu', '巧福', 'chiao'],
    label: '巧福 CHIAO FU',
    dna: `BRAND VISUAL DNA — CHIAO FU (Taiwan Health Home Appliance — Suction-type Mosquito Trap & Retro Fan):
- Primary brand color: deep forest green #3D5A3F (used for headlines, footer bands, accent strokes, brand circular logo)
- Secondary palette: warm cream #F5EFE5, soft beige #E8DCC8, dusty terracotta #C49B7E, retro powder blue #A8C5D0
- Typography hierarchy: Traditional Chinese display headline in 明朝體 / Mincho Serif (large, refined, slightly squared); body copy in clean thin Sans (思源黑體 light); brand signature is the round "CHIAO FU" white-on-green logo
- Photography style: warm natural daylight from upper-left window, 4500-5500K, soft shadows, slight matte film texture (not glossy)
- Mood: nostalgic-modern Taiwan, Showa-era Taiwan domestic life, "old-but-renewed" feeling, quiet and gentle
- Decorative elements: thin horizontal divider lines (1-2px solid green), the round "CHIAO FU" logo mark centered at bottom on green band, modest paper grain texture overlay
- Background scenes: vintage Taiwanese home interior with mid-century furniture (Togo sofa, vinyl turntable, rattan, wooden parquet floor, framed retro posters), or sunlit Taiwanese countryside porch, or 1970s-style domestic still life with terrazzo floor
- Composition habit: large generous negative space (40-50%), bottom solid green band as footer with white round logo, headline text in deep forest green
- Product category specifics:
  · Suction-type mosquito trap (UC-700 / UC-800LED / UC-850LED): a quiet appliance that draws mosquitoes in by airflow — NOT an electric zapper, no purple light, no zapping sound. Position as "靜音 / 無電擊 / 全家安心" (silent / no electric shock / safe for the whole family). Show in domestic scenes (bedroom corner, living room, baby room).
  · Rechargeable mosquito swatter (UC-723): handheld, modern but quiet positioning.
  · Retro fan (寶島復古電風): hero product, Showa-modern positioning.
- AVOID: neon colors, electric zapper imagery (purple-light bug zappers), buzzing/electricity FX, sharp tech aesthetics, cluttered layouts, glossy plastic feel, anything that looks like an industrial pesticide product
`
  },

  ka_yoga: {
    matchKeywords: ['ka', '空瑪那', 'kamana', 'yoga', '瑜珈', '瑜伽'],
    label: '空瑪那 KA 瑜珈',
    dna: `BRAND VISUAL DNA — KA (Yoga Studio / Wellness):
- Primary palette: warm sand #E8DCC8, soft sage #B5C5A8, deep pine #4A5D4A, accent terracotta #C49B7E
- Secondary: ivory cream #F5EFE8, dusty mauve #B8A8B0
- Typography: refined Serif headline (Cormorant Garamond / Playfair) for English + 思源宋體 Light for Chinese; lots of letter-spacing; calligraphy-feel for accent words
- Photography style: soft directional natural daylight from large window, 4500-5500K, low contrast, slight film grain, hands and body in graceful posture
- Mood: contemplative, breathing, slow, Japanese-Korean-Indian wellness fusion (lululemon × Aesop × Ryokan)
- Decorative elements: thin botanical line illustrations (lotus, branches), Sanskrit mantra characters as background watermark texture, wooden mala bead props, ceramic incense holder, single dried flower
- Background scenes: minimalist yoga studio with light oak floor and white walls, traditional tatami room with shoji screens, Japanese garden stone path with moss, candle-lit retreat space, sunrise mountain meditation deck
- Composition habit: vertical breathing space, headline placed mid-upper third, body copy in narrow column, generous 50%+ negative space, asymmetric off-center balance
- AVOID: neon, harsh contrast, hyperactive layouts, fitness gym aesthetic (this is yoga not crossfit), overtly sexy poses, kitsch cartoon
`
  },

  raby_coffee: {
    matchKeywords: ['raby', '咖啡', 'coffee', 'cafe', 'daylight'],
    label: 'RABY 咖啡日系',
    dna: `BRAND VISUAL DNA — Coffee Lifestyle (Japanese-Korean Hybrid):
- Primary palette: warm ivory #F5EBD9, soft sage #B5C5A8, pottery brown #8B6F4E, accent gold #C9A665
- Secondary: dusty pink #E8C8B8, deep coffee #3D2418
- Typography: serif display headline in English (Playfair Display / Cormorant) + 思源宋體 Traditional Chinese; small caps for category labels; refined Italic for taglines
- Photography style: golden hour natural side window light, 4000K warm tone, shallow DOF f/1.8-f/2.8, slight grain
- Mood: Kinfolk magazine, Japanese ryokan morning, Korean OliveYoung clean café
- Decorative elements: thin botanical line illustrations, small dried-flower motifs, ceramic cup props, hand-drawn underlines, decorative middle-dots, vol. number badges
- Background scenes: Japanese wooden café interior with shoji screens, Korean modern minimal café with cream walls, Taiwanese 老屋 daylight café with terrazzo and oak
- Composition habit: layered text columns (left-text right-image), magazine kicker labels, generous breathing space
- AVOID: cluttered, oversaturated, hard-tech, neon
`
  },

  lacez: {
    matchKeywords: ['lacez', '內衣', 'lingerie', 'underwear'],
    label: 'LACEZ 法式精品',
    dna: `BRAND VISUAL DNA — LACEZ (Lingerie):
- Primary palette: dusty rose #E5C4C0, ivory cream #F5EFE8, champagne nude #DDC4A8, deep wine #722F2E
- Secondary: soft taupe #B8A89E, gold accent #C9A665
- Typography: elegant Serif italic for headlines (Cormorant Italic / Playfair); 思源宋體 light for Chinese; refined small caps; lots of letter-spacing
- Photography style: soft window-shaded daylight, low contrast, faint film grain, skin-warm tones
- Mood: La Perla / Eres / French boudoir editorial, intimate elegance, NEVER overtly sexual or aggressive
- Decorative elements: silk ribbon graphics, thin gold lines, lace texture overlays, French phrases
- Background scenes: Parisian apartment morning light, ivory linen drapery, marble dresser, mirror reflections
- Composition habit: portrait orientation, ample negative space, headline often italicized
- AVOID: neon, retro Y2K, masculine sharp tech, comedy/cute
`
  },

  radesign: {
    matchKeywords: ['radesign', 'ra design', '鞋', 'shoe', 'sneaker', 'outlet'],
    label: 'RADESIGN 街頭潮',
    dna: `BRAND VISUAL DNA — RADESIGN (Footwear / Street):
- Primary palette: charcoal black #1A1A1B, off-white #F0EDE5, asphalt grey #4A4A4D, accent neon orange #FF6A2A
- Secondary: warm tan #C49B7E, dusty olive #6B7A4E
- Typography: bold condensed Sans Serif (Bebas Neue / Helvetica Inserat / 思源黑體 Heavy); large numerical price/model treatment; underlined category tags
- Photography style: high contrast, slightly desaturated, urban concrete textures, golden-hour street light or fluorescent gym light
- Mood: AAPE / HUMAN MADE / New Balance MADE / Carhartt WIP, Tokyo Harajuku street, raw and lived-in
- Decorative elements: tape graphics, dotted reference grids, model number stamps, hand-drawn arrows, retro athletic department badges
- Background scenes: Tokyo back-alley wet asphalt, vintage gymnasium wood floor, brutalist concrete wall, NY SoHo cobblestone, Taipei night-market texture
- Composition habit: dynamic asymmetric, often diagonal axis, large model number as decorative element
- AVOID: precious-looking, soft floral, romance, marble luxury
`
  },

  default_clean: {
    matchKeywords: [],
    label: '通用乾淨',
    dna: `BRAND VISUAL DNA — Clean Generic Commercial:
- Primary palette: soft off-white #F8F5F0, warm grey #B8B4A8, accent amber #C9A665
- Typography: clean Sans Serif (Inter / 思源黑體 Regular), restrained letter-spacing
- Photography style: bright soft daylight, neutral white balance, clean uncluttered
- Mood: modern e-commerce catalog, restrained and trustworthy
- Decorative elements: minimal, only thin lines and small icons
- Composition habit: centered or rule-of-thirds, balanced negative space
- AVOID: anything overly stylized
`
  }
};

// ═══════════════════════════════════════════════════════════════════════
// ★ v10.2 風土調味 (REGIONAL_FLAVORS)
// ═══════════════════════════════════════════════════════════════════════
const REGIONAL_FLAVORS = {
  none: {
    label: '無',
    flavor: ''
  },

  // 🆕 v11.4 餐飲風格組:給餐廳/小吃客戶。每個自帶淺景深+暖光+美食專屬相機規格(90-100mm 微距,非廣角)。
  //   搭配「美食版」排版效果最完整;對應 index.html flavorSel 的「餐飲」optgroup。
  food_michelin: {
    label: '暖光米其林',
    flavor: 'Add Michelin fine-dining flavor: warm golden key lighting with soft falloff, dark slate or charcoal table surface, a softly blurred upscale restaurant interior behind, gentle rim light on the dish edge, faint atmospheric steam, shallow depth of field so the dish is tack-sharp while the background melts into creamy bokeh — cinematic, appetizing, never flat or pasted-on. Shot on Nikon Z9 with NIKKOR Z MC 105mm f/2.8 VR S macro, f/3.2, ISO 200, professional Michelin food photography.'
  },
  food_cantonese: {
    label: '粵菜宴席',
    flavor: 'Add Hong Kong Cantonese banquet flavor (Fook Lam Moon level): dark lacquered rosewood table, a deep red-and-gold wall with subtle traditional pattern softly blurred behind, warm amber pendant light from above, opulent Michelin banquet mood, shallow depth of field with rich golden bokeh so the dish never looks stuck onto the scene. Shot on Nikon Z9 with NIKKOR Z MC 105mm f/2.8 macro, f/3.5, ISO 200, opulent banquet food photography.'
  },
  food_kappo: {
    label: '日式割烹',
    flavor: 'Add Japanese kappo fine-dining flavor: dark aged charcoal stone slate surface with rough texture, a deep shadowed wood wall softly blurred behind, cool 4000K single-source side light, wabi-sabi minimal restraint, shallow depth of field, quiet contemplative mood. Shot on Nikon Z9 with NIKKOR Z MC 105mm f/2.8 macro, f/2.8, ISO 400, minimalist kappo food photography.'
  },
  food_street: {
    label: '台式小吃',
    flavor: 'Add Taiwanese street-food flavor: warm nostalgic night-market atmosphere, a worn wooden or stainless surface, softly blurred stall lights and bokeh behind, cozy amber tungsten glow, gentle steam rising, honest lived-in market energy, shallow depth of field keeping the dish sharp. Shot on Nikon Z9 with NIKKOR Z 50mm f/1.2 S, f/2.8, ISO 320, honest street-food photography.'
  },
  food_chef: {
    label: '廚師上菜',
    flavor: 'Add chef-plating flavor: a chef in a dark uniform genuinely CARRIES or SETS DOWN the plate — the hands must make real physical contact with the plate rim, bowl edge or steamer basket and visibly bear its weight (fingers wrapped under, thumb hooked on the rim, flesh compressed at the contact points, contact shadow where skin meets ceramic or bamboo). What the hands must NOT do is cover, grip or touch the FOOD itself, which stays fully visible and unobstructed. A hand hovering near the vessel without holding it is forbidden. The chef may also be plating in the softly blurred background. Warm restaurant lighting, shallow depth of field on the hero dish, the human presence adding life and scale. Shot on Nikon Z9 with NIKKOR Z 85mm f/1.2 S, f/2.8, ISO 200, editorial chef-and-dish photography.'
  },
  food_ingredient: {
    label: '食材特寫',
    flavor: 'Add ingredient-surround flavor: fresh in-category raw ingredients, herbs, spices, citrus and sauces arranged around the hero dish in the near and far ground but kept OUT of focus, warm directional light, shallow depth of field so only the dish stays sharp — a rich, appetizing still-life feel. Shot on Nikon Z9 with LAOWA 24mm T/14 2x Macro Periprobe — ultra-wide 2x macro periscope diving in among the fresh ingredients and sauces for an immersive, dramatic bug-eye macro angle, continuous LED lighting, f/4, appetizing ingredient still-life.'
  },
  japan_kinfolk: {
    label: '日系雅致',
    flavor: 'Add Japanese editorial flavor: muted earth tones, washi paper texture overlay, vertical Mincho serif feel, lots of negative space, single dried branch or ceramic vase prop in background bokeh, contemplative wabi-sabi atmosphere. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  korea_oliveyoung: {
    label: '韓系乾淨',
    flavor: 'Add Korean beauty brand flavor: soft pastel ivory and dusty pink palette, very high-key bright exposure, glossy clean surfaces, holographic micro sparkles, dreamy soft-focus highlights, OliveYoung / Innisfree campaign vibe. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  // ══ 2026-08-18 新增:日系衍生(參考日本潮牌與零售場景)══
  jp_harajuku_street: {
    label: '裏原宿街頭',
    flavor: 'Add Ura-Harajuku street flavor: bold graphic prints and camo patterns, playful rebellious energy, sticker-like layered graphics, saturated pop colors on concrete or shutter backdrops, youthful Tokyo streetwear attitude. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_vintage_craft: {
    label: '美式復古工藝',
    flavor: 'Add Japanese-Americana vintage flavor: varsity and workwear textures, retro embroidered patches, faded washed colors, honest handcrafted stitching detail, warm nostalgic tungsten light, 1970s catalogue mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_workwear_hard: {
    label: '硬派工裝',
    flavor: 'Add hard-edged Japanese workwear flavor: military and motorcycle influence, rugged matte fabrics, utilitarian metal hardware, dark olive and black palette, strong directional light, gritty confident masculinity. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_art_graffiti: {
    label: '藝術塗鴉',
    flavor: 'Add Japanese art-graffiti flavor: hand-drawn doodle overlays, paint splatter and brush strokes, gallery-meets-street collage, expressive irregular linework, artwork-as-product presentation. MEDIUM: raw street graffiti — spray-paint with soft overspray haze, thick marker outlines, drips and stencil edges, energetic hand-tagged spontaneity on a textured wall.'
  },
  jp_graphic_tee: {
    label: '童趣插畫',
    flavor: 'Add Japanese graphic-illustration flavor: cheerful flat illustration, friendly character-like shapes, primary playful palette, generous white space, light-hearted everyday storytelling. MEDIUM: childlike hand-drawn illustration in crayon and marker — playful naive outlines, warm hand-drawn charm, visible stroke texture.'
  },
  jp_drugstore: {
    label: '藥妝明亮',
    flavor: 'Add Japanese drugstore flavor: bright even fluorescent-clean lighting, crisp white and fresh accent colors, tidy dense shelf arrangement, trustworthy clinical cleanliness, clear informative labeling mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_konbini: {
    label: '便利店日常',
    flavor: 'Add Japanese convenience-store flavor: cool bright interior light, neat grid shelving, everyday approachable packaging feel, blue-white and fresh-green accents, effortless daily-life convenience mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },

  // ══ 2026-08-18 新增:韓系衍生 ══
  kr_seoul_studio: {
    label: '首爾工作室',
    flavor: 'Add Seoul studio flavor: minimal concrete and warm-wood interior, soft diffused window light, restrained beige and grey palette, calm curated styling, quiet modern Korean creative-studio mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_cream_tone: {
    label: '韓系奶油調',
    flavor: 'Add Korean cream-tone flavor: soft milky beige and ivory palette, gentle low-contrast lighting, smooth matte surfaces, cozy tender femininity, subtle warm shadow gradients. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_glass_skin: {
    label: '玻璃肌光感',
    flavor: 'Add K-beauty glass-skin flavor: dewy luminous highlights, wet-glow reflections, clean translucent surfaces, pastel and pearl tones, fresh hydrated radiance. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_myeongdong: {
    label: '明洞街頭',
    flavor: 'Add Myeongdong street flavor: lively neon signage bokeh, night city energy, bold contrasting colors, busy shopping-street atmosphere, youthful trendy urban vibe. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_leather_minimal: {
    label: '韓系皮革極簡',
    flavor: 'Add Korean minimal-leather flavor: smooth premium leather grain, structured clean silhouettes, muted camel and charcoal palette, single hero object on seamless backdrop, understated luxury. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_idol_pop: {
    label: '偶像應援風',
    flavor: 'Add K-pop fandom flavor: vivid saturated color blocking, holographic and glitter accents, stage-light beams, playful sticker and star graphics, high-energy celebratory mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },

  // ══ 2026-08-18 新增:日本女裝品牌衍生(客戶認得品牌名,比抽象形容詞好選)══
  jp_beams_ivy: {
    label: 'BEAMS 學院休閒',
    flavor: 'Add BEAMS-style Japanese-Ivy flavor: American preppy casual filtered through Japanese refinement, soft comfortable fabrics, navy/white/camel palette, relaxed tailored silhouettes, clean daylight, effortless weekday-to-weekend ease. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_nikoand_life: {
    label: 'Niko and 生活雜貨',
    flavor: 'Add Japanese lifestyle-store flavor: natural wood and iron fixtures, potted greenery, mixed vintage-and-new props, earthy linen textures, warm ambient store lighting, cozy curated everyday-living mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_lowrys_sweet: {
    label: 'Lowrys 柔甜日常',
    flavor: 'Add sweet-daily Japanese flavor: soft pastel and warm earth tones, gentle diffused light, cozy knit and cotton textures, girlish approachable styling, calm cheerful everyday atmosphere. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_journal_urban: {
    label: 'Journal 都會知性',
    flavor: 'Add urban-intellectual Japanese flavor: muted sophisticated palette, French-Japanese hybrid styling, matte fabrics and clean lines, quiet confident adult elegance, soft overcast city light. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_moussy_denim: {
    label: 'Moussy 東京街頭',
    flavor: 'Add Tokyo street-fashion flavor: Japanese street-culture attitude, mix of fitted and oversized proportions, cool confident edge balanced with elegance, urban asphalt and night-signage tones, hard directional light with strong shadows. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_snidel_romance: {
    label: 'Snidel 浪漫少女',
    flavor: 'Add romantic-feminine Japanese flavor: delicate lace and ruffle textures, blush pink and cream palette, dreamy soft-focus glow, floral and ribbon accents, tender girlish elegance. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_wego_vintage: {
    label: 'WEGO 古著混搭',
    flavor: 'Add Japanese vintage-mix flavor: thrift-store layered styling, faded retro colors, Y2K accessories, playful clashing patterns, casual snapshot framing, affordable youthful street energy. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_clane_mode: {
    label: 'CLANE 優雅力量',
    flavor: 'Add elegant-strength Japanese flavor: precise tailored fit, quiet powerful poise, high-quality natural fabric texture, restrained neutral palette, clean soft studio light — sophistication for a working woman who wants independence, not loudness. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_coen_natural: {
    label: 'coen 輕鬆百搭',
    flavor: 'Add easy-everyday Japanese flavor: relaxed unpretentious styling, honest simple materials, bright even daylight, friendly approachable mood — good design that feels effortless and within reach, never precious. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  jp_bp_deconstruct: {
    label: 'Beautiful People 藝術工藝',
    flavor: 'Add artisanal art-piece flavor: exquisite craftsmanship detail, unusual fabric surface and unexpected silhouette shaped by technique, gallery-quiet backdrop, each item presented as a work of art with individual character. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },

  // ══ 韓系:漢南洞 / 梨泰院選品店一帶的視覺 ══
  kr_glowny_basic: {
    label: 'GLOWNY 光感基本款',
    flavor: 'Add Korean light-and-basics flavor: white-tee-and-denim simplicity elevated by light itself, soft natural daylight catching edges and creating a gentle glow, American-casual ease with delicate finishing, warm neutral base — beauty from light rather than decoration. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_marge_leather: {
    label: 'MARGE 皮革日常',
    flavor: 'Add Korean everyday-leather flavor: smooth supple leather grain in warm camel/cream/charcoal tones, relaxed slouchy shapes rather than rigid structure, soft indoor light, understated wearable luxury priced for daily use. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_emis_street: {
    label: 'EMIS 街頭玩味',
    flavor: 'Add Korean playful-street flavor: bold clean logo graphics, cheeky youthful attitude, saturated primary accents on neutral base, casual snapshot framing, city-street energy that stays friendly rather than aggressive. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kr_balletcore: {
    label: 'Balletcore 英倫少女',
    flavor: 'Add balletcore flavor: British heritage aesthetic softened with girlish romance, matte pastel and cream palette (butter, oat, mint, pale pink), functional-yet-pretty detailing, soft overcast daylight, retro-elegant charm. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },

  // ══ 插畫 / 平面設計風(省掉美編自己畫插畫的時間)══
  illust_flat_editorial_light: {
    label: '扁平編輯插畫 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw flat vector-style illustration with simplified geometric shapes, bold clean outlines and a limited 3-4 colour palette, magazine spot-illustration character. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: clean flat vector editorial illustration — crisp geometric shapes, limited flat colour palette, smooth confident curves, modern editorial simplicity.'
  },
  illust_flat_editorial_half: {
    label: '扁平編輯插畫 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using flat vector-style illustration with simplified geometric shapes, bold clean outlines and a limited 3-4 colour palette, magazine spot-illustration character. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: clean flat vector editorial illustration — crisp geometric shapes, limited flat colour palette, smooth confident curves, modern editorial simplicity.'
  },
  illust_riso_print_light: {
    label: '孔版印刷感 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw risograph-style illustration with two-colour overprint, visible misregistration, grainy ink texture and fluorescent pink/blue inks on paper fibre. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: risograph print — 2-3 spot-colour layers with slight mis-registration offset, coarse grainy halftone texture, punchy fluorescent inks, imperfect ink coverage.'
  },
  illust_riso_print_half: {
    label: '孔版印刷感 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using risograph-style illustration with two-colour overprint, visible misregistration, grainy ink texture and fluorescent pink/blue inks on paper fibre. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: risograph print — 2-3 spot-colour layers with slight mis-registration offset, coarse grainy halftone texture, punchy fluorescent inks, imperfect ink coverage.'
  },
  illust_woodblock_light: {
    label: '版畫民藝 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw folk woodblock-print illustration with carved-line texture, flat traditional pigments and decorative border motifs. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: hand-pulled linocut / woodblock folk print — bold hand-carved marks with visible gouge chatter, hand-pressed uneven inking, textured washi paper, saturated limited palette.'
  },
  illust_woodblock_half: {
    label: '版畫民藝 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using folk woodblock-print illustration with carved-line texture, flat traditional pigments and decorative border motifs. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: hand-pulled linocut / woodblock folk print — bold hand-carved marks with visible gouge chatter, hand-pressed uneven inking, textured washi paper, saturated limited palette.'
  },
  illust_watercolor_light: {
    label: '水彩手繪 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw hand-painted watercolour illustration with soft bleeding pigment edges, translucent layered washes and delicate ink linework on visible paper grain. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: genuine transparent watercolour (Shinhan / Winsor & Newton pigments) on cold-press rough watercolour paper — wet-on-wet blooms and bleeding pigment edges, controlled dry-brush texture on the paper tooth, layered translucent washes, natural granulation and masking-fluid highlights; visible hand-painted brushwork, never a flat digital fill.'
  },
  illust_watercolor_half: {
    label: '水彩手繪 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using hand-painted watercolour illustration with soft bleeding pigment edges, translucent layered washes and delicate ink linework on visible paper grain. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: genuine transparent watercolour (Shinhan / Winsor & Newton pigments) on cold-press rough watercolour paper — wet-on-wet blooms and bleeding pigment edges, controlled dry-brush texture on the paper tooth, layered translucent washes, natural granulation and masking-fluid highlights; visible hand-painted brushwork, never a flat digital fill.'
  },
  illust_healing_char_light: {
    label: '療癒角色插畫 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw warm rounded healing-character illustration with friendly soft forms, gentle candy palette and affectionate hand-made charm. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: soft coloured-pencil illustration — gentle layered pencil hatching, soft muted palette, warm hand-drawn healing charm, visible paper tooth.'
  },
  illust_healing_char_half: {
    label: '療癒角色插畫 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using warm rounded healing-character illustration with friendly soft forms, gentle candy palette and affectionate hand-made charm. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: soft coloured-pencil illustration — gentle layered pencil hatching, soft muted palette, warm hand-drawn healing charm, visible paper tooth.'
  },
  illust_craft_ceramic: {
    label: '職人手作陶感',
    flavor: 'Add artisan-ceramic flavor: matte unglazed clay texture with visible maker marks, earthy off-white and clay-brown palette, botanical and rural-memory motifs, quiet natural daylight, the warmth of something shaped by hand. MEDIUM: handmade ceramic / clay craft feel — matte glazed earthenware texture, hand-pinched irregularities, tactile artisan surface.'
  },

  showa_retro: {
    label: '昭和復古',
    flavor: 'Add 1970s Showa-era retro flavor: slight Kodachrome film grain, faded warm highlights, terrazzo floor or vintage wallpaper background, retro objects like turntables, rotary phones, glass bottles as props, sepia-amber color cast, soft vignetting at edges. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  retro_future_y2k: {
    label: '復古未來 Y2K',
    flavor: 'Add Y2K retro-futuristic flavor: chrome metallic highlights, holographic gradient backgrounds (purple to blue to pink), bubble-shaped soft UI elements, slight CRT scan lines, 2000s techno-optimism, soft glow halations. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  bold_clash_2026: {
    label: '2026 大膽撞色',
    flavor: 'Add 2026 trend bold color clashing flavor: high-saturation contrasting color pairs (electric blue + acid yellow, bubblegum pink + lime green, terracotta orange + cobalt), oversized typography, brutalist blocky layouts, intentional roughness. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  ugly_cute_2026: {
    label: '2026 醜萌',
    flavor: 'Add 2026 ugly-cute trend flavor: hand-drawn squiggly lines, intentionally awkward emoji-like decorations, mixed mismatched fonts, scrapbook-style pasted elements, casual snapshot energy, NewJeans-cover aesthetic. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  euro_editorial: {
    label: '歐美雜誌',
    flavor: 'Add European editorial flavor: high contrast film tones, sharp Serif headlines (Playfair / Didot), confident large typography, minimalist graphic elements, Vogue / The Gentlewoman magazine sophistication. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  taiwan_nostalgia: {
    label: '台式懷舊',
    flavor: 'Add Taiwanese nostalgia flavor: 1980s magazine paper grain, terrazzo floor, vintage Taiwanese tile patterns, faded poster colors (mustard, teal, brick), floral patterned fabric backgrounds, warm afternoon light through wooden venetian blinds. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },

  // ══ v11 新增:2026 設計風格 (25) ══
  bauhaus: {
    label: '包浩斯',
    flavor: 'Add Bauhaus design flavor: bold geometric blocks, circles and triangles in primary red/blue/yellow, strict grid-based composition, clean negative space, modernist sans-serif typography, flat color planes, balanced structural layout. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  chrome_futurism: {
    label: '鍍鉻未來',
    flavor: 'Add chrome futurism flavor: reflective liquid-metal chrome surfaces, silver and dark backdrop, high-contrast studio lighting, sci-fi luxury sheen, sleek modern typography, glossy premium product feel. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  neo_minimal: {
    label: '溫暖新極簡',
    flavor: 'Add warm neo-minimalism flavor: single hero subject in generous negative space, soft natural daylight, restrained palette with one warm accent, quiet-luxury calm, subtle paper or fabric texture, refined modern composition. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  architectural_min: {
    label: '建築極簡',
    flavor: 'Add architectural minimalism flavor: clean concrete and stone surfaces, sharp directional sunlight casting deep crisp shadows, monochrome or warm-grey palette, strong spatial geometry, precise lines, calm premium structure. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  experimental_type: {
    label: '實驗字體',
    flavor: 'Add experimental typography flavor: oversized distorted and overlapping headline text as the main visual, layered ink/spray/glitch textures, broken asymmetric grid, bold graphic tension, contemporary design-studio energy. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  cinematic_light: {
    label: '光影電影感',
    flavor: 'Add cinematic light flavor: a single dramatic beam of light on the subject, dark moody negative space around it, deep atmospheric shadows, film-poster tension, emotional minimal staging. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  gradient_glow: {
    label: '漸層光暈',
    flavor: 'Add gradient glow flavor: smooth vibrant gradient field (pink to blue to orange to purple), soft glowing abstract spheres, clean tech-minimal layout, futuristic typography, polished digital sheen. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  blurry_floral: {
    label: '模糊花卉',
    flavor: 'Add blurry floral flavor: soft-focus flowers melting into a dreamy grainy gradient, ethereal pastel haze, atmosphere over detail, delicate luminous mood, fine grain texture overlay. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  geometric_abstract: {
    label: '幾何抽象',
    flavor: 'Add geometric abstract flavor: circles, rectangles and lines in confident asymmetric composition, bold flat color accents, strong visual rhythm, controlled modern graphic structure. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  mono_contrast: {
    label: '黑白高對比',
    flavor: 'Add black-and-white high-contrast flavor: stark monochrome palette, torn-paper texture, bold condensed typography, dramatic light/dark separation, raw gritty editorial impact. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  natural_shadow: {
    label: '自然光影',
    flavor: 'Add natural light-and-shadow flavor: soft sunlight casting leaf or window shadows across a warm neutral wall, quiet lifestyle calm, subtle texture, refined minimal editorial tone. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  luxury_texture: {
    label: '輕奢質感',
    flavor: 'Add luxury-texture flavor: black and gold palette, premium material surfaces (marble, brushed metal, velvet), single dramatic spotlight, refined high-end beauty-campaign elegance. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  hand_doodle_light: {
    label: '手繪塗鴉 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw loose hand-drawn doodle illustration with wobbly marker lines, arrows, stars and casual scribbled annotations. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: childlike hand-drawn doodles in wax crayon / oil pastel and coloured marker — wobbly spontaneous outlines, uneven pressure, playful naive charm, visible waxy stroke texture.'
  },
  hand_doodle_half: {
    label: '手繪塗鴉 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using loose hand-drawn doodle illustration with wobbly marker lines, arrows, stars and casual scribbled annotations. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: childlike hand-drawn doodles in wax crayon / oil pastel and coloured marker — wobbly spontaneous outlines, uneven pressure, playful naive charm, visible waxy stroke texture.'
  },
  collage_art_light: {
    label: '拼貼藝術 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw paper-collage illustration with torn edges, layered cut-out shapes, tape marks and mixed printed textures. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: physical cut-paper collage — torn and scissor-cut edges, layered pieces casting subtle real shadows, mixed paper textures and printed scraps, tactile hand-assembled feel.'
  },
  collage_art_half: {
    label: '拼貼藝術 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using paper-collage illustration with torn edges, layered cut-out shapes, tape marks and mixed printed textures. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: physical cut-paper collage — torn and scissor-cut edges, layered pieces casting subtle real shadows, mixed paper textures and printed scraps, tactile hand-assembled feel.'
  },
  line_art_light: {
    label: '線描極簡 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw single-weight continuous line-art illustration, minimal contour drawing with no fill, elegant and sparse. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: minimal line art in technical fineliner — a single confident continuous even-weight line, clean contour drawing, vast negative space, no shading.'
  },
  line_art_half: {
    label: '線描極簡 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using single-weight continuous line-art illustration, minimal contour drawing with no fill, elegant and sparse. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: minimal line art in technical fineliner — a single confident continuous even-weight line, clean contour drawing, vast negative space, no shading.'
  },
  pop_art_light: {
    label: '普普藝術 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw pop-art illustration with halftone dot texture, bold primary colours, thick comic outlines and speech-bubble shapes. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: pop-art print — Ben-Day halftone dots, flat bold colour blocking, thick black outlines, comic-book screen-print energy.'
  },
  pop_art_half: {
    label: '普普藝術 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using pop-art illustration with halftone dot texture, bold primary colours, thick comic outlines and speech-bubble shapes. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: pop-art print — Ben-Day halftone dots, flat bold colour blocking, thick black outlines, comic-book screen-print energy.'
  },
  acid_neon: {
    label: '螢光科技',
    flavor: 'Add acid neon flavor: fluorescent green and electric color clashes, surreal glossy 3D form, cyber-inspired composition, bold glow effects, edgy experimental energy. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  ink_zen_light: {
    label: '水墨禪意 · 點綴',
    flavor: '★ ILLUSTRATION OVERLAY — LIGHT. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Around it, hand-draw sumi-e ink illustration with expressive wet brush strokes, ink wash gradients and generous empty space. Keep the illustration sparse — a few accents in the corners or along one edge only, covering under about 20% of the canvas. The area immediately around the product stays clean. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer. MEDIUM: East-Asian sumi-e ink painting — pine-soot ink on raw xuan rice paper, expressive wet brush strokes with flying-white (feibai) dry drag, graded washes across the five ink tones, spontaneous calligraphic energy and generous empty space.'
  },
  ink_zen_half: {
    label: '水墨禪意 · 半版',
    flavor: '★ ILLUSTRATION OVERLAY — HALF. The product itself stays a REAL untouched PHOTOGRAPH: do not redraw, stylise, repaint or illustrate the product. Build an illustrated SCENE around it using sumi-e ink illustration with expressive wet brush strokes, ink wash gradients and generous empty space. The illustration occupies roughly half the canvas — one side or the background becomes a drawn world (props, plants, patterns, small characters, framing shapes) while the product sits in the clear half. The illustrated elements must clearly look DRAWN BY HAND, sitting on top of the photo as a separate layer, with a visible boundary between photographed product and drawn scene. MEDIUM: East-Asian sumi-e ink painting — pine-soot ink on raw xuan rice paper, expressive wet brush strokes with flying-white (feibai) dry drag, graded washes across the five ink tones, spontaneous calligraphic energy and generous empty space.'
  },
  chaos_pkg: {
    label: '混沌極繁',
    flavor: 'Add chaos / maximalist packaging flavor: loud clashing colors, playful display fonts, hand-drawn illustration and sticker elements, dense cut-and-paste layout, confident over-the-top personality. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  kinetic_3d: {
    label: '立體動態',
    flavor: 'Add 3D kinetic flavor: oversized sculptural 3D forms (giant spheres, twisted ribbons, liquid metal shapes), surreal depth, energetic motion feel, futuristic dimensional layout. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  scattered_layout: {
    label: '散布佈局',
    flavor: 'Add scattered-layout flavor: elements freely placed across the frame like a discovery map, playful non-linear arrangement, looks random but carefully balanced, experimental editorial feel. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  candid_film: {
    label: '真實膠卷',
    flavor: 'Add candid film-roll flavor: natural unretouched lighting, slightly imperfect snapshot framing, warm film-grain texture, real spontaneous everyday moment, anti-polished authenticity. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  trinket: {
    label: '收藏品式',
    flavor: 'Add trinket-collection flavor: objects arranged and numbered like museum specimens, neat grid of small items, nostalgic cataloguing charm, playful curated collector mood. MEDIUM: handmade collectible-trinket craft feel — tactile soft-toy / resin / ceramic texture, hand-finished irregularities, cute artisan charm.'
  },
  blueprint: {
    label: '藍圖風格',
    flavor: 'Add blueprint flavor: object rendered as a precise white technical line-drawing on deep blue, engineering schematic labels and measurement lines, rigorous structural tech-aesthetic. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  surveillance: {
    label: '監控美學',
    flavor: 'Add surveillance-aesthetic flavor: machine-vision overlays, face-tracking frames, infrared/thermal color mapping, timestamped data grids, cold futuristic monitoring tone. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  future_medieval: {
    label: '未來中世紀',
    flavor: 'Add future-medieval flavor: mystical gothic symbols and blackletter type fused with digital patterns and AI-generated ornament, ornate layered florals, both ancient and futuristic ritual mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },

  // ══ v11 新增:標竿品牌風格 (7) ══
  brand_3coins: {
    label: '3COINS',
    flavor: 'Add 3COINS lifestyle flavor: bright airy Japanese variety-goods styling, soft fresh pastel palette, casual handwritten captions, neatly arranged everyday small items as a friendly life proposal. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  brand_uniqlo: {
    label: 'UNIQLO',
    flavor: 'Add UNIQLO LifeWear flavor: clean minimal grid layout, product front-and-center on plain white, restrained palette with red/black accents, functional honest simplicity, large crisp product photography. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  brand_muji: {
    label: '無印良品',
    flavor: 'Add MUJI flavor: ultra-minimal no-brand calm, off-white and natural-wood tones, generous empty space, no decoration, soft even natural light, quiet honest materials. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  brand_beams: {
    label: 'BEAMS',
    flavor: 'Add BEAMS select-shop flavor: Japanese street-meets-refined styling, lively accent-color blocking, editorial collage energy, curated fashion-forward mix, confident youthful tone. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  brand_issey: {
    label: '三宅一生',
    flavor: 'Add Issey Miyake flavor: pleated sculptural structure, avant-garde minimalism, bold single-color planes, material and form experimentation, architectural fashion sophistication. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  brand_snowpeak: {
    label: 'Snow Peak',
    flavor: 'Add Snow Peak outdoor flavor: refined nature aesthetic, muted grey-green and earth tones, metal and raw-wood textures, calm functional craftsmanship, quiet premium outdoor mood. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  },
  brand_plusd: {
    label: '+d',
    flavor: 'Add +d (h concept) flavor: playful Japanese everyday-object design, warm humorous kawaii spirit, simple clean form, single hero object on soft uplifting background, friendly product-still styling. Shot on Nikon Z9 with NIKKOR Z 24-70mm f/2.8 S at f/2.8, lit by a Profoto softbox key plus natural fill.'
  }
};


// ═══════════════════════════════════════════════════════════════════════
// ★ v10.2 情境主題 (CONTEXT_THEMES)
// ═══════════════════════════════════════════════════════════════════════
const CONTEXT_THEMES = {
  none: {
    label: '— 無 —',
    context: ''
  },
  // ══ 2026-08-18 新增:日本代購 / 保健品專用情境 ══
  jp_direct: {
    label: '日本直送',
    context: 'Japan direct-shipping context: clean bright neutral daylight, crisp orderly presentation with generous white space, a sense of just-arrived freshness and careful handling. Convey trust and authenticity through cleanliness and order, NOT through added boxes, parcels, tags or flags. The product stays the only hero.'
  },
  jp_drugstore_haul: {
    label: '藥妝掃貨',
    context: 'Japanese drugstore context: bright even shadow-free lighting like a clean retail interior, crisp white base with one fresh accent colour, tidy upright alignment. Convey abundance through neat repetition and clarity, NOT by adding shelves, price tags, pop signage or extra unrelated products.'
  },
  duty_free: {
    label: '免稅店',
    context: 'Duty-free context: polished reflective surface under the product, cool clean architectural light, calm premium travel-retail restraint. Convey the travel feeling through material and light only, NOT by adding luggage, boarding passes, aircraft or terminal scenery.'
  },
  limited_stock: {
    label: '限量現貨',
    context: 'Limited-stock context: single tightly-framed hero with dramatic focused spotlight and deep falloff, plenty of dark negative space around it. Convey scarcity through isolation and lighting tension, NOT by adding countdown numbers, badges, stickers or text callouts.'
  },
  daily_supplement: {
    label: '每日保養',
    context: 'Daily-routine context: soft early-morning side light with long gentle shadows, calm uncluttered surface, quiet unhurried everyday stillness. Convey habit and wellbeing through light and emptiness, NOT by adding glasses of water, pills, calendars or lifestyle props.'
  },
  gift_choice: {
    label: '送禮首選',
    context: 'Gifting context: slightly elevated presentation angle, warm soft light with a gentle glow, refined tactile surfaces and generous framing. Convey preciousness through lighting and composition, NOT by adding ribbons, wrapping paper, gift boxes or hands.'
  },

  summer: {
    label: '夏日',
    context: 'Summer season context: hot bright daylight, refreshing cool elements, outdoor or near-window setting, light fabric and glass textures.'
  },
  winter_cozy: {
    label: '冬日溫暖',
    context: 'Winter cozy context: warm indoor setting, soft yellow tungsten light, knit blanket textures, hot beverage prop, condensation on window.'
  },
  festive_cny: {
    label: '農曆新年',
    context: 'Lunar New Year festive context: subtle red and gold accent elements, hint of plum blossom or auspicious decoration in background bokeh, warm celebratory atmosphere — but keep it tasteful, NOT loud or kitschy.'
  },
  back_to_school: {
    label: '開學季',
    context: 'Back-to-school context: study desk setting, books and stationery as props, fresh autumn morning light, optimistic productive mood.'
  },
  unboxing: {
    label: '開箱時刻',
    context: 'Unboxing moment context: brand box and tissue paper visible, anticipation atmosphere, hands-in-frame interaction, the product just revealed.'
  },
  daily_use: {
    label: '日常使用',
    context: 'Everyday-use context: the product naturally integrated into a real daily scene (bedroom, kitchen, living room, work desk), no staged feel.'
  },
  promo_sale: {
    label: '限時促銷',
    context: 'Promotional sale context: include a small price tag or "限時優惠 EARLY BIRD" badge, clear call-to-action visual emphasis, but keep the design refined NOT garish.'
  },
  gift_giving: {
    label: '送禮場合',
    context: 'Gift-giving context: ribbon, wrapping paper, small card, two-hands-presenting gesture, intimate warm-toned scene.'
  },
  year_end_sale: {
    label: '年終特賣',
    context: 'Year-end mega sale context: bold festive red and gold sale energy, a clear "年終特賣 / YEAR-END SALE" badge, percentage-off price tags, abundant celebratory atmosphere with strong urgency — keep it punchy but still structured, not messy.'
  },
  double11: {
    label: '雙11',
    context: 'Double 11 shopping-festival context: high-energy e-commerce sale mood, vivid red and magenta, large "11.11" numerals, countdown and price-slash badges, bold urgent call-to-action — loud but clean composition.'
  },

  // ★ 2026-08-12 節慶檔期擴充第二批(index.html 的按鈕早就有了,這裡是漏掉的定義)
  //   ⚠️ key 必須與 index.html 的 data-context / setContext(this,'xxx') 完全一致,
  //      查不到 key 時 buildPosterPrompt 會靜靜退回 none —— 客戶按了沒反應而且不報錯。
  valentines: {
    label: '情人節',
    context: "Valentine's Day context: romantic soft blush and rose tones, candlelight or warm window glow, a pair of something (two glasses, two hands) to suggest togetherness, scattered petals or a satin ribbon, intimate close atmosphere — keep it tasteful and refined, NOT loud or kitschy."
  },
  zhongyuan_pudu: {
    label: '中元普渡',
    context: 'Zhongyuan Ghost Festival (中元普渡) offering context: traditional Taiwanese offering-table setting, red table cloth, stacked cartons and abundant bulk packages suggesting generous bulk-buy volume, warm temple-lantern light, incense smoke haze in the far background bokeh, respectful traditional folk atmosphere — keep it tasteful and orderly, NOT loud or kitschy.'
  },
  mid_autumn: {
    label: '中秋節',
    context: 'Mid-Autumn Festival context: warm evening outdoor gathering mood, large soft full moon in the night sky bokeh, warm amber lantern glow, a pomelo or mooncake as a quiet supporting prop, wooden table and gentle grill warmth — keep it tasteful and restrained, NOT loud or kitschy.'
  },
  national_day: {
    label: '國慶日',
    context: 'National Day celebration context: festive national-holiday mood, crisp blue white and red accent tones, fireworks bokeh in the night sky, celebratory but composed atmosphere, clean modern civic feel — keep it tasteful and dignified, NOT loud or kitschy.'
  },
  halloween: {
    label: '萬聖節',
    context: 'Halloween context: playful mischievous mood, deep purple and burnt orange palette, a small pumpkin and candle glow as props, subtle spider-web or bat silhouette in the background bokeh, warm low-key lighting — playful and stylish, NOT gory, NOT loud or kitschy.'
  },
  black_friday: {
    label: '黑色星期五',
    context: 'Black Friday context: high-contrast matte black background, bold white or neon sale typography, minimal props, sharp directional spotlight on the product, percentage-off badge, strong urgency — dramatic and premium, NOT cluttered or kitschy.'
  },
  double12: {
    label: '雙12',
    context: 'Double 12 shopping-festival context: year-end e-commerce restock mood, warm orange and gold energy, large "12.12" numerals, last-chance and price-slash badges, abundant stacked-inventory feel — punchy but structured, NOT messy or kitschy.'
  },
  christmas: {
    label: '聖誕節',
    context: 'Christmas context: cosy winter celebration mood, pine sprig and warm fairy-light bokeh, deep green red and gold accents, knit and wool textures, warm tungsten indoor light, a wrapped gift as a quiet supporting prop — warm and refined, NOT loud or kitschy.'
  },
  nye_countdown: {
    label: '跨年倒數',
    context: 'New Year countdown context: midnight celebration mood, deep navy night with city skyline bokeh, fireworks light streaks, champagne-gold highlights, countdown numerals as a graphic accent, cool-to-warm contrast — energetic and elegant, NOT loud or kitschy.'
  },
  weiya: {
    label: '尾牙',
    context: 'Weiya year-end company banquet context: generous celebratory feast mood, round banquet table setting, warm red and gold tones, abundant hearty portions, lucky-draw and reward energy in the background bokeh, convivial gathering warmth — abundant but composed, NOT loud or kitschy.'
  },
  brand_anniversary: {
    label: '品牌周年慶',
    context: 'Brand anniversary context: premium celebration mood, an anniversary ribbon or seal badge as a graphic accent, champagne gold and deep brand-toned palette, restrained confetti or light-ray highlight, product presented as the hero on a pedestal-like surface — celebratory and premium, NOT loud or kitschy.'
  }
};


// ═══════════════════════════════════════════════════════════════════════
//  v10.2 狀態
// ═══════════════════════════════════════════════════════════════════════
let AM = { w:1080, h:1080, scriptIdx:null };

// 🆕 v11.7 廣告圖尺寸選項(單選,選什麼生什麼,各扣一次點)。第一個=預設正方。
//   FAL gpt-image-2 限制:邊長16倍數、比例<=3:1、總像素65萬~830萬。
const AD_SIZES = [
  { key:'square',       label:'正方形 · 廣告投放 · 1080×1080',        w:1088, h:1088, fal:{width:1088,height:1088} },
  { key:'ig_portrait',  label:'IG貼文直式 · 1080×1350 · 4:5',          w:1088, h:1360, fal:{width:1088,height:1360} },
  { key:'portrait_3_4', label:'直式3:4 · 1248×1664 · 電商/印刷',        w:1248, h:1664, fal:{width:1248,height:1664} },
  { key:'reels',        label:'限動REELS · 1080×1920 · 9:16',           w:1088, h:1920, fal:{width:1088,height:1920} },
  { key:'fb_landscape', label:'FB橫式 · 1200×630 · 1.9:1',              w:1200, h:624,  fal:{width:1200,height:624} },
  { key:'landscape',    label:'橫式 · 1920×1080 · 16:9',                w:1920, h:1088, fal:{width:1920,height:1088} },
  { key:'poster_a4',    label:'實體海報A4 · 2416×3424 · 300dpi印刷',    w:2416, h:3424, fal:{width:2416,height:3424} },
];
let SELECTED_AD_SIZE = 'square';   // 預設正方;沒選就是這個
function onSelAdSize(v){ SELECTED_AD_SIZE = v; _syncAdPreviewLabel(); }
// 🩹 2026-09-07 預覽標籤原本寫死「預覽 1080×1080」,選了別的尺寸也不會變 → 客戶以為沒生效。
function _syncAdPreviewLabel(){
  try {
    var lbl = document.getElementById('previewLabel');
    if (!lbl) return;
    if (/影片預覽/.test(lbl.textContent || '')) return;   // 影片預覽中不要蓋掉
    var s = _adSize();
    lbl.textContent = '預覽 ' + s.w + '×' + s.h;
  } catch (e) {}
}
document.addEventListener('DOMContentLoaded', function(){ setTimeout(_syncAdPreviewLabel, 300); });
// 🩹 2026-09-06 尺寸修正:不要相信 SELECTED_AD_SIZE,直接讀下拉選單當下顯示的值。
//   病灶:瀏覽器重新整理後會自動把 <select> 還原成上次選的那一項,
//   但「還原」不會觸發 onchange → 程式裡的 SELECTED_AD_SIZE 還停在舊值/預設。
//   結果:畫面顯示限動REELS、程式卻用正方去裁切+算錢 = 永遠慢一步。
//   修法:以畫面為準(所見即所得),讀不到才退回變數。
function _adSize(){ var _v = (document.getElementById('gptAdSize')||{}).value || SELECTED_AD_SIZE; return AD_SIZES.find(x=>x.key===_v) || AD_SIZES[0]; }
// 💰 2026-09-06 廣告圖點數 = 按尺寸算(這段公式必須跟 Worker 的 _posterCost 一模一樣)
//   為什麼要在前端也算一次:畫面上的「樂觀扣點」原本寫死 240,
//   但後端其實照尺寸收(限動 430、A4 1700…)→ 客戶按下去看到只掉 240,
//   重整後才發現掉更多 = 會被當成系統偷吃點數。
//   ⚠️ 這裡只負責「畫面顯示」。真正的扣款永遠以 Worker 為準,前端算錯也不影響金流。
//   ⚠️ 之後如果調價,兩邊要一起改(Worker 的 _posterCost 與這裡)。
const AD_BASE_PX = 1080 * 1080, AD_BASE_COST = 240;
function _adPx(fal){
  if (fal && typeof fal === 'object'){
    var w = Number(fal.width || 0), h = Number(fal.height || 0);
    if (w > 0 && h > 0) return w * h;
  }
  var MAP = {
    'square': 1024*1024, 'square_hd': 1080*1080,
    'portrait_4_3': 1080*1440, 'portrait_16_9': 1080*1920,
    'landscape_4_3': 1440*1080, 'landscape_16_9': 1920*1080
  };
  return MAP[String(fal || '')] || AD_BASE_PX;
}
function _adCost(){
  var raw = AD_BASE_COST * _adPx(_adSize().fal) / AD_BASE_PX;
  return Math.min(Math.max(Math.round(raw / 5) * 5, 60), 3000);
}
let PR_BG_IMG  = null;
// 🆕 2026-08-08:預設模式改「懶人 AI 廣告圖」。
//   實務上使用者一進來就是要用這個,情境生成／真人試穿已在 index.html 隱藏
//   (只是 display:none,沒有刪掉 —— 之後有更強的 AI 再打開)。
let PR_MODE    = 'gpt_poster';
let TEXT_ALIGN = 'left';
let TEXT_FONT  = 'bold';
let CANVAS_TAINTED = false;
let LAST_BLOB_SIZE = 0;

// 🪜 2026-08-18:預設「不選」。
//   舊行為:①排版預先選好「極簡海報」、②設計風格預先選好「不調味」,
//   畫面上兩顆是亮的 → 客戶認為「我已經選好了」,但漸進展開要等他「點一下」
//   才會觸發,結果卡在原地不知道為什麼下一區不出來。
//   新行為:一律不預選,客戶自己點 → 點了才展開下一區。主導權交回客戶手上。
//   ⚠️ 空字串代表「還沒選」,底下 900/1000 附近的重繪要照這個判斷,
//     不能無條件把按鈕點亮,否則切換品牌時預設又會亮回來。
let SELECTED_LAYOUT  = '';
let SELECTED_FLAVOR  = '';
let SELECTED_CONTEXT = '';       // ③ 也不預選 ——「選無」本身就是一種選擇,要客戶自己按
let SELECTED_INSPIRATION = null;
let LAST_POSTER_URL = null;
//  🩹 2026-11-08 RA 實測:換了商品照之後,「已生成 · 再做一支」還是拿【上一張廣告圖】去做影片
//   (影片的 [Image1] 是舊廣告圖、商品參考卻是新照片 → 兩個商品混在一起)。
//   → 記住這張廣告圖是用哪張商品照做的;照片換了就把變影片按鈕收起來,要先重新生成廣告圖。
let LAST_POSTER_PHOTO = null;
function _posterIsStale() {
  if (!LAST_POSTER_URL || !LAST_POSTER_PHOTO) return false;
  const cur = (window.S && window.S.selPhoto !== null && window.S.photos) ? window.S.photos[window.S.selPhoto] : null;
  return cur !== LAST_POSTER_PHOTO;
}
function _dropStalePoster() {
  if (!_posterIsStale()) return false;
  LAST_POSTER_URL = null; LAST_POSTER_PHOTO = null;
  const b = document.getElementById('posterToVideoBtn');
  if (b) { b.style.display = 'none'; b.disabled = false; b.textContent = '變 5 秒影片'; }
  return true;
}
//  按鈕被按下的那一刻再檢查一次(比任何別的程式先攔下來)
document.addEventListener('click', function (e) {
  const b = e.target && e.target.closest && e.target.closest('#posterToVideoBtn');
  if (!b || !_dropStalePoster()) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (typeof setPrStatus === 'function') setPrStatus('⚠️ 商品照換了,請先用這張照片重新生成廣告圖,再做影片', 'var(--red)');
}, true);

const BLACK_IMAGE_THRESHOLD = 30000;


// ★ v10.5:從 worker 拿 GAS brand_packs
let _BRAND_PACKS_GAS_LOADED = false;
let _BRAND_PACKS_GAS_LOADING = false;
async function fetchAndMergeBrandPacksFromGAS() {
  if (_BRAND_PACKS_GAS_LOADED || _BRAND_PACKS_GAS_LOADING) return;
  _BRAND_PACKS_GAS_LOADING = true;
  try {
    // 🚚 2026-08-13:改直接向 kol-proxy 要 brand_packs(D1 正本)。
    //
    //  舊路繞了一大圈:admaker → photoroom-proxy(gas_brand_packs_fetch)
    //                 → GAS getBrandPacks → GAS 的 brand_packs 分頁。
    //  但那張分頁早就退休、正本搬到 D1 了 → 整條鏈回空 →
    //  程式碼很客氣地「維持內建預設」→ 於是後台改品牌包永遠不生效,
    //  而且畫面看起來一切正常,只有 console 一行黃字。這是最難查的那種。
    //
    //  ⚠️ 不改 photoroom-proxy 去打 kol-proxy:同帳號的 Worker 之間
    //     用公開網址互打會撞 Cloudflare 1042,要另外設 Service Binding。
    //     由瀏覽器直接打 kol-proxy 沒這問題,零設定、少一跳、更快。
    //  ⚠️ 這裡打的是 KOL_WORKER_URL,不是 CF_WORKER_URL(廣告圖那台)。
    //     2026-08-11 的 brand_logo 就是打錯台才回「未知的 action」。
    const _bpUrl = (typeof KOL_WORKER_URL !== 'undefined' && KOL_WORKER_URL)
      ? KOL_WORKER_URL : 'https://kol-proxy.calm-sunset-6b66.workers.dev';
    const resp = await fetch(_bpUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'gas_cached', password: GAS_PASSWORD, gasAction: 'getBrandPacks', gasParams: {} }),
    });
    const data = await resp.json();
    if (!data.ok) {
      console.warn('[brand_packs] 載入失敗:', data.error, '— 維持使用內建預設');
      return;
    }
    if (!Array.isArray(data.packs) || data.packs.length === 0) {
      console.log('[v10.5] GAS 回傳空 brand_packs,維持內建預設');
      return;
    }

    if (typeof registerBrandPackColors === 'function') {
      registerBrandPackColors(data.packs);
    } else {
      console.warn('[v10.5] registerBrandPackColors 函式不存在,CMAP 不會被更新。請確認 config.js 已升級到 v10.5');
    }

    const merged = { ...BRAND_STYLE_PACKS };
    for (const p of data.packs) {
      if (!p.pack_key) continue;
      const dnaLines = [
        `BRAND VISUAL DNA — ${p.label || p.pack_key}:`,
        p.primary_color     ? `- Primary brand color: ${p.primary_color}` : '',
        p.secondary_palette ? `- Secondary palette: ${p.secondary_palette}` : '',
        p.typography        ? `- Typography: ${p.typography}` : '',
        p.photography_style ? `- Photography style: ${p.photography_style}` : '',
        p.mood              ? `- Mood: ${p.mood}` : '',
        p.decorative_elements ? `- Decorative elements: ${p.decorative_elements}` : '',
        p.scenes            ? `- Background scenes: ${p.scenes}` : '',
        p.composition_habit ? `- Composition habit: ${p.composition_habit}` : '',
        p.avoid             ? `- AVOID: ${p.avoid}` : '',
      ].filter(Boolean);

      merged[p.pack_key] = {
        matchKeywords: Array.isArray(p.matchKeywords) ? p.matchKeywords : [],
        label: p.label || p.pack_key,
        dna: dnaLines.join('\n') + '\n',
        _source: 'gas',
      };
    }
    BRAND_STYLE_PACKS = merged;
    _BRAND_PACKS_GAS_LOADED = true;

    const gasCount = data.packs.length;
    const totalCount = Object.keys(BRAND_STYLE_PACKS).length;
    console.log(`[v10.5] ✅ 已從 GAS 載入 ${gasCount} 個品牌包,當前總計 ${totalCount} 個 (含 default_clean)`);
    if (data.cached) console.log(`[v10.5] (worker cache hit, age=${data.cache_age_sec}s)`);

    try { updateBrandPackBadge(); } catch(_) {}
  } catch (e) {
    console.warn('[v10.5] GAS brand packs 載入錯誤:', e.message, '— 維持使用內建預設');
  } finally {
    _BRAND_PACKS_GAS_LOADING = false;
  }
}


function detectBrandPack() {
  const brand = window.BRANDS?.find(b => b.id === window.S?.brandId);
  if (!brand) return BRAND_STYLE_PACKS.default_clean;
  const haystack = `${brand.id || ''} ${brand.name || ''} ${brand.label || ''}`.toLowerCase().trim();
  if (!haystack) return BRAND_STYLE_PACKS.default_clean;

  const matchPairs = [];
  for (const [key, pack] of Object.entries(BRAND_STYLE_PACKS)) {
    if (key === 'default_clean') continue;
    for (const kw of pack.matchKeywords) {
      matchPairs.push({ pack, keyword: kw.toLowerCase() });
    }
  }
  matchPairs.sort((a, b) => b.keyword.length - a.keyword.length);

  const isChinese = (s) => /[\u4e00-\u9fff]/.test(s);

  for (const { pack, keyword } of matchPairs) {
    let hit = false;
    if (isChinese(keyword)) {
      hit = haystack.includes(keyword);
    } else {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      hit = regex.test(haystack);
    }
    if (hit) {
      console.log('[v10.2.1] 命中品牌包:', pack.label, '(關鍵字:', keyword, '· haystack:', haystack, ')');
      return pack;
    }
  }
  console.log('[v10.2.1] 未命中任何品牌包,走 default_clean (haystack:', haystack, ')');
  return BRAND_STYLE_PACKS.default_clean;
}


// ═══════════════════════════════════════════════════════════════════════
//  v9.x 原樣保留
// ═══════════════════════════════════════════════════════════════════════
function openAdMaker(idx) {
  PR_BG_IMG = null; PR_MODE = 'gpt_poster';   // 🆕 2026-08-08:開啟編輯器就是懶人模式
  CANVAS_TAINTED = false;
  setPrStatus('', '');

  fetchAndMergeBrandPacksFromGAS();

  document.querySelectorAll('.pr-mode-btn').forEach(b => b.classList.remove('on'));
  // 🆕 2026-08-08:亮起「懶人 AI 廣告圖」那顆,不再是第一顆(第一顆已隱藏)。
  //   用 id 找,找不到才退回第一顆 → index.html 還沒更新也不會壞。
  (document.getElementById('prModeGpt') || document.querySelector('.pr-mode-btn'))?.classList.add('on');
  ['prSceneSection','prVirtualSection'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';        // 🆕 兩個舊模式的設定區一律收起
  });
  const gpt = document.getElementById('prGptPosterSection');
  if (gpt) gpt.style.display = 'block';       // 🆕 直接展開懶人模式的設定區
  // 懶人模式的預設選取狀態(照抄 setPrMode 的 gpt_poster 分支)
  if (typeof updateBrandPackBadge === 'function') updateBrandPackBadge();
  _syncSteps();   // 🪜 下拉版:值與展開狀態一次同步

  let initialTitle = '';
  if (idx === -1 || idx == null || !window.S.scripts?.[idx]) {
    AM.scriptIdx = -1;
  } else {
    const s = window.S.scripts[idx];
    AM.scriptIdx = idx;
    initialTitle = s.hook?.script || '';
  }

  // 🆕 2026-08-08:amTitle 已從 index.html 移除(手動打字跟「懶人」定位相反)。
  //   ⚠️ 這行原本沒有 ?. —— 元素不在就會噴 null,整個編輯器打不開。
  //   保留賦值是為了「哪天想把輸入框加回來」時不用再改這裡。
  const _amTitleEl = document.getElementById('amTitle');
  if (_amTitleEl) _amTitleEl.value = initialTitle;
  document.getElementById('prCustomPrompt').value = '';
  renderAmPhotoRow();
  updateBrandPackBadge();
  document.getElementById('adMakerModal').style.display = 'block';
  if (typeof setVisionStage === 'function') setVisionStage(2);
  renderAdCanvas();
}

function closeAdMaker() {
  document.getElementById('adMakerModal').style.display = 'none';
  if (typeof setVisionStage === 'function') setVisionStage(1);
}

function renderAmPhotoRow() {
  const row = document.getElementById('amPhotoThumbRow');
  const nameEl = document.getElementById('amPhotoName');
  if (!row) return;
  if (!window.S.photos.length) {
    row.innerHTML = '<span style="font-size:10px;color:var(--t3);">請先到右側抓取照片</span>';
    if (nameEl) nameEl.textContent = '⚠️ 尚未選擇';
    return;
  }
  row.innerHTML = window.S.photos.map((f, i) => {
    const isSelected = window.S.selPhoto === i;
    const thumb = f.src || f.thumb;
    const imgHtml = thumb
      ? `<img src="${thumb}" style="width:100%;height:100%;object-fit:contain;border-radius:3px;">`
      : '<span style="font-size:16px;"></span>';
    return `<div onclick="selectPhotoInAM(${i})" title="${f.name}"
      style="width:36px;height:36px;border-radius:5px;overflow:hidden;flex-shrink:0;cursor:pointer;
             border:2px solid ${isSelected?'#C9A665':'rgba(255,255,255,0.1)'};background:var(--bg4);
             display:flex;align-items:center;justify-content:center;">${imgHtml}</div>`;
  }).join('');
  if (nameEl) nameEl.textContent = window.S.selPhoto !== null
    ? ('✅ ' + window.S.photos[window.S.selPhoto].name)
    : '← 點選上方照片';
}

function selectPhotoInAM(i) {
  try { if (window.ProductSlots && window.ProductSlots.assign(i)) return; } catch (e) {} /* 🗂 2026-12-13 剛點過槽 → 這張落進那一格,不動主圖 */ window.S.selPhoto = i; PR_BG_IMG = null;
  CANVAS_TAINTED = false;
  renderAmPhotoRow(); renderAssets(); renderAdCanvas();
}

function onMdPhotoSelected(input) {
  const file = input.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => {
      const MAX = 1500;
      let w = img.width, h = img.height;
      if (w > MAX || h > MAX) {
        if (w > h) { h = Math.round(h*MAX/w); w = MAX; }
        else { w = Math.round(w*MAX/h); h = MAX; }
      }
      const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const mdImg = document.getElementById('mdPhotoImg');
      const placeholder = document.getElementById('mdPhotoPlaceholder');
      if (mdImg) { mdImg.src = canvas.toDataURL('image/jpeg',0.85); mdImg.style.display = 'block'; }
      if (placeholder) placeholder.style.display = 'none';
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function setPrMode(btn, mode) {
  document.querySelectorAll('.pr-mode-btn').forEach(b => b.classList.remove('on'));
  btn.classList.add('on'); PR_MODE = mode;
  document.getElementById('prSceneSection').style.display     = mode === 'product_shot' ? 'block' : 'none';
  document.getElementById('prVirtualSection').style.display   = mode === 'kling_tryon'  ? 'block' : 'none';
  const gpt = document.getElementById('prGptPosterSection');
  if (gpt) gpt.style.display = mode === 'gpt_poster' ? 'block' : 'none';

  if (mode !== 'gpt_poster') {
    SELECTED_INSPIRATION = null;
    document.querySelectorAll('.insp-btn').forEach(b => b.classList.remove('on'));
    // 🪜 下拉版:離開廣告圖模式時把三步清空,回來時是乾淨狀態(客戶重新自己選)
    SELECTED_PRODTYPE = ''; SELECTED_LAYOUT = ''; SELECTED_FLAVOR = ''; SELECTED_CONTEXT = '';
    _syncSteps();
  }
  if (mode === 'gpt_poster') {
    updateBrandPackBadge();
    _syncSteps();   // 🪜 下拉版:值與展開狀態一次同步
  }
}

function setPrScene(btn, scene) {
  document.querySelectorAll('#prSceneSection .pr-scene-btn').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  document.getElementById('prSceneSection').dataset.scene = scene;
}

function setTextAlign(align, btn) {
  TEXT_ALIGN = align;
  ['alignLeft','alignCenter','alignRight'].forEach(id => document.getElementById(id)?.classList.remove('on'));
  btn.classList.add('on'); renderAdCanvas();
}

function setTextFont(fontKey, btn) {
  TEXT_FONT = fontKey;
  ['fontBold','fontSerif','fontLight','fontScript'].forEach(id => document.getElementById(id)?.classList.remove('on'));
  btn.classList.add('on');
  renderAdCanvas();
}

function getFontStyle() {
  switch(TEXT_FONT) {
    case 'serif':
      return { family: "'Playfair Display', 'Cormorant Garamond', 'Noto Serif TC', serif", weight: 500, letterSpacing: 0.02 };
    case 'light':
      return { family: "'Inter', 'Noto Sans TC', sans-serif", weight: 300, letterSpacing: 0.05 };
    case 'script':
      return { family: "'Caveat', 'Noto Serif TC', cursive", weight: 700, letterSpacing: 0 };
    case 'bold':
    default:
      return { family: "'Noto Sans TC', sans-serif", weight: 900, letterSpacing: 0 };
  }
}

function setPrStatus(msg, color) {
  const el = document.getElementById('prStatus');
  if (el) { el.textContent = msg; el.style.color = color || 'var(--t3)'; }
}

function startProgress(totalMs) {
  const prBar  = document.getElementById('prProgBar');
  const prFill = document.getElementById('prProgFill');
  const prPct  = document.getElementById('prPct');
  if (prBar) prBar.style.display = 'block';
  let pctVal = 0;
  let tailIdx = 0;
  // ⏱ 2026-08-18:末段體驗修正。
  //   舊行為:到 90% 直接 return —— 進度條不動、百分比不動、連文字都停住,
  //   客戶看到的就是「卡死」。而實際出圖要 3 分鐘,末段停留最久,
  //   剛好是最焦慮、最容易讓人關掉分頁的那一段。
  //   新行為:90% 後改成極慢爬升(封頂 99%),文字輪播「渲染中/即將完成」,
  //   讓客戶知道還在跑。★ 永遠不到 100% —— 100% 只有真的拿到圖才給。
  const msgs = ['上傳商品照...', '生成場景...', '光影融合...', '構圖排版...'];
  const tail = ['最後渲染中...', '即將完成,請稍候...', '正在輸出高解析圖...', '快好了,別關視窗...'];
  const interval = setInterval(() => {
    if (pctVal < 90) {
      pctVal = Math.min(90, pctVal + (pctVal < 30 ? 2.2 : pctVal < 60 ? 1.4 : 0.8));
      setPrStatus(msgs[Math.min(Math.floor(pctVal / 25), msgs.length - 1)], 'var(--t3)');
    } else {
      // 末段:每一拍只加 0.15%,從 90 爬到 99 約需 60 拍 —— 慢到看得出在動,又不會太早滿
      pctVal = Math.min(99, pctVal + 0.15);
      if (Math.round(pctVal * 100) % 100 < 15) tailIdx++;   // 每爬約 1% 換一句
      setPrStatus(tail[tailIdx % tail.length], 'var(--accent2)');
    }
    if (prFill) prFill.style.width = pctVal + '%';
    if (prPct) prPct.textContent = Math.round(pctVal) + '%';
  }, totalMs / 100);
  return interval;
}

function finishProgress(interval) {
  clearInterval(interval);
  const prBar  = document.getElementById('prProgBar');
  const prFill = document.getElementById('prProgFill');
  const prPct  = document.getElementById('prPct');
  const btn    = document.getElementById('prApplyBtn');
  if (prFill) prFill.style.width = '100%';
  if (prPct) prPct.textContent = '100%';
  setTimeout(() => { if(prBar) prBar.style.display='none'; if(prPct) prPct.textContent=''; }, 2000);
  if (btn) { btn.disabled = false; btn.textContent = '套用 AI 效果'; }
  try { if (typeof refreshBits === 'function') setTimeout(refreshBits, 1500); } catch (_) {}   // 🔒 2027-01-01 完成後也對一次真實點數
}

function failProgress(interval, errMsg) {
  clearInterval(interval);
  const prBar = document.getElementById('prProgBar');
  const prPct = document.getElementById('prPct');
  const btn   = document.getElementById('prApplyBtn');
  if (prBar) prBar.style.display = 'none';
  if (prPct) prPct.textContent = '';
  // 🔒 2027-01-01 失敗後重新跟伺服器對一次點數:Worker 失敗會自動退點,但畫面上先扣的數字以前不會回來(要重新整理才對)
  try { if (typeof refreshBits === 'function') { setTimeout(refreshBits, 1500); setTimeout(refreshBits, 5000); } } catch (_) {}
  setPrStatus('❌ ' + errMsg, 'var(--red)');
  if (btn) { btn.disabled = false; btn.textContent = '套用 AI 效果'; }
}

// 各動作扣點對照(對齊 V2/PDF;前端樂觀扣,後端 Worker 真扣)
const _BITS_COST = {
  gpt_poster_edit_submit: 240,    // 廣告圖
  flux_kontext_submit: 60,        // 換場景
  kling_tryon_submit: 120,        // 試穿
  kling_poster_video_submit: 960  // 影片(5秒 Kling)
};
async function callWorker(params) {
  // 💰 廣告圖不再用寫死的 240,改照使用者選的尺寸算(與 Worker 同一套公式)
  const _cost = (params.action === 'gpt_poster_edit_submit')
    ? _adCost()
    : (_BITS_COST[params.action] || 0);
  const _email = (typeof _userEmail !== 'undefined' && _userEmail) ? _userEmail : (localStorage.getItem('bs_sso_email') || '');
  if (_cost > 0 && typeof bumpBitsDisplay === 'function') bumpBitsDisplay(-_cost);   // 樂觀扣點
  let j;
  try {
    const resp = await fetch(CF_WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, email: _email, password: GAS_PASSWORD })
    });
    j = await resp.json();
  } catch (e) {
    // 🔒 2027-01-01 連線斷掉或伺服器回了不是 JSON:先扣的數字要跟伺服器對回來
    try { if (_cost > 0 && typeof refreshBits === 'function') setTimeout(refreshBits, 1500); } catch (_) {}
    throw e;
  }
  if (_cost > 0 && j && j.error === 'INSUFFICIENT_BITS') {
    if (typeof bumpBitsDisplay === 'function') bumpBitsDisplay(_cost);  // 不足→退回
    showInsufficientBits(_cost);
  }
  return j;
}

// 💎 2026-08-10 改版:點數不足 = 最重要的轉換時刻,不能用瀏覽器原生 confirm 打發。
//   舊版三個問題:
//     ① 沒說「你還有多少、還差多少」—— 客戶不知道離門檻多遠,沒有行動動機
//     ② 瀏覽器原生視窗長得像錯誤警告(還會顯示網址),不像升級邀請
//     ③ 沒訂閱的人被導去「儲值」→ 進補給包又被擋(訂閱專屬)→ 二次挫折
//   新版:查真實餘額 → 算出差額 → 依「有沒有訂閱」給不同出口。
async function showInsufficientBits(cost) {
  let bal = null, sub = null;
  try {
    const email = localStorage.getItem('bs_sso_email') || '';
    let b = (typeof authCachedGet === 'function') ? await authCachedGet('getBits', { email }) : null;
    if (b && b.ok) {
      bal = Number(b.balance || 0);
      sub = (b.subActive === true) || (b.subActive === undefined && Number(b.monthlyBits) > 0);
    }
  } catch (_) {}

  const need = Number(cost) || 0;
  const gap = (bal === null) ? null : Math.max(0, need - bal);
  // 沒訂閱 → 直接帶去方案頁(補給包是訂閱專屬,導去那裡只會再被擋一次)
  const toPlans = (sub === false);

  const old = document.getElementById('bitsLowMask'); if (old) old.remove();
  const mask = document.createElement('div');
  mask.id = 'bitsLowMask';
  mask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;';
  mask.innerHTML =
    '<div style="background:#16161d;border:1px solid #2e2e3a;border-radius:16px;max-width:440px;width:100%;padding:26px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.6);">'
    + '<div style="font-size:38px;margin-bottom:10px;">⚡</div>'
    + '<div style="font-size:18px;font-weight:900;color:#fff;margin-bottom:14px;">能量不夠,這次沒有扣款</div>'
    + '<div style="background:rgba(255,255,255,.05);border-radius:12px;padding:14px;margin-bottom:16px;font-family:var(--font-mono,monospace);">'
      + '<div style="display:flex;justify-content:space-between;font-size:13px;color:rgba(255,255,255,.75);margin-bottom:6px;"><span>這次需要</span><span style="color:#fff;font-weight:700;">' + need.toLocaleString() + ' 點</span></div>'
      + (bal !== null ? '<div style="display:flex;justify-content:space-between;font-size:13px;color:rgba(255,255,255,.75);margin-bottom:6px;"><span>目前剩餘</span><span style="color:#fff;font-weight:700;">' + bal.toLocaleString() + ' 點</span></div>' : '')
      + (gap !== null ? '<div style="display:flex;justify-content:space-between;font-size:13px;color:#ffb454;border-top:1px solid rgba(255,255,255,.08);padding-top:6px;margin-top:6px;"><span>還差</span><span style="font-weight:900;">' + gap.toLocaleString() + ' 點</span></div>' : '')
    + '</div>'
    + '<div style="font-size:13px;color:rgba(255,255,255,.6);line-height:1.8;margin-bottom:20px;">'
      + (toPlans
          ? '訂閱方案每月自動補滿能量,還能加購補給包。<br>你剛剛的操作沒有扣款,也沒有產出。'
          : '你的能量用完了,可以加購補給包立即補充。<br>你剛剛的操作沒有扣款,也沒有產出。')
    + '</div>'
    + '<div style="display:flex;gap:10px;">'
      + '<button id="bitsLowCancel" style="flex:1;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.15);background:none;color:rgba(255,255,255,.6);font-size:14px;cursor:pointer;">稍後再說</button>'
      + '<button id="bitsLowGo" style="flex:2;padding:12px;border:none;border-radius:10px;background:linear-gradient(135deg,#7C6DFA,#FA6D9B);color:#fff;font-weight:800;font-size:14px;cursor:pointer;">'
        + (toPlans ? '看訂閱方案 →' : '去加購補給包 →') + '</button>'
    + '</div></div>';
  document.body.appendChild(mask);
  const close = () => mask.remove();
  document.getElementById('bitsLowCancel').onclick = close;
  mask.onclick = (e) => { if (e.target === mask) close(); };
  document.getElementById('bitsLowGo').onclick = () => {
    close();
    if (toPlans) { location.href = 'plans.html'; return; }
    if (typeof openBitsShop === 'function') openBitsShop();
    else location.href = 'plans.html';
  };
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function uploadToFal(base64) {
  const match = base64.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!match) throw new Error('base64 格式錯誤');
  const mimeType = match[1];
  const urlData = await callWorker({ action: 'fal_get_upload_url', mimeType });
  if (!urlData.ok) throw new Error('取得上傳URL失敗: ' + (urlData.error || ''));
  const binaryStr = atob(match[2]);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);
  const putResp = await fetch(urlData.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': mimeType },
    body: bytes
  });
  if (!putResp.ok) throw new Error('圖片上傳失敗: ' + putResp.status);
  return urlData.fileUrl;
}

async function pollUntilDone(requestId, endpoint, maxMs = 300000, responseUrl = null, statusUrl = null) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    await sleep(5000);
    try {
      const pollData = await callWorker({ action:'fal_poll', requestId, endpoint, responseUrl, statusUrl });
      if (pollData.status === 'COMPLETED') return pollData;
      if (pollData.status === 'FAILED') return { status:'FAILED', error: pollData.error || '任務失敗' };
      // 🆕 進度條由 startProgress 單一驅動,這裡不再寫(避免兩套搶 → 跳來跳去)
    } catch(e) {
      console.warn('poll 單次失敗,繼續:', e.message);
    }
  }
  return { status:'TIMEOUT' };
}

async function submitFluxAndCheckBlob(scenePrompt, paddedBase64) {
  const imageUrl = await uploadToFal(paddedBase64);

  const submitData = await callWorker({
    action: 'flux_kontext_submit',
    imageUrl,
    prompt: scenePrompt
  });
  if (!submitData.ok) throw new Error(submitData.error || '提交失敗');

  const result = await pollUntilDone(submitData.requestId, submitData.endpoint, 120000, submitData.responseUrl, submitData.statusUrl);

  if (result.status === 'TIMEOUT' || result.status === 'FAILED') {
    throw new Error(result.error || '生成失敗');
  }

  const falUrl = result.imageBase64 || result.imageUrl;
  if (!falUrl) throw new Error('未回傳圖片資料');

  if (falUrl.startsWith('data:')) {
    return { ok: true, imageUrl: falUrl, blobSize: 0 };
  }

  try {
    const resp = await fetch(falUrl, { mode: 'cors' });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const blob = await resp.blob();
    console.log('[v10.2] 下載圖片, size:', blob.size, 'type:', blob.type);
    LAST_BLOB_SIZE = blob.size;

    if (blob.size < BLACK_IMAGE_THRESHOLD) {
      console.warn('[v10.2] ⚠️ 偵測到黑圖! size:', blob.size, '< 門檻', BLACK_IMAGE_THRESHOLD);
      return { ok: false, reason: 'BLACK_IMAGE', blobSize: blob.size };
    }

    const blobUrl = URL.createObjectURL(blob);
    return { ok: true, imageUrl: blobUrl, blobSize: blob.size, originalUrl: falUrl };
  } catch(fetchErr) {
    console.warn('[v10.2] fetch 檢查失敗,使用原 URL:', fetchErr.message);
    return { ok: true, imageUrl: falUrl, blobSize: -1 };
  }
}

async function applyPhotoroomBg() {
  const btn = document.getElementById('prApplyBtn');

  if (PR_MODE === 'gpt_poster') {
    // 🪜 2026-08-18:三步檢查必須在「按鈕變成生成中」之前做。
    //   踩過的坑:舊寫法先把按鈕設成 disabled +「生成中」,才進 generateGptPoster()
    //   檢查;一旦被擋下來 return,沒有人把按鈕還原 → 永遠卡在「生成中」,
    //   客戶只能重新整理。原本就有的「請先選照片」等檢查也有同樣問題。
    //   規則:任何會 return 的檢查,都要排在改變 UI 狀態之前。
    if (!_posterStepsReady()) return;
    btn.disabled = true; btn.textContent = '⏳ AI 廣告圖生成中...';
    try {
      await generateGptPoster();
    } finally {
      // 保險:不論成功失敗,按鈕一定回復可按(finishProgress 也會做,這裡是雙保險)
      if (btn.disabled) { btn.disabled = false; btn.textContent = '套用 AI 效果'; }
    }
    return;
  }

  const photo = window.S.selPhoto !== null ? window.S.photos[window.S.selPhoto] : null;
  if (!photo) { setPrStatus('⚠️ 請先選擇照片!', 'var(--red)'); return; }
  setPrStatus('⏳ 載入原圖...', 'var(--t3)');
  await ensureFullRes(photo, true);   // 🆕 改抓 s1600 縮圖:小回應不斷線,1600px 對 1080 海報綽綽有餘(治大 base64 回應斷線)
  const imgSrc = photo.canvasRes || photo.full || photo.hiRes || photo.src || photo.thumb;
  if (!imgSrc) { setPrStatus('⚠️ 照片尚未載入', 'var(--red)'); return; }

  btn.disabled = true; btn.textContent = '⏳ AI 處理中...';

  if (PR_MODE === 'kling_tryon') {
    const interval = startProgress(60000);
    try {
      const blob = await urlToBlob(imgSrc);
      const base64 = await blobToBase64(blob);
      const compressed = await compressImageBase64(base64, 1500, 0.90);
      const mdImg = document.getElementById('mdPhotoImg');
      if (!mdImg || !mdImg.src || mdImg.style.display === 'none') throw new Error('請先上傳 MD 照片!');
      setPrStatus('送出試穿任務...', 'var(--t3)');
      const submitData = await callWorker({
        action: 'kling_tryon_submit',
        humanImageBase64: mdImg.src,
        garmentImageBase64: compressed
      });
      if (!submitData.ok) throw new Error(submitData.error || '提交失敗');
      setPrStatus('⏳ AI 試穿中(約30-90秒)...', 'var(--t3)');
      let result = await pollUntilDone(submitData.requestId, submitData.endpoint, 180000, submitData.responseUrl, submitData.statusUrl);
      if (result.status === 'TIMEOUT') {
        setPrStatus('超時,最後查詢一次...', 'var(--t3)');
        for (let i = 0; i < 3; i++) {
          await sleep(5000);
          result = await callWorker({ action:'fal_poll', requestId: submitData.requestId, endpoint: submitData.endpoint, responseUrl: submitData.responseUrl, statusUrl: submitData.statusUrl });
          if (result.status === 'COMPLETED' && (result.imageUrl || result.imageBase64)) break;
        }
      }
      if (result.status === 'FAILED') throw new Error(result.error || '試穿失敗');
      if (!result.imageUrl && !result.imageBase64) throw new Error('試穿超時,請再試一次');
      PR_BG_IMG = result.imageUrl || result.imageBase64;
      CANVAS_TAINTED = false;
      await renderAdCanvasWithPR();
      finishProgress(interval);
      setPrStatus('✅ MD 試穿完成!', 'var(--mint)');
    } catch(e) { failProgress(interval, e.message); }
    return;
  }

  if (PR_MODE === 'product_shot') {
    const interval = startProgress(30000);
    try {
      const blob = await urlToBlob(imgSrc);
      const base64 = await blobToBase64(blob);
      const paddedBase64 = await padImageTo1080(base64);

      const sceneKey = document.getElementById('prSceneSection')?.dataset?.scene || 'studio_white';
      const customPrompt = document.getElementById('prCustomPrompt')?.value?.trim();
      const scenePrompt = customPrompt || PRODUCT_SCENES[sceneKey] || PRODUCT_SCENES.studio_white;

      setPrStatus('AI 情境生成中...', 'var(--t3)');

      let result = await submitFluxAndCheckBlob(scenePrompt, paddedBase64);

      if (!result.ok && result.reason === 'BLACK_IMAGE') {
        console.warn('[v10.2] 第一次被擋,自動重試中...');
        setPrStatus('內容審查擋下,重試中...', '#E8C878');
        result = await submitFluxAndCheckBlob(scenePrompt, paddedBase64);
      }

      if (!result.ok && result.reason === 'BLACK_IMAGE') {
        console.error('[v10.2] 兩次都被擋,顯示警示');
        finishProgress(interval);
        setPrStatus('⚠️ AI 內容審查擋下,請改用真人試穿或換場景', 'var(--red)');
        showBlackImageWarning(result.blobSize);
        return;
      }

      PR_BG_IMG = result.imageUrl;
      CANVAS_TAINTED = false;
      await renderAdCanvasWithPR();
      finishProgress(interval);

      if (result.blobSize > 0) {
        setPrStatus(`✅ AI 情境生成完成!(${Math.round(result.blobSize/1024)} KB)`, 'var(--mint)');
      } else {
        setPrStatus('✅ AI 情境生成完成!', 'var(--mint)');
      }
    } catch(e) { failProgress(interval, e.message); }
  }
}

function showBlackImageWarning(blobSize) {
  const canvas = document.getElementById('adCanvas');
  if (!canvas) return;
  canvas.width = AM.w; canvas.height = AM.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const grad = ctx.createLinearGradient(0,0,0,AM.h);
  grad.addColorStop(0, '#1A1510');
  grad.addColorStop(1, '#0A0A0B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, AM.w, AM.h);
  ctx.fillStyle = '#C9A665';
  ctx.font = '900 140px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠️', AM.w/2, AM.h/2 - 150);
  ctx.fillStyle = '#FAFAFA';
  ctx.font = '900 44px "Noto Sans TC",sans-serif';
  ctx.fillText('AI 內容審查擋下了這張圖', AM.w/2, AM.h/2 - 50);
  ctx.fillStyle = '#B8B4A8';
  ctx.font = '500 22px "Noto Sans TC",sans-serif';
  const kbSize = blobSize > 0 ? `(回傳 ${Math.round(blobSize/1024)} KB 異常圖)` : '';
  if (kbSize) ctx.fillText(kbSize, AM.w/2, AM.h/2 - 10);
  ctx.fillStyle = '#C9A665';
  ctx.font = '900 26px "Noto Sans TC",sans-serif';
  ctx.fillText('建議改用:', AM.w/2, AM.h/2 + 60);
  ctx.fillStyle = '#E8C878';
  ctx.font = '500 22px "Noto Sans TC",sans-serif';
  const suggestions = [
    ' 改用「AI 真人試穿」(內衣類推薦)',
    ' 換海邊場景: 炎熱夏日/熱帶渡假/沖繩海邊',
    ' 或換一張商品照再試'
  ];
  suggestions.forEach((s, i) => {
    ctx.fillText(s, AM.w/2, AM.h/2 + 110 + i * 42);
  });
  ctx.fillStyle = '#6A6860';
  ctx.font = '400 16px "Noto Sans TC",sans-serif';
  ctx.fillText('已自動重試一次,AI 仍判定此組合為敏感內容', AM.w/2, AM.h - 60);
}

async function loadImageSmart(src) {
  if (src.startsWith('data:') || src.startsWith('blob:')) {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = () => {
        if (img.naturalWidth === 0) reject(new Error('圖片大小為 0'));
        else resolve();
      };
      img.onerror = () => reject(new Error('img 載入失敗'));
      img.src = src;
    });
    return { img, tainted: false };
  }

  try {
    const response = await fetch(src, { mode: 'cors' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const blob = await response.blob();
    if (blob.size < 500) throw new Error('圖片太小');
    const blobUrl = URL.createObjectURL(blob);
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = () => {
        if (img.naturalWidth === 0) {
          URL.revokeObjectURL(blobUrl);
          reject(new Error('naturalWidth 為 0'));
        } else resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        reject(new Error('blob img 載入失敗'));
      };
      img.src = blobUrl;
    });
    return { img, tainted: false, blobUrl };
  } catch(e) {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = () => {
        if (img.naturalWidth === 0) reject(new Error('naturalWidth 為 0'));
        else resolve();
      };
      img.onerror = () => reject(new Error('img 直接載入也失敗'));
      img.src = src;
    });
    return { img, tainted: true };
  }
}

//  🩹 2026-10-25 RA 截圖:換一張商品照後,上面出現新照片、下面還掛著上一支影片(兩個疊在一起)。
//   病:影片預覽是另外塞進畫面的 <video>,畫面切回圖片時沒有人把它拿掉;
//   做新的廣告圖時更糟 —— 圖片區被影片藏起來沒打開,客人看到的還是舊影片。
//   修:任何時候要畫圖片,先清掉影片預覽、把圖片區打開。
function _clearVideoPreview() {
  const v = document.getElementById('adVideoPreview');
  if (v) { try { v.pause(); } catch (e) {} v.remove(); }
  const canvas = document.getElementById('adCanvas');
  if (canvas) canvas.style.display = 'block';
}

async function renderAdCanvas() {
  const canvas = document.getElementById('adCanvas');
  _clearVideoPreview();
  _dropStalePoster();   // 🩹 2026-11-08 換了商品照 → 舊廣告圖不能再拿去做影片
  if (PR_BG_IMG) { await renderAdCanvasWithPR(); return; }
  if (!canvas) return;
  canvas.width = AM.w; canvas.height = AM.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const title = document.getElementById('amTitle')?.value || '';
  const photo = window.S.selPhoto !== null ? window.S.photos[window.S.selPhoto] : null;

  if (photo && (photo.full || photo.src || photo.thumb)) {
    try {
      await ensureFullRes(photo, true);   // 🆕 canvas 用 s1600 縮圖(小、不爆 QUIC、畫 1080 夠;不影響 FAL 原圖)
      const { img, tainted } = await loadImageSmart(photo.canvasRes || photo.full || photo.src || photo.thumb);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, AM.w, AM.h);
      const scale = Math.min(AM.w/img.width, AM.h/img.height);
      ctx.drawImage(img,
        Math.round((AM.w-img.width*scale)/2),
        Math.round((AM.h-img.height*scale)/2),
        img.width*scale, img.height*scale);
      if (tainted) CANVAS_TAINTED = true;
    } catch(e) {
      drawBgFallback(ctx);
    }
  } else {
    drawBgFallback(ctx);
  }
  drawOverlay(ctx, title, getAccentColor());
}

async function renderAdCanvasWithPR() {
  const canvas = document.getElementById('adCanvas');
  if (!canvas) return;
  canvas.width = AM.w; canvas.height = AM.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const title = document.getElementById('amTitle')?.value || '';
  const isTryon = PR_MODE === 'kling_tryon';
  ctx.fillStyle = '#1a1a1a'; ctx.fillRect(0, 0, AM.w, AM.h);

  try {
    const { img, tainted } = await loadImageSmart(PR_BG_IMG);
    if (tainted) CANVAS_TAINTED = true;

    if (isTryon) {
      const scaleCover   = Math.max(AM.w/img.width, AM.h/img.height);
      const scaleContain = Math.min(AM.w/img.width, AM.h/img.height);
      if (1 - scaleContain/scaleCover <= 0.20) {
        ctx.drawImage(img,
          Math.round((AM.w-img.width*scaleCover)/2),
          Math.round((AM.h-img.height*scaleCover)/2),
          img.width*scaleCover, img.height*scaleCover);
      } else {
        ctx.filter = 'blur(18px)';
        ctx.drawImage(img,
          Math.round((AM.w-img.width*scaleCover)/2),
          Math.round((AM.h-img.height*scaleCover)/2),
          img.width*scaleCover, img.height*scaleCover);
        ctx.filter = 'none';
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0,0,AM.w,AM.h);
        ctx.drawImage(img,
          Math.round((AM.w-img.width*scaleContain)/2),
          Math.round((AM.h-img.height*scaleContain)/2),
          img.width*scaleContain, img.height*scaleContain);
      }
    } else {
      const scale = Math.min(AM.w/img.width, AM.h/img.height);
      ctx.drawImage(img,
        Math.round((AM.w-img.width*scale)/2),
        Math.round((AM.h-img.height*scale)/2),
        img.width*scale, img.height*scale);
    }
  } catch(e) {
    console.error('[v10.2] render 失敗:', e.message);
    drawBgFallback(ctx);
    ctx.fillStyle = '#C9A665';
    ctx.font = '900 32px "Noto Sans TC",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠️ 圖片載入失敗', AM.w/2, AM.h/2 - 20);
    ctx.font = '400 20px "Noto Sans TC",sans-serif';
    ctx.fillStyle = '#F0E0D0';
    ctx.fillText('請重新生成或重新整理頁面', AM.w/2, AM.h/2 + 30);
  }

  drawOverlay(ctx, title, getAccentColor());

  // 🏷 2026-08-11:AI 絕不畫 logo,由我們自己把「真的 logo 檔」疊上去(像素級精準)
  await compositeBrandLogo(ctx);
}

/* ═══════════════════════════════════════════════════════════════════════
   🏷 品牌 Logo 疊圖 · v1(2026-08-11)
   為什麼不讓 AI 畫:AI 是「重新想像」不是「複製貼上」,logo 的字會歪、
   比例會跑、圓標會變形。這不是調 prompt 能解決的,是模型本質。
   所以:AI 只生沒有任何品牌標示的乾淨廣告圖,logo 由畫布疊上去。

   自動判斷完全是數學,不是 AI,同一張圖跑一百次結果一樣:
     ① 量四個角落各自的「平均亮度」與「亮度變化幅度」
     ② 變化幅度小 = 那裡是乾淨背景(沒有商品、沒有雜訊)→ 優先選它
     ③ 亮度亮 → 用黑 logo;亮度暗 → 用白 logo
     ④ 四個角都很花 → 在 logo 後面墊一層很淡的柔光底,保證看得見
   ═══════════════════════════════════════════════════════════════════════ */

const LOGO_SIZES  = { small: 0.10, normal: 0.14, large: 0.18 };  // 佔畫面寬度
const LOGO_MARGIN = 0.045;                                        // 離邊比例

// Logo 來源解析,支援三種放法(之後 Drive「🏷 LOGO」→ R2 管線接好會自動填 window.BRAND_LOGOS):
//   A. { white, black } —— 兩個版本,最準,設計師調過的版本原樣使用
//   B. { mono }         —— 只給一個「單色去背 PNG」,程式自己轉黑/白(多數品牌用這個就夠)
//   C. { color }        —— 彩色 logo 原檔,原樣貼上不變色,必要時自動加柔光底保證看得見
// 先測可以用 localStorage 手動指定:
//   localStorage.setItem('bs_logo_ww', JSON.stringify({ mono: 'https://…/logo.png' }))
function getBrandLogoUrls(brandId) {
  brandId = brandId || window.S?.brandId || '';
  if (!brandId) return null;
  const _ok = function (j) { return j && (j.white || j.black || j.mono || j.color); };
  try {
    const ls = localStorage.getItem('bs_logo_' + brandId);
    if (ls) { const j = JSON.parse(ls); if (_ok(j)) return j; }
  } catch (e) {}
  const reg = (window.BRAND_LOGOS || {})[brandId];
  if (_ok(reg)) return reg;
  const brand = (window.BRANDS || []).find(function (b) { return b.id === brandId; });
  if (brand && _ok({ white: brand.logoWhite, black: brand.logoBlack, mono: brand.logoMono, color: brand.logoColor })) {
    return { white: brand.logoWhite, black: brand.logoBlack, mono: brand.logoMono, color: brand.logoColor };
  }
  return null;
}

// 🏷 v4.11:向 Worker 要這個品牌的 logo(Drive「🏷 LOGO」→ R2),抓過就記在記憶體。
//   安靜失敗:抓不到就當作沒有 logo,絕不影響生圖。
window.BRAND_LOGOS = window.BRAND_LOGOS || {};
const _logoFetching = {};
async function loadBrandLogos(brandId, force) {
  brandId = brandId || window.S?.brandId || '';
  if (!brandId) return null;
  if (!force && window.BRAND_LOGOS[brandId] !== undefined) return window.BRAND_LOGOS[brandId];
  if (_logoFetching[brandId]) return _logoFetching[brandId];
  _logoFetching[brandId] = (async function () {
    try {
      // ⚠️ 這裡不能用 callWorker —— 它打的是 CF_WORKER_URL(photoroom-proxy,廣告圖那台)。
      //   brand_logo 住在 kol-proxy(素材/Drive/R2 那台),要打 KOL_WORKER_URL。
      //   2026-08-11 踩過:整批品牌回「未知的 action: brand_logo」就是打錯台。
      const _wurl = (typeof KOL_WORKER_URL !== 'undefined' && KOL_WORKER_URL)
        ? KOL_WORKER_URL : 'https://kol-proxy.calm-sunset-6b66.workers.dev';
      const r = await (await fetch(_wurl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'brand_logo', password: GAS_PASSWORD, brandId: brandId, force: !!force })
      })).json();
      window.BRAND_LOGOS[brandId] = (r && r.ok && r.logos) ? r.logos : null;
      if (r && r.folderUrl) window.BRAND_LOGO_FOLDER = r.folderUrl;
      console.log('[logo] 品牌 ' + brandId + ' → ' + (window.BRAND_LOGOS[brandId] ? Object.keys(window.BRAND_LOGOS[brandId]).join('/') : '尚未放 logo'));
    } catch (e) {
      window.BRAND_LOGOS[brandId] = null;
      console.warn('[logo] 讀取失敗(不影響生圖):', e.message);
    }
    delete _logoFetching[brandId];
    return window.BRAND_LOGOS[brandId];
  })();
  return _logoFetching[brandId];
}

// 🧽 2026-11-20:客戶上傳的 logo 沒去背(整張不透明、底是一片純色)→ 自動把底色變透明。
//   為什麼:請請的 logo 是白底黑字的 PNG,單色重新上色會把「整個長方形」填成白色,
//   廣告圖右上角就多一塊白板。一萬個客戶不可能每個都會去背,所以程式自己處理。
//   做法:量四個邊的像素,九成五以上是同一個顏色才算「純色底」;
//   每個像素離底色越遠越不透明,並把邊緣混到的底色扣掉,避免留一圈白邊。
//   本來就有透明的 logo、底是照片或漸層的 logo → 不動它。
function _keyOutSolidBg(img) {
  try {
    let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (!w || !h) return null;
    const sc = Math.min(1, 2000 / Math.max(w, h));
    w = Math.max(1, Math.round(w * sc)); h = Math.max(1, Math.round(h * sc));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data;
    const edge = [];
    for (let x = 0; x < w; x++) { edge.push(x * 4, ((h - 1) * w + x) * 4); }
    for (let y = 0; y < h; y++) { edge.push(y * w * 4, (y * w + w - 1) * 4); }
    let r = 0, gg = 0, b = 0;
    for (const i of edge) {
      if (d[i + 3] < 250) return null;              // 邊上有透明 → 本來就去背過
      r += d[i]; gg += d[i + 1]; b += d[i + 2];
    }
    r /= edge.length; gg /= edge.length; b /= edge.length;
    let same = 0;
    for (const i of edge) {
      if (Math.max(Math.abs(d[i] - r), Math.abs(d[i + 1] - gg), Math.abs(d[i + 2] - b)) < 18) same++;
    }
    if (same / edge.length < 0.95) return null;     // 邊不是純色(照片、漸層)→ 不動
    const LO = 12, HI = 72;
    let kept = 0;
    for (let i = 0; i < d.length; i += 4) {
      const dist = Math.max(Math.abs(d[i] - r), Math.abs(d[i + 1] - gg), Math.abs(d[i + 2] - b));
      let a = (dist - LO) / (HI - LO);
      a = a < 0 ? 0 : (a > 1 ? 1 : a);
      if (a > 0 && a < 1) {                         // 邊緣:把混進來的底色扣掉
        d[i]     = Math.max(0, Math.min(255, (d[i]     - r  * (1 - a)) / a));
        d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - gg * (1 - a)) / a));
        d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - b  * (1 - a)) / a));
      }
      d[i + 3] = Math.round(a * 255);
      if (a > 0.5) kept++;
    }
    if (kept < (w * h) * 0.003) return null;        // 扣完幾乎沒東西 → 判斷錯,不動
    g.putImageData(im, 0, 0);
    console.log('[logo] 沒去背的 logo,自動去掉純色底(' + Math.round(r) + ',' + Math.round(gg) + ',' + Math.round(b) + ')');
    return c;
  } catch (e) { return null; }
}

// ✂️ 2026-08-11:自動裁掉 logo 四周的透明空白。
//   為什麼要做:客戶匯出的 logo 常常是 1200×400 的大畫布、logo 只佔左邊一小塊,
//   其餘全透明。若照整張圖的比例縮放,疊上去會變超小又偏一邊 ——
//   而且這種事沒辦法叫客戶自己處理(他們只會覺得「我明明有丟啊」)。
//   裁掉之後,不管來源是長條、正方、直式,疊出來的視覺大小都一致。
//   ⚠️ 門檻設 alpha > 8:陰影、柔邊這些半透明像素算「有內容」,會一起保留,
//      不會把設計師刻意做的陰影裁掉。
function _trimTransparent(img) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (!w || !h) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  let d;
  try { d = g.getImageData(0, 0, w, h).data; } catch (e) { return null; }
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;                       // 整張全透明 → 不裁
  const tw = maxX - minX + 1, th = maxY - minY + 1;
  if (tw >= w * 0.98 && th >= h * 0.98) return null;   // 本來就沒空白 → 不用裁
  const out = document.createElement('canvas');
  out.width = tw; out.height = th;
  out.getContext('2d').drawImage(c, minX, minY, tw, th, 0, 0, tw, th);
  console.log('[logo] 自動裁掉透明邊:' + w + '×' + h + ' → ' + tw + '×' + th);
  return out;
}

// 🔍 2026-08-11:自動判斷這個 logo 是「單色」還是「彩色」。
//   為什麼要自動:客戶只會聽懂「丟一個去背 PNG 進去」,不可能要求他們
//   準備白版黑版、或在檔名寫 color。所以顏色判斷不能靠檔名,要程式自己看。
//   做法:縮到 64px 取樣,只看不透明的像素,算每個像素的「彩度」(RGB 最大減最小)。
//     ・九成以上像素彩度很低 → 單色 logo → 可以安全地重新上色(白底填黑、暗底填白)
//     ・否則 → 彩色 logo(例如綠底白字的圓標)→ 原樣貼上,重新上色會毀了設計
function _isMonochromeLogo(img) {
  try {
    const N = 64;
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, N, N);
    const d = g.getImageData(0, 0, N, N).data;
    let opaque = 0, lowSat = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;                 // 透明處不算
      opaque++;
      const mx = Math.max(d[i], d[i + 1], d[i + 2]);
      const mn = Math.min(d[i], d[i + 1], d[i + 2]);
      if (mx - mn < 40) lowSat++;                   // 彩度低 = 接近黑白灰
    }
    if (opaque < 20) return true;                   // 幾乎全透明 → 當單色處理最安全
    const ratio = lowSat / opaque;
    console.log('[logo] 單色偵測:不透明像素 ' + opaque + ' · 低彩度佔比 ' + (ratio * 100).toFixed(0) + '%');
    return ratio >= 0.9;
  } catch (e) {
    return false;   // 量不到 → 保守當彩色,原樣貼上(不會毀掉設計)
  }
}

// 🎨 把「去背 PNG 的形狀」重新填成指定顏色。
//   原理:透明 PNG 的形狀資訊藏在 alpha 通道裡。先把圖畫進離螢幕畫布,
//   再用 source-in 疊一層純色 —— 只有「原本不透明的地方」會被上色,形狀完全保留。
//   所以客戶只要給一個單色去背檔,白底就填黑、暗底就填白,不用準備兩個版本。
function _recolorLogo(img, cssColor) {
  const c = document.createElement('canvas');
  c.width = img.width || img.naturalWidth;         // 支援 Image 與 canvas 兩種來源
  c.height = img.height || img.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = cssColor;
  g.fillRect(0, 0, c.width, c.height);
  return c;   // canvas 可以直接當 drawImage 的來源
}

// 量一塊區域的「平均亮度」與「亮度變化幅度(標準差)」
function _measureRegion(ctx, x, y, w, h) {
  const d = ctx.getImageData(Math.max(0, x | 0), Math.max(0, y | 0), Math.max(1, w | 0), Math.max(1, h | 0)).data;
  let sum = 0, sumSq = 0, n = 0;
  // 每 4 個像素取一個就夠準,省效能
  for (let i = 0; i < d.length; i += 16) {
    const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    sum += lum; sumSq += lum * lum; n++;
  }
  if (!n) return { mean: 128, sd: 999, edge: 1 };
  const mean = sum / n;
  // 🩹 2026-09-27 邊緣密度(v2):把區域切成 6×3 小格,取「最髒的那一格」的邊緣比例。
  //   v1 算整塊平均 → 一排小字只佔 logo 區域左下一角,被稀釋成 1%,等於沒偵測到
  //   (RA 實測:logo 壓到「環保無味」,log 顯示邊緣 1%)。
  //   用 RA 那張圖驗證:有小字的角 20~49%、空白牆 0%。
  const W = Math.max(1, w | 0), Hh = Math.max(1, h | 0), rowLen = W * 4;
  const CX = 6, CY = 3, T = 18;
  const _lum = function (i) { return 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; };
  let worst = 0;
  for (let cy = 0; cy < CY; cy++) {
    for (let cx = 0; cx < CX; cx++) {
      const x0 = Math.floor(cx * W / CX), x1 = Math.floor((cx + 1) * W / CX) - 1;
      const y0 = Math.floor(cy * Hh / CY), y1 = Math.floor((cy + 1) * Hh / CY) - 1;
      let e = 0, c = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = yy * rowLen + xx * 4;
          const l = _lum(i);
          const dd = Math.max(Math.abs(l - _lum(i + 4)), Math.abs(l - _lum(i + rowLen)));
          if (dd > T) e++;
          c++;
        }
      }
      if (c && e / c > worst) worst = e / c;
    }
  }
  const edges = worst, cmp = 1;
  return { mean: mean, sd: Math.sqrt(Math.max(0, sumSq / n - mean * mean)), edge: cmp ? edges / cmp : 1 };
}

// 四個角落挑一個最乾淨的
function pickLogoSpot(ctx, boxW, boxH, margin) {
  const W = AM.w, H = AM.h;
  const spots = [
    { key: 'br', x: W - margin - boxW, y: H - margin - boxH },
    { key: 'bl', x: margin,            y: H - margin - boxH },
    { key: 'tr', x: W - margin - boxW, y: margin },
    { key: 'tl', x: margin,            y: margin },
  ];
  let best = null;
  for (const sp of spots) {
    let m;
    try { m = _measureRegion(ctx, sp.x, sp.y, boxW, boxH); }
    catch (e) { return { x: spots[0].x, y: spots[0].y, useWhite: true, scrim: true, why: 'canvas 被跨網域污染,量不到 → 用預設右下+白 logo+柔光底' }; }
    // 分數越小越乾淨:明暗起伏(sd)+ 邊緣密度(抓細字、小圖示)。
    //   🩹 2026-09-27 右下是提示詞指定留白的角 → 優先權加大(打 7 折);
    //   但 AI 沒照做、右下有字時,邊緣密度會讓它輸給別的角,不會硬壓在字上。
    //   🩹 2026-09-27 v2:最髒小格 > 15% = 那個角有字/圖示 → 直接判定不能放(+1000),
    //   四個角都有字時才退而求其次,挑相對最乾淨的。
    const score = (m.sd + m.edge * 200 + (m.edge > 0.15 ? 1000 : 0)) * (sp.key === 'br' ? 0.7 : 1);
    if (!best || score < best.score) best = { x: sp.x, y: sp.y, key: sp.key, mean: m.mean, sd: m.sd, edge: m.edge, score: score };
  }
  return {
    x: best.x, y: best.y, key: best.key,
    useWhite: best.mean < 140,      // 背景偏暗 → 白 logo;偏亮 → 黑 logo
    scrim: best.sd > 34,            // 那塊區域太花 → 墊一層柔光底
    why: best.key + ' · 亮度 ' + best.mean.toFixed(0) + ' · 雜亂度 ' + best.sd.toFixed(0) + ' · 邊緣 ' + (best.edge * 100).toFixed(0) + '%',
  };
}

async function compositeBrandLogo(ctx) {
  try {
    // 品牌署名關掉 → 什麼都不放
    if (document.getElementById('showBrandMark')?.checked === false) return;
    await loadBrandLogos();                 // 🏷 v4.11:第一次用到才去抓,抓過就快取
    const urls = getBrandLogoUrls();
    if (!urls) return;                      // 這個品牌還沒放 logo → 安靜跳過,不影響生圖

    const sizeKey = document.getElementById('logoSize')?.value || 'normal';
    const basePct = LOGO_SIZES[sizeKey] || LOGO_SIZES.normal;
    const margin  = Math.round(AM.w * LOGO_MARGIN);
    // 🩹 2026-09-27 Logo 壓到字(RA 實測):以前先用 152×152 的正方形去量角落,
    //   實際貼上去的卻是 248×92 的扁長 logo —— 量的範圍跟貼的範圍不一樣。
    //   改成:先載入 logo、算出實際寬高,再用「實際那一塊」去量四個角。
    const hasPair = !!(urls.white && urls.black);
    const _loadImg = function (u) {
      return new Promise(function (res, rej) {
        const im = new Image();
        im.crossOrigin = 'anonymous';       // 疊完還要能下載,不能污染畫布
        im.onload = function () { res(im); };
        im.onerror = function () { rej(new Error('logo 載入失敗')); };
        im.src = u;
      });
    };
    const _firstSrc = urls.mono || urls.color || urls.white || urls.black;
    if (!_firstSrc) return;
    let img = await _loadImg(_firstSrc);
    img = _keyOutSolidBg(img) || img;       // 🧽 沒去背的 logo 先去底

    // ✂️ 先裁掉透明邊,之後的比例、單色偵測、繪製都用裁過的版本
    let trimmed = _trimTransparent(img) || img;
    const tW = trimmed.width || trimmed.naturalWidth || 1;
    const tH = trimmed.height || trimmed.naturalHeight || 1;
    const ratio = tH / tW;

    // 🩹 2026-08-11 寬形 logo 顯小修正(RA 實測 332×123 的巧福 logo):
    //   用「幾何平均」當基準:讓 √(寬×高) 等於目標尺寸 —— 扁的自動放寬、瘦高的自動收窄。
    //   上限鎖 34% 畫面寬,避免極端扁長的 logo 橫貫整張圖。
    const _boxW = Math.min(
      Math.round(AM.w * 0.34),
      Math.round(AM.w * basePct / Math.sqrt(Math.max(0.05, ratio)))
    );
    const boxH  = Math.round(_boxW * ratio);

    // 用實際尺寸(外加一圈安全邊)去量四個角
    const _pad0 = Math.round(Math.min(_boxW, boxH) * 0.15);
    const spot = pickLogoSpot(ctx, _boxW + _pad0, boxH + _pad0, Math.max(0, margin - _pad0));
    const y = (spot.key === 'tl' || spot.key === 'tr') ? margin : (AM.h - margin - boxH);

    // 有分白/黑兩版 → 照背景挑那一版(形狀相同,尺寸沿用)
    if (hasPair) {
      const _want = spot.useWhite ? urls.white : urls.black;
      if (_want && _want !== _firstSrc) { img = await _loadImg(_want); img = _keyOutSolidBg(img) || img; trimmed = _trimTransparent(img) || img; }
    }

    // 🔍 模式改成「看圖說話」,不看檔名:
    //   兩版都給 → 直接用設計師調好的版本,不動它
    //   只給一個 → 程式自己判斷單色還是彩色,再決定要不要重新上色
    const mode = hasPair ? 'pair' : (_isMonochromeLogo(trimmed) ? 'mono' : 'color');
    const paintSrc = (mode === 'mono')
      ? _recolorLogo(trimmed, spot.useWhite ? '#ffffff' : '#111111')
      : trimmed;
    const needScrim = spot.scrim || (mode === 'color');

    if (needScrim) {
      // 那塊區域太花 → 墊一層很淡的柔光底(白 logo 墊暗底、黑 logo 墊亮底)
      const pad = Math.round(_boxW * 0.16);
      const _gx = ((spot.key === 'tr' || spot.key === 'br') ? (AM.w - margin - _boxW) : margin) + _boxW / 2;
      const _gR = Math.max(_boxW, boxH) * 0.85 + pad;   // 漸層淡到 0 的半徑
      const g = ctx.createRadialGradient(
        _gx, y + boxH / 2, Math.min(_boxW, boxH) * 0.2,
        _gx, y + boxH / 2, _gR);
      const base = spot.useWhite ? '0,0,0' : '255,255,255';
      g.addColorStop(0, 'rgba(' + base + ',0.34)');
      g.addColorStop(1, 'rgba(' + base + ',0)');
      ctx.fillStyle = g;
      // 🩹 2026-09-27 以前只塗 logo 外擴一小圈的方框,漸層還沒淡完就被切掉 →
      //   留下一塊看得見的方形淡色底,最像「貼上去」(RA 實測)。改成塗滿整個漸層圓。
      ctx.fillRect(_gx - _gR, y + boxH / 2 - _gR, _gR * 2, _gR * 2);
    }

    ctx.globalAlpha = 0.92;                 // 稍微透一點,不會像貼紙硬蓋上去
    const _x = (spot.key === 'tr' || spot.key === 'br') ? (AM.w - margin - _boxW) : margin;
    ctx.drawImage(paintSrc, _x, y, _boxW, boxH);
    ctx.globalAlpha = 1;
    const _modeTxt = { pair: '兩版擇一', mono: '單色 → 自動轉' + (spot.useWhite ? '白' : '黑'), color: '彩色 → 原樣貼上' }[mode];
    console.log('[logo] ' + _modeTxt + ' · ' + spot.why + ' · 尺寸 ' + _boxW + '×' + boxH + (needScrim ? ' · 已加柔光底' : ''));
  } catch (e) {
    console.warn('[logo] 疊圖略過(不影響廣告圖):', e.message);
  }
}

function getAccentColor() {
  const brand = window.BRANDS.find(b => b.id === window.S.brandId);
  return { gold:'#C9A665', red:'#E8603A', sky:'#5BC8C8', mint:'#7ED4B0', purple:'#B89ED4', brown:'#C8A870' }[brand?.navColor] || '#C9A665';
}

function drawBgFallback(ctx) {
  const grad = ctx.createLinearGradient(0,0,AM.w,AM.h);
  grad.addColorStop(0,'#14141a'); grad.addColorStop(1,'#0a0a0b');
  ctx.fillStyle = grad; ctx.fillRect(0,0,AM.w,AM.h);
}

function autoLines(ctx, text, maxWidth) {
  const chars=text.split(''), lines=[]; let cur='';
  for (const c of chars) {
    if (ctx.measureText(cur+c).width > maxWidth && cur) { lines.push(cur); cur=c; }
    else cur += c;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawOverlay(ctx, title, accent) {
  const W=AM.w, H=AM.h;
  // 🩹 2026-08-08 修正:沒有標題就整個不畫(含暗化漸層)。
  //   舊順序是「先畫暗化 → 才檢查有沒有標題」,所以空標題也會蓋一層黑。
  //   以前靠滑桿把強度拉到最低壓下去,滑桿移除後就只能吃 85% 預設 —— 
  //   預覽圖平白多一層灰,而且關不掉。
  //   暗化的存在意義是「讓白色標題看得清楚」,沒有字就沒有理由暗化。
  if (!title) return;
  const gradStartPct = (parseInt(document.getElementById('amGradStart')?.value||38))/100;
  const gradStrength = (parseInt(document.getElementById('amGradStrength')?.value||85))/100;
  const grad = ctx.createLinearGradient(0, H*gradStartPct, 0, H);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.35, `rgba(0,0,0,${Math.round(gradStrength*0.65*100)/100})`);
  grad.addColorStop(1, `rgba(0,0,0,${gradStrength})`);
  ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);
  const baseFontSize = parseInt(document.getElementById('amFontSize')?.value||94);
  const textYPct = parseInt(document.getElementById('amTextY')?.value||80)/100;
  const align = TEXT_ALIGN||'left';

  const fontStyle = getFontStyle();
  ctx.font = `${fontStyle.weight} ${baseFontSize}px ${fontStyle.family}`;
  ctx.textAlign = align;

  const tx = align==='left' ? Math.round(W*0.07) : align==='right' ? Math.round(W*0.93) : Math.round(W/2);
  const lines = autoLines(ctx, title, W*0.86);
  const lineH = baseFontSize * (TEXT_FONT === 'script' ? 1.1 : 1.18);
  const ty = Math.round(H*textYPct) - (lines.length-1)*lineH;
  lines.forEach((line, i) => {
    ctx.shadowColor='rgba(0,0,0,0.85)'; ctx.shadowBlur=20; ctx.shadowOffsetY=4;
    ctx.fillStyle='#FFFFFF';
    if (fontStyle.letterSpacing > 0 && ctx.letterSpacing !== undefined) {
      ctx.letterSpacing = `${fontStyle.letterSpacing}em`;
    }
    ctx.fillText(line, tx, ty+i*lineH);
  });
  ctx.shadowColor='transparent'; ctx.shadowBlur=0;
  if (ctx.letterSpacing !== undefined) ctx.letterSpacing = '0em';
}

function downloadAd() {
  const canvas = document.getElementById('adCanvas');
  const brand = window.BRANDS.find(b => b.id === window.S.brandId);
  const filename = `${brand?.name||'ad'}_${window.S.prod?.name||'img'}.jpg`.replace(/[^\w\u4e00-\u9fff\-_.]/g,'_');

  try {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
    if (window._driveToken) uploadAdToDrive(canvas, filename);
  } catch(e) {
    if (PR_BG_IMG && !PR_BG_IMG.startsWith('data:')) {
      const msg = '因瀏覽器安全限制無法直接下載\n將開啟圖片,請右鍵「另存圖片」';
      if (confirm(msg)) window.open(PR_BG_IMG, '_blank');
    } else {
      alert('下載失敗,請稍後重新生成一次');
    }
  }
}

async function compressImageBase64(base64, maxSize, quality) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      let w=img.width, h=img.height;
      if (w>maxSize||h>maxSize) {
        if (w>h) { h=Math.round(h*maxSize/w); w=maxSize; }
        else { w=Math.round(w*maxSize/h); h=maxSize; }
      }
      const canvas = document.createElement('canvas');
      canvas.width=w; canvas.height=h;
      canvas.getContext('2d').drawImage(img,0,0,w,h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = base64;
  });
}

async function padImageTo1080(base64, W=1080, H=1080) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const w0 = img.width, h0 = img.height;
      const ratio = w0 / h0;

      if (W===H && ratio >= 0.85 && ratio <= 1.15 && Math.min(w0, h0) >= 1000) {
        resolve(base64);
        return;
      }

      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      let fillColor = '#ffffff';
      try {
        const tmpCanvas = document.createElement('canvas');
        tmpCanvas.width = w0; tmpCanvas.height = h0;
        const tmpCtx = tmpCanvas.getContext('2d', { willReadFrequently: true });
        tmpCtx.drawImage(img, 0, 0);
        const sampleSize = Math.max(10, Math.floor(Math.min(w0, h0) * 0.02));
        const corners = [
          tmpCtx.getImageData(0, 0, sampleSize, sampleSize).data,
          tmpCtx.getImageData(w0-sampleSize, 0, sampleSize, sampleSize).data,
          tmpCtx.getImageData(0, h0-sampleSize, sampleSize, sampleSize).data,
          tmpCtx.getImageData(w0-sampleSize, h0-sampleSize, sampleSize, sampleSize).data,
        ];
        let r=0, g=0, b=0, n=0;
        corners.forEach(d => {
          for (let i=0; i<d.length; i+=4) { r+=d[i]; g+=d[i+1]; b+=d[i+2]; n++; }
        });
        r = Math.round(r/n); g = Math.round(g/n); b = Math.round(b/n);
        fillColor = `rgb(${r},${g},${b})`;
      } catch(e) {
        fillColor = '#888888';
      }

      ctx.fillStyle = fillColor;
      ctx.fillRect(0, 0, W, H);

      const scale = Math.min(W / w0, H / h0);
      const w = Math.round(w0 * scale);
      const h = Math.round(h0 * scale);
      const x = Math.round((W - w) / 2);
      const y = Math.round((H - h) / 2);
      ctx.drawImage(img, x, y, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.src = base64;
  });
}

async function urlToBlob(src) {
  if (src.startsWith('data:')) { const res = await fetch(src); return res.blob(); }
  //  🩹 2026-10-25 實測「❌ Failed to fetch」:同一張商品照先被畫面上的 <img> 載過(沒有跨網域標記),
  //   瀏覽器把那份存進快取;這裡再用 fetch 讀同一個網址時拿到那份快取 → 少了跨網域許可 → 直接失敗。
  //   修法:第一次失敗就跳過快取(cache:'no-store')重抓一次,CDN 本身有給許可(Access-Control-Allow-Origin: *)。
  let res;
  try { res = await fetch(src); } catch (e) { res = null; }
  if (!res || !res.ok) res = await fetch(src, { cache: 'no-store' });
  if (!res.ok) throw new Error('圖片載入失敗');
  return res.blob();
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}


// ═══════════════════════════════════════════════════════════════════════
// ★ v10.1 / v10.2:懶人 AI 廣告圖模組 (GPT Image 2 edit 模式)
// ═══════════════════════════════════════════════════════════════════════

const INSPIRATION_KEYS = {
  summer_beach: { label: '夏日海邊', style: 'vibrant tropical summer scene...' },
  japan_minimal: { label: '日系極簡', style: 'Japanese minimalist editorial...' },
  korean_ecom: { label: '韓系電商', style: 'Korean e-commerce glossy...' },
  japan_food: { label: '日式食品', style: 'Japanese food editorial dark...' },
  family_warm: { label: '家庭溫馨', style: 'warm cozy family lifestyle...' },
  surreal_art: { label: '超現實藝術', style: 'surreal art photography...' },
  tech_detail: { label: '科技詳情頁', style: 'high-tech product detail page...' },
  retro_vintage: { label: '復古印刷', style: '1970s Taiwanese vintage magazine...' }
};

function setInspiration(btn, key) {
  document.querySelectorAll('.insp-btn').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  SELECTED_INSPIRATION = key;
  const descEl = document.getElementById('gptStyleDesc');
  if (descEl && INSPIRATION_KEYS[key]) {
    descEl.value = INSPIRATION_KEYS[key].style;
  }
}

// 🪜 依「選到哪一步」決定 ②③ 要不要展開。
//   收起時標題仍看得見,並寫明怎麼解鎖 —— 不能只是藏起來讓客戶猜。
function _syncSteps() {
  const show = (gridId, lockId, on) => {
    const g = document.getElementById(gridId);
    const l = document.getElementById(lockId);
    if (g) g.style.display = on ? 'block' : 'none';
    if (l) l.style.display = on ? 'none' : 'block';
  };
  // 🆕 2026-08-19:⓪ 與 ① 的選項改由 JS 依資料表渲染,index.html 不再寫死。
  //   ① 的清單依 ⓪ 切換 —— 美業看到的七種版型,跟商品實拍的十種完全不同。
  _renderProdTypeOptions();
  _renderLayoutOptions();
  _renderContextOptions();
  show('layoutGrid',  'layoutLock',  !!SELECTED_PRODTYPE);
  show('flavorGrid',  'flavorLock',  !!SELECTED_PRODTYPE && !!SELECTED_LAYOUT);
  show('contextGrid', 'contextLock', !!SELECTED_PRODTYPE && !!SELECTED_LAYOUT && !!SELECTED_FLAVOR);
  // 下拉的值也同步回畫面(切換品牌重繪後仍保持客戶的選擇)
  const set = (id, v) => { const e = document.getElementById(id); if (e && e.value !== v) e.value = v || ''; };
  set('prodTypeSel', SELECTED_PRODTYPE);
  set('layoutSel', SELECTED_LAYOUT);
  set('flavorSel', SELECTED_FLAVOR);
  set('contextSel', SELECTED_CONTEXT);
  _ensureComboBox();
}

// ══ 2026-08-18:三區從按鈕牆改成分組下拉 ══
//   原因:設計風格已經 74 種、情境 28 種,按鈕牆在筆電上是一整片牆,
//   要滑很久而且字小。下拉不管幾百種都只有一行,還能用 optgroup 分組
//   (日系品牌 / 韓系 / 插畫手繪 / 標竿品牌…),客戶反而更好找。
function onSelLayout(v)  { SELECTED_LAYOUT  = v || ''; _syncSteps();
  console.log('[v10.2] 版式選擇:', v, LAYOUT_TEMPLATES[v]?.label); }
function onSelFlavor(v)  { SELECTED_FLAVOR  = v || ''; _syncSteps();
  console.log('[v10.2] 風土調味:', v, REGIONAL_FLAVORS[v]?.label); }
function onSelContext(v) { SELECTED_CONTEXT = v || ''; _syncSteps();
  console.log('[v10.2] 情境主題:', v, CONTEXT_THEMES[v]?.label); }

// 🪜 三步都必須客戶自己選過才給生成。
//   「不調味」「無」也算選 —— 重點是他有意識地按下去,而不是系統偷偷幫他決定。
//   缺哪一步就捲到那一步,訊息直接寫「怎麼補」,不是只說「你沒選」。
//   ⚠️ 一定要在按鈕變成「生成中」之前呼叫(見 applyPhotoroomBg 的註解)。
function _posterStepsReady() {
  const miss =
    !SELECTED_PRODTYPE ? { sel: '#prodTypeSel', msg: '請先選「⓪ 我要拍的是什麼?」—— 沒有實體商品可拍的行業,請選下方那組' } :
    !SELECTED_LAYOUT  ? { sel: '#layoutSel',  msg: '請先在「① 排版」選一種版型' } :
    !SELECTED_FLAVOR  ? { sel: '#flavorSel',  msg: '請選「② 設計風格」,不想指定就選「無」' } :
    !SELECTED_CONTEXT ? { sel: '#contextSel', msg: '請選「③ 情境」,沒有特殊檔期就選「無」' } : null;
  if (!miss) return true;
  setPrStatus(miss.msg, '#ff9d9d');
  try { document.querySelector(miss.sel)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
  alert(miss.msg);
  return false;
}

// 舊的按鈕版介面已移除,這三支保留成薄殼 —— 萬一還有別處在呼叫不會炸。
// ══════════════════════════════════════════════════════════════
//  🆕 2026-08-18:商品型態(⓪)。與 KOL 的 productMode 同一套語彙。
//   病灶:原本的 prompt 開頭寫死「The product is the hero」,等於預設
//   畫面中央一定有一個實體商品。給它一張美睫成果照,它找不到「商品」,
//   就自己發明一盒假睫毛還印上品牌名(HH美學工作室實測);給律師事務所
//   則直接生出空白圖。
//   解法:依型態換掉那段開頭,服務型一律寫死「禁止憑空生出商品」。
//   ★ AI 聽名詞不聽形容詞 —— 所以用「DO NOT invent any box/package」
//     這種具體禁令,不能只寫「請克制」。
// ══════════════════════════════════════════════════════════════
let SELECTED_PRODTYPE = '';

function onSelProdType(v) {
  const prev = SELECTED_PRODTYPE;
  SELECTED_PRODTYPE = v || '';
  // ⚠️ 換了型態,舊的版型選擇一定要清掉。
  //   不清的話會發生「帶著商品實拍的版型跑美業的 prompt」——
  //   畫面看起來正常,生出來的圖卻是錯的版型,最難查。
  //   情境同理:醫美擋掉的促銷檔期,若客戶先前選過就會偷渡進去。
  if (prev !== SELECTED_PRODTYPE) {
    SELECTED_LAYOUT = '';
    // 用「切換後」的封鎖清單來判斷 —— 這行必須在 SELECTED_PRODTYPE
    // 已經更新之後執行,否則會拿舊型態的規則去濾新型態的情境。
    const _blk = CONTEXT_BLOCKED_BY_PRODTYPE[SELECTED_PRODTYPE] || [];
    if (SELECTED_CONTEXT && _blk.includes(SELECTED_CONTEXT)) SELECTED_CONTEXT = '';
  }
  _syncSteps();
  console.log('[v10.2] 商品型態:', v, '· 可選版型',
    (LAYOUT_BY_PRODTYPE[v] || []).reduce((n, g) => n + g.keys.length, 0));
}

// ── 選單渲染 ────────────────────────────────────────────────
//   ★ 為什麼要 JS 渲染而不是寫死在 index.html?
//     因為 ① 的清單必須依 ⓪ 切換,寫死就只能有一份。
//     順帶好處:以後新增版型只要改上面的資料表,不用碰 HTML。

function _fillSelect(el, keep, groups, dict, placeholder) {
  if (!el) return;
  el.innerHTML = '';
  const ph = document.createElement('option');
  ph.value = ''; ph.textContent = placeholder;
  el.appendChild(ph);
  groups.forEach(g => {
    const target = g.group
      ? el.appendChild(Object.assign(document.createElement('optgroup'), { label: g.group }))
      : el;
    g.keys.forEach(k => {
      const d = dict[k]; if (!d) return;
      const o = document.createElement('option');
      o.value = k;
      o.textContent = d.label || k;
      if (d.desc) o.title = d.desc;
      target.appendChild(o);
    });
  });
  el.value = keep || '';
}

// ═══ 🆕 2026-12-21 組合商品(多包同框)═══════════════════════════════════
//  病灶:同商品的其他照片一律被當「同一件的另一個角度、只看不畫」,且同角度只留一張、
//        提示詞寫「畫面只有一個」→ 琉宇海苔「椒鹽 + 柚香」兩包同框,永遠被刪掉一包。
//  做法:客人把滑鈕滑到「多包組合」並勾選同系列商品。開了之後:
//        ① 同商品照片不看角度、不去重 ② 每張都是「另一個要畫的商品」並逐張點名
//        ③ 收尾「只有一個主體」改成「一組商品」。沒開 = 一個字都不變。
function _amComboAuto() {
  try { var nm = String((window.S && window.S.prod && (window.S.prod.name || window.S.prod.prodName)) || '');
    return /組合|套組|雙入|三入|多入|禮盒組|綜合|combo|bundle|\bset\b|pack of/i.test(nm); } catch (e) { return false; }
}
function _amComboOn() {
  var c = document.getElementById('amComboChk');   // 預設單包:只有客人把滑鈕滑到「多包組合」才開
  return !!(c && c.checked);
}
function _amSiblingProds() {
  try {
    var S = window.S || {}; var br = (window.BRANDS || []).find(function (x) { return x.id === S.brandId; });
    var sub = br && (br.subs || []).find(function (x) { return x.id === S.subId; });
    var me = S.prod && S.prod.id;
    var out = []; ((br && br.subs) || []).forEach(function (s) { (s.prods || []).forEach(function (p) { if (s.id === S.subId && p.id === me) return; out.push({ id: p.id, name: p.name, subId: s.id, subName: s.id === S.subId ? '' : s.name }); }); }); out.sort(function (a, b) { return (a.subId === S.subId ? 0 : 1) - (b.subId === S.subId ? 0 : 1); }); return out;
  } catch (e) { return []; }
}
function _amPhotosOf(prodId) {   // 該商品被標到的照片;優先 front 角度
  var key = String(prodId).indexOf('/') > -1 ? String(prodId) : String((window.S && window.S.subId) || '') + '/' + prodId, sel = window.S && window.S.selPhoto;
  var l = ((window.S && window.S.photos) || []).filter(function (p, i) { return i !== sel && Array.isArray(p.productIds) && p.productIds.indexOf(key) !== -1; });
  return l.sort(function (x, y) { return (String(y.angle || '') === 'front') - (String(x.angle || '') === 'front'); });
}
function _amComboPhotos(fallbackPool) {   // 勾選的同系列商品各取一張;都沒勾 → 退回「標在這個商品底下的照片」
  var out = [];
  var boxes = document.querySelectorAll('#amComboList input[type=checkbox]:checked');
  for (var i = 0; i < boxes.length && out.length < 3; i++) { var ph = _amPhotosOf(boxes[i].value)[0]; if (ph) out.push(ph); }
  return out.length ? out : (fallbackPool || []).slice(0, 3);
}
function _amComboPaintList() {
  var list = document.getElementById('amComboList'), chk = document.getElementById('amComboChk');
  if (!list || !chk) return;
  var _mr = document.getElementById('amComboMode'); if (_mr) _mr.style.display = chk.checked ? '' : 'none';
  if (chk.checked && _amCM() === 'photo') { var _psig = 'photo' + (window._amAutoOn ? 'A' : ''); if (list.dataset.sig !== _psig) { list.dataset.sig = _psig; list.innerHTML = '<span style="opacity:.8">這張照片裡有幾包,就畫幾包,不另外找商品照片。' + (window._amAutoOn ? '<br>(這張照片標了多個商品,已自動切到這個模式;不要的話把滑鈕滑回單包)' : '') + '</span>'; } return; }
  var sig = [(window.S && window.S.subId), (window.S && window.S.prod && window.S.prod.id), chk.checked, ((window.S && window.S.photos) || []).length].join('|');
  if (list.dataset.sig === sig) return; list.dataset.sig = sig;
  if (!chk.checked) { list.innerHTML = ''; return; }
  var sibs = _amSiblingProds();
  if (!(window.S && (window.S.prod || window.S.subId))) { list.innerHTML = '<span style="opacity:.8">請先在左邊選好一個商品(品牌 → 系列 → 商品),這裡才會列出可以一起同框的其他商品。</span>'; return; }
  if (!sibs.length) { list.innerHTML = '<span style="opacity:.65">這個系列沒有其他商品。可把另一包照片標到目前這個商品底下。</span>'; return; }
  var keep = {}; Array.prototype.forEach.call(list.querySelectorAll('input:checked'), function (c) { keep[c.value] = 1; });
  list.innerHTML = '<div style="margin:4px 0 2px">跟哪個商品同框(各取一張照片):<div style="opacity:.75;font-size:11px;margin:0 0 3px">多包同框建議選直式尺寸,包裝上的小字會比較清楚。</div></div>' + sibs.map(function (p) {
    var k = String(p.subId || '') + '/' + p.id; var n = _amPhotosOf(k).length;
    return '<label style="display:flex;gap:6px;align-items:center;margin:2px 0;' + (n ? '' : 'opacity:.45') + '"><input type="checkbox" value="' + String(k).replace(/"/g, '') + '"' + (n ? '' : ' disabled') + '> ' + (p.subName ? '<span style="opacity:.6">' + String(p.subName).replace(/</g, '&lt;') + ' · </span>' : '') + String(p.name || p.id).replace(/</g, '&lt;') + ' <span style="opacity:.6">(' + n + ' 張照片)</span></label>';
  }).join('');
}
function _ensureComboBox() {
  try {
    var sel = document.getElementById('prodTypeSel'); if (!sel) return;
    var box = document.getElementById('amComboBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'amComboBox';
      box.style.cssText = 'margin-top:10px;font-size:12px;line-height:1.5;color:var(--t2,#bbb)';
      if (!document.getElementById('amComboCss')) { var st = document.createElement('style'); st.id = 'amComboCss'; st.textContent = '.amSw{position:relative;width:46px;height:28px;display:inline-block;flex:none}.amSw input{opacity:0;width:0;height:0;position:absolute}.amSw i{position:absolute;inset:0;background:#3a3a44;border-radius:28px;transition:.2s;cursor:pointer}.amSw i:before{content:"";position:absolute;width:24px;height:24px;left:2px;top:2px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.4)}.amSw input:checked+i{background:#34C759}.amSw input:checked+i:before{transform:translateX(18px)}'; document.head.appendChild(st); }
      box.innerHTML = '<div style="display:flex;align-items:center;gap:10px"><span>單包</span><label class="amSw"><input type="checkbox" id="amComboChk"><i></i></label><span>多包組合</span></div><div style="opacity:.65;margin-top:2px">滑到「多包組合」才能選要跟誰同框;預設單包。</div><div id="amComboMode" style="display:none;margin:8px 0 2px"><label style="display:flex;gap:6px;align-items:center;margin:2px 0"><input type="radio" name="amCM" value="pick" checked> 勾選其他商品一起同框</label><label style="display:flex;gap:6px;align-items:center;margin:2px 0"><input type="radio" name="amCM" value="photo"> 這張照片本身就有多包(不用勾,照片裡的每一包都畫)</label></div><div id="amComboList" style="margin:6px 0 0 0"></div>';
      (sel.parentElement || sel).appendChild(box);
      var c = document.getElementById('amComboChk');
      c.addEventListener('change', function () { _amComboPaintList(); });
      setInterval(function () { var k = document.getElementById('amComboChk'); if (!k) return; _amAutoFromTags(); _amComboPaintList(); }, 1200);
    }
  } catch (e) { console.warn('[組合] 畫面跳過:', e.message); }
}
function _amCM() { var r = document.querySelector('input[name=amCM]:checked'); return r ? r.value : 'pick'; }
function _amAutoFromTags() {   // 照片本身標了 2 個以上不同商品 → 自動切到「這張照片本身就有多包」;只在換照片時判斷一次,客人之後自己改的不會被蓋掉
  try {
    var S = window.S || {}, chk = document.getElementById('amComboChk'); if (!chk) return;
    var ph = (S.photos || [])[S.selPhoto], ids = (ph && Array.isArray(ph.productIds)) ? ph.productIds : [];
    var uniq = ids.filter(function (v, i) { return ids.indexOf(v) === i; });
    var key = String(S.selPhoto) + '|' + uniq.join(',');
    if (window._amAutoKey === key) return; window._amAutoKey = key;
    var rPhoto = document.querySelector('input[name=amCM][value=photo]'), rPick = document.querySelector('input[name=amCM][value=pick]');
    if (uniq.length >= 2) {
      if (!chk.checked) { chk.checked = true; window._amAutoOn = true; }
      if (rPhoto) rPhoto.checked = true;
    } else if (window._amAutoOn) {
      chk.checked = false; window._amAutoOn = false; if (rPick) rPick.checked = true;
    }
  } catch (e) { console.warn('[組合] 自動判斷跳過:', e.message); }
}
function _amPhotoBlock() {
  var NL = String.fromCharCode(10);
  return '=== PRODUCT SET: SEVERAL SEPARATE PRODUCTS IN THE PHOTO ===' + NL
    + 'Image 1 already shows several separate products standing together. The finished photograph shows every one of them, the same number as in Image 1, with no product removed, merged or added.' + NL
    + 'Each product keeps the packaging Image 1 shows: its own shape, relative size, colours, logo and every printed character, reproduced as in that photo. They stay together as one group, each front label facing the camera.' + NL + NL;
}
function _amComboBlock(n) {
  var NL = String.fromCharCode(10);
  var names = ['A', 'B', 'C', 'D'];
  var lines = '';
  for (var i = 0; i < n; i++) lines += 'Image ' + (i + 1) + ' is product ' + names[i] + ', a different product from the others.' + NL;
  return '=== PRODUCT SET: ' + n + ' SEPARATE PRODUCTS SHOWN TOGETHER ===' + NL
    + 'The finished photograph shows exactly ' + n + ' products standing together as one set, each one a different product.' + NL
    + lines
    + 'Each product keeps the packaging its own photo shows: its own shape, size, colours, logo and every printed character, reproduced as in that photo. '
    + 'They stand side by side in one group on the same surface, fully visible, each front label facing the camera, with the larger one behind or beside the smaller one.' + NL + NL;
}

function _renderProdTypeOptions() {
  const el = document.getElementById('prodTypeSel');
  if (!el || el.dataset.rendered === '1') return;
  el.innerHTML = '';
  el.appendChild(Object.assign(document.createElement('option'),
    { value: '', textContent: '請選擇…' }));
  let grp = null;
  PRODTYPE_OPTIONS.forEach(o => {
    if (o.group) {
      grp = document.createElement('optgroup');
      grp.label = o.group;
      el.appendChild(grp);
      return;
    }
    const opt = document.createElement('option');
    opt.value = o.value;
    opt.textContent = o.label;
    if (o.highlight) { opt.style.color = '#6dfac2'; opt.style.fontWeight = '900'; }
    // 🩹 2026-08-19:highlight 只負責「顏色」,不再負責「掛在哪一層」。
    //   舊寫法把 highlight 的選項強制掛到最上層,分組後會被踢出所屬群組,
    //   跑到「請選擇…」旁邊,看起來像沒有分類。
    (grp || el).appendChild(opt);
  });
  el.dataset.rendered = '1';
  el.value = SELECTED_PRODTYPE || '';
}

function _renderLayoutOptions() {
  const el = document.getElementById('layoutSel');
  if (!el) return;
  const pt = SELECTED_PRODTYPE || 'physical';
  if (el.dataset.pt === pt) { el.value = SELECTED_LAYOUT || ''; return; }
  _fillSelect(el, SELECTED_LAYOUT,
    LAYOUT_BY_PRODTYPE[pt] || LAYOUT_BY_PRODTYPE.physical,
    LAYOUT_TEMPLATES, '請選擇…');
  el.dataset.pt = pt;
}

// 醫美不能出現促銷檔期(醫療法 §61),所以 ③ 要依型態濾掉那幾個。
function _isContextBlocked(key) {
  const blocked = CONTEXT_BLOCKED_BY_PRODTYPE[SELECTED_PRODTYPE];
  return !!(blocked && key && blocked.includes(key));
}

function _renderContextOptions() {
  const el = document.getElementById('contextSel');
  if (!el) return;
  const blocked = CONTEXT_BLOCKED_BY_PRODTYPE[SELECTED_PRODTYPE] || [];
  const sig = (SELECTED_PRODTYPE || '-') + ':' + el.querySelectorAll('option').length;
  if (el.dataset.sig === sig) { el.value = SELECTED_CONTEXT || ''; return; }
  // ⚠️ 每次型態變動都要把「全部」option 重跑一遍 ——
  //   只設 hidden 不還原的話,從醫美切回商品實拍,那些檔期會永遠消失。
  Array.from(el.querySelectorAll('option')).forEach(o => {
    const hide = blocked.includes(o.value);
    o.hidden = hide;
    o.disabled = hide;
  });
  el.dataset.sig = sig;
  el.value = SELECTED_CONTEXT || '';
}

const PRODTYPE_PROMPT = {
  // 🩹 2026-09-27 複製貼上感(RA:背景很乾淨、像貼上去的)
  //   病灶:這段站在 prompt 最前面、最高優先,而且講兩次「PIXEL-PERFECT / pixel for pixel」。
  //   逐像素不准改 = 連原圖的棚光也不准改 → 後面 SCENE_INTEGRATION 的「依場景重新打光」
  //   等於違規,AI 只能把商品連同原本的光原封不動貼上去。
  //   修法:把商品拆成兩件事 —— 長相鎖死(形狀/比例/顏色/材質/標籤/logo/包裝字),
  //   光交給場景(亮面/暗面/反光/邊緣光由這個場景重畫),像攝影師把同一個商品搬到新地點重拍。
  //   ⚠️ 只改 physical;其他商品型態等實測有同樣問題再比照。
  physical:
    `=== CRITICAL PRODUCT PRESERVATION (HIGHEST PRIORITY) ===\n` +
    `- The product's IDENTITY is fixed: exact shape, proportions, colours, materials, label design, logo and all packaging typography — nothing redrawn, added or removed; any face of the product the source photo does not show is finished the way this kind of product is actually built, adding no controls, labels or markings\n` +
    `- The product's LIGHT belongs to this scene: its highlights, shadow side, reflections and edge light are re-rendered by the scene's own light, as when a photographer re-shoots the same object in a new place\n` +
    `- The product is the hero — build the advertising scene AROUND it\n\n`,

  beauty:
    // 🩹 2026-08-24:六條禁令壓縮成一條紅線,其餘改成創作指引(見 BEAUTY_BASE 的說明)
    `=== CRAFTSMANSHIP ON A PERSON (HIGHEST PRIORITY) ===\n` +
    `- The source image shows a finished service result worn by a real person (lashes on an eye, nails on a hand, a cut/colour/perm/extensions on someone's head, brows, skin)\n` +
    `- Match the gender in the source image exactly — men's barbering is a normal part of this trade, never default to a female subject\n` +
    `- The person wearing that result is the hero — build the advertising scene AROUND them, with the salon environment supporting the story\n` +
    `- Reproduce the result PIXEL-PERFECT where it sits on their body; the craft is the selling point\n` +
    `- Keep skin real: pores, fine hairs and natural texture fully preserved, the way a good beauty editorial retoucher leaves them\n` +
    `- Salon props (lash tray, tweezers, dried flowers, towel, lamp, mirror, styling chair, basin) are welcome as environment — they read as a real working studio\n` +
    `- ⛔ THE ONE HARD RULE: the result must stay ON A LIVING BODY. Never detach it into a sellable object — no false-lash strips on a tray, no press-on nail sets, no wig, no hairpiece, no mannequin head, no bundle of hair extensions laid out (extensions must appear already blended into the client's own hair), no box, bottle, tube or retail packaging. Turning craftsmanship into merchandise misrepresents the business\n\n`,

  medical:
    `=== CLINIC / MEDICAL AESTHETIC — TRUST OVER RESULT (HIGHEST PRIORITY) ===\n` +
    `- This is a licensed medical facility. The subject is the clinic, its team, its environment or an informational message\n` +
    `- ⛔ DO NOT invent, draw or place ANY product box, package, ampoule, syringe branding, bottle or retail container\n` +
    `- ⛔ DO NOT construct a before/after comparison in any form — regulation forbids it on social platforms\n` +
    `- ⛔ DO NOT invent medical devices, treatment brand names, or clinical-looking charts with fabricated data\n` +
    `- People shown must look natural and un-retouched; do not beautify a face in a way that implies a promised outcome\n` +
    `- Credibility and calm are the hero — clean clinical environment, honest even lighting\n\n`,

  equip:
    `=== EQUIPMENT / PROCESS — INDUSTRIAL CAPABILITY (HIGHEST PRIORITY) ===\n` +
    `- The source image shows machinery and/or a machined component\n` +
    `- ⛔ DO NOT invent any retail box, consumer packaging or branded product container\n` +
    `- Reproduce the equipment and the part PIXEL-PERFECT: exact geometry, surface finish, markings and tolerances — engineering credibility dies with any distortion\n` +
    `- ⛔ DO NOT invent specification numbers, tolerance figures, certification marks or standards logos\n` +
    `- B2B buyers are evaluating capability, not admiring an object: the frame should answer "what can this make, and how precisely"\n` +
    `- The capability is the hero — clean workshop or cleanroom atmosphere, precision lighting, cool industrial palette\n\n`,

  screen:
    `=== ON-SCREEN RESULT — SOFTWARE / WEBSITE / SERVICE (HIGHEST PRIORITY) ===\n` +
    `- The device (laptop, phone, tablet, monitor) is the outer shell; the SCREEN CONTENT is the real substance\n` +
    `- ★ The screen content MUST come from the source image and be reproduced faithfully\n` +
    `- ⛔ DO NOT imagine, redesign or invent ANY interface, dashboard, chart, icon or text on the screen\n` +
    `- ⛔ DO NOT invent boxed software or any physical retail package\n` +
    `- ⛔ DO NOT build fanned multi-device arrangements, floating screens, light rays or lens-flare composites — these are dated and hurt credibility\n` +
    `- Treat it exactly like packaging-and-contents: the device is the package, the real screenshot is the contents, and contents are never made up\n` +
    `- Keep the screen legible, undistorted, correctly proportioned, free of moiré and glare\n` +
    `- One device, one screenshot, one clear idea per frame\n\n`,

  pro:
    `=== PROFESSIONAL SERVICE — NO PHYSICAL PRODUCT (HIGHEST PRIORITY) ===\n` +
    `- This business sells expertise: legal, medical, consulting or advisory work\n` +
    `- ⛔ DO NOT invent, draw or place ANY product, package, box, bottle or branded merchandise anywhere in the frame\n` +
    `- The credible professional setting and the person are the hero (office, meeting, consultation, clinic)\n` +
    `- Authentic tools of the trade (documents, screen, notes) may appear only incidentally, never as a hero object\n` +
    `- ⛔ DO NOT generate any specific law article number, case number, statutory deadline, medical claim, efficacy figure or technical specification — professional accuracy is the client's responsibility, invented details create liability\n` +
    `- Lighting clean and trustworthy; posture conveys competence and calm authority, not sales energy\n\n`,
};



// ═══════════════════════════════════════════════════════════════════════
// 🆕 2026-08-19:⓪ 商品型態 → ① 排版 的行業版型
//
//   為什麼要有這一段?
//   原本 ① 排版只有 10 種,是照「有一個實體商品可以拍」設計的。
//   但美業(美睫/美甲)的 IG 實例顯示,他們的版型完全是另一套 ——
//   而且「施作現場」這種根本不是成果照,卻是信任感最大來源。
//   機台 / 螢幕 / 專業形象 三種也各有各的慣例,不能共用同一份清單。
//
//   ★ 鐵律:版型清單依 ⓪ 切換,不是全部混在一起讓客戶自己找。
// ═══════════════════════════════════════════════════════════════════════

// ── 美業(非醫療):美睫 / 美甲 / 美髮 / 紋繡 / SPA ────────────────────
//   三條共通鐵律(七張真實 IG 實例歸納,寫進每一個 composition):
//     ① 零商品 —— 沒有任何一張出現產品盒
//     ② 暖裸色系 —— 奶油/裸粉/米白/暖棕/木質,沒有飽和色
//     ③ 臉部真實 —— 不磨皮成假人,毛孔睫毛細節保留


// ── 醫美 / 診所 ──────────────────────────────────────────────────────
//   ⚠️ 受醫療法約束,與上面美業(化粧品法)完全不同:
//     · 前後對比照不得用於 FB/IG/LINE/Dcard(僅官網衛教可,有條件)
//     · 不得出現優惠、折扣、抽獎、贈送、分期(醫療法 61 條)
//   所以醫美沒有「成果對比」類版型,改以團隊 / 環境 / 衛教建立信任。


// ── 機台與加工件 ────────────────────────────────────────────────────
//   B2B 買家看的是技術可信度,不是漂亮。
//   最常見的死法是「網站只是線上型錄」—— 只有規格沒有應用場景與實績。


// ── 螢幕畫面 ────────────────────────────────────────────────────────
//   2026 共識:主視覺就是真實產品截圖,不是插畫、不是形象照。
//   多裝置扇形排列、飄浮螢幕加光線 = 2015 年得獎、2026 年殺轉換率。
//   ★ 我們的任務是「把客戶的真截圖放進漂亮外框」,不是生一張假介面。


// ── 專業形象 ────────────────────────────────────────────────────────
//   ⚠️ 律師受「律師推展業務規範」約束:
//     · 廣告應表明律師姓名、事務所名稱、地址、電話
//     · 不得誇大不實(不得出現勝訴率 / 保證 / 最強之類)


// ── 商品實拍(舊有 10 種,一字未改)──────────────────────────────────
const PHYSICAL_LAYOUT_KEYS = [
  'minimal_poster', 'magazine_cover', 'spec_breakdown', 'scene_lifestyle', 'dramatic_splash',
  'before_after', 'grid_showcase', 'big_statement', 'checklist_info', 'hand_hold',
];

// ★ 把行業版型併進主表,讓 LAYOUT_TEMPLATES[key] 一律查得到
// ═══════════════════════════════════════════════════════════════════════
// 🔧 2026-08-19 版型升級 —— 補齊「商品實拍」等級的規格
//
//   病灶:第一版的行業版型只寫了「拍什麼」(誰在畫面裡、做什麼),
//   沒寫「拍多好」。而「商品實拍」那十個從一開始就有九樣東西:
//     ① 主體佔畫面比例(40-55% 這種具體數字)
//     ② 留白比例(50%+ / 35-45%)
//     ③ 文字階層與各自位置(大標 / kicker / 副標 / 內文 / 標籤)
//     ④ 品牌 logo 位置
//     ⑤ 相機角度(45 度俯角)
//     ⑥ 光線方向與色溫(左上窗光 4000-5000K)
//     ⑦ 景深(淺景深 + bokeh)
//     ⑧ 背景處理
//     ⑨ Reference aesthetic(對標視覺標竿)
//   → 少了這九樣,② 設計風格選「無」時整張圖沒有任何攝影指令,
//     AI 只能給平均值。這就是「只有 30% 功力」的真正原因。
//
//   ★ 相機一律沿用既有常數 CAM_DEFAULT / CAM_PORTRAIT / CAM_MACRO,
//     不另外發明一套,否則會與 ② 設計風格層打架。
// ═══════════════════════════════════════════════════════════════════════

// ── 美業(非醫療)──────────────────────────────────────────────────
// 🩹 2026-08-24 美業基底改寫 —— RA:「美業都不好看」。
//  ★ 診斷:舊版是用【防呆】邏輯寫的,美業有 6 條禁令、0 條創作指引;
//    對照組 physical 有 0 條禁令、1 條「build the scene AROUND it」。
//    模型被禁令包圍時會選最保守的做法 → 原圖 + 換背景 = 乾淨但無聊。
//  ★ 三個放行:
//    (1) 沙龍【場景道具】可以有 —— 托盤/鑷子/乾燥花/毛巾/燈,那是環境不是商品。
//        舊版 ZERO merchandise 把所有物件一起殺掉,畫面只剩一張臉 + 空背景,構圖天生單調。
//    (2) 節慶主題可以帶入該節慶的重點色 —— 舊版鎖死裸色系,
//        跟萬聖節(橘)/農曆年(紅)直接打架,結果生出誰都不像的暗橘光(RA 實測)。
//    (3) 語氣從「不要做什麼」改成「主角是誰」。
//  🔴 但這一條【絕不放行】,而且寫得比舊版更精準:
//    睫毛長在她眼睛上、指甲長在她手上 —— 不是可以裝盒賣的東西。
//    一旦變成假睫毛片 / 假指甲片躺在盤子上,這家店就從「手藝好」
//    被講成「賣材料」,客戶的生意被說錯了。
const BEAUTY_BASE = `
- The person and their finished result are the hero — build the scene AROUND them
- Match the gender presented in the source image exactly. Men's barbering and men's perms are a normal part of this trade — never default to a female subject
- Warm nude base palette (cream, nude pink, off-white, warm brown, natural wood). When a seasonal or festive theme is specified, that theme's signature accent colour is allowed and welcome, kept muted and tasteful rather than neon
- Skin must stay real: keep pores, fine hairs, natural texture. NOT airbrushed into a mannequin
- Salon environment props are encouraged and add credibility: lash tray, tweezers, dried flowers, folded towel, soft lamp, mirror, plant, styling chair, salon basin, treatment bed linen
- ⛔ ABSOLUTE RULE — the service result must stay ON THE LIVING BODY: lashes on their eyes, nails on their hand, hair on their head. NEVER detach it into a sellable object:
  · no false-lash strip on a tray, no press-on nail set laid out
  · no wig, no hairpiece, no mannequin head, no bundle of hair extensions laid out — hair extensions must be shown already blended into the client's own hair, on their head
  · no product box, bottle, tube, jar or retail packaging anywhere
  This business sells craftsmanship performed on a living person, not merchandise`;

const BEAUTY_LAYOUTS = {
  result_closeup: {
    label: '成果特寫型',
    desc: '眼睛/指甲滿版,乾淨無場景',
    composition: `Extreme close-up of the finished service result:
- Treated area occupies 75-85% of the canvas, placed slightly off-centre on a thirds line
- Negative space 15-25%, all of it on one side — never a symmetrical border
- Quiet backdrop in a warm nude tone, thrown well out of focus. A minimal hint of the real salon may sit in that blur — a folded towel edge, a sliver of window light, a soft shadow of foliage — but nothing sharp enough to compete with the treated area
- ⛔ The subject is a living person, framed tight. Never place the result on a stand, tray or surface
- Optional single line of small caption type along the quiet edge; brand signature tiny at one bottom corner
- Soft diffused frontal light plus a subtle top fill, 4500-5000K, minimal shadow
- Shallow depth of field so the treated area is critically sharp and the backdrop falls off cleanly
- ${CAM_MACRO} f/4, macro clarity on lash fibres or nail surface texture
Reference aesthetic: Aesop product detail photography, Japanese beauty editorial close-ups, Muji catalogue macro${BEAUTY_BASE}`
  },

  // 🆕 2026-08-24 美業前後對比 —— 台灣美業社群實務裡【成效最好的形式】:
  //   「一張簡單的對比圖,讓人一目了然看出專業技術帶來的改變」。
  //   ★ 而且客戶原圖本來就是這個格式(S__192536582_0.jpg 就是上下兩格前後對比)——
  //     以前 beauty 底下沒有這個版型,客戶只好選「多格對照型」,
  //     結果同一隻眼睛被複製成四條(RA 實測 12 張全中)。
  //   ⚠️ 醫美(medical)禁止 before/after(醫療法),但美睫/美甲不受醫療法規範,
  //     所以這個版型只掛在 beauty,不掛 medical。
  beauty_before_after: {
    label: '前後對比型',
    desc: '施作前／後上下對照,美業最有效的形式',
    composition: `Two-panel before/after comparison of the SAME treated area on the same person:
- Split the canvas into two equal panels, stacked vertically (or left/right if the source framing is wide)
- Thin clean gutter between panels, 1-2% of canvas width
- IDENTICAL framing, angle, distance and lighting in both panels — the only visible difference must be the treatment itself, or the comparison is not credible
- Small discreet BEFORE / AFTER labels in the local language, placed in a quiet corner of each panel, delicate type, never large or shouty
- Same white balance and colour treatment across both panels so they read as one set
- Shallow depth in each panel with the treated area critically sharp
- ${CAM_MACRO} f/4, macro clarity on lash fibres or nail surface texture
- If the source image already contains a before/after pair, PRESERVE that pairing and simply re-stage it cleanly — do not duplicate a single state into two panels
- ⛔ ABSOLUTE RULE — BOTH panels must come from the real source imagery. NEVER generate, imagine, improve or retouch the "after" state: do not lighten pigmentation, do not even out skin tone, do not shrink pores, do not remove blemishes, do not thicken lashes, do not alter nail work. Fabricating a result is falsified efficacy evidence
- ✅ What you MAY do, and what actually makes the difference visible: normalise the two panels so they are genuinely comparable — same exposure, same white balance, same colour temperature, same angle, same distance, same background. Most before/after images fail to show the real result only because the two shots were taken under different lighting
Reference aesthetic: Japanese salon portfolio, quiet documentary comparison${BEAUTY_BASE}`
  },

  // 🩹 2026-08-24 全面改寫 —— RA 給了七張真實美業參考圖後定調。
  //  ★ 舊版三個病(RA 實測 12 張全中):
  //    (1) 只規定橫帶「多高」,沒規定「多寬」→ 直式原圖排完右邊空一大塊,
  //        模型只好隨手放個花瓶(RA:「很像小花加插圖」)
  //    (2) 沒說每格要不同 → 同一隻眼睛被複製四次
  //    (3) 留白沒有內容 → 版面看起來未完成
  //  ★ 正解(參考 MARU MARU LASH SALON 那類真實貼文):
  //    留白【不是問題】,留白【空著】才是問題 —— 那塊該放 LOGO 和服務名稱。
  //    而且每一格要標出【不同的服務項目】(原生睫毛/嫁接/塑型/塑型+隔離精華),
  //    那才是有用的對照,不是四張一樣的圖疊起來。

  // 🆕 2026-08-24 大圖 + 側邊小格(RA:「這個分隔方式更好」)
  hero_side_grid: {
    label: '主圖側格型',
    desc: '一張大人像 + 側邊 2-3 格細節,層次感最好',
    composition: `Asymmetric hero-and-details layout:
- One large hero image occupying 55-65% of the canvas on one side: a portrait or three-quarter face showing the finished result in context, the person looking naturally away from camera or softly down
- The remaining 35-45% is a vertical stack of 2-3 smaller detail frames: macro crops of the treated area from different angles
- Thin consistent gutters, 0.5-1% of canvas width, aligned so the outer edges of the stack line up flush with the hero image
- ⛔ The detail frames must each show something DIFFERENT from the hero and from each other — a different angle, a different eye, a different stage
- Unified colour grade across hero and details: same white balance, same warmth, so they read as one shoot rather than a collage
- Optional tiny studio signature in one corner of the hero image
- ${CAM_MACRO} f/4 on the detail frames; the hero image may use a slightly wider framing
Reference aesthetic: Korean beauty editorial spreads, salon portfolio hero cards${BEAUTY_BASE}`
  },

  // 🆕 2026-08-24 超近距離細節(RA:「圖4 那種超近距離照片細節」)
  macro_detail: {
    label: '極致細節型',
    desc: '單眼/單指超近距離,看得見纖維與反光',
    composition: `CROP OVERRIDE — this layout deliberately shows ONLY a body detail, never a whole face. The face-preservation rule applies to the visible region only; the rest of the head is intentionally cropped away:
- Frame ONE eye (or ONE finger/nail) so that the eye socket, lashes and the brow directly above fill the frame corner to corner
- ⛔ The mouth, chin, jawline, mask and neck must be entirely OUTSIDE the frame. If a mask is visible, you have not cropped close enough — push in further
- ⛔ Do NOT show both eyes, do NOT show a three-quarter face, do NOT leave background walls or furniture around the head
- Correct framing test: the lash line should span roughly half the canvas width; the brow sits near the top edge; the lower lid and a little cheek fill the bottom
- The treated area occupies 85-95% of the canvas — this is a technical showcase, get close
- Individual lash fibres, their taper and separation, or individual nail surface texture must be resolvable
- Catchlight visible in the iris if the subject is an eye; the eye should read wet and alive, never plastic
- Skin around the treated area keeps pores and fine downy hair — the realism of the skin is what makes the craft believable
- Plain quiet backdrop falling completely out of focus, warm nude or soft neutral
- Soft diffused frontal light plus gentle top fill, 4500-5000K, no harsh specular hotspots on the skin
- ${CAM_MACRO} f/2.8-4, focus plane exactly on the lash line or nail surface
Reference aesthetic: cosmetic technical photography, Japanese beauty macro editorial${BEAUTY_BASE}`
  },

  // 🆕 2026-09-07 膚質細節型 —— 補「做臉/臉部保養」這一塊。
  //   病灶:極致細節型硬性要求「嘴、下巴、口罩必須在框外」,做臉的臉頰特寫直接卡死。
  //   ⚠️ 只呈現「當下真實膚況」,不做前後差異 —— 淡斑/美白屬化粧品法禁用效能宣稱,
  //     用 AI 生一張「斑變淺」等於偽造療效證據。要做前後,請用「前後對比型」+ 真實兩張照片。
  skin_detail: {
    label: '膚質細節型',
    desc: '臉頰/鼻翼膚質特寫,呈現當下真實光澤與細緻度(做臉/保養適用)',
    composition: `CROP OVERRIDE — a macro study of facial SKIN QUALITY on one region of the face:
- Frame ONE region only — the cheek and the side of the nose, or the under-eye and cheekbone — filling the canvas corner to corner
- The skin region occupies 85-95% of the canvas. Part of an eye, a brow or the corner of the mouth may enter the frame naturally as an anchor; a full face is NOT this layout
- ⛔ Do NOT show the whole face, do NOT leave background walls or furniture around the head
- The point of this layout is that a macro lens with proper lighting reveals what the naked eye can see but a phone camera cannot: real luminosity, fine surface refinement, well-settled makeup, a healthy hydrated sheen
- Pores, fine downy hair and natural micro-texture MUST stay visible and resolvable — refined skin still has texture. Airbrushed plastic skin reads as fake and destroys the whole point
- ⛔ ABSOLUTE RULE — reproduce the skin condition EXACTLY as supplied. Do NOT lighten pigmentation, do NOT fade freckles or age spots, do NOT even out redness, do NOT erase blemishes, do NOT shrink pores. This layout documents real current condition; fabricating an improvement is falsified efficacy evidence and is illegal in Taiwanese cosmetic advertising
- ✅ What you MAY do is light it properly: soft wrap-around key with a gentle top fill so the natural sheen and surface refinement read clearly — good lighting, not a new face
- Plain quiet backdrop falling completely out of focus, warm nude or soft neutral
- Soft diffused light at 4500-5000K, broad and wrapping, no harsh specular hotspot
- ${CAM_MACRO} f/2.8-4, focus plane exactly on the skin surface
Reference aesthetic: Japanese skincare technical photography, La Mer / SK-II macro skin detail, dermatological documentation with an editorial finish${BEAUTY_BASE}`
  },

  in_session: {
    label: '施作現場型',
    desc: '師傅工作中、環形燈、客人躺著 —— 信任感來源',
    composition: `Documentary shot of the service being PERFORMED, not the finished result:
- Technician and client together occupy 60-70% of the canvas; the working hands sit on a thirds intersection
- Client reclining, eyes closed, relaxed; technician mid-work with tool in hand
- Ring light or soft overhead lamp visible in frame as part of the environment, creating a soft catchlight
- Studio surroundings only suggested through shallow depth of field — softly blurred, never itemised
- ⛔ Do NOT populate the background with a checklist of props; whatever appears must plausibly belong to THIS studio and must stay out of focus
- Text, if any, overlaid directly on the image in a quiet low-detail area with a soft dark scrim for legibility — do NOT split the canvas into a colour block
- Warm 4000-4500K key from the ring light, gentle ambient fill, natural falloff
- ${CAM_DEFAULT} f/2.8, shallow depth isolating the hands
- ⛔ CONTINUITY RULE — the work being performed MUST match the result in the source image. If the source shows dense volume lashes, the technician cannot be applying sparse natural ones; if the source shows a plain milk-tea single colour, the nail on the table cannot be houndstooth. This is the SAME client and the SAME session — any mismatch is instantly spotted by anyone in the trade and destroys credibility
- ⛔ Do NOT invent a different service: lashes stay lashes, nails stay nails, hair stays hair, matching the source
- ★ This layout sells trust and craft — it intentionally does NOT showcase the result
Reference aesthetic: Aesop store documentary photography, Kinfolk artisan features, behind-the-scenes editorial${BEAUTY_BASE}`
  },

  model_editorial: {
    label: '模特情境型',
    desc: '完妝人像 + 質感材質,時尚寫真',
    composition: `Fashion-editorial portrait wearing the service result:
- Half or three-quarter body, subject occupying 45-60% of canvas, placed off-centre with the gaze leading into the empty side
- Negative space 35-45%, reserved for a serif display headline in the upper third and a short caption line beneath
- Styling supported by soft natural materials and organic textures, chosen sparingly — at most one supporting element, never a styled arrangement
- ⛔ Do NOT assemble a prop collection; a cluttered flat-lay of decorative objects breaks the editorial mood
- Editorial side light with gentle falloff, 4500K, soft shadow on the shaded cheek
- Shallow depth of field, background reading as a soft nude wash
- ${CAM_PORTRAIT} f/2, creamy separation
- ★ RETOUCH EXCEPTION — this layout only: editorial-grade beauty retouching IS permitted here, unlike every other beauty layout. Even out skin tone, soften texture gently, add a clean contoured glow and magazine-grade colour grading, so the subject reads as a professional model shot
- ⛔ But identity is untouchable: the same face, same features, same face shape, same skin tone family, same hairline as the source. Retouch the finish, never the person
- ⛔ The service result stays PIXEL-PERFECT: lash density, curl and length, nail colour and shape, hair cut and colour must match the source exactly — the craft is what is being sold and must not be "improved"
- If the subject wears a face mask in the source, you may remove it and reconstruct the lower face naturally in keeping with their visible features — or crop above it. Never leave a half-rendered or distorted mask edge
Reference aesthetic: &Premium beauty pages, Aesop campaign portraits, Japanese lifestyle magazine covers${BEAUTY_BASE}`
  },

  mirror_selfie: {
    label: '自拍風型',
    desc: '客人鏡子自拍,刻意不精緻',
    composition: `Casual client-style mirror selfie, deliberately unpolished:
- Subject fills 60-75% of the canvas, framing slightly off, natural handheld tilt of 3-8 degrees
- Phone visible in hand or reflected in the mirror
- Ordinary indoor lighting at mixed 3000-5000K colour temperature, mild everyday grain — NOT a studio setup
- Shot on an iPhone 17 Pro Max rear camera — modern smartphone computational photography: wide lens, deep-ish focus, natural HDR, slight sensor noise in shadows, the exact look of a real phone photo
- No reserved text area: any caption sits casually over the image like a story sticker would
- Deeper focus than an editorial shot, everything reasonably sharp, no creamy bokeh
- ✅ Phone-app level beautification IS expected and welcome — this is how real people actually post: even out skin tone, gentle smoothing, a light contour and brightening pass, subtle warm filter. Real customers never post an unedited selfie
- ⛔ But keep it at PHONE-FILTER level, not studio retouching: pores and real skin still readable, no face-slimming distortion, no changed features, no plastic finish
- ⛔ Do NOT add professional lighting and do NOT clean up or restage the background — the ordinary room is what makes it read as genuine
- If the source was taken BY the technician rather than the client, restage it as a self-shot: phone in the subject's own hand or reflected in the mirror, natural handheld tilt
- Feels like a real customer posting to their own story, NOT a brand campaign
Reference aesthetic: real Instagram story screenshots, unedited user-generated content${BEAUTY_BASE}`
  },

  question_headline: {
    label: '問句知識型',
    desc: '專業者的知識提問(「接睫毛後真的不能碰水嗎?」「光療其實有分強度?」)',
    composition: `Split composition, knowledge/FAQ post format:
- One half of the canvas (left or top, 45-55%) is a solid warm nude colour block holding a large question headline in Traditional Chinese
- Headline set in 2-3 lines maximum, generous letter spacing, aligned left or right — never centred
- Optional small sub-line directly beneath the headline at roughly a third of its size
- The other half is the photograph of the treated area or the studio, filling its half edge to edge
- Tiny studio signature in the outer corner of the colour block
- Photograph lit with soft even diffused light at 4500-5000K so it reads as a calm backdrop rather than competing with the type
- Moderate depth keeping the photographic half readable throughout
- ${CAM_MACRO} f/4 on the photographic half
- ★ The flat colour block is intentional design, NOT empty unfinished space
- ★ EDITORIAL INTENT — this is a knowledge post by a practitioner to their audience, not a sales post. The headline should read as a professional myth-buster or a genuine technical question the trade knows the answer to ("接睫毛後真的不能碰水嗎?", "光療其實有分強度?", "原來大家的睫毛都接錯了?")
- ⛔ Do NOT render promotional language: no discount, no price, no limited-time urgency, no call-to-action button. Authority is the product here
Reference aesthetic: Japanese pharmacy educational posters, Muji information signage, editorial FAQ spreads${BEAUTY_BASE}`
  },

  booking_info: {
    label: '預約資訊型',
    desc: '服務項目與預約管道(不編造價格時間)',
    composition: `Information card layout for booking conversion:
- Structured text block occupying 55-65% of the canvas: service items in a neat aligned list, comfortable line spacing, phone-readable sizing
- Supporting photograph of the studio or a result occupying a minor 25-35% area at one corner or along one edge
- Bottom band 10-15%: booking channel line rendered as small clean text
- Left-aligned typographic grid, clear hierarchy of three levels only
- ⛔ Do NOT invent prices, session lengths, available slots or phone numbers — leave those areas as clean readable space for the client to fill
- Photograph lit evenly with soft diffused daylight at 5000K, low contrast so text stays dominant
- Deep focus keeping the supporting image fully readable
- ${CAM_DEFAULT} f/4
- Layout is calm and readable — an information card, not a discount flyer
Reference aesthetic: Muji in-store service cards, Japanese clinic information posters${BEAUTY_BASE}`
  },
};
// ── 醫美 / 診所 ──────────────────────────────────────────────────────
const MEDICAL_BASE = `
- Calm clinical palette: white, warm grey, soft beige, muted sage. Clean and reassuring, never flashy
- ⛔ NO price, NO discount, NO percentage off, NO gift, NO countdown, NO promotional badge or sticker anywhere
- ⛔ NO before/after split, NO comparison arrow, NO result-guarantee visual language
- Lighting even and honest; no dramatic beauty retouching that implies a guaranteed outcome`;

const MEDICAL_LAYOUTS = {
  med_doctor_portrait: {
    label: '醫師形象型',
    desc: '醫師個人形象照,白袍 / 診間背景',
    composition: `Professional physician portrait:
- Doctor occupies 40-55% of canvas, upper body, positioned on a thirds line with the open side ahead of the gaze
- Negative space 35-45%: name and specialty set in two clean lines in the upper or lower third of that space
- Background is the real clinic softly out of focus, or a plain neutral wall at 20-30% brightness above mid-grey
- Even broad key light from 45 degrees with a soft fill, 5000K, no hard shadow on the face
- Shallow but controlled depth: eyes critically sharp, background a smooth wash
- ${CAM_PORTRAIT} f/2.8
- ★ WARDROBE UPGRADE IS ALLOWED: if the source shows the subject in casual clothes, restyle them into appropriate professional attire and place them in a proper studio-lit portrait setting — that is the entire purpose of this layout
- ⛔ IDENTITY IS UNTOUCHABLE: the same person, same facial features, same face shape, same skin tone, same hairline, same age, same build, same glasses if worn. Change the clothing and the setting, NEVER the person. A portrait that is not recognisably them is worthless to the client
- Retouching stays at professional-headshot level: clean, flattering light and tidy skin — never a different face
Reference aesthetic: Japanese clinic brand photography, corporate annual-report portraiture${MEDICAL_BASE}`
  },

  med_facility: {
    label: '診所環境型',
    desc: '診間 / 儀器 / 候診區實景',
    composition: `Clinic interior showcase:
- Wide shot with a single-point or two-point perspective, room filling 85-95% of canvas
- Horizon line placed at roughly one third, verticals kept perfectly straight
- Equipment present but understated, surfaces clean, arrangement orderly
- Reserved quiet area of 15-20% at the top or along one wall for a short caption line
- Soft even daylight-balanced illumination 5000K, no harsh pools or hotspots
- Deep focus so the whole room reads sharp
- ${CAM_DEFAULT} f/8
- ⛔ ARCHITECTURE IS FIXED: reproduce the real space as supplied. Do NOT add or move walls, windows, doors, columns, staircases or built-in furniture; do NOT enlarge the room, raise the ceiling or invent an extra area. A space the visitor cannot recognise on arrival is a misrepresentation
- ✅ What you MAY do is photograph it well: correct the verticals, clean and tidy the surfaces, balance the exposure, warm the light, remove clutter and cables — beautify the photograph, not the floor plan
- ⛔ EQUIPMENT IS FIXED: reproduce every machine and instrument exactly as it appears in the source. Do NOT swap one device for another, do NOT invent equipment the clinic does not own, do NOT add brand names or control-panel readouts. A hair-removal laser must not become a dental scaler
Reference aesthetic: Japanese architectural interior photography, minimal clinic brand sites${MEDICAL_BASE}`
  },

  med_team: {
    label: '醫療團隊型',
    desc: '醫療團隊合影,建立規模與信任',
    composition: `Medical team group portrait:
- 3-8 staff in a balanced staggered arrangement occupying 55-70% of canvas width, every face fully visible
- Lower band 15-20% left clear for the clinic name in restrained type
- Clinic interior behind, softly defocused but still readable as a real place
- Broad even lighting across all faces, 5000K, no single dominant highlight
- Moderate depth of field so every person stays sharp
- ${CAM_DEFAULT} f/5.6
- ⛔ ABSOLUTE RULE — USE ONLY THE REAL PEOPLE IN THE SOURCE IMAGE. Do NOT add, duplicate, clone or invent a single additional person. If the source shows three people, the final image shows those three people and nobody else
- ⛔ Do NOT pad the frame with generated faces to make the group look larger. A fabricated team or class is false advertising, and in a licensed or professional setting it is the client who carries the liability
- ✅ If the real group is small, compose for it honestly: tighter framing, closer arrangement, shallower background — a well-composed small group looks confident, a padded one looks fake
Reference aesthetic: Japanese hospital brand books, professional firm group portraits${MEDICAL_BASE}`
  },

  med_consult: {
    label: '諮詢情境型',
    desc: '醫師與客人對談,強調術前評估',
    composition: `Consultation scene:
- Doctor and client seated across a desk, the pair occupying 60-70% of canvas, shot slightly off-axis rather than square-on
- Desk surface in the lower third with documents or a tablet as incidental props only
- Reserved quiet area 20-25% for a short caption
- Warm even indoor lighting 4500K from a window direction, both faces evenly lit
- Moderate depth keeping both figures readable, background gently soft
- ${CAM_DEFAULT} f/4
- Emphasis on communication and assessment, never on a procedure
Reference aesthetic: Japanese medical brand photography, calm documentary consultation imagery${MEDICAL_BASE}`
  },

  med_education: {
    label: '衛教說明型',
    desc: '知識性大字 + 說明,不談療效',
    composition: `Health-education information post:
- Large clear headline in Traditional Chinese occupying the upper third, 2 lines maximum, left-aligned
- Body area with 2-4 short explanatory lines at roughly a third of headline size, set in a narrow column
- Supporting visual is abstract or environmental (clinic detail, soft gradient, simple geometric shape) occupying 30-40% at one side or the lower area — NOT a treated body part
- Negative space 30-40%, deliberate and even
- Flat even daylight-balanced illumination at 5000K on any photographic element so type stays dominant
- Deep focus, everything evenly sharp
- ${CAM_DEFAULT} f/5.6
- ⛔ Do NOT render any efficacy claim, success rate, number of cases or guarantee wording
Reference aesthetic: Japanese public-health posters, Muji information design${MEDICAL_BASE}`
  },
};

// ── 課程與體驗 ────────────────────────────────────────────────────────
const COURSE_BASE = `
- Natural unforced atmosphere throughout — honest and lived-in, never a staged stock-photo look. Where people appear, they show real effort and real posture, not rehearsed smiles
- ⛔ Do NOT render any course name, schedule, date, time, price or enrolment figure — these are the client's to fill in, and invented ones mislead students
- ⛔ Do NOT invent certification logos, association marks or accreditation badges`;

const COURSE_LAYOUTS = {
  in_class: {
    label: '上課現場型',
    desc: '老師帶動作、學員在練 —— 信任感來源',
    composition: `Documentary shot of a class in progress, FULL-BLEED:
- The scene fills the entire canvas edge to edge — this is a reportage frame, do NOT split the canvas into a colour block or crop the photo into a floating card
- Instructor actively teaching, placed on a thirds intersection, occupying 25-35% of frame height
- Several students visible behind or beside at genuinely different stages of the movement, receding into depth
- Any headline sits directly ON the image in the calmest low-detail region, with a soft gradient scrim behind it for legibility; keep it clear of the top and bottom 12% so it survives feed cropping
- Real studio lighting: large window key from one side at 4500-5000K, wooden floor bouncing warm fill, visible falloff into the room
- ${CAM_DEFAULT} f/2.8, mid-wide framing, shallow enough to separate the instructor from the room
- ⛔ Do NOT add decorative illustration, botanical line art, drawn motifs or paper textures — this is a photograph, not a poster
- ★ Sells trust and teaching quality, NOT a perfect final pose
Reference aesthetic: lululemon and Alo Yoga brand documentary imagery, Kinfolk workshop features${COURSE_BASE}`
  },

  student_practice: {
    label: '學員練習型',
    desc: '單人動作特寫,閉眼不看鏡頭',
    composition: `Single practitioner in mid-practice:
- Figure occupies 50-65% of canvas, placed off-centre with the extension of the movement leading into the open space
- Negative space 30-40% on the leading side, reserved for a short serif headline in the upper third
- Eyes closed or gaze following the natural direction of the movement; never staring into the lens
- Clean uncluttered background: plain wall, floor sweep or soft window wash at low contrast
- Directional soft key from one side at 4500K modelling the body line, gentle rim on the shoulder
- Shallow depth isolating the figure from the background
- ${CAM_PORTRAIT} f/2.5
- NOT the most extreme variation — a well-extended, readable line photographs better
- ★ THIS LAYOUT COVERS BOTH KINDS OF CLASS. For movement-based teaching (yoga, dance, fitness, martial arts) use the extended body line described above. For seated or desk-based learning (languages, exam prep, AI and software courses, art, music, crafts) the same principles apply to a person absorbed in the work: hands on the keyboard, pen, instrument or tool; gaze down on the task; posture showing genuine concentration. Read the source image and follow what the class actually is — never force a yoga pose onto a language class
Reference aesthetic: Alo Yoga campaign stills, Japanese wellness editorial; for seated learning, Japanese cram-school and workshop documentary photography${COURSE_BASE}`
  },

  outdoor_class: {
    label: '戶外課程型',
    desc: '自然環境 / 逆光,適合戶外與體驗活動',
    composition: `Outdoor practice, FULL-BLEED, using one of two proven compositions:
- Either: surrounding trees or terrain framing and enclosing the figure, nature acting as a natural border, figure at 20-30% of frame height
- Or: strong backlight with the figure overlapping the light source, producing a luminous rim and a quiet elevated mood
- Environment reads clearly; the practitioner remains the unmistakable focal point on a thirds intersection
- Any text overlaid on the sky or an open low-detail area, clear of the top and bottom 12%
- Golden-hour or soft-overcast natural daylight 5000-5600K, honest colour, visible atmospheric depth
- ${CAM_DEFAULT} f/4, wide enough to establish place
- ⛔ No studio look, no added decorative graphics
Reference aesthetic: outdoor yoga campaign photography, Patagonia and Snow Peak brand imagery${COURSE_BASE}`
  },

  group_photo: {
    label: '團體合照型',
    desc: '強調人數與氣氛,避免拍起來沒幾個人',
    composition: `Group portrait of a full class:
- Shoot from slightly above and let the REAL group fill the frame as fully as it honestly can — compose tighter rather than adding anyone
- Staggered rows or a curved formation so every face is visible, nobody hidden behind another
- Lower band 12-18% left clear for the studio name in restrained type
- Relaxed genuine expressions with natural variety of posture, never a rigid line-up
- Broad even lighting across the entire group 5000K, venue visible behind and readable
- Moderate depth so every face stays sharp
- ${CAM_DEFAULT} f/5.6
- ⛔ ABSOLUTE RULE — USE ONLY THE REAL PEOPLE IN THE SOURCE IMAGE. Do NOT add, duplicate, clone or invent a single additional person. If the source shows three people, the final image shows those three people and nobody else
- ⛔ Do NOT pad the frame with generated faces to make the group look larger. A fabricated team or class is false advertising, and in a licensed or professional setting it is the client who carries the liability
- ✅ If the real group is small, compose for it honestly: tighter framing, closer arrangement, shallower background — a well-composed small group looks confident, a padded one looks fake
Reference aesthetic: Japanese school and workshop commemorative photography${COURSE_BASE}`
  },

  instructor_intro: {
    label: '師資介紹型',
    desc: '老師個人形象,建立專業',
    composition: `Instructor portrait:
- Teacher occupies 40-55% of canvas, mid or upper body, on a thirds line
- Negative space 35-45% reserved: name in a display face on one line, title beneath at a third of that size
- Teaching environment behind, softly defocused so the person stays dominant
- Soft window key at 45 degrees, 4500K, gentle fill, natural catchlight in the eyes
- Shallow depth, background a smooth wash
- ${CAM_PORTRAIT} f/2.8
- Confident approachable expression, posture suggesting capability rather than performance
- ★ WARDROBE UPGRADE IS ALLOWED: if the source shows the subject in casual clothes, restyle them into appropriate professional attire and place them in a proper studio-lit portrait setting — that is the entire purpose of this layout
- ⛔ IDENTITY IS UNTOUCHABLE: the same person, same facial features, same face shape, same skin tone, same hairline, same age, same build, same glasses if worn. Change the clothing and the setting, NEVER the person. A portrait that is not recognisably them is worthless to the client
- Retouching stays at professional-headshot level: clean, flattering light and tidy skin — never a different face
Reference aesthetic: lululemon ambassador portraits, Japanese studio profile photography${COURSE_BASE}`
  },

  studio_space: {
    label: '空間環境型',
    desc: '教室 / 場地實景,無人',
    composition: `Empty practice space:
- Wide interior filling 85-95% of canvas, single-point or two-point perspective, verticals kept straight
- Nobody in frame, or a single figure far away and out of focus
- Flooring leading into the room, natural light source visible or implied
- Reserved quiet area 15-20% along the top or one wall for a short caption
- Natural window light 5000K, honest colour, no heavy grading, gentle falloff into corners
- Deep focus so the whole room reads sharp
- ${CAM_DEFAULT} f/8
- ⛔ ARCHITECTURE IS FIXED: reproduce the real space as supplied. Do NOT add or move walls, windows, doors, columns, staircases or built-in furniture; do NOT enlarge the room, raise the ceiling or invent an extra area. A space the visitor cannot recognise on arrival is a misrepresentation
- ✅ What you MAY do is photograph it well: correct the verticals, clean and tidy the surfaces, balance the exposure, warm the light, remove clutter and cables — beautify the photograph, not the floor plan
Reference aesthetic: Japanese architectural interiors, Muji store photography, Kinfolk spaces${COURSE_BASE}`
  },
};
// ── 命理與玄學 ────────────────────────────────────────────────────────
const MYSTIC_BASE = `
- Muted contemplative palette: deep indigo, warm amber, aged paper tones, brass, dark wood. Light is low, warm and directional
- ⛔ Do NOT assemble a props collection; whatever appears must plausibly belong to THIS practitioner's own table
- ⛔ Do NOT render any guarantee or certainty claim: 保證 / 必準 / 百分百 / 一定 / 神準 / 改運 / 化解災厄 / 消業障
- ⛔ Do NOT render any medical or health-effect wording: 治療 / 改善失眠 / 調整體質 / 化解病氣
- ⛔ Do NOT depict religious deity statues, temple altars or objects of active worship`;

const MYSTIC_LAYOUTS = {
  reading_session: {
    label: '占卜現場型',
    desc: '諮詢桌面、雙手與牌陣,不露臉',
    composition: `Over-the-table reading scene, FULL-BLEED:
- Shot from directly overhead or at a low 30-degree three-quarter angle; the table surface fills 80-90% of canvas
- Hands and the spread occupy 35-50%, placed on a thirds intersection, faces cropped out of frame entirely
- Any caption overlaid on an empty region of the cloth, clear of the top and bottom 12%
- Single warm low-key source from one side at 3000-3500K, falling across the table and dying into shadow at the far edge
- Shallow depth: the near cards critically sharp, the far edge softly falling away
- ${CAM_MACRO} f/2.8
- Intimate and unhurried, the feeling of a private consultation
- ⛔ THE PRACTITIONER'S OWN TOOLS ONLY: reproduce the cards, board, stones, compass or charts exactly as supplied — the real deck, the real backs, the real spread. Do NOT invent card artwork, symbols, glyphs, inscriptions, constellations or a different divination system. What is on the table is what is on the table
Reference aesthetic: Kinfolk still-life features, Japanese craft documentary photography${MYSTIC_BASE}`
  },

  tool_closeup: {
    label: '器物特寫型',
    desc: '牌 / 盤 / 石的質感特寫',
    composition: `Macro study of the practitioner's own instruments:
- Object occupies 60-75% of canvas, placed off-centre with negative space falling on one side
- Extreme close-up on the tools as supplied — card edges, printed surfaces, metal rims, stone facets
- Dark uncluttered background at 10-20% brightness so the object separates completely
- Raking light from one side at 3000K revealing texture: paper grain, engraved lines, mineral clarity
- Very shallow depth, one plane critically sharp and the rest falling into softness
- ${CAM_MACRO} f/2.8
- ⛔ Reproduce the objects as supplied; do NOT invent card artwork, symbols, glyphs or inscriptions
Reference aesthetic: luxury watch macro photography, Aesop material detail shots${MYSTIC_BASE}`
  },

  master_portrait: {
    label: '老師形象型',
    desc: '命理師人像,沉穩不神化',
    composition: `Practitioner portrait:
- Subject occupies 40-55% of canvas, seated or standing at the consultation space, on a thirds line
- Negative space 35-45% reserved for name and discipline in small restrained typography
- Working environment softly present behind — shelving, table surface, warm lamp — all defocused
- Gentle low-contrast key from one side at 3500-4000K, soft shadow retained on the shaded cheek
- Shallow depth, background a warm dark wash
- ${CAM_PORTRAIT} f/2.8
- Grounded and credible, never theatrical or supernatural
Reference aesthetic: Japanese craftsman portrait series, editorial profile photography${MYSTIC_BASE}`
  },

  mystic_space: {
    label: '空間氛圍型',
    desc: '諮詢空間實景,營造安心感',
    composition: `Consultation room interior:
- Wide interior filling 85-95% of canvas, verticals straight, one warm light source anchoring the composition
- No people in frame, arrangement calm and orderly
- Reserved quiet area 15-20% for a short caption line
- Low ambient level with a single warm source at 3000K creating gentle pools of illumination and deep quiet corners
- Deep enough focus that the room reads clearly, with the far corners softening naturally
- ${CAM_DEFAULT} f/5.6
- Feels private, safe and unrushed — a place to talk, not a shrine
- ⛔ ARCHITECTURE IS FIXED: reproduce the real space as supplied. Do NOT add or move walls, windows, doors, columns, staircases or built-in furniture; do NOT enlarge the room, raise the ceiling or invent an extra area. A space the visitor cannot recognise on arrival is a misrepresentation
- ✅ What you MAY do is photograph it well: correct the verticals, clean and tidy the surfaces, balance the exposure, warm the light, remove clutter and cables — beautify the photograph, not the floor plan
Reference aesthetic: Japanese ryokan interior photography, moody architectural stills${MYSTIC_BASE}`
  },

  mystic_headline: {
    label: '觀點大字型',
    desc: '一句話大字 + 氛圍背景',
    composition: `Statement-led composition:
- A single short line of large Traditional Chinese type occupying the middle band, 1-2 lines maximum, left- or right-aligned never centred
- Type occupies 25-35% of canvas height with generous letter spacing
- Background atmospheric and abstract: soft gradient, textured paper, or out-of-focus warm light at low contrast
- Negative space 45-55%, deliberate and calm
- Small practitioner signature at one bottom corner
- Very soft even illumination at 3500-4000K so nothing competes with the type
- Deep focus across the background wash
- ${CAM_DEFAULT} f/4
- ⛔ The statement must stay reflective — no prediction, no promise, no outcome claim
Reference aesthetic: Japanese poetry posters, minimal editorial type pages${MYSTIC_BASE}`
  },
};

// ── 旅遊與行程 ────────────────────────────────────────────────────────
const TRAVEL_BASE = `
- ⛔ Do NOT invent or beautify a destination: the place shown must be the real location supplied, not an idealised version
- ⛔ Do NOT add landmarks, buildings, mountains or coastline that are not in the source image — travel advertising must match the actual itinerary document
- ⛔ Do NOT render itinerary details, day counts, prices, departure dates or seat availability
- Natural daylight and honest colour; avoid oversaturated postcard grading that misrepresents the place`;

const TRAVEL_LAYOUTS = {
  landmark_hero: {
    label: '地標主圖型',
    desc: '真實地標滿版 + 地名(Klook 公式)',
    composition: `Single destination hero, FULL-BLEED vertical-friendly framing:
- The real landmark fills 85-95% of canvas, shot at its most recognisable angle, horizon on a thirds line
- Place name set large and clean in the lower third or upper third, clear of the outer 12% so feed cropping cannot cut it
- Optional small activity-count or category line beneath the place name at a third of its size
- Soft gradient scrim behind the type where it sits over detail, so the photograph stays visible through it
- Golden hour or bright soft daylight 5000-5600K, honest colour, crisp atmospheric depth
- Deep focus, foreground to horizon sharp
- ${CAM_DEFAULT} f/8
- ★ One place, one frame — do not collage multiple destinations together
Reference aesthetic: Klook and Airbnb destination pages, National Geographic Travel covers${TRAVEL_BASE}`
  },

  itinerary_grid: {
    label: '行程多格型',
    desc: '同一趟行程的幾個地點並列',
    composition: `Multi-panel layout showing several stops from ONE trip:
- 2-4 equal panels, thin consistent gutters at 1-2% of canvas width
- Uniform colour treatment, white balance and contrast across all panels so they read as one journey
- Small clean label area under or over each panel for the place name, same position and size in every panel
- Each panel composed with its own subject on a thirds line, shot at a comparable distance
- Consistent daylight 5000-5600K across panels; if the source images differ, harmonise rather than restyle
- Deep focus in every panel so each location reads clearly
- ${CAM_DEFAULT} f/8
- ⛔ Every panel must come from the supplied images — do not fill an empty panel with an invented view
Reference aesthetic: Klook itinerary cards, Japanese travel magazine spreads${TRAVEL_BASE}`
  },

  activity_scene: {
    label: '體驗現場型',
    desc: '遊客正在體驗的畫面',
    composition: `Travellers mid-experience, FULL-BLEED:
- People occupy 30-45% of canvas, placed on a thirds intersection, actively engaged rather than posing
- Environment clearly readable behind so the location stays identifiable
- Candid unposed feeling, natural movement, faces showing genuine reaction
- Any text overlaid on a calm region with a soft scrim, clear of the outer 12%
- Natural available daylight 5000-5600K, honest colour, slight motion where it reads as life
- Moderate depth balancing people and place
- ${CAM_DEFAULT} f/4
Reference aesthetic: Airbnb Experiences photography, travel documentary reportage${TRAVEL_BASE}`
  },

  local_food: {
    label: '在地美食型',
    desc: '當地飲食特寫',
    composition: `Local food close-up:
- Dish occupies 60-75% of canvas, shot from directly overhead or at a low 20-degree table angle
- Table surface and immediate surroundings visible enough to suggest the real setting where it is eaten
- Negative space 20-30% on one side for a short caption line
- Warm natural window light from one side at 4000-4500K, soft shadow giving the food dimension
- Shallow depth with the nearest edge of the dish critically sharp
- ${CAM_MACRO} f/2.8, appetising texture without heavy retouching
- ⛔ Do NOT invent additional dishes, garnishes or table settings not present in the source
Reference aesthetic: Japanese food magazine photography, Kinfolk table features${TRAVEL_BASE}`
  },

  accommodation: {
    label: '住宿空間型',
    desc: '飯店 / 民宿房間與空間',
    composition: `Accommodation interior:
- Wide interior filling 85-95% of canvas, two-point perspective, verticals kept perfectly straight
- Bed or main feature anchored on a thirds line, window light source visible where possible
- Reserved quiet area 15-20% for a short caption
- Balanced ambient exposure 4500-5000K holding both the room interior and the window without blowing out
- Deep focus, foreground to back wall sharp
- ${CAM_DEFAULT} f/8
- ⛔ Reproduce the space faithfully: do NOT add furniture, balconies or amenities that are not in the source image — accommodation advertising must match what the guest actually receives
- ⛔ ★ Whatever is visible through the window MUST stay exactly as supplied. Do NOT upgrade a car park, wall or alley into a sea view, mountain view or city skyline — a fabricated view is the single most common and most actionable misrepresentation in accommodation advertising
Reference aesthetic: Japanese ryokan brand photography, high-end hotel interior stills${TRAVEL_BASE}`
  },

  transport_move: {
    label: '交通移動型',
    desc: '列車 / 車窗 / 移動中的旅途感',
    composition: `Journey-in-motion frame, FULL-BLEED:
- Window or platform framing the passing view, the opening occupying 45-60% of canvas
- Traveller present as a small figure or seen from behind, never dominating — the journey is the subject
- Any text on the calm interior area, clear of the outer 12%
- Available daylight through the window 5000-5600K with a darker interior giving natural contrast
- Shallow depth on the interior with natural motion blur in the passing landscape where it reads as movement
- ${CAM_DEFAULT} f/4
Reference aesthetic: Japanese railway campaign photography, travel editorial reportage${TRAVEL_BASE}`
  },
};
// ── 機台與加工件 ──────────────────────────────────────────────────────
const EQUIP_BASE = `
- Cool industrial palette: cool white, silver, graphite, steel blue. NO warm lifestyle tones, NO cozy domestic feel
- Surfaces must read as measurable and precise: crisp edges, accurate geometry, honest material finish
- ⛔ NO retail box, NO consumer packaging, NO branded product container
- ⛔ Do NOT invent specification numbers, tolerance figures, certification marks or standards logos`;

const EQUIP_LAYOUTS = {
  eq_machine_full: {
    label: '機台全貌型',
    desc: '乾淨背景、完整機身,型錄主圖',
    composition: `Full machine catalogue shot:
- Machine occupies 55-70% of canvas, shown three-quarter, entire body within frame with generous margin for catalogue cropping
- Seamless cool-neutral backdrop, subtle gradient darker at the base, soft contact shadow grounding the machine
- Negative space 30-40%, one side reserved for model name and a short spec line
- Broad even industrial key from upper left plus a fill from the right, 5600K, revealing panel lines and controls without glare
- Deep focus, front edge to rear panel sharp
- ${CAM_DEFAULT} f/11
Reference aesthetic: DMG MORI and Fanuc catalogue photography, industrial equipment brand sites${EQUIP_BASE}`
  },

  eq_part_macro: {
    label: '加工件特寫型',
    desc: '成品零件的表面 / 精度細節 —— 實力證明',
    composition: `Macro shot of the machined component:
- Part occupies 65-80% of canvas, angled so the machined surface catches the light along its length
- Dark cool-neutral background at 10-20% brightness so the metal separates cleanly
- Negative space 20-30% for a short technical caption
- Raking directional light at a shallow angle, 5600K, revealing micro-texture: tool marks, chamfers, threads, surface finish
- Very shallow depth with one critical plane sharp — this is the proof of capability, detail fidelity matters more than composition beauty
- ${CAM_MACRO} f/4
Reference aesthetic: precision component catalogue macro, watch movement photography${EQUIP_BASE}`
  },

  eq_application: {
    label: '應用場景型',
    desc: '這台機器用在哪個產業',
    composition: `Application context layout:
- Equipment or part shown within its end-use industry setting, subject on a thirds intersection at 30-45% of canvas
- Environmental context visible: assembly area, inspection bench, production line receding into depth
- Reserved area 20-25% for a short application caption in clean sans-serif
- Even industrial ambient 5000-5600K with a directional accent on the subject
- Moderate depth establishing both subject and context
- ${CAM_DEFAULT} f/5.6
- ⛔ THE INDUSTRY IS NOT YOURS TO CHOOSE. Only depict an end-use setting that is actually evidenced — by the source image, or by the text the client supplied. Do NOT decide that a machine belongs in semiconductor, aerospace, medical or automotive production and build that world around it. A fabricated application field is spotted instantly by B2B buyers and can misrepresent what the company actually serves
- ✅ When the industry is not evidenced, stay deliberately neutral: a generic clean machining workshop or inspection bench that could belong to any sector — capability shown, sector unclaimed
- ⛔ Do NOT invent other branded machines, cleanroom garments, industry certification signage or facility markings around the subject
Reference aesthetic: Siemens and Bosch industrial application photography${EQUIP_BASE}`
  },

  eq_factory_floor: {
    label: '產線現場型',
    desc: '廠房實景、機台在運轉',
    composition: `Factory floor documentary shot, FULL-BLEED:
- Wide view filling 90-100% of canvas, nearest machine occupying 25-35%, depth built by camera position and perspective
- ⛔ DO NOT MULTIPLY THE MACHINES. Show only the machines actually present in the source image. Never clone the subject into a receding row to manufacture a sense of scale — an invented production line overstates the company's capacity and is false advertising to a B2B buyer
- ⛔ Do NOT add people who are not in the source. If an operator appears in the source they may stay as a human-scale reference, never the focal subject; if nobody is there, the floor stays empty
- ⛔ FACTORY ARCHITECTURE IS FIXED: do not add or move walls, bays, gantries, mezzanines or roof structure, and do not enlarge the hall. Photograph the real plant well — straight verticals, honest light, tidy floor — do not build a bigger one
- Any text overlaid on a calm ceiling or floor region, clear of the outer 12%
- Honest overhead industrial lighting 5000K with slight atmospheric depth, no staged glamour
- Deep focus, near machine to far wall sharp
- ${CAM_DEFAULT} f/8
Reference aesthetic: industrial documentary photography, manufacturing annual reports${EQUIP_BASE}`
  },

  eq_spec_hero: {
    label: '規格數字型',
    desc: '精度 / 行程 / 轉速當視覺主體',
    composition: `Specification-led layout:
- One or two key technical figures rendered very large occupying 30-40% of canvas height, thin precise typography, left-aligned on a technical grid
- Machine or part appears smaller at 20-30% as supporting imagery beside or behind the numbers
- Small unit labels beside the figures and a short spec row along the bottom band at 10%
- Negative space 40-50%, generous and deliberate
- Flat even studio illumination on the product element 5600K so type stays dominant
- Deep focus, the product element fully sharp
- ${CAM_DEFAULT} f/8
- ⛔ THE FIGURES MUST COME FROM THE CLIENT. Render only numbers the client actually supplied in the headline / subheadline. Do NOT generate plausible-looking precision, stroke, spindle-speed, tolerance or capacity values — a fabricated spec is a quotable technical claim and the client is liable for it
- ✅ If no figures were supplied, build the layout around the reserved typographic area and leave it clean and empty for the client to fill
Reference aesthetic: German industrial brochures, Braun and Leica specification pages${EQUIP_BASE}`
  },

  eq_exhibition: {
    label: '展場形象型',
    desc: '展會攤位風格,適合 DM 與名片背板',
    composition: `Trade-show presentation layout:
- Machine as booth hero occupying 50-65% of canvas against a clean backdrop wall
- Upper or side area 25-35% reserved for company name and product series typography
- Directional spotlighting from above and one side, 5600K, slight dramatic contrast with controlled falloff on the backdrop
- Moderate depth with the machine fully sharp and the backdrop softly graded
- ${CAM_DEFAULT} f/8
- Polished and confident, still strictly industrial in palette
- ⛔ Do NOT invent a company logo, wordmark, booth branding, exhibition name, hall number or partner logos. Any company identity must come only from the client's own supplied logo and the text they filled in — otherwise leave that area as clean reserved space
Reference aesthetic: Hannover Messe booth photography, industrial trade-show brand walls${EQUIP_BASE}`
  },
};

// ── 螢幕畫面 ──────────────────────────────────────────────────────────
const SCREEN_BASE = `
- ★ The screen content comes from the source image and MUST be reproduced faithfully — never imagined, redesigned or invented
- Keep the screen legible, undistorted, correctly proportioned, free of moiré and glare
- ⛔ NO fanned multi-device arrangements, NO floating screens with light rays, NO 2015-era marketing composites
- ⛔ NO boxed software, NO physical retail package`;

const SCREEN_LAYOUTS = {
  sc_browser_hero: {
    label: '瀏覽器主圖型',
    desc: '單一大截圖放瀏覽器外框(最百搭)',
    composition: `Single hero screenshot in a browser frame:
- Browser window occupies 70-85% of canvas, centred or slightly low, showing the canvas / main working area with minimal chrome
- Flat or subtle gradient background tone-matched to the interface's dominant colour, 15-25% darker than the UI so the window separates
- Soft diffuse shadow beneath the window giving gentle elevation
- Negative space 15-30%, upper band optionally reserved for a short headline
- Even flat illumination at 5600K, no simulated screen glare or reflection
- Deep focus, the entire screen uniformly sharp edge to edge
- ${CAM_DEFAULT} f/8, straight-on with no perspective distortion
- Browser frame must be a CURRENT minimal desktop browser chrome — Chrome or Safari style: rounded window corners, three small window dots or a slim toolbar, one clean address bar, no bookmark clutter
- ⛔ Do NOT draw a legacy browser: no Internet Explorer, no Windows XP/7 title bars, no thick beveled chrome, no menu bar rows, no vendor logo in the frame
- ⛔ No annotations, no callout arrows, no marketing copy drawn onto the screenshot itself
Reference aesthetic: Stripe and Linear marketing pages, Notion product site${SCREEN_BASE}`
  },

  sc_laptop_frame: {
    label: '筆電外框型',
    desc: '截圖放 MacBook 外框 + 漸層背景',
    composition: `Laptop mockup presentation:
- Laptop occupies 60-75% of canvas, straight-on or angled no more than 5 degrees, screen filling the display area
- Traffic-light window buttons top-left with even spacing; dock hidden
- Clean gradient background tone-matched to the dashboard's dominant colour
- Soft contact shadow beneath the device, negative space 25-40% with the upper band available for a headline
- Even ambient illumination on the device body 5600K, screen rendered bright and clean without glare
- Deep focus, screen and chassis both fully sharp
- ${CAM_DEFAULT} f/8
Reference aesthetic: Apple product page device shots, SaaS landing hero sections${SCREEN_BASE}`
  },

  sc_phone_angle: {
    label: '手機傾斜型',
    desc: '手機外框傾斜 10-15 度,顯得有動態',
    composition: `Mobile app mockup:
- Phone occupies 45-60% of canvas, rotated 10-15 degrees, never dead-on flat
- Shows the most-used screen of the app, NOT the onboarding or login screen
- Soft depth shadow beneath and behind, clean background with slight gradient
- Negative space 40-55%, one side reserved for headline and a short supporting line
- Soft even key with a gentle edge highlight along the device chassis, 5600K
- Slight depth so the near corner is sharp and the far corner softens marginally
- ${CAM_DEFAULT} f/5.6
- Device body must read as a current-generation iPhone 17 Pro Max: large flat-edged titanium-style chassis, very slim uniform bezels, rounded display corners, Dynamic Island cutout at the top of the screen
- ⛔ Do NOT draw a notch, a home button, thick bezels or any dated handset
Reference aesthetic: App Store feature graphics, modern SaaS mobile sections${SCREEN_BASE}`
  },

  sc_code_split: {
    label: '大字 + 截圖型',
    desc: '工具型產品:小截圖 + 強力標題',
    composition: `Typographic-led split for utility products:
- Headline occupies one side at 40-50% of canvas, large and left-aligned, 2-3 lines maximum
- Terminal, console or output screenshot beside it at 30-40%, smaller and clearly supporting
- Monospace detail where appropriate, tight technical alignment on a strict grid
- Negative space 20-30%, disciplined and even
- Flat even illumination at 5600K, dark-mode screenshot rendered with true blacks
- Deep focus, the screenshot uniformly sharp
- ${CAM_DEFAULT} f/8
- ★ The screenshot supports the headline — it is not the hero
Reference aesthetic: Vercel and Linear developer pages, technical documentation sites${SCREEN_BASE}`
  },

  sc_feature_tile: {
    label: '功能區塊型',
    desc: '截圖局部放大 + 一句功能說明',
    composition: `Feature tile layout:
- Cropped region of the interface enlarged to occupy 55-70% of canvas, held in a soft rounded container with a light 1px border
- Feature title and a single explanatory line beside or below, occupying 15-25%
- Generous padding inside the container, negative space 20-30% around it
- Even flat illumination at 5600K, subtle shadow giving the tile slight elevation
- Deep focus, the cropped interface region fully sharp
- ${CAM_DEFAULT} f/8
- One idea per frame, calm and uncluttered
Reference aesthetic: Notion and Figma feature sections, modern SaaS feature grids${SCREEN_BASE}`
  },
};

// ── 專業形象 ──────────────────────────────────────────────────────────
const PRO_BASE = `
- Restrained professional palette: charcoal, navy, warm grey, deep wood, cream. No flashy accent colors
- Lighting clean and trustworthy; posture conveys competence and calm authority, not sales energy
- ⛔ NO invented law article number, case number, statutory deadline, medical claim, efficacy figure or technical specification
- ⛔ NO win-rate, NO success percentage, NO "guaranteed", NO "No.1", NO superlative claim of any kind`;

const PRO_LAYOUTS = {
  pr_portrait: {
    label: '個人形象型',
    desc: '正裝人像,辦公室 / 書牆背景',
    composition: `Professional individual portrait:
- Subject occupies 40-55% of canvas, upper body, on a thirds line with the open side ahead of the gaze
- Negative space 35-45% reserved: name on one line, title beneath at a third of that size
- Background is the real office, a bookshelf wall, or a plain neutral backdrop softly defocused
- Broad soft key at 45 degrees with a subtle fill, 5000K, gentle modelling and no harsh shadow
- Shallow depth, eyes critically sharp, background a smooth wash
- ${CAM_PORTRAIT} f/2.8
- ★ WARDROBE UPGRADE IS ALLOWED: if the source shows the subject in casual clothes, restyle them into appropriate professional attire and place them in a proper studio-lit portrait setting — that is the entire purpose of this layout
- ⛔ IDENTITY IS UNTOUCHABLE: the same person, same facial features, same face shape, same skin tone, same hairline, same age, same build, same glasses if worn. Change the clothing and the setting, NEVER the person. A portrait that is not recognisably them is worthless to the client
- Retouching stays at professional-headshot level: clean, flattering light and tidy skin — never a different face
Reference aesthetic: law firm and consultancy brand portraiture, corporate annual reports${PRO_BASE}`
  },

  pr_team: {
    label: '事務所團隊型',
    desc: '事務所 / 診所團隊合影',
    composition: `Firm team portrait:
- 3-8 professionals in a balanced staggered arrangement occupying 55-70% of canvas width, every face visible
- Lower band 15-20% left clear for the firm name in restrained type
- Office interior behind, softly defocused but readable as a real place
- Broad even lighting across all faces 5000K, no single dominant figure by light or placement
- Moderate depth so every person stays sharp
- ${CAM_DEFAULT} f/5.6
- ⛔ ABSOLUTE RULE — USE ONLY THE REAL PEOPLE IN THE SOURCE IMAGE. Do NOT add, duplicate, clone or invent a single additional person. If the source shows three people, the final image shows those three people and nobody else
- ⛔ Do NOT pad the frame with generated faces to make the group look larger. A fabricated team or class is false advertising, and in a licensed or professional setting it is the client who carries the liability
- ✅ If the real group is small, compose for it honestly: tighter framing, closer arrangement, shallower background — a well-composed small group looks confident, a padded one looks fake
Reference aesthetic: professional services firm brand photography${PRO_BASE}`
  },

  pr_office: {
    label: '空間形象型',
    desc: '事務所 / 診所空間實景',
    composition: `Office environment shot:
- Wide interior filling 85-95% of canvas, two-point perspective, verticals kept straight
- Reception desk, meeting table or seating anchored on a thirds line
- Reserved quiet area 15-20% for a short caption line
- Natural window light where possible 5000K, balanced exposure holding both interior and window
- Deep focus, foreground to back wall sharp
- ${CAM_DEFAULT} f/8
- Orderly surfaces, quality materials, calm and substantial atmosphere
- ⛔ ARCHITECTURE IS FIXED: reproduce the real space as supplied. Do NOT add or move walls, windows, doors, columns, staircases or built-in furniture; do NOT enlarge the room, raise the ceiling or invent an extra area. A space the visitor cannot recognise on arrival is a misrepresentation
- ✅ What you MAY do is photograph it well: correct the verticals, clean and tidy the surfaces, balance the exposure, warm the light, remove clutter and cables — beautify the photograph, not the floor plan
Reference aesthetic: architectural interior photography for professional firms${PRO_BASE}`
  },

  pr_namecard: {
    label: '名片資訊型',
    desc: '姓名職稱 + 法定聯絡要素(律師必用)',
    composition: `Name-card style information layout:
- Portrait or firm mark occupying 35-45% on one side, information block on the other at 40-50%
- Information block renders as clean legible text: full name, professional title, firm name, office address, phone number, each on its own line in a strict left-aligned stack
- Three typographic levels only; generous margins of at least 8% on every edge
- Negative space 15-25%, business-card discipline
- Even flat illumination at 5000K on any photographic element so the text stays dominant
- Moderate depth keeping the portrait readable without drawing focus from the text
- ${CAM_PORTRAIT} f/4
- ★ All four elements (name / firm / address / phone) must be present — this is a regulatory requirement for legal advertising in Taiwan
Reference aesthetic: minimal Swiss business stationery, professional firm identity systems${PRO_BASE}`
  },

  pr_viewpoint: {
    label: '專業觀點型',
    desc: '一句觀點大字 + 人像,不談個案',
    composition: `Professional viewpoint post:
- A single short statement in large Traditional Chinese type occupying 30-40% of canvas height, left-aligned, 2 lines maximum
- The professional's portrait occupying a smaller 25-35% side or corner area, gaze directed toward the text
- Solid or subtly textured background block behind the text at low contrast
- Negative space 30-40%, calm and deliberate
- Even soft illumination on the portrait 5000K so it supports rather than competes
- Shallow depth on the portrait, background block rendered flat
- ${CAM_PORTRAIT} f/4
- ⛔ Statement must stay general — no specific case, no client detail, no outcome promise
Reference aesthetic: professional thought-leadership editorial, business magazine columns${PRO_BASE}`
  },
};


Object.assign(LAYOUT_TEMPLATES,
  BEAUTY_LAYOUTS, MEDICAL_LAYOUTS, EQUIP_LAYOUTS, SCREEN_LAYOUTS, PRO_LAYOUTS);

// ═══════════════════════════════════════════════════════════════════════
// ⓪ → ① 對照表:選了什麼型態,① 排版就只出現那一組
//   groups 用來畫 <optgroup>,順序就是畫面順序
// ═══════════════════════════════════════════════════════════════════════
const LAYOUT_BY_PRODTYPE = {
  physical: [
    { group: '', keys: ['minimal_poster'] },
    { group: '攝影棚', keys: ['white_studio'] },
    { group: '餐飲專用', keys: ['food_special'] },
    { group: '經典版式', keys: ['magazine_cover', 'spec_breakdown', 'scene_lifestyle', 'dramatic_splash'] },
    { group: '新增版式', keys: ['before_after', 'grid_showcase', 'big_statement', 'checklist_info', 'hand_hold'] },
  ],
  beauty: [
    // 🆕 2026-08-24 依 RA 提供的七張真實美業參考圖重排:
    //   前後對比(最有效)→ 主圖側格(層次最好)→ 成果特寫 → 極致細節 → 多格對照 → 模特情境
    // ✂️ 2026-11-05 RA:「美業有些沒用就不要了,早期沒重拍很爛」→ 只留走美業重拍(photoroom-proxy v11.37)的 5 種
    //   收起(程式仍認得,要恢復把 key 放回來):beauty_before_after 前後對比、hero_side_grid 主圖側格、
    //   skin_detail 膚質細節(跟極致細節重複)、question_headline 問句知識、booking_info 預約資訊
    { group: '成果呈現', keys: ['result_closeup', 'macro_detail', 'model_editorial'] },
    { group: '信任感', keys: ['in_session', 'mirror_selfie'] },
  ],
  medical: [
    // ✂️ 2026-11-05 照片類版型走重拍(photoroom-proxy v11.41);排版文字圖先收起(程式仍認得):med_education 衛教說明
    { group: '信任感', keys: ['med_doctor_portrait', 'med_team', 'med_facility'] },
    { group: '溝通型', keys: ['med_consult'] },
  ],
  equip: [
    // ✂️ 2026-11-05 收起(程式仍認得):eq_spec_hero 規格數字
    { group: '產品呈現', keys: ['eq_machine_full', 'eq_part_macro'] },
    { group: '實績與場域', keys: ['eq_application', 'eq_factory_floor', 'eq_exhibition'] },
  ],
  screen: [
    // ✂️ 2026-11-05 收起(程式仍認得):sc_code_split 大字+截圖、sc_feature_tile 功能區塊
    { group: '裝置外框', keys: ['sc_browser_hero', 'sc_laptop_frame', 'sc_phone_angle'] },
  ],
  pro: [
    // ✂️ 2026-11-05 RA 同意:名片資訊型 / 專業觀點型(排版文字圖)先收起,之後做「重拍照片+排版文字」新做法再開回來(程式仍認得 pr_namecard / pr_viewpoint)
    { group: '人物', keys: ['pr_portrait', 'pr_team'] },
    { group: '空間', keys: ['pr_office'] },
  ],
};

// ═══════════════════════════════════════════════════════════════════════
// ⚖️ 合規守門 —— 這不是加值功能,是不做客戶會被開罰單
//
//   美業(化粧品衛生安全管理法 §10):圖+療效暗示就違規,罰 4 萬~500 萬。
//     即使一個字都沒寫,圖片暗示療效仍違規。
//     用語:「術前/術後」是醫療用語,一般美容業要寫「施作前/施作後」。
//   醫美(醫療法):對比照不得用於 FB/IG/LINE/Dcard;
//     不得提及優惠、折扣、抽獎、贈送、分期(醫療法 §61)。
//   律師(律師推展業務規範):廣告應表明姓名/事務所/地址/電話;
//     不得誇大不實之宣傳。
//
//   ★ 教訓:AI 聽名詞不聽形容詞。所以這裡一律寫死負面清單,
//     不寫「請謹慎」「保持得體」這種形容詞。
// ═══════════════════════════════════════════════════════════════════════
const COMPLIANCE_RULES = {
  beauty: {
    note: '美業廣告受化粧品衛生安全管理法規範,不能出現療效字眼',
    prompt:
      `=== REGULATORY COMPLIANCE — TAIWAN COSMETIC ADVERTISING LAW (MANDATORY) ===\n` +
      `- ⛔ Do NOT render ANY of these words or their Chinese equivalents anywhere in the image:\n` +
      `  治療 / 療程 / 療法 / 改善 / 根治 / 痊癒 / 排毒 / 調理體質 / 淡斑 / 淡疤 / 緊實 / 拉提 / 提拉 / 撫平皺紋 / 瘦身 / 減重 / 消脂 / 瘦臉 / 永久\n` +
      `- ⛔ Do NOT write 術前 or 術後 — these are medical terms. Use 施作前 / 施作後 instead\n` +
      `- ⛔ Do NOT draw acupuncture point diagrams, meridian charts or any body-energy illustration\n` +
      `- ⛔ Do NOT render weight numbers, measurement comparisons or percentage improvement figures\n` +
      `- Any text describing the result must state visual impression only (更紅潤 / 更立體 / 更乾淨), never a curative effect\n\n`,
  },
  medical: {
    note: '醫美廣告受醫療法規範,不能出現優惠折扣,也不能做前後對比',
    prompt:
      `=== REGULATORY COMPLIANCE — TAIWAN MEDICAL ADVERTISING LAW (MANDATORY) ===\n` +
      `- ⛔ Do NOT render ANY promotional element: 優惠 / 折扣 / 特價 / 免費 / 贈送 / 抽獎 / 買一送一 / 分期 / 限時 / 團購, no price figure, no percentage-off badge, no countdown\n` +
      `- ⛔ Do NOT create a before/after comparison of any kind — no split frame, no arrow between two states, no paired result images\n` +
      `- ⛔ Do NOT render efficacy or guarantee wording: 保證 / 根治 / 無風險 / 100% / 有效率, no success-rate figure, no case count\n` +
      `- ⛔ Do NOT invent a treatment brand name or device name\n` +
      `- Tone must be informational and calm, never persuasive sales energy\n\n`,
  },
  pro: {
    note: '律師廣告須載明姓名/事務所/地址/電話,且不得誇大',
    prompt:
      `=== REGULATORY COMPLIANCE — TAIWAN PROFESSIONAL SERVICES (MANDATORY) ===\n` +
      `- ⛔ Do NOT render any superlative or guarantee: 勝訴率 / 保證 / 必勝 / 第一 / 最強 / 最專業 / 包贏\n` +
      `- ⛔ Do NOT invent a case number, court name, law article number or client identity\n` +
      `- Any contact information rendered must be plain factual text (name, firm, address, phone), no decorative distortion that makes it unreadable\n\n`,
  },
};

// 醫美不得出現的情境(③ 選單要擋掉這幾個 key)
const CONTEXT_BLOCKED_BY_PRODTYPE = {
  //   醫療法 §61:醫療機構不得宣傳折扣、贈品、抽獎、優惠付款方式。
  //   所以所有「促銷 / 檔期 / 送禮 / 開箱 / 限量 / 代購」情境對醫美一律不給選。
  //   節慶類(中秋 / 聖誕 / 新年 / 情人節)保留 —— 單純問候不涉及招徠。
  medical: [
    'promo_sale', 'year_end_sale', 'double11', 'double12', 'black_friday',
    'brand_anniversary', 'gift_giving', 'gift_choice', 'unboxing',
    'limited_stock', 'duty_free', 'jp_drugstore_haul', 'jp_direct', 'weiya',
  ],
};


// ═══════════════════════════════════════════════════════════════════════
// 🆕 2026-08-19 第二批行業:課程 / 玄學 / 旅遊 / 養生能量商品
//   全部先做行業視覺研究才寫 prompt,不憑推理(equip/screen/pro 第一版的教訓)。
// ═══════════════════════════════════════════════════════════════════════

// ── 課程與體驗:瑜伽 / 舞蹈 / 健身 / 才藝 / 家教 / 補習班 ──────────────
//   研究重點(瑜伽攝影專業慣例):
//     · 不必做最極致最困難的動作 —— 顯示厲害但不見得好看,延伸的版本更能顯現線條
//     · 「拍照要看鏡頭」是迷思 —— 做瑜伽的人不會盯鏡頭,閉眼微笑更自然
//     · 戶外兩種構圖:樹林包裹人物當畫框 / 逆光讓人與光源重疊產生神聖感
//     · 團體照最常見的 NG:當天明明幾百人,拍起來卻沒幾個人
//   ⚠️ 不做「課表資訊型」—— AI 會亂編課程名稱、時間、價格。文字讓客戶自己上。


// ── 命理與玄學:塔羅 / 八字 / 紫微 / 風水 / 占卜 ──────────────────────
//   台灣無專法,但受公平交易法不實廣告管制。
//   紅線在「保證、必準、改運、化解災厄」這類斷言,以及任何醫療效能暗示。


// ── 旅遊與行程:旅行社 / 導遊 / 一日遊 / 自由行 ────────────────────────
//   ⚠️ 旅行業管理規則 §30:刊登於網路及其他大眾傳播工具之廣告,
//     應載明「公司名稱、種類及註冊編號」,且內容須與旅遊文件相符,
//     不得誇大虛偽不實 —— 這是強制標示,不是選配。
//   ★ Klook 首頁實測公式:真實地標照 + 地名 + 活動數量,直式 530×707,零合成。


// ── 養生與能量商品:水晶 / 串珠 / 能量手環 / 按摩器材 ──────────────────
//   ⚠️ 一般寢具(床包 / 涼被 / 四件組)不屬於這一類,走「商品實拍」即可。
//     只有主打功效的那種(記憶枕 / 遠紅外線被 / 磁石護腰)才需要走這裡。
//   🔴 這一類不需要新版型(就是拍商品),但需要最嚴格的禁詞守門。
//   真實案例(2026-05,南投):網售水晶手鍊,以 AI 生成文案宣稱
//   「緩解心臟病、預防高血壓、止痛消炎」,依藥事法 §69、§91 裁罰 60 萬元。
//   業者辯稱不知違法仍照罰。上限 2,500 萬元,商品沒入銷毀。
//   衛生局同時點名:按摩椅、磁石貼片、舒眠枕、能量手環、足貼 —— 同屬一般商品。
//   ★ 所以 wellness 沿用「商品實拍」的十種版型,只加合規段。

Object.assign(LAYOUT_TEMPLATES, COURSE_LAYOUTS, MYSTIC_LAYOUTS, TRAVEL_LAYOUTS);

// ── 型態 prompt 開頭(接進 PRODTYPE_PROMPT)────────────────────────────
Object.assign(PRODTYPE_PROMPT, {
  course:
    `=== COURSE / CLASS — THE EXPERIENCE IS THE PRODUCT (HIGHEST PRIORITY) ===\n` +
    `- This business sells teaching, practice and progress. There is NO physical product to sell\n` +
    `- ⛔ DO NOT invent, draw or place ANY product box, package, kit, boxed set or retail container anywhere in the frame\n` +
    `- The people practising and the teaching moment are the hero — build the scene AROUND them\n` +
    `- Equipment (mats, instruments, desks, weights) may appear only as the natural tools of the practice, never as merchandise\n` +
    `- Keep bodies and faces real: natural effort, real posture, visible skin texture, no mannequin smoothing\n\n`,

  mystic:
    `=== DIVINATION / METAPHYSICS — CONSULTATION, NOT PROPHECY (HIGHEST PRIORITY) ===\n` +
    `- This business sells a consultation session. The subject is the practitioner, the space, or the instruments\n` +
    `- ⛔ DO NOT invent, draw or place ANY retail product box, package or merchandise container\n` +
    `- ⛔ DO NOT invent card artwork, chart layouts, glyphs, talisman inscriptions or written characters on any instrument — reproduce only what the source image supplies\n` +
    `- ⛔ DO NOT depict supernatural effects: glowing auras, floating objects, light beams, spirits or magical particles\n` +
    `- Tone is calm, grounded and human — a quiet conversation, not a supernatural spectacle\n\n`,

  travel:
    `=== TRAVEL / ITINERARY — THE PLACE MUST BE REAL (HIGHEST PRIORITY) ===\n` +
    `- ★ Travel advertising is legally required to match the actual itinerary document. An idealised or invented view is not a style choice, it is a false representation\n` +
    `- ⛔ DO NOT invent, add, relocate or beautify any landmark, building, mountain, coastline, view or facility\n` +
    `- ⛔ DO NOT invent boxed travel products or retail packaging\n` +
    `- Reproduce the supplied location PIXEL-FAITHFUL in structure: the same building, the same skyline, the same room\n` +
    `- The destination or the experience is the hero — natural daylight, honest colour, no postcard oversaturation\n\n`,

  wellness:
    `=== WELLNESS / ENERGY GOODS — ORDINARY MERCHANDISE, NOT A REMEDY (HIGHEST PRIORITY) ===\n` +
    `- The product in the source image MUST be reproduced PIXEL-PERFECT identical: exact shape, bead order, colour, metal fittings, label and packaging typography\n` +
    `- ★ Legally this is an ordinary consumer product, NOT a medical device and NOT a medicine\n` +
    `- ⛔ DO NOT depict, imply or illustrate ANY bodily or health effect: no anatomy diagram, no body outline, no organ, no pain-relief symbol, no energy flowing into a person, no before/after wellbeing comparison\n` +
    `- ⛔ DO NOT render glowing auras, light rays, chakra points, meridian lines or radiating energy emanating from the product\n` +
    `- The product is the hero as a beautiful object — build the advertising scene AROUND it as jewellery or homeware, never as treatment\n\n`,
});

// ── 合規守門(接進 COMPLIANCE_RULES)──────────────────────────────────
Object.assign(COMPLIANCE_RULES, {
  course: {
    note: '課程廣告受公平交易法管,體態塑身類禁詞比想像中多',
    prompt:
      `=== REGULATORY COMPLIANCE — TAIWAN FAIR TRADE ACT (MANDATORY) ===\n` +
      `- ⛔ Do NOT render any body-shaping efficacy wording or its Chinese equivalent anywhere in the image:\n` +
      `  燃燒脂肪 / 燃脂 / 消脂 / 溶脂 / 拔脂 / 雕脂 / 震碎脂肪 / 促進脂肪分解 / 抑制脂肪吸收 / 提高脂肪代謝\n` +
      `  排毒 / 淋巴代謝 / 淋巴引流 / 調整體質 / 改善體質 / 瘦身 / 塑身 / 瘦小腹 / 瘦大腿 / 增高 / 豐胸\n` +
      `- ⛔ Do NOT render any result-in-N-days claim: no "30天瘦5公斤", no weight figure, no measurement figure, no body-fat percentage\n` +
      `- ⛔ Do NOT render any before/after body comparison — testimonial results require disclosed methodology under Fair Trade rules\n` +
      `- ⛔ Do NOT render 保證 / 一定 / 免運動 / 輕鬆 followed by any outcome\n` +
      `- Any text may describe the activity itself (課程內容、練習方式), never a promised physical result\n\n`,
  },

  mystic: {
    note: '命理廣告受公平交易法管,禁絕對化斷言與任何療效暗示',
    prompt:
      `=== REGULATORY COMPLIANCE — TAIWAN FAIR TRADE ACT (MANDATORY) ===\n` +
      `- ⛔ Do NOT render any certainty or guarantee wording: 保證 / 必準 / 神準 / 百分百 / 100% / 一定會 / 絕對\n` +
      `- ⛔ Do NOT render any fate-alteration promise: 改運 / 轉運 / 化解災厄 / 消業障 / 解厄 / 招財必應 / 求子必成\n` +
      `- ⛔ Do NOT render any medical or health claim: 治療 / 改善失眠 / 調理身體 / 化解病氣 / 增強免疫\n` +
      `- ⛔ Do NOT render statistics of accuracy, number of clients served, or testimonial success rates\n` +
      `- Any text must stay descriptive of the service offered, never of a guaranteed outcome\n\n`,
  },

  travel: {
    note: '旅行業廣告必須載明公司名稱、種類及註冊編號,且須與旅遊文件相符',
    prompt:
      `=== REGULATORY COMPLIANCE — TAIWAN TRAVEL INDUSTRY RULES (MANDATORY) ===\n` +
      `- ★ Taiwanese travel advertising must state the company name, business category and registration number. If the layout renders any company identification, leave a clean legible area for it and keep that text plain and unstyled\n` +
      `- ⛔ Do NOT invent a registration number, licence number, association membership number or company name\n` +
      `- ⛔ Do NOT render prices, day counts, departure dates, seat availability or "限時" urgency wording — advertised terms are legally binding and must match the itinerary document\n` +
      `- ⛔ Do NOT render superlatives about the destination: 保證看到 / 一定遇到 / 必看 / 絕景保證\n` +
      `- ⛔ Do NOT depict weather, season, crowd level or facility condition differently from the source image\n\n`,
  },

  wellness: {
    note: '🔴 水晶/能量商品受藥事法管,宣稱療效最低罰 60 萬(2026 真實案例)',
    prompt:
      `=== REGULATORY COMPLIANCE — TAIWAN PHARMACEUTICAL AFFAIRS ACT (MANDATORY, HIGHEST RISK) ===\n` +
      `★ Real enforcement case, Taiwan 2026: an online seller of crystal bracelets used AI-generated copy\n` +
      `  claiming relief of heart disease, prevention of high blood pressure and anti-inflammatory pain relief.\n` +
      `  Fined NT$600,000 — the statutory minimum. Maximum NT$25,000,000, goods confiscated and destroyed.\n` +
      `  The seller's defence of not knowing it was illegal did not reduce the penalty.\n` +
      `- ⛔ Do NOT render ANY medical-efficacy wording or its Chinese equivalent anywhere in the image:\n` +
      `  治療 / 緩解 / 舒緩疼痛 / 止痛 / 消炎 / 預防高血壓 / 改善失眠 / 助眠 / 調整體質 / 增強免疫 / 排毒\n` +
      `  改善循環 / 舒緩肩頸 / 減輕疲勞 / 護肝 / 顧眼 / 抗老 / 防癌 / 降血糖 / 降血脂\n` +
      `- ⛔ Do NOT draw any anatomical or physiological illustration: no body outline, no organ, no spine, no joint,\n` +
      `  no meridian line, no chakra point, no acupuncture diagram, no pain-relief icon, no wave or pulse radiating into a body\n` +
      `- ⛔ Do NOT depict energy visually: no glowing aura, no light beam, no radiating particles, no colour field emanating from the product\n` +
      `- ⛔ Do NOT render medical-authority signals: no white coat, no stethoscope, no clinical chart, no certification seal, no "醫師推薦"\n` +
      `- ✅ Culturally conventional folklore wording is acceptable and is NOT a medical claim:\n` +
      `  招財 / 招桃花 / 防小人 / 避邪 / 貴人運 / 事業運 / 誕生石 / 幸運石\n` +
      `- Present the item strictly as jewellery or homeware: material beauty, craftsmanship, styling — never as a remedy\n\n`,
  },
});

// ── 旅遊也要擋促銷檔期(廣告條件須與旅遊文件相符,不得片面加碼)──────────
Object.assign(CONTEXT_BLOCKED_BY_PRODTYPE, {
  travel: ['promo_sale', 'limited_stock', 'unboxing', 'jp_drugstore_haul', 'duty_free'],
  mystic: ['promo_sale', 'unboxing', 'jp_drugstore_haul', 'jp_direct', 'duty_free', 'limited_stock'],
});

// ── ⓪ → ① 對照(新增四類)────────────────────────────────────────────
Object.assign(LAYOUT_BY_PRODTYPE, {
  course: [
    { group: '教學現場', keys: ['in_class', 'instructor_intro', 'group_photo'] },
    { group: '練習與環境', keys: ['student_practice', 'outdoor_class', 'studio_space'] },
  ],
  mystic: [
    { group: '諮詢現場', keys: ['reading_session', 'tool_closeup'] },
    // ✂️ 2026-11-05 收起(程式仍認得):mystic_headline 觀點大字
    { group: '人與空間', keys: ['master_portrait', 'mystic_space'] },
  ],
  travel: [
    // ✂️ 2026-11-05 收起(程式仍認得):itinerary_grid 行程多格
    { group: '目的地', keys: ['landmark_hero', 'accommodation'] },
    { group: '旅途中', keys: ['activity_scene', 'local_food', 'transport_move'] },
  ],
  // 養生能量商品就是拍商品,沿用「商品實拍」的十種版型,差別只在合規段
  wellness: LAYOUT_BY_PRODTYPE.physical,
  // 🆕 2026-10-21 服飾穿搭(有模特兒):一樣是拍商品,版型沿用商品實拍,差別在人照原圖保留
  apparel: LAYOUT_BY_PRODTYPE.physical,
  apparel_keep: LAYOUT_BY_PRODTYPE.physical,
  physical_reshoot: LAYOUT_BY_PRODTYPE.physical,
  physical_use: LAYOUT_BY_PRODTYPE.physical,   // 🆕 2026-12-15 商品實拍·AI 模特兒使用商品
});

// 🆕 2026-10-21 服飾穿搭(模特兒穿著拍)— RA 實測 MOZ 外套:選「商品實拍」時人被重擺姿勢、比例怪
Object.assign(PRODTYPE_PROMPT, {
  apparel:
    `=== FASHION WORN BY MODELS (HIGHEST PRIORITY) ===\n` +
    `- The garment is the real product: its cut, length, colour, fabric, zips, cords and logo are exactly those in the source photo\n` +
    `- The people are the client's real models: their pose, gesture, hair movement, face and proportions are the moment the camera caught\n` +
    `- This is a location re-shoot of that same moment: they stand where they already stand, at true scale, with open floor around them\n` +
    `- Only the place and its light are new, and that same light falls on the people and the garment\n\n`,
});


// 🆕 2026-10-22 服飾保留原模特兒:舊版提示詞(保險絲退回時)沿用 apparel 那段
PRODTYPE_PROMPT.apparel_keep = PRODTYPE_PROMPT.apparel;
PRODTYPE_PROMPT.physical_reshoot = PRODTYPE_PROMPT.physical;
PRODTYPE_PROMPT.physical_use = PRODTYPE_PROMPT.physical;   // 🆕 2026-12-15 商品實拍·AI 模特兒使用商品(商品照舊,人是新的)

// ⓪ 選單本身(索引順序 = 畫面順序)
const PRODTYPE_OPTIONS = [
  { group: '有實體商品可拍' },
  { value: 'physical_reshoot', label: '商品實拍 · 重拍 — 新場景、新角度,像攝影師重新拍(推薦)', highlight: true },
  // 🆕 2026-12-15 RA:保健品 / 家電 / 按摩器材一定要有人使用 —— 商品照舊,AI 模特兒用它(不是穿在身上)
  { value: 'physical_use', label: '商品實拍 · 重拍 — AI 模特兒使用商品(家電 / 保健 / 按摩器材,人在用它)', highlight: true },
  // 2026-10-24 RA:「商品拍攝留第一個就好,第二個反而變爛」→ 選單收起「保留角度」(程式仍認得 'physical',要恢復把下一行的 // 拿掉)
  // { value: 'physical', label: '商品實拍 · 保留角度 — 照原圖角度,只換背景與光' },
  { value: 'apparel',      label: '服飾穿搭 · 重拍 — AI 模特兒穿上你的衣服,換姿勢、角度、場景(推薦)', highlight: true },
  // 2026-11-04 RA:「我每一個都要重拍的質感」—— 保留原模特兒 = 姿勢角度永遠照原圖,MOZ 員工用了一週每張都長一樣 → 選單收起
  //   (程式仍認得 'apparel_keep',要恢復把下一行的 // 拿掉)
  // { value: 'apparel_keep', label: '服飾穿搭 · 保留原模特兒 — 人照原圖,只換背景與光' },
  { value: 'wellness', label: '養生能量商品 — 水晶 / 串珠 / 能量手環 / 按摩器材' },
  { group: '服務與體驗' },
  { value: 'beauty',  label: '美業服務 — 美睫 / 美甲 / 美髮 / 紋繡 / SPA' },
  { value: 'medical', label: '醫美診所 — 醫美 / 皮膚科 / 牙醫 / 診所' },
  { value: 'course',  label: '課程與體驗 — 瑜伽 / 舞蹈 / 健身 / 才藝 / 補習班' },
  { value: 'mystic',  label: '命理與占卜 — 塔羅 / 八字 / 紫微 / 風水' },
  { value: 'travel',  label: '旅遊與行程 — 旅行社 / 導遊 / 一日遊 / 自由行' },
  { group: '專業與技術' },
  { value: 'equip',   label: '機台與加工件 — 精密加工 / 半導體 / 產線設備' },
  { value: 'screen',  label: '螢幕畫面 — 網站 / 系統後台 / App 介面' },
  { value: 'pro',     label: '專業形象 — 律師 / 醫師 / 顧問 / 事務所' },
];


function setLayout(btn, layoutKey) { onSelLayout(layoutKey); }

function setFlavor(btn, flavorKey) { onSelFlavor(flavorKey); }
function _setFlavorLegacy(btn, flavorKey) {
  SELECTED_FLAVOR = flavorKey;
  console.log('[v10.2] 風土調味:', flavorKey, REGIONAL_FLAVORS[flavorKey]?.label);
}

function setContext(btn, contextKey) { onSelContext(contextKey); }
function _setContextLegacy(btn, contextKey) {
  SELECTED_CONTEXT = contextKey;
  console.log('[v10.2] 情境主題:', contextKey, CONTEXT_THEMES[contextKey]?.label);
}

function updateBrandPackBadge() {
  const badge = document.getElementById('brandPackBadge');
  if (!badge) return;
  const pack = detectBrandPack();
  badge.textContent = pack.label;
  badge.style.color = pack === BRAND_STYLE_PACKS.default_clean ? 'var(--t3)' : '#C9B8E8';
}

function getBrandContext() {
  const brand = window.BRANDS.find(b => b.id === window.S.brandId);
  const sub = brand?.subs?.find(s => s.id === window.S.subId);
  const prod = window.S.prod;
  return {
    brand:     brand?.name || '',
    subBrand:  sub?.name || '',
    product:   prod?.name || '',
    adStyle:   brand?.adStyle || '',
    hashtags:  brand?.hashtags || '',
    spec:      prod?.spec || '',
    feature:   prod?.feature || ''
  };
}

// ═══════════════════════════════════════════════════════════════════════
//  2026-09-14 ★ buildPosterPrompt 重排 —— 順序即權重
//
//  病灶(RA 抓到的):我三輪修正全部用「往後面加一段」的方式,但
//    · 品牌包 DNA 整塊站在最前面(第 388 字元起,2400 字元,全場最大)
//    · 我的修正排在第 9,000 字元之後
//    兩句話打架,站門口的那句永遠贏 → 補三輪還是每張都像。
//    (已排除截斷假設:TEXT TO RENDER 在 7,811 字元卻正常出字。)
//
//  修法:照生圖業界的詞序原則重排 —— 主體 → 骨架 → 場景 → 光影 → 抽象 → 文字 → 負面。
//    並把品牌包 DNA「拆開」,每行歸到它該待的那一層,
//    而不是整塊壓在最前面。於是:
//      · 場景/光的變化 站在場景層與光影層,不再站在隊伍尾巴
//      · 品牌的 mood / 色票 退到抽象層(它本來就是抽象詞)
//      · 輸出尺寸 升到骨架層(畫布是主體的一部分,不是收尾註解)
// ═══════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════
//  2026-09-27 ★ Logo 濾網 —— AI 絕不畫 logo(logo 一律由 compositeBrandLogo 疊真檔)
//    病灶(RA 實測巧福 × 極簡海報型):左上是程式疊的真 logo,底部正中間卻多一顆
//    AI 自己畫的綠色圓章 —— 一張圖兩個 logo。三個地方在明文叫 AI 畫:
//      ① 版型:極簡海報型「Tiny brand logo signature at top-center or bottom-center」
//         (雜誌封面型、行業版型也有同類「brand signature / brand mark」句)
//      ② 品牌包 typography:「brand signature is the round CHIAO FU … logo」
//      ③ 品牌包 primary color:「(used for headlines, … brand circular logo)」
//    三句叫它畫、BRAND MARKS 一句叫它別畫 → 三句贏。
//    修法:組 prompt 時把這類「叫它畫」的句子濾掉(禁令句 ⛔/Do NOT 保留)。
//    ⚠️ 品牌包沒有編輯介面,護欄放程式端,以後誰寫什麼都自動保護。
// ═══════════════════════════════════════════════════════════════════════
const _LOGO_TALK_RE  = /\b(logos?|logotype|brand signature|signature mark|brand mark|wordmark|emblem)\b/i;
// 🩹 2026-09-27 價格濾網(RA:後續價格一律不要 —— 客戶價格常變,AI 每張還自己編數字)
const _PRICE_TALK_RE = /\b(prices?|pricing|price[- ]?tags?|price[- ]?slash\w*|percentage[- ]off|discount\w*)\b|NT\$|售價|定價|價格|特價|原價|優惠價/i;
const _TALK_KEEP_RE  = /⛔|\bdo not\b|\bdon't\b|\bnever\b|\bno\s+(vendor|company)\b/i;
// 把「叫 AI 放某樣東西」的描述拿掉:括號清單拿掉那一項、條列行拿掉整行、
//   一般句子只拿掉提到它的那個逗號子句(整句只剩它才整句拿掉)。禁令句一律保留。
function _dropTalk(text, re) {
  let t = String(text || '');
  // 「A 或 B」裡只拿掉提到它的那一邊(例:a small price tag or a "限時優惠" badge → a "限時優惠" badge)
  t = t.replace(/\b(?:a\s+)?(?:small\s+|large\s+)?(price[- ]?tags?|price[- ]?slash\w*|prices?|logos?|brand marks?|wordmarks?)\s+or\s+/gi, '');
  t = t.replace(/\s+or\s+(?:a\s+)?(?:small\s+|large\s+)?(price[- ]?tags?|price[- ]?slash\w*|prices?|logos?|brand marks?|wordmarks?)\b(?:\s+badges?)?/gi, '');
  t = t.replace(/\(([^)]*)\)/g, function (m, g) {
    if (!re.test(g) || _TALK_KEEP_RE.test(g)) return m;
    const items = g.split(/\s*,\s*/).filter(function (i) { return !re.test(i); });
    return items.length ? '(' + items.join(', ') + ')' : '';
  });
  const _clauses = function (sent) {
    const parts = sent.split(/\s*[,;]\s*/).filter(function (c) { return !re.test(c); });
    if (!parts.length) return '';
    return parts.join(', ').replace(/[,;\s]+$/, '').trim();
  };
  return t.split('\n').map(function (line) {
    if (!re.test(line) || _TALK_KEEP_RE.test(line)) return line;
    const bullet = line.match(/^(\s*-\s*)(.*)$/);
    if (bullet) {
      // 條列行:冒號前是標題,冒號後的清單只拿掉那一項;整行只剩它才整行拿掉
      const body = bullet[2], ci = body.indexOf(':');
      const head = ci > -1 ? body.slice(0, ci + 1) : '', rest = ci > -1 ? body.slice(ci + 1) : body;
      if (re.test(head)) return null;
      const kept = _clauses(rest);
      return kept ? bullet[1] + (head ? head + ' ' : '') + kept : null;
    }
    return line.replace(/([.;])\s+/g, '$1\u0001').split('\u0001').map(function (sent) {
      if (!re.test(sent)) return sent;
      const kept = _clauses(sent);
      return kept ? kept + '.' : '';
    }).filter(Boolean).join(' ').trim();
  }).filter(function (l) { return l !== null; }).join('\n');
}
function _dropLogoTalk(text)  { return _dropTalk(text, _LOGO_TALK_RE); }
function _dropPriceTalk(text) { return _dropTalk(text, _PRICE_TALK_RE); }
// 商品資料裡夾帶的價格數字(NT$1,980 / 1980元 / 售價:…)直接剝掉
function _stripPriceFigures(text) {
  return String(text || '')
    .replace(/(售價|定價|特價|原價|優惠價|價格)\s*[:：]?\s*(NT\$|\$)?\s*[\d,]+(\.\d+)?\s*(元)?\s*(起)?/g, '')
    .replace(/(NT\$|\$)\s*[\d,]+(\.\d+)?\s*(元)?\s*(起)?/g, '')
    .replace(/[\d,]{3,}\s*元\s*(起)?/g, '')
    .replace(/\s*[,，;；]\s*(?=[,，;；]|$)/g, '')
    .trim();
}

function buildPosterPrompt() {
  const ctx = getBrandContext();
  const brandPack = detectBrandPack();
  const layout = LAYOUT_TEMPLATES[SELECTED_LAYOUT] || LAYOUT_TEMPLATES.minimal_poster;
  const flavor = REGIONAL_FLAVORS[SELECTED_FLAVOR] || REGIONAL_FLAVORS.none;
  const contextTheme = CONTEXT_THEMES[SELECTED_CONTEXT] || CONTEXT_THEMES.none;

  const styleDesc   = document.getElementById('gptStyleDesc')?.value?.trim() || '';
  const headline    = document.getElementById('gptHeadline')?.value?.trim() || '';
  const subHeadline = document.getElementById('gptSubHeadline')?.value?.trim() || '';

  const _lockColor = (document.getElementById('lockBrandColor')?.checked !== false);
  const _showMark  = (document.getElementById('showBrandMark')?.checked !== false);
  const _noText    = !headline && !subHeadline;

  // ── 品牌包 DNA 拆行歸層 ──────────────────────────────────────────
  //   以前:整塊原封不動塞在最前面(含場景、光、氛圍、色票、字體、禁令)。
  //   現在:一行一行分類,交給對應的層去用。
  const _bag = { colour: [], type: [], photo: [], mood: [], scene: [], avoid: [], other: [] };
  String(brandPack.dna || '').split('\n').forEach(function (l) {
    const s = l.trim();
    if (!s || /^BRAND VISUAL DNA/i.test(s)) return;
    const m = s.match(/^-\s*([^:]+):\s*(.*)$/);
    if (!m) { _bag.other.push(s.replace(/^-\s*/, '')); return; }
    const k = m[1].trim().toLowerCase(), v = m[2].trim();
    if (!v) return;
    if (/^(primary brand colou?r|secondary palette|palette)/.test(k)) _bag.colour.push(v);
    else if (/^typography/.test(k))                                   _bag.type.push(v);
    else if (/^(photography style|lighting)/.test(k))                 _bag.photo.push(v);
    else if (/^mood/.test(k))                                         _bag.mood.push(v);
    else if (/^(background scenes?|scenes?|setting)/.test(k))         _bag.scene.push(v);
    else if (/^avoid/.test(k)) {
      // 🩹 2026-09-14 avoid 欄位常被塞進一句正面的產品真相(寫成「Note: …」)。
      //   那是資訊,不是禁令 —— 留在 AVOID 區等於把它丟到權重最低的位置,
      //   而且旁邊全是負面詞。抽出來送去主體層(PRODUCT ESSENCE)。
      const _parts = v.split(/\bNote\s*[:：]\s*/i);
      if (_parts[0].trim()) _bag.avoid.push(_parts[0].trim().replace(/[.,;]\s*$/, ''));
      for (let _i = 1; _i < _parts.length; _i++) {
        if (_parts[_i].trim()) _bag.other.push(_parts[_i].trim());
      }
    }
    // 裝飾元素 / 構圖習慣:一律丟棄(AI 永不畫 logo、構圖交給版型與變化層)
    else if (/^(decorative elements|composition habit)/.test(k))      { /* drop */ }
    else _bag.other.push(m[1].trim() + ': ' + v);
  });

  // 🩹 2026-09-27 Logo 濾網:色票與字體欄常夾帶「品牌圓形 logo」→ 濾掉那一項
  _bag.colour = _bag.colour.map(_dropLogoTalk).filter(Boolean);
  _bag.type   = _bag.type.map(_dropLogoTalk).filter(Boolean);

  // 光影行去掉「寫死的方向」—— 17 個品牌包裡有 7 個把光釘在左上/右上,
  //   場景換了光還是同一邊,看起來仍是同一天拍的。只拔方向,光質與色溫全留。
  const _photoTxt = _bag.photo.join('; ')
    .replace(/\bfrom\s+(the\s+)?(upper|top|lower|bottom)[-\s]?(left|right)\s+(window|light|source)\b(\s+at\s+\d+\s*degrees?)?/gi, 'from a single directional $4')
    .replace(/\bfrom\s+(the\s+)?(upper|top|lower|bottom)[-\s]?(left|right)\b(\s+at\s+\d+\s*degrees?)?/gi, 'from one directional source')
    .replace(/\bfrom\s+the\s+(left|right)\b/gi, 'from one side')
    .replace(/\b(upper|top)[-\s](left|right)\s+(window|light)\b/gi, 'side $3')
    .replace(/\b(upper|top|lower|bottom)[-\s]?(left|right)\b/gi, 'one side')          // 殘留的方向詞一律中性化
    .replace(/source\s+from\s+one\s+directional\s+source/gi, 'source from one direction')
    .replace(/from\s+one\s+directional\s+source\s+or\s+one\s+side/gi, 'from one directional source');

  // 場景欄位是不是「刻意留白、交給②設計風格層決定」?
  //   17 個裡有 5 個這樣寫(巧福/KA/淘金/PROTEX/洳意)。但②設計風格是選填的,
  //   沒選就沒人補這個洞 → AI 每次自己補一樣的東西 = 每張都像。
  const _sceneTxt0 = _bag.scene.join('; ');
  const _sceneDeferred = /left to the regional flavou?r layer|leave (era|the era)[^;.]*to regional|deliberately unspecified|deliberately leave/i.test(_sceneTxt0);

  // ── 這次抽到的場景與光(站在場景層/光影層,不再排在隊伍尾巴)──────
  const _SCENE_VARIATIONS = [
    'a quiet corner of the room rather than the centre of a table — against a wall, beside a doorway, on the floor next to furniture',
    'a windowsill or a narrow ledge, with the outside world softly visible and out of focus behind',
    'just beyond the threshold — a porch, a balcony, a courtyard step, a garden edge',
    'a close still-life on a bare surface with almost no props at all — restraint over abundance',
    'against a plain painted wall or a flat single-tone backdrop, the surrounding room implied rather than shown',
    'a working corner that shows use — a shelf with everyday objects, a cabinet top, a side table already lived on',
    'low at floor level, with the floor material (terrazzo, tile, parquet, stone, woven mat) carrying much of the frame',
    'a narrow deeper space — a hallway, a stairwell landing, a gap between furniture — so the background recedes',
    'a textile surface — linen, woven mat, folded cloth, rug — instead of a wooden tabletop',
    'a room at rest with nobody there, the furniture arranged as people actually leave it',
  ];
  const _LIGHT_VARIATIONS = [
    'Key light comes from the RIGHT side.',
    'Backlit: the source sits behind the subject, a soft rim wrapping the silhouette.',
    'Light falls from high above, close to overhead, with short shadows below.',
    'Flat overcast light with almost no visible shadow direction.',
    'Late-afternoon low sun, long raking shadows across the surface.',
    'Early-morning light, cooler and cleaner, shadows still crisp.',
    'Indoor lamp light after sunset is the key, the window behind going deep blue.',
    'A single hard shaft of light cuts across part of the frame, the rest falling into soft shade.',
  ];
  const _COMPOSITION_VARIATIONS = [
    'Place the product slightly off-centre to the right, leaving a tall calm column of empty space on the left.',
    'Compose low: the product sits in the lower third with generous airy space above it.',
    'Move in close: the product fills roughly 70% of the frame, cropped confidently, minimal surrounding decoration.',
    'Pull back: shoot the product from a distance so the surrounding environment carries most of the frame, editorial and unhurried.',
    // 🩹 2026-09-27 拿掉「俯拍平放」與「低角度仰拍」:構圖池只能動位置與距離,不能換相機角度。
    //   商品照的角度是固定的,SCENE_INTEGRATION 又規定整個場景照商品照的角度蓋 →
    //   抽到俯拍時,商品平視、地板俯視,落地捕蚊燈看起來像被放倒躺在地上(RA 實測)。
    'Frame the product through a gap — a doorway, the space between two objects — so it is seen from a natural standing distance.',
    'Place the product on a diagonal axis with a slightly tilted camera for quiet dynamism.',
    'Let the product occupy the space it really lives in, standing or resting exactly as it is used, with the setting receding behind it.',
    // 🩹 2026-09-28 特寫只能拍「商品照上看得到」的細節、同一個角度(RA 實測桑拿機 4 張錯 3 張:
    //   鏡頭跑到照片沒拍到的頂部,AI 在那裡自編控制面板、型號、假品牌 UCOM)。
    'Frame an extreme close-up on one telling detail already visible in the source photo, seen from that same angle, with the rest falling into soft focus.',
    'Split the frame: product occupying one clean half, an uninterrupted flat area of colour or surface in the other half.',
    'Layer the shot with an out-of-focus object in the foreground so the viewer feels present in the scene.',
  ];
  const _pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  // 🆕 2026-10-21 服飾穿搭:窗台/層架/牆角那池是給商品的,人會被塞進去重擺 → 換成「有空間站人」的外景/內景
  const _APPAREL_SCENES = [
    'an open bright interior with plenty of floor space around the people — a gallery, a loft, a minimal showroom',
    'an outdoor location with open ground in front of the people — a quiet street, a park path, a plaza',
    'a natural landscape with the people standing in open space — a meadow, a forest clearing, a lakeside',
    'a seamless studio backdrop in a colour taken from the brand palette, with a soft floor-to-wall sweep',
    'an architectural setting with clean lines and open floor — a staircase base, a colonnade, a concrete courtyard',
  ];
  const _sv = (SELECTED_PRODTYPE === 'apparel') ? _pick(_APPAREL_SCENES) : _pick(_SCENE_VARIATIONS);
  const _lv = _pick(_LIGHT_VARIATIONS);
  // 服飾穿搭:「貼近裁切 70%」會切到模特兒的頭和腳,這一型不抽它
  const _cv = _pick(SELECTED_PRODTYPE === 'apparel'
    ? _COMPOSITION_VARIATIONS.filter(function (c) { return !/^Move in close/.test(c); })
    : _COMPOSITION_VARIATIONS);

  let prompt = '';

  // ═════ ① 主體層 —— 這是什麼、必須保留什麼 ═════════════════════════
  prompt += (PRODTYPE_PROMPT[SELECTED_PRODTYPE] || PRODTYPE_PROMPT.physical);

  const _comp = COMPLIANCE_RULES[SELECTED_PRODTYPE];
  if (_comp) prompt += _comp.prompt;

  // 🩹 2026-09-16 只講「這一個商品」:品牌包的 other 常是整本商品目錄
  //   (拍捕蚊器卻連電蚊拍、復古電風扇都倒進來,而電風扇那行寫著 Showa-modern
  //    → 昭和從後門爬回來)。用商品名的字詞去篩,篩不到才全留,不會漏資訊。
  var _otherLines = _bag.other;
  if (_otherLines.length > 1 && ctx.product) {
    var _toks = String(ctx.product).toUpperCase().match(/[A-Z0-9]{3,}|[\u4e00-\u9fff]{2,}/g) || [];
    var _hit = _otherLines.filter(function (o) {
      var U = o.toUpperCase();
      return _toks.some(function (t) { return U.indexOf(t) !== -1; });
    });
    if (_hit.length) _otherLines = _hit;
  }
  if (ctx.product || ctx.spec || ctx.feature || _otherLines.length) {
    prompt += `=== PRODUCT ESSENCE (HIGH PRIORITY) ===\n`;
    prompt += `Brand ambience defines the WORLD around the product; the lines below define what the product itself LOOKS LIKE, and they win over any conflicting brand or style hint.\n`;
    // 🩹 2026-09-27 AI 把商品名稱寫到商品身上(RA 實測桑拿機連三張:木頭上緣一排字、
    //   貼紙般的黑面板、自編品牌 SUNWOOD 的銘牌)。病灶:名稱加引號送進去 = 生圖模型
    //   「把這串字寫進畫面」的訊號;型號代碼(UC-856A)更容易被抄上去。
    //   修法:不加引號、剝掉型號代碼,名稱只用來讓 AI 知道這是什麼東西;
    //   商品身上的標示一律以原照片為準。
    if (ctx.product) {
      var _pName = String(ctx.product).replace(/\b[A-Za-z]{1,5}[-\s]?\d{2,6}[A-Za-z]{0,3}\b/g, '').replace(/\s{2,}/g, ' ').trim();
      if (_pName) prompt += `- What it is: ${_pName} — this tells you what the object is; the product itself carries only the markings already visible on it in the source photo.\n`;
    }
    // 🩹 2026-09-27 商品資料裡的價格數字一律剝掉(價格常變,不進圖)
    var _spec = _stripPriceFigures(ctx.spec), _feat = _stripPriceFigures(ctx.feature);
    if (_spec) prompt += `- Physical traits (colour, material, era, style): ${_spec}\n`;
    if (_feat) prompt += `- Selling points and positioning: ${_feat}\n`;
    _otherLines.forEach(function (o) { var _o = _stripPriceFigures(o); if (_o) prompt += `- ${_o.replace(/^[·・\-\s]+/, '')}\n`; });
    prompt += '\n';
  }

  prompt += `BRAND MARKS: the only emblem or lettering in this image is what is physically printed on the packaging, reproduced exactly; every other surface stays plain and the layout runs to all four edges.\n`;
  if (_showMark) prompt += `Keep one corner calm and low-detail — a real brand mark is placed there afterwards.\n`;
  prompt += '\n';

  // ═════ ② 骨架層 —— 畫布與版面 ════════════════════════════════════
  var _RATIO_TXT = {
    square:       'square 1:1',
    ig_portrait:  'vertical portrait 4:5',
    portrait_3_4: 'vertical portrait 3:4',
    reels:        'tall vertical 9:16 full-screen story / Reels',
    fb_landscape: 'wide horizontal 1.91:1',
    landscape:    'horizontal 16:9',
    poster_a4:    'vertical A4 print portrait 1:1.414 at 300dpi'
  };
  var _osz = _adSize();
  prompt += `=== CANVAS & LAYOUT ===\n`;
  prompt += `Canvas: ${_RATIO_TXT[_osz.key] || 'square 1:1'} orientation, exactly ${_osz.w}x${_osz.h} pixels. Compose natively FOR this aspect ratio: the artwork reaches all four edges, the subject and headline sit comfortably inside the frame with balanced margins, and the whole height of the canvas carries content.\n`;
  prompt += `Layout type: ${layout.label}\n`;

  let _layoutComp = _dropPriceTalk(_dropLogoTalk(layout.composition || layout.prompt || ''));   // 🩹 2026-09-27 Logo + 價格濾網
  if (_noText) {
    _layoutComp = _layoutComp
      .replace(/([.;])\s+/g, '$1\u0001').split('\u0001')
      .filter(function (sent) { return !/\b(headline|sub-?title|subhead|caption|typograph|display title|lettering|text)\b/i.test(sent); })
      .join(' ')
      .trim();
  }
  prompt += _layoutComp + '\n';
  prompt += `Composition for THIS render (within the layout above): ${_cv}\n`;
  prompt += `Give the typography its own treatment this time — a fresh choice of size, weight and placement within the brand's type style.\n\n`;

  // ═════ ③ 場景層 —— 這張圖發生在哪 ═════════════════════════════════
  prompt += `=== SCENE (where this photograph happens) ===\n`;
  // 🩹 2026-10-22 分工(照拍攝現場):版型=攝影師管地點、風格=調色師管光色質感、情境=道具師一樣小物。
  //   RA 實測 MOZ:白棚+美式復古+開箱 → 風格那句「決定場景、優先於一切」把白棚整個蓋掉,變雜亂復古房。
  var _layoutOwnsPlace = (SELECTED_LAYOUT === 'white_studio' || SELECTED_LAYOUT === 'minimal_poster');
  if (_layoutOwnsPlace) {
    prompt += `The place is the one the layout above describes.\n`;
    if (flavor.flavor) prompt += _dropPriceTalk(flavor.flavor) + `\nWithin that place, this style shapes the light colour, grade and texture.\n`;
    prompt += '\n';
  } else if (flavor.flavor) {
    // 選了②設計風格 → 它是場景的最高權威(維持原本的覆蓋規則)
    prompt += _dropPriceTalk(flavor.flavor) + '\n';
    prompt += `This chosen style decides the actual setting, era and decor. It takes precedence over any scene the brand ambience implies.\n`;
    prompt += `Within it, place the subject in: ${_sv}.\n`;
  } else if (_sceneDeferred || !_sceneTxt0) {
    // 品牌包刻意留白(或根本沒寫)且沒選風格 → 由變化池當家,不要讓 AI 自己補
    prompt += `The brand deliberately leaves the specific setting open. For THIS render the setting is: ${_sv}.\n`;
    if (_sceneTxt0) prompt += `Overall atmosphere to respect: ${_sceneTxt0}\n`;
  } else {
    prompt += `Brand world: ${_sceneTxt0}\n`;
    prompt += `The brand lists several possible worlds. For THIS render, work from the one that reads as: ${_sv}. Treat the brand list as a range to move across, and let this render land in a corner of that range the brand rarely shows.\n`;
  }
  if (!_layoutOwnsPlace) prompt += `Choose fresh supporting props for this render — objects that belong to this world and to how the product is actually used, different from the ones this brand's images usually carry.\n\n`;

  // ═════ ④ 光影層 —— 光怎麼打、怎麼落地 ═════════════════════════════
  prompt += `=== LIGHT ===\n`;
  if (_photoTxt) prompt += `Light quality and colour temperature (brand standard, keep): ${_photoTxt}\n`;
  prompt += `Direction and time of day for THIS render: ${_lv} Keep the light QUALITY and colour temperature above; only direction and hour change.\n\n`;

  var _isFoodScene = (SELECTED_LAYOUT === 'food_special' || /^food_/.test(String(SELECTED_FLAVOR || '')));
  var _isIllustrationOverlay = /ILLUSTRATION OVERLAY/i.test(String((flavor && flavor.flavor) || ''));
  if (SELECTED_PRODTYPE !== 'screen' && !_isIllustrationOverlay) {
    prompt += SCENE_INTEGRATION;            // 通用物理(相機/光/落地/邊緣/比例/特效)
    if (_isFoodScene) prompt += FOOD_CRAFT;  // 餐飲再加「食物專屬」那三條
  }

  var _sceneTxt = [_layoutComp, (flavor && flavor.flavor) || '', (contextTheme && contextTheme.context) || '', styleDesc || '']
    .join(' ')
    .replace(/hand-?(draw|drawn|drawing|made|make|craft|crafted|write|written|letter|lettered|lettering|paint|painted|painting|print|printed)\w*/gi, '')
    .replace(/designer hand/gi, '');
  if (/\b(hands?|holding|holds|grip|gripping|presenting|presents|carrying|carries|pouring|serving|chef|barista|waiter|waitress|technician|unboxing)\b/i.test(_sceneTxt)) {
    prompt += HUMAN_TOUCH;
  }

  // ═════ ⑤ 抽象層 —— 氛圍、色彩、情境、工法 ═════════════════════════
  prompt += `=== MOOD & PALETTE ===\n`;
  if (_bag.mood.length) {
    const _m = _splitMoodAnchors(_bag.mood.join('; '));
    if (_m.emotion) prompt += `Emotional register: ${_m.emotion}\n`;
    prompt += `This sets how the finished image should FEEL. The era, the design movement and the visual school come from the product's own specification above and from the chosen design style — the mood carries the emotion, the product carries the period.\n`;
    if (_m.anchors.length) {
      prompt += `Brand heritage reference (${_m.anchors.join('; ')}): draw on this where the product itself genuinely belongs to it. A contemporary product in this brand's range is photographed as a contemporary product.\n`;
    }
  }
  if (_lockColor && _bag.colour.length) {
    prompt += `Colour: ${_bag.colour.join('; ')}\n`;
  } else if (!_lockColor) {
    const _PALETTES = [
      'cool slate blue, soft ivory and brushed steel grey',
      'deep plum, dusty blush pink and warm mid grey',
      'charcoal black, electric tangerine and off-white',
      'midnight navy, champagne gold and fog grey',
      'sage green, clay pink and bone white',
      'burgundy wine, soft cream and antique brass',
      'deep teal, warm sand and crisp white',
      'near-monochrome greyscale with a single vivid accent colour',
      'warm black, amber glow and smoke grey',
      'powder blue, pale lemon and chalk white',
    ];
    prompt += `Colour (OVERRIDES every colour implied by the mood or scene above): build this image around ${_pick(_PALETTES)}.\n`;
    prompt += `Apply it to the background, surfaces, props, lighting temperature, graphic elements and ALL typography. The product itself keeps its own real colours exactly.\n`;
  }
  if (ctx.adStyle) prompt += `Brand direction note: ${ctx.adStyle}\n`;
  prompt += '\n';

  if (contextTheme.context) {
    prompt += `=== CONTEXTUAL THEME ===\n`;
    prompt += _dropPriceTalk(contextTheme.context) + '\n';
    if (_layoutOwnsPlace) prompt += `In this layout the context appears as one small object beside the product.\n`;
    prompt += '\n';
    prompt += CONTEXT_QUALITY;
  }

  if (styleDesc) {
    prompt += `=== ADDITIONAL STYLE NOTES ===\n`;
    prompt += styleDesc + '\n\n';
  }

  prompt += `=== ART DIRECTOR CRAFT (execution quality, applied within the style chosen above) ===\n${DESIGNER_POLISH}\n\n`;

  // ═════ ⑥ 文字層 ═══════════════════════════════════════════════════
  if (headline || subHeadline) {
    prompt += `=== TEXT TO RENDER ===\n`;
    prompt += `Render the following Traditional Chinese text with pixel-perfect typography (correct glyphs, proper spacing, professional editorial layout).\n`;
    if (_bag.type.length) prompt += `Typography style: ${_bag.type.join('; ')}\n`;
    if (headline)    prompt += `- Primary headline (large, eye-catching): "${headline}"\n`;
    if (subHeadline) prompt += `- Secondary subheadline (smaller, supporting): "${subHeadline}"\n`;
    prompt += `NUMBERS: the only figures in this image are the ones typed in the text above or printed on the packaging itself. When the text above contains digits, set them in the same type family, weight and colour as the headline, sharing its baseline.\n\n`;
  } else {
    prompt += `=== TEXT TO RENDER ===\n`;
    prompt += `This is a CLEAN PLATE: a pure photograph of the product in its environment, which a human graphic designer will open in Photoshop and set the typography onto afterwards.\n`;
    prompt += `The image therefore contains the product and the scene only. The single piece of lettering anywhere in frame is what is physically printed on the product packaging itself, reproduced exactly.\n`;
    prompt += `Reserve a large calm area of even tone where a headline will later sit — the upper third, or one clean vertical side — keeping that area quiet and low-detail so type placed on it afterwards reads with strong contrast.\n\n`;
  }

  // ═════ ⑦ 負面層 —— 收尾禁令(負面詞放最後,不佔前段權重)═══════════
  prompt += `=== AVOID ===\n`;
  if (_bag.avoid.length) prompt += `${_bag.avoid.join('; ')}\n`;
  prompt += `The finished frame shows one single subject, its identity reproduced exactly as supplied and lit by this scene, in a clean uncluttered scene where every object present has a reason to be there.\n`;

  return prompt;
}

// ═══════════════════════════════════════════════════════════════════════
// ★ 雙保險備案路 helper
// ═══════════════════════════════════════════════════════════════════════
async function pollDriveByReqid(brandId, reqid, maxMs = 240000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    await sleep(5000);
    if (window.__amStopDrive === reqid) return { found: false };   // 🧯 2026-11-18 生成已明確失敗,不用再等
    try {
      const r = await callWorker({ action: 'query_ai_image', brandId, reqid });
      if (r && r.found && (r.imageBase64 || r.download_url)) {
        return { found: true, imageBase64: r.imageBase64 || null, download_url: r.download_url || null, filename: r.filename || null };
      }
    } catch (e) {
      console.warn('[雙保險] query_ai_image 單次失敗,繼續:', e.message);
    }
  }
  return { found: false };
}

async function firstTruthy(promises) {
  return new Promise((resolve) => {
    let remaining = promises.length;
    let settled = false;
    promises.forEach(p => {
      Promise.resolve(p).then(val => {
        if (settled) return;
        if (val) { settled = true; resolve(val); return; }
        remaining--;
        if (remaining === 0 && !settled) { settled = true; resolve(null); }
      }).catch(() => {
        if (settled) return;
        remaining--;
        if (remaining === 0 && !settled) { settled = true; resolve(null); }
      });
    });
    if (promises.length === 0) resolve(null);
  });
}

async function generateGptPoster() {
  const photo = window.S.selPhoto !== null ? window.S.photos[window.S.selPhoto] : null;
  if (!photo) { setPrStatus('⚠️ 請先選擇商品照片!', 'var(--red)'); return; }
  setPrStatus('⏳ 載入原圖...', 'var(--t3)');
  await ensureFullRes(photo, true);   // 🆕 改抓 s1600 縮圖:小回應不斷線,1600px 對 1080 海報綽綽有餘(治大 base64 回應斷線)
  const imgSrc = photo.canvasRes || photo.full || photo.hiRes || photo.src || photo.thumb;
  if (!imgSrc) { setPrStatus('⚠️ 商品照尚未載入', 'var(--red)'); return; }

  // 🩹 2026-08-11:主標不再是必填。
  //   原因(美編實際回饋):AI 生圖沒有「指定字型」參數,中文逐字重畫 → 字型/排版每次都在抽,
  //   專業美編寧可拿「完全沒有文字的乾淨素材」進 Photoshop 自己排。
  //   舊行為:沒填主標就紅框擋下 → 等於逼有美編的客戶去填一個他們根本不要的東西。
  //   新行為:留空 = 純素材模式(見 buildPrompt 的 CLEAN PLATE 分支),直接放行。
  const hEl = document.getElementById('gptHeadline');
  const headline = hEl?.value?.trim();
  if (hEl) { hEl.style.border = ''; hEl.style.boxShadow = ''; }

  const brandId = window.S?.brandId || '';
  const reqid = String(Date.now());

  const t0 = Date.now();   // 🆕 量真實出圖時間
  // ⏱ 2026-08-18:實測出圖 184 秒,原本抓 150 秒 → 進度條會早早卡在 90% 不動,
  //   客戶以為當掉。改抓 220 秒,寧可跑完前條就滿,也不要卡住讓人以為壞了。
  const interval = startProgress(400000);   /* ⏱ 2026-12-14 跟著保險絲一起拉長,不然進度條會卡在 90% 兩分鐘 */
  try {
    updateBrandPackBadge();

    setPrStatus('上傳商品照處理中...', 'var(--t3)');
    const blob = await urlToBlob(imgSrc);
    const base64 = await blobToBase64(blob);
    const _sz = _adSize();
    AM.w = _sz.w; AM.h = _sz.h;   // 🆕 畫布依選的尺寸
    const paddedBase64 = await padImageTo1080(base64, _sz.w, _sz.h);
    const imageUrl = await uploadToFal(paddedBase64); /* 👟 多視角參考圖 2026-12-10 */ let _refUrls = [imageUrl]; let _refAngs = ['']; let _refLabels = ['']; var _lblOf = null; var _comboRun = false; const _ANGL = { front: 'front', side: 'side', sole: 'sole (the underside)', back: 'back (the heel)', detail: 'close-up of the printed markings' }; const _mainPh = (window.S.photos || [])[window.S.selPhoto] || {}; const _mainAng = String(_mainPh.angle || ''); const _mvTO = function (p, ms, tag) { return Promise.race([p, new Promise(function (_r, _j) { setTimeout(function () { _j(new Error('mv timeout ' + tag)); }, ms); })]); }; try { const _k = (window.S.subId || '') + '/' + ((window.S.prod && window.S.prod.id) || ''); const _pool = (window.S.photos || []).filter(function (p, i) { return i !== window.S.selPhoto && Array.isArray(p.productIds) && p.productIds.indexOf(_k) !== -1; }); const _combo = _amComboOn(); const _seenAng = {}; if (_mainAng) _seenAng[_mainAng] = 1; let _same = []; /* 📷 2026-12-25 單包的「另一角度」只收:只標這一個商品、而且不是同一張照片再傳一次的。一張標了好幾個商品的是合照(琉宇禮盒群組照被當成椒鹽的另一面,還因為重複上傳送了兩次) */ const _seenNm = {}; if (_mainPh.name) _seenNm[String(_mainPh.name)] = 1; const _solo = _pool.filter(function (p) { if ((p.productIds || []).length !== 1) return false; const n = String(p.name || ''); if (n && _seenNm[n]) return false; if (n) _seenNm[n] = 1; return true; }); _solo.forEach(function (p) { const a = String(p.angle || ''); if (a && _ANGL[a] && !_seenAng[a] && _same.length < 2) { _seenAng[a] = 1; _same.push(p); } }); _solo.forEach(function (p) { if (_same.length < 2 && _same.indexOf(p) === -1 && !String(p.angle || '')) _same.push(p); }); if (_combo && _amCM() === 'photo') { _same = []; _comboRun = false; } else if (_combo) { _same = _amComboPhotos(_pool); _comboRun = _same.length > 0; console.log('[組合] 多包同框,帶入', _same.length, '張不同商品照'); } /* 🗂 2026-12-13 客人自己把照片放進槽了 → 槽說了算,不再靠猜角度 */ try { const _ps = window.ProductSlots; if (_ps && !_comboRun && !(_combo && _amCM() === 'photo')) { /* 2026-12-22 06:30 照片本身就有多包:不再從分槽/同商品別張照片補參考圖 */ const _pt = (document.getElementById('prodTypeSel') || {}).value || ''; const _sl = _ps.refs(_pt, (window.S && window.S.prod) || null).filter(function (x) { return x.index !== window.S.selPhoto; }); /* 🚫 主圖不重複送 */ if (_sl.length) { _same = _sl.map(function (x) { return (window.S.photos || [])[x.index]; }).filter(Boolean); _lblOf = new Map(); _sl.forEach(function (x) { _lblOf.set((window.S.photos || [])[x.index], x.label); }); console.log('[分槽] 照槽拿圖:', _sl.map(function (x) { return x.label; }).join(' / ')); } } } catch (e) { console.warn('[分槽] 跳過:', e.message); } for (const _p of _same) { try { await _mvTO(ensureFullRes(_p, true), 20000, 'fullres'); const _s = _p.canvasRes || _p.full || _p.hiRes || _p.src || _p.thumb; if (!_s) continue; const _b = await _mvTO(urlToBlob(_s).then(blobToBase64), 20000, 'tob64'); _refUrls.push(await _mvTO(padImageTo1080(_b, _sz.w, _sz.h).then(uploadToFal), 30000, 'upload')); _refAngs.push(String(_p.angle || '')); _refLabels.push(_lblOf ? { label: (_lblOf.get(_p) || ''), angle: String(_p.angle || '') } : ''); } catch (e) { console.warn('[多視角] 這張跳過:', e.message); } } } catch (e) { console.warn('[多視角] 整段跳過:', e.message); } console.log('[多視角] 參考圖張數:', _refUrls.length);

    /* 🧭 2026-12-21 沒放進槽(一般版)的參考圖:照片沒標角度 → 提示詞只能寫「another angle」,AI 不知道哪張是鞋底/側面 → 搞混。
       這裡請 AI 先看一眼每張參考圖是哪一面,標上去(front/side/sole/back/detail),寫進「Image N is … from the …」那句,也記進生成紀錄 refs。失敗就照舊。 */
    var _mainDesc = ''; var _refDescs = {};
    try {
      if (!_lblOf && !_comboRun && _refUrls.length > 1 && _refAngs.slice(1).some(function (a) { return !a; })) {
        var _need = [0]; for (var _q = 1; _q < _refUrls.length; _q++) { if (!_refAngs[_q]) _need.push(_q); }
        var _cnt = [{ type: 'text', text: 'These ' + _need.length + ' photos show the same product and are numbered in order. For each one describe in 2 to 6 plain English words which VIEW of the product it shows and whether it is worn or held (examples: front view; left side view; sole underside view; back heel view; worn on a foot three-quarter view; close-up of printed logo). Do not name the product or any brand. Reply as one line, descriptions separated by a semicolon, nothing else.' }];
        _need.forEach(function (q) { _cnt.push({ type: 'image', source: { type: 'url', url: _refUrls[q] } }); });
        var _ctl = new AbortController(); var _tm2 = setTimeout(function () { _ctl.abort(); }, 20000);
        var _rr = await fetch(CF_WORKER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: _ctl.signal, body: JSON.stringify({ action: 'claude_generate', purpose: 'ad_director', password: (typeof GAS_PASSWORD !== 'undefined' ? GAS_PASSWORD : 'raby2026'), prompt: _cnt, max_tokens: 120 }) });
        clearTimeout(_tm2);
        var _jj = await _rr.json(); var _ans = String((_jj && _jj.ok && _jj.text) || '').split(/;|\n/).map(function (x) { return x.replace(/^\s*(image\s*)?\d+\s*[:.)-]\s*/i, '').replace(/[^a-zA-Z0-9 ,\-]/g, '').trim().toLowerCase(); }).filter(Boolean);
        if (_ans.length === _need.length) { _need.forEach(function (q, k) { var d = _ans[k].split(/\s+/).slice(0, 8).join(' '); if (!d) return; if (q === 0) { if (!_mainAng) _mainDesc = d; } else { _refDescs[q] = d; } }); }
        console.log('[多視角] 自動描述角度:', _need.map(function (q, k) { return q + '=' + (_ans[k] || '?'); }).join(' | '));
      }
    } catch (e) { console.warn('[多視角] 自動標角度跳過:', e.message); }
    let prompt = buildPosterPrompt(); /* 🗂 2026-12-13 有分槽就照槽名點名(含 kol-product.js v5.46 同一件那句);沒分槽才走舊路 */ var _slotBlk = ''; if (_amComboOn() && _amCM() === 'photo') { prompt = prompt.replace(/The finished frame shows one single subject[^\n]*/, 'The finished frame shows the product set from Image 1, each product reproduced exactly as supplied and lit by this scene, in a clean uncluttered scene where every object present has a reason to be there.'); prompt = _amPhotoBlock() + prompt; console.log('[組合] 照片本身多包'); } else if (_comboRun && _refUrls.length > 1) { prompt = prompt.replace(/The finished frame shows one single subject[^\n]*/, 'The finished frame shows one product set, each product reproduced exactly as supplied and lit by this scene, in a clean uncluttered scene where every object present has a reason to be there.'); prompt = _amComboBlock(_refUrls.length) + prompt; console.log('[組合] 提示詞照多商品點名'); } else try { const _ps = window.ProductSlots; if (_ps && _refUrls.length > 1) { const _pt = (document.getElementById('prodTypeSel') || {}).value || ''; _slotBlk = _ps.nameLinesFrom(_refLabels.slice(1)) || ''; } } catch (e) { console.warn('[分槽] 點名跳過:', e.message); } if (_slotBlk && !_comboRun) { prompt = _slotBlk + String.fromCharCode(10) + prompt; console.log('[分槽] 提示詞照槽名點名'); } else if (_refUrls.length > 1 && !_comboRun) { var _NL = String.fromCharCode(10); var _lines = 'Image 1 is the ONLY image you draw. It shows the product' + (_mainAng && _ANGL[_mainAng] ? ' from the ' + _ANGL[_mainAng] : (_mainDesc ? ' (' + _mainDesc + ')' : '')) + ', and the finished photograph shows the product from exactly that angle.' + _NL; for (var _i = 1; _i < _refUrls.length; _i++) { _lines += 'Image ' + (_i + 1) + ' is the SAME single physical product' + (_refAngs[_i] && _ANGL[_refAngs[_i]] ? ' photographed from the ' + _ANGL[_refAngs[_i]] : (_refDescs[_i] ? ' photographed as: ' + _refDescs[_i] : ' photographed from another angle')) + ' — look at it, never draw it.' + _NL; } var _kind = (function (nm) { nm = String(nm || ''); var _md = ''; try { var _PS = window.ProductSlots; if (_PS && _PS.modeOf) _md = String(_PS.modeOf((document.getElementById('prodTypeSel') || {}).value || '', window.S && window.S.prod) || ''); } catch (e) {} var _MK = { shoe: 'shoe', dish: 'food', packaged: 'food', produce: 'food', liquor: 'food', tea: 'food', supplement: 'food', bag: 'wear', apparel: 'wear', wear: 'wear', innerwear: 'wear', watch: 'wear', jewelry: 'wear', hero: 'machine', tech: 'machine' }[_md] || ''; var _KD = { shoe: { look: 'materials, seams, sole tread, back, fastenings and printed markings', never: 'a sole, heel or toe' }, food: { look: 'ingredients, textures, plating, garnish and colours', never: 'an ingredient, garnish or piece' }, wear: { look: 'fabric, stitching, trims, back and printed markings', never: 'a seam, pocket, strap or trim' }, machine: { look: 'materials, buttons, ports, panel, back and printed markings', never: 'a button, port, vent or handle' } }; if (_MK) return _KD[_MK]; var re = function (r) { return r.test(nm); }; if (re(/鞋|靴|拖|涼|sneaker|shoe|boot|sandal|clog|croc/i)) return { look: 'materials, seams, sole tread, back, fastenings and printed markings', never: 'a sole, heel or toe' }; if (re(/機|器|燈|扇|爐|鍋|壺|電|machine|heater|lamp|device/i)) return { look: 'materials, buttons, ports, panel, back and printed markings', never: 'a button, port, vent or handle' }; if (re(/餐|菜|肉|腸|醬|湯|麵|飯|蛋糕|餅|茶|咖啡|酒|飲|食|糖|果|海鮮|food|dish|sauce|cake|drink/i)) return { look: 'ingredients, textures, plating, garnish and colours', never: 'an ingredient, garnish or piece' }; if (re(/衣|褲|裙|外套|內衣|襪|帽|包|shirt|dress|pants|jacket|bra|bag/i)) return { look: 'fabric, stitching, trims, back and printed markings', never: 'a seam, pocket, strap or trim' }; return { look: 'materials, seams, back, fastenings and printed markings', never: 'a part, opening or detail' }; })((window.S && window.S.prod && window.S.prod.name) || ''); prompt = '=== REFERENCE PHOTOS OF THE SAME PRODUCT ===' + _NL + _lines + 'There is exactly ONE of this product in the finished photograph and it has exactly one outline, the one in Image 1. ' + 'Image 2 onwards exist only so you know what its ' + _kind.look + ' really look like where Image 1 hides them. ' + 'Never place a second copy in the scene, never merge two outlines into one shape, and never add ' + _kind.never + ' that Image 1 does not show. ' + 'Every surface you render is one these photos show.' + _NL + _NL + prompt; }
    // 🧾 2026-10-22 後台「生成紀錄」要看得出客人選了什麼(RA:看不出來等於白做)
    try {
      var _lbl = function (m, k) { return (k && m && m[k] && m[k].label) || ''; };
      var _pt = PRODTYPE_OPTIONS.find(function (o) { return o.value === SELECTED_PRODTYPE; });
      var _bc = (typeof getBrandContext === 'function') ? (getBrandContext() || {}) : {};
      window._amLastGen = {
        prompt: prompt,
        sel: {
          類型: (_pt && _pt.label.split(' — ')[0]) || '(沒選)',
          版型: _lbl(LAYOUT_TEMPLATES, SELECTED_LAYOUT) || '(沒選)',
          風格: _lbl(REGIONAL_FLAVORS, SELECTED_FLAVOR) || '(沒選)',
          情境: _lbl(CONTEXT_THEMES, SELECTED_CONTEXT) || '(沒選)',
          商品: _bc.product || '',
          尺寸: _sz.w + 'x' + _sz.h,
          原圖: (window.S && window.S.prod && window.S.prod.name) || ''
        }
      };
    } catch (_) { window._amLastGen = { prompt: prompt, sel: {} }; }
    /* 🧾 2026-12-18 生成紀錄記下「送了哪幾張參考圖、各是什麼」→ 地端學生才能拿到跟雲端一樣的材料(RA 12/17 點頭上線)。只記錄,不影響出圖 */
    try { window._amLastGen.refs = _refUrls.map(function (u, i) { var L = _refLabels[i] || {}; var a = (i === 0 ? _mainAng : _refAngs[i]) || ''; return { n: i + 1, url: u, role: i === 0 ? 'main' : 'ref', label: (L && L.label) || '', angle: a, desc: (i === 0 ? _mainDesc : (_refDescs[i] || '')), what: i === 0 ? ('the only image drawn: the product' + (a && _ANGL[a] ? ' from the ' + _ANGL[a] : '')) : ('same product' + (a && _ANGL[a] ? ' from the ' + _ANGL[a] : ', another angle') + ' (look only)') }; }); } catch (_) {}
    console.log('[v11.2] 懶人廣告圖 prompt 長度:', prompt.length, '字元 · reqid:', reqid);

    setPrStatus('廣告圖生成中(品牌包+版式合成,約 2-4 分鐘)...', 'var(--t3)');
    const submitData = await callWorker({
      action: 'gpt_poster_edit_submit',
      prompt,
      imageUrls: _refUrls,
      image_size: _sz.fal,
      quality: 'high',
      num_images: 1,
      brandId,
      reqid
    });
    if (!submitData.ok) throw new Error(submitData.error || '提交失敗');

    setPrStatus('⏳ 出圖中(熱點不穩也沒關係,雲端會自動補)...', 'var(--t3)');

    /* ⏱ 2026-12-14 240 秒不夠:老爹鞋多視角實測跑 350 秒 → 畫面說失敗、點數照扣、圖其實有生出來。改 420 秒。 */ const FAILSAFE_MS = 420000;
    const racePromises = [
      (async () => {
        const r = await pollUntilDone(
          submitData.requestId, submitData.endpoint,
          FAILSAFE_MS, submitData.responseUrl, submitData.statusUrl
        );
        if (r.status === 'COMPLETED' && r.imageUrl) {
          return { from: 'fal', imageUrl: r.imageUrl };
        }
        if (r.status === 'FAILED') {
          // 🧯 2026-11-18:fal 明確回報失敗(例如商品是槍械零件被安全審查擋)→ 不再空等 Drive 4 分鐘,
          //   直接把原因告訴客人;Worker v11.48 已自動退點(錯誤訊息裡會寫退了幾點)
          console.warn('[雙保險] 影像生成失敗:', r.error);
          window.__amStopDrive = reqid;
          return { from: 'failed', error: r.error || '圖片生成失敗' };
        }
        return null;
      })(),
      (async () => {
        const d = await pollDriveByReqid(brandId, reqid, FAILSAFE_MS);
        if (d.found) {
          return { from: 'drive', imageBase64: d.imageBase64, download_url: d.download_url };
        }
        return null;
      })(),
    ];

    let winner = await firstTruthy(racePromises);
    if (winner) window.__amStopDrive = reqid;   // 🔒 2027-01-01 有結果了就叫雲端備援那條別再問(以前成功後還會每 5 秒問一次,最多 7 分鐘)

    if (!winner) {
      throw new Error(`生成逾時(7分鐘)。圖可能仍在雲端處理,稍後可在「AI生成完成區」找代碼 ${reqid} 的圖`);
    }
    if (winner.from === 'failed') throw new Error(winner.error);   // 🧯 2026-11-18 明確失敗:講原因,不說逾時

    // 🆕 2026-10-22 重拍模式第二步「商品校正」(RA 實測:重拍畫面好看但鞋舌標籤被 AI 自編;
    //   第二步把成品+原商品照一起送,只把商品改回原樣,其他畫面不動 →「可以了」)
    //  🏷 2026-10-31 ad-logotap.js:客人生成前點了商品 LOGO → 一般模式也校正,並多帶 LOGO 近景(圖 3)
    const _lt = (window._amLogoTap && window._amLogoTap.crop) ? window._amLogoTap : null;
    //  🩹 2026-11-20 RA「商品跟背景要一起打光,看起來個別打光=致命缺點」:實測巧福桑拿機同一張照片 ——
    //   有商品校正 → 商品正面被原照片的棚拍平光蓋回去、像貼上;關掉校正 → 商品吃到窗光與陰影、融進場景。
    //   → 整張商品校正只在客人有點 LOGO(要對字)時才做;一般重拍不再把原照片貼回來。
    if (_lt && winner.from === 'fal' && winner.imageUrl) {
      try {
        setPrStatus('🔍 商品校正中(把商品細節對回原圖,約 1-2 分鐘)...', 'var(--t3)');
        const _isApp = (SELECTED_PRODTYPE === 'apparel');
        const fix = await callWorker({
          action: 'fal_submit',
          endpoint: 'openai/gpt-image-2/edit',
          payload: {
            prompt: 'Image 1 is a finished campaign photograph. Image 2 shows the real ' + (_isApp ? 'garment' : 'product') + '. ' +
              //  📐 2026-10-27 根治「貼上去」:舊句「become exact copies of the real ones in image 2」→ AI 把第 2 張的棚拍原圖(白亮平光、原角度)整塊貼回來,
              //   第一步好不容易融進場景的光、透視、陰影又被蓋掉。改成:形體/角度/光影/大小照第 1 張,只把「印的東西」對回第 2 張。
              'In image 1, the markings on the ' + (_isApp ? 'garment' : 'products') + ' are corrected to match the real ones in image 2: every label, printed word, logo, embroidery, stitch line, panel and colour reads exactly as on the real product. ' +
              'The ' + (_isApp ? 'garment' : 'products') + ' keep the shape, viewing angle, perspective, light, shading, reflections and contact shadows they have in image 1, lit by the same light as everything around them, with the same colour temperature, contrast, black level, softness, grain and focus as the hand, surface and props right next to them — never sharper, cleaner, brighter or more evenly lit than their surroundings, and never looking cut out and pasted in. ' +   // 2026-11-20 RA:商品跟背景要一起打光(BCS 那張商品看起來個別打光、像貼上去)
             
              'Everything else in image 1 — the background, the headline and other lettering on the background, the light, the shadows, the camera angle, the position and size of the ' + (_isApp ? 'garment, the model\'s face, hair and pose' : 'products') + ' — stays exactly as it is.' +
              (_lt ? ' Image 3 is a close-up of the brand mark on the real ' + (_isApp ? 'garment' : 'product') + ': in image 1 that brand mark reads exactly like image 3 — the same letters, symbol, shape, proportions and colours, in the same spot on the ' + (_isApp ? 'garment' : 'product') + ', following its surface and light.' : ''),
            image_urls: _lt ? [winner.imageUrl, imageUrl, _lt.crop] : [winner.imageUrl, imageUrl],
            image_size: _sz.fal,
            quality: 'high',
            num_images: 1
          }
        });
        if (fix && fix.ok && fix.imageUrl) winner = { from: 'fal', imageUrl: fix.imageUrl };
        else console.warn('[商品校正] 失敗,用第一步成品:', fix && fix.error);
      } catch (e) { console.warn('[商品校正] 例外,用第一步成品:', e.message); }
    }

    // 🏷 2026-11-04 ad-logotap.js v1.2「局部放大修 LOGO」(RA 實測:MOZ 小刺繡 LOGO 整張校正後還是拼成 WHOZ;
    //   只切 LOGO 那一小塊、放大 + 告訴 AI 客人填的字重繡 → 拼對 MOZ sweden,接縫看不出來)
    //  只在客人有填「LOGO 上寫的字」才做;失敗就用上一步的圖,絕不擋出圖
    if (_lt && _lt.text && winner.from === 'fal' && winner.imageUrl && window.AdLogoTap && typeof window.AdLogoTap.fixLogo === 'function') {
      setPrStatus('🏷 LOGO 對字中(只修 LOGO 那一小塊,約 1-2 分鐘)...', 'var(--t3)');
      const _fixedUrl = await window.AdLogoTap.fixLogo(winner.imageUrl, _lt, SELECTED_PRODTYPE === 'apparel');
      if (_fixedUrl) winner = { from: 'fal', imageUrl: _fixedUrl };
    }

    const finalImg = winner.imageUrl || winner.imageBase64 || winner.download_url;
    if (!finalImg) throw new Error('未取得廣告圖片');

    PR_BG_IMG = finalImg;
    LAST_POSTER_URL = winner.imageUrl || winner.download_url || finalImg;
    LAST_POSTER_PHOTO = (window.S.selPhoto !== null) ? window.S.photos[window.S.selPhoto] : null;
    CANVAS_TAINTED = false;

    if (winner.from === 'fal') {
      saveAdImageSilently(winner.imageUrl, 'poster', reqid);
    }

    //  🩹 2026-11-08 畫布跟著客人選的尺寸(原本寫死 1080×1080 → 選限動/直式時圖兩側黑邊、LOGO 疊到黑邊上)
    { const _szF = _adSize(); AM.w = _szF.w; AM.h = _szF.h; }
    await renderGptPosterCanvas();
    finishProgress(interval);

    const brandPack = detectBrandPack();
    const layoutLabel = LAYOUT_TEMPLATES[SELECTED_LAYOUT]?.label || '';
    const srcTag = winner.from === 'drive' ? ' · 雲端補圖' : '';
    const usedSec = Math.round((Date.now() - t0) / 1000);   // 🆕 真實用時
    console.log('[計時] 懶人廣告圖真實出圖時間:', usedSec, '秒 · reqid:', reqid);
    setPrStatus(`✅ 完成![${brandPack.label} × ${layoutLabel}]${srcTag} · ⏱${usedSec}秒 · 可點「變影片」`, 'var(--mint)');

    const videoBtn = document.getElementById('posterToVideoBtn');
    if (videoBtn) {
      videoBtn.style.display = 'block';
      videoBtn.disabled = false;
      videoBtn.textContent = '變 5 秒影片';
    }
  } catch(e) {
    failProgress(interval, e.message);
  }
}

async function renderGptPosterCanvas() {
  const canvas = document.getElementById('adCanvas');
  if (!canvas) return;

  // 🆕 先把結果圖載好(舊預覽先留著、不清),載好才一次清+畫 → 中間不留黑畫面
  let img, tainted;
  try {
    ({ img, tainted } = await loadImageSmart(PR_BG_IMG));
  } catch(e) {
    console.error('[v10.2] 廣告圖渲染失敗:', e.message);
    canvas.width = AM.w; canvas.height = AM.h;
    const ectx = canvas.getContext('2d', { willReadFrequently: true });
    drawBgFallback(ectx);
    ectx.fillStyle = '#FFA060';
    ectx.font = '900 36px "Noto Sans TC",sans-serif';
    ectx.textAlign = 'center';
    ectx.fillText('⚠️ 廣告圖載入失敗', AM.w/2, AM.h/2);
    ectx.font = '400 20px "Noto Sans TC",sans-serif';
    ectx.fillText(e.message.substring(0, 40), AM.w/2, AM.h/2 + 40);
    return;
  }

  // 圖已在手 → 以下全同步,瀏覽器一次重繪,看不到中間的黑
  _clearVideoPreview();   // 🩹 2026-10-25 新廣告圖出來時,拿掉上一支影片預覽
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = AM.w; canvas.height = AM.h;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (tainted) CANVAS_TAINTED = true;
  ctx.fillStyle = '#0A0A0B';
  ctx.fillRect(0, 0, AM.w, AM.h);
  const scale = Math.min(AM.w / img.width, AM.h / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, Math.round((AM.w - w) / 2), Math.round((AM.h - h) / 2), w, h);

  // 🏷 2026-08-11:懶人廣告圖走的是這條路,不是 renderAdCanvasWithPR。
  //   第一次接 logo 時掛錯地方 → 圖生出來了、Console 卻連一行 [logo] 都沒有。
  //   兩條渲染路徑都要掛,不然換個入口就失效。
  await compositeBrandLogo(ctx);
}

//  🎬 2026-10-21 RA 拍板:「變 5 秒影片」照常可以生成,但先跳一句提醒 ——
//   這裡只是讓廣告圖微微動的基礎影片;要真正的商品影片請到 KOL 工作室開無臉模式。
//   (齊漁 A5 和牛實測:5 秒幾乎不動,客人會以為我們的影片只有這樣)
function posterToVideo() {
  if (!LAST_POSTER_URL) { setPrStatus('⚠️ 請先生成廣告圖', 'var(--red)'); return; }
  const ok = confirm('這裡是基礎影片:廣告圖動起來,效果有限。\n'
    + '要商品影片(鏡頭移動、情境、動作),請到 KOL 工作室開「無臉模式」。\n\n'
    + '確定要繼續生成基礎影片嗎?');
  if (ok) _posterToVideoKling();
}

async function _posterToVideoKling() {
  if (!LAST_POSTER_URL) {
    setPrStatus('⚠️ 請先生成廣告圖', 'var(--red)');
    return;
  }

  const videoBtn = document.getElementById('posterToVideoBtn');
  videoBtn.disabled = true;
  videoBtn.textContent = '⏳ 影片生成中...';

  const interval = startProgress(120000);

  try {
    setPrStatus('送出影片任務...', 'var(--t3)');
    const submitData = await callWorker({
      action: 'kling_poster_video_submit',
      imageUrl: LAST_POSTER_URL,
      duration: 5,
      aspect_ratio: '1:1'   // 跟 1:1 海報一致 → kling 不重裁,影片=海報動起來
    });
    if (!submitData.ok) throw new Error(submitData.error || '提交失敗');

    setPrStatus('⏳ 影片生成中(約 90-120 秒)...', 'var(--t3)');
    let result = await pollUntilDone(
      submitData.requestId,
      submitData.endpoint,
      300000,
      submitData.responseUrl,
      submitData.statusUrl
    );

    if (result.status === 'TIMEOUT') {
      setPrStatus('最後查詢一次...', 'var(--t3)');
      for (let i = 0; i < 3; i++) {
        await sleep(5000);
        result = await callWorker({
          action: 'fal_poll',
          requestId: submitData.requestId,
          endpoint: submitData.endpoint,
          responseUrl: submitData.responseUrl,
          statusUrl: submitData.statusUrl
        });
        if (result.status === 'COMPLETED' && result.videoUrl) break;
      }
    }

    if (result.status === 'FAILED') throw new Error(result.error || '影片生成失敗');
    if (!result.videoUrl) {
      console.error('[影片診斷] poll 回傳無 videoUrl,原始回應:', JSON.stringify(result).slice(0, 500));
      throw new Error('未取得影片 URL');
    }

    showVideoInCanvas(result.videoUrl);
    finishProgress(interval);
    setPrStatus('✅ 影片生成完成!可右鍵下載', 'var(--mint)');
    videoBtn.textContent = '✅ 已生成影片';
    saveVideoSilently(result.videoUrl);  // 🆕 影片落地自家倉庫 + 登記素材庫(不扣點、失敗不影響)
    videoBtn.disabled = true;

  } catch(e) {
    failProgress(interval, e.message);
    videoBtn.disabled = false;
    videoBtn.textContent = '變 5 秒影片 — 失敗,重試';
  }
}

function showVideoInCanvas(videoUrl) {
  const canvas = document.getElementById('adCanvas');
  const container = canvas?.parentElement;
  if (!container) return;

  const oldVideo = document.getElementById('adVideoPreview');
  if (oldVideo) oldVideo.remove();

  canvas.style.display = 'none';

  const video = document.createElement('video');
  video.id = 'adVideoPreview';
  video.src = videoUrl;
  video.controls = true;
  video.autoplay = true;
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.style.cssText = 'border-radius:12px;width:100%;max-width:560px;height:auto;box-shadow:0 16px 60px rgba(0,0,0,0.7);display:block;';
  container.appendChild(video);

  const lbl = document.getElementById('previewLabel');
  if (lbl) lbl.textContent = '影片預覽 · 循環播放';
}

// ═══════════════════════════════════════════════════════════════════════
// ★ 背景靜默存檔(2026-08-22 v4.44:落地點改成自家倉庫,不再經過 Google)
//   以前:存進 Google 雲端硬碟 → 前端再叫一次把圖搬回自家 → 登記
//   現在:Worker 一步到位寫進自家倉庫 → 前端只負責登記
//   ★ 舊名 saveImageToDriveSilently 已改名 —— 名字要說實話,
//     不然三個月後看到「Drive」會以為還在存 Google。
// ═══════════════════════════════════════════════════════════════════════
async function saveAdImageSilently(imageUrl, kind, reqId) {
  try {
    const brandId = window.S?.brandId;
    if (!brandId) { console.warn('[存檔] 無 brandId,跳過'); return; }
    if (!imageUrl || imageUrl.startsWith('data:') || imageUrl.startsWith('blob:')) {
      console.warn('[存檔] imageUrl 不是可存的網址,跳過');
      return;
    }

    const finalReqId = reqId || ((kind || 'poster') + '_' + Date.now());
    const brand = window.BRANDS?.find(b => b.id === brandId);
    const prod  = window.S?.prod;

    // 🚚 2026-08-22:改成直打 kol-proxy(素材那台)。
    //   舊路是 admaker → photoroom-proxy(save_ai_image_to_drive) → kol-proxy,
    //   中間那一站從 v11.2 起就只是純轉發,不做任何事 ——
    //   多一站就多一個失敗點、多一次網路來回。
    //   ⚠️ photoroom-proxy 那支不刪,標記為停用備援(見該檔註解)。
    // 🩹 2026-08-24:改成 kol-proxy 的正確契約。
    //   舊寫法直送 { action:'saveAiImage', ... } → kol-proxy 回「未知 action」,
    //   因為 D1_WRITERS 的動作【必須包在 gas_write 外殼裡】:
    //     { action:'gas_write', gasAction:'saveAiImage', payload:{...} }
    //   ★ 為什麼一直沒人發現:fal 那條 webhook 是主線(fal 生完自己回呼 Worker 存檔,
    //     跟瀏覽器無關),圖【本來就有】存進素材庫 —— 前端這條只是備援。
    //     備援壞掉不影響功能,只是每次生圖都噴一則假警報。
    //   ⚠️ 假警報比沒有警報更危險:真的存檔失敗時,沒人會相信那則訊息。
    const res = await _kolPost({
      action: 'gas_write',
      gasAction: 'saveAiImage',
      payload: {
        brandId,
        imageUrl,
        requestId: finalReqId,
        metadata: {
          source: 'admaker_' + (kind || 'poster'),
          brand: brand?.name || '',
          product: prod?.name || '',
          generated_at: new Date().toISOString(),
        },
      },
    });

    if (res.ok) {
      console.log('[存檔] ✅ 已存進雲端倉庫:', res.url || res.drive_url);
      const el = document.getElementById('prStatus');
      if (el && el.textContent.includes('完成')) {
        el.textContent += ' · 已存雲端';
      }
      // 🆕 廣告圖報到:寫進生成登記簿(不 await,絕不擋出圖)
      registerAdImageSilently(res, kind, finalReqId);
    } else {
      console.warn('[存檔] ⚠️ 雲端存檔失敗(不影響海報):', res.error);
    }
  } catch (e) {
    console.warn('[存檔] ⚠️ 存檔錯誤(不影響海報):', e.message);
  }
}

// ═══════════════════════════════════════════════════════════════════════
// ★ 廣告圖報到(素材庫地基)
//   2026-08-21 建立:廣告圖以前「做完就走」,資料庫一筆紀錄都沒有,
//     所以客戶素材庫改讀資料庫之後,「AI生成完成區」會是空的。
//   2026-08-22 簡化:原本這裡還要「把圖從 Google 搬回自家倉庫」——
//     現在 Worker 存檔時就直接寫進自家倉庫了,那段搬運沒有存在意義,拿掉。
//     連帶拿掉 _driveIdFromUrl():回傳裡已經沒有 Google 編號可挖。
//   剩下的職責只有一件:寫一筆進生成登記簿(素材庫查得到、後台查得到)。
//   ⚠️ 這支 action 住在 kol-proxy(素材那台),不能用 callWorker
//     (它打的是 photoroom-proxy,廣告圖那台)。
//     2026-08-11 已經踩過一次「打錯台 → 未知的 action」。
//   ⚠️ 全程吞例外、不 await —— 登記失敗絕不能擋客戶拿圖。
// ═══════════════════════════════════════════════════════════════════════
function _kolWorkerUrl() {
  return (typeof KOL_WORKER_URL !== 'undefined' && KOL_WORKER_URL)
    ? KOL_WORKER_URL : 'https://kol-proxy.calm-sunset-6b66.workers.dev';
}

async function _kolPost(payload) {
  const _email = (typeof _userEmail !== 'undefined' && _userEmail)
    ? _userEmail : (localStorage.getItem('bs_sso_email') || '');
  const r = await fetch(_kolWorkerUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ password: GAS_PASSWORD, email: _email }, payload))
  });
  return await r.json();
}

async function registerAdImageSilently(saveRes, kind, reqId) {
  try {
    const brandId = window.S?.brandId;
    if (!brandId || !saveRes || !saveRes.ok) return;

    const url = saveRes.url || saveRes.download_url || saveRes.drive_url || '';
    if (!url) { console.warn('[報到] 沒有成品網址,跳過登記'); return; }

    const brand = window.BRANDS?.find(b => b.id === brandId);
    const prod  = window.S?.prod;
    const _lg = (kind === 'poster' || !kind) ? (window._amLastGen || null) : null;
    const _selTxt = _lg ? Object.keys(_lg.sel).filter(function (k) { return _lg.sel[k]; }).map(function (k) { return k + ':' + _lg.sel[k]; }).join(' · ') : '';
    const g = await _kolPost({
      action: 'gen_log',
      row: {
        ts:         new Date().toISOString(),
        email:      (typeof _userEmail !== 'undefined' && _userEmail)
                      ? _userEmail : (localStorage.getItem('bs_sso_email') || ''),
        brand_id:   brandId,
        action:     'admaker_' + (kind || 'poster'),
        kind:       'image',
        provider:   'admaker',
        prompt:     _lg ? ('【客人選擇】' + _selTxt + '\n\n' + _lg.prompt) : '',
        params:     JSON.stringify({
                      sel:        _lg ? _lg.sel : null,
                      refs:       _lg ? (_lg.refs || null) : null,
                      brand:      brand?.name || '',
                      product:    prod?.name || '',
                      request_id: saveRes.request_id || reqId || '',
                      filename:   saveRes.filename || ''
                    }),
        ok:         1,
        result_url: url
      }
    });

    if (g && g.ok) {
      console.log('[報到] ✅ 廣告圖已登記');
    } else {
      console.warn('[報到] ⚠️ 登記失敗(不影響出圖):', (g && g.error) || '無回應');
    }
  } catch (e) {
    console.warn('[報到] ⚠️ 報到錯誤(不影響出圖):', e.message);
  }
}

// ═══════════════════════════════════════════════════════════════
// ★ 影片成品落地(2026-08-22 v4.51:改存自家倉庫)
//   舊行為:走 photoroom-proxy → GAS saveVideoToDrive → Google 雲端硬碟。
//   為什麼非改不可 —— 那條路早就是死的:
//     GAS 單檔 50MB 硬上限,超過直接失敗,而失敗只寫進 Console、
//     畫面完全不提 → 沒有人知道備份根本沒成功。
//     (現場:RA 說「我在雲端硬碟根本沒看到影片」。)
//   而且素材庫的短影片記的是生成平台的暫時網址,會過期 ——
//   客戶回素材庫想拿舊影片,只會拿到壞連結。
//   ★ 新行為:一支 action 做完「搬進自家倉庫 + 登記素材庫」,回傳永久網址。
//   ⚠️ 這支住在 kol-proxy(素材那台),不能用 callWorker(它打 photoroom-proxy)。
//      2026-08-11 已經踩過「打錯台 → 未知的 action」。
// ═══════════════════════════════════════════════════════════════
async function saveVideoSilently(videoUrl) {
  try {
    const brandId = window.S?.brandId;
    if (!brandId) { console.warn('[影片存檔] 無 brandId,跳過'); return; }
    if (!videoUrl || videoUrl.startsWith('data:') || videoUrl.startsWith('blob:')) {
      console.warn('[影片存檔] videoUrl 不是可存的網址,跳過'); return;
    }
    const brand = window.BRANDS?.find(b => b.id === brandId);
    const prod  = window.S?.prod;
    const res = await _kolPost({
      action: 'video_done_r2',
      brandId: brandId,
      videoUrl: videoUrl,
      nameHint: (brand?.name || '廣告') + '_' + (prod?.name || '影片'),
      sourceAction: 'admaker_video',
    });
    if (res && res.ok) {
      console.log('[影片存檔] ✅ 已存進雲端倉庫:', res.url, res.moved ? '' : '(搬檔失敗,先記原網址)');
      const el = document.getElementById('prStatus');
      if (el && el.textContent.includes('完成')) el.textContent += ' · 影片已存雲端';
    } else {
      console.warn('[影片存檔] ⚠️ 存檔失敗(不影響影片):', res && res.error);
    }
  } catch (e) {
    console.warn('[影片存檔] ⚠️ 存檔錯誤(不影響影片):', e.message);
  }
}

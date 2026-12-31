# TPZ 包 F 規格：經濟收緊＋起始身分包＋Present 查修（v0.1.11）

背景：三家 AI 試玩一致結論食物太寬鬆（單趟 +28~40 糧、Day4 糧 80+）。難度目標：Day 1 出門必須、第一趟失敗不會死、連續兩天搜刮不順開始餓。只做以下五項，不改其他結算邏輯。不要自己跑瀏覽器驗證，寫完回報。禁止讀圖片、禁止探索清單外檔案。

讀檔清單：js/02-data.js、js/03-state.js、js/04-engine.js、js/05-charcreate.js、js/06-expedition.js、js/08-enclave.js、js/00-version.js、js/12-save.js、index.html

## 1. 搜刮產量收緊（js/06-expedition.js allocateScavengeLoot + js/02-data.js RESOURCE_WEIGHTS）
- 新增常數 LOOT_ROUND_SCALE = 0.35（放 js/02-data.js RESOURCE_WEIGHTS 附近）；roundWeightCap = exp.maxCarry * coeff * LOOT_ROUND_SCALE。
- RESOURCE_WEIGHTS 改：food 0.5、water 0.8、meds 0.2、fuel 4、defense 2（其餘不變）。
- TAIPEI_LOCATIONS 每個 pool 的 food/water/meds 改為原值一半（無條件進位），fuel 不變。例：conv_store 80/60/6 → 40/30/3；market 150/40/5 → 75/20/3；hospital 60/80/120 → 30/40/60。其餘依此規則逐一改。

## 2. 起始資源身分包（js/02-data.js 新增 STARTING_KITS；js/05-charcreate.js startOutbreakPrologue 套用）
STARTING_KITS（food/water/meds/defense/fuel/gearPoints）：
- teenager: 3/3/0/0/0/2
- cop: 4/4/1/2/2/2
- gangbanger: 6/3/0/1/1/3
- doctor: 3/3/6/0/0/2
- mechanic: 4/3/0/1/2/6
- delivery: 6/5/0/0/3/2
套用規則（取代現行 choice.resources 直接賦值）：
- enclave.food/water/meds/defense/fuel/gearPoints 先全部設為該身分 kit 值（不再保留預設 fuel 3/gear 5）。
- 路線加成：choice.ally 存在（救援路線）→ food+1、water+1；choice.ally 不存在（資源路線）→ food+3、water+3、meds+1。
- 警察警車照舊加入，但刪除 `GameState.enclave.fuel += 2`（kit 已含）。
- choice.extraGear 若存在照舊加到 gearPoints。
- choice.resources 不再使用（資料可留，不刪）。

## 3. Present 解鎖門檻提高＋自動裝配（js/02-data.js PRESENT_CARDS、js/04-engine.js 解鎖檢查處）
門檻改（unlockDesc 文字同步改）：
- scout: totalExpeditions >= 5（solo 條件保留 >=1）
- archivist: totalExpeditions >= 6 || totalLootCollected >= 60
- follower: stayWorkCount >= 6
- cook: cookCount >= 4
- lookout: lookoutCount >= 4 || stealthSuccess >= 3
- guardian: pointCount >= 5 || rescuedCount >= 3
- 其餘不變。
自動裝配：解鎖新 Present 時，若該角色 presentId 為空，自動裝配並寫 addEnclaveLog「🌟 {name} 覺醒身分【{present.name}】並自動裝配（可在 Present 分頁更換）」。addEnclaveLog 可能未定義，用 typeof 檢查。

## 4. 屬性來源拆解顯示（js/08-enclave.js 名冊卡）
每位倖存者四屬性顯示改為「標籤 有效值（基礎X+裝備Y+身分Z）」，加成為 0 的項省略；全為 0 只顯示有效值。裝備加成：weapon fightBonus 只算 savagery、armor steelBonus 只算 steel（與 getEffectiveStat 一致）；身分加成取 PRESENT_CARDS statMod。不要改 getEffectiveStat 本身。

## 5. 版號 v0.1.11
- js/00-version.js、index.html 所有 ?v= 與版號顯示改 0.1.11。
- js/12-save.js TPZ_CHANGELOG 最前加 v0.1.11「經濟收緊與起始身分包」：搜刮產量與地點存量下修、食物飲水重量上修；起始資源改身分包＋路線加成；Present 解鎖門檻提高、覺醒自動裝配；屬性顯示來源拆解。

## 驗收（小妙執行，施工方不用跑）
- 語法檢查全 js；grep 無 confirm(。
- 無頭瀏覽器：開局警察 A 路線起始糧水=5/5；allocate 一輪產量量級檢查；Present 自動裝配；屬性拆解文字出現。

回報格式：改了哪些檔案/函式、五項完成狀態、未完成項，不貼程式碼。

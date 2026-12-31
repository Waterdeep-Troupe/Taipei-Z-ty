# TPZ 包 D 規格：打造與製造 tag（v0.1.9）

## 目標
散彈槍移出打造清單（改警局特色掉落，包 A 已有掉落表）；
打造品項綁製造 tag，缺能力顯示需要什麼、不消失。

## 讀檔清單（只讀這些，不要探索其他檔案，不要讀圖片）
js/02-data.js、js/08-enclave.js、js/00-version.js、index.html（只看版號處）、js/12-save.js（只看 changelog 處）

## 常數表（照表填）
製造 tag 定義 CRAFT_TAGS：
- gun_maintenance 槍械保養：擁有者 Past=警察，或 Population 職業含警察/軍人
- vehicle_mod 車輛改裝：Past=車行技師，或職業含技師/修車
- pharmacy 配藥：Past=急診醫師，或職業含醫師/藥師/護理
- carpentry 木工加固：Past=車行技師，或職業含水電/木工/技師
- sewing 縫紉護具：職業含母親/導師/裁縫，或 Past=青少年（母親在隊時視同擁有，簡化：隊伍中有任一成員職業含母親即擁有）

品項 tag 綁定（EQUIPMENT_CATALOG 每項加 craftTag 欄位，null=人人可做）：
- baton 警棍：null
- machete 開山刀：carpentry
- shotgun 散彈槍：移出打造（costGear 設 99 不可打造，僅掉落；比照 wooden_sword）
- leather 皮衣：sewing
- riot_vest 防刺背心：sewing
- moto_gear 機車防摔衣：sewing
- backpack 登山包：sewing
- flashlight 手電筒：null
- medkit 急救包：pharmacy
- wooden_sword / baseball_bat：維持不可打造

判斷函式 hasCraftTag(tag)：掃 GameState.survivors（存活成員）的 past 與職業欄位，
依上表關鍵字比對。職業欄位名稱以 02-data/03-state 實際欄位為準（你讀檔確認）。

## 顯示
打造清單每項：缺 tag 時按鈕禁用、灰字顯示「需要：槍械保養」這類 tag 名；
有 tag 或 null 照舊。散彈槍不出现在打造清單（costGear 99 品項一律不顯示，
確認木刀球棒目前也沒顯示，若有顯示一併修）。

## 禁止清單
- 不改搜刮、時間、地圖、衰減、夜耗
- 不讀圖片檔；不探索讀檔清單外檔案（職業欄位確認需要時可 grep 一次）
- 不自己跑瀏覽器驗證；語法檢查可跑
- 請求預算：目標 6 次、上限 12 次，超了停下來回報

## 版號
v0.1.8 → v0.1.9，更新內容條目：「打造綁製造能力，散彈槍改為警局掉落」

## 回報格式
改了哪些檔案/函式、常數是否照表、未完成項。不貼程式碼。

# TPZ 包 A 規格：地點與資源池（v0.1.6）

## 目標
地點改為四資源池制＋每日衰減＋特色掉落表。只做資料與狀態，不改搜刮結算（包 B）、不改時間與地圖（包 C）。

## 常數表（照表填，不許自估）
地點 13 個，欄位：id, name, type(scavenge/landmark), dist(m), danger, desc, rooms(3), canRelocate,
pool:{food,water,meds,fuel}, decayRate(每日衰減率), gearBias(gear產出傾向 low/mid/high), specialDrops:[{itemId,name,stock}]

| id | name | dist | danger | food | water | meds | fuel | decay | gearBias | canRelocate |
|---|---|---|---|---|---|---|---|---|---|---|
| conv_store | 巷口 24H 連鎖超商 | 1000 | 1 | 80 | 60 | 6 | 0 | 0.15 | low | false |
| pharmacy | 大安區連鎖藥局 | 1300 | 2 | 10 | 15 | 40 | 0 | 0.10 | low | false |
| hardware | 環河南路水電五金行 | 1400 | 2 | 0 | 5 | 2 | 10 | 0.05 | high | false |
| market | 東門傳統市場 | 1200 | 2 | 150 | 40 | 5 | 5 | 0.20 | low | false |
| night_market | 饒河街夜市 | 1800 | 2 | 100 | 50 | 3 | 15 | 0.20 | mid | false |
| school | 市立高中校園 | 1500 | 2 | 60 | 40 | 10 | 0 | 0.08 | mid | false |
| gas_station | 中油加油站 | 1600 | 3 | 15 | 20 | 2 | 80 | 0.12 | mid | false |
| temple | 龍山寺 | 1700 | 1 | 40 | 30 | 5 | 2 | 0.05 | low | false |
| department | 信義區百貨公司 | 2000 | 3 | 120 | 80 | 20 | 10 | 0.10 | mid | false |
| library | 市立圖書館總館 | 1400 | 1 | 5 | 10 | 2 | 0 | 0.03 | mid | false |
| metro | 捷運地下街機房 | 1700 | 3 | 80 | 60 | 15 | 20 | 0.08 | mid | true |
| police_station | 中正區警察分局 | 1900 | 3 | 20 | 30 | 15 | 10 | 0.05 | high | true |
| hospital | 市立聯合醫院大樓 | 2200 | 4 | 60 | 80 | 120 | 20 | 0.10 | mid | true |

特色掉落 specialDrops（stock 為可掉次數）：
- school: 木刀(wooden_sword)×1、球棒(baseball_bat)×1
- police_station: 防刺背心(riot_vest)×1、鎮暴散彈槍(shotgun)×1、警用伸縮甩棍(baton)×2
- pharmacy: 野戰急救包(medkit)×2
- hardware: 精鋼開山刀(machete)×1、戰術強光手電筒(flashlight)×1
- department: 大型登山背包(backpack)×2、厚重防咬皮衣(leather)×1
- hospital: 野戰急救包(medkit)×2
- night_market: 開山刀(machete)×1
- metro: 戰術強光手電筒(flashlight)×1
- 其餘地點空陣列

rooms 每地點 3 個台北味房間名（沿用既有 6 地點的，新地點自擬）。
landmark 地點保留既有 relocate 資料（新據點名稱等）。

## 狀態與邏輯
1. GameState 新增 locationPools：{ [locId]: {food,water,meds,fuel, drops:{itemId:stock}} }
   新遊戲初始化時由 TAIPEI_LOCATIONS 的 pool/specialDrops 深拷貝生成。
2. 每日衰減：夜間結算完成、進入新的一天時，對每個地點各資源池乘 (1-decayRate) 後向下取整。
   在 js/10-night.js 結算流程末尾呼叫 applyLocationDecay()，函式放 js/03-state.js 或 02-data.js 附近皆可。
3. 存檔相容：locationPools 進存檔（js/12-save.js 序列化為純 JSON 即可）；
   舊存檔沒有此欄位時，讀檔後以初始池補齊，不可報錯。
4. 計畫畫面（js/09-plan.js）地點列表每項加一行小字：剩餘比例
   （現池總量/初始總量 百分比）與主要資源提示。只加顯示，不改選擇邏輯。

## 禁止清單
- 不改搜刮結算、兌換率、負重、抽牌（包 B）
- 不改時間推進、地圖（包 C）
- 不改打造（包 D）
- 不改版號以外的既有數值平衡
- 不自己跑瀏覽器驗證，寫完回報即可；node --check 可跑

## 版號
v0.1.5 → v0.1.6（index.html 標題、js/00-version.js、script ?v= 參數、更新內容頁加條目：
「地點改為四資源池制：13 個地點、每日衰減、特色掉落表」）

## 驗收條件（小妙驗）
- 13 地點資料齊全、數字照表
- 新遊戲 locationPools 正確生成；夜間結算後池子衰減
- 舊存檔可讀、池子補齊
- 計畫畫面顯示剩餘比例
- 所有 js 語法檢查通過

## 回報格式
改了哪些檔案／函式、常數表是否照填、有無未完成項。不貼程式碼。

# TPZ v0.1.12 包G美術實裝規格（主畫面＋SE走路圖）

施工：OpenCode + gemini-3.5-flash-lite。請求預算目標 6、上限 12，超限停下回報。
不用自己跑驗證、不用開瀏覽器，寫完回報改了哪些檔案與函式。驗收由小妙做。

## 讀檔清單（只准讀這些，禁止探索 repo 其他檔案）
- index.html
- js/07-pixel.js
- js/00-version.js
- js/12-save.js（只看更新紀錄陣列格式）

## 素材（已放好，不要改）
- assets/title-bg.jpg（條通雨夜背景，左暗右亮）
- assets/chen-jianhong.webp（陳建宏立繪，透明底）
- assets/walk-chen-jianhong-se.png（1024x128，8 幀，每幀 128x128，腳底 y=114）
- assets/walk-chen-jiarong-se.png（同上，陳佳蓉）

## 任務一：主畫面（index.html）
新增全螢幕主畫面覆蓋層 #screenTitle，遊戲載入先顯示它，蓋住選角畫面：
- 背景 assets/title-bg.jpg 滿版 cover
- 立繪 assets/chen-jianhong.webp：高 = 畫面高 62%，腳底距畫面底 3%，左緣約畫面寬 57%（用 absolute 定位百分比）
- 標題左上：「台北屍起來」骨白（#ece5d3）粗明體大字（font-family serif 粗體即可），下方「TAIPEI Z'TY」暗紅（#8f1d1d）小字，letter-spacing 拉開
- 版號 v0.1.12 顯示在標題下方小字
- 「開始遊戲」按鈕（左側標題下方），點擊後隱藏主畫面、顯示原本選角畫面。不要改選角與存檔邏輯；有存檔橫幅照舊在選角畫面出現
- 窄螢幕（<640px）：立繪高改 48%、左緣 45%，標題字縮小，不得溢出
- 主畫面 z-index 高於 header

## 任務二：遠征走路圖（js/07-pixel.js drawPixelSquad）
- 預載兩張 strip 圖（new Image，src 用相對路徑 assets/...）
- 隊員姓名含「陳建宏」用宏哥 strip、含「陳佳蓉」用佳蓉 strip；其他隊員維持現有色塊畫法不動
- 幀：每 140ms 一幀，幀序 = Math.floor(performance.now()/140) % 8，隊員之間幀相位錯開 2 幀避免同步
- 繪製高度 56px（等比縮放，寬 56），腳底對齊 groundY（strip 腳底在幀內 y=114/128，繪製時往上補 (128-114)/128*56 ≈ 6px，讓腳踩在 groundY）
- 隊員間距：有 sprite 的隊員佔寬較大，間距改 34px（色塊隊員也照 34 排，避免重疊）
- 返程（exp.stage === 'inbound'）鏡像：ctx.save/scale(-1,1) 翻轉繪製
- imageSmoothingEnabled 維持 false（nearest-neighbor）
- 圖未載入完成時 fallback 色塊，不得報錯
- 手電筒光錐保留（尖兵是 sprite 時光錐起點改 sprite 前方）

## 任務三：版號
- js/00-version.js TPZ_VERSION 改 '0.1.12'
- index.html 兩處 v0.1.11 改 v0.1.12，script 的 ?v= 參數同步改 0.1.12
- js/12-save.js 更新紀錄陣列最前面加一筆 v0.1.12「主畫面與走路圖」：條通雨夜主畫面、陳建宏立繪、遠征人物 SE 走路動畫。舊版號條目不要改名

## 禁止清單
- 不改遊戲數值、經濟、存檔格式
- 不改選角、遠征邏輯（只改繪製）
- 不新增外部 CDN 或字型
- 不碰 assets/ 內檔案

# TPZ 拆檔規格 v1（小妙，2026-12-31）

## 目標
index.html 4,820 行單檔拆成多檔，之後每包施工只讀相關檔，agent 不再整檔吞上下文。
行為零改變：拆檔前後遊戲完全一致，任何數值／文字／邏輯改動都不在本包範圍。

## 現況結構（v0.1.1 實測）
- HTML 結構＋Tailwind CDN＋自訂 CSS：第 1–449 行
- 單一 <script>：第 450 行起，內分 10 個編號段落：
  1. 音效合成器（454）
  2. 核心規則資料庫（513）— 卡牌／身分／地點資料
  3. 全域狀態 GameState（964）
  4. 抽牌引擎（1059）— Survivor/Bite Deck、有效屬性、壓力、里程碑
  5. 角色創建與 Day-0（1319）
  6. 遠征引擎（1572）— 橫向卷軸邏輯、事件、Bite 處理、室內搜刮
  7. 像素繪製（2805）
  8. 據點經營三階段（3099）— 含裝備頁、Present 頁
  9. 作戰計畫視窗（3948）
  10. 夜間結算與 Fate（4100）— 至檔尾，含 DOMContentLoaded 初始化與 beforeunload

## 拆法（細拆，照原段落切，不重組邏輯）
```
index.html          HTML 結構＋CSS＋依序載入下列 script（一般 script，非 module）
js/00-version.js    TPZ_VERSION 常數
js/01-audio.js      段落 1
js/02-data.js       段落 2
js/03-state.js      段落 3
js/04-engine.js     段落 4
js/05-charcreate.js 段落 5
js/06-expedition.js 段落 6
js/07-pixel.js      段落 7
js/08-enclave.js    段落 8
js/09-plan.js       段落 9
js/10-night.js      段落 10（不含初始化）
js/11-init.js       DOMContentLoaded 初始化＋beforeunload
```
- 用一般 <script src> 依序載入、全域作用域不變（現有 inline onclick 與全域函式引用因此不需改）。
  不用 ES module：module 會改變作用域、inline onclick 全部要改，風險與工時都不划算；之後若要模組化另開一包。
- 切點只在段落邊界，不搬移函式、不改名、不改任何一行邏輯。
- 每個 js 檔開頭保留原段落標題註解。

## 禁止清單
- 不改任何數值、文字、函式內容、CSS、HTML 結構（除 script 載入標籤外）。
- 不順手修 bug、不重構、不改名。
- 不引入建置工具（webpack/vite 等），維持直接開檔可玩。

## 驗收條件
1. 逐檔行數加總與原 script 行數對得上（切點不漏行）。
2. node --check 或等效語法檢查每支 js 通過。
3. 瀏覽器實開：創角畫面正常、版號顯示 v0.1.2、開局進 Day-0、遠征可跑、夜間結算可達（小妙驗）。
4. git diff 顯示 index.html 只少了 script 內容、多出載入標籤；js 檔內容與原段落逐字一致（抽查比對）。

## 版號
本包完成為 v0.1.2（y 跳號；x 跳號只有卡妙能決定）。

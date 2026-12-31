# TPZ 包 E 規格：試玩回報修復（v0.1.10）

來源：方子平的 Muse 試玩 v0.1.9 回報（卡在原生 confirm、地圖估計低估、貪婪顯示、
出擊/留守衝突、咬傷抽牌紀錄不可稽核）。卡妙已裁定全部交小妙處理。
本包只修介面誠實度與卡關，不動任何平衡數字（經濟在包 F）。

## 讀檔清單（只讀這些，不要探索其他檔案，不要讀圖片）
js/04-engine.js、js/06-expedition.js、js/08-enclave.js、js/09-plan.js、
js/10-night.js（只看 showModal/closeModal/renderOutcomeOnlyModal）、
js/12-save.js（confirm 與 changelog 處）、js/00-version.js、index.html（只看版號處）

## 項目 1：原生 confirm 改頁面內彈窗
現況：全專案只有兩處 confirm()：
- js/08-enclave.js advanceDayPhase 結束時段確認
- js/12-save.js renderSaveBanner 刪除存檔確認
做法：
- 新增共用函式 showConfirmModal({ title, message, confirmLabel, cancelLabel, onConfirm })
  （放在 js/10-night.js，緊鄰 showModal/closeModal；用既有 showModal 渲染，
  兩個按鈕：取消=closeModal、確認=closeModal 後呼叫 onConfirm）
- advanceDayPhase：需要確認時改呼叫 showConfirmModal，onConfirm 內以
  advanceDayPhase({ ...options, skipConfirm: true }) 繼續；skipConfirm 路徑不變
- 刪除存檔：同理，onConfirm 內 deleteSave + renderSaveBanner
- 完成後全專案 grep 不得再有 confirm( / alert( / prompt(

## 項目 2：地圖/計畫時間估計誠實化
現況：estimateLocationExpeditionMinutes 只算往返＋1 輪搜刮，實測低估約 40-70 分。
做法（js/04-engine.js）：
- estimateLocationExpeditionMinutes 回傳改為
  { roundTrip, scavenge1, minTotal, typicalTotal, total }
  其中 minTotal = roundTrip + scavenge1（見好就收 1 輪的最低耗時）
  typicalTotal = roundTrip + scavenge1 * 3 + STREET_ENCOUNTER_MINUTES
  （約 3 輪搜刮＋1 場遭遇預留）
  total 維持 = minTotal（既有時間不足 gating 用最低耗時，不改變可選範圍）
- js/09-plan.js 地圖節點顯示改為：
  「約 {typicalTotal}（最低 {minTotal}）」格式用 formatMinutesText；
  若 typicalTotal > 剩餘分鐘但 minTotal <= 剩餘，文字改琥珀色並加「可能超時」
- js/09-plan.js 計畫畫面地點卡 estEl 與 summaryEl 同步：
  顯示「約 {typical}（往返 {roundTrip}＋搜刮約3輪 {scavenge1*3}＋遭遇預留 15；最低 {min}）」
  summaryEl 在 typical 超過剩餘時加警告句「以約 3 輪搜刮估計可能超過本時段，
  選『見好就收』可壓在最低耗時附近」，但不禁用出發按鈕（gating 仍用 minTotal）

## 項目 3：貪婪度顯示改公斤門檻
現況：選單寫「裝滿 65% 負重即撤退」，停止訊息寫「已達 65% 負重目標
（17.3/18.0 kg）」實際 96%，看不懂。
做法：
- js/09-plan.js refreshPlanTimeUI 內依目前小隊＋所選載具總負重
  （getSquadCarryKg(expSquad, curVeh)）動態更新 planGreed 三個 option 文字：
  smart：`按需拼命（搜到 ${(carry*0.65).toFixed(1)} kg 就撤退）`
  safe：`見好就收（只搜第一輪就撤退）`
  greedy：`亡命深搜（搜滿 ${carry.toFixed(1)} kg 或搬空才回頭）`
  初始 HTML option 文字也改成不帶百分比的版本（動態更新會覆寫）
- js/06-expedition.js smart 停止訊息改為：
  `✅ 已達撤退門檻 ${(exp.maxCarry*0.65).toFixed(1)} kg（目前 ${usedKg}/${exp.maxCarry} kg，
  本輪戰利品一次入帳所以會超過門檻），依「按需拼命」撤離！`
  （數字格式比照現有 toFixed(1)）

## 項目 4：出擊勾選與留守任務衝突提示
現況：js/08-enclave.js 留守清單依 phaseOutIds（本時段已出擊）排除，
但已勾選外勤、尚未出擊的人同時出現在留守清單，無任何提示。
做法（只改顯示，不改結算邏輯）：
- 留守清單中，若該成員在 GameState.selectedExpeditionIds 內：
  該列加琥珀色邊框，名字旁加標籤「已勾選出擊」
  列下方或名字後加小字：「若本時段實際出擊，此留守任務不結算；未出擊則照此結算」
  下拉選單維持可用（可預先設定）
- 留守區標題下加一行說明小字：
  「勾選外勤的成員若實際出擊，本時段不結算留守；只勾選未出發者照留守結算。」

## 項目 5：咬傷抽牌全記錄（可稽核）
現況：drawFromBiteDeck（js/04-engine.js）本身不寫紀錄；效果訊息只在
遠征紀錄（每趟清空），跨趟後牌庫 15→9 無法稽核。
做法：
- drawFromBiteDeck 每次抽牌後寫一筆持久紀錄到據點紀錄：
  `🦷 咬傷牌庫抽牌：【${card.label}】（剩餘 ${GameState.biteDeck.length}/15）`
  抽到 bite 時牌庫已重洗，訊息改為
  `🦷 咬傷牌庫抽牌：【${card.label}】（牌庫已重新洗牌，剩餘 15/15）`
- 用 addEnclaveLog（定義在 js/10-night.js，呼叫時已載入）；
  呼叫前以 typeof addEnclaveLog === 'function' 防護，避免載入順序問題
- 既有效果訊息（handleBiteCardEffect 等）全部保留不動，這筆是稽核行

## 禁止清單
- 不改任何平衡數字：搜刮產出、負重、夜耗、起始資源、衰減、危險機率一律不動
- 不改結算邏輯（留守結算、時間扣減、牌庫組成照舊）
- 不讀圖片檔；不探索讀檔清單外檔案
- 不自己跑瀏覽器驗證；語法檢查可跑（node --check）
- 請求預算：目標 8 次、上限 16 次，超了停下來回報

## 版號
v0.1.9 → v0.1.10：js/00-version.js、index.html 全部 ?v= 與版號顯示、
js/12-save.js changelog 新增條目：
標題「試玩回報修復」，items：
- 確認對話框改為頁面內彈窗（結束時段、刪除存檔）
- 地圖與計畫時間估計改為約估＋最低耗時，超時風險有提示
- 貪婪度改顯示公斤撤退門檻
- 出擊勾選與留守任務衝突狀態有標示
- 咬傷牌庫每次抽牌都寫入據點紀錄（剩餘張數可稽核）

## 回報格式
改了哪些檔案/函式、五項各自完成狀態、未完成項。不貼程式碼。

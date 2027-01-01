    // ============================================================================
    // 12. 存檔系統 (localStorage) 與更新內容視窗
    // ============================================================================
    const TPZ_SAVE_KEY = 'tpz-save-v1'; // 舊版單欄，遷移為自動欄
    const TPZ_SAVE_SLOTS = [
      { id: 'auto', label: '自動存檔', key: 'tpz-save-auto' },
      { id: 'slot1', label: '存檔欄 1', key: 'tpz-save-slot1' },
      { id: 'slot2', label: '存檔欄 2', key: 'tpz-save-slot2' },
      { id: 'slot3', label: '存檔欄 3', key: 'tpz-save-slot3' }
    ];
    function saveSlotKey(slotId) { const s = TPZ_SAVE_SLOTS.find(x => x.id === slotId); return s ? s.key : 'tpz-save-auto'; }

    function formatSaveTimestamp(isoStr) {
      try {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return '未知時間';
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      } catch (_) {
        return '未知時間';
      }
    }

    function safeStringifyState(obj) {
      // 僅追蹤當前祖先鏈以排除真正的循環引用，避免誤刪 Array.fill 產生的共用非循環物件（如 Bite Deck）。
      const ancestors = [];
      return JSON.stringify(obj, function (key, value) {
        if (typeof value === 'function') return undefined;
        if (value && typeof value === 'object') {
          while (ancestors.length > 0 && ancestors[ancestors.length - 1] !== this) {
            ancestors.pop();
          }
          if (ancestors.includes(value)) return undefined;
          ancestors.push(value);
        }
        return value;
      });
    }

    function buildSavePayload() {
      // 只保存可安全序列化的純資料；排除 expedition（不存半截遠征）與 modalLocked。
      // fateDeck / tonightFatePreview 內含 resolve 函式，改存卡片 id 並在讀檔時從 getFatePool() 還原。
      const fateDeckIds = Array.isArray(GameState.fateDeck)
        ? GameState.fateDeck.map(card => card && card.id).filter(Boolean)
        : [];
      const tonightFatePreviewId = GameState.tonightFatePreview && GameState.tonightFatePreview.id
        ? GameState.tonightFatePreview.id
        : null;

      // 據點優勢設施的 exhausted 狀態存在全域 ADVANTAGES_DB，一併記錄以便讀檔還原。
      const exhaustedAdvantages = typeof ADVANTAGES_DB === 'object' && ADVANTAGES_DB
        ? Object.keys(ADVANTAGES_DB).filter(id => ADVANTAGES_DB[id] && ADVANTAGES_DB[id].exhausted)
        : [];

      const nowIso = new Date().toISOString();
      return {
        version: typeof TPZ_VERSION !== 'undefined' ? TPZ_VERSION : '0.1.8',
        savedAt: nowIso,
        savedAtText: formatSaveTimestamp(nowIso),
        exhaustedAdvantages,
        state: {
          screen: 'enclave',
          selectedPastId: GameState.selectedPastId,
          stats: GameState.stats,
          biteDeck: Array.isArray(GameState.biteDeck) ? GameState.biteDeck.map(c => (c && typeof c === 'object' ? { ...c } : c)) : [],
          fateDeckIds,
          tonightFatePreviewId,
          day: GameState.day,
          phase: GameState.phase,
          phaseMinutesLeft: typeof GameState.phaseMinutesLeft === 'number' ? GameState.phaseMinutesLeft : PHASE_TOTAL_MINUTES,
          phaseOutIds: Array.isArray(GameState.phaseOutIds) ? [...GameState.phaseOutIds] : [],
          nightStep: GameState.nightStep,
          enclaveTab: GameState.enclaveTab,
          selectedPresentPcId: GameState.selectedPresentPcId,
          enclave: GameState.enclave,
          inventoryGear: Array.isArray(GameState.inventoryGear) ? GameState.inventoryGear : [],
          vehicles: Array.isArray(GameState.vehicles) ? GameState.vehicles : [],
          wreckedVehicles: Array.isArray(GameState.wreckedVehicles) ? GameState.wreckedVehicles : [],
          traumaTutorialShown: Boolean(GameState.traumaTutorialShown),
          stayAssignments: GameState.stayAssignments || {},
          nightAssignments: GameState.nightAssignments || {},
          selectedExpeditionIds: Array.isArray(GameState.selectedExpeditionIds) ? GameState.selectedExpeditionIds : [],
          selectedVehicleId: GameState.selectedVehicleId || '',
          survivors: Array.isArray(GameState.survivors) ? GameState.survivors : [],
          dynamicLocations: Array.isArray(GameState.dynamicLocations) ? GameState.dynamicLocations : [],
          locationPools: typeof cloneLocationPools === 'function' ? cloneLocationPools(GameState.locationPools) : {},
          enclaveLogs: Array.isArray(GameState.enclaveLogs) ? GameState.enclaveLogs : [],
          statsSummary: GameState.statsSummary || { rescued: 0, expeditions: 0 },
          speedMultiplier: GameState.speedMultiplier || 1
        }
      };
    }

    function saveGame(reason = 'auto', slotId = 'auto', saveName = '') {
      try {
        if (!GameState || GameState.screen !== 'enclave') return false;
        if (!Array.isArray(GameState.survivors) || GameState.survivors.length === 0) return false;
        const payload = buildSavePayload();
        payload.reason = reason;
        payload.slotId = slotId;
        payload.saveName = saveName || '';
        const json = safeStringifyState(payload);
        if (!json) {
          console.warn('[TPZ Save] 序列化結果為空，已略過存檔。');
          return false;
        }
        localStorage.setItem(saveSlotKey(slotId), json);
        return true;
      } catch (err) {
        console.warn('[TPZ Save] 存檔失敗（不影響遊戲進行）：', err);
        return false;
      }
    }

    function readSaveData(slotId = 'auto') {
      try {
        let raw = localStorage.getItem(saveSlotKey(slotId));
        if (!raw && slotId === 'auto') raw = localStorage.getItem(TPZ_SAVE_KEY);
        if (!raw) return null;
        const payload = JSON.parse(raw);
        if (!payload || typeof payload !== 'object' || !payload.state) return null;
        if (!Array.isArray(payload.state.survivors) || payload.state.survivors.length === 0) return null;
        return payload;
      } catch (err) {
        console.warn('[TPZ Save] 讀取存檔失敗：', err);
        return null;
      }
    }

    function deleteSave(slotId = 'auto') {
      try {
        localStorage.removeItem(saveSlotKey(slotId));
        if (slotId === 'auto') localStorage.removeItem(TPZ_SAVE_KEY);
        return true;
      } catch (err) {
        console.warn('[TPZ Save] 刪除存檔失敗：', err);
        return false;
      }
    }

    function renderEnclaveLogBox() {
      const box = document.getElementById('enclaveLogBox');
      if (!box) return;
      box.innerHTML = (GameState.enclaveLogs || []).map(item => `
        <div class="${item.colorClass || 'text-gray-300'} border-b border-gray-800/60 pb-1">
          <span class="font-mono-tech text-[10px] text-gray-500 mr-1">[D${item.day}]</span>${item.text}
        </div>
      `).join('');
    }

    function syncEnclaveTabButtons() {
      document.querySelectorAll('.enc-tab-btn').forEach(b => {
        const active = b.dataset.encTab === GameState.enclaveTab;
        b.className = active
          ? 'enc-tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold bg-red-800 text-white border border-red-500 transition'
          : 'enc-tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#161b22] text-gray-300 hover:bg-[#1f2630] border border-[#2e3744] transition';
      });
    }

    function applySaveData(payload) {
      const s = payload.state;
      const defaultEnclave = {
        name: '西門町頂樓加蓋安全屋',
        desc: '鐵門反鎖的頂樓鐵皮加蓋，視野良好但空間與物資有限。',
        food: 6,
        water: 6,
        meds: 2,
        defense: 2,
        fuel: 3,
        gearPoints: 5,
        threatLevel: 1,
        advantages: ['fences']
      };

      GameState.selectedPastId = s.selectedPastId || 'cop';
      GameState.stats = s.stats && typeof s.stats === 'object'
        ? { ...s.stats }
        : { savagery: 3, steel: 2, survival: 2, soul: 1 };
      GameState.swapSelectedStat = null;
      GameState.currentOutbreak = null;

      GameState.day = typeof s.day === 'number' && s.day >= 1 ? s.day : 1;
      GameState.phase = ['morning', 'afternoon', 'night'].includes(s.phase) ? s.phase : 'morning';
      const defaultPhaseMins = GameState.phase === 'night' ? 0 : (typeof PHASE_TOTAL_MINUTES === 'number' ? PHASE_TOTAL_MINUTES : 240);
      GameState.phaseMinutesLeft = (typeof s.phaseMinutesLeft === 'number' && Number.isFinite(s.phaseMinutesLeft))
        ? Math.max(0, Math.min(typeof PHASE_TOTAL_MINUTES === 'number' ? PHASE_TOTAL_MINUTES : 240, Math.round(s.phaseMinutesLeft)))
        : defaultPhaseMins;
      GameState.phaseOutIds = Array.isArray(s.phaseOutIds) ? [...s.phaseOutIds] : [];
      GameState.nightStep = s.nightStep === 'fate' ? 'fate' : 'rest';
      GameState.enclaveTab = ['ops', 'equip', 'present'].includes(s.enclaveTab) ? s.enclaveTab : 'ops';
      GameState.selectedPresentPcId = s.selectedPresentPcId || 'hero';

      GameState.enclave = {
        ...defaultEnclave,
        ...(s.enclave && typeof s.enclave === 'object' ? s.enclave : {}),
        advantages: s.enclave && Array.isArray(s.enclave.advantages) ? [...s.enclave.advantages] : [...defaultEnclave.advantages]
      };

      GameState.inventoryGear = Array.isArray(s.inventoryGear) ? [...s.inventoryGear] : [];
      GameState.vehicles = Array.isArray(s.vehicles) ? s.vehicles.map(v => {
        const spec = v && v.type && typeof VEHICLE_SPECS === 'object' && VEHICLE_SPECS[v.type] ? VEHICLE_SPECS[v.type] : null;
        return spec ? { ...v, carry: spec.carry, desc: spec.desc } : { ...v };
      }) : [];
      GameState.wreckedVehicles = Array.isArray(s.wreckedVehicles) ? s.wreckedVehicles.map(v => {
        const spec = v && v.type && typeof VEHICLE_SPECS === 'object' && VEHICLE_SPECS[v.type] ? VEHICLE_SPECS[v.type] : null;
        return spec ? { ...v, carry: spec.carry, desc: spec.desc } : { ...v };
      }) : [];
      GameState.traumaTutorialShown = Boolean(s.traumaTutorialShown);
      GameState.stayAssignments = s.stayAssignments && typeof s.stayAssignments === 'object' ? { ...s.stayAssignments } : {};
      GameState.nightAssignments = s.nightAssignments && typeof s.nightAssignments === 'object' ? { ...s.nightAssignments } : {};
      GameState.selectedExpeditionIds = Array.isArray(s.selectedExpeditionIds) ? [...s.selectedExpeditionIds] : [];
      GameState.selectedVehicleId = s.selectedVehicleId || '';
      GameState.dynamicLocations = Array.isArray(s.dynamicLocations) ? s.dynamicLocations : [];
      if (typeof ensureLocationPools === 'function') {
        ensureLocationPools(s.locationPools);
      }
      GameState.enclaveLogs = Array.isArray(s.enclaveLogs) ? s.enclaveLogs : [];
      GameState.statsSummary = { rescued: 0, expeditions: 0, ...(s.statsSummary && typeof s.statsSummary === 'object' ? s.statsSummary : {}) };
      GameState.speedMultiplier = typeof s.speedMultiplier === 'number' ? s.speedMultiplier : 1;

      // 還原倖存者並補齊可能缺失的新舊欄位，同時重新連結 pastInfo
      GameState.survivors = s.survivors.map(pc => {
        const restored = ensureSurvivorFields({ ...pc });
        if (restored.pastId && typeof PAST_CARDS === 'object' && PAST_CARDS[restored.pastId]) {
          restored.pastInfo = PAST_CARDS[restored.pastId];
        }
        return restored;
      });

      // 還原 Bite Deck（保留剩餘牌數與 exact 牌序）
      if (Array.isArray(s.biteDeck) && s.biteDeck.length > 0 && s.biteDeck.every(c => c && typeof c === 'object' && c.type)) {
        GameState.biteDeck = s.biteDeck.map(c => ({ ...c }));
      } else {
        console.warn('[TPZ Save] 存檔中的 Bite Deck 缺漏或格式異常，改為重新初始化。');
        initBiteDeck();
      }

      // 還原 Fate Deck 與今晚預覽卡（從 getFatePool() 找回含 resolve 函式的完整卡片）
      const fatePoolById = {};
      if (typeof getFatePool === 'function') {
        getFatePool().forEach(card => { fatePoolById[card.id] = card; });
      }
      if (Array.isArray(s.fateDeckIds) && s.fateDeckIds.length > 0) {
        GameState.fateDeck = s.fateDeckIds.map(id => fatePoolById[id]).filter(Boolean);
      } else {
        GameState.fateDeck = [];
      }
      GameState.tonightFatePreview = s.tonightFatePreviewId && fatePoolById[s.tonightFatePreviewId]
        ? fatePoolById[s.tonightFatePreviewId]
        : null;

      // 還原據點設施 exhausted 狀態
      if (typeof ADVANTAGES_DB === 'object' && ADVANTAGES_DB) {
        const exhaustedSet = new Set(Array.isArray(payload.exhaustedAdvantages) ? payload.exhaustedAdvantages : []);
        Object.keys(ADVANTAGES_DB).forEach(id => {
          if (ADVANTAGES_DB[id] && Object.prototype.hasOwnProperty.call(ADVANTAGES_DB[id], 'exhausted')) {
            ADVANTAGES_DB[id].exhausted = exhaustedSet.has(id);
          } else if (exhaustedSet.has(id) && ADVANTAGES_DB[id]) {
            ADVANTAGES_DB[id].exhausted = true;
          }
        });
      }

      // 清除執行期狀態，強制回到據點畫面
      GameState.expedition = null;
      GameState.modalLocked = false;
      closeModal();

      syncEnclaveTabButtons();
      renderEnclaveLogBox();
      renderEnclaveScreen();
      switchScreen('enclave');
    }

    function loadGame(slotId = 'auto') {
      const payload = readSaveData(slotId);
      if (!payload) {
        console.warn('[TPZ Save] 找不到有效存檔。');
        renderSaveBanner();
        return false;
      }
      try {
        applySaveData(payload);
        return true;
      } catch (err) {
        console.warn('[TPZ Save] 還原存檔失敗：', err);
        return false;
      }
    }

    function renderSaveBanner() {
      const container = document.getElementById('saveSlotBanner');
      if (!container) return;
      const rows = TPZ_SAVE_SLOTS.map(slot => ({ slot, payload: readSaveData(slot.id) })).filter(r => r.payload);
      if (!rows.length) { container.classList.add('hidden'); container.innerHTML = ''; return; }
      container.classList.remove('hidden');
      container.innerHTML = `
        <div class="dark-panel rounded-xl p-4 sm:p-5 border-l-4 border-l-emerald-600 space-y-3">
          <span class="text-xs font-mono-tech px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-700/70 text-emerald-300 font-bold">SAVED GAME // 偵測到存檔</span>
          ${rows.map(({ slot, payload }) => `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800/60 pb-2">
            <div>
              <p class="text-sm font-bold text-white">${slot.label}${payload.saveName ? '：' + payload.saveName : ''} <span class="text-[10px] font-mono-tech text-gray-400">v${payload.version || ''}</span></p>
              <p class="text-xs text-gray-300">第${payload.state.day || 1}天・${payload.savedAtText || formatSaveTimestamp(payload.savedAt)}｜據點：${(payload.state.enclave && payload.state.enclave.name) || '未知'}｜成員 ${payload.state.survivors.filter(x => !x.broken).length} 人｜咬傷牌庫 ${Array.isArray(payload.state.biteDeck) ? payload.state.biteDeck.length : '?'}/15</p>
            </div>
            <div class="flex gap-2 shrink-0">
              <button data-load-slot="${slot.id}" class="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm transition">▶ 繼續遊戲</button>
              <button data-delete-slot="${slot.id}" class="px-3 py-2 rounded-lg bg-[#1c232d] hover:bg-red-950 border border-[#3a4556] text-gray-300 font-bold text-xs transition">🗑 刪除</button>
            </div>
          </div>`).join('')}
          <p class="text-[11px] text-gray-500">開始新遊戲並進入據點後，將覆寫自動存檔欄，手動欄不受影響。</p>
        </div>`;
      container.querySelectorAll('[data-load-slot]').forEach(b => b.onclick = () => { if (typeof SoundFX !== 'undefined') SoundFX.click(); loadGame(b.dataset.loadSlot); });
      container.querySelectorAll('[data-delete-slot]').forEach(b => b.onclick = () => {
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        showConfirmModal({
          title: '刪除存檔確認',
          message: '確定要刪除這筆存檔嗎？刪除後將無法復原。',
          confirmLabel: '確認刪除',
          onConfirm: () => {
            deleteSave(b.dataset.deleteSlot);
            renderSaveBanner();
          }
        });
      });
    }

    function openManualSaveModal() {
      if (!GameState || GameState.screen !== 'enclave') {
        showModal(`<div class="space-y-3"><h3 class="text-lg font-black text-white">💾 存檔</h3><p class="text-sm text-gray-300">據點階段才能存檔（遠征進行中不存）。</p><div class="flex justify-end"><button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-red-700 text-white font-bold text-xs">關閉</button></div></div>`);
        return;
      }
      const manual = TPZ_SAVE_SLOTS.filter(s => s.id !== 'auto');
      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-gray-700 pb-2">
            <h3 class="text-lg font-black text-white">💾 手動存檔</h3>
            <button onclick="closeModal()" class="text-gray-400 hover:text-white px-2">✕</button>
          </div>
          <input id="manualSaveName" type="text" maxlength="24" placeholder="存檔命名（可留空）" class="w-full bg-[#0e131a] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100">
          <div class="space-y-2">
            ${manual.map(slot => { const p = readSaveData(slot.id); return `
            <button data-save-slot="${slot.id}" class="w-full text-left px-4 py-3 rounded-lg bg-[#161b22] hover:bg-[#1f2630] border border-[#2e3744] transition">
              <span class="font-bold text-white text-sm">${slot.label}</span>
              <span class="block text-xs text-gray-400">${p ? `第${p.state.day || 1}天・${p.savedAtText || ''}${p.saveName ? '・' + p.saveName : ''}（將覆寫）` : '空欄'}</span>
            </button>`; }).join('')}
          </div>
        </div>`);
      document.querySelectorAll('[data-save-slot]').forEach(b => b.onclick = () => {
        const name = (document.getElementById('manualSaveName') || {}).value || '';
        if (saveGame('manual', b.dataset.saveSlot, name.trim())) { closeModal(); }
      });
    }

    // 更新內容視窗（與存檔系統同置於 js/12-save.js）
    const TPZ_CHANGELOG = [
      {
        version: 'v0.1.16', title: '遠征畫面放大', items: ['遠征畫布高度 330→460px（手機 260→340），人物圖 76→104px','無圖 NPC 改簡單色塊小人，與人物圖同高級距','修正畫布內部解析度下限造成的人物壓縮拉伸'] }, { version: 'v0.1.15', title: '主畫面人物定位', items: ['主畫面陳建宏改靠右定位，縮小視窗時不再被推出畫面'] }, { version: 'v0.1.14', title: '室內搜刮人物圖', items: ['室內搜刮畫面陳建宏/陳佳蓉改用 SE 走路圖，不再是小方塊'] }, { version: 'v0.1.13',
        title: '躺平結構修復與美術修正',
        items: [
          '連刷同地點產量吃枯竭係數，刷超商不再是最優解',
          'Present 同張全隊只發一次、每人一次最多覺醒一張',
          '壓力每日回復上限 2，不再每天清零',
          '選警察自動帶名陳建宏、走路圖放大、返程畫面往左捲、主畫面放大與更新說明按鈕'
        ]
      },
      {
        version: 'v0.1.12',
        title: '主畫面與 SE 走路動畫',
        items: [
          '新增全螢幕主畫面覆蓋層（條通雨夜背景、陳建宏立繪、台北屍起來主標題與開始遊戲按鈕）',
          '遠征小隊支援陳建宏與陳佳蓉的 8 幀 SE 走路動畫貼圖（等比縮放、相位錯開、返程鏡像翻轉）',
          '版號全面升級至 v0.1.12'
        ]
      },
      {
        version: 'v0.1.11',
        title: '經濟收緊與起始身分包',
        items: [
          '搜刮產量與地點存量下修、食物飲水重量上修',
          '起始資源改身分包＋路線加成',
          'Present 解鎖門檻提高、覺醒自動裝配',
          '屬性顯示來源拆解'
        ]
      },
      {
        version: 'v0.1.10',
        title: '試玩回報修復',
        items: [
          '確認對話框改為頁面內彈窗（結束時段、刪除存檔）',
          '地圖與計畫時間估計改為約估＋最低耗時，超時風險有提示',
          '貪婪度改顯示公斤撤退門檻',
          '出擊勾選與留守任務衝突狀態有標示',
          '咬傷牌庫每次抽牌都寫入據點紀錄（剩餘張數可稽核）'
        ]
      },
      {
        version: 'v0.1.9',
        title: '打造綁製造能力與散彈槍調整',
        items: ['打造綁製造能力，散彈槍改為警局掉落']
      },
      {
        version: 'v0.1.8',
        title: '時間時段與地圖',
        items: ['白天拆上午/下午時段、遠征耗時、地圖出擊畫面']
      },
      {
        version: 'v0.1.7',
        title: '搜刮新制',
        items: ['搜刮新制：抽牌綁求生、策略配比、公斤負重、特色掉落、深搜翻咬傷牌']
      },
      {
        version: 'v0.1.6',
        title: '地點與資源池',
        items: ['地點改為四資源池制：13 個地點、每日衰減、特色掉落表']
      },
      {
        version: 'v0.1.5',
        title: '多存檔欄',
        items: ['存檔改為 1 自動欄＋3 手動欄，手動存檔可命名（可留空）；自動存檔只覆寫自動欄。']
      },
      {
        version: 'v0.1.4',
        title: '手動存檔按鈕',
        items: [
          '標題列新增「💾 存檔」按鈕，據點階段可隨時手動存檔（遠征中不存，與自動存檔同規則）。'
        ]
      },
      {
        version: 'v0.1.3',
        title: '存檔系統與更新內容頁',
        items: [
          '新增 localStorage 自動存檔（key: tpz-save-v1），涵蓋進入據點、遠征／遷徙返回據點、留守推進夜間、夜間結算完成等節點（遠征進行中不存）。',
          '創角畫面偵測到存檔時顯示「繼續遊戲（第X天・存檔時間）」與「刪除存檔」（含確認）。',
          '完整保存並還原 Bite Deck 剩餘牌序與 Fate Deck 抽牌順序（不含函式的安全序列化與反序列化）。',
          '標題列新增「更新內容」按鈕與版本歷程視窗。'
        ]
      },
      {
        version: 'v0.1.2',
        title: '程式碼拆檔',
        items: [
          '將單檔原型拆分為 index.html 與 js/00–11，維持傳統 script 全域作用域，支援直接以 file:// 開啟。'
        ]
      },
      {
        version: 'v0.1.1',
        title: '版號與離開警告',
        items: [
          '加入 TPZ_VERSION 版號顯示與進行中離開／重新整理頁面的 beforeunload 警告。'
        ]
      },
      {
        version: 'v0.1.0',
        title: '初始版',
        items: [
          'Taipei Z\'ty｜台北屍起來 核心原型：角色創建、Day-0 爆發抉擇、像素橫向遠征卷軸、據點經營三階段與夜間 Fate 結算。'
        ]
      }
    ];

    const btnManualSave = document.getElementById('btnManualSave');
    if (btnManualSave) {
      btnManualSave.onclick = () => { if (typeof SoundFX !== 'undefined') SoundFX.click(); openManualSaveModal(); };
    }

    const btnChangelog = document.getElementById('btnShowChangelog');
    window.showChangelogModal = () => {
        if (typeof SoundFX !== 'undefined') SoundFX.click();
        showModal(`
          <div class="space-y-4">
            <div class="flex items-center justify-between border-b border-gray-700 pb-2">
              <h3 class="text-lg font-black text-white">📝 更新內容（目前版本 v${TPZ_VERSION}）</h3>
              <button onclick="closeModal()" class="text-gray-400 hover:text-white px-2">✕</button>
            </div>
            <div class="space-y-3 text-xs sm:text-sm text-gray-300 leading-relaxed">
              ${TPZ_CHANGELOG.map(entry => `
                <div class="bg-[#0e131a] border border-gray-800 rounded-lg p-3">
                  <div class="flex items-center gap-2 mb-1.5">
                    <span class="font-mono-tech font-bold px-1.5 py-0.5 rounded ${entry.version === 'v' + TPZ_VERSION ? 'bg-red-950 border border-red-700 text-red-300' : 'bg-gray-900 border border-gray-700 text-gray-400'}">${entry.version}</span>
                    <span class="font-bold text-white">${entry.title}</span>
                  </div>
                  <ul class="list-disc list-inside space-y-1 text-gray-300">
                    ${entry.items.map(i => `<li>${i}</li>`).join('')}
                  </ul>
                </div>
              `).join('')}
            </div>
            <div class="flex justify-end">
              <button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-red-700 text-white font-bold text-xs">關閉</button>
            </div>
          </div>
        `);
      };
    if (btnChangelog) btnChangelog.onclick = () => window.showChangelogModal();

    // ============================================================================
    // 9. 地圖出擊畫面與出發前作戰計畫視窗 (Map Modal & Make a Plan Modal)
    // ============================================================================
    function getPoolStatusLabel(pct) {
      if (pct >= 90) return { text: '物資充沛', cls: 'text-emerald-300/90' };
      if (pct >= 60) return { text: '尚有不少', cls: 'text-sky-300/90' };
      if (pct >= 35) return { text: '已被搜刮過', cls: 'text-amber-300/90' };
      if (pct >= 15) return { text: '所剩不多', cls: 'text-orange-400/90' };
      return { text: '幾乎搬空', cls: 'text-red-400/90' };
    }

    function getDangerLabel(danger) {
      const map = { 1: '低', 2: '中', 3: '高', 4: '極高' };
      return map[danger] || String(danger);
    }

    function getLocationDisplayMeta(loc) {
      const curPool = (GameState.locationPools && GameState.locationPools[loc.id]) ? GameState.locationPools[loc.id] : loc.pool;
      let status = { text: loc.type === 'rescue' ? '救援目標' : '未知', cls: 'text-sky-300/90' };
      let mainRes = '';
      let gearHint = '';
      if (loc.pool) {
        const initTotal = (loc.pool.food || 0) + (loc.pool.water || 0) + (loc.pool.meds || 0) + (loc.pool.fuel || 0);
        const curTotal = (curPool.food || 0) + (curPool.water || 0) + (curPool.meds || 0) + (curPool.fuel || 0);
        const pct = initTotal > 0 ? (curTotal / initTotal) * 100 : 0;
        status = getPoolStatusLabel(pct);
        const resRank = [
          { label: '食物', val: curTotal > 0 ? (curPool.food || 0) : (loc.pool.food || 0) },
          { label: '飲水', val: curTotal > 0 ? (curPool.water || 0) : (loc.pool.water || 0) },
          { label: '藥品', val: curTotal > 0 ? (curPool.meds || 0) : (loc.pool.meds || 0) },
          { label: '汽油', val: curTotal > 0 ? (curPool.fuel || 0) : (loc.pool.fuel || 0) }
        ].filter(r => r.val > 0).sort((a, b) => b.val - a.val);
        mainRes = resRank.length > 0 ? resRank.slice(0, 2).map(r => r.label).join('・') : '無資源';
        gearHint = loc.gearBias === 'high' ? '・零件高產' : '';
      }
      let specialDropNames = [];
      if (Array.isArray(loc.specialDrops) && loc.specialDrops.length > 0) {
        const dropsMap = (curPool && curPool.drops) ? curPool.drops : {};
        specialDropNames = loc.specialDrops
          .filter(d => {
            const stock = dropsMap[d.itemId] !== undefined ? dropsMap[d.itemId] : d.stock;
            return stock > 0;
          })
          .map(d => (EQUIPMENT_CATALOG[d.itemId] && EQUIPMENT_CATALOG[d.itemId].name) || d.name);
      }
      return { status, mainRes, gearHint, specialDropNames };
    }

    function getMapVehiclePreviewList() {
      return GameState.vehicles.filter(v => !v.broken);
    }

    function getValidVehicleForId(vehicleId) {
      if (!vehicleId) return null;
      const v = GameState.vehicles.find(x => x.id === vehicleId && !x.broken);
      if (!v) return null;
      if (GameState.enclave.fuel < v.fuelCost) return null;
      return v;
    }

    function getMapNodePosition(loc, idx) {
      const dist = Math.max(800, Math.min(2400, Number(loc.dist) || 1200));
      const rNorm = Math.max(0, Math.min(1, (dist - 1000) / 1200));
      const rx = 22 + rNorm * 20;
      const ry = 20 + rNorm * 20;
      const angleDeg = (typeof loc.mapAngle === 'number') ? loc.mapAngle : ((idx * 73 + 15) % 360);
      const rad = ((angleDeg - 90) * Math.PI) / 180;
      const x = 50 + Math.cos(rad) * rx;
      const y = 50 + Math.sin(rad) * ry;
      return { x: x.toFixed(2), y: y.toFixed(2) };
    }

    function openExpeditionMapModal(previewVehicleId = null) {
      SoundFX.click();
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const expSquad = activeSurvivors.filter(s => GameState.selectedExpeditionIds.includes(s.id));
      if (expSquad.length === 0) return;

      const allLocations = [...GameState.dynamicLocations, ...TAIPEI_LOCATIONS];
      const readyVehicles = getMapVehiclePreviewList();
      const selectedVehId = previewVehicleId !== null ? previewVehicleId : (GameState.selectedVehicleId || '');
      const activeVehicle = getValidVehicleForId(selectedVehId);
      const minsLeft = typeof GameState.phaseMinutesLeft === 'number' ? GameState.phaseMinutesLeft : PHASE_TOTAL_MINUTES;
      const phaseLabel = getPhaseLabel(GameState.phase);
      const timeCls = minsLeft <= 60
        ? 'bg-red-950/90 border-red-500 text-red-200'
        : 'bg-emerald-950/80 border-emerald-500/80 text-emerald-200';

      const nodesHtml = allLocations.map((loc, idx) => {
        const pos = getMapNodePosition(loc, idx);
        const meta = getLocationDisplayMeta(loc);
        const est = estimateLocationExpeditionMinutes(loc, activeVehicle);
        const insufficient = est.minTotal > minsLeft;
        const overTypical = est.typicalTotal > minsLeft;
        const typeTag = loc.type === 'rescue'
          ? '<span class="text-[9px] px-1 rounded bg-rose-900/90 text-rose-200 border border-rose-600/80 shrink-0">救援</span>'
          : (loc.canRelocate
            ? '<span class="text-[9px] px-1 rounded bg-amber-900/90 text-amber-200 border border-amber-600/80 shrink-0">據點</span>'
            : '');
        const dropHtml = meta.specialDropNames.length > 0
          ? `<div class="text-[9px] text-amber-300/95 leading-tight truncate" title="可能找到：${meta.specialDropNames.join('、')}">可能找到：${meta.specialDropNames.join('、')}</div>`
          : '';
        const borderCls = insufficient
          ? 'bg-[#101318]/90 border-zinc-700/80 opacity-60 cursor-not-allowed'
          : (loc.type === 'rescue'
            ? 'bg-[#1b1216]/95 border-rose-500/80 hover:border-rose-300 hover:bg-[#26181f] cursor-pointer shadow-lg'
            : (loc.canRelocate
              ? 'bg-[#1a1812]/95 border-amber-600/80 hover:border-amber-300 hover:bg-[#242016] cursor-pointer shadow-lg'
              : 'bg-[#141a23]/95 border-sky-700/70 hover:border-red-400 hover:bg-[#1e2633] cursor-pointer shadow-lg'));

        return `
          <button type="button"
            data-map-loc-id="${loc.id}"
            ${insufficient ? 'disabled' : ''}
            style="left: ${pos.x}%; top: ${pos.y}%; transform: translate(-50%, -50%);"
            class="map-node-btn absolute w-[156px] text-left rounded-lg border p-2 transition ${borderCls}">
            <div class="flex items-start justify-between gap-1">
              <div class="font-bold text-[11px] text-white leading-tight truncate" title="${loc.name}">${loc.name}</div>
              ${typeTag}
            </div>
            <div class="flex items-center justify-between text-[10px] font-mono-tech mt-1">
              <span class="text-sky-300">${loc.dist}m</span>
              <span class="text-amber-400">危險：${getDangerLabel(loc.danger)}</span>
            </div>
            <div class="text-[10px] font-mono-tech ${meta.status.cls} mt-0.5 truncate">${meta.status.text}</div>
            <div class="text-[9px] font-mono-tech mt-0.5 ${insufficient ? 'text-red-400 font-bold' : (overTypical ? 'text-amber-300 font-bold' : 'text-emerald-300')}">
              約 ${formatMinutesText(est.typicalTotal)}（最低 ${formatMinutesText(est.minTotal)}）${overTypical && !insufficient ? '・可能超時' : ''}
            </div>
            ${dropHtml}
            ${insufficient ? '<div class="mt-1 inline-block text-[9px] font-black px-1.5 py-0.5 rounded bg-red-900/90 border border-red-500 text-red-100">時間不足</div>' : ''}
          </button>
        `;
      }).join('');

      showModal(`
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-700 pb-3">
            <div>
              <span class="text-xs font-mono-tech text-red-400">TAIPEI MAP // 出擊地點選擇（${expSquad.length} 人出征）</span>
              <h3 class="text-lg sm:text-xl font-black text-white mt-0.5">台北探索地圖</h3>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-3 py-1.5 rounded-lg border text-xs font-mono-tech font-black ${timeCls}">
                ${phaseLabel} 剩餘 ${formatMinutesText(minsLeft)}
              </span>
              <select id="mapVehiclePreview" class="p-1.5 rounded-lg bg-[#11161e] border border-gray-600 text-xs text-white">
                <option value="" ${!activeVehicle ? 'selected' : ''}>徒步預估（x1.0）</option>
                ${readyVehicles.map(v => {
                  const hasFuel = GameState.enclave.fuel >= v.fuelCost;
                  const mult = getVehicleTimeMultiplier(v);
                  return `<option value="${v.id}" ${activeVehicle && activeVehicle.id === v.id ? 'selected' : ''} ${hasFuel ? '' : 'disabled'}>${v.name}（往返 x${mult}｜耗油${v.fuelCost}）${hasFuel ? '' : '[缺油]'}</option>`;
                }).join('')}
              </select>
              <button onclick="closeModal()" class="text-gray-400 hover:text-white text-sm px-2 py-1">✕</button>
            </div>
          </div>

          <div class="w-full overflow-auto rounded-xl border border-[#2b3442] bg-[#090d12]">
            <div class="relative min-w-[1040px] h-[720px] mx-auto"
              style="background-image: radial-gradient(circle at 50% 50%, rgba(185,28,28,0.08) 0%, rgba(15,23,42,0.2) 55%, rgba(9,13,18,0.95) 100%);">
              <!-- 同心圓距離參考線與十字軸 -->
              <div class="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[44%] h-[40%] rounded-full border border-dashed border-gray-700/60"></div>
              <div class="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[64%] h-[60%] rounded-full border border-dashed border-gray-700/50"></div>
              <div class="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[84%] h-[80%] rounded-full border border-dashed border-gray-700/40"></div>
              <div class="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px bg-gray-800/70"></div>
              <div class="pointer-events-none absolute top-1/2 left-0 right-0 h-px bg-gray-800/70"></div>
              <span class="pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2 text-[9px] font-mono-tech text-gray-600">1000m</span>
              <span class="pointer-events-none absolute left-1/2 top-[20%] -translate-x-1/2 -translate-y-1/2 text-[9px] font-mono-tech text-gray-600">1600m</span>
              <span class="pointer-events-none absolute left-1/2 top-[10%] -translate-x-1/2 -translate-y-1/2 text-[9px] font-mono-tech text-gray-600">2200m</span>

              <!-- 據點中心節點 -->
              <div style="left: 50%; top: 50%; transform: translate(-50%, -50%);"
                class="absolute z-10 px-3.5 py-2 rounded-xl bg-red-950/95 border-2 border-red-500 shadow-[0_0_24px_rgba(220,38,38,0.45)] text-center max-w-[160px]">
                <div class="text-[10px] font-mono-tech text-red-300 font-bold">據點中心</div>
                <div class="text-xs font-black text-white leading-snug mt-0.5">${GameState.enclave.name}</div>
              </div>

              ${nodesHtml}
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-400">
            <div class="flex flex-wrap items-center gap-3">
              <span>點選可用地點節點進入作戰計畫設定</span>
              <span class="text-amber-300">■ 可遷徙據點（遷徙需完整 240 分）</span>
              <span class="text-rose-300">■ 救援目標</span>
              <span class="text-red-400">■ 時間不足不可選</span>
            </div>
            <button onclick="closeModal()" class="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs">返回據點</button>
          </div>
        </div>
      `, true);

      const vehSelect = document.getElementById('mapVehiclePreview');
      if (vehSelect) {
        vehSelect.onchange = () => {
          GameState.selectedVehicleId = vehSelect.value || '';
          openExpeditionMapModal(vehSelect.value || '');
        };
      }

      document.querySelectorAll('.map-node-btn').forEach(btn => {
        btn.onclick = () => {
          if (btn.disabled) return;
          const locId = btn.dataset.mapLocId;
          const vehId = vehSelect ? vehSelect.value : '';
          GameState.selectedVehicleId = vehId || '';
          openMakeAPlanModal(locId, vehId);
        };
      });
    }

    function openMakeAPlanModal(preselectedLocId = null, preselectedVehicleId = null) {
      SoundFX.click();
      const allLocations = [...GameState.dynamicLocations, ...TAIPEI_LOCATIONS];
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const expSquad = activeSurvivors.filter(s => GameState.selectedExpeditionIds.includes(s.id));
      if (expSquad.length === 0) return;

      const readyVehicles = GameState.vehicles.filter(v => !v.broken);
      const chosenVehId = preselectedVehicleId !== null ? preselectedVehicleId : (GameState.selectedVehicleId || '');
      const initialVeh = getValidVehicleForId(chosenVehId);
      const baseSquadCarry = getSquadCarryKg(expSquad, null);
      const minsLeft = typeof GameState.phaseMinutesLeft === 'number' ? GameState.phaseMinutesLeft : PHASE_TOTAL_MINUTES;
      const phaseLabel = getPhaseLabel(GameState.phase);

      let initialLoc = preselectedLocId ? allLocations.find(l => l.id === preselectedLocId) : null;
      if (!initialLoc) {
        initialLoc = allLocations.find(l => estimateLocationExpeditionMinutes(l, initialVeh).total <= minsLeft) || allLocations[0];
      }

      showModal(`
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-700 pb-3">
            <div>
              <span class="text-xs font-mono-tech text-red-400">MAKE A PLAN // 遠征作戰計畫</span>
              <h3 class="text-xl font-black text-white mt-0.5">設定台北探索目標與載具出動（${expSquad.length} 人出征）</h3>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-1 rounded border text-[11px] font-mono-tech font-bold ${minsLeft <= 60 ? 'bg-red-950/80 border-red-500 text-red-200' : 'bg-emerald-950/80 border-emerald-500/80 text-emerald-200'}">
                ${phaseLabel} 剩餘 ${formatMinutesText(minsLeft)}
              </span>
              <button onclick="closeModal()" class="text-gray-400 hover:text-white text-sm px-2 py-1">✕</button>
            </div>
          </div>

          <!-- 1. 選擇目的地 -->
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">1. 選擇台北目標地點</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1" id="planLocGrid">
              ${allLocations.map(loc => {
                const meta = getLocationDisplayMeta(loc);
                const est = estimateLocationExpeditionMinutes(loc, initialVeh);
                const insufficient = est.total > minsLeft;
                const isChecked = initialLoc && loc.id === initialLoc.id;
                const poolLineHtml = loc.pool
                  ? `<div class="text-[10px] font-mono-tech ${meta.status.cls} mt-0.5 pl-4">${meta.status.text}｜主產：${meta.mainRes}${meta.gearHint}</div>`
                  : '';
                const specialDropHtml = meta.specialDropNames.length > 0
                  ? `<div class="text-[10px] text-amber-300/90 mt-0.5 pl-4">可能找到：${meta.specialDropNames.join('、')}</div>`
                  : '';
                return `
                <label data-plan-loc-card="${loc.id}" class="block p-2.5 rounded-lg bg-[#12161d] border ${insufficient ? 'border-zinc-800 opacity-55 cursor-not-allowed' : 'border-gray-700 hover:border-red-500 cursor-pointer'}">
                  <div class="flex items-center justify-between gap-1">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <input type="radio" name="planLoc" value="${loc.id}" ${isChecked ? 'checked' : ''} ${insufficient ? 'disabled' : ''} class="accent-red-600" />
                      <span class="font-bold text-xs text-white truncate">${loc.name}</span>
                    </div>
                    <span class="text-[10px] font-mono-tech text-amber-400 shrink-0">${loc.dist}m / 危險：${getDangerLabel(loc.danger)}</span>
                  </div>
                  <div class="text-[11px] text-gray-400 mt-1 pl-4">${loc.lootFocus}</div>
                  ${poolLineHtml}
                  ${specialDropHtml}
                  <div data-plan-loc-est="${loc.id}" class="text-[10px] font-mono-tech mt-0.5 pl-4 ${insufficient ? 'text-red-400 font-bold' : (est.typicalTotal > minsLeft ? 'text-amber-300 font-bold' : 'text-emerald-300')}">
                    約 ${formatMinutesText(est.typicalTotal)}（最低 ${formatMinutesText(est.minTotal)}）${insufficient ? '［時間不足］' : (est.typicalTotal > minsLeft ? '・可能超時' : '')}
                  </div>
                </label>
              `;
              }).join('')}
            </div>
          </div>

          <!-- 2. 出動交通工具（載重與油耗） -->
          <div class="bg-[#0e131a] border border-sky-900/60 rounded-lg p-3">
            <label class="block text-xs font-bold text-sky-400 mb-1">2. 出動載具（目前汽油：${GameState.enclave.fuel} 桶｜徒步基礎負重：${baseSquadCarry.toFixed(1)} kg）</label>
            <select id="planVehicle" class="w-full p-2 rounded bg-[#141922] border border-gray-700 text-xs text-white">
              <option value="" ${!initialVeh ? 'selected' : ''}>徒步前進（不耗油｜往返 x1.0｜負重上限 ${baseSquadCarry.toFixed(1)} kg）</option>
              ${readyVehicles.map(v => {
                const vCarry = (VEHICLE_SPECS[v.type] && VEHICLE_SPECS[v.type].carry) || v.carry || 0;
                const mult = getVehicleTimeMultiplier(v);
                return `
                <option value="${v.id}" ${initialVeh && initialVeh.id === v.id ? 'selected' : ''} ${GameState.enclave.fuel < v.fuelCost ? 'disabled' : ''}>
                  ${v.name}（載重 +${vCarry} kg ➔ 總負重 ${(baseSquadCarry + vCarry).toFixed(1)} kg｜往返 x${mult}｜耗油 ${v.fuelCost} 桶）${GameState.enclave.fuel < v.fuelCost ? '[汽油不足]' : ''}
                </option>
              `;
              }).join('')}
            </select>
            <div id="planTimeEstimateSummary" class="text-[11px] font-mono-tech text-emerald-300 mt-1.5"></div>
          </div>

          <!-- 3. 自動戰術方針 & 打頭陣 -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">3. 行動與遇敵主方針</label>
              <select id="planStance" class="w-full p-2 rounded-lg bg-[#10141a] border border-gray-700 text-xs text-white">
                <option value="stealth">謹慎潛行 [求生 / Fool the Dead]</option>
                <option value="fight">武力清場 [狠勁 / Fight the Dead]</option>
                <option value="push">強行突圍 [膽識 / Flee the Dead]</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">4. 打頭陣人選 (Go on Point)</label>
              <select id="planPointPerson" class="w-full p-2 rounded-lg bg-[#10141a] border border-gray-700 text-xs text-white">
                ${expSquad.map(s => `<option value="${s.id}">${s.name} ${s.equip && s.equip.armor ? '[🛡️護具]' : ''} (狠:${getEffectiveStat(s,'savagery')} 膽:${getEffectiveStat(s,'steel')} 求:${getEffectiveStat(s,'survival')})</option>`).join('')}
              </select>
            </div>
          </div>

          <!-- 4. 掩護規則與搜刮貪婪度 -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">5. 隊友掩護規則（抽咬傷牌庫 +1）</label>
              <select id="planAssist" class="w-full p-2 rounded-lg bg-[#10141a] border border-gray-700 text-xs text-white">
                <option value="danger_only">僅在危急時掩護（屍海或高壓）</option>
                <option value="always">無條件全力掩護（每戰必支援）</option>
                <option value="none">各自保命（不抽咬傷牌庫支援）</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-gray-300 mb-1">6. 室內搜刮貪婪度 (Auto Push Luck)</label>
              <select id="planGreed" class="w-full p-2 rounded-lg bg-[#10141a] border border-gray-700 text-xs text-white">
                <option value="smart">按需拼命（搜到 ${(baseSquadCarry * 0.65).toFixed(1)} kg 就撤退）</option>
                <option value="safe">見好就收（只搜第一輪就撤退）</option>
                <option value="greedy">亡命深搜（搜滿 ${baseSquadCarry.toFixed(1)} kg 或搬空才回頭）</option>
              </select>
            </div>
          </div>

          <!-- 5. 搜刮策略配比 -->
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1">7. 搜刮物資策略配比</label>
            <select id="planLootStrategy" class="w-full p-2 rounded-lg bg-[#10141a] border border-gray-700 text-xs text-white">
              <option value="balanced" selected>均衡（依地點池現量比例）</option>
              <option value="food_first">糧優先（食物 60% / 飲水 25% / 藥品 10% / 汽油 5%）</option>
              <option value="water_first">水優先（飲水 60% / 食物 25% / 藥品 10% / 汽油 5%）</option>
              <option value="meds_first">藥優先（藥品 50% / 食物 25% / 飲水 20% / 汽油 5%）</option>
            </select>
          </div>

          <!-- 轉移據點勾選 -->
          <div class="bg-amber-950/30 border border-amber-800/50 rounded-lg p-2.5 flex items-center justify-between">
            <label class="flex items-center gap-2 text-xs text-amber-200 cursor-pointer">
              <input type="checkbox" id="planRelocateCheck" class="accent-amber-500" />
              <span><strong>全員轉移據點模式</strong>（僅限可遷徙地標，耗時整時段 ${PHASE_TOTAL_MINUTES} 分）<span id="planRelocateHint" class="text-[10px] text-amber-400 ml-1"></span></span>
            </label>
          </div>

          <div class="flex flex-wrap justify-between gap-2 pt-2">
            <button id="btnBackToMap" class="px-4 py-2 rounded-lg bg-[#1c232d] hover:bg-[#283240] border border-gray-700 text-xs text-gray-200">← 返回地圖</button>
            <div class="flex gap-2">
              <button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-300">取消</button>
              <button id="btnStartExpeditionNow" class="px-5 py-2.5 rounded-lg bg-red-700 hover:bg-red-600 text-white font-black text-sm transition">
                出發執行遠征 ➔
              </button>
            </div>
          </div>
        </div>
      `);

      const vehSel = document.getElementById('planVehicle');
      const relocChk = document.getElementById('planRelocateCheck');
      const relocHint = document.getElementById('planRelocateHint');
      const summaryEl = document.getElementById('planTimeEstimateSummary');
      const startBtn = document.getElementById('btnStartExpeditionNow');

      const refreshPlanTimeUI = () => {
        const curVeh = getValidVehicleForId(vehSel.value);
        const carry = getSquadCarryKg(expSquad, curVeh);
        const smartOpt = document.querySelector('#planGreed option[value="smart"]');
        const safeOpt = document.querySelector('#planGreed option[value="safe"]');
        const greedyOpt = document.querySelector('#planGreed option[value="greedy"]');
        if (smartOpt) smartOpt.textContent = `按需拼命（搜到 ${(carry * 0.65).toFixed(1)} kg 就撤退）`;
        if (safeOpt) safeOpt.textContent = `見好就收（只搜第一輪就撤退）`;
        if (greedyOpt) greedyOpt.textContent = `亡命深搜（搜滿 ${carry.toFixed(1)} kg 或搬空才回頭）`;

        allLocations.forEach(loc => {
          const est = estimateLocationExpeditionMinutes(loc, curVeh);
          const insufficient = est.minTotal > minsLeft;
          const overTypical = est.typicalTotal > minsLeft;
          const card = document.querySelector(`[data-plan-loc-card="${loc.id}"]`);
          const estEl = document.querySelector(`[data-plan-loc-est="${loc.id}"]`);
          const radio = document.querySelector(`input[name="planLoc"][value="${loc.id}"]`);
          if (radio) radio.disabled = insufficient;
          if (card) {
            card.className = `block p-2.5 rounded-lg bg-[#12161d] border ${insufficient ? 'border-zinc-800 opacity-55 cursor-not-allowed' : 'border-gray-700 hover:border-red-500 cursor-pointer'}`;
          }
          if (estEl) {
            estEl.textContent = `約 ${formatMinutesText(est.typicalTotal)}（最低 ${formatMinutesText(est.minTotal)}）${insufficient ? '［時間不足］' : (overTypical ? '・可能超時' : '')}`;
            estEl.className = `text-[10px] font-mono-tech mt-0.5 pl-4 ${insufficient ? 'text-red-400 font-bold' : (overTypical ? 'text-amber-300 font-bold' : 'text-emerald-300')}`;
          }
        });

        const checkedRadio = document.querySelector('input[name="planLoc"]:checked');
        const curLoc = checkedRadio ? allLocations.find(l => l.id === checkedRadio.value) : null;
        const canReloc = Boolean(curLoc && curLoc.canRelocate && minsLeft >= PHASE_TOTAL_MINUTES);
        relocChk.disabled = !canReloc;
        if (!canReloc) relocChk.checked = false;
        if (curLoc && curLoc.canRelocate && minsLeft < PHASE_TOTAL_MINUTES) {
          relocHint.textContent = '（剩餘不足 240 分，無法遷徙）';
        } else {
          relocHint.textContent = '';
        }

        if (!curLoc) {
          summaryEl.textContent = '請選擇一個地點';
          summaryEl.className = 'text-[11px] font-mono-tech text-red-400 mt-1.5';
          startBtn.disabled = true;
          startBtn.classList.add('opacity-50', 'cursor-not-allowed');
          return;
        }

        if (relocChk.checked && canReloc) {
          summaryEl.textContent = `遷徙耗時：整時段 ${formatMinutesText(PHASE_TOTAL_MINUTES)}（${phaseLabel}剩餘 ${formatMinutesText(minsLeft)}）`;
          summaryEl.className = 'text-[11px] font-mono-tech text-amber-300 mt-1.5';
          startBtn.disabled = false;
          startBtn.classList.remove('opacity-50', 'cursor-not-allowed');
          return;
        }

        const est = estimateLocationExpeditionMinutes(curLoc, curVeh);
        const insufficient = est.minTotal > minsLeft;
        const overTypical = est.typicalTotal > minsLeft;
        summaryEl.textContent = insufficient
          ? `時間不足：最低耗時需 ${formatMinutesText(est.minTotal)}，超過${phaseLabel}剩餘 ${formatMinutesText(minsLeft)}`
          : `預估耗時：約 ${formatMinutesText(est.typicalTotal)}（往返 ${est.roundTrip} 分＋搜刮約 3 輪 ${est.scavenge1 * 3} 分＋遭遇預留 ${STREET_ENCOUNTER_MINUTES} 分；最低 ${formatMinutesText(est.minTotal)}）${overTypical ? ' ｜ ⚠️ 以約 3 輪搜刮估計可能超過本時段，選「見好就收」可壓在最低耗時附近' : ''}`;
        summaryEl.className = `text-[11px] font-mono-tech mt-1.5 ${insufficient ? 'text-red-400 font-bold' : (overTypical ? 'text-amber-300 font-bold' : 'text-emerald-300')}`;
        startBtn.disabled = insufficient;
        startBtn.classList.toggle('opacity-50', insufficient);
        startBtn.classList.toggle('cursor-not-allowed', insufficient);
      };

      vehSel.onchange = () => {
        GameState.selectedVehicleId = vehSel.value || '';
        refreshPlanTimeUI();
      };
      relocChk.onchange = refreshPlanTimeUI;
      document.querySelectorAll('input[name="planLoc"]').forEach(r => {
        r.onchange = refreshPlanTimeUI;
      });
      refreshPlanTimeUI();

      document.getElementById('btnBackToMap').onclick = () => {
        openExpeditionMapModal(vehSel.value || '');
      };

      document.getElementById('btnStartExpeditionNow').onclick = () => {
        const locId = document.querySelector('input[name="planLoc"]:checked')?.value;
        const loc = allLocations.find(l => l.id === locId);
        if (!loc) return;
        const vehicleId = vehSel.value;
        const curVeh = getValidVehicleForId(vehicleId);
        const isRelocation = relocChk.checked && loc.canRelocate && minsLeft >= PHASE_TOTAL_MINUTES;
        if (!isRelocation && estimateLocationExpeditionMinutes(loc, curVeh).minTotal > minsLeft) {
          refreshPlanTimeUI();
          return;
        }

        const stance = document.getElementById('planStance').value;
        const pointPersonId = document.getElementById('planPointPerson').value;
        const assistMode = document.getElementById('planAssist').value;
        const greedMode = document.getElementById('planGreed').value;
        const lootStrategy = document.getElementById('planLootStrategy').value || 'balanced';

        GameState.selectedVehicleId = vehicleId || '';
        closeModal();

        launchExpedition({
          location: loc,
          vehicleId,
          stance,
          pointPersonId,
          assistMode,
          greedMode,
          lootStrategy,
          squadIds: [...GameState.selectedExpeditionIds],
          isRelocation
        });
      };
    }


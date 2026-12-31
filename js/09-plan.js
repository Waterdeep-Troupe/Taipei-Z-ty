    // ============================================================================
    // 9. 出發前作戰計畫視窗 (Make a Plan Modal - 含載具與負重預覽)
    // ============================================================================
    function openMakeAPlanModal() {
      SoundFX.click();
      const allLocations = [...GameState.dynamicLocations, ...TAIPEI_LOCATIONS];
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const expSquad = activeSurvivors.filter(s => GameState.selectedExpeditionIds.includes(s.id));
      if (expSquad.length === 0) return;

      const baseSquadCarry = expSquad.reduce((sum, s) => sum + 4 + (s.equip && s.equip.utility === 'backpack' ? 3 : 0), 0);
      const readyVehicles = GameState.vehicles.filter(v => !v.broken);

      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-gray-700 pb-3">
            <div>
              <span class="text-xs font-mono-tech text-red-400">MAKE A PLAN // 遠征作戰計畫</span>
              <h3 class="text-xl font-black text-white mt-0.5">設定台北探索目標與載具出動（${expSquad.length} 人出征）</h3>
            </div>
            <button onclick="closeModal()" class="text-gray-400 hover:text-white text-sm px-2 py-1">✕</button>
          </div>

          <!-- 1. 選擇目的地 -->
          <div>
            <label class="block text-xs font-bold text-gray-300 mb-1.5">1. 選擇台北目標地點</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1" id="planLocGrid">
              ${allLocations.map((loc, idx) => {
                let poolLineHtml = '';
                if (loc.pool) {
                  const initTotal = (loc.pool.food || 0) + (loc.pool.water || 0) + (loc.pool.meds || 0) + (loc.pool.fuel || 0);
                  const curPool = (GameState.locationPools && GameState.locationPools[loc.id]) ? GameState.locationPools[loc.id] : loc.pool;
                  const curTotal = (curPool.food || 0) + (curPool.water || 0) + (curPool.meds || 0) + (curPool.fuel || 0);
                  const pct = initTotal > 0 ? Math.round((curTotal / initTotal) * 100) : 0;
                  const resRank = [
                    { label: '食物', val: curTotal > 0 ? (curPool.food || 0) : (loc.pool.food || 0) },
                    { label: '飲水', val: curTotal > 0 ? (curPool.water || 0) : (loc.pool.water || 0) },
                    { label: '藥品', val: curTotal > 0 ? (curPool.meds || 0) : (loc.pool.meds || 0) },
                    { label: '汽油', val: curTotal > 0 ? (curPool.fuel || 0) : (loc.pool.fuel || 0) }
                  ].filter(r => r.val > 0).sort((a, b) => b.val - a.val);
                  const mainRes = resRank.length > 0 ? resRank.slice(0, 2).map(r => r.label).join('・') : '無資源';
                  const gearHint = loc.gearBias === 'high' ? '・零件高產' : '';
                  poolLineHtml = `<div class="text-[10px] font-mono-tech text-emerald-300/90 mt-0.5 pl-4">剩餘 ${pct}%（${curTotal}/${initTotal}）｜主產：${mainRes}${gearHint}</div>`;
                }
                return `
                <label class="cursor-pointer block p-2.5 rounded-lg bg-[#12161d] border border-gray-700 hover:border-red-500">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-1.5">
                      <input type="radio" name="planLoc" value="${loc.id}" ${idx === 0 ? 'checked' : ''} class="accent-red-600" />
                      <span class="font-bold text-xs text-white">${loc.name}</span>
                    </div>
                    <span class="text-[10px] font-mono-tech text-amber-400">${loc.dist}m / 危:${loc.danger}</span>
                  </div>
                  <div class="text-[11px] text-gray-400 mt-1 pl-4">${loc.lootFocus}</div>
                  ${poolLineHtml}
                </label>
              `;
              }).join('')}
            </div>
          </div>

          <!-- 2. 出動交通工具（載重與油耗） -->
          <div class="bg-[#0e131a] border border-sky-900/60 rounded-lg p-3">
            <label class="block text-xs font-bold text-sky-400 mb-1">2. 出動載具（目前汽油：${GameState.enclave.fuel} 桶｜徒步基礎負重：${baseSquadCarry} 格）</label>
            <select id="planVehicle" class="w-full p-2 rounded bg-[#141922] border border-gray-700 text-xs text-white">
              <option value="">徒步前進（不耗油｜負重上限 ${baseSquadCarry} 格）</option>
              ${readyVehicles.map(v => `
                <option value="${v.id}" ${GameState.enclave.fuel < v.fuelCost ? 'disabled' : ''}>
                  ${v.name}（載重 +${v.carry} ➔ 總負重 ${baseSquadCarry + v.carry} 格｜耗油 ${v.fuelCost} 桶）${GameState.enclave.fuel < v.fuelCost ? '[汽油不足]' : ''}
                </option>
              `).join('')}
            </select>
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
                <option value="smart">按需拼命（裝滿 65% 負重即撤退）</option>
                <option value="safe">見好就收（只搜第一區就撤退）</option>
                <option value="greedy">亡命深搜（搜滿負重才回頭）</option>
              </select>
            </div>
          </div>

          <!-- 轉移據點勾選 -->
          <div class="bg-amber-950/30 border border-amber-800/50 rounded-lg p-2.5 flex items-center justify-between">
            <label class="flex items-center gap-2 text-xs text-amber-200 cursor-pointer">
              <input type="checkbox" id="planRelocateCheck" class="accent-amber-500" />
              <span><strong>全員轉移據點模式</strong>（僅限「可轉移據點」地標：成功清理後全體遷入新據點）</span>
            </label>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-300">取消</button>
            <button id="btnStartExpeditionNow" class="px-5 py-2.5 rounded-lg bg-red-700 hover:bg-red-600 text-white font-black text-sm transition">
              出發執行遠征（同步執行留守內政）➔
            </button>
          </div>
        </div>
      `);

      document.getElementById('btnStartExpeditionNow').onclick = () => {
        const locId = document.querySelector('input[name="planLoc"]:checked')?.value;
        const loc = allLocations.find(l => l.id === locId) || allLocations[0];
        const vehicleId = document.getElementById('planVehicle').value;
        const stance = document.getElementById('planStance').value;
        const pointPersonId = document.getElementById('planPointPerson').value;
        const assistMode = document.getElementById('planAssist').value;
        const greedMode = document.getElementById('planGreed').value;
        const isRelocation = document.getElementById('planRelocateCheck').checked && loc.canRelocate;

        closeModal();

        // 先結算今日留守人員內政任務，若有留守報告則先展示報告再啟動遠征！
        const stayReports = resolveStayAtHomeTasks();
        const startExpAction = () => {
          launchExpedition({
            location: loc,
            vehicleId,
            stance,
            pointPersonId,
            assistMode,
            greedMode,
            squadIds: [...GameState.selectedExpeditionIds],
            isRelocation
          });
        };

        if (stayReports.length > 0) {
          renderOutcomeOnlyModal({
            title: '📋 今日據點留守內政執行報告',
            lines: stayReports,
            onContinue: () => {
              closeModal();
              startExpAction();
            }
          });
        } else {
          startExpAction();
        }
      };
    }


    // ============================================================================
    // 8. 據點經營三階段主循環 (Morning / Daytime / Night)
    // ============================================================================
    function renderEnclaveScreen() {
      const enc = GameState.enclave;
      document.getElementById('enclaveDayBadge').textContent = `DAY ${GameState.day}`;
      document.getElementById('enclaveName').textContent = `據點：${enc.name}`;
      document.getElementById('enclaveDesc').textContent = enc.desc;

      const phaseMap = {
        morning:   { label: '上午時段（08:00-12:00）', cls: 'bg-amber-900/70 border-amber-500 text-amber-200' },
        afternoon: { label: '下午時段（13:00-17:00）', cls: 'bg-orange-900/70 border-orange-500 text-orange-200' },
        night:     { label: GameState.nightStep === 'rest' ? '夜間（Step 1）：睡前休整與守夜分配' : '夜間（Step 2）：夜間命運卡考驗', cls: 'bg-red-950/80 border-red-600 text-red-200' }
      };
      const pInfo = phaseMap[GameState.phase] || phaseMap.morning;
      const badge = document.getElementById('enclavePhaseBadge');
      badge.textContent = pInfo.label;
      badge.className = `px-2.5 py-0.5 rounded border text-xs font-bold ${pInfo.cls}`;

      const timeBadge = document.getElementById('enclaveTimeBadge');
      if (timeBadge) {
        if (GameState.phase === 'night') {
          timeBadge.textContent = '夜晚結算中';
          timeBadge.className = 'px-2.5 py-0.5 rounded bg-red-950/80 border border-red-700/80 text-red-200 text-xs font-mono-tech font-bold';
        } else {
          const minsLeft = typeof GameState.phaseMinutesLeft === 'number' ? GameState.phaseMinutesLeft : PHASE_TOTAL_MINUTES;
          timeBadge.textContent = `${getPhaseLabel(GameState.phase)} 剩餘 ${formatMinutesText(minsLeft)}`;
          timeBadge.className = minsLeft <= 60
            ? 'px-2.5 py-0.5 rounded bg-red-950/80 border border-red-500 text-red-200 text-xs font-mono-tech font-bold'
            : 'px-2.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/80 text-emerald-200 text-xs font-mono-tech font-bold';
        }
      }

      const threatLabels = ['極低', '低', '警戒', '危險（屍群集結）', '極度危險（屍海逼近！）'];
      document.getElementById('enclaveThreatBadge').textContent = `周邊屍潮威脅：${threatLabels[Math.min(4, enc.threatLevel - 1)]}`;
      document.getElementById('tabEquipBadge').textContent = `(${enc.gearPoints} Gear)`;
      const totalUnlockedSum = GameState.survivors.filter(s => !s.broken).reduce((sum, s) => sum + ((s.unlockedPresents || []).length), 0);
      document.getElementById('tabPresentBadge').textContent = `(個人覺醒 ${totalUnlockedSum} 張)`;
      // 渲染據點 Advantage 卡片
      const advContainer = document.getElementById('enclaveAdvantagesList');
      advContainer.innerHTML = enc.advantages.map(advId => {
        const adv = ADVANTAGES_DB[advId];
        if (!adv) return '';
        return `
          <div class="px-3 py-1.5 rounded-lg border text-xs ${adv.exhausted ? 'bg-zinc-900/80 border-zinc-700 text-zinc-500' : 'bg-[#1c2430] border-sky-700/70 text-sky-200'}" title="${adv.desc}">
            <span>${adv.icon} ${adv.name}</span>
            ${adv.exhausted ? '<span class="text-[10px] text-red-400 ml-1">[耗盡]</span>' : ''}
          </div>
        `;
      }).join('');

      // 切換分頁顯示狀態
      document.getElementById('enclaveTabOps').classList.toggle('hidden', GameState.enclaveTab !== 'ops');
      document.getElementById('enclaveTabEquip').classList.toggle('hidden', GameState.enclaveTab !== 'equip');
      document.getElementById('enclaveTabPresent').classList.toggle('hidden', GameState.enclaveTab !== 'present');

      if (GameState.enclaveTab === 'equip') {
        renderEquipmentTab();
        updateHUD();
        return;
      }
      if (GameState.enclaveTab === 'present') {
        renderPresentTab();
        updateHUD();
        return;
      }

      // 渲染成員檔案卡（含雙面創傷說明、3格裝備欄、Present 身分標籤）
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      document.getElementById('survivorCountLabel').textContent = `共 ${activeSurvivors.length} 人（每晚消耗 ${activeSurvivors.length} 食物 / ${activeSurvivors.length} 飲水）`;

      const cardsBox = document.getElementById('survivorCardsContainer');
      cardsBox.innerHTML = activeSurvivors.map(s => {
        const stressBoxes = Array.from({ length: 5 }, (_, i) => `<div class="stress-box ${i < s.stress ? 'filled' : ''}"></div>`).join('');

        // 完整雙面創傷卡片顯示
        const traumaSection = s.traumas.length > 0 ? `
          <div class="mt-2 space-y-1">
            <div class="text-[10px] font-mono-tech text-red-400 font-bold">⚠️ 已覺醒創傷（${s.traumas.length} / 4 失控上限）：</div>
            ${s.traumas.map(t => `
              <div class="bg-red-950/50 border border-red-800/80 rounded p-1.5 text-[11px]">
                <div class="font-bold text-red-300">【${t.name}】</div>
                <div class="text-gray-300 text-[10px]">${t.neg}</div>
                <div class="text-emerald-300 text-[10px]">${t.pos}</div>
              </div>
            `).join('')}
          </div>
        ` : '';

        // 三格裝備欄顯示
        const wItem = s.equip && s.equip.weapon ? EQUIPMENT_CATALOG[s.equip.weapon] : null;
        const aItem = s.equip && s.equip.armor ? EQUIPMENT_CATALOG[s.equip.armor] : null;
        const uItem = s.equip && s.equip.utility ? EQUIPMENT_CATALOG[s.equip.utility] : null;
        const maxBag = getMemberCarryKg(s);
        const curArmorHp = aItem ? (typeof s.equip.armorHp === 'number' ? s.equip.armorHp : (aItem.maxDurability || 1)) : 0;
        const armorHpTag = aItem ? ` (${curArmorHp}/${aItem.maxDurability || 1})` : '';

        const equipBar = `
          <div class="grid grid-cols-3 gap-1.5 mt-2 text-[10px]">
            <div class="bg-[#0c1015] border border-gray-800 rounded p-1.5" title="${wItem ? wItem.desc : ''}">
              <div class="text-gray-500">🗡️ 主武器</div>
              <div class="font-bold text-gray-200 truncate">${wItem ? wItem.name : '空手/木棍'}</div>
            </div>
            <div class="bg-[#0c1015] border ${aItem ? 'border-emerald-700/70' : 'border-gray-800'} rounded p-1.5" title="${aItem ? aItem.desc : ''}">
              <div class="text-gray-500">🛡️ 擋咬護具</div>
              <div class="font-bold ${aItem ? 'text-emerald-300' : 'text-gray-500'} truncate">${aItem ? `${aItem.name}${armorHpTag}` : '無護具(危險)'}</div>
            </div>
            <div class="bg-[#0c1015] border border-gray-800 rounded p-1.5" title="${uItem ? uItem.desc : ''}">
              <div class="text-gray-500">🎒 配件(負重${maxBag}kg)</div>
              <div class="font-bold text-sky-300 truncate">${uItem ? uItem.name : '無配件'}</div>
            </div>
          </div>
        `;

        // Present 身分徽章
        const presObj = s.presentId ? PRESENT_CARDS.find(p => p.id === s.presentId) : null;
        const presentBadge = presObj ? `
          <div class="mt-2 bg-amber-950/40 border border-amber-700/60 rounded p-1.5 text-[11px]">
            <span class="font-black text-amber-300">🃏 Present：${presObj.name}</span>
            <span class="text-gray-300 ml-1">${presObj.effect}</span>
          </div>
        ` : '';

        // Past 機密檔案狀態
        let pastSection = '';
        if (s.pastId && s.pastInfo) {
          if (s.pastRevealed) {
            pastSection = `
              <div class="dossier-card rounded p-2 text-[11px] mt-2">
                <div class="flex items-center justify-between font-bold">
                  <span>PAST：${s.pastInfo.name}</span>
                  <span class="stamp-red">已揭露</span>
                </div>
                <p class="text-stone-800 mt-0.5">${s.pastInfo.effectText}</p>
              </div>
            `;
          } else {
            pastSection = `
              <div class="dossier-sealed rounded p-2 text-[11px] mt-2 flex items-center justify-between">
                <span>🔒 機密檔案（Past 未揭露）</span>
                <span class="text-[10px] text-amber-400">指派留守「談心療傷」可揭露</span>
              </div>
            `;
          }
        }

        return `
          <div class="dark-panel rounded-xl p-3.5 border ${s.bitten ? 'border-red-600' : 'border-[#2e3744]'} flex flex-col justify-between">
            <div>
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="flex items-center gap-1.5">
                    <span class="font-black text-base text-white">${s.name}</span>
                    ${s.isHero ? '<span class="text-[10px] px-1.5 py-0.2 rounded bg-amber-900/70 text-amber-300 border border-amber-700">主角</span>' : ''}
                    ${s.bitten ? '<span class="text-[10px] px-1.5 py-0.2 rounded bg-red-700 text-white font-bold animate-pulse">咬傷倒數</span>' : ''}
                  </div>
                  <div class="text-xs text-gray-400">${s.role}</div>
                </div>
                <div class="text-right">
                  <div class="text-[10px] text-gray-400 mb-0.5">壓力軌 (${s.stress}/5)</div>
                  <div class="flex gap-1">${stressBoxes}</div>
                </div>
              </div>

              <!-- 四維屬性 -->
              <div class="grid grid-cols-4 gap-1.5 mt-2.5 text-center font-mono-tech">
                ${['savagery', 'soul', 'steel', 'survival'].map(k => {
                  const baseVal = s.stats[k] || 1;
                  const wBonus = (k === 'savagery' && s.equip && s.equip.weapon && EQUIPMENT_CATALOG[s.equip.weapon]) ? (EQUIPMENT_CATALOG[s.equip.weapon].fightBonus || 0) : 0;
                  const aBonus = (k === 'steel' && s.equip && s.equip.armor && EQUIPMENT_CATALOG[s.equip.armor]) ? (EQUIPMENT_CATALOG[s.equip.armor].steelBonus || 0) : 0;
                  const pMod = (s.presentId && PRESENT_CARDS.find(p => p.id === s.presentId)?.statMod?.[k]) || 0;
                  const tMod = s.traumas.reduce((sum, t) => sum + (t.mod?.[k] || 0), 0);
                  const bittenBonus = s.bitten ? 2 : 0;
                  const armedBonus = (k === 'savagery' && s.armedBuff) ? 1 : 0;
                  const equipZ = wBonus + aBonus;
                  const presentZ = pMod + tMod + bittenBonus + armedBonus;
                  const eff = getEffectiveStat(s, k);
                  const parts = [];
                  parts.push(`基礎${baseVal}`);
                  if (equipZ !== 0) parts.push(`裝備${equipZ > 0 ? '+' : ''}${equipZ}`);
                  if (presentZ !== 0) parts.push(`身分${presentZ > 0 ? '+' : ''}${presentZ}`);
                  const detailStr = (equipZ === 0 && presentZ === 0) ? `基礎${baseVal}` : parts.join('+');
                  const colorCls = k === 'savagery' ? 'text-red-400' : k === 'soul' ? 'text-sky-400' : k === 'steel' ? 'text-amber-400' : 'text-emerald-400';
    const labelStr = k === 'savagery' ? '狠勁' : k === 'soul' ? '情義' : k === 'steel' ? '膽識' : '求生';
                  return `
                    <div class="bg-[#0e1218] rounded py-1 border border-[#232b36]" title="${detailStr}">
                      <div class="text-[10px] text-gray-400">${labelStr === 'text-sky-400' ? '情義' : labelStr}</div>
                      <div class="text-sm font-bold ${colorCls}">${eff} <span class="text-[9px] text-gray-400 font-normal">(${detailStr})</span></div>
                    </div>
                  `;
                }).join('')}
              </div>

              ${equipBar}
              ${presentBadge}
              ${traumaSection}
            </div>
            ${pastSection}
          </div>
        `;
      }).join('');

      renderPhaseActionPanel();
      updateHUD();
    }

    // 晨間雙區編組（外勤隊勾選 + 留守五大任務指派）與夜間結算面板
    function renderPhaseActionPanel() {
      const panel = document.getElementById('phaseActionPanel');
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);

      // 清理無效的外勤勾選
      GameState.selectedExpeditionIds = GameState.selectedExpeditionIds.filter(id => activeSurvivors.some(s => s.id === id));

      if (GameState.phase === 'morning' || GameState.phase === 'afternoon') {
        const expSquad = activeSurvivors.filter(s => GameState.selectedExpeditionIds.includes(s.id));
        const phaseOutIds = Array.isArray(GameState.phaseOutIds) ? GameState.phaseOutIds : [];
        const stayEligibleSquad = activeSurvivors.filter(s => !phaseOutIds.includes(s.id));
        const minsLeft = typeof GameState.phaseMinutesLeft === 'number' ? GameState.phaseMinutesLeft : PHASE_TOTAL_MINUTES;
        const phaseLabel = getPhaseLabel(GameState.phase);
        const nextPhaseLabel = GameState.phase === 'morning' ? '下午' : '夜晚';
        const timeRange = GameState.phase === 'morning' ? '08:00-12:00' : '13:00-17:00';

        const totalCarry = getSquadCarryKg(expSquad, null);

        panel.innerHTML = `
          <div class="border-b border-gray-800 pb-2 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="text-base font-black ${GameState.phase === 'morning' ? 'text-amber-400' : 'text-orange-400'}">${GameState.phase === 'morning' ? '☀️' : '🌇'} ${phaseLabel}行動編組（${timeRange}）</h3>
              <p class="text-xs text-gray-400 mt-0.5">時段內可多次出擊卸貨；結束時段時結算留守任務（產出減半取整）。</p>
            </div>
            <div class="px-3 py-1.5 rounded-lg font-mono-tech text-xs font-black border ${minsLeft <= 60 ? 'bg-red-950/80 border-red-500 text-red-200' : 'bg-emerald-950/70 border-emerald-500/80 text-emerald-200'}">
              ${phaseLabel} 剩餘 ${formatMinutesText(minsLeft)}
            </div>
          </div>

          <!-- 1. 外勤遠征隊勾選區 -->
          <div class="bg-[#0e131a] border border-red-900/50 rounded-lg p-3 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-red-400">🏃 外勤遠征隊（已選 ${expSquad.length} 人｜徒步負重 ${totalCarry.toFixed(1)} kg）</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              ${activeSurvivors.map(s => {
                const checked = GameState.selectedExpeditionIds.includes(s.id);
                const wentOut = phaseOutIds.includes(s.id);
                return `
                  <label class="cursor-pointer flex items-center justify-between p-2 rounded border text-xs ${checked ? 'bg-red-950/50 border-red-600 text-white' : 'bg-[#141922] border-gray-800 text-gray-400'}">
                    <div class="flex items-center gap-2">
                      <input type="checkbox" class="exp-squad-chk accent-red-600" value="${s.id}" ${checked ? 'checked' : ''} />
                      <span class="font-bold">${s.name}</span>
                      ${wentOut ? '<span class="text-[10px] px-1 py-0.2 rounded bg-amber-950/80 border border-amber-700/70 text-amber-300">已出擊</span>' : ''}
                    </div>
                    <span class="font-mono-tech text-[10px]">${s.equip && s.equip.armor ? '🛡️有護具' : '無護具'}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <!-- 2. 據點留守組六大任務指派區 -->
          <div class="bg-[#0e131a] border border-sky-900/50 rounded-lg p-3 space-y-2">
            <div class="text-xs font-bold text-sky-400">🏠 據點留守任務（本時段尚未出擊 ${stayEligibleSquad.length} 人，結束${phaseLabel}時結算，產出減半取整）</div>
            <div class="text-[11px] text-amber-400/90 font-mono-tech mb-1">勾選外勤的成員若實際出擊，本時段不結算留守；只勾選未出發者照留守結算。</div>
            ${stayEligibleSquad.length === 0 ? `<p class="text-xs text-gray-500">全員本時段皆曾出擊，結束${phaseLabel}時無留守產出。</p>` : `
              <div class="space-y-2">
                ${stayEligibleSquad.map(s => {
                  const curTask = GameState.stayAssignments[s.id] || 'barricade';
                  const isCheckedExp = GameState.selectedExpeditionIds.includes(s.id);
                  const cardBorder = isCheckedExp ? 'border-amber-500/80 bg-amber-950/20' : 'border-gray-800 bg-[#141922]';
                  return `
                    <div class="flex flex-col gap-1.5 p-2 rounded border text-xs ${cardBorder}">
                      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <div class="flex items-center gap-2">
                          <span class="font-bold text-white">${s.name} <span class="text-[10px] text-gray-400">(求:${getEffectiveStat(s,'survival')} 膽:${getEffectiveStat(s,'steel')} 情:${getEffectiveStat(s,'soul')})</span></span>
                          ${isCheckedExp ? '<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-600 text-amber-300 font-bold">已勾選出擊</span>' : ''}
                        </div>
                        <select data-stay-id="${s.id}" class="stay-task-select p-1.5 rounded bg-[#0b0e13] border border-gray-700 text-xs text-amber-200">
                          <option value="barricade" ${curTask==='barricade'?'selected':''}>🔨 1. 加固圍籬（求生｜每時段防禦+1~2，減半取整）</option>
                          <option value="forage_water" ${curTask==='forage_water'?'selected':''}>💧 2. 雨水收集與採集（求生｜每時段產出減半取整）</option>
                          <option value="lookout" ${curTask==='lookout'?'selected':''}>🔭 3. 高處警戒（膽識｜預覽命運＆防夜襲）</option>
                          <option value="camp_work" ${curTask==='camp_work'?'selected':''}>🍲 4. 烹飪與修補（求生｜全員清壓＆修車）</option>
                          <option value="open_up" ${curTask==='open_up'?'selected':''}>💬 5. 談心療傷（情義｜降壓＆揭露Past）</option>
                          <option value="advantage" ${curTask==='advantage'?'selected':''}>⚙️ 6. 操作據點設施（求生｜數值減半取整）</option>
                        </select>
                      </div>
                      <div class="text-[10px] text-gray-400">若本時段實際出擊，此留守任務不結算；未出擊則照此結算</div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>

          <!-- 執行按鈕 -->
          <div class="space-y-2 pt-1">
            ${expSquad.length > 0 ? `
              <button id="btnOpenMapModal" class="w-full p-3 rounded-lg bg-red-800 hover:bg-red-700 text-center border border-red-500 transition shadow-lg font-black text-white text-sm">
                🗺️ 出擊：開啟台北探索地圖（${expSquad.length} 人）➔
              </button>
            ` : `
              <button id="btnOpenMapModal" disabled class="w-full p-3 rounded-lg bg-zinc-900 text-center border border-zinc-800 text-zinc-500 font-bold text-sm cursor-not-allowed">
                請先勾選至少 1 名外勤成員再出擊
              </button>
            `}
            <button id="btnAdvancePhase" class="w-full p-2.5 rounded-lg bg-sky-900/80 hover:bg-sky-800 text-center border border-sky-600/80 transition font-bold text-sky-100 text-xs sm:text-sm">
              ⏭️ 結束${phaseLabel}（結算留守並推進至${nextPhaseLabel}）
            </button>
          </div>
        `;

        // 綁定勾選外勤人員事件
        document.querySelectorAll('.exp-squad-chk').forEach(chk => {
          chk.onchange = () => {
            SoundFX.click();
            const id = chk.value;
            if (chk.checked) {
              if (!GameState.selectedExpeditionIds.includes(id)) GameState.selectedExpeditionIds.push(id);
            } else {
              GameState.selectedExpeditionIds = GameState.selectedExpeditionIds.filter(x => x !== id);
            }
            renderPhaseActionPanel();
          };
        });

        // 綁定留守任務下拉選單
        document.querySelectorAll('.stay-task-select').forEach(sel => {
          sel.onchange = () => {
            GameState.stayAssignments[sel.dataset.stayId] = sel.value;
          };
        });

        const btnMap = document.getElementById('btnOpenMapModal');
        if (btnMap && !btnMap.disabled) {
          btnMap.onclick = () => openExpeditionMapModal();
        }

        const btnEndPhase = document.getElementById('btnAdvancePhase');
        if (btnEndPhase) {
          btnEndPhase.onclick = () => advanceDayPhase({ reason: 'manual_end_phase' });
        }
      } else if (GameState.phase === 'night') {
        const needFood = activeSurvivors.length;
        const needWater = activeSurvivors.length;

        // 【Backlog v3 項目 6】夜間拆為 Step 1：睡前休整與守夜分配 -> Step 2：翻開 Fate 命運卡
        panel.innerHTML = `
          <div class="border-b border-red-900/60 pb-2">
            <h3 class="text-base font-black text-red-400">🌙 夜間階段（Step 1）：睡前休整與守夜分配</h3>
            <p class="text-xs text-gray-400 mt-0.5">在翻開今晚的 Fate 命運卡之前，可為每位倖存者安排睡前恢復或守夜警戒工作。</p>
          </div>

          <div class="bg-[#0e1116] border border-gray-800 rounded-lg p-3 text-xs space-y-1.5">
            <div class="flex justify-between">
              <span class="text-gray-400">今晚基礎糧水消耗（${activeSurvivors.length} 人）：</span>
              <span class="font-mono-tech text-amber-300">${needFood} 食物 / ${needWater} 飲水（溫飽自動壓力 -1）</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-400">目前據點庫存：</span>
              <span class="font-mono-tech ${GameState.enclave.food < needFood || GameState.enclave.water < needWater ? 'text-red-400 font-bold' : 'text-emerald-400'}">
                ${GameState.enclave.food} 食物 / ${GameState.enclave.water} 飲水 / ${GameState.enclave.meds} 藥品
              </span>
            </div>
            ${GameState.tonightFatePreview ? `
              <div class="mt-2 p-2 rounded bg-sky-950/70 border border-sky-600 text-sky-200">
                🔭 <strong>【高處警戒預警情報】</strong>今晚預計發生：【${GameState.tonightFatePreview.type}】${GameState.tonightFatePreview.title}
              </div>
            ` : ''}
          </div>

          <!-- 每位倖存者睡前休整指派 -->
          <div class="bg-[#0e131a] border border-amber-900/40 rounded-lg p-3 space-y-2">
            <div class="text-xs font-bold text-amber-300">🛏️ 睡前休整與守夜指派（每人可選一項）：</div>
            <div class="space-y-2">
              ${activeSurvivors.map(s => {
                const canTreat = s.stress > 0 && GameState.enclave.meds > 0;
                const defaultTask = (!canTreat && GameState.nightAssignments[s.id] === 'treat') ? 'rest' : (GameState.nightAssignments[s.id] || 'rest');
                GameState.nightAssignments[s.id] = defaultTask;
                return `
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-[#141922] p-2 rounded border border-gray-800 text-xs">
                    <div>
                      <span class="font-bold text-white">${s.name}</span>
                      <span class="text-[10px] text-gray-400 ml-1">(壓力:${s.stress}/5｜膽:${getEffectiveStat(s,'steel')} 情:${getEffectiveStat(s,'soul')} 求:${getEffectiveStat(s,'survival')})</span>
                    </div>
                    <select data-night-id="${s.id}" class="night-task-select p-1.5 rounded bg-[#0b0e13] border border-gray-700 text-xs text-sky-200">
                      <option value="rest" ${defaultTask==='rest'?'selected':''}>💤 正常休息（不額外耗材，隨基礎糧水恢復）</option>
                      <option value="treat" ${defaultTask==='treat'?'selected':''} ${canTreat ? '' : 'disabled'}>💊 用藥深度療傷（消耗 1 藥品 ➔ 自身壓力 -2）${s.stress === 0 ? '[無壓力不需用藥]' : GameState.enclave.meds <= 0 ? '[無藥品]' : ''}</option>
                      <option value="feast" ${defaultTask==='feast'?'selected':''}>🍲 加餐鼓舞士氣（額外消耗 1食1水 ➔ 全隊壓力 -1）</option>
                      <option value="guard" ${defaultTask==='guard'?'selected':''}>🔦 夜間輪值守夜（抽膽識 ➔ 今晚臨時防禦 +2＆威脅 -1）</option>
                    </select>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <button id="btnProceedNightFate" class="w-full py-3 rounded-lg bg-red-800 hover:bg-red-700 text-white font-black text-sm border border-red-500 transition shadow-lg">
            🌙 確認休整分配並翻開今晚命運卡（Fate Deck）➔
          </button>
        `;

        document.querySelectorAll('.night-task-select').forEach(sel => {
          sel.onchange = () => {
            GameState.nightAssignments[sel.dataset.nightId] = sel.value;
          };
        });

        const btnNight = document.getElementById('btnProceedNightFate');
        if (btnNight) btnNight.onclick = resolveNightPhase;
      }
    }

    // 推進白天時段：上午 -> 下午 -> 夜晚（時段結束時結算一次留守任務，產出減半取整）
    function advanceDayPhase(options = {}) {
      if (GameState.phase !== 'morning' && GameState.phase !== 'afternoon') return;
      const curPhase = GameState.phase;
      const curLabel = getPhaseLabel(curPhase);
      const nextLabel = curPhase === 'morning' ? '下午' : '夜晚';
      const minsLeft = typeof GameState.phaseMinutesLeft === 'number' ? GameState.phaseMinutesLeft : PHASE_TOTAL_MINUTES;

      if (!options.skipConfirm) {
        const msg = minsLeft > 0
          ? `確定要提前結束${curLabel}（尚餘 ${formatMinutesText(minsLeft)}）並推進至${nextLabel}嗎？本時段尚未出擊的成員將結算留守任務（產出減半取整）。`
          : `確定要結束${curLabel}並推進至${nextLabel}嗎？`;
        showConfirmModal({
          title: `結束${curLabel}確認`,
          message: msg,
          confirmLabel: `確定推進至${nextLabel}`,
          onConfirm: () => {
            advanceDayPhase({ ...options, skipConfirm: true });
          }
        });
        return;
      }

      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const phaseOutIds = Array.isArray(GameState.phaseOutIds) ? GameState.phaseOutIds : [];
      const staySquad = activeSurvivors.filter(s => !phaseOutIds.includes(s.id));
      const stayReports = resolveStayAtHomeTasks(staySquad);

      if (curPhase === 'morning') {
        GameState.phase = 'afternoon';
        GameState.phaseMinutesLeft = PHASE_TOTAL_MINUTES;
        GameState.phaseOutIds = [];
        addEnclaveLog(`🌇 上午結束，進入下午時段（13:00-17:00，剩餘 ${formatMinutesText(PHASE_TOTAL_MINUTES)}）。`, 'text-orange-300 font-bold');
      } else {
        GameState.phase = 'night';
        GameState.nightStep = 'rest';
        GameState.phaseMinutesLeft = 0;
        GameState.phaseOutIds = [];
        addEnclaveLog(`🌙 下午結束，進入夜間休整與命運考驗。`, 'text-red-300 font-bold');
      }

      switchScreen('enclave');
      renderEnclaveScreen();
      saveGame(options.reason || (curPhase === 'morning' ? 'advance_to_afternoon' : 'advance_to_night'));

      if (stayReports.length > 0) {
        renderOutcomeOnlyModal({
          title: `📋 ${curLabel}結束：留守內政結算報告（產出減半取整）`,
          lines: stayReports,
          onContinue: () => closeModal()
        });
      }
    }

    function halveStayOutput(val) {
      return Math.max(0, Math.floor((Number(val) || 0) / 2));
    }

    // 結算所有留守成員的六大內政任務（包 C：每時段結算一次，產出減半取整）
    function resolveStayAtHomeTasks(staySquadOverride = null) {
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const phaseOutIds = Array.isArray(GameState.phaseOutIds) ? GameState.phaseOutIds : [];
      const staySquad = Array.isArray(staySquadOverride)
        ? staySquadOverride
        : activeSurvivors.filter(s => !phaseOutIds.includes(s.id));
      const reports = [];
      if (staySquad.length === 0) return reports;

      const phaseLabel = getPhaseLabel(GameState.phase);
      staySquad.forEach(actor => {
        const task = GameState.stayAssignments[actor.id] || 'barricade';
        recordMilestone(actor, 'stayWorkCount', 1);
        triggerPresentStressRelief(actor, 'stay_work', '忠實完成留守內政工作');

        if (task === 'barricade') {
          const roll = drawSurvivorMove(getEffectiveStat(actor, 'survival'), actor);
          const mechBonus = (actor.pastId === 'mechanic' && actor.pastRevealed) ? 1 : 0;
          if (roll.result === 'triumph') {
            const defGain = halveStayOutput(3 + mechBonus);
            const gearGain = halveStayOutput(1);
            GameState.enclave.defense += defGain;
            GameState.enclave.gearPoints += gearGain;
            GameState.enclave.threatLevel = Math.max(1, GameState.enclave.threatLevel - 1);
            triggerPresentStressRelief(actor, 'barricade_win', '成功構築堅固防線');
            const msg = `🔨 ${actor.name}【加固圍籬：大成功】據點防禦 +${defGain}${gearGain > 0 ? `、零件 +${gearGain} Gear` : ''}，周邊威脅 -1（時段減半結算）！`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-emerald-400');
            reports.push(msg);
          } else if (roll.result === 'edge') {
            const defGain = halveStayOutput(2 + mechBonus);
            GameState.enclave.defense += defGain;
            const msg = `🔨 ${actor.name}【加固圍籬：險勝】據點防禦 +${defGain}（時段減半結算）。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-amber-300');
            reports.push(msg);
          } else {
            const msg = `🔨 ${actor.name}【加固圍籬：失手】手邊建材不足，進度緩慢（防禦 +0，未驚動屍群）。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-gray-400');
            reports.push(msg);
          }
        } else if (task === 'forage_water') {
          const roll = drawSurvivorMove(getEffectiveStat(actor, 'survival'), actor);
          if (roll.result === 'triumph') {
            const foodGain = halveStayOutput(2);
            const waterGain = halveStayOutput(3);
            GameState.enclave.food += foodGain;
            GameState.enclave.water += waterGain;
            const msg = `💧 ${actor.name}【雨水收集與採集：大成功】食物 +${foodGain}、飲水 +${waterGain}（時段減半結算）！`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-emerald-400');
            reports.push(msg);
          } else if (roll.result === 'edge') {
            const foodGain = halveStayOutput(1);
            const waterGain = halveStayOutput(2);
            GameState.enclave.food += foodGain;
            GameState.enclave.water += waterGain;
            const msg = `💧 ${actor.name}【雨水收集與採集：險勝】食物 +${foodGain}、飲水 +${waterGain}（時段減半結算）。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-sky-300');
            reports.push(msg);
          } else {
            const waterGain = halveStayOutput(1);
            GameState.enclave.water += waterGain;
            const msg = `💧 ${actor.name}【雨水收集與採集：失手】僅接獲少量雨水（飲水 +${waterGain}，時段減半結算）。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-gray-400');
            reports.push(msg);
          }
        } else if (task === 'lookout') {
          recordMilestone(actor, 'lookoutCount', 1);
          const roll = drawSurvivorMove(getEffectiveStat(actor, 'steel'), actor);
          triggerPresentStressRelief(actor, 'lookout', '執行高處警戒崗位');
          if (roll.result === 'triumph' || roll.result === 'edge') {
            GameState.enclave.threatLevel = Math.max(1, GameState.enclave.threatLevel - 1);
            GameState.tonightFatePreview = peekNextFateCard();
            const msg = `🔭 ${actor.name}【高處警戒：成功】周邊威脅 -1，並提前預覽今晚命運【${GameState.tonightFatePreview.type}】！`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-sky-300');
            reports.push(msg);
          } else {
            const msg = `🔭 ${actor.name}【高處警戒：失手】濃霧遮蔽視線，未能獲得有效預警。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-gray-400');
            reports.push(msg);
          }
        } else if (task === 'camp_work') {
          recordMilestone(actor, 'cookCount', 1);
          const roll = drawSurvivorMove(getEffectiveStat(actor, 'survival'), actor);
          triggerPresentStressRelief(actor, 'cook', '烹飪熱食與營地修補');
          if (roll.result === 'triumph' || roll.result === 'edge') {
            activeSurvivors.forEach(s => { s.stress = Math.max(0, s.stress - 1); });
            const brokenVeh = GameState.vehicles.find(v => v.broken);
            if (brokenVeh) {
              brokenVeh.broken = false;
              const msg = `🍲 ${actor.name}【烹飪與修補：成功】全員壓力 -1，並順手修好了「${brokenVeh.name}」！`;
              addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-emerald-400');
              reports.push(msg);
            } else {
              const msg = `🍲 ${actor.name}【烹飪與修補：成功】煮出熱食使全員壓力 -1！`;
              addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-emerald-400');
              reports.push(msg);
            }
          } else {
            const msg = `🍲 ${actor.name}【烹飪與修補：失手】爐火受潮未能煮成熱食，效果有限。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-gray-400');
            reports.push(msg);
          }
        } else if (task === 'open_up') {
          recordMilestone(actor, 'openUpCount', 1);
          const roll = drawSurvivorMove(getEffectiveStat(actor, 'soul'), actor);
          if (roll.result === 'triumph' || roll.result === 'edge') {
            activeSurvivors.forEach(s => {
              if (!s.traumas.some(t => t.id === 'cold')) s.stress = Math.max(0, s.stress - 1);
            });
            triggerPresentStressRelief(actor, 'open_up', '深度談心安撫同伴');
            const hero = GameState.survivors[0];
            let revealNote = '';
            if (hero && !hero.pastRevealed) {
              hero.pastRevealed = true;
              revealNote = `並揭露了 ${hero.name} 的機密檔案「${hero.pastInfo.name}」！`;
              addEnclaveLog(`📜 【揭露機密檔案】${hero.name} 在談心中揭露了過去「${hero.pastInfo.name}」的身分，永久獲得職業被動！`, 'text-amber-300 font-bold');
            }
            const msg = `💬 ${actor.name}【談心療傷：成功】全員壓力 -1${revealNote ? `，${revealNote}` : '！'}`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-sky-300');
            reports.push(msg);
          } else {
            const msg = `💬 ${actor.name}【談心療傷：失手】氣氛沉重難以打開心扉，未能降低壓力。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-gray-400');
            reports.push(msg);
          }
        } else if (task === 'advantage') {
          const availAdvId = GameState.enclave.advantages.find(id => ADVANTAGES_DB[id] && !ADVANTAGES_DB[id].exhausted);
          const adv = availAdvId ? ADVANTAGES_DB[availAdvId] : null;
          if (!adv) {
            const msg = `⚙️ ${actor.name}【操作據點設施】目前據點內已無尚未耗盡的可用設施。`;
            addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-gray-400');
            reports.push(msg);
          } else {
            const roll = drawSurvivorMove(getEffectiveStat(actor, 'survival'), actor);
            if (roll.result === 'triumph' || roll.result === 'edge') {
              let effectDesc = '';
              if (adv.id === 'fences') {
                const g = halveStayOutput(3);
                GameState.enclave.defense += g;
                effectDesc = `全面檢修鐵網，據點防禦 +${g}`;
              } else if (adv.id === 'armory') {
                activeSurvivors.forEach(s => { s.armedBuff = true; });
                effectDesc = '配發制式彈藥，全員獲得武裝火力加成（狠勁 +1）';
              } else if (adv.id === 'infirmary') {
                const g = halveStayOutput(2);
                activeSurvivors.forEach(s => { s.stress = Math.max(0, s.stress - g); });
                effectDesc = `進行全員健檢與包紮，全員壓力 -${g}`;
              } else if (adv.id === 'garage') {
                const g = halveStayOutput(2);
                GameState.vehicles.forEach(v => { v.broken = false; });
                GameState.enclave.fuel += g;
                effectDesc = `修復所有受損載具並抽出備用汽油 +${g} 桶`;
              } else if (adv.id === 'cafeteria') {
                const sg = halveStayOutput(2);
                const fg = halveStayOutput(2);
                activeSurvivors.forEach(s => { s.stress = Math.max(0, s.stress - sg); });
                GameState.enclave.food += fg;
                effectDesc = `啟用大型廚房烹煮熱食，全員壓力 -${sg} 且整理出食物 +${fg}`;
              } else if (adv.id === 'quarantine') {
                const g = halveStayOutput(2);
                GameState.enclave.threatLevel = Math.max(1, GameState.enclave.threatLevel - g);
                effectDesc = `強化隔離檢疫緩衝區，周邊威脅 -${g}`;
              } else if (adv.id === 'generators') {
                const g = halveStayOutput(3);
                GameState.enclave.defense += g;
                effectDesc = `重啟高壓探照燈與電網，據點防禦 +${g}`;
              } else if (adv.id === 'helicopter') {
                const fg = halveStayOutput(3);
                const mg = halveStayOutput(2);
                GameState.enclave.food += fg;
                GameState.enclave.meds += mg;
                effectDesc = `低空偵察空投點並帶回物資（食物 +${fg}、藥品 +${mg}）`;
              }
              if (roll.result === 'edge') adv.exhausted = true;
              const msg = `⚙️ ${actor.name} 啟動【${adv.icon} ${adv.name}】！${effectDesc}（時段減半結算）${roll.result === 'edge' ? '（設施暫時耗盡）' : ''}。`;
              addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-emerald-400');
              reports.push(msg);
            } else {
              adv.exhausted = true;
              const msg = `💥 ${actor.name} 操作【${adv.icon} ${adv.name}】時發生過載故障並耗盡！`;
              addEnclaveLog(`[${phaseLabel}留守] ${msg}`, 'text-red-400');
              reports.push(msg);
            }
          }
        }
      });

      activeSurvivors.forEach(s => recordMilestone(s, 'maxDefense', GameState.enclave.defense, true));
      return reports;
    }

    // 渲染分頁 2：裝備倉庫與車庫 (Equipment & Garage)
    function renderEquipmentTab() {
      const box = document.getElementById('enclaveTabEquip');
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const gearPts = GameState.enclave.gearPoints;

      box.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <!-- 左側：成員裝備分配與車庫 -->
          <div class="lg:col-span-6 space-y-4">
            <div class="dark-panel rounded-xl p-4 space-y-3">
              <div class="flex items-center justify-between border-b border-gray-800 pb-2">
                <h3 class="text-sm font-black text-emerald-400">🛡️ 倖存者個人裝備分配</h3>
                <span class="text-xs font-mono-tech text-gray-400">可用零件：${gearPts} Gear</span>
              </div>
              <div class="space-y-2.5">
                ${activeSurvivors.map(s => {
                  const armItem = s.equip && s.equip.armor ? EQUIPMENT_CATALOG[s.equip.armor] : null;
                  const canRepairArmor = armItem && (armItem.maxDurability || 1) > 1 && (s.equip.armorHp || 1) < armItem.maxDurability;
                  return `
                  <div class="bg-[#11161e] border border-gray-800 rounded-lg p-3 space-y-2">
                    <div class="flex items-center justify-between">
                      <div class="font-bold text-sm text-white">${s.name} <span class="text-xs text-gray-400">(${s.role})</span></div>
                      ${canRepairArmor ? `
                        <button data-repair-armor-pc="${s.id}" class="btn-repair-armor px-2.5 py-1 rounded bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-[11px] transition">
                          🔧 修補防刺背心 (1 Gear)
                        </button>
                      ` : ''}
                    </div>
                    <div class="grid grid-cols-3 gap-2 text-xs">
                      ${['weapon', 'armor', 'utility'].map(slot => {
                        const slotLabel = slot === 'weapon' ? '🗡️ 主武器' : slot === 'armor' ? '🛡️ 擋咬護具' : '🎒 戰術配件';
                        const curId = s.equip ? s.equip[slot] : null;
                        const availInBag = GameState.inventoryGear.filter(id => EQUIPMENT_CATALOG[id] && EQUIPMENT_CATALOG[id].slot === slot);
                        return `
                          <div>
                            <div class="text-[10px] text-gray-400 mb-1">${slotLabel}</div>
                            <select data-pc="${s.id}" data-slot="${slot}" class="equip-assign-sel w-full p-1.5 rounded bg-[#0a0d12] border border-gray-700 text-xs text-white">
                              <option value="">-- 無 --</option>
                              ${curId ? `<option value="${curId}" selected>${EQUIPMENT_CATALOG[curId].name}</option>` : ''}
                              ${availInBag.map((itemId, idx) => `<option value="${itemId}::${idx}">${EQUIPMENT_CATALOG[itemId].name}</option>`).join('')}
                            </select>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                `;
                }).join('')}
              </div>
            </div>

            <!-- 據點車庫與交通工具 -->
            <div class="dark-panel rounded-xl p-4 space-y-3">
              <div class="flex items-center justify-between border-b border-gray-800 pb-2">
                <h3 class="text-sm font-black text-sky-400">🚗 據點車庫與交通工具（汽油：${GameState.enclave.fuel} 桶）</h3>
              </div>
              <div class="space-y-2">
                ${GameState.vehicles.map(v => `
                  <div class="bg-[#11161e] border ${v.broken ? 'border-red-700' : 'border-sky-800/70'} rounded-lg p-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div class="font-black text-white">${v.name} ${v.broken ? '<span class="text-red-400">[抛錨受損]</span>' : '<span class="text-emerald-400">[車況良好]</span>'}</div>
                      <div class="text-gray-400 mt-0.5">${v.desc}</div>
                    </div>
                    ${v.broken ? `
                      <button data-fix-veh="${v.id}" class="btn-fix-veh px-3 py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white font-bold shrink-0">
                        修復 (2 Gear)
                      </button>
                    ` : ''}
                  </div>
                `).join('')}

                ${GameState.wreckedVehicles.map(wv => `
                  <div class="bg-[#0e1116] border border-dashed border-gray-700 rounded-lg p-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div class="font-bold text-gray-300">🔧 路邊報廢車輛：${wv.name}</div>
                      <div class="text-gray-500 mt-0.5">${wv.desc}</div>
                    </div>
                    <button data-salvage-veh="${wv.id}" class="btn-salvage-veh px-3 py-1.5 rounded bg-purple-800 hover:bg-purple-700 text-white font-bold shrink-0">
                      修復納編 (${wv.repairCost} Gear)
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- 右側：工坊打造與倉庫庫存 -->
          <div class="lg:col-span-6 space-y-4">
            <div class="dark-panel rounded-xl p-4 space-y-3">
              <div class="flex items-center justify-between border-b border-gray-800 pb-2">
                <h3 class="text-sm font-black text-purple-300">⚒️ 據點工坊打造（消耗零件 Gear）</h3>
                <span class="text-xs text-gray-400">倉庫未裝備庫存：${GameState.inventoryGear.length} 件</span>
              </div>
              <div class="grid grid-cols-1 gap-2">
                ${Object.values(EQUIPMENT_CATALOG).filter(item => item.costGear < 99).map(item => {
                  const hasTag = hasCraftTag(item.craftTag);
                  const tagMeta = item.craftTag && CRAFT_TAGS[item.craftTag] ? CRAFT_TAGS[item.craftTag] : null;
                  const canAfford = gearPts >= item.costGear && hasTag;
                  const slotTag = item.slot === 'weapon' ? '主武器' : item.slot === 'armor' ? '擋咬護具' : '戰術配件';
                  const btnText = !hasTag ? `需要：${tagMeta ? tagMeta.name : item.craftTag}` : `打造 (${item.costGear} Gear)`;
                  return `
                    <div class="bg-[#11161e] border border-gray-800 rounded-lg p-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="font-black text-white">${item.name}</span>
                          <span class="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-300">${slotTag}</span>
                        </div>
                        <p class="text-gray-400 mt-1 leading-relaxed">${item.desc}</p>
                      </div>
                      <button data-craft-id="${item.id}" ${canAfford ? '' : 'disabled'}
                        class="btn-craft-item px-3 py-2 rounded-lg font-bold shrink-0 transition ${canAfford ? 'bg-purple-800 hover:bg-purple-700 text-white' : 'bg-zinc-900 text-zinc-600 cursor-not-allowed'}">
                        ${btnText}
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      // 綁定裝備分配下拉選單事件
      box.querySelectorAll('.equip-assign-sel').forEach(sel => {
        sel.onchange = () => {
          SoundFX.click();
          const pc = GameState.survivors.find(s => s.id === sel.dataset.pc);
          const slot = sel.dataset.slot;
          if (!pc) return;
          ensureSurvivorFields(pc);

          const oldItem = pc.equip[slot];
          if (oldItem) {
            GameState.inventoryGear.push(oldItem);
            pc.equip[slot] = null;
            if (slot === 'armor') pc.equip.armorHp = 0;
          }

          if (sel.value) {
            const newId = sel.value.split('::')[0];
            const bagIdx = GameState.inventoryGear.indexOf(newId);
            if (bagIdx !== -1) {
              GameState.inventoryGear.splice(bagIdx, 1);
              pc.equip[slot] = newId;
              if (slot === 'armor' && EQUIPMENT_CATALOG[newId]) {
                pc.equip.armorHp = EQUIPMENT_CATALOG[newId].maxDurability || 1;
              }
            }
          }
          renderEnclaveScreen();
        };
      });

      // 綁定打造裝備事件
      box.querySelectorAll('.btn-craft-item').forEach(btn => {
        btn.onclick = () => {
          const item = EQUIPMENT_CATALOG[btn.dataset.craftId];
          if (!item || GameState.enclave.gearPoints < item.costGear || !hasCraftTag(item.craftTag)) return;
          SoundFX.click();
          GameState.enclave.gearPoints -= item.costGear;
          GameState.inventoryGear.push(item.id);
          addEnclaveLog(`⚒️ 消耗 ${item.costGear} Gear 打造了「${item.name}」並放入倉庫。`, 'text-purple-300');
          renderEnclaveScreen();
        };
      });

      // 綁定修補受損防刺背心事件
      box.querySelectorAll('.btn-repair-armor').forEach(btn => {
        btn.onclick = () => {
          if (GameState.enclave.gearPoints < 1) return;
          const pc = GameState.survivors.find(s => s.id === btn.dataset.repairArmorPc);
          if (!pc || !pc.equip || !pc.equip.armor) return;
          const armInfo = EQUIPMENT_CATALOG[pc.equip.armor];
          SoundFX.click();
          GameState.enclave.gearPoints -= 1;
          pc.equip.armorHp = armInfo.maxDurability || 2;
          addEnclaveLog(`🔧 消耗 1 Gear 為 ${pc.name} 修補好了「${armInfo.name}」（耐久恢復 ${pc.equip.armorHp}/${armInfo.maxDurability}）。`, 'text-emerald-400');
          renderEnclaveScreen();
        };
      });

      // 綁定修復受損載具事件
      box.querySelectorAll('.btn-fix-veh').forEach(btn => {
        btn.onclick = () => {
          if (GameState.enclave.gearPoints < 2) return;
          const veh = GameState.vehicles.find(v => v.id === btn.dataset.fixVeh);
          if (!veh) return;
          SoundFX.click();
          GameState.enclave.gearPoints -= 2;
          veh.broken = false;
          addEnclaveLog(`🔧 消耗 2 Gear 修復了「${veh.name}」，隨時可以再次上路！`, 'text-emerald-400');
          renderEnclaveScreen();
        };
      });

      // 綁定修復路邊報廢車輛納編事件
      box.querySelectorAll('.btn-salvage-veh').forEach(btn => {
        btn.onclick = () => {
          const idx = GameState.wreckedVehicles.findIndex(v => v.id === btn.dataset.salvageVeh);
          if (idx === -1) return;
          const wv = GameState.wreckedVehicles[idx];
          if (GameState.enclave.gearPoints < wv.repairCost) return;
          SoundFX.triumph();
          GameState.enclave.gearPoints -= wv.repairCost;
          GameState.wreckedVehicles.splice(idx, 1);
          GameState.vehicles.push({ id: `veh_${Date.now()}`, ...VEHICLE_SPECS[wv.type], broken: false });
          addEnclaveLog(`🚐 消耗 ${wv.repairCost} Gear 修復並納編了「${wv.name}」！`, 'text-amber-300 font-bold');
          renderEnclaveScreen();
        };
      });
    }

    // 渲染分頁 3：Present 16 張轉職圖鑑與個人化角色裝備（【Backlog v3 項目 5】每位角色獨立解鎖與追蹤）
    function renderPresentTab() {
      const box = document.getElementById('enclaveTabPresent');
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      if (!activeSurvivors.some(s => s.id === GameState.selectedPresentPcId)) {
        GameState.selectedPresentPcId = activeSurvivors[0] ? activeSurvivors[0].id : 'hero';
      }
      const targetPc = ensureSurvivorFields(activeSurvivors.find(s => s.id === GameState.selectedPresentPcId) || activeSurvivors[0]);
      const pcUnlocked = targetPc.unlockedPresents || [];

      box.innerHTML = `
        <div class="dark-panel rounded-xl p-4 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
            <div>
              <h3 class="text-base font-black text-amber-400">🃏 Present（現在身分）個人化 16 張轉職牌組與清壓圖鑑</h3>
              <p class="text-xs text-gray-400 mt-0.5">每位倖存者各自累積行為里程碑並獨立覺醒專屬身分！切換下方成員頁籤檢視各自解鎖進度。</p>
            </div>
            <span class="text-xs font-mono-tech bg-amber-950/70 border border-amber-700 px-2.5 py-1 rounded text-amber-300">
              ${targetPc.name} 已解鎖：${pcUnlocked.length} / 16 張
            </span>
          </div>

          <!-- 成員個人切換頁籤 -->
          <div class="flex flex-wrap items-center gap-2">
            ${activeSurvivors.map(s => {
              ensureSurvivorFields(s);
              const isSel = s.id === targetPc.id;
              const curPres = s.presentId ? PRESENT_CARDS.find(x => x.id === s.presentId) : null;
              return `
                <button data-select-pres-pc="${s.id}" class="btn-select-pres-pc px-3 py-2 rounded-lg text-xs font-bold border transition ${isSel ? 'bg-amber-800 text-white border-amber-400' : 'bg-[#121720] text-gray-300 border-gray-700 hover:border-gray-500'}">
                  👤 ${s.name}（已解鎖 ${s.unlockedPresents.length}/16${curPres ? `｜裝配：${curPres.name}` : ''}）
                </button>
              `;
            }).join('')}
          </div>

          <!-- 為當前檢視的角色指派其個人已解鎖的 Present -->
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#141a23] p-3 rounded-lg border border-amber-700/50">
            <div>
              <span class="font-black text-white text-sm">${targetPc.name}</span>
              <span class="text-gray-400 ml-2">當前啟用身分卡（僅能從該角色自己解鎖的卡片中選擇）：</span>
            </div>
            <select data-pres-pc="${targetPc.id}" class="present-assign-sel p-2 rounded bg-[#0a0d12] border border-amber-600 text-xs text-amber-200 font-bold">
              <option value="">-- 尚未裝配 Present --</option>
              ${pcUnlocked.map(pid => {
                const p = PRESENT_CARDS.find(x => x.id === pid);
                return `<option value="${pid}" ${targetPc.presentId === pid ? 'selected' : ''}>${p.name} (${p.en}) — ${p.effect}</option>`;
              }).join('')}
            </select>
          </div>

          <!-- 16 張 Present 完整卡片網格（顯示該角色的個人解鎖狀態） -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            ${PRESENT_CARDS.map(p => {
              const unlocked = pcUnlocked.includes(p.id);
              const equipped = targetPc.presentId === p.id;
              return `
                <div class="rounded-xl p-3 border text-xs flex flex-col justify-between gap-2 ${equipped ? 'dossier-card ring-2 ring-red-600' : unlocked ? 'dossier-card' : 'dossier-sealed opacity-85'}">
                  <div>
                    <div class="flex items-center justify-between">
                      <span class="text-[10px] font-bold ${unlocked ? 'text-stone-700' : 'text-amber-400'}">${p.cat}</span>
                      <span class="font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${equipped ? 'bg-emerald-800 text-white' : unlocked ? 'bg-red-800 text-white' : 'bg-black/50 text-gray-400'}">
                        ${equipped ? '裝配中' : unlocked ? '已覺醒' : '未解鎖'}
                      </span>
                    </div>
                    <div class="font-black text-base mt-1 ${unlocked ? 'text-stone-950' : 'text-gray-200'}">${p.name} <span class="text-xs font-normal">${p.en}</span></div>
                    <p class="mt-1.5 leading-relaxed ${unlocked ? 'text-stone-900 font-medium' : 'text-gray-300'}">${p.effect}</p>
                  </div>
                  <div class="pt-1.5 border-t ${unlocked ? 'border-stone-500/40 text-stone-800' : 'border-gray-700 text-gray-400'} text-[11px]">
                    <strong>個人解鎖條件：</strong>${p.unlockDesc}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      box.querySelectorAll('.btn-select-pres-pc').forEach(btn => {
        btn.onclick = () => {
          SoundFX.click();
          GameState.selectedPresentPcId = btn.dataset.selectPresPc;
          renderPresentTab();
        };
      });

      box.querySelectorAll('.present-assign-sel').forEach(sel => {
        sel.onchange = () => {
          SoundFX.click();
          const pc = GameState.survivors.find(s => s.id === sel.dataset.presPc);
          if (pc) pc.presentId = sel.value || null;
          renderEnclaveScreen();
        };
      });
    }


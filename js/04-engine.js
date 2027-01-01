    // ============================================================================
    // 4. ZOMBIE WORLD 抽牌引擎 (Survivor Deck & Bite Deck)
    // ============================================================================
    function shuffleArray(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function initBiteDeck() {
      // 5 Safe, 4 More Zombies, 4 Something Breaks, 1 Escalation, 1 Bite
      const cards = [
        ...Array(5).fill({ type: 'safe',   label: '安全 (Safe)',           color: 'emerald', desc: '驚險避開屍爪，安然無恙！' }),
        ...Array(4).fill({ type: 'more',   label: '更多喪屍 (More Zombies)', color: 'amber',   desc: '聲響引來更多喪屍圍攏，屍群規模升級！' }),
        ...Array(4).fill({ type: 'breaks', label: '東西壞了 (Something Breaks)', color: 'orange', desc: '裝備受損或環境掩體崩塌！' }),
        { type: 'escalation', label: '局勢惡化 (Escalation)', color: 'red', desc: '情況急轉直下，承受巨大心理壓力！' },
        { type: 'bite',       label: '咬傷 (BITE!)',          color: 'blood', desc: '冰冷的利齒刺穿皮膚——死亡已成定局（進入臨終壯舉）！' }
      ];
      GameState.biteDeck = shuffleArray(cards);
      updateHUD();
    }

    // 效果訊息直接保留，此處寫入稽核行
    function drawFromBiteDeck() {
      if (GameState.biteDeck.length === 0) initBiteDeck();
      const card = GameState.biteDeck.pop();
      const remText = `${GameState.biteDeck.length}/15`;
      if (typeof addEnclaveLog === 'function') {
        if (card.type === 'bite') {
          addEnclaveLog(`🦷 咬傷牌庫抽牌：【${card.label}】（牌庫已重新洗牌，剩餘 15/15）`, 'text-red-500 font-bold');
        } else {
          addEnclaveLog(`🦷 咬傷牌庫抽牌：【${card.label}】（剩餘 ${remText}）`, 'text-amber-300 font-mono-tech');
        }
      }
      if (card.type === 'bite') {
        SoundFX.biteAlert();
        // 規則書 p.18: 抽到 Bite 卡後立刻將所有 15 張重洗
        initBiteDeck();
      } else {
        SoundFX.cardFlip();
        updateHUD();
      }
      return card;
    }

    // Survivor Deck: 11張，每次判定後完整重洗
    function drawSurvivorMove(numCards, actor, canAutoPush = true) {
      const deck = shuffleArray([
        ...Array(6).fill('miss'),
        ...Array(3).fill('edge'),
        'triumph',
        'opportunity'
      ]);

      let drawn = [];
      let isZeroRule = false;
      if (numCards <= 0) {
        // 規則書 p.9: 若因減值變成抽 0 張或以下，改抽 2 張取最差
        drawn = [deck[0], deck[1]];
        isZeroRule = true;
      } else {
        const count = Math.min(numCards, deck.length);
        drawn = deck.slice(0, count);
      }

      // 評估最佳/最差結果
      const rank = { triumph: 4, edge: 3, opportunity: 2, miss: 1 };
      let best = isZeroRule
        ? (rank[drawn[0]] < rank[drawn[1]] ? drawn[0] : drawn[1])
        : drawn.reduce((a, b) => (rank[a] >= rank[b] ? a : b), 'miss');

      let pushed = false;
      // 【v2 壓力曲線調整】僅當壓力 <= 2 時才自動消耗 1 壓力將 Opportunity 升級為 Triumph，避免無端推向創傷邊緣
      if (best === 'opportunity') {
        if (canAutoPush && actor && actor.stress <= 2) {
          actor.stress += 1;
          best = 'triumph';
          pushed = true;
        } else {
          best = 'miss'; // 未推動則視為 Miss
        }
      }

      if (best === 'triumph') SoundFX.triumph();
      else if (best === 'miss') SoundFX.miss();
      else SoundFX.cardFlip();

      return { result: best, drawn, pushed };
    }

    // 計算角色有效屬性（含創傷、Present 與裝備加成）
    function getEffectiveStat(pc, statKey) {
      let val = pc.stats[statKey] || 1;
      // 【臨終壯舉】已遭咬傷者在斷氣前腎上腺素燃燒，全屬性 +2！
      if (pc.bitten) val += 2;
      pc.traumas.forEach(t => {
        if (t.mod && t.mod[statKey]) val += t.mod[statKey];
      });
      if (pc.presentId) {
        const pres = PRESENT_CARDS.find(p => p.id === pc.presentId);
        if (pres && pres.statMod && pres.statMod[statKey]) val += pres.statMod[statKey];
      }
      if (statKey === 'savagery') {
        if (pc.armedBuff) val += 1;
        if (pc.equip && pc.equip.weapon && EQUIPMENT_CATALOG[pc.equip.weapon]) {
          val += EQUIPMENT_CATALOG[pc.equip.weapon].fightBonus || 0;
        }
      }
      if (statKey === 'steel') {
        if (pc.equip && pc.equip.armor && EQUIPMENT_CATALOG[pc.equip.armor]) {
          val += EQUIPMENT_CATALOG[pc.equip.armor].steelBonus || 0;
        }
      }
      return Math.max(0, val);
    }

    // 計算個人負重上限 (kg)：基礎 8kg + 登山包 +6kg + 求生有效值 >= 3 者 +2kg
    function getMemberCarryKg(pc) {
      if (!pc) return 8;
      const base = 8;
      const bagBonus = (pc.equip && pc.equip.utility === 'backpack') ? (EQUIPMENT_CATALOG.backpack.carryBonus || 6) : 0;
      const survivalBonus = getEffectiveStat(pc, 'survival') >= 3 ? 2 : 0;
      return base + bagBonus + survivalBonus;
    }

    // 計算小隊總負重上限 (kg)：成員負重總和 + 完好載具 carry
    function getSquadCarryKg(squad, vehicle = null) {
      const membersKg = (squad || []).reduce((sum, s) => sum + getMemberCarryKg(s), 0);
      const vehCarry = (vehicle && !vehicle.broken)
        ? ((typeof VEHICLE_SPECS !== 'undefined' && vehicle.type && VEHICLE_SPECS[vehicle.type]) ? VEHICLE_SPECS[vehicle.type].carry : (vehicle.carry || 0))
        : 0;
      return Math.round((membersKg + vehCarry) * 10) / 10;
    }

    // 計算戰利品目前總重 (kg)
    function getCurrentCarryKg(loot) {
      if (!loot) return 0;
      const kg =
        (loot.food || 0) * RESOURCE_WEIGHTS.food +
        (loot.water || 0) * RESOURCE_WEIGHTS.water +
        (loot.meds || 0) * RESOURCE_WEIGHTS.meds +
        (loot.fuel || 0) * RESOURCE_WEIGHTS.fuel +
        (loot.defense || 0) * RESOURCE_WEIGHTS.defense;
      return Math.round(kg * 10) / 10;
    }

    function getTotalEnclaveDefense() {
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const staySquad = GameState.screen === 'expedition' && GameState.expedition
        ? activeSurvivors.filter(s => !GameState.expedition.squad.some(m => m.id === s.id))
        : activeSurvivors;
      const armorDef = staySquad.reduce((sum, s) => {
        const arm = s.equip && s.equip.armor ? EQUIPMENT_CATALOG[s.equip.armor] : null;
        return sum + (arm && arm.enclaveDefBonus ? arm.enclaveDefBonus : 0);
      }, 0);
      return GameState.enclave.defense + armorDef;
    }

    // 包 C：時間時段與遠征耗時常數與計算函式
    const PHASE_TOTAL_MINUTES = 240;
    const STREET_ENCOUNTER_MINUTES = 15;

    function getPhaseLabel(phase) {
      if (phase === 'afternoon') return '下午';
      if (phase === 'night') return '夜晚';
      return '上午';
    }

    function formatMinutesText(mins) {
      const m = Math.max(0, Math.round(mins || 0));
      const h = Math.floor(m / 60);
      const r = m % 60;
      if (h > 0 && r > 0) return `${h} 小時 ${r} 分`;
      if (h > 0) return `${h} 小時`;
      return `${r} 分`;
    }

    function getVehicleTimeMultiplier(vehicle) {
      if (!vehicle || vehicle.broken) return 1;
      const spec = (typeof VEHICLE_SPECS === 'object' && vehicle.type && VEHICLE_SPECS[vehicle.type]) ? VEHICLE_SPECS[vehicle.type] : null;
      if (spec && typeof spec.timeMult === 'number') return spec.timeMult;
      if (typeof vehicle.timeMult === 'number') return vehicle.timeMult;
      return 1;
    }

    function calcRoundTripMinutes(distMeters, vehicle = null) {
      const d = Math.max(0, Number(distMeters) || 0);
      return Math.round((d / 25) * getVehicleTimeMultiplier(vehicle));
    }

    function calcScavengeRoundMinutes(loc, pool = null) {
      if (!loc || !loc.pool) return 30;
      const initTotal = (loc.pool.food || 0) + (loc.pool.water || 0) + (loc.pool.meds || 0) + (loc.pool.fuel || 0);
      if (initTotal <= 0) return 30;
      const curPool = pool || (GameState.locationPools && GameState.locationPools[loc.id]) || loc.pool;
      const curTotal = (curPool.food || 0) + (curPool.water || 0) + (curPool.meds || 0) + (curPool.fuel || 0);
      const remainRatio = Math.max(0, Math.min(1, curTotal / initTotal));
      return Math.round(30 * (1 + (1 - remainRatio)));
    }

    function estimateLocationExpeditionMinutes(loc, vehicle = null) {
      const pool = (GameState.locationPools && GameState.locationPools[loc.id]) ? GameState.locationPools[loc.id] : loc.pool;
      const roundTrip = calcRoundTripMinutes(loc.dist || 1000, vehicle);
      const scavenge1 = calcScavengeRoundMinutes(loc, pool);
      const minTotal = roundTrip + scavenge1;
      const typicalTotal = roundTrip + scavenge1 * 3 + STREET_ENCOUNTER_MINUTES;
      return { roundTrip, scavenge1, minTotal, typicalTotal, total: minTotal };
    }

    function calcExpeditionActualMinutes(exp) {
      if (!exp) {
        return { travelMinutes: 0, scavengeMinutes: 0, encounterMinutes: 0, totalMinutes: 0 };
      }
      if (exp.plan && exp.plan.isRelocation) {
        return {
          travelMinutes: PHASE_TOTAL_MINUTES,
          scavengeMinutes: 0,
          encounterMinutes: 0,
          totalMinutes: PHASE_TOTAL_MINUTES
        };
      }
      const outDist = Math.max(0, exp.outboundDist || exp.totalDist || 0);
      const inDist = Math.max(0, outDist + (exp.inboundExtraDist || 0));
      const outMult = exp.outboundVehicleBroken ? 1 : getVehicleTimeMultiplier(exp.initialVehicleSpec);
      const inMult = (exp.vehicle && !exp.vehicle.broken) ? getVehicleTimeMultiplier(exp.vehicle) : 1;
      const travelMinutes = Math.round((outDist / 50) * outMult + (inDist / 50) * inMult);
      const scavengeMinutes = Math.max(0, Math.round(exp.scavengeMinutes || 0));
      const encounterMinutes = Math.max(0, (exp.streetEncounters || 0) * STREET_ENCOUNTER_MINUTES);
      return {
        travelMinutes,
        scavengeMinutes,
        encounterMinutes,
        totalMinutes: travelMinutes + scavengeMinutes + encounterMinutes
      };
    }

    // 施加壓力並處理 5 格滿額觸發 Trauma（含首次圖鑑教學彈窗與創傷雙面效果檢查）
    function applyStress(pc, amount, reasonText = '') {
      if (amount <= 0) return null;
      ensureSurvivorFields(pc);
      // 檢查「麻木」創傷免疫暴力/死亡壓力
      if (pc.traumas.some(t => t.id === 'deadened') && (reasonText.includes('戰鬥') || reasonText.includes('死亡'))) {
        addEnclaveLog(`🧊 ${pc.name} 因【麻木】創傷發作，面對血腥與死亡毫無波動（免疫壓力）！`, 'text-sky-300');
        return null;
      }
      // 檢查「魯莽 / 執著」創傷：踏入險境或承受危險時壓力不增反減！
      if (pc.traumas.some(t => t.id === 'reckless' || t.id === 'fixated') && reasonText.includes('戰鬥')) {
        pc.stress = Math.max(0, pc.stress - 1);
        appendExpLog(`🔥 ${pc.name} 因【${pc.traumas.find(t => t.id === 'reckless' || t.id === 'fixated').name}】創傷發作，狂熱興奮使壓力不增反減（-1 壓力）！`, 'text-amber-300 font-bold');
        return null;
      }

      pc.stress += amount;
      if (pc.stress >= 5) {
        pc.stress = 0;
        const available = TRAUMA_CARDS.filter(t => !pc.traumas.some(existing => existing.id === t.id));
        const newTrauma = available[Math.floor(Math.random() * available.length)] || TRAUMA_CARDS[0];
        pc.traumas.push(newTrauma);
        recordMilestone(pc, 'maxTraumaHeld', pc.traumas.length, true);

        addEnclaveLog(`⚠️ 【精神崩潰】${pc.name} 壓力滿 5 格，覺醒創傷「${newTrauma.name}」！（累計 ${pc.traumas.length}/4）`, 'text-red-400 font-bold');

        // 首次覺醒創傷圖鑑教學彈窗
        if (!GameState.traumaTutorialShown) {
          GameState.traumaTutorialShown = true;
          showTraumaAwakenModal(pc, newTrauma);
        }

        if (pc.traumas.length >= 4) {
          pc.broken = true;
          addEnclaveLog(`💀 ${pc.name} 累積滿 4 張創傷，徹底喪失理智脫離隊伍！`, 'text-red-500 font-black');
        }
        return newTrauma;
      }
      return null;
    }

    function showTraumaAwakenModal(pc, trauma) {
      if (GameState.expedition) GameState.expedition.paused = true;
      SoundFX.pauseChime();
      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-red-800 pb-3">
            <div>
              <span class="text-xs font-mono-tech text-red-400">TRAUMA AWAKENED // 創傷雙面刃圖鑑教學</span>
              <h3 class="text-xl font-black text-white mt-0.5">${pc.name} 壓力滿額（5/5）→ 覺醒【${trauma.name}】</h3>
            </div>
            <span class="stamp-red">${pc.traumas.length} / 4 創傷</span>
          </div>
          <div class="bg-[#11161d] border border-gray-700 rounded-lg p-3.5 text-xs text-gray-300 space-y-1.5">
            <p><strong class="text-amber-400">📖 規則說明：</strong>當角色壓力累積滿 5 格時，壓力槽會<strong>自動清空歸零</strong>，並永久獲得一張「創傷卡」。<strong>累計滿 4 張創傷</strong>角色將徹底失控離開隊伍（主角失控則 Game Over）。</p>
            <p><strong class="text-sky-400">⚖️ 雙面刃機制：</strong>創傷並非純粹負面，它同時帶來偏執的生存加成與專屬清壓觸發方式！</p>
          </div>
          <div class="dossier-card rounded-lg p-4 space-y-1.5">
            <div class="font-black text-lg text-stone-900">創傷卡：${trauma.name}</div>
            <div class="text-xs text-red-900 font-bold">${trauma.neg}</div>
            <div class="text-xs text-emerald-950 font-bold">${trauma.pos}</div>
          </div>
          <button id="btnCloseTraumaTut" class="w-full py-2.5 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold text-sm">
            我了解了，繼續求生 ➔
          </button>
        </div>
      `);
      document.getElementById('btnCloseTraumaTut').onclick = () => {
        if (!lockAndCloseModal()) return;
        if (GameState.expedition && isModalClosed()) GameState.expedition.paused = false;
      };
    }

    // 個人化紀錄里程碑並檢查該角色專屬 Present 解鎖
    function recordMilestone(pc, key, val = 1, isMax = false) {
      if (!pc) return;
      ensureSurvivorFields(pc);
      if (isMax) {
        pc.milestones[key] = Math.max(pc.milestones[key] || 0, val);
      } else {
        pc.milestones[key] = (pc.milestones[key] || 0) + val;
      }
      checkPresentUnlocksForPc(pc);
    }

    function checkPresentUnlocksForPc(pc) {
      if (!pc) return;
      ensureSurvivorFields(pc);
      let newlyUnlocked = [];
      PRESENT_CARDS.forEach(p => {
        // 同一張 Present 全隊只發一次（任一倖存者已解鎖該 id，其他人不再解鎖）
        const alreadyUnlockedByAny = GameState.survivors.some(s => s && s.unlockedPresents && s.unlockedPresents.includes(p.id));
        if (!alreadyUnlockedByAny && !pc.unlockedPresents.includes(p.id) && p.checkUnlock(pc.milestones)) {
          newlyUnlocked.push(p);
        }
      });
      // 每人同時最多解鎖 1 張新 Present（一次結算多張達標只發第一張，其餘下次結算再發）
      if (newlyUnlocked.length > 0) {
        const p = newlyUnlocked[0];
        pc.unlockedPresents.push(p.id);
        SoundFX.triumph();
        if (!pc.presentId) {
          pc.presentId = p.id;
          if (typeof addEnclaveLog === 'function') {
            addEnclaveLog(`🌟 ${pc.name} 覺醒身分【${p.name}】並自動裝配（可在 Present 分頁更換）`, 'text-amber-300 font-bold');
          }
        }
        const msg = `🌟 【${pc.name} 覺醒 Present！】解鎖個人專屬轉職卡「${p.name} (${p.en})」— ${p.effect}`;
        addEnclaveLog(msg, 'text-amber-300 font-black');
        if (GameState.screen === 'expedition') appendExpLog(msg, 'text-amber-300 font-black');
      }
      updateHUD();
    }

    // 壓力回復上限：新增 GameState.stressReliefToday 計數（每人），夜間結算開始時歸零。
    function relieveStress(pc, amount, reasonLabel = '') {
      if (!pc || pc.stress <= 0 || amount <= 0) return 0;
      if (!GameState.stressReliefToday) GameState.stressReliefToday = {};
      const currentRelief = GameState.stressReliefToday[pc.id] || 0;
      const allowed = Math.max(0, 2 - currentRelief);
      const amt = Math.min(amount, allowed);
      if (amt > 0) {
        pc.stress = Math.max(0, pc.stress - amt);
        GameState.stressReliefToday[pc.id] = currentRelief + amt;
        if (reasonLabel) {
          const logTxt = `✨ ${pc.name} ${reasonLabel}（-${amt} 壓力，今日累計回復 ${GameState.stressReliefToday[pc.id]}/2）`;
          if (GameState.screen === 'expedition') appendExpLog(logTxt, 'text-emerald-300 font-bold');
          else addEnclaveLog(logTxt, 'text-emerald-300 font-bold');
        }
      }
      return amt;
    }
    function triggerPresentStressRelief(pc, triggerType, reasonLabel) {
      if (!pc || !pc.presentId || pc.stress <= 0) return;
      const map = {
        scout: ['solo_scout', 'stealth'],
        lookout: ['lookout'],
        survivor: ['escaped_bite'],
        archivist: ['forage_triumph'],
        butcher: ['fight_win'],
        enforcer: ['enforce'],
        guardian: ['point_win', 'rescue'],
        cook: ['cook'],
        scientist: ['medical'],
        follower: ['stay_work'],
        mediator: ['open_up'],
        diplomat: ['trade'],
        visionary: ['relocate', 'barricade_win'],
        contrarian: ['safe_retreat'],
        tyrant: ['enforce'],
        prophet: ['open_up']
      };
      const validTriggers = map[pc.presentId] || [];
      if (validTriggers.includes(triggerType)) {
        const relief = pc.presentId === 'mediator' ? 2 : 1;
        pc.stress = Math.max(0, pc.stress - relief);
        const pres = PRESENT_CARDS.find(p => p.id === pc.presentId);
        const logTxt = `✨ 【Present：${pres.name}】${reasonLabel}，觸發專屬減壓（-${relief} 壓力）！`;
        if (GameState.screen === 'expedition') appendExpLog(logTxt, 'text-emerald-300 font-bold');
        else addEnclaveLog(logTxt, 'text-emerald-300 font-bold');
      }
    }


    // ============================================================================
    // 6. 像素風全自動橫向卷軸與智慧暫停引擎 (Pixel Art Auto Side-Scroller)
    // ============================================================================
    let canvasAnimId = null;
    let lastFrameTime = 0;

    function launchExpedition(plan) {
      const squad = GameState.survivors.filter(s => plan.squadIds.includes(s.id) && !s.broken);
      if (squad.length === 0) return;

      let vehicle = GameState.vehicles.find(v => v.id === plan.vehicleId && !v.broken) || null;
      if (vehicle) {
        const hasMechanicRevealed = squad.some(s => s.pastId === 'mechanic' && s.pastRevealed);
        const actualFuelCost = hasMechanicRevealed ? Math.max(1, Math.ceil(vehicle.fuelCost / 2)) : vehicle.fuelCost;
        if (GameState.enclave.fuel >= actualFuelCost) {
          GameState.enclave.fuel -= actualFuelCost;
        } else {
          appendExpLog(`⚠️ 汽油不足，改為徒步出發！`, 'text-amber-400');
          vehicle = null;
        }
      }

      if (!plan.lootStrategy) plan.lootStrategy = 'balanced';

      // 計算全隊總負重上限 (kg)：每人 8kg + 求生>=3者 +2kg + 登山包 +6kg + 載具載重
      const maxCarry = getSquadCarryKg(squad, vehicle);

      // 執行出發前的 Make a Plan 檢定 (規則書 p.16)
      const planner = squad.find(s => s.id === plan.pointPersonId) || squad[0];
      const planStat = plan.stance === 'fight' ? 'savagery' : plan.stance === 'push' ? 'steel' : 'survival';
      let planBonus = squad.length >= 2 ? 1 : 0;
      const planRoll = drawSurvivorMove(getEffectiveStat(planner, planStat) + planBonus, planner);

      let startDist = plan.location.dist;
      const hasCourierRevealed = squad.some(s => s.pastId === 'delivery' && s.pastRevealed);
      if (hasCourierRevealed) {
        startDist = Math.max(450, startDist - 200);
      }
      let startLog = '';
      if (planRoll.result === 'triumph') {
        startDist = Math.max(450, startDist - 250);
        startLog = `【擬定計畫：大成功】${planner.name}精準掌握台北捷徑${hasCourierRevealed ? '（外送活地圖再縮短 200m）' : ''}${vehicle ? `，駕駛「${vehicle.name}」疾馳` : ''}，距離縮短至 ${startDist}m！`;
      } else if (planRoll.result === 'edge') {
        startLog = `【擬定計畫：險勝】隊伍順利切入街道${vehicle ? `（駕駛：${vehicle.name}）` : ''}，沿途零星喪屍比預期還多。`;
      } else {
        startDist += 200;
        startLog = `【擬定計畫：失手】主幹道遭翻覆公車堵死，被迫繞遠路（距離增至 ${startDist}m）！`;
      }

      GameState.expedition = {
        plan,
        squad,
        vehicle,
        initialVehicleSpec: vehicle ? { type: vehicle.type, timeMult: getVehicleTimeMultiplier(vehicle) } : null,
        outboundVehicleBroken: false,
        outboundDist: 0,
        inboundExtraDist: 0,
        scavengeMinutes: 0,
        streetEncounters: 0,
        maxCarry,
        stage: 'outbound', // 'outbound' | 'indoor' | 'inbound'
        paused: false,
        finished: false,
        biteGraceTimer: 0, // 護具擋咬後的腎上腺素保護秒數，避免 2 秒內連環被咬
        totalDist: startDist,
        currentDist: 0,
        nextEventDist: 420,
        roomIndex: 0,
        roomProgress: 0,
        pendingDeepBite: false,
        loot: { food: 0, water: 0, meds: 0, defense: 0, fuel: 0, gearPoints: 0 },
        scrollX: 0,
        walkCycle: 0,
        combatAnimTimer: 0,
        zombiesOnScreen: [],
        floatingTexts: [],
        rainDrops: Array.from({ length: 75 }, () => ({
          x: Math.random() * 900,
          y: Math.random() * 350,
          speed: 350 + Math.random() * 200,
          len: 8 + Math.random() * 10
        }))
      };

      document.getElementById('expeditionLogBox').innerHTML = '';
      document.getElementById('cardRevealStage').innerHTML = '';
      appendExpLog(startLog, planRoll.result === 'triumph' ? 'text-emerald-400' : planRoll.result === 'miss' ? 'text-red-400' : 'text-amber-300');

      if (plan.location.type !== 'prologue') {
        GameState.statsSummary.expeditions += 1;
        if (!Array.isArray(GameState.phaseOutIds)) GameState.phaseOutIds = [];
        squad.forEach(member => {
          if (!GameState.phaseOutIds.includes(member.id)) GameState.phaseOutIds.push(member.id);
          recordMilestone(member, 'totalExpeditions', 1);
          if (squad.length === 1) recordMilestone(member, 'soloExpeditions', 1);
          if (plan.location.id === 'pharmacy' || plan.location.id === 'hospital') recordMilestone(member, 'visitedMedical', 1);
        });
      }

      updateHUD();
      updateExpeditionHUD();
      switchScreen('expedition');
      startPixelLoop();
    }

    function getScavengeLeader(squad) {
      const active = (squad || []).filter(s => !s.broken);
      const list = active.length > 0 ? active : (squad || []);
      if (list.length === 0) return null;
      return list.reduce((best, cur) =>
        getEffectiveStat(cur, 'survival') > getEffectiveStat(best, 'survival') ? cur : best
      , list[0]);
    }

    function getScavengeDrawCount(squad, leader) {
      if (!leader) return 1;
      const leaderSurvival = getEffectiveStat(leader, 'survival');
      const hasFlashlight = (squad || []).some(s => !s.broken && s.equip && s.equip.utility === 'flashlight');
      return Math.min(6, leaderSurvival + Math.max(0, (squad || []).length - 1) + (hasFlashlight ? 1 : 0));
    }

    function isLocationPoolEmpty(pool) {
      if (!pool) return true;
      return (pool.food || 0) <= 0 && (pool.water || 0) <= 0 && (pool.meds || 0) <= 0 && (pool.fuel || 0) <= 0;
    }

    function canCarryMoreFromLocation(loc, pool, remainingKg) {
      if (remainingKg < 0.1) return false;
      if (loc && loc.id === 'hardware' && remainingKg >= RESOURCE_WEIGHTS.defense) return true;
      if (!pool) return false;
      return ['food', 'water', 'meds', 'fuel'].some(k => (pool[k] || 0) > 0 && remainingKg >= RESOURCE_WEIGHTS[k] - 1e-9);
    }

    function allocateScavengeLoot(loc, exp, coeff) {
      const pool = GameState.locationPools && GameState.locationPools[loc.id];
      const usedKg = getCurrentCarryKg(exp.loot);
      let remainingKg = Math.max(0, Math.round((exp.maxCarry - usedKg) * 10) / 10);
      const _pool0 = GameState.locationPools && GameState.locationPools[loc.id];
      const _initTotal = loc.pool ? (loc.pool.food||0)+(loc.pool.water||0)+(loc.pool.meds||0)+(loc.pool.fuel||0) : 0;
      const _curTotal = _pool0 ? (_pool0.food||0)+(_pool0.water||0)+(_pool0.meds||0)+(_pool0.fuel||0) : 0;
      const depletionFactor = _initTotal > 0 ? Math.max(0.15, Math.min(1, _curTotal / _initTotal)) : 1;
      exp._lastDepletionFactor = depletionFactor;
      const roundWeightCap = Math.round((exp.maxCarry * coeff * depletionFactor * LOOT_ROUND_SCALE) * 1000) / 1000;
      let roundBudget = Math.min(remainingKg, roundWeightCap);

      const gained = { food: 0, water: 0, meds: 0, fuel: 0, defense: 0 };

      // five-金行/建材類地點池外另計：hardware 每輪額外 defense +1（成功係數>0 時），佔 2kg 負重
      if (loc.id === 'hardware' && coeff > 0) {
        if (remainingKg >= RESOURCE_WEIGHTS.defense) {
          gained.defense = 1;
          exp.loot.defense += 1;
          remainingKg = Math.round((remainingKg - RESOURCE_WEIGHTS.defense) * 10) / 10;
          roundBudget = Math.max(0, Math.min(remainingKg, roundWeightCap - RESOURCE_WEIGHTS.defense));
        }
      }

      if (pool && roundBudget > 0 && coeff > 0) {
        const resKeys = ['food', 'water', 'meds', 'fuel'];
        const activeKeys = resKeys.filter(k => (pool[k] || 0) > 0);
        if (activeKeys.length > 0) {
          const strategy = (exp.plan && exp.plan.lootStrategy) || 'balanced';
          const ratios = {};
          if (strategy === 'balanced' || !LOOT_STRATEGIES[strategy]) {
            const totalAvail = activeKeys.reduce((s, k) => s + (pool[k] || 0), 0);
            activeKeys.forEach(k => {
              ratios[k] = totalAvail > 0 ? ((pool[k] || 0) / totalAvail) : 0;
            });
          } else {
            const baseRatios = LOOT_STRATEGIES[strategy];
            const activeWeightSum = activeKeys.reduce((s, k) => s + (baseRatios[k] || 0), 0);
            activeKeys.forEach(k => {
              ratios[k] = activeWeightSum > 0 ? ((baseRatios[k] || 0) / activeWeightSum) : (1 / activeKeys.length);
            });
          }

          activeKeys.forEach(k => {
            const unitW = RESOURCE_WEIGHTS[k];
            const allocKg = roundBudget * (ratios[k] || 0);
            const desired = Math.floor((allocKg / unitW) + 1e-9);
            const maxByRemaining = Math.floor((remainingKg / unitW) + 1e-9);
            const qty = Math.max(0, Math.min(pool[k] || 0, desired, maxByRemaining));
            if (qty > 0) {
              pool[k] -= qty;
              exp.loot[k] += qty;
              gained[k] += qty;
              remainingKg = Math.max(0, Math.round((remainingKg - qty * unitW) * 10) / 10);
            }
          });
        }
      }

      const addedUnits = gained.food + gained.water + gained.meds + gained.fuel + gained.defense;
      return { gained, addedUnits };
    }

    function appendExpLog(text, colorClass = 'text-gray-300') {
      const box = document.getElementById('expeditionLogBox');
      const line = document.createElement('div');
      line.className = `${colorClass} leading-snug`;
      const timeStr = new Date().toTimeString().slice(0, 5);
      line.innerHTML = `<span class="text-gray-500">[${timeStr}]</span> ${text}`;
      box.appendChild(line);
      box.scrollTop = box.scrollHeight;
    }

    // 在畫布底部同步翻開 Survivor / Bite 卡牌視覺
    function showFlippedCards(cards, labelText = '') {
      const stage = document.getElementById('cardRevealStage');
      stage.innerHTML = '';
      cards.forEach((c, idx) => {
        const el = document.createElement('div');
        const styles = {
          triumph:     'bg-emerald-950/95 border-emerald-400 text-emerald-200',
          edge:        'bg-amber-950/95 border-amber-400 text-amber-200',
          opportunity: 'bg-sky-950/95 border-sky-400 text-sky-200',
          miss:        'bg-zinc-900/95 border-zinc-500 text-zinc-400',
          safe:        'bg-teal-950/95 border-teal-400 text-teal-200',
          more:        'bg-orange-950/95 border-orange-500 text-orange-200',
          breaks:      'bg-orange-950/95 border-orange-500 text-orange-200',
          escalation:  'bg-red-950/95 border-red-500 text-red-200',
          bite:        'bg-red-900 border-red-300 text-white shadow-[0_0_20px_rgba(239,68,68,0.9)]'
        };
        const names = {
          triumph: '★ 大成功',
          edge: '▲ 險勝',
          opportunity: '⚡ 轉機',
          miss: '✕ 失手',
          safe: '🛡️ 安全',
          more: '🧟 更多喪屍',
          breaks: '🔧 東西壞了',
          escalation: '🔥 局勢惡化',
          bite: '🦷 咬傷 BITE!'
        };
        el.style.animationDelay = `${idx * 70}ms`;
        el.className = `card-flip-anim px-3 py-2 rounded-lg border-2 text-xs font-black tracking-wide shadow-xl ${styles[c] || styles.miss}`;
        el.textContent = names[c] || c;
        stage.appendChild(el);
      });
    }

    function updateExpeditionHUD() {
      const exp = GameState.expedition;
      if (!exp) return;

      const stanceNames = { stealth: '謹慎潛行 [求生]', push: '強行突破 [膽識]', fight: '武力清場 [狠勁]' };
      document.getElementById('expTitle').textContent = `${exp.plan.isRelocation ? '全員遷徙：' : '目標：'}${exp.plan.location.name}`;

      let pct = 0;
      if (exp.stage === 'outbound') {
        document.getElementById('expPhaseTag').textContent = '去程街區推進';
        document.getElementById('expStageLabel').textContent = `街道行進 (${Math.floor(exp.currentDist)}m / ${exp.totalDist}m)`;
        pct = Math.min(100, Math.round((exp.currentDist / Math.max(1, exp.totalDist)) * 100));
      } else if (exp.stage === 'indoor') {
        document.getElementById('expPhaseTag').textContent = '室內手電筒探索';
        const rooms = exp.plan.location.rooms || [];
        const roomLabel = exp.roomIndex < rooms.length ? rooms[exp.roomIndex] : '深處';
        document.getElementById('expStageLabel').textContent = `搜索中：${roomLabel}`;
        pct = Math.min(100, Math.round(((exp.roomIndex + exp.roomProgress) / Math.max(1, rooms.length)) * 100));
      } else {
        document.getElementById('expPhaseTag').textContent = '撤離回程中';
        document.getElementById('expStageLabel').textContent = `返回據點 (${Math.floor(exp.currentDist)}m / ${exp.totalDist}m)`;
        pct = Math.min(100, Math.round((exp.currentDist / Math.max(1, exp.totalDist)) * 100));
      }

      document.getElementById('expPercentLabel').textContent = `${pct}%`;
      document.getElementById('expProgressBar').style.width = `${pct}%`;
      document.getElementById('expSubInfo').textContent = `方針：${stanceNames[exp.plan.stance]} ｜ 貪婪度：${exp.plan.greedMode === 'safe' ? '見好就收' : exp.plan.greedMode === 'smart' ? '按需拼命' : '亡命深搜'}`;

      // 戰利品與負重摘要 (kg)
      const l = exp.loot;
      const usedCarry = getCurrentCarryKg(l);
      const vehLabel = exp.vehicle && !exp.vehicle.broken ? `${exp.vehicle.name} ` : '徒步 ';
      document.getElementById('expCarrySummary').textContent = `${vehLabel}${usedCarry.toFixed(1)} / ${exp.maxCarry.toFixed(1)} kg`;

      const parts = [];
      if (l.food) parts.push(`食+${l.food}`);
      if (l.water) parts.push(`水+${l.water}`);
      if (l.meds) parts.push(`藥+${l.meds}`);
      if (l.defense) parts.push(`防+${l.defense}`);
      if (l.fuel) parts.push(`油+${l.fuel}`);
      if (l.gearPoints) parts.push(`零+${l.gearPoints}`);
      document.getElementById('expLootSummary').textContent = parts.length ? parts.join(' ') : '尚未取得';
    }

    function startPixelLoop() {
      if (canvasAnimId) cancelAnimationFrame(canvasAnimId);
      lastFrameTime = performance.now();
      const canvas = document.getElementById('expeditionCanvas');

      function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        // 使用低解析度像素比例創造道地像素風
        canvas.width = Math.max(480, Math.floor(rect.width / 2));
        canvas.height = Math.max(180, Math.floor(rect.height / 2));
      }
      resizeCanvas();

      function loop(now) {
        const rawDt = Math.min(0.1, (now - lastFrameTime) / 1000);
        lastFrameTime = now;
        const exp = GameState.expedition;

        if (exp && !exp.paused && !exp.finished) {
          const dt = rawDt * GameState.speedMultiplier;
          updateExpeditionLogic(dt);
        }
        if (exp) {
          renderPixelScene(canvas, exp, rawDt);
        }

        if (GameState.screen === 'expedition') {
          canvasAnimId = requestAnimationFrame(loop);
        }
      }
      canvasAnimId = requestAnimationFrame(loop);
    }

    // 核心自動推進與事件觸發邏輯
    function updateExpeditionLogic(dt) {
      const exp = GameState.expedition;
      const baseSpeed = 115; // 每秒推進公尺數
      exp.walkCycle += dt * 8;
      if (exp.combatAnimTimer > 0) exp.combatAnimTimer = Math.max(0, exp.combatAnimTimer - dt);
      if (exp.biteGraceTimer > 0) exp.biteGraceTimer = Math.max(0, exp.biteGraceTimer - rawDtSafe(dt));
      if (exp.floatingTexts && exp.floatingTexts.length > 0) {
        exp.floatingTexts.forEach(ft => {
          ft.y -= 18 * rawDtSafe(dt);
          ft.life -= rawDtSafe(dt);
        });
        exp.floatingTexts = exp.floatingTexts.filter(ft => ft.life > 0);
      }
      // 更新雨滴與街景物件
      exp.rainDrops.forEach(r => {
        r.x -= r.speed * 0.25 * dt;
        r.y += r.speed * dt;
        if (r.y > 220) { r.y = -10; r.x = Math.random() * 600; }
      });

      if (exp.stage === 'outbound' || exp.stage === 'inbound') {
        exp.scrollX += (exp.stage === 'inbound' ? -1 : 1) * baseSpeed * 0.8 * dt;
        exp.currentDist += baseSpeed * dt;

        // 檢查是否觸發街區隨機遇敵 / 倖存者 / 路障
        if (exp.currentDist >= exp.nextEventDist && exp.currentDist < exp.totalDist - 120) {
          exp.nextEventDist += 480 + Math.random() * 180;
          triggerStreetEvent();
          return;
        }

        // 抵達目的地或返回據點
        if (exp.currentDist >= exp.totalDist) {
          if (exp.stage === 'outbound') {
            enterTargetBuilding();
          } else {
            completeExpedition();
          }
        }
      } else if (exp.stage === 'indoor') {
        exp.roomProgress += dt * 0.65;
        if (exp.pendingDeepBite && exp.roomProgress >= 0.45) {
          exp.pendingDeepBite = false;
          const point = getPointPerson(exp);
          appendExpLog(`🎲 觸發【深搜】！向建築深處推進，抽取咬傷牌庫……`, 'text-amber-300 font-bold');
          const bCard = drawFromBiteDeck();
          showFlippedCards([bCard.type]);
          handleBiteCardEffect(bCard, point);
          const usedKgAfterBite = getCurrentCarryKg(exp.loot);
          if ((bCard.type === 'bite' && exp.plan.greedMode !== 'greedy') || usedKgAfterBite >= exp.maxCarry - 0.05) {
            startReturnTrip();
            updateExpeditionHUD();
            return;
          }
        }
        if (exp.roomProgress >= 1) {
          exp.roomProgress = 0;
          resolveIndoorRoom();
        }
      }

      updateExpeditionHUD();
    }

    function enterTargetBuilding() {
      const exp = GameState.expedition;
      exp.outboundDist = Math.max(0, Math.round(exp.totalDist || 0));
      exp.stage = 'indoor';
      exp.roomIndex = 0;
      exp.roomProgress = 0;
      exp.pendingDeepBite = false;
      appendExpLog(`🚪 小隊抵達【${exp.plan.location.name}】入口，打開手電筒潛入內部搜索……`, 'text-amber-300 font-bold');
      updateExpeditionHUD();
    }

    // 街區推進事件：遇屍群自動檢定 / 發現倖存者（智慧暫停）/ 路障抉擇（智慧暫停）
    function triggerStreetEvent() {
      const exp = GameState.expedition;
      // 若駕駛完好載具，依載具閃避率大幅降低遇敵機率！
      if (exp.vehicle && !exp.vehicle.broken && exp.vehicle.evadeBonus > 0) {
        if (Math.random() < exp.vehicle.evadeBonus) {
          appendExpLog(`🏍️ 駕駛【${exp.vehicle.name}】疾馳甩開了街角遊蕩的屍群！`, 'text-sky-300');
          return;
        }
      }

      const roll = Math.random();

      // 1) 24% 機率發現陌生倖存者 (非序章) -> 智慧暫停彈窗！
      if (exp.plan.location.type !== 'prologue' && roll < 0.24 && GameState.survivors.length < 6) {
        triggerSurvivorEncounterModal();
        return;
      }

      // 2) 20% 機率路邊廢棄車輛/工具箱無戰鬥拾荒（穩定補充零件 Gear 與汽油）
      if (roll < 0.44) {
        exp.loot.gearPoints += 1;
        if (Math.random() < 0.45 && getCurrentCarryKg(exp.loot) + RESOURCE_WEIGHTS.fuel <= exp.maxCarry) {
          exp.loot.fuel += 1;
          appendExpLog(`🧰 沿途檢查一輛路邊拋錨貨車，順利拆下可用零件 +1 Gear 並抽出汽油 +1 桶！`, 'text-purple-300');
        } else {
          appendExpLog(`🧰 沿途在騎樓工具箱翻出可用零件 +1 Gear，周邊暫無喪屍蹤跡。`, 'text-purple-300');
        }
        return;
      }

      // 3) 20% 機率遇到高架橋路障 / 積水地下道 (Avert Disaster)
      if (roll < 0.64) {
        const point = getPointPerson(exp);
        const res = drawSurvivorMove(getEffectiveStat(point, 'survival'), point);
        showFlippedCards(res.drawn);
        if (res.result === 'triumph') {
          appendExpLog(`🚧 遇到翻覆公車路障，${point.name}【求生：大成功】俐落翻越並順手在車廂找到 1 瓶水與 1 個零件！`, 'text-emerald-400');
          if (getCurrentCarryKg(exp.loot) + RESOURCE_WEIGHTS.water <= exp.maxCarry) exp.loot.water += 1;
          exp.loot.gearPoints += 1;
        } else {
          // Edge 或 Miss -> 觸發「醜陋的抉擇」智慧暫停！
          triggerUglyChoiceModal(point, res.result);
        }
        return;
      }

      // 4) 36% 機率遭遇喪屍群 (Swarm / Horde) -> 貼近桌遊真實張力，不再每走幾步就狂抽咬傷牌庫
      resolveAutoZombieEncounter();
    }

    function getPointPerson(exp) {
      return exp.squad.find(s => s.id === exp.plan.pointPersonId) || exp.squad[0];
    }

    // 全自動遭遇喪屍群結算 (Fight / Fool / Flee + Go on Point)
    function resolveAutoZombieEncounter() {
      const exp = GameState.expedition;
      exp.streetEncounters = (exp.streetEncounters || 0) + 1;
      const point = getPointPerson(exp);
      const isHorde = Math.random() < (0.15 + exp.plan.location.danger * 0.08);
      const zombieLabel = isHorde ? '遮天蔽日的屍海 (Horde)' : '遊蕩屍群 (Swarm)';

      // 決定採用的 Zombie Move
      let moveType = exp.plan.stance; // 'fight' | 'stealth' | 'push'
      let note = '';

      // 規則書 p.15: 無法欺騙 (Fool) 屍海；或達成撤退底線時自動轉為 Flee
      if (isHorde && moveType === 'stealth') {
        moveType = 'flee';
        note = '（屍海數量過多無法欺騙，自動轉為全速突圍！）';
      } else if (exp.plan.retreatRule === 'cautious' && (point.stress >= 4 || isHorde)) {
        moveType = 'flee';
        note = '（觸發安全撤退底線，全力突圍！）';
      }

      // 計算隊友掩護 (Go on Point: 每名隊友主動抽一張 Bite Deck，給打頭陣者 +1 抽卡)
      // 計算隊友掩護 (Go on Point: 最多指派 1 名隊友主動抽一張 Bite Deck，給打頭陣者 +1 抽卡，避免整隊連環抽咬傷牌)
      let assistBonus = 0;
      const allies = exp.squad.filter(s => s.id !== point.id);
      if (allies.length > 0 && exp.plan.assistMode !== 'none') {
        const shouldAssist = exp.plan.assistMode === 'always' || (exp.plan.assistMode === 'danger_only' && (isHorde || point.stress >= 3));
        if (shouldAssist && !point.traumas.some(t => t.id === 'arrogant')) {
          recordMilestone(point, 'pointCount', 1);
          const helper = allies[0];
          assistBonus += 1;
          const bCard = drawFromBiteDeck();
          appendExpLog(`🤝 ${helper.name} 冒險掩護打頭陣（抽咬傷牌庫：${bCard.label}）`, 'text-sky-300');
          if (bCard.type === 'bite') {
            handleBiteCardEffect(bCard, helper);
          } else if (bCard.type === 'escalation') {
            applyStress(helper, 1, '戰鬥');
          }
        }
      }

      let statKey = 'savagery';
      let moveName = '正面清剿 (Fight the Dead)';
      let equipMoveBonus = 0;
      if (moveType === 'stealth') {
        statKey = 'steel';
        moveName = '潛行欺敵 (Fool the Dead)';
        if (point.equip && point.equip.utility === 'flashlight') equipMoveBonus += 1;
      } else if (moveType === 'flee' || moveType === 'push') {
        statKey = 'survival';
        moveName = '全速突圍 (Flee the Dead)';
        if (point.equip && point.equip.weapon === 'baton') equipMoveBonus += 1;
        if (point.pastId === 'delivery' && point.pastRevealed) equipMoveBonus += 1;
      } else if (moveType === 'fight') {
        if (point.pastId === 'gangbanger' && point.pastRevealed && exp.squad.length >= 2) equipMoveBonus += 1;
      }

      if (point.traumas.some(t => t.id === 'arrogant')) assistBonus += 1;

      const roll = drawSurvivorMove(getEffectiveStat(point, statKey) + assistBonus + equipMoveBonus, point);
      exp.combatAnimTimer = 1.4;
      exp.zombiesOnScreen = Array.from({ length: isHorde ? 8 : 4 }, (_, i) => ({ x: 240 + i * 18, dead: roll.result === 'triumph' }));
      showFlippedCards(roll.drawn);
      spawnCanvasPopup(
        roll.result === 'triumph' ? '★ 突破成功!' : roll.result === 'edge' ? '▲ 險勝突破' : '💥 陷入包圍!',
        roll.result === 'triumph' ? '#34d399' : roll.result === 'edge' ? '#fbbf24' : '#f87171'
      );

      const pushTag = roll.pushed ? '【消耗 1 壓力發動轉機！】' : '';

      if (roll.result === 'triumph') {
        appendExpLog(`⚔️ 遭遇${zombieLabel}！${point.name}執行【${moveName}】${note}${pushTag}➔ 大成功！乾淨俐落突破封鎖！`, 'text-emerald-400');
        if (moveType === 'fight') {
          recordMilestone(point, 'zombieKills', 1);
          triggerPresentStressRelief(point, 'fight_win', '正面擊潰屍群');
          const hasMachete = point.equip && point.equip.weapon === 'machete';
          if (hasMachete && point.stress > 0) {
            point.stress = Math.max(0, point.stress - 1);
          }
          if (hasMachete || Math.random() < 0.6) {
            if (Math.random() < 0.5) {
              exp.loot.gearPoints += 1;
              appendExpLog(`🎒 清理現場時從喪屍身上的戰術腰包搜出零件 +1 Gear。`, 'text-purple-300');
            } else if (getCurrentCarryKg(exp.loot) + RESOURCE_WEIGHTS.food <= exp.maxCarry) {
              exp.loot.food += 1;
              appendExpLog(`🎒 清理現場時從喪屍背包搜出 1 份罐頭。`, 'text-amber-300');
            }
          }
        } else if (moveType === 'stealth') {
          recordMilestone(point, 'stealthSuccess', 1);
          triggerPresentStressRelief(point, 'stealth', '無聲潛行避開屍群');
        }
        triggerPresentStressRelief(point, 'point_win', '打頭陣成功掩護全隊');
      } else if (roll.result === 'edge') {
        appendExpLog(`⚠️ 遭遇${zombieLabel}！${point.name}執行【${moveName}】${note}➔ 險勝突破，但付出代價（抽取咬傷牌庫）！`, 'text-amber-300');
        const bCard = drawFromBiteDeck();
        handleBiteCardEffect(bCard, point);
      } else {
        appendExpLog(`💥 遭遇${zombieLabel}！${point.name}執行【${moveName}】${note}➔ 失手陷入包圍！被迫抽取咬傷牌庫並承受壓力！`, 'text-red-400 font-bold');
        applyStress(point, 1, '戰鬥');
        const bCard = drawFromBiteDeck();
        handleBiteCardEffect(bCard, point);
      }
    }

    function handleBiteCardEffect(bCard, targetPc) {
      const exp = GameState.expedition;
      const armorInfo = (targetPc.equip && targetPc.equip.armor) ? EQUIPMENT_CATALOG[targetPc.equip.armor] : null;
      const weaponInfo = (targetPc.equip && targetPc.equip.weapon) ? EQUIPMENT_CATALOG[targetPc.equip.weapon] : null;

      if (bCard.type === 'safe') {
        appendExpLog(`🛡️ 咬傷牌庫：【安全】${targetPc.name} 死裡逃生，衣角被扯破但未受傷！`, 'text-teal-300');
      } else if (bCard.type === 'more') {
        if (weaponInfo && weaponInfo.suppressHorde) {
          appendExpLog(`💥 咬傷牌庫：【更多喪屍】但 ${targetPc.name} 的「${weaponInfo.name}」轟鳴火力徹底壓制屍群，未造成任何延誤！`, 'text-emerald-300');
          return;
        }
        appendExpLog(`🧟 咬傷牌庫：【更多喪屍】嘶吼引來更多屍群，剩餘路程延長 180m！`, 'text-orange-400');
        if (exp) {
          exp.totalDist += 180;
          if (exp.stage === 'inbound') exp.inboundExtraDist = (exp.inboundExtraDist || 0) + 180;
        }
      } else if (bCard.type === 'breaks') {
        if (armorInfo && armorInfo.breakImmune) {
          appendExpLog(`🏍️ 咬傷牌庫：【東西壞了】但「${armorInfo.name}」堅固耐撞，完全抵銷了裝備損毀！`, 'text-sky-300');
          return;
        }
        // 若正在駕駛載具，有機會發生爆胎/拋錨！
        if (exp && exp.vehicle && !exp.vehicle.broken && Math.random() < 0.5) {
          exp.vehicle.broken = true;
          if (exp.stage === 'outbound') exp.outboundVehicleBroken = true;
          exp.maxCarry = getSquadCarryKg(exp.squad, exp.vehicle);
          appendExpLog(`💥 咬傷牌庫：【載具拋錨】${exp.vehicle.name} 撞上路障爆胎受損！小隊被迫棄車徒步（負重上限降至 ${exp.maxCarry.toFixed(1)} kg）！`, 'text-red-400 font-bold');
          return;
        }
        appendExpLog(`🔧 咬傷牌庫：【東西壞了】混亂中遺失 1 份物資或裝備受損！`, 'text-orange-400');
        if (exp && exp.loot.food > 0) exp.loot.food -= 1;
        else if (exp && exp.loot.water > 0) exp.loot.water -= 1;
        else if (targetPc.equip && targetPc.equip.weapon) {
          const wName = EQUIPMENT_CATALOG[targetPc.equip.weapon].name;
          targetPc.equip.weapon = null;
          appendExpLog(`🗡️ ${targetPc.name} 的「${wName}」在搏鬥中斷裂損毀！`, 'text-red-400');
        }
      } else if (bCard.type === 'escalation') {
        if (targetPc.equip && targetPc.equip.utility === 'medkit') {
          appendExpLog(`🩹 咬傷牌庫：【局勢惡化】${targetPc.name} 迅速使用「野戰急救包」穩定傷勢與情緒，成功抵銷壓力增加！`, 'text-emerald-300');
          return;
        }
        appendExpLog(`🔥 咬傷牌庫：【局勢惡化】絕望感籠罩小隊，${targetPc.name} 壓力 +1！`, 'text-red-400');
        applyStress(targetPc, 1, '戰鬥');
      } else if (bCard.type === 'bite') {
        // 0) 剛觸發過護具擋咬的腎上腺素保護期內，避免同一場戰鬥 2 秒內連環判定致死！
        if (exp && exp.biteGraceTimer > 0) {
          appendExpLog(`⚡ 【腎上腺素爆發】${targetPc.name} 剛從死神手中掙脫，憑藉求生本能側身閃過了緊隨其後的撲咬！`, 'text-sky-300 font-bold');
          return;
        }

        // 1) 護具犧牲/耐久擋咬保命！
        if (armorInfo) {
          if (typeof targetPc.equip.armorHp !== 'number') {
            targetPc.equip.armorHp = armorInfo.maxDurability || 1;
          }
          targetPc.equip.armorHp -= 1;
          if (exp) exp.biteGraceTimer = 10; // 給予 10 秒防連環被咬保護期
          recordMilestone(targetPc, 'escapedBite', 1);
          triggerPresentStressRelief(targetPc, 'escaped_bite', '護具擋下致命啃咬死裡逃生');

          if (targetPc.equip.armorHp > 0) {
            const msg = `🛡️ 【防刺背心擋咬！】喪屍利齒狠狠咬在 ${targetPc.name} 的「${armorInfo.name}」上！防彈纖維擋下致命一擊（剩餘耐久 ${targetPc.equip.armorHp}/${armorInfo.maxDurability}），並觸發 10 秒脫離保護期！`;
            if (exp) {
              appendExpLog(msg, 'text-emerald-400 font-black');
              if (isModalClosed()) {
                triggerBiteAlertModal({
                  title: `🛡️ 護具擋下致命一擊！【${targetPc.name}】死裡逃生！`,
                  badge: 'ARMOR SAVED // 防護生效',
                  isSaved: true,
                  lines: [
                    msg,
                    `🔄 15 張咬傷牌庫已全部重新洗牌（下次抽中機率重置為 6.7%）。`
                  ]
                });
              }
            } else {
              addEnclaveLog(msg, 'text-emerald-400 font-black');
            }
          } else {
            targetPc.equip.armor = null;
            targetPc.equip.armorHp = 0;
            const msg = `🛡️ 【護具碎裂擋咬！】喪屍一口咬碎了 ${targetPc.name} 的「${armorInfo.name}」！護具徹底報廢替主人擋下必死一劫，並觸發 10 秒脫離保護期！`;
            if (exp) {
              appendExpLog(msg, 'text-emerald-400 font-black');
              if (isModalClosed()) {
                triggerBiteAlertModal({
                  title: `🛡️ 護具碎裂擋咬！【${targetPc.name}】逃過一劫！`,
                  badge: 'ARMOR SHATTERED // 護具報廢',
                  isSaved: true,
                  lines: [
                    msg,
                    `⚠️ 請記得返回據點後為 ${targetPc.name} 重新打造並穿戴新的護具！`,
                    `🔄 15 張咬傷牌庫已全部重新洗牌（下次抽中機率重置為 6.7%）。`
                  ]
                });
              }
            } else {
              addEnclaveLog(msg, 'text-emerald-400 font-black');
            }
          }
          return;
        }
        // 若裝備「倖存者 Survivor」Present，可自願新增 1 張創傷抵銷 BITE！
        if (targetPc.presentId === 'survivor' && targetPc.traumas.length < 3) {
          applyStress(targetPc, 5, '死裡逃生');
          if (exp) exp.biteGraceTimer = 10;
          recordMilestone(targetPc, 'escapedBite', 1);
          const msg = `⚡ 【Present：倖存者本能】${targetPc.name} 憑藉非人求生意志硬生生扯開喪屍利齒，承受巨大精神創傷但保住一命！`;
          if (exp) {
            appendExpLog(msg, 'text-amber-300 font-black');
            if (isModalClosed()) {
              triggerBiteAlertModal({
                title: `⚡ 倖存者本能發動！【${targetPc.name}】硬扯開屍爪！`,
                badge: 'SURVIVOR INSTINCT // 創傷代價',
                isSaved: true,
                lines: [
                  msg,
                  `🔄 15 張咬傷牌庫已全部重新洗牌（下次抽中機率重置為 6.7%）。`
                ]
              });
            }
          } else {
            addEnclaveLog(msg, 'text-amber-300 font-black');
          }
          return;
        }

        targetPc.bitten = true;
        const biteMsg = `🦷 咬傷牌庫：【BITE！被咬傷】${targetPc.name} 遭到致命啃咬！他咬牙隱瞞傷勢，決心撐完這趟行動保護同伴……`;
        if (exp) {
          appendExpLog(biteMsg, 'text-red-500 font-black');
          if (isModalClosed()) {
            triggerBiteAlertModal({
              title: `🦷 致命咬傷！【${targetPc.name}】遭到喪屍啃咬！`,
              badge: 'FATAL BITE // 臨終倒數',
              isSaved: false,
              lines: [
                `⚠️ ${targetPc.name} 身上沒有可用護具，喪屍利齒狠狠刺穿了皮膚！`,
                `🕯️ 【臨終壯舉規則】${targetPc.name} 咬牙隱瞞傷勢，依然能撐完這趟遠征保護同伴，但今晚返回據點後便會傷重斷氣……`,
                `🔄 15 張咬傷牌庫已全部重新洗牌（下次抽中機率重置為 6.7%）。`
              ]
            });
          }
        } else {
          addEnclaveLog(biteMsg, 'text-red-500 font-black');
        }
      }
    }

    function rawDtSafe(dt) {
      return dt / Math.max(1, GameState.speedMultiplier || 1);
    }

    // 抽中 BITE 卡時的強制智慧暫停警告視窗（無論護具擋掉或確定被咬都會暫停提示）
    function triggerBiteAlertModal({ title, badge, isSaved, lines }) {
      const exp = GameState.expedition;
      if (!exp) return;
      exp.paused = true;
      SoundFX.pauseChime();

      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b ${isSaved ? 'border-emerald-700' : 'border-red-700'} pb-3">
            <div>
              <span class="text-xs font-mono-tech ${isSaved ? 'text-emerald-400' : 'text-red-400'}">⚡ 遠征緊急暫停 // ${badge}</span>
              <h3 class="text-xl font-black text-white mt-0.5">${title}</h3>
            </div>
            <span class="stamp-red">${isSaved ? 'ARMOR SAVED' : 'INFECTED'}</span>
          </div>

          <div class="dossier-card rounded-lg p-4 space-y-2 text-sm text-stone-950">
            ${lines.map(l => `<div class="font-medium leading-relaxed">${l}</div>`).join('')}
          </div>

          <button id="btnAckBiteAlert" class="w-full py-3 rounded-lg ${isSaved ? 'bg-emerald-700 hover:bg-emerald-600' : 'bg-red-700 hover:bg-red-600'} text-white font-black text-sm transition shadow-lg">
            確認狀況並繼續遠征 ➔
          </button>
        </div>
      `);

      document.getElementById('btnAckBiteAlert').onclick = () => {
        if (!lockAndCloseModal()) return;
        if (isModalClosed()) exp.paused = false;
      };
    }

    // 智慧暫停 1：發現倖存者 (Population Deck) — 含屬性速覽條與原地翻牌後果彈窗
    function triggerSurvivorEncounterModal() {
      const exp = GameState.expedition;
      exp.paused = true;
      SoundFX.pauseChime();

      const existingNames = GameState.survivors.map(s => s.name);
      const pool = POPULATION_DECK.filter(p => !existingNames.includes(p.name));
      const npc = pool[Math.floor(Math.random() * pool.length)] || POPULATION_DECK[0];
      const point = getPointPerson(exp);
      const steelCards = getEffectiveStat(point, 'steel');
      const soulCards = getEffectiveStat(point, 'soul');

      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-gray-700 pb-3">
            <div>
              <span class="text-xs font-mono-tech text-amber-400">⚡ 卷軸暫停 // 遭遇台北倖存者</span>
              <h3 class="text-xl font-black text-white mt-0.5">鐵捲門後傳來微弱的求救聲</h3>
            </div>
            <span class="stamp-red">POPULATION</span>
          </div>

          ${renderActorStatusBar(point)}

          <div class="dossier-card rounded-lg p-4 space-y-2">
            <div class="flex items-center justify-between">
              <div class="text-lg font-black">${npc.name} <span class="text-sm font-normal text-stone-700">（${npc.job}）</span></div>
              <div class="text-xs font-mono-tech bg-stone-800 text-amber-200 px-2 py-0.5 rounded">
                狠:${npc.stats.savagery} 情:${npc.stats.soul} 膽:${npc.stats.steel} 求:${npc.stats.survival}
              </div>
            </div>
            <p class="text-xs text-stone-800"><strong>專長技能：</strong>${npc.skill} ｜ <strong>隨身裝備：</strong>${npc.gear}</p>
            <p class="text-sm text-stone-900 pt-1">幾隻喪屍正在撞擊他躲藏的便利商店後門。若帶他回據點，他將成為可操控夥伴（但每天也會多消耗 1 食物與 1 飲水）。</p>
          </div>

          <div class="grid grid-cols-1 gap-2.5">
            <button id="btnModalRescue" class="p-3 rounded-lg bg-red-800 hover:bg-red-700 text-left transition border border-red-500">
              <div class="font-bold text-white text-sm">1. 出手相救並帶回據點（Rescue｜抽膽識 ${steelCards} 張）</div>
              <div class="text-xs text-red-200 mt-0.5">大成功直接收編為全屬性 PC 夥伴；險勝須承擔咬傷牌庫風險。</div>
            </button>
            <button id="btnModalTrade" class="p-3 rounded-lg bg-[#1d2530] hover:bg-[#273240] text-left transition border border-gray-600">
              <div class="font-bold text-sky-300 text-sm">2. 隔門交換情報與物資（Trade｜抽情義 ${soulCards} 張）</div>
              <div class="text-xs text-gray-300 mt-0.5">不增加據點人口負擔，換取對方手邊的乾糧與藥品後各自撤離。</div>
            </button>
            <button id="btnModalIgnore" class="p-3 rounded-lg bg-[#141820] hover:bg-[#1c222d] text-left transition border border-gray-800">
              <div class="font-bold text-gray-300 text-sm">3. 壓低腳步悄然離開（免檢定）</div>
              <div class="text-xs text-gray-400 mt-0.5">末日之下自保為上，不冒任何額外風險。</div>
            </button>
          </div>
        </div>
      `);

      document.getElementById('btnModalRescue').onclick = () => {
        if (!lockModalButtons()) return;
        const roll = drawSurvivorMove(steelCards, point);
        showFlippedCards(roll.drawn);
        let outcomeTitle = '';
        let outcomeLines = [];

        if (roll.result === 'triumph' || roll.result === 'edge') {
          const newPc = ensureSurvivorFields({
            id: `pc_${Date.now()}`,
            isHero: false,
            name: npc.name,
            role: npc.job,
            pastId: null,
            pastRevealed: true,
            presentId: null,
            stats: { ...npc.stats },
            stress: 0,
            traumas: [],
            skill: npc.skill,
            gear: npc.gear,
            equip: { weapon: null, armor: null, utility: null },
            hasGun: false,
            bitten: false,
            broken: false
          });
          GameState.survivors.push(newPc);
          exp.squad.push(newPc);
          const addedCarryKg = getMemberCarryKg(newPc);
          exp.maxCarry = getSquadCarryKg(exp.squad, exp.vehicle);
          GameState.statsSummary.rescued += 1;
          recordMilestone(point, 'rescuedCount', 1);
          recordMilestone(point, 'maxPop', GameState.survivors.length, true);
          triggerPresentStressRelief(point, 'rescue', `成功救出倖存者 ${npc.name}`);

          GameState.survivors.forEach(s => {
            if (s.id !== newPc.id && s.traumas.some(t => t.id === 'xenophobic')) {
              applyStress(s, 1, '排外');
            }
          });

          if (roll.result === 'triumph') {
            appendExpLog(`💖 【救援大成功】成功救出 ${npc.name}（${npc.job}）加入小隊！`, 'text-emerald-400 font-bold');
            outcomeTitle = '★ 大成功！順利救出新夥伴';
            outcomeLines.push(`🎉 【${npc.name}（${npc.job}）】已正式加入隊伍並隨行（小隊負重上限 +${addedCarryKg} kg）！`);
          } else {
            appendExpLog(`⚠️ 【救援險勝】救出了 ${npc.name}，但撤退時遭喪屍撲擊（抽取咬傷牌庫）！`, 'text-amber-300 font-bold');
            const bCard = drawFromBiteDeck();
            handleBiteCardEffect(bCard, point);
            outcomeTitle = '▲ 險勝救出！但撤離時遭到撲擊';
            outcomeLines.push(`🎉 【${npc.name}（${npc.job}）】已加入隊伍（小隊負重上限 +${addedCarryKg} kg）。`);
            outcomeLines.push(`⚠️ 撤離時抽取咬傷牌庫 ➔ 【${bCard.label}】：${bCard.desc}`);
          }
        } else {
          appendExpLog(`💀 救援失手！屍群湧入淹沒了店面，${point.name} 被迫含恨撤退並標記 1 壓力。`, 'text-red-400');
          applyStress(point, 1, '戰鬥');
          outcomeTitle = '✕ 救援失手，被迫含恨撤退';
          outcomeLines.push(`💥 屍群瞬間湧入店面，無法接近 ${npc.name}。`);
          outcomeLines.push(`💢 ${point.name} 承受巨大自責（壓力 +1，目前 ${point.stress}/5）。`);
        }

        renderRollResolutionInModal({
          actor: point,
          statLabel: `膽識 ${steelCards}`,
          roll,
          outcomeTitle,
          outcomeLines,
          onContinue: () => {
            closeModal();
            if (isModalClosed()) exp.paused = false;
          }
        });
      };

      document.getElementById('btnModalTrade').onclick = () => {
        if (!lockModalButtons()) return;
        const copBonus = (point.pastId === 'cop' && point.pastRevealed) ? 1 : 0;
        const roll = drawSurvivorMove(soulCards + copBonus, point);
        showFlippedCards(roll.drawn);
        let outcomeTitle = '';
        let outcomeLines = [];

        if (roll.result === 'triumph' || roll.result === 'edge') {
          exp.loot.food += 3;
          exp.loot.meds += 1;
          recordMilestone(point, 'tradeCount', 1);
          triggerPresentStressRelief(point, 'trade', '與倖存者成功交易物資');
          appendExpLog(`🤝 ${npc.name} 感激你們的提醒，從門縫遞出 3 份乾糧與 1 份藥品後各自保重。`, 'text-sky-300');
          outcomeTitle = '★ 交涉成功，獲得補給！';
          outcomeLines.push(`🎒 ${npc.name} 從門縫遞出：食物 +3、藥品 +1（已裝入遠征背包）。`);
        } else {
          appendExpLog(`❌ ${npc.name} 驚恐萬分拒絕開門，並大喊引來了附近喪屍（距離 +150m）！`, 'text-red-400');
          exp.totalDist += 150;
          if (exp.stage === 'inbound') exp.inboundExtraDist = (exp.inboundExtraDist || 0) + 150;
          outcomeTitle = '✕ 交涉失敗，驚動周邊屍群';
          outcomeLines.push(`📢 對方驚慌大叫引來附近喪屍，小隊被迫繞路（距離 +150m）。`);
        }

        renderRollResolutionInModal({
          actor: point,
          statLabel: `情義 ${soulCards}`,
          roll,
          outcomeTitle,
          outcomeLines,
          onContinue: () => {
            closeModal();
            if (isModalClosed()) exp.paused = false;
          }
        });
      };

      document.getElementById('btnModalIgnore').onclick = () => {
        if (!lockAndCloseModal()) return;
        appendExpLog(`👣 小隊壓低腳步繞過了求救聲，繼續推進。`, 'text-gray-400');
        if (isModalClosed()) exp.paused = false;
      };
    }

    // 智慧暫停 2：醜陋的抉擇 (Avert Disaster 險勝/失手) — 旅途背包隔離（僅限消耗遠征背包物資）
    function triggerUglyChoiceModal(point, resultType) {
      const exp = GameState.expedition;
      exp.paused = true;
      SoundFX.pauseChime();

      const bagSupplyCount = (exp.loot.food || 0) + (exp.loot.water || 0);
      const canDropBag = bagSupplyCount >= 2;
      const canTeenSacrifice = point.pastId === 'teenager' && point.pastRevealed && exp.squad.length >= 2;

      showModal(`
        <div class="space-y-4">
          <div class="border-b border-gray-700 pb-3">
            <span class="text-xs font-mono-tech text-red-400">⚡ 卷軸暫停 // 醜陋的抉擇 (UGLY CHOICE)</span>
            <h3 class="text-xl font-black text-white mt-0.5">高架橋下積水封路，屍群正從兩側逼近</h3>
          </div>

          ${renderActorStatusBar(point)}

          <p class="text-sm text-gray-300 leading-relaxed">
            ${point.name} 在評估路線時抽出了【${resultType === 'edge' ? '險勝 Edge' : '失手 Miss'}】。前方是淹水的地下道與堆疊的報廢車輛，你必須立刻決定要吞下哪種苦果：
          </p>
          <div class="grid grid-cols-1 gap-2.5">
            <button id="btnUglyBite" class="p-3 rounded-lg bg-red-900/70 hover:bg-red-800 text-left border border-red-600 transition">
              <div class="font-bold text-white text-sm">1. 屏息蹚過齊腰黑水強行突破（抽取 1 張咬傷牌庫）</div>
              <div class="text-xs text-red-200">不浪費時間與物資，但水下可能潛伏著爬行喪屍。</div>
            </button>
            <button id="btnUglyDetour" class="p-3 rounded-lg bg-[#1d2530] hover:bg-[#273240] text-left border border-gray-600 transition">
              <div class="font-bold text-amber-300 text-sm">2. 爬上高架橋護欄繞遠路（行進距離 +300m）</div>
              <div class="text-xs text-gray-300">避開近身咬傷風險，只是多花一點路程時間。</div>
            </button>
            <button id="btnUglyDrop" ${canDropBag ? '' : 'disabled'} class="p-3 rounded-lg text-left border transition ${canDropBag ? 'bg-[#151a22] hover:bg-[#1e2632] border-gray-700' : 'bg-zinc-900/60 border-zinc-800 opacity-50 cursor-not-allowed'}">
              <div class="font-bold text-sky-300 text-sm">3. 丟棄隨身背包物資減輕負重衝刺（消耗遠征背包食物/飲水共 2 份｜目前背包共有 ${bagSupplyCount} 份）</div>
              <div class="text-xs text-gray-400">${canDropBag ? '僅限拋棄本次遠征背包內的食物或飲水，絕不影響據點庫存。' : '目前遠征背包內沒有足夠的食物或飲水可丟棄！'}</div>
            </button>
            ${canTeenSacrifice ? `
              <button id="btnUglyTeenPast" class="p-3 rounded-lg bg-amber-950/70 hover:bg-amber-900/80 text-left border border-amber-500 transition">
                <div class="font-bold text-amber-200 text-sm">4. 【青少年 Past 被動】標記 1 壓力讓隊友殿後掩護突破（免抽咬傷牌庫！）</div>
                <div class="text-xs text-amber-100/80">${point.name} 壓力 +1，讓隊友承擔斷後風險並直接安全通過！</div>
              </button>
            ` : ''}
          </div>
        </div>
      `);

      document.getElementById('btnUglyBite').onclick = () => {
        if (!lockModalButtons()) return;
        appendExpLog(`🌊 小隊硬著頭皮蹚水衝過地下道！`, 'text-amber-300');
        const bCard = drawFromBiteDeck();
        handleBiteCardEffect(bCard, point);
        renderOutcomeOnlyModal({
          title: `🦷 咬傷牌庫翻開：【${bCard.label}】`,
          lines: [bCard.desc, `（目前咬傷牌庫剩餘 ${GameState.biteDeck.length}/15 張）`],
          onContinue: () => {
            closeModal();
            if (isModalClosed()) exp.paused = false;
          }
        });
      };

      document.getElementById('btnUglyDetour').onclick = () => {
        if (!lockModalButtons()) return;
        exp.totalDist += 300;
        if (exp.stage === 'inbound') exp.inboundExtraDist = (exp.inboundExtraDist || 0) + 300;
        appendExpLog(`🛤️ 小隊沿著高架橋護欄冷靜繞行 300m，安全避開了埋伏。`, 'text-amber-300');
        renderOutcomeOnlyModal({
          title: '🛤️ 決定繞行高架橋護欄',
          lines: ['小隊成功避開水下喪屍埋伏，但總路程增加了 300m。'],
          onContinue: () => {
            closeModal();
            if (isModalClosed()) exp.paused = false;
          }
        });
      };

      document.getElementById('btnUglyDrop').onclick = () => {
        if (!canDropBag || !lockModalButtons()) return;
        let toDrop = 2;
        let droppedFood = 0;
        let droppedWater = 0;
        while (toDrop > 0 && exp.loot.food > 0) { exp.loot.food--; droppedFood++; toDrop--; }
        while (toDrop > 0 && exp.loot.water > 0) { exp.loot.water--; droppedWater++; toDrop--; }

        appendExpLog(`🎒 小隊從遠征背包拋下食物 ${droppedFood} 份、飲水 ${droppedWater} 份，輕裝衝刺甩開屍群！`, 'text-sky-300');
        updateExpeditionHUD();
        renderOutcomeOnlyModal({
          title: '🎒 斷尾求生：拋棄背包物資衝刺',
          lines: [`已從本次遠征背包丟棄：食物 -${droppedFood}、飲水 -${droppedWater}，成功甩開屍群！`],
          onContinue: () => {
            closeModal();
            if (isModalClosed()) exp.paused = false;
          }
        });
      };

      const btnTeen = document.getElementById('btnUglyTeenPast');
      if (btnTeen) {
        btnTeen.onclick = () => {
          if (!lockModalButtons()) return;
          applyStress(point, 1, '掩護');
          appendExpLog(`🎭 【青少年 Past 生效】${point.name} 標記 1 壓力呼喊隊友殿後掩護，免抽咬傷牌庫安全通過！`, 'text-amber-300 font-bold');
          renderOutcomeOnlyModal({
            title: '🎭 青少年 Past 機密被動發動！',
            lines: [`${point.name} 標記 1 壓力（目前 ${point.stress}/5），讓隊友替自己承擔斷後風險並安全突破積水區！`],
            onContinue: () => {
              closeModal();
              if (isModalClosed()) exp.paused = false;
            }
          });
        };
      }
    }

    // 室內搜刮結算（包 B 新制：領隊求生綁定抽牌、成功係數、策略配比、公斤負重、特色掉落、深搜翻 Bite）
    function resolveIndoorRoom() {
      const exp = GameState.expedition;
      const loc = exp.plan.location;
      const rooms = loc.rooms || [];
      const roomName = exp.roomIndex < rooms.length ? rooms[exp.roomIndex] : '深處';
      const point = getPointPerson(exp);

      // 若是序章最後一房：執行 Barricade a Place 建立據點
      if (loc.type === 'prologue' && exp.roomIndex === rooms.length - 1) {
        const barRoll = drawSurvivorMove(getEffectiveStat(point, 'survival'), point);
        showFlippedCards(barRoll.drawn);
        if (barRoll.result === 'triumph') {
          GameState.enclave.defense += 2;
          appendExpLog(`🔨 ${point.name}【築防：大成功】用重物死死抵住頂樓鐵門，據點防禦大幅提升！`, 'text-emerald-400 font-bold');
        } else {
          appendExpLog(`🔨 ${point.name} 勉強拉下鐵門反鎖，暫時獲得了喘息空間。`, 'text-amber-300');
        }
        exp.finished = true;
        setTimeout(() => finishPrologueToEnclave(), 900);
        return;
      }

      // 若是序章中間樓層，推進至頂樓
      if (loc.type === 'prologue') {
        appendExpLog(`🔦 小隊快速穿越【${roomName}】，朝頂樓安全屋推進……`, 'text-amber-300');
        exp.roomIndex += 1;
        return;
      }

      // 若是救援地點且到達最後一房 -> 智慧暫停執行救援！
      if (loc.type === 'rescue' && exp.roomIndex === rooms.length - 1) {
        triggerLovedOneRescueModal(loc);
        return;
      }

      // 若是救援地點前面樓層，推進搜尋目標
      if (loc.type === 'rescue') {
        appendExpLog(`🔦 小隊在【${roomName}】搜索呼救聲來源，繼續向深處推進（前往 ${rooms[exp.roomIndex + 1] || '深處'}）！`, 'text-amber-300 font-bold');
        exp.roomIndex += 1;
        return;
      }

      // 1. 決定領隊與抽牌張數
      const leader = getScavengeLeader(exp.squad);
      const drawCount = getScavengeDrawCount(exp.squad, leader);
      const roll = drawSurvivorMove(drawCount, leader, true);
      showFlippedCards(roll.drawn);

      // 2. 計算本輪搜刮耗時（扣池前依池現量/初始量計算）
      const pool = GameState.locationPools && GameState.locationPools[loc.id];
      const roundScavengeMin = calcScavengeRoundMinutes(loc, pool);
      exp.scavengeMinutes = (exp.scavengeMinutes || 0) + roundScavengeMin;

      // 3. 計算 gear 點與成功係數（係數不含 gearBias 修正）
      let rawGear = 0;
      roll.drawn.forEach(c => {
        if (c === 'triumph') rawGear += 2;
        else if (c === 'edge' || c === 'opportunity') rawGear += 1;
      });
      const coeff = drawCount > 0 ? Math.min(1.25, rawGear / drawCount) : 0;
      const biasBonus = loc.gearBias === 'high' ? 1 : 0;
      const roundGear = rawGear + biasBonus;
      exp.loot.gearPoints += roundGear;

      // 4. 依策略配比與公斤負重上限從地點池扣池入 loot
      const { gained, addedUnits } = allocateScavengeLoot(loc, exp, coeff);

      // 4. Triumph 特色掉落（每輪至多一件，進據點倉庫）
      let droppedItemName = null;
      const hasTriumph = roll.result === 'triumph' || roll.drawn.includes('triumph');
      if (hasTriumph) {
        triggerPresentStressRelief(leader, 'forage_triumph', '搜刮大成功發現珍貴物資');
        if (Array.isArray(loc.specialDrops) && loc.specialDrops.length > 0 && pool) {
          if (!pool.drops) pool.drops = {};
          const targetDrop = loc.specialDrops.find(d => (pool.drops[d.itemId] || 0) > 0);
          if (targetDrop) {
            pool.drops[targetDrop.itemId] -= 1;
            GameState.inventoryGear.push(targetDrop.itemId);
            droppedItemName = (EQUIPMENT_CATALOG[targetDrop.itemId] && EQUIPMENT_CATALOG[targetDrop.itemId].name) || targetDrop.name || targetDrop.itemId;
          }
        }
      }

      // 5. 戰利品紀錄與日誌
      if (addedUnits > 0) {
        exp.squad.forEach(m => recordMilestone(m, 'totalLootCollected', Math.ceil(addedUnits / exp.squad.length)));
      }

      const gainTags = [];
      if (gained.food) gainTags.push(`食+${gained.food}`);
      if (gained.water) gainTags.push(`水+${gained.water}`);
      if (gained.meds) gainTags.push(`藥+${gained.meds}`);
      if (gained.fuel) gainTags.push(`油+${gained.fuel}`);
      if (gained.defense) gainTags.push(`防+${gained.defense}`);
      if (roundGear) gainTags.push(`零+${roundGear}`);

      if (gainTags.length > 0) {
        spawnCanvasPopup(addedUnits > 0 ? `+${addedUnits} 物資!` : `+${roundGear} 零件!`, '#fbbf24');
        appendExpLog(
          `🔦 領隊 ${leader.name} 搜索【${roomName}】（抽 ${drawCount} 張｜係數 ${(coeff * (exp._lastDepletionFactor ?? 1)).toFixed(2)}｜耗時 ${roundScavengeMin} 分）：${gainTags.join(' ')}`,
          'text-emerald-400 font-bold'
        );
      } else {
        spawnCanvasPopup(`空無一物`, '#9ca3af');
        appendExpLog(`🔦 領隊 ${leader.name} 搜索【${roomName}】（抽 ${drawCount} 張｜係數 0.00｜耗時 ${roundScavengeMin} 分）：一無所獲。`, 'text-gray-400');
      }

      if (droppedItemName) {
        spawnCanvasPopup(`找到：${droppedItemName}!`, '#f59e0b');
        appendExpLog(`🎁 【特色掉落】找到：${droppedItemName}（已送入據點倉庫）！`, 'text-amber-300 font-black');
      }

      exp.roomIndex += 1;

      // 6. 遷徙任務強制完成所有樓層
      const isRelocation = Boolean(loc.canRelocate && exp.plan.isRelocation);
      if (isRelocation) {
        if (exp.roomIndex >= rooms.length) {
          completeRelocation(loc);
        } else {
          appendExpLog(`🎯 遷徙任務目標尚未達成，小隊繼續向建築深處推進（前往 ${rooms[exp.roomIndex]}）！`, 'text-amber-300 font-bold');
        }
        return;
      }

      // 7. 判斷是否深搜（池未空、負重未滿、依貪婪度決定；第一輪後才翻 Bite）
      const usedKg = getCurrentCarryKg(exp.loot);
      const remainingKg = Math.max(0, Math.round((exp.maxCarry - usedKg) * 10) / 10);
      const poolEmpty = isLocationPoolEmpty(pool);
      const carryFull = !canCarryMoreFromLocation(loc, pool, remainingKg);

      if (poolEmpty) {
        appendExpLog(`📭 【${loc.name}】物資已被搬空，小隊收隊準備撤離！`, 'text-amber-300 font-bold');
        startReturnTrip();
      } else if (carryFull) {
        appendExpLog(`🎒 背包與載具負重已滿（${usedKg.toFixed(1)}/${exp.maxCarry.toFixed(1)} kg），小隊滿載而歸準備撤離！`, 'text-amber-300 font-bold');
        startReturnTrip();
      } else if (exp.plan.greedMode === 'safe') {
        recordMilestone(point, 'safeRetreatCount', 1);
        triggerPresentStressRelief(point, 'safe_retreat', '見好就收果斷撤離');
        appendExpLog(`🛑 依計畫「見好就收」，小隊帶著戰利品準備撤離！`, 'text-sky-300');
        startReturnTrip();
      } else if (exp.plan.greedMode === 'smart' && usedKg >= exp.maxCarry * 0.65) {
        appendExpLog(`✅ 已達撤退門檻 ${(exp.maxCarry * 0.65).toFixed(1)} kg（目前 ${usedKg.toFixed(1)}/${exp.maxCarry.toFixed(1)} kg，本輪戰利品一次入帳所以會超過門檻），依「按需拼命」撤離！`, 'text-emerald-300');
        startReturnTrip();
      } else {
        const nextLabel = exp.roomIndex < rooms.length ? rooms[exp.roomIndex] : '深處';
        exp.pendingDeepBite = true;
        appendExpLog(`🔎 負重未滿且尚有物資，小隊決定深入【${nextLabel}】繼續搜刮（進入前將翻開咬傷牌）……`, 'text-amber-300 font-bold');
      }
    }

    // 智慧暫停 3：抵達開局失聯重要的人救援現場 — 含屬性透視與翻牌後果彈窗
    function triggerLovedOneRescueModal(loc) {
      const exp = GameState.expedition;
      exp.paused = true;
      SoundFX.pauseChime();
      const point = getPointPerson(exp);
      const target = loc.rescueTarget;
      const steelCards = getEffectiveStat(point, 'steel');

      showModal(`
        <div class="space-y-4">
          <div class="border-b border-red-800 pb-3">
            <span class="text-xs font-mono-tech text-red-400">❤️ 關鍵救援時刻 // TARGET REACHED</span>
            <h3 class="text-xl font-black text-white mt-0.5">在【${loc.name}】找到了 ${target.name}！</h3>
          </div>

          ${renderActorStatusBar(point)}

          <div class="dossier-card rounded-lg p-4">
            <div class="font-black text-base">${target.name}（${target.role}）</div>
            <p class="text-xs text-stone-800 mt-1">專長：${target.skill} ｜ 隨身：${target.gear}</p>
            <p class="text-sm text-stone-900 mt-2">數隻喪屍正在門外瘋狂撞擊，你必須立刻掩護對方殺出重圍！</p>
          </div>
          <button id="btnExecuteLoveRescue" class="w-full py-3 rounded-lg bg-red-700 hover:bg-red-600 text-white font-black text-sm transition">
            全力突圍救人！（Rescue an NPC｜抽膽識 ${steelCards} 張）
          </button>
        </div>
      `);

      document.getElementById('btnExecuteLoveRescue').onclick = () => {
        if (!lockModalButtons()) return;
        const roll = drawSurvivorMove(steelCards, point);
        showFlippedCards(roll.drawn);

        const rescuedPc = ensureSurvivorFields({
          id: `loved_${Date.now()}`,
          isHero: false,
          name: target.name,
          role: target.role,
          pastId: null,
          pastRevealed: true,
          presentId: null,
          stats: { ...target.stats },
          stress: 0,
          traumas: [],
          skill: target.skill,
          gear: target.gear,
          equip: { weapon: null, armor: null, utility: null },
          hasGun: false,
          bitten: false,
          broken: false
        });
        GameState.survivors.push(rescuedPc);
        exp.squad.push(rescuedPc);
        const addedCarryKg = getMemberCarryKg(rescuedPc);
        exp.maxCarry = getSquadCarryKg(exp.squad, exp.vehicle);
        GameState.statsSummary.rescued += 1;
        recordMilestone(point, 'rescuedCount', 1);
        recordMilestone(point, 'maxPop', GameState.survivors.length, true);

        // 移除已完成的救援點
        GameState.dynamicLocations = GameState.dynamicLocations.filter(l => l.id !== loc.id);

        let outcomeTitle = '';
        let outcomeLines = [
          `💖 【${target.name}（${target.role}）】已成功救出並加入隊伍（小隊負重上限 +${addedCarryKg} kg）！`
        ];

        if (roll.result === 'triumph') {
          appendExpLog(`💖 【大成功！】在千鈞一髮之際救出 ${target.name}，兩人相擁而泣並清除 1 格壓力！`, 'text-emerald-400 font-bold');
          point.stress = Math.max(0, point.stress - 1);
          outcomeTitle = '★ 大成功！完美救出重要的人';
          outcomeLines.push(`✨ 重逢的喜悅撫平了恐懼，${point.name} 壓力 -1（目前 ${point.stress}/5）。`);
        } else {
          appendExpLog(`⚠️ 【驚險救出】成功帶著 ${target.name} 突圍，但過程中承受了高壓與擦傷（抽咬傷牌庫）！`, 'text-amber-300 font-bold');
          const bCard = drawFromBiteDeck();
          handleBiteCardEffect(bCard, point);
          outcomeTitle = '▲ 驚險救出！突圍時遭遇攔截';
          outcomeLines.push(`⚠️ 突圍時抽取咬傷牌庫 ➔ 【${bCard.label}】：${bCard.desc}`);
        }

        renderRollResolutionInModal({
          actor: point,
          statLabel: `膽識 ${steelCards}`,
          roll,
          outcomeTitle,
          outcomeLines,
          onContinue: () => {
            closeModal();
            if (isModalClosed()) {
              exp.paused = false;
              startReturnTrip();
            }
          }
        });
      };
    }

    function startReturnTrip() {
      const exp = GameState.expedition;
      if (!exp.outboundDist) {
        exp.outboundDist = Math.max(0, Math.round(exp.currentDist || exp.totalDist || 0));
      }
      exp.stage = 'inbound';
      exp.currentDist = 0;
      exp.totalDist = Math.floor(exp.totalDist * 0.75);
      exp.nextEventDist = 300;
      appendExpLog(`🏃 開始撤離返回據點（回程距離 ${exp.totalDist}m）……`, 'text-sky-300');
    }

    function finishPrologueToEnclave() {
      GameState.phase = 'morning';
      GameState.phaseMinutesLeft = PHASE_TOTAL_MINUTES;
      GameState.phaseOutIds = [];
      updateHUD();
      renderEnclaveScreen();
      switchScreen('enclave');
      saveGame('enter_enclave_prologue');
    }

    function completeExpedition() {
      const exp = GameState.expedition;
      exp.finished = true;

      // 戰利品入庫
      GameState.enclave.food += exp.loot.food;
      GameState.enclave.water += exp.loot.water;
      GameState.enclave.meds += exp.loot.meds;
      GameState.enclave.defense += exp.loot.defense;
      GameState.enclave.fuel += exp.loot.fuel;
      GameState.enclave.gearPoints += exp.loot.gearPoints;

      // 扣除本趟遠征實際耗時
      const timeInfo = calcExpeditionActualMinutes(exp);
      const beforeMins = typeof GameState.phaseMinutesLeft === 'number' ? GameState.phaseMinutesLeft : PHASE_TOTAL_MINUTES;
      GameState.phaseMinutesLeft = Math.max(0, beforeMins - timeInfo.totalMinutes);
      const phaseLabel = getPhaseLabel(GameState.phase);

      // 若隊員裝備急救包，自動恢復 1 壓力
      exp.squad.forEach(s => {
        if (s.equip && s.equip.utility === 'medkit' && s.stress > 0) {
          s.stress = Math.max(0, s.stress - 1);
        }
      });

      addEnclaveLog(
        `📦 遠征隊平安返回據點卸貨！帶回：食物 +${exp.loot.food}、飲水 +${exp.loot.water}、藥品 +${exp.loot.meds}、防禦 +${exp.loot.defense}、汽油 +${exp.loot.fuel}、零件 +${exp.loot.gearPoints} Gear。` +
        `（耗時 ${formatMinutesText(timeInfo.totalMinutes)}：往返 ${timeInfo.travelMinutes} 分＋搜刮 ${timeInfo.scavengeMinutes} 分＋遭遇 ${timeInfo.encounterMinutes} 分；${phaseLabel}剩餘 ${formatMinutesText(GameState.phaseMinutesLeft)}）`,
        'text-emerald-400 font-bold'
      );

      setTimeout(() => {
        if (GameState.phaseMinutesLeft <= 0) {
          advanceDayPhase({ skipConfirm: true, reason: 'expedition_return_phase_end' });
        } else {
          updateHUD();
          renderEnclaveScreen();
          switchScreen('enclave');
          saveGame('expedition_return');
        }
      }, 900);
    }

    function completeRelocation(loc) {
      const exp = GameState.expedition;
      exp.finished = true;
      const spec = loc.enclaveSpec;
      GameState.enclave.name = spec.name;
      GameState.enclave.desc = spec.desc;
      GameState.enclave.defense = spec.defense + exp.loot.defense;
      GameState.enclave.advantages = [...spec.advantages];
      GameState.enclave.threatLevel = 1;
      GameState.enclave.food += exp.loot.food;
      GameState.enclave.water += exp.loot.water;
      GameState.enclave.meds += exp.loot.meds;
      GameState.enclave.fuel += exp.loot.fuel;
      GameState.enclave.gearPoints += exp.loot.gearPoints;
      GameState.phaseMinutesLeft = 0;

      // 若佔領警察分局且車庫沒有警車，自動獲得一輛警用巡邏車！
      if ((loc.id === 'police_station' || loc.id === 'precinct') && !GameState.vehicles.some(v => v.type === 'police_car')) {
        GameState.vehicles.push({ id: `veh_${Date.now()}`, ...VEHICLE_SPECS.police_car, broken: false });
        addEnclaveLog(`🚓 清理分局地下車庫時發現一輛完好的「警用巡邏車」！`, 'text-sky-300 font-bold');
      }
      exp.squad.forEach(s => {
        recordMilestone(s, 'relocatedCount', 1);
        triggerPresentStressRelief(s, 'relocate', '成功帶領全隊遷徙至新據點');
      });

      addEnclaveLog(`🏰 【全員遷徙成功】全體倖存者正式進駐「${spec.name}」（耗時整時段 ${PHASE_TOTAL_MINUTES} 分），並解鎖全新據點優勢設施！`, 'text-amber-300 font-black');

      setTimeout(() => {
        advanceDayPhase({ skipConfirm: true, reason: 'relocation_return' });
      }, 1000);
    }


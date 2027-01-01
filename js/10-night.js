    function showConfirmModal({ title = '確認', message, confirmLabel = '確定', cancelLabel = '取消', onConfirm }) {
      if (typeof SoundFX !== 'undefined' && SoundFX.click) SoundFX.click();
      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-gray-700 pb-3">
            <h3 class="text-lg font-black text-white">${title}</h3>
            <button onclick="closeModal()" class="text-gray-400 hover:text-white px-2">✕</button>
          </div>
          <p class="text-sm text-gray-300 leading-relaxed">${message}</p>
          <div class="flex justify-end gap-2.5 pt-2">
            <button id="btnConfirmModalCancel" class="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs transition">${cancelLabel}</button>
            <button id="btnConfirmModalOk" class="px-5 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold text-xs transition">${confirmLabel}</button>
          </div>
        </div>
      `);
      document.getElementById('btnConfirmModalCancel').onclick = () => {
        if (typeof SoundFX !== 'undefined' && SoundFX.click) SoundFX.click();
        closeModal();
      };
      document.getElementById('btnConfirmModalOk').onclick = () => {
        if (typeof SoundFX !== 'undefined' && SoundFX.click) SoundFX.click();
        closeModal();
        if (typeof onConfirm === 'function') onConfirm();
      };
    }
    function getFatePool() {
      return [
        {
          id: 'fate_spoil',
          type: '匱乏惡化',
          title: '夜間老鼠與受潮毀壞了儲糧',
          desc: '深夜巡查時發現部分包裝破損受潮，若不緊急搶救將損失 2 份食物。',
          optA: {
            statKey: 'survival',
            label: '派人連夜搶救分裝',
            resolve: (actor, roll) => {
              if (roll.result === 'triumph') {
                addEnclaveLog('✨ 成功保住了所有儲糧！', 'text-emerald-400');
                return ['✨ 精準重新密封包裝，保住了所有儲糧（食物無損失）！'];
              }
              GameState.enclave.food = Math.max(0, GameState.enclave.food - 1);
              addEnclaveLog('⚠️ 搶救不及，損失了 1 份食物。', 'text-amber-300');
              return ['⚠️ 搶救不及，仍有 1 份食物受潮報廢（食物 -1）。'];
            }
          },
          optB: {
            statKey: null,
            label: '放棄受潮食物，讓大家好好休息（食物 -2）',
            resolve: () => {
              GameState.enclave.food = Math.max(0, GameState.enclave.food - 2);
              addEnclaveLog('📦 丟棄了變質的 2 份食物。', 'text-gray-400');
              return ['📦 丟棄了變質的 2 份食物（食物 -2），眾人獲得充分休息。'];
            }
          }
        },
        {
          id: 'fate_conflict',
          type: '個人衝突爆發',
          title: '據點內爆發物資分配爭執',
          desc: '高壓環境下，成員之間因為守夜輪班與物資配給爆發激烈口角！',
          optA: {
            statKey: 'soul',
            label: '出面調停安撫人心',
            resolve: (actor, roll) => {
              const copExtra = (actor.pastId === 'cop' && actor.pastRevealed) ? '（警察徽章威望生效）' : '';
              if (roll.result === 'triumph' || roll.result === 'edge') {
                addEnclaveLog(`🤝 ${copExtra}成功平息了內部爭吵，眾人重新團結。`, 'text-sky-300');
                return [`🤝 ${copExtra}真誠溝通化解了猜忌，據點重新恢復團結！`];
              }
              applyStress(actor, 1, '衝突');
              addEnclaveLog(`💢 調停失敗，不歡而散（${actor.name} 壓力 +1）。`, 'text-red-400');
              return [`💢 爭執越演越烈，不歡而散（${actor.name} 壓力 +1）。`];
            }
          },
          optB: {
            statKey: 'savagery',
            label: '以強硬姿態壓制異議',
            resolve: (actor, roll) => {
              recordMilestone(actor, 'enforceCount', 1);
              triggerPresentStressRelief(actor, 'enforce', '強硬鎮壓內部爭執');
              const gangExtra = (actor.pastId === 'gangbanger' && actor.pastRevealed) ? '（幫派威嚇氣場生效）' : '';
              if (roll.result === 'triumph') {
                addEnclaveLog(`⚡ ${gangExtra}強硬手腕震懾了全場，無人敢再多言。`, 'text-amber-300');
                return [`⚡ ${gangExtra}強硬手腕徹底震懾全場，無人敢再多言！`];
              }
              GameState.survivors.forEach(s => { if (!s.broken) applyStress(s, 1, '衝突'); });
              addEnclaveLog('🔥 高壓統治引發反感，全員壓力 +1！', 'text-red-400');
              return ['🔥 高壓手段引發眾人反感，全員壓力 +1！'];
            }
          }
        },
        {
          id: 'fate_storm',
          type: '優勢故障或損壞',
          title: '強風暴雨沖垮了外圍警戒線',
          desc: '台北盆地的豪雨讓外圍鐵絲網與木板鬆動，據點防禦力下滑！',
          optA: {
            statKey: null,
            label: '冒雨搶修圍籬（防禦 -1，抽咬傷牌庫）',
            resolve: (actor) => {
              GameState.enclave.defense = Math.max(0, GameState.enclave.defense - 1);
              const bCard = drawFromBiteDeck();
              handleBiteCardEffect(bCard, actor);
              return [`🌧️ 冒雨搶修保住大半防線（防禦 -1），但抽到咬傷牌庫【${bCard.label}】！`];
            }
          },
          optB: {
            statKey: null,
            label: '退守內層等待天亮（防禦 -2）',
            resolve: () => {
              GameState.enclave.defense = Math.max(0, GameState.enclave.defense - 2);
              addEnclaveLog('🛡️ 放棄外圍防線，據點防禦下降 2 點。', 'text-amber-300');
              return ['🛡️ 放棄外圍防線退守內層（據點防禦 -2）。'];
            }
          }
        },
        {
          id: 'fate_horde',
          type: '周邊環境生出敵意',
          title: '附近街區的屍群正在向本棟大樓聚集',
          desc: '遠處傳來低沉的屍吼共振，周邊喪屍密度顯著升高！',
          optA: {
            statKey: 'steel',
            label: '熄滅所有燈火並穩住眾人呼吸保持靜默',
            resolve: (actor, roll) => {
              if (roll.result === 'triumph') {
                addEnclaveLog('🌑 眾人完美隱匿氣息，屍群毫無察覺地經過樓下！', 'text-emerald-400');
                return ['🌑 眾人在黑暗中屏息靜默，屍群毫無察覺地走遠了（威脅未上升）！'];
              }
              GameState.enclave.threatLevel = Math.min(5, GameState.enclave.threatLevel + 1);
              addEnclaveLog('🌑 眾人在黑暗中屏息度過一夜，周邊屍潮威脅上升。', 'text-amber-300');
              return ['🌑 雖然躲過破門，但部分喪屍仍徘徊在樓下（周邊威脅 +1）。'];
            }
          },
          optB: {
            statKey: null,
            label: '消耗 1 食物製作誘餌引開部分屍群',
            resolve: () => {
              if (GameState.enclave.food > 0) {
                GameState.enclave.food -= 1;
                addEnclaveLog('🧨 丟出誘餌成功引開部分屍群，維持了周邊安全。', 'text-emerald-400');
                return ['🧨 丟出誘餌（食物 -1）成功將屍群引向隔壁街區！'];
              }
              GameState.enclave.threatLevel = Math.min(5, GameState.enclave.threatLevel + 1);
              addEnclaveLog('⚠️ 沒有多餘物資可當誘餌，屍群進一步逼近！', 'text-red-400');
              return ['⚠️ 倉庫沒有多餘食物可當誘餌，屍群進一步逼近（周邊威脅 +1）！'];
            }
          }
        },
        {
          id: 'fate_radio',
          type: '微弱無線電訊號',
          title: '深夜收音機傳來倖存者互助頻道',
          desc: '凌晨兩點，調頻收音機突然傳出斷斷續續的人聲，報出附近巷弄的補給藏匿點密碼。',
          optA: {
            statKey: 'steel',
            label: '冷靜記錄座標並比對台北街區地圖',
            resolve: (actor, roll) => {
              if (roll.result === 'triumph' || roll.result === 'edge') {
                GameState.enclave.food += 2;
                GameState.enclave.water += 2;
                addEnclaveLog('📻 成功破譯暗號並在樓下信箱找到互助補給（食物 +2、飲水 +2）！', 'text-emerald-400');
                return ['📻 成功破譯暗號並取得互助補給（食物 +2、飲水 +2）！'];
              }
              addEnclaveLog('📻 雜訊干擾嚴重，未能聽清完整座標。', 'text-gray-400');
              return ['📻 雜訊干擾過大，訊號隨即中斷。'];
            }
          },
          optB: {
            statKey: null,
            label: '關閉電源避免暴露位置，安心睡覺（全員壓力 -1）',
            resolve: () => {
              GameState.survivors.forEach(s => { if (!s.broken) s.stress = Math.max(0, s.stress - 1); });
              addEnclaveLog('💤 謹慎關閉無線電安心休養，全員壓力 -1。', 'text-sky-300');
              return ['💤 謹慎切斷訊號安心入睡，全員恢復 1 格壓力！'];
            }
          }
        },
        {
          id: 'fate_water_pipe',
          type: '老舊管線滲水',
          title: '頂樓水塔管線出現裂縫',
          desc: '老舊公寓的水管在夜間發出異響，若不趕緊接水與修補將浪費珍貴水源。',
          optA: {
            statKey: 'survival',
            label: '連夜用帆布與水桶搶接並修補管線',
            resolve: (actor, roll) => {
              if (roll.result === 'triumph') {
                GameState.enclave.water += 3;
                addEnclaveLog('💧 巧妙接滿了三個大水桶（飲水 +3）！', 'text-emerald-400');
                return ['💧 不僅修好管線，還接滿了三個大水桶（飲水 +3）！'];
              }
              GameState.enclave.water += 1;
              addEnclaveLog('💧 勉強接住部分漏水（飲水 +1）。', 'text-sky-300');
              return ['💧 勉強接住部分漏水（飲水 +1）。'];
            }
          },
          optB: {
            statKey: null,
            label: '不管管線，優先檢查門鎖安全（防禦 +1）',
            resolve: () => {
              GameState.enclave.defense += 1;
              addEnclaveLog('🔒 巡檢並加固了所有門鎖（據點防禦 +1）。', 'text-sky-300');
              return ['🔒 巡檢並加固了所有門鎖（據點防禦 +1）。'];
            }
          }
        },
        {
          id: 'fate_nightmare',
          type: '末日夢魘與失眠',
          title: '遠處的警笛與哀嚎讓人難以入眠',
          desc: '凌晨時分遠方傳來零星槍聲與建築倒塌聲，眾人回想起災變前的生活而陷入低潮。',
          optA: {
            statKey: 'soul',
            label: '泡熱茶聚在一起分享彼此的故事',
            resolve: (actor, roll) => {
              if (roll.result === 'triumph' || roll.result === 'edge') {
                GameState.survivors.forEach(s => { if (!s.broken) s.stress = Math.max(0, s.stress - 1); });
                addEnclaveLog('🕯️ 溫暖的陪伴驅散了陰霾，全員壓力 -1！', 'text-emerald-400');
                return ['🕯️ 彼此的傾聽與陪伴撫慰了創傷，全員壓力 -1！'];
              }
              addEnclaveLog('🕯️ 眾人沉默地喝完茶，各自回房休息。', 'text-gray-400');
              return ['🕯️ 眾人沉默地度過了平靜的一夜。'];
            }
          },
          optB: {
            statKey: null,
            label: '趁著睡不著擦拭保養武器（下次遠征武器更順手，防禦 +1）',
            resolve: () => {
              GameState.enclave.defense += 1;
              addEnclaveLog('🗡️ 眾人將精神轉化為戰備，據點防禦 +1。', 'text-amber-300');
              return ['🗡️ 眾人擦拭武器並檢查防線，據點防禦 +1。'];
            }
          }
        },
        {
          id: 'fate_stray_cache',
          type: '隔壁空屋的遺留物',
          title: '巡夜時發現隔壁頂加陽台遺留的露營箱',
          desc: '手電筒照到隔壁棟陽台角落放著一個防水露營箱，似乎是屋主來不及帶走的。',
          optA: {
            statKey: 'survival',
            label: '架設木板跨過去取回露營箱',
            resolve: (actor, roll) => {
              if (roll.result === 'triumph' || roll.result === 'edge') {
                GameState.enclave.food += 2;
                GameState.enclave.gearPoints += 2;
                addEnclaveLog('🎒 順利取回露營箱！獲得食物 +2、零件 +2 Gear！', 'text-emerald-400');
                return ['🎒 順利取回防水露營箱（食物 +2、零件 +2 Gear）！'];
              }
              applyStress(actor, 1, '趕路');
              addEnclaveLog(`⚠️ 木板險些斷裂，${actor.name} 嚇出一身冷汗（壓力 +1）。`, 'text-amber-300');
              return [`⚠️ 木板險些滑落，${actor.name} 驚險爬回（壓力 +1）。`];
            }
          },
          optB: {
            statKey: null,
            label: '太危險了，不冒無謂風險',
            resolve: () => {
              addEnclaveLog('🛡️ 決定不冒險跨棟，平安度過一夜。', 'text-gray-400');
              return ['🛡️ 穩健為上，全員平安度過一夜。'];
            }
          }
        }
      ];
    }

    function peekNextFateCard() {
      if (!GameState.fateDeck || GameState.fateDeck.length === 0) {
        GameState.fateDeck = shuffleArray(getFatePool());
      }
      return GameState.fateDeck[GameState.fateDeck.length - 1];
    }

    function drawNextFateCard() {
      if (!GameState.fateDeck || GameState.fateDeck.length === 0) {
        GameState.fateDeck = shuffleArray(getFatePool());
      }
      return GameState.fateDeck.pop();
    }

    function resolveNightPhase() {
      SoundFX.cardFlip();
      const activeSurvivors = GameState.survivors.filter(s => !s.broken);
      const count = activeSurvivors.length;
      let nightSummaryLines = [];

      // 0. 先結算每位倖存者的「睡前休整與守夜」指派
      let guardBonusDef = 0;
      const hasDoctorRevealed = activeSurvivors.some(s => s.pastId === 'doctor' && s.pastRevealed);
      activeSurvivors.forEach(s => {
        const nTask = GameState.nightAssignments[s.id] || 'rest';
        if (nTask === 'treat') {
          if (s.stress === 0) {
            nightSummaryLines.push(`💤 ${s.name} 目前毫無壓力，省下藥品改為正常休息。`);
          } else if (GameState.enclave.meds > 0) {
            GameState.enclave.meds -= 1;
            const before = s.stress;
            const healAmt = hasDoctorRevealed ? 3 : 2;
            s.stress = Math.max(0, s.stress - healAmt);
            nightSummaryLines.push(`💊 ${s.name} 使用藥品療傷${hasDoctorRevealed ? '（急診醫師照護加成）' : ''}（藥品 -1，壓力 ${before}➔${s.stress}）。`);
          } else {
            nightSummaryLines.push(`⚠️ ${s.name} 想用藥療傷但倉庫已無藥品。`);
          }
        } else if (nTask === 'feast') {
          if (GameState.enclave.food > count && GameState.enclave.water > count) {
            GameState.enclave.food -= 1;
            GameState.enclave.water -= 1;
            activeSurvivors.forEach(m => { m.stress = Math.max(0, m.stress - 1); });
            nightSummaryLines.push(`🍲 ${s.name} 額外加餐鼓舞士氣（食 -1/水 -1，全隊壓力 -1）！`);
          } else {
            nightSummaryLines.push(`⚠️ ${s.name} 想加餐但扣除今晚基本日耗後餘糧不足。`);
          }
        } else if (nTask === 'guard') {
          const guardRoll = drawSurvivorMove(getEffectiveStat(s, 'steel'), s);
          if (guardRoll.result === 'triumph' || guardRoll.result === 'edge') {
            guardBonusDef += 2;
            GameState.enclave.threatLevel = Math.max(1, GameState.enclave.threatLevel - 1);
            nightSummaryLines.push(`🔦 ${s.name}【夜間守夜：成功】嚴密巡邏警戒，今晚臨時防禦 +2 且威脅 -1！`);
          } else {
            nightSummaryLines.push(`🔦 ${s.name}【夜間守夜：失手】雨夜視線昏暗，守夜效果有限。`);
          }
        }
      });

      // 1. 扣除每日基礎食物與飲水（糧水充足過夜自動恢復 1 格壓力）
      let foodShort = Math.max(0, count - GameState.enclave.food);
      let waterShort = Math.max(0, count - GameState.enclave.water);
      GameState.enclave.food = Math.max(0, GameState.enclave.food - count);
      GameState.enclave.water = Math.max(0, GameState.enclave.water - count);

      if (foodShort > 0 || waterShort > 0) {
        addEnclaveLog(`🥀 【物資短缺】今晚缺乏足夠食物或飲水！全員承受飢渴與恐慌（壓力 +1）。`, 'text-red-400 font-bold');
        activeSurvivors.forEach(s => {
          const before = s.stress;
          applyStress(s, 1, '飢渴');
          nightSummaryLines.push(`🥀 物資短缺：${s.name} 壓力 ${before} ➔ ${s.stress}/5`);
        });
      } else {
        activeSurvivors.forEach(s => {
          const before = s.stress;
          if (!s.traumas.some(t => t.id === 'cold')) relieveStress(s, 1, '溫飽休息');
          if (before !== s.stress) nightSummaryLines.push(`🥫 溫飽休息：${s.name} 壓力 ${before} ➔ ${s.stress}/5`);
        });
        addEnclaveLog(`🥫 分配了 ${count} 份食物與 ${count} 份飲水，溫飽與休息使全員恢復 1 格壓力！`, 'text-emerald-300');
      }

      // 2. 結算 Stay of Execution（已遭咬傷者在完成任務後於今夜壯烈落幕）
      GameState.survivors.forEach(s => {
        if (s.bitten && !s.broken) {
          s.broken = true;
          GameState.enclave.gearPoints += 3;
          GameState.survivors.forEach(m => {
            if (!m.broken && m.id !== s.id) m.stress = Math.max(0, m.stress - 1);
          });
          addEnclaveLog(`🕯️ 【臨終壯舉落幕】${s.name} 在生命最後一刻將所有隨身物資整頓好（零件 +3 Gear）並激勵全隊（全員壓力 -1），隨後安詳閉上雙眼……`, 'text-red-500 font-black');
        }
      });

      // 檢查主角是否死亡或精神崩潰
      const hero = GameState.survivors[0];
      if (!hero || hero.broken) {
        triggerGameOver(hero && hero.bitten ? '你被喪屍咬傷後燃盡最後一絲力氣，守護了同伴直到最後一刻。' : '無盡的恐懼與創傷徹底擊垮了你的理智。');
        return;
      }

      // 3. 抽一張不重複的 FATE 命運卡
      const fate = GameState.tonightFatePreview || drawNextFateCard();
      if (GameState.tonightFatePreview && GameState.fateDeck.length > 0 && GameState.fateDeck[GameState.fateDeck.length - 1].id === fate.id) {
        GameState.fateDeck.pop();
      }
      GameState.tonightFatePreview = null;

      const optACards = fate.optA.statKey ? getEffectiveStat(hero, fate.optA.statKey) : 0;
      const optBCards = fate.optB.statKey ? getEffectiveStat(hero, fate.optB.statKey) : 0;
      const optATag = fate.optA.statKey ? `（抽${STAT_META[fate.optA.statKey].label} ${optACards} 張）` : '（免檢定）';
      const optBTag = fate.optB.statKey ? `（抽${STAT_META[fate.optB.statKey].label} ${optBCards} 張）` : '（免檢定）';

      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-gray-700 pb-3">
            <div>
              <span class="text-xs font-mono-tech text-amber-400">FATE DECK // 夜間結算與命運考驗</span>
              <h3 class="text-xl font-black text-white mt-0.5">【${fate.type}】${fate.title}</h3>
            </div>
            <span class="stamp-red">DAY ${GameState.day} NIGHT</span>
          </div>

          ${nightSummaryLines.length > 0 ? `
            <div class="bg-[#0e131a] border border-gray-700 rounded-lg p-2.5 text-xs text-gray-300 space-y-1">
              <div class="font-bold text-amber-300">📋 今晚休整與日耗結算明細：</div>
              ${nightSummaryLines.map(l => `<div>${l}</div>`).join('')}
            </div>
          ` : ''}

          ${renderActorStatusBar(hero)}

          <p class="dossier-card rounded-lg p-4 text-sm text-stone-900 leading-relaxed">${fate.desc}</p>
          <div class="grid grid-cols-1 gap-2.5">
            <button id="btnFateA" class="p-3 rounded-lg bg-red-800 hover:bg-red-700 text-white font-bold text-sm text-left transition">${fate.optA.label} ${optATag}</button>
            <button id="btnFateB" class="p-3 rounded-lg bg-[#1d2530] hover:bg-[#273240] text-gray-200 font-bold text-sm text-left border border-gray-600 transition">${fate.optB.label} ${optBTag}</button>
          </div>
        </div>
      `);

      const advanceToNextMorning = () => {
        closeModal();
        // 夜間屍潮襲擊檢定：若威脅度 > 防禦力 + 守夜加成，發生夜間破門危機
        if (GameState.enclave.threatLevel > getTotalEnclaveDefense() + guardBonusDef + 1) {
          addEnclaveLog(`🚨 【夜間屍潮襲擊】周邊屍群突破薄弱防禦！防禦力不足導致眾人驚慌失措（全員壓力 +1）！`, 'text-red-500 font-bold');
          GameState.survivors.forEach(s => { if (!s.broken) applyStress(s, 1, '戰鬥'); });
          if (GameState.survivors[0].broken) {
            triggerGameOver('據點防線在深夜徹底崩潰，絕望吞噬了最後的倖存者。');
            return;
          }
        }
        GameState.day += 1;
        GameState.phase = 'morning';
        GameState.phaseMinutesLeft = PHASE_TOTAL_MINUTES;
        GameState.phaseOutIds = [];
        GameState.nightStep = 'rest';
        GameState.stressReliefToday = {};
        if (typeof applyLocationDecay === 'function') applyLocationDecay();
        renderEnclaveScreen();
        saveGame('night_settlement_complete');

        // 第 7 天起解鎖「台北撤離廣播終局抉擇」
        if (GameState.day === 7) {
          triggerEvacuationMilestoneModal();
        }
      };

      const handleFateOption = (opt) => {
        if (!lockModalButtons()) return;
        if (opt.statKey) {
          let extraPastCard = 0;
          if (fate.id === 'fate_conflict' && opt.statKey === 'soul' && hero.pastId === 'cop' && hero.pastRevealed) extraPastCard = 1;
          if (fate.id === 'fate_conflict' && opt.statKey === 'savagery' && hero.pastId === 'gangbanger' && hero.pastRevealed) extraPastCard = 1;
          const cards = getEffectiveStat(hero, opt.statKey) + extraPastCard;
          const roll = drawSurvivorMove(cards, hero);
          const lines = opt.resolve(hero, roll);
          renderRollResolutionInModal({
            actor: hero,
            statLabel: `${STAT_META[opt.statKey].label} ${cards}`,
            roll,
            outcomeTitle: roll.result === 'triumph' ? '★ 檢定大成功！' : roll.result === 'edge' ? '▲ 檢定險勝！' : '✕ 檢定失手！',
            outcomeLines: lines,
            onContinue: advanceToNextMorning
          });
        } else {
          const lines = opt.resolve(hero, null);
          renderOutcomeOnlyModal({
            title: '📜 夜間抉擇結果',
            lines,
            onContinue: advanceToNextMorning
          });
        }
      };

      document.getElementById('btnFateA').onclick = () => handleFateOption(fate.optA);
      document.getElementById('btnFateB').onclick = () => handleFateOption(fate.optB);
    }

    function triggerEvacuationMilestoneModal() {
      SoundFX.pauseChime();
      const activeCount = GameState.survivors.filter(s => !s.broken).length;
      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-emerald-700 pb-3">
            <div>
              <span class="text-xs font-mono-tech text-emerald-400">DAY 7 MILESTONE // 松山軍用機場救援廣播</span>
              <h3 class="text-xl font-black text-white mt-0.5">電台傳來最後一班撤離運輸機的座標！</h3>
            </div>
            <span class="stamp-red">EVACUATION</span>
          </div>
          <div class="dossier-card rounded-lg p-4 text-sm text-stone-950 space-y-2">
            <p class="font-bold">你們在台北煉獄中撐過了最致命的頭七天！目前據點共有 ${activeCount} 名倖存者。</p>
            <p>你可以選擇立刻帶領全隊前往松山機場搭乘撤離班機迎來<strong>「台北生還結局」</strong>，或者選擇繼續留在台北經營據點、挑戰無盡末日生存！</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button id="btnChooseEvacWin" class="py-3 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-black text-sm transition">
              🚁 搭乘撤離班機（達成生還結局）
            </button>
            <button id="btnChooseEndless" class="py-3 px-4 rounded-lg bg-[#1d2530] hover:bg-[#273240] border border-gray-600 text-gray-200 font-bold text-sm transition">
              🏙️ 留在台北繼續求生（無盡模式）
            </button>
          </div>
        </div>
      `);

      document.getElementById('btnChooseEvacWin').onclick = () => {
        if (!lockAndCloseModal()) return;
        document.getElementById('gameOverTitle').textContent = '🚁 突破台北屍海，成功搭乘撤離班機！';
        document.getElementById('gameOverTitle').className = 'text-3xl font-black text-emerald-400';
        triggerGameOver(`歷經 ${GameState.day} 天的血淚求生，你成功護送 ${activeCount} 名倖存者登上撤離運輸機，在雨夜中告別了淪陷的台北盆地。`);
      };

      document.getElementById('btnChooseEndless').onclick = () => {
        if (!lockAndCloseModal()) return;
        addEnclaveLog('🏙️ 你關閉了撤離廣播，決定將這座台北據點打造成末日中的永恆家園！', 'text-amber-300 font-bold');
      };
    }

    function renderOutcomeOnlyModal({ title, lines, onContinue }) {
      showModal(`
        <div class="space-y-4">
          <div class="border-b border-gray-700 pb-3">
            <span class="text-xs font-mono-tech text-sky-400">ACTION OUTCOME // 行動結果</span>
            <h3 class="text-xl font-black text-white mt-0.5">${title}</h3>
          </div>
          <div class="dossier-card rounded-lg p-4 space-y-1.5 text-sm text-stone-950">
            ${lines.map(line => `<div class="font-medium leading-relaxed">${line}</div>`).join('')}
          </div>
          <button id="btnConfirmPlainOutcome" class="w-full py-3 rounded-lg bg-red-700 hover:bg-red-600 text-white font-black text-sm transition">
            確認並繼續 ➔
          </button>
        </div>
      `);

      document.getElementById('btnConfirmPlainOutcome').onclick = () => {
        if (!lockModalButtons()) return;
        onContinue();
      };
    }

    function renderActorStatusBar(pc) {
      if (!pc) return '';
      const arm = pc.equip && pc.equip.armor ? EQUIPMENT_CATALOG[pc.equip.armor] : null;
      return `
        <div class="bg-[#0e131a] border border-gray-800 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="font-bold text-white">執行者：${pc.name}</span>
            <span class="text-gray-400">壓力 ${pc.stress}/5</span>
            ${arm ? `<span class="text-emerald-400">🛡️ ${arm.name}</span>` : ''}
          </div>
          <div class="font-mono-tech text-[11px] text-amber-300">
            狠:${getEffectiveStat(pc,'savagery')} 情:${getEffectiveStat(pc,'soul')} 膽:${getEffectiveStat(pc,'steel')} 求:${getEffectiveStat(pc,'survival')}
          </div>
        </div>
      `;
    }

    function renderRollResolutionInModal({ actor, statLabel, roll, outcomeTitle, outcomeLines, onContinue }) {
      const cardNames = {
        triumph: '★ 大成功',
        edge: '▲ 險勝',
        opportunity: '⚡ 轉機',
        miss: '✕ 失手'
      };
      showModal(`
        <div class="space-y-4">
          <div class="border-b border-gray-700 pb-3">
            <span class="text-xs font-mono-tech text-amber-400">SURVIVOR DECK // 檢定翻牌結果（${actor.name}・${statLabel}）</span>
            <h3 class="text-xl font-black text-white mt-0.5">${outcomeTitle}</h3>
          </div>
          <div class="flex flex-wrap gap-2">
            ${roll.drawn.map(c => `
              <span class="px-2.5 py-1 rounded border text-xs font-black ${c === 'triumph' ? 'bg-emerald-950 border-emerald-400 text-emerald-200' : c === 'edge' ? 'bg-amber-950 border-amber-400 text-amber-200' : c === 'opportunity' ? 'bg-sky-950 border-sky-400 text-sky-200' : 'bg-zinc-900 border-zinc-600 text-zinc-400'}">
                ${cardNames[c] || c}
              </span>
            `).join('')}
          </div>
          <div class="dossier-card rounded-lg p-4 space-y-1.5 text-sm text-stone-950">
            ${outcomeLines.map(line => `<div class="font-medium leading-relaxed">${line}</div>`).join('')}
          </div>
          <button id="btnConfirmRollOutcome" class="w-full py-3 rounded-lg bg-red-700 hover:bg-red-600 text-white font-black text-sm transition">
            確認並繼續 ➔
          </button>
        </div>
      `);

      document.getElementById('btnConfirmRollOutcome').onclick = () => {
        if (!lockModalButtons()) return;
        onContinue();
      };
    }

    function updateHUD() {
      const resBar = document.getElementById('hudResourceBar');
      const subTitle = document.getElementById('hudSubTitle');
      if (GameState.screen === 'charCreate' || GameState.screen === 'outbreak') {
        resBar.classList.add('hidden');
        subTitle.textContent = 'Day-0 災難爆發前夕';
        return;
      }

      resBar.classList.remove('hidden');
      const phaseTag = GameState.phase === 'night'
        ? '夜晚'
        : `${getPhaseLabel(GameState.phase)} 剩餘 ${formatMinutesText(GameState.phaseMinutesLeft)}`;
      subTitle.textContent = `Day ${GameState.day}・${phaseTag} ｜ ${GameState.enclave.name}`;
      document.getElementById('hudFood').textContent = GameState.enclave.food;
      document.getElementById('hudWater').textContent = GameState.enclave.water;
      document.getElementById('hudMeds').textContent = GameState.enclave.meds;
      document.getElementById('hudDefense').textContent = getTotalEnclaveDefense();
      document.getElementById('hudFuel').textContent = GameState.enclave.fuel;
      document.getElementById('hudGear').textContent = GameState.enclave.gearPoints;

      const rem = GameState.biteDeck.length;
      const prob = rem > 0 ? ((1 / rem) * 100).toFixed(1) : '100.0';
      document.getElementById('hudBiteCount').textContent = `${rem}/15`;
      document.getElementById('hudBiteProb').textContent = `${prob}%`;
    }

    function switchScreen(target) {
      GameState.screen = target;
      const map = {
        charCreate: 'screenCharCreate',
        outbreak: 'screenOutbreak',
        expedition: 'screenExpedition',
        enclave: 'screenEnclave',
        gameOver: 'screenGameOver'
      };
      Object.entries(map).forEach(([key, elId]) => {
        const el = document.getElementById(elId);
        if (el) el.classList.toggle('hidden', key !== target);
      });
      updateHUD();
    }

    function triggerGameOver(reasonText) {
      document.getElementById('gameOverReason').textContent = reasonText;
      document.getElementById('statDaysSurvived').textContent = `${GameState.day} 天`;
      document.getElementById('statRescuedCount').textContent = `${GameState.statsSummary.rescued} 人`;
      document.getElementById('statExpeditions').textContent = `${GameState.statsSummary.expeditions} 次`;
      switchScreen('gameOver');
    }

    // 據點三大分頁按鈕切換
    document.querySelectorAll('.enc-tab-btn').forEach(btn => {
      btn.onclick = () => {
        SoundFX.click();
        GameState.enclaveTab = btn.dataset.encTab;
        document.querySelectorAll('.enc-tab-btn').forEach(b => {
          b.className = 'enc-tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold bg-[#161b22] text-gray-300 hover:bg-[#1f2630] border border-[#2e3744] transition';
        });
        btn.className = 'enc-tab-btn px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold bg-red-800 text-white border border-red-500 transition';
        renderEnclaveScreen();
      };
    });

    function addEnclaveLog(text, colorClass = 'text-gray-300') {
      GameState.enclaveLogs.unshift({ day: GameState.day, text, colorClass });
      const box = document.getElementById('enclaveLogBox');
      if (!box) return;
      box.innerHTML = GameState.enclaveLogs.map(item => `
        <div class="${item.colorClass} border-b border-gray-800/60 pb-1">
          <span class="font-mono-tech text-[10px] text-gray-500 mr-1">[D${item.day}]</span>${item.text}
        </div>
      `).join('');
    }

    function showModal(html, wide = false) {
      GameState.modalLocked = false;
      const content = document.getElementById('modalContent');
      content.classList.toggle('max-w-6xl', Boolean(wide));
      content.classList.toggle('max-w-2xl', !wide);
      content.innerHTML = html;
      document.getElementById('modalBackdrop').classList.remove('hidden');
    }

    function closeModal() {
      const content = document.getElementById('modalContent');
      if (content) {
        content.classList.remove('max-w-6xl');
        content.classList.add('max-w-2xl');
      }
      document.getElementById('modalBackdrop').classList.add('hidden');
    }

    function isModalClosed() {
      return document.getElementById('modalBackdrop').classList.contains('hidden');
    }

    function lockModalButtons() {
      if (GameState.modalLocked) return false;
      GameState.modalLocked = true;
      document.querySelectorAll('#modalContent button').forEach(btn => {
        btn.disabled = true;
      });
      return true;
    }

    function lockAndCloseModal() {
      if (!lockModalButtons()) return false;
      closeModal();
      return true;
    }

    // 速度按鈕切換
    document.querySelectorAll('.speed-btn').forEach(btn => {
      btn.onclick = () => {
        SoundFX.click();
        GameState.speedMultiplier = Number(btn.dataset.speed);
        document.querySelectorAll('.speed-btn').forEach(b => {
          b.className = 'speed-btn px-2.5 py-1 rounded text-xs font-mono-tech bg-[#1c232d] text-gray-300 hover:bg-[#28313f]';
        });
        btn.className = 'speed-btn px-2.5 py-1 rounded text-xs font-mono-tech bg-red-700 text-white font-bold';
      };
    });

    // 遠征中緊急中斷撤離按鈕
    document.getElementById('btnEmergencyRetreat').onclick = () => {
      const exp = GameState.expedition;
      if (!exp || exp.paused || exp.finished) return;
      if (exp.plan.location.type === 'prologue') {
        appendExpLog('⚠️ 序章突圍尚未建立安全屋，無法提前撤退！', 'text-amber-400');
        return;
      }
      if (exp.stage === 'inbound') {
        appendExpLog('🏃 小隊目前已經在返回據點的路上！', 'text-sky-300');
        return;
      }
      SoundFX.click();
      appendExpLog('🚨 隊長下達「緊急中斷撤離」指令！小隊立刻帶著現有戰利品轉身折返據點！', 'text-amber-300 font-bold');
      startReturnTrip();
    };

    // 音效開關
    document.getElementById('btnToggleAudio').onclick = (e) => {
      const on = SoundFX.toggle();
      e.target.textContent = on ? '🔊 音效：開' : '🔇 音效：關';
    };

    // 規則速查視窗
    document.getElementById('btnShowRules').onclick = () => {
      SoundFX.click();
      showModal(`
        <div class="space-y-4">
          <div class="flex items-center justify-between border-b border-gray-700 pb-2">
            <h3 class="text-lg font-black text-white">📖 Taipei Z'ty｜台北屍起來 核心規則速查</h3>
            <button onclick="closeModal()" class="text-gray-400 hover:text-white px-2">✕</button>
          </div>
          <div class="text-xs sm:text-sm text-gray-300 space-y-2.5 leading-relaxed">
            <p><strong class="text-emerald-400">1. Survivor Deck（11張，每次判定重洗）：</strong>6 張失手、3 張險勝、1 張大成功、1 張轉機。屬性值為幾就抽幾張取最佳；若抽到「轉機」且當前壓力 &lt; 4，系統會自動消耗 1 格壓力發動 <em>Push Yourself</em> 升級為大成功。</p>
            <p><strong class="text-red-400">2. Bite Deck（15張，抽到 Bite 前絕不重洗）：</strong>5 張安全、4 張更多喪屍、4 張東西壞了、1 張局勢惡化、1 張咬傷。隨著牌庫變薄，抽中咬傷的機率會越來越高！</p>
            <p><strong class="text-amber-400">3. 壓力與創傷：</strong>每位倖存者（含救回的夥伴）皆為全屬性 PC 規格，擁有 5 格壓力軌。滿 5 格會覺醒一張負面「創傷」並清空壓力；累計 4 張創傷即精神崩潰。</p>
            <p><strong class="text-sky-400">4. 據點三階段循環：</strong>晨間指派遠征或留守 → 白天像素橫向卷軸執行（遇關鍵事件自動智慧暫停）→ 夜間消耗糧水並抽一張 Fate 命運卡。</p>
          </div>
          <div class="flex justify-end">
            <button onclick="closeModal()" class="px-4 py-2 rounded-lg bg-red-700 text-white font-bold text-xs">了解</button>
          </div>
        </div>
      `);
    };


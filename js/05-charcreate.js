    // ============================================================================
    // 5. 角色創建與 Day-0 開局流程
    // ============================================================================
    function renderCharCreation() {
      const grid = document.getElementById('pastSelectionGrid');
      grid.innerHTML = '';

      Object.values(PAST_CARDS).forEach(past => {
        const isSelected = GameState.selectedPastId === past.id;
        const card = document.createElement('div');
        card.className = `cursor-pointer rounded-xl p-4 transition-all border-2 ${
          isSelected
            ? 'bg-[#22191b] border-red-600 shadow-[0_0_20px_rgba(185,28,28,0.35)]'
            : 'bg-[#12161d] border-[#29323f] hover:border-gray-500'
        }`;
        card.onclick = () => {
          SoundFX.click();
          GameState.selectedPastId = past.id;
          GameState.stats = { ...past.defaultStats };
          GameState.swapSelectedStat = null;
          renderCharCreation();
        };

        card.innerHTML = `
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-mono-tech text-gray-400 uppercase">${past.en}</span>
            <span class="text-[11px] px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800/60">${past.tag}</span>
          </div>
          <h3 class="text-xl font-black text-white mb-2">${past.name}</h3>
          <div class="text-xs text-gray-300 space-y-1.5 bg-black/30 p-2.5 rounded-lg border border-white/5">
            <div><span class="text-amber-400 font-bold">初始武器：</span>${past.weapon}</div>
            <div><span class="text-amber-400 font-bold">揭露條件：</span>${past.revealCond}</div>
            <div class="text-gray-400 leading-relaxed">${past.effectText}</div>
          </div>
        `;
        grid.appendChild(card);
      });

      
      const portrait = document.getElementById('charCreatePortrait');
      if (portrait) {
        if (GameState.selectedPastId === 'cop') {
          const titleImg = document.querySelector('#screenTitle img');
          if (titleImg && !portrait.src) portrait.src = titleImg.src;
          portrait.style.display = 'block';
          const nameInput = document.getElementById('inputHeroName');
          if (nameInput && (!nameInput.value.trim() || nameInput.value.trim() === '林志豪')) nameInput.value = '陳建宏';
        } else {
          portrait.style.display = 'none';
        }
      }
      renderStatSwapGrid();
    }

    function renderStatSwapGrid() {
      const grid = document.getElementById('statSwapGrid');
      grid.innerHTML = '';

      Object.values(STAT_META).forEach(meta => {
        const val = GameState.stats[meta.key];
        const isSelected = GameState.swapSelectedStat === meta.key;

        const box = document.createElement('div');
        box.className = `cursor-pointer rounded-lg p-3 border-2 transition select-none ${
          isSelected
            ? 'bg-amber-950/50 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
            : 'bg-[#141922] border-[#2a3342] hover:border-gray-500'
        }`;
        box.onclick = () => {
          SoundFX.click();
          if (!GameState.swapSelectedStat) {
            GameState.swapSelectedStat = meta.key;
          } else if (GameState.swapSelectedStat === meta.key) {
            GameState.swapSelectedStat = null;
          } else {
            const firstKey = GameState.swapSelectedStat;
            const temp = GameState.stats[firstKey];
            GameState.stats[firstKey] = GameState.stats[meta.key];
            GameState.stats[meta.key] = temp;
            GameState.swapSelectedStat = null;
          }
          renderStatSwapGrid();
        };

        box.innerHTML = `
          <div class="flex items-center justify-between">
            <span class="text-sm font-black text-white">${meta.label}</span>
            <span class="text-2xl font-mono-tech font-black ${val === 3 ? 'text-red-400' : val === 1 ? 'text-gray-500' : 'text-amber-300'}">${val}</span>
          </div>
          <div class="text-[10px] font-mono-tech text-gray-500">${meta.en}</div>
          <p class="text-[11px] text-gray-400 mt-1 line-clamp-1">${meta.desc}</p>
        `;
        grid.appendChild(box);
      });
    }

    // 開場隨機姓名與隨機身分/屬性按鈕
    const RANDOM_TAIPEI_NAMES = [
      '林志豪', '陳冠宇', '張雅婷', '李宗翰', '王怡君', '黃俊傑',
      '吳佳穎', '劉建宏', '蔡佩珊', '楊承翰', '許雅雯', '鄭家豪',
      '周子軒', '賴文賓', '沈語彤', '郭明哲', '謝欣妤', '曾柏宇'
    ];

    document.getElementById('btnRandomName').onclick = () => {
      SoundFX.click();
      const input = document.getElementById('inputHeroName');
      const pool = RANDOM_TAIPEI_NAMES.filter(n => n !== input.value);
      input.value = pool[Math.floor(Math.random() * pool.length)];
    };

    document.getElementById('btnRandomAllChar').onclick = () => {
      SoundFX.cardFlip();
      const pastKeys = Object.keys(PAST_CARDS);
      GameState.selectedPastId = pastKeys[Math.floor(Math.random() * pastKeys.length)];
      const vals = shuffleArray([3, 2, 2, 1]);
      GameState.stats = {
        savagery: vals[0],
        soul: vals[1],
        steel: vals[2],
        survival: vals[3]
      };
      GameState.swapSelectedStat = null;
      renderCharCreation();
    };

    // 進入 Day-0 爆發抉擇
    document.getElementById('btnConfirmChar').onclick = () => {
      SoundFX.click();
      const heroName = document.getElementById('inputHeroName').value.trim() || '林志豪';
      const past = PAST_CARDS[GameState.selectedPastId];
      const scenario = past.outbreaks[Math.floor(Math.random() * past.outbreaks.length)];
      GameState.currentOutbreak = { heroName, past, scenario };

      document.getElementById('outbreakTimeBadge').textContent = `爆發時段：${scenario.time}`;
      document.getElementById('outbreakLocBadge').textContent = `起點：${scenario.loc}`;
      document.getElementById('outbreakHeadline').textContent = scenario.headline;
      document.getElementById('outbreakStory').textContent = scenario.story;

      const choicesGrid = document.getElementById('outbreakChoicesGrid');
      choicesGrid.innerHTML = '';

      [scenario.choiceA, scenario.choiceB].forEach((choice, idx) => {
        const card = document.createElement('div');
        card.className = 'dark-panel rounded-xl p-5 border border-[#343f4f] hover:border-red-500 transition flex flex-col justify-between gap-4';
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-mono-tech px-2 py-0.5 rounded ${idx === 0 ? 'bg-sky-950 text-sky-300 border border-sky-700' : 'bg-amber-950 text-amber-300 border border-amber-700'}">
                路線 ${idx === 0 ? 'A // 守護重要的人' : 'B // 奪取關鍵資源'}
              </span>
            </div>
            <h4 class="text-lg font-black text-white mb-2">${choice.title}</h4>
            <p class="text-sm text-gray-300 leading-relaxed">${choice.desc}</p>
          </div>
          <button class="w-full py-2.5 rounded-lg bg-red-800 hover:bg-red-700 text-white font-bold text-sm transition">
            決定執行此路線 ➔
          </button>
        `;
        card.querySelector('button').onclick = () => startOutbreakPrologue(choice);
        choicesGrid.appendChild(card);
      });

      switchScreen('outbreak');
    };

    // 執行 Day-0 序章突圍，建立主角與據點
    function startOutbreakPrologue(choice) {
      SoundFX.click();
      initBiteDeck();
      if (typeof initLocationPools === 'function') initLocationPools();

      const { heroName, past, scenario } = GameState.currentOutbreak;
      // 選警察身分時姓名欄自動帶「陳建宏」（玩家改過名字則不覆蓋：只有姓名欄是預設值或空時才帶）
      let finalHeroName = heroName;
      const inputEl = document.getElementById('inputHeroName');
      const inputVal = inputEl ? inputEl.value.trim() : '';
      if (past.id === 'cop' && (!inputVal || inputVal === '林志豪' || inputVal === '林志宏')) {
        finalHeroName = '陳建宏';
      }

      const hero = ensureSurvivorFields({
        id: 'hero',
        isHero: true,
        name: finalHeroName,
        role: past.name,
        pastId: past.id,
        pastRevealed: false,
        pastInfo: past,
        presentId: null,
        stats: { ...GameState.stats },
        stress: choice.heroStress || 0,
        traumas: [],
        skill: past.tag,
        gear: choice.hasGun ? '鎮暴散彈槍、防刺背心' : past.weapon,
        equip: {
          weapon: choice.hasGun ? 'shotgun' : (past.id === 'gangbanger' ? 'machete' : 'baton'),
          armor: choice.hasGun ? 'riot_vest' : (past.id === 'delivery' ? 'moto_gear' : null),
          armorHp: choice.hasGun ? EQUIPMENT_CATALOG.riot_vest.maxDurability : (past.id === 'delivery' ? 1 : 0),
          utility: past.id === 'doctor' ? 'medkit' : null
        },
        hasGun: false,
        bitten: false,
        broken: false
      });

      GameState.survivors = [hero];
      if (choice.ally) {
        GameState.survivors.push(ensureSurvivorFields({
          id: 'ally_start',
          isHero: false,
          name: choice.ally.name,
          role: choice.ally.role,
          pastId: null,
          pastRevealed: true,
          presentId: null,
          stats: { ...choice.ally.stats },
          stress: 0,
          traumas: [],
          skill: choice.ally.skill,
          gear: choice.ally.gear,
          equip: { weapon: null, armor: null, utility: null },
          hasGun: false,
          bitten: false,
          broken: false
        }));
      }

      // 若是警察背景開局，車庫額外停放一輛警用巡邏車！
      if (past.id === 'cop') {
        GameState.vehicles.push({ id: 'veh_cop', ...VEHICLE_SPECS.police_car, broken: false });
      }

      const kit = STARTING_KITS[past.id] || { food: 3, water: 3, meds: 0, defense: 0, fuel: 0, gearPoints: 2 };
      let foodVal = kit.food;
      let waterVal = kit.water;
      let medsVal = kit.meds;
      let defenseVal = kit.defense;
      let fuelVal = kit.fuel;
      let gearVal = kit.gearPoints;

      if (choice.ally) {
        foodVal += 1;
        waterVal += 1;
      } else {
        foodVal += 3;
        waterVal += 3;
        medsVal += 1;
      }

      if (choice.extraGear) gearVal += choice.extraGear;

      GameState.enclave.food = foodVal;
      GameState.enclave.water = waterVal;
      GameState.enclave.meds = medsVal;
      GameState.enclave.defense = defenseVal;
      GameState.enclave.fuel = fuelVal;
      GameState.enclave.gearPoints = gearVal;
      recordMilestone(hero, 'maxPop', GameState.survivors.length, true);
      GameState.selectedExpeditionIds = GameState.survivors.map(s => s.id);
      GameState.selectedPresentPcId = 'hero';
      if (choice.unlockRescue) {
        GameState.dynamicLocations.push({
          ...choice.unlockRescue,
          type: 'rescue',
          lootFocus: `救援目標：${choice.unlockRescue.rescueTarget.name}`,
          rooms: ['1F 封鎖入口', '2F 險惡走廊', '3F 受困房間'],
          canRelocate: false
        });
      }

      addEnclaveLog(`【Day 0 爆發】${scenario.time}，屍潮在${scenario.loc}爆發。${heroName}選擇「${choice.title}」。`, 'text-amber-300');

      // 直接啟動一場短程「Day-0 突圍建立安全屋」像素卷軸，讓玩家立刻體驗核心玩法！
      launchExpedition({
        location: {
          id: 'prologue_escape',
          name: '西門町頂樓加蓋（建立初始據點）',
          type: 'prologue',
          dist: 800,
          danger: 1,
          lootFocus: '殺出重圍並反鎖鐵門',
          rooms: ['1F 老舊公寓鐵門', '4F 樓梯轉角', '5F 頂樓鐵皮加蓋'],
          canRelocate: false
        },
        stance: past.id === 'teenager' ? 'stealth' : 'fight',
        pointPersonId: 'hero',
        assistMode: 'danger_only',
        retreatRule: 'complete',
        greedMode: 'safe',
        squadIds: GameState.survivors.map(s => s.id),
        isRelocation: false
      });
    }


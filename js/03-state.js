    // ============================================================================
    // 3. 遊戲全域狀態 (Game State)
    // ============================================================================
    const GameState = {
      screen: 'charCreate',
      selectedPastId: 'cop',
      stats: { savagery: 3, steel: 2, survival: 2, soul: 1 },
      swapSelectedStat: null,
      currentOutbreak: null,

      // 雙牌庫系統
      biteDeck: [], // 15張，抽到 bite 前絕不重洗！
      fateDeck: [], // 命運卡抽牌堆（抽完才重洗，避免連續重複）
      
      // 據點狀態
      day: 1,
      phase: 'morning', // 'morning' | 'afternoon' | 'night'
      phaseMinutesLeft: 240, // 上午/下午各 240 分鐘（08:00-12:00 / 13:00-17:00）
      phaseOutIds: [], // 本時段曾出擊的成員 ID，避免同成員同日同時段重複領取留守產出
      nightStep: 'rest', // 'rest' (睡前休整) | 'fate' (命運卡)
      enclaveTab: 'ops', // 'ops' | 'equip' | 'present'
      selectedPresentPcId: 'hero',
      enclave: {
        name: '西門町頂樓加蓋安全屋',
        desc: '鐵門反鎖的頂樓鐵皮加蓋，視野良好但空間與物資有限。',
        food: 6,
        water: 6,
        meds: 2,
        defense: 2,
        fuel: 3,
        gearPoints: 5,
        threatLevel: 1, // 1~5
        advantages: ['fences']
      },

      // 倉庫裝備與車庫載具
      inventoryGear: ['leather', 'backpack'], // 倉庫未裝備的物品 ID
      vehicles: [
        { id: 'veh_1', ...VEHICLE_SPECS.moto, broken: false }
      ],
      wreckedVehicles: [
        { id: 'wreck_van', ...VEHICLE_SPECS.van }
      ],

      // 行為里程碑與教學狀態（Present 改為每位倖存者獨立追蹤）
      traumaTutorialShown: false,
      stayAssignments: {}, // { survivorId: 'barricade' | 'lookout' | 'camp_work' | 'open_up' | 'advantage' | 'forage_water' }
      nightAssignments: {}, // { survivorId: 'rest' | 'treat' | 'feast' | 'guard' }
      selectedExpeditionIds: ['hero'],
      selectedVehicleId: '',
      tonightFatePreview: null, // 若高處警戒成功，預覽今晚 Fate 卡片

      // 全 PC 化倖存者陣容 (第一位為主角)
      survivors: [],
      dynamicLocations: [], // 解鎖的救援點
      locationPools: {}, // { [locId]: { food, water, meds, fuel, drops: { itemId: stock } } }
      enclaveLogs: [],
      statsSummary: { rescued: 0, expeditions: 0 },
      stressReliefToday: {}, // { [survivorId]: count }

      // 遠征狀態
      expedition: null,
      speedMultiplier: 1,
      modalLocked: false
    };

    function createEmptyMilestones() {
      return {
        soloExpeditions: 0,
        totalExpeditions: 0,
        lookoutCount: 0,
        stealthSuccess: 0,
        escapedBite: 0,
        maxTraumaHeld: 0,
        totalLootCollected: 0,
        zombieKills: 0,
        enforceCount: 0,
        pointCount: 0,
        rescuedCount: 0,
        cookCount: 0,
        visitedMedical: 0,
        stayWorkCount: 0,
        openUpCount: 0,
        tradeCount: 0,
        relocatedCount: 0,
        maxDefense: 2,
        safeRetreatCount: 0,
        maxPop: 1
      };
    }

    function ensureSurvivorFields(pc) {
      if (!pc.equip) pc.equip = { weapon: null, armor: null, utility: null };
      if (!pc.unlockedPresents) pc.unlockedPresents = [];
      if (!pc.milestones) pc.milestones = createEmptyMilestones();
      if (pc.presentId === undefined) pc.presentId = null;
      return pc;
    }

    function createInitialLocationPools() {
      const pools = {};
      if (typeof TAIPEI_LOCATIONS !== 'undefined' && Array.isArray(TAIPEI_LOCATIONS)) {
        TAIPEI_LOCATIONS.forEach(loc => {
          const p = loc.pool || {};
          const drops = {};
          if (Array.isArray(loc.specialDrops)) {
            loc.specialDrops.forEach(d => {
              if (d && d.itemId) {
                drops[d.itemId] = (drops[d.itemId] || 0) + (typeof d.stock === 'number' ? d.stock : 0);
              }
            });
          }
          pools[loc.id] = {
            food: p.food || 0,
            water: p.water || 0,
            meds: p.meds || 0,
            fuel: p.fuel || 0,
            drops
          };
        });
      }
      return pools;
    }

    function cloneLocationPools(pools) {
      const out = {};
      if (!pools || typeof pools !== 'object') return out;
      Object.keys(pools).forEach(locId => {
        const src = pools[locId];
        if (!src || typeof src !== 'object') return;
        const drops = {};
        if (src.drops && typeof src.drops === 'object') {
          Object.keys(src.drops).forEach(itemId => {
            drops[itemId] = Number(src.drops[itemId]) || 0;
          });
        }
        out[locId] = {
          food: Number(src.food) || 0,
          water: Number(src.water) || 0,
          meds: Number(src.meds) || 0,
          fuel: Number(src.fuel) || 0,
          drops
        };
      });
      return out;
    }

    function ensureLocationPools(savedPools) {
      const initial = createInitialLocationPools();
      if (!savedPools || typeof savedPools !== 'object') {
        GameState.locationPools = initial;
        return GameState.locationPools;
      }
      const merged = {};
      Object.keys(initial).forEach(locId => {
        const src = savedPools[locId];
        const def = initial[locId];
        if (src && typeof src === 'object') {
          const drops = {};
          if (src.drops && typeof src.drops === 'object') {
            Object.keys(src.drops).forEach(itemId => {
              const val = Number(src.drops[itemId]);
              if (Number.isFinite(val) && val >= 0) drops[itemId] = Math.floor(val);
            });
          } else {
            Object.assign(drops, def.drops);
          }
          merged[locId] = {
            food: Number.isFinite(Number(src.food)) ? Math.max(0, Math.floor(Number(src.food))) : def.food,
            water: Number.isFinite(Number(src.water)) ? Math.max(0, Math.floor(Number(src.water))) : def.water,
            meds: Number.isFinite(Number(src.meds)) ? Math.max(0, Math.floor(Number(src.meds))) : def.meds,
            fuel: Number.isFinite(Number(src.fuel)) ? Math.max(0, Math.floor(Number(src.fuel))) : def.fuel,
            drops
          };
        } else {
          merged[locId] = def;
        }
      });
      GameState.locationPools = merged;
      return GameState.locationPools;
    }

    function initLocationPools() {
      GameState.locationPools = createInitialLocationPools();
      return GameState.locationPools;
    }

    function applyLocationDecay() {
      if (!GameState.locationPools || typeof GameState.locationPools !== 'object' || Object.keys(GameState.locationPools).length === 0) {
        initLocationPools();
      } else {
        ensureLocationPools(GameState.locationPools);
      }
      if (typeof TAIPEI_LOCATIONS === 'undefined' || !Array.isArray(TAIPEI_LOCATIONS)) return;
      TAIPEI_LOCATIONS.forEach(loc => {
        const pool = GameState.locationPools[loc.id];
        if (!pool) return;
        const rate = typeof loc.decayRate === 'number' ? loc.decayRate : 0;
        const factor = 1 - rate;
        ['food', 'water', 'meds', 'fuel'].forEach(res => {
          pool[res] = Math.max(0, Math.floor((pool[res] || 0) * factor));
        });
      });
    }

    GameState.locationPools = createInitialLocationPools();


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
      phase: 'morning', // 'morning' | 'daytime' | 'night'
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
      enclaveLogs: [],
      statsSummary: { rescued: 0, expeditions: 0 },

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


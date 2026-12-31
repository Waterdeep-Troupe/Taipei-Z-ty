    // ============================================================================
    // 2. ZOMBIE WORLD 核心規則資料庫 (忠實還原卡片與台北在地化設定)
    // ============================================================================
    const STAT_META = {
      savagery: { key: 'savagery', label: '狠勁', en: 'SAVAGERY', desc: '正面交戰、清剿屍群與威嚇他人' },
      soul:     { key: 'soul',     label: '情義', en: 'SOUL',     desc: '人際連結、安撫降壓與求助交涉' },
      steel:    { key: 'steel',    label: '膽識', en: 'STEEL',    desc: '潛行欺敵、冷靜評估與救援行動' },
      survival: { key: 'survival', label: '求生', en: 'SURVIVAL', desc: '逃離險境、築防固守與廢墟搜刮' }
    };

    // Test版三大 Past
    const PAST_CARDS = {
      teenager: {
        id: 'teenager',
        name: '青少年',
        en: 'Teenager',
        defaultStats: { survival: 3, steel: 2, soul: 2, savagery: 1 },
        tag: '高機動・巷弄熟手',
        revealCond: '在談心或危急時刻訴說「有人為了讓你活下來而死」',
        effectText: '揭露後：在 Avert Disaster 承受後果時，可標記 1 壓力讓隊友或他人代替承受。',
        weapon: '鋁製球棒',
        outbreaks: [
          {
            time: '早上 07:45',
            loc: '板南線捷運車廂（忠孝復興站）',
            headline: '早班捷運車廂裡的尖叫',
            story: '早高峰的板南線突然緊急煞車，車廂燈光閃爍。隔壁車廂傳來玻璃碎裂與嘶吼聲，一名西裝男子正瘋狂啃咬乘客的脖子。月台鐵捲門正在緩慢降下，你背著書包擠出人群衝上出口階梯……',
            choiceA: {
              title: '先衝去附近高中找交往中的男／女友',
              desc: '【重情義】趁校園還沒完全失控前救出戀人（獲得高機動年輕夥伴），但錯過回家拿父母儲備的糧食與常備藥。',
              ally: { name: '林語晴', role: '同校戀人', stats: { survival: 3, steel: 2, soul: 2, savagery: 1 }, skill: '速度、潛行', gear: '美工刀、手機手電筒' },
              resources: { food: 5, water: 5, meds: 1, defense: 1 },
              heroStress: 0,
              unlockRescue: null
            },
            choiceB: {
              title: '先趕回大安區老家與父母會合',
              desc: '【重生存】保住家人並帶出家中存糧、飲水與急救箱，但戀人受困在西門町徒步區屍潮中生死未卜（初始壓力 +2，解鎖救援點）。',
              ally: { name: '林建國', role: '父親（水電師傅）', stats: { survival: 2, steel: 3, soul: 2, savagery: 1 }, skill: '築防、求生', gear: '板手、手電筒' },
              resources: { food: 9, water: 9, meds: 2, defense: 2 },
              heroStress: 2,
              unlockRescue: { id: 'rescue_ximen', name: '西門町徒步區（受困戀人）', dist: 1400, danger: 2, desc: '霓虹招牌閃爍的失控商圈，戀人傳來最後一通求救訊息。', rescueTarget: { name: '林語晴', role: '受困戀人', stats: { survival: 3, steel: 2, soul: 2, savagery: 1 }, skill: '速度、潛行', gear: '急救繃帶' } }
            }
          },
          {
            time: '晚上 21:30',
            loc: '西門町徒步區電影街',
            headline: '霓虹燈下的血色約會夜',
            story: '剛散場的電影院人潮還沒散去，街頭藝人圍觀群眾突然爆發推擠與撕咬。你緊緊抓著身旁戀人的手，閃過失控撞進騎樓的計程車，躲進暗巷喘息。',
            choiceA: {
              title: '帶著戀人直接往淡水河岸舊公寓撤離',
              desc: '【保住彼此】你們兩人並肩作戰、默契極佳，順手從超商提走兩袋飲水與乾糧。',
              ally: { name: '周子軒', role: '同校死黨／戀人', stats: { survival: 2, steel: 2, soul: 3, savagery: 1 }, skill: '同理、速度', gear: '摺疊傘、行動電源' },
              resources: { food: 5, water: 5, meds: 1, defense: 1 },
              heroStress: 0,
              unlockRescue: null
            },
            choiceB: {
              title: '先冒險折返超商與藥妝店掃貨再會合',
              desc: '【物資優先】搶到整袋乾糧與急救包，但混亂中與戀人衝散，對方被迫躲進捷運地下街深處（初始壓力 +2，解鎖救援點）。',
              ally: null,
              resources: { food: 9, water: 8, meds: 2, defense: 1 },
              heroStress: 2,
              unlockRescue: { id: 'rescue_ximen', name: '西門地下街深處（失散戀人）', dist: 1300, danger: 2, desc: '鐵門半掩的地下街，急需帶人前往接應。', rescueTarget: { name: '周子軒', role: '失散戀人', stats: { survival: 2, steel: 2, soul: 3, savagery: 1 }, skill: '同理、速度', gear: '手電筒' } }
            }
          }
        ]
      },
      cop: {
        id: 'cop',
        name: '警察',
        en: 'Cop',
        defaultStats: { savagery: 3, steel: 2, survival: 2, soul: 1 },
        tag: '戰術訓練・臨危不亂',
        revealCond: '向其他倖存者出示警徽',
        effectText: '揭露後：談判、安撫或勸服他人冷靜（Calm an NPC Down）時 +1 抽卡。',
        weapon: '警用甩棍',
        outbreaks: [
          {
            time: '早上 08:10',
            loc: '中正區租屋處（輪休補眠中）',
            headline: '無線電裡傳出的全市緊急通報',
            story: '你剛結束大夜班補休，床頭的警用無線電突然爆出刺耳雜音：「各單位注意，台大醫院與台北車站出現大量攻擊性感染者，無法控制——」窗外隨即傳來連環車禍巨響。',
            choiceA: {
              title: '先衝回家救出懷孕的妻子與年幼女兒',
              desc: '【先救妻小】在社區封鎖前成功接出家人（獲得忠誠家人夥伴），開局攜帶警用甩棍與家中常備物資。',
              ally: { name: '陳佳蓉', role: '妻子（護理師背景）', stats: { soul: 3, survival: 2, steel: 2, savagery: 1 }, skill: '醫療、同理', gear: '隨身藥包' },
              resources: { food: 6, water: 6, meds: 2, defense: 2 },
              heroStress: 0,
              hasGun: false,
              unlockRescue: null
            },
            choiceB: {
              title: '先衝回中正區派出所領取配槍與防彈背心',
              desc: '【先拿警械】拿到鎮暴散彈槍（狠勁戰鬥 +2）與防刺背心，但趕回家時公寓大門敞開、妻小下落不明（初始壓力 +2，解鎖救援點）。',
              ally: null,
              resources: { food: 6, water: 6, meds: 2, defense: 3 },
              heroStress: 2,
              hasGun: true,
              unlockRescue: { id: 'rescue_family', name: '大安區封鎖社區（失聯妻小）', dist: 1500, danger: 2, desc: '一樓大廳擠滿遊蕩喪屍，妻子帶著孩子躲在三樓陽台等待救援。', rescueTarget: { name: '陳佳蓉', role: '失聯妻子', stats: { soul: 3, survival: 2, steel: 2, savagery: 1 }, skill: '醫療、同理', gear: '家庭急救箱' } }
            }
          },
          {
            time: '中午 12:30',
            loc: '忠孝東路路口執勤中',
            headline: '正午烈日下的路口大暴動',
            story: '午休時間的商業區突然陷入煉獄，一輛公車失控撞進騎樓，數十名「傷患」爬起來撲向路人。你腰間有配槍，但子彈只有兩個彈匣。',
            choiceA: {
              title: '護送受驚的菜鳥搭檔撤往安全屋',
              desc: '【掩護同袍】保住年輕警員的性命（獲得火力搭檔），並帶走巡邏車上的急救箱與乾糧。',
              ally: { name: '張凱文', role: '菜鳥警員', stats: { savagery: 2, steel: 2, survival: 2, soul: 2 }, skill: '威嚇、暴力', gear: '警棍、無線電' },
              resources: { food: 6, water: 6, meds: 1, defense: 2 },
              heroStress: 0,
              hasGun: true,
              unlockRescue: null
            },
            choiceB: {
              title: '趁亂徵用巡邏車後車廂的鎮暴裝備與補給',
              desc: '【裝備優先】帶走大量防具與乾糧，但搭檔被屍群逼入地下停車場失聯（初始壓力 +2，解鎖救援點）。',
              ally: null,
              resources: { food: 8, water: 8, meds: 2, defense: 3 },
              heroStress: 2,
              hasGun: true,
              unlockRescue: { id: 'rescue_partner', name: '忠孝地下停車場（受困搭檔）', dist: 1300, danger: 2, desc: '警車警報器仍在響，搭檔受困在 B2 機房內。', rescueTarget: { name: '張凱文', role: '受困搭檔', stats: { savagery: 2, steel: 2, survival: 2, soul: 2 }, skill: '威嚇、暴力', gear: '備用彈匣' } }
            }
          }
        ]
      },
      gangbanger: {
        id: 'gangbanger',
        name: '幫派成員',
        en: 'Gangbanger',
        defaultStats: { savagery: 3, soul: 2, survival: 2, steel: 1 },
        tag: '街頭狠勁・江湖人脈',
        revealCond: '向某人宣告他現在屬於你的新幫派',
        effectText: '揭露後：帶領一群人威嚇他人（Get in Someone\'s Face）時 +1 抽卡。',
        weapon: '開山刀',
        outbreaks: [
          {
            time: '晚上 23:50',
            loc: '林森北路地下夜店包廂',
            headline: '震耳電音掩蓋不了的啃咬聲',
            story: '舞池裡的狂歡在幾秒內變成血海，幾個吞了來路不明藥丸的酒客雙眼泛白、見人就咬。你抄起桌上的厚重酒瓶砸開包廂後門，衝進雨夜的條通巷弄。',
            choiceA: {
              title: '衝回堂口堂主別墅救出義兄與小弟',
              desc: '【講義氣】帶出忠心耿耿的街頭兄弟（獲得高狠勁打手），並順手搬走廚房裡的存糧與瓶裝水。',
              ally: { name: '阿虎（王志強）', role: '過命義兄', stats: { savagery: 3, steel: 2, survival: 2, soul: 1 }, skill: '暴力、威嚇', gear: '開山刀、機車安全帽' },
              resources: { food: 6, water: 6, meds: 1, defense: 2 },
              heroStress: 0,
              unlockRescue: null
            },
            choiceB: {
              title: '先去線人藏身處奪取黑市槍械與美金物資',
              desc: '【重利益】搶到鎮暴槍械與大量補給物資，但義兄阿虎為了幫你斷後受困在萬華老舊戲院（初始壓力 +2，解鎖救援點）。',
              ally: null,
              resources: { food: 9, water: 8, meds: 2, defense: 2 },
              heroStress: 2,
              hasGun: true,
              unlockRescue: { id: 'rescue_wanhua', name: '萬華老舊戲院（受困義兄）', dist: 1400, danger: 2, desc: '鐵門被屍群撞得變形的廢棄戲院，阿虎正死守在放映室。', rescueTarget: { name: '阿虎（王志強）', role: '受困義兄', stats: { savagery: 3, steel: 2, survival: 2, soul: 1 }, skill: '暴力、威嚇', gear: '開山刀' } }
            }
          }
        ]
      },
      doctor: {
        id: 'doctor',
        name: '急診醫師',
        en: 'ER Doctor',
        defaultStats: { steel: 3, soul: 2, survival: 2, savagery: 1 },
        tag: '戰地急救・冷靜判斷',
        revealCond: '在談心或傷患急救時展現專業醫療判斷',
        effectText: '揭露後：全員在據點休息或用藥療傷時額外多恢復 1 格壓力，且開局攜帶野戰急救包。',
        weapon: '手術剪與手電筒',
        outbreaks: [
          {
            time: '凌晨 02:15',
            loc: '台大醫院急診室檢傷區',
            headline: '大夜班急診室裡的集體異變',
            story: '救護車鳴笛聲徹夜未停，幾名看似車禍重傷的病患在推床上一躍而起，瘋狂啃咬值班護理師。你抓起急救推車上的止血帶與器械，衝向員工逃生梯……',
            choiceA: {
              title: '先衝去病房區帶出剛動完手術的母親',
              desc: '【守護至親】冒險護送母親撤出封鎖線（獲得高情義家人夥伴），並帶出隨身急救箱。',
              ally: { name: '林秀蘭', role: '康復中的母親', stats: { soul: 3, steel: 2, survival: 2, savagery: 1 }, skill: '同理、照顧', gear: '保溫瓶、常備藥' },
              resources: { food: 5, water: 6, meds: 3, defense: 1 },
              heroStress: 0,
              unlockRescue: null
            },
            choiceB: {
              title: '先破門搶救管制藥品櫃的抗生素與急救包',
              desc: '【物資優先】帶出海量珍貴藥品與戰地急救包，但一起值班的住院醫師學妹受困在醫院地下藥局（初始壓力 +2，解鎖救援點）。',
              ally: null,
              resources: { food: 6, water: 6, meds: 5, defense: 1 },
              heroStress: 2,
              unlockRescue: { id: 'rescue_intern', name: '台大醫院地下藥局（受困學妹）', dist: 1400, danger: 2, desc: '防盜門反鎖的地下藥庫，學妹正透過院內對講機呼救。', rescueTarget: { name: '蘇郁雯', role: '住院醫師學妹', stats: { steel: 3, soul: 2, survival: 2, savagery: 1 }, skill: '醫療、膽識', gear: '處方藥箱' } }
            }
          }
        ]
      },
      mechanic: {
        id: 'mechanic',
        name: '車行技師',
        en: 'Mechanic',
        defaultStats: { survival: 3, savagery: 2, steel: 2, soul: 1 },
        tag: '載具改裝・工具大師',
        revealCond: '親自維修載具或加固據點防線時展現手藝',
        effectText: '揭露後：據點加固圍籬防禦額外 +1，且遠征駕駛載具時油耗減半（最低 1 桶）。',
        weapon: '重型活動扳手',
        outbreaks: [
          {
            time: '傍晚 18:50',
            loc: '市民大道高架橋下機車行',
            headline: '下班車潮瞬間化作煉獄停車場',
            story: '晚高峰的市民大道喇叭聲震耳欲聾，無數車主棄車狂奔，染血的暴徒拍打著車窗。你拉下鐵門抄起工作台上的重型扳手與兩桶備用汽油……',
            choiceA: {
              title: '騎改裝重機衝去安親班接出年幼的弟弟',
              desc: '【手足情深】在巷弄封死前接走弟弟（獲得高機動年輕夥伴），並順手帶走店裡的備用油桶。',
              ally: { name: '吳宇翔', role: '高中生弟弟', stats: { survival: 3, soul: 2, steel: 2, savagery: 1 }, skill: '速度、搜刮', gear: '安全帽、扳手' },
              resources: { food: 5, water: 5, meds: 1, defense: 2 },
              heroStress: 0,
              unlockRescue: null
            },
            choiceB: {
              title: '先搶搬店內全套電動工具與車用電瓶零件',
              desc: '【工坊優先】帶出大量珍貴零件（Gear +4）與防具，但一起顧店的老師傅受困在隔壁五金倉庫（初始壓力 +2，解鎖救援點）。',
              ally: null,
              resources: { food: 6, water: 6, meds: 1, defense: 3 },
              heroStress: 2,
              extraGear: 4,
              unlockRescue: { id: 'rescue_master', name: '市民大道五金倉庫（受困師傅）', dist: 1300, danger: 2, desc: '堆滿角鋼與機油的倉庫，老師傅正死守在二樓夾層。', rescueTarget: { name: '李國華', role: '車行老師傅', stats: { survival: 3, steel: 2, savagery: 2, soul: 1 }, skill: '築防、機械', gear: '電鑽、防割手套' } }
            }
          }
        ]
      },
      delivery: {
        id: 'delivery',
        name: '外送騎士',
        en: 'Courier Rider',
        defaultStats: { survival: 3, steel: 2, soul: 2, savagery: 1 },
        tag: '活地圖・極速穿梭',
        revealCond: '憑藉對台北暗巷的熟悉帶領隊伍化險為夷',
        effectText: '揭露後：每次遠征出發自動縮短 200m 路程，且全速突圍（Flee）抽卡 +1。',
        weapon: '碳纖維防摔手套與大鎖',
        outbreaks: [
          {
            time: '晚上 20:10',
            loc: '通化夜市巷口待命區',
            headline: '夜市燈火下的瘋狂啃咬潮',
            story: '剛取完餐準備跨上機車，夜市人群突然像骨牌般推擠尖叫，攤販油鍋翻倒起火。你戴緊全罩式安全帽，在混亂的騎樓與巷弄間尋找生路……',
            choiceA: {
              title: '掉頭衝回租屋處帶出室友兼死黨',
              desc: '【講義氣】與最信任的室友會合（獲得均衡型夥伴），並順手掃光超商貨架上的飯糰與瓶裝水。',
              ally: { name: '林柏翰', role: '同居室友', stats: { steel: 2, soul: 3, survival: 2, savagery: 1 }, skill: '同理、潛行', gear: '行動電源、瑞士刀' },
              resources: { food: 6, water: 6, meds: 1, defense: 1 },
              heroStress: 0,
              unlockRescue: null
            },
            choiceB: {
              title: '趁亂掃光兩間超商與藥妝店的保溫箱物資',
              desc: '【物資優先】保溫箱塞滿高熱量乾糧與急救用品，但常一起跑單的女騎士好友受困在信義商圈天橋（初始壓力 +2，解鎖救援點）。',
              ally: null,
              resources: { food: 10, water: 9, meds: 2, defense: 1 },
              heroStress: 2,
              unlockRescue: { id: 'rescue_rider', name: '信義商圈人行天橋（受困車友）', dist: 1400, danger: 2, desc: '兩端階梯都被屍群堵死的天橋，車友正用安全帽死命抵抗。', rescueTarget: { name: '許心怡', role: '外送車友', stats: { survival: 3, steel: 2, soul: 2, savagery: 1 }, skill: '速度、求生', gear: '全罩安全帽、防狼噴霧' } }
            }
          }
        ]
      }
    };

    const STARTING_KITS = {
      teenager: { food: 3, water: 3, meds: 0, defense: 0, fuel: 0, gearPoints: 2 },
      cop: { food: 4, water: 4, meds: 1, defense: 2, fuel: 2, gearPoints: 2 },
      gangbanger: { food: 6, water: 3, meds: 0, defense: 1, fuel: 1, gearPoints: 3 },
      doctor: { food: 3, water: 3, meds: 6, defense: 0, fuel: 0, gearPoints: 2 },
      mechanic: { food: 4, water: 3, meds: 0, defense: 1, fuel: 2, gearPoints: 6 },
      delivery: { food: 6, water: 5, meds: 0, defense: 0, fuel: 3, gearPoints: 2 }
    };
    const TRAUMA_CARDS = [
      { id: 'cruel',       name: '殘酷',   neg: '【負面】無法透過安撫或溫和交涉建立信任。', pos: '【加成/清壓】對人類目標施暴時抽卡 +1，且立即清除 1 格壓力。', mod: { savagery: 1, soul: -1 } },
      { id: 'reckless',    name: '魯莽',   neg: '【負面】面對危險時傾向硬闖，難以執行謹慎潛行。', pos: '【加成/清壓】擔任打頭陣或承受危險/重傷時壓力不增反減（清 1 壓力）。', mod: { savagery: 1 } },
      { id: 'cold',        name: '冷漠',   neg: '【負面】無法透過 Open Up 談心降壓，情義 -1。', pos: '【加成/清壓】對脆弱或孤立目標施暴時抽卡 +2；冷血處決威脅時清 1 壓力。', mod: { steel: 1, soul: -1 } },
      { id: 'explosive',   name: '易爆',   neg: '【負面】被人挑釁或發生爭執卻不反擊時標記 1 壓力。', pos: '【加成/清壓】正面開戰（Fight）抽卡 +1；發洩怒火擊潰敵人時清 1 壓力。', mod: { savagery: 1 } },
      { id: 'addicted',    name: '成癮',   neg: '【負面】長期缺乏藥品時容易焦躁，情義 -1。', pos: '【加成/清壓】使用藥品時清空全部壓力；評估局勢時膽識 +1。', mod: { steel: 1 } },
      { id: 'arrogant',    name: '自大',   neg: '【負面】拒絕接受隊友的 Go on Point 掩護加成。', pos: '【加成/清壓】獨自擔任打頭陣時抽卡 +1；成功單挑突破時清 1 壓力。', mod: { savagery: 1 } },
      { id: 'cowardly',    name: '膽怯',   neg: '【負面】拒絕擔任打頭陣（Go on Point）。', pos: '【加成/清壓】逃離險境（Flee）時抽卡 +1；成功逃出生天時清 1 壓力。', mod: { soul: 1, survival: 1 } },
      { id: 'deadened',    name: '麻木',   neg: '【負面】失去情感起伏，不能擔任打頭陣。', pos: '【加成/清壓】永不因目睹暴力、戰鬥或隊友死亡而增加壓力！', mod: { steel: 1 } },
      { id: 'overbearing', name: '專橫',   neg: '【負面】無法在隊伍中服從他人指揮。', pos: '【加成/清壓】主導行動或威嚇他人時抽卡 +1，介入爭端清 1 壓力。', mod: { savagery: 1 } },
      { id: 'stubborn',    name: '固執',   neg: '【負面】拒絕臨時更改既定計畫或提前撤退。', pos: '【加成/清壓】堅守陣地或築防（Barricade）時抽卡 +1；死守成功清 1 壓力。', mod: { steel: 1 } },
      { id: 'controlling', name: '控制狂', neg: '【負面】他人擅自行動時容易焦慮（壓力 +1）。', pos: '【加成/清壓】膽識 +1；親自擬定計畫並大成功時清除 1 格壓力。', mod: { steel: 1 } },
      { id: 'obsessive',   name: '偏執',   neg: '【負面】對周遭充滿懷疑，難以進行談心降壓。', pos: '【加成/清壓】搜刮（Foraging）時抽卡 +1；找到稀有物資時清 1 壓力。', mod: { survival: 1 } },
      { id: 'compulsive',  name: '強迫',   neg: '【負面】看到物資總想多拿，容易觸發貪婪深搜。', pos: '【加成/清壓】搜刮檢定 +1；每次帶回戰利品時清除 1 格壓力。', mod: { survival: 1 } },
      { id: 'fixated',     name: '執著',   neg: '【負面】任務未完成前絕不輕言撤退。', pos: '【加成/清壓】為達成目標踏入險境時壓力不增反減（清 1 壓力）。', mod: { steel: 1 } },
      { id: 'predatory',   name: '掠奪',   neg: '【負面】難以無償救助陌生倖存者。', pos: '【加成/清壓】求生 +1；從陌生人手中奪取或交易到物資時清 1 壓力。', mod: { survival: 1 } },
      { id: 'xenophobic',  name: '排外',   neg: '【負面】新成員加入據點時標記 1 壓力。', pos: '【加成/清壓】狠勁 +1；執行加固圍籬（Barricade）時抽卡 +1。', mod: { savagery: 1 } }
    ];

    // 16 張官方 Present（現在身分）轉職與清壓資料庫
    const PRESENT_CARDS = [
      { id: 'scout',      cat: '外勤與探索', name: '偵察員', en: 'Scout',      unlockDesc: '累計遠征 5 次（單獨一人遠征 1 次條件保留）', statMod: { survival: 1 }, effect: '求生 +1；獨自先行偵察或潛行突破時清 1 壓力。', checkUnlock: m => m.soloExpeditions >= 1 || m.totalExpeditions >= 5 },
      { id: 'lookout',    cat: '外勤與探索', name: '瞭望員', en: 'Lookout',    unlockDesc: '執行留守「高處警戒」4 次，或成功潛行避戰 3 次', statMod: { steel: 1 },    effect: '膽識 +1；執行留守高處警戒時自動清 1 壓力。', checkUnlock: m => m.lookoutCount >= 4 || m.stealthSuccess >= 3 },
      { id: 'survivor',   cat: '外勤與探索', name: '倖存者', en: 'Survivor',   unlockDesc: '靠護具擋咬或死裡逃生 1 次，或背負 ≥ 2 張創傷仍存活', statMod: { survival: 1 }, effect: '求生 +1；每場遠征可自願新增 1 張創傷抵銷一次必死 BITE！', checkUnlock: m => m.escapedBite >= 1 || m.maxTraumaHeld >= 2 },
      { id: 'archivist',  cat: '外勤與探索', name: '紀錄員', en: 'Archivist',  unlockDesc: '累計遠征 6 次，或帶回 60 份以上物資', statMod: { steel: 1 },    effect: '膽識 +1；探索新地點或室內搜刮大成功時清 1 壓力。', checkUnlock: m => m.totalExpeditions >= 6 || m.totalLootCollected >= 60 },
      { id: 'butcher',    cat: '戰鬥與髒活', name: '屠夫',   en: 'Butcher',    unlockDesc: '累計正面擊潰屍群 3 次', statMod: { savagery: 1 }, effect: '狠勁 +1；正面硬戰（Fight）擊潰屍群時清 1 壓力。', checkUnlock: m => m.zombieKills >= 3 },
      { id: 'enforcer',   cat: '戰鬥與髒活', name: '執法者', en: 'Enforcer',   unlockDesc: '成功鎮壓內部衝突或強硬威嚇 2 次', statMod: { savagery: 1 }, effect: '狠勁 +1；執行強硬鎮壓或武裝巡邏時清 1 壓力。', checkUnlock: m => m.enforceCount >= 2 },
      { id: 'guardian',   cat: '戰鬥與髒活', name: '守護者', en: 'Guardian',   unlockDesc: '擔任打頭陣扛線 5 次，或救回 3 名倖存者', statMod: { steel: 1 },    effect: '膽識 +1；掩護隊友或救出倖存者時清 1 壓力。', checkUnlock: m => m.pointCount >= 5 || m.rescuedCount >= 3 },
      { id: 'cook',       cat: '據點與後勤', name: '廚師',   en: 'Cook',       unlockDesc: '在據點執行「營地修補與烹飪」4 次', statMod: { survival: 1 }, effect: '求生 +1；烹飪熱食時額外多恢復全隊 1 格壓力並自身清壓。', checkUnlock: m => m.cookCount >= 4 },
      { id: 'scientist',  cat: '據點與後勤', name: '科學家', en: 'Scientist',  unlockDesc: '探索過連鎖藥局或市立聯合醫院', statMod: { steel: 1 },    effect: '膽識 +1；操作醫療設施或攜帶藥品出征時清 1 壓力。', checkUnlock: m => m.visitedMedical >= 1 },
      { id: 'follower',   cat: '據點與後勤', name: '追隨者', en: 'Follower',   unlockDesc: '累計執行留守任務 6 次', statMod: { soul: 1 },     effect: '情義 +1；完成指派的留守工作時自動清 1 壓力。', checkUnlock: m => m.stayWorkCount >= 6 },
      { id: 'mediator',   cat: '社交與領導', name: '調停者', en: 'Mediator',   unlockDesc: '執行「談心療傷」或安撫衝突成功 2 次', statMod: { soul: 1 },     effect: '情義 +1；談心降壓效果翻倍（清 2 壓力）且自身清壓。', checkUnlock: m => m.openUpCount >= 2 },
      { id: 'diplomat',   cat: '社交與領導', name: '外交員', en: 'Diplomat',   unlockDesc: '遇見陌生倖存者並成功交易物資 1 次以上', statMod: { soul: 1 },     effect: '情義 +1；與陌生倖存者交涉或救援時抽卡 +1 並清 1 壓力。', checkUnlock: m => m.tradeCount >= 1 },
      { id: 'visionary',  cat: '社交與領導', name: '遠見者', en: 'Visionary',  unlockDesc: '帶領全員完成 1 次據點遷徙，或將據點防禦提升至 6 以上', statMod: { steel: 1 },    effect: '膽識 +1；達成據點建設或遷徙目標時全員清 1 壓力。', checkUnlock: m => m.relocatedCount >= 1 || m.maxDefense >= 6 },
      { id: 'contrarian', cat: '社交與領導', name: '異議者', en: 'Contrarian', unlockDesc: '在高風險情況下選擇「見好就收」撤退 2 次', statMod: { steel: 1 },    effect: '膽識 +1；果斷撤離避開險境時自動清 1 壓力。', checkUnlock: m => m.safeRetreatCount >= 2 },
      { id: 'tyrant',     cat: '極端領袖線', name: '暴君',   en: 'Tyrant',     unlockDesc: '據點人口 ≥ 4 人且曾採用強硬高壓手段維持秩序', statMod: { savagery: 1 }, effect: '狠勁 +1；在據點下達強硬命令時自身清 1 壓力。', checkUnlock: m => m.maxPop >= 4 && m.enforceCount >= 1 },
      { id: 'prophet',    cat: '極端領袖線', name: '先知',   en: 'Prophet',    unlockDesc: '在成員高壓危機下以高情義安撫眾人 2 次', statMod: { soul: 1 },     effect: '情義 +1；在危機中鼓舞全隊時全員清 1 壓力。', checkUnlock: m => m.openUpCount >= 2 && m.maxPop >= 3 }
    ];

    const CRAFT_TAGS = {
      gun_maintenance: {
        name: '槍械保養',
        check: s => s.pastId === 'cop' || (s.role && (s.role.includes('警察') || s.role.includes('軍人') || s.role.includes('警') || s.role.includes('軍')))
      },
      vehicle_mod: {
        name: '車輛改裝',
        check: s => s.pastId === 'mechanic' || (s.role && (s.role.includes('技師') || s.role.includes('修車') || s.role.includes('機械') || s.role.includes('車行')))
      },
      pharmacy: {
        name: '配藥',
        check: s => s.pastId === 'doctor' || (s.role && (s.role.includes('醫師') || s.role.includes('藥師') || s.role.includes('護理') || s.role.includes('醫生') || s.role.includes('醫')))
      },
      carpentry: {
        name: '木工加固',
        check: s => s.pastId === 'mechanic' || (s.role && (s.role.includes('水電') || s.role.includes('木工') || s.role.includes('技師')))
      },
      sewing: {
        name: '縫紉護具',
        check: s => s.pastId === 'teenager' || (s.role && (s.role.includes('母親') || s.role.includes('導師') || s.role.includes('裁縫') || s.role.includes('母')))
      }
    };

    function hasCraftTag(tagKey) {
      if (!tagKey) return true;
      const survivors = (typeof GameState !== 'undefined' && Array.isArray(GameState.survivors)) ? GameState.survivors.filter(s => !s.broken) : [];
      if (tagKey === 'sewing') {
        // 特別規則：隊伍中有任一成員職業含母親即擁有
        const hasMom = survivors.some(s => s.role && (s.role.includes('母親') || s.role.includes('母')));
        if (hasMom) return true;
      }
      const tagRule = CRAFT_TAGS[tagKey];
      if (!tagRule) return true;
      return survivors.some(s => tagRule.check(s));
    }
    // 裝備打造與規格資料庫
    const EQUIPMENT_CATALOG = {
      machete:      { id: 'machete',      slot: 'weapon',  name: '精鋼開山刀',     costGear: 2,  craftTag: 'carpentry', desc: '【嗜血斬殺】Fight 戰鬥抽卡 +1；正面擊潰屍群時必得戰利品且自身壓力 -1。', fightBonus: 1, lootOnKill: true },
      shotgun:      { id: 'shotgun',      slot: 'weapon',  name: '鎮暴散彈槍',     costGear: 99, craftTag: null, desc: '【重裝火力｜僅掉落】Fight 戰鬥抽卡 +2；遭遇「屍海 (Horde)」時強勢壓制，免疫「更多喪屍」延誤！', fightBonus: 2, suppressHorde: true },
      wooden_sword: { id: 'wooden_sword', slot: 'weapon',  name: '木刀',           costGear: 99, craftTag: null, desc: '【社團武器｜僅掉落】Fight 戰鬥抽卡 +1。', fightBonus: 1 },
      baseball_bat: { id: 'baseball_bat', slot: 'weapon',  name: '球棒',           costGear: 99, craftTag: null, desc: '【社團武器｜僅掉落】Fight 戰鬥抽卡 +1。', fightBonus: 1 },
      // 護具 (armor) - 核心擋咬機制（2 Gear vs 3 Gear 具備明確耐久與屬性差異！）
      leather:    { id: 'leather',    slot: 'armor',   name: '厚重防咬皮衣',   costGear: 2,  craftTag: 'sewing', maxDurability: 1, desc: '【基礎擋咬｜耐久 1 次】抽中 BITE 時碎裂抵銷 1 次致命咬傷，並觸發 10 秒腎上腺素護盾避免連環被咬。', isArmor: true },
      riot_vest:  { id: 'riot_vest',  slot: 'armor',   name: '警用防刺背心',   costGear: 3,  craftTag: 'sewing', maxDurability: 2, enclaveDefBonus: 1, desc: '【雙層防咬｜耐久 2 次】可抵擋 2 次致命 BITE（首次受損仍可繼續穿戴），且在據點時提供據點防禦 +1！', isArmor: true },
      moto_gear:  { id: 'moto_gear',  slot: 'armor',   name: '重機防摔護甲組', costGear: 3,  craftTag: 'sewing', maxDurability: 1, steelBonus: 1, breakImmune: true, desc: '【全覆護甲｜耐久 1 次】穿戴者「膽識 +1」、免疫咬傷牌庫「東西壞了」裝備損毀，並可抵銷 1 次致命 BITE！', isArmor: true },
      // 戰術配件 (utility)
      backpack:   { id: 'backpack',   slot: 'utility', name: '大型登山背包',   costGear: 2,  craftTag: 'sewing', desc: '【擴充容量】個人負重上限 +6 kg。', carryBonus: 6 },
      flashlight: { id: 'flashlight', slot: 'utility', name: '戰術強光手電筒', costGear: 2,  craftTag: null, desc: '【強光致盲】室內搜刮 (Foraging) 在隊抽卡 +1；且執行「潛行欺敵 (Fool)」抽卡 +1！', forageBonus: 1, stealthBonus: 1 },
      medkit:     { id: 'medkit',     slot: 'utility', name: '野戰急救包',     costGear: 2,  craftTag: 'pharmacy', desc: '【戰地止血】遠征結束自動清 1 壓力；遭遇「局勢惡化 (Escalation)」時自動抵銷壓力增加！', healBonus: 1 }
    };

    // 載具規格資料庫（carry 單位：kg，timeMult：往返時間倍率）
    const VEHICLE_SPECS = {
      moto:       { type: 'moto',       name: '雙載重型機車',   carry: 20,  fuelCost: 1, evadeBonus: 0.30, timeMult: 0.40, repairCost: 3, desc: '載重 +20 kg｜耗油 1/趟｜往返時間 x0.4｜遇敵率 -30%。' },
      police_car: { type: 'police_car', name: '警用巡邏車',     carry: 60,  fuelCost: 2, evadeBonus: 0.50, timeMult: 0.35, repairCost: 4, desc: '載重 +60 kg｜耗油 2/趟｜往返時間 x0.35｜遇敵率 -50%。' },
      van:        { type: 'van',        name: '得利卡廂型貨車', carry: 150, fuelCost: 3, evadeBonus: -0.10, timeMult: 0.45, repairCost: 4, desc: '載重 +150 kg｜耗油 3/趟｜往返時間 x0.45｜引擎聲較易引怪。' }
    };

    // 資源單位重量 (kg/份) 與搜刮策略配比
    const RESOURCE_WEIGHTS = {
      food: 0.5,
      water: 0.8,
      meds: 0.2,
      fuel: 4,
      defense: 2
    };

    const LOOT_ROUND_SCALE = 0.35;

    const LOOT_STRATEGIES = {
      balanced:    null,
      food_first:  { food: 0.60, water: 0.25, meds: 0.10, fuel: 0.05 },
      water_first: { water: 0.60, food: 0.25, meds: 0.10, fuel: 0.05 },
      meds_first:  { meds: 0.50, food: 0.25, water: 0.20, fuel: 0.05 }
    };

    // 16 張 Population 人口卡 (全台北在地化中文名 + 原版技能與裝備)
    const POPULATION_DECK = [
      { id: 'p1',  name: '陳冠宇', job: '自行車快遞', stats: { survival: 3, steel: 2, soul: 2, savagery: 1 }, skill: '同理、速度、潛行', gear: '腳踏車、頭盔、郵差包' },
      { id: 'p2',  name: '林正雄', job: '地檢署檢察官', stats: { steel: 3, soul: 2, survival: 2, savagery: 1 }, skill: '領導、操縱、規劃', gear: '破損的公事包' },
      { id: 'p3',  name: '吳阿明', job: '街頭流浪者', stats: { survival: 3, steel: 2, savagery: 2, soul: 1 }, skill: '搜刮、潛行、求生', gear: '登山背包、手電筒、厚外套' },
      { id: 'p4',  name: '周牧師', job: '教會牧師', stats: { soul: 3, steel: 2, survival: 2, savagery: 1 }, skill: '同理、領導、操縱', gear: '聖經、十字架念珠' },
      { id: 'p5',  name: '趙美玲', job: '徵信社獵人', stats: { savagery: 3, steel: 2, survival: 2, soul: 1 }, skill: '威嚇、潛行、暴力', gear: '改造手槍、手銬、台北地圖' },
      { id: 'p6',  name: '張淑芬', job: '全職母親', stats: { soul: 3, survival: 2, steel: 2, savagery: 1 }, skill: '同理、領導、操縱', gear: '帆布袋、鐵管、防身電擊器' },
      { id: 'p7',  name: '黃雅婷', job: '台大醫學生', stats: { soul: 3, steel: 2, survival: 2, savagery: 1 }, skill: '同理、領導、醫療', gear: '急救包、聽診器' },
      { id: 'p8',  name: '劉大偉', job: '夜店保鑣', stats: { savagery: 3, steel: 2, soul: 2, survival: 1 }, skill: '同理、威嚇、暴力', gear: '指虎、鐵鍊' },
      { id: 'p9',  name: '高志凱', job: '刑警小隊長', stats: { savagery: 3, steel: 2, survival: 2, soul: 1 }, skill: '威嚇、領導、暴力', gear: '警徽、配槍、手銬' },
      { id: 'p10', name: '蔡小玲', job: '地下藥頭', stats: { soul: 2, steel: 3, survival: 2, savagery: 1 }, skill: '交易、威嚇、操縱', gear: '防身短槍、藏貨藥瓶' },
      { id: 'p11', name: '蘇教頭', job: '國術館教練', stats: { savagery: 3, steel: 2, survival: 2, soul: 1 }, skill: '指導、規劃、暴力', gear: '白蠟木長棍' },
      { id: 'p12', name: '許雅雯', job: '高中導師', stats: { soul: 3, steel: 2, survival: 2, savagery: 1 }, skill: '同理、指導、操縱', gear: '教科書、哨子' },
      { id: 'p13', name: '賴文賓', job: '慣竊鎖匠', stats: { survival: 3, steel: 2, soul: 2, savagery: 1 }, skill: '交易、搜刮、潛行', gear: '撬棍、萬能開鎖工具' },
      { id: 'p14', name: '沈語彤', job: '駐唱音樂家', stats: { soul: 3, survival: 2, steel: 2, savagery: 1 }, skill: '交易、同理、操縱', gear: '吉他盒、少量鎮定藥' },
      { id: 'p15', name: '鄭家豪', job: '社會線記者', stats: { steel: 3, survival: 2, soul: 2, savagery: 1 }, skill: '調查、操縱、搜刮', gear: '錄音筆、採訪筆記本' },
      { id: 'p16', name: '郭藥師', job: '社區藥劑師', stats: { survival: 3, soul: 2, steel: 2, savagery: 1 }, skill: '交易、搜刮、求生', gear: '處方箋抗生素與藥品' }
    ];

    // 8 張官方 Advantage 優勢卡
    const ADVANTAGES_DB = {
      fences:     { id: 'fences',     name: '堅固圍籬', icon: '🚧', desc: '抽求生：成功使據點防禦 +3；Miss 揭露內鬼破口。', exhausted: false },
      armory:     { id: 'armory',     name: '武器庫',   icon: '🔫', desc: '抽求生：武裝小隊（遠征戰鬥 +1 抽卡），使用後耗盡。', exhausted: false },
      infirmary:  { id: 'infirmary',  name: '醫務室',   icon: '🏥', desc: '抽求生：全員健檢清壓力並獲得重傷防護，使用後耗盡。', exhausted: false },
      garage:     { id: 'garage',     name: '車庫',     icon: '🚐', desc: '抽求生：整修車輛使下次遠征大幅縮短距離，Edge 後耗盡。', exhausted: false },
      cafeteria:  { id: 'cafeteria',  name: '餐廳',     icon: '🍲', desc: '抽求生：烹煮熱食使全員清除 1～全部壓力。', exhausted: false },
      quarantine: { id: 'quarantine', name: '隔離區',   icon: '☣️', desc: '抽求生：隔離可疑傷患使眾人安心清 1 壓力。', exhausted: false },
      generators: { id: 'generators', name: '發電機',   icon: '⚡', desc: '抽求生：恢復電力強化照明與防禦（防禦 +2），Edge 後耗盡。', exhausted: false },
      helicopter: { id: 'helicopter', name: '直升機',   icon: '🚁', desc: '抽求生：高空偵察周邊安全路線（下次搜刮收益翻倍）。', exhausted: false }
    };

    // 台北探索與據點轉移地點庫（13 地點四資源池制，糧水藥存量已減半）
    const TAIPEI_LOCATIONS = [
      {
        id: 'conv_store',
        name: '巷口 24H 連鎖超商',
        type: 'scavenge',
        dist: 1000,
        mapAngle: 0,
        danger: 1,
        lootFocus: '食物與瓶裝水',
        desc: '鐵捲門拉下一半，貨架上還散落著飯糰、泡麵與礦泉水。',
        rooms: ['1F 破損自動門', '1F 飲料冷藏櫃', '1F 倉庫貨架'],
        canRelocate: false,
        pool: { food: 40, water: 30, meds: 3, fuel: 0 },
        decayRate: 0.15,
        gearBias: 'low',
        specialDrops: []
      },
      {
        id: 'pharmacy',
        name: '大安區連鎖藥局',
        type: 'scavenge',
        dist: 1300,
        mapAngle: 54,
        danger: 2,
        lootFocus: '抗生素、急救包與少量物資',
        desc: '玻璃櫥窗碎裂，處方藥櫃後方傳來抓門聲，但裡面有珍貴的醫療用品。',
        rooms: ['1F 開放式藥妝區', '1F 處方調劑室', 'B1 醫療耗材庫'],
        canRelocate: false,
        pool: { food: 5, water: 8, meds: 20, fuel: 0 },
        decayRate: 0.10,
        gearBias: 'low',
        specialDrops: [
          { itemId: 'medkit', name: '野戰急救包', stock: 2 }
        ]
      },
      {
        id: 'hardware',
        name: '環河南路水電五金行',
        type: 'scavenge',
        dist: 1400,
        mapAngle: 222,
        danger: 2,
        lootFocus: '建材防禦物資與近戰工具',
        desc: '堆滿角鋼、鐵絲網與發電機零件的老店，是加固據點的寶庫。',
        rooms: ['1F 五金工具牆', '1F 建材堆置區', '2F 老闆辦公室'],
        canRelocate: false,
        pool: { food: 0, water: 3, meds: 1, fuel: 10 },
        decayRate: 0.05,
        gearBias: 'high',
        specialDrops: [
          { itemId: 'machete', name: '精鋼開山刀', stock: 1 },
          { itemId: 'flashlight', name: '戰術強光手電筒', stock: 1 }
        ]
      },
      {
        id: 'market',
        name: '東門傳統市場',
        type: 'scavenge',
        dist: 1200,
        mapAngle: 110,
        danger: 2,
        lootFocus: '大量乾糧食物與飲水',
        desc: '鐵皮遮雨棚下堆滿翻倒的菜籃與冷凍櫃，腐敗氣息混雜其中，但仍有大量耐放食材與飲水。',
        rooms: ['1F 騎樓生鮮菜攤區', '1F 鐵皮肉鋪與乾貨巷', '2F 市場管理室'],
        canRelocate: false,
        pool: { food: 75, water: 20, meds: 3, fuel: 5 },
        decayRate: 0.20,
        gearBias: 'low',
        specialDrops: []
      },
      {
        id: 'night_market',
        name: '饒河街夜市',
        type: 'scavenge',
        dist: 1800,
        mapAngle: 82,
        danger: 2,
        lootFocus: '食物、飲水與攤販燃料',
        desc: '熄燈的觀光夜市招牌垂掛半空，長街兩側攤車與備料冰櫃裡還留有不少食物與備用燃料。',
        rooms: ['牌樓入口攤販街', '中段藥燉排骨與鐵板區', '後段慈祐宮旁倉庫巷'],
        canRelocate: false,
        pool: { food: 50, water: 25, meds: 2, fuel: 15 },
        decayRate: 0.20,
        gearBias: 'mid',
        specialDrops: [
          { itemId: 'machete', name: '開山刀', stock: 1 }
        ]
      },
      {
        id: 'school',
        name: '市立高中校園',
        type: 'scavenge',
        dist: 1500,
        mapAngle: 278,
        danger: 2,
        lootFocus: '食物、飲水、藥品與社團武器',
        desc: '鐵門半掩的校園操場空曠寂靜，員生社、健康中心與社團器材室裡可能藏著防身傢伙。',
        rooms: ['1F 警衛室與穿堂', '1F 員生社與保健室', '2F 體育器材室與社團教室'],
        canRelocate: false,
        pool: { food: 30, water: 20, meds: 5, fuel: 0 },
        decayRate: 0.08,
        gearBias: 'mid',
        specialDrops: [
          { itemId: 'wooden_sword', name: '木刀', stock: 1 },
          { itemId: 'baseball_bat', name: '球棒', stock: 1 }
        ]
      },
      {
        id: 'gas_station',
        name: '中油加油站',
        type: 'scavenge',
        dist: 1600,
        mapAngle: 334,
        danger: 3,
        lootFocus: '大量汽油與少量商店補給',
        desc: '棄置車輛堵在加油島前，一旦發生碰撞或交火極易引來屍群，但油槽與油桶是稀缺的燃料寶庫。',
        rooms: ['戶外加油島棚架', '1F 快潔商店與收銀櫃', '後方油槽與機具儲藏室'],
        canRelocate: false,
        pool: { food: 8, water: 10, meds: 1, fuel: 80 },
        decayRate: 0.12,
        gearBias: 'mid',
        specialDrops: []
      },
      {
        id: 'temple',
        name: '龍山寺',
        type: 'scavenge',
        dist: 1700,
        mapAngle: 194,
        danger: 1,
        lootFocus: '平安米食物與淨水',
        desc: '厚實的石牆與木門擋住多數遊蕩喪屍，香客留下的供品與後殿儲藏室的平安米能暫解燃眉之急。',
        rooms: ['山門前廣場與供桌', '正殿兩側迴廊', '後殿平安米與香油儲藏室'],
        canRelocate: false,
        pool: { food: 20, water: 15, meds: 3, fuel: 2 },
        decayRate: 0.05,
        gearBias: 'low',
        specialDrops: []
      },
      {
        id: 'department',
        name: '信義區百貨公司',
        type: 'scavenge',
        dist: 2000,
        mapAngle: 26,
        danger: 3,
        lootFocus: '綜合糧水、藥品與戶外裝備',
        desc: '斷電的挑高中庭深不見底，但地下美食街、精品超市與戶外專櫃裡積存著大量高級物資。',
        rooms: ['1F 精品大廳與手扶梯', 'B2 美食街與精品超市', '5F 戶外運動用品樓層'],
        canRelocate: false,
        pool: { food: 60, water: 40, meds: 10, fuel: 10 },
        decayRate: 0.10,
        gearBias: 'mid',
        specialDrops: [
          { itemId: 'backpack', name: '大型登山背包', stock: 2 },
          { itemId: 'leather', name: '厚重防咬皮衣', stock: 1 }
        ]
      },
      {
        id: 'library',
        name: '市立圖書館總館',
        type: 'scavenge',
        dist: 1400,
        mapAngle: 166,
        danger: 1,
        lootFocus: '低風險零件與少量飲水',
        desc: '整棟鋼骨建築異常安靜，糧食寥寥無幾，但威脅度極低且機電層能拆出不少可用零件。',
        rooms: ['1F 服務台與報刊閱覽室', '3F 台灣資料與書庫區', 'B1 茶水間與機電走道'],
        canRelocate: false,
        pool: { food: 3, water: 5, meds: 1, fuel: 0 },
        decayRate: 0.03,
        gearBias: 'mid',
        specialDrops: []
      },
      {
        id: 'metro',
        name: '捷運地下街機房',
        type: 'landmark',
        dist: 1700,
        mapAngle: 306,
        danger: 3,
        lootFocus: '大量物資＋可轉移為新據點',
        desc: '厚重的防爆水密門與備用發電機，易守難攻的地下堡壘。',
        rooms: ['B1 驗票閘門大廳', 'B2 商店街走廊', 'B3 中央機房控制室'],
        canRelocate: true,
        pool: { food: 40, water: 30, meds: 8, fuel: 20 },
        decayRate: 0.08,
        gearBias: 'mid',
        specialDrops: [
          { itemId: 'flashlight', name: '戰術強光手電筒', stock: 1 }
        ],
        enclaveSpec: {
          name: '捷運地下街地下堡壘',
          desc: '防爆鐵門阻絕了地面屍海，備用發電機與通風系統維持著微弱光明。',
          defense: 5,
          advantages: ['generators', 'fences']
        }
      },
      {
        id: 'police_station',
        name: '中正區警察分局',
        type: 'landmark',
        dist: 1900,
        mapAngle: 250,
        danger: 3,
        lootFocus: '警械彈藥＋可轉移為堅固據點',
        desc: '設有拘留室鐵柵欄與槍械庫的混凝土建築，周邊有不少遊蕩的感染警員。',
        rooms: ['1F 勤務指揮中心', '2F 偵查隊辦公室', 'B1 證物與武器庫'],
        canRelocate: true,
        pool: { food: 10, water: 15, meds: 8, fuel: 10 },
        decayRate: 0.05,
        gearBias: 'high',
        specialDrops: [
          { itemId: 'riot_vest', name: '防刺背心', stock: 1 },
          { itemId: 'shotgun', name: '鎮暴散彈槍', stock: 1 },
          { itemId: 'baton', name: '警用伸縮甩棍', stock: 2 }
        ],
        enclaveSpec: {
          name: '中正分局武裝據點',
          desc: '高牆鐵網與拘留室提供了絕佳防禦，地下車庫與武器庫更是求生關鍵。',
          defense: 7,
          advantages: ['armory', 'fences', 'garage']
        }
      },
      {
        id: 'hospital',
        name: '市立聯合醫院大樓',
        type: 'landmark',
        dist: 2200,
        mapAngle: 138,
        danger: 4,
        lootFocus: '海量藥品與糧食＋頂級據點',
        desc: '災變初期最混亂的重災區，但擁有全台北最完整的醫務室、餐廳與頂樓停機坪。',
        rooms: ['1F 急診檢傷大廳', '3F 住院病房走廊', '5F 職員餐廳與藥局'],
        canRelocate: true,
        pool: { food: 30, water: 40, meds: 60, fuel: 20 },
        decayRate: 0.10,
        gearBias: 'mid',
        specialDrops: [
          { itemId: 'medkit', name: '野戰急救包', stock: 2 }
        ],
        enclaveSpec: {
          name: '市立聯合醫院避難中心',
          desc: '擁有完善醫療設施、大型廚房與隔離病房的終極據點，但需要大量人力防守。',
          defense: 6,
          advantages: ['infirmary', 'cafeteria', 'quarantine', 'helicopter']
        }
      }
    ];


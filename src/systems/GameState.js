import { getItem, getSellPrice, isEquipment, isConsumable } from '../data/items.js';
import { SHOPS, createInitialShopStocks } from '../data/shops.js';

// Persistent world state shared across VillageScene, InteriorScene, ThroneRoomScene, and UIScene

export const WEST_OFFSET_TILES = 32;
export const WEST_OFFSET_PX = WEST_OFFSET_TILES * 16; // 512
export const ROYAL_QUEST_ORDER = [
  'whispering_forest',
  'village_raid',
  'purple_crystals',
  'cave_threat',
  'ancient_power',
  'beyond_the_portal',
];
export const DEFAULT_VILLAGE_SPAWN = {
  x: (24 + WEST_OFFSET_TILES) * 16,
  y: 19 * 16 + 12,
};

const BUILDING_LABELS = {
  tavern: 'Altın Kadeh Hanı',
  player_house: 'Şövalye Evi',
  blacksmith: 'Demirci Atölyesi',
  market: 'Pazar Binası',
  elder_house: 'Bilge Martha\'nın Evi',
  bakery: 'Köy Fırını',
};

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createInitialState() {
  return {
    day: 1,
    // Minutes since midnight (starts at 08:30 = 510)
    timeMinutes: 510,
    // 'sunny' | 'breeze' | 'rain' | 'snow'
    weather: 'snow',
    // Permanent winter across the entire game
    season: 'winter',
    weatherTimer: 0,

    location: {
      scene: 'VillageScene',
      x: DEFAULT_VILLAGE_SPAWN.x,
      y: DEFAULT_VILLAGE_SPAWN.y,
      facing: 'down',
      interior: null,
      throneReturnPos: null,
      caveReturnPos: null,
      portalReturnPos: null,
    },

    knight: {
      hp: 85,
      maxHp: 100,
      level: 1,
      xp: 35,
      maxXp: 100,
      gold: 25,
      baseAttack: 25,
      baseDefense: 0,
    },

    inventory: {
      potion: 3,
      bread: 2,
      iron: 1,
      herb: 1,
    },

    equipment: {
      weapon: null,
      armor: null,
      shield: null,
    },

    shopStocks: createInitialShopStocks(),

    // Extensible temporary food buffs (for future buff effects)
    activeFoodBuffs: [],

    chest: {
      potion: 2,
      bread: 3,
      iron: 4,
      herb: 2,
      steel_ore: 0,
      rare_crystal: 0,
    },

    openedChests: {},
    collectedNodes: {},
    defeatedBosses: {},
    bossStates: {
      cave_guardian: 'sleeping', // 'sleeping' | 'awake' | 'defeated'
      dark_overlord: 'sleeping',
    },
    discoveredAreas: {
      westernHighlands: false,
      darkCave: false,
      crystalCavern: false,
      mineSection: false,
      secretVault: false,
      voidRealm: false,
    },

    quests: {
      blacksmithIngot: false, // Garrick's iron ingot quest
      marketVisit: false, // Elena's market quest
      swordPractice: false, // Roland's training dummy quest
      tavernGreeting: false, // Barnaby's tavern greeting
      elderHerb: false, // Martha's forest herb quest
    },

    // Extensible Royal Quests ('locked' | 'available' | 'active' | 'completed' | 'claimed')
    royalQuests: {
      whispering_forest: {
        id: 'whispering_forest',
        title: "Fısıldayan Orman'daki Tehdit",
        description:
          "Fısıldayan Orman'daki canavarlar köylüleri tehdit ediyor. Ormana git ve 3 canavarı etkisiz hâle getir.",
        status: 'available',
        progress: 0,
        target: 3,
        reward: {
          gold: 75,
          xp: 100,
          potion: 2,
        },
      },
      village_raid: {
        id: 'village_raid',
        title: 'Meşeköy Savunması (Köy Baskını)',
        description:
          "Karanlık yaratıklar Meşeköy'e baskın düzenliyor! Köye dön, 6 baskıncıyı püskürt ve köy halkını koru.",
        status: 'locked',
        progress: 0,
        target: 6,
        reward: {
          gold: 160,
          xp: 180,
          large_potion: 2,
        },
      },
      purple_crystals: {
        id: 'purple_crystals',
        title: 'Mor Kristaller',
        description:
          "Mağaradaki parlayan mor kristal damarlarından 3 adet Mor Kristal çıkar ve Kral'a teslim et.",
        status: 'locked',
        progress: 0,
        target: 3,
        reward: {
          gold: 180,
          xp: 200,
          large_potion: 2,
        },
      },
      cave_threat: {
        id: 'cave_threat',
        title: 'Mağaranın Tehdidi',
        description:
          "Mağaradaki 3 Kristal Büyücüsü ve 3 Zehir Püskürten Mağara Yaratığı'nı etkisiz hâle getir.",
        status: 'locked',
        progress: 0,
        target: 6,
        objectives: {
          crystal_mage: { current: 0, target: 3, label: 'Kristal Büyücüsü' },
          venom_spitter: { current: 0, target: 3, label: 'Zehir Yaratığı' },
        },
        reward: {
          gold: 240,
          xp: 260,
          large_potion: 2,
        },
      },
      ancient_power: {
        id: 'ancient_power',
        title: 'Kadim Güç',
        description:
          "Mağaranın en derin salonundaki Kadim Mağara Muhafızı'nı bul ve yen.",
        status: 'locked',
        progress: 0,
        target: 1,
        bossId: 'cave_guardian',
        reward: {
          gold: 350,
          xp: 350,
          large_potion: 3,
        },
      },
      beyond_the_portal: {
        id: 'beyond_the_portal',
        title: 'Portalin Ötesi',
        description:
          "Fısıldayan Orman'da açılan karanlık portala muhafızlarla gir, Karanlığın Hükümdarı'nı yen ve portalı kapat.",
        status: 'locked',
        progress: 0,
        target: 4,
        bossId: 'dark_overlord',
        reward: {
          gold: 1000,
          xp: 600,
          large_potion: 5,
        },
      },
    },

    raid: {
      active: false,
      questId: 'village_raid',
      defeatedCount: 0,
      targetCount: 6,
      shelteredNpcs: [],
    },

    restPhase: {
      required: false,
      sourceQuestId: null,
      unlockQuestId: null,
      completedCount: 0,
      completedByQuest: {
        whispering_forest: false,
        village_raid: false,
        purple_crystals: false,
        cave_threat: false,
        ancient_power: false,
        beyond_the_portal: false,
      },
    },

    finalQuest: {
      nightWakePlayed: false,
      portalOpened: false,
      portalIntroPlayed: false,
      portalEntryPlayed: false,
      portalClosed: false,
      completedZones: { zone1: false, zone2: false, zone3: false },
      bossDefeated: false,
      finalRewardClaimed: false,
      creditsShown: false,
      monsterSpawnsDisabled: false,
    },
  };
}

export const gameState = {
  ...createInitialState(),

  reset() {
    const fresh = createInitialState();
    this.day = fresh.day;
    this.timeMinutes = fresh.timeMinutes;
    this.weather = fresh.weather;
    this.season = fresh.season;
    this.weatherTimer = fresh.weatherTimer;
    this.location = fresh.location;
    this.knight = fresh.knight;
    this.inventory = fresh.inventory;
    this.equipment = fresh.equipment;
    this.shopStocks = fresh.shopStocks;
    this.activeFoodBuffs = fresh.activeFoodBuffs;
    this.chest = fresh.chest;
    this.openedChests = fresh.openedChests;
    this.collectedNodes = fresh.collectedNodes;
    this.defeatedBosses = fresh.defeatedBosses;
    this.bossStates = fresh.bossStates;
    this.discoveredAreas = fresh.discoveredAreas;
    this.quests = fresh.quests;
    this.royalQuests = fresh.royalQuests;
    this.raid = fresh.raid;
    this.restPhase = fresh.restPhase;
    this.finalQuest = fresh.finalQuest;
    return this;
  },

  setLocation(loc = {}) {
    const current = this.location || createInitialState().location;
    this.location = {
      scene: loc.scene || current.scene || 'VillageScene',
      x: Number.isFinite(loc.x) ? Math.round(loc.x * 100) / 100 : current.x,
      y: Number.isFinite(loc.y) ? Math.round(loc.y * 100) / 100 : current.y,
      facing: ['down', 'up', 'left', 'right'].includes(loc.facing)
        ? loc.facing
        : current.facing || 'down',
      interior: loc.interior !== undefined ? deepClone(loc.interior) : current.interior,
      throneReturnPos:
        loc.throneReturnPos !== undefined
          ? deepClone(loc.throneReturnPos)
          : current.throneReturnPos,
      caveReturnPos:
        loc.caveReturnPos !== undefined
          ? deepClone(loc.caveReturnPos)
          : current.caveReturnPos,
      portalReturnPos:
        loc.portalReturnPos !== undefined
          ? deepClone(loc.portalReturnPos)
          : current.portalReturnPos,
    };
  },

  getLocationLabel(locOverride = null) {
    const loc = locOverride || this.location;
    if (!loc || loc.scene === 'VillageScene') return 'Meşeköy';
    if (loc.scene === 'ThroneRoomScene') return 'Kraliyet Taht Salonu';
    if (loc.scene === 'CaveScene') return 'Karanlık Mağara';
    if (loc.scene === 'PortalRealmScene') return 'Karanlık Boyut';
    if (loc.scene === 'InteriorScene') {
      return (
        loc.interior?.label ||
        BUILDING_LABELS[loc.interior?.target] ||
        'Bina İçi'
      );
    }
    return 'Meşeköy';
  },

  toSaveData() {
    return {
      gameId: 'knights-tale',
      version: 6,
      savedAt: new Date().toISOString(),
      world: {
        day: this.day,
        timeMinutes: Math.round(this.timeMinutes * 100) / 100,
        weather: this.weather,
        season: this.season,
        weatherTimer: Math.round(this.weatherTimer * 100) / 100,
      },
      location: deepClone(this.location),
      knight: deepClone(this.knight),
      inventory: deepClone(this.inventory),
      equipment: deepClone(this.equipment),
      shopStocks: deepClone(this.shopStocks),
      activeFoodBuffs: deepClone(this.activeFoodBuffs),
      chest: deepClone(this.chest),
      openedChests: deepClone(this.openedChests),
      collectedNodes: deepClone(this.collectedNodes),
      defeatedBosses: deepClone(this.defeatedBosses),
      bossStates: deepClone(this.bossStates),
      discoveredAreas: deepClone(this.discoveredAreas),
      quests: deepClone(this.quests),
      royalQuests: deepClone(this.royalQuests),
      raid: deepClone(this.raid),
      restPhase: deepClone(this.restPhase),
      finalQuest: deepClone(this.finalQuest),
    };
  },

  applySaveData(saveData) {
    const fresh = createInitialState();
    const world = saveData.world || {};

    this.day = world.day ?? fresh.day;
    this.timeMinutes = world.timeMinutes ?? fresh.timeMinutes;
    this.weather = world.weather === 'rain' ? 'snow' : (world.weather ?? fresh.weather);
    this.season = 'winter';
    this.weatherTimer = world.weatherTimer ?? fresh.weatherTimer;

    this.location = deepClone(saveData.location || fresh.location);
    this.knight = deepClone(saveData.knight || fresh.knight);
    this.inventory = deepClone(saveData.inventory || fresh.inventory);
    this.equipment = deepClone(saveData.equipment || fresh.equipment);
    this.shopStocks = deepClone(saveData.shopStocks || fresh.shopStocks);
    this.activeFoodBuffs = deepClone(saveData.activeFoodBuffs || fresh.activeFoodBuffs);
    this.chest = deepClone(saveData.chest || fresh.chest);
    this.openedChests = deepClone(saveData.openedChests || fresh.openedChests);
    this.collectedNodes = deepClone(saveData.collectedNodes || fresh.collectedNodes);
    this.defeatedBosses = deepClone(saveData.defeatedBosses || fresh.defeatedBosses);
    this.bossStates = {
      ...fresh.bossStates,
      ...(saveData.bossStates && typeof saveData.bossStates === 'object'
        ? saveData.bossStates
        : {}),
    };
    this.discoveredAreas = {
      ...fresh.discoveredAreas,
      ...(saveData.discoveredAreas && typeof saveData.discoveredAreas === 'object'
        ? saveData.discoveredAreas
        : {}),
    };
    this.quests = deepClone(saveData.quests || fresh.quests);
    const mergedRoyalQuests = deepClone(fresh.royalQuests);
    if (saveData.royalQuests && typeof saveData.royalQuests === 'object') {
      for (const qid of ROYAL_QUEST_ORDER) {
        const incoming = saveData.royalQuests[qid];
        if (!incoming || typeof incoming !== 'object') continue;
        if (typeof incoming.status === 'string') {
          mergedRoyalQuests[qid].status = incoming.status;
        }
        if (Number.isInteger(incoming.progress) && incoming.progress >= 0) {
          mergedRoyalQuests[qid].progress = Math.min(
            mergedRoyalQuests[qid].target,
            incoming.progress
          );
        }
        if (qid === 'cave_threat' && incoming.objectives && typeof incoming.objectives === 'object') {
          for (const key of ['crystal_mage', 'venom_spitter']) {
            const incObj = incoming.objectives[key];
            if (incObj && Number.isInteger(incObj.current) && incObj.current >= 0) {
              mergedRoyalQuests.cave_threat.objectives[key].current = Math.min(
                mergedRoyalQuests.cave_threat.objectives[key].target,
                incObj.current
              );
            }
          }
          mergedRoyalQuests.cave_threat.progress =
            mergedRoyalQuests.cave_threat.objectives.crystal_mage.current +
            mergedRoyalQuests.cave_threat.objectives.venom_spitter.current;
        }
      }
    }
    this.royalQuests = mergedRoyalQuests;
    this.raid = deepClone(saveData.raid || fresh.raid);
    this.restPhase = deepClone(saveData.restPhase || fresh.restPhase);
    if (!this.restPhase.completedByQuest || typeof this.restPhase.completedByQuest !== 'object') {
      this.restPhase.completedByQuest = { ...fresh.restPhase.completedByQuest };
    } else {
      const nextMap = {};
      for (const qid of ROYAL_QUEST_ORDER) {
        nextMap[qid] = Boolean(this.restPhase.completedByQuest[qid]);
      }
      this.restPhase.completedByQuest = nextMap;
    }
    if (!Array.isArray(this.raid.shelteredNpcs)) {
      this.raid.shelteredNpcs = [];
    }

    const incomingFinal = saveData.finalQuest && typeof saveData.finalQuest === 'object'
      ? saveData.finalQuest
      : {};
    const incomingZones = incomingFinal.completedZones && typeof incomingFinal.completedZones === 'object'
      ? incomingFinal.completedZones
      : {};
    this.finalQuest = {
      ...fresh.finalQuest,
      nightWakePlayed: Boolean(incomingFinal.nightWakePlayed),
      portalOpened: Boolean(incomingFinal.portalOpened),
      portalIntroPlayed: Boolean(incomingFinal.portalIntroPlayed),
      portalEntryPlayed: Boolean(incomingFinal.portalEntryPlayed),
      portalClosed: Boolean(incomingFinal.portalClosed),
      completedZones: {
        zone1: Boolean(incomingZones.zone1),
        zone2: Boolean(incomingZones.zone2),
        zone3: Boolean(incomingZones.zone3),
      },
      bossDefeated: Boolean(incomingFinal.bossDefeated),
      finalRewardClaimed: Boolean(incomingFinal.finalRewardClaimed),
      creditsShown: Boolean(incomingFinal.creditsShown),
      monsterSpawnsDisabled: Boolean(incomingFinal.monsterSpawnsDisabled),
    };

    this.enforceRoyalQuestSequence();

    return this;
  },

  // --- Persistent Exploration, Chests, Mining & Bosses ---

  isChestOpened(chestId) {
    return Boolean(chestId && this.openedChests && this.openedChests[chestId]);
  },

  claimChest(chestId, rewards = {}) {
    if (!chestId || this.isChestOpened(chestId)) {
      return { ok: false, alreadyOpened: true };
    }

    this.openedChests[chestId] = true;
    const gainedGold = Math.max(0, Math.floor(rewards.gold || 0));
    const gainedXp = Math.max(0, Math.floor(rewards.xp || 0));
    const gainedItems = {};

    if (gainedGold > 0) {
      this.knight.gold += gainedGold;
    }
    if (gainedXp > 0) {
      this.addXp(gainedXp);
    }
    if (rewards.items && typeof rewards.items === 'object') {
      for (const [itemId, qty] of Object.entries(rewards.items)) {
        if (qty > 0 && getItem(itemId)) {
          this.addItem(itemId, qty);
          gainedItems[itemId] = qty;
        }
      }
    }

    return {
      ok: true,
      gold: gainedGold,
      xp: gainedXp,
      items: gainedItems,
    };
  },

  isNodeCollected(nodeId) {
    return Boolean(nodeId && this.collectedNodes && this.collectedNodes[nodeId]);
  },

  collectResourceNode(nodeId, itemId, qty = 1) {
    if (!nodeId || this.isNodeCollected(nodeId)) {
      return { ok: false, alreadyCollected: true };
    }
    const item = getItem(itemId);
    if (!item || qty <= 0) {
      return { ok: false };
    }
    this.collectedNodes[nodeId] = true;
    this.addItem(itemId, qty);
    let questUpdate = null;
    if (itemId === 'purple_crystal') {
      this.syncPurpleCrystalQuest();
      const q = this.royalQuests?.purple_crystals;
      if (q && (q.status === 'active' || q.status === 'completed')) {
        questUpdate = q;
      }
    }
    return { ok: true, item, qty, questUpdate };
  },

  getBossState(bossId = 'cave_guardian') {
    if (!bossId) return 'sleeping';
    return this.bossStates?.[bossId] || 'sleeping';
  },

  isBossSleeping(bossId = 'cave_guardian') {
    return this.getBossState(bossId) === 'sleeping';
  },

  isBossAwake(bossId = 'cave_guardian') {
    return this.getBossState(bossId) === 'awake';
  },

  isBossDefeated(bossId) {
    return Boolean(bossId && this.defeatedBosses && this.defeatedBosses[bossId]);
  },

  markBossDefeated(bossId) {
    if (!bossId) return false;
    if (bossId === 'cave_guardian') {
      const ancientQ = this.royalQuests?.ancient_power;
      if (!ancientQ || ancientQ.status !== 'active' || this.isBossSleeping('cave_guardian')) {
        return false;
      }
    }
    this.defeatedBosses[bossId] = true;
    if (!this.bossStates || typeof this.bossStates !== 'object') {
      this.bossStates = { cave_guardian: 'sleeping' };
    }
    this.bossStates[bossId] = 'defeated';
    this.syncAncientPowerQuest();
    return true;
  },

  syncPurpleCrystalQuest() {
    const q = this.royalQuests?.purple_crystals;
    if (!q || q.status !== 'active') return false;
    q.progress = Math.min(q.target, this.getItemCount('purple_crystal'));
    if (q.progress >= q.target) {
      q.status = 'completed';
    }
    return true;
  },

  syncAncientPowerQuest() {
    const q = this.royalQuests?.ancient_power;
    if (!q || q.status !== 'active') return false;
    if (this.isBossDefeated(q.bossId || 'cave_guardian')) {
      q.progress = q.target;
      q.status = 'completed';
      return true;
    }
    return false;
  },

  getTimeString() {
    const total = Math.floor(this.timeMinutes) % 1440;
    const h = Math.floor(total / 60);
    const m = Math.floor(total % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  },

  getDayPhase() {
    const h = (this.timeMinutes % 1440) / 60;
    if (h >= 5.5 && h < 8) return 'dawn';
    if (h >= 8 && h < 17.5) return 'day';
    if (h >= 17.5 && h < 20.5) return 'sunset';
    return 'night';
  },

  getPhaseLabel() {
    const phase = this.getDayPhase();
    if (phase === 'dawn') return 'Gün Doğumu';
    if (phase === 'day') return 'Gündüz';
    if (phase === 'sunset') return 'Gün Batımı';
    return 'Gece';
  },

  getWeatherLabel() {
    if (this.weather === 'snow') return 'Karlı';
    if (this.weather === 'rain') return 'Yağmurlu';
    if (this.weather === 'breeze') return 'Meltemli';
    return 'Güneşli';
  },

  getHour() {
    return (this.timeMinutes % 1440) / 60;
  },

  getSchedulePeriod() {
    const h = this.getHour();
    if (h >= 6 && h < 9) return 'morning';
    if (h >= 9 && h < 18) return 'day';
    if (h >= 18 && h < 21) return 'evening';
    return 'night';
  },

  isNightTime() {
    const h = this.getHour();
    return h >= 21 || h < 6;
  },

  isShopOpen() {
    const h = this.getHour();
    return h >= 6 && h < 18;
  },

  isNightOrDusk() {
    const h = (this.timeMinutes % 1440) / 60;
    return h >= 18 || h < 6.5;
  },

  advanceTime(deltaSeconds) {
    // 1 real second = 2 in-game minutes (12 minutes per full 24h cycle)
    this.timeMinutes += deltaSeconds * 2;
    if (this.timeMinutes >= 1440) {
      this.timeMinutes -= 1440;
      this.day += 1;
    }

    if (this.isFinalPortalActive()) {
      this.season = 'winter';
      this.weather = 'snow';
      this.weatherTimer = 0;
      if (this.timeMinutes >= 270 && this.timeMinutes < 1260) {
        this.timeMinutes = 135;
      }
    } else {
      this.season = 'winter';
      this.weatherTimer += deltaSeconds;
      if (this.weatherTimer >= 55) {
        this.weatherTimer = 0;
        const options = ['snow', 'snow', 'breeze', 'sunny'];
        const next = options[(this.day + Math.floor(this.timeMinutes)) % options.length];
        this.weather = next;
      }
    }

    if (this.activeFoodBuffs.length > 0) {
      for (const buff of this.activeFoodBuffs) {
        if (buff.remainingSec > 0) {
          buff.remainingSec = Math.max(0, buff.remainingSec - deltaSeconds);
        }
      }
      this.activeFoodBuffs = this.activeFoodBuffs.filter((b) => b.remainingSec > 0);
    }
  },

  isWinterSeason() {
    return true;
  },

  shouldTriggerFinalNightWake() {
    return Boolean(
      this.royalQuests?.ancient_power?.status === 'claimed' &&
      !this.finalQuest?.nightWakePlayed &&
      this.restPhase?.required &&
      this.restPhase?.sourceQuestId === 'ancient_power'
    );
  },

  isFinalPortalActive() {
    return Boolean(
      this.royalQuests?.beyond_the_portal?.status === 'active' &&
      this.finalQuest?.portalOpened &&
      !this.finalQuest?.portalClosed
    );
  },

  isMonsterSpawnsDisabled() {
    return Boolean(
      this.finalQuest?.monsterSpawnsDisabled ||
      this.finalQuest?.finalRewardClaimed ||
      this.royalQuests?.beyond_the_portal?.status === 'claimed'
    );
  },

  startFinalQuestFromNightWake() {
    if (!this.finalQuest || typeof this.finalQuest !== 'object') {
      this.finalQuest = createInitialState().finalQuest;
    }
    this.finalQuest.nightWakePlayed = true;
    this.finalQuest.portalOpened = true;
    this.season = 'winter';
    if (this.royalQuests?.beyond_the_portal && this.royalQuests.beyond_the_portal.status === 'locked') {
      this.royalQuests.beyond_the_portal.status = 'active';
      this.royalQuests.beyond_the_portal.progress = 0;
    }
    if (!this.bossStates || typeof this.bossStates !== 'object') {
      this.bossStates = { cave_guardian: 'defeated', dark_overlord: 'awake' };
    } else {
      this.bossStates.dark_overlord = 'awake';
    }
    if (this.restPhase && this.restPhase.sourceQuestId === 'ancient_power') {
      this.restPhase.required = false;
      this.restPhase.sourceQuestId = null;
      this.restPhase.unlockQuestId = null;
      if (this.restPhase.completedByQuest) {
        this.restPhase.completedByQuest.ancient_power = true;
      }
    }
    this.enforceRoyalQuestSequence();
    return true;
  },

  completePortalZone(zoneKey) {
    if (!['zone1', 'zone2', 'zone3'].includes(zoneKey)) {
      return { newlyCompleted: false, clearedCount: 0 };
    }
    if (!this.finalQuest || typeof this.finalQuest !== 'object') {
      this.finalQuest = createInitialState().finalQuest;
    }
    if (!this.finalQuest.completedZones || typeof this.finalQuest.completedZones !== 'object') {
      this.finalQuest.completedZones = { zone1: false, zone2: false, zone3: false };
    }
    const newlyCompleted = !this.finalQuest.completedZones[zoneKey];
    this.finalQuest.completedZones[zoneKey] = true;
    const clearedCount = ['zone1', 'zone2', 'zone3'].filter(
      (k) => this.finalQuest.completedZones[k]
    ).length;
    const q = this.royalQuests?.beyond_the_portal;
    if (q && q.status === 'active') {
      q.progress = Math.max(q.progress || 0, clearedCount);
    }
    return { newlyCompleted, clearedCount };
  },

  markFinalBossDefeated() {
    if (!this.finalQuest || typeof this.finalQuest !== 'object') {
      this.finalQuest = createInitialState().finalQuest;
    }
    this.finalQuest.bossDefeated = true;
    this.finalQuest.completedZones = { zone1: true, zone2: true, zone3: true };
    if (!this.defeatedBosses || typeof this.defeatedBosses !== 'object') {
      this.defeatedBosses = {};
    }
    this.defeatedBosses.dark_overlord = true;
    if (!this.bossStates || typeof this.bossStates !== 'object') {
      this.bossStates = { cave_guardian: 'defeated', dark_overlord: 'defeated' };
    } else {
      this.bossStates.dark_overlord = 'defeated';
    }
    const q = this.royalQuests?.beyond_the_portal;
    if (q && q.status !== 'claimed') {
      q.progress = q.target;
      q.status = 'completed';
    }
    return true;
  },

  markPortalClosed() {
    if (!this.finalQuest || typeof this.finalQuest !== 'object') {
      this.finalQuest = createInitialState().finalQuest;
    }
    this.finalQuest.portalClosed = true;
    this.season = 'winter';
    this.timeMinutes = 450; // 07:30 peaceful winter dawn
    this.weather = 'snow';
    this.weatherTimer = 0;
    return true;
  },

  markCreditsShown() {
    if (!this.finalQuest || typeof this.finalQuest !== 'object') {
      this.finalQuest = createInitialState().finalQuest;
    }
    this.finalQuest.creditsShown = true;
    return true;
  },

  sleepUntilMorning() {
    this.day += 1;
    this.timeMinutes = 420; // 07:00
    this.season = 'winter';
    this.weatherTimer = 0;
    this.activeFoodBuffs = [];
    this.knight.hp = this.knight.maxHp;
    const options = ['snow', 'sunny', 'snow', 'breeze'];
    this.weather = options[this.day % options.length];
  },

  isRestRequired() {
    return Boolean(this.restPhase?.required);
  },

  getRestPhase() {
    return this.restPhase;
  },

  completeRestAndSleep() {
    if (this.shouldTriggerFinalNightWake()) {
      this.day += 1;
      this.timeMinutes = 135; // 02:15 midnight snowstorm
      this.season = 'winter';
      this.weather = 'snow';
      this.weatherTimer = 0;
      this.activeFoodBuffs = [];
      this.knight.hp = this.knight.maxHp;

      if (this.royalQuests?.village_raid?.status !== 'active' && this.raid) {
        this.raid.active = false;
        this.raid.shelteredNpcs = [];
      }

      if (!this.restPhase.completedByQuest || typeof this.restPhase.completedByQuest !== 'object') {
        this.restPhase.completedByQuest = createInitialState().restPhase.completedByQuest;
      }
      this.restPhase.completedByQuest.ancient_power = true;
      this.restPhase.required = false;
      this.restPhase.sourceQuestId = null;
      this.restPhase.unlockQuestId = null;
      this.restPhase.completedCount = (this.restPhase.completedCount || 0) + 1;

      return {
        day: this.day,
        time: this.getTimeString(),
        completedRest: true,
        completedFor: 'ancient_power',
        unlockedQuestId: null,
        isFinalNightWake: true,
      };
    }

    this.sleepUntilMorning();

    if (this.royalQuests?.village_raid?.status !== 'active' && this.raid) {
      this.raid.active = false;
      this.raid.shelteredNpcs = [];
    }

    if (this.restPhase?.required) {
      const completedFor = this.restPhase.sourceQuestId || null;
      const unlockedQuestId = this.restPhase.unlockQuestId || null;

      if (!this.restPhase.completedByQuest || typeof this.restPhase.completedByQuest !== 'object') {
        this.restPhase.completedByQuest = createInitialState().restPhase.completedByQuest;
      }
      if (completedFor) {
        this.restPhase.completedByQuest[completedFor] = true;
      }

      this.restPhase.required = false;
      this.restPhase.sourceQuestId = null;
      this.restPhase.unlockQuestId = null;
      this.restPhase.completedCount = (this.restPhase.completedCount || 0) + 1;

      if (unlockedQuestId) {
        const idx = ROYAL_QUEST_ORDER.indexOf(unlockedQuestId);
        const prevId = idx > 0 ? ROYAL_QUEST_ORDER[idx - 1] : null;
        if (
          prevId &&
          this.royalQuests?.[prevId]?.status === 'claimed' &&
          this.royalQuests?.[unlockedQuestId]?.status === 'locked'
        ) {
          this.royalQuests[unlockedQuestId].status = 'available';
        }
      }

      this.enforceRoyalQuestSequence();

      return {
        day: this.day,
        time: this.getTimeString(),
        completedRest: true,
        completedFor,
        unlockedQuestId,
      };
    }

    return {
      day: this.day,
      time: this.getTimeString(),
      completedRest: false,
      completedFor: null,
      unlockedQuestId: null,
    };
  },

  addXp(amount) {
    this.knight.xp += amount;
    while (this.knight.xp >= this.knight.maxXp) {
      this.knight.xp -= this.knight.maxXp;
      this.knight.level += 1;
      this.knight.maxHp += 15;
      this.knight.hp = this.knight.maxHp;
      this.knight.maxXp = Math.floor(this.knight.maxXp * 1.4);
    }
  },

  getRoyalQuest(id) {
    return this.royalQuests[id] || null;
  },

  enforceRoyalQuestSequence() {
    const forest = this.royalQuests?.whispering_forest;
    const raidQ = this.royalQuests?.village_raid;
    const ancientQ = this.royalQuests?.ancient_power;
    if (!forest || !raidQ) return;

    if (!this.restPhase || typeof this.restPhase !== 'object') {
      this.restPhase = createInitialState().restPhase;
    }
    if (!this.restPhase.completedByQuest || typeof this.restPhase.completedByQuest !== 'object') {
      this.restPhase.completedByQuest = createInitialState().restPhase.completedByQuest;
    } else {
      const normalizedMap = {};
      for (const qid of ROYAL_QUEST_ORDER) {
        normalizedMap[qid] = Boolean(this.restPhase.completedByQuest[qid]);
      }
      this.restPhase.completedByQuest = normalizedMap;
    }

    if (!this.bossStates || typeof this.bossStates !== 'object') {
      this.bossStates = { cave_guardian: 'sleeping', dark_overlord: 'sleeping' };
    } else if (!this.bossStates.dark_overlord) {
      this.bossStates.dark_overlord = 'sleeping';
    }

    if (!this.finalQuest || typeof this.finalQuest !== 'object') {
      this.finalQuest = createInitialState().finalQuest;
    }
    if (!this.finalQuest.completedZones || typeof this.finalQuest.completedZones !== 'object') {
      this.finalQuest.completedZones = { zone1: false, zone2: false, zone3: false };
    }

    // Strict 1 -> 2 -> 3 -> 4 -> 5 sequence with mandatory rest between quests
    for (let i = 0; i < ROYAL_QUEST_ORDER.length - 2; i++) {
      const prevId = ROYAL_QUEST_ORDER[i];
      const nextId = ROYAL_QUEST_ORDER[i + 1];
      const prevQ = this.royalQuests[prevId];
      const nextQ = this.royalQuests[nextId];
      if (!prevQ || !nextQ) continue;

      if (prevQ.status !== 'claimed') {
        if (nextQ.status === 'available') {
          nextQ.status = 'locked';
        }
      } else if (nextQ.status === 'locked') {
        const prevRestDone =
          this.restPhase.completedByQuest[prevId] === true &&
          !(this.restPhase.required && this.restPhase.unlockQuestId === nextId);
        if (prevRestDone) {
          nextQ.status = 'available';
        } else {
          this.restPhase.required = true;
          this.restPhase.sourceQuestId = prevId;
          this.restPhase.unlockQuestId = nextId;
        }
      } else {
        this.restPhase.completedByQuest[prevId] = true;
        if (this.restPhase.required && this.restPhase.sourceQuestId === prevId) {
          this.restPhase.required = false;
          this.restPhase.sourceQuestId = null;
          this.restPhase.unlockQuestId = null;
        }
      }
    }

    // Quest 5 -> Quest 6 (automatic night-wake trigger, never 'available' at the King)
    const finalQ = this.royalQuests?.beyond_the_portal;
    if (finalQ) {
      if (ancientQ?.status !== 'claimed') {
        finalQ.status = 'locked';
        finalQ.progress = 0;
        this.bossStates.dark_overlord = 'sleeping';
      } else {
        if (finalQ.status === 'available') {
          finalQ.status = this.finalQuest.nightWakePlayed ? 'active' : 'locked';
        }

        if (!this.finalQuest.nightWakePlayed && finalQ.status === 'locked') {
          this.restPhase.required = true;
          this.restPhase.sourceQuestId = 'ancient_power';
          this.restPhase.unlockQuestId = 'beyond_the_portal';
          this.restPhase.completedByQuest.ancient_power = false;
          this.bossStates.dark_overlord = 'sleeping';
        } else {
          this.restPhase.completedByQuest.ancient_power = true;
          if (this.restPhase.required && this.restPhase.sourceQuestId === 'ancient_power') {
            this.restPhase.required = false;
            this.restPhase.sourceQuestId = null;
            this.restPhase.unlockQuestId = null;
          }

          if (this.finalQuest.finalRewardClaimed || finalQ.status === 'claimed') {
            finalQ.status = 'claimed';
            finalQ.progress = finalQ.target;
            this.finalQuest.nightWakePlayed = true;
            this.finalQuest.portalOpened = true;
            this.finalQuest.portalClosed = true;
            this.finalQuest.bossDefeated = true;
            this.finalQuest.finalRewardClaimed = true;
            this.finalQuest.monsterSpawnsDisabled = true;
            this.finalQuest.completedZones = { zone1: true, zone2: true, zone3: true };
            this.bossStates.dark_overlord = 'defeated';
            if (!this.defeatedBosses) this.defeatedBosses = {};
            this.defeatedBosses.dark_overlord = true;
          } else if (
            this.finalQuest.bossDefeated ||
            this.defeatedBosses?.dark_overlord ||
            finalQ.status === 'completed'
          ) {
            finalQ.status = 'completed';
            finalQ.progress = finalQ.target;
            this.finalQuest.nightWakePlayed = true;
            this.finalQuest.portalOpened = true;
            this.finalQuest.bossDefeated = true;
            this.finalQuest.completedZones = { zone1: true, zone2: true, zone3: true };
            this.bossStates.dark_overlord = 'defeated';
            if (!this.defeatedBosses) this.defeatedBosses = {};
            this.defeatedBosses.dark_overlord = true;
          } else {
            if (finalQ.status === 'locked') {
              finalQ.status = 'active';
            }
            this.finalQuest.nightWakePlayed = true;
            this.finalQuest.portalOpened = true;
            this.bossStates.dark_overlord = 'awake';
            const cleared = ['zone1', 'zone2', 'zone3'].filter(
              (k) => this.finalQuest.completedZones[k]
            ).length;
            finalQ.progress = Math.max(finalQ.progress || 0, cleared);
          }
          if (this.finalQuest.nightWakePlayed) {
            this.season = 'winter';
          }
        }
      }
    }
    this.season = 'winter';

    // Boss sleep/awake state & repair for saves where boss was killed prior to Quest 5
    if (ancientQ) {
      if (ancientQ.status === 'locked' || ancientQ.status === 'available') {
        this.bossStates.cave_guardian = 'sleeping';
        if (this.defeatedBosses && this.defeatedBosses.cave_guardian) {
          delete this.defeatedBosses.cave_guardian;
        }
      } else if (ancientQ.status === 'active') {
        if (this.isBossDefeated('cave_guardian')) {
          this.bossStates.cave_guardian = 'defeated';
          ancientQ.progress = ancientQ.target;
          ancientQ.status = 'completed';
        } else {
          this.bossStates.cave_guardian = 'awake';
        }
      } else if (ancientQ.status === 'completed' || ancientQ.status === 'claimed') {
        this.bossStates.cave_guardian = 'defeated';
        this.defeatedBosses.cave_guardian = true;
      }
    }

    this.syncPurpleCrystalQuest();
    this.syncAncientPowerQuest();

    if (this.raid) {
      if (!Array.isArray(this.raid.shelteredNpcs)) {
        this.raid.shelteredNpcs = [];
      }
      if (raidQ.status !== 'active') {
        this.raid.active = false;
        this.raid.shelteredNpcs = [];
      }
    }
  },

  getCurrentSequentialRoyalQuest() {
    this.enforceRoyalQuestSequence();
    for (const qid of ROYAL_QUEST_ORDER) {
      const q = this.royalQuests[qid];
      if (q && q.status !== 'claimed') {
        return q;
      }
    }
    return this.royalQuests.beyond_the_portal || this.royalQuests.ancient_power || this.royalQuests.village_raid;
  },

  hasActiveOrCompletedRoyalQuest(excludeId = null) {
    return Object.values(this.royalQuests).some(
      (q) =>
        q &&
        q.id !== excludeId &&
        (q.status === 'active' || q.status === 'completed')
    );
  },

  getActiveRoyalQuest() {
    const raidQuest = this.royalQuests.village_raid;
    if (
      raidQuest &&
      (raidQuest.status === 'active' || raidQuest.status === 'completed')
    ) {
      return raidQuest;
    }
    return (
      Object.values(this.royalQuests).find(
        (q) => q.status === 'active' || q.status === 'completed'
      ) || null
    );
  },

  acceptRoyalQuest(id) {
    if (id === 'beyond_the_portal') return false;
    this.enforceRoyalQuestSequence();
    if (this.isRestRequired()) return false;
    const q = this.royalQuests[id];
    if (!q || q.status !== 'available') return false;
    if (this.hasActiveOrCompletedRoyalQuest(id)) return false;

    if (id === 'village_raid') {
      if (
        this.royalQuests.whispering_forest?.status !== 'claimed' ||
        !this.restPhase?.completedByQuest?.whispering_forest
      ) {
        return false;
      }
      return this.startVillageRaid();
    }

    q.status = 'active';
    q.progress = 0;

    if (id === 'purple_crystals') {
      this.syncPurpleCrystalQuest();
    } else if (id === 'cave_threat' && q.objectives) {
      for (const obj of Object.values(q.objectives)) {
        obj.current = 0;
      }
    } else if (id === 'ancient_power') {
      if (this.defeatedBosses && this.defeatedBosses.cave_guardian) {
        delete this.defeatedBosses.cave_guardian;
      }
      if (!this.bossStates || typeof this.bossStates !== 'object') {
        this.bossStates = { cave_guardian: 'awake' };
      } else {
        this.bossStates.cave_guardian = 'awake';
      }
    }

    return true;
  },

  isRaidActive() {
    return Boolean(
      this.raid?.active && this.royalQuests.village_raid?.status === 'active'
    );
  },

  startVillageRaid() {
    this.enforceRoyalQuestSequence();
    if (this.isRestRequired()) return false;
    if (
      this.royalQuests.whispering_forest?.status !== 'claimed' ||
      !this.restPhase?.completedByQuest?.whispering_forest
    ) {
      return false;
    }
    const q = this.royalQuests.village_raid;
    if (!q || q.status !== 'available') return false;
    if (this.hasActiveOrCompletedRoyalQuest('village_raid')) return false;

    q.status = 'active';
    q.progress = 0;
    this.raid = {
      active: true,
      questId: 'village_raid',
      defeatedCount: 0,
      targetCount: q.target,
      shelteredNpcs: [],
    };
    return true;
  },

  recordRaidKill() {
    if (!this.isRaidActive()) {
      return { completed: false, progress: 0, target: 0 };
    }
    const q = this.royalQuests.village_raid;
    this.raid.defeatedCount = Math.min(
      this.raid.targetCount,
      (this.raid.defeatedCount || 0) + 1
    );
    q.progress = Math.min(q.target, this.raid.defeatedCount);

    let completed = false;
    if (q.progress >= q.target) {
      q.status = 'completed';
      this.raid.active = false;
      this.raid.shelteredNpcs = [];
      completed = true;
    }

    return { completed, progress: q.progress, target: q.target };
  },

  recordEnemyKill(enemyType) {
    const updated = [];
    const forest = this.royalQuests?.whispering_forest;
    if (forest && forest.status === 'active') {
      forest.progress = Math.min(forest.target, forest.progress + 1);
      if (forest.progress >= forest.target) {
        forest.status = 'completed';
      }
      updated.push(forest);
    }

    const threat = this.royalQuests?.cave_threat;
    if (threat && threat.status === 'active' && threat.objectives?.[enemyType]) {
      const obj = threat.objectives[enemyType];
      if (obj.current < obj.target) {
        obj.current += 1;
      }
      const mages = threat.objectives.crystal_mage?.current || 0;
      const spitters = threat.objectives.venom_spitter?.current || 0;
      threat.progress = Math.min(threat.target, mages + spitters);
      if (
        mages >= (threat.objectives.crystal_mage?.target || 3) &&
        spitters >= (threat.objectives.venom_spitter?.target || 3)
      ) {
        threat.status = 'completed';
      }
      updated.push(threat);
    }

    return updated;
  },

  claimRoyalQuestReward(id) {
    const q = this.royalQuests[id];
    if (!q || q.status !== 'completed') return null;

    if (id === 'beyond_the_portal' && this.finalQuest?.finalRewardClaimed) {
      return null;
    }

    if (id === 'purple_crystals') {
      if (this.getItemCount('purple_crystal') < q.target) {
        return null;
      }
      this.removeItem('purple_crystal', q.target);
    }

    q.status = 'claimed';
    if (id === 'village_raid' && this.raid) {
      this.raid.active = false;
      this.raid.shelteredNpcs = [];
    }
    this.knight.gold += q.reward.gold || 0;
    if (q.reward.potion) {
      this.addItem('potion', q.reward.potion);
    }
    if (q.reward.large_potion) {
      this.addItem('large_potion', q.reward.large_potion);
    }
    this.addXp(q.reward.xp || 0);

    if (!this.restPhase || typeof this.restPhase !== 'object') {
      this.restPhase = createInitialState().restPhase;
    }
    if (!this.restPhase.completedByQuest || typeof this.restPhase.completedByQuest !== 'object') {
      this.restPhase.completedByQuest = createInitialState().restPhase.completedByQuest;
    }

    if (id === 'beyond_the_portal') {
      if (!this.finalQuest || typeof this.finalQuest !== 'object') {
        this.finalQuest = createInitialState().finalQuest;
      }
      this.finalQuest.finalRewardClaimed = true;
      this.finalQuest.portalClosed = true;
      this.finalQuest.monsterSpawnsDisabled = true;
      this.restPhase.required = false;
      this.restPhase.sourceQuestId = null;
      this.restPhase.unlockQuestId = null;
      this.restPhase.completedByQuest.beyond_the_portal = true;
      this.enforceRoyalQuestSequence();
      return q.reward;
    }

    const idx = ROYAL_QUEST_ORDER.indexOf(id);
    if (idx !== -1) {
      const nextQuestId =
        idx + 1 < ROYAL_QUEST_ORDER.length ? ROYAL_QUEST_ORDER[idx + 1] : null;
      this.restPhase.required = true;
      this.restPhase.sourceQuestId = id;
      this.restPhase.unlockQuestId = nextQuestId;
      this.restPhase.completedByQuest[id] = false;
      if (nextQuestId && this.royalQuests[nextQuestId]) {
        this.royalQuests[nextQuestId].status = 'locked';
      }
    }

    this.enforceRoyalQuestSequence();
    return q.reward;
  },

  // --- Inventory & Equipment Helpers ---

  getItemCount(itemId) {
    return Math.max(0, this.inventory[itemId] || 0);
  },

  addItem(itemId, qty = 1) {
    if (!itemId || qty <= 0) return 0;
    this.inventory[itemId] = this.getItemCount(itemId) + qty;
    return this.inventory[itemId];
  },

  removeItem(itemId, qty = 1) {
    const current = this.getItemCount(itemId);
    if (current < qty || qty <= 0) return false;
    const next = current - qty;
    if (next <= 0) {
      delete this.inventory[itemId];
    } else {
      this.inventory[itemId] = next;
    }
    return true;
  },

  getEquippedItem(slot) {
    const itemId = this.equipment[slot] || null;
    return itemId ? getItem(itemId) : null;
  },

  isItemEquipped(itemId) {
    return (
      this.equipment.weapon === itemId ||
      this.equipment.armor === itemId ||
      this.equipment.shield === itemId
    );
  },

  getEquipmentBonuses() {
    let attack = 0;
    let defense = 0;
    for (const slot of ['weapon', 'armor', 'shield']) {
      const item = this.getEquippedItem(slot);
      if (!item) continue;
      attack += item.attack || 0;
      defense += item.defense || 0;
    }
    return { attack, defense };
  },

  getBaseAttack() {
    return (this.knight.baseAttack ?? 25) + (this.knight.level - 1) * 2;
  },

  getBaseDefense() {
    return (this.knight.baseDefense ?? 0) + Math.floor((this.knight.level - 1) / 2);
  },

  getFoodBuffBonuses() {
    let attack = 0;
    let defense = 0;
    for (const buff of this.activeFoodBuffs) {
      if (buff.type === 'attack') attack += buff.amount || 0;
      if (buff.type === 'defense') defense += buff.amount || 0;
    }
    return { attack, defense };
  },

  getTotalAttack() {
    return (
      this.getBaseAttack() +
      this.getEquipmentBonuses().attack +
      this.getFoodBuffBonuses().attack
    );
  },

  getTotalDefense() {
    return (
      this.getBaseDefense() +
      this.getEquipmentBonuses().defense +
      this.getFoodBuffBonuses().defense
    );
  },

  calculateIncomingDamage(rawDamage) {
    const defense = this.getTotalDefense();
    return Math.max(1, Math.round(rawDamage * (100 / (100 + defense * 4))));
  },

  equipItem(itemId) {
    const item = getItem(itemId);
    if (!item || !isEquipment(itemId)) {
      return { ok: false, reason: 'not_equipment', message: 'Bu eşya kuşanılamaz!' };
    }
    if (this.getItemCount(itemId) <= 0) {
      return { ok: false, reason: 'not_owned', message: 'Envanterinde bu eşya yok!' };
    }

    const slot = item.slot;
    const prevId = this.equipment[slot] || null;
    if (prevId === itemId) {
      return { ok: false, reason: 'already_equipped', message: `${item.name} zaten kuşanılmış!` };
    }

    this.removeItem(itemId, 1);
    if (prevId) {
      this.addItem(prevId, 1);
    }
    this.equipment[slot] = itemId;

    return {
      ok: true,
      equipped: item,
      previous: prevId ? getItem(prevId) : null,
      message: `${item.name} kuşanıldı!`,
    };
  },

  unequipSlot(slot) {
    const prevId = this.equipment[slot];
    if (!prevId) {
      return { ok: false, reason: 'empty', message: 'Bu yuvada kuşanılmış ekipman yok.' };
    }
    const item = getItem(prevId);
    this.equipment[slot] = null;
    this.addItem(prevId, 1);
    return {
      ok: true,
      unequipped: item,
      message: `${item ? item.name : prevId} çıkarıldı ve envantere koyuldu.`,
    };
  },

  useItem(itemId) {
    const item = getItem(itemId);
    if (!item || !isConsumable(itemId)) {
      return { ok: false, reason: 'not_consumable', message: 'Bu eşya kullanılamaz.' };
    }
    if (this.getItemCount(itemId) <= 0) {
      return { ok: false, reason: 'not_owned', message: 'Envanterinde kalmadı!' };
    }
    if (this.knight.hp >= this.knight.maxHp) {
      return { ok: false, reason: 'full_hp', message: 'Canın zaten dolu!' };
    }

    this.removeItem(itemId, 1);
    const beforeHp = this.knight.hp;
    this.knight.hp = Math.min(this.knight.maxHp, this.knight.hp + item.heal);
    const healed = this.knight.hp - beforeHp;

    if (item.buffEffect && item.buffEffect.durationSec > 0) {
      this.activeFoodBuffs.push({
        type: item.buffEffect.type,
        amount: item.buffEffect.amount,
        remainingSec: item.buffEffect.durationSec,
      });
    }

    return {
      ok: true,
      item,
      healed,
      message: `${item.name} kullanıldı (+${healed} Can).`,
    };
  },

  // --- Shop Transactions ---

  getShopStock(shopId, itemId) {
    const stockMap = this.shopStocks[shopId];
    if (!stockMap) return 0;
    return Math.max(0, stockMap[itemId] ?? 0);
  },

  buyItem(shopId, itemId) {
    const shop = SHOPS[shopId];
    const item = getItem(itemId);
    if (!shop || !item) {
      return { ok: false, reason: 'invalid', message: 'Geçersiz ürün veya dükkân!' };
    }

    const stock = this.getShopStock(shopId, itemId);
    if (stock <= 0) {
      return { ok: false, reason: 'out_of_stock', message: 'Bu ürün stokta kalmadı!' };
    }

    if (this.knight.gold < item.price) {
      return { ok: false, reason: 'insufficient_gold', message: 'Yeterli altının yok!' };
    }

    this.knight.gold -= item.price;
    this.shopStocks[shopId][itemId] = stock - 1;
    this.addItem(itemId, 1);

    return {
      ok: true,
      item,
      cost: item.price,
      remainingGold: this.knight.gold,
      remainingStock: this.shopStocks[shopId][itemId],
      message: `${item.name} satın alındı! (-${item.price} Altın)`,
    };
  },

  sellItem(shopId, itemId) {
    const item = getItem(itemId);
    if (!item) {
      return { ok: false, reason: 'invalid', message: 'Geçersiz eşya!' };
    }
    if (item.questItem) {
      return { ok: false, reason: 'quest_item', message: 'Bu görev eşyası satılamaz!' };
    }

    const ownedCount = this.getItemCount(itemId);
    if (ownedCount <= 0) {
      if (this.isItemEquipped(itemId)) {
        return {
          ok: false,
          reason: 'equipped',
          message: 'Kuşanılmış ekipman doğrudan satılamaz! Önce envanterden çıkar.',
        };
      }
      return { ok: false, reason: 'not_owned', message: 'Envanterinde bu eşyadan yok!' };
    }

    const earned = getSellPrice(itemId);
    this.removeItem(itemId, 1);
    this.knight.gold += earned;

    if (shopId && this.shopStocks[shopId] && Object.prototype.hasOwnProperty.call(this.shopStocks[shopId], itemId)) {
      this.shopStocks[shopId][itemId] += 1;
    }

    return {
      ok: true,
      item,
      earned,
      gold: this.knight.gold,
      message: `${item.name} satıldı! (+${earned} Altın)`,
    };
  },
};

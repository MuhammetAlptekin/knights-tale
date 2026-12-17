import { ITEMS, getItem } from '../data/items.js';
import { SHOPS } from '../data/shops.js';
import {
  gameState,
  createInitialState,
  DEFAULT_VILLAGE_SPAWN,
  WEST_OFFSET_PX,
  ROYAL_QUEST_ORDER,
} from './GameState.js';

export const SAVE_KEY = 'knights_tale_save_v1';
export const SETTINGS_KEY = 'knights_tale_settings_v1';
export const SAVE_VERSION = 6;
export const GAME_ID = 'knights-tale';

const MAP_WIDTH_PX = 128 * 16;
const DEFAULT_THRONE_RETURN = { x: (34 + 32) * 16, y: 49 * 16 + 22 };
const DEFAULT_CAVE_RETURN = { x: 13 * 16, y: 12 * 16 + 12 };
const DEFAULT_PORTAL_RETURN = { x: 108 * 16 + 8, y: 18 * 16 };

export const DEFAULT_SETTINGS = {
  autoSave: true,
  menuEffects: true,
  immortalMode: false,
  masterVolume: 0.85,
  musicEnabled: true,
  musicVolume: 0.6,
  sfxEnabled: true,
  sfxVolume: 0.65,
};

const VALID_SCENES = [
  'VillageScene',
  'InteriorScene',
  'ThroneRoomScene',
  'CaveScene',
  'PortalRealmScene',
];
const VALID_INTERIORS = [
  'tavern',
  'player_house',
  'blacksmith',
  'market',
  'elder_house',
  'bakery',
];
const VALID_WEATHERS = ['sunny', 'breeze', 'rain', 'snow'];
const VALID_SEASONS = ['summer', 'winter'];
const VALID_FACINGS = ['down', 'up', 'left', 'right'];
const VALID_ROYAL_STATUSES = [
  'locked',
  'available',
  'active',
  'completed',
  'claimed',
];
const VALID_BOSS_STATES = ['sleeping', 'awake', 'defeated'];
const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

let activeGameplayScene = null;
let lifecycleHooksInitialized = false;

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function isFiniteNumber(val) {
  return typeof val === 'number' && Number.isFinite(val);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function formatSavedDate(isoString) {
  if (!isoString) return 'Bilinmiyor';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Bilinmiyor';
  try {
    return date.toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function loadSettings() {
  try {
    if (typeof localStorage === 'undefined') {
      return { ...DEFAULT_SETTINGS };
    }
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) return { ...DEFAULT_SETTINGS };

    return {
      autoSave:
        typeof parsed.autoSave === 'boolean'
          ? parsed.autoSave
          : DEFAULT_SETTINGS.autoSave,
      menuEffects:
        typeof parsed.menuEffects === 'boolean'
          ? parsed.menuEffects
          : DEFAULT_SETTINGS.menuEffects,
      immortalMode:
        typeof parsed.immortalMode === 'boolean'
          ? parsed.immortalMode
          : DEFAULT_SETTINGS.immortalMode,
      masterVolume: isFiniteNumber(parsed.masterVolume)
        ? Math.max(0, Math.min(1, Math.round(parsed.masterVolume * 100) / 100))
        : DEFAULT_SETTINGS.masterVolume,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_SETTINGS.musicEnabled,
      musicVolume: isFiniteNumber(parsed.musicVolume)
        ? Math.max(0, Math.min(1, Math.round(parsed.musicVolume * 100) / 100))
        : DEFAULT_SETTINGS.musicVolume,
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean'
          ? parsed.sfxEnabled
          : DEFAULT_SETTINGS.sfxEnabled,
      sfxVolume: isFiniteNumber(parsed.sfxVolume)
        ? Math.max(0, Math.min(1, Math.round(parsed.sfxVolume * 100) / 100))
        : DEFAULT_SETTINGS.sfxVolume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(partial = {}) {
  const current = loadSettings();
  const next = {
    autoSave:
      typeof partial.autoSave === 'boolean'
        ? partial.autoSave
        : current.autoSave,
    menuEffects:
      typeof partial.menuEffects === 'boolean'
        ? partial.menuEffects
        : current.menuEffects,
    immortalMode:
      typeof partial.immortalMode === 'boolean'
        ? partial.immortalMode
        : current.immortalMode,
    masterVolume: isFiniteNumber(partial.masterVolume)
      ? Math.max(0, Math.min(1, Math.round(partial.masterVolume * 100) / 100))
      : current.masterVolume,
    musicEnabled:
      typeof partial.musicEnabled === 'boolean'
        ? partial.musicEnabled
        : current.musicEnabled,
    musicVolume: isFiniteNumber(partial.musicVolume)
      ? Math.max(0, Math.min(1, Math.round(partial.musicVolume * 100) / 100))
      : current.musicVolume,
    sfxEnabled:
      typeof partial.sfxEnabled === 'boolean'
        ? partial.sfxEnabled
        : current.sfxEnabled,
    sfxVolume: isFiniteNumber(partial.sfxVolume)
      ? Math.max(0, Math.min(1, Math.round(partial.sfxVolume * 100) / 100))
      : current.sfxVolume,
  };

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota / restricted storage errors
  }

  return next;
}

export function isImmortalModeEnabled() {
  return Boolean(loadSettings().immortalMode);
}

export function computeNextKnightHp(currentHp, damage, immortalMode = false) {
  const safeHp = Number.isFinite(currentHp) ? currentHp : 1;
  const safeDmg = Number.isFinite(damage) && damage > 0 ? damage : 0;
  const next = Math.round(safeHp - safeDmg);
  return immortalMode ? Math.max(1, next) : Math.max(0, next);
}

export function buildSafeRespawnLocation() {
  return {
    scene: 'InteriorScene',
    x: 144,
    y: 124,
    facing: 'down',
    interior: {
      target: 'tavern',
      label: 'Altın Kadeh Hanı',
      returnPos: { x: 35 * 16 + WEST_OFFSET_PX, y: 12 * 16 + 38 },
    },
    throneReturnPos: null,
    caveReturnPos: null,
    portalReturnPos: null,
  };
}

export function validateAndNormalizeSave(raw) {
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {
        ok: false,
        error: 'Seçilen dosya geçerli bir JSON kayıt dosyası değil.',
      };
    }
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Kayıt dosyası formatı geçersiz.',
    };
  }

  if (parsed.gameId !== GAME_ID) {
    return {
      ok: false,
      error: "Bu dosya KNIGHT'S TALE projesine ait bir kayıt değil.",
    };
  }

  if (
    !Number.isInteger(parsed.version) ||
    parsed.version < 1 ||
    parsed.version > SAVE_VERSION
  ) {
    return {
      ok: false,
      error: 'Desteklenmeyen kayıt dosyası sürümü.',
    };
  }

  const isLegacyV1 = parsed.version === 1;
  const fresh = createInitialState();

  // Validate knight
  if (!isPlainObject(parsed.knight)) {
    return { ok: false, error: 'Kayıt dosyasında karakter verisi eksik.' };
  }
  const rk = parsed.knight;
  if (
    !isFiniteNumber(rk.maxHp) ||
    rk.maxHp < 10 ||
    rk.maxHp > 100000 ||
    !isFiniteNumber(rk.hp) ||
    rk.hp < 1 ||
    rk.hp > rk.maxHp ||
    !Number.isInteger(rk.level) ||
    rk.level < 1 ||
    rk.level > 999 ||
    !isFiniteNumber(rk.xp) ||
    rk.xp < 0 ||
    !isFiniteNumber(rk.maxXp) ||
    rk.maxXp < 10 ||
    !isFiniteNumber(rk.gold) ||
    rk.gold < 0
  ) {
    return { ok: false, error: 'Karakter istatistikleri geçersiz.' };
  }

  const knight = {
    hp: Math.round(rk.hp),
    maxHp: Math.round(rk.maxHp),
    level: rk.level,
    xp: Math.floor(rk.xp),
    maxXp: Math.floor(rk.maxXp),
    gold: Math.floor(rk.gold),
    baseAttack:
      isFiniteNumber(rk.baseAttack) && rk.baseAttack >= 1
        ? rk.baseAttack
        : fresh.knight.baseAttack,
    baseDefense:
      isFiniteNumber(rk.baseDefense) && rk.baseDefense >= 0
        ? rk.baseDefense
        : fresh.knight.baseDefense,
  };

  // Validate world
  if (!isPlainObject(parsed.world)) {
    return { ok: false, error: 'Kayıt dosyasında dünya verisi eksik.' };
  }
  const rw = parsed.world;
  if (
    !Number.isInteger(rw.day) ||
    rw.day < 1 ||
    rw.day > 99999 ||
    !isFiniteNumber(rw.timeMinutes) ||
    rw.timeMinutes < 0 ||
    rw.timeMinutes > 1440 ||
    !VALID_WEATHERS.includes(rw.weather)
  ) {
    return { ok: false, error: 'Dünya zamanı veya hava durumu verisi geçersiz.' };
  }

  const world = {
    day: rw.day,
    timeMinutes: rw.timeMinutes === 1440 ? 0 : rw.timeMinutes,
    weather: rw.weather === 'rain' ? 'snow' : rw.weather,
    season: 'winter',
    weatherTimer:
      isFiniteNumber(rw.weatherTimer) && rw.weatherTimer >= 0
        ? rw.weatherTimer
        : 0,
  };

  // Validate location (and apply one-time v1 -> v2 western map shift migration)
  if (!isPlainObject(parsed.location)) {
    return { ok: false, error: 'Kayıt dosyasında konum verisi eksik.' };
  }
  const rl = parsed.location;
  if (
    !VALID_SCENES.includes(rl.scene) ||
    !isFiniteNumber(rl.x) ||
    !isFiniteNumber(rl.y) ||
    rl.x < 0 ||
    rl.y < 0 ||
    rl.x > 10000 ||
    rl.y > 10000
  ) {
    return { ok: false, error: 'Kayıtlı sahne veya koordinatlar geçersiz.' };
  }

  let locX = rl.x;
  const locY = rl.y;
  if (isLegacyV1 && rl.scene === 'VillageScene') {
    locX = clamp(locX + WEST_OFFSET_PX, 16, MAP_WIDTH_PX - 16);
  }

  const facing = VALID_FACINGS.includes(rl.facing) ? rl.facing : 'down';
  let interior = null;
  if (rl.scene === 'InteriorScene') {
    if (!isPlainObject(rl.interior) || !VALID_INTERIORS.includes(rl.interior.target)) {
      return { ok: false, error: 'Kayıtlı bina içi bilgisi geçersiz.' };
    }
    const ret = rl.interior.returnPos;
    let validRet =
      isPlainObject(ret) && isFiniteNumber(ret.x) && isFiniteNumber(ret.y)
        ? { x: ret.x, y: ret.y }
        : { ...DEFAULT_VILLAGE_SPAWN };

    if (isLegacyV1 && isPlainObject(ret) && isFiniteNumber(ret.x)) {
      validRet = {
        x: clamp(ret.x + WEST_OFFSET_PX, 16, MAP_WIDTH_PX - 16),
        y: validRet.y,
      };
    }

    interior = {
      target: rl.interior.target,
      label:
        typeof rl.interior.label === 'string' && rl.interior.label.trim()
          ? rl.interior.label.slice(0, 60)
          : rl.interior.target,
      returnPos: validRet,
    };
  }

  let throneReturnPos = null;
  if (rl.scene === 'ThroneRoomScene') {
    const tr = rl.throneReturnPos;
    throneReturnPos =
      isPlainObject(tr) && isFiniteNumber(tr.x) && isFiniteNumber(tr.y)
        ? {
            x: isLegacyV1 ? clamp(tr.x + WEST_OFFSET_PX, 16, MAP_WIDTH_PX - 16) : tr.x,
            y: tr.y,
          }
        : { ...DEFAULT_THRONE_RETURN };
  }

  let caveReturnPos = null;
  if (rl.scene === 'CaveScene') {
    const cr = rl.caveReturnPos;
    caveReturnPos =
      isPlainObject(cr) && isFiniteNumber(cr.x) && isFiniteNumber(cr.y)
        ? { x: cr.x, y: cr.y }
        : { ...DEFAULT_CAVE_RETURN };
  }

  let portalReturnPos = null;
  if (rl.scene === 'PortalRealmScene') {
    const pr = rl.portalReturnPos;
    portalReturnPos =
      isPlainObject(pr) && isFiniteNumber(pr.x) && isFiniteNumber(pr.y)
        ? { x: pr.x, y: pr.y }
        : { ...DEFAULT_PORTAL_RETURN };
  }

  const location = {
    scene: rl.scene,
    x: locX,
    y: locY,
    facing,
    interior,
    throneReturnPos,
    caveReturnPos,
    portalReturnPos,
  };

  // Validate inventory
  if (!isPlainObject(parsed.inventory)) {
    return { ok: false, error: 'Kayıt dosyasında envanter verisi geçersiz.' };
  }
  const inventory = {};
  for (const [itemId, qty] of Object.entries(parsed.inventory)) {
    if (!Object.prototype.hasOwnProperty.call(ITEMS, itemId)) {
      return { ok: false, error: `Bilinmeyen envanter eşyası: ${itemId}` };
    }
    if (!Number.isInteger(qty) || qty < 0 || qty > 99999) {
      return { ok: false, error: `Geçersiz eşya adedi: ${itemId}` };
    }
    if (qty > 0) {
      inventory[itemId] = qty;
    }
  }

  // Validate equipment
  const equipment = { weapon: null, armor: null, shield: null };
  if (parsed.equipment !== undefined) {
    if (!isPlainObject(parsed.equipment)) {
      return { ok: false, error: 'Ekipman verisi geçersiz.' };
    }
    for (const slot of ['weapon', 'armor', 'shield']) {
      const itemId = parsed.equipment[slot] ?? null;
      if (itemId === null) {
        equipment[slot] = null;
      } else if (typeof itemId === 'string') {
        const item = getItem(itemId);
        if (!item || item.slot !== slot) {
          return {
            ok: false,
            error: `Geçersiz ekipman yuvası (${slot}): ${itemId}`,
          };
        }
        equipment[slot] = itemId;
      } else {
        return { ok: false, error: `Geçersiz ekipman değeri: ${slot}` };
      }
    }
  }

  // Normalize chest
  const chest = { ...fresh.chest };
  if (parsed.chest !== undefined) {
    if (!isPlainObject(parsed.chest)) {
      return { ok: false, error: 'Sandık verisi geçersiz.' };
    }
    for (const key of Object.keys(chest)) {
      if (parsed.chest[key] !== undefined) {
        if (!Number.isInteger(parsed.chest[key]) || parsed.chest[key] < 0) {
          return { ok: false, error: `Sandık eşya adedi geçersiz: ${key}` };
        }
        chest[key] = parsed.chest[key];
      }
    }
  }

  // Normalize shopStocks
  const shopStocks = { ...fresh.shopStocks };
  if (parsed.shopStocks !== undefined) {
    if (!isPlainObject(parsed.shopStocks)) {
      return { ok: false, error: 'Dükkân stok verisi geçersiz.' };
    }
    for (const [shopId, stockMap] of Object.entries(shopStocks)) {
      const incomingShop = parsed.shopStocks[shopId];
      if (isPlainObject(incomingShop) && SHOPS[shopId]) {
        const merged = { ...stockMap };
        for (const itemId of Object.keys(merged)) {
          if (
            Number.isInteger(incomingShop[itemId]) &&
            incomingShop[itemId] >= 0
          ) {
            merged[itemId] = incomingShop[itemId];
          }
        }
        shopStocks[shopId] = merged;
      }
    }
  }

  // Normalize activeFoodBuffs
  const activeFoodBuffs = [];
  if (Array.isArray(parsed.activeFoodBuffs)) {
    for (const buff of parsed.activeFoodBuffs) {
      if (
        isPlainObject(buff) &&
        typeof buff.type === 'string' &&
        isFiniteNumber(buff.remainingSec) &&
        buff.remainingSec > 0
      ) {
        activeFoodBuffs.push({
          type: buff.type,
          amount: isFiniteNumber(buff.amount) ? buff.amount : 0,
          remainingSec: buff.remainingSec,
        });
      }
    }
  }

  // Normalize persistent exploration maps (chests, mining nodes, bosses, areas)
  const openedChests = {};
  if (isPlainObject(parsed.openedChests)) {
    for (const [id, val] of Object.entries(parsed.openedChests)) {
      if (val === true && typeof id === 'string') {
        openedChests[id] = true;
      }
    }
  }

  const collectedNodes = {};
  if (isPlainObject(parsed.collectedNodes)) {
    for (const [id, val] of Object.entries(parsed.collectedNodes)) {
      if (val === true && typeof id === 'string') {
        collectedNodes[id] = true;
      }
    }
  }

  const defeatedBosses = {};
  if (isPlainObject(parsed.defeatedBosses)) {
    for (const [id, val] of Object.entries(parsed.defeatedBosses)) {
      if (val === true && typeof id === 'string') {
        defeatedBosses[id] = true;
      }
    }
  }

  const discoveredAreas = { ...fresh.discoveredAreas };
  if (isPlainObject(parsed.discoveredAreas)) {
    for (const key of Object.keys(discoveredAreas)) {
      if (typeof parsed.discoveredAreas[key] === 'boolean') {
        discoveredAreas[key] = parsed.discoveredAreas[key];
      }
    }
  }

  // Normalize quests
  const quests = { ...fresh.quests };
  if (parsed.quests !== undefined) {
    if (!isPlainObject(parsed.quests)) {
      return { ok: false, error: 'Görev verisi geçersiz.' };
    }
    for (const key of Object.keys(quests)) {
      if (typeof parsed.quests[key] === 'boolean') {
        quests[key] = parsed.quests[key];
      }
    }
  }

  // Normalize royalQuests
  const royalQuests = JSON.parse(JSON.stringify(fresh.royalQuests));
  if (parsed.royalQuests !== undefined) {
    if (!isPlainObject(parsed.royalQuests)) {
      return { ok: false, error: 'Kraliyet görevleri verisi geçersiz.' };
    }
    for (const [qid, baseQuest] of Object.entries(royalQuests)) {
      const incoming = parsed.royalQuests[qid];
      if (isPlainObject(incoming)) {
        if (VALID_ROYAL_STATUSES.includes(incoming.status)) {
          baseQuest.status = incoming.status;
        }
        if (
          Number.isInteger(incoming.progress) &&
          incoming.progress >= 0 &&
          incoming.progress <= baseQuest.target
        ) {
          baseQuest.progress = incoming.progress;
        }
        if (qid === 'cave_threat' && isPlainObject(incoming.objectives) && baseQuest.objectives) {
          for (const objKey of ['crystal_mage', 'venom_spitter']) {
            const incObj = incoming.objectives[objKey];
            const targetObj = baseQuest.objectives[objKey];
            if (
              isPlainObject(incObj) &&
              targetObj &&
              Number.isInteger(incObj.current) &&
              incObj.current >= 0 &&
              incObj.current <= targetObj.target
            ) {
              targetObj.current = incObj.current;
            }
          }
          baseQuest.progress = Math.min(
            baseQuest.target,
            (baseQuest.objectives.crystal_mage?.current || 0) +
              (baseQuest.objectives.venom_spitter?.current || 0)
          );
        }
      }
    }
  }

  // Normalize raid state with consistency against village_raid quest and sequential unlock
  const raid = { ...fresh.raid, shelteredNpcs: [] };
  if (isPlainObject(parsed.raid)) {
    if (typeof parsed.raid.active === 'boolean') {
      raid.active = parsed.raid.active;
    }
    if (
      Number.isInteger(parsed.raid.defeatedCount) &&
      parsed.raid.defeatedCount >= 0
    ) {
      raid.defeatedCount = Math.min(raid.targetCount, parsed.raid.defeatedCount);
    }
    if (Array.isArray(parsed.raid.shelteredNpcs)) {
      raid.shelteredNpcs = parsed.raid.shelteredNpcs
        .filter((name) => typeof name === 'string' && name.trim().length > 0)
        .slice(0, 30);
    }
  }
  // Normalize restPhase with backward compatibility and consistency against royalQuests
  const restPhase = JSON.parse(JSON.stringify(fresh.restPhase));
  const hasRestPhasePayload = isPlainObject(parsed.restPhase);
  const validUnlockIds = ROYAL_QUEST_ORDER.slice(1);
  if (hasRestPhasePayload) {
    const rp = parsed.restPhase;
    if (typeof rp.required === 'boolean') {
      restPhase.required = rp.required;
    }
    if (rp.sourceQuestId === null || ROYAL_QUEST_ORDER.includes(rp.sourceQuestId)) {
      restPhase.sourceQuestId = rp.sourceQuestId;
    }
    if (rp.unlockQuestId === null || validUnlockIds.includes(rp.unlockQuestId)) {
      restPhase.unlockQuestId = rp.unlockQuestId;
    }
    if (Number.isInteger(rp.completedCount) && rp.completedCount >= 0) {
      restPhase.completedCount = rp.completedCount;
    }
    if (isPlainObject(rp.completedByQuest)) {
      for (const qid of ROYAL_QUEST_ORDER) {
        if (typeof rp.completedByQuest[qid] === 'boolean') {
          restPhase.completedByQuest[qid] = rp.completedByQuest[qid];
        }
      }
    }
  }

  // Normalize bossStates
  const bossStates = { ...fresh.bossStates };
  if (isPlainObject(parsed.bossStates)) {
    if (VALID_BOSS_STATES.includes(parsed.bossStates.cave_guardian)) {
      bossStates.cave_guardian = parsed.bossStates.cave_guardian;
    }
    if (VALID_BOSS_STATES.includes(parsed.bossStates.dark_overlord)) {
      bossStates.dark_overlord = parsed.bossStates.dark_overlord;
    }
  }

  // Normalize finalQuest
  const finalQuest = JSON.parse(JSON.stringify(fresh.finalQuest));
  const hasFinalQuestPayload = isPlainObject(parsed.finalQuest);
  if (hasFinalQuestPayload) {
    const fq = parsed.finalQuest;
    for (const boolKey of [
      'nightWakePlayed',
      'portalOpened',
      'portalIntroPlayed',
      'portalEntryPlayed',
      'portalClosed',
      'bossDefeated',
      'finalRewardClaimed',
      'creditsShown',
      'monsterSpawnsDisabled',
    ]) {
      if (typeof fq[boolKey] === 'boolean') {
        finalQuest[boolKey] = fq[boolKey];
      }
    }
    if (isPlainObject(fq.completedZones)) {
      for (const zk of ['zone1', 'zone2', 'zone3']) {
        if (typeof fq.completedZones[zk] === 'boolean') {
          finalQuest.completedZones[zk] = fq.completedZones[zk];
        }
      }
    }
  }

  const raidQuest = royalQuests.village_raid;
  const crystalQuest = royalQuests.purple_crystals;
  const ancientQuest = royalQuests.ancient_power;
  const finalQuestEntry = royalQuests.beyond_the_portal;

  // Backward-compatible migration for legacy saves (< v5 or lacking restPhase / finalQuest)
  if (parsed.version < 5 || !hasRestPhasePayload) {
    for (let i = 0; i < ROYAL_QUEST_ORDER.length - 2; i++) {
      const prevId = ROYAL_QUEST_ORDER[i];
      const nextId = ROYAL_QUEST_ORDER[i + 1];
      const prevQ = royalQuests[prevId];
      const nextQ = royalQuests[nextId];
      if (!prevQ || !nextQ) continue;

      if (prevQ.status === 'claimed' && nextQ.status !== 'locked') {
        restPhase.completedByQuest[prevId] = true;
      }
      if (!hasRestPhasePayload && prevQ.status === 'claimed' && nextQ.status === 'locked') {
        restPhase.required = true;
        restPhase.sourceQuestId = prevId;
        restPhase.unlockQuestId = nextId;
      }
    }
    if (
      parsed.version < 4 &&
      raidQuest?.status === 'claimed' &&
      restPhase.required &&
      restPhase.sourceQuestId === 'village_raid'
    ) {
      restPhase.unlockQuestId = 'purple_crystals';
    }
  }

  if ((parsed.version < 6 || !hasFinalQuestPayload) && ancientQuest?.status === 'claimed') {
    restPhase.completedByQuest.ancient_power = false;
    restPhase.required = true;
    restPhase.sourceQuestId = 'ancient_power';
    restPhase.unlockQuestId = 'beyond_the_portal';
    if (finalQuestEntry) {
      finalQuestEntry.status = 'locked';
      finalQuestEntry.progress = 0;
    }
  }

  // Enforce strict 1 -> 2 -> 3 -> 4 -> 5 sequence with mandatory rest between quests
  for (let i = 0; i < ROYAL_QUEST_ORDER.length - 2; i++) {
    const prevId = ROYAL_QUEST_ORDER[i];
    const nextId = ROYAL_QUEST_ORDER[i + 1];
    const prevQ = royalQuests[prevId];
    const nextQ = royalQuests[nextId];
    if (!prevQ || !nextQ) continue;

    if (prevQ.status !== 'claimed') {
      if (nextQ.status === 'available') {
        nextQ.status = 'locked';
      }
    } else if (nextQ.status === 'locked') {
      const prevRestDone =
        restPhase.completedByQuest[prevId] === true &&
        !(restPhase.required && restPhase.unlockQuestId === nextId);
      if (prevRestDone) {
        nextQ.status = 'available';
      } else {
        restPhase.required = true;
        restPhase.sourceQuestId = prevId;
        restPhase.unlockQuestId = nextId;
      }
    } else {
      restPhase.completedByQuest[prevId] = true;
      if (restPhase.required && restPhase.sourceQuestId === prevId) {
        restPhase.required = false;
        restPhase.sourceQuestId = null;
        restPhase.unlockQuestId = null;
      }
    }
  }

  if (finalQuestEntry) {
    if (ancientQuest?.status !== 'claimed') {
      finalQuestEntry.status = 'locked';
      finalQuestEntry.progress = 0;
      bossStates.dark_overlord = 'sleeping';
    } else {
      if (finalQuestEntry.status === 'available') {
        finalQuestEntry.status = finalQuest.nightWakePlayed ? 'active' : 'locked';
      }

      if (!finalQuest.nightWakePlayed && finalQuestEntry.status === 'locked') {
        restPhase.required = true;
        restPhase.sourceQuestId = 'ancient_power';
        restPhase.unlockQuestId = 'beyond_the_portal';
        restPhase.completedByQuest.ancient_power = false;
        bossStates.dark_overlord = 'sleeping';
      } else {
        restPhase.completedByQuest.ancient_power = true;
        if (restPhase.required && restPhase.sourceQuestId === 'ancient_power') {
          restPhase.required = false;
          restPhase.sourceQuestId = null;
          restPhase.unlockQuestId = null;
        }

        if (finalQuest.finalRewardClaimed || finalQuestEntry.status === 'claimed') {
          finalQuestEntry.status = 'claimed';
          finalQuestEntry.progress = finalQuestEntry.target;
          finalQuest.nightWakePlayed = true;
          finalQuest.portalOpened = true;
          finalQuest.portalClosed = true;
          finalQuest.bossDefeated = true;
          finalQuest.finalRewardClaimed = true;
          finalQuest.monsterSpawnsDisabled = true;
          finalQuest.completedZones = { zone1: true, zone2: true, zone3: true };
          bossStates.dark_overlord = 'defeated';
          defeatedBosses.dark_overlord = true;
        } else if (
          finalQuest.bossDefeated ||
          defeatedBosses.dark_overlord === true ||
          finalQuestEntry.status === 'completed'
        ) {
          finalQuestEntry.status = 'completed';
          finalQuestEntry.progress = finalQuestEntry.target;
          finalQuest.nightWakePlayed = true;
          finalQuest.portalOpened = true;
          finalQuest.bossDefeated = true;
          finalQuest.completedZones = { zone1: true, zone2: true, zone3: true };
          bossStates.dark_overlord = 'defeated';
          defeatedBosses.dark_overlord = true;
        } else {
          if (finalQuestEntry.status === 'locked') {
            finalQuestEntry.status = 'active';
          }
          finalQuest.nightWakePlayed = true;
          finalQuest.portalOpened = true;
          bossStates.dark_overlord = 'awake';
          const cleared = ['zone1', 'zone2', 'zone3'].filter(
            (k) => finalQuest.completedZones[k]
          ).length;
          finalQuestEntry.progress = Math.max(finalQuestEntry.progress || 0, cleared);
        }
      }
    }
  }

  world.season = 'winter';

  if (location.scene === 'PortalRealmScene' && finalQuest.portalClosed) {
    const fallbackRet = location.portalReturnPos || { ...DEFAULT_PORTAL_RETURN };
    location.scene = 'VillageScene';
    location.x = fallbackRet.x;
    location.y = fallbackRet.y;
    location.portalReturnPos = null;
  }

  if (crystalQuest && crystalQuest.status === 'active') {
    const ownedCrystals = Math.max(0, inventory.purple_crystal || 0);
    crystalQuest.progress = Math.min(crystalQuest.target, ownedCrystals);
    if (crystalQuest.progress >= crystalQuest.target) {
      crystalQuest.status = 'completed';
    }
  }

  // Boss sleep/awake state & repair for saves where boss was defeated before Quest 5
  if (ancientQuest) {
    if (ancientQuest.status === 'locked' || ancientQuest.status === 'available') {
      bossStates.cave_guardian = 'sleeping';
      if (defeatedBosses.cave_guardian) {
        delete defeatedBosses.cave_guardian;
      }
    } else if (ancientQuest.status === 'active') {
      if (defeatedBosses.cave_guardian === true) {
        bossStates.cave_guardian = 'defeated';
        ancientQuest.progress = ancientQuest.target;
        ancientQuest.status = 'completed';
      } else {
        bossStates.cave_guardian = 'awake';
      }
    } else if (ancientQuest.status === 'completed' || ancientQuest.status === 'claimed') {
      bossStates.cave_guardian = 'defeated';
      defeatedBosses.cave_guardian = true;
    }
  }
  if (raidQuest) {
    if (raidQuest.status === 'active') {
      raid.active = true;
      raid.defeatedCount = Math.max(raid.defeatedCount, raidQuest.progress);
      raidQuest.progress = Math.min(raidQuest.target, raid.defeatedCount);
    } else {
      raid.active = false;
      raid.shelteredNpcs = [];
      if (raidQuest.status === 'completed' || raidQuest.status === 'claimed') {
        raid.defeatedCount = raidQuest.target;
      }
    }
  }

  const savedAt =
    typeof parsed.savedAt === 'string' &&
    !Number.isNaN(new Date(parsed.savedAt).getTime())
      ? parsed.savedAt
      : new Date().toISOString();

  return {
    ok: true,
    migratedFromV1: isLegacyV1,
    data: {
      gameId: GAME_ID,
      version: SAVE_VERSION,
      savedAt,
      world,
      location,
      knight,
      inventory,
      equipment,
      shopStocks,
      activeFoodBuffs,
      chest,
      openedChests,
      collectedNodes,
      defeatedBosses,
      bossStates,
      discoveredAreas,
      quests,
      royalQuests,
      raid,
      restPhase,
      finalQuest,
    },
  };
}

export function captureSceneLocation(scene) {
  if (!scene || !scene.scene) return;
  const sceneKey = scene.scene.key;
  if (!VALID_SCENES.includes(sceneKey)) return;

  const knight = scene.knight;
  if (!knight) return;

  // Never save coordinates inside furniture when sitting/sleeping
  const useSaved = (knight.isSitting || knight.isSleeping) && knight.savedPos;
  const posX = useSaved ? knight.savedPos.x : knight.x;
  const posY = useSaved ? knight.savedPos.y : knight.y;

  const nextLoc = {
    scene: sceneKey,
    x: isFiniteNumber(posX) ? posX : gameState.location.x,
    y: isFiniteNumber(posY) ? posY : gameState.location.y,
    facing: VALID_FACINGS.includes(knight.facing) ? knight.facing : 'down',
    interior: null,
    throneReturnPos: null,
    caveReturnPos: null,
    portalReturnPos: null,
  };

  if (sceneKey === 'InteriorScene') {
    nextLoc.interior = {
      target: scene.buildingType || 'player_house',
      label: scene.buildingLabel || 'Bina',
      returnPos: scene.returnPos
        ? { x: scene.returnPos.x, y: scene.returnPos.y }
        : { ...DEFAULT_VILLAGE_SPAWN },
    };
  } else if (sceneKey === 'ThroneRoomScene') {
    nextLoc.throneReturnPos = scene.returnPos
      ? { x: scene.returnPos.x, y: scene.returnPos.y }
      : { ...DEFAULT_THRONE_RETURN };
  } else if (sceneKey === 'CaveScene') {
    nextLoc.caveReturnPos = scene.returnPos
      ? { x: scene.returnPos.x, y: scene.returnPos.y }
      : { ...DEFAULT_CAVE_RETURN };
  } else if (sceneKey === 'PortalRealmScene') {
    nextLoc.portalReturnPos = scene.returnPos
      ? { x: scene.returnPos.x, y: scene.returnPos.y }
      : { ...DEFAULT_PORTAL_RETURN };
  }

  gameState.setLocation(nextLoc);
}

export function saveGame(scene = null, { force = false, silent = false } = {}) {
  const targetScene = scene || activeGameplayScene;
  if (targetScene?.knight?.isDead || gameState.knight.hp <= 0) {
    return { ok: false, skipped: true };
  }

  const settings = loadSettings();
  if (!force && !settings.autoSave) {
    return { ok: false, skipped: true };
  }

  if (targetScene) {
    captureSceneLocation(targetScene);
  }

  const payload = gameState.toSaveData();

  try {
    if (typeof localStorage === 'undefined') {
      return { ok: false, error: 'Tarayıcı yerel depolama alanı kullanılamıyor.' };
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    if (!silent && targetScene?.events) {
      targetScene.events.emit('game-saved', payload);
    }
    return { ok: true, data: payload };
  } catch {
    return { ok: false, error: 'Kayıt yerel depolamaya yazılamadı.' };
  }
}

export function readStoredSave() {
  try {
    if (typeof localStorage === 'undefined') {
      return { ok: false, error: 'Depolama kullanılamıyor.' };
    }
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return { ok: false, error: 'Kayıtlı oyun bulunamadı.' };
    }
    return validateAndNormalizeSave(raw);
  } catch {
    return { ok: false, error: 'Kayıt okunamadı.' };
  }
}

export function hasValidSave() {
  return readStoredSave().ok;
}

export function getSaveSummary() {
  const res = readStoredSave();
  if (!res.ok) return null;
  const d = res.data;
  return {
    day: d.world.day,
    level: d.knight.level,
    gold: d.knight.gold,
    hp: d.knight.hp,
    maxHp: d.knight.maxHp,
    locationLabel: gameState.getLocationLabel(d.location),
    savedAt: d.savedAt,
    formattedDate: formatSavedDate(d.savedAt),
    data: d,
  };
}

export function loadGame() {
  const res = readStoredSave();
  if (!res.ok) return res;
  gameState.applySaveData(res.data);

  // Persist one-time v1 -> v2 migration so coordinates are never shifted twice
  if (res.migratedFromV1 && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(res.data));
    } catch {
      // Ignore storage error while keeping normalized state
    }
  }

  return { ok: true, data: res.data, migratedFromV1: Boolean(res.migratedFromV1) };
}

export function clearSave() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(SAVE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

export function exportSaveToFile(scene = null) {
  let saveData = null;

  if (scene && VALID_SCENES.includes(scene.scene?.key)) {
    captureSceneLocation(scene);
    saveData = gameState.toSaveData();
    if (loadSettings().autoSave) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
      } catch {
        // Ignore storage error while still exporting
      }
    }
  } else if (activeGameplayScene) {
    captureSceneLocation(activeGameplayScene);
    saveData = gameState.toSaveData();
  } else {
    const stored = readStoredSave();
    if (!stored.ok) {
      return {
        ok: false,
        error: 'Dışa aktarılacak geçerli bir kayıt bulunamadı.',
      };
    }
    saveData = stored.data;
  }

  try {
    const json = JSON.stringify(saveData, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `knights-tale-save-gun${saveData.world.day}-svy${saveData.knight.level}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, filename: link.download, data: saveData };
  } catch {
    return {
      ok: false,
      error: 'Kayıt dosyası indirilemedi.',
    };
  }
}

export function importSaveFromFile() {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve({ ok: false, error: 'Dosya seçici bu ortamda desteklenmiyor.' });
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    document.body.appendChild(input);

    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('focus', onWindowFocus);
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
      resolve(result);
    };

    const onWindowFocus = () => {
      setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) {
          finish({ ok: false, cancelled: true });
        }
      }, 350);
    };

    input.addEventListener('cancel', () => {
      finish({ ok: false, cancelled: true });
    });

    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) {
        finish({ ok: false, cancelled: true });
        return;
      }

      if (file.size > MAX_IMPORT_BYTES) {
        finish({
          ok: false,
          error: 'Kayıt dosyası çok büyük (en fazla 2 MB).',
        });
        return;
      }

      try {
        const text = await file.text();
        const validation = validateAndNormalizeSave(text);
        if (!validation.ok) {
          finish({ ok: false, error: validation.error });
          return;
        }

        localStorage.setItem(SAVE_KEY, JSON.stringify(validation.data));
        gameState.applySaveData(validation.data);
        finish({ ok: true, data: validation.data });
      } catch {
        finish({
          ok: false,
          error: 'Kayıt dosyası okunurken bir hata oluştu.',
        });
      }
    });

    window.addEventListener('focus', onWindowFocus, { once: true });
    try {
      input.click();
    } catch {
      finish({ ok: false, error: 'Dosya seçici açılamadı.' });
    }
  });
}

export function registerActiveScene(scene) {
  if (scene && VALID_SCENES.includes(scene.scene?.key)) {
    activeGameplayScene = scene;
  }
}

export function unregisterActiveScene(scene = null) {
  if (!scene || activeGameplayScene === scene) {
    activeGameplayScene = null;
  }
}

export function getActiveScene() {
  return activeGameplayScene;
}

export function initLifecycleHooks() {
  if (lifecycleHooksInitialized || typeof window === 'undefined') return;
  lifecycleHooksInitialized = true;

  window.addEventListener('beforeunload', () => {
    if (activeGameplayScene && loadSettings().autoSave) {
      saveGame(activeGameplayScene, { force: false, silent: true });
    }
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'hidden' &&
        activeGameplayScene &&
        loadSettings().autoSave
      ) {
        saveGame(activeGameplayScene, { force: false, silent: true });
      }
    });
  }
}

export function launchSavedGame(scenePlugin, saveData) {
  if (!scenePlugin || !saveData) return false;

  gameState.applySaveData(saveData);
  const loc = saveData.location || gameState.location;

  if (scenePlugin.isActive('UIScene') || scenePlugin.isPaused('UIScene')) {
    scenePlugin.stop('UIScene');
  }
  for (const key of VALID_SCENES) {
    if (scenePlugin.isActive(key) || scenePlugin.isPaused(key)) {
      scenePlugin.stop(key);
    }
  }

  if (loc.scene === 'InteriorScene' && loc.interior) {
    scenePlugin.start('InteriorScene', {
      target: loc.interior.target,
      label: loc.interior.label,
      returnPos: loc.interior.returnPos,
      spawnPos: { x: loc.x, y: loc.y },
      facing: loc.facing || 'up',
    });
  } else if (loc.scene === 'ThroneRoomScene') {
    scenePlugin.start('ThroneRoomScene', {
      returnPos: loc.throneReturnPos || { ...DEFAULT_THRONE_RETURN },
      spawnPos: { x: loc.x, y: loc.y },
      facing: loc.facing || 'up',
    });
  } else if (loc.scene === 'CaveScene') {
    scenePlugin.start('CaveScene', {
      returnPos: loc.caveReturnPos || { ...DEFAULT_CAVE_RETURN },
      spawnPos: { x: loc.x, y: loc.y },
      facing: loc.facing || 'up',
    });
  } else if (loc.scene === 'PortalRealmScene') {
    scenePlugin.start('PortalRealmScene', {
      returnPos: loc.portalReturnPos || { ...DEFAULT_PORTAL_RETURN },
      spawnPos: { x: loc.x, y: loc.y },
      facing: loc.facing || 'up',
    });
  } else {
    scenePlugin.start('VillageScene', {
      spawnPos: { x: loc.x, y: loc.y },
      facing: loc.facing || 'down',
    });
  }

  return true;
}

export function respawnPlayerSafely(scenePlugin) {
  gameState.knight.hp = gameState.knight.maxHp;
  gameState.activeFoodBuffs = [];
  gameState.setLocation(buildSafeRespawnLocation());
  saveGame(null, { force: true, silent: true });
  return launchSavedGame(scenePlugin, gameState.toSaveData());
}

import { loadSettings } from './SaveManager.js';
import { gameState } from './GameState.js';

const FADE_TICK_MS = 30;
const AUDIO_BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}audio/`
    : './audio/';

/**
 * Verified CC-BY 4.0 orchestral & acoustic fantasy RPG music tracks by Scott Buckley.
 * See MUSIC_CREDITS.md for full attribution and licensing details.
 */
export const MUSIC_TRACKS = {
  main_menu: {
    id: 'main_menu',
    url: `${AUDIO_BASE_URL}village.mp3`,
    baseVolume: 0.72,
    loop: true,
    resumePosition: true,
  },
  village: {
    id: 'village',
    url: `${AUDIO_BASE_URL}village.mp3`,
    baseVolume: 0.72,
    loop: true,
    resumePosition: true,
  },
  interior: {
    id: 'interior',
    url: `${AUDIO_BASE_URL}interior.mp3`,
    baseVolume: 0.7,
    loop: true,
    resumePosition: true,
  },
  castle: {
    id: 'castle',
    url: `${AUDIO_BASE_URL}castle.mp3`,
    baseVolume: 0.74,
    loop: true,
    resumePosition: true,
  },
  forest: {
    id: 'forest',
    url: `${AUDIO_BASE_URL}forest.mp3`,
    baseVolume: 0.74,
    loop: true,
    resumePosition: true,
  },
  quest_adventure: {
    id: 'quest_adventure',
    url: `${AUDIO_BASE_URL}quest_adventure.mp3`,
    baseVolume: 0.76,
    loop: true,
    resumePosition: true,
  },
  cave: {
    id: 'cave',
    url: `${AUDIO_BASE_URL}cave.mp3`,
    baseVolume: 0.76,
    loop: true,
    resumePosition: true,
  },
  portal_realm: {
    id: 'portal_realm',
    url: `${AUDIO_BASE_URL}portal_realm.mp3`,
    baseVolume: 0.76,
    loop: true,
    resumePosition: true,
  },
  combat: {
    id: 'combat',
    url: `${AUDIO_BASE_URL}combat.mp3`,
    baseVolume: 0.8,
    loop: true,
    resumePosition: true,
  },
  boss_cave: {
    id: 'boss_cave',
    url: `${AUDIO_BASE_URL}boss_cave.mp3`,
    baseVolume: 0.84,
    loop: true,
    resumePosition: false,
  },
  boss_final: {
    id: 'boss_final',
    url: `${AUDIO_BASE_URL}boss_final.mp3`,
    baseVolume: 0.86,
    loop: true,
    resumePosition: false,
  },
  victory: {
    id: 'victory',
    url: `${AUDIO_BASE_URL}victory.mp3`,
    baseVolume: 0.8,
    loop: true,
    resumePosition: false,
  },
  credits: {
    id: 'credits',
    url: `${AUDIO_BASE_URL}victory.mp3`,
    baseVolume: 0.8,
    loop: true,
    resumePosition: false,
  },
};

export function hasActiveMainQuest(royalQuests) {
  if (!royalQuests || typeof royalQuests !== 'object') return false;
  return Object.values(royalQuests).some((q) => Boolean(q && q.status === 'active'));
}

/**
 * Pure 4-tier music state decision engine (testable in Node without browser audio):
 * 1. Boss Fight -> 2. Normal Combat -> 3. Active Main Quest -> 4. Peaceful Free-Roam
 */
export function resolveGameplayMusicState({
  sceneKey = 'VillageScene',
  knightPos = { x: 640, y: 448 },
  enemies = [],
  boss = null,
  hasActiveQuest = false,
  victoryRemainingMs = 0,
  combatHoldMs = 0,
  combatTriggered = false,
} = {}) {
  // Tier 1: Awakened active Boss always takes priority
  const bossAwake = Boolean(
    boss &&
    boss.active &&
    !boss.isDead &&
    boss.hasAwakenedInScene &&
    !boss.isSleepingBoss &&
    boss.aiState !== 'dormant'
  );
  if (bossAwake) {
    const isFinal = Boolean(boss.isFinalBoss || sceneKey === 'PortalRealmScene');
    return {
      trackId: isFinal ? 'boss_final' : 'boss_cave',
      phase: Math.max(1, Math.min(3, boss.phase || 1)),
      inCombat: true,
      refreshHold: false,
    };
  }

  // Tier 2: Active non-boss enemy threat within aggro range
  let hasActiveEnemyThreat = false;
  if (Array.isArray(enemies) && knightPos) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || !e.active || e.isDead || e.isBoss) continue;
      const engaged = Boolean((e.combatState && e.combatState !== 'idle') || e.isHurt);
      if (!engaged) continue;
      const triggerRange = (e.config?.aggroRange || 160) + 28;
      const dx = (e.x ?? 0) - (knightPos.x ?? 0);
      const dy = (e.y ?? 0) - (knightPos.y ?? 0);
      if (dx * dx + dy * dy <= triggerRange * triggerRange) {
        hasActiveEnemyThreat = true;
        break;
      }
    }
  }

  if (hasActiveEnemyThreat || combatTriggered) {
    return {
      trackId: 'combat',
      phase: 1,
      inCombat: true,
      refreshHold: true,
    };
  }

  if (combatHoldMs > 0) {
    return {
      trackId: 'combat',
      phase: 1,
      inCombat: true,
      refreshHold: false,
    };
  }

  // Boss Victory Fanfare window before settling back into peaceful/quest music
  if (victoryRemainingMs > 0) {
    return {
      trackId: 'victory',
      phase: 1,
      inCombat: false,
      refreshHold: false,
    };
  }

  // Tier 3: Active Main Quest Adventure Music
  if (hasActiveQuest) {
    let questTrack = 'quest_adventure';
    if (sceneKey === 'PortalRealmScene') {
      questTrack = 'portal_realm';
    } else if (sceneKey === 'CaveScene') {
      questTrack = 'cave';
    } else if (sceneKey === 'InteriorScene') {
      questTrack = 'interior';
    } else if (sceneKey === 'ThroneRoomScene') {
      questTrack = 'castle';
    }
    return {
      trackId: questTrack,
      phase: 1,
      inCombat: false,
      refreshHold: false,
    };
  }

  // Tier 4: Peaceful Free-Roam Exploration Music
  let regionTrack = 'village';
  if (sceneKey === 'ThroneRoomScene') {
    regionTrack = 'castle';
  } else if (sceneKey === 'InteriorScene') {
    regionTrack = 'interior';
  } else if (sceneKey === 'CaveScene') {
    regionTrack = 'cave';
  } else if (sceneKey === 'PortalRealmScene') {
    regionTrack = 'portal_realm';
  } else if (sceneKey === 'VillageScene' && knightPos) {
    const kx = knightPos.x ?? 640;
    const ky = knightPos.y ?? 448;
    if (ky < 245 && kx >= 440 && kx <= 880) {
      regionTrack = 'castle';
    } else if (kx >= 1120) {
      regionTrack = 'forest';
    } else {
      regionTrack = 'village';
    }
  }

  return {
    trackId: regionTrack,
    phase: 1,
    inCombat: false,
    refreshHold: false,
  };
}

class MusicManagerService {
  constructor() {
    this.audioPool = new Map(); // url -> entry
    this.activeTrackId = null;
    this.activeUrl = null;
    this.activePhase = 1;

    this.duckFactor = 1.0;
    this.musicScale = 0.51; // masterVolume * musicVolume (0 when muted)
    this.combatHoldMs = 0;
    this.combatTriggeredThisTick = false;
    this.victoryRemainingMs = 0;

    this.fadeTimer = null;
    this.lastFadeTickMs = 0;
    this.pendingUnlock = false;
    this.lifecycleBound = false;
    this.isTabHidden = false;
  }

  getAudioEntry(spec) {
    if (!spec || typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (this.audioPool.has(spec.url)) {
      return this.audioPool.get(spec.url);
    }

    try {
      const audio = new Audio(spec.url);
      audio.preload = 'metadata';
      audio.loop = spec.loop !== false;
      audio.volume = 0;
      if ('preservesPitch' in audio) {
        audio.preservesPitch = true;
      }
      audio.addEventListener('error', () => {
        // Non-blocking error handling so missing/corrupt files never freeze gameplay
      });

      const entry = {
        url: spec.url,
        audio,
        fadeGain: 0,
        targetFade: 0,
        fadeRatePerSec: 1.0,
        baseVolume: spec.baseVolume ?? 0.75,
        phaseBoost: 1.0,
        playbackRate: 1.0,
      };
      this.audioPool.set(spec.url, entry);
      return entry;
    } catch {
      return null;
    }
  }

  bindLifecycleHooks() {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;

    const unlockHandler = () => {
      if (!this.activeUrl || this.isTabHidden || this.musicScale <= 0) return;
      const entry = this.audioPool.get(this.activeUrl);
      if (entry && entry.audio.paused && this.pendingUnlock) {
        this.pendingUnlock = false;
        entry.audio.play().catch(() => {
          this.pendingUnlock = true;
        });
      }
    };

    window.addEventListener('pointerdown', unlockHandler, { passive: true });
    window.addEventListener('keydown', unlockHandler, { passive: true });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.isTabHidden = document.visibilityState === 'hidden';
        if (this.isTabHidden) {
          this.stopFadeTicker();
          for (const entry of this.audioPool.values()) {
            if (!entry.audio.paused) {
              entry.audio.pause();
            }
          }
        } else if (this.activeUrl && this.musicScale > 0) {
          const entry = this.audioPool.get(this.activeUrl);
          if (entry && entry.audio.paused) {
            entry.audio.play().catch(() => {
              this.pendingUnlock = true;
            });
            this.ensureFadeTicker();
          }
        }
      });
    }

    window.addEventListener('pagehide', () => {
      this.stopAll();
    });
  }

  computePhaseParams(trackId, phase) {
    if (trackId !== 'boss_cave' && trackId !== 'boss_final') {
      return { boost: 1.0, rate: 1.0 };
    }
    if (phase >= 3) return { boost: 1.08, rate: 1.06 };
    if (phase === 2) return { boost: 1.0, rate: 1.03 };
    return { boost: 0.9, rate: 1.0 };
  }

  syncEntryVolume(entry) {
    if (!entry?.audio) return;
    const t = Math.max(0, Math.min(1, entry.fadeGain));
    const smoothFade = t * t * (3 - 2 * t);
    const raw =
      smoothFade *
      entry.baseVolume *
      entry.phaseBoost *
      this.musicScale *
      this.duckFactor;
    const clamped = Math.max(0, Math.min(1, Number.isFinite(raw) ? raw : 0));
    entry.audio.volume = clamped;
    if (Math.abs(entry.audio.playbackRate - entry.playbackRate) > 0.005) {
      try {
        entry.audio.playbackRate = entry.playbackRate;
      } catch {
        // Ignore playbackRate errors on unsupported streams
      }
    }
  }

  applySettings(settings = loadSettings()) {
    const masterVol =
      typeof settings.masterVolume === 'number' ? settings.masterVolume : 0.85;
    const musicVol =
      typeof settings.musicVolume === 'number' ? settings.musicVolume : 0.6;
    const enabled = settings.musicEnabled !== false;
    this.musicScale = enabled
      ? Math.max(0, Math.min(1, masterVol * musicVol))
      : 0;

    for (const entry of this.audioPool.values()) {
      this.syncEntryVolume(entry);
      if (this.musicScale <= 0 && !entry.audio.paused) {
        entry.audio.pause();
      }
    }

    if (this.musicScale > 0 && !this.isTabHidden && this.activeUrl) {
      const activeEntry = this.audioPool.get(this.activeUrl);
      if (activeEntry && activeEntry.audio.paused) {
        activeEntry.audio.play().catch(() => {
          this.pendingUnlock = true;
        });
      }
    }
  }

  setPausedDuck(isPaused) {
    const nextDuck = isPaused ? 0.68 : 1.0;
    if (nextDuck !== this.duckFactor) {
      this.duckFactor = nextDuck;
      for (const entry of this.audioPool.values()) {
        this.syncEntryVolume(entry);
      }
    }
  }

  ensureFadeTicker() {
    if (this.fadeTimer || typeof window === 'undefined' || this.isTabHidden) return;
    this.lastFadeTickMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.fadeTimer = setInterval(() => this.tickFades(), FADE_TICK_MS);
  }

  stopFadeTicker() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  tickFades() {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dtSec = Math.max(0.01, Math.min(0.1, (nowMs - this.lastFadeTickMs) / 1000));
    this.lastFadeTickMs = nowMs;

    let stillFading = false;
    for (const entry of this.audioPool.values()) {
      const diff = entry.targetFade - entry.fadeGain;
      if (Math.abs(diff) > 0.002) {
        const step = entry.fadeRatePerSec * dtSec;
        if (Math.abs(diff) <= step) {
          entry.fadeGain = entry.targetFade;
        } else {
          entry.fadeGain += Math.sign(diff) * step;
          stillFading = true;
        }
        this.syncEntryVolume(entry);
      } else {
        entry.fadeGain = entry.targetFade;
        this.syncEntryVolume(entry);
      }

      if (entry.targetFade === 0 && entry.fadeGain <= 0.002 && !entry.audio.paused) {
        entry.audio.pause();
      }
    }

    if (!stillFading) {
      this.stopFadeTicker();
    }
  }

  playTrack(trackId, { fadeInMs = 1200, fadeOutMs = 1300, phase = 1 } = {}) {
    this.bindLifecycleHooks();
    const spec = MUSIC_TRACKS[trackId];
    if (!spec) return;

    this.applySettings(loadSettings());

    const phaseParams = this.computePhaseParams(trackId, phase);
    const activeChanged = this.activeTrackId !== trackId;
    const urlChanged = this.activeUrl !== spec.url;

    this.activeTrackId = trackId;
    this.activeUrl = spec.url;
    this.activePhase = phase;

    const targetEntry = this.getAudioEntry(spec);
    if (!targetEntry) return;

    targetEntry.baseVolume = spec.baseVolume ?? 0.75;
    targetEntry.phaseBoost = phaseParams.boost;
    targetEntry.playbackRate = phaseParams.rate;

    // Fade out every other pooled audio element cleanly (preserving exploration positions)
    for (const entry of this.audioPool.values()) {
      if (entry.url === spec.url) {
        if (urlChanged && !spec.resumePosition && entry.audio.paused) {
          try {
            entry.audio.currentTime = 0;
          } catch {
            // Ignore seek errors before metadata loads
          }
        }
        entry.targetFade = 1.0;
        entry.fadeRatePerSec = 1.0 / Math.max(0.08, fadeInMs / 1000);
        this.syncEntryVolume(entry);

        if (this.musicScale > 0 && !this.isTabHidden && entry.audio.paused) {
          entry.audio.play().catch(() => {
            this.pendingUnlock = true;
          });
        }
      } else if (entry.fadeGain > 0 || !entry.audio.paused) {
        entry.targetFade = 0;
        entry.fadeRatePerSec = 1.0 / Math.max(0.08, fadeOutMs / 1000);
      }
    }

    if (activeChanged || urlChanged || targetEntry.fadeGain < 1.0) {
      this.ensureFadeTicker();
    } else {
      this.syncEntryVolume(targetEntry);
    }
  }

  stopAll() {
    this.stopFadeTicker();
    for (const entry of this.audioPool.values()) {
      entry.fadeGain = 0;
      entry.targetFade = 0;
      entry.audio.volume = 0;
      if (!entry.audio.paused) {
        entry.audio.pause();
      }
    }
    this.activeTrackId = null;
    this.activeUrl = null;
  }

  // --- High-Level Game Integration APIs ---

  setMenuMode() {
    this.combatHoldMs = 0;
    this.combatTriggeredThisTick = false;
    this.victoryRemainingMs = 0;
    this.duckFactor = 1.0;
    this.playTrack('main_menu', { fadeInMs: 1200, fadeOutMs: 1000, phase: 1 });
  }

  setCreditsMode() {
    this.combatHoldMs = 0;
    this.combatTriggeredThisTick = false;
    this.victoryRemainingMs = 0;
    this.duckFactor = 1.0;
    this.playTrack('credits', { fadeInMs: 1400, fadeOutMs: 1200, phase: 1 });
  }

  notifyCombatActivity(holdMs = 2800) {
    this.combatTriggeredThisTick = true;
    this.combatHoldMs = Math.max(this.combatHoldMs, holdMs);
  }

  clearCombatState() {
    this.combatHoldMs = 0;
    this.combatTriggeredThisTick = false;
    this.victoryRemainingMs = 0;
  }

  triggerVictoryFanfare(durationMs = 14000) {
    this.combatHoldMs = 0;
    this.combatTriggeredThisTick = false;
    this.victoryRemainingMs = Math.max(this.victoryRemainingMs, durationMs);
    this.playTrack('victory', { fadeInMs: 750, fadeOutMs: 900, phase: 1 });
  }

  updateForGameplayScene(sourceScene, deltaMs = 16) {
    const dt = Number.isFinite(deltaMs) && deltaMs > 0 ? deltaMs : 0;
    if (this.combatHoldMs > 0) {
      this.combatHoldMs = Math.max(0, this.combatHoldMs - dt);
    }
    if (this.victoryRemainingMs > 0) {
      this.victoryRemainingMs = Math.max(0, this.victoryRemainingMs - dt);
    }

    if (!sourceScene || !sourceScene.scene || !sourceScene.scene.isActive()) {
      this.combatTriggeredThisTick = false;
      return;
    }

    const decision = resolveGameplayMusicState({
      sceneKey: sourceScene.scene.key,
      knightPos: sourceScene.knight
        ? { x: sourceScene.knight.x, y: sourceScene.knight.y }
        : null,
      enemies: sourceScene.enemies || [],
      boss: sourceScene.boss || null,
      hasActiveQuest: hasActiveMainQuest(gameState.royalQuests),
      victoryRemainingMs: this.victoryRemainingMs,
      combatHoldMs: this.combatHoldMs,
      combatTriggered: this.combatTriggeredThisTick,
    });

    this.combatTriggeredThisTick = false;
    if (decision.refreshHold) {
      this.combatHoldMs = Math.max(this.combatHoldMs, 2600);
    }

    if (this.activeTrackId !== decision.trackId || this.activePhase !== decision.phase) {
      const enteringBattle = decision.inCombat || decision.trackId === 'victory';
      this.playTrack(decision.trackId, {
        fadeInMs: enteringBattle ? 650 : 1900,
        fadeOutMs: enteringBattle ? 850 : 1800,
        phase: decision.phase,
      });
    }
  }
}

export const musicManager = new MusicManagerService();

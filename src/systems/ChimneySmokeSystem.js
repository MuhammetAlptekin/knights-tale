import { gameState } from './GameState.js';

const SMOKE_TEXTURES = ['smoke_puff_0', 'smoke_puff_1', 'smoke_puff_2'];

/**
 * Pure helper computing dynamic winter wind vector and distance-based emission rate multiplier.
 * Exposed cleanly for unit tests without requiring a running Phaser scene.
 */
export function computeChimneyWindAndLod({
  weather = 'snow',
  isWinter = true,
  isNight = false,
  timeSec = 0,
  distanceToPlayer = 0,
} = {}) {
  let baseWindX = -5.5;
  if (weather === 'breeze') baseWindX = -16.0;
  else if (weather === 'snow') baseWindX = -10.5;

  const windX = baseWindX + Math.sin(timeSec * 0.42) * 4.2;
  const winterBoost = isWinter ? 1.04 : 0.92;
  const nightAlphaBoost = isNight ? 1.04 : 1.0;

  let rateMultiplier = 1.0;
  if (distanceToPlayer > 850) {
    rateMultiplier = 0;
  } else if (distanceToPlayer > 520) {
    rateMultiplier = 0.6;
  }

  return {
    windX,
    winterBoost,
    nightAlphaBoost,
    rateMultiplier,
  };
}

/**
 * ChimneySmokeSystem
 * Pre-allocated pixel-art smoke emitter system for village and castle chimneys.
 * Zero per-frame object creation, wind-responsive drift, subtle expansion, and distance LOD.
 */
export class ChimneySmokeSystem {
  constructor(scene) {
    this.scene = scene;
    this.emitters = [];
    this.shutdownBound = false;
  }

  create(chimneySpecs = []) {
    this.destroy();
    if (!this.scene || !Array.isArray(chimneySpecs) || chimneySpecs.length === 0) {
      return;
    }

    for (let cIdx = 0; cIdx < chimneySpecs.length; cIdx++) {
      const spec = chimneySpecs[cIdx];
      const poolSize = spec.poolSize || 22;
      const puffs = [];

      for (let i = 0; i < poolSize; i++) {
        const texKey = SMOKE_TEXTURES[(cIdx + i) % SMOKE_TEXTURES.length];
        if (!this.scene.textures.exists(texKey)) continue;

        const sprite = this.scene.add
          .image(spec.x, spec.y, texKey)
          .setOrigin(0.5, 0.5)
          .setDepth(spec.depth ?? 9002)
          .setVisible(false)
          .setActive(false);

        puffs.push({
          sprite,
          active: false,
          x: spec.x,
          y: spec.y,
          age: 0,
          maxLife: spec.maxLife || 4.1,
          riseSpeed: 18,
          swayPhase: 0,
          swayAmp: 4.5,
          baseScale: spec.baseScale || 0.78,
          maxScale: spec.maxScale || 2.25,
          peakAlpha: spec.maxAlpha || 0.9,
        });
      }

      const rate = spec.rate || 0.22;
      this.emitters.push({
        spec,
        puffs,
        emitTimer: (cIdx * 0.11) % rate,
        nextInterval: rate,
        seedCounter: cIdx + 1,
      });
    }

    if (!this.shutdownBound) {
      this.shutdownBound = true;
      this.scene.events.once('shutdown', () => this.destroy());
    }

    // Pre-warm emitters so thick layered plumes already drift skyward on scene entry
    this.prewarm(4.6);
  }

  prewarm(totalSec = 4.6) {
    const stepMs = 100;
    const steps = Math.ceil((totalSec * 1000) / stepMs);
    const focus = this.scene?.knight || null;
    for (let i = 0; i < steps; i++) {
      this.update(i * stepMs, stepMs, focus, true);
    }
  }

  spawnPuff(emitter, isNight, nightAlphaBoost, winterBoost) {
    const { spec, puffs } = emitter;
    let slot = null;
    for (let i = 0; i < puffs.length; i++) {
      if (!puffs[i].active) {
        slot = puffs[i];
        break;
      }
    }
    if (!slot) return;

    emitter.seedCounter += 1;
    const jitterA = Math.sin(emitter.seedCounter * 12.9898) * 43758.5453;
    const randA = jitterA - Math.floor(jitterA);
    const jitterB = Math.sin((emitter.seedCounter + 7) * 78.233) * 43758.5453;
    const randB = jitterB - Math.floor(jitterB);

    const maxLife = (spec.maxLife || 4.1) * (0.9 + randA * 0.22);
    const riseSpeed = 16.5 + randB * 5.0;
    const peakAlpha = Math.min(
      0.96,
      (spec.maxAlpha || 0.9) * winterBoost * nightAlphaBoost * (0.94 + randA * 0.08)
    );

    slot.active = true;
    slot.age = 0;
    slot.maxLife = maxLife;
    slot.x = spec.x + (randA - 0.5) * 3.0;
    slot.y = spec.y;
    slot.riseSpeed = riseSpeed;
    slot.swayPhase = randB * Math.PI * 2;
    slot.swayAmp = 3.2 + randA * 3.0;
    slot.baseScale = (spec.baseScale || 0.78) * (0.92 + randB * 0.16);
    slot.maxScale = (spec.maxScale || 2.25) * (0.92 + randA * 0.18);
    slot.peakAlpha = peakAlpha;

    slot.sprite
      .setPosition(slot.x, slot.y)
      .setScale(slot.baseScale)
      .setAlpha(0.35)
      .setTint(isNight ? 0xd8e5f5 : (spec.tint || 0xf0f6fc))
      .setVisible(true);
  }

  update(timeMs, deltaMs, focusEntity = null, ignoreDistance = false) {
    if (!this.emitters || this.emitters.length === 0) return;
    const dt = Number.isFinite(deltaMs) && deltaMs > 0 ? Math.min(0.15, deltaMs / 1000) : 0.016;
    const timeSec = (Number.isFinite(timeMs) ? timeMs : 0) / 1000;

    const weather = gameState.weather || 'snow';
    const isWinter = gameState.isWinterSeason();
    const isNight = gameState.isNightTime();
    const hasFocus = Boolean(!ignoreDistance && focusEntity && typeof focusEntity.x === 'number');
    const fx = hasFocus ? focusEntity.x : 0;
    const fy = hasFocus ? focusEntity.y : 0;

    for (let eIdx = 0; eIdx < this.emitters.length; eIdx++) {
      const emitter = this.emitters[eIdx];
      const spec = emitter.spec;
      let dist = 0;
      if (hasFocus) {
        const dx = spec.x - fx;
        const dy = spec.y - fy;
        dist = Math.sqrt(dx * dx + dy * dy);
      }

      const { windX, winterBoost, nightAlphaBoost, rateMultiplier } = computeChimneyWindAndLod({
        weather,
        isWinter,
        isNight,
        timeSec,
        distanceToPlayer: dist,
      });

      // Emit new smoke puff on jittered interval when within active LOD radius
      if (rateMultiplier > 0) {
        emitter.emitTimer += dt * rateMultiplier;
        if (emitter.emitTimer >= emitter.nextInterval) {
          emitter.emitTimer = 0;
          const jitter = 0.84 + ((emitter.seedCounter * 37) % 100) / 310;
          emitter.nextInterval = (spec.rate || 0.45) * jitter;
          this.spawnPuff(emitter, isNight, nightAlphaBoost, winterBoost);
        }
      }

      // Advance active puffs cleanly with zero allocations
      const puffs = emitter.puffs;
      for (let pIdx = 0; pIdx < puffs.length; pIdx++) {
        const puff = puffs[pIdx];
        if (!puff.active) continue;

        puff.age += dt;
        const t = puff.age / puff.maxLife;
        if (t >= 1) {
          puff.active = false;
          puff.sprite.setVisible(false);
          continue;
        }

        const sway = Math.sin(puff.age * 2.4 + puff.swayPhase) * puff.swayAmp;
        puff.y -= puff.riseSpeed * (1 - t * 0.28) * dt;
        puff.x += (windX * (0.25 + t * 1.15) + sway) * dt;

        const scale = puff.baseScale + (puff.maxScale - puff.baseScale) * Math.pow(t, 0.78);
        const envelope =
          t < 0.08
            ? 0.35 + (t / 0.08) * 0.65
            : t <= 0.48
              ? 1.0
              : Math.pow(1 - (t - 0.48) / 0.52, 1.35);
        const alpha = Math.max(0, Math.min(1, puff.peakAlpha * envelope));

        puff.sprite.setPosition(puff.x, puff.y).setScale(scale).setAlpha(alpha);
      }
    }
  }

  destroy() {
    for (let i = 0; i < this.emitters.length; i++) {
      const puffs = this.emitters[i].puffs;
      for (let j = 0; j < puffs.length; j++) {
        const s = puffs[j].sprite;
        if (s && s.scene) {
          s.destroy();
        }
      }
    }
    this.emitters = [];
  }
}

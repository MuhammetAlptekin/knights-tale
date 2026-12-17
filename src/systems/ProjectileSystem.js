import Phaser from 'phaser';

function px(ctx, x, y, color, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}

function ensureProjectileTextures(scene) {
  if (!scene.textures.exists('proj_crystal_orb')) {
    const canvas = document.createElement('canvas');
    canvas.width = 12;
    canvas.height = 12;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Bright purple arcane orb
    px(ctx, 2, 2, '#3d165e', 8, 8);
    px(ctx, 3, 1, '#5e238c', 6, 10);
    px(ctx, 1, 3, '#5e238c', 10, 6);
    px(ctx, 3, 3, '#b359ff', 6, 6);
    px(ctx, 4, 4, '#e5b8ff', 4, 4);
    px(ctx, 5, 5, '#ffffff', 2, 2);

    scene.textures.addCanvas('proj_crystal_orb', canvas);
  }

  if (!scene.textures.exists('proj_venom_glob')) {
    const canvas = document.createElement('canvas');
    canvas.width = 12;
    canvas.height = 12;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Toxic green + dark purple venom glob (directional teardrop)
    px(ctx, 1, 4, '#2b133d', 4, 4);
    px(ctx, 3, 3, '#1f4d28', 7, 6);
    px(ctx, 5, 2, '#1f4d28', 5, 8);
    px(ctx, 4, 4, '#4fd45a', 6, 4);
    px(ctx, 6, 3, '#7ae87e', 4, 6);
    px(ctx, 7, 5, '#dcffd4', 2, 2);

    scene.textures.addCanvas('proj_venom_glob', canvas);
  }

  if (!scene.textures.exists('proj_void_bolt')) {
    const canvas = document.createElement('canvas');
    canvas.width = 12;
    canvas.height = 12;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Dark obsidian core with vibrant violet/magenta void aura
    px(ctx, 1, 3, '#180c24', 10, 6);
    px(ctx, 3, 1, '#180c24', 6, 10);
    px(ctx, 2, 2, '#6c2bd9', 8, 8);
    px(ctx, 3, 3, '#b359ff', 6, 6);
    px(ctx, 4, 4, '#f0b8ff', 4, 4);
    px(ctx, 5, 5, '#ffffff', 2, 2);

    scene.textures.addCanvas('proj_void_bolt', canvas);
  }
}

/**
 * Lightweight pooled projectile manager for ranged enemies.
 * Reuses sprites from a fixed pool and avoids per-frame Graphics or physics body churn.
 */
export class ProjectileSystem {
  constructor(
    scene,
    { target, allies = [], groundLayer = null, worldWidth = 896, worldHeight = 672, maxPool = 18 } = {}
  ) {
    this.scene = scene;
    this.target = target;
    this.allies = allies;
    this.groundLayer = groundLayer;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.maxPool = maxPool;
    this.pool = [];
    this.isDestroyed = false;

    ensureProjectileTextures(scene);
  }

  acquireSlot() {
    for (const slot of this.pool) {
      if (!slot.active) return slot;
    }
    if (this.pool.length < this.maxPool) {
      const sprite = this.scene.add
        .sprite(-100, -100, 'proj_crystal_orb')
        .setVisible(false)
        .setActive(false)
        .setDepth(9000);
      const slot = {
        sprite,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        damage: 0,
        radius: 5,
        lifeMs: 0,
        maxLifeMs: 2400,
        hasHit: false,
        kind: 'crystal_orb',
        poisonConfig: null,
      };
      this.pool.push(slot);
      return slot;
    }
    return null;
  }

  fire({
    x,
    y,
    targetX,
    targetY,
    speed = 110,
    damage = 15,
    kind = 'crystal_orb',
    radius = 5,
    maxLifeMs = 2400,
    poisonConfig = null,
  }) {
    if (this.isDestroyed || !this.scene) return false;
    const slot = this.acquireSlot();
    if (!slot || !slot.sprite) return false;

    const angle = Phaser.Math.Angle.Between(x, y, targetX, targetY);
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = Math.cos(angle) * speed;
    slot.vy = Math.sin(angle) * speed;
    slot.damage = damage;
    slot.radius = radius;
    slot.lifeMs = 0;
    slot.maxLifeMs = maxLifeMs;
    slot.hasHit = false;
    slot.kind = kind;
    slot.poisonConfig = poisonConfig;

    const textureKey =
      kind === 'venom'
        ? 'proj_venom_glob'
        : kind === 'void_bolt'
          ? 'proj_void_bolt'
          : 'proj_crystal_orb';
    slot.sprite
      .setTexture(textureKey)
      .setPosition(x, y)
      .setRotation(kind === 'venom' ? angle : 0)
      .setScale(1)
      .setAlpha(1)
      .setDepth(y + 12)
      .setActive(true)
      .setVisible(true);

    return true;
  }

  recycleSlot(slot) {
    slot.active = false;
    slot.hasHit = true;
    slot.poisonConfig = null;
    if (slot.sprite && slot.sprite.scene) {
      slot.sprite.setActive(false).setVisible(false).setPosition(-100, -100);
    }
  }

  spawnImpactPop(x, y, kind) {
    if (this.isDestroyed || !this.scene?.tweens) return;
    const color =
      kind === 'venom' ? 0x62e870 : kind === 'void_bolt' ? 0xb359ff : 0xc77dff;
    const pop = this.scene.add
      .rectangle(x, y, 6, 6, color, 0.85)
      .setDepth(Math.max(100, y + 14));
    this.scene.tweens.add({
      targets: pop,
      scaleX: 1.8,
      scaleY: 1.8,
      alpha: 0,
      duration: 180,
      onComplete: () => {
        if (pop.active) pop.destroy();
      },
    });
  }

  update(delta, locked = false) {
    if (this.isDestroyed || locked) return;
    const dt = Number.isFinite(delta) && delta > 0 ? delta : 16;
    const dtSec = dt / 1000;

    for (const slot of this.pool) {
      if (!slot.active || slot.hasHit) continue;

      slot.lifeMs += dt;
      if (slot.lifeMs >= slot.maxLifeMs) {
        this.recycleSlot(slot);
        continue;
      }

      slot.x += slot.vx * dtSec;
      slot.y += slot.vy * dtSec;

      if (
        slot.x < 8 ||
        slot.y < 8 ||
        slot.x > this.worldWidth - 8 ||
        slot.y > this.worldHeight - 8
      ) {
        this.recycleSlot(slot);
        continue;
      }

      if (this.groundLayer) {
        const tile = this.groundLayer.getTileAtWorldXY(slot.x, slot.y);
        if (tile && tile.collides) {
          const hitX = slot.x;
          const hitY = slot.y;
          const kind = slot.kind;
          this.recycleSlot(slot);
          this.spawnImpactPop(hitX, hitY, kind);
          continue;
        }
      }

      if (slot.sprite && slot.sprite.scene) {
        slot.sprite.setPosition(slot.x, slot.y).setDepth(slot.y + 12);
        if (slot.kind === 'crystal_orb' || slot.kind === 'void_bolt') {
          slot.sprite.rotation += dtSec * 7;
        }
      }

      if (
        this.target &&
        this.target.active &&
        !this.target.isSleeping &&
        !this.target.isHurt &&
        !this.target.isInvulnerable
      ) {
        const dist = Phaser.Math.Distance.Between(
          slot.x,
          slot.y,
          this.target.x,
          this.target.y
        );
        if (dist <= slot.radius + 7) {
          const damage = slot.damage;
          const poison = slot.poisonConfig;
          const hitX = slot.x;
          const hitY = slot.y;
          const kind = slot.kind;

          // Guarantee single damage application before applying hit
          slot.hasHit = true;
          this.recycleSlot(slot);
          this.spawnImpactPop(hitX, hitY, kind);

          const dealt = this.target.takeDamage(damage, hitX, hitY);
          if (dealt && poison && typeof this.target.applyPoison === 'function') {
            this.target.applyPoison(poison);
          }
          continue;
        }
      }

      if (Array.isArray(this.allies) && this.allies.length > 0) {
        for (const ally of this.allies) {
          if (!ally || !ally.active || ally.isRecovering) continue;
          const distAlly = Phaser.Math.Distance.Between(slot.x, slot.y, ally.x, ally.y);
          if (distAlly <= slot.radius + 7) {
            const damage = Math.round(slot.damage * 0.75);
            const hitX = slot.x;
            const hitY = slot.y;
            const kind = slot.kind;
            slot.hasHit = true;
            this.recycleSlot(slot);
            this.spawnImpactPop(hitX, hitY, kind);
            ally.takeDamage(damage, hitX, hitY);
            break;
          }
        }
      }
    }
  }

  clear() {
    for (const slot of this.pool) {
      this.recycleSlot(slot);
    }
  }

  destroy() {
    if (this.isDestroyed) return;
    this.isDestroyed = true;
    for (const slot of this.pool) {
      if (slot.sprite && slot.sprite.active) {
        slot.sprite.destroy();
      }
      slot.sprite = null;
      slot.active = false;
    }
    this.pool = [];
    this.target = null;
    this.allies = [];
    this.groundLayer = null;
    this.scene = null;
  }
}

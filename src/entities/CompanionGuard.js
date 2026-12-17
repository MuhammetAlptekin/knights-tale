import Phaser from 'phaser';

export class CompanionGuard extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, guardName, options = {}) {
    super(scene, x, y, 'npc_guard', 0);

    this.guardName = guardName || 'Kraliyet Muhafızı';
    this.textureKey = 'npc_guard';
    this.maxHp = options.maxHp || 180;
    this.hp = this.maxHp;
    this.damage = options.damage || 18;
    this.speed = options.speed || 98;
    this.formationOffset = options.formationOffset || { x: -24, y: 12 };
    this.facing = options.facing || 'down';

    this.attackCooldown = 0;
    this.hurtInvuln = 0;
    this.hurtTintTimer = 0;
    this.isRecovering = false;
    this.recoverTimer = 0;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.body.setSize(12, 8);
    this.body.setOffset(6, 18);
    this.setDepth(y);

    this.ensureAnimations(scene);
    this.play(`${this.textureKey}-idle-${this.facing}`);

    this.nameTag = scene.add
      .text(x, y - 20, this.guardName, {
        fontFamily: 'monospace',
        fontSize: '7px',
        fontStyle: 'bold',
        color: '#cfe3f5',
        backgroundColor: '#1e1822d8',
        padding: { x: 3, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(9998);

    this.hpBarBg = scene.add
      .rectangle(x, y - 13, 20, 3, 0x141013, 0.9)
      .setOrigin(0.5)
      .setDepth(9997);

    this.hpBarFill = scene.add
      .rectangle(x - 9, y - 13, 18, 2, 0x5ab882, 1)
      .setOrigin(0, 0.5)
      .setDepth(9998);

    this.once('destroy', () => this.cleanupVisuals());
  }

  ensureAnimations(scene) {
    if (scene.anims.exists(`${this.textureKey}-walk-down`)) return;
    const dirs = ['down', 'up', 'left', 'right'];
    const cols = 4;
    dirs.forEach((dir, row) => {
      const start = row * cols;
      scene.anims.create({
        key: `${this.textureKey}-idle-${dir}`,
        frames: [{ key: this.textureKey, frame: start }],
        frameRate: 1,
      });
      scene.anims.create({
        key: `${this.textureKey}-walk-${dir}`,
        frames: [
          { key: this.textureKey, frame: start + 1 },
          { key: this.textureKey, frame: start + 0 },
          { key: this.textureKey, frame: start + 2 },
          { key: this.textureKey, frame: start + 0 },
        ],
        frameRate: 6,
        repeat: -1,
      });
    });
  }

  cleanupVisuals() {
    if (this.nameTag && this.nameTag.active) this.nameTag.destroy();
    if (this.hpBarBg && this.hpBarBg.active) this.hpBarBg.destroy();
    if (this.hpBarFill && this.hpBarFill.active) this.hpBarFill.destroy();
    this.nameTag = null;
    this.hpBarBg = null;
    this.hpBarFill = null;
  }

  syncVisuals() {
    const ratio = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
    if (this.nameTag && this.nameTag.active) {
      this.nameTag.setPosition(this.x, this.y - 21);
    }
    if (this.hpBarBg && this.hpBarBg.active) {
      this.hpBarBg.setPosition(this.x, this.y - 13);
    }
    if (this.hpBarFill && this.hpBarFill.active) {
      this.hpBarFill.setPosition(this.x - 9, this.y - 13);
      this.hpBarFill.width = 18 * ratio;
      this.hpBarFill.setFillStyle(
        this.isRecovering ? 0x6b7280 : ratio < 0.35 ? 0xe0a43b : 0x5ab882
      );
    }
    this.setDepth(this.y);
  }

  faceToward(tx, ty) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.facing = dx < 0 ? 'left' : 'right';
    } else {
      this.facing = dy < 0 ? 'up' : 'down';
    }
  }

  walkToward(tx, ty, speed) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, tx, ty);
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    this.setVelocity(vx, vy);
    if (Math.abs(vx) > Math.abs(vy)) {
      this.facing = vx < 0 ? 'left' : 'right';
    } else {
      this.facing = vy < 0 ? 'up' : 'down';
    }
    this.play(`${this.textureKey}-walk-${this.facing}`, true);
  }

  takeDamage(rawDamage, fromX = null, fromY = null) {
    if (!this.active || this.isRecovering || this.hurtInvuln > 0) return false;
    const dmg = Math.max(2, Math.round(rawDamage));
    this.hp = Math.max(0, this.hp - dmg);
    this.hurtInvuln = 550;
    this.hurtTintTimer = 180;
    this.setTint(0xff8a8a);

    if (typeof fromX === 'number' && typeof fromY === 'number') {
      const ang = Phaser.Math.Angle.Between(fromX, fromY, this.x, this.y);
      this.setVelocity(Math.cos(ang) * 55, Math.sin(ang) * 55);
    }

    if (this.scene) {
      const pop = this.scene.add
        .text(this.x, this.y - 22, `-${dmg}`, {
          fontFamily: 'monospace',
          fontSize: '7px',
          fontStyle: 'bold',
          color: '#ff9494',
          backgroundColor: '#1e1822cc',
          padding: { x: 2, y: 1 },
          resolution: 2,
        })
        .setOrigin(0.5)
        .setDepth(10001);
      this.scene.tweens.add({
        targets: pop,
        y: pop.y - 10,
        alpha: 0,
        duration: 480,
        onComplete: () => {
          if (pop.active) pop.destroy();
        },
      });
    }

    if (this.hp <= 0) {
      this.isRecovering = true;
      this.recoverTimer = 6000;
      this.setVelocity(0, 0);
      this.setAlpha(0.55);
      if (this.scene) {
        const downPop = this.scene.add
          .text(this.x, this.y - 26, 'Toparlanıyor...', {
            fontFamily: 'monospace',
            fontSize: '7px',
            fontStyle: 'bold',
            color: '#ffdf73',
            backgroundColor: '#1e1822e6',
            padding: { x: 3, y: 1 },
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(10002);
        this.scene.tweens.add({
          targets: downPop,
          y: downPop.y - 12,
          alpha: 0,
          duration: 1200,
          onComplete: () => {
            if (downPop.active) downPop.destroy();
          },
        });
      }
    }

    this.syncVisuals();
    return dmg;
  }

  updateGuard(delta, leader, enemies = [], locked = false, canEngageEnemy = null) {
    if (!this.active) return;
    const dt = Number.isFinite(delta) && delta > 0 ? delta : 16;

    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.hurtInvuln = Math.max(0, this.hurtInvuln - dt);

    if (this.hurtTintTimer > 0) {
      this.hurtTintTimer = Math.max(0, this.hurtTintTimer - dt);
      if (this.hurtTintTimer === 0) {
        this.clearTint();
      }
    }

    if (locked) {
      this.setVelocity(0, 0);
      this.play(`${this.textureKey}-idle-${this.facing}`, true);
      this.syncVisuals();
      return;
    }

    if (this.isRecovering) {
      this.setVelocity(0, 0);
      this.play(`${this.textureKey}-idle-${this.facing}`, true);
      this.recoverTimer -= dt;
      if (this.recoverTimer <= 0) {
        this.isRecovering = false;
        this.hp = Math.round(this.maxHp * 0.65);
        this.setAlpha(1);
        this.clearTint();
      }
      this.syncVisuals();
      return;
    }

    // Find closest valid enemy within range of guard or leader
    let targetEnemy = null;
    let bestDist = Infinity;
    for (const enemy of enemies) {
      if (!enemy || !enemy.active || enemy.isDead) continue;
      if (enemy.isSleepingBoss || (enemy.isBoss && enemy.hasAwakenedInScene === false)) {
        continue;
      }
      if (typeof canEngageEnemy === 'function' && !canEngageEnemy(enemy)) {
        continue;
      }
      const dGuard = Phaser.Math.Distance.Between(this.x, this.y, enemy.x, enemy.y);
      const dLeader = leader
        ? Phaser.Math.Distance.Between(leader.x, leader.y, enemy.x, enemy.y)
        : dGuard;

      if ((dGuard <= 170 || dLeader <= 145) && dGuard < bestDist) {
        bestDist = dGuard;
        targetEnemy = enemy;
      }
    }

    // Anti-stuck catch-up when player moves far ahead (e.g., around obstacles)
    if (leader) {
      const distLeader = Phaser.Math.Distance.Between(this.x, this.y, leader.x, leader.y);
      if (distLeader > 195 && (!targetEnemy || bestDist > 64)) {
        const destX = leader.x + this.formationOffset.x;
        const destY = leader.y + this.formationOffset.y;
        this.setPosition(destX, destY);
        this.setVelocity(0, 0);
        this.syncVisuals();
        return;
      }
    }

    if (targetEnemy) {
      const strikeReach = targetEnemy.isBoss ? 38 : 28;
      if (bestDist > strikeReach) {
        this.walkToward(targetEnemy.x, targetEnemy.y, Math.max(92, this.speed));
      } else {
        this.setVelocity(0, 0);
        this.faceToward(targetEnemy.x, targetEnemy.y);
        this.play(`${this.textureKey}-idle-${this.facing}`, true);
        if (this.attackCooldown <= 0) {
          this.attackCooldown = 950;
          const hit = targetEnemy.takeHit(this.damage, this.x, this.y);
          if (hit && this.scene) {
            const dealt = typeof hit === 'object' ? hit.damage : this.damage;
            const slash = this.scene.add.graphics().setDepth(this.y + 8);
            const ang = Phaser.Math.Angle.Between(this.x, this.y, targetEnemy.x, targetEnemy.y);
            slash.lineStyle(2, 0xcfe3f5, 0.9);
            slash.beginPath();
            slash.arc(this.x, this.y, 17, ang - 0.85, ang + 0.85, false);
            slash.strokePath();
            this.scene.tweens.add({
              targets: slash,
              alpha: 0,
              duration: 140,
              onComplete: () => {
                if (slash.active) slash.destroy();
              },
            });

            const pop = this.scene.add
              .text(targetEnemy.x, targetEnemy.y - 22, `-${dealt}`, {
                fontFamily: 'monospace',
                fontSize: '7px',
                fontStyle: 'bold',
                color: '#ffdf73',
                resolution: 2,
              })
              .setOrigin(0.5)
              .setDepth(10000);
            this.scene.tweens.add({
              targets: pop,
              y: pop.y - 10,
              alpha: 0,
              duration: 450,
              onComplete: () => {
                if (pop.active) pop.destroy();
              },
            });
          }
        }
      }
      this.syncVisuals();
      return;
    }

    if (leader) {
      const fx = leader.x + this.formationOffset.x;
      const fy = leader.y + this.formationOffset.y;
      const distForm = Phaser.Math.Distance.Between(this.x, this.y, fx, fy);
      if (distForm > 14) {
        const followSpeed = distForm > 75 ? this.speed * 1.18 : this.speed * 0.92;
        this.walkToward(fx, fy, followSpeed);
      } else {
        this.setVelocity(0, 0);
        this.facing = leader.facing || this.facing;
        this.play(`${this.textureKey}-idle-${this.facing}`, true);
      }
    }

    this.syncVisuals();
  }
}

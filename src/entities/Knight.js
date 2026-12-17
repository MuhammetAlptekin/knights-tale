
import Phaser from 'phaser';
import { gameState } from '../systems/GameState.js';
import { musicManager } from '../systems/MusicManager.js';
import { isImmortalModeEnabled, computeNextKnightHp } from '../systems/SaveManager.js';
import { soundFX } from '../systems/SoundFX.js';
import {
  KNIGHT_WEAPON_VARIANTS,
  getKnightTextureKey,
} from '../assets/PixelArtGenerator.js';

export class Knight extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    const initialTexKey = getKnightTextureKey(gameState.equipment?.weapon);
    super(scene, x, y, initialTexKey, 0);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.body.setSize(12, 10);
    this.body.setOffset(10, 19);

    this.facing = 'down';
    this.isAttacking = false;
    this.attackTimer = 0;
    this.attackFailsafeDuration = 360;
    this.attackComboIndex = 0;
    this.comboResetTimer = 0;
    this.currentAttackStyle = 1;
    this.attackHitEmitted = false;
    this.attackStrikeDelay = 0;
    this.isHurt = false;
    this.hurtTimer = 0;
    this.hurtDuration = 210;
    this.isInvulnerable = false;
    this.invulnerableTimer = 0;
    this.invulnerableDuration = 850;
    this.knockbackVx = 0;
    this.knockbackVy = 0;
    this.isSitting = false;
    this.isSleeping = false;
    this.isDead = false;
    this.deathSequenceStarted = false;
    this.savedPos = null;
    this.fallbackWakePos = null;
    this.walkSpeed = 88;
    this.runSpeed = 148;
    this.dustTimer = 0;
    this.poisonState = null;
    this.poisonFlashTimer = 0;
    this.weaponVisualKey = gameState.equipment?.weapon || null;
    this.textureKey = getKnightTextureKey(this.weaponVisualKey);

    this.createAnimations(scene);
    this.setupInput(scene);
    this.syncWeaponVisual(true);
  }

  get hp() {
    return gameState.knight.hp;
  }

  get maxHp() {
    return gameState.knight.maxHp;
  }

  get level() {
    return gameState.knight.level;
  }

  get xp() {
    return gameState.knight.xp;
  }

  get maxXp() {
    return gameState.knight.maxXp;
  }

  getAttackDamage() {
    return gameState.getTotalAttack();
  }

  getDefense() {
    return gameState.getTotalDefense();
  }

  isAttackAnimKey(key) {
    return Boolean(key && key.includes('-attack'));
  }

  getAnimKey(action, dir = this.facing) {
    return `${this.textureKey}-${action}-${dir}`;
  }

  playState(action, dir = this.facing, ignoreIfPlaying = true) {
    const key = this.getAnimKey(action, dir);
    if (this.scene?.anims?.exists(key)) {
      this.play(key, ignoreIfPlaying);
    } else {
      this.play(`knight-${action}-${dir}`, ignoreIfPlaying);
    }
  }

  syncWeaponVisual(force = false) {
    const equippedWeapon = gameState.equipment?.weapon || null;
    if (!force && equippedWeapon === this.weaponVisualKey) {
      return false;
    }

    this.weaponVisualKey = equippedWeapon;
    const nextTexKey = getKnightTextureKey(equippedWeapon);
    if (this.scene?.textures?.exists(nextTexKey)) {
      this.textureKey = nextTexKey;
    } else {
      this.textureKey = 'knight';
    }

    const currentKey = this.anims?.currentAnim?.key || '';
    let action = this.isSleeping
      ? 'sleep'
      : this.isSitting
        ? 'sit'
        : this.isHurt
          ? 'hurt'
          : 'idle';

    if (currentKey) {
      const parts = currentKey.split('-');
      if (parts.length >= 3) {
        action = parts[parts.length - 2];
      }
    }

    const targetAnimKey = this.getAnimKey(action, this.facing);
    if (this.scene?.anims?.exists(targetAnimKey)) {
      this.play(targetAnimKey, false);
    } else if (this.scene?.textures?.exists(this.textureKey)) {
      this.setTexture(this.textureKey, 0);
    }
    return true;
  }

  createAnimations(scene) {
    const dirs = ['down', 'up', 'left', 'right'];
    const cols = 24;

    for (const weaponId of KNIGHT_WEAPON_VARIANTS) {
      const texKey = getKnightTextureKey(weaponId);
      if (!scene.textures.exists(texKey)) continue;
      if (scene.anims.exists(`${texKey}-walk-down`)) continue;

      dirs.forEach((dir, row) => {
        const start = row * cols;

        const defineAnim = (key, frames, frameRate, repeat) => {
          if (!scene.anims.exists(key)) {
            scene.anims.create({
              key,
              frames: frames.map((f) => ({ key: texKey, frame: start + f })),
              frameRate,
              repeat,
            });
          }
        };

        defineAnim(`${texKey}-idle-${dir}`, [0, 23], 2, -1);
        defineAnim(`${texKey}-walk-${dir}`, [1, 2, 3, 4], 8, -1);
        defineAnim(`${texKey}-run-${dir}`, [5, 6, 7, 8], 13, -1);
        defineAnim(`${texKey}-attack1-${dir}`, [9, 10, 11], 13, 0);
        defineAnim(`${texKey}-attack2-${dir}`, [12, 13, 14], 13, 0);
        defineAnim(`${texKey}-attack3-${dir}`, [15, 16, 17, 18], 13, 0);
        defineAnim(`${texKey}-attack-${dir}`, [9, 10, 11], 13, 0);
        defineAnim(`${texKey}-hurt-${dir}`, [19, 20], 10, 0);
        defineAnim(`${texKey}-sit-${dir}`, [21], 1, 0);
        defineAnim(`${texKey}-sleep-${dir}`, [22], 1, 0);
      });
    }
  }

  setupInput(scene) {
    this.cursors = scene.input.keyboard.createCursorKeys();

    this.keys = scene.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
    });

    this.on('animationupdate', (anim, frame) => {
      if (this.isAttackAnimKey(anim.key) && !this.attackHitEmitted && frame) {
        const col = Number(frame.textureFrame) % 24;
        if (col === 10 || col === 13 || col === 16 || col === 17) {
          this.emitAttackHit();
        }
      }
    });

    this.on('animationcomplete', (anim) => {
      if (this.isAttackAnimKey(anim.key)) {
        if (!this.attackHitEmitted) {
          this.emitAttackHit();
        }
        this.isAttacking = false;
        this.attackTimer = 0;
        if (!this.isHurt && !this.isSitting && !this.isSleeping) {
          this.playState('idle', this.facing, true);
        }
      }
    });

    this.on('animationstop', (anim) => {
      if (this.isAttackAnimKey(anim.key)) {
        this.isAttacking = false;
        this.attackTimer = 0;
      }
    });
  }

  faceToward(tx, ty) {
    const dx = tx - this.x;
    const dy = ty - this.y;

    this.isAttacking = false;
    this.attackTimer = 0;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.facing = dx < 0 ? 'left' : 'right';
    } else {
      this.facing = dy < 0 ? 'up' : 'down';
    }

    this.playState('idle', this.facing, true);
  }

  sitAt(x, y, dir = 'down') {
    if (this.isDead) return false;
    if (this.isSitting) {
      this.standUp();
      return false;
    }

    this.savedPos = { x: this.x, y: this.y };
    this.isAttacking = false;
    this.attackTimer = 0;
    this.isSitting = true;

    this.setVelocity(0, 0);
    this.body.enable = false;
    this.setPosition(x, y);

    this.facing = dir;
    this.playState('sit', dir, true);

    return true;
  }

  resetCombatState() {
    this.isAttacking = false;
    this.attackTimer = 0;
    this.attackComboIndex = 0;
    this.comboResetTimer = 0;
    this.currentAttackStyle = 1;
    this.attackHitEmitted = false;
    this.attackStrikeDelay = 0;
    this.isHurt = false;
    this.hurtTimer = 0;
    this.isInvulnerable = false;
    this.invulnerableTimer = 0;
    this.knockbackVx = 0;
    this.knockbackVy = 0;
    this.poisonState = null;
    this.poisonFlashTimer = 0;
    this.clearTint();
    this.setAlpha(1);
    if (this.body && typeof this.setVelocity === 'function') {
      this.setVelocity(0, 0);
    }
  }

  standUp() {
    if (this.isDead || (!this.isSitting && !this.isSleeping)) return;

    const wakePos = this.savedPos || this.fallbackWakePos;
    this.savedPos = null;
    this.fallbackWakePos = null;

    this.isSitting = false;
    this.isSleeping = false;
    if (this.body) {
      this.body.enable = true;
    }

    if (wakePos) {
      let wakeX = wakePos.x;
      let wakeY = wakePos.y;
      const bounds = this.scene?.physics?.world?.bounds;
      if (bounds && bounds.width > 20 && bounds.height > 20) {
        wakeX = Phaser.Math.Clamp(wakeX, bounds.x + 10, bounds.right - 10);
        wakeY = Phaser.Math.Clamp(wakeY, bounds.y + 10, bounds.bottom - 10);
      }
      this.setPosition(wakeX, wakeY);
    }

    if (this.body && typeof this.setVelocity === 'function') {
      this.setVelocity(0, 0);
    }
    this.playState('idle', this.facing, true);
  }

  sleepAt(x, y, fallbackWakePos = null) {
    if (this.isDead) return;
    this.savedPos = { x: this.x, y: this.y };
    this.fallbackWakePos = fallbackWakePos
      ? { x: fallbackWakePos.x, y: fallbackWakePos.y }
      : null;
    this.resetCombatState();
    this.isSitting = false;
    this.isSleeping = true;

    this.setVelocity(0, 0);
    if (this.body) {
      this.body.enable = false;
    }
    this.setPosition(x, y);

    this.playState('sleep', 'down', true);
  }

  isPoisoned() {
    return Boolean(this.poisonState && this.poisonState.remainingMs > 0);
  }

  applyPoison({ durationMs = 4500, tickIntervalMs = 1500, tickDamage = 4 } = {}) {
    if (!this.active || !this.scene || this.isSleeping || this.isDead) return false;

    if (this.poisonState && this.poisonState.remainingMs > 0) {
      // Refresh remaining duration without stacking extra poison ticks or damage
      this.poisonState.remainingMs = Math.max(this.poisonState.remainingMs, durationMs);
      return true;
    }

    this.poisonState = {
      remainingMs: durationMs,
      tickIntervalMs,
      tickElapsed: 0,
      tickDamage,
    };

    const pop = this.scene.add
      .text(this.x, this.y - 24, 'ZEHİRLENDİ!', {
        fontFamily: 'monospace',
        fontSize: '7px',
        fontStyle: 'bold',
        color: '#7ae87e',
        backgroundColor: '#142618e6',
        padding: { x: 3, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10002);

    this.scene.tweens.add({
      targets: pop,
      y: pop.y - 10,
      alpha: 0,
      duration: 750,
      onComplete: () => {
        if (pop.active) pop.destroy();
      },
    });

    return true;
  }

  updatePoison(dt) {
    if (this.poisonFlashTimer > 0) {
      this.poisonFlashTimer = Math.max(0, this.poisonFlashTimer - dt);
      if (this.poisonFlashTimer === 0 && !this.isHurt) {
        this.clearTint();
      }
    }

    if (!this.poisonState || this.isSleeping || this.isDead) return;

    this.poisonState.remainingMs -= dt;
    this.poisonState.tickElapsed += dt;

    if (this.poisonState.tickElapsed >= this.poisonState.tickIntervalMs) {
      this.poisonState.tickElapsed -= this.poisonState.tickIntervalMs;
      const dmg = Math.max(1, this.poisonState.tickDamage || 4);
      gameState.knight.hp = computeNextKnightHp(
        gameState.knight.hp,
        dmg,
        isImmortalModeEnabled()
      );

      if (!this.isHurt) {
        this.setTint(0x74e87e);
        this.poisonFlashTimer = 160;
      }

      if (this.scene) {
        const tickPop = this.scene.add
          .text(this.x, this.y - 20, `-${dmg} Zehir`, {
            fontFamily: 'monospace',
            fontSize: '8px',
            fontStyle: 'bold',
            color: '#7ae87e',
            backgroundColor: '#142417cc',
            padding: { x: 2, y: 1 },
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(10001);

        this.scene.tweens.add({
          targets: tickPop,
          y: tickPop.y - 10,
          alpha: 0,
          duration: 550,
          onComplete: () => {
            if (tickPop.active) tickPop.destroy();
          },
        });
      }

      if (gameState.knight.hp <= 0) {
        this.die();
        return;
      }
    }

    if (this.poisonState.remainingMs <= 0) {
      this.poisonState = null;
      if (!this.isHurt && this.poisonFlashTimer === 0) {
        this.clearTint();
      }
    }
  }

  takeDamage(rawAmount, attackerX = null, attackerY = null) {
    if (
      !this.active ||
      !this.scene ||
      this.isDead ||
      this.deathSequenceStarted ||
      this.isHurt ||
      this.isInvulnerable ||
      this.isSleeping
    ) {
      return false;
    }

    if (this.isSitting) {
      this.standUp();
    }

    const finalDamage = gameState.calculateIncomingDamage(rawAmount);
    const blocked = Math.max(0, rawAmount - finalDamage);

    this.isAttacking = false;
    this.attackTimer = 0;
    this.attackHitEmitted = true;
    this.isHurt = true;
    this.hurtTimer = this.hurtDuration;
    this.isInvulnerable = true;
    this.invulnerableTimer = this.invulnerableDuration;

    gameState.knight.hp = computeNextKnightHp(
      gameState.knight.hp,
      finalDamage,
      isImmortalModeEnabled()
    );
    musicManager.notifyCombatActivity();

    if (typeof attackerX === 'number' && typeof attackerY === 'number') {
      const kbAngle = Phaser.Math.Angle.Between(attackerX, attackerY, this.x, this.y);
      this.knockbackVx = Math.cos(kbAngle) * 85;
      this.knockbackVy = Math.sin(kbAngle) * 85;
      this.setVelocity(this.knockbackVx, this.knockbackVy);
    } else {
      this.knockbackVx = 0;
      this.knockbackVy = 0;
      this.setVelocity(0, 0);
    }

    this.playState('hurt', this.facing, true);
    this.setTint(0xff8080);
    this.setAlpha(1);

    const label = blocked > 0 ? `-${finalDamage} (-${blocked})` : `-${finalDamage}`;
    const dmgText = this.scene.add
      .text(this.x, this.y - 20, label, {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: blocked > 0 ? '#ffd470' : '#ff8080',
        backgroundColor: '#1e1822cc',
        padding: { x: 2, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10000);

    this.scene.tweens.add({
      targets: dmgText,
      y: dmgText.y - 12,
      alpha: 0,
      duration: 600,
      onComplete: () => dmgText.destroy(),
    });

    if (gameState.knight.hp <= 0) {
      this.die();
    }

    return finalDamage;
  }

  die() {
    if (this.isDead || this.deathSequenceStarted || !this.scene) return;
    this.isDead = true;
    this.deathSequenceStarted = true;
    gameState.knight.hp = 0;

    this.isAttacking = false;
    this.attackTimer = 0;
    this.attackHitEmitted = true;
    this.isHurt = false;
    this.hurtTimer = 0;
    this.isInvulnerable = false;
    this.invulnerableTimer = 0;
    this.knockbackVx = 0;
    this.knockbackVy = 0;
    this.poisonState = null;

    if (this.body) {
      this.setVelocity(0, 0);
      this.body.enable = false;
    }

    soundFX.playPlayerDeath();
    if (this.scene.cameras?.main) {
      this.scene.cameras.main.shake(260, 0.008);
    }

    this.playState('hurt', this.facing, true);
    this.setTint(0xff6666);
    this.setAlpha(1);

    this.scene.tweens.add({
      targets: this,
      angle: this.facing === 'left' ? -85 : 85,
      y: this.y + 5,
      alpha: 0.85,
      duration: 620,
      ease: 'Cubic.easeOut',
    });

    this.scene.events.emit('player-died', {
      sceneKey: this.scene.scene?.key || 'VillageScene',
    });
  }

  getAttackHitbox(style = 1) {
    const reach = style === 3 ? 22 : 19;
    const radius = style === 3 ? 19 : 16;

    let hx = this.x;
    let hy = this.y;

    if (this.facing === 'left') hx -= reach;
    else if (this.facing === 'right') hx += reach;
    else if (this.facing === 'up') hy -= reach;
    else hy += reach;

    const circle = new Phaser.Geom.Circle(hx, hy, radius);
    const baseDmg = this.getAttackDamage();
    circle.damage = style === 3 ? Math.round(baseDmg * 1.25) : baseDmg;
    circle.style = style;
    return circle;
  }

  spawnSlashVisual(style = 1) {
    if (!this.scene) return;
    const reach = style === 3 ? 16 : 13;
    let sx = this.x;
    let sy = this.y;
    let startAngle = -0.9;
    let endAngle = 0.9;

    if (this.facing === 'right') {
      sx += reach;
      startAngle = -1.05;
      endAngle = 1.05;
    } else if (this.facing === 'left') {
      sx -= reach;
      startAngle = Math.PI - 1.05;
      endAngle = Math.PI + 1.05;
    } else if (this.facing === 'up') {
      sy -= reach;
      startAngle = -Math.PI * 0.5 - 1.05;
      endAngle = -Math.PI * 0.5 + 1.05;
    } else {
      sy += reach;
      startAngle = Math.PI * 0.5 - 1.05;
      endAngle = Math.PI * 0.5 + 1.05;
    }

    const g = this.scene.add.graphics().setDepth(this.y + 8);
    const equippedWeapon = gameState.equipment?.weapon;
    const color =
      equippedWeapon === 'gold_sword'
        ? style === 3
          ? 0xfff5b0
          : 0xffd84d
        : equippedWeapon === 'steel_sword'
          ? style === 3
            ? 0xfff3b0
            : 0x9ee6ff
          : style === 3
            ? 0xffdf73
            : 0xe6f4ff;
    g.lineStyle(style === 3 ? 3 : 2, color, 0.88);
    g.beginPath();
    g.arc(this.x, this.y, style === 3 ? 21 : 17, startAngle, endAngle, false);
    g.strokePath();

    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: 130,
      onComplete: () => {
        if (g.active) g.destroy();
      },
    });
  }

  emitAttackHit() {
    if (this.attackHitEmitted || !this.active || !this.scene || this.isDead) return;
    this.attackHitEmitted = true;
    const style = this.currentAttackStyle || 1;
    this.spawnSlashVisual(style);
    this.scene.events.emit('knight-attack', this.getAttackHitbox(style));
  }

  spawnDust() {
    const dust = this.scene.add
      .rectangle(
        this.x + Phaser.Math.Between(-3, 3),
        this.y + 10,
        2,
        2,
        0xd9cbb8,
        0.7
      )
      .setDepth(this.y - 1);

    this.scene.tweens.add({
      targets: dust,
      alpha: 0,
      y: dust.y - 4,
      duration: 240,
      onComplete: () => dust.destroy(),
    });
  }

  update(locked, delta = 16) {
    const dt = Number.isFinite(delta) && delta > 0 ? delta : 16;

    if (this.isDead) {
      if (this.body && this.body.enable) {
        this.setVelocity(0, 0);
      }
      this.setDepth(this.y);
      return;
    }

    this.syncWeaponVisual(false);
    this.setDepth(this.y);

    if (this.comboResetTimer > 0) {
      this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
      if (this.comboResetTimer === 0 && !this.isAttacking) {
        this.attackComboIndex = 0;
      }
    }

    if (this.hurtTimer > 0) {
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      this.knockbackVx *= 0.85;
      this.knockbackVy *= 0.85;
      this.setVelocity(this.knockbackVx, this.knockbackVy);
      if (this.hurtTimer === 0) {
        this.isHurt = false;
        this.knockbackVx = 0;
        this.knockbackVy = 0;
        this.setVelocity(0, 0);
        this.clearTint();
      }
    } else if (this.isHurt) {
      this.isHurt = false;
      this.knockbackVx = 0;
      this.knockbackVy = 0;
      this.clearTint();
    }

    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
      if (this.invulnerableTimer === 0) {
        this.isInvulnerable = false;
        this.setAlpha(1);
      } else if (!this.isHurt) {
        this.setAlpha(Math.floor(this.invulnerableTimer / 80) % 2 === 0 ? 0.55 : 1);
      }
    } else if (this.isInvulnerable) {
      this.isInvulnerable = false;
      this.setAlpha(1);
    }

    if (this.isAttacking) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      if (!this.attackHitEmitted && this.attackStrikeDelay > 0) {
        this.attackStrikeDelay = Math.max(0, this.attackStrikeDelay - dt);
        if (this.attackStrikeDelay === 0) {
          this.emitAttackHit();
        }
      }
      const currentKey = this.anims.currentAnim?.key || '';
      if (
        this.attackTimer === 0 ||
        !this.anims.isPlaying ||
        !this.isAttackAnimKey(currentKey)
      ) {
        if (!this.attackHitEmitted) {
          this.emitAttackHit();
        }
        this.isAttacking = false;
        this.attackTimer = 0;
      }
    }

    if (this.isSleeping) {
      return;
    }

    if (!locked) {
      this.updatePoison(dt);
    }

    if (this.isSitting) {
      // Pressing any movement key stands up cleanly.
      if (
        this.cursors.left.isDown || this.keys.a.isDown ||
        this.cursors.right.isDown || this.keys.d.isDown ||
        this.cursors.up.isDown || this.keys.w.isDown ||
        this.cursors.down.isDown || this.keys.s.isDown
      ) {
        this.standUp();
      }

      return;
    }

    if (this.isHurt) {
      return;
    }

    if (locked) {
      this.setVelocity(0, 0);

      if (!this.isAttacking) {
        this.playState('idle', this.facing, true);
      }

      return;
    }

    // Sword 3-hit combo attack (hitbox activates on visual strike frame).
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.space) &&
      !this.isAttacking
    ) {
      this.attackComboIndex = (this.attackComboIndex % 3) + 1;
      const style = this.attackComboIndex;
      this.currentAttackStyle = style;
      this.comboResetTimer = 950;
      this.isAttacking = true;
      this.attackHitEmitted = false;
      this.attackStrikeDelay = 85;
      this.attackTimer = style === 3 ? 440 : 340;
      this.setVelocity(0, 0);

      this.playState(`attack${style}`, this.facing, true);

      return;
    }

    if (this.isAttacking) {
      this.setVelocity(0, 0);
      return;
    }

    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.keys.a.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.keys.d.isDown) vx += 1;
    if (this.cursors.up.isDown || this.keys.w.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.keys.s.isDown) vy += 1;

    const isRunning = this.keys.shift.isDown;
    const speed = isRunning ? this.runSpeed : this.walkSpeed;

    if (vx !== 0 || vy !== 0) {
      const vec = new Phaser.Math.Vector2(vx, vy)
        .normalize()
        .scale(speed);

      this.setVelocity(vec.x, vec.y);

      if (Math.abs(vx) > Math.abs(vy)) {
        this.facing = vx < 0 ? 'left' : 'right';
      } else {
        this.facing = vy < 0 ? 'up' : 'down';
      }

      this.playState(isRunning ? 'run' : 'walk', this.facing, true);

      if (isRunning) {
        this.dustTimer += dt;

        if (this.dustTimer > 110) {
          this.dustTimer = 0;
          this.spawnDust();
        }
      }
    } else {
      this.setVelocity(0, 0);
      this.playState('idle', this.facing, true);
    }
  }
}

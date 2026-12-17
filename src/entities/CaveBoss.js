import Phaser from 'phaser';
import { Enemy } from './entity.js';
import { gameState } from '../systems/GameState.js';
import { musicManager } from '../systems/MusicManager.js';
import {
  computeBossStats,
  getBossPhaseForRatio,
} from '../systems/BossBalance.js';

export { computeBossStats, getBossPhaseForRatio };

function px(ctx, x, y, color, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function createAncientGuardianTexture(scene) {
  const key = 'enemy_ancient_cave_guardian';
  if (scene.textures.exists(key)) return;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Heavy ground shadow
  px(ctx, 12, 55, 'rgba(0,0,0,0.45)', 40, 6);

  // Massive stone-plated legs
  px(ctx, 19, 43, '#17131c', 10, 14);
  px(ctx, 35, 43, '#17131c', 10, 14);
  px(ctx, 21, 45, '#5b5666', 6, 11);
  px(ctx, 37, 45, '#5b5666', 6, 11);
  px(ctx, 21, 52, '#7d788a', 6, 3);
  px(ctx, 37, 52, '#7d788a', 6, 3);

  // Armored chest & dark rock torso
  px(ctx, 13, 19, '#17131c', 38, 26);
  px(ctx, 15, 21, '#4f4a59', 34, 22);
  px(ctx, 19, 23, '#726d80', 26, 14);
  px(ctx, 21, 38, '#3d3945', 22, 4);

  // Ancient glowing chest core rune
  px(ctx, 27, 25, '#1c4d66', 10, 10);
  px(ctx, 29, 27, '#54c8e8', 6, 6);
  px(ctx, 31, 28, '#d4fbff', 2, 4);

  // Giant crystal pauldrons (left & right)
  px(ctx, 5, 14, '#17131c', 12, 15);
  px(ctx, 47, 14, '#17131c', 12, 15);
  px(ctx, 7, 16, '#2d82a6', 8, 11);
  px(ctx, 49, 16, '#2d82a6', 8, 11);
  px(ctx, 8, 17, '#7ae4ff', 4, 5);
  px(ctx, 50, 17, '#7ae4ff', 4, 5);
  // Shoulder spikes
  px(ctx, 7, 10, '#17131c', 5, 6);
  px(ctx, 52, 10, '#17131c', 5, 6);
  px(ctx, 8, 11, '#54c8e8', 3, 4);
  px(ctx, 53, 11, '#54c8e8', 3, 4);

  // Horned helmet & glowing eyes
  px(ctx, 21, 5, '#17131c', 22, 16);
  px(ctx, 17, 2, '#3da8cc', 5, 7);
  px(ctx, 42, 2, '#3da8cc', 5, 7);
  px(ctx, 23, 7, '#6b6678', 18, 12);
  px(ctx, 25, 12, '#110d17', 14, 5);
  px(ctx, 26, 13, '#62e5ff', 4, 3);
  px(ctx, 34, 13, '#62e5ff', 4, 3);
  px(ctx, 27, 14, '#ffffff', 2, 1);
  px(ctx, 35, 14, '#ffffff', 2, 1);

  // Colossal runic war-hammer (right hand)
  px(ctx, 51, 24, '#17131c', 8, 28);
  px(ctx, 53, 28, '#6d4528', 4, 22);
  px(ctx, 48, 19, '#17131c', 14, 12);
  px(ctx, 50, 21, '#8c8896', 10, 8);
  px(ctx, 52, 23, '#54c8e8', 4, 4);

  scene.textures.addCanvas(key, canvas);
}

function createAncientGuardianSleepingTexture(scene) {
  const key = 'enemy_ancient_cave_guardian_sleeping';
  if (scene.textures.exists(key)) return;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Heavy ground shadow
  px(ctx, 10, 54, 'rgba(0,0,0,0.45)', 44, 6);

  // Slumped crouching legs
  px(ctx, 17, 46, '#17131c', 12, 10);
  px(ctx, 35, 46, '#17131c', 12, 10);
  px(ctx, 19, 48, '#464252', 8, 6);
  px(ctx, 37, 48, '#464252', 8, 6);

  // Slumped stone chest & dimmed rune core
  px(ctx, 12, 27, '#17131c', 40, 22);
  px(ctx, 14, 29, '#3e3a47', 36, 18);
  px(ctx, 18, 31, '#585366', 28, 11);
  px(ctx, 27, 33, '#172836', 10, 8);
  px(ctx, 29, 35, '#254a61', 6, 4);

  // Lowered crystal pauldrons
  px(ctx, 5, 24, '#17131c', 12, 14);
  px(ctx, 47, 24, '#17131c', 12, 14);
  px(ctx, 7, 26, '#234a5e', 8, 10);
  px(ctx, 49, 26, '#234a5e', 8, 10);

  // Bowed helmet with closed visor (no eye glow)
  px(ctx, 21, 16, '#17131c', 22, 15);
  px(ctx, 18, 13, '#2d5b70', 4, 6);
  px(ctx, 42, 13, '#2d5b70', 4, 6);
  px(ctx, 23, 18, '#534f61', 18, 11);
  px(ctx, 25, 23, '#110d17', 14, 4);
  px(ctx, 27, 25, '#2b2836', 4, 1);
  px(ctx, 33, 25, '#2b2836', 4, 1);

  // Hammer resting horizontally across floor
  px(ctx, 45, 45, '#17131c', 16, 10);
  px(ctx, 47, 47, '#64606e', 12, 6);
  px(ctx, 51, 48, '#285266', 4, 4);

  scene.textures.addCanvas(key, canvas);
}

export class CaveBoss extends Enemy {
  constructor(scene, x, y, target, options = {}) {
    super(scene, x, y, 'cave_guardian', target, {
      bossId: options.bossId || 'cave_guardian',
      onDefeat: options.onDefeat,
    });

    createAncientGuardianTexture(scene);
    createAncientGuardianSleepingTexture(scene);

    this.isSleepingBoss = gameState.isBossSleeping(this.bossId);
    this.hasAwakenedInScene = false;
    this.sleepPhase = 0;
    this.sleepHitNoticeCooldown = 0;

    this.setTexture('enemy_ancient_cave_guardian_sleeping');
    this.enemyName = 'Kadim Mağara Muhafızı';
    this.isBoss = true;
    this.onSummonMinion = options.onSummonMinion || null;

    const scaled = computeBossStats(
      gameState.knight.level,
      gameState.getTotalAttack(),
      gameState.getTotalDefense()
    );
    this.hp = scaled.maxHp;
    this.maxHp = scaled.maxHp;
    this.config = {
      ...this.config,
      name: this.enemyName,
      hp: scaled.maxHp,
      damage: scaled.baseDamage,
      speed: 40,
      aggroRange: 210,
      attackRange: 34,
      attackCooldown: 1150,
      xp: 200,
      gold: 150,
    };

    this.body.setSize(28, 18);
    this.body.setOffset(18, 38);

    // Hide small floating bar since CaveScene/GameHUD renders a dedicated Boss Health Bar
    if (this.hpBarBg) this.hpBarBg.setVisible(false);
    if (this.hpBarFill) this.hpBarFill.setVisible(false);
    if (this.bossLabel) {
      this.bossLabel.setText(this.enemyName);
      this.bossLabel.setVisible(false);
    }

    this.phase = 1;
    this.summonedPhase2Minion = false;
    this.aiState = 'chase'; // 'chase' | 'telegraph' | 'recover'
    this.stateTimer = 0;
    this.specialCooldown = 2600;
    this.pendingAttack = null;
    this.impactFx = null;
    this.patternIndex = 0;
    this.phaseTint = null;

    // Single reusable Graphics + warning Text for all boss special attacks (no per-frame allocations or Arc radius tweens)
    this.telegraphGraphics = scene.add.graphics().setDepth(8990);
    this.warnText = scene.add
      .text(x, y - 38, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#381212e6',
        padding: { x: 4, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10002)
      .setVisible(false);

    this.sleepText = scene.add
      .text(x + 12, y - 24, 'Z z z', {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#8fd7ff',
        backgroundColor: '#141013b8',
        padding: { x: 3, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10002)
      .setVisible(this.isSleepingBoss || !this.hasAwakenedInScene);

    scene.events.once('shutdown', () => this.cleanupTelegraphs(true));
  }

  getPhaseLabel() {
    if (this.phase === 3) return 'AŞAMA III — KADİM GAZAP';
    if (this.phase === 2) return 'AŞAMA II — KAYA YAĞMURU';
    return 'AŞAMA I — AĞIR DARBE';
  }

  cleanupTelegraphs(destroyOwned = false) {
    if (this.scene?.tweens) {
      this.scene.tweens.killTweensOf(this);
      if (this.telegraphGraphics) this.scene.tweens.killTweensOf(this.telegraphGraphics);
      if (this.warnText) this.scene.tweens.killTweensOf(this.warnText);
    }

    if (this.telegraphGraphics && this.telegraphGraphics.active) {
      this.telegraphGraphics.clear();
      if (destroyOwned) {
        this.telegraphGraphics.destroy();
        this.telegraphGraphics = null;
      }
    }

    if (this.warnText && this.warnText.active) {
      this.warnText.setVisible(false);
      if (destroyOwned) {
        this.warnText.destroy();
        this.warnText = null;
      }
    }

    if (this.sleepText && this.sleepText.active) {
      if (destroyOwned) {
        this.sleepText.destroy();
        this.sleepText = null;
      }
    }

    this.pendingAttack = null;
    this.impactFx = null;
  }

  playWakeUpSequence() {
    if (this.hasAwakenedInScene || this.isDead || !this.scene) return;
    this.hasAwakenedInScene = true;
    this.isSleepingBoss = false;
    this.aiState = 'waking';
    this.stateTimer = 1350;
    this.setVelocity(0, 0);

    if (this.sleepText && this.sleepText.active) {
      this.sleepText.setVisible(false);
    }

    this.setTexture('enemy_ancient_cave_guardian');
    this.setTint(0x9eeeff);

    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.shake(220, 0.007);
    }

    this.showPhaseAnnouncement('KADİM MAĞARA MUHAFIZI UYANDI!', '#7ae4ff');
    this.scene.events.emit('show-notice', {
      message: 'Kadim Mağara Muhafızı Uyandı!',
      subtitle: 'Kadim Güç savaşı başladı!',
      tone: 'warning',
      duration: 3000,
    });
  }

  syncPhaseFromHp() {
    const ratio = this.hp / Math.max(1, this.maxHp);
    const nextPhase = getBossPhaseForRatio(ratio);
    if (nextPhase <= this.phase) return;

    this.phase = nextPhase;
    if (this.phase === 2) {
      this.config.speed = 50;
      this.phaseTint = 0xffcf88;
      this.setTint(this.phaseTint);
      this.showPhaseAnnouncement('AŞAMA II — KAYA YAĞMURU!', '#ffcf70');
      if (!this.summonedPhase2Minion && this.onSummonMinion) {
        this.summonedPhase2Minion = true;
        this.onSummonMinion(this.x - 42, this.y + 18, 'bat');
      }
    } else if (this.phase === 3) {
      this.config.speed = 60;
      this.phaseTint = 0xff9494;
      this.setTint(this.phaseTint);
      this.showPhaseAnnouncement('AŞAMA III — KADİM GAZAP!', '#ff7070');
    }

    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.shake(180, 0.006);
    }
  }

  showPhaseAnnouncement(text, color) {
    if (!this.scene) return;
    const pop = this.scene.add
      .text(this.x, this.y - 42, text, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color,
        backgroundColor: '#141013eb',
        padding: { x: 5, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10002);

    this.scene.tweens.add({
      targets: pop,
      y: pop.y - 18,
      alpha: 0,
      duration: 1600,
      onComplete: () => {
        if (pop.active) pop.destroy();
      },
    });
  }

  takeHit(amount, attackerX, attackerY) {
    if (
      this.isSleepingBoss ||
      this.aiState === 'waking' ||
      !gameState.isBossAwake(this.bossId)
    ) {
      if (this.isSleepingBoss && this.sleepHitNoticeCooldown <= 0 && this.scene) {
        this.sleepHitNoticeCooldown = 1400;
        const pop = this.scene.add
          .text(this.x, this.y - 36, 'Kadim Muhafız derin uykuda...', {
            fontFamily: 'monospace',
            fontSize: '8px',
            fontStyle: 'bold',
            color: '#9fd8f5',
            backgroundColor: '#141013d9',
            padding: { x: 4, y: 2 },
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(10002);
        this.scene.tweens.add({
          targets: pop,
          y: pop.y - 12,
          alpha: 0,
          duration: 1100,
          onComplete: () => {
            if (pop.active) pop.destroy();
          },
        });
      }
      return false;
    }

    const hit = super.takeHit(amount, attackerX, attackerY);
    if (!hit) return false;

    if (this.aiState === 'telegraph' && this.body) {
      this.setVelocity(0, 0);
    }

    if (this.hpBarBg) this.hpBarBg.setVisible(false);
    if (this.hpBarFill) this.hpBarFill.setVisible(false);

    if (!this.isDead) {
      this.syncPhaseFromHp();
      this.scene.time.delayedCall(190, () => {
        if (!this.active || !this.scene || this.isDead) return;
        if (this.aiState === 'telegraph') {
          this.setTint(0xff6b6b);
        } else if (this.phaseTint) {
          this.setTint(this.phaseTint);
        } else {
          this.clearTint();
        }
      });
    }
    return true;
  }

  beginTelegraph(attackSpec, label, labelColor, labelBg, tintColor) {
    this.cleanupTelegraphs(false);
    this.aiState = 'telegraph';
    this.stateTimer = attackSpec.duration;
    this.setVelocity(0, 0);
    this.setTint(tintColor);

    this.pendingAttack = {
      ...attackSpec,
      elapsed: 0,
      damageApplied: false,
    };

    if (this.warnText && this.warnText.active) {
      this.warnText
        .setText(label)
        .setColor(labelColor)
        .setBackgroundColor(labelBg)
        .setPosition(this.x, this.y - 38)
        .setVisible(true);
    }

    this.renderTelegraph(this.pendingAttack, 0);
  }

  startGroundSlamTelegraph() {
    const windupMs = this.phase === 3 ? 820 : 980;
    this.beginTelegraph(
      {
        type: 'slam',
        cx: this.x,
        cy: this.y + 6,
        radius: 46,
        duration: windupMs,
      },
      '! AĞIR DARBE !',
      '#ffdf73',
      '#381212e6',
      0xff6b6b
    );
  }

  startRockfallTelegraph() {
    const baseTx = this.target ? this.target.x : this.x;
    const baseTy = this.target ? this.target.y : this.y + 40;
    const offsets = [
      { dx: 0, dy: 0 },
      { dx: -36, dy: 24 },
      { dx: 36, dy: -20 },
    ];
    const radius = 26;
    const zones = offsets.map((off) => ({
      x: Phaser.Math.Clamp(baseTx + off.dx, 352, 536),
      y: Phaser.Math.Clamp(baseTy + off.dy, 200, 316),
      radius,
    }));

    this.beginTelegraph(
      {
        type: 'rockfall',
        zones,
        duration: 1000,
      },
      '! KAYA YAĞMURU !',
      '#ffcf70',
      '#2e1d12e6',
      0xffb84d
    );
  }

  startChargeTelegraph() {
    const tx = this.target ? Phaser.Math.Clamp(this.target.x, 352, 536) : this.x;
    const ty = this.target ? Phaser.Math.Clamp(this.target.y, 200, 316) : this.y + 48;

    this.beginTelegraph(
      {
        type: 'charge',
        startX: this.x,
        startY: this.y,
        tx,
        ty,
        radius: 50,
        duration: 850,
      },
      '! HÜCUM !',
      '#ff9494',
      '#381212e6',
      0xff5252
    );
  }

  renderTelegraph(atk, progress) {
    const g = this.telegraphGraphics;
    if (!g || !g.active || !atk) return;

    g.clear();
    const t = Phaser.Math.Clamp(progress, 0, 1);

    if (atk.type === 'slam') {
      const fillColor = t > 0.7 ? 0xff2e2e : 0xff6b35;
      g.fillStyle(fillColor, 0.16 + t * 0.16);
      g.fillCircle(atk.cx, atk.cy, atk.radius);
      g.lineStyle(2, t > 0.7 ? 0xffdf73 : 0xffa64d, 0.95);
      g.strokeCircle(atk.cx, atk.cy, atk.radius);

      const innerRadius = Math.max(4, 4 + (atk.radius - 4) * t);
      g.fillStyle(0xff4d4d, 0.35 + t * 0.25);
      g.fillCircle(atk.cx, atk.cy, innerRadius);
    } else if (atk.type === 'rockfall') {
      for (const z of atk.zones) {
        g.fillStyle(0x9b4fd4, 0.16 + t * 0.18);
        g.fillCircle(z.x, z.y, z.radius);
        g.lineStyle(2, t > 0.7 ? 0xffdf73 : 0xe5b8ff, 0.95);
        g.strokeCircle(z.x, z.y, z.radius);

        const innerRadius = Math.max(3, 3 + (z.radius - 3) * t);
        g.fillStyle(0xe5b8ff, 0.32 + t * 0.25);
        g.fillCircle(z.x, z.y, innerRadius);
      }
    } else if (atk.type === 'charge') {
      g.lineStyle(3, 0xff5252, 0.65 + t * 0.3);
      g.beginPath();
      g.moveTo(atk.startX, atk.startY);
      g.lineTo(atk.tx, atk.ty);
      g.strokePath();

      g.fillStyle(0xff3b3b, 0.16 + t * 0.18);
      g.fillCircle(atk.tx, atk.ty, atk.radius);
      g.lineStyle(2, 0xff8080, 0.95);
      g.strokeCircle(atk.tx, atk.ty, atk.radius);

      const innerRadius = Math.max(4, 4 + (atk.radius - 4) * t);
      g.fillStyle(0xff5252, 0.32 + t * 0.24);
      g.fillCircle(atk.tx, atk.ty, innerRadius);
    }
  }

  renderImpactFx(fx) {
    const g = this.telegraphGraphics;
    if (!g || !g.active || !fx) return;

    g.clear();
    const progress = Phaser.Math.Clamp(fx.elapsed / fx.duration, 0, 1);
    const alpha = Math.max(0, (1 - progress) * 0.55);
    const scale = 1 + progress * 0.18;

    if (fx.type === 'slam' || fx.type === 'charge') {
      const color = fx.type === 'charge' ? 0xff5252 : 0xffa64d;
      g.fillStyle(color, alpha);
      g.fillCircle(fx.x, fx.y, fx.radius * scale);
      g.lineStyle(2, 0xffdf73, alpha * 1.3);
      g.strokeCircle(fx.x, fx.y, fx.radius * scale);
    } else if (fx.type === 'rockfall') {
      for (const z of fx.zones) {
        g.fillStyle(0xc77dff, alpha);
        g.fillCircle(z.x, z.y, z.radius * scale);
        g.lineStyle(2, 0xf2d6ff, alpha * 1.3);
        g.strokeCircle(z.x, z.y, z.radius * scale);
      }
    }
  }

  executePendingAttack() {
    const atk = this.pendingAttack;
    if (!atk || atk.damageApplied || !this.active || this.isDead) {
      this.cleanupTelegraphs(false);
      return;
    }

    // Lock single-damage guarantee before cleanup
    atk.damageApplied = true;
    this.pendingAttack = null;

    if (this.warnText && this.warnText.active) {
      this.warnText.setVisible(false);
    }
    if (this.telegraphGraphics && this.telegraphGraphics.active) {
      this.telegraphGraphics.clear();
    }

    if (this.phaseTint) {
      this.setTint(this.phaseTint);
    } else {
      this.clearTint();
    }

    const dealAvoidableHit = (hit, dmgMult, dodgeLabel) => {
      if (hit && this.target && this.target.active) {
        const dmg = Math.round(this.config.damage * dmgMult);
        this.target.takeDamage(dmg);
      } else if (this.target && dodgeLabel) {
        const pop = this.scene.add
          .text(this.target.x, this.target.y - 22, dodgeLabel, {
            fontFamily: 'monospace',
            fontSize: '8px',
            fontStyle: 'bold',
            color: '#a8e6cf',
            backgroundColor: '#141013cc',
            padding: { x: 3, y: 1 },
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(10002);
        this.scene.tweens.add({
          targets: pop,
          y: pop.y - 12,
          alpha: 0,
          duration: 650,
          onComplete: () => {
            if (pop.active) pop.destroy();
          },
        });
      }
    };

    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.shake(170, 0.008);
    }

    if (atk.type === 'slam') {
      this.impactFx = {
        type: 'slam',
        x: atk.cx,
        y: atk.cy,
        radius: atk.radius,
        elapsed: 0,
        duration: 280,
      };
      const dist = this.target
        ? Phaser.Math.Distance.Between(atk.cx, atk.cy, this.target.x, this.target.y)
        : Infinity;
      dealAvoidableHit(dist <= atk.radius, 1.25, 'KAÇILDI!');
    } else if (atk.type === 'rockfall') {
      this.impactFx = {
        type: 'rockfall',
        zones: atk.zones,
        elapsed: 0,
        duration: 300,
      };
      let hitAny = false;
      for (const z of atk.zones) {
        if (
          this.target &&
          Phaser.Math.Distance.Between(z.x, z.y, this.target.x, this.target.y) <=
            z.radius
        ) {
          hitAny = true;
        }
      }
      dealAvoidableHit(hitAny, 1.1, 'KAÇILDI!');
    } else if (atk.type === 'charge') {
      this.setPosition(atk.tx, atk.ty);
      this.impactFx = {
        type: 'charge',
        x: atk.tx,
        y: atk.ty,
        radius: atk.radius,
        elapsed: 0,
        duration: 300,
      };
      const dist = this.target
        ? Phaser.Math.Distance.Between(atk.tx, atk.ty, this.target.x, this.target.y)
        : Infinity;
      dealAvoidableHit(dist <= atk.radius, 1.35, 'SAVUŞTURULDU!');
    }

    if (this.impactFx) {
      this.renderImpactFx(this.impactFx);
    }

    this.aiState = 'recover';
    this.stateTimer = this.phase === 3 ? 950 : 1100;
    this.specialCooldown =
      this.phase === 3 ? 2500 : this.phase === 2 ? 3200 : 3800;
  }

  updateEnemy(delta) {
    if (!this.active || this.isDead) return;
    const dt = Number.isFinite(delta) && delta > 0 ? delta : 16;

    this.sleepHitNoticeCooldown = Math.max(0, this.sleepHitNoticeCooldown - dt);
    this.isSleepingBoss = gameState.isBossSleeping(this.bossId);

    if (this.isSleepingBoss) {
      this.setVelocity(0, 0);
      if (this.texture?.key !== 'enemy_ancient_cave_guardian_sleeping') {
        this.setTexture('enemy_ancient_cave_guardian_sleeping');
      }
      this.sleepPhase += dt * 0.003;
      if (this.sleepText && this.sleepText.active) {
        this.sleepText
          .setPosition(this.x + 12, this.y - 24 + Math.sin(this.sleepPhase) * 2.5)
          .setVisible(true);
      }
      this.setDepth(this.y);
      return;
    }

    if (!this.hasAwakenedInScene) {
      this.setVelocity(0, 0);
      if (this.sleepText && this.sleepText.active) {
        this.sleepPhase += dt * 0.003;
        this.sleepText
          .setPosition(this.x + 12, this.y - 24 + Math.sin(this.sleepPhase) * 2.5)
          .setVisible(true);
      }
      if (this.target && this.target.active) {
        const dWake = Phaser.Math.Distance.Between(
          this.x,
          this.y,
          this.target.x,
          this.target.y
        );
        if (dWake <= 210) {
          this.playWakeUpSequence();
        }
      }
      this.setDepth(this.y);
      return;
    }

    if (this.aiState === 'waking') {
      this.setVelocity(0, 0);
      this.stateTimer -= dt;
      const g = this.telegraphGraphics;
      if (g && g.active) {
        const progress = Phaser.Math.Clamp(1 - this.stateTimer / 1350, 0, 1);
        g.clear();
        g.lineStyle(2, 0x7ae4ff, 0.9 * (1 - progress * 0.35));
        g.strokeCircle(this.x, this.y + 4, 16 + progress * 34);
        g.fillStyle(0x54c8e8, 0.22 * (1 - progress * 0.5));
        g.fillCircle(this.x, this.y + 4, 14 + progress * 22);
      }
      if (this.stateTimer <= 0) {
        if (g && g.active) g.clear();
        if (this.phaseTint) this.setTint(this.phaseTint);
        else this.clearTint();
        this.aiState = 'chase';
      }
      this.setDepth(this.y);
      return;
    }

    if (this.impactFx) {
      this.impactFx.elapsed += dt;
      if (this.impactFx.elapsed >= this.impactFx.duration) {
        this.impactFx = null;
        if (this.telegraphGraphics && this.telegraphGraphics.active && !this.pendingAttack) {
          this.telegraphGraphics.clear();
        }
      } else {
        this.renderImpactFx(this.impactFx);
      }
    }

    if (this.aiState === 'telegraph') {
      this.setVelocity(0, 0);
      this.stateTimer -= dt;

      if (this.pendingAttack) {
        this.pendingAttack.elapsed += dt;
        const progress =
          this.pendingAttack.elapsed / Math.max(1, this.pendingAttack.duration);
        this.renderTelegraph(this.pendingAttack, progress);
      }

      if (this.warnText && this.warnText.active) {
        this.warnText.setPosition(this.x, this.y - 38);
      }

      if (this.stateTimer <= 0) {
        this.executePendingAttack();
      }
      this.setDepth(this.y);
      return;
    }

    if (this.aiState === 'recover') {
      this.setVelocity(0, 0);
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.aiState = 'chase';
      }
      this.setDepth(this.y);
      return;
    }

    // Chase & basic melee via Enemy base class
    super.updateEnemy(dt);

    if (!this.target || !this.target.active || this.isHurt) return;
    const distance = Phaser.Math.Distance.Between(
      this.x,
      this.y,
      this.target.x,
      this.target.y
    );

    if (distance <= this.config.aggroRange) {
      this.specialCooldown = Math.max(0, this.specialCooldown - dt);
      if (this.specialCooldown <= 0) {
        if (this.phase === 1 && distance <= 105) {
          this.startGroundSlamTelegraph();
        } else if (this.phase === 2) {
          this.patternIndex = (this.patternIndex + 1) % 2;
          if (this.patternIndex === 0) {
            this.startRockfallTelegraph();
          } else {
            this.startGroundSlamTelegraph();
          }
        } else if (this.phase === 3) {
          this.patternIndex = (this.patternIndex + 1) % 3;
          if (this.patternIndex === 0) {
            this.startChargeTelegraph();
          } else if (this.patternIndex === 1) {
            this.startRockfallTelegraph();
          } else {
            this.startGroundSlamTelegraph();
          }
        }
      }
    }
  }

  die() {
    if (this.isSleepingBoss || !gameState.isBossAwake(this.bossId)) {
      return;
    }
    this.cleanupTelegraphs(true);
    musicManager.triggerVictoryFanfare(9000);
    super.die();
  }
}

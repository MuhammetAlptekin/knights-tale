import Phaser from 'phaser';
import { Enemy } from './entity.js';
import { gameState } from '../systems/GameState.js';
import { soundFX } from '../systems/SoundFX.js';
import { musicManager } from '../systems/MusicManager.js';
import {
  computeFinalBossStats,
  getBossPhaseForRatio,
} from '../systems/BossBalance.js';

function px(ctx, x, y, color, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}

function drawOverlordFrame(ctx, ox, frame) {
  // 80x80 per frame, 10 frames:
  // 0-1: idle, 2-3: walk, 4: windup, 5: attack, 6: charge, 7: hurt, 8-9: death
  if (frame === 8 || frame === 9) {
    const collapseY = frame === 8 ? 44 : 56;
    px(ctx, ox + 12, 66, 'rgba(0,0,0,0.45)', 56, 8);
    px(ctx, ox + 16, collapseY, '#0d0517', 48, frame === 8 ? 22 : 12);
    px(ctx, ox + 20, collapseY + 3, '#2e164a', 40, frame === 8 ? 14 : 7);
    px(ctx, ox + 32, collapseY + 4, '#a855f7', 16, frame === 8 ? 6 : 3);
    if (frame === 8) {
      px(ctx, ox + 26, collapseY - 6, '#e9d5ff', 6, 4);
      px(ctx, ox + 48, collapseY - 6, '#e9d5ff', 6, 4);
    }
    return;
  }

  // Heavy shadow
  px(ctx, ox + 14, 68, 'rgba(0,0,0,0.48)', 52, 8);

  const bob = frame === 1 || frame === 3 ? -1 : frame === 4 ? -2 : 0;
  const lean = frame === 5 ? 4 : frame === 6 ? 6 : frame === 7 ? -3 : 0;
  const cx = 40 + lean;
  const cy = 40 + bob;

  const armorDark = frame === 7 ? '#7d2846' : '#160b24';
  const armorMid = frame === 7 ? '#bf5679' : '#2e1847';
  const armorLight = frame === 7 ? '#ff9ebb' : '#4f2c75';
  const energyGlow = frame === 4 || frame === 5 || frame === 6 ? '#f0abfc' : '#a855f7';

  // Flowing dark void cloak behind boss
  const cloakWave = frame === 2 || frame === 6 ? 3 : 0;
  px(ctx, ox + cx - 22 - cloakWave, cy - 8, '#090312', 44 + cloakWave * 2, 34);
  px(ctx, ox + cx - 19 - cloakWave, cy - 4, '#1f0b36', 38 + cloakWave * 2, 28);

  // Heavy armored legs
  const legL = frame === 2 ? -3 : frame === 3 ? 2 : 0;
  const legR = -legL;
  px(ctx, ox + cx - 14 + legL, cy + 12, '#0b0412', 11, 16);
  px(ctx, ox + cx + 3 + legR, cy + 12, '#0b0412', 11, 16);
  px(ctx, ox + cx - 12 + legL, cy + 14, armorMid, 7, 12);
  px(ctx, ox + cx + 5 + legR, cy + 14, armorMid, 7, 12);

  // Broad colossal chest plate & void core
  px(ctx, ox + cx - 19, cy - 12, '#0b0412', 38, 28);
  px(ctx, ox + cx - 17, cy - 10, armorDark, 34, 24);
  px(ctx, ox + cx - 13, cy - 8, armorMid, 26, 16);
  px(ctx, ox + cx - 6, cy - 6, '#120521', 12, 12);
  px(ctx, ox + cx - 4, cy - 4, energyGlow, 8, 8);
  px(ctx, ox + cx - 2, cy - 2, '#ffffff', 4, 4);

  // Towering spiked shoulder pauldrons
  px(ctx, ox + cx - 29, cy - 16, '#0b0412', 14, 18);
  px(ctx, ox + cx + 15, cy - 16, '#0b0412', 14, 18);
  px(ctx, ox + cx - 27, cy - 14, armorLight, 10, 14);
  px(ctx, ox + cx + 17, cy - 14, armorLight, 10, 14);
  px(ctx, ox + cx - 26, cy - 23, '#0b0412', 6, 9);
  px(ctx, ox + cx + 20, cy - 23, '#0b0412', 6, 9);
  px(ctx, ox + cx - 25, cy - 21, energyGlow, 4, 6);
  px(ctx, ox + cx + 21, cy - 21, energyGlow, 4, 6);

  // Crowned horned sovereign helmet
  const hy = cy - 28;
  px(ctx, ox + cx - 12, hy, '#0b0412', 24, 18);
  px(ctx, ox + cx - 18, hy - 7, '#0b0412', 7, 11);
  px(ctx, ox + cx + 11, hy - 7, '#0b0412', 7, 11);
  px(ctx, ox + cx - 16, hy - 5, '#7c3aed', 4, 8);
  px(ctx, ox + cx + 12, hy - 5, '#7c3aed', 4, 8);
  px(ctx, ox + cx - 10, hy + 2, armorMid, 20, 14);
  px(ctx, ox + cx - 8, hy + 7, '#07020d', 16, 6);
  px(ctx, ox + cx - 6, hy + 9, '#e879f9', 4, 2);
  px(ctx, ox + cx + 2, hy + 9, '#e879f9', 4, 2);
  px(ctx, ox + cx - 5, hy + 9, '#ffffff', 2, 1);
  px(ctx, ox + cx + 3, hy + 9, '#ffffff', 2, 1);

  // Colossal Dark Void Greatsword / Runic Staff
  if (frame === 4) {
    // Raised high during windup
    px(ctx, ox + cx + 18, cy - 34, '#0b0412', 9, 30);
    px(ctx, ox + cx + 20, cy - 32, '#a855f7', 5, 26);
    px(ctx, ox + cx + 21, cy - 30, '#ffffff', 2, 20);
  } else if (frame === 5 || frame === 6) {
    // Sweeping forward strike
    px(ctx, ox + cx + 12, cy - 4, '#0b0412', 24, 10);
    px(ctx, ox + cx + 14, cy - 2, '#c084fc', 20, 6);
    px(ctx, ox + cx + 16, cy, '#ffffff', 16, 2);
  } else {
    px(ctx, ox + cx + 20, cy - 12, '#0b0412', 8, 36);
    px(ctx, ox + cx + 22, cy - 10, '#6c2bd9', 4, 30);
    px(ctx, ox + cx + 23, cy - 8, '#e9d5ff', 2, 24);
  }
}

function ensureDarkOverlordAssets(scene) {
  const texKey = 'enemy_dark_overlord_sheet';
  if (!scene.textures.exists(texKey)) {
    const fw = 80;
    const fh = 80;
    const frames = 10;
    const canvas = document.createElement('canvas');
    canvas.width = fw * frames;
    canvas.height = fh;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < frames; f++) {
      drawOverlordFrame(ctx, f * fw, f);
    }
    scene.textures.addCanvas(texKey, canvas);
    const tex = scene.textures.get(texKey);
    for (let i = 0; i < frames; i++) {
      tex.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  if (!scene.anims.exists('dark_overlord-idle')) {
    const defs = [
      { key: 'dark_overlord-idle', frames: [0, 1], rate: 3, repeat: -1 },
      { key: 'dark_overlord-walk', frames: [2, 3], rate: 6, repeat: -1 },
      { key: 'dark_overlord-windup', frames: [4], rate: 4, repeat: 0 },
      { key: 'dark_overlord-attack', frames: [5, 0], rate: 9, repeat: 0 },
      { key: 'dark_overlord-charge', frames: [6], rate: 6, repeat: -1 },
      { key: 'dark_overlord-hurt', frames: [7], rate: 6, repeat: 0 },
      { key: 'dark_overlord-death', frames: [8, 9], rate: 3, repeat: 0 },
    ];
    for (const def of defs) {
      scene.anims.create({
        key: def.key,
        frames: def.frames.map((f) => ({ key: texKey, frame: f })),
        frameRate: def.rate,
        repeat: def.repeat,
      });
    }
  }
}

export class DarkOverlordBoss extends Enemy {
  constructor(scene, x, y, target, options = {}) {
    super(scene, x, y, 'dark_overlord', target, {
      bossId: options.bossId || 'dark_overlord',
      onDefeat: options.onDefeat,
    });

    ensureDarkOverlordAssets(scene);
    this.setTexture('enemy_dark_overlord_sheet', 0);
    this.play('dark_overlord-idle');

    this.enemyName = 'Karanlığın Hükümdarı';
    this.isBoss = true;
    this.isFinalBoss = true;
    this.arenaBounds = options.arenaBounds || { x1: 184, x2: 648, y1: 64, y2: 248 };
    this.onDeathComplete = options.onDeathComplete || null;

    this.hasAwakenedInScene = false;
    this.isSleepingBoss = false;

    const scaled = computeFinalBossStats(
      gameState.knight.level,
      gameState.getTotalAttack(),
      gameState.getTotalDefense()
    );
    this.hp = scaled.maxHp;
    this.maxHp = scaled.maxHp;
    this.defense = 8;
    this.config = {
      ...this.config,
      name: this.enemyName,
      hp: scaled.maxHp,
      damage: scaled.baseDamage,
      speed: 46,
      aggroRange: 300,
      attackRange: 40,
      attackCooldown: 1100,
      xp: 500,
      gold: 300,
    };

    this.body.setSize(34, 22);
    this.body.setOffset(23, 52);

    if (this.hpBarBg) this.hpBarBg.setVisible(false);
    if (this.hpBarFill) this.hpBarFill.setVisible(false);
    if (this.bossLabel) this.bossLabel.setVisible(false);

    this.phase = 1;
    this.aiState = 'dormant'; // 'dormant' | 'waking' | 'chase' | 'telegraph' | 'recover' | 'dying'
    this.stateTimer = 0;
    this.specialCooldown = 2200;
    this.pendingAttack = null;
    this.impactFx = null;
    this.patternIndex = 0;
    this.phaseTint = null;
    this.deathTimer = 0;
    this.deathDoneEmitted = false;

    // Single reusable Graphics + warning Text for all telegraphs & impact effects (zero per-frame allocations)
    this.telegraphGraphics = scene.add.graphics().setDepth(8990);
    this.warnText = scene.add
      .text(x, y - 46, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f5d782',
        backgroundColor: '#280d3de6',
        padding: { x: 5, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10002)
      .setVisible(false);

    scene.events.once('shutdown', () => this.cleanupTelegraphs(true));
  }

  getPhaseLabel() {
    if (this.phase === 3) return 'AŞAMA III — SON KARANLIK';
    if (this.phase === 2) return 'AŞAMA II — HİÇLİK FIRTINASI';
    return 'AŞAMA I — KARANLIK HÜKÜM';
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
    this.pendingAttack = null;
    this.impactFx = null;
  }

  playBossAnim(key, ignoreIfPlaying = true) {
    if (!this.active || !this.scene?.anims) return;
    if (this.scene.anims.exists(key)) {
      this.play(key, ignoreIfPlaying);
    }
  }

  awakenBoss() {
    if (this.hasAwakenedInScene || this.isDead || !this.scene) return;
    this.hasAwakenedInScene = true;
    this.aiState = 'waking';
    this.stateTimer = 1400;
    this.setVelocity(0, 0);
    this.setTint(0xd8b4fe);
    soundFX.playBossRoar();
    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.shake(260, 0.008);
    }
    this.showAnnouncement('KARANLIĞIN HÜKÜMDARI!', '#e9d5ff');
    this.scene.events.emit('show-notice', {
      message: 'FİNAL BOSS: KARANLIĞIN HÜKÜMDARI',
      subtitle: 'Üç aşamalı kadim savaş başladı!',
      tone: 'warning',
      duration: 3200,
    });
  }

  showAnnouncement(text, color = '#e9d5ff') {
    if (!this.scene) return;
    const pop = this.scene.add
      .text(this.x, this.y - 50, text, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color,
        backgroundColor: '#140822eb',
        padding: { x: 6, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10002);
    this.scene.tweens.add({
      targets: pop,
      y: pop.y - 20,
      alpha: 0,
      duration: 1650,
      onComplete: () => {
        if (pop.active) pop.destroy();
      },
    });
  }

  syncPhaseFromHp() {
    const ratio = this.hp / Math.max(1, this.maxHp);
    const nextPhase = getBossPhaseForRatio(ratio);
    if (nextPhase <= this.phase) return;

    this.phase = nextPhase;
    if (this.phase === 2) {
      this.config.speed = 58;
      this.phaseTint = 0xd9a8ff;
      this.setTint(this.phaseTint);
      this.showAnnouncement('AŞAMA II — HİÇLİK FIRTINASI!', '#d8b4fe');
    } else if (this.phase === 3) {
      this.config.speed = 68;
      this.phaseTint = 0xff94b8;
      this.setTint(this.phaseTint);
      this.showAnnouncement('AŞAMA III — SON KARANLIK!', '#ff80a8');
    }

    soundFX.playBossRoar();
    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.shake(220, 0.008);
    }
  }

  takeHit(amount, attackerX, attackerY) {
    if (!this.hasAwakenedInScene || this.aiState === 'waking' || this.aiState === 'dying' || this.isDead) {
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
      this.playBossAnim('dark_overlord-hurt', false);
      this.syncPhaseFromHp();
      this.scene.time.delayedCall(185, () => {
        if (!this.active || !this.scene || this.isDead) return;
        if (this.aiState === 'telegraph') {
          this.setTint(0xd946ef);
        } else if (this.phaseTint) {
          this.setTint(this.phaseTint);
        } else {
          this.clearTint();
        }
      });
    }
    return hit;
  }

  die() {
    if (this.isDead) return;
    this.isDead = true;
    this.aiState = 'dying';
    this.deathTimer = 2200;
    this.deathDoneEmitted = false;
    this.cleanupTelegraphs(false);
    this.setVelocity(0, 0);
    if (this.body) {
      this.body.enable = false;
    }
    this.clearTint();
    this.playBossAnim('dark_overlord-death', false);
    soundFX.playBossRoar();
    musicManager.triggerVictoryFanfare(10500);

    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.shake(380, 0.01);
    }

    gameState.addXp(this.config.xp);
    gameState.knight.gold += this.config.gold;
    gameState.markFinalBossDefeated();
    if (this.onDefeat) {
      this.onDefeat(this);
    }

    this.showAnnouncement('KARANLIĞIN HÜKÜMDARI YENİLDİ!', '#ffdf73');
  }

  beginTelegraph(attackSpec, label, labelColor, labelBg, tintColor) {
    this.cleanupTelegraphs(false);
    this.aiState = 'telegraph';
    this.stateTimer = attackSpec.duration;
    this.setVelocity(0, 0);
    this.setTint(tintColor);
    this.playBossAnim('dark_overlord-windup', false);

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
        .setPosition(this.x, this.y - 48)
        .setVisible(true);
    }

    this.renderTelegraph(this.pendingAttack, 0);
  }

  clampToArena(pxVal, pyVal) {
    return {
      x: Phaser.Math.Clamp(pxVal, this.arenaBounds.x1, this.arenaBounds.x2),
      y: Phaser.Math.Clamp(pyVal, this.arenaBounds.y1, this.arenaBounds.y2),
    };
  }

  startVoidCleaveTelegraph() {
    this.beginTelegraph(
      {
        type: 'cleave',
        cx: this.x,
        cy: this.y + 8,
        radius: 56,
        duration: this.phase === 3 ? 820 : 950,
      },
      '! KARANLIK YARIK !',
      '#e9d5ff',
      '#280d3de6',
      0xc084fc
    );
  }

  startVoidBarrageTelegraph() {
    const tPos = this.target ? { x: this.target.x, y: this.target.y } : { x: this.x, y: this.y + 60 };
    this.beginTelegraph(
      {
        type: 'barrage',
        sx: this.x,
        sy: this.y,
        tx: tPos.x,
        ty: tPos.y,
        duration: 780,
      },
      '! HİÇLİK SALVOSU !',
      '#f0abfc',
      '#280d3de6',
      0xd946ef
    );
  }

  startShadowChargeTelegraph() {
    const rawTx = this.target ? this.target.x : this.x;
    const rawTy = this.target ? this.target.y : this.y + 56;
    const clamped = this.clampToArena(rawTx, rawTy);
    this.beginTelegraph(
      {
        type: 'charge',
        startX: this.x,
        startY: this.y,
        tx: clamped.x,
        ty: clamped.y,
        radius: 52,
        duration: 850,
      },
      '! GÖLGE HÜCUMU !',
      '#ff94b8',
      '#380d22e6',
      0xf43f5e
    );
  }

  startVoidEruptionTelegraph() {
    const zones = [];
    const baseTarget = this.target || { x: this.x, y: this.y + 50 };
    const offsets = [
      { dx: 0, dy: 0 },
      { dx: -44, dy: 26 },
      { dx: 44, dy: 26 },
    ];
    for (const off of offsets) {
      const c = this.clampToArena(baseTarget.x + off.dx, baseTarget.y + off.dy);
      zones.push({ x: c.x, y: c.y, radius: 28 });
    }
    const guards = this.scene?.companionGuards || [];
    for (const g of guards) {
      if (g && g.active && !g.isRecovering && zones.length < 5) {
        const c = this.clampToArena(g.x, g.y);
        zones.push({ x: c.x, y: c.y, radius: 26 });
        break;
      }
    }

    this.beginTelegraph(
      {
        type: 'eruption',
        zones,
        duration: 980,
      },
      '! HİÇLİK PATLAMASI !',
      '#f0abfc',
      '#280d3de6',
      0xa855f7
    );
  }

  startVoidNovaTelegraph() {
    this.beginTelegraph(
      {
        type: 'nova',
        cx: this.x,
        cy: this.y + 6,
        radius: 50,
        duration: 900,
      },
      '! KARANLIK NOVA !',
      '#ffdf73',
      '#280d3de6',
      0xe879f9
    );
  }

  startCataclysmTelegraph() {
    const zones = [];
    const radius = 34;
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6;
      const c = this.clampToArena(this.x + Math.cos(ang) * 78, this.y + Math.sin(ang) * 68);
      zones.push({ x: c.x, y: c.y, radius });
    }
    this.beginTelegraph(
      {
        type: 'cataclysm',
        cx: this.x,
        cy: this.y + 6,
        innerRadius: 46,
        zones,
        duration: 1250,
      },
      '! KARANLIĞIN KIYAMETİ !',
      '#ff80a8',
      '#3b0722f0',
      0xff3366
    );
  }

  renderTelegraph(atk, progress) {
    const g = this.telegraphGraphics;
    if (!g || !g.active || !atk) return;

    g.clear();
    const t = Phaser.Math.Clamp(progress, 0, 1);

    if (atk.type === 'cleave' || atk.type === 'nova') {
      g.fillStyle(0x9333ea, 0.16 + t * 0.2);
      g.fillCircle(atk.cx, atk.cy, atk.radius);
      g.lineStyle(2, t > 0.7 ? 0xffdf73 : 0xe9d5ff, 0.95);
      g.strokeCircle(atk.cx, atk.cy, atk.radius);
      const innerR = Math.max(4, 4 + (atk.radius - 4) * t);
      g.fillStyle(0xd946ef, 0.3 + t * 0.25);
      g.fillCircle(atk.cx, atk.cy, innerR);
    } else if (atk.type === 'barrage') {
      const ang = Phaser.Math.Angle.Between(atk.sx, atk.sy, atk.tx, atk.ty);
      for (const off of [-0.28, 0, 0.28]) {
        g.lineStyle(2, 0xe879f9, 0.45 + t * 0.5);
        g.beginPath();
        g.moveTo(atk.sx, atk.sy);
        g.lineTo(atk.sx + Math.cos(ang + off) * 180, atk.sy + Math.sin(ang + off) * 180);
        g.strokePath();
      }
    } else if (atk.type === 'charge') {
      g.lineStyle(3, 0xf43f5e, 0.65 + t * 0.3);
      g.beginPath();
      g.moveTo(atk.startX, atk.startY);
      g.lineTo(atk.tx, atk.ty);
      g.strokePath();
      g.fillStyle(0xf43f5e, 0.16 + t * 0.18);
      g.fillCircle(atk.tx, atk.ty, atk.radius);
      g.lineStyle(2, 0xff94b8, 0.95);
      g.strokeCircle(atk.tx, atk.ty, atk.radius);
      g.fillStyle(0xf43f5e, 0.32 + t * 0.24);
      g.fillCircle(atk.tx, atk.ty, Math.max(4, 4 + (atk.radius - 4) * t));
    } else if (atk.type === 'eruption') {
      for (const z of atk.zones) {
        g.fillStyle(0x7c3aed, 0.16 + t * 0.18);
        g.fillCircle(z.x, z.y, z.radius);
        g.lineStyle(2, t > 0.7 ? 0xffdf73 : 0xd8b4fe, 0.95);
        g.strokeCircle(z.x, z.y, z.radius);
        g.fillStyle(0xc084fc, 0.3 + t * 0.25);
        g.fillCircle(z.x, z.y, Math.max(3, 3 + (z.radius - 3) * t));
      }
    } else if (atk.type === 'cataclysm') {
      g.fillStyle(0xf43f5e, 0.18 + t * 0.2);
      g.fillCircle(atk.cx, atk.cy, atk.innerRadius);
      g.lineStyle(2, 0xffdf73, 0.95);
      g.strokeCircle(atk.cx, atk.cy, atk.innerRadius);
      for (const z of atk.zones) {
        g.fillStyle(0x9333ea, 0.18 + t * 0.2);
        g.fillCircle(z.x, z.y, z.radius);
        g.lineStyle(2, t > 0.75 ? 0xffdf73 : 0xf0abfc, 0.95);
        g.strokeCircle(z.x, z.y, z.radius);
        g.fillStyle(0xf43f5e, 0.3 + t * 0.28);
        g.fillCircle(z.x, z.y, Math.max(4, 4 + (z.radius - 4) * t));
      }
    }
  }

  renderImpactFx(fx) {
    const g = this.telegraphGraphics;
    if (!g || !g.active || !fx) return;

    g.clear();
    const progress = Phaser.Math.Clamp(fx.elapsed / fx.duration, 0, 1);
    const alpha = Math.max(0, (1 - progress) * 0.6);
    const scale = 1 + progress * 0.2;

    if (fx.type === 'cleave' || fx.type === 'charge' || fx.type === 'nova') {
      const color = fx.type === 'charge' ? 0xf43f5e : 0xc084fc;
      g.fillStyle(color, alpha);
      g.fillCircle(fx.x, fx.y, fx.radius * scale);
      g.lineStyle(2, 0xf5d782, alpha * 1.25);
      g.strokeCircle(fx.x, fx.y, fx.radius * scale);
    } else if (fx.type === 'eruption' || fx.type === 'cataclysm') {
      if (fx.innerRadius) {
        g.fillStyle(0xf43f5e, alpha);
        g.fillCircle(fx.cx, fx.cy, fx.innerRadius * scale);
      }
      for (const z of fx.zones) {
        g.fillStyle(0xa855f7, alpha);
        g.fillCircle(z.x, z.y, z.radius * scale);
        g.lineStyle(2, 0xf5d782, alpha * 1.25);
        g.strokeCircle(z.x, z.y, z.radius * scale);
      }
    }
  }

  applyAreaDamage(checkHitFn, dmgMult, dodgeLabel) {
    const dmg = Math.round(this.config.damage * dmgMult);
    const hitKnight =
      this.target &&
      this.target.active &&
      checkHitFn(this.target.x, this.target.y);

    if (hitKnight) {
      this.target.takeDamage(dmg, this.x, this.y);
    } else if (this.target && dodgeLabel && this.scene) {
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
        duration: 620,
        onComplete: () => {
          if (pop.active) pop.destroy();
        },
      });
    }

    const guards = this.scene?.companionGuards || [];
    for (const guard of guards) {
      if (!guard || !guard.active || guard.isRecovering) continue;
      if (checkHitFn(guard.x, guard.y)) {
        guard.takeDamage(Math.round(dmg * 0.7), this.x, this.y);
      }
    }
  }

  executePendingAttack() {
    const atk = this.pendingAttack;
    if (!atk || atk.damageApplied || !this.active || this.isDead) {
      this.cleanupTelegraphs(false);
      return;
    }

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

    this.playBossAnim('dark_overlord-attack', false);
    if (this.scene?.cameras?.main) {
      this.scene.cameras.main.shake(190, 0.008);
    }

    if (atk.type === 'cleave') {
      this.impactFx = { type: 'cleave', x: atk.cx, y: atk.cy, radius: atk.radius, elapsed: 0, duration: 280 };
      this.applyAreaDamage(
        (pxVal, pyVal) => Phaser.Math.Distance.Between(atk.cx, atk.cy, pxVal, pyVal) <= atk.radius,
        1.25,
        'KAÇILDI!'
      );
    } else if (atk.type === 'barrage') {
      const ang = Phaser.Math.Angle.Between(atk.sx, atk.sy, atk.tx, atk.ty);
      if (this.scene?.projectileSystem) {
        for (const off of [-0.28, 0, 0.28]) {
          const a = ang + off;
          this.scene.projectileSystem.fire({
            x: this.x,
            y: this.y - 6,
            targetX: this.x + Math.cos(a) * 160,
            targetY: this.y + Math.sin(a) * 160,
            speed: 145,
            damage: Math.round(this.config.damage * 0.9),
            kind: 'void_bolt',
            radius: 6,
            maxLifeMs: 2200,
          });
        }
      }
    } else if (atk.type === 'charge') {
      this.setPosition(atk.tx, atk.ty);
      this.impactFx = { type: 'charge', x: atk.tx, y: atk.ty, radius: atk.radius, elapsed: 0, duration: 300 };
      this.applyAreaDamage(
        (pxVal, pyVal) => Phaser.Math.Distance.Between(atk.tx, atk.ty, pxVal, pyVal) <= atk.radius,
        1.35,
        'SAVUŞTURULDU!'
      );
    } else if (atk.type === 'eruption') {
      this.impactFx = { type: 'eruption', zones: atk.zones, elapsed: 0, duration: 320 };
      this.applyAreaDamage(
        (pxVal, pyVal) =>
          atk.zones.some((z) => Phaser.Math.Distance.Between(z.x, z.y, pxVal, pyVal) <= z.radius),
        1.15,
        'KAÇILDI!'
      );
    } else if (atk.type === 'nova') {
      this.impactFx = { type: 'nova', x: atk.cx, y: atk.cy, radius: atk.radius, elapsed: 0, duration: 300 };
      this.applyAreaDamage(
        (pxVal, pyVal) => Phaser.Math.Distance.Between(atk.cx, atk.cy, pxVal, pyVal) <= atk.radius,
        1.2,
        'KAÇILDI!'
      );
      if (this.scene?.projectileSystem) {
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6;
          this.scene.projectileSystem.fire({
            x: this.x,
            y: this.y - 4,
            targetX: this.x + Math.cos(a) * 160,
            targetY: this.y + Math.sin(a) * 160,
            speed: 130,
            damage: Math.round(this.config.damage * 0.85),
            kind: 'void_bolt',
            radius: 5,
            maxLifeMs: 2200,
          });
        }
      }
    } else if (atk.type === 'cataclysm') {
      this.impactFx = {
        type: 'cataclysm',
        cx: atk.cx,
        cy: atk.cy,
        innerRadius: atk.innerRadius,
        zones: atk.zones,
        elapsed: 0,
        duration: 380,
      };
      this.applyAreaDamage(
        (pxVal, pyVal) =>
          Phaser.Math.Distance.Between(atk.cx, atk.cy, pxVal, pyVal) <= atk.innerRadius ||
          atk.zones.some((z) => Phaser.Math.Distance.Between(z.x, z.y, pxVal, pyVal) <= z.radius),
        1.45,
        'MÜKEMMEL KAÇIŞ!'
      );
    }

    if (this.impactFx) {
      this.renderImpactFx(this.impactFx);
    }

    this.aiState = 'recover';
    this.stateTimer = this.phase === 3 ? 850 : 1000;
    this.specialCooldown =
      this.phase === 3 ? 2100 : this.phase === 2 ? 2700 : 3300;
  }

  updateEnemy(delta) {
    if (!this.active) return;
    const dt = Number.isFinite(delta) && delta > 0 ? delta : 16;

    if (this.isDead || this.aiState === 'dying') {
      this.setVelocity(0, 0);
      this.deathTimer -= dt;
      const g = this.telegraphGraphics;
      if (g && g.active) {
        const t = Phaser.Math.Clamp(1 - this.deathTimer / 2200, 0, 1);
        g.clear();
        g.lineStyle(3, 0xe879f9, Math.max(0, 1 - t));
        g.strokeCircle(this.x, this.y, 18 + t * 72);
        g.lineStyle(2, 0xffdf73, Math.max(0, 0.85 - t));
        g.strokeCircle(this.x, this.y, 10 + t * 48);
      }
      if (this.deathTimer <= 0 && !this.deathDoneEmitted) {
        this.deathDoneEmitted = true;
        if (g && g.active) g.clear();
        this.setVisible(false);
        if (typeof this.onDeathComplete === 'function') {
          this.onDeathComplete(this);
        }
      }
      return;
    }

    if (!this.hasAwakenedInScene) {
      this.setVelocity(0, 0);
      this.playBossAnim('dark_overlord-idle', true);
      this.setDepth(this.y);
      return;
    }

    if (this.aiState === 'waking') {
      this.setVelocity(0, 0);
      this.stateTimer -= dt;
      const g = this.telegraphGraphics;
      if (g && g.active) {
        const progress = Phaser.Math.Clamp(1 - this.stateTimer / 1400, 0, 1);
        g.clear();
        g.lineStyle(2, 0xc084fc, 0.9 * (1 - progress * 0.35));
        g.strokeCircle(this.x, this.y + 6, 18 + progress * 44);
        g.fillStyle(0x7c3aed, 0.22 * (1 - progress * 0.5));
        g.fillCircle(this.x, this.y + 6, 14 + progress * 28);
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
        this.warnText.setPosition(this.x, this.y - 48);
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
      this.playBossAnim('dark_overlord-idle', true);
      if (this.stateTimer <= 0) {
        this.aiState = 'chase';
      }
      this.setDepth(this.y);
      return;
    }

    // Chase + basic melee (targets closest of Knight or Companion Guards)
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    if (!this.isHurt) {
      const chaseTarget = this.getActiveCombatTarget();
      if (chaseTarget && chaseTarget.active) {
        this.faceTarget(chaseTarget.x);
        const dist = Phaser.Math.Distance.Between(this.x, this.y, chaseTarget.x, chaseTarget.y);
        if (dist > this.config.attackRange) {
          const ang = Phaser.Math.Angle.Between(this.x, this.y, chaseTarget.x, chaseTarget.y);
          this.setVelocity(Math.cos(ang) * this.config.speed, Math.sin(ang) * this.config.speed);
          this.playBossAnim('dark_overlord-walk', true);
        } else {
          this.setVelocity(0, 0);
          if (
            this.attackTimer <= 0 &&
            !chaseTarget.isHurt &&
            !chaseTarget.isInvulnerable &&
            !chaseTarget.isSleeping &&
            !chaseTarget.isRecovering
          ) {
            this.playBossAnim('dark_overlord-attack', false);
            const did = chaseTarget.takeDamage(this.config.damage, this.x, this.y);
            if (did) {
              this.attackTimer = this.config.attackCooldown;
              this.showAttackEffect();
            }
          } else {
            this.playBossAnim('dark_overlord-idle', true);
          }
        }
      } else {
        this.setVelocity(0, 0);
        this.playBossAnim('dark_overlord-idle', true);
      }
    }

    if (!this.target || !this.target.active || this.isHurt) {
      this.setDepth(this.y);
      return;
    }

    const distance = Phaser.Math.Distance.Between(this.x, this.y, this.target.x, this.target.y);
    this.specialCooldown -= dt;
    if (this.specialCooldown <= 0 && distance <= 260) {
      this.patternIndex += 1;
      if (this.phase === 1) {
        if (this.patternIndex % 2 === 0) {
          this.startVoidBarrageTelegraph();
        } else {
          this.startVoidCleaveTelegraph();
        }
      } else if (this.phase === 2) {
        const mod = this.patternIndex % 3;
        if (mod === 0) this.startShadowChargeTelegraph();
        else if (mod === 1) this.startVoidEruptionTelegraph();
        else this.startVoidCleaveTelegraph();
      } else {
        const mod = this.patternIndex % 3;
        if (mod === 0) this.startCataclysmTelegraph();
        else if (mod === 1) this.startVoidNovaTelegraph();
        else this.startShadowChargeTelegraph();
      }
    }

    this.setDepth(this.y);
  }
}

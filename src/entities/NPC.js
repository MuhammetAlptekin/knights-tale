import Phaser from 'phaser';
import { gameState } from '../systems/GameState.js';

// Living NPC with 4-direction walk/idle/sit animations, patrol waypoints,
// 4-period daily schedule (morning/day/evening/night), and guard defense behavior.
export class NPC extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, textureKey, name, role, dialogueLines, options = {}) {
    super(scene, x, y, textureKey, 0);

    this.npcName = name;
    this.role = role;
    this.dialogueLines = dialogueLines;
    this.textureKey = textureKey;

    this.originalBehavior = options.behavior || 'idle'; // 'patrol' | 'sit' | 'idle'
    this.behavior = this.originalBehavior;
    this.waypoints = options.waypoints || [{ x, y }];
    this.nightPos = options.nightPos || null;
    this.homeDoorPos = options.homeDoorPos || null;
    this.workPos = options.workPos || { x, y };
    this.homeBuilding = options.homeBuilding || null;
    this.isGuard = Boolean(options.isGuard);

    this.waypointIndex = 0;
    this.speed = options.speed || 26;
    this.facing = options.facing || 'down';
    this.pauseTimer = options.initialPause || 0;
    this.stuckTimer = 0;
    this.walkingHomeTimer = 0;
    this.lastX = x;
    this.lastY = y;
    this.isTalking = false;
    this.scheduleState = 'outdoors'; // 'outdoors' | 'walking_home' | 'indoors'
    this.guardAttackCooldown = 0;

    // Invasion panic / escape / shelter / calm return state
    this.alertState = 'normal'; // 'normal' | 'panic' | 'fleeing' | 'hiding' | 'returning'
    this.panicTimer = 0;
    this.fleeElapsed = 0;
    this.fleeRefuge = null;
    this.returnDelay = 0;
    this.detourTimer = 0;
    this.detourSign = 1;
    this.defensePost = options.defensePost || { x, y };

    this.onInteract = options.onInteract || null;
    this.chatMessages = options.chatMessages || null;
    this.chatTimer = Phaser.Math.Between(3000, 8000);
    this.labelOffsetX = options.labelOffsetX || 0;
    this.labelOffsetY = options.labelOffsetY || 0;
    this.promptLabel = options.promptLabel || '[E] Konuş';
    this.shopId = options.shopId || null;

    scene.add.existing(this);

    const canWalk = Boolean(this.homeDoorPos && !this.isGuard);
    const isStatic = (!canWalk && this.behavior === 'sit') || Boolean(options.isStatic);
    scene.physics.add.existing(this, isStatic);

    if (!isStatic) {
      this.setCollideWorldBounds(true);
      this.setImmovable(true);
    }
    this.body.setSize(12, 8);
    this.body.setOffset(6, 18);

    this.setDepth(y);
    this.createAnimations(scene, textureKey);

    if (this.behavior === 'sit') {
      this.play(`${textureKey}-sit-${this.facing}`);
    } else {
      this.play(`${textureKey}-idle-${this.facing}`);
    }

    // Always-visible NPC name tag above head
    this.nameTag = scene.add
      .text(x, y - 18, name, {
        fontFamily: 'monospace',
        fontSize: '7px',
        color: '#f2e8cf',
        backgroundColor: '#1e1822d8',
        padding: { x: 3, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(9999);

    // Floating [E] prompt when player is nearby
    this.prompt = scene.add
      .text(x, y - 31, this.promptLabel, {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#1e1822e6',
        padding: { x: 4, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10000)
      .setVisible(false);

    // Tiny ambient speech bubble for living atmosphere
    this.bubble = scene.add
      .text(x, y - 31, '', {
        fontFamily: 'monospace',
        fontSize: '7px',
        color: '#1e1822',
        backgroundColor: '#f5efe6f2',
        padding: { x: 3, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(9998)
      .setVisible(false);
  }

  createAnimations(scene, key) {
    if (scene.anims.exists(`${key}-walk-down`)) return;
    const dirs = ['down', 'up', 'left', 'right'];
    const cols = 4;

    dirs.forEach((dir, row) => {
      const start = row * cols;
      scene.anims.create({
        key: `${key}-idle-${dir}`,
        frames: [{ key, frame: start }],
        frameRate: 1,
      });
      scene.anims.create({
        key: `${key}-walk-${dir}`,
        frames: [
          { key, frame: start + 1 },
          { key, frame: start + 0 },
          { key, frame: start + 2 },
          { key, frame: start + 0 },
        ],
        frameRate: 5,
        repeat: -1,
      });
      scene.anims.create({
        key: `${key}-sit-${dir}`,
        frames: [{ key, frame: start + 3 }],
        frameRate: 1,
      });
    });
  }

  setPromptVisible(visible) {
    if (this.scheduleState === 'indoors') {
      this.prompt.setVisible(false);
      return;
    }
    this.prompt.setVisible(visible);
    if (visible) this.bubble.setVisible(false);
  }

  setIndoors(indoors, customExitPos = null) {
    if (indoors) {
      this.scheduleState = 'indoors';
      this.walkingHomeTimer = 0;
      if (this.body) {
        if (!this.body.isStatic && this.body.setVelocity) {
          this.setVelocity(0, 0);
        }
        this.body.enable = false;
      }
      this.setVisible(false);
      this.nameTag.setVisible(false);
      this.prompt.setVisible(false);
      this.bubble.setVisible(false);
      return;
    }

    this.scheduleState = 'outdoors';
    this.walkingHomeTimer = 0;
    const exitPos = customExitPos || this.homeDoorPos;
    if (exitPos) {
      this.setPosition(exitPos.x, exitPos.y + 8);
    }
    if (this.body) {
      this.body.enable = true;
    }
    this.setVisible(true);
    this.nameTag.setVisible(true);
    this.facing = 'down';
    this.play(`${this.textureKey}-idle-down`, true);
    this.syncLabels();
  }

  showEmoteBubble(text, duration = 2200, style = 'normal') {
    if (!this.bubble || !this.scene) return;
    if (style === 'panic') {
      this.bubble.setColor('#fff3b0').setBackgroundColor('#8c1d1de8');
    } else if (style === 'relief') {
      this.bubble.setColor('#14261c').setBackgroundColor('#a8e6cff2');
    } else {
      this.bubble.setColor('#1e1822').setBackgroundColor('#f5efe6f2');
    }
    this.bubble.setText(text).setVisible(true);
    this.scene.time.delayedCall(duration, () => {
      if (this.bubble && this.bubble.scene) {
        this.bubble.setVisible(false);
        this.bubble.setColor('#1e1822').setBackgroundColor('#f5efe6f2');
      }
    });
  }

  triggerThreatPanic(nearestThreat, safeRefuges = []) {
    if (
      this.isGuard ||
      this.scheduleState === 'indoors' ||
      this.alertState === 'panic' ||
      this.alertState === 'fleeing' ||
      this.alertState === 'hiding'
    ) {
      return false;
    }

    const candidates = [];
    if (this.homeDoorPos) {
      candidates.push({ x: this.homeDoorPos.x, y: this.homeDoorPos.y, isHome: true });
    }
    for (const r of safeRefuges) {
      if (r && typeof r.x === 'number' && typeof r.y === 'number') {
        candidates.push({ x: r.x, y: r.y, isHome: false });
      }
    }

    let bestRefuge = candidates[0] || { x: this.x, y: this.y - 40 };
    if (candidates.length > 0 && nearestThreat) {
      let bestScore = -Infinity;
      for (const c of candidates) {
        const distSelf = Phaser.Math.Distance.Between(this.x, this.y, c.x, c.y);
        const distThreat = Phaser.Math.Distance.Between(
          nearestThreat.x,
          nearestThreat.y,
          c.x,
          c.y
        );
        const homeBonus = c.isHome ? 55 : 0;
        const score = distThreat * 1.15 - distSelf + homeBonus;
        if (score > bestScore) {
          bestScore = score;
          bestRefuge = c;
        }
      }
    }

    this.fleeRefuge = { x: bestRefuge.x, y: bestRefuge.y };
    this.alertState = 'panic';
    this.panicTimer = 420;
    this.fleeElapsed = 0;
    this.stuckTimer = 0;
    this.detourTimer = 0;
    this.isTalking = false;
    this.setPromptVisible(false);

    if (this.body && !this.body.isStatic && this.body.setVelocity) {
      this.setVelocity(0, 0);
    }
    if (nearestThreat) {
      // Face away from threat in alarm
      this.faceToward(this.x * 2 - nearestThreat.x, this.y * 2 - nearestThreat.y);
    }

    const panicLines = ['İmdat! Canavarlar!', 'Kaçın! Saldırı var!', 'Evlere sığının!'];
    this.showEmoteBubble(Phaser.Utils.Array.GetRandom(panicLines), 2400, 'panic');
    return true;
  }

  enterShelter(recordInState = true) {
    this.alertState = 'hiding';
    this.panicTimer = 0;
    this.fleeElapsed = 0;
    this.setIndoors(true);

    if (recordInState && gameState.isRaidActive()) {
      if (!Array.isArray(gameState.raid.shelteredNpcs)) {
        gameState.raid.shelteredNpcs = [];
      }
      if (!gameState.raid.shelteredNpcs.includes(this.npcName)) {
        gameState.raid.shelteredNpcs.push(this.npcName);
      }
    }
  }

  beginCalmReturn(delayMs = 900) {
    if (this.isGuard || this.alertState === 'normal') return;
    if (this.alertState === 'hiding') {
      this.alertState = 'returning';
      this.returnDelay = Math.max(200, delayMs);
      return;
    }
    // Was still panicking/fleeing outside: immediately calm down
    this.alertState = 'normal';
    this.fleeRefuge = null;
    this.panicTimer = 0;
    this.fleeElapsed = 0;
    this.showEmoteBubble('Tehlike geçti!', 2000, 'relief');
  }

  faceToward(tx, ty) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.facing = dx < 0 ? 'left' : 'right';
    } else {
      this.facing = dy < 0 ? 'up' : 'down';
    }
    const isSittingAtWork =
      this.behavior === 'sit' && this.scheduleState === 'outdoors';
    const animPrefix = isSittingAtWork ? 'sit' : 'idle';
    this.play(`${this.textureKey}-${animPrefix}-${this.facing}`, true);
  }

  startTalkingTo(knight) {
    this.isTalking = true;
    if (this.body && !this.body.isStatic && this.body.setVelocity) {
      this.setVelocity(0, 0);
    }
    this.faceToward(knight.x, knight.y);
  }

  stopTalking() {
    this.isTalking = false;
  }

  clampTextToCamera(textObj, targetX, targetY) {
    const cam = this.scene?.cameras?.main;
    const view = cam?.worldView;
    if (
      view &&
      view.width > 0 &&
      this.x >= view.left - 16 &&
      this.x <= view.right + 16 &&
      this.y >= view.top - 16 &&
      this.y <= view.bottom + 24
    ) {
      const halfW = textObj.displayWidth / 2;
      const halfH = textObj.displayHeight / 2;
      const clampedX = Phaser.Math.Clamp(
        targetX,
        view.left + halfW + 4,
        view.right - halfW - 4
      );
      const clampedY = Phaser.Math.Clamp(
        targetY,
        view.top + halfH + 4,
        view.bottom - halfH - 4
      );
      textObj.setPosition(clampedX, clampedY);
      return;
    }

    textObj.setPosition(targetX, targetY);
  }

  syncLabels() {
    const baseX = this.x + this.labelOffsetX;
    const nameY = this.y - 18 + this.labelOffsetY;
    const actionY = this.y - 31 + this.labelOffsetY;

    this.clampTextToCamera(this.nameTag, baseX, nameY);
    this.clampTextToCamera(this.prompt, baseX, actionY);
    this.clampTextToCamera(this.bubble, baseX, actionY);
    this.setDepth(this.y);
  }

  walkTowardPoint(tx, ty, speed, delta) {
    if (!this.body || this.body.isStatic) return false;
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

    const moved = Phaser.Math.Distance.Between(this.x, this.y, this.lastX, this.lastY);
    if (moved < 0.25) {
      this.stuckTimer += delta;
    } else {
      this.stuckTimer = 0;
    }
    this.lastX = this.x;
    this.lastY = this.y;
    return true;
  }

  assistAgainstRaiders(enemies, delta, villageBounds = null) {
    if (!this.isGuard || !this.active || this.isTalking) return false;
    this.guardAttackCooldown = Math.max(0, this.guardAttackCooldown - delta);

    const searchRadius = gameState.isRaidActive() ? 320 : 210;
    let nearest = null;
    let bestDist = searchRadius;

    for (const enemy of enemies) {
      if (!enemy || !enemy.active || enemy.isDead) {
        continue;
      }
      const isRaidEnemy = enemy.spawnGroup === 'raid';
      const insideVillage =
        villageBounds &&
        enemy.x >= villageBounds.x1 &&
        enemy.x <= villageBounds.x2 &&
        enemy.y >= villageBounds.y1 &&
        enemy.y <= villageBounds.y2;

      if (!isRaidEnemy && !insideVillage) {
        continue;
      }

      const d = Phaser.Math.Distance.Between(this.x, this.y, enemy.x, enemy.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = enemy;
      }
    }

    if (!nearest) {
      // Return to guard defense post when perimeter is clear
      if (!this.body?.isStatic && this.defensePost) {
        const dPost = Phaser.Math.Distance.Between(
          this.x,
          this.y,
          this.defensePost.x,
          this.defensePost.y
        );
        if (dPost > 18) {
          this.walkTowardPoint(
            this.defensePost.x,
            this.defensePost.y,
            Math.max(32, this.speed + 8),
            delta
          );
          this.syncLabels();
          return true;
        }
      }
      return false;
    }

    if (bestDist > 28 && !this.body?.isStatic) {
      this.walkTowardPoint(nearest.x, nearest.y, Math.max(46, this.speed + 20), delta);
    } else {
      if (this.body && !this.body.isStatic && this.body.setVelocity) {
        this.setVelocity(0, 0);
      }
      this.faceToward(nearest.x, nearest.y);
      if (this.guardAttackCooldown <= 0) {
        this.guardAttackCooldown = 1050;
        const dmg = 16;
        const hit = nearest.takeHit(dmg, this.x, this.y);
        if (hit && this.scene) {
          const dealt = typeof hit === 'object' ? hit.damage : dmg;
          const slashGfx = this.scene.add.graphics().setDepth(this.y + 8);
          const ang = Phaser.Math.Angle.Between(this.x, this.y, nearest.x, nearest.y);
          slashGfx.lineStyle(2, 0xcfe3f5, 0.9);
          slashGfx.beginPath();
          slashGfx.arc(this.x, this.y, 16, ang - 0.8, ang + 0.8, false);
          slashGfx.strokePath();
          this.scene.tweens.add({
            targets: slashGfx,
            alpha: 0,
            duration: 140,
            onComplete: () => slashGfx.destroy(),
          });

          const pop = this.scene.add
            .text(nearest.x, nearest.y - 20, `-${dealt} (Muhafız)`, {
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
            duration: 500,
            onComplete: () => pop.destroy(),
          });
        }
      }
    }
    this.syncLabels();
    return true;
  }

  update(delta, dialogueOpen, threatContext = null) {
    // 0) Handle civilian panic / fleeing / hiding / returning states during village invasions
    if (!this.isGuard && this.alertState !== 'normal') {
      if (this.alertState === 'panic') {
        if (this.body && !this.body.isStatic && this.body.setVelocity) {
          this.setVelocity(0, 0);
        }
        this.panicTimer -= delta;
        // Slight startled shudder
        this.syncLabels();
        if (this.panicTimer <= 0) {
          this.alertState = 'fleeing';
          this.fleeElapsed = 0;
          this.stuckTimer = 0;
        }
        return;
      }

      if (this.alertState === 'fleeing') {
        this.fleeElapsed += delta;
        const target = this.fleeRefuge || this.homeDoorPos || this.workPos;
        const distTarget = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);

        if (distTarget < 20 || this.fleeElapsed > 9500) {
          this.enterShelter(true);
          return;
        }

        if (this.body && !this.body.isStatic) {
          const fleeSpeed = Math.max(58, this.speed * 2.15);
          let dirX = (target.x - this.x) / Math.max(1, distTarget);
          let dirY = (target.y - this.y) / Math.max(1, distTarget);

          // Repel away from nearby threats so fleeing civilians never run into monsters
          const threats = threatContext?.threats || [];
          for (const th of threats) {
            if (!th || !th.active || th.isDead) continue;
            const dTh = Phaser.Math.Distance.Between(this.x, this.y, th.x, th.y);
            if (dTh > 1 && dTh < 92) {
              const weight = ((92 - dTh) / 92) * 1.45;
              dirX += ((this.x - th.x) / dTh) * weight;
              dirY += ((this.y - th.y) / dTh) * weight;
            }
          }

          // Obstacle/NPC detour steering when blocked
          if (this.detourTimer > 0) {
            this.detourTimer -= delta;
            const perpX = -dirY * this.detourSign;
            const perpY = dirX * this.detourSign;
            dirX = dirX * 0.45 + perpX * 0.85;
            dirY = dirY * 0.45 + perpY * 0.85;
          }

          const len = Math.hypot(dirX, dirY) || 1;
          const vx = (dirX / len) * fleeSpeed;
          const vy = (dirY / len) * fleeSpeed;
          this.setVelocity(vx, vy);

          if (Math.abs(vx) > Math.abs(vy)) {
            this.facing = vx < 0 ? 'left' : 'right';
          } else {
            this.facing = vy < 0 ? 'up' : 'down';
          }
          this.play(`${this.textureKey}-walk-${this.facing}`, true);
          this.anims.msPerFrame = 95;

          const moved = Phaser.Math.Distance.Between(this.x, this.y, this.lastX, this.lastY);
          if (moved < 0.25) {
            this.stuckTimer += delta;
            if (this.stuckTimer > 300) {
              this.stuckTimer = 0;
              this.detourSign *= -1;
              this.detourTimer = 550;
            }
          } else {
            this.stuckTimer = 0;
          }
          this.lastX = this.x;
          this.lastY = this.y;
        } else {
          // Static seated NPC (e.g. Bilge Martha) ducks inside safely after brief panic sprint
          if (this.fleeElapsed > 900) {
            this.enterShelter(true);
            return;
          }
        }

        this.syncLabels();
        return;
      }

      if (this.alertState === 'hiding') {
        return;
      }

      if (this.alertState === 'returning') {
        this.returnDelay -= delta;
        if (this.returnDelay <= 0) {
          this.alertState = 'normal';
          const period = gameState.getSchedulePeriod();
          if (period === 'evening' || period === 'night') {
            this.scheduleState = 'indoors';
          } else {
            this.setIndoors(false, this.fleeRefuge || this.homeDoorPos);
            this.fleeRefuge = null;
            this.showEmoteBubble('Tehlike geçti, şükürler olsun!', 2200, 'relief');
          }
        }
        return;
      }
    }

    // Daily schedule transitions for village residents with a home building
    if (this.homeDoorPos && !this.isGuard) {
      const period = gameState.getSchedulePeriod();

      if (period === 'evening' || period === 'night') {
        if (this.scheduleState === 'indoors') {
          return;
        }
        if (this.isTalking || dialogueOpen) {
          if (this.body && !this.body.isStatic && this.body.setVelocity) {
            this.setVelocity(0, 0);
          }
          this.syncLabels();
          return;
        }

        // Walk home smoothly instead of teleporting
        this.scheduleState = 'walking_home';
        this.walkingHomeTimer += delta;
        const distHome = Phaser.Math.Distance.Between(
          this.x,
          this.y,
          this.homeDoorPos.x,
          this.homeDoorPos.y
        );

        if (distHome < 16 || (period === 'night' && this.walkingHomeTimer > 8000)) {
          this.setIndoors(true);
          return;
        }

        this.syncLabels();
        this.walkTowardPoint(
          this.homeDoorPos.x,
          this.homeDoorPos.y,
          Math.max(32, this.speed + 8),
          delta
        );
        return;
      }

      // Morning / Day: emerge from home door and head to work
      if (this.scheduleState === 'indoors') {
        this.setIndoors(false);
      } else if (this.scheduleState === 'walking_home') {
        this.scheduleState = 'outdoors';
      }
    }

    if (this.scheduleState === 'indoors') {
      return;
    }

    this.syncLabels();

    // Ambient tiny speech chatter
    if (this.chatMessages && !this.isTalking && !this.prompt.visible && !dialogueOpen) {
      this.chatTimer -= delta;
      if (this.chatTimer <= 0) {
        const msg = Phaser.Utils.Array.GetRandom(this.chatMessages);
        this.bubble.setText(msg).setVisible(true);
        this.chatTimer = Phaser.Math.Between(6500, 12000);
        this.scene.time.delayedCall(2600, () => {
          if (this.bubble && this.bubble.scene) this.bubble.setVisible(false);
        });
      }
    }

    if (this.isTalking || dialogueOpen) {
      if (this.body && !this.body.isStatic && this.body.setVelocity) {
        this.setVelocity(0, 0);
      }
      this.play(
        `${this.textureKey}-${this.behavior === 'sit' ? 'sit' : 'idle'}-${this.facing}`,
        true
      );
      return;
    }

    // Sitting NPCs walk back to workPos if returning from home in the morning
    if (this.behavior === 'sit') {
      if (this.homeDoorPos && !this.isGuard && this.workPos) {
        const dWork = Phaser.Math.Distance.Between(
          this.x,
          this.y,
          this.workPos.x,
          this.workPos.y
        );
        if (dWork > 8) {
          this.walkTowardPoint(this.workPos.x, this.workPos.y, this.speed, delta);
          return;
        }
        if (this.body && !this.body.isStatic && this.body.setVelocity) {
          this.setVelocity(0, 0);
        }
        this.play(`${this.textureKey}-sit-${this.facing}`, true);
      }
      return;
    }

    if (this.behavior !== 'patrol' || this.waypoints.length === 0) {
      this.play(`${this.textureKey}-idle-${this.facing}`, true);
      return;
    }

    if (this.pauseTimer > 0) {
      this.pauseTimer -= delta;
      this.setVelocity(0, 0);
      this.play(`${this.textureKey}-idle-${this.facing}`, true);
      return;
    }

    const target = this.waypoints[this.waypointIndex];
    const dist = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
    if (dist < 6) {
      this.setVelocity(0, 0);
      if (target.facing) this.facing = target.facing;
      this.play(`${this.textureKey}-idle-${this.facing}`, true);
      this.pauseTimer = Phaser.Math.Between(1800, 4200);
      this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
      return;
    }

    this.walkTowardPoint(target.x, target.y, this.speed, delta);

    if (this.stuckTimer > 1100) {
      this.stuckTimer = 0;
      this.setVelocity(0, 0);
      this.pauseTimer = 1200;
      this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
    }
  }
}

import Phaser from 'phaser';
import { generateAllAssets } from '../assets/PixelArtGenerator.js';
import { PortalMap } from '../map/PortalMap.js';
import { Knight } from '../entities/Knight.js';
import { CompanionGuard } from '../entities/CompanionGuard.js';
import { Enemy } from '../entities/entity.js';
import { DarkOverlordBoss } from '../entities/DarkOverlordBoss.js';
import { WorldAtmosphere } from '../systems/WorldAtmosphere.js';
import { ProjectileSystem } from '../systems/ProjectileSystem.js';
import { CinematicDialogueManager } from '../systems/CinematicDialogueManager.js';
import { soundFX } from '../systems/SoundFX.js';
import { gameState } from '../systems/GameState.js';
import {
  registerActiveScene,
  unregisterActiveScene,
  saveGame,
} from '../systems/SaveManager.js';

export class PortalRealmScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PortalRealmScene' });
    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.isCutscenePlaying = false;
    this.enemies = [];
    this.companionGuards = [];
    this.barriers = [];
    this.floatingRocks = [];
    this.zones = [];
    this.zoneEnemies = { zone1: [], zone2: [], zone3: [] };
    this.boss = null;
    this.currentZoneId = null;
  }

  init(data) {
    this.returnPos = data?.returnPos || { x: 108 * 16 + 8, y: 18 * 16 };
    this.spawnPos = data?.spawnPos || null;
    this.spawnFacing = data?.facing || 'up';
    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.isCutscenePlaying = false;
    this.currentZoneId = null;
  }

  create() {
    generateAllAssets(this);

    const portalMap = new PortalMap(this);
    const {
      widthInPixels,
      heightInPixels,
      obstacles,
      groundLayer,
      lightPositions,
      floatingRocks,
      barriers,
      waveSpawns,
      zones,
      returnPortalPos,
      defaultSpawn,
      bossSpawn,
    } = portalMap.create();

    this.obstacles = obstacles;
    this.groundLayer = groundLayer;
    this.mapWidth = widthInPixels;
    this.mapHeight = heightInPixels;
    this.floatingRocks = floatingRocks;
    this.barriers = barriers;
    this.zones = zones;
    this.returnPortalPos = returnPortalPos;
    this.bossSpawn = bossSpawn;
    this.enemies = [];
    this.companionGuards = [];
    this.zoneEnemies = { zone1: [], zone2: [], zone3: [] };
    this.boss = null;

    this.physics.world.setBounds(0, 0, widthInPixels, heightInPixels);

    const sx = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.x, 32, widthInPixels - 32)
      : defaultSpawn.x;
    const sy = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.y, 48, heightInPixels - 32)
      : defaultSpawn.y;

    this.knight = new Knight(this, sx, sy);
    this.knight.facing = this.spawnFacing;
    this.knight.playState('idle', this.spawnFacing, true);
    this.physics.add.collider(this.knight, obstacles);
    this.physics.add.collider(this.knight, groundLayer);

    // Spawn the 3 Royal Companion Guards inside the Dark Dimension
    const guardSpecs = [
      { name: 'Yüzbaşı Roland', dx: -24, dy: 14 },
      { name: 'Muhafız Gideon', dx: 24, dy: 14 },
      { name: 'Muhafız Darius', dx: 0, dy: 26 },
    ];
    for (const spec of guardSpecs) {
      const guard = new CompanionGuard(
        this,
        Phaser.Math.Clamp(sx + spec.dx, 24, widthInPixels - 24),
        Phaser.Math.Clamp(sy + spec.dy, 24, heightInPixels - 24),
        spec.name,
        { formationOffset: { x: spec.dx, y: spec.dy }, facing: 'up', maxHp: 210, damage: 20 }
      );
      this.physics.add.collider(guard, obstacles);
      this.physics.add.collider(guard, groundLayer);
      this.companionGuards.push(guard);
    }

    // Setup energy barriers & spawn deterministic waves for uncleared zones
    this.setupBarriersAndWaves(waveSpawns);

    // Setup Final Boss in Zone 4 if not defeated yet
    if (!gameState.finalQuest?.bossDefeated && this.bossSpawn) {
      this.boss = new DarkOverlordBoss(
        this,
        this.bossSpawn.x,
        this.bossSpawn.y,
        this.knight,
        {
          bossId: 'dark_overlord',
          arenaBounds: { x1: 12 * 16, x2: 39 * 16, y1: 5 * 16, y2: 15 * 16 },
          onDeathComplete: () => {
            this.handleFinalBossDeathComplete();
          },
        }
      );
      this.physics.add.collider(this.boss, obstacles);
      this.physics.add.collider(this.boss, groundLayer);
      this.enemies.push(this.boss);
    }

    this.atmosphere = new WorldAtmosphere(this, { isVoidRealm: true });
    this.atmosphere.create();
    for (const lp of lightPositions) {
      this.atmosphere.addLightSource(lp.x, lp.y, lp);
    }
    this.playerLight = this.atmosphere.addLightSource(this.knight.x, this.knight.y, {
      scale: 2.2,
      tint: 0xd8b4fe,
      alpha: 0.34,
      alwaysOn: true,
    });

    this.projectileSystem = new ProjectileSystem(this, {
      target: this.knight,
      allies: this.companionGuards,
      groundLayer,
      worldWidth: widthInPixels,
      worldHeight: heightInPixels,
      maxPool: 28,
    });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, widthInPixels, heightInPixels);
    cam.setZoom(2.55);
    cam.startFollow(this.knight, true, 0.12, 0.12);
    cam.roundPixels = true;
    cam.fadeIn(650, 22, 8, 42);

    this.scene.launch('UIScene', {
      knight: this.knight,
      sourceScene: 'PortalRealmScene',
    });

    this.contextPrompt = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#e9d5ff',
        backgroundColor: '#1e1822e6',
        padding: { x: 4, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10001)
      .setVisible(false);

    this.zoneBanner = this.add
      .text(cam.width / 2, cam.height / 2 - 74, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#e9d5ff',
        backgroundColor: '#140822d9',
        padding: { x: 6, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10002)
      .setAlpha(0);

    registerActiveScene(this);
    if (gameState.discoveredAreas) {
      gameState.discoveredAreas.voidRealm = true;
    }
    saveGame(this, { silent: true });

    this.autoSaveTimer = this.time.addEvent({
      delay: 10000,
      loop: true,
      callback: () => saveGame(this),
    });

    this.cinematicDialogue = new CinematicDialogueManager(this);
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    const onKnightAttack = (hitbox) => {
      this.handleSwordHit(hitbox);
    };
    const onDialogueClosed = () => {
      this.dialogueOpen = false;
    };
    const onShopClosed = () => {
      this.shopOpen = false;
    };
    const onInventoryOpened = () => {
      this.inventoryOpen = true;
    };
    const onInventoryClosed = () => {
      this.inventoryOpen = false;
    };
    const onPauseOpened = () => {
      this.pauseOpen = true;
    };
    const onPauseClosed = () => {
      this.pauseOpen = false;
    };

    this.events.on('knight-attack', onKnightAttack);
    this.events.on('dialogue-closed', onDialogueClosed);
    this.events.on('shop-closed', onShopClosed);
    this.events.on('inventory-opened', onInventoryOpened);
    this.events.on('inventory-closed', onInventoryClosed);
    this.events.on('pause-opened', onPauseOpened);
    this.events.on('pause-closed', onPauseClosed);

    this.events.once('shutdown', () => {
      unregisterActiveScene(this);
      if (this.cinematicDialogue) {
        this.cinematicDialogue.destroy();
        this.cinematicDialogue = null;
      }
      if (this.projectileSystem) {
        this.projectileSystem.destroy();
        this.projectileSystem = null;
      }
      if (this.autoSaveTimer) {
        this.autoSaveTimer.remove(false);
        this.autoSaveTimer = null;
      }
      for (const g of this.companionGuards) {
        if (g && g.active) g.destroy();
      }
      this.companionGuards = [];
      this.events.off('knight-attack', onKnightAttack);
      this.events.off('dialogue-closed', onDialogueClosed);
      this.events.off('shop-closed', onShopClosed);
      this.events.off('inventory-opened', onInventoryOpened);
      this.events.off('inventory-closed', onInventoryClosed);
      this.events.off('pause-opened', onPauseOpened);
      this.events.off('pause-closed', onPauseClosed);
    });
  }

  setupBarriersAndWaves(waveSpawns) {
    const completed = gameState.finalQuest?.completedZones || {};

    for (const barrier of this.barriers) {
      if (completed[barrier.zoneId]) {
        this.disableBarrierImmediately(barrier);
      } else {
        this.physics.add.collider(this.knight, barrier.colliderGroup);
        for (const guard of this.companionGuards) {
          this.physics.add.collider(guard, barrier.colliderGroup);
        }
      }
    }

    for (const zoneId of ['zone1', 'zone2', 'zone3']) {
      if (completed[zoneId]) continue;
      const specs = waveSpawns[zoneId] || [];
      for (const spec of specs) {
        const enemy = new Enemy(this, spec.x, spec.y, spec.type, this.knight, {
          isElite: Boolean(spec.isElite),
          onDefeat: () => {
            this.handleZoneEnemyDefeated(zoneId);
          },
        });
        enemy.spawnGroup = `portal_${zoneId}`;
        this.physics.add.collider(enemy, this.obstacles);
        this.physics.add.collider(enemy, this.groundLayer);
        for (const barrier of this.barriers) {
          if (!barrier.broken) {
            this.physics.add.collider(enemy, barrier.colliderGroup);
          }
        }
        this.enemies.push(enemy);
        this.zoneEnemies[zoneId].push(enemy);
      }
    }

    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        this.physics.add.collider(this.enemies[i], this.enemies[j]);
      }
    }
  }

  disableBarrierImmediately(barrier) {
    barrier.broken = true;
    for (const sp of barrier.sprites) {
      if (sp?.body) sp.body.enable = false;
      if (sp?.active) sp.destroy();
    }
    barrier.sprites = [];
  }

  breakBarrier(barrier) {
    if (!barrier || barrier.broken) return;
    barrier.broken = true;
    soundFX.playBarrierBreak();
    if (this.cameras?.main) {
      this.cameras.main.shake(220, 0.007);
    }
    for (const sp of barrier.sprites) {
      if (sp?.body) sp.body.enable = false;
      if (sp?.active) {
        this.tweens.add({
          targets: sp,
          alpha: 0,
          scaleY: 0.1,
          duration: 360,
          onComplete: () => {
            if (sp.active) sp.destroy();
          },
        });
      }
    }
  }

  handleZoneEnemyDefeated(zoneId) {
    const list = this.zoneEnemies[zoneId] || [];
    const remaining = list.filter((e) => e && e.active && !e.isDead).length;
    if (remaining > 0) return;

    const res = gameState.completePortalZone(zoneId);
    const barrier = this.barriers.find((b) => b.zoneId === zoneId);
    if (barrier && !barrier.broken) {
      this.breakBarrier(barrier);
    }

    if (res.newlyCompleted) {
      saveGame(this, { force: true });
      const labelMap = {
        zone1: 'Bölge I Temizlendi!',
        zone2: 'Bölge II Temizlendi!',
        zone3: 'Elit Avlu Temizlendi — Boss Alanı Açıldı!',
      };
      this.events.emit('show-notice', {
        message: labelMap[zoneId] || 'Bölge Temizlendi!',
        subtitle:
          zoneId === 'zone3'
            ? "Kuzeydeki Karanlığın Hükümdarı'na doğru ilerle!"
            : 'Karanlık enerji bariyeri kırıldı, ileri geçebilirsin!',
        tone: 'success',
        duration: 3400,
      });
    }
  }

  handleSwordHit(hitbox) {
    for (const enemy of this.enemies) {
      if (!enemy || !enemy.active || enemy.isDead) continue;
      const hitRadius = enemy.isBoss ? 34 : 16;
      const dist = Phaser.Math.Distance.Between(
        hitbox.x,
        hitbox.y,
        enemy.x,
        enemy.y
      );
      if (dist <= hitbox.radius + hitRadius) {
        const damage = hitbox.damage || this.knight.getAttackDamage();
        const hit = enemy.takeHit(damage, this.knight.x, this.knight.y);
        if (hit) {
          const dealt = typeof hit === 'object' ? hit.damage : damage;
          const isCrit = typeof hit === 'object' && hit.critical;
          const dmgText = this.add
            .text(enemy.x, enemy.y - (enemy.isBoss ? 34 : 22), isCrit ? `-${dealt}!` : `-${dealt}`, {
              fontFamily: 'monospace',
              fontSize: '9px',
              fontStyle: 'bold',
              color: isCrit ? '#ffdf73' : '#ff9494',
              resolution: 2,
            })
            .setOrigin(0.5)
            .setDepth(10000);

          this.tweens.add({
            targets: dmgText,
            y: dmgText.y - 10,
            alpha: 0,
            duration: 450,
            onComplete: () => {
              if (dmgText.active) dmgText.destroy();
            },
          });
        }
      }
    }
  }

  handleFinalBossDeathComplete() {
    if (!this.scene.isActive() || this.isCutscenePlaying) return;
    this.isCutscenePlaying = true;
    if (this.projectileSystem) {
      this.projectileSystem.clear();
    }
    saveGame(this, { force: true });

    const leadGuard = this.companionGuards[0] || this.knight;
    this.cinematicDialogue.start({
      cinematic: true,
      letterbox: true,
      hideGameplayHud: true,
      worldLabelsToDim: [...this.companionGuards.map((g) => g.nameTag)],
      actors: {
        guard: {
          preset: 'guard',
          target: leadGuard,
          speaker: 'Yüzbaşı Roland',
          portrait: 'portrait_guard',
          side: 'left',
          zoom: 3.25,
        },
        knight: {
          preset: 'knight',
          target: this.knight,
          speaker: 'Şövalye Kaan',
          portrait: 'portrait_knight',
          side: 'right',
          zoom: 3.25,
        },
      },
      steps: [
        {
          speakerId: 'guard',
          shot: 'speaker',
          emphasis: true,
          text: 'Karanlığın Hükümdarı yenildi! Tüm boyut sarsılıyor, portalın enerjisi çökmeye başladı!',
        },
        {
          speakerId: 'knight',
          expression: 'serious',
          shot: 'speaker',
          emphasis: true,
          text: 'Burası parçalanmadan önce hemen geçitten çıkalım! Herkes benimle kalsın!',
        },
      ],
      onComplete: () => {
        soundFX.playPortalWarp();
        this.cameras.main.fadeOut(750, 235, 210, 255);
        this.time.delayedCall(780, () => {
          if (!this.scene.isActive()) return;
          this.scene.stop('UIScene');
          this.scene.start('VillageScene', {
            spawnPos: { ...this.returnPos },
            facing: 'up',
            playPortalCloseCinematic: true,
          });
        });
      },
    });
  }

  updateZoneIndicator() {
    const tx = Math.floor(this.knight.x / 16);
    const ty = Math.floor(this.knight.y / 16);
    const match = this.zones.find(
      (z) => tx >= z.x1 && tx <= z.x2 && ty >= z.y1 && ty <= z.y2
    );
    if (!match || match.id === this.currentZoneId) return;

    this.currentZoneId = match.id;
    this.tweens.killTweensOf(this.zoneBanner);
    this.zoneBanner.setText(`— ${match.name} —`).setAlpha(0);
    this.tweens.add({
      targets: this.zoneBanner,
      alpha: 1,
      duration: 280,
      hold: 1500,
      yoyo: true,
    });
  }

  positionContextPrompt(x, y, text, color = '#e9d5ff') {
    this.contextPrompt.setText(text);
    this.contextPrompt.setColor(color);
    this.contextPrompt.setVisible(true);

    const view = this.cameras?.main?.worldView;
    if (view && view.width > 0) {
      const halfW = this.contextPrompt.displayWidth / 2;
      const halfH = this.contextPrompt.displayHeight / 2;
      const clampedX = Phaser.Math.Clamp(x, view.left + halfW + 4, view.right - halfW - 4);
      const clampedY = Phaser.Math.Clamp(y, view.top + halfH + 4, view.bottom - halfH - 4);
      this.contextPrompt.setPosition(clampedX, clampedY);
      return;
    }

    this.contextPrompt.setPosition(x, y);
  }

  update(time, delta) {
    const locked =
      this.dialogueOpen ||
      this.shopOpen ||
      this.inventoryOpen ||
      this.pauseOpen ||
      this.isCutscenePlaying ||
      Boolean(this.knight?.isDead);

    this.knight.update(locked, delta);
    if (this.playerLight) {
      this.playerLight.setPosition(this.knight.x, this.knight.y - 4);
    }
    this.atmosphere.update(time, delta);
    this.updateZoneIndicator();

    // Animate floating rocks in chasm
    for (const r of this.floatingRocks) {
      if (r.sprite && r.sprite.active) {
        r.sprite.y = r.baseY + Math.sin(time * 0.002 + r.phase) * r.amp;
      }
    }

    // Awaken Final Boss when player enters Zone 4 arena
    if (
      this.boss &&
      this.boss.active &&
      !this.boss.isDead &&
      !this.boss.hasAwakenedInScene &&
      this.knight.y < 17 * 16
    ) {
      this.boss.awakenBoss();
    }

    // Update enemies (boss continues death animation smoothly even if cutscene flag not yet set)
    for (const enemy of this.enemies) {
      if (!enemy || !enemy.active) continue;
      if (enemy.isDead && !enemy.isFinalBoss) continue;
      if (locked && !enemy.isDead) {
        enemy.setVelocity(0, 0);
      } else {
        enemy.updateEnemy(delta);
      }
    }

    // Companion guards fight active enemies in the same zone
    for (const guard of this.companionGuards) {
      guard.updateGuard(delta, this.knight, this.enemies, locked, (enemy) => {
        if (enemy.isBoss) return Boolean(enemy.hasAwakenedInScene);
        return Math.abs(enemy.y - this.knight.y) < 180;
      });
    }

    if (this.projectileSystem) {
      this.projectileSystem.update(delta, locked);
    }

    let closest = null;
    if (!locked && this.returnPortalPos) {
      const dPortal = Phaser.Math.Distance.Between(
        this.knight.x,
        this.knight.y,
        this.returnPortalPos.x,
        this.returnPortalPos.y
      );
      if (dPortal < 38) {
        closest = { type: 'exit' };
      }
    }

    if (closest?.type === 'exit') {
      this.positionContextPrompt(
        this.returnPortalPos.x,
        this.returnPortalPos.y - 26,
        '[E] Ormana Dön',
        '#e9d5ff'
      );
    } else {
      this.contextPrompt.setVisible(false);
    }

    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      if (this.cinematicDialogue && this.cinematicDialogue.isRunning()) {
        this.cinematicDialogue.advance();
      } else if (!locked && closest?.type === 'exit') {
        soundFX.playPortalWarp();
        saveGame(this, { silent: true });
        this.scene.stop('UIScene');
        this.scene.start('VillageScene', {
          spawnPos: { ...this.returnPos },
          facing: 'down',
        });
      }
    }
  }
}

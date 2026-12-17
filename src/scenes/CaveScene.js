import Phaser from 'phaser';
import { generateAllAssets } from '../assets/PixelArtGenerator.js';
import { CaveMap } from '../map/CaveMap.js';
import { Knight } from '../entities/Knight.js';
import { Enemy } from '../entities/entity.js';
import { CaveBoss } from '../entities/CaveBoss.js';
import { WorldAtmosphere } from '../systems/WorldAtmosphere.js';
import { ProjectileSystem } from '../systems/ProjectileSystem.js';
import { gameState } from '../systems/GameState.js';
import {
  registerActiveScene,
  unregisterActiveScene,
  saveGame,
} from '../systems/SaveManager.js';

export class CaveScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CaveScene' });
    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.enemies = [];
    this.boss = null;
    this.chests = [];
    this.resourceNodes = [];
    this.zones = [];
    this.currentZoneId = null;
  }

  init(data) {
    this.returnPos = data?.returnPos || { x: 13 * 16, y: 12 * 16 + 12 };
    this.spawnPos = data?.spawnPos || null;
    this.spawnFacing = data?.facing || 'up';
    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.currentZoneId = null;
  }

  create() {
    generateAllAssets(this);

    const caveMap = new CaveMap(this);
    const {
      widthInPixels,
      heightInPixels,
      obstacles,
      groundLayer,
      lightPositions,
      chests,
      resourceNodes,
      enemySpawns,
      exitPos,
      defaultSpawn,
      zones,
    } = caveMap.create();

    this.groundLayer = groundLayer;
    this.mapWidth = widthInPixels;
    this.mapHeight = heightInPixels;
    this.chests = chests;
    this.resourceNodes = resourceNodes;
    this.exitPos = exitPos;
    this.zones = zones;

    // Restore already-opened chests & depleted veins visually
    for (const chest of this.chests) {
      if (gameState.isChestOpened(chest.id) && chest.sprite) {
        chest.sprite.setTexture('chest_open');
      }
    }
    for (const node of this.resourceNodes) {
      if (gameState.isNodeCollected(node.id) && node.sprite) {
        node.sprite.setTexture('vein_depleted');
      }
    }

    this.physics.world.setBounds(0, 0, widthInPixels, heightInPixels);

    const sx = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.x, 32, widthInPixels - 32)
      : defaultSpawn.x;
    const sy = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.y, 48, heightInPixels - 24)
      : defaultSpawn.y;

    this.knight = new Knight(this, sx, sy);
    this.knight.facing = this.spawnFacing;
    this.knight.playState('idle', this.spawnFacing, true);
    this.physics.add.collider(this.knight, obstacles);
    this.physics.add.collider(this.knight, groundLayer);

    this.spawnCaveEnemies(enemySpawns, obstacles, groundLayer);

    this.atmosphere = new WorldAtmosphere(this, { isCave: true });
    this.atmosphere.create();
    for (const lp of lightPositions) {
      this.atmosphere.addLightSource(lp.x, lp.y, lp);
    }
    for (const node of this.resourceNodes) {
      if (node.glowLightSpec && !gameState.isNodeCollected(node.id)) {
        node.glowSprite = this.atmosphere.addLightSource(
          node.glowLightSpec.x,
          node.glowLightSpec.y,
          node.glowLightSpec
        );
      }
    }

    this.projectileSystem = new ProjectileSystem(this, {
      target: this.knight,
      groundLayer,
      worldWidth: widthInPixels,
      worldHeight: heightInPixels,
    });

    // Torch glow following the knight inside the dark dungeon
    this.playerLight = this.atmosphere.addLightSource(this.knight.x, this.knight.y, {
      scale: 2.3,
      tint: 0xffc67a,
      alpha: 0.42,
      alwaysOn: true,
    });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, widthInPixels, heightInPixels);
    cam.setZoom(2.6);
    cam.startFollow(this.knight, true, 0.12, 0.12);
    cam.roundPixels = true;

    this.scene.launch('UIScene', {
      knight: this.knight,
      sourceScene: 'CaveScene',
    });

    this.contextPrompt = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#ffdf73',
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
        color: '#f5d782',
        backgroundColor: '#141013cc',
        padding: { x: 6, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10002)
      .setAlpha(0);

    registerActiveScene(this);
    if (!gameState.discoveredAreas.darkCave) {
      gameState.discoveredAreas.darkCave = true;
    }
    saveGame(this, { silent: true });

    this.autoSaveTimer = this.time.addEvent({
      delay: 10000,
      loop: true,
      callback: () => saveGame(this),
    });

    const onKnightAttack = (hitbox) => {
      this.handleSwordHit(hitbox);
    };
    this.events.on('knight-attack', onKnightAttack);

    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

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

    this.events.on('dialogue-closed', onDialogueClosed);
    this.events.on('shop-closed', onShopClosed);
    this.events.on('inventory-opened', onInventoryOpened);
    this.events.on('inventory-closed', onInventoryClosed);
    this.events.on('pause-opened', onPauseOpened);
    this.events.on('pause-closed', onPauseClosed);

    this.events.once('shutdown', () => {
      unregisterActiveScene(this);
      if (this.projectileSystem) {
        this.projectileSystem.destroy();
        this.projectileSystem = null;
      }
      if (this.autoSaveTimer) {
        this.autoSaveTimer.remove(false);
        this.autoSaveTimer = null;
      }
      this.events.off('knight-attack', onKnightAttack);
      this.events.off('dialogue-closed', onDialogueClosed);
      this.events.off('shop-closed', onShopClosed);
      this.events.off('inventory-opened', onInventoryOpened);
      this.events.off('inventory-closed', onInventoryClosed);
      this.events.off('pause-opened', onPauseOpened);
      this.events.off('pause-closed', onPauseClosed);
    });
  }

  spawnCaveEnemies(specs, obstacles, groundLayer) {
    this.enemies = [];
    this.boss = null;
    if (gameState.isMonsterSpawnsDisabled()) {
      return;
    }

    const summonMinion = (mx, my, type = 'bat') => {
      const minion = new Enemy(this, mx, my, type, this.knight, { isCave: true });
      this.physics.add.collider(minion, obstacles);
      this.physics.add.collider(minion, groundLayer);
      for (const other of this.enemies) {
        if (other.active && !other.isDead) {
          this.physics.add.collider(minion, other);
        }
      }
      this.enemies.push(minion);
      return minion;
    };

    for (const spec of specs) {
      if (spec.bossId && gameState.isBossDefeated(spec.bossId)) {
        continue;
      }
      const isGuardian = spec.type === 'cave_guardian';
      const enemy = isGuardian
        ? new CaveBoss(this, spec.x, spec.y, this.knight, {
            bossId: spec.bossId || 'cave_guardian',
            onSummonMinion: summonMinion,
            onDefeat: (defeatedEnemy) => {
              this.handleGuardianDefeated(defeatedEnemy);
            },
          })
        : new Enemy(this, spec.x, spec.y, spec.type, this.knight, {
            bossId: spec.bossId || null,
            isCave: true,
          });
      if (isGuardian) {
        this.boss = enemy;
      }
      this.physics.add.collider(enemy, obstacles);
      this.physics.add.collider(enemy, groundLayer);
      this.enemies.push(enemy);
    }

    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        this.physics.add.collider(this.enemies[i], this.enemies[j]);
      }
    }
  }

  handleGuardianDefeated(boss) {
    if (!gameState.isBossAwake('cave_guardian') || gameState.isBossDefeated('cave_guardian')) {
      return;
    }
    if (!gameState.markBossDefeated('cave_guardian')) {
      return;
    }
    gameState.addItem('guardian_shield', 1);
    gameState.addItem('rare_crystal', 2);
    gameState.addItem('steel_ore', 2);
    gameState.addItem('large_potion', 1);
    saveGame(this, { force: true });

    this.showFloatingBanner(
      boss.x,
      boss.y - 34,
      'Muhafız Yenildi! +Muhafız Kalkanı, +2 Kristal, +2 Çelik',
      '#a8e6cf'
    );
    if (gameState.royalQuests?.ancient_power?.status === 'completed') {
      this.events.emit('show-notice', {
        message: 'Görev Tamamlandı: Kadim Güç',
        subtitle: "Ödülün için Kral Ahmet Han'a dön!",
        tone: 'success',
        duration: 3600,
      });
    }
  }

  handleSwordHit(hitbox) {
    for (const enemy of this.enemies) {
      if (!enemy.active || enemy.isDead) continue;
      const hitRadius = enemy.isBoss ? 28 : 16;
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
            .text(enemy.x, enemy.y - 22, isCrit ? `-${dealt}!` : `-${dealt}`, {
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
            onComplete: () => dmgText.destroy(),
          });
        }
      }
    }
  }

  showFloatingBanner(x, y, message, color = '#ffdf73') {
    const pop = this.add
      .text(x, y, message, {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color,
        backgroundColor: '#1e1822eb',
        padding: { x: 4, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(10002);

    this.tweens.add({
      targets: pop,
      y: pop.y - 18,
      alpha: 0,
      duration: 1800,
      onComplete: () => pop.destroy(),
    });
  }

  openCaveChest(chest) {
    const res = gameState.claimChest(chest.id, chest.rewards);
    if (!res.ok) return;
    if (chest.sprite) {
      chest.sprite.setTexture('chest_open');
    }
    saveGame(this);

    const parts = [];
    if (res.gold > 0) parts.push(`+${res.gold} Altın`);
    if (res.xp > 0) parts.push(`+${res.xp} DP`);
    for (const [itemId, qty] of Object.entries(res.items)) {
      const labelMap = {
        potion: 'İksir',
        large_potion: 'Büyük İksir',
        iron: 'Demir',
        steel_ore: 'Çelik Cevheri',
        rare_crystal: 'Kristal',
      };
      parts.push(`+${qty} ${labelMap[itemId] || itemId}`);
    }
    this.showFloatingBanner(
      chest.x,
      chest.y - 18,
      parts.join('  '),
      '#ffdf73'
    );
  }

  collectResource(node) {
    const res = gameState.collectResourceNode(node.id, node.itemId, node.qty);
    if (!res.ok) return;
    if (node.sprite) {
      node.sprite.setTexture('vein_depleted');
    }
    if (node.glowSprite && node.glowSprite.active) {
      node.glowSprite.setVisible(false);
      node.glowSprite.destroy();
      node.glowSprite = null;
    }
    saveGame(this);
    if (res.questUpdate) {
      const q = res.questUpdate;
      const done = q.status === 'completed';
      this.showFloatingBanner(
        node.x,
        node.y - 16,
        done
          ? `Mor Kristal: ${q.progress}/${q.target} — Krala Dön!`
          : `Mor Kristal: ${q.progress}/${q.target}`,
        done ? '#a8e6cf' : '#e5b8ff'
      );
      if (done) {
        this.events.emit('show-notice', {
          message: 'Görev Tamamlandı: Mor Kristaller',
          subtitle: "3 Mor Kristal'i Kral Ahmet Han'a teslim et!",
          tone: 'success',
          duration: 3600,
        });
      }
      return;
    }
    this.showFloatingBanner(
      node.x,
      node.y - 16,
      `+${res.qty} ${res.item.name}`,
      '#a8e6cf'
    );
  }

  updateZoneIndicator() {
    const tx = Math.floor(this.knight.x / 16);
    const ty = Math.floor(this.knight.y / 16);
    const match = this.zones.find(
      (z) => tx >= z.x1 && tx <= z.x2 && ty >= z.y1 && ty <= z.y2
    );
    if (!match || match.id === this.currentZoneId) return;

    this.currentZoneId = match.id;
    if (Object.prototype.hasOwnProperty.call(gameState.discoveredAreas, match.id)) {
      gameState.discoveredAreas[match.id] = true;
    }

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

  positionContextPrompt(x, y, text, color = '#ffdf73') {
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
      Boolean(this.knight?.isDead);

    this.knight.update(locked, delta);
    if (this.playerLight) {
      this.playerLight.setPosition(this.knight.x, this.knight.y - 4);
    }
    this.atmosphere.update(time, delta);
    this.updateZoneIndicator();

    for (const enemy of this.enemies) {
      if (!enemy.active || enemy.isDead) continue;
      if (locked) {
        enemy.setVelocity(0, 0);
      } else {
        enemy.updateEnemy(delta);
      }
    }
    if (this.projectileSystem) {
      this.projectileSystem.update(delta, locked);
    }

    let closest = null;
    if (!locked) {
      let bestDist = Infinity;

      for (const chest of this.chests) {
        if (gameState.isChestOpened(chest.id)) continue;
        const d = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          chest.x,
          chest.y
        );
        if (d < 28 && d < bestDist) {
          bestDist = d;
          closest = { type: 'chest', chest };
        }
      }

      for (const node of this.resourceNodes) {
        if (gameState.isNodeCollected(node.id)) continue;
        const d = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          node.x,
          node.y
        );
        if (d < 28 && d < bestDist) {
          bestDist = d;
          closest = { type: 'node', node };
        }
      }

      const exitDist = Phaser.Math.Distance.Between(
        this.knight.x,
        this.knight.y,
        this.exitPos.x,
        this.exitPos.y
      );
      if (exitDist < 30 && exitDist < bestDist) {
        bestDist = exitDist;
        closest = { type: 'exit' };
      }
    }

    if (closest?.type === 'chest') {
      this.positionContextPrompt(
        closest.chest.x,
        closest.chest.y - 20,
        '[E] Sandığı Aç',
        '#ffdf73'
      );
    } else if (closest?.type === 'node') {
      this.positionContextPrompt(
        closest.node.x,
        closest.node.y - 20,
        closest.node.label,
        '#a8e6cf'
      );
    } else if (closest?.type === 'exit') {
      this.positionContextPrompt(
        this.exitPos.x,
        this.exitPos.y - 20,
        '[E] Mağaradan Çık',
        '#a8e6cf'
      );
    } else {
      this.contextPrompt.setVisible(false);
    }

    if (Phaser.Input.Keyboard.JustDown(this.interactKey) && !locked) {
      if (closest?.type === 'chest') {
        this.openCaveChest(closest.chest);
      } else if (closest?.type === 'node') {
        this.collectResource(closest.node);
      } else if (closest?.type === 'exit') {
        saveGame(this, { silent: true });
        this.scene.stop('UIScene');
        this.scene.start('VillageScene', {
          spawnPos: this.returnPos,
          facing: 'down',
        });
      }
    }
  }
}

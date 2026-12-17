
import Phaser from 'phaser';
import { generateAllAssets } from '../assets/PixelArtGenerator.js';
import { Knight } from '../entities/Knight.js';
import { NPC } from '../entities/NPC.js';
import { WorldAtmosphere } from '../systems/WorldAtmosphere.js';
import { CinematicDialogueManager } from '../systems/CinematicDialogueManager.js';
import { soundFX } from '../systems/SoundFX.js';
import { gameState, DEFAULT_VILLAGE_SPAWN } from '../systems/GameState.js';
import {
  registerActiveScene,
  unregisterActiveScene,
  saveGame,
} from '../systems/SaveManager.js';

export class InteriorScene extends Phaser.Scene {
  constructor() {
    super({ key: 'InteriorScene' });
    this.dialogueOpen = false;
    this.chestOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.isResting = false;
    this.isCutscenePlaying = false;
    this.activeNPC = null;
  }

  init(data) {
    this.buildingType = data.target || 'player_house';
    this.buildingLabel = data.label || 'Bina';
    this.returnPos = data.returnPos || { ...DEFAULT_VILLAGE_SPAWN };
    this.spawnPos = data?.spawnPos || null;
    this.spawnFacing = data?.facing || 'up';
  }

  create() {
    generateAllAssets(this);

    this.dialogueOpen = false;
    this.chestOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.isResting = false;
    this.isCutscenePlaying = false;
    this.activeNPC = null;
    this.npcs = [];
    this.seats = [];
    this.interactables = [];
    this.ambientTimers = [];
    this.roomWindowGraphics = null;
    this.nightSnowOverlay = null;

    const dims = {
      tavern: { w: 288, h: 208, zoom: 2.6 },
      blacksmith: { w: 272, h: 192, zoom: 2.75 },
      market: { w: 272, h: 192, zoom: 2.75 },
      bakery: { w: 256, h: 184, zoom: 2.85 },
    };
    const { w: roomW, h: roomH, zoom } = dims[this.buildingType] || {
      w: 240,
      h: 176,
      zoom: 2.9,
    };
    this.mapWidth = roomW;
    this.mapHeight = roomH;

    this.physics.world.setBounds(16, 36, roomW - 32, roomH - 52);

    this.createInteriorAnimations();
    this.drawRoomShell(roomW, roomH);

    this.obstacles = this.physics.add.staticGroup();
    this.atmosphere = new WorldAtmosphere(this, { isInterior: true });
    this.atmosphere.create();

    this.buildSpecificInterior(roomW, roomH);

    const spawnX = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.x, 24, roomW - 24)
      : roomW / 2;
    const spawnY = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.y, 44, roomH - 24)
      : roomH - 36;

    this.knight = new Knight(this, spawnX, spawnY);
    this.knight.facing = this.spawnFacing;
    this.knight.playState('idle', this.spawnFacing, true);
    this.physics.add.collider(this.knight, this.obstacles);

    registerActiveScene(this);
    saveGame(this, { silent: true });

    const autoSaveTimer = this.time.addEvent({
      delay: 10000,
      loop: true,
      callback: () => saveGame(this),
    });
    this.ambientTimers.push(autoSaveTimer);

    for (const npc of this.npcs) {
      this.physics.add.collider(this.knight, npc);
      if (npc.body && !npc.body.isStatic) {
        this.physics.add.collider(npc, this.obstacles);
      }
    }
    for (let i = 0; i < this.npcs.length; i++) {
      for (let j = i + 1; j < this.npcs.length; j++) {
        this.physics.add.collider(this.npcs[i], this.npcs[j]);
      }
    }

    const cam = this.cameras.main;
    cam.setZoom(zoom);
    cam.centerOn(roomW / 2, roomH / 2);
    cam.roundPixels = true;

    this.scene.launch('UIScene', {
      knight: this.knight,
      sourceScene: 'InteriorScene',
    });

    this.contextPrompt = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#ffdf73',
        backgroundColor: '#1e1822cc',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(10000)
      .setVisible(false);

    this.interactKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.E
    );
    this.cinematicDialogue = new CinematicDialogueManager(this);

    this.exitPos = {
      x: roomW / 2,
      y: roomH - 22,
    };

    const onDialogueClosed = () => {
      this.dialogueOpen = false;
      if (this.activeNPC) {
        this.activeNPC.stopTalking();
        this.activeNPC = null;
      }
    };
    const onChestClosed = () => {
      this.chestOpen = false;
    };
    const onShopClosed = () => {
      this.shopOpen = false;
      if (this.activeNPC) {
        this.activeNPC.stopTalking();
        this.activeNPC = null;
      }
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
    this.events.on('chest-closed', onChestClosed);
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
      this.events.off('dialogue-closed', onDialogueClosed);
      this.events.off('chest-closed', onChestClosed);
      this.events.off('shop-closed', onShopClosed);
      this.events.off('inventory-opened', onInventoryOpened);
      this.events.off('inventory-closed', onInventoryClosed);
      this.events.off('pause-opened', onPauseOpened);
      this.events.off('pause-closed', onPauseClosed);
      for (const timer of this.ambientTimers) {
        if (timer) timer.remove(false);
      }
      this.ambientTimers = [];
    });
  }

  createInteriorAnimations() {
    if (!this.anims.exists('fireplace-burn')) {
      this.anims.create({
        key: 'fireplace-burn',
        frames: [
          { key: 'fireplace', frame: 0 },
          { key: 'fireplace', frame: 1 },
          { key: 'fireplace', frame: 2 },
        ],
        frameRate: 6,
        repeat: -1,
      });
    }

    if (!this.anims.exists('torch-flicker')) {
      this.anims.create({
        key: 'torch-flicker',
        frames: [
          { key: 'torch_wall', frame: 0 },
          { key: 'torch_wall', frame: 1 },
          { key: 'torch_wall', frame: 2 },
        ],
        frameRate: 7,
        repeat: -1,
      });
    }

    if (!this.anims.exists('forge-burn')) {
      this.anims.create({
        key: 'forge-burn',
        frames: [
          { key: 'forge', frame: 0 },
          { key: 'forge', frame: 1 },
          { key: 'forge', frame: 2 },
        ],
        frameRate: 7,
        repeat: -1,
      });
    }

    if (!this.anims.exists('stone-oven-burn')) {
      this.anims.create({
        key: 'stone-oven-burn',
        frames: [
          { key: 'stone_oven', frame: 0 },
          { key: 'stone_oven', frame: 1 },
          { key: 'stone_oven', frame: 2 },
        ],
        frameRate: 6,
        repeat: -1,
      });
    }
  }

  drawRoomShell(roomW, roomH) {
    const palettes = {
      tavern: {
        floor: 0x6e4228,
        plank: 0x59341e,
        wall: 0x452d1f,
        rug: 'rug_red'
      },
      player_house: {
        floor: 0x8a5836,
        plank: 0x734628,
        wall: 0x543c2c,
        rug: 'rug_red'
      },
      blacksmith: {
        floor: 0x514c54,
        plank: 0x3e3a42,
        wall: 0x322a2d,
        rug: null
      },
      market: {
        floor: 0x875f3d,
        plank: 0x704d30,
        wall: 0x4d3829,
        rug: 'rug_market'
      },
      elder_house: {
        floor: 0x6b4b63,
        plank: 0x54394d,
        wall: 0x432b40,
        rug: 'rug_blue'
      },
      bakery: {
        floor: 0x996b45,
        plank: 0x805634,
        wall: 0x5c3e26,
        rug: 'rug_bakery'
      },
    };

    const pal = palettes[this.buildingType] || palettes.player_house;

    const g = this.add.graphics();

    g.fillStyle(0x141013, 1);
    g.fillRect(0, 0, roomW, roomH);

    g.fillStyle(pal.floor, 1);
    g.fillRect(16, 36, roomW - 32, roomH - 52);

    g.fillStyle(pal.plank, 1);

    for (let y = 36; y < roomH - 16; y += 10) {
      g.fillRect(16, y, roomW - 32, 2);
    }

    g.fillStyle(pal.wall, 1);
    g.fillRect(16, 10, roomW - 32, 26);

    g.lineStyle(2, 0x241812, 1);
    g.strokeRect(16, 10, roomW - 32, roomH - 26);

    this.roomW = roomW;
    this.roomH = roomH;
    this.roomWindowGraphics = this.add.graphics().setDepth(20);
    const hour = (gameState.timeMinutes % 1440) / 60;
    const isSnowNight = gameState.isFinalPortalActive() || hour < 6.5 || hour >= 18;
    this.drawRoomWindows(roomW, isSnowNight);

    this.add
      .text(roomW / 2, 18, this.buildingLabel, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f5d782',
        backgroundColor: '#1e1822aa',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(25);

    if (pal.rug) {
      this.add.image(roomW / 2, roomH / 2 + 8, pal.rug)
        .setDepth(1);
    }

    g.fillStyle(0x9e3b33, 1);
    g.fillRect(roomW / 2 - 14, roomH - 26, 28, 10);
  }

  drawRoomWindows(roomW, isSnowNight = false) {
    if (!this.roomWindowGraphics) return;
    const wg = this.roomWindowGraphics;
    wg.clear();
    const skyColor = isSnowNight ? 0x0c1633 : 0x9ec7eb;
    for (const wx of [44, roomW - 60]) {
      wg.fillStyle(0x2a1d17, 1);
      wg.fillRect(wx, 15, 16, 14);
      wg.fillStyle(skyColor, 1);
      wg.fillRect(wx + 2, 17, 12, 10);
      wg.fillStyle(0xf2f8ff, 0.92);
      wg.fillRect(wx + 3, 19, 2, 2);
      wg.fillRect(wx + 9, 18, 2, 2);
      wg.fillRect(wx + 5, 23, 2, 2);
      wg.fillRect(wx + 11, 24, 2, 2);
      // Snow sill along the bottom edge of each window
      wg.fillRect(wx + 1, 26, 14, 2);
      wg.fillStyle(0x4a3525, 1);
      wg.fillRect(wx + 7, 17, 2, 10);
      wg.fillRect(wx + 2, 21, 12, 2);
    }
  }

  addProp(x, y, key, bw = 14, bh = 10, ox = 2, oy = 4, depthOff = 0) {
    const s = this.add.sprite(x, y, key).setDepth(y + depthOff);

    this.physics.add.existing(s, true);
    s.body.setSize(bw, bh);
    s.body.setOffset(ox, oy);

    this.obstacles.add(s);

    return s;
  }

  addWallTorch(x, y) {
    const torch = this.add.sprite(x, y, 'torch_wall')
      .setDepth(y);

    torch.play('torch-flicker');

    this.atmosphere.addLightSource(x, y - 4, {
      scale: 0.85,
      tint: 0xffc47a,
      alpha: 0.22,
      alwaysOn: true
    });

    return torch;
  }

  drawBlacksmithRack(x, y) {
    const rack = this.add.graphics();
    rack.setDepth(y);

    rack.fillStyle(0x211820, 1);
    rack.fillRect(x - 30, y, 64, 7);

    rack.fillStyle(0x71452b, 1);
    rack.fillRect(x - 28, y + 1, 60, 4);

    const swordPositions = [x - 19, x - 1, x + 17];

    for (const sx of swordPositions) {
      rack.fillStyle(0xb7c5d5, 1);
      rack.fillRect(sx, y - 14, 4, 15);

      rack.fillStyle(0xe1e9ef, 1);
      rack.fillRect(sx + 1, y - 13, 1, 12);

      rack.fillStyle(0xe0ad43, 1);
      rack.fillRect(sx - 3, y - 1, 10, 3);

      rack.fillStyle(0x603421, 1);
      rack.fillRect(sx + 1, y + 2, 2, 6);
    }

    rack.fillStyle(0x39251d, 1);
    rack.fillRect(x - 27, y + 6, 4, 7);
    rack.fillRect(x + 26, y + 6, 4, 7);

    return rack;
  }

  addInteriorNPC(x, y, key, name, role, lines, options = {}) {
    const npc = new NPC(this, x, y, key, name, role, lines, {
      isStatic: options.behavior !== 'patrol',
      ...options,
    });

    this.npcs.push(npc);

    return npc;
  }

  buildSpecificInterior(roomW, roomH) {
    if (this.buildingType === 'tavern') {
      this.buildTavern(roomW, roomH);
    } else if (this.buildingType === 'player_house') {
      this.buildPlayerHouse(roomW, roomH);
    } else if (this.buildingType === 'blacksmith') {
      this.buildBlacksmith(roomW, roomH);
    } else if (this.buildingType === 'market') {
      this.buildMarket(roomW, roomH);
    } else if (this.buildingType === 'elder_house') {
      this.buildElderHouse(roomW, roomH);
    } else {
      this.buildBakery(roomW, roomH);
    }
  }

  buildTavern(roomW, roomH) {
    this.addWallTorch(28, 28);
    this.addWallTorch(roomW - 28, 28);

    this.add.image(90, 22, 'painting').setDepth(22);

    const fp = this.addProp(
      roomW - 58, 36,
      'fireplace',
      28, 14, 2, 20, 8
    );

    fp.play('fireplace-burn');

    this.atmosphere.addLightSource(roomW - 58, 42, {
      scale: 2.0,
      tint: 0xff8c3b,
      alpha: 0.52,
      alwaysOn: true
    });

    this.add.image(66, 26, 'shelf_bottles').setDepth(26);
    this.add.image(102, 26, 'shelf_bottles').setDepth(26);

    this.addProp(84, 62, 'tavern_bar', 60, 14, 2, 6, 8);
    this.addProp(32, 56, 'barrel', 12, 10, 2, 4);
    this.addProp(32, 74, 'barrel', 12, 10, 2, 4);

    this.addInteriorNPC(
      84,
      46,
      'npc_innkeeper',
      'Hancı Barnaby',
      'Hancı',
      () => {
        if (!gameState.quests.tavernGreeting) {
          gameState.quests.tavernGreeting = true;
          gameState.addXp(15);
          saveGame(this);
        }

        const lines = [
          'Altın Kadeh Hanı\'na hoş geldin, Şövalye Kaan! Şömine başında yerin her zaman hazır.',
          'Bu gece güvecimiz pek lezzetli, yorgun yolcular hep buraya sığınır.',
        ];
        if (gameState.isRestRequired()) {
          lines.push(
            'Çok yorulmuş görünüyorsun, şövalye. Sağ alt köşedeki konuk yatağımız senin için hazır; [E] ile dinlenip uyuyabilirsin.'
          );
        }
        return lines;
      },
      {
        facing: 'down',
        chatMessages: ['Taze bira!', 'Şömineye odun atın!']
      }
    );

    this.addProp(78, 130, 'table_wood', 32, 14, 2, 6, 6);
    this.addProp(56, 130, 'chair_wood', 10, 10, 2, 6);
    this.addProp(100, 130, 'chair_wood', 10, 10, 2, 6);

    this.seats.push({
      x: 100,
      y: 127,
      dir: 'left',
      label: 'Sandalye'
    });

    this.addInteriorNPC(
      56,
      126,
      'npc_patron',
      'Yolcu Cedric',
      'Müşteri',
      [
        'Bu handaki sıcak çorba bütün yorgunluğumu aldı!',
        'Fısıltı Ormanı tarafından geldiğimi söylesem inanmazsın, ağaçların arasında parlayan mantarlar vardı.'
      ],
      {
        behavior: 'sit',
        facing: 'right',
        chatMessages: ['*Yudumlar*', 'Harika güveç!']
      }
    );

    this.addProp(206, 118, 'table_wood', 32, 14, 2, 6, 6);
    this.addProp(184, 118, 'chair_wood', 10, 10, 2, 6);
    this.addProp(228, 118, 'chair_wood', 10, 10, 2, 6);

    this.addInteriorNPC(
      184,
      114,
      'npc_villager',
      'Ozan Pip',
      'Ozan',
      [
        'Şövalye! Senin kahramanlıklarını anlatan yeni bir balad besteliyorum!',
        'Hana ne zaman gelsen ateşi ve muhabbeti burada bulacaksın.'
      ],
      {
        behavior: 'sit',
        facing: 'right',
        chatMessages: ['♪ La la la ♪', 'Harika bir akşam!']
      }
    );

    this.addInteriorNPC(
      228,
      114,
      'npc_merchant',
      'Kervancı Bram',
      'Tüccar',
      [
        'Pazar meydanı yarın daha da kalabalık olacak.',
        'Hanın fıçıları tıklım tıklım dolu, bu gece erkenden dinlenmeli.'
      ],
      {
        behavior: 'sit',
        facing: 'left',
        chatMessages: ['Şerefe!', 'İyi ticaret!']
      }
    );

    this.addProp(254, 166, 'bed', 20, 24, 2, 6, 8);
    this.interactables.push({
      x: 254,
      y: 166,
      range: 34,
      label: '[E] Dinlen ve Uyu',
      action: () => this.sleepInBed(254, 164, { x: 228, y: 166 }),
    });

    const h = gameState.getHour();
    if (h >= 19 || h < 6) {
      const elena = this.addInteriorNPC(
        100,
        127,
        'npc_villager',
        'Köylü Elena',
        'Köylü',
        [
          'Akşam olunca hanın sıcaklığına sığınmak gibisi yok, Şövalye Kaan.',
          'Yarın sabah güneş doğunca yine köy meydanında olacağım.',
        ],
        {
          behavior: 'sit',
          facing: 'left',
          chatMessages: ['Sıcacık şömine...', 'İyi akşamlar!'],
        }
      );
      elena.isNightVisitor = true;

      const lyra = this.addInteriorNPC(
        142,
        74,
        'npc_baker',
        'Gezgin Tüccar Lyra',
        'Gezgin',
        [
          'Uzun bir günün ardından Altın Kadeh Hanı\'nda dinleniyorum.',
          'Gece dışarıda canavarlar dolaşabiliyor, dikkatli ol şövalye!',
        ],
        {
          behavior: 'idle',
          facing: 'down',
          chatMessages: ['Han çok huzurlu.', 'Dinlenme vakti.'],
        }
      );
      lyra.isNightVisitor = true;
    }
  }

  buildPlayerHouse(roomW, roomH) {
    this.addWallTorch(32, 28);
    this.addWallTorch(roomW - 32, 28);

    this.add.image(roomW / 2, 23, 'painting').setDepth(23);

    this.addProp(44, 58, 'bed', 20, 24, 2, 6, 8);

    this.interactables.push({
      x: 44,
      y: 66,
      range: 34,
      label: '[E] Dinlen ve Uyu',
      action: () => this.sleepInBed(44, 56, { x: 64, y: 66 })
    });

    this.addProp(194, 52, 'wardrobe', 20, 16, 2, 12, 8);
    this.addProp(164, 54, 'chest', 16, 10, 1, 4, 4);

    this.interactables.push({
      x: 164,
      y: 60,
      label: '[E] Sandığı Aç',
      action: () => {
        this.chestOpen = true;
        this.events.emit('open-chest');
      }
    });

    this.addProp(176, 114, 'table_wood', 32, 14, 2, 6, 6);
    this.addProp(152, 114, 'chair_wood', 10, 10, 2, 6);

    this.seats.push({
      x: 152,
      y: 111,
      dir: 'right',
      label: 'Sandalye'
    });

    this.addProp(40, 124, 'barrel', 12, 10, 2, 4);
  }

  clearNightVisitors() {
    this.npcs = this.npcs.filter((npc) => {
      if (!npc || !npc.isNightVisitor) return true;
      if (npc.nameTag) npc.nameTag.destroy();
      if (npc.prompt) npc.prompt.destroy();
      if (npc.bubble) npc.bubble.destroy();
      if (npc.active) npc.destroy();
      return false;
    });
  }

  sleepInBed(bx, by, wakePos = null) {
    if (this.isResting || this.isCutscenePlaying || this.knight.isSleeping) return;

    const triggerFinalNightWake = gameState.shouldTriggerFinalNightWake();

    this.isResting = true;
    this.isCutscenePlaying = triggerFinalNightWake;
    this.contextPrompt.setVisible(false);
    for (const npc of this.npcs) {
      npc.setPromptVisible(false);
    }

    this.knight.sleepAt(bx, by, wakePos);
    this.cameras.main.fadeOut(triggerFinalNightWake ? 700 : 500, 8, 10, 22);

    if (triggerFinalNightWake) {
      this.playFinalNightWakeCutscene();
      return;
    }

    const restTimer = this.time.delayedCall(550, () => {
      if (!this.scene.isActive() || !this.isResting) return;

      const res = gameState.completeRestAndSleep();
      this.clearNightVisitors();
      this.knight.resetCombatState();
      this.knight.standUp();
      saveGame(this, { force: true });

      const fadeInTimer = this.time.delayedCall(220, () => {
        if (!this.scene.isActive()) return;
        this.cameras.main.fadeIn(500, 10, 10, 20);

        const finishTimer = this.time.delayedCall(500, () => {
          if (!this.scene.isActive()) return;
          this.isResting = false;

          let subtitle = `Gün ${res.day} • ${res.time} • Canın tamamen yenilendi.`;
          if (res.unlockedQuestId) {
            subtitle = `Gün ${res.day} • ${res.time} • Canın yenilendi. Yeni görev için Kral ile görüş!`;
          } else if (res.completedFor === 'ancient_power') {
            subtitle = `Gün ${res.day} • ${res.time} • Canın yenilendi. Krallık artık huzur içinde!`;
          }

          this.events.emit('show-notice', {
            message: 'Yeni güne uyandın',
            subtitle,
            tone: 'success',
            duration: 3400,
          });
        });
        this.ambientTimers.push(finishTimer);
      });
      this.ambientTimers.push(fadeInTimer);
    });
    this.ambientTimers.push(restTimer);
  }

  playFinalNightWakeCutscene() {
    const cam = this.cameras.main;
    const blackIntroTimer = this.time.delayedCall(750, () => {
      if (!this.scene.isActive()) return;

      gameState.completeRestAndSleep();
      this.drawRoomWindows(this.roomW, true);
      if (this.atmosphere?.overlay) {
        this.atmosphere.overlay.setFillStyle(0x0a132c, 0.36);
      }
      this.knight.resetCombatState();
      this.knight.standUp();
      this.knight.facing = 'down';
      this.knight.playState('idle', 'down', true);

      // Dramatic dark winter text while screen is black
      const nightTitle = this.add
        .text(
          cam.width / 2,
          cam.height / 2,
          'GECE YARISI • DIŞARIDA YOĞUN KAR FIRTINASI...\nOrmandan gelen karanlık bir sarsıntı uykunu bölüyor.',
          {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#cfe3f5',
            align: 'center',
            lineSpacing: 8,
          }
        )
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(20000)
        .setAlpha(0);

      soundFX.playPortalRumble();
      this.tweens.add({
        targets: nightTitle,
        alpha: 1,
        duration: 450,
        hold: 1100,
        yoyo: true,
        onComplete: () => {
          if (nightTitle.active) nightTitle.destroy();
        },
      });

      const wakeRevealTimer = this.time.delayedCall(2100, () => {
        if (!this.scene.isActive()) return;

        // Spawn 2 Royal Guards rushing in from the door
        const doorX = this.roomW / 2;
        const doorY = this.roomH - 34;
        const guardA = this.addInteriorNPC(
          doorX - 16,
          doorY,
          'npc_guard',
          'Yüzbaşı Roland',
          'Kraliyet Muhafızı',
          ['Acele etmeliyiz, Şövalye Kaan!'],
          { behavior: 'idle', isStatic: true, facing: 'up' }
        );
        const guardB = this.addInteriorNPC(
          doorX + 16,
          doorY,
          'npc_guard',
          'Muhafız Gideon',
          'Kraliyet Muhafızı',
          ['Portal büyümeye devam ediyor!'],
          { behavior: 'idle', isStatic: true, facing: 'up' }
        );
        guardA.isNightVisitor = true;
        guardB.isNightVisitor = true;

        cam.fadeIn(650, 8, 12, 26);

        const targetAx = Phaser.Math.Clamp(this.knight.x - 24, 34, this.roomW - 34);
        const targetAy = Phaser.Math.Clamp(this.knight.y + 24, 52, this.roomH - 38);
        const targetBx = Phaser.Math.Clamp(this.knight.x + 12, 34, this.roomW - 34);
        const targetBy = Phaser.Math.Clamp(this.knight.y + 30, 52, this.roomH - 38);

        guardA.play('npc_guard-walk-up', true);
        guardB.play('npc_guard-walk-up', true);

        this.tweens.add({
          targets: guardA,
          x: targetAx,
          y: targetAy,
          duration: 850,
          ease: 'Sine.easeOut',
          onUpdate: () => guardA.syncLabels(),
          onComplete: () => {
            if (guardA.active) guardA.faceToward(this.knight.x, this.knight.y);
          },
        });
        this.tweens.add({
          targets: guardB,
          x: targetBx,
          y: targetBy,
          duration: 920,
          ease: 'Sine.easeOut',
          onUpdate: () => guardB.syncLabels(),
          onComplete: () => {
            if (guardB.active) guardB.faceToward(this.knight.x, this.knight.y);
          },
        });

        const dlgTimer = this.time.delayedCall(980, () => {
          if (!this.scene.isActive() || !this.cinematicDialogue) return;
          this.knight.faceToward(guardA.x, guardA.y);

          this.cinematicDialogue.start({
            cinematic: true,
            letterbox: true,
            hideGameplayHud: true,
            worldLabelsToDim: [
              ...this.npcs.map((n) => n.nameTag),
            ],
            actors: {
              roland: {
                preset: 'guard',
                target: guardA,
                speaker: 'Yüzbaşı Roland',
                portrait: 'portrait_guard',
                side: 'left',
                zoom: 3.4,
              },
              gideon: {
                preset: 'guard',
                target: guardB,
                speaker: 'Muhafız Gideon',
                portrait: 'portrait_guard',
                side: 'left',
                zoom: 3.4,
              },
              knight: {
                preset: 'knight',
                target: this.knight,
                speaker: 'Şövalye Kaan',
                portrait: 'portrait_knight',
                side: 'right',
                zoom: 3.4,
              },
            },
            twoShot: {
              actors: ['roland', 'knight'],
              zoom: 2.85,
            },
            steps: [
              {
                speakerId: 'roland',
                shot: 'speaker',
                emphasis: true,
                text: 'Uyanın, Şövalye Kaan! Acil bir durum var! Gece yarısı dışarıda şiddetli bir kar fırtınası başladı!',
              },
              {
                speakerId: 'knight',
                expression: 'surprised',
                shot: 'speaker',
                text: 'Yüzbaşı Roland?! Bu saatte, bu kar fırtınasında ne oldu?',
              },
              {
                speakerId: 'gideon',
                shot: 'speaker',
                emphasis: true,
                text: "Fısıldayan Orman'ın derinliklerinde devasa ve korkunç bir karanlık portal açıldı! İçinden sızan uğursuz enerji tüm krallığı tehdit ediyor!",
              },
              {
                speakerId: 'roland',
                shot: 'twoShot',
                emphasis: true,
                text: 'Kral Ahmet Han adına seni almaya geldik, ancak saraya gidip vakit kaybedemeyiz. Muhafızlar dışarıda hazır; kılıcını kuşan ve bizimle doğruca ormandaki portala gel!',
              },
              {
                speakerId: 'knight',
                expression: 'serious',
                shot: 'speaker',
                text: 'Hazırım, Yüzbaşı! Krallığı bu karanlıktan korumak için hemen yola çıkıyoruz!',
              },
            ],
            onComplete: () => {
              gameState.startFinalQuestFromNightWake();
              saveGame(this, { force: true });

              // Guards step out to wait outside with the player
              for (const g of [guardA, guardB]) {
                if (!g || !g.active) continue;
                g.play('npc_guard-walk-down', true);
                this.tweens.add({
                  targets: g,
                  x: doorX,
                  y: doorY + 4,
                  alpha: 0,
                  duration: 500,
                  onUpdate: () => g.syncLabels(),
                  onComplete: () => {
                    if (g.nameTag) g.nameTag.destroy();
                    if (g.prompt) g.prompt.destroy();
                    if (g.bubble) g.bubble.destroy();
                    if (g.active) g.destroy();
                  },
                });
              }
              this.npcs = this.npcs.filter((n) => n !== guardA && n !== guardB);

              this.isResting = false;
              this.isCutscenePlaying = false;
              this.events.emit('show-notice', {
                message: 'SON GÖREV BAŞLADI: PORTALIN ÖTESİ',
                subtitle: "Dışarı çık ve muhafızlarla birlikte Fısıldayan Orman'daki portala git!",
                tone: 'warning',
                duration: 4200,
              });
            },
          });
        });
        this.ambientTimers.push(dlgTimer);
      });
      this.ambientTimers.push(wakeRevealTimer);
    });
    this.ambientTimers.push(blackIntroTimer);
  }

  buildBlacksmith(roomW, roomH) {
    this.addWallTorch(28, 28);
    this.addWallTorch(roomW - 28, 28);

    // Wall-mounted crossed swords & weapon plaques
    this.add.image(116, 22, 'wall_swords').setDepth(22);
    this.add.image(174, 22, 'wall_swords').setDepth(22);

    // Animated burning forge + warm firelight + rising ember sparks
    const forge = this.addProp(52, 46, 'forge', 26, 14, 3, 14, 8);
    forge.play('forge-burn');

    this.atmosphere.addLightSource(52, 50, {
      scale: 1.55,
      tint: 0xff7b29,
      alpha: 0.42,
      alwaysOn: true,
    });

    const emberTimer = this.time.addEvent({
      delay: 320,
      loop: true,
      callback: () => {
        if (!this.scene.isActive()) return;
        const spark = this.add
          .rectangle(
            52 + Phaser.Math.Between(-6, 6),
            44,
            2,
            2,
            Phaser.Utils.Array.GetRandom([0xffaa33, 0xff5522, 0xfff099]),
            0.9
          )
          .setDepth(120);
        this.tweens.add({
          targets: spark,
          y: spark.y - Phaser.Math.Between(12, 22),
          x: spark.x + Phaser.Math.Between(-5, 5),
          alpha: 0,
          duration: 520,
          onComplete: () => spark.destroy(),
        });
      },
    });
    this.ambientTimers.push(emberTimer);

    // Large anvil & smithing hammer
    this.addProp(90, 62, 'anvil_hammer', 18, 10, 3, 6, 4);

    // Weapon racks & wall rack
    this.drawBlacksmithRack(150, 40);
    this.addProp(218, 52, 'weapon_rack_full', 42, 14, 3, 12, 8);

    // Displayed Iron & Gold Armor stands
    this.addProp(42, 96, 'armor_stand', 16, 10, 3, 18, 10);
    this.addProp(42, 134, 'armor_stand_gold', 16, 10, 3, 18, 10);

    // Iron ore piles & metal supplies
    this.addProp(228, 94, 'ore_pile', 16, 10, 3, 5);
    this.addProp(228, 126, 'crate', 12, 9, 2, 4);
    this.addProp(206, 144, 'barrel', 12, 10, 2, 4);
    this.addProp(82, 140, 'ore_pile', 16, 10, 3, 5);

    // Blacksmith equipment counter
    this.addProp(146, 98, 'smith_counter', 50, 14, 3, 8, 8);

    this.addInteriorNPC(
      146,
      76,
      'npc_blacksmith',
      'Demirci Kael',
      'Demirci',
      [
        'Örsüm hiç soğumaz, Şövalye Kaan! En sağlam kılıçlar ve zırhlar burada dövülür.',
      ],
      {
        behavior: 'patrol',
        speed: 18,
        waypoints: [
          { x: 124, y: 76, facing: 'down' },
          { x: 168, y: 76, facing: 'down' },
        ],
        facing: 'down',
        shopId: 'blacksmith',
        promptLabel: '[E] Demirciyle Alışveriş Yap',
        chatMessages: [
          '*Çın! Çın!*',
          'Köz harlı yanıyor!',
          'Altın zırh parlıyor!',
        ],
      }
    );

    const h = gameState.getHour();
    if (h >= 19 || h < 6) {
      const garrick = this.addInteriorNPC(
        88,
        110,
        'npc_blacksmith',
        'Demirci Garrick',
        'Demirci',
        [
          'Günün mesaisi bitti, akşam dinlenmesine çekildim Şövalye Kaan.',
          'Dükkânlar sabah 06:00\'da yeniden açılır.',
        ],
        {
          behavior: 'idle',
          facing: 'up',
          chatMessages: ['Ocak sabaha kadar dinlensin...', 'İyi geceler!'],
        }
      );
      garrick.isNightVisitor = true;
    }
  }

  buildMarket(roomW, roomH) {
    this.addWallTorch(28, 28);
    this.addWallTorch(roomW - 28, 28);

    this.add.image(82, 22, 'market_banner').setDepth(22);
    this.add.image(roomW - 82, 22, 'market_banner').setDepth(22);

    this.atmosphere.addLightSource(roomW / 2, 74, {
      scale: 2.1,
      tint: 0xffd470,
      alpha: 0.34,
      alwaysOn: true,
    });

    // Potion & elixir shelves
    this.addProp(112, 44, 'potion_shelf', 30, 12, 2, 12, 6);
    this.addProp(160, 44, 'potion_shelf', 30, 12, 2, 12, 6);

    // Main market counter
    this.addProp(136, 86, 'market_counter', 50, 14, 3, 8, 8);

    // Colorful indoor produce stalls
    this.addProp(50, 82, 'produce_stall_indoor', 36, 14, 3, 10, 8);
    this.addProp(222, 82, 'produce_stall_indoor', 36, 14, 3, 10, 8);

    // Spice sacks, iron ore & storage
    this.addProp(44, 134, 'spice_sacks', 18, 10, 3, 6);
    this.addProp(226, 132, 'ore_pile', 16, 10, 3, 5);
    this.addProp(72, 146, 'barrel', 12, 10, 2, 4);
    this.addProp(202, 146, 'crate', 12, 9, 2, 4);

    // Shopkeeper Mira
    this.addInteriorNPC(
      136,
      64,
      'npc_merchant',
      'Pazarcı Mira',
      'Pazarcı',
      [
        'Hoş geldin Şövalye Kaan! İksirler, şifalı otlar ve taze erzaklar hazır.',
      ],
      {
        behavior: 'patrol',
        speed: 16,
        waypoints: [
          { x: 118, y: 64, facing: 'down' },
          { x: 154, y: 64, facing: 'down' },
        ],
        facing: 'down',
        shopId: 'market',
        promptLabel: '[E] Pazarı İncele',
        chatMessages: [
          'Taze elmalar geldi!',
          'İksirler indirimde!',
          'Buyurun, bakın!',
        ],
      }
    );

    // Lively browsing customer NPC
    this.addInteriorNPC(
      76,
      116,
      'npc_villager',
      'Müşteri Clara',
      'Köylü',
      [
        'Buranın iksirleri ve taze elmaları bütün köyde meşhurdur.',
        'Yola çıkmadan önce mutlaka çantanı doldur, Şövalye Kaan!',
      ],
      {
        behavior: 'patrol',
        speed: 20,
        waypoints: [
          { x: 76, y: 116, facing: 'up' },
          { x: 196, y: 116, facing: 'up' },
          { x: 136, y: 128, facing: 'up' },
        ],
        facing: 'up',
        chatMessages: [
          'Elmalar çok taze!',
          'Şifalı ot da almalı...',
        ],
      }
    );

    const h = gameState.getHour();
    if (h >= 19 || h < 6) {
      const aldous = this.addInteriorNPC(
        186,
        74,
        'npc_merchant',
        'Tüccar Aldous',
        'Tüccar',
        [
          'Akşam oldu, tezgâhları topladım ve dükkânı kapattım.',
          'Alışveriş için sabah 06:00 - 18:00 arasında uğrayabilirsin!',
        ],
        {
          behavior: 'idle',
          facing: 'down',
          chatMessages: ['Hesapları kontrol etmeli...', 'Yarın görüşürüz!'],
        }
      );
      aldous.isNightVisitor = true;
    }
  }

  buildElderHouse(roomW, roomH) {
    this.addWallTorch(32, 28);
    this.addWallTorch(roomW - 32, 28);

    const fp = this.addProp(
      60, 40,
      'fireplace',
      28, 14, 2, 18, 8
    );

    fp.play('fireplace-burn');

    this.atmosphere.addLightSource(60, 46, {
      scale: 1.8,
      tint: 0xffaa55,
      alpha: 0.48,
      alwaysOn: true
    });

    this.add.image(160, 25, 'shelf_bottles').setDepth(25);
    this.add.image(196, 25, 'shelf_bottles').setDepth(25);

    this.addProp(174, 72, 'table_wood', 32, 14, 2, 6, 6);
    this.addProp(150, 72, 'chair_wood', 10, 10, 2, 6);

    this.seats.push({
      x: 150,
      y: 69,
      dir: 'right',
      label: 'Sandalye'
    });

    this.addInteriorNPC(
      174,
      54,
      'npc_elder',
      'Şifacı Lyna',
      'Şifacı',
      () => {
        if (!gameState.quests.elderHerb) {
          gameState.quests.elderHerb = true;
          gameState.addItem('potion', 1);
          gameState.addXp(20);
          saveGame(this);
        }

        return [
          'Bitki odama hoş geldin, Şövalye Kaan. Senin için bir can iksiri hazırladım!',
          'Çantana 1 adet Sağlık İksiri eklendi. [2] tuşuna basarak savaşta veya keşifte kullanabilirsin.'
        ];
      },
      {
        facing: 'down',
        chatMessages: ['Şifalı otlar...', 'İksir kaynıyor.']
      }
    );

    const h = gameState.getHour();
    if (h >= 19 || h < 6) {
      const martha = this.addInteriorNPC(
        104,
        76,
        'npc_elder',
        'Bilge Martha',
        'Bilge',
        [
          'Hava karardığında şömine başında oturup dinlenirim, Şövalye Kaan.',
          'Sabah güneş doğduğunda köy meydanında görüşürüz.',
        ],
        {
          behavior: 'idle',
          facing: 'left',
          chatMessages: ['Şömine sıcacık...', 'Gece huzurlu olsun.'],
        }
      );
      martha.isNightVisitor = true;
    }
  }

  buildBakery(roomW, roomH) {
    this.addWallTorch(28, 28);
    this.addWallTorch(roomW - 28, 28);

    // Large glowing stone bread oven + warm golden light + rising steam wisps
    const oven = this.addProp(206, 48, 'stone_oven', 32, 16, 4, 20, 10);
    oven.play('stone-oven-burn');

    this.atmosphere.addLightSource(206, 52, {
      scale: 2.0,
      tint: 0xffb35c,
      alpha: 0.50,
      alwaysOn: true,
    });

    const steamTimer = this.time.addEvent({
      delay: 420,
      loop: true,
      callback: () => {
        if (!this.scene.isActive()) return;
        const wisp = this.add
          .rectangle(
            206 + Phaser.Math.Between(-8, 8),
            34,
            3,
            3,
            0xfff3d6,
            0.55
          )
          .setDepth(120);
        this.tweens.add({
          targets: wisp,
          y: wisp.y - 16,
          alpha: 0,
          duration: 750,
          onComplete: () => wisp.destroy(),
        });
      },
    });
    this.ambientTimers.push(steamTimer);

    // Bread shelves on north wall
    this.addProp(70, 44, 'bread_shelf', 32, 12, 2, 14, 6);
    this.addProp(118, 44, 'bread_shelf', 32, 12, 2, 14, 6);

    // Flour sacks
    this.addProp(40, 68, 'flour_sacks', 16, 10, 3, 8);
    this.addProp(42, 102, 'flour_sacks', 16, 10, 3, 8);

    // Dough kneading table & pastry display counter
    this.addProp(168, 88, 'dough_table', 38, 14, 3, 8, 8);
    this.addProp(96, 94, 'pastry_display', 38, 14, 3, 8, 8);

    // Cozy tasting table & chair
    this.addProp(206, 134, 'table_wood', 32, 14, 2, 6, 6);
    this.addProp(182, 134, 'chair_wood', 10, 10, 2, 6);

    this.seats.push({
      x: 182,
      y: 131,
      dir: 'right',
      label: 'Sandalye',
    });

    this.addInteriorNPC(
      96,
      74,
      'npc_baker',
      'Fırıncı Thomas',
      'Fırıncı',
      [
        'Mis gibi sıcak ekmek ve ballı çörek kokusu ta köy meydanına kadar ulaşıyor!',
      ],
      {
        behavior: 'patrol',
        speed: 18,
        waypoints: [
          { x: 96, y: 74, facing: 'down' },
          { x: 162, y: 68, facing: 'down' },
          { x: 118, y: 74, facing: 'down' },
        ],
        facing: 'down',
        shopId: 'bakery',
        promptLabel: '[E] Fırıncıyla Konuş',
        chatMessages: [
          'Taze ekmek!',
          'Fırından yeni çıktı!',
          'Ballı çörek sıcacık!',
        ],
      }
    );
  }

  update(time, delta) {
    const locked =
      this.dialogueOpen ||
      this.chestOpen ||
      this.shopOpen ||
      this.inventoryOpen ||
      this.pauseOpen ||
      this.isResting ||
      this.isCutscenePlaying;

    this.knight.update(locked, delta);
    this.atmosphere.update(time, delta);

    for (const npc of this.npcs) {
      npc.update(delta, locked);
    }

    let closestNPC = null;
    let minDist = Infinity;

    for (const npc of this.npcs) {
      const d = Phaser.Math.Distance.Between(
        this.knight.x,
        this.knight.y,
        npc.x,
        npc.y
      );

      const maxRange = npc.shopId ? 44 : 32;
      const inRange = d < maxRange && !locked;

      if (inRange && d < minDist) {
        minDist = d;
        closestNPC = npc;
      }
    }

    for (const npc of this.npcs) {
      if (npc === closestNPC && npc.shopId) {
        npc.prompt.setText(
          gameState.isShopOpen() ? npc.promptLabel : '[E] Konuş (Dükkân Kapalı)'
        );
      }
      npc.setPromptVisible(npc === closestNPC);
    }

    let closestAction = null;

    if (!locked && !closestNPC) {
      let minAct = Infinity;

      for (const item of this.interactables) {
        const d = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          item.x,
          item.y
        );
        const maxRange = item.range || 28;

        if (d < maxRange && d < minAct) {
          minAct = d;
          closestAction = { type: 'custom', ...item };
        }
      }

      for (const seat of this.seats) {
        const d = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          seat.x,
          seat.y
        );

        if (d < 28 && d < minAct) {
          minAct = d;
          closestAction = {
            type: 'seat',
            x: seat.x,
            y: seat.y,
            dir: seat.dir,
            label: '[E] Otur'
          };
        }
      }

      const exitD = Phaser.Math.Distance.Between(
        this.knight.x,
        this.knight.y,
        this.exitPos.x,
        this.exitPos.y
      );

      if (exitD < 28 && exitD < minAct) {
        closestAction = {
          type: 'exit',
          x: this.exitPos.x,
          y: this.exitPos.y,
          label: '[E] Dışarı Çık'
        };
      }
    }

    if (this.knight.isSitting) {
      this.contextPrompt
        .setPosition(this.knight.x, this.knight.y - 20)
        .setText('[E] Kalk')
        .setVisible(true);
    } else if (closestAction) {
      this.contextPrompt
        .setPosition(closestAction.x, closestAction.y - 22)
        .setText(closestAction.label)
        .setVisible(true);
    } else {
      this.contextPrompt.setVisible(false);
    }

    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      if (this.cinematicDialogue && this.cinematicDialogue.isRunning()) {
        this.cinematicDialogue.advance();
      } else if (this.isResting || this.isCutscenePlaying || this.shopOpen || this.inventoryOpen || this.pauseOpen) {
        return;
      } else if (this.chestOpen) {
        this.events.emit('close-chest');
      } else if (this.dialogueOpen) {
        this.events.emit('advance-dialogue');
      } else if (this.knight.isSitting) {
        this.knight.standUp();
      } else if (closestNPC) {
        closestNPC.setPromptVisible(false);
        closestNPC.startTalkingTo(this.knight);
        this.knight.faceToward(closestNPC.x, closestNPC.y);
        this.activeNPC = closestNPC;

        if (closestNPC.shopId) {
          if (!gameState.isShopOpen()) {
            this.dialogueOpen = true;
            this.events.emit('open-dialogue', {
              speaker: closestNPC.npcName,
              lines: ['Dükkân kapalı, yarın tekrar gel.'],
            });
            return;
          }
          this.shopOpen = true;
          this.events.emit('open-shop', {
            shopId: closestNPC.shopId,
            npcName: closestNPC.npcName,
          });
        } else {
          this.dialogueOpen = true;
          const lines =
            typeof closestNPC.dialogueLines === 'function'
              ? closestNPC.dialogueLines()
              : closestNPC.dialogueLines;

          this.events.emit('open-dialogue', {
            speaker: closestNPC.npcName,
            lines,
          });
        }
      } else if (closestAction?.type === 'custom') {
        closestAction.action();
      } else if (closestAction?.type === 'seat') {
        this.knight.sitAt(
          closestAction.x,
          closestAction.y,
          closestAction.dir
        );
      } else if (closestAction?.type === 'exit') {
        saveGame(this, { silent: true });
        this.scene.stop('UIScene');
        this.scene.start('VillageScene', {
          spawnPos: this.returnPos
        });
      }
    }
  }
}

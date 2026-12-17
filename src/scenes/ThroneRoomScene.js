import Phaser from 'phaser';
import { generateAllAssets } from '../assets/PixelArtGenerator.js';
import { Knight } from '../entities/Knight.js';
import { NPC } from '../entities/NPC.js';
import { WorldAtmosphere } from '../systems/WorldAtmosphere.js';
import { CinematicDialogueManager } from '../systems/CinematicDialogueManager.js';
import { gameState, WEST_OFFSET_PX } from '../systems/GameState.js';
import {
  registerActiveScene,
  unregisterActiveScene,
  saveGame,
} from '../systems/SaveManager.js';

const KING_NAME = 'Kral Ahmet Han Hazretleri';

export class ThroneRoomScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ThroneRoomScene' });
    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.pendingRestNotice = false;
    this.pendingCreditsLaunch = false;
    this.activeNPC = null;
    this.npcs = [];
  }

  init(data) {
    this.returnPos = data?.returnPos || { x: 34 * 16 + WEST_OFFSET_PX, y: 49 * 16 + 22 };
    this.spawnPos = data?.spawnPos || null;
    this.spawnFacing = data?.facing || 'up';
  }

  create() {
    generateAllAssets(this);

    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.pendingRestNotice = false;
    this.pendingCreditsLaunch = false;
    this.activeNPC = null;
    this.npcs = [];

    const roomW = 416;
    const roomH = 352;
    this.mapWidth = roomW;
    this.mapHeight = roomH;

    this.physics.world.setBounds(24, 56, roomW - 48, roomH - 80);

    this.createThroneAnimations();
    this.drawThroneRoomShell(roomW, roomH);

    this.obstacles = this.physics.add.staticGroup();
    this.atmosphere = new WorldAtmosphere(this, { isInterior: true });
    this.atmosphere.create();

    this.buildThroneRoomProps(roomW, roomH);

    const spawnX = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.x, 32, roomW - 32)
      : roomW / 2;
    const spawnY = this.spawnPos
      ? Phaser.Math.Clamp(this.spawnPos.y, 64, roomH - 32)
      : roomH - 44;

    this.knight = new Knight(this, spawnX, spawnY);
    this.knight.facing = this.spawnFacing;
    this.knight.playState('idle', this.spawnFacing, true);
    this.physics.add.collider(this.knight, this.obstacles);

    registerActiveScene(this);
    saveGame(this, { silent: true });

    this.autoSaveTimer = this.time.addEvent({
      delay: 10000,
      loop: true,
      callback: () => saveGame(this),
    });

    for (const npc of this.npcs) {
      this.physics.add.collider(this.knight, npc);
    }

    const cam = this.cameras.main;
    cam.setBounds(0, 0, roomW, roomH);
    cam.setZoom(2.5);
    cam.startFollow(this.knight, true, 0.12, 0.12);
    cam.roundPixels = true;

    this.scene.launch('UIScene', {
      knight: this.knight,
      sourceScene: 'ThroneRoomScene',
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

    this.exitPos = { x: roomW / 2, y: roomH - 28 };
    this.kingInteractPos = { x: roomW / 2, y: 134 };

    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.cinematicDialogue = new CinematicDialogueManager(this);

    const onDialogueClosed = () => {
      this.dialogueOpen = false;
      if (this.activeNPC) {
        this.activeNPC.stopTalking();
        this.activeNPC = null;
      }
      if (this.pendingCreditsLaunch) {
        this.pendingCreditsLaunch = false;
        this.cameras.main.fadeOut(900, 5, 4, 10);
        this.time.delayedCall(920, () => {
          if (!this.scene.isActive()) return;
          this.scene.stop('UIScene');
          this.scene.start('CreditsScene', {
            returnPos: this.returnPos,
          });
        });
      } else if (this.pendingRestNotice) {
        this.pendingRestNotice = false;
        this.events.emit('show-notice', {
          message: 'Dinlenmen gerekiyor',
          subtitle: "Han veya Şövalye Evi'ndeki yatağa gidip dinlen.",
          tone: 'warning',
          duration: 3800,
        });
      }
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
      if (this.cinematicDialogue) {
        this.cinematicDialogue.destroy();
        this.cinematicDialogue = null;
      }
      if (this.autoSaveTimer) {
        this.autoSaveTimer.remove(false);
        this.autoSaveTimer = null;
      }
      this.events.off('dialogue-closed', onDialogueClosed);
      this.events.off('shop-closed', onShopClosed);
      this.events.off('inventory-opened', onInventoryOpened);
      this.events.off('inventory-closed', onInventoryClosed);
      this.events.off('pause-opened', onPauseOpened);
      this.events.off('pause-closed', onPauseClosed);
    });
  }

  createThroneAnimations() {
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

    if (!this.anims.exists('torch-stand-burn')) {
      this.anims.create({
        key: 'torch-stand-burn',
        frames: [
          { key: 'torch_stand', frame: 0 },
          { key: 'torch_stand', frame: 1 },
          { key: 'torch_stand', frame: 2 },
        ],
        frameRate: 7,
        repeat: -1,
      });
    }
  }

  drawThroneRoomShell(roomW, roomH) {
    const g = this.add.graphics();

    // Outer dark stone void
    g.fillStyle(0x141013, 1);
    g.fillRect(0, 0, roomW, roomH);

    // Checkered medieval stone floor
    const tile = 16;
    for (let ty = 56; ty < roomH - 20; ty += tile) {
      for (let tx = 24; tx < roomW - 24; tx += tile) {
        const alt = ((tx / tile + ty / tile) % 2) === 0;
        g.fillStyle(alt ? 0x625d66 : 0x56515a, 1);
        g.fillRect(tx, ty, tile, tile);
        g.lineStyle(1, 0x454049, 0.7);
        g.strokeRect(tx, ty, tile, tile);
      }
    }

    // North decorative stone wall
    g.fillStyle(0x47424b, 1);
    g.fillRect(24, 12, roomW - 48, 44);
    g.fillStyle(0x5b5560, 1);
    g.fillRect(24, 12, roomW - 48, 6);
    g.fillStyle(0x36323a, 1);
    g.fillRect(24, 50, roomW - 48, 6);

    // Tall sunlit arched windows on the north wall
    for (const wx of [54, 114, 286, 346]) {
      g.fillStyle(0x201822, 1);
      g.fillRect(wx - 1, 18, 18, 26);
      g.fillStyle(0xffd470, 1);
      g.fillRect(wx + 1, 20, 14, 22);
      g.fillStyle(0xfff3b0, 0.65);
      g.fillRect(wx + 2, 21, 5, 19);
      g.fillStyle(0x4a3525, 1);
      g.fillRect(wx + 7, 20, 2, 22);
      g.fillRect(wx + 1, 30, 14, 2);
    }

    // Raised Royal Dais (north platform)
    g.fillStyle(0x201822, 1);
    g.fillRect(134, 58, 148, 68);
    g.fillStyle(0x7c7682, 1);
    g.fillRect(136, 60, 144, 64);
    g.fillStyle(0x9c95a1, 1);
    g.fillRect(136, 60, 144, 4);
    g.lineStyle(2, 0xb47b16, 1);
    g.strokeRect(138, 62, 140, 60);

    // Dais marble stairs
    g.fillStyle(0x8c8691, 1);
    g.fillRect(172, 124, 72, 6);
    g.fillStyle(0x706a75, 1);
    g.fillRect(172, 130, 72, 6);
    g.fillStyle(0xf0b429, 1);
    g.fillRect(172, 124, 72, 1);
    g.fillRect(172, 130, 72, 1);

    // Continuous Crimson & Gold Royal Carpet (entrance to throne)
    g.fillStyle(0x5c1919, 1);
    g.fillRect(184, 110, 48, 216);
    g.fillStyle(0x9e3b33, 1);
    g.fillRect(187, 110, 42, 216);
    g.fillStyle(0xf0b429, 1);
    g.fillRect(189, 110, 2, 216);
    g.fillRect(225, 110, 2, 216);
    g.fillStyle(0xb83232, 1);
    g.fillRect(194, 110, 28, 216);

    // Hall boundary frame & southern exit archway
    g.lineStyle(3, 0x241812, 1);
    g.strokeRect(24, 12, roomW - 48, roomH - 32);

    g.fillStyle(0x201822, 1);
    g.fillRect(roomW / 2 - 22, roomH - 26, 44, 10);
    g.fillStyle(0x9e3b33, 1);
    g.fillRect(roomW / 2 - 18, roomH - 25, 36, 8);
    g.fillStyle(0xf0b429, 1);
    g.fillRect(roomW / 2 - 18, roomH - 25, 36, 1);

    // Room title banner
    this.add
      .text(roomW / 2, 20, `${KING_NAME}'nin Taht Salonu`, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f5d782',
        backgroundColor: '#1e1822cc',
        padding: { x: 5, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(500);
  }

  addProp(x, y, key, bw = 18, bh = 12, ox = 2, oy = 4, depthOff = 0) {
    const s = this.add.sprite(x, y, key).setDepth(y + depthOff);
    this.physics.add.existing(s, true);
    s.body.setSize(bw, bh);
    s.body.setOffset(ox, oy);
    this.obstacles.add(s);
    return s;
  }

  addWallTorch(x, y) {
    const torch = this.add.sprite(x, y, 'torch_wall').setDepth(y);
    torch.play('torch-flicker');
    this.atmosphere.addLightSource(x, y - 4, {
      scale: 1.0,
      tint: 0xffc47a,
      alpha: 0.28,
      alwaysOn: true,
    });
    return torch;
  }

  addFloorTorch(x, y) {
    const torch = this.add
      .sprite(x, y, 'torch_stand')
      .setDepth(y + 10);
    this.physics.add.existing(torch, true);
    torch.body.setSize(8, 6);
    torch.body.setOffset(4, 20);
    this.obstacles.add(torch);
    torch.play('torch-stand-burn');

    this.atmosphere.addLightSource(x, y - 6, {
      scale: 1.45,
      tint: 0xffa64d,
      alpha: 0.36,
      alwaysOn: true,
    });
    return torch;
  }

  buildThroneRoomProps(roomW, _roomH) {
    // Royal tapestry behind the throne & wall crests
    this.add.image(roomW / 2, 40, 'royal_tapestry').setDepth(40);
    for (const cx of [88, 152, 264, 328]) {
      this.add.image(cx, 34, 'royal_crest').setDepth(34);
    }

    // Wall torches along north wall
    for (const tx of [40, 166, 250, 376]) {
      this.addWallTorch(tx, 36);
    }

    // Ornate Royal Throne
    this.addProp(roomW / 2, 86, 'royal_throne', 42, 24, 3, 28, 2);

    // Kral Ahmet Han Hazretleri seated on the throne
    this.kingSprite = this.add
      .sprite(roomW / 2, 88, 'king_royal')
      .setDepth(96);

    this.kingNameTag = this.add
      .text(roomW / 2, 62, KING_NAME, {
        fontFamily: 'monospace',
        fontSize: '7px',
        fontStyle: 'bold',
        color: '#f5d782',
        backgroundColor: '#1e1822e0',
        padding: { x: 3, y: 1 },
        resolution: 2,
      })
      .setOrigin(0.5)
      .setDepth(9999);

    // 6 Stone Pillars flanking the grand hall
    for (const py of [152, 216, 280]) {
      this.addProp(92, py, 'stone_pillar', 18, 14, 3, 36, 18);
      this.addProp(324, py, 'stone_pillar', 18, 14, 3, 36, 18);
    }

    // Standing braziers flanking the dais and southern gate
    this.addFloorTorch(148, 136);
    this.addFloorTorch(268, 136);
    this.addFloorTorch(166, 304);
    this.addFloorTorch(250, 304);

    // Two Royal Throne Guards flanking the dais
    const guardSpecs = [
      {
        x: 152,
        y: 108,
        name: 'Muhafız Alaric',
        labelOffsetX: -10,
        lines: [
          `${KING_NAME}'nin huzurundasın, Şövalye Kaan.`,
          'Taht salonunun güvenliği bize emanettir.',
        ],
      },
      {
        x: 264,
        y: 108,
        name: 'Muhafız Ronan',
        labelOffsetX: 10,
        lines: [
          'Kralımız doğu ormanından gelen kötü haberleri yakından takip ediyor.',
          'Görevin için daima hazır ol, şövalye.',
        ],
      },
    ];

    for (const g of guardSpecs) {
      const npc = new NPC(
        this,
        g.x,
        g.y,
        'npc_guard',
        g.name,
        'Saray Muhafızı',
        g.lines,
        {
          behavior: 'idle',
          isStatic: true,
          facing: 'down',
          labelOffsetX: g.labelOffsetX,
        }
      );
      this.npcs.push(npc);
    }
  }

  getRoyalCinematicConfig(steps) {
    return {
      cinematic: true,
      letterbox: true,
      hideGameplayHud: true,
      worldLabelsToDim: [
        this.kingNameTag,
        ...this.npcs.map((n) => n.nameTag),
      ],
      actors: {
        king: {
          preset: 'king',
          target: this.kingSprite,
          speaker: KING_NAME,
          portrait: 'portrait_king',
          defaultExpression: 'stern',
          nameColor: '#f5d782',
          voicePitch: 250,
          side: 'left',
          focusOffsetY: -8,
          zoom: 3.95,
        },
        knight: {
          preset: 'knight',
          target: this.knight,
          speaker: 'Şövalye Kaan',
          portrait: 'portrait_knight',
          defaultExpression: 'neutral',
          nameColor: '#cfe3f5',
          voicePitch: 340,
          side: 'right',
          focusOffsetY: -6,
          zoom: 3.95,
        },
      },
      twoShot: {
        actors: ['king', 'knight'],
        zoom: 3.0,
        focusOffsetY: -5,
      },
      steps,
    };
  }

  openKingDialogue() {
    if (!this.cinematicDialogue || this.cinematicDialogue.isRunning() || this.dialogueOpen) {
      return;
    }
    this.cinematicDialogue.start(this.getRoyalCinematicConfig(this.buildKingIntroSteps()));
  }

  buildKingIntroSteps() {
    gameState.enforceRoyalQuestSequence();
    const currentQuest = gameState.getCurrentSequentialRoyalQuest();
    const isRestRequired = gameState.isRestRequired();
    const raidQ = gameState.getRoyalQuest('village_raid');
    const crystalQ = gameState.getRoyalQuest('purple_crystals');
    const threatQ = gameState.getRoyalQuest('cave_threat');
    const ancientQ = gameState.getRoyalQuest('ancient_power');
    const finalQ = gameState.getRoyalQuest('beyond_the_portal');

    let openingLine =
      "Hoş geldin, Şövalye Kaan. Krallığımızın doğusunda, Fısıldayan Orman'da karanlık bir tehlike büyüyor.";
    if (finalQ?.status === 'claimed') {
      openingLine =
        'Hoş geldin, Krallığın Büyük Kurtarıcısı Şövalye Kaan! Sayende topraklarımız sonsuz bir barışa kavuştu.';
    } else if (finalQ?.status === 'completed') {
      openingLine =
        'Şövalye Kaan! Karanlığın Hükümdarı yenildi ve ormandaki o korkunç portal tamamen kapandı! Tüm krallık adını haykırıyor!';
    } else if (finalQ?.status === 'active') {
      openingLine =
        "Fısıldayan Orman'daki karanlık portal büyümeye devam ediyor, Şövalye Kaan! Muhafızlarla birlikte vakit kaybetmeden portala gir!";
    } else if (isRestRequired) {
      openingLine =
        'Gösterdiğin yiğitlik için minnettarım, Şövalye Kaan. Ancak önce dinlenip gücünü toplamalısın.';
    } else if (ancientQ?.status === 'claimed') {
      openingLine =
        'Meşeköy ve karanlık mağaralar senin cesaretin sayesinde tamamen huzura kavuştu, Şövalye Kaan!';
    } else if (ancientQ?.status !== 'locked') {
      openingLine =
        'Mağaranın en derin salonundan kadim bir güç uyanıyor, Şövalye Kaan. Krallığımızın sana son bir kez daha ihtiyacı var.';
    } else if (threatQ?.status !== 'locked') {
      openingLine =
        'Mor kristalleri getirdin ancak mağaradaki yeni yaratıklar köy sınırlarını tehdit ediyor, Şövalye Kaan.';
    } else if (crystalQ?.status !== 'locked') {
      openingLine =
        "Dinlenip gücünü topladığın iyi oldu, Şövalye Kaan. Şimdi mağaranın derinliklerindeki değerli mor kristallere ihtiyacımız var.";
    } else if (raidQ?.status === 'available') {
      openingLine =
        "Dinlenip gücünü topladığın iyi oldu, Şövalye Kaan. Ulaklarımız Meşeköy'den acil bir tehlike haberi getirdi.";
    } else if (raidQ?.status === 'claimed') {
      openingLine =
        'Meşeköy senin cesaretin sayesinde yeniden huzura kavuştu, Şövalye Kaan.';
    }

    return [
      {
        speakerId: 'king',
        expression:
          isRestRequired || ancientQ?.status === 'claimed' || finalQ?.status === 'completed' || finalQ?.status === 'claimed'
            ? 'pleased'
            : 'stern',
        shot: 'speaker',
        text: openingLine,
      },
      {
        speakerId: 'knight',
        expression: 'serious',
        shot: 'speaker',
        text: 'Emrinizdeyim, Majesteleri. Kılıcım ve kalkanım halkımızın güvenliği için hazırdır.',
      },
      {
        speakerId: 'king',
        expression: 'commanding',
        shot: 'twoShot',
        emphasis: true,
        text: 'Sözlerin yüreğime güç verdi. Krallığın acil durumu hakkında neyi öğrenmek istersin?',
        choices: [
          {
            label: `Kraliyet Görevi ${this.getQuestStatusTag(currentQuest)}`,
            next: () => this.buildSequentialQuestSteps(),
          },
          {
            label: 'Krallığı Dinle',
            next: () => this.buildKingdomLoreSteps(),
          },
          {
            label: 'Görüşmeyi Bitir',
            action: () => {},
          },
        ],
      },
    ];
  }

  getQuestStatusTag(quest) {
    if (gameState.isRestRequired()) return '[Dinlenmen Gerekiyor]';
    if (!quest) return '';
    if (quest.status === 'locked') return '[Kilitli]';
    if (quest.status === 'available') return '[Yeni]';
    if (quest.status === 'active') return `[${quest.progress}/${quest.target}]`;
    if (quest.status === 'completed') return '[Ödül Hazır!]';
    return '[Tamamlandı]';
  }

  buildSequentialQuestSteps() {
    gameState.enforceRoyalQuestSequence();
    if (gameState.isRestRequired()) {
      return this.buildRestRequiredSteps();
    }
    const current = gameState.getCurrentSequentialRoyalQuest();
    if (!current) return this.buildKingIntroSteps();

    if (current.id === 'whispering_forest') return this.buildForestQuestSteps();
    if (current.id === 'village_raid') return this.buildRaidQuestSteps();
    if (current.id === 'purple_crystals') return this.buildPurpleCrystalsQuestSteps();
    if (current.id === 'cave_threat') return this.buildCaveThreatQuestSteps();
    if (current.id === 'ancient_power') return this.buildAncientPowerQuestSteps();
    return this.buildBeyondPortalQuestSteps();
  }

  buildRestRequiredSteps() {
    const rest = gameState.getRestPhase();
    const src = rest?.sourceQuestId;
    let text =
      "Gösterdiğin başarıdan ötürü teşekkür ederim, Şövalye Kaan. Ancak yeni bir göreve çıkmadan önce dinlenmen ve gücünü toplaman gerekiyor. Altın Kadeh Hanı ya da Şövalye Evi'ndeki yatağa gidip sabaha kadar uyu.";

    if (src === 'village_raid') {
      text =
        "Meşeköy'ü kurtardığın için teşekkür ederim, Şövalye Kaan! Şimdi Altın Kadeh Hanı ya da Şövalye Evi'ndeki yatakta dinlen ve uyu; sabah olduğunda yeni görevi görüşeceğiz.";
    } else if (src === 'purple_crystals') {
      text =
        "Mor kristaller için teşekkür ederim, Şövalye Kaan. Mağaradaki tehlike büyümeden önce Altın Kadeh Hanı veya Şövalye Evi'ndeki yatakta uyuyup güç topla; sabah yeni görev açılacak.";
    } else if (src === 'cave_threat') {
      text =
        "Mağaradaki yaratıkları temizlediğin için minnettarım, Şövalye Kaan. Son büyük yüzleşme öncesinde Altın Kadeh Hanı ya da Şövalye Evi'nde sabaha kadar dinlenmelisin.";
    } else if (src === 'ancient_power') {
      text =
        "Kadim Mağara Muhafızı'nı yenip krallığı kurtardın, Şövalye Kaan! Şimdi Altın Kadeh Hanı ya da Şövalye Evi'ndeki yatakta güzelce dinlen; sabah olduğunda krallık huzura kavuşacak.";
    }

    return [
      {
        speakerId: 'king',
        expression: 'pleased',
        shot: 'twoShot',
        emphasis: true,
        text,
        choices: [
          {
            label: 'Anlaşıldı',
            action: () => {
              this.pendingRestNotice = true;
            },
          },
          { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
        ],
      },
    ];
  }

  buildForestQuestSteps() {
    const quest = gameState.getRoyalQuest('whispering_forest');
    if (!quest) return this.buildKingIntroSteps();

    if (quest.status === 'available') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          emphasis: true,
          text: `Görev: ${quest.title} — ${quest.description}`,
        },
        {
          speakerId: 'knight',
          expression: 'serious',
          shot: 'speaker',
          text: 'Ormandaki canavarları temizleyip Meşeköy sınırlarını yeniden güvenli kılacağım.',
          choices: [
            {
              label: 'Görevi Kabul Et',
              action: () => {
                gameState.acceptRoyalQuest('whispering_forest');
                saveGame(this);
              },
              next: () => [
                {
                  speakerId: 'king',
                  expression: 'pleased',
                  shot: 'twoShot',
                  emphasis: true,
                  text: "Cesaretin beni gururlandırdı, Şövalye Kaan. Doğudaki Fısıldayan Orman'da 3 canavarı etkisiz hâle getir ve bana dön.",
                },
              ],
            },
            {
              label: 'Geri Dön',
              next: () => this.buildKingIntroSteps(),
            },
          ],
        },
      ];
    }

    if (quest.status === 'active') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          text: `${quest.title} devam ediyor (${quest.progress}/${quest.target}). Önce Fısıldayan Orman'daki tehdidi ortadan kaldırmalısın. Krallığın diğer meseleleri daha sonra görüşülecek.`,
          choices: [
            { label: 'Anlaşıldı', action: () => {} },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'completed') {
      return [
        {
          speakerId: 'king',
          expression: 'pleased',
          shot: 'speaker',
          emphasis: true,
          text: `Tebrikler Şövalye Kaan! Fısıldayan Orman'daki 3 canavarı da alt ettin (${quest.progress}/${quest.target}). Halkım adına ödülünü kabul et.`,
        },
        {
          speakerId: 'knight',
          expression: 'neutral',
          shot: 'speaker',
          text: 'Bu zafer krallığımızın ve Meşeköy halkının onurudur, Majesteleri.',
          choices: [
            {
              label: 'Ödülü Al (+75 Altın, +100 XP, +2 İksir)',
              next: () => {
                const reward = gameState.claimRoyalQuestReward('whispering_forest');
                if (reward) {
                  this.pendingRestNotice = true;
                  saveGame(this, { force: true });
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: `Teşekkür ederim, Şövalye Kaan! Ödülün verildi: +${reward.gold} Altın, +${reward.xp} XP ve +${reward.potion} Can İksiri.`,
                    },
                    {
                      speakerId: 'king',
                      expression: 'stern',
                      shot: 'speaker',
                      emphasis: true,
                      text: "Şimdi dinlen ve gücünü topla. Altın Kadeh Hanı'ndaki ya da Şövalye Evi'ndeki yatağına gidip sabaha kadar uyu; yeni görev ancak sen dinlendikten sonra açılacak.",
                    },
                  ];
                }
                return [];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    return this.buildRaidQuestSteps();
  }

  buildRaidQuestSteps() {
    gameState.enforceRoyalQuestSequence();
    if (gameState.isRestRequired()) {
      return this.buildRestRequiredSteps();
    }
    const forestQ = gameState.getRoyalQuest('whispering_forest');
    const quest = gameState.getRoyalQuest('village_raid');
    if ((forestQ && forestQ.status !== 'claimed') || quest?.status === 'locked') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          text: "Önce Fısıldayan Orman'daki tehdidi ortadan kaldırmalısın. Krallığın diğer meseleleri daha sonra görüşülecek.",
          choices: [
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (!quest) return this.buildKingIntroSteps();

    if (quest.status === 'available') {
      return [
        {
          speakerId: 'king',
          expression: 'commanding',
          shot: 'speaker',
          emphasis: true,
          text: "Karanlık güçler Meşeköy'e baskın hazırlığında! Görevi kabul ettiğinde baskıncılar köy sınırlarına saldıracak; muhafızlarla birlikte 6 baskıncıyı püskürt!",
        },
        {
          speakerId: 'knight',
          expression: 'surprised',
          shot: 'speaker',
          text: 'Köye baskın mı?! Hemen harekete geçmeliyiz, savunmasız köylüleri yalnız bırakamayız!',
          choices: [
            {
              label: 'Savunma Görevini Başlat!',
              action: () => {
                gameState.startVillageRaid();
                saveGame(this, { force: true });
              },
              next: () => [
                {
                  speakerId: 'king',
                  expression: 'commanding',
                  shot: 'twoShot',
                  emphasis: true,
                  text: "Kraliyet muhafızları köylüleri korumak için hazır! Hemen köye dön ve Meşeköy'e saldıran 6 baskıncıyı durdur!",
                },
              ],
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'active') {
      return [
        {
          speakerId: 'king',
          expression: 'commanding',
          shot: 'speaker',
          emphasis: true,
          text: `Köy baskını sürüyor! Şu ana kadar ${quest.progress}/${quest.target} baskıncı püskürtüldü. Köye dönüp kalan tehditleri temizle!`,
          choices: [
            { label: 'Hemen Köye Dönüyorum', action: () => {} },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'completed') {
      return [
        {
          speakerId: 'king',
          expression: 'pleased',
          shot: 'speaker',
          emphasis: true,
          text: `Kahramanlığın dillere destan olacak, Şövalye Kaan! Meşeköy baskınını (${quest.progress}/${quest.target}) başarıyla püskürttün!`,
        },
        {
          speakerId: 'knight',
          expression: 'neutral',
          shot: 'speaker',
          text: 'Muhafızlarımızla omuz omuza çarpışmak şerefti, Majesteleri.',
          choices: [
            {
              label: 'Ödülü Al (+160 Altın, +180 XP, +2 Büyük İksir)',
              next: () => {
                const reward = gameState.claimRoyalQuestReward('village_raid');
                if (reward) {
                  this.pendingRestNotice = true;
                  saveGame(this, { force: true });
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: `Büyük zaferin için teşekkür ederim, Şövalye Kaan! Ödülün verildi: +${reward.gold} Altın, +${reward.xp} XP ve +${reward.large_potion} Büyük Sağlık İksiri.`,
                    },
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'speaker',
                      emphasis: true,
                      text: "Artık dinlenme ve yaralarını sarma vakti. Altın Kadeh Hanı ya da Şövalye Evi'ndeki yatağında sabaha kadar uyu; güneş doğduğunda Meşeköy normal yaşamına kavuşacak.",
                    },
                  ];
                }
                return [];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    return this.buildPurpleCrystalsQuestSteps();
  }

  buildPurpleCrystalsQuestSteps() {
    gameState.enforceRoyalQuestSequence();
    if (gameState.isRestRequired()) {
      return this.buildRestRequiredSteps();
    }
    const raidQ = gameState.getRoyalQuest('village_raid');
    const quest = gameState.getRoyalQuest('purple_crystals');
    if ((raidQ && raidQ.status !== 'claimed') || !quest || quest.status === 'locked') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          text: "Önce Meşeköy savunmasını tamamlayıp dinlenmelisin, Şövalye Kaan.",
          choices: [{ label: 'Geri Dön', next: () => this.buildKingIntroSteps() }],
        },
      ];
    }

    if (quest.status === 'available') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          emphasis: true,
          text: "Görev: Mor Kristaller — Doğudaki Karanlık Mağara'da parlayan mor kristal damarları keşfedildi. Mağaraya girip 3 adet Mor Kristal çıkar ve bana teslim et.",
        },
        {
          speakerId: 'knight',
          expression: 'serious',
          shot: 'speaker',
          text: 'Karanlık Mağara\'ya inip o mor kristalleri bizzat çıkaracağım, Majesteleri.',
          choices: [
            {
              label: 'Görevi Kabul Et',
              action: () => {
                gameState.acceptRoyalQuest('purple_crystals');
                saveGame(this);
              },
              next: () => {
                const updated = gameState.getRoyalQuest('purple_crystals');
                if (updated?.status === 'completed') {
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: 'Görüyorum ki şimdiden 3 Mor Kristal toplamışsın, Şövalye Kaan! Hazır olduğunda kristalleri teslim edip ödülünü alabilirsin.',
                    },
                  ];
                }
                return [
                  {
                    speakerId: 'king',
                    expression: 'pleased',
                    shot: 'twoShot',
                    emphasis: true,
                    text: 'Mağaradaki parlayan mor kristal damarlarını [E] tuşuyla çıkar. Tam 3 kristal topladığında bana dön!',
                  },
                ];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'active') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          text: `Mor Kristaller görevi devam ediyor (Mor Kristal: ${quest.progress}/${quest.target}). Karanlık Mağara'daki parlayan mor kristal damarlarından ${quest.target} kristal toplayıp bana teslim et.`,
          choices: [
            { label: 'Anlaşıldı', action: () => {} },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'completed') {
      return [
        {
          speakerId: 'king',
          expression: 'pleased',
          shot: 'speaker',
          emphasis: true,
          text: `Harika iş, Şövalye Kaan! Mağaradan 3 Mor Kristal'i (${quest.progress}/${quest.target}) eksiksiz getirdin. Kristalleri teslim edip ödülünü al.`,
        },
        {
          speakerId: 'knight',
          expression: 'neutral',
          shot: 'speaker',
          text: 'İşte mağaranın derinliklerinden çıkardığım 3 Mor Kristal, Majesteleri.',
          choices: [
            {
              label: 'Kristalleri Teslim Et (+180 Altın, +200 XP, +2 Büyük İksir)',
              next: () => {
                const reward = gameState.claimRoyalQuestReward('purple_crystals');
                if (reward) {
                  this.pendingRestNotice = true;
                  saveGame(this, { force: true });
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: `3 Mor Kristal teslim alındı, teşekkür ederim Şövalye Kaan! Ödülün verildi: +${reward.gold} Altın, +${reward.xp} XP ve +${reward.large_potion} Büyük Sağlık İksiri.`,
                    },
                    {
                      speakerId: 'king',
                      expression: 'stern',
                      shot: 'speaker',
                      emphasis: true,
                      text: "Şimdi dinlen ve gücünü topla. Altın Kadeh Hanı'ndaki ya da Şövalye Evi'ndeki yatağa gidip sabaha kadar uyu; sıradaki görev ancak sen dinlendikten sonra açılacak.",
                    },
                  ];
                }
                return [];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    return this.buildCaveThreatQuestSteps();
  }

  buildCaveThreatQuestSteps() {
    gameState.enforceRoyalQuestSequence();
    if (gameState.isRestRequired()) {
      return this.buildRestRequiredSteps();
    }
    const crystalQ = gameState.getRoyalQuest('purple_crystals');
    const quest = gameState.getRoyalQuest('cave_threat');
    if ((crystalQ && crystalQ.status !== 'claimed') || !quest || quest.status === 'locked') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          text: "Önce mağaradan 3 Mor Kristal getirip teslim etmelisin, Şövalye Kaan.",
          choices: [{ label: 'Geri Dön', next: () => this.buildKingIntroSteps() }],
        },
      ];
    }

    const mages = quest.objectives?.crystal_mage?.current || 0;
    const magesT = quest.objectives?.crystal_mage?.target || 3;
    const spitters = quest.objectives?.venom_spitter?.current || 0;
    const spittersT = quest.objectives?.venom_spitter?.target || 3;

    if (quest.status === 'available') {
      return [
        {
          speakerId: 'king',
          expression: 'commanding',
          shot: 'speaker',
          emphasis: true,
          text: "Görev: Mağaranın Tehdidi — Mağarada uzaktan saldıran Kristal Büyücüleri ve Zehir Püskürten Yaratıklar türedi! 3 Kristal Büyücüsü ve 3 Zehir Püskürten Mağara Yaratığı'nı etkisiz hâle getir.",
        },
        {
          speakerId: 'knight',
          expression: 'serious',
          shot: 'speaker',
          text: 'Menzilli saldırılarından kaçınıp mağarayı bu yaratıklardan temizleyeceğim, Majesteleri.',
          choices: [
            {
              label: 'Görevi Kabul Et',
              action: () => {
                gameState.acceptRoyalQuest('cave_threat');
                saveGame(this);
              },
              next: () => [
                {
                  speakerId: 'king',
                  expression: 'commanding',
                  shot: 'twoShot',
                  emphasis: true,
                  text: "Büyücülerin mor kürelerine ve yaratıkların zehirli atışlarına dikkat et! 3 Kristal Büyücüsü ve 3 Zehir Yaratığı'nı alt edip bana dön.",
                },
              ],
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'active') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          text: `Mağaranın Tehdidi devam ediyor — Kristal Büyücüsü: ${mages}/${magesT}, Zehir Püskürten Yaratık: ${spitters}/${spittersT}. Mağaradaki tehditleri tamamen temizle!`,
          choices: [
            { label: 'Anlaşıldı', action: () => {} },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'completed') {
      return [
        {
          speakerId: 'king',
          expression: 'pleased',
          shot: 'speaker',
          emphasis: true,
          text: `Büyük başarı, Şövalye Kaan! 3 Kristal Büyücüsü ve 3 Zehir Püskürten Mağara Yaratığı'nı da alt ettin. Ödülünü kabul et!`,
        },
        {
          speakerId: 'knight',
          expression: 'neutral',
          shot: 'speaker',
          text: 'Mağaranın kanatları artık çok daha güvenli, Majesteleri.',
          choices: [
            {
              label: 'Ödülü Al (+240 Altın, +260 XP, +2 Büyük İksir)',
              next: () => {
                const reward = gameState.claimRoyalQuestReward('cave_threat');
                if (reward) {
                  this.pendingRestNotice = true;
                  saveGame(this, { force: true });
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: `Mağaradaki tehditleri temizlediğin için teşekkür ederim, Şövalye Kaan! Ödülün verildi: +${reward.gold} Altın, +${reward.xp} XP ve +${reward.large_potion} Büyük Sağlık İksiri.`,
                    },
                    {
                      speakerId: 'king',
                      expression: 'stern',
                      shot: 'speaker',
                      emphasis: true,
                      text: "Son büyük göreve çıkmadan önce mutlaka dinlenip toparlanmalısın. Altın Kadeh Hanı ya da Şövalye Evi'ndeki yatağa gidip sabaha kadar uyu.",
                    },
                  ];
                }
                return [];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    return this.buildAncientPowerQuestSteps();
  }

  buildAncientPowerQuestSteps() {
    gameState.enforceRoyalQuestSequence();
    if (gameState.isRestRequired()) {
      return this.buildRestRequiredSteps();
    }
    const threatQ = gameState.getRoyalQuest('cave_threat');
    const quest = gameState.getRoyalQuest('ancient_power');
    if ((threatQ && threatQ.status !== 'claimed') || !quest || quest.status === 'locked') {
      return [
        {
          speakerId: 'king',
          expression: 'stern',
          shot: 'speaker',
          text: "Önce mağaradaki menzilli yaratık tehdidini ortadan kaldırmalısın, Şövalye Kaan.",
          choices: [{ label: 'Geri Dön', next: () => this.buildKingIntroSteps() }],
        },
      ];
    }

    if (quest.status === 'available') {
      return [
        {
          speakerId: 'king',
          expression: 'commanding',
          shot: 'speaker',
          emphasis: true,
          text: "Görev: Kadim Güç — Mağaranın en derin salonunda Kadim Mağara Muhafızı yatıyor. Bu kadim varlığı yenerek krallığımızı sonsuza dek koru!",
        },
        {
          speakerId: 'knight',
          expression: 'serious',
          shot: 'speaker',
          text: 'Muhafız Salonu\'na inip Kadim Mağara Muhafızı ile yüzleşeceğim, Majesteleri.',
          choices: [
            {
              label: 'Görevi Kabul Et',
              action: () => {
                gameState.acceptRoyalQuest('ancient_power');
                saveGame(this);
              },
              next: () => {
                const updated = gameState.getRoyalQuest('ancient_power');
                if (updated?.status === 'completed') {
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: "Kadim Mağara Muhafızı'nı daha önce alt etmişsin, Şövalye Kaan! Bu büyük zaferin ödülünü almak için benimle tekrar konuşabilirsin.",
                    },
                  ];
                }
                return [
                  {
                    speakerId: 'king',
                    expression: 'commanding',
                    shot: 'twoShot',
                    emphasis: true,
                    text: "Kadim Mağara Muhafızı derin uykusundan uyanıyor! Muhafız Salonu'na girip onu alt et ve zaferle taht salonuna dön.",
                  },
                ];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'active') {
      return [
        {
          speakerId: 'king',
          expression: 'commanding',
          shot: 'speaker',
          text: `Kadim Güç görevi devam ediyor (Kadim Muhafız: ${quest.progress}/${quest.target}). Mağaranın derin salonundaki Kadim Mağara Muhafızı'nı yen ve bana dön!`,
          choices: [
            { label: 'Anlaşıldı', action: () => {} },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'completed') {
      return [
        {
          speakerId: 'king',
          expression: 'pleased',
          shot: 'speaker',
          emphasis: true,
          text: "İnanılmaz bir zafer, Şövalye Kaan! Kadim Mağara Muhafızı'nı dize getirdin ve krallığımızın en büyük tehdidini ortadan kaldırdın!",
        },
        {
          speakerId: 'knight',
          expression: 'neutral',
          shot: 'speaker',
          text: 'Krallığımızın huzuru için her zaman nöbette olacağım, Majesteleri.',
          choices: [
            {
              label: 'Büyük Ödülü Al (+350 Altın, +350 XP, +3 Büyük İksir)',
              next: () => {
                const reward = gameState.claimRoyalQuestReward('ancient_power');
                if (reward) {
                  this.pendingRestNotice = true;
                  saveGame(this, { force: true });
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: `Efsanevi ödülün verildi: +${reward.gold} Altın, +${reward.xp} XP ve +${reward.large_potion} Büyük Sağlık İksiri! Adın Meşeköy tarihinde altın harflerle yazılacak, Şövalye Kaan!`,
                    },
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'speaker',
                      emphasis: true,
                      text: "Şimdi dinlenme ve iyileşme vakti. Altın Kadeh Hanı ya da Şövalye Evi'ndeki yatağında sabaha kadar uyu; güneş doğduğunda krallık tam huzura kavuşacak.",
                    },
                  ];
                }
                return [];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    return this.buildBeyondPortalQuestSteps();
  }

  buildBeyondPortalQuestSteps() {
    gameState.enforceRoyalQuestSequence();
    if (gameState.isRestRequired()) {
      return this.buildRestRequiredSteps();
    }
    const quest = gameState.getRoyalQuest('beyond_the_portal');
    if (!quest || quest.status === 'locked') {
      return this.buildRestRequiredSteps();
    }

    if (quest.status === 'active') {
      return [
        {
          speakerId: 'king',
          expression: 'commanding',
          shot: 'speaker',
          emphasis: true,
          text: "Görev: Portalın Ötesi — Kraliyet muhafızları seninle birlikte Fısıldayan Orman'daki karanlık geçidin başında bekliyor. Portala gir, Karanlığın Hükümdarı'nı yok et ve portalı kapat!",
          choices: [
            { label: 'Anlaşıldı, Hemen Gidiyorum', action: () => {} },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    if (quest.status === 'completed' && !gameState.finalQuest?.finalRewardClaimed) {
      return [
        {
          speakerId: 'king',
          expression: 'pleased',
          shot: 'speaker',
          emphasis: true,
          text: 'Yiğit kahramanım Şövalye Kaan! Muhafızlarım ormandaki karanlık portalın kapandığını ve Karanlığın Hükümdarı\'nı alt ettiğini bildirdi!',
        },
        {
          speakerId: 'king',
          expression: 'pleased',
          shot: 'speaker',
          text: 'Bu gece krallığımızın kaderini değiştirdin. Halkım, Meşeköy ve tüm diyar sana sonsuza dek minnettar kalacak!',
        },
        {
          speakerId: 'knight',
          expression: 'neutral',
          shot: 'speaker',
          text: 'Muhafızlarımızın cesareti ve halkımızın inancı olmasaydı bu zafer mümkün olmazdı, Majesteleri.',
          choices: [
            {
              label: 'Büyük Final Ödülünü Al (+1000 Altın, +600 XP, +5 Büyük İksir)',
              next: () => {
                const reward = gameState.claimRoyalQuestReward('beyond_the_portal');
                if (reward) {
                  if (!gameState.finalQuest?.creditsShown) {
                    this.pendingCreditsLaunch = true;
                  }
                  saveGame(this, { force: true });
                  return [
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: `Krallığın en yüksek şeref madalyası ve hazinesinden büyük ödül senin: +${reward.gold} Altın, +${reward.xp} XP ve +${reward.large_potion} Büyük Sağlık İksiri!`,
                    },
                    {
                      speakerId: 'king',
                      expression: 'pleased',
                      shot: 'twoShot',
                      emphasis: true,
                      text: "Artık ne ormanda ne de köy sınırlarında tek bir canavar bile kalmadı. Meşeköy ve tüm krallık senin sayende sonsuz barışa kavuştu, Şövalye Kaan!",
                    },
                  ];
                }
                return [];
              },
            },
            { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          ],
        },
      ];
    }

    return [
      {
        speakerId: 'king',
        expression: 'pleased',
        shot: 'twoShot',
        text: 'Meşeköy ve tüm krallık senin cesaretin sayesinde tamamen huzura kavuştu, Şövalye Kaan. Diyarımızda özgürce dolaşabilir, halkımızla bu barışın tadını çıkarabilirsin!',
        choices: [
          { label: 'Geri Dön', next: () => this.buildKingIntroSteps() },
          { label: 'Görüşmeyi Bitir', action: () => {} },
        ],
      },
    ];
  }

  buildKingdomLoreSteps() {
    return [
      {
        speakerId: 'king',
        expression: 'stern',
        shot: 'speaker',
        text: 'Meşeköy nesillerdir barış içinde yaşadı; ancak doğudaki Fısıltı Ormanı son günlerde canavarlarla doldu.',
      },
      {
        speakerId: 'knight',
        expression: 'surprised',
        shot: 'speaker',
        text: 'Bu yaratıkları ormana çeken şey nedir, Majesteleri? Kadim bir lanet mi uyandı?',
      },
      {
        speakerId: 'king',
        expression: 'commanding',
        shot: 'twoShot',
        emphasis: true,
        text: 'Gözcülerimiz karanlık mağaralardan gelen uğursuz fısıltılardan söz ediyor. Senin gibi yiğit bir şövalyeye her zamankinden çok ihtiyacımız var.',
        choices: [
          {
            label: 'Kraliyet Görevini Gör',
            next: () => this.buildSequentialQuestSteps(),
          },
          {
            label: 'Geri Dön',
            next: () => this.buildKingIntroSteps(),
          },
        ],
      },
    ];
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

  update(_time, delta) {
    const locked =
      this.dialogueOpen || this.shopOpen || this.inventoryOpen || this.pauseOpen;

    this.knight.update(locked, delta);
    this.atmosphere.update(_time, delta);

    for (const npc of this.npcs) {
      npc.update(delta, locked);
      npc.setPromptVisible(false);
    }

    let closestInteraction = null;
    if (!locked) {
      let bestDist = Infinity;

      const kingDist = Phaser.Math.Distance.Between(
        this.knight.x,
        this.knight.y,
        this.kingInteractPos.x,
        this.kingInteractPos.y
      );
      if (kingDist < 46 && kingDist < bestDist) {
        bestDist = kingDist;
        closestInteraction = { type: 'king' };
      }

      for (const npc of this.npcs) {
        const d = Phaser.Math.Distance.Between(this.knight.x, this.knight.y, npc.x, npc.y);
        if (d < 34 && d < bestDist) {
          bestDist = d;
          closestInteraction = { type: 'npc', npc };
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
        closestInteraction = { type: 'exit' };
      }
    }

    if (closestInteraction?.type === 'king') {
      this.positionContextPrompt(
        this.kingInteractPos.x,
        this.kingInteractPos.y - 10,
        `[E] ${KING_NAME} ile Konuş`,
        '#ffdf73'
      );
    } else if (closestInteraction?.type === 'npc') {
      this.contextPrompt.setVisible(false);
      closestInteraction.npc.setPromptVisible(true);
    } else if (closestInteraction?.type === 'exit') {
      this.positionContextPrompt(
        this.exitPos.x,
        this.exitPos.y - 20,
        '[E] Kaleden Çık',
        '#a8e6cf'
      );
    } else {
      this.contextPrompt.setVisible(false);
    }

    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      if (this.shopOpen || this.inventoryOpen || this.pauseOpen) {
        return;
      } else if (this.cinematicDialogue && this.cinematicDialogue.isRunning()) {
        this.cinematicDialogue.advance();
      } else if (this.dialogueOpen) {
        this.events.emit('advance-dialogue');
      } else if (closestInteraction?.type === 'king') {
        this.knight.faceToward(this.kingSprite.x, this.kingSprite.y);
        this.openKingDialogue();
      } else if (closestInteraction?.type === 'npc') {
        const npc = closestInteraction.npc;
        this.dialogueOpen = true;
        this.activeNPC = npc;
        npc.setPromptVisible(false);
        npc.startTalkingTo(this.knight);
        this.knight.faceToward(npc.x, npc.y);
        this.events.emit('open-dialogue', {
          speaker: npc.npcName,
          lines: npc.dialogueLines,
        });
      } else if (closestInteraction?.type === 'exit') {
        saveGame(this, { silent: true });
        this.scene.stop('UIScene');
        this.scene.start('VillageScene', {
          spawnPos: this.returnPos,
        });
      }
    }
  }
}

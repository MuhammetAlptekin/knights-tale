import Phaser from 'phaser';
import { generateAllAssets } from '../assets/PixelArtGenerator.js';
import { VillageMap, WEST_OFFSET_PX } from '../map/VillageMap.js';
import { Knight } from '../entities/Knight.js';
import { NPC } from '../entities/NPC.js';
import { CompanionGuard } from '../entities/CompanionGuard.js';
import { Animal } from '../entities/Animal.js';
import { Enemy } from '../entities/entity.js';
import { WorldAtmosphere } from '../systems/WorldAtmosphere.js';
import { ChimneySmokeSystem } from '../systems/ChimneySmokeSystem.js';
import { CinematicDialogueManager } from '../systems/CinematicDialogueManager.js';
import { soundFX } from '../systems/SoundFX.js';
import { gameState, DEFAULT_VILLAGE_SPAWN } from '../systems/GameState.js';
import {
  registerActiveScene,
  unregisterActiveScene,
  saveGame,
} from '../systems/SaveManager.js';

export class VillageScene extends Phaser.Scene {
  constructor() {
    super({ key: 'VillageScene' });
    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.isCutscenePlaying = false;
    this.activeNPC = null;
    this.npcs = [];
    this.companionGuards = [];
    this.animals = [];
    this.enemies = [];
    this.portalParticles = [];
    this.portalObjects = null;
    this.wasVillageUnderAttack = false;
  }

  init(data) {
    this.spawnPos = data?.spawnPos || { ...DEFAULT_VILLAGE_SPAWN };
    this.spawnFacing = data?.facing || 'down';
    this.playPortalCloseCinematic = Boolean(data?.playPortalCloseCinematic);
    this.dialogueOpen = false;
    this.shopOpen = false;
    this.inventoryOpen = false;
    this.pauseOpen = false;
    this.isCutscenePlaying = false;
    this.activeNPC = null;
  }

  create() {
    generateAllAssets(this);

    const isWinter = gameState.isWinterSeason();
    const villageMap = new VillageMap(this);
    const {
      widthInPixels,
      heightInPixels,
      obstacles,
      groundLayer,
      doors,
      seats,
      lightPositions,
      trainingDummy,
      treasureChests,
      chimneys,
      castleGate,
      caveEntrance,
      portalSpot,
      forestTrees,
    } = villageMap.create({ isWinter });

    this.doors = doors;
    this.seats = seats;
    this.obstacles = obstacles;
    this.groundLayer = groundLayer;
    this.mapWidth = widthInPixels;
    this.mapHeight = heightInPixels;
    this.trainingDummy = trainingDummy;
    this.treasureChests = treasureChests || [];
    this.castleGate = castleGate;
    this.caveEntrance = caveEntrance;
    this.portalSpot = portalSpot;
    this.forestTrees = forestTrees || [];
    this.portalParticles = [];
    this.portalObjects = null;
    this.companionGuards = [];

    const openChestTex =
      isWinter && this.textures.exists('chest_open_winter')
        ? 'chest_open_winter'
        : 'chest_open';
    for (const chest of this.treasureChests) {
      if (gameState.isChestOpened(chest.id) && chest.sprite) {
        chest.sprite.setTexture(openChestTex);
      }
    }

    this.physics.world.setBounds(0, 0, widthInPixels, heightInPixels);

    // Spawn Knight
    this.knight = new Knight(this, this.spawnPos.x, this.spawnPos.y);
    this.knight.facing = this.spawnFacing;
    this.knight.playState('idle', this.spawnFacing, true);
    this.physics.add.collider(this.knight, obstacles);
    this.physics.add.collider(this.knight, groundLayer);

    registerActiveScene(this);
    saveGame(this, { silent: true });

    this.autoSaveTimer = this.time.addEvent({
      delay: 10000,
      loop: true,
      callback: () => saveGame(this),
    });

    this.nightSpawnTimer = 2500;
    this.raidSpawnTimer = gameState.isRaidActive() ? 600 : 1500;
    this.wasNight = gameState.isNightTime();
    this.wasVillageUnderAttack = gameState.isRaidActive();

    // Spawn living NPCs, village animals & Whispering Forest enemies
    this.spawnNPCs(obstacles, groundLayer);
    this.spawnAnimals(obstacles, groundLayer);
    this.spawnForestEnemies(obstacles, groundLayer);

    // Restore sheltered NPC state when reloading mid-raid
    if (gameState.isRaidActive() && Array.isArray(gameState.raid?.shelteredNpcs)) {
      for (const npc of this.npcs) {
        if (!npc.isGuard && gameState.raid.shelteredNpcs.includes(npc.npcName)) {
          npc.enterShelter(false);
        }
      }
    }

    // World Atmosphere (Day/Night, Sunset, Weather, Warm Lights)
    this.atmosphere = new WorldAtmosphere(this, { isInterior: false });
    this.atmosphere.create();
    for (const lp of lightPositions) {
      this.atmosphere.addLightSource(lp.x, lp.y, lp);
    }

    this.chimneySmoke = new ChimneySmokeSystem(this);
    this.chimneySmoke.create(chimneys);

    this.setupForestPortalVisuals();
    this.syncFinalQuestCompanionGuards();

    // Camera setup
    const cam = this.cameras.main;
    cam.setBounds(0, 0, widthInPixels, heightInPixels);
    cam.setZoom(2.8);
    cam.startFollow(this.knight, true, 0.12, 0.12);
    cam.roundPixels = true;

    // Launch HUD overlay scene
    this.scene.launch('UIScene', { knight: this.knight, sourceScene: 'VillageScene' });

    // Unified context prompt for Doors & Seats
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

    // Sword melee check against training dummy
    const onKnightAttack = (hitbox) => {
      this.handleSwordHit(hitbox);
    };
    this.events.on('knight-attack', onKnightAttack);

    // Interaction key [E]
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.cinematicDialogue = new CinematicDialogueManager(this);

    if (this.playPortalCloseCinematic && this.portalSpot) {
      this.time.delayedCall(320, () => {
        if (this.scene.isActive()) {
          this.runPortalClosureAndVictorySequence();
        }
      });
    }
    const onDialogueClosed = () => {
      this.dialogueOpen = false;
      if (this.activeNPC) {
        this.activeNPC.stopTalking();
        this.activeNPC = null;
      }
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
      for (const p of this.portalParticles) {
        if (p?.sprite && p.sprite.active) p.sprite.destroy();
      }
      this.portalParticles = [];
      for (const g of this.companionGuards) {
        if (g && g.active) g.destroy();
      }
      this.companionGuards = [];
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

  spawnNPCs(obstacles, groundLayer) {
    this.npcs = [];

    const npcConfigs = [
      {
        x: 11 * 16,
        y: 15 * 16,
        key: 'npc_blacksmith',
        name: 'Demirci Garrick',
        role: 'Demirci',
        homeBuilding: 'blacksmith',
        homeDoorPos: { x: 11 * 16, y: 12 * 16 + 34 },
        behavior: 'patrol',
        speed: 22,
        waypoints: [
          { x: 10 * 16, y: 15 * 16, facing: 'up' },
          { x: 12 * 16 + 8, y: 15 * 16, facing: 'down' },
          { x: 9 * 16 + 10, y: 15 * 16 + 8, facing: 'up' },
        ],
        nightPos: { x: 9 * 16, y: 15 * 16, facing: 'up' },
        chatMessages: ['Çın! Çın!', 'Demir tavında dövülür!', 'Harlı ocak!'],
        lines: () => [
          'Selam olsun, Şövalye Kaan! Ocak bugün harlı yanıyor.',
          gameState.quests.blacksmithIngot
            ? 'Pazar yerindeki külçeleri kontrol ettiğin için sağ ol, işte 15 altın ödülün!'
            : 'Görev: Pazar meydanındaki tezgahların orada demir sevkiyatı var, gidip kontrol eder misin?',
          'Kılıcın keskin görünüyor ama Fısıltı Ormanı\'na gireceksen kalkanını daima yukarıda tut!',
        ],
      },
      {
        x: 24 * 16,
        y: 19 * 16,
        key: 'npc_villager',
        name: 'Köylü Elena',
        role: 'Köylü',
        homeBuilding: 'tavern',
        homeDoorPos: { x: 35 * 16, y: 12 * 16 + 34 },
        behavior: 'patrol',
        speed: 26,
        waypoints: [
          { x: 22 * 16, y: 19 * 16, facing: 'up' },
          { x: 27 * 16, y: 19 * 16, facing: 'left' },
          { x: 15 * 16, y: 25 * 16, facing: 'up' },
          { x: 23 * 16, y: 22 * 16, facing: 'right' },
        ],
        nightPos: { x: 29 * 16, y: 16 * 16, facing: 'up' },
        chatMessages: ['Ne güzel bir gün!', 'Pazardan elma almalıyım.', 'Çeşme ne serin...'],
        lines: [
          'Hayırlı günler Şövalye! Meşeköy bugün ne kadar da canlı, değil mi?',
          'Görev: Güneybatıdaki Pazar Meydanı\'na uğrayıp tüccarların getirdiği mallara bir göz at.',
          'Akşam olduğunda hanın içi sıcacık olur, şömine başında herkes toplanır!',
        ],
      },
      {
        x: 21 * 16 + 8,
        y: 15 * 16 + 2,
        key: 'npc_elder',
        name: 'Bilge Martha',
        role: 'Bilge',
        homeBuilding: 'elder_house',
        homeDoorPos: { x: 38 * 16, y: 22 * 16 + 34 },
        workPos: { x: 21 * 16 + 8, y: 15 * 16 + 2 },
        behavior: 'sit',
        facing: 'down',
        chatMessages: ['Rüzgar fısıldıyor...', 'Gençler ne hızlı koşuyor.'],
        lines: [
          'Otur da biraz dinlen, Şövalye Kaan. Yaşlı kemiklerim güneşin tadını çıkarıyor.',
          'Güneydoğudaki mor çatılı evimdeki şifalı iksir raflarına istediğin zaman göz atabilirsin.',
        ],
      },
      {
        x: 13 * 16,
        y: 25 * 16 + 8,
        key: 'npc_merchant',
        name: 'Tüccar Aldous',
        role: 'Tüccar',
        homeBuilding: 'market',
        homeDoorPos: { x: 16 * 16, y: 21 * 16 + 34 },
        shopId: 'market',
        promptLabel: '[E] Pazarı İncele',
        behavior: 'patrol',
        speed: 18,
        waypoints: [
          { x: 12 * 16, y: 25 * 16 + 8, facing: 'down' },
          { x: 16 * 16, y: 25 * 16 + 8, facing: 'down' },
        ],
        nightPos: { x: 19 * 16, y: 21 * 16 + 10, facing: 'up' },
        chatMessages: ['Taze elmalar, iksirler!', 'Buyurun, en iyi mallar!', 'Garrick\'in demirleri sağlam!'],
        lines: () => {
          if (!gameState.quests.blacksmithIngot) {
            gameState.quests.blacksmithIngot = true;
            gameState.quests.marketVisit = true;
            gameState.knight.gold += 15;
            gameState.addXp(25);
            saveGame(this);
          }
          return [
            'Hoş geldin Şövalye! En taze meyveler ve şifalı iksirler tezgahımda.',
            'Demirci Garrick\'in demir sevkiyatı da tam yan kasada, sapasağlam! (+25 DP, +15 Altın)',
          ];
        },
      },
      {
        x: 26 * 16,
        y: 17 * 16,
        key: 'npc_baker',
        name: 'Gezgin Tüccar Lyra',
        role: 'Gezgin',
        homeBuilding: 'tavern',
        homeDoorPos: { x: 35 * 16, y: 12 * 16 + 34 },
        behavior: 'patrol',
        speed: 28,
        waypoints: [
          { x: 26 * 16, y: 17 * 16, facing: 'left' },
          { x: 35 * 16, y: 17 * 16, facing: 'up' },
          { x: 35 * 16, y: 27 * 16, facing: 'down' },
          { x: 24 * 16, y: 27 * 16, facing: 'left' },
        ],
        nightPos: { x: 34 * 16, y: 15 * 16, facing: 'up' },
        chatMessages: ['Yollar uzun...', 'Hanın ateşi yanıyor!'],
        lines: [
          'Başkentten taze baharatlar getirdim, Meşeköy kadar huzurlu bir yer görmedim.',
          'Akşam çökünce Altın Kadeh Hanı\'nda sıcak bir şeyler içmeye gideceğim.',
        ],
      },
      {
        x: 42 * 16,
        y: 17 * 16,
        key: 'npc_guard',
        name: 'Yüzbaşı Roland',
        role: 'Kraliyet Muhafızı',
        isGuard: true,
        behavior: 'patrol',
        speed: 20,
        waypoints: [
          { x: 42 * 16, y: 16 * 16, facing: 'right' },
          { x: 42 * 16, y: 18 * 16 + 8, facing: 'right' },
        ],
        chatMessages: ['Nöbet devam ediyor.', 'Orman sessiz... şimdilik.'],
        lines: () => [
          'Dur bakalım, Şövalye Kaan. Bu tabelanın ötesi Fısıltı Ormanı\'dır.',
          gameState.quests.swordPractice
            ? 'Kılıç vuruşların çok çevik görünüyor! Ormana girmeye hazırsın.'
            : 'Görev: Hemen güneyindeki eğitim kuklasına SPACE tuşuyla vurup kılıç talimi yap!',
        ],
      },
      {
        x: 32 * 16 + 2,
        y: 50 * 16 + 4,
        key: 'npc_guard',
        name: 'Muhafız Gideon',
        role: 'Kraliyet Muhafızı',
        isGuard: true,
        behavior: 'idle',
        facing: 'down',
        labelOffsetX: -12,
        chatMessages: ['Kralımız çok yaşa!', 'Kale kapısı güvende.', 'Nöbet yerindeyim.'],
        lines: [
          "Selam olsun, Şövalye Kaan! Kral Ahmet Han Hazretleri'nin Kraliyet Kalesi'ne hoş geldin.",
          'Kral Ahmet Han Hazretleri taht salonunda seni bekliyor; büyük kapıdan içeri girebilirsin.',
        ],
      },
      {
        x: 36 * 16 - 2,
        y: 50 * 16 + 4,
        key: 'npc_guard',
        name: 'Muhafız Darius',
        role: 'Kraliyet Muhafızı',
        isGuard: true,
        behavior: 'idle',
        facing: 'down',
        labelOffsetX: 12,
        chatMessages: ['Kraliyet sancağı dalgalanıyor.', 'Dikkatli ol, şövalye.', 'Her şey yolunda.'],
        lines: [
          "Bu görkemli ahşap kapının ardında Kral Ahmet Han Hazretleri'nin ikametgahı yükselir.",
          'Dört kulemizden köyün güney sınırını gece gündüz gözetliyoruz.',
        ],
      },
    ];

    const startIndoorsAtNight = gameState.getSchedulePeriod() === 'night';

    for (const d of npcConfigs) {
      const shiftedWaypoints = d.waypoints
        ? d.waypoints.map((wp) => ({ ...wp, x: wp.x + WEST_OFFSET_PX }))
        : undefined;
      const shiftedNightPos = d.nightPos
        ? { ...d.nightPos, x: d.nightPos.x + WEST_OFFSET_PX }
        : undefined;
      const shiftedHomeDoor = d.homeDoorPos
        ? { ...d.homeDoorPos, x: d.homeDoorPos.x + WEST_OFFSET_PX }
        : null;
      const shiftedWorkPos = d.workPos
        ? { ...d.workPos, x: d.workPos.x + WEST_OFFSET_PX }
        : undefined;

      const npc = new NPC(this, d.x + WEST_OFFSET_PX, d.y, d.key, d.name, d.role, d.lines, {
        behavior: d.behavior,
        waypoints: shiftedWaypoints,
        nightPos: shiftedNightPos,
        homeDoorPos: shiftedHomeDoor,
        workPos: shiftedWorkPos,
        homeBuilding: d.homeBuilding,
        isGuard: d.isGuard,
        speed: d.speed,
        facing: d.facing,
        chatMessages: d.chatMessages,
        labelOffsetX: d.labelOffsetX,
        labelOffsetY: d.labelOffsetY,
        promptLabel: d.promptLabel,
        shopId: d.shopId,
      });

      this.physics.add.collider(this.knight, npc);
      if (!npc.body.isStatic) {
        this.physics.add.collider(npc, obstacles);
        this.physics.add.collider(npc, groundLayer);
      }

      if (startIndoorsAtNight && shiftedHomeDoor && !d.isGuard) {
        npc.setIndoors(true);
      }

      this.npcs.push(npc);
    }

    // Dynamic NPC-to-NPC collision so villagers don't walk through each other
    for (let i = 0; i < this.npcs.length; i++) {
      for (let j = i + 1; j < this.npcs.length; j++) {
        this.physics.add.collider(this.npcs[i], this.npcs[j]);
      }
    }
  }

  spawnAnimals(obstacles, groundLayer) {
    this.animals = [];
    const specs = [
      { x: 16 * 16, y: 13 * 16, key: 'animal_chicken', roam: 32 },
      { x: 18 * 16, y: 13 * 16, key: 'animal_chicken', roam: 28 },
      { x: 29 * 16, y: 26 * 16, key: 'animal_chicken', roam: 36 },
      { x: 25 * 16, y: 15 * 16, key: 'animal_cat', roam: 40 },
      { x: 34 * 16, y: 15 * 16, key: 'animal_cat', roam: 32 },
      { x: 22 * 16, y: 21 * 16, key: 'animal_dog', roam: 50 },
      { x: 12 * 16, y: 17 * 16, key: 'animal_dog', roam: 42 },
    ];

    for (const s of specs) {
      const a = new Animal(this, s.x + WEST_OFFSET_PX, s.y, s.key, s.roam);
      this.physics.add.collider(a, obstacles);
      this.physics.add.collider(a, groundLayer);
      this.animals.push(a);
    }
  }

  spawnForestEnemies(obstacles, groundLayer) {
    this.enemies = [];
    if (gameState.isMonsterSpawnsDisabled()) {
      return;
    }
    const specs = [
      { x: 52 * 16, y: 18 * 16, type: 'slime' },
      { x: 60 * 16, y: 16 * 16, type: 'skeleton' },
      { x: 66 * 16, y: 21 * 16, type: 'wolf' },
      { x: 62 * 16, y: 9 * 16, type: 'skeleton' },
      { x: 70 * 16, y: 27 * 16, type: 'slime' },
      { x: 81 * 16, y: 47 * 16, type: 'wolf' },
    ];

    for (const spec of specs) {
      const enemy = new Enemy(this, spec.x + WEST_OFFSET_PX, spec.y, spec.type, this.knight);
      enemy.spawnGroup = 'forest';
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

  spawnDynamicEnemy(x, y, type, spawnGroup, options = {}) {
    const spawnOpts =
      spawnGroup === 'raid'
        ? { raidMarchTarget: { x: 56 * 16, y: 19 * 16 }, ...options }
        : options;
    const enemy = new Enemy(this, x, y, type, this.knight, spawnOpts);
    enemy.spawnGroup = spawnGroup;
    if (spawnGroup === 'raid') {
      enemy.config = { ...enemy.config, aggroRange: 260 };
    }
    this.physics.add.collider(enemy, this.obstacles);
    this.physics.add.collider(enemy, this.groundLayer);
    for (const other of this.enemies) {
      if (other.active && !other.isDead) {
        this.physics.add.collider(enemy, other);
      }
    }
    this.enemies.push(enemy);
    return enemy;
  }

  getSafeRefugeDoors() {
    if (!Array.isArray(this.doors)) return [];
    return this.doors.map((d) => ({ x: d.x, y: d.y, target: d.target }));
  }

  getVillageThreats() {
    // Only enemies actually inside village intrusion bounds trigger villager panic
    const raidBounds = { x1: 536, x2: 1208, y1: 136, y2: 648 };
    const deepBounds = { x1: 592, x2: 1152, y1: 168, y2: 560 };

    return this.enemies.filter((enemy) => {
      if (!enemy || !enemy.active || enemy.isDead) return false;
      if (enemy.spawnGroup === 'forest') return false;
      const b = enemy.spawnGroup === 'raid' ? raidBounds : deepBounds;
      return (
        enemy.x >= b.x1 &&
        enemy.x <= b.x2 &&
        enemy.y >= b.y1 &&
        enemy.y <= b.y2
      );
    });
  }

  clearEnemiesByGroup(groupName) {
    for (const enemy of this.enemies) {
      if (!enemy || !enemy.active || enemy.isDead || enemy.spawnGroup !== groupName) {
        continue;
      }
      enemy.isDead = true;
      if (enemy.hpBarBg) enemy.hpBarBg.destroy();
      if (enemy.hpBarFill) enemy.hpBarFill.destroy();
      if (enemy.body) enemy.body.enable = false;
      this.tweens.add({
        targets: enemy,
        alpha: 0,
        duration: 450,
        onComplete: () => {
          if (enemy.active) enemy.destroy();
        },
      });
    }
    this.enemies = this.enemies.filter((e) => e && e.active && !e.isDead);
  }

  updateNightAndRaidSpawns(delta) {
    if (gameState.isMonsterSpawnsDisabled()) {
      if (this.enemies.length > 0) {
        this.clearEnemiesByGroup('forest');
        this.clearEnemiesByGroup('night');
        this.clearEnemiesByGroup('raid');
      }
      return;
    }
    const isNight = gameState.isNightTime();

    // Clear nocturnal monsters once morning arrives so village stays safe by day
    if (!isNight && this.wasNight) {
      this.clearEnemiesByGroup('night');
    }
    this.wasNight = isNight;

    // 1) Controlled Night Monsters on dark village outskirts (never village square or near player)
    if (isNight) {
      this.nightSpawnTimer -= delta;
      if (this.nightSpawnTimer <= 0) {
        this.nightSpawnTimer = 10000;
        const activeNight = this.enemies.filter(
          (e) => e.active && !e.isDead && e.spawnGroup === 'night'
        ).length;
        if (activeNight < 4) {
          const outskirtSpots = [
            { x: 34 * 16, y: 24 * 16, type: 'slime' },
            { x: 34 * 16, y: 34 * 16, type: 'wolf' },
            { x: 35 * 16, y: 10 * 16, type: 'slime' },
            { x: 42 * 16, y: 40 * 16, type: 'skeleton' },
            { x: 48 * 16, y: 44 * 16, type: 'wolf' },
            { x: 74 * 16, y: 8 * 16, type: 'skeleton' },
            { x: 75 * 16, y: 26 * 16, type: 'slime' },
          ];
          const validSpots = outskirtSpots.filter(
            (s) =>
              Phaser.Math.Distance.Between(this.knight.x, this.knight.y, s.x, s.y) >=
              150
          );
          if (validSpots.length > 0) {
            const pick = Phaser.Utils.Array.GetRandom(validSpots);
            this.spawnDynamicEnemy(pick.x, pick.y, pick.type, 'night');
          }
        }
      }
    }

    // 2) Quest-triggered Village Raid (only when village_raid quest is active)
    if (gameState.isRaidActive()) {
      this.raidSpawnTimer -= delta;
      if (this.raidSpawnTimer <= 0) {
        this.raidSpawnTimer = 4500;
        const remainingToDefeat = Math.max(
          0,
          (gameState.raid.targetCount || 6) - (gameState.raid.defeatedCount || 0)
        );
        const activeRaiders = this.enemies.filter(
          (e) => e.active && !e.isDead && e.spawnGroup === 'raid'
        ).length;

        const maxWaveActive = Math.min(3, remainingToDefeat);
        if (activeRaiders < maxWaveActive) {
          const raidEntryPoints = [
            { x: 75 * 16, y: 17 * 16, type: 'skeleton' },
            { x: 34 * 16, y: 17 * 16, type: 'wolf' },
            { x: 56 * 16, y: 36 * 16, type: 'skeleton' },
          ];
          const validPoints = raidEntryPoints.filter(
            (p) =>
              Phaser.Math.Distance.Between(this.knight.x, this.knight.y, p.x, p.y) >=
              110
          );
          const pick = Phaser.Utils.Array.GetRandom(
            validPoints.length > 0 ? validPoints : raidEntryPoints
          );
          this.spawnDynamicEnemy(pick.x, pick.y, pick.type, 'raid', {
            onDefeat: () => {
              const res = gameState.recordRaidKill();
              saveGame(this);
              if (res.completed) {
                this.clearEnemiesByGroup('raid');
                this.showRaidVictoryBanner();
              }
            },
          });
        }
      }
    }
  }

  showRaidVictoryBanner() {
    const cam = this.cameras.main;
    const banner = this.add
      .text(
        cam.width / 2,
        104,
        'Köy Baskını Püskürtüldü! Ödülün için Kral\'a dön.',
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#a8e6cf',
          backgroundColor: '#141013e6',
          padding: { x: 14, y: 6 },
        }
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10002);

    this.tweens.add({
      targets: banner,
      alpha: 0,
      delay: 2600,
      duration: 600,
      onComplete: () => banner.destroy(),
    });
  }

  handleSwordHit(hitbox) {
    if (this.trainingDummy) {
      const d = Phaser.Math.Distance.Between(
        hitbox.x,
        hitbox.y,
        this.trainingDummy.x,
        this.trainingDummy.y
      );
      if (d <= hitbox.radius + 14) {
        this.tweens.add({
          targets: this.trainingDummy,
          angle: { from: -10, to: 10 },
          yoyo: true,
          duration: 80,
          onComplete: () => this.trainingDummy.setAngle(0),
        });

        gameState.addXp(10);
        if (!gameState.quests.swordPractice) {
          gameState.quests.swordPractice = true;
          gameState.addXp(20);
          saveGame(this);
        }

        const pop = this.add
          .text(this.trainingDummy.x, this.trainingDummy.y - 18, '+10 DP', {
            fontFamily: 'monospace',
            fontSize: '8px',
            color: '#a8e6cf',
          })
          .setOrigin(0.5)
          .setDepth(10000);

        this.tweens.add({
          targets: pop,
          y: pop.y - 12,
          alpha: 0,
          duration: 600,
          onComplete: () => pop.destroy(),
        });
      }
    }

    for (const enemy of this.enemies) {
      if (!enemy.active || enemy.isDead) continue;
      const dist = Phaser.Math.Distance.Between(hitbox.x, hitbox.y, enemy.x, enemy.y);
      if (dist <= hitbox.radius + 16) {
        const damage = hitbox.damage || this.knight.getAttackDamage();
        const hit = enemy.takeHit(damage, this.knight.x, this.knight.y);
        if (hit) {
          const dealt = typeof hit === 'object' ? hit.damage : damage;
          const isCrit = typeof hit === 'object' && hit.critical;

          // Lightweight impact sparks
          for (let i = 0; i < 4; i++) {
            const spark = this.add
              .rectangle(enemy.x, enemy.y, 2, 2, isCrit ? 0xffdf73 : 0xffffff, 0.9)
              .setDepth(10000);
            const ang = Math.random() * Math.PI * 2;
            this.tweens.add({
              targets: spark,
              x: enemy.x + Math.cos(ang) * 12,
              y: enemy.y + Math.sin(ang) * 12,
              alpha: 0,
              duration: 180,
              onComplete: () => spark.destroy(),
            });
          }

          const dmgText = this.add
            .text(enemy.x, enemy.y - 20, isCrit ? `-${dealt}!` : `-${dealt}`, {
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
      this.isCutscenePlaying ||
      Boolean(this.knight?.isDead);

    this.knight.update(locked, delta);
    this.atmosphere.update(time, delta);
    if (this.chimneySmoke) {
      this.chimneySmoke.update(time, delta, this.knight);
    }
    this.updateForestPortalEffects(time, delta, locked);

    for (const guard of this.companionGuards) {
      guard.updateGuard(delta, this.knight, this.enemies, locked);
    }

    const villageThreats = this.getVillageThreats();
    const villageUnderAttack = villageThreats.length > 0 || gameState.isRaidActive();
    const safeRefuges = this.getSafeRefugeDoors();
    const villageBounds = { x1: 536, x2: 1208, y1: 136, y2: 648 };

    if (!locked) {
      if (villageThreats.length > 0) {
        for (const npc of this.npcs) {
          if (npc.isGuard || npc.alertState !== 'normal' || npc.scheduleState === 'indoors') {
            continue;
          }
          let nearestThreat = null;
          let bestDist = Infinity;
          for (const th of villageThreats) {
            const d = Phaser.Math.Distance.Between(npc.x, npc.y, th.x, th.y);
            if (d < bestDist) {
              bestDist = d;
              nearestThreat = th;
            }
          }
          if (nearestThreat && (nearestThreat.spawnGroup === 'raid' || bestDist < 360)) {
            npc.triggerThreatPanic(nearestThreat, safeRefuges);
          }
        }
      } else if (this.wasVillageUnderAttack && !villageUnderAttack) {
        let returnIdx = 0;
        for (const npc of this.npcs) {
          if (!npc.isGuard && npc.alertState !== 'normal') {
            npc.beginCalmReturn(700 + returnIdx * 300);
            returnIdx += 1;
          }
        }
      }
      this.wasVillageUnderAttack = villageUnderAttack;
    }

    const threatContext = { threats: villageThreats, villageUnderAttack };

    for (const npc of this.npcs) {
      if (npc.hiddenForFinalQuest) continue;
      if (npc.isGuard && !locked && villageUnderAttack) {
        const assisting = npc.assistAgainstRaiders(this.enemies, delta, villageBounds);
        if (!assisting) npc.update(delta, locked, threatContext);
      } else {
        npc.update(delta, locked, threatContext);
      }
      npc.setPromptVisible(false);
    }
    for (const animal of this.animals) {
      animal.update(delta);
    }
    if (!locked) {
      this.updateNightAndRaidSpawns(delta);
    }
    for (const enemy of this.enemies) {
      if (!enemy.active || enemy.isDead) continue;
      if (locked) {
        enemy.setVelocity(0, 0);
      } else {
        enemy.updateEnemy(delta);
        // Keep Whispering Forest monsters east of the village safe zone
        if (enemy.spawnGroup === 'forest' && enemy.x < 75 * 16) {
          enemy.setVelocity(Math.abs(enemy.body.velocity.x) + 30, 0);
        }
      }
    }

    // Unified single closest interaction (NPCs, Castle Gate, Doors, Seats)
    let closestInteraction = null;
    if (!locked && !this.knight.isSitting) {
      let bestDist = Infinity;

      for (const npc of this.npcs) {
        if (npc.hiddenForFinalQuest || npc.scheduleState === 'indoors' || !npc.visible) continue;
        const dist = Phaser.Math.Distance.Between(this.knight.x, this.knight.y, npc.x, npc.y);
        if (dist < 34 && dist < bestDist) {
          bestDist = dist;
          closestInteraction = { type: 'npc', npc };
        }
      }

      if (this.portalSpot && gameState.isFinalPortalActive()) {
        const pd = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          this.portalSpot.x,
          this.portalSpot.y + 18
        );
        if (pd < 60 && pd < bestDist) {
          bestDist = pd;
          closestInteraction = { type: 'portal', x: this.portalSpot.x, y: this.portalSpot.y };
        }
      }

      if (this.castleGate) {
        const d = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          this.castleGate.x,
          this.castleGate.y
        );
        if (d < 32 && d < bestDist) {
          bestDist = d;
          closestInteraction = { type: 'castleGate', ...this.castleGate };
        }
      }

      if (this.caveEntrance) {
        const d = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          this.caveEntrance.x,
          this.caveEntrance.y
        );
        if (d < 34 && d < bestDist) {
          bestDist = d;
          closestInteraction = { type: 'caveEntrance', ...this.caveEntrance };
        }
      }

      for (const chest of this.treasureChests) {
        if (gameState.isChestOpened(chest.id)) continue;
        const d = Phaser.Math.Distance.Between(
          this.knight.x,
          this.knight.y,
          chest.x,
          chest.y
        );
        if (d < 28 && d < bestDist) {
          bestDist = d;
          closestInteraction = { type: 'chest', chest };
        }
      }

      for (const door of this.doors) {
        const d = Phaser.Math.Distance.Between(this.knight.x, this.knight.y, door.x, door.y);
        if (d < 26 && d < bestDist) {
          bestDist = d;
          closestInteraction = { type: 'door', ...door };
        }
      }

      for (const seat of this.seats) {
        const d = Phaser.Math.Distance.Between(this.knight.x, this.knight.y, seat.x, seat.y);
        if (d < 26 && d < bestDist) {
          bestDist = d;
          closestInteraction = { type: 'seat', ...seat };
        }
      }
    }

    if (this.knight.isSitting) {
      this.positionContextPrompt(this.knight.x, this.knight.y - 24, '[E] Kalk', '#a8e6cf');
    } else if (closestInteraction?.type === 'npc') {
      this.contextPrompt.setVisible(false);
      const npc = closestInteraction.npc;
      if (npc.shopId) {
        npc.prompt.setText(
          gameState.isShopOpen() ? npc.promptLabel : '[E] Dükkân Kapalı'
        );
      }
      npc.setPromptVisible(true);
    } else if (closestInteraction?.type === 'portal') {
      this.positionContextPrompt(
        closestInteraction.x,
        closestInteraction.y - 42,
        '[E] Muhafızlarla Portala Gir',
        '#e9d5ff'
      );
    } else if (closestInteraction?.type === 'castleGate') {
      this.positionContextPrompt(
        closestInteraction.x,
        closestInteraction.y - 30,
        '[E] Kaleye Gir',
        '#ffdf73'
      );
      for (const npc of this.npcs) {
        const d = Phaser.Math.Distance.Between(
          npc.x,
          npc.y,
          closestInteraction.x,
          closestInteraction.y
        );
        if (d < 64 && npc.bubble) {
          npc.bubble.setVisible(false);
        }
      }
    } else if (closestInteraction?.type === 'caveEntrance') {
      this.positionContextPrompt(
        closestInteraction.x,
        closestInteraction.y - 26,
        '[E] Mağaraya Gir',
        '#62cbe8'
      );
    } else if (closestInteraction?.type === 'chest') {
      this.positionContextPrompt(
        closestInteraction.chest.x,
        closestInteraction.chest.y - 20,
        '[E] Sandığı Aç',
        '#ffdf73'
      );
    } else if (closestInteraction?.type === 'door') {
      this.positionContextPrompt(
        closestInteraction.x,
        closestInteraction.y - 24,
        `[E] Gir: ${closestInteraction.label}`,
        '#a8e6cf'
      );
    } else if (closestInteraction?.type === 'seat') {
      this.positionContextPrompt(
        closestInteraction.x,
        closestInteraction.y - 24,
        '[E] Otur',
        '#a8e6cf'
      );
    } else {
      this.contextPrompt.setVisible(false);
    }

    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      if (this.cinematicDialogue && this.cinematicDialogue.isRunning()) {
        this.cinematicDialogue.advance();
      } else if (this.isCutscenePlaying || this.shopOpen || this.inventoryOpen || this.pauseOpen) {
        return;
      } else if (this.dialogueOpen) {
        this.events.emit('advance-dialogue');
      } else if (this.knight.isSitting) {
        this.knight.standUp();
      } else if (closestInteraction?.type === 'portal') {
        this.enterForestPortal();
      } else if (closestInteraction?.type === 'npc') {
        const npc = closestInteraction.npc;
        this.activeNPC = npc;
        npc.setPromptVisible(false);
        npc.startTalkingTo(this.knight);
        this.knight.faceToward(npc.x, npc.y);

        if (npc.shopId) {
          if (!gameState.isShopOpen()) {
            this.dialogueOpen = true;
            this.events.emit('open-dialogue', {
              speaker: npc.npcName,
              lines: ['Dükkân kapalı, yarın tekrar gel.'],
            });
            return;
          }

          if (npc.npcName === 'Tüccar Aldous' && !gameState.quests.blacksmithIngot) {
            gameState.quests.blacksmithIngot = true;
            gameState.quests.marketVisit = true;
            gameState.knight.gold += 15;
            gameState.addXp(25);
            saveGame(this);
            const questPop = this.add
              .text(npc.x, npc.y - 24, '+25 DP  +15 Altın (Demir Sevkiyatı!)', {
                fontFamily: 'monospace',
                fontSize: '8px',
                fontStyle: 'bold',
                color: '#a8e6cf',
                backgroundColor: '#1e1822e6',
                padding: { x: 3, y: 2 },
                resolution: 2,
              })
              .setOrigin(0.5)
              .setDepth(10002);
            this.tweens.add({
              targets: questPop,
              y: questPop.y - 16,
              alpha: 0,
              duration: 1300,
              onComplete: () => questPop.destroy(),
            });
          }

          this.shopOpen = true;
          this.events.emit('open-shop', {
            shopId: npc.shopId,
            npcName: npc.npcName,
          });
        } else {
          this.dialogueOpen = true;
          const lines =
            typeof npc.dialogueLines === 'function'
              ? npc.dialogueLines()
              : npc.dialogueLines;
          this.events.emit('open-dialogue', {
            speaker: npc.npcName,
            lines,
          });
        }
      } else if (closestInteraction?.type === 'portal') {
      this.positionContextPrompt(
        closestInteraction.x,
        closestInteraction.y - 42,
        '[E] Muhafızlarla Portala Gir',
        '#e9d5ff'
      );
    } else if (closestInteraction?.type === 'castleGate') {
        saveGame(this, { silent: true });
        this.scene.stop('UIScene');
        this.scene.start('ThroneRoomScene', {
          returnPos: { x: closestInteraction.x, y: closestInteraction.y + 18 },
        });
      } else if (closestInteraction?.type === 'caveEntrance') {
        saveGame(this, { silent: true });
        this.scene.stop('UIScene');
        this.scene.start('CaveScene', {
          returnPos: closestInteraction.returnPos,
        });
      } else if (closestInteraction?.type === 'chest') {
        const chest = closestInteraction.chest;
        const res = gameState.claimChest(chest.id, chest.rewards);
        if (res.ok) {
          const openChestTex =
            gameState.isWinterSeason() && this.textures.exists('chest_open_winter')
              ? 'chest_open_winter'
              : 'chest_open';
          if (chest.sprite) chest.sprite.setTexture(openChestTex);
          saveGame(this);
          const parts = [];
          if (res.gold > 0) parts.push(`+${res.gold} Altın`);
          if (res.xp > 0) parts.push(`+${res.xp} DP`);
          for (const [itemId, qty] of Object.entries(res.items)) {
            const labelMap = {
              potion: 'İksir',
              large_potion: 'Büyük İksir',
              bread: 'Ekmek',
              iron: 'Demir',
              steel_ore: 'Çelik Cevheri',
            };
            parts.push(`+${qty} ${labelMap[itemId] || itemId}`);
          }
          const pop = this.add
            .text(chest.x, chest.y - 20, parts.join('  '), {
              fontFamily: 'monospace',
              fontSize: '8px',
              fontStyle: 'bold',
              color: '#ffdf73',
              backgroundColor: '#1e1822e6',
              padding: { x: 4, y: 2 },
              resolution: 2,
            })
            .setOrigin(0.5)
            .setDepth(10002);
          this.tweens.add({
            targets: pop,
            y: pop.y - 16,
            alpha: 0,
            duration: 1400,
            onComplete: () => pop.destroy(),
          });
        }
      } else if (closestInteraction?.type === 'seat') {
        this.knight.sitAt(closestInteraction.x, closestInteraction.y, closestInteraction.dir);
      } else if (closestInteraction?.type === 'caveEntrance') {
      this.positionContextPrompt(
        closestInteraction.x,
        closestInteraction.y - 26,
        '[E] Mağaraya Gir',
        '#62cbe8'
      );
    } else if (closestInteraction?.type === 'chest') {
      this.positionContextPrompt(
        closestInteraction.chest.x,
        closestInteraction.chest.y - 20,
        '[E] Sandığı Aç',
        '#ffdf73'
      );
    } else if (closestInteraction?.type === 'door') {
        saveGame(this, { silent: true });
        this.scene.stop('UIScene');
        this.scene.start('InteriorScene', {
          target: closestInteraction.target,
          label: closestInteraction.label,
          returnPos: { x: closestInteraction.x, y: closestInteraction.y + 18 },
        });
      }
    }
  }

  setupForestPortalVisuals() {
    if (!this.portalSpot) return;
    const fq = gameState.finalQuest || {};
    const showOpenPortal =
      (fq.portalOpened && !fq.portalClosed) || this.playPortalCloseCinematic;

    if (!this.anims.exists('dark-portal-swirl')) {
      this.anims.create({
        key: 'dark-portal-swirl',
        frames: [
          { key: 'dark_portal', frame: 0 },
          { key: 'dark_portal', frame: 1 },
          { key: 'dark_portal', frame: 2 },
          { key: 'dark_portal', frame: 3 },
        ],
        frameRate: 6,
        repeat: -1,
      });
    }

    if (showOpenPortal) {
      const ground = this.add
        .image(this.portalSpot.x, this.portalSpot.y + 20, 'portal_corruption_ground')
        .setDepth(5)
        .setAlpha(0.92);

      const portalSprite = this.add
        .sprite(this.portalSpot.x, this.portalSpot.y, 'dark_portal', 0)
        .setDepth(this.portalSpot.y + 20);
      portalSprite.play('dark-portal-swirl');

      this.physics.add.existing(portalSprite, true);
      if (portalSprite.body) {
        portalSprite.body.setSize(68, 22);
        portalSprite.body.setOffset(14, 78);
      }
      this.obstacles.add(portalSprite);

      const glow = this.atmosphere.addLightSource(this.portalSpot.x, this.portalSpot.y + 4, {
        scale: 3.6,
        tint: 0xa855f7,
        alpha: 0.65,
        alwaysOn: true,
      });

      this.portalObjects = { ground, portalSprite, glow };

      // Pre-allocate 22 purple/black energy particles (zero per-frame allocations)
      const colors = [0xa855f7, 0xe9d5ff, 0x6c2bd9, 0x1e0b33];
      for (let i = 0; i < 22; i++) {
        const angle = (Math.PI * 2 * i) / 22;
        const radius = 26 + (i % 4) * 14;
        const rect = this.add
          .rectangle(
            this.portalSpot.x + Math.cos(angle) * radius,
            this.portalSpot.y + Math.sin(angle) * radius * 0.6,
            i % 3 === 0 ? 3 : 2,
            i % 3 === 0 ? 3 : 2,
            colors[i % colors.length],
            0.8
          )
          .setDepth(this.portalSpot.y + 25);
        this.portalParticles.push({
          sprite: rect,
          angle,
          radius,
          speed: (i % 2 === 0 ? 1 : -1) * (0.9 + (i % 5) * 0.25),
          bobPhase: i * 0.7,
        });
      }

      // Corrupt nearby forest trees visually
      for (const tree of this.forestTrees) {
        const d = Phaser.Math.Distance.Between(
          tree.x,
          tree.y,
          this.portalSpot.x,
          this.portalSpot.y
        );
        if (d < 175 && tree.sprite?.active) {
          tree.sprite.setTint(0x6b3a8a);
        }
      }
    } else if (fq.portalClosed) {
      const closedSprite = this.add
        .sprite(this.portalSpot.x, this.portalSpot.y, 'dark_portal_closed')
        .setDepth(this.portalSpot.y + 20);
      this.physics.add.existing(closedSprite, true);
      if (closedSprite.body) {
        closedSprite.body.setSize(68, 22);
        closedSprite.body.setOffset(14, 78);
      }
      this.obstacles.add(closedSprite);
      this.portalObjects = { portalSprite: closedSprite };
    }
  }

  syncFinalQuestCompanionGuards() {
    const shouldAccompany =
      gameState.isFinalPortalActive() || this.playPortalCloseCinematic;

    const companionNames = ['Yüzbaşı Roland', 'Muhafız Gideon', 'Muhafız Darius'];

    for (const npc of this.npcs) {
      if (companionNames.includes(npc.npcName)) {
        if (shouldAccompany) {
          npc.hiddenForFinalQuest = true;
          npc.setIndoors(true);
        } else {
          npc.hiddenForFinalQuest = false;
          if (npc.scheduleState === 'indoors') {
            npc.setIndoors(false, npc.workPos);
          }
        }
      }
    }

    if (shouldAccompany && this.companionGuards.length === 0) {
      const offsets = [
        { name: 'Yüzbaşı Roland', dx: -24, dy: 14 },
        { name: 'Muhafız Gideon', dx: 24, dy: 14 },
        { name: 'Muhafız Darius', dx: 0, dy: 26 },
      ];
      for (const spec of offsets) {
        const g = new CompanionGuard(
          this,
          this.knight.x + spec.dx,
          this.knight.y + spec.dy,
          spec.name,
          { formationOffset: { x: spec.dx, y: spec.dy }, facing: this.knight.facing }
        );
        this.physics.add.collider(g, this.obstacles);
        this.physics.add.collider(g, this.groundLayer);
        this.companionGuards.push(g);
      }
    } else if (!shouldAccompany && this.companionGuards.length > 0) {
      for (const g of this.companionGuards) {
        if (g && g.active) g.destroy();
      }
      this.companionGuards = [];
    }
  }

  updateForestPortalEffects(time, delta, locked) {
    if (this.portalParticles.length > 0 && this.portalSpot) {
      const dt = (Number.isFinite(delta) && delta > 0 ? delta : 16) / 1000;
      for (const p of this.portalParticles) {
        if (!p.sprite || !p.sprite.active) continue;
        p.angle += p.speed * dt;
        const bob = Math.sin(time * 0.004 + p.bobPhase) * 6;
        p.sprite.setPosition(
          this.portalSpot.x + Math.cos(p.angle) * p.radius,
          this.portalSpot.y + 6 + Math.sin(p.angle) * p.radius * 0.55 + bob
        );
      }
    }

    // Trigger short portal opening reveal cinematic on first approach
    if (
      !locked &&
      this.portalSpot &&
      gameState.isFinalPortalActive() &&
      !gameState.finalQuest?.portalIntroPlayed &&
      this.cinematicDialogue &&
      !this.cinematicDialogue.isRunning()
    ) {
      const d = Phaser.Math.Distance.Between(
        this.knight.x,
        this.knight.y,
        this.portalSpot.x,
        this.portalSpot.y
      );
      if (d < 240) {
        this.playPortalIntroCinematic();
      }
    }
  }

  playPortalIntroCinematic() {
    if (!this.portalSpot || !this.cinematicDialogue || this.cinematicDialogue.isRunning()) {
      return;
    }
    this.isCutscenePlaying = true;
    gameState.finalQuest.portalIntroPlayed = true;
    saveGame(this);

    const leadGuard = this.companionGuards[0] || this.knight;
    if (this.cameras?.main) {
      this.cameras.main.shake(260, 0.006);
    }
    soundFX.playPortalRumble();

    this.cinematicDialogue.start({
      cinematic: true,
      letterbox: true,
      hideGameplayHud: true,
      worldLabelsToDim: [
        ...this.npcs.map((n) => n.nameTag),
        ...this.companionGuards.map((g) => g.nameTag),
      ],
      actors: {
        guard: {
          preset: 'guard',
          target: leadGuard,
          speaker: 'Yüzbaşı Roland',
          portrait: 'portrait_guard',
          side: 'left',
          zoom: 3.35,
        },
        knight: {
          preset: 'knight',
          target: this.knight,
          speaker: 'Şövalye Kaan',
          portrait: 'portrait_knight',
          side: 'right',
          zoom: 3.35,
        },
      },
      steps: [
        {
          speakerId: 'guard',
          shot: 'custom',
          x: this.portalSpot.x,
          y: this.portalSpot.y + 8,
          zoom: 2.75,
          emphasis: true,
          text: "İşte orada! Fısıldayan Orman'ın kalbinde karanlık bir boyut yarığı açılmış! Toprak ve ağaçlar bile karanlıktan etkilenmiş durumda!",
        },
        {
          speakerId: 'knight',
          expression: 'serious',
          shot: 'speaker',
          text: 'Bu geçit sıradan bir büyü değil... Muhafızlar, safları sık tutun! Portala yaklaşıp içeri girmeye hazırlanalım.',
        },
      ],
      onComplete: () => {
        this.isCutscenePlaying = false;
      },
    });
  }

  enterForestPortal() {
    if (this.isCutscenePlaying || !this.portalSpot) return;
    this.isCutscenePlaying = true;
    const leadGuard = this.companionGuards[0] || this.knight;

    const executeWarp = () => {
      soundFX.playPortalWarp();
      for (const guard of this.companionGuards) {
        if (!guard || !guard.active) continue;
        this.tweens.add({
          targets: guard,
          x: this.portalSpot.x,
          y: this.portalSpot.y + 18,
          alpha: 0,
          duration: 520,
          ease: 'Sine.easeIn',
          onUpdate: () => guard.syncVisuals(),
        });
      }
      this.tweens.add({
        targets: this.knight,
        x: this.portalSpot.x,
        y: this.portalSpot.y + 18,
        alpha: 0.2,
        duration: 560,
        ease: 'Sine.easeIn',
      });
      this.cameras.main.zoomTo(3.5, 620, 'Sine.easeIn');
      this.cameras.main.fadeOut(650, 26, 8, 48);

      this.time.delayedCall(680, () => {
        if (!this.scene.isActive()) return;
        const returnPos = { x: this.portalSpot.x, y: this.portalSpot.y + 62 };
        gameState.setLocation({
          scene: 'PortalRealmScene',
          portalReturnPos: returnPos,
        });
        saveGame(this, { force: true, silent: true });
        this.scene.stop('UIScene');
        this.scene.start('PortalRealmScene', { returnPos });
      });
    };

    if (!gameState.finalQuest?.portalEntryPlayed && this.cinematicDialogue) {
      gameState.finalQuest.portalEntryPlayed = true;
      saveGame(this);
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
            zoom: 3.3,
          },
          knight: {
            preset: 'knight',
            target: this.knight,
            speaker: 'Şövalye Kaan',
            portrait: 'portrait_knight',
            side: 'right',
            zoom: 3.3,
          },
        },
        steps: [
          {
            speakerId: 'guard',
            shot: 'speaker',
            text: 'Kılıçlarımız kınından çıktı, Şövalye Kaan! Seninle birlikte bu karanlık boyutun ötesine geçmeye hazırız!',
          },
          {
            speakerId: 'knight',
            expression: 'serious',
            shot: 'speaker',
            emphasis: true,
            text: 'Öyleyse ileri, Kraliyet Muhafızları! Portalı sonsuza dek kapatana kadar geri dönmek yok!',
          },
        ],
        onComplete: () => {
          executeWarp();
        },
      });
    } else {
      executeWarp();
    }
  }

  runPortalClosureAndVictorySequence() {
    if (!this.portalSpot) return;
    this.isCutscenePlaying = true;
    this.playPortalCloseCinematic = false;
    this.knight.facing = 'up';
    this.knight.playState('idle', 'up', true);

    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(this.portalSpot.x, this.portalSpot.y, 700, 'Sine.easeInOut');

    this.time.delayedCall(750, () => {
      if (!this.scene.isActive()) return;
      soundFX.playBarrierBreak();
      cam.shake(420, 0.012);
      cam.flash(450, 220, 180, 255);

      for (const p of this.portalParticles) {
        if (p?.sprite && p.sprite.active) p.sprite.destroy();
      }
      this.portalParticles = [];

      if (this.portalObjects?.portalSprite?.active) {
        this.tweens.add({
          targets: this.portalObjects.portalSprite,
          scaleX: 0.05,
          scaleY: 0.05,
          alpha: 0,
          duration: 620,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            if (!this.scene.isActive()) return;
            this.portalObjects.portalSprite
              .stop()
              .setTexture('dark_portal_closed')
              .setScale(1)
              .setAlpha(1);
          },
        });
      }
      if (this.portalObjects?.ground?.active) {
        this.tweens.add({
          targets: this.portalObjects.ground,
          alpha: 0,
          duration: 900,
          onComplete: () => {
            if (this.portalObjects.ground?.active) this.portalObjects.ground.destroy();
          },
        });
      }
      if (this.portalObjects?.glow?.active) {
        this.tweens.add({
          targets: this.portalObjects.glow,
          alpha: 0,
          duration: 700,
        });
      }
      for (const tree of this.forestTrees) {
        if (tree.sprite?.active) tree.sprite.clearTint();
      }

      gameState.markPortalClosed();
      saveGame(this, { force: true });

      this.time.delayedCall(900, () => {
        if (!this.scene.isActive()) return;
        cam.startFollow(this.knight, true, 0.12, 0.12);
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
              zoom: 3.35,
            },
            knight: {
              preset: 'knight',
              target: this.knight,
              speaker: 'Şövalye Kaan',
              portrait: 'portrait_knight',
              side: 'right',
              zoom: 3.35,
            },
          },
          steps: [
            {
              speakerId: 'guard',
              shot: 'speaker',
              emphasis: true,
              text: 'Başardık, Şövalye Kaan! Karanlığın Hükümdarı yok edildi ve ormandaki portal tamamen kapandı!',
            },
            {
              speakerId: 'knight',
              expression: 'neutral',
              shot: 'speaker',
              text: "Güneş yeniden Meşeköy üzerinde yükseliyor. Artık saraya dönüp Kral Ahmet Han Hazretleri'ne zafer haberini vermeliyiz.",
            },
          ],
          onComplete: () => {
            this.isCutscenePlaying = false;
            this.syncFinalQuestCompanionGuards();
            this.events.emit('show-notice', {
              message: 'PORTAL KAPANDI! ZAFER!',
              subtitle: "Kral Ahmet Han'ın yanına dön ve büyük final ödülünü al!",
              tone: 'success',
              duration: 4200,
            });
          },
        });
      });
    });
  }
}

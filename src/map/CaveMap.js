export const CAVE_WIDTH = 56;
export const CAVE_HEIGHT = 42;
export const TILE_SIZE = 16;

export class CaveMap {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = scene.physics.add.staticGroup();
    this.lightPositions = [];
    this.chests = [];
    this.resourceNodes = [];
    this.enemySpawns = [];
    this.exitPos = null;
    this.defaultSpawn = null;
    this.zones = [];
    this.map = null;
    this.groundLayer = null;
  }

  create() {
    const data = this.buildTileData();

    this.map = this.scene.make.tilemap({
      data,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });

    const tileset = this.map.addTilesetImage(
      'cave_tileset',
      'cave_tileset',
      TILE_SIZE,
      TILE_SIZE,
      0,
      0
    );

    if (!tileset) {
      throw new Error('Cave tileset bulunamadı.');
    }

    this.groundLayer = this.map.createLayer(0, tileset, 0, 0);
    // 0: rock void, 1: cave wall face, 6: underground water pool
    this.groundLayer.setCollision([0, 1, 6]);

    this.createCaveAnimations();
    this.populateCaveRooms();

    return {
      widthInPixels: CAVE_WIDTH * TILE_SIZE,
      heightInPixels: CAVE_HEIGHT * TILE_SIZE,
      obstacles: this.obstacles,
      groundLayer: this.groundLayer,
      lightPositions: this.lightPositions,
      chests: this.chests,
      resourceNodes: this.resourceNodes,
      enemySpawns: this.enemySpawns,
      exitPos: this.exitPos,
      defaultSpawn: this.defaultSpawn,
      zones: this.zones,
    };
  }

  createCaveAnimations() {
    if (!this.scene.anims.exists('torch-stand-burn')) {
      this.scene.anims.create({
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

  buildTileData() {
    const data = Array.from({ length: CAVE_HEIGHT }, () =>
      Array(CAVE_WIDTH).fill(0)
    );

    const carveRect = (x1, y1, x2, y2, picker) => {
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          if (x >= 1 && x < CAVE_WIDTH - 1 && y >= 1 && y < CAVE_HEIGHT - 1) {
            data[y][x] = picker(x, y);
          }
        }
      }
    };

    const rockPicker = (x, y) => {
      const h = (x * 43 + y * 97) % 11;
      if (h < 2) return 4;
      if (h < 6) return 3;
      return 2;
    };

    const crystalPicker = (x, y) => {
      const h = (x * 37 + y * 71) % 10;
      if (h < 5) return 5;
      if (h < 7) return 4;
      return 2;
    };

    // 1. Entrance Room (x: 20..35, y: 29..39)
    carveRect(20, 29, 35, 39, rockPicker);
    // Entrance exit archway at south (x: 26..29, y: 40)
    carveRect(26, 39, 29, 40, () => 2);

    // 2. Crystal Cavern (west wing: x: 4..17, y: 12..34)
    carveRect(4, 12, 17, 34, crystalPicker);
    // West corridor (Entrance <-> Crystal Cavern)
    carveRect(17, 31, 20, 33, rockPicker);
    // Underground water pool in Crystal Cavern + wooden bridge
    carveRect(6, 21, 10, 24, () => 6);
    carveRect(8, 21, 9, 24, () => 7);

    // 3. Mine Section (east wing: x: 38..51, y: 12..34)
    carveRect(38, 12, 51, 34, rockPicker);
    // East corridor (Entrance <-> Mine Section)
    carveRect(35, 31, 38, 33, rockPicker);
    // Mine rail floor strip
    carveRect(44, 14, 45, 32, () => 9);

    // 4. Guardian Hall (north-center chamber: x: 20..35, y: 11..21)
    carveRect(20, 11, 35, 21, rockPicker);
    // North corridor from Entrance Room to Guardian Hall
    carveRect(26, 21, 29, 29, rockPicker);
    // Upper wing connectors to Guardian Hall
    carveRect(17, 15, 20, 17, crystalPicker);
    carveRect(35, 15, 38, 17, rockPicker);

    // 5. Secret Passage & Secret Treasure Vault (north-west)
    carveRect(5, 3, 17, 8, crystalPicker);
    carveRect(10, 8, 11, 12, () => 8);

    // Auto-place cave stone wall face (tile 1) directly above walkable floor tiles
    for (let y = 1; y < CAVE_HEIGHT; y++) {
      for (let x = 0; x < CAVE_WIDTH; x++) {
        const current = data[y][x];
        const above = data[y - 1][x];
        const isWalkableOrWater = current !== 0 && current !== 1;
        if (isWalkableOrWater && above === 0) {
          data[y - 1][x] = 1;
        }
      }
    }

    return data;
  }

  addSolidProp(
    tx, ty, key,
    bw = 16, bh = 10,
    ox = 2, oy = 10,
    depthOff = 4
  ) {
    if (!this.scene.textures.exists(key)) return null;
    const x = tx * TILE_SIZE + 8;
    const y = ty * TILE_SIZE + 8;
    const sprite = this.scene.add.sprite(x, y, key).setDepth(y + depthOff);
    this.scene.physics.add.existing(sprite, true);
    if (sprite.body) {
      sprite.body.setSize(bw, bh);
      sprite.body.setOffset(ox, oy);
    }
    this.obstacles.add(sprite);
    return sprite;
  }

  addFloorDecor(tx, ty, key, depthOff = 0) {
    if (!this.scene.textures.exists(key)) return null;
    const x = tx * TILE_SIZE + 8;
    const y = ty * TILE_SIZE + 8;
    return this.scene.add.image(x, y, key).setDepth(y + depthOff);
  }

  addTorch(tx, ty, tint = 0xffa64d, scale = 1.65) {
    const torch = this.addSolidProp(tx, ty, 'torch_stand', 8, 6, 4, 20, 10);
    if (torch) torch.play('torch-stand-burn');
    this.lightPositions.push({
      x: tx * TILE_SIZE + 8,
      y: ty * TILE_SIZE + 2,
      scale,
      tint,
      alpha: 0.56,
      alwaysOn: true,
    });
    return torch;
  }

  addCrystal(tx, ty, variant = 'blue') {
    const key = variant === 'purple' ? 'cave_crystal_purple' : 'cave_crystal_blue';
    const tint = variant === 'purple' ? 0xc77dff : 0x54c8e8;
    this.addSolidProp(tx, ty, key, 14, 9, 3, 15, 8);
    this.lightPositions.push({
      x: tx * TILE_SIZE + 8,
      y: ty * TILE_SIZE + 4,
      scale: 1.5,
      tint,
      alpha: 0.44,
      alwaysOn: true,
    });
  }

  addChest(id, tx, ty, rewards) {
    const chest = this.addSolidProp(tx, ty, 'chest', 14, 9, 2, 6, 4);
    if (chest) {
      this.chests.push({
        id,
        x: chest.x,
        y: chest.y,
        sprite: chest,
        rewards,
      });
    }
    return chest;
  }

  addResourceNode(id, tx, ty, nodeType, itemId, qty, label) {
    const keyMap = {
      iron: 'vein_iron',
      steel: 'vein_steel',
      crystal: 'vein_crystal',
      purple_crystal: 'vein_purple_crystal',
    };
    const sprite = this.addSolidProp(
      tx, ty, keyMap[nodeType] || 'vein_iron',
      18, 10, 3, 8, 5
    );
    if (sprite) {
      const glowLightSpec =
        nodeType === 'purple_crystal'
          ? {
              x: sprite.x,
              y: sprite.y - 3,
              scale: 1.55,
              tint: 0xc77dff,
              alpha: 0.56,
              alwaysOn: true,
            }
          : null;
      this.resourceNodes.push({
        id,
        x: sprite.x,
        y: sprite.y,
        sprite,
        nodeType,
        itemId,
        qty,
        label,
        glowLightSpec,
        glowSprite: null,
      });
    }
    return sprite;
  }

  populateCaveRooms() {
    this.defaultSpawn = { x: 27 * TILE_SIZE + 16, y: 37 * TILE_SIZE };
    this.exitPos = { x: 27 * TILE_SIZE + 16, y: 40 * TILE_SIZE };

    this.zones = [
      { id: 'darkCave', name: 'Giriş Odası', x1: 20, y1: 29, x2: 35, y2: 40 },
      { id: 'crystalCavern', name: 'Kristal Mağarası', x1: 4, y1: 12, x2: 18, y2: 34 },
      { id: 'mineSection', name: 'Eski Maden Bölümü', x1: 37, y1: 12, x2: 51, y2: 34 },
      { id: 'guardianHall', name: 'Muhafız Salonu', x1: 20, y1: 11, x2: 35, y2: 21 },
      { id: 'secretVault', name: 'Gizli Hazine Odası', x1: 5, y1: 3, x2: 17, y2: 8 },
    ];

    // --- 1. Entrance Chamber ---
    this.addTorch(25, 39);
    this.addTorch(30, 39);
    this.addTorch(24, 30);
    this.addTorch(31, 30);
    this.addSolidProp(21, 30, 'stalagmite', 12, 8, 3, 16, 8);
    this.addSolidProp(34, 37, 'stalagmite', 12, 8, 3, 16, 8);
    this.addSolidProp(21, 37, 'rock_mossy', 16, 10, 3, 6, 4);
    this.addFloorDecor(22, 34, 'cave_mushroom', 2);
    this.addFloorDecor(33, 33, 'cave_mushroom', 2);

    // --- 2. Crystal Cavern (West Wing) ---
    this.addCrystal(5, 13, 'blue');
    this.addCrystal(16, 13, 'purple');
    this.addCrystal(5, 29, 'purple');
    this.addCrystal(16, 26, 'blue');
    this.addCrystal(13, 19, 'blue');
    this.addSolidProp(5, 18, 'stalagmite', 12, 8, 3, 16, 8);
    this.addSolidProp(15, 32, 'stalagmite', 12, 8, 3, 16, 8);
    this.addFloorDecor(12, 23, 'cave_mushroom', 2);
    this.addFloorDecor(7, 16, 'cave_mushroom', 2);
    this.addFloorDecor(13, 29, 'cave_mushroom', 2);
    this.addTorch(14, 31, 0x8be2ff, 1.4);

    // Crystal Cavern collectible veins & chest
    this.addResourceNode(
      'cave_vein_crystal_1',
      6, 14, 'crystal', 'rare_crystal', 1, '[E] Kristal Topla'
    );
    this.addResourceNode(
      'cave_vein_crystal_2',
      15, 22, 'crystal', 'rare_crystal', 1, '[E] Kristal Topla'
    );
    this.addResourceNode(
      'cave_purple_crystal_1',
      11, 14, 'purple_crystal', 'purple_crystal', 1, '[E] Mor Kristal Çıkar'
    );
    this.addResourceNode(
      'cave_purple_crystal_2',
      8, 28, 'purple_crystal', 'purple_crystal', 1, '[E] Mor Kristal Çıkar'
    );
    this.addChest('cave_crystal_chest', 5, 33, {
      gold: 40,
      items: { potion: 2, rare_crystal: 1 },
      xp: 35,
    });

    // --- 3. Mine Section (East Wing) ---
    this.addTorch(39, 30);
    this.addTorch(50, 30);
    this.addTorch(39, 13);
    this.addTorch(50, 13);
    this.addTorch(46, 22);

    // Wooden support beams, mine carts & crates along mine walls (rail at x:44-45 stays clear)
    for (const [bx, by] of [
      [41, 14], [48, 14], [41, 21], [48, 21], [41, 28], [48, 28],
    ]) {
      this.addSolidProp(bx, by, 'mine_beam', 12, 10, 3, 22, 12);
    }
    this.addSolidProp(46, 15, 'mine_cart', 26, 12, 3, 10, 8);
    this.addSolidProp(42, 25, 'mine_cart', 26, 12, 3, 10, 8);
    this.addSolidProp(49, 18, 'crate', 12, 9, 2, 4, 4);
    this.addSolidProp(39, 26, 'barrel', 10, 10, 3, 4, 4);

    // Mine Section collectible iron & steel ore veins + chest
    this.addResourceNode(
      'cave_vein_iron_1',
      39, 15, 'iron', 'iron', 2, '[E] Demir Kaz'
    );
    this.addResourceNode(
      'cave_vein_iron_2',
      50, 26, 'iron', 'iron', 2, '[E] Demir Kaz'
    );
    this.addResourceNode(
      'cave_vein_steel_1',
      50, 15, 'steel', 'steel_ore', 1, '[E] Çelik Cevheri Kaz'
    );
    this.addResourceNode(
      'cave_vein_steel_2',
      40, 33, 'steel', 'steel_ore', 1, '[E] Çelik Cevheri Kaz'
    );
    this.addResourceNode(
      'cave_purple_crystal_3',
      47, 18, 'purple_crystal', 'purple_crystal', 1, '[E] Mor Kristal Çıkar'
    );
    this.addChest('cave_mine_chest', 50, 33, {
      gold: 50,
      items: { iron: 2, steel_ore: 2, potion: 1 },
      xp: 40,
    });

    // --- 4. Guardian Hall (North-Center) ---
    this.addTorch(22, 12, 0xffa64d, 1.8);
    this.addTorch(33, 12, 0xffa64d, 1.8);
    this.addTorch(22, 20, 0xffa64d, 1.65);
    this.addTorch(33, 20, 0xffa64d, 1.65);
    this.addCrystal(27, 12, 'blue');
    this.addCrystal(28, 12, 'blue');
    this.addSolidProp(21, 14, 'stalagmite', 12, 8, 3, 16, 8);
    this.addSolidProp(34, 14, 'stalagmite', 12, 8, 3, 16, 8);
    this.addSolidProp(21, 18, 'rock_mossy', 16, 10, 3, 6, 4);
    this.addSolidProp(34, 18, 'rock_mossy', 16, 10, 3, 6, 4);

    // --- 5. Secret Passage & Secret Treasure Vault ---
    // Hanging vines above secret passage (non-colliding so player walks right under!)
    const vineSprite = this.scene.add
      .image(10 * TILE_SIZE + 16, 11 * TILE_SIZE + 4, 'cave_vines')
      .setDepth(9005);
    if (vineSprite) vineSprite.setAlpha(0.92);

    this.addFloorDecor(9, 12, 'cave_rune', 3);
    this.lightPositions.push({
      x: 9 * TILE_SIZE + 8,
      y: 12 * TILE_SIZE + 6,
      scale: 0.9,
      tint: 0x54c8e8,
      alpha: 0.35,
      alwaysOn: true,
    });

    this.addTorch(7, 4, 0xffd470, 1.6);
    this.addTorch(15, 4, 0xffd470, 1.6);
    this.addCrystal(6, 7, 'purple');
    this.addCrystal(16, 7, 'purple');
    this.addResourceNode(
      'cave_vein_crystal_secret',
      15, 6, 'crystal', 'rare_crystal', 2, '[E] Nadir Kristal Topla'
    );
    this.addChest('cave_secret_chest', 11, 4, {
      gold: 100,
      items: { large_potion: 2, steel_ore: 2, rare_crystal: 2 },
      xp: 60,
    });

    // --- 6. Cave Enemy Spawns ---
    this.enemySpawns = [
      // Crystal Cavern
      { x: 10 * TILE_SIZE, y: 17 * TILE_SIZE, type: 'bat' },
      { x: 14 * TILE_SIZE, y: 16 * TILE_SIZE, type: 'crystal_mage' },
      { x: 13 * TILE_SIZE, y: 24 * TILE_SIZE, type: 'venom_spitter' },
      { x: 12 * TILE_SIZE, y: 27 * TILE_SIZE, type: 'bat' },
      { x: 10 * TILE_SIZE, y: 31 * TILE_SIZE, type: 'crystal_mage' },
      { x: 7 * TILE_SIZE + 8, y: 31 * TILE_SIZE, type: 'skeleton' },
      // Mine Section
      { x: 42 * TILE_SIZE, y: 16 * TILE_SIZE, type: 'venom_spitter' },
      { x: 43 * TILE_SIZE, y: 18 * TILE_SIZE, type: 'skeleton' },
      { x: 47 * TILE_SIZE, y: 24 * TILE_SIZE, type: 'crystal_mage' },
      { x: 47 * TILE_SIZE, y: 27 * TILE_SIZE, type: 'skeleton' },
      { x: 47 * TILE_SIZE, y: 31 * TILE_SIZE, type: 'venom_spitter' },
      { x: 43 * TILE_SIZE, y: 30 * TILE_SIZE, type: 'bat' },
      // Guardian Hall Boss
      {
        x: 28 * TILE_SIZE,
        y: 16 * TILE_SIZE,
        type: 'cave_guardian',
        bossId: 'cave_guardian',
      },
    ];
  }
}

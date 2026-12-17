export const PORTAL_MAP_WIDTH = 52;
export const PORTAL_MAP_HEIGHT = 74;
export const TILE_SIZE = 16;

export class PortalMap {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = scene.physics.add.staticGroup();
    this.lightPositions = [];
    this.floatingRocks = [];
    this.barriers = [];
    this.waveSpawns = {};
    this.zones = [];
    this.returnPortalPos = null;
    this.defaultSpawn = null;
    this.bossSpawn = null;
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
      'portal_tileset',
      'portal_tileset',
      TILE_SIZE,
      TILE_SIZE,
      0,
      0
    );

    if (!tileset) {
      throw new Error('Portal tileset bulunamadı.');
    }

    this.groundLayer = this.map.createLayer(0, tileset, 0, 0);
    // 0: void abyss, 1: chasm cliff wall, 9: glowing void rift edge
    this.groundLayer.setCollision([0, 1, 9]);

    this.createPortalRealmAnimations();
    this.populatePortalRealm();

    return {
      widthInPixels: PORTAL_MAP_WIDTH * TILE_SIZE,
      heightInPixels: PORTAL_MAP_HEIGHT * TILE_SIZE,
      obstacles: this.obstacles,
      groundLayer: this.groundLayer,
      lightPositions: this.lightPositions,
      floatingRocks: this.floatingRocks,
      barriers: this.barriers,
      waveSpawns: this.waveSpawns,
      zones: this.zones,
      returnPortalPos: this.returnPortalPos,
      defaultSpawn: this.defaultSpawn,
      bossSpawn: this.bossSpawn,
    };
  }

  createPortalRealmAnimations() {
    if (!this.scene.anims.exists('void-barrier-pulse')) {
      this.scene.anims.create({
        key: 'void-barrier-pulse',
        frames: [
          { key: 'void_energy_barrier', frame: 0 },
          { key: 'void_energy_barrier', frame: 1 },
          { key: 'void_energy_barrier', frame: 2 },
        ],
        frameRate: 7,
        repeat: -1,
      });
    }
    if (!this.scene.anims.exists('dark-portal-swirl')) {
      this.scene.anims.create({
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
  }

  buildTileData() {
    const data = Array.from({ length: PORTAL_MAP_HEIGHT }, () =>
      Array(PORTAL_MAP_WIDTH).fill(0)
    );

    const carveRect = (x1, y1, x2, y2, picker) => {
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          if (x >= 1 && x < PORTAL_MAP_WIDTH - 1 && y >= 1 && y < PORTAL_MAP_HEIGHT - 1) {
            data[y][x] = picker(x, y);
          }
        }
      }
    };

    const basaltPicker = (x, y) => {
      const h = (x * 41 + y * 89) % 13;
      if (h < 2) return 3;
      if (h < 6) return 4;
      return 2;
    };

    const bossArenaPicker = (x, y) => {
      const dx = Math.abs(x - 25.5);
      const dy = Math.abs(y - 9.5);
      if (dx < 2 && dy < 2) return 5;
      const h = (x * 29 + y * 53) % 11;
      return h < 4 ? 6 : h < 7 ? 3 : 4;
    };

    // Entry Platform (south)
    carveRect(20, 65, 31, 71, basaltPicker);
    carveRect(23, 62, 28, 65, () => 7);

    // Zone 1: Gölge Eşiği
    carveRect(16, 52, 35, 62, basaltPicker);
    carveRect(23, 47, 28, 52, () => 7);

    // Zone 2: Hiçlik Yıkıntıları
    carveRect(12, 35, 39, 47, basaltPicker);
    carveRect(23, 30, 28, 35, () => 7);

    // Zone 3: Elit Avlu
    carveRect(15, 20, 36, 30, basaltPicker);
    carveRect(23, 16, 28, 20, () => 7);

    // Zone 4: Karanlığın Tahtı (Boss Arena)
    carveRect(10, 3, 41, 16, bossArenaPicker);

    // Glowing central purple conduit strip leading north
    for (let y = 17; y <= 65; y++) {
      data[y][25] = 5;
      data[y][26] = 5;
    }

    // Runic border trim along boss arena inner perimeter
    for (let x = 11; x <= 40; x++) {
      data[4][x] = 8;
      data[15][x] = x >= 23 && x <= 28 ? 7 : 8;
    }

    // Place void cliff face (1) directly north of walkable floor tiles
    for (let y = 1; y < PORTAL_MAP_HEIGHT; y++) {
      for (let x = 0; x < PORTAL_MAP_WIDTH; x++) {
        const cur = data[y][x];
        const above = data[y - 1][x];
        if (cur !== 0 && cur !== 1 && above === 0) {
          data[y - 1][x] = 1;
        }
      }
    }

    return data;
  }

  addSolidProp(tx, ty, key, bw = 16, bh = 12, ox = 2, oy = 24, depthOff = 4) {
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

  addCrystalPillar(tx, ty, scale = 1.8) {
    this.addSolidProp(tx, ty, 'void_crystal_pillar', 14, 12, 5, 28, 8);
    this.lightPositions.push({
      x: tx * TILE_SIZE + 8,
      y: ty * TILE_SIZE,
      scale,
      tint: 0xa855f7,
      alpha: 0.58,
      alwaysOn: true,
    });
  }

  addRuinPillar(tx, ty) {
    this.addSolidProp(tx, ty, 'void_ruin_pillar', 12, 10, 4, 26, 8);
  }

  createBarrier(zoneId, tileXStart, tileXEnd, tileY) {
    const colliderGroup = this.scene.physics.add.staticGroup();
    const sprites = [];
    for (let tx = tileXStart; tx <= tileXEnd; tx++) {
      const x = tx * TILE_SIZE + 8;
      const y = tileY * TILE_SIZE + 8;
      const sp = this.scene.add
        .sprite(x, y, 'void_energy_barrier', 0)
        .setDepth(y + 18);
      sp.play('void-barrier-pulse');
      this.scene.physics.add.existing(sp, true);
      if (sp.body) {
        sp.body.setSize(16, 18);
        sp.body.setOffset(0, 16);
      }
      colliderGroup.add(sp);
      sprites.push(sp);
    }

    const centerX = ((tileXStart + tileXEnd) * 0.5) * TILE_SIZE + 8;
    const centerY = tileY * TILE_SIZE + 8;
    const light = {
      x: centerX,
      y: centerY,
      scale: 2.4,
      tint: 0xd946ef,
      alpha: 0.55,
      alwaysOn: true,
    };
    this.lightPositions.push(light);

    this.barriers.push({
      zoneId,
      colliderGroup,
      sprites,
      centerX,
      centerY,
      broken: false,
    });
  }

  populatePortalRealm() {
    this.defaultSpawn = { x: 26 * TILE_SIZE, y: 66 * TILE_SIZE };
    this.returnPortalPos = { x: 26 * TILE_SIZE, y: 69 * TILE_SIZE + 4 };
    this.bossSpawn = { x: 26 * TILE_SIZE, y: 8 * TILE_SIZE + 8 };

    this.zones = [
      { id: 'entry', name: 'Boyut Geçidi', x1: 20, y1: 63, x2: 31, y2: 71 },
      { id: 'zone1', name: 'Bölge I: Gölge Eşiği', x1: 16, y1: 52, x2: 35, y2: 62 },
      { id: 'zone2', name: 'Bölge II: Hiçlik Yıkıntıları', x1: 12, y1: 35, x2: 39, y2: 47 },
      { id: 'zone3', name: 'Bölge III: Elit Avlu', x1: 15, y1: 20, x2: 36, y2: 30 },
      { id: 'zone4', name: 'Bölge IV: Karanlığın Tahtı', x1: 10, y1: 3, x2: 41, y2: 16 },
    ];

    // Return Portal visual on entry platform
    const returnPortal = this.scene.add
      .sprite(this.returnPortalPos.x, this.returnPortalPos.y - 16, 'dark_portal', 0)
      .setScale(0.75)
      .setDepth(this.returnPortalPos.y);
    returnPortal.play('dark-portal-swirl');
    this.lightPositions.push({
      x: this.returnPortalPos.x,
      y: this.returnPortalPos.y - 14,
      scale: 2.4,
      tint: 0xa855f7,
      alpha: 0.55,
      alwaysOn: true,
    });

    // Floating void rocks in surrounding abyss (decorative parallax)
    const rockSpecs = [
      [8, 60, 'void_floating_rock_lg', 3.5],
      [42, 58, 'void_floating_rock_sm', 4.5],
      [6, 42, 'void_floating_rock_lg', 4.0],
      [45, 40, 'void_floating_rock_lg', 3.5],
      [9, 25, 'void_floating_rock_sm', 4.0],
      [43, 24, 'void_floating_rock_lg', 4.2],
      [4, 10, 'void_floating_rock_lg', 3.8],
      [47, 12, 'void_floating_rock_lg', 4.2],
      [18, 1, 'void_floating_rock_sm', 3.0],
      [34, 1, 'void_floating_rock_sm', 3.5],
    ];
    rockSpecs.forEach(([tx, ty, key, amp], idx) => {
      const sprite = this.scene.add
        .image(tx * TILE_SIZE + 8, ty * TILE_SIZE + 8, key)
        .setDepth(2);
      this.floatingRocks.push({
        sprite,
        baseY: sprite.y,
        phase: idx * 0.9,
        amp,
      });
    });

    // Crystal pillars & ruin pillars across zones
    this.addCrystalPillar(21, 66);
    this.addCrystalPillar(30, 66);

    // Zone 1 decor
    this.addCrystalPillar(17, 54);
    this.addCrystalPillar(34, 54);
    this.addRuinPillar(19, 59);
    this.addRuinPillar(32, 59);

    // Zone 2 decor
    this.addCrystalPillar(13, 37);
    this.addCrystalPillar(38, 37);
    this.addRuinPillar(15, 44);
    this.addRuinPillar(36, 44);
    this.addRuinPillar(19, 40);
    this.addRuinPillar(32, 40);

    // Zone 3 decor
    this.addCrystalPillar(16, 22);
    this.addCrystalPillar(35, 22);
    this.addRuinPillar(18, 28);
    this.addRuinPillar(33, 28);

    // Zone 4 Boss Arena (distant menacing obsidian spires & ritual crystals)
    this.addCrystalPillar(12, 5, 2.3);
    this.addCrystalPillar(39, 5, 2.3);
    this.addCrystalPillar(12, 14, 2.0);
    this.addCrystalPillar(39, 14, 2.0);
    this.addRuinPillar(18, 6);
    this.addRuinPillar(33, 6);
    this.addRuinPillar(18, 13);
    this.addRuinPillar(33, 13);

    // 3 Wave Energy Barriers blocking progress until each zone is cleared
    this.createBarrier('zone1', 23, 28, 50);
    this.createBarrier('zone2', 23, 28, 33);
    this.createBarrier('zone3', 23, 28, 18);

    // Deterministic enemy wave groups (no infinite spawning)
    this.waveSpawns = {
      zone1: [
        { x: 20 * TILE_SIZE, y: 56 * TILE_SIZE, type: 'shadow_stalker' },
        { x: 31 * TILE_SIZE, y: 56 * TILE_SIZE, type: 'shadow_stalker' },
        { x: 26 * TILE_SIZE, y: 54 * TILE_SIZE, type: 'void_mage' },
      ],
      zone2: [
        { x: 17 * TILE_SIZE, y: 42 * TILE_SIZE, type: 'shadow_stalker' },
        { x: 34 * TILE_SIZE, y: 42 * TILE_SIZE, type: 'shadow_stalker' },
        { x: 20 * TILE_SIZE, y: 38 * TILE_SIZE, type: 'void_mage' },
        { x: 31 * TILE_SIZE, y: 38 * TILE_SIZE, type: 'void_mage' },
        { x: 26 * TILE_SIZE, y: 40 * TILE_SIZE, type: 'dark_sentinel' },
      ],
      zone3: [
        { x: 26 * TILE_SIZE, y: 26 * TILE_SIZE, type: 'shadow_stalker', isElite: true },
        { x: 19 * TILE_SIZE, y: 23 * TILE_SIZE, type: 'void_mage', isElite: true },
        { x: 32 * TILE_SIZE, y: 23 * TILE_SIZE, type: 'void_mage', isElite: true },
        { x: 21 * TILE_SIZE, y: 25 * TILE_SIZE, type: 'dark_sentinel', isElite: true },
        { x: 30 * TILE_SIZE, y: 25 * TILE_SIZE, type: 'dark_sentinel', isElite: true },
      ],
    };
  }
}

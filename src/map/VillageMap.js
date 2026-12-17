export const WEST_OFFSET_TILES = 32;
export const WEST_OFFSET_PX = WEST_OFFSET_TILES * 16;
export const MAP_WIDTH = 96 + WEST_OFFSET_TILES; // 128
export const MAP_HEIGHT = 56;
export const TILE_SIZE = 16;

export class VillageMap {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = scene.physics.add.staticGroup();

    this.doors = [];
    this.seats = [];
    this.lightPositions = [];
    this.treasureChests = [];
    this.chimneys = [];

    this.trainingDummy = null;
    this.castleGate = null;
    this.caveEntrance = null;
    this.portalSpot = null;
    this.forestTrees = [];
    this.isWinter = false;
    this.map = null;
    this.groundLayer = null;
  }

  create(options = {}) {
    this.isWinter = Boolean(options.isWinter);
    const data = this.buildTileData();

    this.map = this.scene.make.tilemap({
      data,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });

    const tilesetKey =
      this.isWinter && this.scene.textures.exists('tileset_winter')
        ? 'tileset_winter'
        : 'tileset';

    const tileset = this.map.addTilesetImage(
      'tileset',
      tilesetKey,
      TILE_SIZE,
      TILE_SIZE,
      0,
      0
    );

    if (!tileset) {
      throw new Error('Tileset bulunamadı.');
    }

    this.groundLayer = this.map.createLayer(0, tileset, 0, 0);
    this.groundLayer.setCollision([6]);

    this.createPropAnimations();

    this.placeBuildings();
    this.placeCastle();
    this.placeSquareAndMarket();
    this.placeFencesAndGardens();
    this.placeTrees();
    this.placeExplorationPoints();
    this.placeWesternRegion();

    return {
      widthInPixels: MAP_WIDTH * TILE_SIZE,
      heightInPixels: MAP_HEIGHT * TILE_SIZE,
      obstacles: this.obstacles,
      groundLayer: this.groundLayer,
      doors: this.doors,
      seats: this.seats,
      lightPositions: this.lightPositions,
      trainingDummy: this.trainingDummy,
      treasureChests: this.treasureChests,
      chimneys: this.chimneys,
      castleGate: this.castleGate,
      caveEntrance: this.caveEntrance,
      portalSpot: this.portalSpot,
      forestTrees: this.forestTrees,
    };
  }

  // --------------------------------
  // ANIMATIONS
  // --------------------------------

  createPropAnimations() {
    if (!this.scene.anims.exists('fountain-flow')) {
      this.scene.anims.create({
        key: 'fountain-flow',
        frames: [
          { key: 'fountain', frame: 0 },
          { key: 'fountain', frame: 1 },
          { key: 'fountain', frame: 2 },
        ],
        frameRate: 5,
        repeat: -1,
      });
    }

    if (!this.scene.anims.exists('forge-burn')) {
      this.scene.anims.create({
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

    if (!this.scene.anims.exists('castle-banner-wave')) {
      this.scene.anims.create({
        key: 'castle-banner-wave',
        frames: [
          { key: 'castle_banner', frame: 0 },
          { key: 'castle_banner', frame: 1 },
          { key: 'castle_banner', frame: 2 },
        ],
        frameRate: 4,
        repeat: -1,
      });
    }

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

  // --------------------------------
  // MAP GENERATION
  // --------------------------------

  buildTileData() {
    const OX = WEST_OFFSET_TILES;
    const data = [];

    for (let y = 0; y < MAP_HEIGHT; y++) {
      const row = [];

      for (let x = 0; x < MAP_WIDTH; x++) {
        const origX = x - OX;
        const hash = (Math.abs(origX) * 73 + y * 137) % 19;

        let tile = hash < 3 ? 2 : hash < 9 ? 1 : 0;

        if (x < OX) {
          // Western highlands & meadows: natural grass + scattered wildflowers
          const wh = (x * 59 + y * 101) % 23;
          tile = wh < 3 ? 2 : wh < 11 ? 1 : 0;
        } else if (origX >= 45) {
          // Whispering Forest
          tile = hash < 4 ? 8 : hash < 7 ? 2 : 8;
        }

        row.push(tile);
      }

      data.push(row);
    }

    // Original village square.
    for (let y = 14; y <= 21; y++) {
      for (let x = 20 + OX; x <= 29 + OX; x++) {
        data[y][x] = 4;
      }
    }

    // Market plaza.
    for (let y = 23; y <= 29; y++) {
      for (let x = 10 + OX; x <= 19 + OX; x++) {
        data[y][x] = 4;
      }
    }

    // Original roads (extended seamlessly to meet western dirt road at x = 32..38).
    for (let y = 16; y <= 18; y++) {
      for (let x = 6 + OX; x <= 44 + OX; x++) {
        data[y][x] = 3;
      }
      // Stone transition exiting west out of the village
      for (let x = 34; x < 6 + OX; x++) {
        data[y][x] = x >= 36 ? 3 : 5;
      }
    }

    for (let y = 7; y <= 33; y++) {
      for (let x = 23 + OX; x <= 25 + OX; x++) {
        data[y][x] = 3;
      }
    }

    // Garden.
    for (let y = 10; y <= 12; y++) {
      for (let x = 35 + OX; x <= 38 + OX; x++) {
        data[y][x] = 9;
      }
    }

    // Original village stream.
    for (let y = 30; y <= 31; y++) {
      for (let x = 28 + OX; x <= 55 + OX; x++) {
        data[y][x] = x >= 34 + OX && x <= 36 + OX ? 7 : 6;
      }
    }

    // Northern forest clearing.
    for (let y = 6; y <= 13; y++) {
      for (let x = 55 + OX; x <= 65 + OX; x++) {
        const hash = (x * 17 + y * 29) % 10;
        data[y][x] = hash < 2 ? 2 : 1;
      }
    }

    // Southern forest clearing.
    for (let y = 46; y <= 53; y++) {
      for (let x = 76 + OX; x <= 91 + OX; x++) {
        const hash = (x * 31 + y * 19) % 11;
        data[y][x] = hash < 3 ? 2 : 1;
      }
    }

    // Whispering Forest Portal Clearing (origX 71..82, y 11..20)
    for (let y = 11; y <= 20; y++) {
      for (let x = 71 + OX; x <= 82 + OX; x++) {
        const hash = (x * 23 + y * 41) % 11;
        data[y][x] = hash < 3 ? 2 : 8;
      }
    }

    // Forest river.
    for (let y = 33; y <= 34; y++) {
      for (let x = 55 + OX; x < MAP_WIDTH; x++) {
        data[y][x] = 6;
      }
    }

    for (let y = 30; y <= 34; y++) {
      for (let x = 54 + OX; x <= 56 + OX; x++) {
        data[y][x] = 6;
      }
    }

    // Path drawing utility.
    const drawTrail = (points, width = 2) => {
      const start = -Math.floor(width / 2);

      for (let i = 0; i < points.length - 1; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[i + 1];

        const steps = Math.max(
          Math.abs(x2 - x1),
          Math.abs(y2 - y1),
          1
        );

        for (let step = 0; step <= steps; step++) {
          const t = step / steps;
          const x = Math.round(x1 + (x2 - x1) * t);
          const y = Math.round(y1 + (y2 - y1) * t);

          for (let ox = 0; ox < width; ox++) {
            for (let oy = 0; oy < width; oy++) {
              const tx = x + start + ox;
              const ty = y + start + oy;

              if (
                tx >= 0 && tx < MAP_WIDTH &&
                ty >= 0 && ty < MAP_HEIGHT &&
                data[ty][tx] !== 6
              ) {
                data[ty][tx] = 5;
              }
            }
          }
        }
      }
    };

    // Village eastern entrance.
    for (let y = 16; y <= 18; y++) {
      for (let x = 45 + OX; x <= 48 + OX; x++) {
        data[y][x] = 5;
      }
    }

    // Main forest path.
    drawTrail([
      [47 + OX, 17],
      [51 + OX, 17],
      [54 + OX, 18],
      [57 + OX, 17],
      [60 + OX, 18],
      [63 + OX, 20],
      [66 + OX, 22],
      [69 + OX, 25],
      [71 + OX, 29],
      [73 + OX, 32],
    ], 2);

    // Northern clearing.
    drawTrail([
      [57 + OX, 17],
      [56 + OX, 14],
      [57 + OX, 12],
      [58 + OX, 10],
      [60 + OX, 9],
    ], 2);

    // Trail branch to the Eastern Forest Portal Clearing
    drawTrail([
      [63 + OX, 20],
      [70 + OX, 18],
      [76 + OX, 16],
    ], 2);

    // After the river bridge.
    drawTrail([
      [73 + OX, 35],
      [75 + OX, 38],
      [78 + OX, 40],
      [81 + OX, 42],
      [83 + OX, 45],
      [84 + OX, 49],
    ], 2);

    // Eastern branch.
    drawTrail([
      [80 + OX, 41],
      [84 + OX, 39],
      [88 + OX, 39],
      [91 + OX, 41],
      [93 + OX, 44],
    ], 1);

    // Southern clearing.
    drawTrail([
      [84 + OX, 49],
      [86 + OX, 50],
      [89 + OX, 50],
    ], 1);

    // Wooden bridge.
    for (let y = 33; y <= 34; y++) {
      for (let x = 72 + OX; x <= 74 + OX; x++) {
        data[y][x] = 7;
      }
    }

    // Royal Castle road extension (x:23-25 + OX south to courtyard).
    for (let y = 34; y <= 52; y++) {
      for (let x = 23 + OX; x <= 25 + OX; x++) {
        data[y][x] = 3;
      }
    }

    for (let y = 50; y <= 52; y++) {
      for (let x = 26 + OX; x <= 27 + OX; x++) {
        data[y][x] = 3;
      }
    }

    // Royal Courtyard stone paving (x:28-40 + OX, y:49-53).
    for (let y = 49; y <= 53; y++) {
      for (let x = 28 + OX; x <= 40 + OX; x++) {
        data[y][x] = 4;
      }
    }

    // Gate threshold stones.
    for (let x = 33 + OX; x <= 35 + OX; x++) {
      data[48][x] = 4;
    }

    // --------------------------------
    // NEW WESTERN REGION TILES (x: 0..31)
    // --------------------------------

    // Western Ponds (natural organic shapes with tile 6)
    const pondTiles = [
      // North Highland Pond (x: 24..28, y: 6..9)
      [25, 6], [26, 6], [27, 6],
      [24, 7], [25, 7], [26, 7], [27, 7], [28, 7],
      [24, 8], [25, 8], [26, 8], [27, 8], [28, 8],
      [25, 9], [26, 9], [27, 9],
      // Southwest Mirror Pond (x: 16..20, y: 28..32)
      [17, 28], [18, 28], [19, 28],
      [16, 29], [17, 29], [18, 29], [19, 29], [20, 29],
      [16, 30], [17, 30], [18, 30], [19, 30], [20, 30],
      [17, 31], [18, 31], [19, 31],
    ];
    for (const [px, py] of pondTiles) {
      data[py][px] = 6;
    }

    // Ancient stone ruins weathered paving (x: 7..13, y: 37..43)
    const ruinStones = [
      [8, 38], [9, 38], [10, 38], [11, 38],
      [8, 39], [9, 39], [10, 39], [11, 39], [12, 39],
      [8, 40], [9, 40], [10, 40], [11, 40],
      [9, 41], [10, 41], [11, 41],
    ];
    for (const [rx, ry] of ruinStones) {
      data[ry][rx] = 4;
    }

    // Main Western Trail from village west gate to Western Crossroads
    drawTrail([
      [35, 17],
      [31, 17],
      [26, 19],
      [21, 21],
    ], 2);

    // Northwest Trail to Cave Entrance (leads cleanly to x:13, y:12)
    drawTrail([
      [21, 21],
      [18, 18],
      [15, 15],
      [13, 12],
    ], 2);

    // Southwest Trail to Ancient Stone Ruins
    drawTrail([
      [21, 21],
      [16, 25],
      [12, 29],
      [10, 34],
      [10, 38],
    ], 2);

    // South Trail to Abandoned Camp
    drawTrail([
      [21, 21],
      [24, 27],
      [27, 34],
      [26, 40],
      [24, 44],
    ], 2);

    // Cave forecourt stone patch
    for (let x = 12; x <= 14; x++) {
      data[11][x] = 5;
      data[12][x] = 5;
    }

    return data;
  }

  // --------------------------------
  // SPRITES AND COLLISIONS
  // --------------------------------

  resolveTextureKey(key) {
    if (this.isWinter) {
      const winterKey = `${key}_winter`;
      if (this.scene.textures.exists(winterKey)) {
        return winterKey;
      }
    }
    return key;
  }

  addSolidSprite(
    x, y, key,
    bodyW, bodyH,
    offsetX, offsetY,
    depthOffset = 0
  ) {
    const texKey = this.resolveTextureKey(key);
    if (!this.scene.textures.exists(texKey)) {
      console.warn(`Missing texture: ${texKey}`);
      return null;
    }

    const sprite = this.scene.add.sprite(x, y, texKey);
    sprite.setDepth(y + depthOffset);

    this.scene.physics.add.existing(sprite, true);

    if (sprite.body) {
      sprite.body.setSize(bodyW, bodyH);
      sprite.body.setOffset(offsetX, offsetY);
    }

    this.obstacles.add(sprite);
    return sprite;
  }

  addDecoration(tileX, tileY, key, depthOffset = 0) {
    const texKey = this.resolveTextureKey(key);
    if (!this.scene.textures.exists(texKey)) {
      console.warn(`Missing decoration: ${texKey}`);
      return null;
    }

    const x = tileX * TILE_SIZE + 8;
    const y = tileY * TILE_SIZE + 8;

    return this.scene.add.image(x, y, texKey).setDepth(y + depthOffset);
  }

  // --------------------------------
  // BUILDINGS
  // --------------------------------

  placeBuildings() {
    const OX = WEST_OFFSET_PX;

    // Blacksmith.
    this.addSolidSprite(
      11 * 16 + OX, 12 * 16, 'house_blacksmith',
      50, 26, 7, 32, 24
    );

    this.chimneys.push({
      id: 'blacksmith',
      x: 11 * 16 + OX - 19.5,
      y: 12 * 16 - 33,
      depth: 9002,
      rate: 0.19,
      maxAlpha: 0.94,
      maxLife: 4.2,
      baseScale: 0.8,
      maxScale: 2.35,
      tint: 0xdce4ee,
      poolSize: 26,
    });

    this.lightPositions.push({
      x: 11 * 16 + OX,
      y: 12 * 16 + 14,
      scale: 1.25,
      tint: 0xffc46b,
    });

    this.doors.push({
      x: 11 * 16 + OX,
      y: 12 * 16 + 32,
      target: 'blacksmith',
      label: 'Demirci Ocağı',
    });

    const forge = this.addSolidSprite(
      8 * 16 + OX, 14 * 16, 'forge',
      26, 14, 3, 16, 10
    );

    if (forge) forge.play('forge-burn');

    this.lightPositions.push({
      x: 8 * 16 + OX,
      y: 14 * 16,
      scale: 1.4,
      tint: 0xff8844,
      alwaysOn: true,
    });

    this.addSolidSprite(
      9 * 16 + 10 + OX, 14 * 16 + 6, 'anvil',
      16, 10, 2, 4
    );

    // Tavern.
    this.addSolidSprite(
      35 * 16 + OX, 12 * 16, 'house_tavern',
      50, 26, 7, 32, 24
    );

    this.chimneys.push({
      id: 'tavern',
      x: 35 * 16 + OX + 19.5,
      y: 12 * 16 - 33,
      depth: 9002,
      rate: 0.21,
      maxAlpha: 0.92,
      maxLife: 4.1,
      baseScale: 0.78,
      maxScale: 2.28,
      tint: 0xedf3fa,
      poolSize: 24,
    });

    this.doors.push({
      x: 35 * 16 + OX,
      y: 12 * 16 + 32,
      target: 'tavern',
      label: 'Altın Kadeh Hanı',
    });

    this.lightPositions.push({
      x: 35 * 16 + OX,
      y: 12 * 16 + 14,
      scale: 1.5,
      tint: 0xffc163,
    });

    // Player house.
    this.addSolidSprite(
      17 * 16 + OX, 7 * 16, 'house_player',
      50, 26, 7, 32, 24
    );

    this.chimneys.push({
      id: 'player_house',
      x: 17 * 16 + OX + 18.5,
      y: 7 * 16 - 33,
      depth: 9002,
      rate: 0.25,
      maxAlpha: 0.88,
      maxLife: 3.9,
      baseScale: 0.74,
      maxScale: 2.1,
      tint: 0xf0f6fc,
      poolSize: 22,
    });

    this.doors.push({
      x: 17 * 16 + OX,
      y: 7 * 16 + 32,
      target: 'player_house',
      label: 'Şövalye Evi',
    });

    this.lightPositions.push({
      x: 17 * 16 + OX,
      y: 7 * 16 + 14,
      scale: 1.2,
      tint: 0xffd470,
    });

    // Bakery.
    this.addSolidSprite(
      30 * 16 + OX, 7 * 16, 'house_cottage',
      50, 26, 7, 32, 24
    );

    this.chimneys.push({
      id: 'bakery',
      x: 30 * 16 + OX + 18.5,
      y: 7 * 16 - 33,
      depth: 9002,
      rate: 0.18,
      maxAlpha: 0.95,
      maxLife: 4.3,
      baseScale: 0.82,
      maxScale: 2.4,
      tint: 0xf4f8fc,
      poolSize: 26,
    });

    this.lightPositions.push({
      x: 30 * 16 + OX,
      y: 7 * 16 + 14,
      scale: 1.25,
      tint: 0xffcf70,
    });

    this.doors.push({
      x: 30 * 16 + OX,
      y: 7 * 16 + 32,
      target: 'bakery',
      label: 'Köy Fırını',
    });

    // Elder house.
    this.addSolidSprite(
      38 * 16 + OX, 22 * 16, 'house_elder',
      50, 26, 7, 32, 24
    );

    this.chimneys.push({
      id: 'elder_house',
      x: 38 * 16 + OX - 18.5,
      y: 22 * 16 - 33,
      depth: 9002,
      rate: 0.27,
      maxAlpha: 0.86,
      maxLife: 3.8,
      baseScale: 0.72,
      maxScale: 2.05,
      tint: 0xe9f0f8,
      poolSize: 22,
    });

    this.doors.push({
      x: 38 * 16 + OX,
      y: 22 * 16 + 32,
      target: 'elder_house',
      label: 'Bilge Evi',
    });

    this.lightPositions.push({
      x: 38 * 16 + OX,
      y: 22 * 16 + 14,
      scale: 1.2,
      tint: 0xd9a7ff,
    });

    // Fountain.
    const fountain = this.addSolidSprite(
      24 * 16 + 8 + OX, 17 * 16 + 8, 'fountain',
      34, 18, 7, 22, 14
    );

    if (fountain) fountain.play('fountain-flow');

    // Wishing well.
    this.addSolidSprite(
      21 * 16 + OX, 24 * 16, 'well',
      16, 10, 4, 10, 6
    );
  }

  // --------------------------------
  // ROYAL CASTLE EXTERIOR
  // --------------------------------

  placeCastle() {
    const OX = WEST_OFFSET_PX;
    const castleX = 34 * TILE_SIZE + OX;
    const castleY = 44 * TILE_SIZE - 8;

    this.addSolidSprite(
      castleX,
      castleY,
      'castle_royal',
      224,
      86,
      8,
      66,
      66
    );

    this.chimneys.push(
      {
        id: 'castle_left',
        x: castleX - 47.5,
        y: castleY - 69,
        depth: 9002,
        rate: 0.22,
        maxAlpha: 0.92,
        maxLife: 4.6,
        baseScale: 0.84,
        maxScale: 2.48,
        tint: 0xebf2fa,
        poolSize: 25,
      },
      {
        id: 'castle_right',
        x: castleX + 47.5,
        y: castleY - 69,
        depth: 9002,
        rate: 0.25,
        maxAlpha: 0.9,
        maxLife: 4.5,
        baseScale: 0.8,
        maxScale: 2.42,
        tint: 0xebf2fa,
        poolSize: 24,
      }
    );

    this.lightPositions.push({
      x: castleX,
      y: castleY - 12,
      scale: 1.7,
      tint: 0xffcc6e,
    });

    this.castleGate = {
      x: 34 * TILE_SIZE + OX,
      y: 49 * TILE_SIZE + 4,
      label: 'Kraliyet Kalesi',
    };

    const torchSpots = [
      [31 * 16 + 10 + OX, 48 * 16 + 10],
      [36 * 16 + 6 + OX, 48 * 16 + 10],
      [30 * 16 + OX, 53 * 16 + 4],
      [38 * 16 + OX, 53 * 16 + 4],
    ];

    for (const [tx, ty] of torchSpots) {
      const torch = this.addSolidSprite(
        tx,
        ty,
        'torch_stand',
        8,
        6,
        4,
        20,
        10
      );

      if (torch) torch.play('torch-stand-burn');

      this.lightPositions.push({
        x: tx,
        y: ty - 6,
        scale: 1.55,
        tint: 0xffa64d,
        alpha: 0.36,
        alwaysOn: true,
      });
    }

    const bannerSpots = [
      [29 * 16 + OX, 49 * 16 + 2],
      [39 * 16 + OX, 49 * 16 + 2],
      [28 * 16 + 8 + OX, 53 * 16 + 4],
      [40 * 16 - 8 + OX, 53 * 16 + 4],
    ];

    for (const [bx, by] of bannerSpots) {
      const banner = this.addSolidSprite(
        bx,
        by,
        'castle_banner',
        6,
        6,
        5,
        20,
        10
      );

      if (banner) banner.play('castle-banner-wave');
    }
  }

  // --------------------------------
  // VILLAGE SQUARE AND MARKET
  // --------------------------------

  placeSquareAndMarket() {
    const OX = WEST_OFFSET_PX;
    const OXT = WEST_OFFSET_TILES;

    const benchSpots = [
      { x: 21 * 16 + 8 + OX, y: 15 * 16, dir: 'down' },
      { x: 27 * 16 + 8 + OX, y: 15 * 16, dir: 'down' },
      { x: 21 * 16 + 8 + OX, y: 20 * 16 + 8, dir: 'up' },
      { x: 32 * 16 + OX, y: 15 * 16, dir: 'down' },
    ];

    for (const b of benchSpots) {
      this.addSolidSprite(
        b.x, b.y, 'bench',
        26, 8, 3, 6, 4
      );

      this.seats.push({
        x: b.x,
        y: b.y + 1,
        dir: b.dir,
        label: 'Bank',
      });
    }

    // Market Shop Building
    this.addSolidSprite(
      16 * 16 + OX, 21 * 16, 'house_market',
      50, 26, 7, 32, 24
    );

    this.chimneys.push({
      id: 'market',
      x: 16 * 16 + OX - 18.5,
      y: 21 * 16 - 33,
      depth: 9002,
      rate: 0.24,
      maxAlpha: 0.9,
      maxLife: 4.0,
      baseScale: 0.75,
      maxScale: 2.15,
      tint: 0xeef5fc,
      poolSize: 22,
    });

    this.doors.push({
      x: 16 * 16 + OX,
      y: 21 * 16 + 32,
      target: 'market',
      label: 'Köy Pazarı',
    });

    this.lightPositions.push({
      x: 16 * 16 + OX,
      y: 21 * 16 + 14,
      scale: 1.35,
      tint: 0xffd470,
    });

    // Market stalls.
    this.addSolidSprite(
      12 * 16 + OX, 24 * 16, 'market_stall',
      40, 14, 4, 14, 12
    );

    this.addSolidSprite(
      16 * 16 - 4 + OX, 27 * 16 + 8, 'market_stall',
      40, 14, 4, 14, 12
    );

    this.addSolidSprite(
      12 * 16 + OX, 27 * 16 + 8, 'market_stall',
      40, 14, 4, 14, 12
    );

    this.addDecoration(10 + OXT, 24, 'spice_sacks', 4);

    // Merchant carts.
    this.addSolidSprite(
      18 * 16 + 8 + OX, 27 * 16, 'cart',
      30, 12, 5, 10, 8
    );

    this.addSolidSprite(
      7 * 16 + OX, 18 * 16, 'cart',
      30, 12, 5, 10, 8
    );

    // Barrels.
    const barrels = [
      [14 * 16 + OX, 14 * 16],
      [38 * 16 + OX, 14 * 16],
      [9 * 16 + 8 + OX, 25 * 16],
      [19 * 16 + OX, 25 * 16],
      [28 * 16 + OX, 9 * 16 + 8],
    ];

    for (const [x, y] of barrels) {
      this.addSolidSprite(x, y, 'barrel', 10, 10, 3, 4);
    }

    // Crates.
    const crates = [
      [10 * 16 + OX, 26 * 16],
      [15 * 16 + OX, 28 * 16],
      [32 * 16 + OX, 9 * 16 + 8],
    ];

    for (const [x, y] of crates) {
      this.addSolidSprite(x, y, 'crate', 12, 9, 2, 4);
    }

    // Street lanterns.
    const lanterns = [
      [19 * 16 + 8 + OX, 15 * 16],
      [29 * 16 + 8 + OX, 15 * 16],
      [19 * 16 + 8 + OX, 21 * 16],
      [29 * 16 + 8 + OX, 21 * 16],
      [13 * 16 + OX, 22 * 16],
      [39 * 16 + OX, 15 * 16 + 8],
    ];

    for (const [x, y] of lanterns) {
      this.addSolidSprite(x, y, 'lantern', 6, 6, 5, 20, 12);

      this.lightPositions.push({
        x,
        y: y - 6,
        scale: 1.55,
        tint: 0xffc266,
      });
    }

    // Forest signpost.
    this.addSolidSprite(
      44 * 16 + 8 + OX,
      15 * 16,
      'signpost',
      10, 8, 3, 6
    );

    // Training dummy.
    this.trainingDummy = this.addSolidSprite(
      42 * 16 + 8 + OX,
      20 * 16,
      'dummy',
      10, 8, 5, 16, 10
    );
  }

  // --------------------------------
  // FENCES AND GARDENS
  // --------------------------------

  placeFencesAndGardens() {
    const OXT = WEST_OFFSET_TILES;

    // Southern village fence.
    for (let x = 7; x <= 14; x++) {
      this.addSolidSprite(
        (x + OXT) * 16 + 8,
        30 * 16,
        'fence',
        16, 8, 0, 6, 4
      );
    }

    // Garden fence.
    for (let x = 27; x <= 32; x++) {
      this.addSolidSprite(
        (x + OXT) * 16 + 8,
        24 * 16,
        'fence',
        16, 8, 0, 6, 4
      );
    }

    // Player house fence.
    for (let x = 14; x <= 19; x++) {
      if (x === 17) continue;

      this.addSolidSprite(
        (x + OXT) * 16 + 8,
        10 * 16,
        'fence',
        16, 8, 0, 6, 4
      );
    }

    // Decorative bushes.
    const bushes = [
      [15, 9], [19, 9], [28, 9], [32, 9],
      [9, 13], [13, 13], [33, 13], [37, 13],
      [20, 22], [28, 22], [35, 23], [40, 23],
    ];

    for (const [x, y] of bushes) {
      this.addSolidSprite(
        (x + OXT) * 16 + 8,
        y * 16,
        'bush',
        12, 8, 2, 6, 4
      );
    }
  }

  // --------------------------------
  // TREES AND FOREST DECORATIONS
  // --------------------------------

  placeTrees() {
    const OXT = WEST_OFFSET_TILES;

    const addTree = (tileX, tileY, texture) => {
      const sp = this.addSolidSprite(
        (tileX + OXT) * 16 + 8,
        tileY * 16,
        texture,
        14, 12, 13, 38, 18
      );
      if (sp && tileX >= 45) {
        this.forestTrees.push({ sprite: sp, x: sp.x, y: sp.y });
      }
      return sp;
    };

    const addNature = (tileX, tileY, texture) => {
      return this.addDecoration(tileX + OXT, tileY, texture, 2);
    };

    // Village oak trees (keep original perimeter trees except western edge where road connects).
    const villageOaks = [
      [6, 2], [11, 2], [18, 2],
      [24, 2], [33, 2], [40, 2], [47, 2],
      [6, 36], [12, 36], [18, 36],
      [26, 36], [39, 36], [47, 36],
      [6, 23], [31, 26], [41, 27], [20, 33],
    ];

    for (const [x, y] of villageOaks) {
      addTree(x, y, 'tree');
    }

    // Forest oak trees.
    const forestOaks = [
      [49, 4], [54, 3], [67, 4], [78, 4],
      [90, 4], [49, 9], [53, 13], [81, 9],
      [91, 12], [48, 23], [54, 25], [61, 22],
      [66, 26], [80, 22], [88, 23], [93, 27],
      [51, 38], [58, 39], [64, 37], [80, 37],
      [91, 37], [57, 46], [65, 47], [92, 52],
    ];

    for (const [x, y] of forestOaks) {
      addTree(x, y, 'tree');
    }

    // Pine trees.
    const pines = [
      [46, 5], [50, 4], [53, 8], [47, 10],
      [51, 12], [48, 20], [52, 27], [57, 20],
      [63, 24], [67, 18], [70, 10], [82, 20],
      [90, 17], [94, 22], [58, 28], [65, 29],
      [79, 29], [91, 30], [58, 37], [64, 38],
      [90, 38], [94, 42], [71, 50], [94, 50],
    ];

    for (const [x, y] of pines) {
      addTree(x, y, 'tree_pine');
    }

    // Birch trees.
    const birches = [
      [5, 5], [8, 33], [15, 35], [34, 34],
      [43, 5], [57, 3], [69, 8], [80, 10],
      [92, 8], [57, 17], [64, 20], [83, 15],
      [94, 27], [57, 43], [65, 46], [94, 47],
    ];

    for (const [x, y] of birches) {
      addTree(x, y, 'tree_birch');
    }

    // Apple trees.
    const appleTrees = [
      [5, 27], [17, 34], [34, 35],
      [62, 17], [89, 8],
    ];

    for (const [x, y] of appleTrees) {
      addTree(x, y, 'tree_apple');
    }

    // Autumn trees.
    const autumnTrees = [
      [4, 35], [42, 4], [53, 40], [93, 14],
    ];

    for (const [x, y] of autumnTrees) {
      addTree(x, y, 'tree_autumn');
    }

    // Flower patches.
    const flowers = [
      [4, 4], [8, 6], [15, 5], [17, 22],
      [30, 12], [42, 13], [5, 21], [8, 34],
      [34, 34], [41, 32],
      [53, 6], [66, 10], [70, 7], [56, 24],
      [61, 28], [80, 25], [89, 19], [93, 31],
      [60, 45], [89, 48], [92, 52],
    ];

    for (const [x, y] of flowers) {
      addNature(x, y, 'flower_patch');
    }

    // Mushrooms.
    const mushrooms = [
      [48, 6], [52, 10], [49, 27], [54, 29],
      [61, 19], [68, 26], [81, 18], [89, 26],
      [59, 38], [91, 44],
    ];

    for (const [x, y] of mushrooms) {
      addNature(x, y, 'mushroom_cluster');
    }

    // Forest rocks.
    const rocks = [
      [45, 8], [54, 13], [48, 23], [45, 28],
      [67, 11], [83, 12], [92, 25],
      [56, 38], [63, 47], [93, 52],
    ];

    for (const [x, y] of rocks) {
      this.addSolidSprite(
        (x + OXT) * 16 + 8,
        y * 16 + 8,
        'rock_small',
        10, 6, 5, 8, 3
      );
    }

    // Village supplies.
    addNature(7, 13, 'hay_bale');
    addNature(37, 33, 'hay_bale');
    addNature(10, 32, 'woodpile');

    // Forest supplies.
    addNature(61, 11, 'woodpile');
    addNature(82, 48, 'hay_bale');
  }

  // --------------------------------
  // FOREST EXPLORATION POINTS
  // --------------------------------

  placeExplorationPoints() {
    const OXT = WEST_OFFSET_TILES;

    // Rocky outcrop in the eastern forest
    const caveRocks = [
      [88, 42],
      [89, 41],
      [90, 42],
      [88, 43],
      [90, 43],
    ];

    for (const [x, y] of caveRocks) {
      this.addSolidSprite(
        (x + OXT) * TILE_SIZE + 8,
        y * TILE_SIZE + 8,
        'rock_small',
        10, 6, 5, 8, 3
      );
    }

    // Persistent forest caches
    const chestLocations = [
      {
        id: 'forest_north_chest',
        x: 60 + OXT,
        y: 13,
        rewards: { gold: 30, items: { potion: 1, iron: 2 }, xp: 20 },
      },
      {
        id: 'forest_south_chest',
        x: 85 + OXT,
        y: 49,
        rewards: { gold: 45, items: { large_potion: 1, iron: 2 }, xp: 30 },
      },
    ];

    for (const location of chestLocations) {
      const chest = this.addSolidSprite(
        location.x * TILE_SIZE + 8,
        location.y * TILE_SIZE + 8,
        'chest',
        12, 8, 3, 6, 4
      );

      if (chest) {
        this.treasureChests.push({
          id: location.id,
          x: chest.x,
          y: chest.y,
          sprite: chest,
          rewards: location.rewards,
          hidden: true,
        });
      }
    }

    // Forest well/altar
    this.addSolidSprite(
      (58 + OXT) * TILE_SIZE + 8,
      11 * TILE_SIZE + 8,
      'well',
      16, 10, 4, 10, 6
    );

    // Forest Dark Portal Ritual Center
    this.portalSpot = {
      x: (76 + OXT) * TILE_SIZE + 8,
      y: 14 * TILE_SIZE + 8,
    };
  }

  // --------------------------------
  // NEW WESTERN HIGHLANDS, RUINS, CAMP & CAVE ENTRANCE (x: 0..31)
  // --------------------------------

  placeWesternRegion() {
    const addWestTree = (tx, ty, key) => {
      return this.addSolidSprite(
        tx * TILE_SIZE + 8,
        ty * TILE_SIZE,
        key,
        14, 12, 13, 38, 18
      );
    };

    const addWestProp = (tx, ty, key, bw = 16, bh = 10, ox = 2, oy = 6, depthOff = 4) => {
      return this.addSolidSprite(
        tx * TILE_SIZE + 8,
        ty * TILE_SIZE + 8,
        key,
        bw, bh, ox, oy, depthOff
      );
    };

    // 1. Mysterious Cave Entrance (northwest rocky cliff)
    const caveCenterX = 13 * TILE_SIZE;
    const caveY = 9 * TILE_SIZE;
    this.addSolidSprite(
      caveCenterX,
      caveY,
      'cave_entrance',
      84, 30, 6, 10, 12
    );

    this.caveEntrance = {
      x: caveCenterX,
      y: 11 * TILE_SIZE + 4,
      returnPos: { x: caveCenterX, y: 12 * TILE_SIZE + 12 },
      label: 'Karanlık Mağara',
    };

    // Flanking cave crystals, torches, rocks & signpost
    for (const [tx, ty] of [
      [10 * 16 + 4, 10 * 16 + 8],
      [15 * 16 + 12, 10 * 16 + 8],
    ]) {
      const torch = this.addSolidSprite(tx, ty, 'torch_stand', 8, 6, 4, 20, 10);
      if (torch) torch.play('torch-stand-burn');
      this.lightPositions.push({
        x: tx,
        y: ty - 6,
        scale: 1.55,
        tint: 0xffa64d,
        alpha: 0.42,
        alwaysOn: true,
      });
    }

    this.addSolidSprite(9 * 16 + 8, 10 * 16 + 4, 'cave_crystal_blue', 12, 8, 4, 15, 8);
    this.addSolidSprite(16 * 16 + 8, 10 * 16 + 4, 'cave_crystal_blue', 12, 8, 4, 15, 8);
    this.lightPositions.push({
      x: caveCenterX,
      y: 10 * 16,
      scale: 1.4,
      tint: 0x62cbe8,
      alpha: 0.3,
      alwaysOn: true,
    });

    this.addSolidSprite(16 * 16 + 6, 12 * 16 + 2, 'signpost', 10, 8, 3, 6);

    // 2. Rocky Highland Ridges & Natural Western Border (no empty border gaps)
    const boulders = [
      [3, 4], [6, 3], [9, 5], [16, 4], [19, 3], [22, 5], [29, 3],
      [2, 9], [4, 12], [2, 17], [3, 24], [2, 31], [3, 39], [2, 47],
      [8, 6], [18, 6], [30, 8], [22, 14], [14, 21],
    ];
    for (const [bx, by] of boulders) {
      addWestProp(bx, by, 'rock_boulder', 22, 12, 3, 8, 6);
    }

    const mossyRocks = [
      [5, 8], [8, 11], [17, 9], [21, 9], [29, 12],
      [5, 22], [11, 23], [28, 25], [14, 32], [22, 34],
      [5, 44], [17, 47], [28, 49], [11, 51],
    ];
    for (const [rx, ry] of mossyRocks) {
      addWestProp(rx, ry, 'rock_mossy', 16, 10, 3, 6, 4);
    }

    const smallRocks = [
      [11, 14], [16, 13], [24, 11], [19, 24], [7, 29], [25, 31], [19, 42], [27, 47],
    ];
    for (const [rx, ry] of smallRocks) {
      addWestProp(rx, ry, 'rock_small', 10, 6, 5, 8, 3);
    }

    // 3. Abandoned Adventurer Camp (x: 23..29, y: 40..46)
    this.addSolidSprite(27 * 16 + 8, 41 * 16 + 8, 'camp_tent', 36, 16, 4, 14, 12);
    this.addSolidSprite(25 * 16, 43 * 16 + 8, 'campfire_burnt', 14, 10, 3, 4, 3);
    this.lightPositions.push({
      x: 25 * 16,
      y: 43 * 16 + 6,
      scale: 1.0,
      tint: 0xff7b36,
      alpha: 0.25,
      alwaysOn: true,
    });
    addWestProp(29, 43, 'barrel', 10, 10, 3, 4, 3);
    addWestProp(23, 42, 'crate', 12, 9, 2, 4, 3);
    this.addDecoration(28, 44, 'woodpile', 2);
    this.addDecoration(24, 41, 'hay_bale', 2);

    const campChest = addWestProp(28, 41, 'chest', 12, 8, 3, 6, 4);
    if (campChest) {
      this.treasureChests.push({
        id: 'west_camp_chest',
        x: campChest.x,
        y: campChest.y,
        sprite: campChest,
        rewards: { gold: 35, items: { bread: 2, potion: 1, iron: 1 }, xp: 25 },
      });
    }

    // 4. Ancient Stone Ruins (x: 6..14, y: 36..44)
    this.addSolidSprite(7 * 16 + 8, 36 * 16 + 8, 'ruin_wall', 34, 12, 3, 8, 6);
    this.addSolidSprite(12 * 16 + 8, 36 * 16 + 8, 'ruin_wall', 34, 12, 3, 8, 6);
    this.addSolidSprite(10 * 16, 37 * 16, 'ruin_statue', 16, 12, 3, 20, 10);
    this.addSolidSprite(7 * 16 + 8, 40 * 16, 'ruin_pillar', 12, 10, 3, 20, 10);
    this.addSolidSprite(13 * 16 + 8, 40 * 16, 'ruin_pillar', 12, 10, 3, 20, 10);
    this.addSolidSprite(7 * 16 + 8, 43 * 16, 'ruin_pillar', 12, 10, 3, 20, 10);

    const ruinsChest = addWestProp(12, 42, 'chest', 12, 8, 3, 6, 4);
    if (ruinsChest) {
      this.treasureChests.push({
        id: 'west_ruins_chest',
        x: ruinsChest.x,
        y: ruinsChest.y,
        sprite: ruinsChest,
        rewards: { gold: 50, items: { potion: 1, steel_ore: 1 }, xp: 35 },
      });
    }

    // 5. Tree Clusters across the Western Highlands (organic grouping, clear paths)
    const westTrees = [
      // Northwest woodland around cave ridge
      [3, 7, 'tree_pine'], [6, 7, 'tree_pine'], [19, 6, 'tree_pine'], [22, 7, 'tree_pine'],
      [7, 13, 'tree'], [4, 15, 'tree_birch'], [20, 12, 'tree'], [29, 13, 'tree_pine'],
      // Mid-west groves & village transition
      [32, 8, 'tree'], [33, 12, 'tree_birch'], [32, 22, 'tree_apple'], [33, 28, 'tree'],
      [3, 21, 'tree'], [6, 20, 'tree_autumn'], [8, 25, 'tree_birch'], [15, 21, 'tree'],
      [25, 16, 'tree_birch'], [30, 21, 'tree_pine'],
      // Pondside & southwest groves
      [22, 27, 'tree_birch'], [23, 31, 'tree_apple'], [13, 30, 'tree'],
      [4, 33, 'tree_pine'], [5, 38, 'tree'], [16, 37, 'tree_autumn'], [19, 36, 'tree'],
      // Southern highland edge
      [4, 48, 'tree_pine'], [8, 49, 'tree'], [14, 48, 'tree_birch'], [20, 50, 'tree'],
      [25, 51, 'tree_pine'], [31, 48, 'tree_autumn'], [32, 41, 'tree'], [30, 34, 'tree_birch'],
    ];
    for (const [tx, ty, tex] of westTrees) {
      addWestTree(tx, ty, tex);
    }

    // 6. Natural Flora, Bushes, Pond Reeds, Ferns & Mushrooms
    const westBushes = [
      [9, 12], [17, 12], [23, 10], [29, 9],
      [18, 20], [23, 20], [14, 28], [21, 29],
      [6, 37], [14, 41], [22, 43], [29, 45],
    ];
    for (const [bx, by] of westBushes) {
      this.addSolidSprite(bx * 16 + 8, by * 16, 'bush', 12, 8, 2, 6, 4);
    }

    const pondReeds = [
      [24, 6], [28, 6], [23, 8], [28, 9],
      [16, 28], [20, 28], [16, 31], [20, 31],
    ];
    for (const [rx, ry] of pondReeds) {
      this.addDecoration(rx, ry, 'pond_reeds', 3);
    }

    const westFlowers = [
      [27, 13], [30, 15], [22, 18], [16, 17],
      [9, 18], [11, 26], [20, 34], [11, 44],
      [18, 45], [27, 37], [31, 31], [14, 15],
    ];
    for (const [fx, fy] of westFlowers) {
      this.addDecoration(fx, fy, 'flower_patch', 2);
    }

    const westFerns = [
      [10, 13], [16, 11], [6, 14], [19, 13],
      [6, 26], [14, 34], [8, 42], [13, 43],
      [23, 39], [29, 40], [16, 51], [27, 50],
    ];
    for (const [fx, fy] of westFerns) {
      this.addDecoration(fx, fy, 'wild_fern', 2);
    }

    const westMushrooms = [
      [8, 9], [18, 10], [5, 19], [14, 24],
      [7, 45], [29, 36], [21, 47],
    ];
    for (const [mx, my] of westMushrooms) {
      this.addDecoration(mx, my, 'mushroom_cluster', 2);
    }
  }
}

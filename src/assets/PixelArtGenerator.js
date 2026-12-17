
// Generates crisp, shaded, cozy medieval pixel art sprite sheets, tiles, buildings,
// furniture, animals, animated props, lighting halos, and UI icons.

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
}

// Cozy Stardew/Zelda inspired palette
const PAL = {
  outline: '#1e1822',
  grassBase: '#5d9b47',
  grassLight: '#73b353',
  grassDark: '#487d38',
  grassDeep: '#3a662c',
  stoneBase: '#8c8991',
  stoneLight: '#aba8b0',
  stoneDark: '#69666e',
  stoneEdge: '#4f4c54',
  dirtBase: '#b88b58',
  dirtLight: '#cfa26d',
  dirtDark: '#966b3e',
  waterBase: '#4b8bb8',
  waterLight: '#6ca9d4',
  waterDeep: '#386d94',
  woodDark: '#593622',
  woodMid: '#7d4d30',
  woodLight: '#a16843',
  woodHighlight: '#bf845a',
  roofRed: '#9e3b33',
  roofRedLight: '#bf4f45',
  roofRedDark: '#752721',
  roofBlue: '#3b5b8c',
  roofBlueLight: '#4f76ad',
  roofBlueDark: '#294066',
  roofGold: '#b57b33',
  roofGoldLight: '#d49646',
  roofGoldDark: '#875820',
  roofGreen: '#3d7a47',
  roofGreenLight: '#52995c',
  roofGreenDark: '#295731',
  roofPurple: '#6c497a',
  roofPurpleLight: '#875e99',
  roofPurpleDark: '#4c3159',
  wallCream: '#e8d7b7',
  wallShade: '#cbb591',
  wallDark: '#a68e6a',
  skin: '#f2c199',
  skinShade: '#d49a6e',
  steelLight: '#d9e2ec',
  steelMid: '#9fb3c8',
  steelDark: '#627d98',
  gold: '#f0b429',
  goldDark: '#b47b16',
  capeRed: '#b83232',
  capeDark: '#821d1d',
  leafDark: '#2c5e2e',
  leafMid: '#41803c',
  leafLight: '#63a84f',
  leafHighlight: '#88c967',
};

export const KNIGHT_WEAPON_VARIANTS = [
  'default',
  'basic_sword',
  'iron_sword',
  'steel_sword',
  'gold_sword',
];

export function getKnightTextureKey(weaponId = null) {
  if (!weaponId || weaponId === 'default' || !KNIGHT_WEAPON_VARIANTS.includes(weaponId)) {
    return 'knight';
  }
  return `knight_${weaponId}`;
}

export function generateAllAssets(scene) {
  if (!scene.textures.exists('portrait_king')) {
    generateDialoguePortraits(scene);
  }
  generateKnightSheet(scene);
  if (!scene.textures.exists('dark_portal')) {
    generateFinalQuestAssets(scene);
  }
  if (!scene.textures.exists('tileset')) {
    generateTileset(scene);
    generateNPCSheets(scene);
    generateAnimals(scene);
    generateAnimatedProps(scene);
    generatePropsAndBuildings(scene);
    generateInteriorFurniture(scene);
    generateLightGlow(scene);
    generateUIAssets(scene);
    generateThroneRoomAssets(scene);
    generateShopAndItemAssets(scene);
    generateWesternAndCaveAssets(scene);
  }
  if (!scene.textures.exists('tileset_winter')) {
    generateWinterAssets(scene);
  }
  if (!scene.textures.exists('smoke_puff_0')) {
    generateSmokeTextures(scene);
  }
}

// 16x16 tileset:
// 0: grass1, 1: grass2, 2: grassFlower, 3: stoneRoad, 4: stoneSquare,
// 5: dirtPath, 6: water, 7: bridge, 8: forestGrass, 9: gardenSoil
function generateTileset(scene) {
  const tileSize = 16;
  const cols = 10;
  const { canvas, ctx } = createCanvas(tileSize * cols, tileSize);

  // 0: Meadow grass. Subtle tufts and tiny color flecks break up flat areas.
  px(ctx, 0, 0, '#5f9849', 16, 16);
  const grassTufts = [
    [2, 3, '#80b95c'], [3, 3, '#80b95c'], [10, 2, '#477a38'],
    [11, 2, '#477a38'], [6, 8, '#6ca653'], [7, 8, '#6ca653'],
    [13, 12, '#477a38'], [4, 13, '#78ad55'], [1, 10, '#477a38'],
    [9, 5, '#78ad55'], [14, 7, '#78ad55'], [5, 1, '#477a38']
  ];
  for (const [x, y, color] of grassTufts) px(ctx, x, y, color, 1, 2);
  px(ctx, 3, 4, '#a0c86b', 1, 1);
  px(ctx, 12, 10, '#a0c86b', 1, 1);
  px(ctx, 7, 14, '#3f7134', 2, 1);

  // 1: Grass variation with scattered darker blades and soil hints.
  let ox = 16;
  px(ctx, ox, 0, '#5b9145', 16, 16);
  const grassMarks = [
    [2, 2, '#477a38'], [3, 2, '#477a38'], [7, 4, '#83b75a'],
    [8, 4, '#83b75a'], [12, 3, '#3f7134'], [13, 3, '#3f7134'],
    [4, 9, '#477a38'], [5, 8, '#78ad55'], [10, 11, '#83b75a'],
    [11, 10, '#477a38'], [1, 13, '#3f7134'], [14, 14, '#78ad55']
  ];
  for (const [x, y, color] of grassMarks) px(ctx, ox + x, y, color, 1, 2);
  px(ctx, ox + 6, 13, '#b5a06a', 2, 1);
  px(ctx, ox + 13, 7, '#b5a06a', 1, 1);

  // 2: Wildflower meadow tile. Flowers are small accents, not a full carpet.
  ox = 32;
  px(ctx, ox, 0, '#5f9849', 16, 16);
  px(ctx, ox + 2, 4, '#477a38', 2, 2);
  px(ctx, ox + 3, 3, '#f4d96b', 2, 2);
  px(ctx, ox + 10, 10, '#477a38', 2, 2);
  px(ctx, ox + 10, 9, '#e88b9a', 2, 2);
  px(ctx, ox + 12, 3, '#f6edcf', 1, 1);
  px(ctx, ox + 6, 13, '#80b95c', 1, 2);
  px(ctx, ox + 14, 13, '#477a38', 1, 2);
  px(ctx, ox + 7, 6, '#d7c56a', 1, 1);

  // 3: Irregular medieval cobblestone road.
  ox = 48;
  px(ctx, ox, 0, '#4f4b52', 16, 16);
  const cobbles = [
    [1, 1, 5, 4], [7, 1, 8, 4],
    [1, 6, 4, 4], [6, 6, 6, 4], [13, 6, 2, 4],
    [1, 11, 6, 4], [8, 11, 7, 4]
  ];
  for (const [cx, cy, cw, ch] of cobbles) {
    px(ctx, ox + cx, cy, '#77737b', cw, ch);
    px(ctx, ox + cx + 1, cy, '#a6a1a8', Math.max(1, cw - 2), 1);
    px(ctx, ox + cx, cy + 1, '#918c94', 1, Math.max(1, ch - 2));
    px(ctx, ox + cx + 1, cy + ch - 1, '#5e5a62', Math.max(1, cw - 1), 1);
  }
  px(ctx, ox + 3, 3, '#c0bbc0', 1, 1);
  px(ctx, ox + 10, 8, '#b9b3bc', 2, 1);
  px(ctx, ox + 5, 13, '#aaa5ad', 2, 1);

  // 4: Village square paving, larger worn stones with moss in the seams.
  ox = 64;
  px(ctx, ox, 0, '#625d66', 16, 16);
  const plazaStones = [
    [1, 1, 6, 6], [8, 1, 7, 5],
    [1, 8, 6, 7], [8, 7, 7, 8]
  ];
  for (const [x, y, w, h] of plazaStones) {
    px(ctx, ox + x, y, '#928b98', w, h);
    px(ctx, ox + x + 1, y + 1, '#aaa3af', Math.max(1, w - 2), 1);
    px(ctx, ox + x + 1, y + 2, '#9c95a1', Math.max(1, w - 2), Math.max(1, h - 4));
    px(ctx, ox + x, y + h - 1, '#706a75', w, 1);
  }
  px(ctx, ox + 7, 6, '#4e7040', 1, 2);
  px(ctx, ox + 2, 14, '#526f40', 2, 1);

  // 5: Packed earth path with pebbles and grassy edges.
  ox = 80;
  px(ctx, ox, 0, '#a77c4e', 16, 16);
  px(ctx, ox + 1, 2, '#c59a64', 4, 2);
  px(ctx, ox + 9, 4, '#8d633d', 3, 2);
  px(ctx, ox + 4, 10, '#8d633d', 2, 2);
  px(ctx, ox + 11, 12, '#c99b61', 3, 1);
  px(ctx, ox + 2, 7, '#d2aa75', 1, 1);
  px(ctx, ox + 14, 8, '#d2aa75', 1, 1);
  px(ctx, ox + 7, 14, '#80603f', 2, 1);
  px(ctx, ox, 0, '#6f8c43', 1, 2);
  px(ctx, ox + 15, 13, '#6f8c43', 1, 3);

  // 6: Water tile with layered blue tones and shifting-looking ripples.
  ox = 96;
  px(ctx, ox, 0, '#3e78a4', 16, 16);
  px(ctx, ox + 1, 2, '#4b8bb8', 14, 4);
  px(ctx, ox + 2, 3, '#72b2d8', 4, 1);
  px(ctx, ox + 10, 5, '#2f668f', 4, 2);
  px(ctx, ox + 7, 9, '#4d91bd', 8, 3);
  px(ctx, ox + 8, 9, '#91cbe6', 4, 1);
  px(ctx, ox + 1, 13, '#2f668f', 5, 2);
  px(ctx, ox + 3, 13, '#6ca9d4', 3, 1);
  px(ctx, ox + 12, 14, '#2b5b80', 3, 1);

  // 7: Weathered wooden bridge boards with visible nails.
  ox = 112;
  px(ctx, ox, 0, '#39271f', 16, 16);
  for (let y = 1; y < 16; y += 3) {
    px(ctx, ox + 1, y, '#68442d', 14, 2);
    px(ctx, ox + 1, y, '#a66d43', 14, 1);
    px(ctx, ox + 3, y + 1, '#765034', 1, 1);
    px(ctx, ox + 12, y + 1, '#765034', 1, 1);
  }
  px(ctx, ox, 0, '#b47b4d', 1, 16);
  px(ctx, ox + 15, 0, '#b47b4d', 1, 16);
  px(ctx, ox + 2, 0, '#d19a61', 1, 16);

  // 8: Dark forest floor with leaf litter and moss.
  ox = 128;
  px(ctx, ox, 0, '#355f30', 16, 16);
  px(ctx, ox + 2, 2, '#477d39', 3, 2);
  px(ctx, ox + 10, 7, '#294e29', 3, 3);
  px(ctx, ox + 5, 12, '#2b522b', 2, 2);
  px(ctx, ox + 8, 3, '#9a8b49', 2, 1);
  px(ctx, ox + 1, 10, '#a17c48', 2, 1);
  px(ctx, ox + 13, 13, '#6c8d43', 2, 1);
  px(ctx, ox + 7, 8, '#c9b66a', 1, 1);

  // 9: Garden soil with furrows and planted rows.
  ox = 144;
  px(ctx, ox, 0, '#795332', 16, 16);
  px(ctx, ox + 1, 2, '#a87949', 14, 3);
  px(ctx, ox + 1, 7, '#875c37', 14, 2);
  px(ctx, ox + 1, 11, '#a87949', 14, 3);
  px(ctx, ox + 3, 3, '#c4935b', 2, 1);
  px(ctx, ox + 9, 8, '#c4935b', 3, 1);
  px(ctx, ox + 5, 12, '#c4935b', 2, 1);

  scene.textures.addCanvas('tileset', canvas);
}

// Knight Sprite Sheet: 32x32 per frame (24 cols x 4 rows)
// Rows: 0=down, 1=up, 2=left, 3=right
// Cols: 0=idle1, 1-4=walk, 5-8=run, 9-11=attack1(horiz), 12-14=attack2(diag),
//       15-18=attack3(finisher), 19-20=hurt, 21=sit, 22=sleep, 23=idle2
function generateKnightSheet(scene) {
  const fw = 32;
  const fh = 32;
  const cols = 24;
  const rows = 4;

  for (const weaponId of KNIGHT_WEAPON_VARIANTS) {
    const texKey = getKnightTextureKey(weaponId);
    if (scene.textures.exists(texKey)) continue;

    const { canvas, ctx } = createCanvas(fw * cols, fh * rows);

    for (let dir = 0; dir < rows; dir++) {
      for (let frame = 0; frame < cols; frame++) {
        const ox = frame * fw;
        const oy = dir * fh;
        drawKnightFrame(ctx, ox, oy, dir, frame, weaponId);
      }
    }

    scene.textures.addCanvas(texKey, canvas);
    const tex = scene.textures.get(texKey);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tex.add(r * cols + c, 0, c * fw, r * fh, fw, fh);
      }
    }
  }
}

function getWeaponVisualProfile(weaponId = 'default') {
  if (weaponId === 'gold_sword') {
    return {
      isGold: true,
      bladeLight: '#fff7bd',
      bladeMid: '#f7c93b',
      bladeDark: '#b87614',
      guard: '#ffd84d',
      guardDark: '#9e6211',
      gem: '#e03a4b',
      slashCore: '#fff7bd',
      slashTrail: '#f7c93b',
      slashGlow: '#e89c1c',
    };
  }
  if (weaponId === 'steel_sword') {
    return {
      isGold: false,
      isSteel: true,
      bladeLight: '#e6f7ff',
      bladeMid: '#7cb8e8',
      bladeDark: '#3f6b99',
      guard: '#d9e2ec',
      guardDark: '#4f6278',
      gem: '#62cbe8',
      slashCore: '#e6f7ff',
      slashTrail: '#7cb8e8',
      slashGlow: '#4a8ec2',
    };
  }
  if (weaponId === 'iron_sword') {
    return {
      isGold: false,
      isIron: true,
      bladeLight: '#e8eef5',
      bladeMid: '#9fb3c8',
      bladeDark: '#5b6c80',
      guard: '#7e8c9e',
      guardDark: '#3c4654',
      gem: null,
      slashCore: '#ffffff',
      slashTrail: '#cfe3f5',
      slashGlow: '#829ab1',
    };
  }
  return {
    isGold: false,
    bladeLight: PAL.steelLight,
    bladeMid: PAL.steelMid,
    bladeDark: PAL.steelDark,
    guard: PAL.gold,
    guardDark: PAL.goldDark,
    gem: null,
    slashCore: '#ffffff',
    slashTrail: '#cfe3f5',
    slashGlow: PAL.steelMid,
  };
}

function drawKnightFrame(ctx, ox, oy, dir, frame, weaponId = 'default') {
  const isWalk = frame >= 1 && frame <= 4;
  const isRun = frame >= 5 && frame <= 8;
  const isAtk1 = frame >= 9 && frame <= 11;
  const isAtk2 = frame >= 12 && frame <= 14;
  const isAtk3 = frame >= 15 && frame <= 18;
  const isAttack = isAtk1 || isAtk2 || isAtk3;
  const isHurt = frame === 19 || frame === 20;
  const isSit = frame === 21;
  const isSleep = frame === 22;
  const isIdle2 = frame === 23;

  if (isSleep) {
    // Sleeping horizontally (cozy tucked pose)
    px(ctx, ox + 6, oy + 12, PAL.outline, 20, 10);
    px(ctx, ox + 7, oy + 13, PAL.capeRed, 12, 8);
    px(ctx, ox + 19, oy + 13, PAL.skin, 6, 7);
    px(ctx, ox + 20, oy + 15, PAL.outline, 2, 1);
    px(ctx, ox + 20, oy + 18, PAL.outline, 2, 1);
    return;
  }

  // Ground shadow
  px(ctx, ox + 10, oy + 26, 'rgba(0,0,0,0.34)', 12, 3);

  // Compute natural body offsets for each motion state
  let bobY = 0;
  let leanX = 0;
  let leanY = 0;
  let leftLegDX = 0;
  let leftLegDY = 0;
  let rightLegDX = 0;
  let rightLegDY = 0;
  let armSwing = 0; // -1..1
  let capeSway = 0;

  if (isIdle2) {
    bobY = 1;
    capeSway = 1;
  } else if (isWalk) {
    const step = frame - 1; // 0..3
    bobY = step === 1 || step === 3 ? -1 : 0;
    capeSway = step === 0 ? -1 : step === 2 ? 1 : 0;
    armSwing = step === 0 ? -1 : step === 2 ? 1 : 0;
    if (dir === 0 || dir === 1) {
      leftLegDY = step === 0 ? -2 : step === 2 ? 1 : 0;
      rightLegDY = step === 2 ? -2 : step === 0 ? 1 : 0;
    } else {
      leftLegDX = step === 0 ? -2 : step === 2 ? 2 : 0;
      rightLegDX = step === 2 ? -2 : step === 0 ? 2 : 0;
      leftLegDY = step === 1 ? -1 : 0;
      rightLegDY = step === 3 ? -1 : 0;
    }
  } else if (isRun) {
    const step = frame - 5; // 0..3
    bobY = step === 0 || step === 2 ? -2 : 0;
    capeSway = step % 2 === 0 ? 2 : -1;
    armSwing = step === 0 ? -2 : step === 2 ? 2 : 0;
    if (dir === 2) leanX = -2;
    else if (dir === 3) leanX = 2;
    else if (dir === 1) leanY = -1;
    else leanY = 1;

    if (dir === 0 || dir === 1) {
      leftLegDY = step === 0 ? -3 : step === 2 ? 1 : 0;
      rightLegDY = step === 2 ? -3 : step === 0 ? 1 : 0;
    } else {
      leftLegDX = step === 0 ? -3 : step === 2 ? 3 : 0;
      rightLegDX = step === 2 ? -3 : step === 0 ? 3 : 0;
      leftLegDY = step === 0 ? -1 : 0;
      rightLegDY = step === 2 ? -1 : 0;
    }
  } else if (isAttack) {
    const phase = isAtk1 ? frame - 9 : isAtk2 ? frame - 12 : frame - 15;
    const isStrike = phase === 1 || (isAtk3 && phase === 2);
    const isWindup = phase === 0;
    const lunge = isAtk3 && isStrike ? 3 : isStrike ? 2 : isWindup ? -1 : 1;
    if (dir === 0) leanY = lunge;
    else if (dir === 1) leanY = -lunge;
    else if (dir === 2) leanX = -lunge;
    else leanX = lunge;
    bobY = isStrike ? 1 : 0;
    capeSway = isStrike ? 2 : -1;
  } else if (isHurt) {
    const recoil = frame === 19 ? 2 : 1;
    if (dir === 0) leanY = -recoil;
    else if (dir === 1) leanY = recoil;
    else if (dir === 2) leanX = recoil;
    else leanX = -recoil;
    bobY = frame === 19 ? -1 : 0;
  } else if (isSit) {
    bobY = 3;
  }

  const cx = ox + 16 + leanX;
  const cy = oy + 16 + bobY + leanY;

  // Flowing Red Cape (behind torso when facing down/side, prominent when facing up)
  if (dir === 1) {
    const cw = isRun ? 10 : 8;
    const ch = isRun ? 9 : 8;
    px(ctx, cx - Math.floor(cw / 2) - 1 + (capeSway > 0 ? 1 : 0), cy - 2, PAL.outline, cw + 2, ch + 2);
    px(ctx, cx - Math.floor(cw / 2) + (capeSway > 0 ? 1 : 0), cy - 1, PAL.capeRed, cw, ch);
    px(ctx, cx - Math.floor(cw / 2) + (capeSway > 0 ? 1 : 0), cy + ch - 3, PAL.capeDark, cw, 2);
  } else if (dir === 0) {
    px(ctx, cx - 5 + (capeSway > 0 ? 1 : capeSway < 0 ? -1 : 0), cy - 1, PAL.capeDark, 10, isRun ? 8 : 7);
  } else if (dir === 2) {
    const trail = isRun ? 4 : 2;
    px(ctx, cx + 3, cy - 1, PAL.outline, trail + 2, 9);
    px(ctx, cx + 3, cy, PAL.capeRed, trail + 1, 7);
    px(ctx, cx + 4, cy + 5, PAL.capeDark, trail, 2);
  } else if (dir === 3) {
    const trail = isRun ? 4 : 2;
    px(ctx, cx - 5 - trail, cy - 1, PAL.outline, trail + 2, 9);
    px(ctx, cx - 4 - trail, cy, PAL.capeRed, trail + 1, 7);
    px(ctx, cx - 4 - trail, cy + 5, PAL.capeDark, trail, 2);
  }

  // Legs & Boots
  if (isSit) {
    px(ctx, cx - 4, cy + 5, PAL.outline, 8, 4);
    px(ctx, cx - 3, cy + 6, PAL.woodDark, 6, 2);
  } else {
    const lx = cx - 4 + leftLegDX;
    const ly = cy + 6 + leftLegDY;
    const rx = cx + 1 + rightLegDX;
    const ry = cy + 6 + rightLegDY;
    px(ctx, lx, ly, PAL.outline, 3, 5);
    px(ctx, lx + 1, ly + 1, PAL.woodDark, 2, 3);
    px(ctx, rx, ry, PAL.outline, 3, 5);
    px(ctx, rx + 1, ry + 1, PAL.woodDark, 2, 3);
  }

  // Torso Armor
  const hurtTint = frame === 19;
  px(ctx, cx - 5, cy - 2, PAL.outline, 10, 9);
  px(ctx, cx - 4, cy - 1, hurtTint ? '#e87a7a' : PAL.steelMid, 8, 7);
  px(ctx, cx - 3, cy - 1, hurtTint ? '#ffaaaa' : PAL.steelLight, 6, 3);
  px(ctx, cx - 4, cy + 4, PAL.goldDark, 8, 2);
  px(ctx, cx - 1, cy + 4, PAL.gold, 2, 2);

  // Arms (animated during walk/run/hurt)
  if (!isAttack && !isSit) {
    const armYLeft = cy + (armSwing < 0 ? -1 : armSwing > 0 ? 1 : 0);
    const armYRight = cy + (armSwing > 0 ? -1 : armSwing < 0 ? 1 : 0);
    if (dir === 0 || dir === 1) {
      px(ctx, cx - 7, armYLeft, PAL.outline, 3, 5);
      px(ctx, cx - 6, armYLeft + 1, PAL.steelMid, 1, 3);
      px(ctx, cx + 4, armYRight, PAL.outline, 3, 5);
      px(ctx, cx + 5, armYRight + 1, PAL.steelMid, 1, 3);
    } else if (dir === 2) {
      px(ctx, cx - 2 + armSwing, cy + 1, PAL.outline, 4, 4);
      px(ctx, cx - 1 + armSwing, cy + 2, PAL.steelLight, 2, 2);
    } else {
      px(ctx, cx - 2 - armSwing, cy + 1, PAL.outline, 4, 4);
      px(ctx, cx - 1 - armSwing, cy + 2, PAL.steelLight, 2, 2);
    }
  }

  // Head & Helmet with Plume
  px(ctx, cx - 5, cy - 11, PAL.outline, 10, 10);
  px(ctx, cx - 4, cy - 10, hurtTint ? '#e87a7a' : PAL.steelMid, 8, 8);
  px(ctx, cx - 3, cy - 10, hurtTint ? '#ffaaaa' : PAL.steelLight, 6, 3);
  const plumeOff = isRun ? (dir === 2 ? 1 : dir === 3 ? -1 : 0) : isIdle2 ? 1 : 0;
  px(ctx, cx - 1 + plumeOff, cy - 13, PAL.outline, 3, 3);
  px(ctx, cx + plumeOff, cy - 12, PAL.capeRed, 2, 2);

  // Visor
  if (dir === 0) {
    px(ctx, cx - 3, cy - 6, PAL.skin, 6, 3);
    px(ctx, cx - 2, cy - 5, PAL.outline, 1, 2);
    px(ctx, cx + 1, cy - 5, PAL.outline, 1, 2);
  } else if (dir === 2) {
    px(ctx, cx - 4, cy - 6, PAL.skin, 3, 3);
    px(ctx, cx - 3, cy - 5, PAL.outline, 1, 2);
  } else if (dir === 3) {
    px(ctx, cx + 1, cy - 6, PAL.skin, 3, 3);
    px(ctx, cx + 2, cy - 5, PAL.outline, 1, 2);
  }

  // Shield (tucked slightly during run/attack)
  const shieldRunOff = isRun ? -1 : 0;
  if (dir === 0 || dir === 2) {
    const sx = (dir === 0 ? cx - 8 : cx - 7) + (isAttack ? -1 : 0);
    const sy = cy - 1 + shieldRunOff;
    px(ctx, sx, sy, PAL.outline, 5, 7);
    px(ctx, sx + 1, sy + 1, PAL.steelDark, 3, 5);
    px(ctx, sx + 1, sy + 2, PAL.gold, 3, 1);
    px(ctx, sx + 2, sy + 1, PAL.gold, 1, 5);
  } else if (dir === 3) {
    const sx = cx + 2 + (isAttack ? 1 : 0);
    const sy = cy - 1 + shieldRunOff;
    px(ctx, sx, sy, PAL.outline, 5, 7);
    px(ctx, sx + 1, sy + 1, PAL.steelDark, 3, 5);
    px(ctx, sx + 1, sy + 2, PAL.gold, 3, 1);
  }

  // Sword held in hand / Combat slash animations
  const wProf = getWeaponVisualProfile(weaponId);
  if (!isAttack) {
    const swBob = isWalk ? (armSwing > 0 ? -1 : 1) : isRun ? -1 : 0;
    if (wProf.isGold) {
      // Ornate Royal Golden Greatsword: distinct silhouette, ruby crossguard & gilded blade
      if (dir === 0) {
        px(ctx, cx + 4, cy + 1 + swBob, wProf.guardDark, 4, 2);
        px(ctx, cx + 5, cy + 1 + swBob, wProf.gem, 2, 1);
        px(ctx, cx + 5, cy + 3 + swBob, wProf.bladeDark, 2, 6);
        px(ctx, cx + 5, cy + 3 + swBob, wProf.bladeMid, 2, 5);
        px(ctx, cx + 6, cy + 3 + swBob, wProf.bladeLight, 1, 5);
      } else if (dir === 1) {
        px(ctx, cx + 5, cy - 5 + swBob, wProf.bladeMid, 2, 7);
        px(ctx, cx + 6, cy - 5 + swBob, wProf.bladeLight, 1, 6);
        px(ctx, cx + 4, cy + 2 + swBob, wProf.guard, 4, 2);
        px(ctx, cx + 5, cy + 2 + swBob, wProf.gem, 2, 1);
      } else if (dir === 3) {
        px(ctx, cx + 4, cy + 1 + swBob, wProf.guard, 3, 2);
        px(ctx, cx + 5, cy + 1 + swBob, wProf.gem, 1, 1);
        if (isRun) {
          px(ctx, cx + 6, cy - 2, wProf.bladeMid, 5, 2);
          px(ctx, cx + 7, cy - 2, wProf.bladeLight, 4, 1);
        } else {
          px(ctx, cx + 6, cy - 5 + swBob, wProf.bladeDark, 2, 7);
          px(ctx, cx + 6, cy - 5 + swBob, wProf.bladeMid, 2, 6);
          px(ctx, cx + 7, cy - 5 + swBob, wProf.bladeLight, 1, 5);
        }
      } else if (dir === 2) {
        px(ctx, cx - 7, cy + 1 + swBob, wProf.guard, 3, 2);
        px(ctx, cx - 6, cy + 1 + swBob, wProf.gem, 1, 1);
        if (isRun) {
          px(ctx, cx - 11, cy - 2, wProf.bladeMid, 5, 2);
          px(ctx, cx - 11, cy - 2, wProf.bladeLight, 4, 1);
        } else {
          px(ctx, cx - 8, cy - 5 + swBob, wProf.bladeDark, 2, 7);
          px(ctx, cx - 8, cy - 5 + swBob, wProf.bladeMid, 2, 6);
          px(ctx, cx - 8, cy - 5 + swBob, wProf.bladeLight, 1, 5);
        }
      }
    } else if (wProf.isSteel || wProf.isIron) {
      const bladeLen = wProf.isSteel ? 6 : 5;
      if (dir === 0) {
        px(ctx, cx + 4, cy + 1 + swBob, wProf.guardDark, 4, 1);
        px(ctx, cx + 5, cy + 2 + swBob, wProf.bladeMid, 2, bladeLen);
        px(ctx, cx + 6, cy + 2 + swBob, wProf.bladeLight, 1, bladeLen - 1);
      } else if (dir === 1) {
        px(ctx, cx + 5, cy - 4 + swBob, wProf.bladeMid, 2, bladeLen + 1);
        px(ctx, cx + 6, cy - 4 + swBob, wProf.bladeLight, 1, bladeLen);
        px(ctx, cx + 4, cy + 2 + swBob, wProf.guard, 3, 1);
      } else if (dir === 3) {
        px(ctx, cx + 5, cy + 1 + swBob, wProf.guard, 2, 2);
        if (isRun) {
          px(ctx, cx + 6, cy - 1, wProf.bladeMid, 4, 2);
          px(ctx, cx + 7, cy - 1, wProf.bladeLight, 3, 1);
        } else {
          px(ctx, cx + 6, cy - 4 + swBob, wProf.bladeMid, 2, bladeLen + 1);
          px(ctx, cx + 7, cy - 4 + swBob, wProf.bladeLight, 1, bladeLen);
        }
      } else if (dir === 2) {
        px(ctx, cx - 7, cy + 1 + swBob, wProf.guard, 2, 2);
        if (isRun) {
          px(ctx, cx - 10, cy - 1, wProf.bladeMid, 4, 2);
          px(ctx, cx - 10, cy - 1, wProf.bladeLight, 3, 1);
        } else {
          px(ctx, cx - 8, cy - 4 + swBob, wProf.bladeMid, 2, bladeLen + 1);
          px(ctx, cx - 8, cy - 4 + swBob, wProf.bladeLight, 1, bladeLen);
        }
      }
    } else {
      if (dir === 0) {
        px(ctx, cx + 5, cy + 1 + swBob, PAL.goldDark, 2, 2);
        px(ctx, cx + 5, cy + 3 + swBob, PAL.steelLight, 2, 5);
      } else if (dir === 1) {
        px(ctx, cx + 5, cy - 3 + swBob, PAL.steelLight, 2, 6);
        px(ctx, cx + 4, cy + 2 + swBob, PAL.gold, 3, 1);
      } else if (dir === 3) {
        px(ctx, cx + 5, cy + 1 + swBob, PAL.gold, 2, 2);
        if (isRun) {
          px(ctx, cx + 6, cy - 1, PAL.steelLight, 4, 2);
        } else {
          px(ctx, cx + 6, cy - 3 + swBob, PAL.steelLight, 2, 5);
        }
      } else if (dir === 2) {
        px(ctx, cx - 7, cy + 1 + swBob, PAL.gold, 2, 2);
        if (isRun) {
          px(ctx, cx - 10, cy - 1, PAL.steelLight, 4, 2);
        } else {
          px(ctx, cx - 8, cy - 3 + swBob, PAL.steelLight, 2, 5);
        }
      }
    }
  } else {
    const style = isAtk1 ? 1 : isAtk2 ? 2 : 3;
    const phase = isAtk1 ? frame - 9 : isAtk2 ? frame - 12 : frame - 15;
    drawKnightComboSlash(ctx, cx, cy, dir, style, phase, weaponId);
  }
}

function drawKnightComboSlash(ctx, cx, cy, dir, style, phase, weaponId = 'default') {
  const wProf = getWeaponVisualProfile(weaponId);
  const isStrike = phase === 1 || (style === 3 && phase === 2);
  const blade =
    wProf.isGold
      ? wProf.slashCore
      : style === 3
        ? '#fff3b0'
        : wProf.slashCore;
  const trail =
    wProf.isGold
      ? wProf.slashTrail
      : style === 3
        ? '#ffcf70'
        : wProf.slashTrail;
  const midSteel = wProf.isGold ? wProf.slashGlow : wProf.bladeMid;
  const lightSteel = wProf.bladeLight;
  const guardCol = wProf.guard;

  if (style === 1) {
    // Attack 1: Wide horizontal slash
    if (dir === 0) {
      if (phase === 0) px(ctx, cx + 5, cy - 4, lightSteel, 2, 7);
      else if (isStrike) {
        px(ctx, cx - 6, cy + 6, midSteel, 12, 2);
        px(ctx, cx - 8, cy + 8, blade, 16, 2);
        px(ctx, cx - 5, cy + 10, trail, 10, 1);
      } else px(ctx, cx - 7, cy + 4, midSteel, 5, 2);
    } else if (dir === 1) {
      if (phase === 0) px(ctx, cx + 5, cy - 5, lightSteel, 2, 6);
      else if (isStrike) {
        px(ctx, cx - 7, cy - 12, midSteel, 14, 2);
        px(ctx, cx - 8, cy - 14, blade, 16, 2);
      } else px(ctx, cx - 7, cy - 10, midSteel, 5, 2);
    } else if (dir === 2) {
      if (phase === 0) px(ctx, cx - 5, cy - 8, lightSteel, 2, 7);
      else if (isStrike) {
        px(ctx, cx - 15, cy, lightSteel, 11, 2);
        px(ctx, cx - 16, cy - 3, blade, 3, 8);
      } else px(ctx, cx - 11, cy + 3, midSteel, 6, 2);
    } else {
      if (phase === 0) px(ctx, cx + 3, cy - 8, lightSteel, 2, 7);
      else if (isStrike) {
        px(ctx, cx + 4, cy, lightSteel, 11, 2);
        px(ctx, cx + 13, cy - 3, blade, 3, 8);
      } else px(ctx, cx + 5, cy + 3, midSteel, 6, 2);
    }
  } else if (style === 2) {
    // Attack 2: Overhead raise -> fierce diagonal cross-slash
    if (dir === 0) {
      if (phase === 0) {
        px(ctx, cx - 6, cy - 12, lightSteel, 2, 8);
        px(ctx, cx - 7, cy - 5, guardCol, 4, 2);
      } else if (isStrike) {
        px(ctx, cx - 7, cy + 3, trail, 5, 2);
        px(ctx, cx - 2, cy + 5, blade, 6, 3);
        px(ctx, cx + 3, cy + 8, blade, 6, 3);
      } else px(ctx, cx + 4, cy + 5, midSteel, 5, 2);
    } else if (dir === 1) {
      if (phase === 0) px(ctx, cx - 6, cy - 10, lightSteel, 2, 7);
      else if (isStrike) {
        px(ctx, cx - 6, cy - 10, trail, 5, 2);
        px(ctx, cx - 1, cy - 13, blade, 6, 3);
        px(ctx, cx + 4, cy - 15, blade, 5, 2);
      } else px(ctx, cx + 5, cy - 9, midSteel, 5, 2);
    } else if (dir === 2) {
      if (phase === 0) px(ctx, cx - 2, cy - 14, lightSteel, 3, 8);
      else if (isStrike) {
        px(ctx, cx - 13, cy - 6, trail, 4, 3);
        px(ctx, cx - 15, cy - 2, blade, 5, 4);
        px(ctx, cx - 11, cy + 3, blade, 5, 3);
      } else px(ctx, cx - 9, cy + 4, midSteel, 5, 2);
    } else {
      if (phase === 0) px(ctx, cx - 1, cy - 14, lightSteel, 3, 8);
      else if (isStrike) {
        px(ctx, cx + 9, cy - 6, trail, 4, 3);
        px(ctx, cx + 10, cy - 2, blade, 5, 4);
        px(ctx, cx + 6, cy + 3, blade, 5, 3);
      } else px(ctx, cx + 4, cy + 4, midSteel, 5, 2);
    }
  } else {
    // Attack 3: Coiled heavy finisher -> powerful lunging thrust/cleave
    if (dir === 0) {
      if (phase === 0) {
        px(ctx, cx + 6, cy - 8, guardCol, 2, 3);
        px(ctx, cx + 6, cy - 14, lightSteel, 2, 6);
      } else if (isStrike) {
        px(ctx, cx - 9, cy + 7, trail, 18, 2);
        px(ctx, cx - 7, cy + 9, blade, 14, 3);
        px(ctx, cx - 2, cy + 12, '#ffffff', 4, 2);
      } else px(ctx, cx - 5, cy + 6, midSteel, 7, 2);
    } else if (dir === 1) {
      if (phase === 0) px(ctx, cx + 6, cy - 2, guardCol, 2, 6);
      else if (isStrike) {
        px(ctx, cx - 9, cy - 13, trail, 18, 2);
        px(ctx, cx - 7, cy - 16, blade, 14, 3);
      } else px(ctx, cx - 5, cy - 11, midSteel, 7, 2);
    } else if (dir === 2) {
      if (phase === 0) px(ctx, cx + 4, cy - 4, lightSteel, 5, 2);
      else if (isStrike) {
        px(ctx, cx - 16, cy - 1, blade, 13, 3);
        px(ctx, cx - 17, cy - 5, trail, 4, 11);
      } else px(ctx, cx - 12, cy + 2, midSteel, 7, 2);
    } else {
      if (phase === 0) px(ctx, cx - 9, cy - 4, lightSteel, 5, 2);
      else if (isStrike) {
        px(ctx, cx + 3, cy - 1, blade, 13, 3);
        px(ctx, cx + 13, cy - 5, trail, 4, 11);
      } else px(ctx, cx + 5, cy + 2, midSteel, 7, 2);
    }
  }
}

// 4-direction animated NPCs: 24x28 frames, 4 rows (down, up, left, right) x 4 cols (idle, stepL, stepR, sit)
function generateNPCSheets(scene) {
  const configs = [
    { key: 'npc_blacksmith', tunic: '#6b3e26', apron: '#3b3538', hair: '#4a2c1d', hat: null, beard: true },
    { key: 'npc_villager', tunic: '#4d7c47', apron: '#d4b483', hair: '#8c532b', hat: 'straw', beard: false },
    { key: 'npc_guard', tunic: '#3b5b8c', apron: '#9fb3c8', hair: '#2e2624', hat: 'helm', beard: false },
    { key: 'npc_innkeeper', tunic: '#8c3b3b', apron: '#e8d7b7', hair: '#593622', hat: null, beard: true },
    { key: 'npc_merchant', tunic: '#94622a', apron: '#e6c26e', hair: '#3b2416', hat: 'feather', beard: false },
    { key: 'npc_patron', tunic: '#4d5c78', apron: '#8c755b', hair: '#694426', hat: null, beard: false },
    { key: 'npc_elder', tunic: '#6c497a', apron: '#c7b8d6', hair: '#d9e2ec', hat: 'hood', beard: false },
    { key: 'npc_baker', tunic: '#b57b33', apron: '#f5efe6', hair: '#7d4d30', hat: 'chef', beard: false },
  ];

  const fw = 24;
  const fh = 28;
  const cols = 4;
  const rows = 4;

  for (const cfg of configs) {
    const { canvas, ctx } = createCanvas(fw * cols, fh * rows);

    for (let dir = 0; dir < rows; dir++) {
      for (let col = 0; col < cols; col++) {
        const ox = col * fw;
        const oy = dir * fh;
        const isSit = col === 3;
        const step = col === 1 ? -1 : col === 2 ? 1 : 0;
        const bob = isSit ? 3 : col === 1 || col === 2 ? -1 : 0;

        // Shadow
        px(ctx, ox + 6, oy + 23, 'rgba(0,0,0,0.28)', 12, 3);

        // Boots
        if (isSit) {
          px(ctx, ox + 8, oy + 20, PAL.outline, 8, 3);
        } else {
          px(ctx, ox + 8, oy + 20 + (step > 0 ? -1 : 0), PAL.outline, 3, 4);
          px(ctx, ox + 13, oy + 20 + (step < 0 ? -1 : 0), PAL.outline, 3, 4);
        }

        // Body
        px(ctx, ox + 7, oy + 12 + bob, PAL.outline, 10, 9);
        px(ctx, ox + 8, oy + 13 + bob, cfg.tunic, 8, 7);
        if (dir !== 1) {
          px(ctx, ox + 9, oy + 14 + bob, cfg.apron, 6, 6);
        }

        // Head
        px(ctx, ox + 7, oy + 4 + bob, PAL.outline, 10, 9);
        px(ctx, ox + 8, oy + 5 + bob, dir === 1 ? cfg.hair : PAL.skin, 8, 7);

        // Eyes by direction
        if (dir === 0) {
          px(ctx, ox + 9, oy + 8 + bob, PAL.outline, 1, 2);
          px(ctx, ox + 14, oy + 8 + bob, PAL.outline, 1, 2);
          if (cfg.beard) px(ctx, ox + 8, oy + 10 + bob, cfg.hair, 8, 3);
        } else if (dir === 2) {
          px(ctx, ox + 9, oy + 8 + bob, PAL.outline, 1, 2);
          px(ctx, ox + 13, oy + 5 + bob, cfg.hair, 3, 6);
        } else if (dir === 3) {
          px(ctx, ox + 14, oy + 8 + bob, PAL.outline, 1, 2);
          px(ctx, ox + 8, oy + 5 + bob, cfg.hair, 3, 6);
        }

        // Hats / Hair
        if (cfg.hat === 'helm') {
          px(ctx, ox + 7, oy + 2 + bob, PAL.outline, 10, 5);
          px(ctx, ox + 8, oy + 3 + bob, PAL.steelMid, 8, 3);
          px(ctx, ox + 11, oy + 1 + bob, PAL.capeRed, 2, 2);
        } else if (cfg.hat === 'straw') {
          px(ctx, ox + 5, oy + 4 + bob, PAL.outline, 14, 3);
          px(ctx, ox + 6, oy + 5 + bob, '#e8c468', 12, 1);
          px(ctx, ox + 8, oy + 2 + bob, '#d4a64a', 8, 3);
        } else if (cfg.hat === 'feather') {
          px(ctx, ox + 6, oy + 3 + bob, PAL.outline, 12, 3);
          px(ctx, ox + 7, oy + 4 + bob, '#4f76ad', 10, 2);
          px(ctx, ox + 15, oy + 1 + bob, '#f0b429', 2, 3);
        } else if (cfg.hat === 'chef') {
          px(ctx, ox + 7, oy + 1 + bob, PAL.outline, 10, 5);
          px(ctx, ox + 8, oy + 2 + bob, '#ffffff', 8, 3);
        } else if (cfg.hat === 'hood') {
          px(ctx, ox + 6, oy + 3 + bob, PAL.outline, 12, 4);
          px(ctx, ox + 7, oy + 4 + bob, PAL.roofPurple, 10, 2);
        } else {
          px(ctx, ox + 8, oy + 4 + bob, cfg.hair, 8, 3);
        }
      }
    }

    scene.textures.addCanvas(cfg.key, canvas);
    const tex = scene.textures.get(cfg.key);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tex.add(r * cols + c, 0, c * fw, r * fh, fw, fh);
      }
    }
  }
}

// Chickens, Cats, Dogs (16x16, 2 frames)
function generateAnimals(scene) {
  // Chicken
  {
    const { canvas, ctx } = createCanvas(32, 16);
    for (let f = 0; f < 2; f++) {
      const ox = f * 16;
      const dy = f === 1 ? 1 : 0;
      px(ctx, ox + 5, 12, 'rgba(0,0,0,0.25)', 6, 2);
      px(ctx, ox + 4, 6 + dy, PAL.outline, 8, 6);
      px(ctx, ox + 5, 7 + dy, '#ffffff', 6, 4);
      px(ctx, ox + 9, 4 + dy, PAL.outline, 4, 4);
      px(ctx, ox + 10, 5 + dy, '#ffffff', 2, 2);
      px(ctx, ox + 10, 3 + dy, '#d93848', 2, 2);
      px(ctx, ox + 13, 6 + dy, '#f0b429', 2, 1);
      px(ctx, ox + 6, 12, '#f0b429', 1, 2);
      px(ctx, ox + 9, 12, '#f0b429', 1, 2);
    }

    scene.textures.addCanvas('animal_chicken', canvas);
    const t = scene.textures.get('animal_chicken');
    t.add(0, 0, 0, 0, 16, 16);
    t.add(1, 0, 16, 0, 16, 16);
  }

  // Cat
  {
    const { canvas, ctx } = createCanvas(32, 16);
    for (let f = 0; f < 2; f++) {
      const ox = f * 16;
      const dy = f === 1 ? -1 : 0;
      px(ctx, ox + 4, 12, 'rgba(0,0,0,0.25)', 8, 2);
      px(ctx, ox + 4, 7 + dy, PAL.outline, 8, 6);
      px(ctx, ox + 5, 8 + dy, '#e89643', 6, 4);
      px(ctx, ox + 5, 4 + dy, PAL.outline, 6, 4);
      px(ctx, ox + 6, 5 + dy, '#f5b362', 4, 3);
      px(ctx, ox + 5, 3 + dy, '#e89643', 2, 2);
      px(ctx, ox + 9, 3 + dy, '#e89643', 2, 2);
      px(ctx, ox + 12, 7 + (f === 1 ? -2 : 0), '#e89643', 2, 3);
    }

    scene.textures.addCanvas('animal_cat', canvas);
    const t = scene.textures.get('animal_cat');
    t.add(0, 0, 0, 0, 16, 16);
    t.add(1, 0, 16, 0, 16, 16);
  }

  // Dog
  {
    const { canvas, ctx } = createCanvas(32, 16);
    for (let f = 0; f < 2; f++) {
      const ox = f * 16;
      const dy = f === 1 ? -1 : 0;
      px(ctx, ox + 3, 12, 'rgba(0,0,0,0.25)', 10, 2);
      px(ctx, ox + 4, 7 + dy, PAL.outline, 9, 6);
      px(ctx, ox + 5, 8 + dy, PAL.woodLight, 7, 4);
      px(ctx, ox + 9, 4 + dy, PAL.outline, 5, 5);
      px(ctx, ox + 10, 5 + dy, PAL.woodLight, 3, 3);
      px(ctx, ox + 9, 4 + dy, PAL.woodDark, 2, 3);
      px(ctx, ox + 2, 7 + dy, PAL.woodMid, 2, 2);
      px(ctx, ox + 5, 12, PAL.woodDark, 2, 2);
      px(ctx, ox + 10, 12, PAL.woodDark, 2, 2);
    }

    scene.textures.addCanvas('animal_dog', canvas);
    const t = scene.textures.get('animal_dog');
    t.add(0, 0, 0, 0, 16, 16);
    t.add(1, 0, 16, 0, 16, 16);
  }
}

function generateAnimatedProps(scene) {
  // Stone Fountain
  {
    const fw = 48;
    const fh = 48;
    const { canvas, ctx } = createCanvas(fw * 3, fh);

    for (let f = 0; f < 3; f++) {
      const ox = f * fw;

      px(ctx, ox + 6, 38, 'rgba(0,0,0,0.3)', 36, 6);
      px(ctx, ox + 6, 20, PAL.outline, 36, 20);
      px(ctx, ox + 8, 22, PAL.stoneBase, 32, 16);
      px(ctx, ox + 10, 23, PAL.waterBase, 28, 10);
      px(ctx, ox + 20, 10, PAL.outline, 8, 18);
      px(ctx, ox + 21, 11, PAL.stoneLight, 6, 16);

      const shift = f * 2;

      px(ctx, ox + 17 - f, 12 + f, PAL.waterLight, 3, 10);
      px(ctx, ox + 28 + f, 12 + f, PAL.waterLight, 3, 10);
      px(ctx, ox + 21, 6 + (f % 2), '#b8e6ff', 6, 4);
      px(ctx, ox + 12 + shift, 26, '#d9f2ff', 5, 1);
      px(ctx, ox + 30 - shift, 29, '#d9f2ff', 5, 1);
    }

    scene.textures.addCanvas('fountain', canvas);
    const t = scene.textures.get('fountain');

    for (let i = 0; i < 3; i++) {
      t.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  // Fireplace
  {
    const fw = 32;
    const fh = 36;
    const { canvas, ctx } = createCanvas(fw * 3, fh);

    for (let f = 0; f < 3; f++) {
      const ox = f * fw;

      px(ctx, ox + 2, 2, PAL.outline, 28, 32);
      px(ctx, ox + 3, 3, PAL.stoneDark, 26, 30);
      px(ctx, ox + 4, 4, PAL.stoneBase, 24, 6);
      px(ctx, ox + 1, 12, PAL.woodDark, 30, 4);
      px(ctx, ox + 7, 17, '#1a1012', 18, 16);
      px(ctx, ox + 9, 29, PAL.woodMid, 14, 3);

      const h1 = 7 + (f === 1 ? 3 : f === 2 ? 1 : 0);
      const h2 = 5 + (f === 2 ? 3 : f === 0 ? 2 : 0);

      px(ctx, ox + 10, 29 - h1, '#e85d2a', 12, h1);
      px(ctx, ox + 12, 29 - h2, '#f5a623', 8, h2);
      px(ctx, ox + 14, 26 - (f % 2), '#fff3b0', 4, 4);
    }

    scene.textures.addCanvas('fireplace', canvas);
    const t = scene.textures.get('fireplace');

    for (let i = 0; i < 3; i++) {
      t.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  // Blacksmith Forge
  {
    const fw = 32;
    const fh = 32;
    const { canvas, ctx } = createCanvas(fw * 3, fh);

    for (let f = 0; f < 3; f++) {
      const ox = f * fw;

      px(ctx, ox + 2, 4, PAL.outline, 28, 26);
      px(ctx, ox + 3, 5, PAL.stoneDark, 26, 24);
      px(ctx, ox + 5, 6, PAL.stoneBase, 22, 8);
      px(ctx, ox + 7, 15, '#1e1414', 18, 12);
      px(ctx, ox + 8, 22, '#cf3e21', 16, 4);
      px(ctx, ox + 10 + f, 19 - f, '#ffaa33', 10, 4);
      px(ctx, ox + 13, 17 - (f % 2) * 2, '#fff099', 4, 3);
    }

    scene.textures.addCanvas('forge', canvas);
    const t = scene.textures.get('forge');

    for (let i = 0; i < 3; i++) {
      t.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  // Wall Torch
  {
    const fw = 16;
    const fh = 24;
    const { canvas, ctx } = createCanvas(fw * 3, fh);

    for (let f = 0; f < 3; f++) {
      const ox = f * fw;

      px(ctx, ox + 6, 10, PAL.outline, 4, 10);
      px(ctx, ox + 7, 11, PAL.woodMid, 2, 8);
      px(ctx, ox + 5, 9, PAL.steelDark, 6, 2);
      px(ctx, ox + 6, 5 - (f % 2), '#e85d2a', 4, 5);
      px(ctx, ox + 7, 4 + (f === 1 ? -1 : 0), '#ffd470', 2, 4);
    }

    scene.textures.addCanvas('torch_wall', canvas);
    const t = scene.textures.get('torch_wall');

    for (let i = 0; i < 3; i++) {
      t.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  // Royal Castle Banner (3-frame waving animation)
  {
    const fw = 16;
    const fh = 28;
    const { canvas, ctx } = createCanvas(fw * 3, fh);

    for (let f = 0; f < 3; f++) {
      const ox = f * fw;
      const wave = f === 1 ? 1 : f === 2 ? -1 : 0;

      // Ground shadow & stone/iron pedestal
      px(ctx, ox + 4, 24, 'rgba(0,0,0,0.28)', 8, 3);
      px(ctx, ox + 5, 21, PAL.outline, 6, 5);
      px(ctx, ox + 6, 22, PAL.stoneDark, 4, 3);
      px(ctx, ox + 6, 22, PAL.stoneLight, 4, 1);

      // Flagpole & golden spear finial
      px(ctx, ox + 4, 4, PAL.outline, 3, 19);
      px(ctx, ox + 5, 5, PAL.woodMid, 1, 17);
      px(ctx, ox + 4, 1, PAL.outline, 3, 4);
      px(ctx, ox + 5, 2, PAL.gold, 1, 2);
      px(ctx, ox + 4, 3, PAL.goldDark, 3, 1);

      // Waving crimson & gold royal banner
      px(ctx, ox + 6, 5, PAL.outline, 8, 13);
      px(ctx, ox + 7, 6, PAL.capeRed, 6, 10);
      px(ctx, ox + 7 + Math.max(0, wave), 15, PAL.capeDark, 5, 2);
      px(ctx, ox + 12 + wave, 7, PAL.roofRedLight, 1, 8);

      // Gold trim & central royal emblem
      px(ctx, ox + 7, 6, PAL.gold, 6, 1);
      px(ctx, ox + 7, 15, PAL.goldDark, 5, 1);
      px(ctx, ox + 9 + (wave > 0 ? 1 : 0), 9, PAL.gold, 2, 3);
      px(ctx, ox + 8 + (wave > 0 ? 1 : 0), 10, '#fff099', 1, 1);
    }

    scene.textures.addCanvas('castle_banner', canvas);
    const t = scene.textures.get('castle_banner');

    for (let i = 0; i < 3; i++) {
      t.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  // Outdoor Torch Stand / Brazier (3-frame flame animation)
  {
    const fw = 16;
    const fh = 28;
    const { canvas, ctx } = createCanvas(fw * 3, fh);

    for (let f = 0; f < 3; f++) {
      const ox = f * fw;

      // Ground shadow & iron pedestal
      px(ctx, ox + 4, 24, 'rgba(0,0,0,0.3)', 8, 3);
      px(ctx, ox + 5, 21, PAL.outline, 6, 4);
      px(ctx, ox + 6, 22, PAL.steelDark, 4, 2);
      px(ctx, ox + 6, 13, PAL.outline, 4, 9);
      px(ctx, ox + 7, 13, PAL.steelMid, 2, 8);

      // Iron brazier basket
      px(ctx, ox + 4, 9, PAL.outline, 8, 5);
      px(ctx, ox + 5, 10, PAL.steelDark, 6, 3);
      px(ctx, ox + 5, 10, '#cf3e21', 6, 1);

      // Animated flame
      const hShift = f === 1 ? -1 : f === 2 ? 1 : 0;
      px(ctx, ox + 5, 5 + Math.min(0, hShift), '#e85d2a', 6, 5);
      px(ctx, ox + 6, 4 + hShift, '#f5a623', 4, 5);
      px(ctx, ox + 7, 5 + (f % 2), '#fff3b0', 2, 3);
    }

    scene.textures.addCanvas('torch_stand', canvas);
    const t = scene.textures.get('torch_stand');

    for (let i = 0; i < 3; i++) {
      t.add(i, 0, i * fw, 0, fw, fh);
    }
  }
}

function generatePropsAndBuildings(scene) {
  // Mature oak
  {
    const { canvas, ctx } = createCanvas(40, 52);

    px(ctx, 8, 46, 'rgba(0,0,0,0.30)', 24, 4);
    px(ctx, 16, 29, PAL.outline, 9, 18);
    px(ctx, 17, 30, PAL.woodDark, 7, 16);
    px(ctx, 19, 31, PAL.woodMid, 3, 13);
    px(ctx, 12, 39, PAL.woodDark, 5, 3);
    px(ctx, 23, 40, PAL.woodDark, 5, 3);

    px(ctx, 7, 17, PAL.outline, 26, 21);
    px(ctx, 3, 21, PAL.outline, 34, 12);
    px(ctx, 10, 8, PAL.outline, 20, 17);
    px(ctx, 13, 5, PAL.outline, 14, 13);

    px(ctx, 8, 18, '#2c5e2e', 24, 18);
    px(ctx, 5, 22, '#356d32', 30, 10);
    px(ctx, 11, 9, '#41803c', 18, 17);
    px(ctx, 14, 6, '#559447', 12, 11);
    px(ctx, 10, 19, '#63a84f', 10, 7);
    px(ctx, 22, 21, '#4b8b3e', 9, 7);
    px(ctx, 15, 11, '#88c967', 8, 4);
    px(ctx, 5, 26, '#487d38', 7, 4);
    px(ctx, 27, 27, '#2c5e2e', 5, 4);

    const leafDots = [
      [10, 15], [13, 18], [18, 13], [24, 16], [29, 21],
      [8, 25], [16, 24], [22, 28], [31, 25], [14, 31], [25, 12]
    ];

    for (const [x, y] of leafDots) {
      px(ctx, x, y, '#9bd16a', 2, 1);
    }

    px(ctx, 6, 30, '#315f2d', 2, 2);
    px(ctx, 32, 19, '#315f2d', 2, 2);

    scene.textures.addCanvas('tree', canvas);
  }

  // Pine
  {
    const { canvas, ctx } = createCanvas(40, 52);

    px(ctx, 9, 46, 'rgba(0,0,0,0.30)', 22, 4);
    px(ctx, 17, 33, PAL.outline, 7, 15);
    px(ctx, 18, 34, PAL.woodDark, 5, 13);

    for (let layer = 0; layer < 4; layer++) {
      const top = 5 + layer * 8;

      for (let row = 0; row < 15; row++) {
        const half = Math.max(2, 5 + row * 0.78 - layer * 1.1);
        const left = Math.round(20 - half);
        const width = Math.round(half * 2);
        const y = top + row;

        px(ctx, left - 1, y, PAL.outline, width + 2, 1);
        px(ctx, left, y, layer % 2 ? '#28552e' : '#2f6533', width, 1);

        if (row % 4 === 1) {
          px(ctx, left + 2, y, '#4b8b43', Math.max(1, width - 5), 1);
        }

        if (row % 5 === 2) {
          px(ctx, left + 4, y, '#77b65a', 3, 1);
        }
      }

      px(ctx, 20 - 4 - layer, top + 14, '#234a2a', 8 + layer * 2, 2);
    }

    scene.textures.addCanvas('tree_pine', canvas);
  }

  // Birch
  {
    const { canvas, ctx } = createCanvas(40, 52);

    px(ctx, 8, 46, 'rgba(0,0,0,0.27)', 24, 4);
    px(ctx, 17, 26, PAL.outline, 8, 21);
    px(ctx, 18, 27, '#e6dfc8', 6, 19);
    px(ctx, 19, 30, '#a89b81', 2, 2);
    px(ctx, 18, 37, '#8e826f', 2, 2);
    px(ctx, 6, 14, PAL.outline, 28, 24);
    px(ctx, 9, 9, PAL.outline, 22, 28);
    px(ctx, 7, 17, '#6d9b4c', 26, 17);
    px(ctx, 11, 11, '#8dbb5b', 18, 18);
    px(ctx, 14, 8, '#a6cb6b', 12, 12);
    px(ctx, 10, 20, '#b6d477', 5, 3);
    px(ctx, 25, 16, '#c4d980', 4, 3);
    px(ctx, 29, 26, '#4e843e', 3, 3);

    scene.textures.addCanvas('tree_birch', canvas);
  }

  // Apple tree
  {
    const { canvas, ctx } = createCanvas(40, 52);

    px(ctx, 8, 46, 'rgba(0,0,0,0.29)', 24, 4);
    px(ctx, 16, 29, PAL.outline, 9, 18);
    px(ctx, 17, 30, PAL.woodDark, 7, 16);
    px(ctx, 7, 15, PAL.outline, 26, 23);
    px(ctx, 3, 21, PAL.outline, 34, 13);
    px(ctx, 11, 8, PAL.outline, 18, 19);
    px(ctx, 8, 16, '#2f6634', 24, 20);
    px(ctx, 5, 22, '#3f7c39', 30, 10);
    px(ctx, 12, 10, '#5b9946', 16, 16);
    px(ctx, 15, 9, '#83bd58', 10, 8);

    for (const [x, y] of [[10, 23], [26, 19], [19, 29], [29, 27]]) {
      px(ctx, x, y, '#9e2934', 4, 4);
      px(ctx, x + 1, y, '#e45a4b', 2, 2);
      px(ctx, x + 2, y - 1, '#5a7837', 1, 1);
    }

    scene.textures.addCanvas('tree_apple', canvas);
  }

  // Autumn tree
  {
    const { canvas, ctx } = createCanvas(40, 52);

    px(ctx, 8, 46, 'rgba(0,0,0,0.29)', 24, 4);
    px(ctx, 16, 29, PAL.outline, 9, 18);
    px(ctx, 17, 30, '#68402a', 7, 16);
    px(ctx, 7, 16, PAL.outline, 26, 22);
    px(ctx, 3, 22, PAL.outline, 34, 12);
    px(ctx, 11, 8, PAL.outline, 18, 19);
    px(ctx, 8, 17, '#9b4d2d', 24, 18);
    px(ctx, 5, 23, '#b96732', 30, 10);
    px(ctx, 12, 11, '#c77b36', 16, 15);
    px(ctx, 15, 8, '#e0a64b', 10, 9);
    px(ctx, 10, 20, '#efc36a', 5, 3);
    px(ctx, 25, 17, '#e9b95a', 4, 3);
    px(ctx, 28, 27, '#7b3d2a', 4, 3);

    scene.textures.addCanvas('tree_autumn', canvas);
  }

  // Distinct medieval houses
  const houseTypes = [
    {
      key: 'house_blacksmith', style: 'blacksmith',
      roof: '#873b35', roofL: '#bd5a48', roofD: '#572a29',
      wall: '#cbbda2', trim: '#593622', accent: '#9b4d3a'
    },
    {
      key: 'house_tavern', style: 'tavern',
      roof: '#98652d', roofL: '#d8a04b', roofD: '#65401f',
      wall: '#e2c99d', trim: '#633c25', accent: '#b33d36'
    },
    {
      key: 'house_cottage', style: 'cottage',
      roof: '#365987', roofL: '#648bc0', roofD: '#233c63',
      wall: '#e8d9b9', trim: '#5e3d2a', accent: '#7b9b61'
    },
    {
      key: 'house_player', style: 'player',
      roof: '#356b40', roofL: '#64a263', roofD: '#21492d',
      wall: '#eadabb', trim: '#5b3927', accent: '#d7a84b'
    },
    {
      key: 'house_elder', style: 'elder',
      roof: '#624675', roofL: '#9b76a7', roofD: '#3d2a4d',
      wall: '#d9c8d1', trim: '#503343', accent: '#91a95a'
    }
  ];

  for (const h of houseTypes) {
    const { canvas, ctx } = createCanvas(64, 64);

    px(ctx, 3, 58, 'rgba(0,0,0,0.30)', 58, 5);
    px(ctx, 5, 27, PAL.outline, 54, 34);
    px(ctx, 7, 29, h.wall, 50, 28);
    px(ctx, 7, 52, '#77716a', 50, 8);

    for (let sx = 8; sx < 56; sx += 10) {
      px(ctx, sx, 54, '#aaa095', 7, 1);
      px(ctx, sx + 3, 57, '#514b4a', 4, 1);
    }

    px(ctx, 7, 29, h.trim, 3, 24);
    px(ctx, 54, 29, h.trim, 3, 24);
    px(ctx, 7, 29, h.trim, 50, 3);
    px(ctx, 30, 30, h.trim, 3, 22);
    px(ctx, 10, 49, '#a88e6e', 44, 2);

    for (let y = 0; y < 27; y++) {
      const inset = Math.max(0, 15 - Math.floor(y * 0.58));
      const roofWidth = 64 - inset * 2;

      px(ctx, inset, 3 + y, PAL.outline, roofWidth, 1);

      if (y > 0 && y < 25) {
        const color = y % 5 === 0 ? h.roofD : y % 3 === 0 ? h.roofL : h.roof;

        px(ctx, inset + 2, 3 + y, color, roofWidth - 4, 1);

        if (y % 4 === 1) {
          px(ctx, inset + 8, 3 + y, h.roofD, 5, 1);
          px(ctx, inset + 29, 3 + y, h.roofL, 6, 1);
        }
      }
    }

    px(ctx, 1, 28, PAL.outline, 62, 3);
    px(ctx, 2, 29, h.roofD, 60, 2);
    px(ctx, 5, 31, h.roofL, 54, 1);

    const windowXs = h.style === 'tavern' ? [12, 44] : h.style === 'elder' ? [12, 44] : [13, 43];

    for (const wx of windowXs) {
      px(ctx, wx - 1, 36, PAL.outline, 10, 11);
      px(ctx, wx, 37, '#d59b48', 8, 9);
      px(ctx, wx + 1, 38, '#ffda79', 6, 7);
      px(ctx, wx + 3, 38, h.trim, 2, 7);
      px(ctx, wx + 1, 41, h.trim, 6, 2);
      px(ctx, wx - 1, 47, h.trim, 10, 2);
    }

    const doorX = h.style === 'cottage' ? 27 : h.style === 'elder' ? 25 : 26;

    px(ctx, doorX - 1, 39, PAL.outline, 14, 20);
    px(ctx, doorX, 40, '#5d3928', 12, 18);
    px(ctx, doorX + 1, 41, h.style === 'tavern' ? '#a96638' : '#895536', 10, 16);
    px(ctx, doorX + 9, 49, '#f2c55d', 2, 2);
    px(ctx, doorX - 3, 58, '#b7a18a', 18, 2);

    const chimneyX = h.style === 'blacksmith' ? 8 : h.style === 'tavern' ? 47 : h.style === 'elder' ? 9 : 46;

    px(ctx, chimneyX, 1, PAL.outline, 9, 16);
    px(ctx, chimneyX + 1, 2, '#776e67', 7, 13);
    px(ctx, chimneyX + 2, 3, '#a69b8d', 4, 11);
    px(ctx, chimneyX - 1, 1, '#4d4544', 11, 3);

    if (h.style === 'blacksmith') {
      px(ctx, 44, 32, PAL.outline, 13, 7);
      px(ctx, 45, 33, '#7a4931', 11, 5);
      px(ctx, 49, 34, '#c6ced4', 3, 2);
      px(ctx, 50, 32, '#d8e0e7', 2, 2);
      px(ctx, 11, 50, '#4d5961', 3, 4);
      px(ctx, 50, 50, '#4d5961', 3, 4);
    } else if (h.style === 'tavern') {
      px(ctx, 25, 31, PAL.outline, 16, 9);
      px(ctx, 26, 32, '#633b27', 14, 7);
      px(ctx, 30, 33, '#e4b653', 6, 3);
      px(ctx, 31, 36, '#e4b653', 4, 1);
      px(ctx, 32, 37, '#e4b653', 2, 1);
      px(ctx, 25, 10, PAL.outline, 14, 12);
      px(ctx, 27, 12, '#dcae61', 10, 8);
      px(ctx, 31, 12, h.trim, 2, 8);
    } else if (h.style === 'cottage') {
      px(ctx, 24, 7, PAL.outline, 16, 14);
      px(ctx, 26, 9, '#a9c6dc', 12, 10);
      px(ctx, 31, 9, h.trim, 2, 10);
      px(ctx, 25, 46, '#6c543b', 14, 3);
      px(ctx, 27, 44, '#d77b81', 3, 2);
      px(ctx, 34, 44, '#e9ca68', 3, 2);
    } else if (h.style === 'player') {
      px(ctx, 21, 35, h.roofD, 22, 3);
      px(ctx, 22, 36, h.roofL, 20, 2);
      px(ctx, 22, 37, h.trim, 2, 16);
      px(ctx, 42, 37, h.trim, 2, 16);
      px(ctx, 28, 4, '#9acb78', 8, 2);
      px(ctx, 12, 47, '#65452f', 12, 3);
      px(ctx, 14, 44, '#e57f92', 3, 3);
      px(ctx, 20, 44, '#f1cf6b', 3, 3);
    } else if (h.style === 'elder') {
      px(ctx, 20, 31, PAL.outline, 24, 5);
      px(ctx, 22, 32, '#75513e', 20, 3);
      px(ctx, 24, 33, '#78a65a', 3, 3);
      px(ctx, 31, 33, '#b5a25b', 3, 3);
      px(ctx, 38, 33, '#78a65a', 3, 3);
      px(ctx, 30, 5, '#d5b9de', 4, 4);
      px(ctx, 31, 6, '#f1d889', 2, 2);
    }

    px(ctx, 7, 30, 'rgba(0,0,0,0.22)', 50, 2);
    scene.textures.addCanvas(h.key, canvas);
  }

  // Small forest stones
  {
    const { canvas, ctx } = createCanvas(20, 16);
    px(ctx, 3, 12, 'rgba(0,0,0,0.25)', 14, 3);
    px(ctx, 4, 6, PAL.outline, 12, 8);
    px(ctx, 6, 3, PAL.outline, 8, 8);
    px(ctx, 5, 7, '#777b78', 10, 6);
    px(ctx, 7, 4, '#a7aaa2', 6, 5);
    px(ctx, 8, 5, '#c1c0b0', 3, 2);
    scene.textures.addCanvas('rock_small', canvas);
  }

  // Mushroom group
  {
    const { canvas, ctx } = createCanvas(20, 16);
    px(ctx, 2, 13, 'rgba(0,0,0,0.22)', 16, 2);
    px(ctx, 5, 9, '#e9d8bb', 3, 5);
    px(ctx, 4, 6, PAL.outline, 5, 4);
    px(ctx, 5, 7, '#b94b43', 3, 2);
    px(ctx, 12, 10, '#eadbbd', 3, 4);
    px(ctx, 10, 7, PAL.outline, 7, 4);
    px(ctx, 11, 8, '#d9a75a', 5, 2);
    px(ctx, 6, 7, '#f4e4c7', 1, 1);
    scene.textures.addCanvas('mushroom_cluster', canvas);
  }

  // Flower patch
  {
    const { canvas, ctx } = createCanvas(24, 18);

    px(ctx, 3, 14, 'rgba(0,0,0,0.18)', 18, 2);
    px(ctx, 4, 8, '#356c36', 2, 6);
    px(ctx, 11, 6, '#356c36', 2, 8);
    px(ctx, 18, 9, '#356c36', 2, 5);
    px(ctx, 2, 7, '#f0c963', 5, 4);
    px(ctx, 9, 3, '#d97891', 6, 5);
    px(ctx, 16, 6, '#f4e8ce', 6, 4);
    px(ctx, 3, 8, '#fff0a8', 2, 2);
    px(ctx, 11, 4, '#f5c2ce', 2, 2);
    px(ctx, 18, 7, '#ffffff', 2, 2);

    scene.textures.addCanvas('flower_patch', canvas);
  }

  // Hay bale
  {
    const { canvas, ctx } = createCanvas(24, 20);

    px(ctx, 3, 16, 'rgba(0,0,0,0.24)', 18, 3);
    px(ctx, 3, 7, PAL.outline, 18, 10);
    px(ctx, 4, 8, '#c59a4a', 16, 8);
    px(ctx, 6, 6, '#e0bd69', 12, 3);
    px(ctx, 7, 9, '#efd17d', 2, 6);
    px(ctx, 15, 9, '#9e743b', 2, 6);

    scene.textures.addCanvas('hay_bale', canvas);
  }

  // Woodpile
  {
    const { canvas, ctx } = createCanvas(28, 18);

    px(ctx, 3, 15, 'rgba(0,0,0,0.25)', 22, 2);

    for (let i = 0; i < 4; i++) {
      const y = 5 + i * 2;
      px(ctx, 4, y, PAL.outline, 20, 3);
      px(ctx, 5, y + 1, i % 2 ? '#8a5937' : '#a46b43', 18, 1);
    }

    px(ctx, 8, 4, '#c28a55', 2, 1);
    px(ctx, 19, 11, '#d0a06a', 2, 1);

    scene.textures.addCanvas('woodpile', canvas);
  }

  // Well
  {
    const { canvas, ctx } = createCanvas(24, 24);

    px(ctx, 3, 18, 'rgba(0,0,0,0.3)', 18, 4);
    px(ctx, 4, 10, PAL.outline, 16, 10);
    px(ctx, 5, 11, PAL.stoneBase, 14, 8);
    px(ctx, 6, 11, PAL.waterBase, 12, 3);
    px(ctx, 5, 3, PAL.woodDark, 2, 10);
    px(ctx, 17, 3, PAL.woodDark, 2, 10);
    px(ctx, 3, 1, PAL.roofBlue, 18, 4);

    scene.textures.addCanvas('well', canvas);
  }

  // Barrel
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 3, 3, PAL.outline, 10, 12);
    px(ctx, 4, 4, PAL.woodMid, 8, 10);
    px(ctx, 4, 6, PAL.steelDark, 8, 2);
    px(ctx, 4, 11, PAL.steelDark, 8, 2);

    scene.textures.addCanvas('barrel', canvas);
  }

  // Wooden Crate
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 2, 3, PAL.outline, 12, 11);
    px(ctx, 3, 4, PAL.woodLight, 10, 9);
    px(ctx, 4, 5, PAL.woodMid, 8, 7);
    px(ctx, 3, 8, PAL.woodDark, 10, 1);

    scene.textures.addCanvas('crate', canvas);
  }

  // Wooden Cart
  {
    const { canvas, ctx } = createCanvas(40, 24);

    px(ctx, 4, 19, 'rgba(0,0,0,0.28)', 32, 4);
    px(ctx, 6, 6, PAL.outline, 26, 12);
    px(ctx, 7, 7, PAL.woodMid, 24, 10);
    px(ctx, 9, 5, '#e8b856', 8, 4);
    px(ctx, 19, 5, '#c98842', 9, 4);
    px(ctx, 32, 11, PAL.woodDark, 6, 2);
    px(ctx, 8, 15, PAL.outline, 7, 7);
    px(ctx, 9, 16, PAL.woodDark, 5, 5);
    px(ctx, 23, 15, PAL.outline, 7, 7);
    px(ctx, 24, 16, PAL.woodDark, 5, 5);

    scene.textures.addCanvas('cart', canvas);
  }

  // Bush
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 2, 5, PAL.outline, 12, 9);
    px(ctx, 3, 6, PAL.leafDark, 10, 7);
    px(ctx, 4, 5, PAL.leafMid, 8, 5);
    px(ctx, 6, 7, '#f2798f', 2, 2);
    px(ctx, 10, 8, '#f7e26b', 2, 2);

    scene.textures.addCanvas('bush', canvas);
  }

  // Training Dummy
  {
    const { canvas, ctx } = createCanvas(20, 28);

    px(ctx, 6, 23, 'rgba(0,0,0,0.28)', 8, 3);
    px(ctx, 8, 16, PAL.outline, 4, 9);
    px(ctx, 9, 17, PAL.woodDark, 2, 7);
    px(ctx, 4, 10, PAL.outline, 12, 4);
    px(ctx, 5, 11, PAL.woodLight, 10, 2);
    px(ctx, 6, 7, PAL.outline, 8, 10);
    px(ctx, 7, 8, '#d9b578', 6, 8);
    px(ctx, 7, 2, PAL.outline, 6, 6);
    px(ctx, 8, 3, '#e3c38d', 4, 4);

    scene.textures.addCanvas('dummy', canvas);
  }

  // Signpost
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 6, 8, PAL.outline, 4, 8);
    px(ctx, 7, 8, PAL.woodDark, 2, 7);
    px(ctx, 2, 2, PAL.outline, 12, 7);
    px(ctx, 3, 3, PAL.woodLight, 10, 5);

    scene.textures.addCanvas('signpost', canvas);
  }

  // Wooden Fence
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 1, 4, PAL.outline, 4, 11);
    px(ctx, 2, 5, PAL.woodMid, 2, 9);
    px(ctx, 11, 4, PAL.outline, 4, 11);
    px(ctx, 12, 5, PAL.woodMid, 2, 9);
    px(ctx, 0, 7, PAL.outline, 16, 3);
    px(ctx, 0, 8, PAL.woodLight, 16, 1);
    px(ctx, 0, 11, PAL.outline, 16, 3);
    px(ctx, 0, 12, PAL.woodLight, 16, 1);

    scene.textures.addCanvas('fence', canvas);
  }

  // Bench
  {
    const { canvas, ctx } = createCanvas(32, 16);

    px(ctx, 2, 12, 'rgba(0,0,0,0.28)', 28, 3);
    px(ctx, 2, 3, PAL.outline, 28, 10);
    px(ctx, 3, 4, PAL.woodMid, 26, 4);
    px(ctx, 3, 9, PAL.woodLight, 26, 3);
    px(ctx, 4, 12, PAL.woodDark, 3, 3);
    px(ctx, 25, 12, PAL.woodDark, 3, 3);

    scene.textures.addCanvas('bench', canvas);
  }

  // Market Stall
  {
    const { canvas, ctx } = createCanvas(48, 32);

    px(ctx, 2, 26, 'rgba(0,0,0,0.28)', 44, 4);
    px(ctx, 4, 16, PAL.outline, 40, 12);
    px(ctx, 5, 17, PAL.woodMid, 38, 10);
    px(ctx, 5, 17, PAL.woodHighlight, 38, 2);
    px(ctx, 9, 14, '#d93848', 4, 3);
    px(ctx, 15, 14, '#e8b856', 5, 3);
    px(ctx, 24, 14, '#6ca9d4', 4, 3);
    px(ctx, 32, 14, '#63a84f', 5, 3);

    for (let x = 2; x < 46; x += 6) {
      px(ctx, x, 2, PAL.outline, 6, 10);
      px(ctx, x + 1, 3, (x / 6) % 2 === 0 ? PAL.roofRed : PAL.wallCream, 4, 8);
    }

    scene.textures.addCanvas('market_stall', canvas);
  }

  // Street Lantern
  {
    const { canvas, ctx } = createCanvas(16, 28);

    px(ctx, 5, 24, 'rgba(0,0,0,0.3)', 6, 3);
    px(ctx, 6, 10, PAL.outline, 4, 16);
    px(ctx, 7, 11, PAL.steelDark, 2, 14);
    px(ctx, 4, 3, PAL.outline, 8, 9);
    px(ctx, 5, 4, '#ffd470', 6, 7);
    px(ctx, 6, 5, '#fff3b0', 4, 5);

    scene.textures.addCanvas('lantern', canvas);
  }

  // Royal Castle of Kral Ahmet Han Hazretleri (240x160)
  {
    const { canvas, ctx } = createCanvas(240, 160);

    const drawConicalTower = (tx, ty, tw, roofH, shaftH) => {
      const cx = tx + Math.floor(tw / 2);

      // Gold spire finial
      px(ctx, cx - 1, ty - 5, PAL.outline, 3, 6);
      px(ctx, cx, ty - 4, PAL.gold, 1, 4);
      px(ctx, cx - 2, ty - 2, PAL.goldDark, 5, 1);

      // Conical red tiled roof
      for (let r = 0; r < roofH; r++) {
        const half = Math.max(2, Math.floor((r / roofH) * (tw / 2 + 2)));
        const rw = half * 2;
        const rx = cx - half;
        px(ctx, rx - 1, ty + r, PAL.outline, rw + 2, 1);
        const roofCol = r % 5 === 0 ? PAL.roofRedDark : r % 3 === 0 ? PAL.roofRedLight : PAL.roofRed;
        px(ctx, rx, ty + r, roofCol, rw, 1);
        px(ctx, rx + 1, ty + r, PAL.roofRedLight, Math.max(1, Math.floor(half * 0.45)), 1);
      }

      // Roof eaves trim
      px(ctx, tx - 2, ty + roofH, PAL.outline, tw + 4, 3);
      px(ctx, tx - 1, ty + roofH + 1, PAL.roofRedDark, tw + 2, 1);

      // Stone parapet & crenellations
      const py = ty + roofH + 3;
      px(ctx, tx, py, PAL.outline, tw, 9);
      px(ctx, tx + 1, py + 1, PAL.stoneBase, tw - 2, 7);
      px(ctx, tx + 2, py + 1, PAL.stoneLight, Math.floor(tw * 0.45), 2);
      for (let mx = tx + 2; mx < tx + tw - 4; mx += 7) {
        px(ctx, mx, py - 2, PAL.outline, 5, 3);
        px(ctx, mx + 1, py - 1, PAL.stoneLight, 3, 2);
      }

      // 3D-shaded stone shaft
      const sy = py + 8;
      px(ctx, tx + 2, sy, PAL.outline, tw - 4, shaftH);
      px(ctx, tx + 3, sy + 1, PAL.stoneBase, tw - 6, shaftH - 2);
      px(ctx, tx + 4, sy + 1, PAL.stoneLight, Math.floor((tw - 8) * 0.38), shaftH - 3);
      px(ctx, tx + tw - 9, sy + 1, PAL.stoneDark, 6, shaftH - 2);

      // Stone brick accents
      for (let by = sy + 6; by < sy + shaftH - 8; by += 8) {
        px(ctx, tx + 5, by, PAL.stoneDark, 6, 1);
        px(ctx, tx + 13, by + 4, PAL.stoneLight, 5, 1);
      }

      // Arrow slits
      px(ctx, cx - 2, sy + 12, PAL.outline, 4, 9);
      px(ctx, cx - 1, sy + 13, '#1e1822', 2, 7);
      if (shaftH > 46) {
        px(ctx, cx - 2, sy + 32, PAL.outline, 4, 9);
        px(ctx, cx - 1, sy + 33, '#1e1822', 2, 7);
      }

      // Reinforced stone plinth base
      px(ctx, tx + 1, sy + shaftH - 8, PAL.outline, tw - 2, 8);
      px(ctx, tx + 2, sy + shaftH - 7, PAL.stoneDark, tw - 4, 6);
      px(ctx, tx + 3, sy + shaftH - 7, PAL.stoneBase, tw - 8, 2);
    };

    // Base ground shadow
    px(ctx, 8, 150, 'rgba(0,0,0,0.34)', 224, 9);

    // Rear defense towers (left & right)
    drawConicalTower(24, 10, 34, 24, 52);
    drawConicalTower(182, 10, 34, 24, 52);

    // Central Keep / Great Hall roof & upper wall
    px(ctx, 56, 18, PAL.outline, 128, 36);
    for (let y = 0; y < 34; y++) {
      const inset = Math.max(0, 18 - Math.floor(y * 0.55));
      const rw = 128 - inset * 2;
      px(ctx, 56 + inset, 18 + y, PAL.outline, rw, 1);
      const col = y % 5 === 0 ? PAL.roofRedDark : y % 3 === 0 ? PAL.roofRedLight : PAL.roofRed;
      px(ctx, 58 + inset, 19 + y, col, rw - 4, 1);
    }
    // Gold roof ridge & center finial
    px(ctx, 74, 18, PAL.goldDark, 92, 2);
    px(ctx, 118, 10, PAL.outline, 4, 9);
    px(ctx, 119, 11, PAL.gold, 2, 7);

    // Symmetrical Keep Chimneys (left & right flanks of Great Hall roof)
    for (const cx of [68, 163]) {
      px(ctx, cx, 13, PAL.outline, 9, 14);
      px(ctx, cx + 1, 14, PAL.stoneDark, 7, 12);
      px(ctx, cx + 2, 15, PAL.stoneBase, 4, 10);
      px(ctx, cx + 2, 15, PAL.stoneLight, 2, 4);
      px(ctx, cx - 1, 13, '#4d4544', 11, 3);
    }

    // Upper keep masonry wall
    px(ctx, 60, 52, PAL.outline, 120, 38);
    px(ctx, 62, 54, PAL.stoneBase, 116, 34);
    px(ctx, 62, 54, PAL.stoneDark, 116, 3);
    for (const wx of [78, 116, 154]) {
      px(ctx, wx, 60, PAL.outline, 8, 12);
      px(ctx, wx + 1, 61, '#ffd470', 6, 10);
      px(ctx, wx + 3, 61, PAL.stoneEdge, 2, 10);
    }

    // Main front curtain wall
    px(ctx, 40, 74, PAL.outline, 160, 78);
    px(ctx, 42, 76, PAL.stoneBase, 156, 74);
    px(ctx, 42, 76, PAL.stoneLight, 156, 3);
    px(ctx, 42, 141, PAL.stoneDark, 156, 9);

    // Curtain wall battlements (merlons)
    for (let mx = 46; mx < 194; mx += 12) {
      if (mx >= 94 && mx <= 138) continue;
      px(ctx, mx, 68, PAL.outline, 8, 8);
      px(ctx, mx + 1, 69, PAL.stoneLight, 6, 6);
      px(ctx, mx + 1, 73, PAL.stoneBase, 6, 2);
    }

    // Ashlar masonry stone details
    for (let by = 86; by <= 134; by += 10) {
      for (let bx = 48; bx <= 184; bx += 18) {
        if (bx >= 92 && bx <= 144) continue;
        px(ctx, bx, by, PAL.stoneLight, 7, 1);
        px(ctx, bx + 5, by + 5, PAL.stoneDark, 6, 1);
      }
    }

    // Arched side windows & royal wall banners flanking the gatehouse
    for (const wx of [62, 170]) {
      px(ctx, wx, 92, PAL.outline, 8, 14);
      px(ctx, wx + 1, 93, '#ffda79', 6, 12);
      px(ctx, wx + 3, 93, PAL.stoneEdge, 2, 12);
    }
    for (const bx of [78, 152]) {
      px(ctx, bx, 86, PAL.outline, 10, 26);
      px(ctx, bx + 1, 87, PAL.capeRed, 8, 23);
      px(ctx, bx + 2, 88, PAL.gold, 6, 2);
      px(ctx, bx + 4, 94, PAL.gold, 2, 6);
      px(ctx, bx + 3, 96, PAL.gold, 4, 2);
    }

    // Central Gatehouse projection
    px(ctx, 92, 62, PAL.outline, 56, 90);
    px(ctx, 94, 64, PAL.stoneLight, 52, 86);
    px(ctx, 96, 66, PAL.stoneBase, 48, 84);
    for (let mx = 95; mx < 145; mx += 9) {
      px(ctx, mx, 56, PAL.outline, 6, 8);
      px(ctx, mx + 1, 57, PAL.stoneLight, 4, 6);
    }
    // Red gatehouse roof accent & gold royal crest
    px(ctx, 96, 66, PAL.roofRed, 48, 8);
    px(ctx, 96, 66, PAL.roofRedLight, 48, 2);
    px(ctx, 114, 77, PAL.outline, 12, 11);
    px(ctx, 115, 78, PAL.gold, 10, 9);
    px(ctx, 117, 80, PAL.capeRed, 6, 5);
    px(ctx, 119, 81, '#fff099', 2, 3);

    // Stone arch & large double wooden entrance gate
    px(ctx, 99, 93, PAL.outline, 42, 59);
    px(ctx, 101, 95, PAL.stoneDark, 38, 57);
    px(ctx, 103, 98, PAL.outline, 34, 54);
    px(ctx, 104, 99, PAL.woodDark, 32, 53);
    px(ctx, 105, 100, PAL.woodMid, 14, 51);
    px(ctx, 121, 100, PAL.woodMid, 14, 51);
    px(ctx, 119, 100, PAL.outline, 2, 52);

    // Wood planks, iron straps & golden door rings
    for (const pxOff of [108, 113, 125, 130]) {
      px(ctx, pxOff, 101, PAL.woodDark, 1, 49);
    }
    for (const strapY of [110, 136]) {
      px(ctx, 105, strapY, PAL.steelDark, 14, 3);
      px(ctx, 121, strapY, PAL.steelDark, 14, 3);
    }
    px(ctx, 115, 124, PAL.gold, 3, 4);
    px(ctx, 122, 124, PAL.gold, 3, 4);

    // Stone threshold step
    px(ctx, 98, 151, PAL.outline, 44, 5);
    px(ctx, 99, 152, PAL.stoneLight, 42, 3);

    // Front defense towers (left & right)
    drawConicalTower(10, 44, 38, 28, 71);
    drawConicalTower(192, 44, 38, 28, 71);

    scene.textures.addCanvas('castle_royal', canvas);
  }
}

function generateInteriorFurniture(scene) {
  // Large Wooden Table
  {
    const { canvas, ctx } = createCanvas(36, 24);

    px(ctx, 2, 19, 'rgba(0,0,0,0.25)', 32, 4);
    px(ctx, 2, 4, PAL.outline, 32, 15);
    px(ctx, 3, 5, PAL.woodLight, 30, 10);
    px(ctx, 3, 14, PAL.woodDark, 30, 4);
    px(ctx, 8, 7, '#e8d7b7', 5, 4);
    px(ctx, 22, 6, '#b88b58', 4, 5);
    px(ctx, 23, 5, '#ffffff', 2, 1);

    scene.textures.addCanvas('table_wood', canvas);
  }

  // Wooden Chair
  {
    const { canvas, ctx } = createCanvas(14, 18);

    px(ctx, 2, 2, PAL.outline, 10, 14);
    px(ctx, 3, 3, PAL.woodMid, 8, 6);
    px(ctx, 3, 9, PAL.woodLight, 8, 4);
    px(ctx, 3, 13, PAL.woodDark, 2, 3);
    px(ctx, 9, 13, PAL.woodDark, 2, 3);

    scene.textures.addCanvas('chair_wood', canvas);
  }

  // Tavern Bar Counter
  {
    const { canvas, ctx } = createCanvas(64, 22);

    px(ctx, 1, 3, PAL.outline, 62, 18);
    px(ctx, 2, 4, PAL.woodHighlight, 60, 6);
    px(ctx, 2, 10, PAL.woodMid, 60, 10);
    px(ctx, 10, 2, '#63a84f', 3, 4);
    px(ctx, 15, 2, '#d93848', 3, 4);
    px(ctx, 44, 3, '#f0b429', 4, 4);
    px(ctx, 50, 3, '#f0b429', 4, 4);

    scene.textures.addCanvas('tavern_bar', canvas);
  }

  // Shelf with Bottles
  {
    const { canvas, ctx } = createCanvas(32, 24);

    px(ctx, 1, 1, PAL.outline, 30, 22);
    px(ctx, 2, 2, PAL.woodDark, 28, 20);
    px(ctx, 3, 8, PAL.woodLight, 26, 2);
    px(ctx, 3, 16, PAL.woodLight, 26, 2);

    const cols = ['#d93848', '#6ca9d4', '#63a84f', '#f0b429', '#b86be8'];

    for (let i = 0; i < 5; i++) {
      px(ctx, 5 + i * 5, 4, cols[i], 3, 4);
      px(ctx, 5 + i * 5, 12, cols[(i + 2) % 5], 3, 4);
    }

    scene.textures.addCanvas('shelf_bottles', canvas);
  }

  // Cozy Bed
  {
    const { canvas, ctx } = createCanvas(24, 34);

    px(ctx, 2, 2, PAL.outline, 20, 30);
    px(ctx, 3, 3, PAL.woodMid, 18, 6);
    px(ctx, 4, 8, '#f2e8cf', 16, 7);
    px(ctx, 3, 14, PAL.capeRed, 18, 16);
    px(ctx, 3, 14, '#d9534f', 18, 3);

    scene.textures.addCanvas('bed', canvas);
  }

  // Wardrobe
  {
    const { canvas, ctx } = createCanvas(24, 32);

    px(ctx, 2, 2, PAL.outline, 20, 28);
    px(ctx, 3, 3, PAL.woodMid, 18, 26);
    px(ctx, 11, 4, PAL.woodDark, 2, 24);
    px(ctx, 9, 15, PAL.gold, 1, 3);
    px(ctx, 14, 15, PAL.gold, 1, 3);

    scene.textures.addCanvas('wardrobe', canvas);
  }

  // Treasure Chest
  {
    const { canvas, ctx } = createCanvas(18, 16);

    px(ctx, 1, 3, PAL.outline, 16, 12);
    px(ctx, 2, 4, PAL.woodMid, 14, 10);
    px(ctx, 2, 7, PAL.goldDark, 14, 2);
    px(ctx, 7, 7, PAL.gold, 4, 3);

    scene.textures.addCanvas('chest', canvas);
  }

  // Anvil
  {
    const { canvas, ctx } = createCanvas(20, 16);

    px(ctx, 2, 4, PAL.outline, 16, 10);
    px(ctx, 3, 5, PAL.steelMid, 14, 4);
    px(ctx, 6, 9, PAL.steelDark, 8, 4);

    scene.textures.addCanvas('anvil', canvas);
  }

  // Red Rug
  {
    const { canvas, ctx } = createCanvas(48, 32);

    px(ctx, 0, 0, PAL.roofRedDark, 48, 32);
    px(ctx, 3, 3, PAL.roofRed, 42, 26);
    px(ctx, 6, 6, PAL.goldDark, 36, 20);
    px(ctx, 8, 8, PAL.roofRedLight, 32, 16);

    scene.textures.addCanvas('rug_red', canvas);
  }

  // Blue Rug
  {
    const { canvas, ctx } = createCanvas(48, 32);

    px(ctx, 0, 0, PAL.roofBlueDark, 48, 32);
    px(ctx, 3, 3, PAL.roofBlue, 42, 26);
    px(ctx, 6, 6, '#e8d7b7', 36, 20);
    px(ctx, 8, 8, PAL.roofBlueLight, 32, 16);

    scene.textures.addCanvas('rug_blue', canvas);
  }

  // Wall Painting
  {
    const { canvas, ctx } = createCanvas(18, 14);

    px(ctx, 0, 0, PAL.outline, 18, 14);
    px(ctx, 1, 1, PAL.goldDark, 16, 12);
    px(ctx, 3, 3, '#6ca9d4', 12, 5);
    px(ctx, 3, 8, '#487d38', 12, 3);
    px(ctx, 10, 4, '#ffd470', 3, 3);

    scene.textures.addCanvas('painting', canvas);
  }
}

function generateLightGlow(scene) {
  // Compact, restrained warm halo.
  const size = 64;
  const { canvas, ctx } = createCanvas(size, size);
  const center = size / 2;

  const grad = ctx.createRadialGradient(
    center, center, 1,
    center, center, size / 2
  );

  grad.addColorStop(0, 'rgba(255, 226, 160, 0.52)');
  grad.addColorStop(0.18, 'rgba(255, 190, 105, 0.34)');
  grad.addColorStop(0.42, 'rgba(255, 153, 76, 0.13)');
  grad.addColorStop(0.72, 'rgba(255, 132, 55, 0.035)');
  grad.addColorStop(1, 'rgba(255, 120, 40, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  scene.textures.addCanvas('soft_glow', canvas);
}

function generateUIAssets(scene) {
  // Sword Icon
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 11, 2, PAL.steelLight, 3, 3);
    px(ctx, 9, 4, PAL.steelLight, 3, 3);
    px(ctx, 7, 6, PAL.steelMid, 3, 3);
    px(ctx, 4, 8, PAL.gold, 4, 2);
    px(ctx, 5, 10, PAL.gold, 2, 2);
    px(ctx, 2, 11, PAL.woodDark, 3, 3);

    scene.textures.addCanvas('icon_sword', canvas);
  }

  // Potion Icon
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 6, 2, PAL.woodLight, 4, 2);
    px(ctx, 6, 4, PAL.steelLight, 4, 2);
    px(ctx, 4, 6, PAL.outline, 8, 8);
    px(ctx, 5, 7, '#d93848', 6, 6);
    px(ctx, 6, 8, '#ff7582', 2, 2);

    scene.textures.addCanvas('icon_potion', canvas);
  }

  // Bread Icon
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 3, 6, PAL.outline, 10, 6);
    px(ctx, 4, 7, '#d49646', 8, 4);
    px(ctx, 5, 7, '#f0c473', 6, 2);

    scene.textures.addCanvas('icon_bread', canvas);
  }

  // Herb Icon
  {
    const { canvas, ctx } = createCanvas(16, 16);

    px(ctx, 4, 4, PAL.outline, 8, 8);
    px(ctx, 5, 5, PAL.leafLight, 6, 6);
    px(ctx, 7, 6, '#a8e6cf', 2, 4);

    scene.textures.addCanvas('icon_herb', canvas);
  }
}

function generateThroneRoomAssets(scene) {
  // Royal Throne (48x56)
  {
    const { canvas, ctx } = createCanvas(48, 56);

    // Shadow & stepped stone plinth
    px(ctx, 4, 48, 'rgba(0,0,0,0.34)', 40, 6);
    px(ctx, 6, 42, PAL.outline, 36, 10);
    px(ctx, 7, 43, PAL.stoneDark, 34, 8);
    px(ctx, 8, 43, PAL.stoneBase, 32, 4);

    // High carved stone/oak backrest
    px(ctx, 11, 6, PAL.outline, 26, 36);
    px(ctx, 13, 8, PAL.woodDark, 22, 32);
    px(ctx, 14, 9, PAL.woodMid, 20, 4);

    // Gold finials & crown crest atop backrest
    px(ctx, 11, 2, PAL.outline, 5, 6);
    px(ctx, 12, 3, PAL.gold, 3, 4);
    px(ctx, 32, 2, PAL.outline, 5, 6);
    px(ctx, 33, 3, PAL.gold, 3, 4);
    px(ctx, 19, 1, PAL.outline, 10, 8);
    px(ctx, 20, 2, PAL.gold, 8, 6);
    px(ctx, 22, 4, PAL.capeRed, 4, 3);
    px(ctx, 23, 2, '#fff3b0', 2, 2);

    // Crimson velvet backrest & seat cushion
    px(ctx, 15, 13, PAL.outline, 18, 22);
    px(ctx, 16, 14, PAL.capeRed, 16, 20);
    px(ctx, 17, 15, PAL.roofRedLight, 14, 4);
    px(ctx, 16, 31, PAL.capeDark, 16, 4);
    px(ctx, 22, 18, PAL.gold, 4, 7);
    px(ctx, 20, 20, PAL.gold, 8, 2);

    // Ornate golden armrests & throne legs
    px(ctx, 8, 26, PAL.outline, 7, 18);
    px(ctx, 9, 27, PAL.goldDark, 5, 16);
    px(ctx, 10, 27, PAL.gold, 3, 5);
    px(ctx, 33, 26, PAL.outline, 7, 18);
    px(ctx, 34, 27, PAL.goldDark, 5, 16);
    px(ctx, 35, 27, PAL.gold, 3, 5);

    // Seat cushion base
    px(ctx, 13, 34, PAL.outline, 22, 9);
    px(ctx, 14, 35, PAL.capeRed, 20, 6);
    px(ctx, 14, 40, PAL.goldDark, 20, 2);

    scene.textures.addCanvas('royal_throne', canvas);
  }

  // Large Royal Tapestry behind the throne (48x44)
  {
    const { canvas, ctx } = createCanvas(48, 44);

    // Golden hanging rod
    px(ctx, 2, 2, PAL.outline, 44, 5);
    px(ctx, 3, 3, PAL.goldDark, 42, 3);
    px(ctx, 4, 3, PAL.gold, 40, 1);
    px(ctx, 1, 1, PAL.gold, 3, 6);
    px(ctx, 44, 1, PAL.gold, 3, 6);

    // Crimson banner cloth with notched bottom
    px(ctx, 6, 7, PAL.outline, 36, 33);
    px(ctx, 8, 8, PAL.capeRed, 32, 30);
    px(ctx, 8, 8, PAL.goldDark, 32, 2);
    px(ctx, 8, 8, PAL.gold, 2, 29);
    px(ctx, 38, 8, PAL.gold, 2, 29);
    px(ctx, 8, 36, PAL.capeDark, 32, 2);

    // Golden fringe tassels
    for (let tx = 8; tx <= 38; tx += 4) {
      px(ctx, tx, 38, PAL.gold, 2, 4);
    }

    // Woven golden crown emblem in center
    px(ctx, 16, 15, PAL.outline, 16, 14);
    px(ctx, 17, 16, PAL.roofRedDark, 14, 12);
    px(ctx, 18, 22, PAL.gold, 12, 4);
    px(ctx, 18, 18, PAL.gold, 2, 5);
    px(ctx, 23, 17, PAL.gold, 2, 6);
    px(ctx, 28, 18, PAL.gold, 2, 5);
    px(ctx, 23, 23, '#fff3b0', 2, 2);

    scene.textures.addCanvas('royal_tapestry', canvas);
  }

  // Wall-mounted Royal Coat-of-Arms Crest (20x24)
  {
    const { canvas, ctx } = createCanvas(20, 24);

    px(ctx, 2, 2, PAL.outline, 16, 18);
    px(ctx, 4, 18, PAL.outline, 12, 4);
    px(ctx, 7, 21, PAL.outline, 6, 2);
    px(ctx, 3, 3, PAL.steelMid, 14, 16);
    px(ctx, 5, 17, PAL.steelMid, 10, 3);
    px(ctx, 4, 4, PAL.capeRed, 12, 13);
    px(ctx, 6, 16, PAL.capeRed, 8, 2);
    px(ctx, 9, 6, PAL.gold, 2, 10);
    px(ctx, 6, 9, PAL.gold, 8, 2);
    px(ctx, 9, 9, '#fff3b0', 2, 2);

    scene.textures.addCanvas('royal_crest', canvas);
  }

  // Sculpted Stone Pillar (24x52)
  {
    const { canvas, ctx } = createCanvas(24, 52);

    // Shadow & plinth base
    px(ctx, 2, 46, 'rgba(0,0,0,0.3)', 20, 5);
    px(ctx, 2, 40, PAL.outline, 20, 10);
    px(ctx, 3, 41, PAL.stoneDark, 18, 8);
    px(ctx, 4, 41, PAL.stoneBase, 16, 3);

    // Fluted column shaft
    px(ctx, 5, 11, PAL.outline, 14, 30);
    px(ctx, 6, 12, PAL.stoneBase, 12, 28);
    px(ctx, 7, 12, PAL.stoneLight, 4, 28);
    px(ctx, 14, 12, PAL.stoneDark, 4, 28);
    px(ctx, 10, 13, PAL.stoneDark, 1, 26);

    // Carved capital
    px(ctx, 2, 3, PAL.outline, 20, 9);
    px(ctx, 3, 4, PAL.stoneLight, 18, 4);
    px(ctx, 4, 8, PAL.stoneBase, 16, 3);
    px(ctx, 4, 5, PAL.goldDark, 16, 1);

    scene.textures.addCanvas('stone_pillar', canvas);
  }

  // Kral Ahmet Han Hazretleri seated sprite (32x36)
  {
    const { canvas, ctx } = createCanvas(32, 36);

    // Seated lower robe & boots
    px(ctx, 7, 25, PAL.outline, 18, 9);
    px(ctx, 8, 26, PAL.roofRedDark, 16, 7);
    px(ctx, 14, 26, PAL.gold, 4, 7);
    px(ctx, 9, 31, PAL.outline, 5, 4);
    px(ctx, 18, 31, PAL.outline, 5, 4);
    px(ctx, 10, 32, PAL.woodDark, 3, 2);
    px(ctx, 19, 32, PAL.woodDark, 3, 2);

    // Crimson & gold royal torso + ermine cloak collar
    px(ctx, 6, 15, PAL.outline, 20, 12);
    px(ctx, 7, 16, PAL.capeRed, 18, 10);
    px(ctx, 9, 16, '#f5efe6', 14, 3);
    px(ctx, 11, 17, '#1e1822', 1, 1);
    px(ctx, 16, 17, '#1e1822', 1, 1);
    px(ctx, 20, 17, '#1e1822', 1, 1);
    px(ctx, 14, 19, PAL.gold, 4, 7);
    px(ctx, 9, 22, PAL.goldDark, 14, 2);
    px(ctx, 14, 22, '#fff3b0', 4, 2);

    // Golden scepter in right hand
    px(ctx, 25, 11, PAL.outline, 3, 19);
    px(ctx, 26, 12, PAL.goldDark, 1, 17);
    px(ctx, 24, 9, PAL.outline, 5, 4);
    px(ctx, 25, 10, PAL.gold, 3, 2);
    px(ctx, 26, 10, '#fff3b0', 1, 1);

    // Stern bearded head
    px(ctx, 9, 6, PAL.outline, 14, 11);
    px(ctx, 10, 7, PAL.skin, 12, 9);
    px(ctx, 10, 11, PAL.skinShade, 12, 2);
    // Stern brows & eyes
    px(ctx, 12, 9, '#2e221b', 3, 1);
    px(ctx, 17, 9, '#2e221b', 3, 1);
    px(ctx, 13, 10, PAL.outline, 1, 2);
    px(ctx, 18, 10, PAL.outline, 1, 2);
    // Royal beard & mustache
    px(ctx, 10, 12, '#3b281e', 12, 5);
    px(ctx, 12, 16, '#2b1d15', 8, 2);
    px(ctx, 14, 13, PAL.skin, 4, 1);

    // Gleaming Gold Crown
    px(ctx, 9, 1, PAL.outline, 14, 7);
    px(ctx, 10, 4, PAL.gold, 12, 3);
    px(ctx, 10, 2, PAL.gold, 2, 3);
    px(ctx, 15, 1, PAL.gold, 2, 4);
    px(ctx, 20, 2, PAL.gold, 2, 3);
    px(ctx, 15, 5, PAL.capeRed, 2, 2);
    px(ctx, 11, 5, '#fff3b0', 1, 1);
    px(ctx, 20, 5, '#fff3b0', 1, 1);

    scene.textures.addCanvas('king_royal', canvas);
  }
}

function generateShopAndItemAssets(scene) {
  // 1) Exterior Market Building (64x64)
  {
    const { canvas, ctx } = createCanvas(64, 64);
    px(ctx, 3, 58, 'rgba(0,0,0,0.30)', 58, 5);
    px(ctx, 5, 27, PAL.outline, 54, 34);
    px(ctx, 7, 29, '#ead8b8', 50, 28);
    px(ctx, 7, 52, '#736c66', 50, 8);
    px(ctx, 7, 29, PAL.woodDark, 3, 24);
    px(ctx, 54, 29, PAL.woodDark, 3, 24);
    px(ctx, 7, 29, PAL.woodDark, 50, 3);

    // Pitched emerald/teal merchant roof
    for (let y = 0; y < 27; y++) {
      const inset = Math.max(0, 15 - Math.floor(y * 0.58));
      const roofWidth = 64 - inset * 2;
      px(ctx, inset, 3 + y, PAL.outline, roofWidth, 1);
      if (y > 0 && y < 25) {
        const col = y % 5 === 0 ? '#27594e' : y % 3 === 0 ? '#4ca38d' : '#377d6c';
        px(ctx, inset + 2, 3 + y, col, roofWidth - 4, 1);
      }
    }
    px(ctx, 1, 28, PAL.outline, 62, 3);
    px(ctx, 2, 29, '#27594e', 60, 2);

    // Striped red & cream market awning over front
    for (let ax = 8; ax < 56; ax += 6) {
      px(ctx, ax, 32, PAL.outline, 6, 8);
      px(ctx, ax + 1, 33, ((ax - 8) / 6) % 2 === 0 ? PAL.roofRed : '#f4e7ce', 4, 6);
    }

    // Stone chimney on left roof flank
    px(ctx, 9, 1, PAL.outline, 9, 16);
    px(ctx, 10, 2, '#776e67', 7, 13);
    px(ctx, 11, 3, '#a69b8d', 4, 11);
    px(ctx, 8, 1, '#4d4544', 11, 3);

    // Hanging shop sign (potion/coin emblem)
    px(ctx, 43, 12, PAL.outline, 13, 10);
    px(ctx, 44, 13, PAL.woodMid, 11, 8);
    px(ctx, 47, 15, PAL.gold, 5, 4);
    px(ctx, 49, 16, '#fff3b0', 1, 2);

    // Door & side windows
    px(ctx, 25, 40, PAL.outline, 14, 19);
    px(ctx, 26, 41, '#633c25', 12, 17);
    px(ctx, 27, 42, '#8c5533', 10, 15);
    px(ctx, 35, 50, PAL.gold, 2, 2);

    for (const wx of [11, 44]) {
      px(ctx, wx, 41, PAL.outline, 9, 9);
      px(ctx, wx + 1, 42, '#ffd470', 7, 7);
      px(ctx, wx + 4, 42, PAL.woodDark, 1, 7);
      px(ctx, wx + 1, 45, PAL.woodDark, 7, 1);
    }

    // Outdoor produce baskets at front corners
    px(ctx, 9, 52, PAL.outline, 10, 7);
    px(ctx, 10, 53, PAL.woodMid, 8, 5);
    px(ctx, 11, 51, '#d93848', 3, 3);
    px(ctx, 14, 51, '#63a84f', 3, 3);

    px(ctx, 45, 52, PAL.outline, 10, 7);
    px(ctx, 46, 53, PAL.woodMid, 8, 5);
    px(ctx, 47, 51, '#f0b429', 4, 3);
    px(ctx, 51, 51, '#e89643', 3, 3);

    scene.textures.addCanvas('house_market', canvas);
  }

  // 2) Blacksmith Props
  // Wall-mounted crossed swords & plaque (36x18)
  {
    const { canvas, ctx } = createCanvas(36, 18);
    px(ctx, 2, 2, PAL.outline, 32, 14);
    px(ctx, 3, 3, PAL.woodDark, 30, 12);
    px(ctx, 4, 4, PAL.woodMid, 28, 10);
    // Horizontal sword
    px(ctx, 6, 8, PAL.steelLight, 20, 2);
    px(ctx, 25, 6, PAL.gold, 2, 6);
    px(ctx, 27, 8, PAL.woodDark, 4, 2);
    // Small dagger & shield badge
    px(ctx, 15, 4, PAL.outline, 6, 8);
    px(ctx, 16, 5, PAL.steelMid, 4, 6);
    px(ctx, 17, 6, PAL.gold, 2, 4);
    scene.textures.addCanvas('wall_swords', canvas);
  }

  // Full Weapon Rack (48x28)
  {
    const { canvas, ctx } = createCanvas(48, 28);
    px(ctx, 2, 23, 'rgba(0,0,0,0.28)', 44, 4);
    px(ctx, 3, 3, PAL.outline, 42, 22);
    px(ctx, 4, 4, PAL.woodDark, 40, 20);
    px(ctx, 5, 5, '#2b2224', 38, 18);
    px(ctx, 5, 13, PAL.woodMid, 38, 3);
    px(ctx, 5, 21, PAL.woodLight, 38, 2);
    // 4 distinct swords (basic, iron, steel, gold)
    const blades = [
      { x: 9, blade: PAL.steelMid, guard: PAL.woodLight },
      { x: 18, blade: PAL.steelLight, guard: PAL.steelDark },
      { x: 27, blade: '#e6f0fa', guard: '#6ca9d4' },
      { x: 36, blade: '#ffd966', guard: PAL.capeRed },
    ];
    for (const b of blades) {
      px(ctx, b.x, 6, PAL.outline, 4, 15);
      px(ctx, b.x + 1, 7, b.blade, 2, 10);
      px(ctx, b.x - 1, 16, b.guard, 6, 2);
      px(ctx, b.x + 1, 18, PAL.woodDark, 2, 3);
    }
    scene.textures.addCanvas('weapon_rack_full', canvas);
  }

  // Iron & Gold Armor Stands (22x30)
  for (const spec of [
    { key: 'armor_stand', main: PAL.steelMid, hi: PAL.steelLight, trim: PAL.steelDark },
    { key: 'armor_stand_gold', main: PAL.gold, hi: '#fff099', trim: PAL.goldDark },
  ]) {
    const { canvas, ctx } = createCanvas(22, 30);
    px(ctx, 4, 26, 'rgba(0,0,0,0.28)', 14, 3);
    // Wooden stand pole & base
    px(ctx, 6, 24, PAL.outline, 10, 4);
    px(ctx, 7, 25, PAL.woodMid, 8, 2);
    px(ctx, 10, 6, PAL.outline, 2, 19);
    // Helmet
    px(ctx, 7, 2, PAL.outline, 8, 7);
    px(ctx, 8, 3, spec.main, 6, 5);
    px(ctx, 9, 3, spec.hi, 4, 2);
    px(ctx, 9, 6, '#1e1822', 4, 1);
    // Pauldrons & Chestplate
    px(ctx, 3, 9, PAL.outline, 16, 12);
    px(ctx, 4, 10, spec.trim, 14, 10);
    px(ctx, 6, 10, spec.main, 10, 9);
    px(ctx, 7, 11, spec.hi, 8, 3);
    px(ctx, 6, 17, spec.trim, 10, 2);
    scene.textures.addCanvas(spec.key, canvas);
  }

  // Anvil with Hammer (24x18)
  {
    const { canvas, ctx } = createCanvas(24, 18);
    px(ctx, 3, 14, 'rgba(0,0,0,0.3)', 18, 3);
    px(ctx, 2, 5, PAL.outline, 20, 10);
    px(ctx, 3, 6, PAL.steelMid, 16, 4);
    px(ctx, 4, 6, PAL.steelLight, 12, 2);
    px(ctx, 19, 7, PAL.steelMid, 2, 2);
    px(ctx, 7, 10, PAL.steelDark, 9, 4);
    // Hammer resting on top
    px(ctx, 11, 2, PAL.outline, 6, 4);
    px(ctx, 12, 3, PAL.steelLight, 4, 2);
    px(ctx, 7, 4, PAL.woodLight, 6, 2);
    scene.textures.addCanvas('anvil_hammer', canvas);
  }

  // Iron Ore Pile (22x16)
  {
    const { canvas, ctx } = createCanvas(22, 16);
    px(ctx, 2, 12, 'rgba(0,0,0,0.28)', 18, 3);
    px(ctx, 3, 5, PAL.outline, 16, 9);
    px(ctx, 4, 6, '#59555e', 14, 7);
    px(ctx, 5, 4, PAL.outline, 8, 6);
    px(ctx, 6, 5, '#76727d', 6, 4);
    px(ctx, 11, 7, '#a8c2d9', 3, 2);
    px(ctx, 6, 9, '#a8c2d9', 3, 2);
    px(ctx, 14, 10, '#f0b429', 2, 2);
    scene.textures.addCanvas('ore_pile', canvas);
  }

  // Blacksmith Counter with Tools & Ingots (56x24)
  {
    const { canvas, ctx } = createCanvas(56, 24);
    px(ctx, 1, 19, 'rgba(0,0,0,0.28)', 54, 4);
    px(ctx, 2, 4, PAL.outline, 52, 17);
    px(ctx, 3, 5, PAL.woodHighlight, 50, 6);
    px(ctx, 3, 11, PAL.woodDark, 50, 9);
    px(ctx, 4, 13, PAL.steelDark, 48, 2);
    // Display items on counter: ingots, dagger, shield boss
    px(ctx, 8, 6, PAL.steelLight, 8, 3);
    px(ctx, 10, 4, PAL.steelMid, 6, 2);
    px(ctx, 24, 5, PAL.gold, 8, 4);
    px(ctx, 38, 6, PAL.steelLight, 10, 2);
    px(ctx, 40, 4, PAL.goldDark, 2, 5);
    scene.textures.addCanvas('smith_counter', canvas);
  }

  // 3) Market Props
  // Market Counter (56x24)
  {
    const { canvas, ctx } = createCanvas(56, 24);
    px(ctx, 1, 19, 'rgba(0,0,0,0.25)', 54, 4);
    px(ctx, 2, 4, PAL.outline, 52, 17);
    px(ctx, 3, 5, PAL.woodHighlight, 50, 6);
    px(ctx, 3, 11, PAL.woodMid, 50, 9);
    // Scale, coin pouch, potions on counter
    px(ctx, 8, 4, PAL.gold, 8, 4);
    px(ctx, 22, 5, '#d93848', 4, 4);
    px(ctx, 28, 5, '#4ca66b', 4, 4);
    px(ctx, 38, 5, '#6ca9d4', 5, 4);
    px(ctx, 46, 5, '#e89643', 4, 4);
    scene.textures.addCanvas('market_counter', canvas);
  }

  // Indoor Produce Stall (42x26)
  {
    const { canvas, ctx } = createCanvas(42, 26);
    px(ctx, 2, 21, 'rgba(0,0,0,0.26)', 38, 4);
    px(ctx, 3, 10, PAL.outline, 36, 13);
    px(ctx, 4, 11, PAL.woodMid, 34, 11);
    px(ctx, 4, 11, PAL.woodHighlight, 34, 2);
    // Colorful produce crates
    px(ctx, 6, 7, '#d93848', 7, 4);
    px(ctx, 15, 7, '#f0b429', 7, 4);
    px(ctx, 24, 7, '#63a84f', 7, 4);
    px(ctx, 32, 7, '#9e5bb5', 5, 4);
    // Striped mini canopy
    for (let x = 2; x < 40; x += 6) {
      px(ctx, x, 1, PAL.outline, 6, 6);
      px(ctx, x + 1, 2, ((x - 2) / 6) % 2 === 0 ? '#3b8c7a' : '#f4e7ce', 4, 4);
    }
    scene.textures.addCanvas('produce_stall_indoor', canvas);
  }

  // Potion Shelf (34x26)
  {
    const { canvas, ctx } = createCanvas(34, 26);
    px(ctx, 1, 1, PAL.outline, 32, 24);
    px(ctx, 2, 2, PAL.woodDark, 30, 22);
    px(ctx, 3, 9, PAL.woodLight, 28, 2);
    px(ctx, 3, 17, PAL.woodLight, 28, 2);
    const cols = ['#d93848', '#ff5c6c', '#59bc69', '#6ca9d4', '#f0b429', '#b86be8'];
    for (let i = 0; i < 6; i++) {
      px(ctx, 4 + i * 4, 4, cols[i], 3, 5);
      px(ctx, 4 + i * 4, 12, cols[(i + 3) % 6], 3, 5);
    }
    scene.textures.addCanvas('potion_shelf', canvas);
  }

  // Spice & Grain Sacks (24x18)
  {
    const { canvas, ctx } = createCanvas(24, 18);
    px(ctx, 2, 14, 'rgba(0,0,0,0.25)', 20, 3);
    px(ctx, 3, 5, PAL.outline, 9, 10);
    px(ctx, 4, 6, '#d9b578', 7, 8);
    px(ctx, 5, 4, '#b88b58', 5, 3);
    px(ctx, 12, 6, PAL.outline, 9, 9);
    px(ctx, 13, 7, '#c59a4a', 7, 7);
    px(ctx, 14, 5, '#9e743b', 5, 3);
    scene.textures.addCanvas('spice_sacks', canvas);
  }

  // Market Banner (28x16)
  {
    const { canvas, ctx } = createCanvas(28, 16);
    px(ctx, 1, 1, PAL.outline, 26, 13);
    px(ctx, 2, 2, '#3b8c7a', 24, 11);
    px(ctx, 4, 4, PAL.gold, 20, 7);
    px(ctx, 6, 6, '#27594e', 16, 3);
    scene.textures.addCanvas('market_banner', canvas);
  }

  // Market Rug (56x34)
  {
    const { canvas, ctx } = createCanvas(56, 34);
    px(ctx, 0, 0, '#27594e', 56, 34);
    px(ctx, 3, 3, '#3b8c7a', 50, 28);
    px(ctx, 6, 6, PAL.gold, 44, 22);
    px(ctx, 8, 8, '#9e3b33', 40, 18);
    scene.textures.addCanvas('rug_market', canvas);
  }

  // 4) Bakery Props
  // Animated Stone Bread Oven (40x40, 3 frames)
  {
    const fw = 40;
    const fh = 40;
    const { canvas, ctx } = createCanvas(fw * 3, fh);
    for (let f = 0; f < 3; f++) {
      const ox = f * fw;
      px(ctx, ox + 2, 4, PAL.outline, 36, 34);
      px(ctx, ox + 4, 5, PAL.stoneBase, 32, 32);
      px(ctx, ox + 6, 6, PAL.stoneLight, 28, 7);
      // Chimney top
      px(ctx, ox + 14, 1, PAL.outline, 12, 7);
      px(ctx, ox + 15, 2, PAL.stoneDark, 10, 5);
      // Hearth arch
      px(ctx, ox + 10, 17, PAL.outline, 20, 16);
      px(ctx, ox + 11, 18, '#1a1012', 18, 14);
      // Glowing fire inside oven
      const fh1 = 5 + (f === 1 ? 2 : 0);
      px(ctx, ox + 12, 28 - fh1, '#e85d2a', 16, fh1);
      px(ctx, ox + 14, 29 - fh1, '#ffd470', 12, fh1 - 1);
      px(ctx, ox + 17, 27 - (f % 2), '#fff3b0', 6, 3);
      // Baking loaves on stone ledge
      px(ctx, ox + 7, 33, PAL.woodMid, 26, 4);
      px(ctx, ox + 10, 32, '#d49646', 6, 3);
      px(ctx, ox + 22, 32, '#f0c473', 6, 3);
    }
    scene.textures.addCanvas('stone_oven', canvas);
    const t = scene.textures.get('stone_oven');
    for (let i = 0; i < 3; i++) t.add(i, 0, i * fw, 0, fw, fh);
  }

  // Bread Shelf (36x28)
  {
    const { canvas, ctx } = createCanvas(36, 28);
    px(ctx, 1, 1, PAL.outline, 34, 26);
    px(ctx, 2, 2, PAL.woodDark, 32, 24);
    px(ctx, 3, 10, PAL.woodLight, 30, 2);
    px(ctx, 3, 19, PAL.woodLight, 30, 2);
    for (let i = 0; i < 4; i++) {
      px(ctx, 5 + i * 7, 6, '#d49646', 5, 4);
      px(ctx, 6 + i * 7, 6, '#f0c473', 3, 2);
      px(ctx, 5 + i * 7, 15, i % 2 === 0 ? '#e0a64b' : '#c98842', 5, 4);
    }
    scene.textures.addCanvas('bread_shelf', canvas);
  }

  // Flour Sacks (22x20)
  {
    const { canvas, ctx } = createCanvas(22, 20);
    px(ctx, 2, 16, 'rgba(0,0,0,0.25)', 18, 3);
    px(ctx, 3, 5, PAL.outline, 9, 12);
    px(ctx, 4, 6, '#f2eadc', 7, 10);
    px(ctx, 5, 4, '#d9cbb8', 5, 3);
    px(ctx, 11, 7, PAL.outline, 9, 10);
    px(ctx, 12, 8, '#e8decb', 7, 8);
    px(ctx, 13, 6, '#cbb591', 5, 2);
    scene.textures.addCanvas('flour_sacks', canvas);
  }

  // Dough Kneading Table (44x24)
  {
    const { canvas, ctx } = createCanvas(44, 24);
    px(ctx, 2, 19, 'rgba(0,0,0,0.24)', 40, 4);
    px(ctx, 3, 5, PAL.outline, 38, 15);
    px(ctx, 4, 6, PAL.woodHighlight, 36, 9);
    px(ctx, 4, 15, PAL.woodDark, 36, 4);
    // Flour dust, dough mound & rolling pin
    px(ctx, 9, 8, '#f5efe6', 10, 5);
    px(ctx, 11, 7, '#eadabb', 6, 4);
    px(ctx, 24, 9, PAL.woodMid, 12, 2);
    px(ctx, 26, 8, PAL.woodLight, 8, 4);
    scene.textures.addCanvas('dough_table', canvas);
  }

  // Pastry & Bread Display Counter (44x24)
  {
    const { canvas, ctx } = createCanvas(44, 24);
    px(ctx, 2, 19, 'rgba(0,0,0,0.25)', 40, 4);
    px(ctx, 3, 4, PAL.outline, 38, 17);
    px(ctx, 4, 5, PAL.woodHighlight, 36, 6);
    px(ctx, 4, 11, PAL.woodMid, 36, 9);
    // Loaves, buns, and pie
    px(ctx, 7, 5, '#d49646', 7, 4);
    px(ctx, 17, 5, '#f0b429', 6, 4);
    px(ctx, 26, 4, '#c94c4c', 6, 5);
    px(ctx, 34, 5, '#f5d782', 4, 4);
    scene.textures.addCanvas('pastry_display', canvas);
  }

  // Bakery Rug (48x30)
  {
    const { canvas, ctx } = createCanvas(48, 30);
    px(ctx, 0, 0, '#875820', 48, 30);
    px(ctx, 3, 3, '#c98a36', 42, 24);
    px(ctx, 6, 6, '#f5d782', 36, 18);
    px(ctx, 8, 8, '#b57b33', 32, 14);
    scene.textures.addCanvas('rug_bakery', canvas);
  }

  // 5) 16x16 UI Item Icons
  const makeSwordIcon = (key, blade, bladeHi, guard, grip) => {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 11, 1, PAL.outline, 4, 4);
    px(ctx, 12, 2, bladeHi, 2, 2);
    px(ctx, 9, 3, blade, 4, 3);
    px(ctx, 7, 5, blade, 4, 3);
    px(ctx, 5, 7, bladeHi, 3, 3);
    px(ctx, 3, 8, guard, 5, 2);
    px(ctx, 5, 10, guard, 2, 2);
    px(ctx, 2, 11, grip, 3, 3);
    scene.textures.addCanvas(key, canvas);
  };

  makeSwordIcon('icon_sword_basic', PAL.steelMid, PAL.steelLight, PAL.woodLight, PAL.woodDark);
  makeSwordIcon('icon_sword_iron', '#a8bacb', '#e6f0fa', PAL.steelDark, PAL.woodDark);
  makeSwordIcon('icon_sword_steel', '#d9e6f2', '#ffffff', '#4f76ad', '#3b2416');
  makeSwordIcon('icon_sword_gold', PAL.gold, '#fff3b0', PAL.capeRed, '#593622');

  const makeArmorIcon = (key, main, hi, trim) => {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 3, 2, PAL.outline, 10, 12);
    px(ctx, 2, 3, PAL.outline, 12, 5);
    px(ctx, 4, 3, main, 8, 10);
    px(ctx, 3, 4, main, 10, 3);
    px(ctx, 5, 4, hi, 6, 4);
    px(ctx, 4, 10, trim, 8, 2);
    px(ctx, 6, 3, '#1e1822', 4, 2);
    scene.textures.addCanvas(key, canvas);
  };

  makeArmorIcon('icon_armor_leather', '#8c5533', '#b87a4b', '#593622');
  makeArmorIcon('icon_armor_iron', PAL.steelMid, PAL.steelLight, PAL.steelDark);
  makeArmorIcon('icon_armor_steel', '#b8cce0', '#ffffff', '#4f76ad');
  makeArmorIcon('icon_armor_gold', PAL.gold, '#fff3b0', PAL.capeRed);

  const makeShieldIcon = (key, main, hi, rim) => {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 3, 2, PAL.outline, 10, 10);
    px(ctx, 5, 11, PAL.outline, 6, 3);
    px(ctx, 4, 3, rim, 8, 8);
    px(ctx, 5, 4, main, 6, 7);
    px(ctx, 6, 11, main, 4, 2);
    px(ctx, 7, 5, hi, 2, 5);
    px(ctx, 6, 6, hi, 4, 2);
    scene.textures.addCanvas(key, canvas);
  };

  makeShieldIcon('icon_shield_iron', PAL.steelDark, PAL.steelLight, PAL.steelMid);
  makeShieldIcon('icon_shield_steel', '#4f76ad', PAL.gold, '#d9e6f2');

  // Large Potion Icon (16x16)
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 6, 1, PAL.woodLight, 4, 2);
    px(ctx, 5, 3, PAL.gold, 6, 2);
    px(ctx, 3, 5, PAL.outline, 10, 10);
    px(ctx, 4, 6, '#b82538', 8, 8);
    px(ctx, 5, 7, '#ff4d63', 6, 5);
    px(ctx, 6, 8, '#ffb3be', 2, 2);
    scene.textures.addCanvas('icon_large_potion', canvas);
  }

  // Apple Icon (16x16)
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 7, 2, PAL.woodDark, 2, 3);
    px(ctx, 9, 2, PAL.leafLight, 3, 2);
    px(ctx, 4, 4, PAL.outline, 8, 9);
    px(ctx, 5, 5, '#d93848', 6, 7);
    px(ctx, 6, 6, '#ff858d', 2, 2);
    scene.textures.addCanvas('icon_apple', canvas);
  }

  // Iron Ore Icon (16x16)
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 3, 4, PAL.outline, 10, 9);
    px(ctx, 4, 5, '#6d6975', 8, 7);
    px(ctx, 5, 6, '#a8c2d9', 3, 3);
    px(ctx, 9, 8, '#cbd9e6', 2, 2);
    scene.textures.addCanvas('icon_iron', canvas);
  }

  // Honey Bun Icon (16x16)
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 3, 5, PAL.outline, 10, 8);
    px(ctx, 4, 6, '#d49646', 8, 6);
    px(ctx, 5, 6, '#f5c74d', 6, 3);
    px(ctx, 6, 7, '#fff3b0', 3, 1);
    scene.textures.addCanvas('icon_honey_bun', canvas);
  }

  // Village Pie Icon (16x16)
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 2, 5, PAL.outline, 12, 8);
    px(ctx, 3, 6, '#d49646', 10, 6);
    px(ctx, 4, 7, '#c94c4c', 8, 3);
    px(ctx, 5, 6, '#f0c473', 2, 5);
    px(ctx, 9, 6, '#f0c473', 2, 5);
    scene.textures.addCanvas('icon_pie', canvas);
  }
}

function generateWesternAndCaveAssets(scene) {
  // 1) Western Region & Exploration Textures
  // Cave Entrance Archway (96x64)
  {
    const { canvas, ctx } = createCanvas(96, 64);
    px(ctx, 4, 54, 'rgba(0,0,0,0.34)', 88, 8);
    // Layered outer mountain stone mass
    px(ctx, 8, 12, PAL.outline, 80, 46);
    px(ctx, 16, 4, PAL.outline, 64, 14);
    px(ctx, 10, 14, '#5a5661', 76, 42);
    px(ctx, 18, 6, '#6e6975', 60, 16);
    px(ctx, 22, 8, '#85808c', 48, 8);
    // Side rock facets
    px(ctx, 10, 22, '#47434d', 18, 34);
    px(ctx, 68, 22, '#47434d', 18, 34);
    px(ctx, 12, 24, '#6e6975', 10, 12);
    px(ctx, 74, 24, '#6e6975', 10, 12);
    // Stone arch lintel
    px(ctx, 24, 18, PAL.outline, 48, 40);
    px(ctx, 26, 20, '#787380', 44, 10);
    px(ctx, 28, 22, '#918c99', 40, 4);
    // Deep dark cave mouth
    px(ctx, 30, 28, '#18131d', 36, 30);
    px(ctx, 33, 25, '#18131d', 30, 6);
    px(ctx, 36, 28, '#0c0910', 24, 30);
    // Moss & hanging vines on rock crest
    px(ctx, 18, 12, '#3d7a47', 16, 5);
    px(ctx, 24, 17, '#52995c', 6, 4);
    px(ctx, 56, 10, '#3d7a47', 18, 5);
    px(ctx, 64, 15, '#52995c', 5, 5);
    px(ctx, 34, 24, '#41803c', 5, 6);
    px(ctx, 56, 25, '#41803c', 6, 5);
    // Glowing blue crystals embedded on rock sides
    px(ctx, 16, 42, '#205375', 6, 10);
    px(ctx, 17, 43, '#54c8e8', 4, 8);
    px(ctx, 18, 44, '#baf2ff', 2, 4);
    px(ctx, 74, 41, '#205375', 6, 11);
    px(ctx, 75, 42, '#54c8e8', 4, 9);
    px(ctx, 76, 43, '#baf2ff', 2, 4);
    scene.textures.addCanvas('cave_entrance', canvas);
  }

  // Large Boulder (28x22)
  {
    const { canvas, ctx } = createCanvas(28, 22);
    px(ctx, 2, 16, 'rgba(0,0,0,0.3)', 24, 5);
    px(ctx, 3, 5, PAL.outline, 22, 14);
    px(ctx, 6, 2, PAL.outline, 15, 5);
    px(ctx, 4, 6, '#6e6a75', 20, 12);
    px(ctx, 7, 3, '#8c8894', 13, 5);
    px(ctx, 6, 6, '#aba7b3', 10, 4);
    px(ctx, 15, 11, '#524e59', 8, 6);
    scene.textures.addCanvas('rock_boulder', canvas);
  }

  // Mossy Rock (22x18)
  {
    const { canvas, ctx } = createCanvas(22, 18);
    px(ctx, 2, 13, 'rgba(0,0,0,0.28)', 18, 4);
    px(ctx, 3, 4, PAL.outline, 16, 11);
    px(ctx, 4, 5, '#736f7a', 14, 9);
    px(ctx, 5, 5, '#96929e', 9, 4);
    px(ctx, 5, 4, '#41803c', 10, 3);
    px(ctx, 7, 7, '#63a84f', 5, 2);
    scene.textures.addCanvas('rock_mossy', canvas);
  }

  // Abandoned Camp Tent (44x34)
  {
    const { canvas, ctx } = createCanvas(44, 34);
    px(ctx, 2, 27, 'rgba(0,0,0,0.28)', 40, 5);
    px(ctx, 4, 14, PAL.outline, 36, 16);
    px(ctx, 10, 6, PAL.outline, 24, 10);
    px(ctx, 16, 2, PAL.outline, 12, 6);
    // Weathered canvas tent panels
    px(ctx, 6, 15, '#9e7c52', 32, 14);
    px(ctx, 11, 7, '#b59265', 22, 9);
    px(ctx, 17, 3, '#cbb082', 10, 5);
    // Tent dark opening & wooden poles
    px(ctx, 16, 15, '#2b1e1a', 12, 14);
    px(ctx, 21, 3, PAL.woodDark, 2, 26);
    px(ctx, 8, 25, '#6e5233', 8, 3);
    px(ctx, 28, 22, '#6e5233', 9, 4);
    scene.textures.addCanvas('camp_tent', canvas);
  }

  // Burnt Campfire (20x16)
  {
    const { canvas, ctx } = createCanvas(20, 16);
    px(ctx, 2, 11, 'rgba(0,0,0,0.25)', 16, 4);
    // Stone ring
    for (const [sx, sy] of [
      [3, 7], [6, 5], [11, 5], [14, 7], [13, 10], [8, 11], [4, 10],
    ]) {
      px(ctx, sx, sy, PAL.outline, 3, 3);
      px(ctx, sx + 1, sy + 1, PAL.stoneBase, 2, 2);
    }
    // Charred logs & subtle ember
    px(ctx, 6, 8, '#362722', 8, 3);
    px(ctx, 8, 6, '#4a362f', 4, 4);
    px(ctx, 9, 8, '#e86f2c', 2, 2);
    scene.textures.addCanvas('campfire_burnt', canvas);
  }

  // Ancient Ruin Pillar (18x34)
  {
    const { canvas, ctx } = createCanvas(18, 34);
    px(ctx, 2, 28, 'rgba(0,0,0,0.28)', 14, 4);
    px(ctx, 3, 6, PAL.outline, 12, 24);
    px(ctx, 2, 24, PAL.outline, 14, 6);
    px(ctx, 4, 7, PAL.stoneBase, 10, 21);
    px(ctx, 5, 8, PAL.stoneLight, 3, 17);
    px(ctx, 11, 8, PAL.stoneDark, 3, 17);
    px(ctx, 3, 25, PAL.stoneBase, 12, 4);
    // Broken top & moss
    px(ctx, 4, 5, '#41803c', 6, 3);
    px(ctx, 5, 16, '#52995c', 4, 4);
    scene.textures.addCanvas('ruin_pillar', canvas);
  }

  // Ancient Ruin Wall (40x24)
  {
    const { canvas, ctx } = createCanvas(40, 24);
    px(ctx, 1, 18, 'rgba(0,0,0,0.28)', 38, 4);
    px(ctx, 2, 4, PAL.outline, 36, 16);
    px(ctx, 18, 2, PAL.outline, 12, 4);
    px(ctx, 3, 5, PAL.stoneBase, 34, 14);
    px(ctx, 4, 6, PAL.stoneLight, 14, 5);
    px(ctx, 19, 3, PAL.stoneLight, 10, 4);
    px(ctx, 4, 12, PAL.stoneDark, 32, 6);
    px(ctx, 6, 5, '#41803c', 9, 3);
    px(ctx, 25, 10, '#52995c', 8, 3);
    scene.textures.addCanvas('ruin_wall', canvas);
  }

  // Ancient Ruin Statue (22x36)
  {
    const { canvas, ctx } = createCanvas(22, 36);
    px(ctx, 2, 30, 'rgba(0,0,0,0.3)', 18, 4);
    px(ctx, 3, 22, PAL.outline, 16, 10);
    px(ctx, 4, 23, PAL.stoneBase, 14, 8);
    px(ctx, 6, 10, PAL.outline, 10, 14);
    px(ctx, 7, 11, PAL.stoneLight, 8, 11);
    px(ctx, 7, 3, PAL.outline, 8, 8);
    px(ctx, 8, 4, PAL.stoneLight, 6, 6);
    px(ctx, 8, 3, '#41803c', 5, 2);
    px(ctx, 6, 24, '#52995c', 5, 3);
    scene.textures.addCanvas('ruin_statue', canvas);
  }

  // Pond Reeds (16x16)
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 3, 6, '#3a662c', 2, 9);
    px(ctx, 7, 4, '#487d38', 2, 11);
    px(ctx, 11, 7, '#3a662c', 2, 8);
    px(ctx, 7, 2, '#7d4d30', 2, 3);
    px(ctx, 3, 4, '#7d4d30', 2, 3);
    scene.textures.addCanvas('pond_reeds', canvas);
  }

  // Wild Fern (16x14)
  {
    const { canvas, ctx } = createCanvas(16, 14);
    px(ctx, 6, 9, PAL.grassDeep, 4, 4);
    px(ctx, 2, 6, PAL.leafDark, 5, 4);
    px(ctx, 9, 6, PAL.leafDark, 5, 4);
    px(ctx, 4, 4, PAL.leafMid, 8, 5);
    px(ctx, 6, 3, PAL.leafLight, 4, 3);
    scene.textures.addCanvas('wild_fern', canvas);
  }

  // Open Treasure Chest (18x16)
  {
    const { canvas, ctx } = createCanvas(18, 16);
    px(ctx, 1, 2, PAL.outline, 16, 13);
    px(ctx, 2, 3, PAL.woodDark, 14, 4);
    px(ctx, 2, 7, '#181014', 14, 3);
    px(ctx, 2, 10, PAL.woodMid, 14, 4);
    px(ctx, 2, 9, PAL.goldDark, 14, 1);
    px(ctx, 7, 9, PAL.gold, 4, 2);
    scene.textures.addCanvas('chest_open', canvas);
  }

  // 2) Cave Tileset (160x16 -> 10 tiles of 16x16)
  // 0: solid void rock, 1: cave stone wall face, 2: dark rock floor A,
  // 3: cracked rock floor B, 4: mossy stone floor, 5: crystal dust floor,
  // 6: underground water pool, 7: wooden mine bridge, 8: secret passage stone,
  // 9: mine gravel/rail floor
  {
    const ts = 16;
    const cols = 10;
    const { canvas, ctx } = createCanvas(ts * cols, ts);

    // 0: Deep cave rock mass
    px(ctx, 0, 0, '#14111a', 16, 16);
    px(ctx, 2, 2, '#1e1926', 6, 5);
    px(ctx, 9, 9, '#1e1926', 5, 4);

    // 1: Cave rock wall face
    let ox = 16;
    px(ctx, ox, 0, '#2a2533', 16, 16);
    px(ctx, ox, 0, '#3a3447', 16, 4);
    px(ctx, ox + 2, 5, '#474057', 6, 4);
    px(ctx, ox + 9, 6, '#211c29', 5, 4);
    px(ctx, ox + 1, 11, '#1d1924', 14, 4);
    px(ctx, ox + 4, 12, '#342e40', 5, 2);

    // 2: Rocky floor A
    ox = 32;
    px(ctx, ox, 0, '#3b3745', 16, 16);
    px(ctx, ox + 3, 4, '#484354', 3, 2);
    px(ctx, ox + 10, 10, '#302c38', 3, 2);
    px(ctx, ox + 6, 12, '#484354', 2, 2);

    // 3: Cracked rocky floor B
    ox = 48;
    px(ctx, ox, 0, '#363240', 16, 16);
    px(ctx, ox + 2, 3, '#292530', 4, 1);
    px(ctx, ox + 5, 4, '#292530', 2, 3);
    px(ctx, ox + 9, 8, '#484354', 4, 2);
    px(ctx, ox + 11, 3, '#4c4759', 2, 2);

    // 4: Damp mossy cave floor
    ox = 64;
    px(ctx, ox, 0, '#383642', 16, 16);
    px(ctx, ox + 2, 3, '#3b6641', 5, 3);
    px(ctx, ox + 9, 10, '#4c804e', 4, 3);
    px(ctx, ox + 4, 11, '#2b4a30', 3, 2);

    // 5: Crystal-flecked floor
    ox = 80;
    px(ctx, ox, 0, '#363345', 16, 16);
    px(ctx, ox + 4, 5, '#4e4963', 4, 3);
    px(ctx, ox + 5, 6, '#62cbe8', 1, 1);
    px(ctx, ox + 11, 11, '#b57be8', 1, 1);
    px(ctx, ox + 12, 4, '#62cbe8', 1, 1);

    // 6: Underground water puddle
    ox = 96;
    px(ctx, ox, 0, '#224566', 16, 16);
    px(ctx, ox + 2, 2, '#2d5c85', 12, 12);
    px(ctx, ox + 4, 5, '#4b8bb8', 5, 2);
    px(ctx, ox + 8, 10, '#6ca9d4', 4, 1);

    // 7: Wooden mine plank bridge
    ox = 112;
    px(ctx, ox, 0, '#694127', 16, 16);
    for (let py = 0; py < 16; py += 4) {
      px(ctx, ox, py, '#4a2c19', 16, 1);
      px(ctx, ox + 1, py + 1, '#855333', 14, 2);
    }

    // 8: Secret passage floor
    ox = 128;
    px(ctx, ox, 0, '#332f3d', 16, 16);
    px(ctx, ox + 3, 3, '#41803c', 3, 2);
    px(ctx, ox + 9, 9, '#484257', 4, 3);

    // 9: Mine gravel & rail track floor
    ox = 144;
    px(ctx, ox, 0, '#453e3c', 16, 16);
    px(ctx, ox + 2, 3, '#5c524d', 3, 2);
    px(ctx, ox + 10, 11, '#5c524d', 3, 2);
    px(ctx, ox + 3, 0, '#6d7787', 2, 16);
    px(ctx, ox + 11, 0, '#6d7787', 2, 16);
    px(ctx, ox + 2, 5, '#593622', 12, 2);
    px(ctx, ox + 2, 12, '#593622', 12, 2);

    scene.textures.addCanvas('cave_tileset', canvas);
  }

  // 3) Cave Interior Props
  // Glowing Crystal Clusters (Blue & Purple, 20x26)
  for (const spec of [
    { key: 'cave_crystal_blue', dark: '#1f5375', mid: '#3da8cc', hi: '#a3f0ff' },
    { key: 'cave_crystal_purple', dark: '#4d236b', mid: '#9b4fd4', hi: '#e5b8ff' },
  ]) {
    const { canvas, ctx } = createCanvas(20, 26);
    px(ctx, 3, 20, 'rgba(0,0,0,0.3)', 14, 4);
    // Base stone
    px(ctx, 4, 17, PAL.outline, 12, 6);
    px(ctx, 5, 18, '#4a4554', 10, 4);
    // Left shard
    px(ctx, 3, 9, PAL.outline, 5, 11);
    px(ctx, 4, 10, spec.mid, 3, 9);
    px(ctx, 4, 11, spec.hi, 1, 5);
    // Center tall shard
    px(ctx, 7, 3, PAL.outline, 6, 17);
    px(ctx, 8, 4, spec.mid, 4, 15);
    px(ctx, 9, 5, spec.hi, 2, 8);
    // Right shard
    px(ctx, 12, 10, PAL.outline, 5, 10);
    px(ctx, 13, 11, spec.dark, 3, 8);
    px(ctx, 13, 12, spec.mid, 2, 5);
    scene.textures.addCanvas(spec.key, canvas);
  }

  // Stalagmite / Rock Spire (18x26)
  {
    const { canvas, ctx } = createCanvas(18, 26);
    px(ctx, 2, 20, 'rgba(0,0,0,0.32)', 14, 4);
    px(ctx, 3, 12, PAL.outline, 12, 11);
    px(ctx, 5, 6, PAL.outline, 8, 8);
    px(ctx, 7, 2, PAL.outline, 4, 6);
    px(ctx, 4, 13, '#5c5766', 10, 9);
    px(ctx, 6, 7, '#6e687a', 6, 8);
    px(ctx, 8, 3, '#8a8396', 2, 6);
    px(ctx, 10, 11, '#3d3945', 4, 11);
    scene.textures.addCanvas('stalagmite', canvas);
  }

  // Glowing Cave Mushrooms (16x14)
  {
    const { canvas, ctx } = createCanvas(16, 14);
    px(ctx, 4, 8, '#d9d0c1', 2, 5);
    px(ctx, 10, 9, '#d9d0c1', 2, 4);
    px(ctx, 2, 4, PAL.outline, 6, 5);
    px(ctx, 3, 5, '#4fd4c6', 4, 3);
    px(ctx, 4, 5, '#b8fff6', 2, 1);
    px(ctx, 8, 6, PAL.outline, 6, 4);
    px(ctx, 9, 7, '#68b8ff', 4, 2);
    scene.textures.addCanvas('cave_mushroom', canvas);
  }

  // Collectible Ore & Crystal Veins (24x20)
  for (const spec of [
    { key: 'vein_iron', ore: '#a8c2d9', hi: '#e1eef7' },
    { key: 'vein_steel', ore: '#6ca9d4', hi: '#d6f0ff' },
    { key: 'vein_crystal', ore: '#b86be8', hi: '#f2d6ff' },
    { key: 'vein_depleted', ore: '#47434d', hi: '#5a5561' },
  ]) {
    const { canvas, ctx } = createCanvas(24, 20);
    px(ctx, 2, 14, 'rgba(0,0,0,0.3)', 20, 4);
    px(ctx, 3, 4, PAL.outline, 18, 13);
    px(ctx, 4, 5, '#595463', 16, 11);
    px(ctx, 5, 5, '#706a7d', 10, 5);
    px(ctx, 6, 7, spec.ore, 4, 3);
    px(ctx, 6, 7, spec.hi, 2, 1);
    px(ctx, 13, 9, spec.ore, 5, 3);
    px(ctx, 14, 9, spec.hi, 2, 1);
    px(ctx, 9, 12, spec.ore, 3, 2);
    scene.textures.addCanvas(spec.key, canvas);
  }

  // Prominent Glowing Purple Crystal Vein (24x24) for Royal Quest 3
  {
    const { canvas, ctx } = createCanvas(24, 24);
    px(ctx, 2, 18, 'rgba(0,0,0,0.34)', 20, 4);
    // Dark cave rock base
    px(ctx, 3, 11, PAL.outline, 18, 10);
    px(ctx, 4, 12, '#484252', 16, 8);
    px(ctx, 5, 12, '#5f586b', 10, 4);
    // Left glowing shard
    px(ctx, 4, 6, PAL.outline, 5, 9);
    px(ctx, 5, 7, '#7e30ba', 3, 7);
    px(ctx, 5, 8, '#c77dff', 2, 4);
    px(ctx, 6, 8, '#f4d6ff', 1, 2);
    // Center tall shard
    px(ctx, 9, 2, PAL.outline, 6, 13);
    px(ctx, 10, 3, '#5e238c', 4, 11);
    px(ctx, 10, 4, '#b359ff', 3, 8);
    px(ctx, 11, 4, '#f4d6ff', 1, 5);
    // Right shard
    px(ctx, 15, 7, PAL.outline, 5, 8);
    px(ctx, 16, 8, '#7e30ba', 3, 6);
    px(ctx, 16, 8, '#d28eff', 2, 4);
    px(ctx, 17, 9, '#ffffff', 1, 2);
    scene.textures.addCanvas('vein_purple_crystal', canvas);
  }

  // Mine Cart (32x24)
  {
    const { canvas, ctx } = createCanvas(32, 24);
    px(ctx, 3, 18, 'rgba(0,0,0,0.3)', 26, 4);
    px(ctx, 4, 6, PAL.outline, 24, 12);
    px(ctx, 5, 7, '#593622', 22, 10);
    px(ctx, 6, 8, '#7d4d30', 20, 4);
    // Steel straps & ore heap
    px(ctx, 10, 7, PAL.steelDark, 2, 10);
    px(ctx, 20, 7, PAL.steelDark, 2, 10);
    px(ctx, 8, 4, '#6d7787', 16, 4);
    px(ctx, 11, 3, '#a8c2d9', 4, 3);
    px(ctx, 17, 4, '#f0b429', 3, 2);
    // Wheels
    px(ctx, 6, 17, PAL.outline, 5, 5);
    px(ctx, 7, 18, PAL.steelMid, 3, 3);
    px(ctx, 21, 17, PAL.outline, 5, 5);
    px(ctx, 22, 18, PAL.steelMid, 3, 3);
    scene.textures.addCanvas('mine_cart', canvas);
  }

  // Wooden Mine Support Beam (18x34)
  {
    const { canvas, ctx } = createCanvas(18, 34);
    px(ctx, 3, 28, 'rgba(0,0,0,0.28)', 12, 4);
    px(ctx, 2, 2, PAL.outline, 14, 6);
    px(ctx, 3, 3, PAL.woodMid, 12, 4);
    px(ctx, 5, 7, PAL.outline, 8, 24);
    px(ctx, 6, 8, PAL.woodDark, 6, 22);
    px(ctx, 7, 8, PAL.woodLight, 2, 21);
    scene.textures.addCanvas('mine_beam', canvas);
  }

  // Hanging Secret Passage Vines (32x24)
  {
    const { canvas, ctx } = createCanvas(32, 24);
    for (const vx of [2, 8, 15, 22, 27]) {
      const len = 14 + (vx % 7);
      px(ctx, vx, 0, '#264d2b', 4, len);
      px(ctx, vx + 1, 1, '#3d7a47', 2, len - 2);
      px(ctx, vx - 1, Math.floor(len / 2), '#52995c', 3, 3);
    }
    scene.textures.addCanvas('cave_vines', canvas);
  }

  // Glowing Secret Rune Stone (18x18)
  {
    const { canvas, ctx } = createCanvas(18, 18);
    px(ctx, 2, 2, PAL.outline, 14, 14);
    px(ctx, 3, 3, '#454052', 12, 12);
    px(ctx, 8, 5, '#54c8e8', 2, 8);
    px(ctx, 5, 7, '#54c8e8', 8, 2);
    px(ctx, 6, 10, '#baf2ff', 6, 2);
    scene.textures.addCanvas('cave_rune', canvas);
  }

  // 4) New 16x16 UI Item Icons
  // Steel Ore Icon
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 3, 4, PAL.outline, 10, 9);
    px(ctx, 4, 5, '#4f6278', 8, 7);
    px(ctx, 5, 6, '#7cb8e8', 3, 3);
    px(ctx, 9, 8, '#d6f0ff', 2, 2);
    scene.textures.addCanvas('icon_steel_ore', canvas);
  }

  // Rare Crystal Icon
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 6, 1, PAL.outline, 4, 13);
    px(ctx, 3, 5, PAL.outline, 10, 8);
    px(ctx, 7, 2, '#9b4fd4', 2, 11);
    px(ctx, 4, 6, '#6ca9d4', 3, 6);
    px(ctx, 9, 6, '#b86be8', 3, 6);
    px(ctx, 7, 3, '#f2d6ff', 1, 5);
    scene.textures.addCanvas('icon_rare_crystal', canvas);
  }

  // Purple Crystal Icon (Quest Item)
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 5, 1, PAL.outline, 6, 13);
    px(ctx, 2, 5, PAL.outline, 12, 9);
    px(ctx, 6, 2, '#9b4fd4', 4, 11);
    px(ctx, 3, 6, '#7e30ba', 3, 7);
    px(ctx, 10, 6, '#b359ff', 3, 7);
    px(ctx, 7, 3, '#f4d6ff', 2, 6);
    px(ctx, 4, 7, '#e5b8ff', 1, 3);
    px(ctx, 11, 7, '#f4d6ff', 1, 3);
    scene.textures.addCanvas('icon_purple_crystal', canvas);
  }

  // Guardian Shield Icon
  {
    const { canvas, ctx } = createCanvas(16, 16);
    px(ctx, 3, 2, PAL.outline, 10, 10);
    px(ctx, 5, 11, PAL.outline, 6, 3);
    px(ctx, 4, 3, PAL.gold, 8, 8);
    px(ctx, 5, 4, '#2e4d6e', 6, 7);
    px(ctx, 6, 11, '#2e4d6e', 4, 2);
    px(ctx, 7, 5, '#62cbe8', 2, 5);
    px(ctx, 6, 6, '#baf2ff', 4, 2);
    scene.textures.addCanvas('icon_shield_guardian', canvas);
  }
}

// 48x48 Pixel-Art Dialogue Portraits (sprite sheets with expression frames)
function drawPortraitBackdrop(ctx, ox, oy, outerColor, innerColor, accentColor) {
  px(ctx, ox, oy, outerColor, 48, 48);
  px(ctx, ox + 2, oy + 2, innerColor, 44, 44);
  px(ctx, ox + 5, oy + 5, outerColor, 38, 38);
  px(ctx, ox + 6, oy + 6, innerColor, 36, 36);
  // Subtle corner filigree pixels
  px(ctx, ox + 2, oy + 2, accentColor, 3, 1);
  px(ctx, ox + 2, oy + 2, accentColor, 1, 3);
  px(ctx, ox + 43, oy + 2, accentColor, 3, 1);
  px(ctx, ox + 45, oy + 2, accentColor, 1, 3);
  px(ctx, ox + 2, oy + 45, accentColor, 3, 1);
  px(ctx, ox + 2, oy + 43, accentColor, 1, 3);
  px(ctx, ox + 43, oy + 45, accentColor, 3, 1);
  px(ctx, ox + 45, oy + 43, accentColor, 1, 3);
}

function registerPortraitFrames(scene, key, canvas, frameCount) {
  scene.textures.addCanvas(key, canvas);
  const tex = scene.textures.get(key);
  for (let i = 0; i < frameCount; i++) {
    tex.add(i, 0, i * 48, 0, 48, 48);
  }
}

function drawKingPortraitFrame(ctx, ox, oy, expr) {
  // expr: 0 = stern, 1 = commanding, 2 = pleased
  drawPortraitBackdrop(ctx, ox, oy, '#241117', '#3d1c22', PAL.goldDark);

  // Royal crimson shoulders & mantle
  px(ctx, ox + 6, oy + 32, PAL.outline, 36, 16);
  px(ctx, ox + 7, oy + 33, PAL.roofRedDark, 34, 15);
  px(ctx, ox + 10, oy + 33, PAL.capeRed, 28, 15);
  // Gold embroidered shoulder trim
  px(ctx, ox + 9, oy + 33, PAL.goldDark, 4, 3);
  px(ctx, ox + 35, oy + 33, PAL.goldDark, 4, 3);
  px(ctx, ox + 10, oy + 34, PAL.gold, 2, 2);
  px(ctx, ox + 36, oy + 34, PAL.gold, 2, 2);

  // White ermine fur collar
  px(ctx, ox + 11, oy + 31, PAL.outline, 26, 6);
  px(ctx, ox + 12, oy + 32, '#f5efe6', 24, 4);
  px(ctx, ox + 14, oy + 33, PAL.outline, 1, 2);
  px(ctx, ox + 19, oy + 34, PAL.outline, 1, 1);
  px(ctx, ox + 28, oy + 34, PAL.outline, 1, 1);
  px(ctx, ox + 33, oy + 33, PAL.outline, 1, 2);

  // Royal gold chain & central ruby medallion
  px(ctx, ox + 21, oy + 36, PAL.goldDark, 6, 12);
  px(ctx, ox + 22, oy + 36, PAL.gold, 4, 12);
  px(ctx, ox + 20, oy + 37, PAL.outline, 8, 6);
  px(ctx, ox + 21, oy + 38, PAL.gold, 6, 4);
  px(ctx, ox + 23, oy + 39, PAL.capeRed, 2, 2);
  px(ctx, ox + 23, oy + 39, '#fff3b0', 1, 1);

  // Hint of golden scepter on right
  px(ctx, ox + 40, oy + 26, PAL.outline, 4, 22);
  px(ctx, ox + 41, oy + 27, PAL.goldDark, 2, 21);
  px(ctx, ox + 39, oy + 23, PAL.outline, 6, 5);
  px(ctx, ox + 40, oy + 24, PAL.gold, 4, 3);
  px(ctx, ox + 41, oy + 24, '#fff3b0', 1, 1);

  // Neck
  px(ctx, ox + 20, oy + 28, PAL.skinShade, 8, 5);

  // Hair & ears behind head
  px(ctx, ox + 12, oy + 15, PAL.outline, 24, 15);
  px(ctx, ox + 13, oy + 18, PAL.skinShade, 2, 5);
  px(ctx, ox + 33, oy + 18, PAL.skinShade, 2, 5);
  px(ctx, ox + 14, oy + 15, '#3b281e', 20, 6);

  // Face
  px(ctx, ox + 15, oy + 13, PAL.skin, 18, 16);
  px(ctx, ox + 15, oy + 13, PAL.skinShade, 18, 2);
  px(ctx, ox + 15, oy + 22, PAL.skinShade, 2, 4);
  px(ctx, ox + 31, oy + 22, PAL.skinShade, 2, 4);

  // Nose
  px(ctx, ox + 23, oy + 20, PAL.skinShade, 2, 4);
  px(ctx, ox + 22, oy + 23, '#bf855c', 4, 1);

  // Brows & Eyes by expression
  if (expr === 0) {
    // Stern & authoritative
    px(ctx, ox + 17, oy + 17, '#2b1d15', 5, 2);
    px(ctx, ox + 20, oy + 18, '#2b1d15', 2, 2);
    px(ctx, ox + 26, oy + 17, '#2b1d15', 5, 2);
    px(ctx, ox + 26, oy + 18, '#2b1d15', 2, 2);
  } else if (expr === 1) {
    // Commanding / speaking
    px(ctx, ox + 17, oy + 16, '#2b1d15', 5, 2);
    px(ctx, ox + 20, oy + 17, '#2b1d15', 2, 2);
    px(ctx, ox + 26, oy + 16, '#2b1d15', 5, 2);
    px(ctx, ox + 26, oy + 17, '#2b1d15', 2, 2);
  } else {
    // Pleased / dignified approval
    px(ctx, ox + 17, oy + 16, '#3b281e', 5, 1);
    px(ctx, ox + 26, oy + 16, '#3b281e', 5, 1);
  }

  // Eyes with catchlights
  px(ctx, ox + 18, oy + 19, '#f5efe6', 3, 2);
  px(ctx, ox + 19, oy + 19, PAL.outline, 2, 2);
  px(ctx, ox + 19, oy + 19, '#ffffff', 1, 1);
  px(ctx, ox + 27, oy + 19, '#f5efe6', 3, 2);
  px(ctx, ox + 27, oy + 19, PAL.outline, 2, 2);
  px(ctx, ox + 27, oy + 19, '#ffffff', 1, 1);

  // Sculpted Royal Beard & Mustache
  px(ctx, ox + 14, oy + 23, PAL.outline, 20, 10);
  px(ctx, ox + 16, oy + 32, PAL.outline, 16, 4);
  px(ctx, ox + 19, oy + 35, PAL.outline, 10, 2);
  px(ctx, ox + 15, oy + 24, '#3b281e', 18, 8);
  px(ctx, ox + 17, oy + 31, '#2b1d15', 14, 4);
  px(ctx, ox + 20, oy + 34, '#2b1d15', 8, 2);
  // Subtle silver-ash beard highlights
  px(ctx, ox + 17, oy + 27, '#6e5c52', 2, 3);
  px(ctx, ox + 29, oy + 27, '#6e5c52', 2, 3);
  px(ctx, ox + 22, oy + 31, '#6e5c52', 4, 2);
  // Mustache
  px(ctx, ox + 17, oy + 24, '#2b1d15', 6, 2);
  px(ctx, ox + 25, oy + 24, '#2b1d15', 6, 2);
  px(ctx, ox + 21, oy + 24, '#4f392c', 6, 1);

  // Mouth inside beard
  if (expr === 1) {
    px(ctx, ox + 21, oy + 26, '#1e1212', 6, 2);
    px(ctx, ox + 22, oy + 26, '#d99a7e', 4, 1);
  } else if (expr === 2) {
    px(ctx, ox + 21, oy + 26, PAL.skin, 6, 1);
    px(ctx, ox + 20, oy + 25, '#e8b38c', 1, 1);
    px(ctx, ox + 27, oy + 25, '#e8b38c', 1, 1);
  } else {
    px(ctx, ox + 21, oy + 26, '#d49a6e', 6, 1);
  }

  // Gleaming Gold Royal Crown
  px(ctx, ox + 13, oy + 4, PAL.outline, 22, 11);
  px(ctx, ox + 14, oy + 9, PAL.goldDark, 20, 5);
  px(ctx, ox + 14, oy + 10, PAL.gold, 20, 3);
  // Crown spires
  px(ctx, ox + 14, oy + 6, PAL.gold, 4, 4);
  px(ctx, ox + 15, oy + 6, '#fff3b0', 1, 3);
  px(ctx, ox + 22, oy + 4, PAL.gold, 4, 6);
  px(ctx, ox + 23, oy + 5, '#fff3b0', 1, 4);
  px(ctx, ox + 30, oy + 6, PAL.gold, 4, 4);
  px(ctx, ox + 31, oy + 6, '#fff3b0', 1, 3);
  // Crown jewels
  px(ctx, ox + 23, oy + 11, PAL.capeRed, 2, 2);
  px(ctx, ox + 23, oy + 11, '#ff9494', 1, 1);
  px(ctx, ox + 17, oy + 11, '#6ca9d4', 2, 1);
  px(ctx, ox + 29, oy + 11, '#6ca9d4', 2, 1);
}

function drawKnightPortraitFrame(ctx, ox, oy, expr) {
  // expr: 0 = neutral, 1 = serious, 2 = surprised
  drawPortraitBackdrop(ctx, ox, oy, '#161e29', '#253244', PAL.steelMid);

  // Crimson cape behind shoulders
  px(ctx, ox + 6, oy + 32, PAL.outline, 36, 16);
  px(ctx, ox + 7, oy + 33, PAL.capeDark, 34, 15);
  px(ctx, ox + 10, oy + 34, PAL.capeRed, 28, 14);

  // Steel armor torso & pauldrons with gold trim
  px(ctx, ox + 10, oy + 33, PAL.outline, 28, 15);
  px(ctx, ox + 11, oy + 34, PAL.steelDark, 26, 14);
  px(ctx, ox + 13, oy + 34, PAL.steelMid, 22, 11);
  px(ctx, ox + 16, oy + 35, PAL.steelLight, 16, 4);
  // Gold belt/collar accents
  px(ctx, ox + 12, oy + 34, PAL.gold, 4, 2);
  px(ctx, ox + 32, oy + 34, PAL.gold, 4, 2);
  px(ctx, ox + 22, oy + 39, PAL.goldDark, 4, 9);
  px(ctx, ox + 23, oy + 39, PAL.gold, 2, 9);

  // Signature Red Plume Crest
  px(ctx, ox + 20, oy + 2, PAL.outline, 9, 8);
  px(ctx, ox + 21, oy + 3, PAL.capeRed, 7, 5);
  px(ctx, ox + 22, oy + 3, '#e04f4f', 4, 2);
  px(ctx, ox + 20, oy + 6, PAL.capeDark, 4, 2);

  // Steel Knight Helmet & Visor Frame
  px(ctx, ox + 12, oy + 8, PAL.outline, 24, 25);
  px(ctx, ox + 13, oy + 9, PAL.steelMid, 22, 23);
  px(ctx, ox + 15, oy + 10, PAL.steelLight, 18, 5);
  px(ctx, ox + 13, oy + 15, PAL.steelDark, 3, 15);
  px(ctx, ox + 32, oy + 15, PAL.steelDark, 3, 15);

  // Open Visor Face Window
  px(ctx, ox + 16, oy + 15, PAL.outline, 16, 14);
  px(ctx, ox + 17, oy + 16, PAL.skin, 14, 12);
  px(ctx, ox + 17, oy + 16, PAL.skinShade, 14, 2);

  // Chin guard below visor
  px(ctx, ox + 15, oy + 28, PAL.steelMid, 18, 4);
  px(ctx, ox + 20, oy + 29, PAL.goldDark, 8, 2);

  // Eyes & Brows by expression
  if (expr === 0) {
    // Neutral: calm steady knightly gaze
    px(ctx, ox + 18, oy + 18, '#4a2c1d', 4, 1);
    px(ctx, ox + 26, oy + 18, '#4a2c1d', 4, 1);
    px(ctx, ox + 19, oy + 20, '#f5efe6', 3, 2);
    px(ctx, ox + 20, oy + 20, PAL.outline, 2, 2);
    px(ctx, ox + 20, oy + 20, '#ffffff', 1, 1);
    px(ctx, ox + 26, oy + 20, '#f5efe6', 3, 2);
    px(ctx, ox + 26, oy + 20, PAL.outline, 2, 2);
    px(ctx, ox + 26, oy + 20, '#ffffff', 1, 1);
    px(ctx, ox + 22, oy + 25, '#a86b4c', 4, 1);
  } else if (expr === 1) {
    // Serious: determined furrowed brows
    px(ctx, ox + 18, oy + 18, '#3b2116', 4, 1);
    px(ctx, ox + 20, oy + 19, '#3b2116', 2, 1);
    px(ctx, ox + 26, oy + 18, '#3b2116', 4, 1);
    px(ctx, ox + 26, oy + 19, '#3b2116', 2, 1);
    px(ctx, ox + 19, oy + 20, '#f5efe6', 3, 2);
    px(ctx, ox + 20, oy + 20, PAL.outline, 2, 2);
    px(ctx, ox + 20, oy + 20, '#ffffff', 1, 1);
    px(ctx, ox + 26, oy + 20, '#f5efe6', 3, 2);
    px(ctx, ox + 26, oy + 20, PAL.outline, 2, 2);
    px(ctx, ox + 26, oy + 20, '#ffffff', 1, 1);
    px(ctx, ox + 21, oy + 25, '#8c5338', 6, 1);
  } else {
    // Surprised: raised brows, wide eyes, small open mouth
    px(ctx, ox + 18, oy + 17, '#4a2c1d', 4, 1);
    px(ctx, ox + 26, oy + 17, '#4a2c1d', 4, 1);
    px(ctx, ox + 18, oy + 19, '#f5efe6', 4, 3);
    px(ctx, ox + 20, oy + 20, PAL.outline, 2, 2);
    px(ctx, ox + 20, oy + 19, '#ffffff', 1, 1);
    px(ctx, ox + 26, oy + 19, '#f5efe6', 4, 3);
    px(ctx, ox + 26, oy + 20, PAL.outline, 2, 2);
    px(ctx, ox + 27, oy + 19, '#ffffff', 1, 1);
    px(ctx, ox + 22, oy + 24, '#592c24', 4, 3);
    px(ctx, ox + 23, oy + 25, '#9e4747', 2, 1);
  }

  // Nose
  px(ctx, ox + 23, oy + 21, PAL.skinShade, 2, 2);
}

function drawArchetypePortrait(ctx, cfg) {
  drawPortraitBackdrop(ctx, 0, 0, cfg.bgOuter, cfg.bgInner, cfg.accent);

  // Shoulders
  px(ctx, 8, 32, PAL.outline, 32, 16);
  px(ctx, 9, 33, cfg.tunic, 30, 15);
  px(ctx, 15, 34, cfg.apron, 18, 14);

  // Neck & Head
  px(ctx, 20, 27, PAL.skinShade, 8, 6);
  px(ctx, 13, 10, PAL.outline, 22, 20);
  px(ctx, 14, 11, PAL.skin, 20, 18);
  px(ctx, 14, 11, cfg.hair, 20, 5);

  if (cfg.hat === 'helm') {
    px(ctx, 12, 8, PAL.outline, 24, 11);
    px(ctx, 13, 9, PAL.steelMid, 22, 9);
    px(ctx, 15, 10, PAL.steelLight, 18, 3);
    px(ctx, 22, 13, PAL.steelDark, 4, 6);
  } else if (cfg.hat === 'straw') {
    px(ctx, 8, 12, PAL.outline, 32, 4);
    px(ctx, 9, 13, '#d9b45b', 30, 2);
    px(ctx, 13, 7, PAL.outline, 22, 6);
    px(ctx, 14, 8, '#e8c96b', 20, 4);
  } else if (cfg.hat === 'hood') {
    px(ctx, 11, 8, PAL.outline, 26, 20);
    px(ctx, 12, 9, cfg.tunic, 24, 18);
    px(ctx, 15, 13, PAL.skin, 18, 14);
    px(ctx, 16, 13, cfg.hair, 16, 3);
  }

  // Eyes & Mouth
  px(ctx, 18, 19, PAL.outline, 2, 3);
  px(ctx, 28, 19, PAL.outline, 2, 3);
  px(ctx, 18, 19, '#ffffff', 1, 1);
  px(ctx, 28, 19, '#ffffff', 1, 1);

  if (cfg.beard) {
    px(ctx, 14, 23, cfg.hair, 20, 8);
    px(ctx, 17, 29, cfg.hair, 14, 4);
  } else {
    px(ctx, 21, 25, '#a86b4c', 6, 1);
  }
}

function generateDialoguePortraits(scene) {
  // 1) Kral Ahmet Han Hazretleri (3 expressions: stern, commanding, pleased)
  {
    const { canvas, ctx } = createCanvas(48 * 3, 48);
    for (let i = 0; i < 3; i++) {
      drawKingPortraitFrame(ctx, i * 48, 0, i);
    }
    registerPortraitFrames(scene, 'portrait_king', canvas, 3);
  }

  // 2) Şövalye Kaan (3 expressions: neutral, serious, surprised)
  {
    const { canvas, ctx } = createCanvas(48 * 3, 48);
    for (let i = 0; i < 3; i++) {
      drawKnightPortraitFrame(ctx, i * 48, 0, i);
    }
    registerPortraitFrames(scene, 'portrait_knight', canvas, 3);
  }

  // 3) Extensible archetype portraits for Blacksmith, Villager, Guard, Elder, Boss
  const archetypes = [
    {
      key: 'portrait_blacksmith',
      bgOuter: '#291812',
      bgInner: '#47281a',
      accent: '#e88b2e',
      tunic: '#6b3e26',
      apron: '#3b3538',
      hair: '#4a2c1d',
      hat: null,
      beard: true,
    },
    {
      key: 'portrait_villager',
      bgOuter: '#19291a',
      bgInner: '#29452a',
      accent: '#88c967',
      tunic: '#4d7c47',
      apron: '#d4b483',
      hair: '#8c532b',
      hat: 'straw',
      beard: false,
    },
    {
      key: 'portrait_guard',
      bgOuter: '#162030',
      bgInner: '#24354f',
      accent: PAL.steelMid,
      tunic: '#3b5b8c',
      apron: '#9fb3c8',
      hair: '#2e2624',
      hat: 'helm',
      beard: false,
    },
    {
      key: 'portrait_elder',
      bgOuter: '#23182b',
      bgInner: '#3a2747',
      accent: '#c7b8d6',
      tunic: '#6c497a',
      apron: '#c7b8d6',
      hair: '#d9e2ec',
      hat: 'hood',
      beard: false,
    },
  ];

  for (const cfg of archetypes) {
    const { canvas, ctx } = createCanvas(48, 48);
    drawArchetypePortrait(ctx, cfg);
    registerPortraitFrames(scene, cfg.key, canvas, 1);
  }

  // 4) Ancient Cave Guardian Boss Portrait
  {
    const { canvas, ctx } = createCanvas(48, 48);
    drawPortraitBackdrop(ctx, 0, 0, '#0d1522', '#17293d', '#62cbe8');
    // Jagged stone horns
    px(ctx, 7, 5, PAL.outline, 8, 12);
    px(ctx, 8, 6, '#5c6b7a', 6, 10);
    px(ctx, 33, 5, PAL.outline, 8, 12);
    px(ctx, 34, 6, '#5c6b7a', 6, 10);
    // Massive stone shoulders & crystalline core
    px(ctx, 5, 32, PAL.outline, 38, 16);
    px(ctx, 6, 33, '#3b4856', 36, 15);
    px(ctx, 20, 35, '#2b88a8', 8, 12);
    px(ctx, 22, 36, '#8cf0ff', 4, 8);
    // Stone visage
    px(ctx, 11, 10, PAL.outline, 26, 24);
    px(ctx, 12, 11, '#4c5966', 24, 22);
    px(ctx, 14, 12, '#69798a', 20, 5);
    // Glowing cyan rune & eyes
    px(ctx, 22, 14, '#62cbe8', 4, 4);
    px(ctx, 23, 15, '#e0fbff', 2, 2);
    px(ctx, 15, 20, '#0d1522', 6, 4);
    px(ctx, 27, 20, '#0d1522', 6, 4);
    px(ctx, 16, 21, '#62cbe8', 4, 2);
    px(ctx, 28, 21, '#62cbe8', 4, 2);
    px(ctx, 17, 21, '#e0fbff', 2, 1);
    px(ctx, 29, 21, '#e0fbff', 2, 1);
    // Stone jaw
    px(ctx, 16, 28, '#28323d', 16, 3);
    registerPortraitFrames(scene, 'portrait_boss', canvas, 1);
  }
}

function generateFinalQuestAssets(scene) {
  // 1) Colossal Dark Portal (96x112 x 4 animated frames)
  {
    const fw = 96;
    const fh = 112;
    const frames = 4;
    const { canvas, ctx } = createCanvas(fw * frames, fh);

    for (let f = 0; f < frames; f++) {
      const ox = f * fw;
      // Base shadow & rune dais
      px(ctx, ox + 10, 100, 'rgba(10, 4, 18, 0.55)', 76, 10);
      px(ctx, ox + 12, 92, '#140c1c', 72, 12);
      px(ctx, ox + 16, 94, '#2a183b', 64, 8);
      px(ctx, ox + 20, 96, f % 2 === 0 ? '#7c3aed' : '#a855f7', 56, 3);

      // Left & right obsidian monolith pillars + jagged horns
      px(ctx, ox + 12, 22, '#0d0814', 18, 72);
      px(ctx, ox + 66, 22, '#0d0814', 18, 72);
      px(ctx, ox + 14, 24, '#271936', 14, 68);
      px(ctx, ox + 68, 24, '#271936', 14, 68);
      px(ctx, ox + 17, 26, '#3d2854', 5, 64);
      px(ctx, ox + 71, 26, '#3d2854', 5, 64);

      // Jagged top arch crown & horns
      px(ctx, ox + 18, 10, '#0d0814', 60, 18);
      px(ctx, ox + 24, 4, '#0d0814', 48, 12);
      px(ctx, ox + 10, 12, '#0d0814', 10, 14);
      px(ctx, ox + 76, 12, '#0d0814', 10, 14);
      px(ctx, ox + 20, 12, '#2c1c3d', 56, 14);
      px(ctx, ox + 28, 6, '#3d2854', 40, 10);
      px(ctx, ox + 43, 2, '#6c2bd9', 10, 8);
      px(ctx, ox + 46, 3, '#e5b8ff', 4, 4);

      // Glowing carved runes on pillars
      const runeColor = f % 2 === 0 ? '#b359ff' : '#e5b8ff';
      for (const ry of [32, 46, 60, 74]) {
        px(ctx, ox + 19, ry, runeColor, 3, 5);
        px(ctx, ox + 74, ry, runeColor, 3, 5);
      }

      // Swirling dark void & purple vortex interior
      px(ctx, ox + 28, 24, '#090312', 40, 70);
      px(ctx, ox + 30, 26, '#210a3b', 36, 66);
      px(ctx, ox + 33, 30, '#44127a', 30, 58);

      // Animated swirling tendrils & core
      const shiftY = (f * 6) % 16;
      const shiftX = f === 1 ? 2 : f === 3 ? -2 : 0;
      px(ctx, ox + 36 + shiftX, 34, '#7c3aed', 24, 48);
      px(ctx, ox + 40 - shiftX, 38 + (f % 2) * 2, '#a855f7', 16, 40);
      px(ctx, ox + 43, 44, '#0c0414', 10, 26);
      px(ctx, ox + 45 + shiftX, 49, '#e9d5ff', 6, 14);
      px(ctx, ox + 47, 52 + (f % 2), '#ffffff', 2, 7);

      // Orbiting energy sparks inside frame
      px(ctx, ox + 32, 34 + shiftY, '#e5b8ff', 3, 3);
      px(ctx, ox + 61, 78 - shiftY, '#c084fc', 3, 3);
      px(ctx, ox + 34 + (f * 5) % 24, 30, '#ffffff', 2, 2);
      px(ctx, ox + 60 - (f * 5) % 24, 82, '#d8b4fe', 2, 2);
    }

    scene.textures.addCanvas('dark_portal', canvas);
    const tex = scene.textures.get('dark_portal');
    for (let i = 0; i < frames; i++) {
      tex.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  // 2) Closed / Inert Dark Portal (96x112)
  {
    const { canvas, ctx } = createCanvas(96, 112);
    px(ctx, 10, 100, 'rgba(10, 10, 14, 0.45)', 76, 10);
    px(ctx, 12, 92, '#1c1824', 72, 12);
    px(ctx, 16, 94, '#363240', 64, 8);
    px(ctx, 12, 24, '#14111a', 18, 70);
    px(ctx, 66, 24, '#14111a', 18, 70);
    px(ctx, 14, 26, '#363240', 14, 66);
    px(ctx, 68, 26, '#363240', 14, 66);
    px(ctx, 18, 12, '#14111a', 60, 16);
    px(ctx, 20, 14, '#363240', 56, 12);
    px(ctx, 26, 8, '#474252', 44, 8);
    // Cracked inert runes
    for (const ry of [34, 48, 62, 76]) {
      px(ctx, 19, ry, '#231f2b', 3, 5);
      px(ctx, 74, ry, '#231f2b', 3, 5);
    }
    scene.textures.addCanvas('dark_portal_closed', canvas);
  }

  // 3) Portal Corruption Ground Aura (192x140)
  {
    const { canvas, ctx } = createCanvas(192, 140);
    const cx = 96;
    const cy = 70;
    for (let y = 0; y < 140; y += 2) {
      for (let x = 0; x < 192; x += 2) {
        const dx = (x - cx) / 92;
        const dy = (y - cy) / 64;
        const d = Math.hypot(dx, dy);
        if (d < 0.96) {
          const hash = (x * 37 + y * 53) % 19;
          if (d < 0.55) {
            px(ctx, x, y, hash < 3 ? '#6c2bd9' : '#1b0f29', 2, 2);
          } else if (d < 0.8 || hash < 11) {
            px(ctx, x, y, hash < 2 ? '#8b5cf6' : '#261438', 2, 2);
          }
        }
      }
    }
    // Glowing violet ground fissures
    px(ctx, 56, 66, '#a855f7', 16, 2);
    px(ctx, 118, 64, '#a855f7', 18, 2);
    px(ctx, 74, 86, '#7c3aed', 14, 2);
    px(ctx, 108, 88, '#c084fc', 12, 2);
    px(ctx, 88, 96, '#a855f7', 16, 2);
    scene.textures.addCanvas('portal_corruption_ground', canvas);
  }

  // 4) Portal Dimension Tileset (10 tiles x 16x16)
  // 0: void abyss, 1: chasm cliff wall, 2: dark basalt floor, 3: cracked purple-vein stone,
  // 4: ruin cobble, 5: glowing conduit tile, 6: boss arena ritual stone, 7: void bridge stone,
  // 8: runic border, 9: glowing void rift edge
  {
    const tileSize = 16;
    const cols = 10;
    const { canvas, ctx } = createCanvas(tileSize * cols, tileSize);

    // 0: Void abyss
    px(ctx, 0, 0, '#090410', 16, 16);
    px(ctx, 3, 4, '#24103a', 1, 1);
    px(ctx, 11, 10, '#3a1a5e', 1, 1);
    px(ctx, 7, 13, '#1a0c2b', 2, 1);

    // 1: Chasm cliff wall
    px(ctx, 16, 0, '#180e26', 16, 16);
    px(ctx, 16, 0, '#36214d', 16, 4);
    px(ctx, 18, 6, '#231436', 5, 5);
    px(ctx, 25, 8, '#2b1840', 5, 6);
    px(ctx, 16, 14, '#0c0514', 16, 2);

    // 2: Dark basalt floor
    px(ctx, 32, 0, '#271e36', 16, 16);
    px(ctx, 34, 2, '#332845', 5, 4);
    px(ctx, 41, 9, '#1f172b', 5, 4);
    px(ctx, 35, 11, '#3b2e52', 3, 2);

    // 3: Cracked purple-veined stone
    px(ctx, 48, 0, '#251a36', 16, 16);
    px(ctx, 50, 3, '#322447', 6, 4);
    px(ctx, 52, 7, '#7c3aed', 6, 1);
    px(ctx, 57, 8, '#a855f7', 3, 2);
    px(ctx, 51, 12, '#6c2bd9', 4, 1);

    // 4: Dark ruin cobble
    px(ctx, 64, 0, '#2c243b', 16, 16);
    px(ctx, 65, 1, '#3a304d', 6, 6);
    px(ctx, 72, 1, '#352b47', 7, 6);
    px(ctx, 65, 9, '#352b47', 7, 6);
    px(ctx, 73, 9, '#3a304d', 6, 6);

    // 5: Glowing purple conduit tile
    px(ctx, 80, 0, '#241836', 16, 16);
    px(ctx, 82, 2, '#3b2657', 12, 12);
    px(ctx, 86, 0, '#7c3aed', 4, 16);
    px(ctx, 87, 0, '#d8b4fe', 2, 16);

    // 6: Boss arena ritual stone
    px(ctx, 96, 0, '#211530', 16, 16);
    px(ctx, 97, 1, '#302045', 14, 14);
    px(ctx, 100, 4, '#4c2d73', 8, 8);
    px(ctx, 103, 7, '#a855f7', 2, 2);

    // 7: Void bridge stone
    px(ctx, 112, 0, '#362b4a', 16, 16);
    px(ctx, 112, 0, '#6c2bd9', 1, 16);
    px(ctx, 127, 0, '#6c2bd9', 1, 16);
    px(ctx, 114, 3, '#473961', 12, 4);
    px(ctx, 114, 10, '#473961', 12, 4);

    // 8: Runic border
    px(ctx, 128, 0, '#1f142e', 16, 16);
    px(ctx, 130, 2, '#5b21b6', 12, 12);
    px(ctx, 132, 4, '#2a1842', 8, 8);
    px(ctx, 135, 7, '#c084fc', 2, 2);

    // 9: Glowing void rift edge (collidable)
    px(ctx, 144, 0, '#0d0417', 16, 16);
    px(ctx, 146, 3, '#581c87', 12, 10);
    px(ctx, 149, 6, '#a855f7', 6, 4);
    px(ctx, 151, 7, '#f3e8ff', 2, 2);

    scene.textures.addCanvas('portal_tileset', canvas);
  }

  // 5) Floating Void Rocks (lg 40x32, sm 24x20)
  {
    const { canvas, ctx } = createCanvas(40, 32);
    px(ctx, 4, 6, '#140c1f', 32, 18);
    px(ctx, 6, 8, '#36284a', 28, 12);
    px(ctx, 8, 8, '#4e3c69', 22, 5);
    px(ctx, 10, 22, '#221536', 20, 6);
    px(ctx, 14, 24, '#7c3aed', 12, 4);
    px(ctx, 17, 25, '#d8b4fe', 6, 2);
    scene.textures.addCanvas('void_floating_rock_lg', canvas);
  }
  {
    const { canvas, ctx } = createCanvas(24, 20);
    px(ctx, 3, 4, '#140c1f', 18, 11);
    px(ctx, 5, 5, '#3b2c52', 14, 7);
    px(ctx, 7, 13, '#7c3aed', 10, 3);
    px(ctx, 9, 14, '#e9d5ff', 6, 2);
    scene.textures.addCanvas('void_floating_rock_sm', canvas);
  }

  // 6) Void Crystal Pillar (24x44) & Ruin Pillar (20x40)
  {
    const { canvas, ctx } = createCanvas(24, 44);
    px(ctx, 4, 34, 'rgba(0,0,0,0.4)', 16, 6);
    px(ctx, 5, 10, '#120b1c', 14, 28);
    px(ctx, 7, 12, '#34244a', 10, 24);
    px(ctx, 8, 4, '#120b1c', 8, 10);
    px(ctx, 9, 5, '#9333ea', 6, 8);
    px(ctx, 10, 14, '#7c3aed', 4, 16);
    px(ctx, 11, 16, '#f3e8ff', 2, 10);
    scene.textures.addCanvas('void_crystal_pillar', canvas);
  }
  {
    const { canvas, ctx } = createCanvas(20, 40);
    px(ctx, 3, 32, 'rgba(0,0,0,0.4)', 14, 5);
    px(ctx, 4, 12, '#15101f', 12, 24);
    px(ctx, 6, 14, '#3d334f', 8, 20);
    px(ctx, 6, 10, '#4f4366', 5, 4);
    px(ctx, 8, 20, '#6c2bd9', 4, 3);
    scene.textures.addCanvas('void_ruin_pillar', canvas);
  }

  // 7) Void Energy Barrier (16x48 x 3 frames)
  {
    const fw = 16;
    const fh = 48;
    const { canvas, ctx } = createCanvas(fw * 3, fh);
    for (let f = 0; f < 3; f++) {
      const ox = f * fw;
      px(ctx, ox + 2, 2, '#3b0764', 12, 44);
      px(ctx, ox + 4, 2, '#7c3aed', 8, 44);
      px(ctx, ox + 6, 4 + f * 3, '#e9d5ff', 4, 34);
      px(ctx, ox + 7, 8 + f * 2, '#ffffff', 2, 12);
      px(ctx, ox + 3 + f * 3, 18, '#f0abfc', 3, 4);
      px(ctx, ox + 10 - f * 2, 30, '#f0abfc', 3, 4);
    }
    scene.textures.addCanvas('void_energy_barrier', canvas);
    const tex = scene.textures.get('void_energy_barrier');
    for (let i = 0; i < 3; i++) {
      tex.add(i, 0, i * fw, 0, fw, fh);
    }
  }

  // 8) Dark Overlord Portrait (48x48)
  {
    const { canvas, ctx } = createCanvas(48, 48);
    drawPortraitBackdrop(ctx, 0, 0, '#12071c', '#26103b', '#b359ff');
    // Massive spiked horns
    px(ctx, 5, 3, '#0b0512', 9, 14);
    px(ctx, 7, 5, '#4c1d95', 5, 10);
    px(ctx, 34, 3, '#0b0512', 9, 14);
    px(ctx, 36, 5, '#4c1d95', 5, 10);
    // Dark spiked armor shoulders
    px(ctx, 4, 31, '#0b0512', 40, 17);
    px(ctx, 6, 33, '#2d1c45', 36, 15);
    px(ctx, 20, 35, '#7c3aed', 8, 10);
    px(ctx, 22, 36, '#e9d5ff', 4, 6);
    // Helm & glowing violet eyes
    px(ctx, 11, 10, '#0b0512', 26, 23);
    px(ctx, 13, 11, '#312047', 22, 21);
    px(ctx, 22, 13, '#a855f7', 4, 5);
    px(ctx, 14, 19, '#090312', 7, 4);
    px(ctx, 27, 19, '#090312', 7, 4);
    px(ctx, 15, 20, '#c084fc', 5, 2);
    px(ctx, 28, 20, '#c084fc', 5, 2);
    px(ctx, 17, 20, '#ffffff', 2, 1);
    px(ctx, 29, 20, '#ffffff', 2, 1);
    px(ctx, 16, 27, '#1b1129', 16, 4);
    registerPortraitFrames(scene, 'portrait_dark_overlord', canvas, 1);
  }
}

function generateWinterTileset(scene) {
  const tileSize = 16;
  const cols = 10;
  const { canvas, ctx } = createCanvas(tileSize * cols, tileSize);

  // 0: Snow-covered meadow grass
  px(ctx, 0, 0, '#dce6f2', 16, 16);
  const drifts0 = [
    [1, 2, 5, 2, '#eef5fc'], [9, 4, 4, 2, '#eef5fc'], [3, 9, 6, 2, '#c4d4e6'],
    [11, 11, 4, 2, '#eef5fc'], [2, 13, 3, 2, '#c4d4e6'], [8, 1, 3, 1, '#f5faff'],
  ];
  for (const [x, y, w, h, c] of drifts0) px(ctx, x, y, c, w, h);
  px(ctx, 5, 5, '#9cb2cc', 1, 2);
  px(ctx, 13, 8, '#9cb2cc', 1, 2);
  px(ctx, 8, 13, '#b0c4db', 2, 1);

  // 1: Textured snow variation with soft wind ridges
  let ox = 16;
  px(ctx, ox, 0, '#d3dfed', 16, 16);
  px(ctx, ox + 1, 2, '#e8f1fa', 6, 2);
  px(ctx, ox + 9, 5, '#e8f1fa', 5, 2);
  px(ctx, ox + 2, 8, '#b5c8de', 5, 2);
  px(ctx, ox + 8, 11, '#eef5fc', 6, 2);
  px(ctx, ox + 4, 13, '#b5c8de', 4, 1);
  px(ctx, ox + 12, 2, '#95acc7', 1, 2);
  px(ctx, ox + 6, 6, '#95acc7', 1, 2);

  // 2: Frost-dusted snow meadow (snow puffs + frozen winter twigs)
  ox = 32;
  px(ctx, ox, 0, '#dae4f0', 16, 16);
  px(ctx, ox + 2, 3, '#9db2cc', 2, 2);
  px(ctx, ox + 2, 2, '#f2f7fc', 3, 2);
  px(ctx, ox + 10, 9, '#8c7583', 2, 2);
  px(ctx, ox + 10, 8, '#f2f7fc', 3, 2);
  px(ctx, ox + 5, 13, '#eef5fc', 4, 2);
  px(ctx, ox + 12, 3, '#c0d1e6', 2, 2);

  // 3: Snow-dusted medieval cobblestone road
  ox = 48;
  px(ctx, ox, 0, '#505a6b', 16, 16);
  const cobbles = [
    [1, 1, 5, 4], [7, 1, 8, 4],
    [1, 6, 4, 4], [6, 6, 6, 4], [13, 6, 2, 4],
    [1, 11, 6, 4], [8, 11, 7, 4],
  ];
  for (const [cx, cy, cw, ch] of cobbles) {
    px(ctx, ox + cx, cy, '#7c8699', cw, ch);
    px(ctx, ox + cx, cy, '#dce8f5', Math.max(1, cw - 1), 2);
    px(ctx, ox + cx + 1, cy, '#f2f8ff', Math.max(1, cw - 2), 1);
    px(ctx, ox + cx + 1, cy + ch - 1, '#5d6678', Math.max(1, cw - 1), 1);
  }
  px(ctx, ox + 2, 6, '#e6f0fa', 2, 2);
  px(ctx, ox + 11, 11, '#e6f0fa', 3, 2);

  // 4: Snow-lined village square paving (no green moss, frost in seams)
  ox = 64;
  px(ctx, ox, 0, '#626c7d', 16, 16);
  const plazaStones = [
    [1, 1, 6, 6], [8, 1, 7, 5],
    [1, 8, 6, 7], [8, 7, 7, 8],
  ];
  for (const [x, y, w, h] of plazaStones) {
    px(ctx, ox + x, y, '#8d96a8', w, h);
    px(ctx, ox + x, y, '#e6f0fa', w, 2);
    px(ctx, ox + x + 1, y, '#f4f9ff', Math.max(1, w - 2), 1);
    px(ctx, ox + x, y + h - 1, '#6f788a', w, 1);
  }
  px(ctx, ox + 7, 5, '#dce8f5', 1, 3);
  px(ctx, ox + 1, 7, '#dce8f5', 4, 1);
  px(ctx, ox + 9, 12, '#d5e4f5', 4, 2);

  // 5: Snow-blanketed winter dirt path (frozen earth + snow drifts)
  ox = 80;
  px(ctx, ox, 0, '#8d8988', 16, 16);
  px(ctx, ox + 0, 0, '#dce7f4', 4, 4);
  px(ctx, ox + 12, 0, '#dce7f4', 4, 5);
  px(ctx, ox + 0, 11, '#dce7f4', 5, 5);
  px(ctx, ox + 11, 12, '#dce7f4', 5, 4);
  px(ctx, ox + 3, 2, '#eef5fc', 6, 2);
  px(ctx, ox + 7, 6, '#e2ecf7', 6, 3);
  px(ctx, ox + 2, 7, '#b0b8c4', 4, 2);
  px(ctx, ox + 5, 11, '#eef5fc', 5, 2);
  px(ctx, ox + 9, 3, '#756f6e', 2, 2);
  px(ctx, ox + 3, 10, '#756f6e', 2, 1);

  // 6: Icy winter stream / pond water
  ox = 96;
  px(ctx, ox, 0, '#2e5b84', 16, 16);
  px(ctx, ox + 1, 2, '#4379a6', 14, 4);
  px(ctx, ox + 2, 2, '#cbe4f7', 5, 2);
  px(ctx, ox + 10, 4, '#244a6e', 4, 2);
  px(ctx, ox + 6, 8, '#538eba', 9, 3);
  px(ctx, ox + 8, 9, '#dcf0fc', 5, 2);
  px(ctx, ox + 1, 12, '#a6d2ee', 6, 2);
  px(ctx, ox + 2, 13, '#eef7ff', 3, 1);

  // 7: Snow-dusted wooden bridge
  ox = 112;
  px(ctx, ox, 0, '#362d30', 16, 16);
  for (let y = 1; y < 16; y += 3) {
    px(ctx, ox + 1, y, '#66544d', 14, 2);
    px(ctx, ox + 1, y, '#857068', 14, 1);
    px(ctx, ox + 2, y, '#dce7f4', 4, 1);
    px(ctx, ox + 10, y, '#dce7f4', 4, 1);
  }
  px(ctx, ox, 0, '#d8e5f2', 2, 16);
  px(ctx, ox + 14, 0, '#d8e5f2', 2, 16);
  px(ctx, ox + 1, 0, '#f2f8ff', 1, 16);
  px(ctx, ox + 14, 0, '#f2f8ff', 1, 16);

  // 8: Deep twilight forest snow floor (no summer green)
  ox = 128;
  px(ctx, ox, 0, '#bdcce0', 16, 16);
  px(ctx, ox + 2, 2, '#d6e3f2', 5, 3);
  px(ctx, ox + 9, 6, '#9cb1cc', 4, 3);
  px(ctx, ox + 4, 11, '#9cb1cc', 3, 3);
  px(ctx, ox + 10, 11, '#e2ecf7', 4, 2);
  px(ctx, ox + 8, 3, '#6d7e96', 2, 1);
  px(ctx, ox + 1, 9, '#6d7e96', 2, 1);

  // 9: Snow-covered garden furrows
  ox = 144;
  px(ctx, ox, 0, '#6c625c', 16, 16);
  px(ctx, ox + 1, 2, '#d5e2f0', 14, 3);
  px(ctx, ox + 2, 2, '#eef5fc', 12, 2);
  px(ctx, ox + 1, 7, '#5c524d', 14, 2);
  px(ctx, ox + 4, 7, '#cbd9ea', 6, 1);
  px(ctx, ox + 1, 11, '#d5e2f0', 14, 3);
  px(ctx, ox + 2, 11, '#eef5fc', 11, 2);

  scene.textures.addCanvas('tileset_winter', canvas);
}

function createSnowVariant(scene, baseKey, mode) {
  const winterKey = `${baseKey}_winter`;
  if (!scene.textures.exists(baseKey) || scene.textures.exists(winterKey)) return;

  const src = scene.textures.get(baseKey).getSourceImage();
  if (!src || !src.width || !src.height) return;

  const w = src.width;
  const h = src.height;
  const { canvas, ctx } = createCanvas(w, h);
  ctx.drawImage(src, 0, 0);

  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;

  const isOpaque = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return data[(y * w + x) * 4 + 3] >= 128;
  };
  const getRGB = (x, y) => {
    const idx = (y * w + x) * 4;
    return [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]];
  };
  const setRGB = (x, y, r, g, b) => {
    const idx = (y * w + x) * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
  };

  const isOutline = (r, g, b) => r < 52 && g < 52 && b < 52;
  const isWarmWindow = (r, g, b) => r > 195 && g > 145 && b < 140;

  if (mode === 'foliage') {
    const isTree = baseKey.startsWith('tree');
    const trunkCutoff = Math.floor(h * 0.64);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!isOpaque(x, y)) continue;
        const [r, g, b] = getRGB(x, y);
        if (isOutline(r, g, b)) continue;
        if (isTree && y >= trunkCutoff && r > b + 10 && r >= g - 4) continue;

        // Cool foliage / autumn / flower leaves to frosty winter tones
        if (g > r + 4 && g > b + 4) {
          const lum = Math.round(r * 0.25 + g * 0.55 + b * 0.2);
          setRGB(
            x,
            y,
            Math.max(48, Math.min(220, Math.round(lum * 0.62 + 22))),
            Math.max(68, Math.min(235, Math.round(lum * 0.78 + 30))),
            Math.max(84, Math.min(248, Math.round(lum * 0.92 + 38)))
          );
        } else if (baseKey === 'tree_autumn' && r > g + 8) {
          // Frost-kissed late autumn leaves
          setRGB(
            x,
            y,
            Math.min(230, Math.round(r * 0.72 + 48)),
            Math.min(232, Math.round(g * 0.78 + 56)),
            Math.min(242, Math.round(b * 0.8 + 82))
          );
        }
      }
    }

    // Apply layered snow caps along top-exposed pixels & upper foliage ledges
    const capDepth = baseKey === 'tree_pine' ? 4 : isTree ? 4 : 3;
    const maxSnowY = isTree ? Math.floor(h * 0.68) : h;
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < maxSnowY; y++) {
        if (!isOpaque(x, y)) continue;
        const aboveOpaque = isOpaque(x, y - 1);
        const [r, g, b] = getRGB(x, y);
        if (isOutline(r, g, b)) continue;

        let isLedge = !aboveOpaque;
        if (!isLedge && isTree && y > 3 && y < Math.floor(h * 0.58)) {
          const [ar, ag, ab] = getRGB(x, y - 1);
          const lumHere = r + g + b;
          const lumAbove = ar + ag + ab;
          if (!isOutline(ar, ag, ab) && lumHere - lumAbove > 75 && (x + y) % 3 !== 0) {
            isLedge = true;
          }
        }

        if (isLedge) {
          for (let d = 0; d < capDepth; d++) {
            const sy = y + d;
            if (sy >= maxSnowY || !isOpaque(x, sy)) break;
            const [sr, sg, sb] = getRGB(x, sy);
            if (isOutline(sr, sg, sb)) break;
            // Preserve a single inner shadow edge
            if (d === 0) setRGB(x, sy, 242, 248, 255);
            else if (d === capDepth - 1) setRGB(x, sy, 168, 194, 222);
            else setRGB(x, sy, 214, 229, 246);
          }
        }
      }
    }
  } else if (mode === 'building') {
    const roofCutoff =
      baseKey === 'castle_royal'
        ? Math.floor(h * 0.58)
        : baseKey === 'market_stall' || baseKey === 'camp_tent'
          ? Math.floor(h * 0.62)
          : baseKey === 'cave_entrance'
            ? Math.floor(h * 0.55)
            : Math.floor(h * 0.56);

    for (let x = 0; x < w; x++) {
      let prevSnowRun = 0;
      for (let y = 0; y < roofCutoff; y++) {
        if (!isOpaque(x, y)) {
          prevSnowRun = 0;
          continue;
        }
        const [r, g, b] = getRGB(x, y);
        if (isOutline(r, g, b) || isWarmWindow(r, g, b)) {
          prevSnowRun = 0;
          continue;
        }

        const aboveOpaque = isOpaque(x, y - 1);
        const aboveIsOutline = aboveOpaque && isOutline(...getRGB(x, y - 1));
        const isRoofPixel =
          !aboveOpaque ||
          aboveIsOutline ||
          (y < Math.floor(h * 0.44) &&
            baseKey !== 'castle_royal' &&
            baseKey !== 'cave_entrance' &&
            (r > b + 14 || b > r + 10 || g > r + 8));

        if (!aboveOpaque || aboveIsOutline) {
          const drift = baseKey === 'castle_royal' ? 4 : 5;
          for (let d = 0; d < drift; d++) {
            const sy = y + d;
            if (sy >= roofCutoff || !isOpaque(x, sy)) break;
            const [sr, sg, sb] = getRGB(x, sy);
            if (isOutline(sr, sg, sb) || isWarmWindow(sr, sg, sb)) break;
            if (d <= 1) setRGB(x, sy, 242, 248, 255);
            else if (d === drift - 1) setRGB(x, sy, 169, 194, 222);
            else setRGB(x, sy, 214, 229, 246);
          }
          prevSnowRun = drift;
        } else if (isRoofPixel && prevSnowRun === 0 && (x * 7 + y * 13) % 11 < 4) {
          // Subtle snow patches on pitched roof slopes
          setRGB(x, y, 224, 236, 249);
          prevSnowRun = 1;
        }
      }
    }
  } else {
    // 'prop': rocks, chests, fences, stalls, ruins, carts, barrels, etc.
    if (baseKey === 'rock_mossy') {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!isOpaque(x, y)) continue;
          const [r, g, b] = getRGB(x, y);
          if (!isOutline(r, g, b) && g > r + 8 && g > b + 6) {
            setRGB(x, y, 198, 220, 240);
          }
        }
      }
    }

    const capDepth = baseKey === 'fence' || baseKey === 'bench' ? 2 : 3;
    const maxY = Math.floor(h * 0.65);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < maxY; y++) {
        if (!isOpaque(x, y)) continue;
        const [r, g, b] = getRGB(x, y);
        if (isOutline(r, g, b)) continue;
        const aboveOpaque = isOpaque(x, y - 1);
        const aboveIsOutline = aboveOpaque && isOutline(...getRGB(x, y - 1));
        if (!aboveOpaque || aboveIsOutline) {
          for (let d = 0; d < capDepth; d++) {
            const sy = y + d;
            if (sy >= maxY || !isOpaque(x, sy)) break;
            const [sr, sg, sb] = getRGB(x, sy);
            if (isOutline(sr, sg, sb)) break;
            if (d === 0) setRGB(x, sy, 240, 247, 255);
            else if (d === capDepth - 1) setRGB(x, sy, 165, 190, 218);
            else setRGB(x, sy, 212, 228, 245);
          }
          break;
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  scene.textures.addCanvas(winterKey, canvas);
}

function generateWinterAssets(scene) {
  generateWinterTileset(scene);

  const foliageKeys = [
    'tree',
    'tree_pine',
    'tree_birch',
    'tree_apple',
    'tree_autumn',
    'bush',
    'flower_patch',
    'wild_fern',
    'pond_reeds',
    'mushroom_cluster',
  ];
  const buildingKeys = [
    'house_blacksmith',
    'house_tavern',
    'house_player',
    'house_cottage',
    'house_elder',
    'house_market',
    'castle_royal',
    'market_stall',
    'camp_tent',
    'cave_entrance',
  ];
  const propKeys = [
    'rock_boulder',
    'rock_mossy',
    'rock_small',
    'chest',
    'chest_open',
    'fence',
    'bench',
    'well',
    'cart',
    'barrel',
    'crate',
    'signpost',
    'dummy',
    'hay_bale',
    'woodpile',
    'ruin_wall',
    'ruin_pillar',
    'ruin_statue',
    'anvil',
    'spice_sacks',
    'lantern',
    'campfire_burnt',
    'cave_crystal_blue',
  ];

  for (const key of foliageKeys) createSnowVariant(scene, key, 'foliage');
  for (const key of buildingKeys) createSnowVariant(scene, key, 'building');
  for (const key of propKeys) createSnowVariant(scene, key, 'prop');
}

function generateSmokeTextures(scene) {
  const shapes = [
    // smoke_puff_0: dense rounded cloud billow (18x18)
    [
      '     oooooo       ',
      '    olwwwwlo      ',
      '  oolwwwwwwloo    ',
      ' olwwwwwwwwwwlo   ',
      'olwwwllllllwwwlo  ',
      'owwwlllmmlllwwwlo ',
      'owwllmmmmmmllwwwso',
      'olllmmssssmmllwwso',
      ' ommmssssssmmllsso',
      ' ommssssssssmmssso',
      '  ossssssssssssso ',
      '   oosssssssssoo  ',
      '     ooooooooo    ',
    ],
    // smoke_puff_1: wind-swept asymmetrical cloud billow (18x18)
    [
      '    oooooo        ',
      '  oolwwwwloo      ',
      ' olwwwwwwwwlo     ',
      'olwwwllllwwwloo   ',
      'owwlllmmmlllwwlo  ',
      'olllmmmmmmmlwwlso ',
      ' ommmssssmmlllwsso',
      ' ommssssssmmmlssso',
      '  osssssssssssso  ',
      '   oossssssssoo   ',
      '     oooooooo     ',
    ],
    // smoke_puff_2: wide dispersing upper cloud cluster (18x18)
    [
      '      oooooo      ',
      '   ooolwwwwlooo   ',
      '  olwwwwwwwwwwlo  ',
      ' owwlllmmmmllwwso ',
      'olllmmssssssmmllso',
      'ommssssssssssmmss ',
      ' oosssssssssssso  ',
      '   oooossssoooo   ',
    ],
  ];

  const colorMap = {
    o: '#68778a',
    s: '#98a8bc',
    m: '#c7d3e0',
    l: '#e4ecf5',
    w: '#f7fbff',
  };

  for (let i = 0; i < shapes.length; i++) {
    const key = `smoke_puff_${i}`;
    if (scene.textures.exists(key)) continue;
    const { canvas, ctx } = createCanvas(18, 18);
    const rows = shapes[i];
    const startY = Math.floor((18 - rows.length) / 2);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === ' ') continue;
        px(ctx, c, startY + r, colorMap[ch] || '#c7d3e0', 1, 1);
      }
    }
    scene.textures.addCanvas(key, canvas);
  }
}

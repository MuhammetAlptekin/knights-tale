import Phaser from 'phaser';
import { gameState } from '../systems/GameState.js';
import { saveGame } from '../systems/SaveManager.js';
import { musicManager } from '../systems/MusicManager.js';

// Balanced enemy statistics:
// Normal enemies take ~4-7 hits at early levels and deal meaningful damage without one-shotting.
const ENEMY_TYPES = {
  skeleton: {
    name: 'İskelet Savaşçı',
    hp: 140,
    defense: 4,
    damage: 18,
    heavyDamage: 27,
    speed: 44,
    aggroRange: 168,
    attackRange: 26,
    attackCooldown: 1050,
    xp: 34,
    gold: 8,
    body: { width: 12, height: 15, offsetX: 10, offsetY: 13 },
  },

  wolf: {
    name: 'Orman Kurdu',
    hp: 125,
    defense: 2,
    damage: 17,
    pounceDamage: 24,
    speed: 74,
    aggroRange: 195,
    attackRange: 26,
    pounceRange: 74,
    attackCooldown: 920,
    xp: 40,
    gold: 10,
    body: { width: 19, height: 11, offsetX: 6, offsetY: 17 },
  },

  slime: {
    name: 'Gece Slime',
    hp: 105,
    defense: 2,
    damage: 14,
    speed: 36,
    aggroRange: 145,
    attackRange: 24,
    attackCooldown: 1150,
    xp: 24,
    gold: 5,
    body: { width: 16, height: 9, offsetX: 8, offsetY: 18 },
  },

  bat: {
    name: 'Mağara Yarasası',
    hp: 115,
    defense: 2,
    damage: 18,
    swoopDamage: 25,
    speed: 80,
    aggroRange: 185,
    attackRange: 25,
    attackCooldown: 900,
    xp: 32,
    gold: 8,
    body: { width: 16, height: 10, offsetX: 8, offsetY: 12 },
  },

  crystal_mage: {
    name: 'Kristal Büyücüsü',
    hp: 155,
    defense: 4,
    damage: 21,
    speed: 48,
    aggroRange: 215,
    attackRange: 175,
    preferredMinRange: 85,
    preferredMaxRange: 165,
    retreatRange: 72,
    attackCooldown: 1900,
    windupMs: 680,
    projectileSpeed: 115,
    isRanged: true,
    xp: 55,
    gold: 18,
    body: { width: 13, height: 16, offsetX: 9, offsetY: 13 },
  },

  venom_spitter: {
    name: 'Zehir Püskürten Mağara Yaratığı',
    hp: 165,
    defense: 5,
    damage: 13,
    poisonDamage: 4,
    poisonDurationMs: 4500,
    poisonTickMs: 1500,
    speed: 52,
    aggroRange: 205,
    attackRange: 160,
    preferredMinRange: 64,
    preferredMaxRange: 150,
    retreatRange: 54,
    attackCooldown: 2100,
    windupMs: 650,
    projectileSpeed: 105,
    isRanged: true,
    xp: 58,
    gold: 19,
    body: { width: 18, height: 12, offsetX: 7, offsetY: 16 },
  },

  cave_guardian: {
    name: 'Mağara Muhafızı',
    hp: 210,
    defense: 0,
    damage: 20,
    speed: 38,
    aggroRange: 175,
    attackRange: 30,
    attackCooldown: 1200,
    xp: 150,
    gold: 120,
    isBoss: true,
    bossId: 'cave_guardian',
    body: { width: 24, height: 16, offsetX: 12, offsetY: 26 },
  },

  shadow_stalker: {
    name: 'Gölge Avcısı',
    hp: 145,
    defense: 3,
    damage: 20,
    pounceDamage: 28,
    speed: 92,
    aggroRange: 210,
    attackRange: 26,
    pounceRange: 88,
    attackCooldown: 760,
    xp: 62,
    gold: 22,
    body: { width: 15, height: 12, offsetX: 8, offsetY: 16 },
  },

  void_mage: {
    name: 'Hiçlik Büyücüsü',
    hp: 165,
    defense: 5,
    damage: 24,
    speed: 50,
    aggroRange: 230,
    attackRange: 190,
    preferredMinRange: 90,
    preferredMaxRange: 180,
    retreatRange: 75,
    attackCooldown: 1800,
    windupMs: 640,
    projectileSpeed: 125,
    isRanged: true,
    xp: 70,
    gold: 26,
    body: { width: 13, height: 16, offsetX: 9, offsetY: 13 },
  },

  dark_sentinel: {
    name: 'Karanlık Muhafız',
    hp: 245,
    defense: 10,
    damage: 26,
    heavyDamage: 38,
    speed: 40,
    aggroRange: 190,
    attackRange: 30,
    attackCooldown: 1200,
    xp: 85,
    gold: 32,
    body: { width: 16, height: 16, offsetX: 8, offsetY: 13 },
  },

  dark_overlord: {
    name: 'Karanlığın Hükümdarı',
    hp: 580,
    defense: 8,
    damage: 28,
    speed: 46,
    aggroRange: 280,
    attackRange: 38,
    attackCooldown: 1100,
    xp: 450,
    gold: 250,
    isBoss: true,
    bossId: 'dark_overlord',
    body: { width: 32, height: 20, offsetX: 24, offsetY: 54 },
  },
};

function pixel(ctx, x, y, color, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), width, height);
}

function registerSheetFrames(scene, key, canvas, frameCount, fw = 32, fh = 32) {
  scene.textures.addCanvas(key, canvas);
  const tex = scene.textures.get(key);
  for (let i = 0; i < frameCount; i++) {
    tex.add(i, 0, i * fw, 0, fw, fh);
  }
}

// --- Multi-frame Pixel-Art Enemy Drawers (32x32 per frame) ---

function drawSkeletonFrame(ctx, ox, frame) {
  // 0-1:idle, 2-3:walk, 4-5:run, 6:windup, 7:slash, 8:recover, 9:hurt, 10-11:death
  if (frame === 10) {
    pixel(ctx, ox + 5, 25, 'rgba(0,0,0,0.28)', 22, 4);
    pixel(ctx, ox + 6, 17, '#201920', 18, 9);
    pixel(ctx, ox + 7, 18, '#d8d0b9', 14, 7);
    pixel(ctx, ox + 17, 16, '#e5ddc9', 9, 8);
    pixel(ctx, ox + 21, 18, '#201920', 2, 2);
    pixel(ctx, ox + 4, 22, '#6d7787', 7, 2);
    return;
  }
  if (frame === 11) {
    pixel(ctx, ox + 6, 26, 'rgba(0,0,0,0.22)', 20, 3);
    pixel(ctx, ox + 7, 22, '#201920', 16, 5);
    pixel(ctx, ox + 8, 23, '#938b7b', 6, 3);
    pixel(ctx, ox + 15, 22, '#e5ddc9', 7, 4);
    pixel(ctx, ox + 10, 25, '#6d7787', 6, 2);
    return;
  }

  pixel(ctx, ox + 7, 27, 'rgba(0,0,0,0.32)', 18, 3);

  const bob = frame === 1 || frame === 3 || frame === 5 ? -1 : frame === 8 ? 1 : 0;
  const lean = frame === 4 || frame === 5 ? 1 : frame === 7 ? 2 : frame === 9 ? -2 : 0;
  const legL = frame === 2 ? -2 : frame === 3 ? 1 : frame === 4 ? -3 : frame === 5 ? 2 : 0;
  const legR = frame === 2 ? 1 : frame === 3 ? -2 : frame === 4 ? 2 : frame === 5 ? -3 : 0;
  const boneMain = frame === 9 ? '#f7baba' : '#e5ddc9';
  const boneMid = frame === 9 ? '#e08d8d' : '#d8d0b9';

  const cx = 16 + lean;
  const cy = 16 + bob;

  // Legs
  pixel(ctx, ox + cx - 6 + legL, cy + 5, '#201920', 4, 6);
  pixel(ctx, ox + cx + 2 + legR, cy + 5, '#201920', 4, 6);
  pixel(ctx, ox + cx - 5 + legL, cy + 6, boneMid, 2, 4);
  pixel(ctx, ox + cx + 3 + legR, cy + 6, boneMid, 2, 4);

  // Ribcage & armor scraps
  pixel(ctx, ox + cx - 7, cy - 4, '#201920', 14, 10);
  pixel(ctx, ox + cx - 5, cy - 3, boneMid, 10, 7);
  pixel(ctx, ox + cx - 3, cy - 2, '#938b7b', 2, 5);
  pixel(ctx, ox + cx + 1, cy - 2, '#938b7b', 2, 5);
  pixel(ctx, ox + cx - 5, cy + 2, '#4d3a3a', 10, 2);

  // Skull
  const skullY = frame === 9 ? cy - 14 : cy - 13;
  pixel(ctx, ox + cx - 7, skullY, '#201920', 14, 11);
  pixel(ctx, ox + cx - 6, skullY + 1, boneMain, 12, 9);
  pixel(ctx, ox + cx - 4, skullY + 4, '#201920', 3, 3);
  pixel(ctx, ox + cx + 2, skullY + 4, '#201920', 3, 3);
  if (frame === 6 || frame === 7) {
    pixel(ctx, ox + cx - 3, skullY + 5, '#ff4d4d', 2, 2);
    pixel(ctx, ox + cx + 3, skullY + 5, '#ff4d4d', 2, 2);
  }
  pixel(ctx, ox + cx - 1, skullY + 7, '#81786b', 3, 2);

  // Sword arm & slash poses
  if (frame === 6) {
    // Sword raised high (windup)
    pixel(ctx, ox + cx + 5, cy - 15, '#201920', 5, 13);
    pixel(ctx, ox + cx + 6, cy - 14, '#cfe3f5', 3, 10);
    pixel(ctx, ox + cx + 4, cy - 4, '#f0b429', 7, 2);
  } else if (frame === 7) {
    // Sweeping sword strike + arc
    pixel(ctx, ox + cx + 6, cy - 1, '#ffffff', 10, 3);
    pixel(ctx, ox + cx + 9, cy - 6, '#ff8080', 4, 11);
    pixel(ctx, ox + cx + 4, cy - 1, '#b6a16b', 3, 4);
  } else if (frame === 8) {
    // Low follow-through / vulnerable stance
    pixel(ctx, ox + cx + 6, cy + 3, '#6d7787', 6, 3);
    pixel(ctx, ox + cx + 10, cy + 5, '#9fb3c8', 4, 3);
  } else {
    const swBob = frame === 2 || frame === 4 ? -1 : 0;
    pixel(ctx, ox + cx + 7, cy - 5 + swBob, '#6d7787', 3, 10);
    pixel(ctx, ox + cx + 5, cy + 1 + swBob, '#b6a16b', 7, 2);
  }
}

function drawWolfFrame(ctx, ox, frame) {
  // 0-1:idle, 2-3:walk, 4-5:run, 6:windup crouch, 7:bite, 8:pounce leap, 9:hurt, 10-11:death
  if (frame === 10) {
    pixel(ctx, ox + 5, 25, 'rgba(0,0,0,0.28)', 22, 4);
    pixel(ctx, ox + 6, 18, '#25212a', 20, 8);
    pixel(ctx, ox + 8, 19, '#777b83', 16, 6);
    pixel(ctx, ox + 21, 20, '#a3a2a0', 6, 4);
    pixel(ctx, ox + 25, 21, '#201920', 2, 2);
    return;
  }
  if (frame === 11) {
    pixel(ctx, ox + 6, 26, 'rgba(0,0,0,0.2)', 20, 3);
    pixel(ctx, ox + 7, 22, '#25212a', 18, 5);
    pixel(ctx, ox + 9, 23, '#5d6066', 14, 3);
    return;
  }

  pixel(ctx, ox + 6, 27, 'rgba(0,0,0,0.32)', 20, 3);

  const bodyY =
    frame === 6 ? 15 : frame === 8 ? 8 : frame === 4 || frame === 5 ? 11 : frame === 1 ? 13 : 12;
  const bodyX = frame === 7 ? 8 : frame === 8 ? 7 : frame === 9 ? 4 : 6;
  const fur = frame === 9 ? '#d98f8f' : '#777b83';
  const belly = frame === 9 ? '#f2b8b5' : '#bbb5aa';

  // Tail
  const tailY = frame === 6 ? bodyY + 1 : frame === 8 ? bodyY + 4 : bodyY + 2;
  pixel(ctx, ox + bodyX - 3, tailY, '#25212a', 6, 4);
  pixel(ctx, ox + bodyX - 4, tailY - 2, belly, 4, 4);

  // Legs
  if (frame === 8) {
    // Stretched pounce legs
    pixel(ctx, ox + bodyX + 1, bodyY + 8, '#25212a', 6, 4);
    pixel(ctx, ox + bodyX + 16, bodyY + 7, '#25212a', 6, 4);
  } else if (frame === 6) {
    // Crouched windup legs
    pixel(ctx, ox + bodyX + 2, 22, '#25212a', 5, 5);
    pixel(ctx, ox + bodyX + 15, 22, '#25212a', 5, 5);
  } else {
    const fStep = frame === 2 || frame === 4 ? -2 : frame === 3 || frame === 5 ? 2 : 0;
    const bStep = -fStep;
    pixel(ctx, ox + bodyX + 2 + bStep, 21, '#25212a', 4, 6);
    pixel(ctx, ox + bodyX + 6 - Math.floor(bStep / 2), 21, '#25212a', 3, 6);
    pixel(ctx, ox + bodyX + 16 + fStep, 21, '#25212a', 4, 6);
  }

  // Torso
  pixel(ctx, ox + bodyX, bodyY, '#25212a', 21, 11);
  pixel(ctx, ox + bodyX + 2, bodyY + 1, fur, 17, 8);
  pixel(ctx, ox + bodyX + 6, bodyY + 5, belly, 9, 4);

  // Head, Ears, Jaws
  const hx = ox + bodyX + 14;
  const hy = frame === 6 ? bodyY - 4 : frame === 7 ? bodyY - 5 : bodyY - 6;
  pixel(ctx, hx, hy, '#25212a', 10, 10);
  pixel(ctx, hx + 2, hy - 2, '#25212a', 3, 4);
  pixel(ctx, hx + 7, hy - 2, '#25212a', 3, 4);
  pixel(ctx, hx + 2, hy + 2, '#a3a2a0', 7, 6);
  pixel(ctx, hx + 7, hy + 3, frame === 6 || frame === 7 || frame === 8 ? '#ff3838' : '#e94d4d', 2, 2);

  if (frame === 7 || frame === 8) {
    // Snapping jaws with white fangs
    pixel(ctx, hx + 8, hy + 5, '#201920', 5, 5);
    pixel(ctx, hx + 9, hy + 5, '#ffffff', 2, 2);
    pixel(ctx, hx + 11, hy + 8, '#ffffff', 1, 2);
  } else {
    pixel(ctx, hx + 9, hy + 6, '#201920', 2, 2);
  }
}

function drawSlimeFrame(ctx, ox, frame) {
  // 0-1:idle, 2-3:hop, 4:squash windup, 5:lunge slam, 6:hurt, 7-8:death
  if (frame === 7 || frame === 8) {
    const w = frame === 7 ? 22 : 24;
    const h = frame === 7 ? 7 : 4;
    const y = frame === 7 ? 21 : 24;
    pixel(ctx, ox + 16 - Math.floor(w / 2), y, '#201920', w, h);
    pixel(ctx, ox + 16 - Math.floor(w / 2) + 2, y + 1, '#3c8f4e', w - 4, h - 2);
    return;
  }

  pixel(ctx, ox + 7, 27, 'rgba(0,0,0,0.3)', 18, 3);

  let sx = 6;
  let sy = 15;
  let sw = 20;
  let sh = 12;
  if (frame === 1) {
    sy = 16;
    sh = 11;
  } else if (frame === 2) {
    sy = 11;
    sh = 13;
    sw = 18;
    sx = 7;
  } else if (frame === 3) {
    sy = 14;
    sh = 13;
  } else if (frame === 4) {
    sx = 4;
    sy = 19;
    sw = 24;
    sh = 9;
  } else if (frame === 5) {
    sx = 9;
    sy = 12;
    sw = 20;
    sh = 13;
  } else if (frame === 6) {
    sx = 4;
    sy = 16;
    sw = 20;
    sh = 11;
  }

  const cDark = frame === 6 ? '#c95f5f' : '#3c8f4e';
  const cMid = frame === 6 ? '#f29494' : '#59bc69';
  const cLight = frame === 6 ? '#ffd0d0' : '#b0f2a1';

  pixel(ctx, ox + sx, sy, '#201920', sw, sh);
  pixel(ctx, ox + sx + 2, sy - 2, cDark, sw - 4, sh);
  pixel(ctx, ox + sx + 4, sy - 4, cMid, sw - 8, 5);
  pixel(ctx, ox + sx + 4, sy + 1, cLight, 3, 2);

  // Eyes
  const eyeY = sy + Math.floor(sh * 0.4);
  pixel(ctx, ox + sx + 5, eyeY, '#1c3022', 3, 4);
  pixel(ctx, ox + sx + sw - 8, eyeY, '#1c3022', 3, 4);
  if (frame === 4 || frame === 5) {
    pixel(ctx, ox + sx + 6, eyeY + 1, '#ff5252', 1, 2);
    pixel(ctx, ox + sx + sw - 7, eyeY + 1, '#ff5252', 1, 2);
  }
}

function drawBatFrame(ctx, ox, frame) {
  // 0-1:hover, 2-3:fast fly, 4:screech windup, 5:swoop dive, 6:hurt, 7-8:death
  if (frame === 7 || frame === 8) {
    const y = frame === 7 ? 20 : 25;
    pixel(ctx, ox + 10, y, '#1e1624', 12, frame === 7 ? 8 : 4);
    pixel(ctx, ox + 11, y + 1, '#4c385e', 10, frame === 7 ? 5 : 2);
    return;
  }

  pixel(ctx, ox + 9, 27, 'rgba(0,0,0,0.24)', 14, 3);

  const by =
    frame === 1 || frame === 3 ? 11 : frame === 4 ? 7 : frame === 5 ? 14 : 9;
  const wingUp = frame === 0 || frame === 2 || frame === 4;
  const wingY = wingUp ? by - 3 : by + 4;
  const wingColor = frame === 6 ? '#b85c6e' : '#4c385e';
  const bodyColor = frame === 6 ? '#d97a8a' : '#614875';

  // Wings
  pixel(ctx, ox + 2, wingY, '#1e1624', 9, 7);
  pixel(ctx, ox + 21, wingY, '#1e1624', 9, 7);
  pixel(ctx, ox + 4, wingY + 1, wingColor, 7, 5);
  pixel(ctx, ox + 21, wingY + 1, wingColor, 7, 5);

  // Body & Ears
  pixel(ctx, ox + 11, by, '#1e1624', 10, 11);
  pixel(ctx, ox + 12, by - 3, '#1e1624', 3, 4);
  pixel(ctx, ox + 17, by - 3, '#1e1624', 3, 4);
  pixel(ctx, ox + 12, by + 1, bodyColor, 8, 8);
  pixel(ctx, ox + 13, by + 5, '#7e6294', 6, 4);

  // Eyes & Fangs
  pixel(ctx, ox + 13, by + 2, frame === 4 || frame === 5 ? '#ffdf73' : '#ff4d5e', 2, 2);
  pixel(ctx, ox + 17, by + 2, frame === 4 || frame === 5 ? '#ffdf73' : '#ff4d5e', 2, 2);
  pixel(ctx, ox + 14, by + 6, '#ffffff', 1, 2);
  pixel(ctx, ox + 17, by + 6, '#ffffff', 1, 2);
}

function drawCrystalMageFrame(ctx, ox, frame) {
  // 0-1:idle, 2-3:walk, 4-5:retreat/run, 6-7:staff raise & charge, 8:cast burst, 9:hurt, 10-11:death
  if (frame === 10) {
    pixel(ctx, ox + 5, 25, 'rgba(0,0,0,0.3)', 22, 4);
    pixel(ctx, ox + 6, 18, '#171121', 18, 8);
    pixel(ctx, ox + 8, 19, '#392652', 14, 6);
    pixel(ctx, ox + 19, 17, '#6b4228', 8, 2);
    pixel(ctx, ox + 25, 16, '#c77dff', 3, 3);
    return;
  }
  if (frame === 11) {
    pixel(ctx, ox + 6, 26, 'rgba(0,0,0,0.22)', 20, 3);
    pixel(ctx, ox + 8, 22, '#2a1a3d', 15, 4);
    pixel(ctx, ox + 12, 21, '#b359ff', 3, 3);
    pixel(ctx, ox + 17, 23, '#e5b8ff', 2, 2);
    return;
  }

  pixel(ctx, ox + 7, 27, 'rgba(0,0,0,0.34)', 18, 3);

  const bob = frame === 1 || frame === 3 || frame === 5 ? -1 : 0;
  const lean = frame === 8 ? 2 : frame === 9 ? -2 : 0;
  const stepL = frame === 2 || frame === 4 ? -2 : frame === 3 || frame === 5 ? 1 : 0;
  const stepR = -stepL;
  const robeDark = frame === 9 ? '#8c3b52' : '#251738';
  const robeMid = frame === 9 ? '#c7697e' : '#3d255c';
  const robeTrim = frame === 9 ? '#f2a2b3' : '#8d4ec4';

  const cx = 15 + lean;
  const cy = 16 + bob;

  // Flowing dark robe & hem
  pixel(ctx, ox + cx - 7, cy - 3, '#140d1f', 14, 14);
  pixel(ctx, ox + cx - 6, cy - 2, robeDark, 12, 12);
  pixel(ctx, ox + cx - 4, cy - 1, robeMid, 8, 9);
  pixel(ctx, ox + cx - 5 + stepL, cy + 9, robeTrim, 4, 2);
  pixel(ctx, ox + cx + 1 + stepR, cy + 9, robeTrim, 4, 2);
  pixel(ctx, ox + cx - 2, cy, '#9b4fd4', 4, 8);

  // Hooded head & glowing purple eyes
  const hy = frame === 9 ? cy - 13 : cy - 12;
  pixel(ctx, ox + cx - 6, hy, '#140d1f', 12, 10);
  pixel(ctx, ox + cx - 4, hy - 2, '#140d1f', 8, 3);
  pixel(ctx, ox + cx - 5, hy + 1, robeMid, 10, 8);
  pixel(ctx, ox + cx - 3, hy - 1, robeTrim, 6, 2);
  // Shadowed face under hood
  pixel(ctx, ox + cx - 3, hy + 3, '#100917', 7, 5);
  const eyeColor = frame === 6 || frame === 7 || frame === 8 ? '#ffffff' : '#d68cff';
  pixel(ctx, ox + cx - 2, hy + 5, '#b359ff', 2, 2);
  pixel(ctx, ox + cx + 2, hy + 5, '#b359ff', 2, 2);
  pixel(ctx, ox + cx - 1, hy + 5, eyeColor, 1, 1);
  pixel(ctx, ox + cx + 2, hy + 5, eyeColor, 1, 1);

  // Crystal-tipped Arcane Staff
  if (frame === 6 || frame === 7) {
    // Staff raised high gathering purple energy
    pixel(ctx, ox + cx + 6, cy - 11, '#5e3924', 2, 16);
    pixel(ctx, ox + cx + 5, cy - 15, '#1e102b', 5, 6);
    pixel(ctx, ox + cx + 6, cy - 14, '#c77dff', 3, 4);
    pixel(ctx, ox + cx + 7, cy - 14, '#ffffff', 1, 2);
    if (frame === 7) {
      pixel(ctx, ox + cx + 4, cy - 16, '#e5b8ff', 2, 2);
      pixel(ctx, ox + cx + 9, cy - 13, '#b359ff', 2, 2);
      pixel(ctx, ox + cx + 6, cy - 17, '#ffffff', 2, 1);
    }
  } else if (frame === 8) {
    // Staff thrust forward casting purple orb
    pixel(ctx, ox + cx + 4, cy - 1, '#5e3924', 10, 2);
    pixel(ctx, ox + cx + 13, cy - 3, '#1e102b', 5, 5);
    pixel(ctx, ox + cx + 14, cy - 2, '#e5b8ff', 3, 3);
    pixel(ctx, ox + cx + 15, cy - 1, '#ffffff', 1, 1);
  } else {
    const sb = frame === 2 || frame === 4 ? -1 : 0;
    pixel(ctx, ox + cx + 7, cy - 7 + sb, '#5e3924', 2, 17);
    pixel(ctx, ox + cx + 6, cy - 11 + sb, '#1e102b', 4, 5);
    pixel(ctx, ox + cx + 7, cy - 10 + sb, '#b359ff', 2, 3);
    pixel(ctx, ox + cx + 7, cy - 10 + sb, '#f4d6ff', 1, 1);
  }
}

function drawVenomSpitterFrame(ctx, ox, frame) {
  // 0-1:idle, 2-3:scuttle walk, 4-5:fast crawl, 6-7:coil & inflate venom sac, 8:spit, 9:hurt, 10-11:death
  if (frame === 10) {
    pixel(ctx, ox + 5, 25, 'rgba(0,0,0,0.3)', 22, 4);
    pixel(ctx, ox + 7, 19, '#191124', 18, 7);
    pixel(ctx, ox + 9, 20, '#442659', 14, 5);
    pixel(ctx, ox + 12, 21, '#4fd45a', 6, 3);
    return;
  }
  if (frame === 11) {
    pixel(ctx, ox + 6, 26, 'rgba(0,0,0,0.22)', 20, 3);
    pixel(ctx, ox + 7, 23, '#286e34', 18, 4);
    pixel(ctx, ox + 10, 24, '#7ae87e', 10, 2);
    pixel(ctx, ox + 13, 22, '#3b214f', 6, 2);
    return;
  }

  pixel(ctx, ox + 5, 27, 'rgba(0,0,0,0.34)', 22, 3);

  const crouch = frame === 6 ? -2 : frame === 7 ? -3 : frame === 8 ? 3 : 0;
  const bob = frame === 1 || frame === 3 || frame === 5 ? 1 : 0;
  const by = (frame === 6 || frame === 7 ? 15 : 14) + bob;
  const bx = 6 + crouch;

  const shellDark = frame === 9 ? '#8f3b50' : '#2f1942';
  const shellMid = frame === 9 ? '#c7697e' : '#4f2c6b';
  const venomDark = frame === 9 ? '#a66b6b' : '#2e8c40';
  const venomBright = frame === 9 ? '#f2b8b8' : '#7ae87e';

  // 4 Chitinous splayed legs
  const lOff = frame === 2 || frame === 4 ? -2 : frame === 3 || frame === 5 ? 2 : 0;
  pixel(ctx, ox + bx + 1 + lOff, by + 6, '#180e24', 4, 7);
  pixel(ctx, ox + bx + 6 - lOff, by + 7, '#180e24', 4, 6);
  pixel(ctx, ox + bx + 12 + lOff, by + 7, '#180e24', 4, 6);
  pixel(ctx, ox + bx + 16 - lOff, by + 6, '#180e24', 4, 7);

  // Rear bulging toxic venom sac (swells visibly during windup frames 6-7)
  const sacExtra = frame === 7 ? 3 : frame === 6 ? 2 : 0;
  pixel(ctx, ox + bx - 1, by - 2 - sacExtra, '#16291c', 11 + sacExtra, 10 + sacExtra);
  pixel(ctx, ox + bx, by - 1 - sacExtra, venomDark, 9 + sacExtra, 8 + sacExtra);
  pixel(ctx, ox + bx + 2, by - sacExtra, venomBright, 5 + Math.floor(sacExtra / 2), 4);
  if (frame === 7) {
    pixel(ctx, ox + bx + 3, by - sacExtra + 1, '#dcffd4', 3, 2);
  }

  // Hunched armored carapace
  pixel(ctx, ox + bx + 5, by + 1, '#180e24', 15, 10);
  pixel(ctx, ox + bx + 6, by + 2, shellDark, 13, 8);
  pixel(ctx, ox + bx + 8, by + 2, shellMid, 9, 4);
  pixel(ctx, ox + bx + 10, by + 4, '#66bd6a', 3, 2);

  // Mandible head & glowing toxic-green eyes
  const hx = ox + bx + 16;
  const hy = frame === 8 ? by + 1 : by + 2;
  pixel(ctx, hx, hy, '#180e24', 9, 8);
  pixel(ctx, hx + 1, hy + 1, shellMid, 7, 6);
  pixel(ctx, hx + 4, hy + 2, '#b8ff9e', 2, 2);
  pixel(ctx, hx + 6, hy + 2, '#59e865', 2, 2);

  if (frame === 8) {
    // Open jaws spitting venom burst
    pixel(ctx, hx + 7, hy + 4, '#142618', 5, 4);
    pixel(ctx, hx + 8, hy + 5, '#7ae87e', 5, 2);
    pixel(ctx, hx + 11, hy + 4, '#dcffd4', 2, 2);
  } else {
    // Sharp purple mandibles
    pixel(ctx, hx + 7, hy + 5, '#8f62b5', 3, 2);
    pixel(ctx, hx + 8, hy + 6, '#7ae87e', 2, 1);
  }
}

function drawShadowStalkerFrame(ctx, ox, frame) {
  // 0-1:idle, 2-3:stalk, 4-5:sprint, 6:crouch windup, 7:claw slash, 8:pounce, 9:hurt, 10-11:death
  if (frame === 10 || frame === 11) {
    pixel(ctx, ox + 5, 25, 'rgba(0,0,0,0.28)', 22, 4);
    pixel(ctx, ox + 7, frame === 10 ? 19 : 23, '#14091f', 18, frame === 10 ? 7 : 4);
    pixel(ctx, ox + 10, frame === 10 ? 20 : 24, '#6c2bd9', 12, 2);
    return;
  }

  pixel(ctx, ox + 6, 27, 'rgba(10,4,18,0.4)', 20, 3);
  const crouch = frame === 6 ? 3 : frame === 8 ? -3 : 0;
  const lean = frame === 4 || frame === 5 || frame === 8 ? 2 : frame === 9 ? -2 : 0;
  const cx = 15 + lean;
  const cy = 15 + crouch + (frame === 1 || frame === 3 || frame === 5 ? -1 : 0);

  const bodyDark = frame === 9 ? '#8c3b5c' : '#140a21';
  const bodyMid = frame === 9 ? '#d97e9b' : '#2d1547';
  const cloakGlow = frame === 9 ? '#ffbdd1' : '#9333ea';

  // Wispy shadow tendrils
  pixel(ctx, ox + cx - 10, cy + 4, bodyDark, 6, 5);
  pixel(ctx, ox + cx - 12, cy + 6, cloakGlow, 4, 2);

  // Agile crouched legs
  const step = frame === 2 || frame === 4 ? -2 : frame === 3 || frame === 5 ? 2 : 0;
  pixel(ctx, ox + cx - 5 + step, cy + 6, bodyDark, 4, 7);
  pixel(ctx, ox + cx + 2 - step, cy + 6, bodyDark, 4, 7);

  // Lithe shadow torso
  pixel(ctx, ox + cx - 6, cy - 3, '#0b0512', 13, 11);
  pixel(ctx, ox + cx - 5, cy - 2, bodyMid, 11, 9);
  pixel(ctx, ox + cx - 3, cy, cloakGlow, 5, 4);

  // Horned shadow head + blazing magenta eyes
  const hy = cy - 11;
  pixel(ctx, ox + cx - 5, hy, '#0b0512', 11, 9);
  pixel(ctx, ox + cx - 6, hy - 3, '#0b0512', 3, 4);
  pixel(ctx, ox + cx + 4, hy - 3, '#0b0512', 3, 4);
  pixel(ctx, ox + cx - 4, hy + 1, bodyMid, 9, 7);
  pixel(ctx, ox + cx - 1, hy + 3, '#e879f9', 2, 2);
  pixel(ctx, ox + cx + 3, hy + 3, '#e879f9', 2, 2);
  if (frame === 6 || frame === 7 || frame === 8) {
    pixel(ctx, ox + cx - 1, hy + 3, '#ffffff', 1, 1);
    pixel(ctx, ox + cx + 3, hy + 3, '#ffffff', 1, 1);
  }

  // Razor shadow claws
  if (frame === 7 || frame === 8) {
    pixel(ctx, ox + cx + 6, cy - 2, '#d8b4fe', 9, 2);
    pixel(ctx, ox + cx + 7, cy + 1, '#a855f7', 8, 2);
    pixel(ctx, ox + cx + 12, cy - 3, '#ffffff', 3, 5);
  } else {
    pixel(ctx, ox + cx + 5, cy + 1, '#a855f7', 4, 6);
  }
}

function drawVoidMageFrame(ctx, ox, frame) {
  // 0-1:hover idle, 2-3:float, 4-5:retreat, 6-7:channel void orb, 8:cast, 9:hurt, 10-11:death
  if (frame === 10 || frame === 11) {
    pixel(ctx, ox + 5, 25, 'rgba(0,0,0,0.32)', 22, 4);
    pixel(ctx, ox + 7, frame === 10 ? 18 : 23, '#170a24', 18, frame === 10 ? 7 : 4);
    pixel(ctx, ox + 12, frame === 10 ? 19 : 23, '#c084fc', 5, 3);
    return;
  }

  pixel(ctx, ox + 7, 27, 'rgba(12,4,20,0.36)', 18, 3);
  const floatY = frame === 1 || frame === 3 || frame === 5 ? -2 : -1;
  const cx = 15 + (frame === 8 ? 2 : frame === 9 ? -2 : 0);
  const cy = 15 + floatY;

  const robeDark = frame === 9 ? '#8a324f' : '#1b0b2e';
  const robeMid = frame === 9 ? '#cf6382' : '#3a1861';
  const trim = frame === 9 ? '#ffb5c9' : '#c084fc';

  // Floating tattered void robe
  pixel(ctx, ox + cx - 7, cy - 3, '#0b0414', 14, 15);
  pixel(ctx, ox + cx - 6, cy - 2, robeDark, 12, 13);
  pixel(ctx, ox + cx - 4, cy, robeMid, 8, 9);
  pixel(ctx, ox + cx - 1, cy + 1, trim, 3, 8);

  // Crowned hood + void mask
  const hy = cy - 12;
  pixel(ctx, ox + cx - 6, hy, '#0b0414', 12, 10);
  pixel(ctx, ox + cx - 4, hy - 3, '#4c1d95', 8, 3);
  pixel(ctx, ox + cx - 5, hy + 1, robeMid, 10, 8);
  pixel(ctx, ox + cx - 3, hy + 3, '#07020d', 7, 5);
  pixel(ctx, ox + cx - 2, hy + 4, '#e879f9', 2, 2);
  pixel(ctx, ox + cx + 2, hy + 4, '#e879f9', 2, 2);
  if (frame >= 6 && frame <= 8) {
    pixel(ctx, ox + cx - 1, hy + 4, '#ffffff', 1, 1);
    pixel(ctx, ox + cx + 2, hy + 4, '#ffffff', 1, 1);
  }

  // Void Scepter
  if (frame === 6 || frame === 7) {
    pixel(ctx, ox + cx + 6, cy - 12, '#3b1c5e', 2, 16);
    pixel(ctx, ox + cx + 4, cy - 17, '#a855f7', 6, 6);
    pixel(ctx, ox + cx + 6, cy - 15, '#ffffff', 2, 2);
  } else if (frame === 8) {
    pixel(ctx, ox + cx + 4, cy - 1, '#3b1c5e', 10, 2);
    pixel(ctx, ox + cx + 13, cy - 3, '#e879f9', 5, 5);
    pixel(ctx, ox + cx + 14, cy - 2, '#ffffff', 2, 2);
  } else {
    pixel(ctx, ox + cx + 7, cy - 8, '#3b1c5e', 2, 17);
    pixel(ctx, ox + cx + 6, cy - 12, '#a855f7', 4, 5);
    pixel(ctx, ox + cx + 7, cy - 11, '#f5d0fe', 2, 2);
  }
}

function drawDarkSentinelFrame(ctx, ox, frame) {
  // 0-1:idle, 2-3:march, 4-5:charge, 6:overhead windup, 7:heavy cleave, 8:recover, 9:hurt, 10-11:death
  if (frame === 10 || frame === 11) {
    pixel(ctx, ox + 4, 25, 'rgba(0,0,0,0.34)', 24, 4);
    pixel(ctx, ox + 6, frame === 10 ? 17 : 22, '#14101c', 20, frame === 10 ? 9 : 5);
    pixel(ctx, ox + 8, frame === 10 ? 19 : 23, '#4c3f63', 14, 3);
    pixel(ctx, ox + 19, frame === 10 ? 19 : 23, '#9333ea', 4, 2);
    return;
  }

  pixel(ctx, ox + 5, 27, 'rgba(0,0,0,0.38)', 22, 3);
  const bob = frame === 1 || frame === 3 || frame === 5 ? -1 : frame === 8 ? 1 : 0;
  const lean = frame === 7 ? 2 : frame === 9 ? -2 : 0;
  const cx = 15 + lean;
  const cy = 15 + bob;

  const plateDark = frame === 9 ? '#8a354b' : '#241e33';
  const plateMid = frame === 9 ? '#c7697e' : '#403659';
  const plateLight = frame === 9 ? '#f2a2b3' : '#65568a';

  // Heavy greaves
  const stepL = frame === 2 || frame === 4 ? -2 : frame === 3 || frame === 5 ? 1 : 0;
  const stepR = -stepL;
  pixel(ctx, ox + cx - 6 + stepL, cy + 5, '#0d0914', 5, 7);
  pixel(ctx, ox + cx + 2 + stepR, cy + 5, '#0d0914', 5, 7);
  pixel(ctx, ox + cx - 5 + stepL, cy + 6, plateMid, 3, 5);
  pixel(ctx, ox + cx + 3 + stepR, cy + 6, plateMid, 3, 5);

  // Broad dark-plated chest & pauldrons
  pixel(ctx, ox + cx - 9, cy - 5, '#0d0914', 18, 12);
  pixel(ctx, ox + cx - 8, cy - 4, plateDark, 16, 10);
  pixel(ctx, ox + cx - 6, cy - 3, plateMid, 12, 7);
  pixel(ctx, ox + cx - 9, cy - 6, plateLight, 5, 4);
  pixel(ctx, ox + cx + 4, cy - 6, plateLight, 5, 4);
  pixel(ctx, ox + cx - 2, cy - 1, '#9333ea', 4, 4);

  // Horned dark helm
  const hy = cy - 13;
  pixel(ctx, ox + cx - 6, hy, '#0d0914', 12, 10);
  pixel(ctx, ox + cx - 8, hy - 2, '#4c1d95', 3, 4);
  pixel(ctx, ox + cx + 5, hy - 2, '#4c1d95', 3, 4);
  pixel(ctx, ox + cx - 5, hy + 1, plateMid, 10, 8);
  pixel(ctx, ox + cx - 3, hy + 4, '#09050f', 6, 3);
  pixel(ctx, ox + cx - 2, hy + 5, frame === 6 || frame === 7 ? '#ff4d6d' : '#c084fc', 4, 1);

  // Heavy greatsword
  if (frame === 6) {
    pixel(ctx, ox + cx + 5, cy - 16, '#0d0914', 6, 14);
    pixel(ctx, ox + cx + 6, cy - 15, '#c084fc', 4, 11);
  } else if (frame === 7) {
    pixel(ctx, ox + cx + 6, cy - 2, '#e9d5ff', 11, 4);
    pixel(ctx, ox + cx + 11, cy - 7, '#a855f7', 5, 13);
  } else if (frame === 8) {
    pixel(ctx, ox + cx + 6, cy + 4, '#65568a', 7, 3);
  } else {
    pixel(ctx, ox + cx + 7, cy - 6, '#524473', 4, 12);
    pixel(ctx, ox + cx + 5, cy + 1, '#9333ea', 7, 2);
  }
}

function createEnemyTextures(scene) {
  if (!scene.textures.exists('enemy_skeleton')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 12;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 12; f++) drawSkeletonFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_skeleton', canvas, 12);
  }

  if (!scene.textures.exists('enemy_wolf')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 12;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 12; f++) drawWolfFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_wolf', canvas, 12);
  }

  if (!scene.textures.exists('enemy_slime')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 9;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 9; f++) drawSlimeFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_slime', canvas, 9);
  }

  if (!scene.textures.exists('enemy_bat')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 9;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 9; f++) drawBatFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_bat', canvas, 9);
  }

  if (!scene.textures.exists('enemy_crystal_mage')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 12;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 12; f++) drawCrystalMageFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_crystal_mage', canvas, 12);
  }

  if (!scene.textures.exists('enemy_venom_spitter')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 12;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 12; f++) drawVenomSpitterFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_venom_spitter', canvas, 12);
  }

  // Keep 48x48 base texture for CaveBoss constructor
  if (!scene.textures.exists('enemy_cave_guardian')) {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    pixel(ctx, 10, 41, 'rgba(0,0,0,0.38)', 28, 4);
    pixel(ctx, 11, 15, '#1a1621', 26, 19);
    pixel(ctx, 13, 16, '#5c5866', 22, 16);
    scene.textures.addCanvas('enemy_cave_guardian', canvas);
  }

  if (!scene.textures.exists('enemy_shadow_stalker')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 12;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 12; f++) drawShadowStalkerFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_shadow_stalker', canvas, 12);
  }

  if (!scene.textures.exists('enemy_void_mage')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 12;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 12; f++) drawVoidMageFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_void_mage', canvas, 12);
  }

  if (!scene.textures.exists('enemy_dark_sentinel')) {
    const canvas = document.createElement('canvas');
    canvas.width = 32 * 12;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let f = 0; f < 12; f++) drawDarkSentinelFrame(ctx, f * 32, f);
    registerSheetFrames(scene, 'enemy_dark_sentinel', canvas, 12);
  }

  if (!scene.textures.exists('enemy_dark_overlord')) {
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    pixel(ctx, 18, 66, 'rgba(0,0,0,0.45)', 44, 6);
    pixel(ctx, 20, 20, '#140822', 40, 40);
    scene.textures.addCanvas('enemy_dark_overlord', canvas);
  }
}

function createEnemyAnimations(scene) {
  if (scene.anims.exists('enemy_skeleton-idle')) return;

  const animDefs = [
    // Skeleton (12 frames)
    { key: 'enemy_skeleton-idle', tex: 'enemy_skeleton', frames: [0, 1], rate: 3, repeat: -1 },
    { key: 'enemy_skeleton-walk', tex: 'enemy_skeleton', frames: [2, 3], rate: 6, repeat: -1 },
    { key: 'enemy_skeleton-run', tex: 'enemy_skeleton', frames: [4, 5], rate: 9, repeat: -1 },
    { key: 'enemy_skeleton-windup', tex: 'enemy_skeleton', frames: [6], rate: 4, repeat: 0 },
    { key: 'enemy_skeleton-attack', tex: 'enemy_skeleton', frames: [7, 8], rate: 10, repeat: 0 },
    { key: 'enemy_skeleton-hurt', tex: 'enemy_skeleton', frames: [9], rate: 6, repeat: 0 },
    { key: 'enemy_skeleton-death', tex: 'enemy_skeleton', frames: [10, 11], rate: 6, repeat: 0 },

    // Wolf (12 frames)
    { key: 'enemy_wolf-idle', tex: 'enemy_wolf', frames: [0, 1], rate: 4, repeat: -1 },
    { key: 'enemy_wolf-walk', tex: 'enemy_wolf', frames: [2, 3], rate: 7, repeat: -1 },
    { key: 'enemy_wolf-run', tex: 'enemy_wolf', frames: [4, 5], rate: 12, repeat: -1 },
    { key: 'enemy_wolf-windup', tex: 'enemy_wolf', frames: [6], rate: 4, repeat: 0 },
    { key: 'enemy_wolf-attack', tex: 'enemy_wolf', frames: [7, 0], rate: 11, repeat: 0 },
    { key: 'enemy_wolf-pounce', tex: 'enemy_wolf', frames: [8, 7], rate: 10, repeat: 0 },
    { key: 'enemy_wolf-hurt', tex: 'enemy_wolf', frames: [9], rate: 6, repeat: 0 },
    { key: 'enemy_wolf-death', tex: 'enemy_wolf', frames: [10, 11], rate: 6, repeat: 0 },

    // Slime (9 frames)
    { key: 'enemy_slime-idle', tex: 'enemy_slime', frames: [0, 1], rate: 3, repeat: -1 },
    { key: 'enemy_slime-walk', tex: 'enemy_slime', frames: [2, 3], rate: 5, repeat: -1 },
    { key: 'enemy_slime-run', tex: 'enemy_slime', frames: [2, 3], rate: 7, repeat: -1 },
    { key: 'enemy_slime-windup', tex: 'enemy_slime', frames: [4], rate: 4, repeat: 0 },
    { key: 'enemy_slime-attack', tex: 'enemy_slime', frames: [5, 0], rate: 9, repeat: 0 },
    { key: 'enemy_slime-hurt', tex: 'enemy_slime', frames: [6], rate: 6, repeat: 0 },
    { key: 'enemy_slime-death', tex: 'enemy_slime', frames: [7, 8], rate: 6, repeat: 0 },

    // Bat (9 frames)
    { key: 'enemy_bat-idle', tex: 'enemy_bat', frames: [0, 1], rate: 7, repeat: -1 },
    { key: 'enemy_bat-walk', tex: 'enemy_bat', frames: [0, 1], rate: 8, repeat: -1 },
    { key: 'enemy_bat-run', tex: 'enemy_bat', frames: [2, 3], rate: 12, repeat: -1 },
    { key: 'enemy_bat-windup', tex: 'enemy_bat', frames: [4], rate: 5, repeat: 0 },
    { key: 'enemy_bat-attack', tex: 'enemy_bat', frames: [5, 2], rate: 11, repeat: 0 },
    { key: 'enemy_bat-hurt', tex: 'enemy_bat', frames: [6], rate: 6, repeat: 0 },
    { key: 'enemy_bat-death', tex: 'enemy_bat', frames: [7, 8], rate: 6, repeat: 0 },

    // Crystal Mage (12 frames)
    { key: 'enemy_crystal_mage-idle', tex: 'enemy_crystal_mage', frames: [0, 1], rate: 3, repeat: -1 },
    { key: 'enemy_crystal_mage-walk', tex: 'enemy_crystal_mage', frames: [2, 3], rate: 6, repeat: -1 },
    { key: 'enemy_crystal_mage-run', tex: 'enemy_crystal_mage', frames: [4, 5], rate: 9, repeat: -1 },
    { key: 'enemy_crystal_mage-windup', tex: 'enemy_crystal_mage', frames: [6, 7], rate: 5, repeat: 0 },
    { key: 'enemy_crystal_mage-attack', tex: 'enemy_crystal_mage', frames: [8, 0], rate: 9, repeat: 0 },
    { key: 'enemy_crystal_mage-hurt', tex: 'enemy_crystal_mage', frames: [9], rate: 6, repeat: 0 },
    { key: 'enemy_crystal_mage-death', tex: 'enemy_crystal_mage', frames: [10, 11], rate: 6, repeat: 0 },

    // Venom Spitter (12 frames)
    { key: 'enemy_venom_spitter-idle', tex: 'enemy_venom_spitter', frames: [0, 1], rate: 3, repeat: -1 },
    { key: 'enemy_venom_spitter-walk', tex: 'enemy_venom_spitter', frames: [2, 3], rate: 7, repeat: -1 },
    { key: 'enemy_venom_spitter-run', tex: 'enemy_venom_spitter', frames: [4, 5], rate: 10, repeat: -1 },
    { key: 'enemy_venom_spitter-windup', tex: 'enemy_venom_spitter', frames: [6, 7], rate: 5, repeat: 0 },
    { key: 'enemy_venom_spitter-attack', tex: 'enemy_venom_spitter', frames: [8, 0], rate: 9, repeat: 0 },
    { key: 'enemy_venom_spitter-hurt', tex: 'enemy_venom_spitter', frames: [9], rate: 6, repeat: 0 },
    { key: 'enemy_venom_spitter-death', tex: 'enemy_venom_spitter', frames: [10, 11], rate: 6, repeat: 0 },

    // Shadow Stalker (12 frames)
    { key: 'enemy_shadow_stalker-idle', tex: 'enemy_shadow_stalker', frames: [0, 1], rate: 4, repeat: -1 },
    { key: 'enemy_shadow_stalker-walk', tex: 'enemy_shadow_stalker', frames: [2, 3], rate: 9, repeat: -1 },
    { key: 'enemy_shadow_stalker-run', tex: 'enemy_shadow_stalker', frames: [4, 5], rate: 13, repeat: -1 },
    { key: 'enemy_shadow_stalker-windup', tex: 'enemy_shadow_stalker', frames: [6], rate: 5, repeat: 0 },
    { key: 'enemy_shadow_stalker-attack', tex: 'enemy_shadow_stalker', frames: [7, 0], rate: 12, repeat: 0 },
    { key: 'enemy_shadow_stalker-pounce', tex: 'enemy_shadow_stalker', frames: [8, 7], rate: 12, repeat: 0 },
    { key: 'enemy_shadow_stalker-hurt', tex: 'enemy_shadow_stalker', frames: [9], rate: 6, repeat: 0 },
    { key: 'enemy_shadow_stalker-death', tex: 'enemy_shadow_stalker', frames: [10, 11], rate: 6, repeat: 0 },

    // Void Mage (12 frames)
    { key: 'enemy_void_mage-idle', tex: 'enemy_void_mage', frames: [0, 1], rate: 3, repeat: -1 },
    { key: 'enemy_void_mage-walk', tex: 'enemy_void_mage', frames: [2, 3], rate: 6, repeat: -1 },
    { key: 'enemy_void_mage-run', tex: 'enemy_void_mage', frames: [4, 5], rate: 9, repeat: -1 },
    { key: 'enemy_void_mage-windup', tex: 'enemy_void_mage', frames: [6, 7], rate: 5, repeat: 0 },
    { key: 'enemy_void_mage-attack', tex: 'enemy_void_mage', frames: [8, 0], rate: 9, repeat: 0 },
    { key: 'enemy_void_mage-hurt', tex: 'enemy_void_mage', frames: [9], rate: 6, repeat: 0 },
    { key: 'enemy_void_mage-death', tex: 'enemy_void_mage', frames: [10, 11], rate: 6, repeat: 0 },

    // Dark Sentinel (12 frames)
    { key: 'enemy_dark_sentinel-idle', tex: 'enemy_dark_sentinel', frames: [0, 1], rate: 3, repeat: -1 },
    { key: 'enemy_dark_sentinel-walk', tex: 'enemy_dark_sentinel', frames: [2, 3], rate: 5, repeat: -1 },
    { key: 'enemy_dark_sentinel-run', tex: 'enemy_dark_sentinel', frames: [4, 5], rate: 7, repeat: -1 },
    { key: 'enemy_dark_sentinel-windup', tex: 'enemy_dark_sentinel', frames: [6], rate: 4, repeat: 0 },
    { key: 'enemy_dark_sentinel-attack', tex: 'enemy_dark_sentinel', frames: [7, 8], rate: 10, repeat: 0 },
    { key: 'enemy_dark_sentinel-hurt', tex: 'enemy_dark_sentinel', frames: [9], rate: 6, repeat: 0 },
    { key: 'enemy_dark_sentinel-death', tex: 'enemy_dark_sentinel', frames: [10, 11], rate: 6, repeat: 0 },
  ];

  for (const def of animDefs) {
    scene.anims.create({
      key: def.key,
      frames: def.frames.map((f) => ({ key: def.tex, frame: f })),
      frameRate: def.rate,
      repeat: def.repeat,
    });
  }
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type, target, options = {}) {
    createEnemyTextures(scene);
    createEnemyAnimations(scene);

    const baseConfig = ENEMY_TYPES[type];
    if (!baseConfig) {
      throw new Error(`Unknown enemy type: ${type}`);
    }

    const isCave = Boolean(options.isCave) && !baseConfig.isBoss;
    const isElite = Boolean(options.isElite) && !baseConfig.isBoss;
    const lvl = Math.max(1, gameState.knight?.level || 1);
    const levelMultHp = baseConfig.isBoss ? 1 : 1 + Math.min(0.55, (lvl - 1) * 0.09);
    const levelMultDmg = baseConfig.isBoss ? 1 : 1 + Math.min(0.4, (lvl - 1) * 0.07);

    const config = { ...baseConfig };
    if (!config.isBoss) {
      let hp = Math.round(baseConfig.hp * levelMultHp);
      let dmg = Math.round(baseConfig.damage * levelMultDmg);
      let def = baseConfig.defense || 0;
      let xp = baseConfig.xp;
      let gold = baseConfig.gold;

      if (isCave && !baseConfig.isRanged) {
        if (type === 'skeleton') {
          config.name = 'Mağara İskeleti';
          hp = Math.round(hp * 1.25);
          dmg += 5;
          def += 2;
          config.heavyDamage = Math.round((baseConfig.heavyDamage || 27) * levelMultDmg) + 7;
          config.speed += 8;
          config.attackCooldown = 920;
        } else if (type === 'bat') {
          config.name = 'Karanlık Yarasa';
          hp = Math.round(hp * 1.15);
          dmg += 4;
          def += 1;
          config.swoopDamage = Math.round((baseConfig.swoopDamage || 25) * levelMultDmg) + 5;
          config.speed += 8;
          config.attackCooldown = 820;
        } else {
          hp = Math.round(hp * 1.2);
          dmg += 4;
          def += 1;
        }
      } else {
        if (config.heavyDamage) {
          config.heavyDamage = Math.round(config.heavyDamage * levelMultDmg);
        }
        if (config.pounceDamage) {
          config.pounceDamage = Math.round(config.pounceDamage * levelMultDmg);
        }
        if (config.swoopDamage) {
          config.swoopDamage = Math.round(config.swoopDamage * levelMultDmg);
        }
      }

      if (isElite) {
        config.name = `Elit ${config.name}`;
        hp = Math.round(hp * 1.32);
        dmg = Math.round(dmg * 1.15);
        def += 2;
        xp = Math.round(xp * 1.4);
        gold = Math.round(gold * 1.4);
        if (config.heavyDamage) config.heavyDamage = Math.round(config.heavyDamage * 1.15);
        if (config.pounceDamage) config.pounceDamage = Math.round(config.pounceDamage * 1.15);
      }

      config.hp = hp;
      config.damage = dmg;
      config.defense = def;
      config.xp = xp;
      config.gold = gold;
    }

    super(scene, x, y, `enemy_${type}`, 0);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.enemyType = type;
    this.enemyName = config.name;
    this.config = config;
    this.target = target;
    this.isCaveVariant = isCave;
    this.isElite = isElite;
    this.isBoss = Boolean(config.isBoss);
    this.bossId = options.bossId || config.bossId || null;
    this.onDefeat = options.onDefeat || null;
    this.raidMarchTarget = options.raidMarchTarget || null;

    this.hp = config.hp;
    this.maxHp = config.hp;
    this.defense = config.defense || 0;

    this.attackTimer = 0;
    this.isDead = false;
    this.isHurt = false;
    this.isVulnerable = false;

    // Tactical AI state
    this.combatState = 'idle'; // 'idle' | 'chase' | 'windup' | 'attack' | 'recover'
    this.combatTimer = 0;
    this.attackCounter = 0;
    this.pendingMoveType = 'basic';
    this.pendingDamage = config.damage;
    this.lungeTarget = null;
    this.lungeHitApplied = false;
    this.flankSign = Math.random() < 0.5 ? 1 : -1;
    this.weavePhase = Math.random() * Math.PI * 2;
    this.baseTint = isElite
      ? 0xe0b3ff
      : isCave && !config.isRanged
        ? type === 'skeleton'
          ? 0xd2c4f5
          : 0xc4b5e8
        : null;

    if (isElite) {
      this.setScale(1.12);
    }
    if (this.baseTint) {
      this.setTint(this.baseTint);
    }

    this.setCollideWorldBounds(true);
    this.setDepth(y);
    this.body.setSize(config.body.width, config.body.height);
    this.body.setOffset(config.body.offsetX, config.body.offsetY);
    this.setOrigin(0.5, 0.5);

    const barWidth = this.isBoss ? 40 : 20;
    const barYOff = this.isBoss ? 28 : 18;
    this.hpBarWidth = barWidth;
    this.hpBarYOff = barYOff;

    this.hpBarBg = scene.add
      .rectangle(x, y - barYOff, barWidth + 2, this.isBoss ? 5 : 4, 0x141013, 0.92)
      .setOrigin(0.5)
      .setDepth(9990)
      .setVisible(this.isBoss);

    this.hpBarFill = scene.add
      .rectangle(
        x - barWidth / 2,
        y - barYOff,
        barWidth,
        this.isBoss ? 3 : 2,
        this.isBoss ? 0xf0b429 : 0xd93848,
        1
      )
      .setOrigin(0, 0.5)
      .setDepth(9991)
      .setVisible(this.isBoss);

    if (this.isBoss) {
      this.bossLabel = scene.add
        .text(x, y - barYOff - 9, this.enemyName, {
          fontFamily: 'monospace',
          fontSize: '7px',
          fontStyle: 'bold',
          color: '#ffdf73',
          backgroundColor: '#1e1822d9',
          padding: { x: 3, y: 1 },
          resolution: 2,
        })
        .setOrigin(0.5)
        .setDepth(9992);
    }

    this.telegraphGfx = !this.isBoss ? scene.add.graphics().setDepth(8985) : null;
    this.warnPop = !this.isBoss
      ? scene.add
          .text(x, y - 24, '', {
            fontFamily: 'monospace',
            fontSize: '7px',
            fontStyle: 'bold',
            color: '#ffdf73',
            backgroundColor: '#3a1414e6',
            padding: { x: 2, y: 1 },
            resolution: 2,
          })
          .setOrigin(0.5)
          .setDepth(9995)
          .setVisible(false)
      : null;

    if (!this.isBoss) {
      this.playAnim('idle');
    }

    this.once('destroy', () => this.cleanupVisuals());
  }

  cleanupVisuals() {
    if (this.hpBarBg && this.hpBarBg.active) this.hpBarBg.destroy();
    if (this.hpBarFill && this.hpBarFill.active) this.hpBarFill.destroy();
    if (this.bossLabel && this.bossLabel.active) this.bossLabel.destroy();
    if (this.telegraphGfx && this.telegraphGfx.active) this.telegraphGfx.destroy();
    if (this.warnPop && this.warnPop.active) this.warnPop.destroy();
    this.hpBarBg = null;
    this.hpBarFill = null;
    this.bossLabel = null;
    this.telegraphGfx = null;
    this.warnPop = null;
  }

  playAnim(suffix, ignoreIfPlaying = true) {
    if (this.isBoss || !this.active || !this.scene?.anims) return;
    const key = `enemy_${this.enemyType}-${suffix}`;
    if (this.scene.anims.exists(key)) {
      this.play(key, ignoreIfPlaying);
    }
  }

  restoreDefaultTint() {
    if (this.baseTint) {
      this.setTint(this.baseTint);
    } else {
      this.clearTint();
    }
  }

  syncHpBar() {
    if (!this.hpBarBg || !this.hpBarFill) return;
    this.hpBarBg.setPosition(this.x, this.y - this.hpBarYOff);
    this.hpBarFill.setPosition(this.x - this.hpBarWidth / 2, this.y - this.hpBarYOff);
    if (this.bossLabel) {
      this.bossLabel.setPosition(this.x, this.y - this.hpBarYOff - 9);
    }
    if (this.warnPop && this.warnPop.visible) {
      this.warnPop.setPosition(this.x, this.y - 24);
    }
  }

  clearNonBossTelegraph() {
    if (this.telegraphGfx && this.telegraphGfx.active) {
      this.telegraphGfx.clear();
    }
    if (this.warnPop && this.warnPop.active) {
      this.warnPop.setVisible(false);
    }
  }

  faceTarget(tx) {
    if (typeof tx === 'number' && Math.abs(tx - this.x) > 1) {
      this.setFlipX(tx < this.x);
    }
  }

  getActiveCombatTarget() {
    let bestTarget = this.target;
    let bestDist =
      this.target && this.target.active
        ? Phaser.Math.Distance.Between(this.x, this.y, this.target.x, this.target.y)
        : Infinity;

    const guards = this.scene?.companionGuards;
    if (Array.isArray(guards) && guards.length > 0) {
      for (const g of guards) {
        if (!g || !g.active || g.isRecovering) continue;
        const d = Phaser.Math.Distance.Between(this.x, this.y, g.x, g.y);
        if (d + 14 < bestDist) {
          bestDist = d;
          bestTarget = g;
        }
      }
    }
    return bestTarget;
  }

  beginNonBossAttack(moveType, windupMs, damage, warnText = null) {
    this.combatState = 'windup';
    this.combatTimer = windupMs;
    this.pendingMoveType = moveType;
    this.pendingDamage = damage;
    this.lungeHitApplied = false;
    this.isVulnerable = false;
    this.setVelocity(0, 0);

    const activeTarget = this.getActiveCombatTarget();
    if (activeTarget) {
      this.faceTarget(activeTarget.x);
      this.lungeTarget = { x: activeTarget.x, y: activeTarget.y };
    }

    this.playAnim('windup', false);

    if (moveType === 'heavy' || moveType === 'pounce' || moveType === 'swoop') {
      this.setTint(0xff9f70);
      if (warnText && this.warnPop && this.warnPop.active) {
        this.warnPop.setText(warnText).setPosition(this.x, this.y - 24).setVisible(true);
      }
      if (this.telegraphGfx && this.telegraphGfx.active && this.lungeTarget) {
        this.telegraphGfx.clear();
        this.telegraphGfx.lineStyle(2, 0xff5252, 0.75);
        if (moveType === 'heavy') {
          this.telegraphGfx.fillStyle(0xff4d4d, 0.22);
          this.telegraphGfx.fillCircle(this.x, this.y, 30);
          this.telegraphGfx.strokeCircle(this.x, this.y, 30);
        } else {
          this.telegraphGfx.beginPath();
          this.telegraphGfx.moveTo(this.x, this.y);
          this.telegraphGfx.lineTo(this.lungeTarget.x, this.lungeTarget.y);
          this.telegraphGfx.strokePath();
        }
      }
    }
  }

  executeNonBossStrike() {
    this.clearNonBossTelegraph();
    this.restoreDefaultTint();
    this.combatState = 'attack';

    if (this.pendingMoveType === 'pounce' || this.pendingMoveType === 'swoop') {
      this.combatTimer = 220;
      this.playAnim(
        this.enemyType === 'wolf' || this.enemyType === 'shadow_stalker' ? 'pounce' : 'attack',
        false
      );
      const tx = this.lungeTarget?.x ?? this.target?.x ?? this.x;
      const ty = this.lungeTarget?.y ?? this.target?.y ?? this.y;
      const angle = Phaser.Math.Angle.Between(this.x, this.y, tx, ty);
      const lungeSpeed =
        this.enemyType === 'shadow_stalker' ? 215 : this.enemyType === 'wolf' ? 195 : 175;
      this.setVelocity(Math.cos(angle) * lungeSpeed, Math.sin(angle) * lungeSpeed);
      return;
    }

    this.combatTimer = 220;
    this.setVelocity(0, 0);
    this.playAnim('attack', false);

    const reach = this.pendingMoveType === 'heavy' ? this.config.attackRange + 8 : this.config.attackRange + 4;
    const hitTargets = [this.target, ...(this.scene?.companionGuards || [])];
    let landed = false;
    for (const candidate of hitTargets) {
      if (!candidate || !candidate.active || candidate.isRecovering) continue;
      const dist = Phaser.Math.Distance.Between(this.x, this.y, candidate.x, candidate.y);
      if (dist <= reach) {
        const dealt = candidate.takeDamage(this.pendingDamage, this.x, this.y);
        if (dealt) landed = true;
      }
    }
    if (landed) {
      this.showAttackEffect();
    }
  }

  beginRangedAttack() {
    this.combatState = 'windup';
    this.combatTimer = this.config.windupMs || 650;
    this.pendingMoveType = 'ranged';
    this.pendingDamage = this.config.damage;
    this.isVulnerable = false;
    this.setVelocity(0, 0);

    if (this.target) {
      this.faceTarget(this.target.x);
      this.lungeTarget = { x: this.target.x, y: this.target.y };
    }

    this.playAnim('windup', false);
    this.setTint(this.enemyType === 'venom_spitter' ? 0x9ef5a2 : 0xdfabff);

    if (this.telegraphGfx && this.telegraphGfx.active) {
      this.telegraphGfx.clear();
      const color = this.enemyType === 'venom_spitter' ? 0x59e865 : 0xc77dff;
      this.telegraphGfx.fillStyle(color, 0.25);
      this.telegraphGfx.fillCircle(this.x, this.y - 6, 11);
      this.telegraphGfx.lineStyle(1, color, 0.85);
      this.telegraphGfx.strokeCircle(this.x, this.y - 6, 11);
    }
  }

  executeRangedAttack() {
    this.clearNonBossTelegraph();
    this.restoreDefaultTint();
    this.combatState = 'attack';
    this.combatTimer = 240;
    this.setVelocity(0, 0);
    this.playAnim('attack', false);

    const activeTarget = this.getActiveCombatTarget();
    if (activeTarget && activeTarget.active && this.scene?.projectileSystem) {
      const tx = activeTarget.x;
      const ty = activeTarget.y;
      const isVenom = this.enemyType === 'venom_spitter';
      const isVoidMage = this.enemyType === 'void_mage';
      const originX = this.x + (this.flipX ? -8 : 8);
      const originY = this.y - 4;
      const kind = isVenom ? 'venom' : isVoidMage ? 'void_bolt' : 'crystal_orb';

      this.attackCounter += 1;
      if (isVoidMage && this.attackCounter % 3 === 0) {
        const baseAng = Phaser.Math.Angle.Between(originX, originY, tx, ty);
        for (const offset of [-0.24, 0, 0.24]) {
          const ang = baseAng + offset;
          this.scene.projectileSystem.fire({
            x: originX,
            y: originY,
            targetX: originX + Math.cos(ang) * 140,
            targetY: originY + Math.sin(ang) * 140,
            speed: this.config.projectileSpeed || 125,
            damage: Math.round(this.config.damage * 0.85),
            kind,
            radius: 5,
            maxLifeMs: 2400,
          });
        }
      } else {
        this.scene.projectileSystem.fire({
          x: originX,
          y: originY,
          targetX: tx,
          targetY: ty,
          speed: this.config.projectileSpeed || 110,
          damage: this.config.damage,
          kind,
          radius: 5,
          maxLifeMs: 2400,
          poisonConfig: isVenom
            ? {
                durationMs: this.config.poisonDurationMs || 4500,
                tickIntervalMs: this.config.poisonTickMs || 1500,
                tickDamage: this.config.poisonDamage || 4,
              }
            : null,
        });
      }
    }
  }

  updateRangedEnemy(dt) {
    if (this.combatState === 'windup') {
      this.setVelocity(0, 0);
      this.combatTimer -= dt;
      if (this.target) {
        this.faceTarget(this.target.x);
      }
      if (this.combatTimer <= 0) {
        this.executeRangedAttack();
      }
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    if (this.combatState === 'attack') {
      this.setVelocity(0, 0);
      this.combatTimer -= dt;
      if (this.combatTimer <= 0) {
        this.combatState = 'recover';
        this.combatTimer = 380;
        this.attackTimer = this.config.attackCooldown;
      }
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    if (this.combatState === 'recover') {
      this.setVelocity(0, 0);
      this.combatTimer -= dt;
      if (this.combatTimer <= 0) {
        this.restoreDefaultTint();
        this.combatState = 'chase';
      }
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    const activeTarget = this.getActiveCombatTarget();
    if (!activeTarget || !activeTarget.active) {
      this.setVelocity(0, 0);
      this.playAnim('idle');
      this.syncHpBar();
      return;
    }

    const distance = Phaser.Math.Distance.Between(this.x, this.y, activeTarget.x, activeTarget.y);
    if (distance > this.config.aggroRange) {
      this.combatState = 'idle';
      this.setVelocity(0, 0);
      this.playAnim('idle');
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    this.combatState = 'chase';
    this.faceTarget(activeTarget.x);

    const canFire =
      this.attackTimer <= 0 &&
      !activeTarget.isSleeping &&
      !activeTarget.isRecovering &&
      Boolean(this.scene?.projectileSystem);

    const retreatRange = this.config.retreatRange || 65;
    const maxRange = this.config.preferredMaxRange || 160;
    const minRange = this.config.preferredMinRange || 80;
    const angleToTarget = Phaser.Math.Angle.Between(this.x, this.y, activeTarget.x, activeTarget.y);

    if (distance < retreatRange) {
      // Back away to keep safe kiting distance
      const awayAngle = angleToTarget + Math.PI + this.flankSign * 0.25;
      const spd = this.config.speed * 1.15;
      this.setVelocity(Math.cos(awayAngle) * spd, Math.sin(awayAngle) * spd);
      this.playAnim('run');
      if (canFire && distance > 30) {
        this.beginRangedAttack();
      }
    } else if (distance > maxRange) {
      // Move into ranged attack distance
      this.setVelocity(
        Math.cos(angleToTarget) * this.config.speed,
        Math.sin(angleToTarget) * this.config.speed
      );
      this.playAnim('walk');
    } else if (canFire) {
      this.beginRangedAttack();
    } else {
      // Gentle lateral strafe while waiting on cooldown
      this.weavePhase += dt * 0.004;
      const strafeDir = angleToTarget + (Math.PI * 0.5) * this.flankSign;
      const pushOut = distance < minRange ? -0.35 : 0;
      const spd = this.config.speed * 0.65;
      this.setVelocity(
        (Math.cos(strafeDir) + Math.cos(angleToTarget) * pushOut) * spd,
        (Math.sin(strafeDir) + Math.sin(angleToTarget) * pushOut) * spd
      );
      this.playAnim('walk');
    }

    this.syncHpBar();
    this.setDepth(this.y);
  }

  enterRecovery() {
    this.setVelocity(0, 0);
    this.combatState = 'recover';
    if (this.pendingMoveType === 'heavy') {
      this.combatTimer = 920;
      this.isVulnerable = true;
      this.setTint(0xa8d8ff);
    } else if (this.pendingMoveType === 'pounce' || this.pendingMoveType === 'swoop') {
      this.combatTimer = this.lungeHitApplied ? 420 : 720;
      this.isVulnerable = !this.lungeHitApplied;
    } else {
      this.combatTimer = 280;
      this.isVulnerable = false;
    }
    this.attackTimer = this.config.attackCooldown;
  }

  updateEnemy(delta) {
    if (!this.active || this.isDead) return;
    const dt = Number.isFinite(delta) && delta > 0 ? delta : 16;

    this.attackTimer = Math.max(0, this.attackTimer - dt);

    if (this.isHurt) {
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    // Preserve CaveBoss's dedicated 3-phase state machine
    if (this.isBoss) {
      if (!this.target || !this.target.active) {
        this.setVelocity(0, 0);
        this.syncHpBar();
        return;
      }
      const distance = Phaser.Math.Distance.Between(this.x, this.y, this.target.x, this.target.y);
      if (distance <= this.config.aggroRange) {
        if (distance > this.config.attackRange) {
          const angle = Phaser.Math.Angle.Between(this.x, this.y, this.target.x, this.target.y);
          this.setVelocity(Math.cos(angle) * this.config.speed, Math.sin(angle) * this.config.speed);
        } else {
          this.setVelocity(0, 0);
          if (
            this.attackTimer <= 0 &&
            !this.target.isHurt &&
            !this.target.isInvulnerable &&
            !this.target.isSleeping
          ) {
            const didDamage = this.target.takeDamage(this.config.damage, this.x, this.y);
            if (didDamage) {
              this.attackTimer = this.config.attackCooldown;
              this.showAttackEffect();
            }
          }
        }
      } else {
        this.setVelocity(0, 0);
      }
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    // --- Ranged AI for Crystal Mage & Venom Spitter ---
    if (this.config.isRanged) {
      this.updateRangedEnemy(dt);
      return;
    }

    // --- Tactical AI for Wolf, Skeleton, Slime & Bat ---

    if (this.combatState === 'windup') {
      this.setVelocity(0, 0);
      this.combatTimer -= dt;
      if (this.combatTimer <= 0) {
        this.executeNonBossStrike();
      }
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    if (this.combatState === 'attack') {
      this.combatTimer -= dt;
      if (
        (this.pendingMoveType === 'pounce' || this.pendingMoveType === 'swoop') &&
        !this.lungeHitApplied
      ) {
        const hitTargets = [this.target, ...(this.scene?.companionGuards || [])];
        for (const candidate of hitTargets) {
          if (!candidate || !candidate.active || candidate.isRecovering) continue;
          const dHit = Phaser.Math.Distance.Between(this.x, this.y, candidate.x, candidate.y);
          if (dHit <= this.config.attackRange + 6) {
            const dealt = candidate.takeDamage(this.pendingDamage, this.x, this.y);
            if (dealt) {
              this.lungeHitApplied = true;
              this.showAttackEffect();
              break;
            }
          }
        }
      }
      if (this.combatTimer <= 0) {
        this.enterRecovery();
      }
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    if (this.combatState === 'recover') {
      this.setVelocity(0, 0);
      this.combatTimer -= dt;
      if (this.combatTimer <= 0) {
        this.isVulnerable = false;
        this.restoreDefaultTint();
        this.combatState = 'chase';
      }
      this.syncHpBar();
      this.setDepth(this.y);
      return;
    }

    const activeTarget = this.getActiveCombatTarget();
    if (!activeTarget || !activeTarget.active) {
      this.setVelocity(0, 0);
      this.playAnim('idle');
      this.syncHpBar();
      return;
    }

    const distance = Phaser.Math.Distance.Between(this.x, this.y, activeTarget.x, activeTarget.y);

    if (distance <= this.config.aggroRange) {
      this.combatState = 'chase';
      this.faceTarget(activeTarget.x);

      const canStartAttack =
        this.attackTimer <= 0 &&
        !activeTarget.isHurt &&
        !activeTarget.isInvulnerable &&
        !activeTarget.isSleeping &&
        !activeTarget.isRecovering;

      // Wolf / Shadow Stalker pounce from medium range
      if (
        (this.enemyType === 'wolf' || this.enemyType === 'shadow_stalker') &&
        canStartAttack &&
        distance > 34 &&
        distance <= (this.config.pounceRange || 74)
      ) {
        this.beginNonBossAttack(
          'pounce',
          this.enemyType === 'shadow_stalker' ? 320 : 420,
          this.config.pounceDamage || this.config.damage + 6,
          this.enemyType === 'shadow_stalker' ? '! GÖLGE ATILIMI !' : '! SIÇRAMA !'
        );
        this.syncHpBar();
        this.setDepth(this.y);
        return;
      }

      // Bat swoop in cave or close-mid range
      if (
        this.enemyType === 'bat' &&
        canStartAttack &&
        distance > 30 &&
        distance <= 62
      ) {
        this.beginNonBossAttack(
          'swoop',
          320,
          this.config.swoopDamage || this.config.damage + 5,
          '! DALIŞ !'
        );
        this.syncHpBar();
        this.setDepth(this.y);
        return;
      }

      if (distance > this.config.attackRange) {
        const angle = Phaser.Math.Angle.Between(this.x, this.y, activeTarget.x, activeTarget.y);
        let moveAngle = angle;

        // Wolf & Shadow Stalker flank slightly at mid-range; Bat weaves smoothly
        if ((this.enemyType === 'wolf' || this.enemyType === 'shadow_stalker') && distance < 78) {
          moveAngle += this.flankSign * 0.42;
        } else if (this.enemyType === 'bat') {
          this.weavePhase += dt * 0.008;
          moveAngle += Math.sin(this.weavePhase) * 0.45;
        }

        const chaseSpeed = this.config.speed;
        this.setVelocity(Math.cos(moveAngle) * chaseSpeed, Math.sin(moveAngle) * chaseSpeed);
        this.playAnim(
          this.enemyType === 'wolf' || this.enemyType === 'bat' || this.enemyType === 'shadow_stalker'
            ? 'run'
            : 'walk'
        );
      } else {
        this.setVelocity(0, 0);
        if (canStartAttack) {
          this.attackCounter += 1;
          if (this.enemyType === 'skeleton' && this.attackCounter % 3 === 0) {
            this.beginNonBossAttack(
              'heavy',
              660,
              this.config.heavyDamage || Math.round(this.config.damage * 1.5),
              '! AĞIR DARBE !'
            );
          } else if (this.enemyType === 'dark_sentinel' && this.attackCounter % 2 === 0) {
            this.beginNonBossAttack(
              'heavy',
              740,
              this.config.heavyDamage || Math.round(this.config.damage * 1.45),
              '! KARANLIK YARIK !'
            );
          } else if (this.enemyType === 'skeleton') {
            this.beginNonBossAttack('basic', 310, this.config.damage);
          } else if (this.enemyType === 'wolf' || this.enemyType === 'shadow_stalker') {
            this.beginNonBossAttack('basic', 240, this.config.damage);
          } else if (this.enemyType === 'dark_sentinel') {
            this.beginNonBossAttack('basic', 420, this.config.damage);
          } else {
            this.beginNonBossAttack('basic', 340, this.config.damage);
          }
        } else {
          this.playAnim('idle');
        }
      }
    } else if (this.raidMarchTarget) {
      // Raiders march steadily inward toward the village center when player is far away
      const dMarch = Phaser.Math.Distance.Between(
        this.x,
        this.y,
        this.raidMarchTarget.x,
        this.raidMarchTarget.y
      );
      if (dMarch > 24) {
        const angle = Phaser.Math.Angle.Between(
          this.x,
          this.y,
          this.raidMarchTarget.x,
          this.raidMarchTarget.y
        );
        this.faceTarget(this.raidMarchTarget.x);
        this.setVelocity(
          Math.cos(angle) * this.config.speed * 0.9,
          Math.sin(angle) * this.config.speed * 0.9
        );
        this.playAnim(this.enemyType === 'wolf' ? 'run' : 'walk');
      } else {
        this.setVelocity(0, 0);
        this.playAnim('idle');
      }
    } else {
      this.combatState = 'idle';
      this.setVelocity(0, 0);
      this.playAnim('idle');
    }

    this.syncHpBar();
    this.setDepth(this.y);
  }

  showAttackEffect() {
    if (!this.scene) return;
    const effect = this.scene.add
      .text(this.x, this.y - 18, '!', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ff7777',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(10000);

    this.scene.tweens.add({
      targets: effect,
      y: effect.y - 10,
      alpha: 0,
      duration: 350,
      onComplete: () => effect.destroy(),
    });
  }

  takeHit(amount, attackerX, attackerY) {
    if (this.isDead || this.isHurt) return false;

    const vulnMult = this.isVulnerable ? 1.25 : 1;
    const finalDamage = Math.max(
      4,
      Math.round((amount - this.defense) * vulnMult)
    );

    this.hp = Math.max(0, this.hp - finalDamage);
    this.isHurt = true;
    this.isVulnerable = false;
    if (!this.isBoss) {
      musicManager.notifyCombatActivity();
    }

    if (!this.isBoss && this.combatState === 'windup' && this.pendingMoveType === 'basic') {
      this.clearNonBossTelegraph();
      this.combatState = 'chase';
    }

    if (this.hpBarBg && this.hpBarFill) {
      this.hpBarBg.setVisible(true);
      this.hpBarFill.setVisible(true);
      this.hpBarFill.width = Math.max(0, (this.hp / this.maxHp) * this.hpBarWidth);
      this.syncHpBar();
    }

    this.setTint(0xffaaaa);
    if (!this.isBoss && this.hp > 0) {
      this.playAnim('hurt', false);
    }

    const angle = Phaser.Math.Angle.Between(attackerX, attackerY, this.x, this.y);
    const kb = this.isBoss ? 50 : 82;
    this.setVelocity(Math.cos(angle) * kb, Math.sin(angle) * kb);

    this.scene.time.delayedCall(180, () => {
      if (!this.active || !this.scene || this.isDead) return;
      this.restoreDefaultTint();
      this.isHurt = false;
    });

    if (this.hp <= 0) {
      this.die();
    }

    return {
      hit: true,
      damage: finalDamage,
      critical: vulnMult > 1,
    };
  }

  die() {
    if (this.isDead) return;
    this.isDead = true;

    const scene = this.scene;
    this.clearNonBossTelegraph();

    if (this.hpBarBg) {
      this.hpBarBg.destroy();
      this.hpBarBg = null;
    }
    if (this.hpBarFill) {
      this.hpBarFill.destroy();
      this.hpBarFill = null;
    }
    if (this.bossLabel) {
      this.bossLabel.destroy();
      this.bossLabel = null;
    }

    this.setVelocity(0, 0);
    if (this.body) {
      this.body.enable = false;
    }

    if (!this.isBoss) {
      this.playAnim('death', false);
    }

    // Reward the player & update active royal hunt quests.
    gameState.addXp(this.config.xp);
    gameState.knight.gold += this.config.gold;
    const updatedQuests =
      this.spawnGroup !== 'raid' && this.spawnGroup !== 'night'
        ? gameState.recordEnemyKill(this.enemyType)
        : [];
    if (this.onDefeat) {
      this.onDefeat(this);
    }
    saveGame(scene);

    const rewardText = scene.add
      .text(
        this.x,
        this.y - 14,
        `+${this.config.xp} DP  +${this.config.gold} Altın`,
        {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: '#f5d782',
          backgroundColor: '#211923',
          padding: { x: 3, y: 2 },
          resolution: 2,
        }
      )
      .setOrigin(0.5)
      .setDepth(10000);

    if (updatedQuests.length > 0) {
      const q = updatedQuests[0];
      let msg =
        q.status === 'completed'
          ? 'Görev Tamamlandı! Krala Dön'
          : `Görev: ${q.progress}/${q.target}`;
      if (q.status !== 'completed' && q.objectives) {
        const m = q.objectives.crystal_mage?.current || 0;
        const mT = q.objectives.crystal_mage?.target || 3;
        const v = q.objectives.venom_spitter?.current || 0;
        const vT = q.objectives.venom_spitter?.target || 3;
        msg = `Büyücü: ${m}/${mT} | Zehir: ${v}/${vT}`;
      }
      const questPop = scene.add
        .text(this.x, this.y - 26, msg, {
          fontFamily: 'monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: q.status === 'completed' ? '#a8e6cf' : '#ffdf73',
          backgroundColor: '#1e1822e6',
          padding: { x: 3, y: 2 },
          resolution: 2,
        })
        .setOrigin(0.5)
        .setDepth(10001);

      scene.tweens.add({
        targets: questPop,
        alpha: 0,
        y: questPop.y - 12,
        duration: 1100,
        onComplete: () => questPop.destroy(),
      });
    }

    scene.tweens.add({
      targets: this,
      alpha: 0,
      delay: this.isBoss ? 0 : 260,
      y: this.y - 6,
      duration: 340,
      onComplete: () => {
        if (this.active) this.destroy();

        if (rewardText.active) {
          scene.tweens.add({
            targets: rewardText,
            alpha: 0,
            y: rewardText.y - 10,
            duration: 650,
            onComplete: () => rewardText.destroy(),
          });
        }
      },
    });
  }
}

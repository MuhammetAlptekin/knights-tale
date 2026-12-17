import Phaser from 'phaser';
import { gameState } from '../systems/GameState.js';

const MINIMAP_CANVAS_KEY = 'minimap_terrain_cache';

const VILLAGE_TILE_COLORS = {
  0: '#d7e4f2', // winter snow grass
  1: '#ccdbee', // light snow drift
  2: '#c5d7eb', // frosted meadow
  3: '#8f9aa9', // snow-dusted cobblestone road
  4: '#a1aebf', // castle courtyard stone
  5: '#b2bcc7', // snowy dirt trail
  6: '#4e7ea6', // icy river / pond
  7: '#8c694a', // wooden bridge
  8: '#9cb2c8', // deep winter forest floor
  9: '#b8cce0', // snowed garden soil
};

const CAVE_TILE_COLORS = {
  0: '#0b0d17', // abyss
  1: '#35384a', // cave rock wall
  2: '#5a6073', // cavern stone
  3: '#62687d', // cavern cobble
  4: '#52586b', // deep cavern stone
  5: '#5d74a6', // crystal ground
  6: '#2c587d', // underground pool
  7: '#806043', // wooden bridge
  8: '#6f7791', // secret passage
  9: '#7a6e64', // mine rail
};

const PORTAL_TILE_COLORS = {
  0: '#0c0617', // void abyss
  1: '#231438', // chasm wall
  2: '#44325e', // shattered basalt
  3: '#4f3a6e', // basalt ruin tile
  4: '#3b2b52', // dark basalt
  5: '#9448e8', // purple energy conduit
  6: '#5a387d', // boss arena floor
  7: '#6a508c', // void bridge
  8: '#8240c9', // runic floor
  9: '#311c4d', // rift border
};

export class MinimapUI {
  constructor(uiScene, sourceSceneKey) {
    this.ui = uiScene;
    this.sourceSceneKey = sourceSceneKey;

    this.container = null;
    this.bgGfx = null;
    this.terrainImage = null;
    this.markerGfx = null;
    this.regionText = null;
    this.maskGraphics = null;
    this.mapMask = null;

    this.builtForSceneKey = null;
    this.mapW = 0;
    this.mapH = 0;
    this.canvasScale = 0.25;
    this.size = 174;
    this.panelX = 14;
    this.panelY = 412;
    this.headerH = 16;
    this.viewLeft = 19;
    this.viewTop = 431;
    this.innerW = 164;
    this.innerH = 150;
    this.lastRegionLabel = '';
    this.resizeHandler = null;
  }

  create() {
    this.container = this.ui.add.container(0, 0).setScrollFactor(0).setDepth(18000);
    this.bgGfx = this.ui.add.graphics();
    this.markerGfx = this.ui.add.graphics();
    this.maskGraphics = this.ui.make.graphics({ x: 0, y: 0, add: false });
    this.mapMask = this.maskGraphics.createGeometryMask();

    this.regionText = this.ui.add
      .text(0, 0, 'MEŞEKÖY', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f5d782',
        resolution: 2,
      })
      .setOrigin(0.5, 0.5);

    this.container.add([this.bgGfx, this.markerGfx, this.regionText]);

    this.layout();
    this.rebuildTerrainForSource();

    this.resizeHandler = () => {
      this.layout();
    };
    this.ui.scale.on(Phaser.Scale.Events.RESIZE, this.resizeHandler);
  }

  layout() {
    const cam = this.ui.cameras.main;
    const w = cam?.width || 960;
    const h = cam?.height || 600;

    this.size = Phaser.Math.Clamp(Math.round(Math.min(w, h) * 0.29), 132, 180);
    this.panelX = 14;
    this.panelY = h - this.size - 14;
    this.headerH = 16;
    this.viewLeft = this.panelX + 5;
    this.viewTop = this.panelY + this.headerH + 3;
    this.innerW = this.size - 10;
    this.innerH = this.size - this.headerH - 8;

    const g = this.bgGfx;
    g.clear();
    // Outer drop shadow
    g.fillStyle(0x05070e, 0.65);
    g.fillRoundedRect(this.panelX + 2, this.panelY + 2, this.size, this.size, 5);
    // Dark wood/bronze bezel + parchment trim
    g.fillStyle(0x16121b, 0.9);
    g.fillRoundedRect(this.panelX, this.panelY, this.size, this.size, 5);
    g.lineStyle(2, 0x3b2a1e, 1);
    g.strokeRoundedRect(this.panelX, this.panelY, this.size, this.size, 5);
    g.lineStyle(1, 0xd6ad5a, 0.92);
    g.strokeRoundedRect(this.panelX + 2, this.panelY + 2, this.size - 4, this.size - 4, 4);

    // Header band
    g.fillStyle(0x231a29, 0.95);
    g.fillRect(this.panelX + 3, this.panelY + 3, this.size - 6, this.headerH - 2);
    g.fillStyle(0xd6ad5a, 0.35);
    g.fillRect(this.panelX + 4, this.panelY + this.headerH + 1, this.size - 8, 1);

    // Inner map viewport dark backdrop
    g.fillStyle(0x0b0f1c, 0.92);
    g.fillRect(this.viewLeft, this.viewTop, this.innerW, this.innerH);

    // Tiny corner rivets for classic RPG frame detail
    g.fillStyle(0xf2cf7e, 0.9);
    g.fillRect(this.panelX + 4, this.panelY + 4, 2, 2);
    g.fillRect(this.panelX + this.size - 6, this.panelY + 4, 2, 2);
    g.fillRect(this.panelX + 4, this.panelY + this.size - 6, 2, 2);
    g.fillRect(this.panelX + this.size - 6, this.panelY + this.size - 6, 2, 2);

    this.regionText.setPosition(this.panelX + this.size / 2, this.panelY + 10);

    if (this.maskGraphics) {
      this.maskGraphics.clear();
      this.maskGraphics.fillStyle(0xffffff, 1);
      this.maskGraphics.fillRect(this.viewLeft, this.viewTop, this.innerW, this.innerH);
    }
  }

  getSourceScene() {
    const src = this.ui.scene.get(this.sourceSceneKey);
    if (!src || !src.scene || !src.scene.isActive()) return null;
    return src;
  }

  rebuildTerrainForSource() {
    const source = this.getSourceScene();
    if (!source) return;

    this.builtForSceneKey = this.sourceSceneKey;
    const rawW = source.mapWidth || source.roomW || 416;
    const rawH = source.mapHeight || source.roomH || 352;
    this.mapW = rawW;
    this.mapH = rawH;

    const isRoom =
      this.sourceSceneKey === 'InteriorScene' || this.sourceSceneKey === 'ThroneRoomScene';
    this.canvasScale = isRoom ? 0.5 : 0.25;

    const cw = Math.max(16, Math.round(rawW * this.canvasScale));
    const ch = Math.max(16, Math.round(rawH * this.canvasScale));

    if (this.terrainImage) {
      this.terrainImage.destroy();
      this.terrainImage = null;
    }
    if (this.ui.textures.exists(MINIMAP_CANVAS_KEY)) {
      this.ui.textures.remove(MINIMAP_CANVAS_KEY);
    }

    const tex = this.ui.textures.createCanvas(MINIMAP_CANVAS_KEY, cw, ch);
    const ctx = tex.getContext();

    if (source.groundLayer?.layer?.data) {
      this.paintTileLayerTerrain(ctx, source, cw, ch);
    } else {
      this.paintInteriorTerrain(ctx, source, cw, ch);
    }

    tex.refresh();

    this.terrainImage = this.ui.add
      .image(this.viewLeft, this.viewTop, MINIMAP_CANVAS_KEY)
      .setOrigin(0, 0);
    this.terrainImage.setMask(this.mapMask);
    this.markerGfx.setMask(this.mapMask);

    // Ensure terrain sits between bezel background and dynamic markers
    this.container.addAt(this.terrainImage, 1);
  }

  paintTileLayerTerrain(ctx, source, cw, ch) {
    const layer = source.groundLayer.layer;
    const tw = layer.width;
    const th = layer.height;
    const tilePxW = (source.groundLayer.tilemap?.tileWidth || 16) * this.canvasScale;
    const tilePxH = (source.groundLayer.tilemap?.tileHeight || 16) * this.canvasScale;

    let palette = VILLAGE_TILE_COLORS;
    if (this.sourceSceneKey === 'CaveScene') palette = CAVE_TILE_COLORS;
    else if (this.sourceSceneKey === 'PortalRealmScene') palette = PORTAL_TILE_COLORS;

    ctx.fillStyle = palette[0] || '#101422';
    ctx.fillRect(0, 0, cw, ch);

    for (let ty = 0; ty < th; ty++) {
      const row = layer.data[ty];
      if (!row) continue;
      for (let tx = 0; tx < tw; tx++) {
        const idx = row[tx]?.index ?? 0;
        ctx.fillStyle = palette[idx] || palette[0];
        ctx.fillRect(
          Math.floor(tx * tilePxW),
          Math.floor(ty * tilePxH),
          Math.ceil(tilePxW),
          Math.ceil(tilePxH)
        );
      }
    }

    // Stamp real static obstacles (buildings, trees, castle walls, ruins)
    if (source.obstacles?.getChildren) {
      const children = source.obstacles.getChildren();
      for (let i = 0; i < children.length; i++) {
        const obj = children[i];
        if (!obj || !obj.active) continue;
        const key = obj.texture?.key || '';
        const px = Math.round(obj.x * this.canvasScale);
        const py = Math.round(obj.y * this.canvasScale);

        if (key.includes('castle')) {
          ctx.fillStyle = '#4f5d75';
          ctx.fillRect(px - 10, py - 10, 20, 16);
          ctx.fillStyle = '#dce8f5';
          ctx.fillRect(px - 9, py - 10, 18, 5);
        } else if (key.includes('house') || key.includes('market_stall') || key.includes('camp_tent')) {
          const bw = key.includes('house') ? 11 : 7;
          const bh = key.includes('house') ? 8 : 5;
          ctx.fillStyle = '#3d2c26';
          ctx.fillRect(px - Math.floor(bw / 2) - 1, py - Math.floor(bh / 2) - 1, bw + 2, bh + 2);
          ctx.fillStyle = '#d9e7f5';
          ctx.fillRect(px - Math.floor(bw / 2), py - Math.floor(bh / 2), bw, Math.ceil(bh * 0.6));
          ctx.fillStyle = '#73574a';
          ctx.fillRect(
            px - Math.floor(bw / 2),
            py - Math.floor(bh / 2) + Math.ceil(bh * 0.6),
            bw,
            Math.max(1, bh - Math.ceil(bh * 0.6))
          );
        } else if (key.includes('tree')) {
          ctx.fillStyle = '#2d4b5a';
          ctx.fillRect(px - 2, py - 2, 4, 4);
          ctx.fillStyle = '#d2e4f5';
          ctx.fillRect(px - 1, py - 2, 3, 2);
        } else if (key.includes('ruin') || key.includes('obsidian')) {
          ctx.fillStyle = '#5c437d';
          ctx.fillRect(px - 2, py - 2, 4, 4);
        } else if (key.includes('rock')) {
          ctx.fillStyle = '#6c7a89';
          ctx.fillRect(px - 1, py - 1, 3, 3);
        }
      }
    }

    if (this.sourceSceneKey === 'PortalRealmScene' && source.bossSpawn) {
      const bx = Math.round(source.bossSpawn.x * this.canvasScale);
      const by = Math.round(source.bossSpawn.y * this.canvasScale);
      ctx.strokeStyle = '#9e47ff';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 16, by - 14, 32, 28);
    }
  }

  paintInteriorTerrain(ctx, source, cw, ch) {
    const isThrone = this.sourceSceneKey === 'ThroneRoomScene';
    ctx.fillStyle = isThrone ? '#3a3345' : '#4a3525';
    ctx.fillRect(0, 0, cw, ch);

    // Outer interior stone/timber border
    ctx.strokeStyle = '#1b141a';
    ctx.lineWidth = Math.max(3, Math.round(12 * this.canvasScale));
    ctx.strokeRect(2, 2, cw - 4, ch - 4);

    // Top wall trim
    ctx.fillStyle = isThrone ? '#292233' : '#312119';
    ctx.fillRect(0, 0, cw, Math.round((isThrone ? 44 : 30) * this.canvasScale));

    if (isThrone) {
      // Royal crimson carpet leading up to throne dais
      const midX = Math.round(cw / 2);
      ctx.fillStyle = '#7e2232';
      ctx.fillRect(midX - 7, Math.round(52 * this.canvasScale), 14, ch - Math.round(70 * this.canvasScale));
      ctx.fillStyle = '#d6ad5a';
      ctx.fillRect(midX - 10, Math.round(40 * this.canvasScale), 20, 10);
    } else {
      // Hearth rug & wooden props silhouette
      ctx.fillStyle = '#6f2930';
      ctx.fillRect(
        Math.round(cw * 0.34),
        Math.round(ch * 0.38),
        Math.round(cw * 0.32),
        Math.round(ch * 0.28)
      );
    }

    if (source.obstacles?.getChildren) {
      ctx.fillStyle = '#251a14';
      const obs = source.obstacles.getChildren();
      for (let i = 0; i < obs.length; i++) {
        const obj = obs[i];
        if (!obj || !obj.active) continue;
        const px = Math.round(obj.x * this.canvasScale);
        const py = Math.round(obj.y * this.canvasScale);
        ctx.fillRect(px - 3, py - 2, 6, 4);
      }
    }
  }

  getRegionLabel(source) {
    if (this.sourceSceneKey === 'ThroneRoomScene') return 'TAHT SALONU';
    if (this.sourceSceneKey === 'InteriorScene') {
      return (source.buildingLabel || 'İÇ MEKÂN').toUpperCase();
    }
    if (this.sourceSceneKey === 'PortalRealmScene') {
      if (source.knight?.y < 420) return 'HÜKÜMDAR ALANI';
      return 'KARANLIK BOYUT';
    }
    if (this.sourceSceneKey === 'CaveScene') {
      if (source.currentZoneId === 'crystal') return 'KRİSTAL MAĞARA';
      if (source.currentZoneId === 'secret') return 'GİZLİ ODA';
      if (source.currentZoneId === 'mine') return 'TERK EDİLMİŞ MADEN';
      return 'KARANLIK MAĞARA';
    }
    const kx = source.knight?.x ?? 640;
    const ky = source.knight?.y ?? 448;
    if (kx >= 1120) return 'FISILDAYAN ORMAN';
    if (kx < 340) return 'BATI YAYLASI';
    if (ky < 235 && kx >= 460 && kx < 880) return 'KALE AVLUSU';
    return 'MEŞEKÖY';
  }

  getActiveQuestTarget(source) {
    const rq = gameState.royalQuests || {};
    const fq = gameState.finalQuest || {};

    if (fq.creditsShown) return null;

    if (rq.beyond_the_portal?.status === 'completed') {
      if (this.sourceSceneKey === 'ThroneRoomScene' && source.kingSprite) {
        return { x: source.kingSprite.x, y: source.kingSprite.y };
      }
      if (this.sourceSceneKey === 'VillageScene' && source.castleGate) {
        return { x: source.castleGate.x, y: source.castleGate.y };
      }
      if (source.exitPos) return { x: source.exitPos.x, y: source.exitPos.y };
    }

    if (rq.beyond_the_portal?.status === 'active') {
      if (this.sourceSceneKey === 'PortalRealmScene') {
        if (source.boss?.active && !source.boss.isDead) {
          return { x: source.boss.x, y: source.boss.y };
        }
        if (source.enemies) {
          for (let i = 0; i < source.enemies.length; i++) {
            const e = source.enemies[i];
            if (e?.active && !e.isDead) return { x: e.x, y: e.y };
          }
        }
        if (source.bossSpawn) return { x: source.bossSpawn.x, y: source.bossSpawn.y };
      } else if (this.sourceSceneKey === 'VillageScene' && source.portalSpot) {
        return { x: source.portalSpot.x, y: source.portalSpot.y };
      } else if (source.exitPos) {
        return { x: source.exitPos.x, y: source.exitPos.y };
      }
    }

    if (gameState.isRestRequired()) {
      if (this.sourceSceneKey === 'InteriorScene' && source.buildingType === 'tavern') {
        return { x: (source.roomW || 288) / 2, y: 78 };
      }
      if (this.sourceSceneKey === 'VillageScene' && source.doors) {
        const tavern = source.doors.find((d) => d.buildingType === 'tavern');
        if (tavern) return { x: tavern.x, y: tavern.y };
      }
    }

    // Any completed Royal Quest waiting to be claimed at the King
    const claimable = Object.values(rq).some((q) => q && q.status === 'completed');
    if (claimable) {
      if (this.sourceSceneKey === 'ThroneRoomScene' && source.kingSprite) {
        return { x: source.kingSprite.x, y: source.kingSprite.y };
      }
      if (this.sourceSceneKey === 'VillageScene' && source.castleGate) {
        return { x: source.castleGate.x, y: source.castleGate.y };
      }
    }

    // Any available Royal Quest waiting at the King
    const available = Object.values(rq).some((q) => q && q.status === 'available');
    if (available) {
      if (this.sourceSceneKey === 'ThroneRoomScene' && source.kingSprite) {
        return { x: source.kingSprite.x, y: source.kingSprite.y };
      }
      if (this.sourceSceneKey === 'VillageScene' && source.castleGate) {
        return { x: source.castleGate.x, y: source.castleGate.y };
      }
    }

    if (rq.ancient_power?.status === 'active') {
      if (this.sourceSceneKey === 'CaveScene') {
        if (source.boss?.active && !source.boss.isDead) {
          return { x: source.boss.x, y: source.boss.y };
        }
        return { x: 760, y: 120 };
      }
      if (this.sourceSceneKey === 'VillageScene' && source.caveEntrance) {
        return { x: source.caveEntrance.x, y: source.caveEntrance.y };
      }
    }

    if (rq.purple_crystals?.status === 'active' || rq.cave_threat?.status === 'active') {
      if (this.sourceSceneKey === 'VillageScene' && source.caveEntrance) {
        return { x: source.caveEntrance.x, y: source.caveEntrance.y };
      }
    }

    if (rq.whispering_forest?.status === 'active' && this.sourceSceneKey === 'VillageScene') {
      return { x: 1580, y: 450 };
    }

    if (rq.village_raid?.status === 'active' && this.sourceSceneKey === 'VillageScene') {
      return { x: 640, y: 440 };
    }

    return null;
  }

  shouldHide(source) {
    if (!source || !source.knight || !source.knight.active || source.knight.isDead) return true;
    if (
      source.isCutscenePlaying ||
      source.dialogueOpen ||
      source.shopOpen ||
      source.inventoryOpen ||
      source.pauseOpen
    ) {
      return true;
    }
    if (
      this.ui.hud?.dialogueOpen ||
      this.ui.hud?.chestOpen ||
      this.ui.hud?.shopOpen ||
      this.ui.hud?.inventoryOpen ||
      this.ui.hud?.cinematicHidden ||
      this.ui.cinematicUI?.isOpen ||
      this.ui.shopUI?.isOpen ||
      this.ui.inventoryUI?.isOpen ||
      this.ui.pauseMenu?.isOpen ||
      this.ui.settingsModal?.isOpen ||
      this.ui.deathScreen?.isOpen
    ) {
      return true;
    }
    return false;
  }

  update(time) {
    const source = this.getSourceScene();
    const hidden = this.shouldHide(source);
    if (this.container) {
      this.container.setVisible(!hidden);
    }
    if (hidden) return;

    if (this.builtForSceneKey !== this.sourceSceneKey || !this.terrainImage) {
      this.rebuildTerrainForSource();
    }

    const regionLabel = this.getRegionLabel(source);
    if (regionLabel !== this.lastRegionLabel) {
      this.lastRegionLabel = regionLabel;
      this.regionText.setText(regionLabel);
    }

    const mapW = this.mapW || 416;
    const mapH = this.mapH || 352;
    const knight = source.knight;

    // Fit compact interiors entirely; scroll-clamp outdoor/dungeon maps around player
    const baseScale = 0.25;
    let displayScale = baseScale;
    let viewX = 0;
    let viewY = 0;
    let originOffsetX = 0;
    let originOffsetY = 0;

    if (mapW * baseScale <= this.innerW && mapH * baseScale <= this.innerH) {
      displayScale = Math.min((this.innerW - 10) / mapW, (this.innerH - 10) / mapH);
      originOffsetX = (this.innerW - mapW * displayScale) / 2;
      originOffsetY = (this.innerH - mapH * displayScale) / 2;
    } else {
      displayScale = baseScale;
      const worldViewW = this.innerW / displayScale;
      const worldViewH = this.innerH / displayScale;
      if (mapW <= worldViewW) {
        viewX = 0;
        originOffsetX = (this.innerW - mapW * displayScale) / 2;
      } else {
        viewX = Phaser.Math.Clamp(knight.x - worldViewW / 2, 0, mapW - worldViewW);
      }
      if (mapH <= worldViewH) {
        viewY = 0;
        originOffsetY = (this.innerH - mapH * displayScale) / 2;
      } else {
        viewY = Phaser.Math.Clamp(knight.y - worldViewH / 2, 0, mapH - worldViewH);
      }
    }

    if (this.terrainImage) {
      this.terrainImage.setScale(displayScale / this.canvasScale);
      this.terrainImage.setPosition(
        this.viewLeft + originOffsetX - viewX * displayScale,
        this.viewTop + originOffsetY - viewY * displayScale
      );
    }

    const toMinimapX = (wx) => this.viewLeft + originOffsetX + (wx - viewX) * displayScale;
    const toMinimapY = (wy) => this.viewTop + originOffsetY + (wy - viewY) * displayScale;

    const g = this.markerGfx;
    g.clear();

    const pulse = 0.72 + Math.sin(time * 0.007) * 0.28;

    // 1. Exits & Doors
    if (source.doors) {
      g.fillStyle(0xffb85c, 0.9);
      for (let i = 0; i < source.doors.length; i++) {
        const d = source.doors[i];
        g.fillRect(toMinimapX(d.x) - 1.5, toMinimapY(d.y) - 1.5, 3, 3);
      }
    }
    if (source.castleGate) {
      g.fillStyle(0xffdf73, 0.95);
      g.fillRect(toMinimapX(source.castleGate.x) - 2, toMinimapY(source.castleGate.y) - 2, 4, 4);
    }
    if (source.caveEntrance) {
      g.fillStyle(0x5ad2ff, 0.95);
      g.fillRect(
        toMinimapX(source.caveEntrance.x) - 2,
        toMinimapY(source.caveEntrance.y) - 2,
        4,
        4
      );
    }
    if (source.exitPos) {
      g.fillStyle(0x5ad2ff, 0.95);
      g.fillRect(toMinimapX(source.exitPos.x) - 2.5, toMinimapY(source.exitPos.y) - 2.5, 5, 5);
    }

    // 2. Unopened Chests
    const chestList = source.chests || source.treasureChests;
    if (chestList) {
      g.fillStyle(0xffd54f, 0.95);
      for (let i = 0; i < chestList.length; i++) {
        const c = chestList[i];
        if (!c || gameState.isChestOpened(c.id)) continue;
        const cx = c.x ?? c.sprite?.x;
        const cy = c.y ?? c.sprite?.y;
        if (typeof cx === 'number' && typeof cy === 'number') {
          g.fillRect(toMinimapX(cx) - 1.5, toMinimapY(cy) - 1.5, 3, 3);
        }
      }
    }

    // 3. Portal Realm Energy Barriers
    if (source.barriers) {
      g.fillStyle(0xd966ff, 0.85);
      for (let i = 0; i < source.barriers.length; i++) {
        const b = source.barriers[i];
        if (!b || b.cleared) continue;
        const bx = toMinimapX(b.x ?? mapW / 2);
        const by = toMinimapY(b.y);
        g.fillRect(bx - 14, by - 1, 28, 2);
      }
    }

    // 4. Open Dark Portal (Village or Return Portal in Void)
    const portalPoint =
      this.sourceSceneKey === 'VillageScene' &&
      (source.portalObjects || gameState.isFinalPortalActive())
        ? source.portalSpot
        : this.sourceSceneKey === 'PortalRealmScene'
          ? source.returnPortalPos
          : null;
    if (portalPoint) {
      const pmx = Phaser.Math.Clamp(
        toMinimapX(portalPoint.x),
        this.viewLeft + 5,
        this.viewLeft + this.innerW - 5
      );
      const pmy = Phaser.Math.Clamp(
        toMinimapY(portalPoint.y),
        this.viewTop + 5,
        this.viewTop + this.innerH - 5
      );
      g.fillStyle(0x8833ff, 0.45 * pulse);
      g.fillCircle(pmx, pmy, 6);
      g.fillStyle(0xdc96ff, 0.98);
      g.fillCircle(pmx, pmy, 3.2);
      g.lineStyle(1, 0x160928, 1);
      g.strokeCircle(pmx, pmy, 3.5);
    }

    // 5. Villagers & King
    if (source.npcs) {
      for (let i = 0; i < source.npcs.length; i++) {
        const npc = source.npcs[i];
        if (!npc || !npc.active) continue;
        const isRoyalKing = npc === source.kingSprite;
        const isGuard =
          npc.spriteKey === 'npc_guard' || npc.role?.toLowerCase?.().includes('muhafız');
        const nx = toMinimapX(npc.x);
        const ny = toMinimapY(npc.y);
        if (isRoyalKing) {
          g.fillStyle(0xffe066, 1);
          g.fillCircle(nx, ny, 3.2);
          g.lineStyle(1, 0x2a1808, 1);
          g.strokeCircle(nx, ny, 3.2);
        } else if (isGuard) {
          g.fillStyle(0x5eb8ff, 0.95);
          g.fillRect(nx - 2, ny - 2, 4, 4);
        } else {
          g.fillStyle(0x4be09b, 0.95);
          g.fillCircle(nx, ny, 2.3);
        }
      }
    }

    // 6. Companion Royal Guards
    if (source.companionGuards) {
      for (let i = 0; i < source.companionGuards.length; i++) {
        const guard = source.companionGuards[i];
        if (!guard || !guard.active || guard.isDead) continue;
        const gx = toMinimapX(guard.x);
        const gy = toMinimapY(guard.y);
        g.fillStyle(0x0d1b33, 1);
        g.fillRect(gx - 2.8, gy - 2.8, 5.6, 5.6);
        g.fillStyle(0x59b8ff, 1);
        g.fillRect(gx - 2, gy - 2, 4, 4);
      }
    }

    // 7. Enemies
    if (source.enemies) {
      for (let i = 0; i < source.enemies.length; i++) {
        const enemy = source.enemies[i];
        if (!enemy || !enemy.active || enemy.isDead) continue;
        const ex = toMinimapX(enemy.x);
        const ey = toMinimapY(enemy.y);
        g.fillStyle(0x28060c, 0.9);
        g.fillCircle(ex, ey, 3);
        g.fillStyle(0xff4757, 0.98);
        g.fillCircle(ex, ey, 2.2);
      }
    }

    // 8. Boss
    if (source.boss && source.boss.active && !source.boss.isDead) {
      const bx = Phaser.Math.Clamp(
        toMinimapX(source.boss.x),
        this.viewLeft + 5,
        this.viewLeft + this.innerW - 5
      );
      const by = Phaser.Math.Clamp(
        toMinimapY(source.boss.y),
        this.viewTop + 5,
        this.viewTop + this.innerH - 5
      );
      g.fillStyle(0xff2e63, 0.4 * pulse);
      g.fillCircle(bx, by, 6);
      g.fillStyle(0xff2e63, 1);
      g.fillTriangle(bx, by - 4, bx - 4, by + 3, bx + 4, by + 3);
      g.lineStyle(1, 0xffffff, 0.9);
      g.strokeTriangle(bx, by - 4, bx - 4, by + 3, bx + 4, by + 3);
    }

    // 9. Active Quest Objective Marker (clamped to inner edge if out of range)
    const questTarget = this.getActiveQuestTarget(source);
    if (questTarget) {
      const qx = Phaser.Math.Clamp(
        toMinimapX(questTarget.x),
        this.viewLeft + 5,
        this.viewLeft + this.innerW - 5
      );
      const qy = Phaser.Math.Clamp(
        toMinimapY(questTarget.y),
        this.viewTop + 5,
        this.viewTop + this.innerH - 5
      );
      const r = 3.5 + pulse * 1.2;
      g.fillStyle(0xffdf73, 0.35 * pulse);
      g.fillCircle(qx, qy, r + 2);
      g.fillStyle(0xffdf73, 1);
      g.fillPoints(
        [
          { x: qx, y: qy - 3.5 },
          { x: qx + 3.5, y: qy },
          { x: qx, y: qy + 3.5 },
          { x: qx - 3.5, y: qy },
        ],
        true
      );
      g.lineStyle(1, 0x2b1908, 1);
      g.strokePoints(
        [
          { x: qx, y: qy - 3.5 },
          { x: qx + 3.5, y: qy },
          { x: qx, y: qy + 3.5 },
          { x: qx - 3.5, y: qy },
        ],
        true
      );
    }

    // 10. Player Directional Arrow
    const px = toMinimapX(knight.x);
    const py = toMinimapY(knight.y);
    let angle = Math.PI / 2; // 'down'
    if (knight.facing === 'up') angle = -Math.PI / 2;
    else if (knight.facing === 'left') angle = Math.PI;
    else if (knight.facing === 'right') angle = 0;

    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const tip = { x: px + cos * 5.2, y: py + sin * 5.2 };
    const leftWing = {
      x: px - cos * 3.2 - sin * 3.5,
      y: py - sin * 3.2 + cos * 3.5,
    };
    const rightWing = {
      x: px - cos * 3.2 + sin * 3.5,
      y: py - sin * 3.2 - cos * 3.5,
    };
    const tail = { x: px - cos * 1.4, y: py - sin * 1.4 };

    g.fillStyle(0xffe875, 1);
    g.fillPoints([tip, leftWing, tail, rightWing], true);
    g.lineStyle(1.2, 0x111521, 1);
    g.strokePoints([tip, leftWing, tail, rightWing], true);
  }

  destroy() {
    if (this.resizeHandler) {
      this.ui.scale.off(Phaser.Scale.Events.RESIZE, this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.terrainImage) {
      this.terrainImage.destroy();
      this.terrainImage = null;
    }
    if (this.mapMask) {
      this.mapMask.destroy();
      this.mapMask = null;
    }
    if (this.maskGraphics) {
      this.maskGraphics.destroy();
      this.maskGraphics = null;
    }
    if (this.container) {
      this.container.destroy(true);
      this.container = null;
    }
    if (this.ui?.textures?.exists(MINIMAP_CANVAS_KEY)) {
      this.ui.textures.remove(MINIMAP_CANVAS_KEY);
    }
  }
}

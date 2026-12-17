import { gameState } from '../systems/GameState.js';
import { getItem, isEquipment, isConsumable } from '../data/items.js';
import { saveGame } from '../systems/SaveManager.js';

export class InventoryUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.page = 0;
    this.pageSize = 6;
    this.isBusy = false;
    this.lastActionAt = 0;
    this.onClose = null;
    this.dynamicNodes = [];
    this.slotNodes = [];
  }

  create() {
    const w = this.scene.cameras.main.width;
    const h = this.scene.cameras.main.height;

    this.mw = 780;
    this.mh = 466;
    this.mx = Math.floor((w - this.mw) / 2);
    this.my = Math.floor((h - this.mh) / 2) - 8;

    this.container = this.scene.add.container(0, 0).setDepth(500).setVisible(false);

    const backdrop = this.scene.add
      .rectangle(w / 2, h / 2, w, h, 0x0b080d, 0.68)
      .setInteractive();

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x241914, 0.98);
    bg.fillRect(this.mx, this.my, this.mw, this.mh);
    bg.lineStyle(4, 0xa16843, 1);
    bg.strokeRect(this.mx, this.my, this.mw, this.mh);
    bg.lineStyle(2, 0x141013, 1);
    bg.strokeRect(this.mx - 2, this.my - 2, this.mw + 4, this.mh + 4);

    // Left column background (Stats & Equipment Slots)
    bg.fillStyle(0x1a1210, 1);
    bg.fillRect(this.mx + 16, this.my + 52, 248, this.mh - 102);
    bg.lineStyle(1, 0x5c4028, 1);
    bg.strokeRect(this.mx + 16, this.my + 52, 248, this.mh - 102);

    // Right column background (Inventory items)
    bg.fillStyle(0x1a1210, 1);
    bg.fillRect(this.mx + 276, this.my + 52, this.mw - 292, this.mh - 102);
    bg.lineStyle(1, 0x5c4028, 1);
    bg.strokeRect(this.mx + 276, this.my + 52, this.mw - 292, this.mh - 102);

    const title = this.scene.add.text(
      this.mx + 20,
      this.my + 16,
      'ŞÖVALYE ENVANTERİ VE EKİPMAN',
      {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f5d782',
      }
    );

    const closeBtn = this.scene.add
      .text(this.mx + this.mw - 20, this.my + 16, '[X] Kapat (I / ESC)', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f2b8b5',
        backgroundColor: '#3a1f1f',
        padding: { x: 8, y: 5 },
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.close());

    this.statsHeader = this.scene.add.text(
      this.mx + 28,
      this.my + 62,
      'ŞÖVALYE KAAN — DURUM',
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#cfa26d',
      }
    );

    this.statsText = this.scene.add.text(this.mx + 28, this.my + 82, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#f2e8cf',
      lineSpacing: 4,
    });

    this.equipHeader = this.scene.add.text(
      this.mx + 28,
      this.my + 166,
      'KUŞANILMIŞ EKİPMAN',
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#cfa26d',
      }
    );

    const bagHeader = this.scene.add.text(
      this.mx + 290,
      this.my + 62,
      'ÇANTA EŞYALARI',
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#cfa26d',
      }
    );

    this.prevPageBtn = this.scene.add
      .text(this.mx + 560, this.my + 59, '<', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f5d782',
        backgroundColor: '#2d201a',
        padding: { x: 6, y: 2 },
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.page > 0) {
          this.page -= 1;
          this.refresh();
        }
      });

    this.pageLabel = this.scene.add
      .text(this.mx + 636, this.my + 61, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#cbb591',
      })
      .setOrigin(0.5, 0);

    this.nextPageBtn = this.scene.add
      .text(this.mx + 706, this.my + 59, '>', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f5d782',
        backgroundColor: '#2d201a',
        padding: { x: 6, y: 2 },
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        const totalPages = this.getTotalPages();
        if (this.page < totalPages - 1) {
          this.page += 1;
          this.refresh();
        }
      });

    this.feedbackText = this.scene.add
      .text(this.mx + this.mw / 2, this.my + this.mh - 26, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#a8e6cf',
        backgroundColor: '#1a1210',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.container.add([
      backdrop,
      bg,
      title,
      closeBtn,
      this.statsHeader,
      this.statsText,
      this.equipHeader,
      bagHeader,
      this.prevPageBtn,
      this.pageLabel,
      this.nextPageBtn,
      this.feedbackText,
    ]);

    const onWheel = (_pointer, _gameObjects, _dx, dy) => {
      if (!this.isOpen) return;
      const totalPages = this.getTotalPages();
      if (dy > 0 && this.page < totalPages - 1) {
        this.page += 1;
        this.refresh();
      } else if (dy < 0 && this.page > 0) {
        this.page -= 1;
        this.refresh();
      }
    };
    this.scene.input.on('wheel', onWheel);

    this.scene.events.once('shutdown', () => {
      this.scene.input.off('wheel', onWheel);
      this.clearDynamicNodes();
      this.clearSlotNodes();
    });
  }

  open(onClose = null) {
    this.isOpen = true;
    this.page = 0;
    this.onClose = onClose;
    this.feedbackText.setVisible(false);
    this.container.setVisible(true);
    this.refresh();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.container.setVisible(false);
    this.clearDynamicNodes();
    this.clearSlotNodes();

    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }

  showFeedback(message, isSuccess = true) {
    this.feedbackText
      .setText(message)
      .setColor(isSuccess ? '#a8e6cf' : '#ff8585')
      .setBackgroundColor(isSuccess ? '#1b3024' : '#3a1a1a')
      .setVisible(true);
  }

  clearSlotNodes() {
    for (const n of this.slotNodes) {
      if (n && n.active) n.destroy();
    }
    this.slotNodes = [];
  }

  clearDynamicNodes() {
    for (const n of this.dynamicNodes) {
      if (n && n.active) n.destroy();
    }
    this.dynamicNodes = [];
  }

  getOwnedEntries() {
    const entries = [];
    for (const [itemId, count] of Object.entries(gameState.inventory)) {
      if (count <= 0) continue;
      const item = getItem(itemId);
      if (!item) continue;
      entries.push({ item, count });
    }
    return entries;
  }

  getTotalPages() {
    return Math.max(1, Math.ceil(this.getOwnedEntries().length / this.pageSize));
  }

  refresh() {
    if (!this.isOpen) return;
    this.refreshStatsAndSlots();
    this.refreshBagItems();
  }

  refreshStatsAndSlots() {
    this.clearSlotNodes();

    const k = gameState.knight;
    const baseAtk = gameState.getBaseAttack();
    const baseDef = gameState.getBaseDefense();
    const bonus = gameState.getEquipmentBonuses();
    const totalAtk = gameState.getTotalAttack();
    const totalDef = gameState.getTotalDefense();

    this.statsText.setText(
      `Seviye: ${k.level}   Altın: ${k.gold}\n` +
        `Can: ${k.hp}/${k.maxHp}\n` +
        `Saldırı: ${totalAtk} (${baseAtk} + ${bonus.attack})\n` +
        `Savunma: ${totalDef} (${baseDef} + ${bonus.defense})`
    );

    const slots = [
      { key: 'weapon', label: 'Silah' },
      { key: 'armor', label: 'Zırh' },
      { key: 'shield', label: 'Kalkan' },
    ];

    slots.forEach((slotDef, idx) => {
      const sy = this.my + 190 + idx * 72;
      const sx = this.mx + 26;
      const sw = 228;
      const sh = 64;

      const box = this.scene.add.graphics();
      box.fillStyle(0x2d201a, 1);
      box.fillRect(sx, sy, sw, sh);
      box.lineStyle(1, 0x6e4e34, 1);
      box.strokeRect(sx, sy, sw, sh);

      const slotTitle = this.scene.add.text(sx + 8, sy + 5, slotDef.label, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#cfa26d',
      });

      this.container.add([box, slotTitle]);
      this.slotNodes.push(box, slotTitle);

      const equipped = gameState.getEquippedItem(slotDef.key);
      if (equipped) {
        const icon = this.scene.add
          .image(sx + 24, sy + 40, equipped.icon)
          .setScale(1.8);

        const statStr =
          equipped.attack > 0
            ? `+${equipped.attack} Saldırı`
            : `+${equipped.defense} Savunma`;

        const nameTxt = this.scene.add.text(sx + 46, sy + 24, equipped.name, {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#f5d782',
        });

        const statTxt = this.scene.add.text(sx + 46, sy + 40, statStr, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#a8e6cf',
        });

        const unequipBtn = this.scene.add
          .text(sx + sw - 8, sy + 42, '[Çıkar]', {
            fontFamily: 'monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#ffb870',
            backgroundColor: '#3a241a',
            padding: { x: 6, y: 3 },
          })
          .setOrigin(1, 0.5)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.handleUnequip(slotDef.key));

        this.container.add([icon, nameTxt, statTxt, unequipBtn]);
        this.slotNodes.push(icon, nameTxt, statTxt, unequipBtn);
      } else {
        const emptyTxt = this.scene.add.text(sx + 16, sy + 32, '— Boş Yuva —', {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#7a6855',
        });
        this.container.add(emptyTxt);
        this.slotNodes.push(emptyTxt);
      }
    });
  }

  getComparisonDeltaText(item) {
    if (!isEquipment(item.id)) return { text: '', color: '#d6c6ac' };
    const current = gameState.getEquippedItem(item.slot);
    if (item.slot === 'weapon') {
      const diff = item.attack - (current ? current.attack : 0);
      if (diff > 0) return { text: `(+${diff} Saldırı artışı)`, color: '#a8e6cf' };
      if (diff < 0) return { text: `(${diff} Saldırı)`, color: '#ff8585' };
      return { text: '(Eşit güç)', color: '#cbb591' };
    }
    const diff = item.defense - (current ? current.defense : 0);
    if (diff > 0) return { text: `(+${diff} Savunma artışı)`, color: '#a8e6cf' };
    if (diff < 0) return { text: `(${diff} Savunma)`, color: '#ff8585' };
    return { text: '(Eşit savunma)', color: '#cbb591' };
  }

  refreshBagItems() {
    this.clearDynamicNodes();

    const entries = this.getOwnedEntries();
    const totalPages = Math.max(1, Math.ceil(entries.length / this.pageSize));
    if (this.page >= totalPages) this.page = totalPages - 1;

    this.pageLabel.setText(`Sayfa ${this.page + 1}/${totalPages}`);
    this.prevPageBtn.setAlpha(this.page > 0 ? 1 : 0.4);
    this.nextPageBtn.setAlpha(this.page < totalPages - 1 ? 1 : 0.4);

    if (entries.length === 0) {
      const empty = this.scene.add
        .text(this.mx + 520, this.my + 230, 'Çantan şu an boş.', {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#cbb591',
        })
        .setOrigin(0.5);
      this.container.add(empty);
      this.dynamicNodes.push(empty);
      return;
    }

    const slice = entries.slice(
      this.page * this.pageSize,
      this.page * this.pageSize + this.pageSize
    );

    const rowX = this.mx + 286;
    const rowW = this.mw - 312;
    const rowH = 48;

    slice.forEach(({ item, count }, idx) => {
      const ry = this.my + 88 + idx * (rowH + 4);

      const rowBg = this.scene.add.graphics();
      rowBg.fillStyle(0x2d201a, 1);
      rowBg.fillRect(rowX, ry, rowW, rowH);
      rowBg.lineStyle(1, 0x5c4028, 1);
      rowBg.strokeRect(rowX, ry, rowW, rowH);

      const iconImg = this.scene.add
        .image(rowX + 24, ry + rowH / 2, item.icon)
        .setScale(1.9);

      const nameText = this.scene.add.text(
        rowX + 48,
        ry + 7,
        `${item.name}  x${count}`,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f5d782',
        }
      );

      let subLine = item.description;
      let subColor = '#d6c6ac';
      if (isEquipment(item.id)) {
        const statBase =
          item.attack > 0
            ? `+${item.attack} Saldırı`
            : `+${item.defense} Savunma`;
        const cmp = this.getComparisonDeltaText(item);
        subLine = `${statBase}  ${cmp.text}`;
        subColor = cmp.color;
      } else if (isConsumable(item.id)) {
        subLine = `+${item.heal} Can yeniler`;
        subColor = '#a8e6cf';
      }

      const subText = this.scene.add.text(rowX + 48, ry + 26, subLine, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: subColor,
      });

      this.container.add([rowBg, iconImg, nameText, subText]);
      this.dynamicNodes.push(rowBg, iconImg, nameText, subText);

      if (isEquipment(item.id)) {
        const equipBtn = this.scene.add
          .text(rowX + rowW - 12, ry + rowH / 2, '[Kuşan]', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#a8e6cf',
            backgroundColor: '#1e3529',
            padding: { x: 8, y: 6 },
          })
          .setOrigin(1, 0.5)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.handleEquip(item.id));
        this.container.add(equipBtn);
        this.dynamicNodes.push(equipBtn);
      } else if (isConsumable(item.id)) {
        const useBtn = this.scene.add
          .text(rowX + rowW - 12, ry + rowH / 2, '[Kullan]', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ffdf73',
            backgroundColor: '#3a2d18',
            padding: { x: 8, y: 6 },
          })
          .setOrigin(1, 0.5)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.handleUse(item.id));
        this.container.add(useBtn);
        this.dynamicNodes.push(useBtn);
      } else {
        const matTag = this.scene.add
          .text(rowX + rowW - 14, ry + rowH / 2, 'Malzeme', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#9e8c76',
          })
          .setOrigin(1, 0.5);
        this.container.add(matTag);
        this.dynamicNodes.push(matTag);
      }
    });
  }

  syncActiveKnightWeapon() {
    const source = this.scene?.sourceSceneKey
      ? this.scene.scene.get(this.scene.sourceSceneKey)
      : null;
    if (source?.knight && typeof source.knight.syncWeaponVisual === 'function') {
      source.knight.syncWeaponVisual(true);
    }
  }

  handleEquip(itemId) {
    const now = this.scene.time.now;
    if (this.isBusy || now - this.lastActionAt < 180) return;
    this.isBusy = true;
    this.lastActionAt = now;
    try {
      const res = gameState.equipItem(itemId);
      this.showFeedback(res.message, res.ok);
      this.refresh();
      if (res.ok) {
        this.syncActiveKnightWeapon();
        saveGame();
      }
    } finally {
      this.isBusy = false;
    }
  }

  handleUnequip(slot) {
    const now = this.scene.time.now;
    if (this.isBusy || now - this.lastActionAt < 180) return;
    this.isBusy = true;
    this.lastActionAt = now;
    try {
      const res = gameState.unequipSlot(slot);
      this.showFeedback(res.message, res.ok);
      this.refresh();
      if (res.ok) {
        this.syncActiveKnightWeapon();
        saveGame();
      }
    } finally {
      this.isBusy = false;
    }
  }

  handleUse(itemId) {
    const now = this.scene.time.now;
    if (this.isBusy || now - this.lastActionAt < 180) return;
    this.isBusy = true;
    this.lastActionAt = now;
    try {
      const res = gameState.useItem(itemId);
      this.showFeedback(res.message, res.ok);
      this.refresh();
      if (res.ok) saveGame();
    } finally {
      this.isBusy = false;
    }
  }
}

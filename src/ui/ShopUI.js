import { gameState } from '../systems/GameState.js';
import { getItem, getSellPrice } from '../data/items.js';
import { SHOPS } from '../data/shops.js';
import { saveGame } from '../systems/SaveManager.js';

export class ShopUI {
  constructor(scene) {
    this.scene = scene;
    this.isOpen = false;
    this.shopId = null;
    this.npcName = '';
    this.mode = 'buy'; // 'buy' | 'sell'
    this.category = 'all';
    this.page = 0;
    this.pageSize = 5;
    this.isTransacting = false;
    this.lastTransactionAt = 0;
    this.onClose = null;
    this.dynamicNodes = [];
    this.categoryNodes = [];
  }

  create() {
    const w = this.scene.cameras.main.width;
    const h = this.scene.cameras.main.height;

    this.mw = 780;
    this.mh = 480;
    this.mx = Math.floor((w - this.mw) / 2);
    this.my = Math.floor((h - this.mh) / 2) - 8;

    this.container = this.scene.add.container(0, 0).setDepth(500).setVisible(false);

    // Input blocker backdrop
    const backdrop = this.scene.add
      .rectangle(w / 2, h / 2, w, h, 0x0b080d, 0.68)
      .setInteractive();

    this.panelBg = this.scene.add.graphics();
    this.drawPanelFrame(0xa16843);

    this.titleText = this.scene.add.text(this.mx + 20, this.my + 16, '', {
      fontFamily: 'monospace',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#f5d782',
    });

    this.subtitleText = this.scene.add.text(this.mx + 20, this.my + 38, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#cbb591',
    });

    this.goldText = this.scene.add
      .text(this.mx + this.mw - 160, this.my + 20, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#1a1210',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(1, 0);

    const closeBtn = this.scene.add
      .text(this.mx + this.mw - 20, this.my + 18, '[X] Kapat (ESC)', {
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

    // Mode tabs: Buy / Sell
    this.buyTabBtn = this.scene.add
      .text(this.mx + 20, this.my + 66, 'SATIN AL', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffdf73',
        backgroundColor: '#4a3122',
        padding: { x: 12, y: 5 },
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.mode !== 'buy') {
          this.mode = 'buy';
          this.page = 0;
          this.clearFeedback();
          this.refresh();
        }
      });

    this.sellTabBtn = this.scene.add
      .text(this.mx + 120, this.my + 66, 'SAT (%50 Değer)', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#cbb591',
        backgroundColor: '#1a1210',
        padding: { x: 12, y: 5 },
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.mode !== 'sell') {
          this.mode = 'sell';
          this.page = 0;
          this.clearFeedback();
          this.refresh();
        }
      });

    // Pagination controls
    this.prevPageBtn = this.scene.add
      .text(this.mx + 20, this.my + this.mh - 68, '< Önceki', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f5d782',
        backgroundColor: '#1a1210',
        padding: { x: 8, y: 4 },
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.page > 0) {
          this.page -= 1;
          this.refreshRowsOnly();
        }
      });

    this.pageLabel = this.scene.add
      .text(this.mx + 140, this.my + this.mh - 64, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#cbb591',
      })
      .setOrigin(0.5, 0);

    this.nextPageBtn = this.scene.add
      .text(this.mx + 195, this.my + this.mh - 68, 'Sonraki >', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#f5d782',
        backgroundColor: '#1a1210',
        padding: { x: 8, y: 4 },
      })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        const totalPages = this.getTotalPages();
        if (this.page < totalPages - 1) {
          this.page += 1;
          this.refreshRowsOnly();
        }
      });

    this.feedbackText = this.scene.add
      .text(this.mx + this.mw / 2, this.my + this.mh - 30, '', {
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
      this.panelBg,
      this.titleText,
      this.subtitleText,
      this.goldText,
      closeBtn,
      this.buyTabBtn,
      this.sellTabBtn,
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
        this.refreshRowsOnly();
      } else if (dy < 0 && this.page > 0) {
        this.page -= 1;
        this.refreshRowsOnly();
      }
    };
    this.scene.input.on('wheel', onWheel);

    this.scene.events.once('shutdown', () => {
      this.scene.input.off('wheel', onWheel);
      this.clearDynamicNodes();
      this.clearCategoryNodes();
    });
  }

  drawPanelFrame(accentColor) {
    this.panelBg.clear();
    this.panelBg.fillStyle(0x241914, 0.98);
    this.panelBg.fillRect(this.mx, this.my, this.mw, this.mh);
    this.panelBg.lineStyle(4, accentColor, 1);
    this.panelBg.strokeRect(this.mx, this.my, this.mw, this.mh);
    this.panelBg.lineStyle(2, 0x141013, 1);
    this.panelBg.strokeRect(this.mx - 2, this.my - 2, this.mw + 4, this.mh + 4);
    this.panelBg.fillStyle(0x1a1210, 1);
    this.panelBg.fillRect(this.mx + 16, this.my + 124, this.mw - 32, this.mh - 202);
  }

  open(shopId, npcName = '', onClose = null) {
    const shop = SHOPS[shopId];
    if (!shop) return;

    this.shopId = shopId;
    this.npcName = npcName;
    this.mode = 'buy';
    this.category = 'all';
    this.page = 0;
    this.onClose = onClose;
    this.isOpen = true;
    this.isTransacting = false;
    this.clearFeedback();

    this.drawPanelFrame(shop.accent || 0xa16843);
    this.titleText.setText(shop.title);
    this.subtitleText.setText(
      npcName ? `${npcName}: "${shop.subtitle}"` : shop.subtitle
    );

    this.container.setVisible(true);
    this.refresh();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.container.setVisible(false);
    this.clearDynamicNodes();
    this.clearCategoryNodes();

    const cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  }

  clearFeedback() {
    this.feedbackText.setVisible(false);
  }

  showFeedback(message, isSuccess = true) {
    this.feedbackText
      .setText(message)
      .setColor(isSuccess ? '#a8e6cf' : '#ff8585')
      .setBackgroundColor(isSuccess ? '#1b3024' : '#3a1a1a')
      .setVisible(true);
  }

  clearCategoryNodes() {
    for (const node of this.categoryNodes) {
      if (node && node.active) node.destroy();
    }
    this.categoryNodes = [];
  }

  clearDynamicNodes() {
    for (const node of this.dynamicNodes) {
      if (node && node.active) node.destroy();
    }
    this.dynamicNodes = [];
  }

  getActiveEntries() {
    if (this.mode === 'buy') {
      const shop = SHOPS[this.shopId];
      if (!shop) return [];
      return shop.items
        .map((entry) => ({
          item: getItem(entry.itemId),
          stock: gameState.getShopStock(this.shopId, entry.itemId),
        }))
        .filter((e) => e.item && (this.category === 'all' || e.item.category === this.category));
    }

    // Sell mode: owned items + show equipped items with locked indicator
    const entries = [];
    for (const [itemId, count] of Object.entries(gameState.inventory)) {
      if (count <= 0) continue;
      const item = getItem(itemId);
      if (!item) continue;
      entries.push({
        item,
        count,
        equippedOnly: false,
      });
    }

    for (const slot of ['weapon', 'armor', 'shield']) {
      const equippedId = gameState.equipment[slot];
      if (!equippedId) continue;
      const item = getItem(equippedId);
      if (!item) continue;
      entries.push({
        item,
        count: 1,
        equippedOnly: true,
      });
    }

    return entries;
  }

  getTotalPages() {
    const entries = this.getActiveEntries();
    return Math.max(1, Math.ceil(entries.length / this.pageSize));
  }

  refresh() {
    if (!this.isOpen) return;
    this.goldText.setText(`Altın: ${gameState.knight.gold}`);

    // Update mode tabs
    const isBuy = this.mode === 'buy';
    this.buyTabBtn
      .setColor(isBuy ? '#ffdf73' : '#cbb591')
      .setBackgroundColor(isBuy ? '#4a3122' : '#1a1210');
    this.sellTabBtn
      .setColor(!isBuy ? '#ffdf73' : '#cbb591')
      .setBackgroundColor(!isBuy ? '#4a3122' : '#1a1210');

    this.renderCategoryFilters();
    this.refreshRowsOnly();
  }

  renderCategoryFilters() {
    this.clearCategoryNodes();
    if (this.mode !== 'buy') return;

    const shop = SHOPS[this.shopId];
    if (!shop) return;

    let cx = this.mx + 20;
    const cy = this.my + 98;
    for (const cat of shop.categories) {
      const active = this.category === cat.key;
      const btn = this.scene.add
        .text(cx, cy, cat.label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: active ? '#ffdf73' : '#d6c6ac',
          backgroundColor: active ? '#5c3c28' : '#1a1210',
          padding: { x: 8, y: 3 },
        })
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          this.category = cat.key;
          this.page = 0;
          this.clearFeedback();
          this.refresh();
        });

      this.container.add(btn);
      this.categoryNodes.push(btn);
      cx += btn.width + 8;
    }
  }

  formatStatBadge(item) {
    if (item.attack > 0) return `+${item.attack} Saldırı`;
    if (item.defense > 0) return `+${item.defense} Savunma`;
    if (item.heal > 0) return `+${item.heal} Can`;
    return 'Malzeme';
  }

  refreshRowsOnly() {
    this.clearDynamicNodes();
    this.goldText.setText(`Altın: ${gameState.knight.gold}`);

    const entries = this.getActiveEntries();
    const totalPages = Math.max(1, Math.ceil(entries.length / this.pageSize));
    if (this.page >= totalPages) this.page = totalPages - 1;

    this.pageLabel.setText(`Sayfa ${this.page + 1} / ${totalPages}`);
    this.prevPageBtn.setAlpha(this.page > 0 ? 1 : 0.4);
    this.nextPageBtn.setAlpha(this.page < totalPages - 1 ? 1 : 0.4);

    if (entries.length === 0) {
      const emptyMsg = this.scene.add
        .text(
          this.mx + this.mw / 2,
          this.my + 250,
          this.mode === 'sell'
            ? 'Çantanda satılacak eşya yok.'
            : 'Bu kategoride ürün bulunamadı.',
          {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#cbb591',
          }
        )
        .setOrigin(0.5);
      this.container.add(emptyMsg);
      this.dynamicNodes.push(emptyMsg);
      return;
    }

    const slice = entries.slice(
      this.page * this.pageSize,
      this.page * this.pageSize + this.pageSize
    );

    const rowX = this.mx + 24;
    const rowW = this.mw - 48;
    const rowH = 50;

    slice.forEach((entry, idx) => {
      const item = entry.item;
      const ry = this.my + 132 + idx * (rowH + 4);

      const rowBg = this.scene.add.graphics();
      rowBg.fillStyle(0x2d201a, 1);
      rowBg.fillRect(rowX, ry, rowW, rowH);
      rowBg.lineStyle(1, 0x5c4028, 1);
      rowBg.strokeRect(rowX, ry, rowW, rowH);

      const iconBg = this.scene.add
        .rectangle(rowX + 26, ry + rowH / 2, 36, 36, 0x1a1210, 1)
        .setStrokeStyle(1, 0x6e4e34);

      const iconImg = this.scene.add
        .image(rowX + 26, ry + rowH / 2, item.icon)
        .setScale(2);

      const statLabel = this.formatStatBadge(item);
      const nameText = this.scene.add.text(
        rowX + 54,
        ry + 6,
        `${item.name}  [${statLabel}]`,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f5d782',
        }
      );

      const descText = this.scene.add.text(rowX + 54, ry + 24, item.description, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#d6c6ac',
        wordWrap: { width: 390 },
      });

      this.container.add([rowBg, iconBg, iconImg, nameText, descText]);
      this.dynamicNodes.push(rowBg, iconBg, iconImg, nameText, descText);

      if (this.mode === 'buy') {
        const stock = entry.stock;
        const canAfford = gameState.knight.gold >= item.price;

        const stockText = this.scene.add
          .text(rowX + rowW - 220, ry + 17, stock > 0 ? `Stok: ${stock}` : 'Tükendi', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: stock > 0 ? '#a8e6cf' : '#ff8585',
          })
          .setOrigin(0, 0.5);

        const priceText = this.scene.add
          .text(rowX + rowW - 140, ry + 17, `${item.price} Altın`, {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: canAfford ? '#ffdf73' : '#ff8585',
          })
          .setOrigin(0, 0.5);

        const buyBtn = this.scene.add
          .text(
            rowX + rowW - 14,
            ry + rowH / 2,
            stock > 0 ? '[Satın Al]' : '[Tükendi]',
            {
              fontFamily: 'monospace',
              fontSize: '12px',
              fontStyle: 'bold',
              color: stock <= 0 ? '#8a7a6a' : canAfford ? '#a8e6cf' : '#ffdf73',
              backgroundColor: stock > 0 ? '#1e3529' : '#1a1210',
              padding: { x: 8, y: 6 },
            }
          )
          .setOrigin(1, 0.5)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.handleBuy(item.id));

        this.container.add([stockText, priceText, buyBtn]);
        this.dynamicNodes.push(stockText, priceText, buyBtn);
      } else {
        const sellPrice = getSellPrice(item.id);
        const countLabel = entry.equippedOnly
          ? 'Kuşanılmış'
          : `Çantada: ${entry.count}`;

        const countText = this.scene.add
          .text(rowX + rowW - 230, ry + 17, countLabel, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: entry.equippedOnly ? '#ffd470' : '#cfe3f5',
          })
          .setOrigin(0, 0.5);

        const priceText = this.scene.add
          .text(rowX + rowW - 140, ry + 17, `+${sellPrice} Altın`, {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffdf73',
          })
          .setOrigin(0, 0.5);

        const sellBtn = this.scene.add
          .text(
            rowX + rowW - 14,
            ry + rowH / 2,
            entry.equippedOnly ? '[Kuşanılmış]' : '[Sat]',
            {
              fontFamily: 'monospace',
              fontSize: '12px',
              fontStyle: 'bold',
              color: entry.equippedOnly ? '#ffb870' : '#ffdf73',
              backgroundColor: entry.equippedOnly ? '#3b291c' : '#3a2d18',
              padding: { x: 10, y: 6 },
            }
          )
          .setOrigin(1, 0.5)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.handleSell(item.id, entry.equippedOnly));

        this.container.add([countText, priceText, sellBtn]);
        this.dynamicNodes.push(countText, priceText, sellBtn);
      }
    });
  }

  handleBuy(itemId) {
    const now = this.scene.time.now;
    if (this.isTransacting || now - this.lastTransactionAt < 180) return;

    this.isTransacting = true;
    this.lastTransactionAt = now;
    try {
      const res = gameState.buyItem(this.shopId, itemId);
      this.showFeedback(res.message, res.ok);
      this.refreshRowsOnly();
      if (res.ok) saveGame();
    } finally {
      this.isTransacting = false;
    }
  }

  handleSell(itemId, equippedOnly = false) {
    const now = this.scene.time.now;
    if (this.isTransacting || now - this.lastTransactionAt < 180) return;

    this.isTransacting = true;
    this.lastTransactionAt = now;
    try {
      if (equippedOnly) {
        this.showFeedback(
          'Kuşanılmış ekipman doğrudan satılamaz! Önce envanterden çıkar.',
          false
        );
        return;
      }
      const res = gameState.sellItem(this.shopId, itemId);
      this.showFeedback(res.message, res.ok);
      this.refreshRowsOnly();
      if (res.ok) saveGame();
    } finally {
      this.isTransacting = false;
    }
  }
}

// Pure shop catalog & initial stock builder (no Phaser import)

export const SHOPS = {
  blacksmith: {
    id: 'blacksmith',
    title: 'DEMİRCİ DÜKKÂNI',
    subtitle: 'Usta işi silahlar, sağlam zırhlar ve kalkanlar.',
    accent: 0xd96b27,
    categories: [
      { key: 'all', label: 'Tümü' },
      { key: 'weapon', label: 'Kılıçlar' },
      { key: 'armor', label: 'Zırhlar' },
      { key: 'shield', label: 'Kalkanlar' },
    ],
    items: [
      { itemId: 'basic_sword', stock: 3 },
      { itemId: 'iron_sword', stock: 3 },
      { itemId: 'steel_sword', stock: 2 },
      { itemId: 'gold_sword', stock: 1 },
      { itemId: 'leather_armor', stock: 3 },
      { itemId: 'iron_armor', stock: 3 },
      { itemId: 'steel_armor', stock: 2 },
      { itemId: 'gold_armor', stock: 1 },
      { itemId: 'iron_shield', stock: 3 },
      { itemId: 'steel_shield', stock: 2 },
    ],
  },

  market: {
    id: 'market',
    title: 'PAZAR VE GENEL MAĞAZA',
    subtitle: 'İksirler, taze yiyecekler, şifalı otlar ve madenler.',
    accent: 0x3b8c7a,
    categories: [
      { key: 'all', label: 'Tümü' },
      { key: 'potion', label: 'İksir & Ot' },
      { key: 'food', label: 'Yiyecek' },
      { key: 'material', label: 'Malzeme' },
    ],
    items: [
      { itemId: 'potion', stock: 10 },
      { itemId: 'large_potion', stock: 5 },
      { itemId: 'bread', stock: 12 },
      { itemId: 'apple', stock: 15 },
      { itemId: 'herb', stock: 10 },
      { itemId: 'iron', stock: 8 },
    ],
  },

  bakery: {
    id: 'bakery',
    title: 'KÖY FIRINI',
    subtitle: 'Taş fırından sıcacık ekmekler ve doyurucu hamur işleri.',
    accent: 0xc98a36,
    categories: [
      { key: 'all', label: 'Tümü' },
      { key: 'food', label: 'Fırın Ürünleri' },
    ],
    items: [
      { itemId: 'bread', stock: 15 },
      { itemId: 'apple', stock: 10 },
      { itemId: 'honey_bun', stock: 8 },
      { itemId: 'village_pie', stock: 5 },
    ],
  },
};

export function createInitialShopStocks() {
  const stocks = {};
  for (const [shopId, shop] of Object.entries(SHOPS)) {
    stocks[shopId] = {};
    for (const entry of shop.items) {
      stocks[shopId][entry.itemId] = entry.stock;
    }
  }
  return stocks;
}

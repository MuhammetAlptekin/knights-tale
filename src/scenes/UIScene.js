import Phaser from 'phaser';
import { GameHUD } from '../ui/GameHUD.js';
import { MinimapUI } from '../ui/MinimapUI.js';
import { CinematicDialogueUI } from '../ui/CinematicDialogueUI.js';
import { ShopUI } from '../ui/ShopUI.js';
import { InventoryUI } from '../ui/InventoryUI.js';
import { SettingsModal } from '../ui/SettingsModal.js';
import { PauseMenuUI } from '../ui/PauseMenuUI.js';
import { DeathScreenUI } from '../ui/DeathScreenUI.js';
import { soundFX } from '../systems/SoundFX.js';
import { musicManager } from '../systems/MusicManager.js';
import { loadSettings } from '../systems/SaveManager.js';

export class UIScene extends Phaser.Scene {
  constructor() {
    super({ key: 'UIScene' });
  }

  init(data) {
    this.knight = data.knight;
    this.sourceSceneKey = data.sourceScene || 'VillageScene';
  }

  create() {
    this.hud = new GameHUD(this);
    this.hud.create();

    this.minimap = new MinimapUI(this, this.sourceSceneKey);
    this.minimap.create();

    this.cinematicUI = new CinematicDialogueUI(this);
    this.cinematicUI.create();

    this.shopUI = new ShopUI(this);
    this.shopUI.create();

    this.inventoryUI = new InventoryUI(this);
    this.inventoryUI.create();

    this.settingsModal = new SettingsModal(this, {
      onSettingsChange: (next) => {
        musicManager.applySettings(next);
      },
    });
    this.settingsModal.create();

    this.pauseMenu = new PauseMenuUI(this, this.settingsModal);
    this.pauseMenu.create();

    this.deathScreen = new DeathScreenUI(this);
    this.deathScreen.create();

    const Keys = Phaser.Input.Keyboard.KeyCodes;
    this.keyEsc = this.input.keyboard.addKey(Keys.ESC);
    this.keyI = this.input.keyboard.addKey(Keys.I);

    const source = this.scene.get(this.sourceSceneKey);
    if (!source) return;

    musicManager.applySettings(loadSettings());
    musicManager.setPausedDuck(false);
    musicManager.updateForGameplayScene(source, 0);

    const isAnyDialogueOpen = () =>
      Boolean(this.hud?.dialogueOpen || this.cinematicUI?.isOpen);
    const isSourceResting = () =>
      Boolean(
        source?.isResting ||
        source?.isCutscenePlaying ||
        source?.knight?.isSleeping ||
        source?.knight?.isDead ||
        this.deathScreen?.isOpen
      );

    const toggleInventory = () => {
      if (isSourceResting() || this.pauseMenu.isOpen || this.settingsModal.isOpen) {
        return;
      }
      if (this.inventoryUI.isOpen) {
        this.inventoryUI.close();
        return;
      }
      if (isAnyDialogueOpen() || this.hud.chestOpen || this.shopUI.isOpen) {
        return;
      }
      this.hud.inventoryOpen = true;
      source.events.emit('inventory-opened');
      this.inventoryUI.open(() => {
        this.hud.inventoryOpen = false;
        source.events.emit('inventory-closed');
      });
    };

    const openPauseMenu = () => {
      if (
        isSourceResting() ||
        this.pauseMenu.isOpen ||
        this.settingsModal.isOpen ||
        isAnyDialogueOpen() ||
        this.hud.chestOpen ||
        this.shopUI.isOpen ||
        this.inventoryUI.isOpen
      ) {
        return;
      }
      soundFX.playClick();
      source.events.emit('pause-opened');
      this.pauseMenu.open(() => {
        source.events.emit('pause-closed');
      });
    };

    this.isSourceResting = isSourceResting;
    this.toggleInventory = toggleInventory;
    this.openPauseMenu = openPauseMenu;
    this.hud.onInventoryClick = toggleInventory;
    this.hud.onMenuClick = openPauseMenu;

    const onOpenDialogue = ({ speaker, lines, choices = null }) => {
      this.hud.openDialogue(speaker, lines, choices, () => {
        source.events.emit('dialogue-closed');
      });
    };
    const onAdvanceDialogue = () => {
      this.hud.advanceDialogue();
    };
    const onCinematicStart = (payload = {}) => {
      if (payload.hideGameplayHud !== false) {
        this.hud.setCinematicHidden(true);
      }
      this.cinematicUI.open(payload, {
        onAdvanceDone: () => source.events.emit('cinematic-ui-advance-done'),
        onChoiceSelected: (idx) => source.events.emit('cinematic-ui-choice-selected', idx),
      });
    };
    const onCinematicStep = (stepPayload) => {
      this.cinematicUI.showStep(stepPayload);
    };
    const onCinematicAdvance = () => {
      this.cinematicUI.handleAdvanceInput();
    };
    const onCinematicEnd = () => {
      this.cinematicUI.close();
      this.hud.setCinematicHidden(false);
    };
    const onOpenChest = () => {
      this.hud.openChest();
    };
    const onCloseChest = () => {
      this.hud.closeChest();
      source.events.emit('chest-closed');
    };
    const onOpenShop = ({ shopId, npcName = '' }) => {
      if (this.inventoryUI.isOpen) {
        this.inventoryUI.close();
      }
      this.hud.shopOpen = true;
      this.shopUI.open(shopId, npcName, () => {
        this.hud.shopOpen = false;
        source.events.emit('shop-closed');
      });
    };
    const onGameSaved = () => {
      if (this.hud) this.hud.showSaveBadge();
    };
    const onShowNotice = (payload = {}) => {
      if (this.hud) this.hud.showNotice(payload);
    };
    const onPlayerDied = ({ sceneKey } = {}) => {
      if (this.settingsModal?.isOpen) this.settingsModal.close();
      if (this.pauseMenu?.isOpen) this.pauseMenu.close();
      if (this.shopUI?.isOpen) this.shopUI.close();
      if (this.inventoryUI?.isOpen) this.inventoryUI.close();
      if (this.hud?.chestOpen) this.hud.closeChest();
      if (this.hud?.dialogueOpen) this.hud.closeDialogue();
      if (this.cinematicUI?.isOpen) this.cinematicUI.close();
      if (this.hud) this.hud.setCinematicHidden(true);
      if (this.deathScreen) {
        this.deathScreen.open(sceneKey || this.sourceSceneKey);
      }
    };

    source.events.on('open-dialogue', onOpenDialogue);
    source.events.on('advance-dialogue', onAdvanceDialogue);
    source.events.on('cinematic-dialogue-start', onCinematicStart);
    source.events.on('cinematic-dialogue-step', onCinematicStep);
    source.events.on('cinematic-dialogue-advance', onCinematicAdvance);
    source.events.on('cinematic-dialogue-end', onCinematicEnd);
    source.events.on('open-chest', onOpenChest);
    source.events.on('close-chest', onCloseChest);
    source.events.on('open-shop', onOpenShop);
    source.events.on('game-saved', onGameSaved);
    source.events.on('show-notice', onShowNotice);
    source.events.on('player-died', onPlayerDied);

    this.events.once('shutdown', () => {
      source.events.off('open-dialogue', onOpenDialogue);
      source.events.off('advance-dialogue', onAdvanceDialogue);
      source.events.off('cinematic-dialogue-start', onCinematicStart);
      source.events.off('cinematic-dialogue-step', onCinematicStep);
      source.events.off('cinematic-dialogue-advance', onCinematicAdvance);
      source.events.off('cinematic-dialogue-end', onCinematicEnd);
      source.events.off('open-chest', onOpenChest);
      source.events.off('close-chest', onCloseChest);
      source.events.off('open-shop', onOpenShop);
      source.events.off('game-saved', onGameSaved);
      source.events.off('show-notice', onShowNotice);
      source.events.off('player-died', onPlayerDied);
      if (this.deathScreen) {
        this.deathScreen.destroy();
      }
      if (this.cinematicUI) {
        this.cinematicUI.destroy();
      }
      if (this.minimap) {
        this.minimap.destroy();
      }
      if (this.hud) {
        this.hud.destroy();
      }
      musicManager.setPausedDuck(false);
    });
  }

  update(_time, delta) {
    if (this.deathScreen?.isOpen) {
      this.deathScreen.update();
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
      if (this.isSourceResting && this.isSourceResting()) {
        return;
      } else if (this.settingsModal && this.settingsModal.isOpen) {
        soundFX.playBack();
        this.settingsModal.close();
      } else if (this.pauseMenu && this.pauseMenu.isOpen) {
        soundFX.playBack();
        this.pauseMenu.close();
      } else if (this.shopUI && this.shopUI.isOpen) {
        this.shopUI.close();
      } else if (this.inventoryUI && this.inventoryUI.isOpen) {
        this.inventoryUI.close();
      } else if (this.hud && this.hud.chestOpen) {
        const source = this.scene.get(this.sourceSceneKey);
        this.hud.closeChest();
        if (source) source.events.emit('chest-closed');
      } else if (this.cinematicUI && this.cinematicUI.isOpen) {
        // Keep cinematic dialogue focused until finished
      } else if (this.openPauseMenu) {
        this.openPauseMenu();
      }
    } else if (Phaser.Input.Keyboard.JustDown(this.keyI)) {
      if (this.toggleInventory) this.toggleInventory();
    }

    this.hud.update();
    if (this.minimap) {
      this.minimap.update(this.time.now);
    }
    if (this.cinematicUI) {
      this.cinematicUI.update(delta);
    }
    const source = this.scene.get(this.sourceSceneKey);
    const paused = Boolean(this.pauseMenu?.isOpen || this.settingsModal?.isOpen);
    musicManager.setPausedDuck(paused);
    if (!paused) {
      musicManager.updateForGameplayScene(source, delta);
    }
  }
}

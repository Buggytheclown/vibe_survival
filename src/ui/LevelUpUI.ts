import { GameScene } from '../scenes/GameScene';
import { Upgrade } from '../systems/LevelSystem';

interface CardElements {
  card: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Text;
  name: Phaser.GameObjects.Text;
}

export class LevelUpUI {
  scene: GameScene;
  overlay: Phaser.GameObjects.Rectangle | null;
  title: Phaser.GameObjects.Text | null;
  subtitle: Phaser.GameObjects.Text | null;
  cards: CardElements[];

  constructor(scene: GameScene) {
    this.scene = scene;
    this.overlay = null;
    this.title = null;
    this.subtitle = null;
    this.cards = [];
  }

  show(upgrades: Upgrade[], onSelect: (upgrade: Upgrade) => void): void {
    // Pause the game
    this.scene.physics.pause();
    this.scene.isPaused = true;

    // Stop weapon and spawner timers
    if (this.scene.weapon?.fireTimer) {
      this.scene.weapon.fireTimer.paused = true;
    }
    if (this.scene.enemySpawner?.spawnTimer) {
      this.scene.enemySpawner.spawnTimer.paused = true;
    }

    // Dark overlay
    this.overlay = this.scene.add.rectangle(400, 300, 800, 600, 0x000000, 0.85);
    this.overlay.setScrollFactor(0);
    this.overlay.setDepth(500);

    // Title with glow effect
    this.title = this.scene.add.text(400, 80, 'LEVEL UP!', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#ffd700',
      stroke: '#000',
      strokeThickness: 6
    });
    this.title.setOrigin(0.5);
    this.title.setScrollFactor(0);
    this.title.setDepth(501);

    // Pulse animation on title
    this.scene.tweens.add({
      targets: this.title,
      scale: 1.1,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.subtitle = this.scene.add.text(400, 130, 'Choose an upgrade', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#ffffff'
    });
    this.subtitle.setOrigin(0.5);
    this.subtitle.setScrollFactor(0);
    this.subtitle.setDepth(501);

    // Upgrade cards
    this.cards = [];
    const cardWidth = 200;
    const cardHeight = 200;
    const gap = 30;
    const totalWidth = (cardWidth * 3) + (gap * 2);
    const startX = 400 - totalWidth / 2 + cardWidth / 2;

    upgrades.forEach((upgrade, index) => {
      const x = startX + index * (cardWidth + gap);
      const y = 300;

      // Card background
      const card = this.scene.add.rectangle(x, y, cardWidth, cardHeight, 0x1a1a2e, 1);
      card.setStrokeStyle(3, 0x4a4a8a);
      card.setScrollFactor(0);
      card.setDepth(502);
      card.setInteractive({ useHandCursor: true });

      // Card entrance animation
      card.setScale(0);
      this.scene.tweens.add({
        targets: card,
        scale: 1,
        duration: 300,
        delay: index * 100,
        ease: 'Back.easeOut'
      });

      // Icon
      const icon = this.scene.add.text(x, y - 50, upgrade.icon, {
        fontSize: '56px'
      });
      icon.setOrigin(0.5);
      icon.setScrollFactor(0);
      icon.setDepth(503);
      icon.setAlpha(0);
      this.scene.tweens.add({
        targets: icon,
        alpha: 1,
        duration: 300,
        delay: index * 100 + 150
      });

      // Name
      const name = this.scene.add.text(x, y + 40, upgrade.name, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: cardWidth - 20 }
      });
      name.setOrigin(0.5);
      name.setScrollFactor(0);
      name.setDepth(503);
      name.setAlpha(0);
      this.scene.tweens.add({
        targets: name,
        alpha: 1,
        duration: 300,
        delay: index * 100 + 150
      });

      // Hover effects
      card.on('pointerover', () => {
        card.setFillStyle(0x2a2a4e);
        card.setStrokeStyle(4, 0xffd700);
        this.scene.tweens.add({
          targets: [card, icon, name],
          scaleX: 1.08,
          scaleY: 1.08,
          duration: 100,
          ease: 'Sine.easeOut'
        });
      });

      card.on('pointerout', () => {
        card.setFillStyle(0x1a1a2e);
        card.setStrokeStyle(3, 0x4a4a8a);
        this.scene.tweens.add({
          targets: [card, icon, name],
          scaleX: 1,
          scaleY: 1,
          duration: 100,
          ease: 'Sine.easeOut'
        });
      });

      card.on('pointerdown', () => {
        // Selection flash effect
        this.scene.cameras.main.flash(200, 255, 215, 0);
        this.hide();
        onSelect(upgrade);
      });

      this.cards.push({ card, icon, name });
    });
  }

  hide(): void {
    // Clean up all UI elements
    if (this.overlay) this.overlay.destroy();
    if (this.title) this.title.destroy();
    if (this.subtitle) this.subtitle.destroy();

    this.cards.forEach(({ card, icon, name }) => {
      card.destroy();
      icon.destroy();
      name.destroy();
    });
    this.cards = [];

    // Resume game
    this.scene.physics.resume();
    this.scene.isPaused = false;

    // Resume timers
    if (this.scene.weapon?.fireTimer) {
      this.scene.weapon.fireTimer.paused = false;
    }
    if (this.scene.enemySpawner?.spawnTimer) {
      this.scene.enemySpawner.spawnTimer.paused = false;
    }
  }
}

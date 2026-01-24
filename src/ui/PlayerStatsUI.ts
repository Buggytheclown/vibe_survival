import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { LevelSystem } from '../systems/LevelSystem';

export class PlayerStatsUI {
  private scene: Phaser.Scene;
  private player: Player;
  private levelSystem: LevelSystem;
  
  private container: Phaser.GameObjects.Container;
  private hpBar: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  private xpBar: Phaser.GameObjects.Graphics;
  private levelText: Phaser.GameObjects.Text;

  private readonly panelWidth = 220;
  private readonly panelHeight = 70;
  private readonly barWidth = 180;
  private readonly margin = 12;

  constructor(scene: Phaser.Scene, player: Player, levelSystem: LevelSystem) {
    this.scene = scene;
    this.player = player;
    this.levelSystem = levelSystem;

    // Main container
    this.container = scene.add.container(16, 16);
    this.container.setScrollFactor(0);
    this.container.setDepth(100);

    // Panel background
    const bg = scene.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.85);
    bg.fillRoundedRect(0, 0, this.panelWidth, this.panelHeight, 8);
    bg.lineStyle(1, 0x2a2a2a, 1);
    bg.strokeRoundedRect(0, 0, this.panelWidth, this.panelHeight, 8);
    this.container.add(bg);

    // HP Label
    const hpLabel = scene.add.text(this.margin, 12, '❤️ HP', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#888888'
    });
    this.container.add(hpLabel);

    // HP bar background
    const hpBarBg = scene.add.graphics();
    hpBarBg.fillStyle(0x1a1a1a, 1);
    hpBarBg.fillRoundedRect(this.margin + 45, 10, this.barWidth - 45, 14, 4);
    hpBarBg.lineStyle(1, 0x00ff88, 0.5);
    hpBarBg.strokeRoundedRect(this.margin + 45, 10, this.barWidth - 45, 14, 4);
    this.container.add(hpBarBg);

    // HP fill bar
    this.hpBar = scene.add.graphics();
    this.container.add(this.hpBar);

    // HP text
    this.hpText = scene.add.text(this.margin + 45 + (this.barWidth - 45) / 2, 17, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#ffffff'
    });
    this.hpText.setOrigin(0.5);
    this.container.add(this.hpText);

    // XP Label with level
    this.levelText = scene.add.text(this.margin, 40, '⭐ Lv.1', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#00ffff'
    });
    this.container.add(this.levelText);

    // XP bar background
    const xpBarBg = scene.add.graphics();
    xpBarBg.fillStyle(0x1a1a1a, 1);
    xpBarBg.fillRoundedRect(this.margin + 55, 38, this.barWidth - 55, 14, 4);
    xpBarBg.lineStyle(1, 0x00ffff, 0.5);
    xpBarBg.strokeRoundedRect(this.margin + 55, 38, this.barWidth - 55, 14, 4);
    this.container.add(xpBarBg);

    // XP fill bar
    this.xpBar = scene.add.graphics();
    this.container.add(this.xpBar);

    this.update();
  }

  update(): void {
    // Update HP bar
    const hpPercent = this.player.health / this.player.maxHealth;
    const hpFillWidth = (this.barWidth - 45 - 4) * hpPercent;
    
    let hpColor = 0x00ff88;
    if (hpPercent <= 0.3) hpColor = 0xff4757;
    else if (hpPercent <= 0.6) hpColor = 0xffa502;

    this.hpBar.clear();
    if (hpFillWidth > 0) {
      this.hpBar.fillStyle(hpColor, 1);
      this.hpBar.fillRoundedRect(this.margin + 47, 12, hpFillWidth, 10, 3);
    }
    this.hpText.setText(`${this.player.health}/${this.player.maxHealth}`);

    // Update XP bar
    const xpPercent = this.levelSystem.getExpProgress();
    const xpFillWidth = (this.barWidth - 55 - 4) * xpPercent;

    this.xpBar.clear();
    if (xpFillWidth > 0) {
      this.xpBar.fillStyle(0x00ffff, 1);
      this.xpBar.fillRoundedRect(this.margin + 57, 40, xpFillWidth, 10, 3);
    }

    // Update level text
    this.levelText.setText(`⭐ Lv.${this.levelSystem.level}`);
  }
}

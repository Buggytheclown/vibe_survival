import Phaser from 'phaser';
import { LevelSystem } from '../systems/LevelSystem';

export class ExpBarUI {
  private scene: Phaser.Scene;
  private levelSystem: LevelSystem;
  private barBg: Phaser.GameObjects.Graphics;
  private bar: Phaser.GameObjects.Graphics;
  private levelText: Phaser.GameObjects.Text;

  private readonly barWidth = 200;
  private readonly barHeight = 10;
  private readonly x = 16;
  private readonly y = 72;

  constructor(scene: Phaser.Scene, levelSystem: LevelSystem) {
    this.scene = scene;
    this.levelSystem = levelSystem;

    // Background
    this.barBg = scene.add.graphics();
    this.barBg.fillStyle(0x000000, 0.8);
    this.barBg.fillRoundedRect(this.x, this.y, this.barWidth, this.barHeight, 3);
    this.barBg.lineStyle(2, 0x00ffff, 1);
    this.barBg.strokeRoundedRect(this.x, this.y, this.barWidth, this.barHeight, 3);
    this.barBg.setScrollFactor(0);
    this.barBg.setDepth(100);

    // XP fill bar
    this.bar = scene.add.graphics();
    this.bar.setScrollFactor(0);
    this.bar.setDepth(101);

    // Level text
    this.levelText = scene.add.text(this.x + this.barWidth + 10, this.y + this.barHeight / 2, 'Lv.1', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00ffff',
      stroke: '#000',
      strokeThickness: 2
    });
    this.levelText.setOrigin(0, 0.5);
    this.levelText.setScrollFactor(0);
    this.levelText.setDepth(100);

    this.update();
  }

  update(): void {
    const fillWidth = this.barWidth - 4;
    const fillX = this.x + 2;
    const fillY = this.y + 2;
    const progress = this.levelSystem.getExpProgress();

    this.bar.clear();
    this.bar.fillStyle(0x00ffff, 1);
    this.bar.fillRoundedRect(fillX, fillY, fillWidth * progress, 6, 2);

    this.levelText.setText(`Lv.${this.levelSystem.level}`);
  }
}

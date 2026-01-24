import Phaser from 'phaser';

export class DifficultyUI {
  private scene: Phaser.Scene;
  private barBg: Phaser.GameObjects.Graphics;
  private bar: Phaser.GameObjects.Graphics;
  private text: Phaser.GameObjects.Text;
  private icon: Phaser.GameObjects.Text;
  
  private readonly barWidth = 150;
  private readonly barHeight = 12;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    
    const screenWidth = scene.cameras.main.width;
    const x = screenWidth - this.barWidth - 16;
    const y = 16;

    // Danger icon
    this.icon = scene.add.text(x - 24, y + this.barHeight / 2, '☠️', {
      fontSize: '16px'
    });
    this.icon.setOrigin(0.5, 0.5);
    this.icon.setScrollFactor(0);
    this.icon.setDepth(100);

    // Background
    this.barBg = scene.add.graphics();
    this.barBg.fillStyle(0x000000, 0.8);
    this.barBg.fillRoundedRect(x, y, this.barWidth, this.barHeight, 4);
    this.barBg.lineStyle(2, 0x666666, 1);
    this.barBg.strokeRoundedRect(x, y, this.barWidth, this.barHeight, 4);
    this.barBg.setScrollFactor(0);
    this.barBg.setDepth(100);

    // Difficulty fill bar
    this.bar = scene.add.graphics();
    this.bar.setScrollFactor(0);
    this.bar.setDepth(101);

    // Difficulty text
    this.text = scene.add.text(x + this.barWidth / 2, y + this.barHeight + 8, 'SAFE', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#00ff88',
      stroke: '#000',
      strokeThickness: 2
    });
    this.text.setOrigin(0.5, 0);
    this.text.setScrollFactor(0);
    this.text.setDepth(100);
  }

  update(difficulty: number): void {
    const screenWidth = this.scene.cameras.main.width;
    const fillWidth = this.barWidth - 4;
    const x = screenWidth - fillWidth - 16 - 2;
    const y = 18;

    // Determine color and label based on difficulty
    let color: number;
    let label: string;

    if (difficulty === 0) {
      color = 0x00ff88;
      label = 'SAFE ZONE';
    } else if (difficulty < 0.25) {
      color = 0x88ff00;
      label = 'LOW DANGER';
    } else if (difficulty < 0.5) {
      color = 0xffcc00;
      label = 'MODERATE';
    } else if (difficulty < 0.75) {
      color = 0xff8800;
      label = 'HIGH DANGER';
    } else {
      color = 0xff4444;
      label = 'EXTREME';
    }

    // Update bar fill
    this.bar.clear();
    if (difficulty > 0) {
      this.bar.fillStyle(color, 1);
      this.bar.fillRoundedRect(x, y, fillWidth * difficulty, 8, 2);
    }

    // Update border color
    this.barBg.clear();
    this.barBg.fillStyle(0x000000, 0.8);
    this.barBg.fillRoundedRect(screenWidth - this.barWidth - 16, 16, this.barWidth, this.barHeight, 4);
    this.barBg.lineStyle(2, color, 1);
    this.barBg.strokeRoundedRect(screenWidth - this.barWidth - 16, 16, this.barWidth, this.barHeight, 4);

    // Update text
    this.text.setText(label);
    this.text.setColor('#' + color.toString(16).padStart(6, '0'));

    // Pulse effect for extreme danger
    if (difficulty >= 0.75) {
      this.icon.setScale(1 + Math.sin(this.scene.time.now / 200) * 0.15);
    } else {
      this.icon.setScale(1);
    }
  }
}

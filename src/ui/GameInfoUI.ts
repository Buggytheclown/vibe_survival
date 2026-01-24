import Phaser from 'phaser';

export class GameInfoUI {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  
  // Danger meter
  private dangerBar: Phaser.GameObjects.Graphics;
  private dangerBarBg: Phaser.GameObjects.Graphics;
  private dangerText: Phaser.GameObjects.Text;
  private dangerIcon: Phaser.GameObjects.Text;
  
  // Enemy counts
  private aliveText: Phaser.GameObjects.Text;
  private killsText: Phaser.GameObjects.Text;

  private readonly panelWidth = 160;
  private readonly panelHeight = 85;
  private readonly barWidth = 100;
  private readonly margin = 12;

  killCount: number = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    const screenWidth = scene.cameras.main.width;
    const x = screenWidth - this.panelWidth - 16;

    // Main container
    this.container = scene.add.container(x, 16);
    this.container.setScrollFactor(0);
    this.container.setDepth(100);

    // Panel background
    const bg = scene.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.85);
    bg.fillRoundedRect(0, 0, this.panelWidth, this.panelHeight, 8);
    bg.lineStyle(1, 0x2a2a2a, 1);
    bg.strokeRoundedRect(0, 0, this.panelWidth, this.panelHeight, 8);
    this.container.add(bg);

    // Danger section
    this.dangerIcon = scene.add.text(this.margin, 10, '☠️', {
      fontSize: '14px'
    });
    this.container.add(this.dangerIcon);

    // Danger bar background
    this.dangerBarBg = scene.add.graphics();
    this.dangerBarBg.fillStyle(0x1a1a1a, 1);
    this.dangerBarBg.fillRoundedRect(this.margin + 24, 10, this.barWidth, 14, 4);
    this.dangerBarBg.lineStyle(1, 0x666666, 0.5);
    this.dangerBarBg.strokeRoundedRect(this.margin + 24, 10, this.barWidth, 14, 4);
    this.container.add(this.dangerBarBg);

    // Danger fill bar
    this.dangerBar = scene.add.graphics();
    this.container.add(this.dangerBar);

    // Danger text
    this.dangerText = scene.add.text(this.margin + 24 + this.barWidth / 2, 26, 'SAFE ZONE', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#00ff88'
    });
    this.dangerText.setOrigin(0.5, 0);
    this.container.add(this.dangerText);

    // Divider line
    const divider = scene.add.graphics();
    divider.lineStyle(1, 0x2a2a2a, 1);
    divider.lineBetween(this.margin, 42, this.panelWidth - this.margin, 42);
    this.container.add(divider);

    // Enemy counts section
    const aliveIcon = scene.add.text(this.margin, 50, '👾', {
      fontSize: '12px'
    });
    this.container.add(aliveIcon);

    this.aliveText = scene.add.text(this.margin + 20, 51, '0 alive', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#ff6b6b'
    });
    this.container.add(this.aliveText);

    const killIcon = scene.add.text(this.margin, 67, '💀', {
      fontSize: '12px'
    });
    this.container.add(killIcon);

    this.killsText = scene.add.text(this.margin + 20, 68, '0 kills', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#888888'
    });
    this.container.add(this.killsText);
  }

  update(difficulty: number, liveCount: number): void {
    // Determine color and label based on difficulty
    let color: number;
    let label: string;

    if (difficulty === 0) {
      color = 0x00ff88;
      label = 'SAFE ZONE';
    } else if (difficulty < 0.25) {
      color = 0x88ff00;
      label = 'LOW';
    } else if (difficulty < 0.5) {
      color = 0xffcc00;
      label = 'MODERATE';
    } else if (difficulty < 0.75) {
      color = 0xff8800;
      label = 'HIGH';
    } else {
      color = 0xff4444;
      label = 'EXTREME';
    }

    // Update danger bar
    this.dangerBar.clear();
    if (difficulty > 0) {
      const fillWidth = (this.barWidth - 4) * difficulty;
      this.dangerBar.fillStyle(color, 1);
      this.dangerBar.fillRoundedRect(this.margin + 26, 12, fillWidth, 10, 3);
    }

    // Update danger bar border color
    this.dangerBarBg.clear();
    this.dangerBarBg.fillStyle(0x1a1a1a, 1);
    this.dangerBarBg.fillRoundedRect(this.margin + 24, 10, this.barWidth, 14, 4);
    this.dangerBarBg.lineStyle(1, color, 0.7);
    this.dangerBarBg.strokeRoundedRect(this.margin + 24, 10, this.barWidth, 14, 4);

    // Update danger text
    this.dangerText.setText(label);
    this.dangerText.setColor('#' + color.toString(16).padStart(6, '0'));

    // Pulse effect for extreme danger
    if (difficulty >= 0.75) {
      this.dangerIcon.setScale(1 + Math.sin(this.scene.time.now / 200) * 0.15);
    } else {
      this.dangerIcon.setScale(1);
    }

    // Update enemy counts
    this.aliveText.setText(`${liveCount} alive`);
    this.killsText.setText(`${this.killCount} kills`);
  }

  addKill(): void {
    this.killCount++;
  }
}

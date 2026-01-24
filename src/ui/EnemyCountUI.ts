import Phaser from 'phaser';

export class EnemyCountUI {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private liveText: Phaser.GameObjects.Text;
  private deadText: Phaser.GameObjects.Text;
  private liveIcon: Phaser.GameObjects.Text;
  private deadIcon: Phaser.GameObjects.Text;
  
  killCount: number = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    
    const x = 16;
    const y = 80;

    // Create container for the UI
    this.container = scene.add.container(x, y);
    this.container.setScrollFactor(0);
    this.container.setDepth(100);

    // Background panel
    const bg = scene.add.graphics();
    bg.fillStyle(0x000000, 0.7);
    bg.fillRoundedRect(0, 0, 120, 50, 6);
    bg.lineStyle(1, 0x444444, 1);
    bg.strokeRoundedRect(0, 0, 120, 50, 6);
    this.container.add(bg);

    // Live enemies row
    this.liveIcon = scene.add.text(10, 10, '👾', {
      fontSize: '14px'
    });
    this.container.add(this.liveIcon);

    this.liveText = scene.add.text(32, 10, '0', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ff6b6b',
      stroke: '#000',
      strokeThickness: 2
    });
    this.container.add(this.liveText);

    // Dead enemies row
    this.deadIcon = scene.add.text(10, 30, '💀', {
      fontSize: '14px'
    });
    this.container.add(this.deadIcon);

    this.deadText = scene.add.text(32, 30, '0', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#a0a0a0',
      stroke: '#000',
      strokeThickness: 2
    });
    this.container.add(this.deadText);
  }

  update(liveCount: number): void {
    this.liveText.setText(`${liveCount} alive`);
    this.deadText.setText(`${this.killCount} killed`);
  }

  addKill(): void {
    this.killCount++;
  }
}

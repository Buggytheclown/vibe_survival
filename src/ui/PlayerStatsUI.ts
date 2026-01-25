import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { GemSystem } from '../systems/GemSystem';

export class PlayerStatsUI {
  private player: Player;
  private gemSystem: GemSystem;
  
  private container: Phaser.GameObjects.Container;
  private hpBar: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  private attackGemText: Phaser.GameObjects.Text;

  private readonly panelWidth = 220;
  private readonly panelHeight = 50;
  private readonly barWidth = 180;
  private readonly margin = 12;

  constructor(scene: Phaser.Scene, player: Player, gemSystem: GemSystem) {
    this.player = player;
    this.gemSystem = gemSystem;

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

    // Attack gem info (small text showing current attack gem)
    this.attackGemText = scene.add.text(this.margin, 32, '', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#e94560'
    });
    this.container.add(this.attackGemText);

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

    // Update attack gem display
    const attackGem = this.gemSystem.getAttackGem();
    if (attackGem) {
      this.attackGemText.setText(`${attackGem.icon} ${attackGem.name} Lv.${attackGem.level}`);
    } else {
      this.attackGemText.setText('No weapon equipped');
    }
  }
}

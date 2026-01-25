import Phaser from 'phaser';
import { GemSystem } from '../systems/GemSystem';
import { BaseGem } from '../systems/gems/Gem';
import { AttackGem } from '../systems/gems/AttackGem';
import { SupportGem } from '../systems/gems/SupportGem';

interface GemSlot {
  icon: Phaser.GameObjects.Text;
  levelText: Phaser.GameObjects.Text;
  xpBar: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
}

interface ClickableArea {
  x: number;
  y: number;
  w: number;
  h: number;
  action: () => void;
}

export class GemUI {
  private scene: Phaser.Scene;
  private gemSystem: GemSystem;
  
  private attackSlot!: GemSlot;
  private supportSlots: GemSlot[] = [];
  private modalElements: Phaser.GameObjects.GameObject[] = [];
  private modalClickAreas: ClickableArea[] = [];
  private isModalOpen = false;

  // Layout
  private readonly PANEL_X = 730;
  private readonly PANEL_Y = 111;
  private readonly SLOT_SIZE = 50;

  constructor(scene: Phaser.Scene, gemSystem: GemSystem) {
    this.scene = scene;
    this.gemSystem = gemSystem;
    this.createSidebar();
    this.setupInput();
    gemSystem.onGemChange(() => this.refresh());
  }

  private setupInput(): void {
    this.scene.input.on('pointerdown', ({ x, y }: Phaser.Input.Pointer) => {
      // Modal clicks take priority
      if (this.isModalOpen) {
        for (const area of this.modalClickAreas) {
          if (this.hitTest(x, y, area.x, area.y, area.w, area.h)) {
            area.action();
            return;
          }
        }
        // Click outside modal closes it
        if (!this.hitTest(x, y, 400, 300, 400, 350)) {
          this.closeModal();
        }
        return;
      }

      // Sidebar slot clicks
      if (this.hitTest(x, y, this.attackSlot.x, this.attackSlot.y, this.SLOT_SIZE, this.SLOT_SIZE)) {
        this.openModal('attack', 0);
        return;
      }
      this.supportSlots.forEach((slot, i) => {
        if (this.hitTest(x, y, slot.x, slot.y, this.SLOT_SIZE, this.SLOT_SIZE)) {
          this.openModal('support', i);
        }
      });
    });

    this.scene.input.keyboard?.on('keydown-ESC', () => this.isModalOpen && this.closeModal());
  }

  private hitTest(px: number, py: number, x: number, y: number, w: number, h: number): boolean {
    return px >= x - w / 2 && px <= x + w / 2 && py >= y - h / 2 && py <= y + h / 2;
  }

  private createSidebar(): void {
    const g = this.scene.add.graphics();
    g.fillStyle(0x0a0a0a, 0.85).fillRoundedRect(this.PANEL_X, this.PANEL_Y, 60, 268, 8);
    g.lineStyle(1, 0x2a2a2a).strokeRoundedRect(this.PANEL_X, this.PANEL_Y, 60, 268, 8);
    g.lineStyle(1, 0x3a3a3a).lineBetween(this.PANEL_X + 8, this.PANEL_Y + 70, this.PANEL_X + 52, this.PANEL_Y + 70);
    g.setScrollFactor(0).setDepth(100);

    this.text(this.PANEL_X + 30, this.PANEL_Y + 8, '💎', 14).setDepth(100);
    
    this.attackSlot = this.createSlot(this.PANEL_X + 30, this.PANEL_Y + 40, 0xe94560);
    for (let i = 0; i < 3; i++) {
      this.supportSlots.push(this.createSlot(this.PANEL_X + 30, this.PANEL_Y + 90 + i * 58, 0x00aaff));
    }
    this.refresh();
  }

  private createSlot(x: number, y: number, color: number): GemSlot {
    const bg = this.scene.add.rectangle(x, y, this.SLOT_SIZE, this.SLOT_SIZE, 0x1a1a2e);
    bg.setStrokeStyle(2, color, 0.7).setScrollFactor(0).setDepth(101);
    
    const icon = this.text(x, y - 4, '', 24).setDepth(102);
    const levelText = this.text(x, y + 16, '', 9, '#888').setDepth(102);
    
    const xpBar = this.scene.add.graphics().setScrollFactor(0).setDepth(102);
    xpBar.fillStyle(0x1a1a1a).fillRect(x - 20, y + 22, 40, 4);

    return { icon, levelText, xpBar, x, y };
  }

  private refresh(): void {
    this.updateSlot(this.attackSlot, this.gemSystem.getAttackGem());
    const { supportGems } = this.gemSystem.getSocket();
    this.supportSlots.forEach((slot, i) => this.updateSlot(slot, supportGems[i]));
  }

  private updateSlot(slot: GemSlot, gem: BaseGem | null): void {
    slot.icon.setText(gem?.icon ?? '+');
    slot.levelText.setText(gem ? `Lv.${gem.level}` : '');
    slot.xpBar.clear();
    if (gem) {
      const w = 40 * gem.getExpProgress();
      if (w > 0) slot.xpBar.fillStyle(0x00ffff).fillRect(slot.x - 20, slot.y + 22, w, 4);
    }
  }

  private openModal(type: 'attack' | 'support', slotIndex: number): void {
    if (this.isModalOpen) return;
    this.isModalOpen = true;
    this.modalClickAreas = [];
    this.scene.physics.pause();

    // Overlay & background
    this.addModalRect(400, 300, 800, 600, 0x000000, 0.85, 500);
    this.addModalRect(400, 300, 400, 350, 0x1a1a2e, 1, 501).setStrokeStyle(2, 0x4a4a8a);

    // Title & close
    this.addModalText(400, 150, type === 'attack' ? 'Select Attack Gem' : 'Select Support Gem', 20, '#fff', 502);
    this.addModalText(580, 140, '✕', 24, '#888', 502);
    this.modalClickAreas.push({ x: 580, y: 140, w: 40, h: 40, action: () => this.closeModal() });

    // Gem cards
    const gems = type === 'attack' ? this.gemSystem.getAvailableAttackGems() : this.gemSystem.getAvailableSupportGems();
    const cardW = 100, cardH = 140, gap = 20;
    const startX = 400 - (gems.length * cardW + (gems.length - 1) * gap) / 2 + cardW / 2;

    gems.forEach((gem, i) => {
      const cx = startX + i * (cardW + gap), cy = 300;
      const equipped = type === 'attack' 
        ? this.gemSystem.getAttackGem()?.id === gem.id 
        : this.gemSystem.getSocket().supportGems[slotIndex]?.id === gem.id;

      this.addModalRect(cx, cy, cardW, cardH, 0x2a2a4e, 1, 502)
        .setStrokeStyle(equipped ? 3 : 2, equipped ? 0x00ff88 : 0x4a4a8a);
      this.addModalText(cx, cy - 35, gem.icon, 40, '#fff', 503);
      this.addModalText(cx, cy + 15, gem.name, 11, '#fff', 503);
      this.addModalText(cx, cy + 35, `Lv.${gem.level}`, 10, '#0ff', 503);
      this.addModalText(cx, cy + 55, gem.getDescription(), 8, '#888', 503, cardW - 10);

      this.modalClickAreas.push({
        x: cx, y: cy, w: cardW, h: cardH,
        action: () => {
          if (type === 'attack') this.gemSystem.equipAttackGem(gem as AttackGem);
          else this.gemSystem.equipSupportGem(gem as SupportGem, slotIndex);
          this.closeModal();
        }
      });
    });

    // Unequip button
    if (type === 'support' && this.gemSystem.getSocket().supportGems[slotIndex]) {
      this.addModalRect(400, 430, 120, 30, 0x4a2a2a, 1, 502).setStrokeStyle(1, 0xff4444);
      this.addModalText(400, 430, 'Unequip', 12, '#f44', 503);
      this.modalClickAreas.push({
        x: 400, y: 430, w: 120, h: 30,
        action: () => { this.gemSystem.unequipSupportGem(slotIndex); this.closeModal(); }
      });
    }
  }

  private closeModal(): void {
    if (!this.isModalOpen) return;
    this.isModalOpen = false;
    this.modalElements.forEach(el => el.destroy());
    this.modalElements = [];
    this.modalClickAreas = [];
    this.scene.physics.resume();
  }

  // Helpers
  private text(x: number, y: number, str: string, size: number, color = '#fff'): Phaser.GameObjects.Text {
    const t = this.scene.add.text(x, y, str, { fontFamily: 'monospace', fontSize: `${size}px`, color });
    return t.setOrigin(0.5).setScrollFactor(0);
  }

  private addModalRect(x: number, y: number, w: number, h: number, fill: number, alpha: number, depth: number): Phaser.GameObjects.Rectangle {
    const r = this.scene.add.rectangle(x, y, w, h, fill, alpha).setScrollFactor(0).setDepth(depth);
    this.modalElements.push(r);
    return r;
  }

  private addModalText(x: number, y: number, str: string, size: number, color: string, depth: number, wrap?: number): Phaser.GameObjects.Text {
    const style: Phaser.Types.GameObjects.Text.TextStyle = { fontFamily: 'monospace', fontSize: `${size}px`, color, align: 'center' };
    if (wrap) style.wordWrap = { width: wrap };
    const t = this.scene.add.text(x, y, str, style).setOrigin(0.5).setScrollFactor(0).setDepth(depth);
    this.modalElements.push(t);
    return t;
  }
}

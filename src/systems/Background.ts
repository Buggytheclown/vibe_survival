import Phaser from 'phaser';

export class Background {
  private scene: Phaser.Scene;
  private tileSprite: Phaser.GameObjects.TileSprite;
  private decorations: Phaser.GameObjects.Group;
  private road: Phaser.GameObjects.TileSprite;
  private static texturesCreated = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    
    // Create textures once
    if (!Background.texturesCreated) {
      this.createGrassTexture();
      this.createRoadTexture();
      this.createDecorationTextures();
      Background.texturesCreated = true;
    }
    
    // Create infinite tiling grass background
    this.tileSprite = scene.add.tileSprite(0, 0, 4000, 4000, 'grassTile');
    this.tileSprite.setOrigin(0.5);
    this.tileSprite.setDepth(-10);
    
    // Create endless road going RIGHT from camp (left edge fixed at x=130)
    // Use left origin so left edge stays at x=130
    this.road = scene.add.tileSprite(130, 0, 10000, 100, 'roadTile');
    this.road.setOrigin(0, 0.5);
    this.road.setDepth(-8);
    
    // Create decorations
    this.decorations = scene.add.group();
    this.createDecorations();
  }

  private createGrassTexture(): void {
    // Create a larger tile pattern that looks natural when repeated
    const tileSize = 128;
    const canvas = document.createElement('canvas');
    canvas.width = tileSize;
    canvas.height = tileSize;
    const ctx = canvas.getContext('2d')!;

    // Base grass color
    ctx.fillStyle = '#5a9450';
    ctx.fillRect(0, 0, tileSize, tileSize);

    // Add subtle grass blade texture (very light)
    ctx.strokeStyle = '#5c9652';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.3;
    
    for (let i = 0; i < 20; i++) {
      const x = Math.random() * tileSize;
      const y = Math.random() * tileSize;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 3, y - 3 - Math.random() * 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Scatter some tiny flowers (sparse)
    const flowerColors = ['#ffeb3b', '#ffffff', '#ffb6c1', '#87ceeb'];
    for (let i = 0; i < 6; i++) {
      const x = 8 + Math.random() * (tileSize - 16);
      const y = 8 + Math.random() * (tileSize - 16);
      const color = flowerColors[Math.floor(Math.random() * flowerColors.length)];
      
      // Stem
      ctx.fillStyle = '#4a8040';
      ctx.fillRect(x, y + 2, 1, 4);
      
      // Flower
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Center dot
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(x, y, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Add occasional small stones
    for (let i = 0; i < 2; i++) {
      const x = 6 + Math.random() * (tileSize - 12);
      const y = 6 + Math.random() * (tileSize - 12);
      
      ctx.fillStyle = '#7a7a7a';
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#9a9a9a';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(x - 0.5, y - 0.5, 1.5, 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    this.scene.textures.addCanvas('grassTile', canvas);
  }

  private createRoadTexture(): void {
    // Create a tileable road segment
    const width = 128;
    const height = 100;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // Road base
    ctx.fillStyle = '#a08870';
    ctx.fillRect(0, 10, width, 80);

    // Worn center path
    ctx.fillStyle = 'rgba(200, 180, 150, 0.4)';
    ctx.fillRect(0, 35, width, 30);

    // Cart tracks (continuous lines)
    ctx.fillStyle = 'rgba(100, 80, 60, 0.3)';
    ctx.fillRect(0, 38, width, 3);
    ctx.fillRect(0, 59, width, 3);

    // Grass clumps at edges (distributed evenly for seamless tiling)
    for (let i = 0; i < 6; i++) {
      const x = (i / 6) * width + Math.random() * 15;
      ctx.fillStyle = '#4a8a40';
      ctx.beginPath();
      ctx.arc(x, 8 + Math.random() * 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 10, 87 + Math.random() * 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pebbles (sparse for seamless look)
    for (let i = 0; i < 8; i++) {
      const x = Math.random() * width;
      const y = 18 + Math.random() * 64;
      ctx.fillStyle = Math.random() > 0.5 ? '#8a7a6a' : '#6a5a4a';
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + Math.random() * 2, 1 + Math.random(), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    this.scene.textures.addCanvas('roadTile', canvas);
  }

  private createDecorationTextures(): void {
    // Bush
    const bushCanvas = document.createElement('canvas');
    bushCanvas.width = 40;
    bushCanvas.height = 40;
    const bushCtx = bushCanvas.getContext('2d')!;
    
    bushCtx.fillStyle = 'rgba(50, 90, 40, 0.3)';
    bushCtx.beginPath();
    bushCtx.ellipse(22, 34, 14, 5, 0, 0, Math.PI * 2);
    bushCtx.fill();
    
    bushCtx.fillStyle = '#3d7a35';
    bushCtx.beginPath();
    bushCtx.arc(20, 22, 12, 0, Math.PI * 2);
    bushCtx.fill();
    bushCtx.beginPath();
    bushCtx.arc(12, 26, 8, 0, Math.PI * 2);
    bushCtx.fill();
    bushCtx.beginPath();
    bushCtx.arc(28, 26, 8, 0, Math.PI * 2);
    bushCtx.fill();
    
    bushCtx.fillStyle = '#4a9040';
    bushCtx.beginPath();
    bushCtx.arc(18, 18, 6, 0, Math.PI * 2);
    bushCtx.fill();
    
    this.scene.textures.addCanvas('bush', bushCanvas);

    // Rock
    const rockCanvas = document.createElement('canvas');
    rockCanvas.width = 24;
    rockCanvas.height = 20;
    const rockCtx = rockCanvas.getContext('2d')!;
    
    rockCtx.fillStyle = 'rgba(60, 60, 60, 0.3)';
    rockCtx.beginPath();
    rockCtx.ellipse(14, 16, 10, 4, 0, 0, Math.PI * 2);
    rockCtx.fill();
    
    rockCtx.fillStyle = '#6a6a6a';
    rockCtx.beginPath();
    rockCtx.ellipse(12, 12, 10, 7, 0, 0, Math.PI * 2);
    rockCtx.fill();
    
    rockCtx.fillStyle = '#8a8a8a';
    rockCtx.beginPath();
    rockCtx.ellipse(9, 9, 4, 3, 0, 0, Math.PI * 2);
    rockCtx.fill();
    
    this.scene.textures.addCanvas('rock', rockCanvas);

    // Tree
    const treeCanvas = document.createElement('canvas');
    treeCanvas.width = 80;
    treeCanvas.height = 100;
    const treeCtx = treeCanvas.getContext('2d')!;
    
    treeCtx.fillStyle = 'rgba(30, 60, 30, 0.3)';
    treeCtx.beginPath();
    treeCtx.ellipse(50, 90, 25, 10, 0, 0, Math.PI * 2);
    treeCtx.fill();
    
    treeCtx.fillStyle = '#5d4037';
    treeCtx.fillRect(35, 55, 10, 35);
    
    treeCtx.fillStyle = '#2e7d32';
    treeCtx.beginPath();
    treeCtx.arc(40, 40, 28, 0, Math.PI * 2);
    treeCtx.fill();
    treeCtx.beginPath();
    treeCtx.arc(25, 50, 18, 0, Math.PI * 2);
    treeCtx.fill();
    treeCtx.beginPath();
    treeCtx.arc(55, 50, 18, 0, Math.PI * 2);
    treeCtx.fill();
    
    treeCtx.fillStyle = '#4caf50';
    treeCtx.beginPath();
    treeCtx.arc(35, 32, 14, 0, Math.PI * 2);
    treeCtx.fill();
    
    this.scene.textures.addCanvas('tree', treeCanvas);
  }

  private createDecorations(): void {
    // Bushes
    for (let i = 0; i < 25; i++) {
      const x = Phaser.Math.Between(-1500, 1500);
      const y = Phaser.Math.Between(-1500, 1500);
      
      if (x > 100 && x < 2800 && Math.abs(y) < 80) continue;
      if (Math.abs(x) < 200 && Math.abs(y) < 200) continue;
      
      const sprite = this.scene.add.image(x, y, 'bush');
      sprite.setDepth(-5);
      sprite.setScale(0.7 + Math.random() * 0.4);
      this.decorations.add(sprite);
    }

    // Rocks
    for (let i = 0; i < 15; i++) {
      const x = Phaser.Math.Between(-1500, 1500);
      const y = Phaser.Math.Between(-1500, 1500);
      
      if (x > 100 && x < 2800 && Math.abs(y) < 80) continue;
      if (Math.abs(x) < 200 && Math.abs(y) < 200) continue;
      
      const sprite = this.scene.add.image(x, y, 'rock');
      sprite.setDepth(-5);
      sprite.setScale(0.8 + Math.random() * 0.5);
      this.decorations.add(sprite);
    }

    // Trees at edges
    const treePositions = [
      { x: -1400, y: -600 },
      { x: -1500, y: 400 },
      { x: 1400, y: -500 },
      { x: 1500, y: 500 },
    ];

    treePositions.forEach(pos => {
      const tree = this.scene.add.image(pos.x, pos.y, 'tree');
      tree.setDepth(-4);
      tree.setScale(0.6);
      tree.setAlpha(0.7);
      this.decorations.add(tree);
    });
  }

  update(playerX: number, playerY: number): void {
    // Make the grass tile infinitely by following the player
    this.tileSprite.setPosition(playerX, playerY);
    this.tileSprite.tilePositionX = playerX;
    this.tileSprite.tilePositionY = playerY;
    
    // Road starts at x=130, extends infinitely to the right
    // Dynamically extend road width based on player position
    const roadStart = 130;
    const screenWidth = 1200;
    const roadWidth = Math.max(10000, playerX - roadStart + screenWidth + 2000);
    this.road.width = roadWidth;
    this.road.tilePositionX = 0; // Keep tile pattern consistent
  }
}

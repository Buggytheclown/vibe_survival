import Phaser from 'phaser';

export class Background {
  private scene: Phaser.Scene;
  private map!: Phaser.Tilemaps.Tilemap;
  private groundLayer!: Phaser.Tilemaps.TilemapLayer;
  private decorations: Phaser.GameObjects.Group;
  private road: Phaser.GameObjects.Image;
  private static texturesCreated = false;

  // Map size in tiles
  private static readonly MAP_WIDTH = 100;
  private static readonly MAP_HEIGHT = 100;
  private static readonly TILE_SIZE = 32;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    
    // Create tileset texture
    if (!Background.texturesCreated) {
      this.createTilesetTexture();
      this.createDecorationTextures();
      Background.texturesCreated = true;
    }
    
    // Create tilemap
    this.createTilemap();
    
    // Create road
    this.road = scene.add.image(0, 0, 'roadTexture');
    this.road.setOrigin(0, 0.5);
    this.road.setPosition(130, 0);
    this.road.setDepth(-8);
    
    // Create decorations
    this.decorations = scene.add.group();
    this.createDecorations();
  }

  private createTilesetTexture(): void {
    const tileSize = Background.TILE_SIZE;
    const tilesPerRow = 4;
    const tilesPerCol = 4;
    const canvas = document.createElement('canvas');
    canvas.width = tileSize * tilesPerRow;
    canvas.height = tileSize * tilesPerCol;
    const ctx = canvas.getContext('2d')!;

    // All tiles use same base color for consistency
    const baseColor = '#5a9450';
    const slightLight = '#5c9652';
    const slightDark = '#589250';
    
    // Tile 0: Base grass (most common)
    this.drawGrassTile(ctx, 0, 0, tileSize, baseColor);
    
    // Tile 1: Very slightly lighter
    this.drawGrassTile(ctx, 1, 0, tileSize, slightLight);
    
    // Tile 2: Very slightly darker
    this.drawGrassTile(ctx, 2, 0, tileSize, slightDark);
    
    // Tile 3: Grass with tiny yellow flower
    this.drawGrassTile(ctx, 3, 0, tileSize, baseColor);
    this.drawTinyFlower(ctx, 3, 0, tileSize, '#ffeb3b');
    
    // Tile 4: Grass with white flower
    this.drawGrassTile(ctx, 0, 1, tileSize, baseColor);
    this.drawTinyFlower(ctx, 0, 1, tileSize, '#ffffff');
    
    // Tile 5: Grass with pink flower
    this.drawGrassTile(ctx, 1, 1, tileSize, baseColor);
    this.drawTinyFlower(ctx, 1, 1, tileSize, '#ffb6c1');
    
    // Tile 6: Grass with small stone
    this.drawGrassTile(ctx, 2, 1, tileSize, baseColor);
    this.drawSmallStone(ctx, 2, 1, tileSize);
    
    // Tile 7+: All base grass
    this.drawGrassTile(ctx, 3, 1, tileSize, baseColor);
    this.drawGrassTile(ctx, 0, 2, tileSize, baseColor);
    this.drawGrassTile(ctx, 1, 2, tileSize, slightLight);
    this.drawGrassTile(ctx, 2, 2, tileSize, slightDark);
    this.drawGrassTile(ctx, 3, 2, tileSize, baseColor);
    this.drawGrassTile(ctx, 0, 3, tileSize, baseColor);
    this.drawGrassTile(ctx, 1, 3, tileSize, baseColor);
    this.drawGrassTile(ctx, 2, 3, tileSize, baseColor);
    this.drawGrassTile(ctx, 3, 3, tileSize, baseColor);

    this.scene.textures.addCanvas('tileset', canvas);
    
    // Also create road texture
    this.createRoadTexture();
  }

  private drawGrassTile(ctx: CanvasRenderingContext2D, tileX: number, tileY: number, size: number, color: string): void {
    const x = tileX * size;
    const y = tileY * size;
    
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
    
    // Add subtle grass texture lines
    ctx.strokeStyle = this.adjustColor(color, -10);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.3;
    
    for (let i = 0; i < 3; i++) {
      const lx = x + 4 + Math.random() * (size - 8);
      const ly = y + size - 2;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + (Math.random() - 0.5) * 4, ly - 4 - Math.random() * 6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawTinyFlower(ctx: CanvasRenderingContext2D, tileX: number, tileY: number, size: number, color: string): void {
    const x = tileX * size + size / 2 + (Math.random() - 0.5) * 10;
    const y = tileY * size + size / 2 + (Math.random() - 0.5) * 10;
    
    // Stem
    ctx.fillStyle = '#4a8040';
    ctx.fillRect(x - 1, y, 2, 6);
    
    // Flower
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y - 1, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Center
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(x, y - 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSmallStone(ctx: CanvasRenderingContext2D, tileX: number, tileY: number, size: number): void {
    const x = tileX * size + size / 2;
    const y = tileY * size + size / 2 + 4;
    
    ctx.fillStyle = '#7a7a7a';
    ctx.beginPath();
    ctx.ellipse(x, y, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#9a9a9a';
    ctx.beginPath();
    ctx.ellipse(x - 1, y - 1, 2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private adjustColor(hex: string, amount: number): string {
    const num = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
    const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }

  private createRoadTexture(): void {
    const width = 2500;
    const height = 100;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // Road base
    ctx.fillStyle = '#a08870';
    ctx.fillRect(0, 10, width, 80);

    // Worn center
    ctx.fillStyle = 'rgba(200, 180, 150, 0.4)';
    ctx.fillRect(0, 35, width, 30);

    // Cart tracks
    ctx.fillStyle = 'rgba(100, 80, 60, 0.3)';
    ctx.fillRect(0, 38, width, 3);
    ctx.fillRect(0, 59, width, 3);

    // Edge grass
    for (let i = 0; i < 100; i++) {
      const x = Math.random() * width;
      ctx.fillStyle = '#4a8040';
      ctx.beginPath();
      ctx.arc(x, 8 + Math.random() * 8, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, 84 + Math.random() * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pebbles
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * width;
      const y = 20 + Math.random() * 60;
      ctx.fillStyle = Math.random() > 0.5 ? '#8a7a6a' : '#6a5a4a';
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + Math.random() * 3, 1 + Math.random() * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    this.scene.textures.addCanvas('roadTexture', canvas);
  }

  private createTilemap(): void {
    const mapWidth = Background.MAP_WIDTH;
    const mapHeight = Background.MAP_HEIGHT;
    const tileSize = Background.TILE_SIZE;

    // Create map data - array of tile indices
    const mapData: number[][] = [];
    
    for (let y = 0; y < mapHeight; y++) {
      const row: number[] = [];
      for (let x = 0; x < mapWidth; x++) {
        // Mostly base grass, sparse decorations
        const rand = Math.random();
        let tile: number;
        
        if (rand < 0.85) {
          // Base grass tiles (0, 7-15 are all base)
          tile = Math.random() < 0.7 ? 0 : (7 + Math.floor(Math.random() * 9));
        } else if (rand < 0.90) {
          tile = 1; // Slight light
        } else if (rand < 0.95) {
          tile = 2; // Slight dark
        } else if (rand < 0.97) {
          tile = 3; // Yellow flower
        } else if (rand < 0.98) {
          tile = 4; // White flower
        } else if (rand < 0.99) {
          tile = 5; // Pink flower
        } else {
          tile = 6; // Stone
        }
        
        row.push(tile);
      }
      mapData.push(row);
    }

    // Create the tilemap
    this.map = this.scene.make.tilemap({
      data: mapData,
      tileWidth: tileSize,
      tileHeight: tileSize
    });

    // Add tileset image
    const tileset = this.map.addTilesetImage('tileset', 'tileset', tileSize, tileSize, 0, 0);
    
    if (tileset) {
      // Create layer
      this.groundLayer = this.map.createLayer(0, tileset, 
        -mapWidth * tileSize / 2, 
        -mapHeight * tileSize / 2
      )!;
      this.groundLayer.setDepth(-10);
    }
  }

  private createDecorationTextures(): void {
    // Bush texture
    const bushCanvas = document.createElement('canvas');
    bushCanvas.width = 40;
    bushCanvas.height = 40;
    const bushCtx = bushCanvas.getContext('2d')!;
    
    bushCtx.fillStyle = 'rgba(50, 90, 40, 0.3)';
    bushCtx.beginPath();
    bushCtx.ellipse(22, 32, 14, 6, 0, 0, Math.PI * 2);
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

    // Rock texture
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

    // Tree texture
    const treeCanvas = document.createElement('canvas');
    treeCanvas.width = 80;
    treeCanvas.height = 100;
    const treeCtx = treeCanvas.getContext('2d')!;
    
    // Shadow
    treeCtx.fillStyle = 'rgba(30, 60, 30, 0.3)';
    treeCtx.beginPath();
    treeCtx.ellipse(50, 90, 25, 10, 0, 0, Math.PI * 2);
    treeCtx.fill();
    
    // Trunk
    treeCtx.fillStyle = '#5d4037';
    treeCtx.fillRect(35, 55, 10, 35);
    
    // Foliage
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
    
    // Highlights
    treeCtx.fillStyle = '#4caf50';
    treeCtx.beginPath();
    treeCtx.arc(35, 32, 14, 0, Math.PI * 2);
    treeCtx.fill();
    
    this.scene.textures.addCanvas('tree', treeCanvas);
  }

  private createDecorations(): void {
    // Sparse bushes
    for (let i = 0; i < 25; i++) {
      const x = Phaser.Math.Between(-1500, 1500);
      const y = Phaser.Math.Between(-1500, 1500);
      
      if (x > 100 && x < 2600 && Math.abs(y) < 80) continue;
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
      
      if (x > 100 && x < 2600 && Math.abs(y) < 80) continue;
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

  update(_playerX: number, _playerY: number): void {
    // Tilemap doesn't need position updates like TileSprite
  }
}

# Vibe Survivor

A Vampire Survivors-style game built with Phaser.js.

## Features

- **WASD Movement** - Move your character around the infinite arena
- **Auto-targeting Weapon** - Projectiles automatically fire at nearby enemies
- **Enemy Spawning** - Enemies spawn around you and chase you down
- **Increasing Difficulty** - More enemies spawn faster as time progresses
- **Score System** - Earn points for defeating enemies

## Local Development

### Prerequisites

- Node.js (v20 recommended)
- npm
- nvm (optional, for automatic Node version switching)

### Setup

1. Switch to the correct Node version (if using nvm):

```bash
nvm use
```

2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Controls

| Key | Action |
|-----|--------|
| W | Move Up |
| A | Move Left |
| S | Move Down |
| D | Move Right |

## Project Structure

```
├── index.html              # Entry point
├── package.json            # Dependencies
├── vite.config.js          # Vite configuration
└── src/
    ├── main.js             # Phaser game config
    ├── scenes/
    │   └── GameScene.js    # Main game scene
    ├── entities/
    │   ├── Player.js       # Player with WASD movement
    │   ├── Enemy.js        # Enemies that chase player
    │   └── Projectile.js   # Auto-fired projectiles
    └── systems/
        └── EnemySpawner.js # Enemy spawning system
```

## Tech Stack

- [Phaser 3](https://phaser.io/) - Game framework
- [Vite](https://vitejs.dev/) - Build tool and dev server

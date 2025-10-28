# Frostfall: Defense of the Town

A roguelike fantasy defense game inspired by Battle City, built with Phaser.js and Devvit for Reddit.

## 🎮 Game Overview

Defend your Town Centre (a glowing crystal) against waves of White Walkers as a powerful wizard. Each round features a randomly generated map with destructible terrain, creating unique tactical challenges.

## 🧙‍♂️ Core Gameplay

- **Wizard Character**: Move with WASD/Arrow keys, cast fireballs with SPACE
- **Town Defence**: Protect the golden Town Centre from White Walker attacks
- **Destructible Terrain**: Fireballs can destroy brown walls to create new paths
- **Wave Survival**: Survive increasingly difficult waves of enemies
- **Roguelike Elements**: Each round features a randomly generated map

## 🎯 Game Mechanics

### Movement & Combat

- Grid-based movement system inspired by Battle City
- Directional fireball casting that destroys walls and enemies
- Mana system with regeneration over time
- Health bars for all entities

### Map Generation

- Procedurally generated 20x20 grid maps
- Destructible walls (brown), water obstacles (blue), walkable terrain (dark gray)
- Town Centre always spawned in the center with protective clearing
- Guaranteed paths from map edges to center

### Enemy AI

- White Walkers spawn from map edges and move toward Town Centre
- Simple pathfinding AI that navigates around obstacles
- Increasing difficulty with each wave (more enemies, higher health, faster movement)

### Progression

- Score system based on enemies defeated and waves survived
- Wave-based progression with escalating challenge
- Power-up system (planned for future updates)

## 🎨 Visual Theme

- **Dark Fantasy**: Winter/ice theme with blue and silver color palette
- **Pixel Art Style**: Clean geometric shapes representing different elements
- **UI Elements**: Health/mana bars, wave counter, score display
- **Visual Effects**: Glowing Town Centre, flame effects on fireballs

## 🛠️ Technical Stack

- **Phaser.js 3.88**: 2D game engine with WebGL rendering
- **TypeScript**: Type-safe development with strict checking
- **Devvit**: Reddit's developer platform for web apps
- **Vite**: Fast build tool for client and server bundles

## 🚀 Development

```bash
# Install dependencies
npm install

# Development mode (runs client, server, and devvit)
npm run dev

# Build for production
npm run build

# Deploy to Reddit
npm run deploy
```

## 🎯 Game Controls

- **WASD / Arrow Keys**: Move wizard
- **SPACE**: Cast fireball in current direction
- **Click**: Navigate menus

## 🏆 Scoring

- **10 points** per White Walker defeated
- **100 × wave number** bonus for completing each wave
- Survive as long as possible to achieve high scores

## 🔮 Future Enhancements

- Power-up system between waves (damage boost, mana regen, health)
- Ice shard spell and ice barrier abilities
- Elite enemies with special abilities
- Leaderboard integration with Reddit usernames
- Sound effects and background music
- Additional map themes and tile types

---

_Defend the realm, wizard. The town's survival depends on you._

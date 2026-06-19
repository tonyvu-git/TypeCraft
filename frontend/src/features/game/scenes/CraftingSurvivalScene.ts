import Phaser from 'phaser';
import BaseTypingScene from './BaseTypingScene';
import { showFloatingText } from './SceneUtils';

// =============================================
//  DATA: Word lists & Crafting recipes
// =============================================

const WORD_LISTS = {
  easy: ['wood', 'stone', 'dirt', 'coal', 'sand', 'leaf', 'seed', 'iron', 'gold', 'bone'],
  medium: ['copper', 'silver', 'cobalt', 'bamboo', 'cactus', 'zombie', 'spider', 'shield', 'helmet', 'potion'],
  hard: ['diamond', 'emerald', 'obsidian', 'redstone', 'enchant', 'furnace', 'pickaxe', 'compass', 'lantern', 'beacon'],
};

interface CraftingRecipe {
  name: string;
  emoji: string;
  ingredients: string[];
  words: string[];
}

const RECIPES: CraftingRecipe[] = [
  { name: 'Pickaxe', emoji: '⛏️', ingredients: ['wood', 'stone'], words: ['wood', 'stone', 'craft'] },
  { name: 'Sword', emoji: '⚔️', ingredients: ['iron', 'wood'], words: ['iron', 'blade', 'sharp'] },
  { name: 'Shield', emoji: '🛡️', ingredients: ['iron', 'wood'], words: ['shield', 'guard', 'iron'] },
  { name: 'Potion', emoji: '🧪', ingredients: ['gold', 'leaf'], words: ['potion', 'brew', 'magic'] },
  { name: 'Armor', emoji: '🦺', ingredients: ['diamond', 'iron'], words: ['diamond', 'armor', 'protect'] },
];

interface Monster {
  emoji: string;
  hp: number;
  maxHp: number;
  word: string;
  typed: string;
  sprite: Phaser.GameObjects.Text;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  wordText: Phaser.GameObjects.Text;
  speed: number;
  x: number;
}

// =============================================
//  SCENE
// =============================================

export default class CraftingSurvivalScene extends BaseTypingScene {
  // Game state
  private phase: 'crafting' | 'survival' = 'crafting';
  private wave: number = 1;
  private playerHP: number = 100;
  private maxHP: number = 100;

  // Crafting
  private currentRecipe!: CraftingRecipe;
  private recipeIndex: number = 0;
  private craftWordIndex: number = 0;
  private craftCharIndex: number = 0;
  private craftedItems: string[] = [];

  // Survival
  private monsters: Monster[] = [];
  private activeMonster: Monster | null = null;
  private monsterTimer!: Phaser.Time.TimerEvent;
  private damageTimer!: Phaser.Time.TimerEvent;

  // UI elements
  private phaseText!: Phaser.GameObjects.Text;
  private wordDisplay!: Phaser.GameObjects.Text;
  private typedDisplay!: Phaser.GameObjects.Text;
  private hpBarBg!: Phaser.GameObjects.Graphics;
  private hpBarFill!: Phaser.GameObjects.Graphics;
  private hpText!: Phaser.GameObjects.Text;
  private recipeDisplay!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private inventoryText!: Phaser.GameObjects.Text;

  // Particles
  private particles!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super('CraftingSurvivalScene');
  }

  create() {
    super.create(); // BGM, stats reset, pecking handler, pause handler

    this.playerHP = 100;
    this.wave = 1;
    this.phase = 'crafting';
    this.craftWordIndex = 0;
    this.craftCharIndex = 0;
    this.recipeIndex = 0;
    this.craftedItems = [];
    this.monsters = [];
    this.activeMonster = null;

    // Background
    this.add.rectangle(400, 120, 800, 240, 0x1a1a2e);

    // Ground
    this.add.rectangle(400, 230, 800, 20, 0x2d5a27);
    this.add.rectangle(400, 238, 800, 8, 0x1e3d1a);

    // Phase indicator
    this.phaseText = this.add.text(10, 8, '', {
      fontSize: '16px', fontFamily: '"Press Start 2P", monospace',
      color: '#ffd700', stroke: '#000', strokeThickness: 3,
    }).setDepth(5);

    // Wave indicator
    this.waveText = this.add.text(790, 8, '', {
      fontSize: '14px', fontFamily: '"Press Start 2P", monospace',
      color: '#aaa', stroke: '#000', strokeThickness: 3,
    }).setOrigin(1, 0).setDepth(5);

    // HP Bar
    this.hpBarBg = this.add.graphics().setDepth(5);
    this.hpBarFill = this.add.graphics().setDepth(5);
    this.hpText = this.add.text(10, 218, '', {
      fontSize: '14px', fontFamily: '"VT323", monospace',
      color: '#fff', stroke: '#000', strokeThickness: 2,
    }).setDepth(6);

    // Word display
    this.wordDisplay = this.add.text(400, 90, '', {
      fontSize: '36px', fontFamily: '"Press Start 2P", monospace',
      color: '#666', stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(5);

    this.typedDisplay = this.add.text(400, 90, '', {
      fontSize: '36px', fontFamily: '"Press Start 2P", monospace',
      color: '#50c878', stroke: '#000', strokeThickness: 4,
    }).setOrigin(0, 0.5).setDepth(6);

    // Recipe display
    this.recipeDisplay = this.add.text(400, 40, '', {
      fontSize: '18px', fontFamily: '"VT323", monospace', color: '#ddd',
    }).setOrigin(0.5).setDepth(5);

    // Inventory display
    this.inventoryText = this.add.text(400, 22, '', {
      fontSize: '16px', fontFamily: '"VT323", monospace', color: '#aaa',
    }).setOrigin(0.5).setDepth(5);

    // Particles
    this.particles = this.add.particles(400, 120, undefined, {
      speed: { min: 50, max: 150 },
      scale: { start: 0.5, end: 0 },
      lifespan: 600, quantity: 0, tint: 0xffd700, emitting: false,
    });

    // Keyboard Input
    this.input.keyboard?.on('keydown', this.handleInput, this);

    // Start crafting phase after countdown
    this.currentRecipe = RECIPES[this.recipeIndex % RECIPES.length];
    this.showCountdown(() => {
      this.startCraftingPhase();
    });
  }

  // =============================================
  //  PECKING WARNING — Survival specific
  // =============================================

  protected onPeckingWarning() {
    this.cameras.main.shake(200, 0.02);
    this.cameras.main.flash(150, 100, 0, 0, false);
    showFloatingText(this, 400, 170, '🧟 MỔ CÒ! Quái vật đến gần!', 0xff4444);

    if (this.phase === 'survival') {
      for (const monster of this.monsters) {
        monster.speed += 0.1;
      }
    }
  }

  shutdown() {
    super.shutdown();
    this.monsterTimer?.destroy();
    this.damageTimer?.destroy();
  }

  // =============================================
  //  CRAFTING PHASE
  // =============================================

  private startCraftingPhase() {
    this.phase = 'crafting';
    this.craftWordIndex = 0;
    this.craftCharIndex = 0;
    this.currentRecipe = RECIPES[this.recipeIndex % RECIPES.length];

    this.phaseText.setText(`🔨 CRAFTING: ${this.currentRecipe.emoji} ${this.currentRecipe.name}`);
    this.waveText.setText(`Wave ${this.wave} tiếp theo...`);
    this.recipeDisplay.setText(
      `Công thức: ${this.currentRecipe.ingredients.join(' + ')} → ${this.currentRecipe.emoji}`
    );
    this.inventoryText.setText(`Đã chế: ${this.craftedItems.map(e => e).join(' ') || '(trống)'}`);

    this.updateCraftDisplay();
    this.updateHP();
  }

  private updateCraftDisplay() {
    const word = this.currentRecipe.words[this.craftWordIndex];
    const typed = word.substring(0, this.craftCharIndex);
    const remaining = word.substring(this.craftCharIndex);

    this.wordDisplay.setText(remaining);
    this.typedDisplay.setText(typed);

    const fullWidth = this.wordDisplay.width + this.typedDisplay.width;
    const startX = 400 - fullWidth / 2;
    this.typedDisplay.setPosition(startX, 90);
    this.wordDisplay.setPosition(startX + this.typedDisplay.width, 90).setOrigin(0, 0.5);

    const progress = `Từ ${this.craftWordIndex + 1}/${this.currentRecipe.words.length}`;
    this.recipeDisplay.setText(
      `${this.currentRecipe.emoji} ${this.currentRecipe.ingredients.join(' + ')}  |  ${progress}`
    );

    if (remaining.length > 0) {
      this.game.events.emit('target_changed', remaining[0].toUpperCase());
    }
  }

  private handleCraftInput(key: string) {
    const word = this.currentRecipe.words[this.craftWordIndex];
    const expected = word[this.craftCharIndex];

    if (key === expected) {
      this.sound.play('hit', { volume: 0.5 });
      this.craftCharIndex++;
      this.recordCorrectKey(key, 10);
      this.events.emit('stats_update', {keyFrequencies: this.keystrokeDynamics.keyFrequencies});

      if (this.craftCharIndex >= word.length) {
        this.sound.play('break', { volume: 0.6 });
        this.craftWordIndex++;
        this.craftCharIndex = 0;

        showFloatingText(this, 400, 130, '✅ ' + word.toUpperCase(), 0x50c878);
        this.particles.setParticleTint(0x50c878);
        this.particles.explode(10, 400, 90);

        if (this.craftWordIndex >= this.currentRecipe.words.length) {
          this.completeCraft();
          return;
        }
      }
      this.updateCraftDisplay();
    } else {
      this.sound.play('miss', { volume: 0.5 });
      this.recordWrongKey();
      this.cameras.main.shake(80, 0.01);
      showFloatingText(this, 400, 130, 'MISS!', 0xff4444);
    }
  }

  private completeCraft() {
    this.sound.play('levelup', { volume: 0.8 });
    this.craftedItems.push(this.currentRecipe.emoji);
    this.recipeIndex++;
    this.score += 100;

    showFloatingText(this, 400, 60, `${this.currentRecipe.emoji} ${this.currentRecipe.name} CRAFTED!`, 0xffd700);
    this.particles.setParticleTint(0xffd700);
    this.particles.explode(25, 400, 90);
    this.cameras.main.flash(200, 255, 215, 0, false);

    this.inventoryText.setText(`Đã chế: ${this.craftedItems.join(' ')}`);

    this.time.delayedCall(1000, () => {
      this.startSurvivalPhase();
    });
  }

  // =============================================
  //  SURVIVAL PHASE
  // =============================================

  private startSurvivalPhase() {
    this.phase = 'survival';
    this.phaseText.setText(`⚔️ WAVE ${this.wave} — SURVIVAL!`);
    this.waveText.setText(`❤️ HP: ${this.playerHP}`);
    this.recipeDisplay.setText('Gõ từ trên quái vật để tấn công!');
    this.wordDisplay.setText('');
    this.typedDisplay.setText('');

    const monsterCount = 2 + this.wave;
    let spawned = 0;
    this.monsterTimer = this.time.addEvent({
      delay: 1500,
      callback: () => {
        if (spawned < monsterCount) {
          this.spawnMonster();
          spawned++;
        }
        if (spawned >= monsterCount && this.monsters.length === 0) {
          this.monsterTimer.destroy();
        }
      },
      loop: true,
    });

    this.damageTimer = this.time.addEvent({
      delay: 2000,
      callback: () => this.tickMonsterDamage(),
      loop: true,
    });
  }

  private getMonsterEmoji(): string {
    const emojis = ['🧟', '💀', '🕷️', '👻', '🐲'];
    return emojis[Math.floor(Math.random() * emojis.length)];
  }

  private getMonsterWord(): string {
    const difficulty = this.wave <= 2 ? 'easy' : this.wave <= 4 ? 'medium' : 'hard';
    const list = WORD_LISTS[difficulty];
    return list[Math.floor(Math.random() * list.length)];
  }

  private spawnMonster() {
    const word = this.getMonsterWord();
    const emoji = this.getMonsterEmoji();
    const y = Phaser.Math.Between(100, 200);
    const x = 780;

    const sprite = this.add.text(x, y, emoji, {
      fontSize: '36px',
    }).setOrigin(0.5).setDepth(3);

    const wordText = this.add.text(x, y - 28, word, {
      fontSize: '18px', fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(4);

    // HP bar using Rectangles (no per-frame redraw needed)
    const barW = 40;
    const barH = 4;
    const hpBarBg = this.add.rectangle(x, y + 22, barW, barH, 0x333333).setDepth(4);
    const hpBarFill = this.add.rectangle(x, y + 22, barW, barH, 0x50c878).setOrigin(0, 0.5).setDepth(4);
    hpBarFill.setX(x - barW / 2);

    const monster: Monster = {
      emoji, hp: word.length, maxHp: word.length,
      word, typed: '',
      sprite, hpBarBg, hpBarFill, wordText,
      speed: 0.3 + this.wave * 0.05,
      x,
    };

    this.monsters.push(monster);

    if (!this.activeMonster) {
      this.setActiveMonster(monster);
    }
  }

  private setActiveMonster(monster: Monster) {
    if (this.activeMonster) {
      this.activeMonster.wordText.setColor('#ffffff');
    }
    this.activeMonster = monster;
    monster.wordText.setColor('#ffd700');
    this.updateSurvivalDisplay();
  }

  private updateSurvivalDisplay() {
    if (!this.activeMonster) {
      this.wordDisplay.setText('');
      this.typedDisplay.setText('');
      return;
    }

    const typed = this.activeMonster.typed;
    const remaining = this.activeMonster.word.substring(typed.length);

    this.typedDisplay.setText(typed);
    this.wordDisplay.setText(remaining);

    const fullWidth = this.wordDisplay.width + this.typedDisplay.width;
    const startX = 400 - fullWidth / 2;
    this.typedDisplay.setPosition(startX, 90);
    this.wordDisplay.setPosition(startX + this.typedDisplay.width, 90).setOrigin(0, 0.5);

    if (remaining.length > 0) {
      this.game.events.emit('target_changed', remaining[0].toUpperCase());
    }
  }

  private drawMonsterHP(monster: Monster) {
    const pct = monster.hp / monster.maxHp;
    const barW = 40;
    const color = pct > 0.5 ? 0x50c878 : pct > 0.25 ? 0xffd700 : 0xff4444;
    monster.hpBarFill.setDisplaySize(barW * pct, 4);
    monster.hpBarFill.setFillStyle(color);
  }

  private handleSurvivalInput(key: string) {
    if (!this.activeMonster) {
      const match = this.monsters.find(m => m.word[0] === key && m.typed === '');
      if (match) {
        this.setActiveMonster(match);
        this.handleSurvivalInput(key);
      }
      return;
    }

    const expected = this.activeMonster.word[this.activeMonster.typed.length];

    if (key === expected) {
      this.sound.play('hit', { volume: 0.5 });
      this.activeMonster.typed += key;
      this.activeMonster.hp--;
      this.recordCorrectKey(key, 15);

      this.activeMonster.wordText.setText(
        this.activeMonster.word.substring(this.activeMonster.typed.length)
      );

      this.drawMonsterHP(this.activeMonster);
      this.updateSurvivalDisplay();

      this.particles.setParticleTint(0xff6600);
      this.particles.explode(5, this.activeMonster.sprite.x, this.activeMonster.sprite.y);

      if (this.activeMonster.hp <= 0) {
        this.killMonster(this.activeMonster);
      }
    } else {
      this.sound.play('miss', { volume: 0.5 });
      this.recordWrongKey();
      this.cameras.main.shake(80, 0.01);
      showFloatingText(this, 400, 130, 'MISS!', 0xff4444);
    }
  }

  private killMonster(monster: Monster) {
    this.sound.play('break', { volume: 0.6 });
    this.score += 50;
    showFloatingText(this, 400, monster.sprite.y - 20, `💥 +50`, 0xffd700);

    this.tweens.add({
      targets: [monster.sprite, monster.wordText],
      alpha: 0, scale: 1.5, duration: 300,
      onComplete: () => {
        monster.sprite.destroy();
        monster.wordText.destroy();
        monster.hpBarBg.destroy();
        monster.hpBarFill.destroy();
      }
    });

    this.monsters = this.monsters.filter(m => m !== monster);

    this.activeMonster = null;
    if (this.monsters.length > 0) {
      this.setActiveMonster(this.monsters[0]);
    } else {
      this.updateSurvivalDisplay();
      this.checkWaveComplete();
    }
  }

  private tickMonsterDamage() {
    if (this.phase !== 'survival') return;
    for (const monster of this.monsters) {
      if (monster.x <= 80) {
        const dmg = 5 + this.wave * 2;
        this.playerHP = Math.max(0, this.playerHP - dmg);
        this.cameras.main.flash(100, 100, 0, 0, false);
        showFloatingText(this, 400, 200, `-${dmg} HP`, 0xff4444);
        this.updateHP();

        if (this.playerHP <= 0) {
          this.gameOver();
          return;
        }
      }
    }
  }

  private checkWaveComplete() {
    this.time.delayedCall(500, () => {
      if (this.monsters.length === 0 && this.phase === 'survival') {
        this.sound.play('levelup', { volume: 0.8 });
        this.monsterTimer?.destroy();
        this.damageTimer?.destroy();

        this.wave++;
        showFloatingText(this, 400, 80, `🎉 WAVE ${this.wave - 1} COMPLETE!`, 0x50c878);
        this.cameras.main.flash(300, 0, 100, 0, false);

        this.playerHP = Math.min(this.maxHP, this.playerHP + 20);
        this.updateHP();

        this.time.delayedCall(1500, () => {
          this.startCraftingPhase();
        });
      }
    });
  }

  // =============================================
  //  GAME OVER
  // =============================================

  private gameOver() {
    this.inputEnabled = false;
    this.monsterTimer?.destroy();
    this.damageTimer?.destroy();

    for (const m of this.monsters) {
      m.sprite.destroy();
      m.wordText.destroy();
      m.hpBarBg.destroy();
      m.hpBarFill.destroy();
    }
    this.monsters = [];

    this.showWinOverlay('💀 GAME OVER', `Wave: ${this.wave}  |  Crafted: ${this.craftedItems.join(' ') || 'none'}`, 0xff4444);
    this.emitLevelComplete();
  }

  // =============================================
  //  SHARED
  // =============================================

  private handleInput(event: KeyboardEvent) {
    if (!this.inputEnabled) return;
    if (event.repeat) return; // Prevent holding down a key
    if (event.key.length !== 1) return;

    const key = event.key.toLowerCase();

    if (this.phase === 'crafting') {
      this.handleCraftInput(key);
    } else {
      this.handleSurvivalInput(key);
    }

    this.updateHUD();
  }

  update() {
    if (this.phase === 'survival') {
      for (const monster of this.monsters) {
        monster.x -= monster.speed;
        monster.sprite.setX(monster.x);
        monster.wordText.setX(monster.x);
        // HP bars follow monster position (no redraw needed)
        monster.hpBarBg.setX(monster.x);
        monster.hpBarFill.setX(monster.x - 20);
      }
    }
  }

  private updateHP() {
    this.hpBarBg.clear();
    this.hpBarFill.clear();

    const bx = 10, by = 226, bw = 120, bh = 10;
    this.hpBarBg.fillStyle(0x333333, 1);
    this.hpBarBg.fillRect(bx, by, bw, bh);

    const pct = this.playerHP / this.maxHP;
    const color = pct > 0.5 ? 0x50c878 : pct > 0.25 ? 0xffd700 : 0xff4444;
    this.hpBarFill.fillStyle(color, 1);
    this.hpBarFill.fillRect(bx, by, bw * pct, bh);

    this.hpText.setText(`❤️ ${this.playerHP}/${this.maxHP}`);
    this.waveText.setText(`Wave ${this.wave}`);
  }
}

import Phaser from 'phaser';
import BaseTypingScene from './BaseTypingScene';
import { showFloatingText } from './SceneUtils';

// =============================================
//  DATA: Sentences & Building Themes
// =============================================

const SENTENCE_SETS = {
  easy: [
    'The quick brown fox jumps over the lazy dog.',
    'A journey of a thousand miles begins with a single step.',
    'All that glitters is not gold.',
    'Practice makes perfect every single day.',
    'She sells seashells by the seashore.',
    'The early bird catches the worm.',
    'Every cloud has a silver lining.',
    'Actions speak louder than words.',
  ],
  medium: [
    'The old castle stood tall against the crimson sunset, its towers reaching for the sky.',
    'Building a strong foundation requires patience, dedication, and careful planning.',
    'The architect designed a magnificent structure with elegant arches and sturdy pillars.',
    'Workers carried bricks and mortar up the winding staircase to the highest floor.',
    'From the rooftop, you could see the entire village surrounded by green fields.',
    'The king ordered the construction of a great wall to protect his kingdom.',
  ],
  hard: [
    'In the heart of the enchanted forest, a mysterious tower emerged from the morning mist, its walls covered in ancient runes.',
    'The master builder carefully placed each stone, knowing that a single mistake could compromise the entire structure.',
    'Legends spoke of a magnificent palace hidden beneath the mountains, built by dwarves with unmatched craftsmanship.',
    'The villagers worked together from dawn until dusk, transforming a barren field into a thriving marketplace.',
    'Architecture is the thoughtful making of space; it is the creating of a world that would not otherwise exist.',
  ],
};

interface BuildingTheme {
  name: string;
  emoji: string;
  parts: string[];
  partsNeeded: number;
}

const BUILDING_THEMES: BuildingTheme[] = [
  {
    name: 'House', emoji: '🏠',
    parts: ['🧱', '🧱', '🪵', '🪟', '🚪', '🏠'],
    partsNeeded: 6,
  },
  {
    name: 'Castle', emoji: '🏰',
    parts: ['🧱', '🧱', '🧱', '⛪', '🗼', '🗼', '🏰', '🏴'],
    partsNeeded: 8,
  },
  {
    name: 'Village', emoji: '🏘️',
    parts: ['🏠', '🏡', '🏪', '⛪', '🌳', '🌳', '🏘️', '🗺️', '🎪', '🏟️'],
    partsNeeded: 10,
  },
];

// =============================================
//  SCENE
// =============================================

export default class BuilderScene extends BaseTypingScene {
  // Game state
  private currentSentence: string = '';
  private typedIndex: number = 0;
  private sentenceQueue: string[] = [];
  private sentenceIndex: number = 0;

  // Building
  private themeIndex: number = 0;
  private currentTheme!: BuildingTheme;
  private partsBuilt: number = 0;
  private buildingDamage: number = 0;
  private maxDamage: number = 10;

  // UI
  private sentenceDisplay!: Phaser.GameObjects.Text;
  private typedDisplay!: Phaser.GameObjects.Text;
  private phaseText!: Phaser.GameObjects.Text;
  private progressText!: Phaser.GameObjects.Text;
  private buildingArea!: Phaser.GameObjects.Text;
  private damageBarBg!: Phaser.GameObjects.Graphics;
  private damageBarFill!: Phaser.GameObjects.Graphics;
  private damageText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;

  private consecutiveErrors: number = 0;

  constructor() {
    super('BuilderScene');
  }

  create() {
    super.create(); // BGM, stats reset, pecking handler, pause handler

    this.themeIndex = 0;
    this.partsBuilt = 0;
    this.buildingDamage = 0;
    this.consecutiveErrors = 0;

    // Background
    this.add.rectangle(400, 120, 800, 240, 0x1a1a2e);

    // Ground line
    this.add.rectangle(400, 228, 800, 24, 0x3d2b1f);
    this.add.rectangle(400, 236, 800, 8, 0x2a1d12);

    // Phase / Theme indicator
    this.phaseText = this.add.text(10, 6, '', {
      fontSize: '12px', fontFamily: '"Press Start 2P", monospace',
      color: '#ffd700', stroke: '#000', strokeThickness: 3,
    }).setDepth(5);

    // Progress
    this.progressText = this.add.text(790, 6, '', {
      fontSize: '10px', fontFamily: '"Press Start 2P", monospace',
      color: '#aaa', stroke: '#000', strokeThickness: 3,
    }).setOrigin(1, 0).setDepth(5);

    // Building area
    this.buildingArea = this.add.text(60, 180, '', {
      fontSize: '28px', align: 'center',
    }).setOrigin(0.5, 1).setDepth(3);

    // Instruction label
    this.add.text(400, 24, '⌨️ TYPE THE SENTENCE:', {
      fontSize: '14px', fontFamily: '"Press Start 2P", monospace',
      color: '#ffd700', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(5);

    // Sentence background panel
    const sentenceBg = this.add.graphics().setDepth(4);
    sentenceBg.fillStyle(0x111122, 0.85);
    sentenceBg.fillRoundedRect(40, 38, 720, 90, 8);
    sentenceBg.lineStyle(2, 0x5555aa, 0.6);
    sentenceBg.strokeRoundedRect(40, 38, 720, 90, 8);

    // Sentence display — untyped portion
    this.sentenceDisplay = this.add.text(55, 48, '', {
      fontSize: '24px', fontFamily: '"VT323", monospace',
      color: '#888899', wordWrap: { width: 690 },
    }).setDepth(5);

    // Typed overlay — green portion
    this.typedDisplay = this.add.text(55, 48, '', {
      fontSize: '24px', fontFamily: '"VT323", monospace',
      color: '#50c878', wordWrap: { width: 690 },
    }).setDepth(6);

    // Damage bar
    this.damageBarBg = this.add.graphics().setDepth(5);
    this.damageBarFill = this.add.graphics().setDepth(5);
    this.damageText = this.add.text(10, 210, '', {
      fontSize: '14px', fontFamily: '"VT323", monospace',
      color: '#fff', stroke: '#000', strokeThickness: 2,
    }).setDepth(6);

    // Hint
    this.hintText = this.add.text(400, 140, '', {
      fontSize: '18px', fontFamily: '"VT323", monospace', color: '#aaa',
    }).setOrigin(0.5).setDepth(5);

    // Keyboard Input
    this.input.keyboard?.on('keydown', this.handleInput, this);

    // Start first building after countdown
    this.currentTheme = BUILDING_THEMES[this.themeIndex];
    this.showCountdown(() => {
      this.startBuilding();
    });
  }

  // =============================================
  //  PECKING WARNING — Builder specific
  // =============================================

  protected onPeckingWarning() {
    this.cameras.main.shake(200, 0.02);
    this.cameras.main.flash(150, 100, 0, 0, false);
    showFloatingText(this, 400, 155, '🏗️ MỔ CÒ! Công trình lung lay!', 0xff4444);

    this.buildingDamage++;
    this.updateDamageBar();
    this.updateBuildingVisual();
  }

  // =============================================
  //  BUILDING FLOW
  // =============================================

  private startBuilding() {
    this.currentTheme = BUILDING_THEMES[this.themeIndex % BUILDING_THEMES.length];
    this.partsBuilt = 0;
    this.buildingDamage = 0;
    this.consecutiveErrors = 0;

    const difficulty = this.themeIndex === 0 ? 'easy' : this.themeIndex === 1 ? 'medium' : 'hard';
    const pool = [...SENTENCE_SETS[difficulty]];
    this.sentenceQueue = [];
    for (let i = 0; i < this.currentTheme.partsNeeded; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      this.sentenceQueue.push(pool[idx]);
    }
    this.sentenceIndex = 0;

    this.phaseText.setText(`🏗️ Building: ${this.currentTheme.emoji} ${this.currentTheme.name}`);
    this.updateBuildingVisual();
    this.loadNextSentence();
  }

  private loadNextSentence() {
    if (this.sentenceIndex >= this.sentenceQueue.length) {
      this.completeBuilding();
      return;
    }

    this.currentSentence = this.sentenceQueue[this.sentenceIndex];
    this.typedIndex = 0;
    this.updateSentenceDisplay();
    this.updateProgress();
    this.updateDamageBar();
  }

  private updateSentenceDisplay() {
    const typed = this.currentSentence.substring(0, this.typedIndex);
    const remaining = this.currentSentence.substring(this.typedIndex);

    this.sentenceDisplay.setText(this.currentSentence);
    this.typedDisplay.setText(typed);

    if (remaining.length > 0) {
      const nextChar = remaining[0];
      if (nextChar === ' ') {
        this.game.events.emit('target_changed', 'SPACE');
      } else {
        this.game.events.emit('target_changed', nextChar.toUpperCase());
      }
    }
  }

  private updateBuildingVisual() {
    let visual = '';
    for (let i = 0; i < this.partsBuilt && i < this.currentTheme.parts.length; i++) {
      visual += this.currentTheme.parts[i];
    }
    for (let i = this.partsBuilt; i < this.currentTheme.parts.length; i++) {
      visual += '⬜';
    }
    this.buildingArea.setText(visual);

    if (this.buildingDamage > this.maxDamage * 0.5) {
      this.buildingArea.setTint(0xff8888);
    } else {
      this.buildingArea.clearTint();
    }
  }

  private updateProgress() {
    this.progressText.setText(
      `Part ${this.partsBuilt}/${this.currentTheme.partsNeeded}  |  Building ${this.themeIndex + 1}`
    );
    this.hintText.setText(
      `Sentence ${this.sentenceIndex + 1}/${this.sentenceQueue.length}`
    );
  }

  private updateDamageBar() {
    this.damageBarBg.clear();
    this.damageBarFill.clear();

    const bx = 10, by = 224, bw = 120, bh = 8;
    this.damageBarBg.fillStyle(0x333333, 1);
    this.damageBarBg.fillRect(bx, by, bw, bh);

    const pct = this.buildingDamage / this.maxDamage;
    const color = pct < 0.4 ? 0x50c878 : pct < 0.7 ? 0xffd700 : 0xff4444;
    this.damageBarFill.fillStyle(color, 1);
    this.damageBarFill.fillRect(bx, by, bw * pct, bh);

    this.damageText.setText(`🔨 Damage: ${this.buildingDamage}/${this.maxDamage}`);
  }

  // =============================================
  //  INPUT
  // =============================================

  private handleInput(event: KeyboardEvent) {
    if (!this.inputEnabled) return;
    if (event.repeat) return; // Prevent holding down a key
    if (event.key.length !== 1 && event.key !== ' ') return;

    const expected = this.currentSentence[this.typedIndex];
    const key = event.key;

    if (key === expected) {
      this.sound.play('hit', { volume: 0.5 });
      this.typedIndex++;
      this.consecutiveErrors = 0;
      this.recordCorrectKey(key, 10);

      if (this.typedIndex >= this.currentSentence.length) {
        this.completeSentence();
      } else {
        this.updateSentenceDisplay();
      }
    } else {
      this.sound.play('miss', { volume: 0.5 });
      this.recordWrongKey();
      this.consecutiveErrors++;
      this.buildingDamage++;

      this.cameras.main.shake(60, 0.008);
      showFloatingText(this, 400, 120, 'MISS!', 0xff4444);

      if (this.consecutiveErrors >= 3) {
        this.buildingDamage += 2;
        showFloatingText(this, 400, 150, '💥 CRACK!', 0xff6600);
        this.cameras.main.shake(120, 0.015);
        this.consecutiveErrors = 0;
      }

      this.updateDamageBar();
      this.updateBuildingVisual();

      if (this.buildingDamage >= this.maxDamage) {
        this.buildingDestroyed();
      }
    }

    this.updateHUD();
  }

  private completeSentence() {
    this.sound.play('break', { volume: 0.6 });
    this.partsBuilt++;
    this.sentenceIndex++;
    this.score += 100;

    const partEmoji = this.currentTheme.parts[Math.min(this.partsBuilt - 1, this.currentTheme.parts.length - 1)];
    showFloatingText(this, 400, 60, `${partEmoji} +100`, 0x50c878);

    this.cameras.main.flash(150, 0, 100, 0, false);
    this.updateBuildingVisual();

    this.inputEnabled = false;
    this.time.delayedCall(600, () => {
      this.inputEnabled = true;
      this.loadNextSentence();
    });
  }

  private completeBuilding() {
    this.sound.play('levelup', { volume: 0.8 });
    this.score += 500;
    this.inputEnabled = false;

    showFloatingText(this, 400, 50, `${this.currentTheme.emoji} ${this.currentTheme.name} COMPLETE! +500`, 0xffd700);
    this.cameras.main.flash(400, 255, 215, 0, false);

    this.themeIndex++;

    this.emitLevelComplete();

    if (this.themeIndex >= BUILDING_THEMES.length) {
      this.time.delayedCall(1000, () => this.showVictory());
    } else {
      this.time.delayedCall(1500, () => {
        this.inputEnabled = true;
        this.maxDamage += 3;
        this.startBuilding();
      });
    }
  }

  private buildingDestroyed() {
    this.inputEnabled = false;

    showFloatingText(this, 400, 80, '💥 BUILDING DESTROYED!', 0xff4444);
    this.cameras.main.shake(300, 0.03);
    this.buildingArea.setText('🔥💥🔥');

    this.score = Math.max(0, this.score - 200);

    this.time.delayedCall(2000, () => {
      this.inputEnabled = true;
      this.buildingDamage = 0;
      this.partsBuilt = Math.max(0, this.partsBuilt - 2);
      this.sentenceIndex = this.partsBuilt;
      this.updateBuildingVisual();
      this.updateDamageBar();
      this.loadNextSentence();
      showFloatingText(this, 400, 100, '🔧 Rebuilding...', 0xffd700);
    });
  }

  // =============================================
  //  VICTORY
  // =============================================

  private showVictory() {
    const builtList = BUILDING_THEMES.map(t => t.emoji).join(' ');
    this.showWinOverlay('🏗️ ALL BUILDINGS COMPLETE!', builtList);
  }
}

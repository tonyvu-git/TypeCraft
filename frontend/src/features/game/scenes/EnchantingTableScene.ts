import Phaser from 'phaser';
import BaseTypingScene from './BaseTypingScene';
import { showFloatingText } from './SceneUtils';
import { TelexEngine } from '../engine/TelexEngine';
import type { TelexAnalytics } from '../engine/TelexEngine';

export default class EnchantingTableScene extends BaseTypingScene {
  // Game state
  private lessonData: any;
  private currentItemIndex: number = 0;
  private currentSpellIndex: number = 0;
  
  private currentItem: any = null;
  private currentSpells: any[] = [];
  private engine!: TelexEngine;
  
  // UI
  private itemNameText!: Phaser.GameObjects.Text;
  private spellingTargetText!: Phaser.GameObjects.Text;
  private displayWordText!: Phaser.GameObjects.Text;
  private spellProgressText!: Phaser.GameObjects.Text;

  // Analytics
  private totalTelexAnalytics: TelexAnalytics = { misplacedTones: 0, confusionMap: {} };

  constructor() {
    super('EnchantingTableScene');
  }

  create() {
    super.create(); // BGM, stats reset, pecking handler, pause handler

    this.currentItemIndex = 0;
    this.currentSpellIndex = 0;
    this.totalTelexAnalytics = { misplacedTones: 0, confusionMap: {} };

    // Background - Dark purple magical theme
    this.add.rectangle(400, 120, 800, 240, 0x1a0f2e);
    
    // Bookshelves in background
    this.add.text(100, 150, '📚 \n📚', { fontSize: '32px' }).setAlpha(0.5);
    this.add.text(700, 150, '📚 \n📚', { fontSize: '32px' }).setAlpha(0.5);

    // Enchanting Table
    this.add.rectangle(400, 220, 120, 40, 0x3d2b1f);
    this.add.rectangle(400, 200, 140, 10, 0x2a1d12);
    this.add.rectangle(400, 190, 80, 10, 0x8a2be2).setAlpha(0.8);
    this.add.text(400, 175, '📖', { fontSize: '48px' }).setOrigin(0.5).setDepth(3);

    // UI Texts
    this.itemNameText = this.add.text(400, 20, '', {
      fontSize: '12px', fontFamily: '"Press Start 2P", monospace',
      color: '#ffd700', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(5);

    this.spellProgressText = this.add.text(400, 45, '', {
      fontSize: '16px', fontFamily: '"VT323", monospace', color: '#aaa',
    }).setOrigin(0.5).setDepth(5);

    this.spellingTargetText = this.add.text(400, 80, '', {
      fontSize: '26px', fontFamily: '"VT323", monospace',
      color: '#fff', stroke: '#000', strokeThickness: 3, letterSpacing: 2,
    }).setOrigin(0.5).setDepth(5);

    this.displayWordText = this.add.text(400, 135, '', {
      fontSize: '64px', fontFamily: '"VT323", monospace',
      color: '#e066ff', stroke: '#000', strokeThickness: 4,
      shadow: { blur: 15, color: '#a020f0', fill: true },
    }).setOrigin(0.5).setDepth(6);

    // Keyboard Input
    this.input.keyboard?.on('keydown', this.handleInput, this);

    // Load data
    this.lessonData = this.registry.get('lessonData');
    if (!this.lessonData || !this.lessonData.items_to_enchant) {
      console.warn("No lesson data found, using fallback");
      this.lessonData = {
        items_to_enchant: [
          {
            display_name: "Kiếm Gỗ",
            spells: [
              { word: "Táo", sequence: "t a o s" },
              { word: "Cúp", sequence: "c u p s" }
            ]
          }
        ]
      };
    }

    // Countdown then start
    this.showCountdown(() => {
      this.startItem();
    });
  }

  // =============================================
  //  PECKING WARNING — Enchanting specific
  // =============================================

  protected onPeckingWarning() {
    this.cameras.main.shake(200, 0.02);
    this.cameras.main.flash(150, 100, 0, 0, false);
    showFloatingText(this, 400, 120, '🏗️ MỔ CÒ!', 0xff4444);
  }

  // =============================================
  //  ENCHANTING FLOW
  // =============================================

  private static readonly SPELLS_PER_ITEM = 5;

  /** Fisher-Yates shuffle (in-place) */
  private shuffleArray<T>(arr: T[]): T[] {
    const a = [...arr]; // copy so we don't mutate seed data
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  private startItem() {
    if (this.currentItemIndex >= this.lessonData.items_to_enchant.length) {
      this.completeLevel();
      return;
    }

    this.currentItem = this.lessonData.items_to_enchant[this.currentItemIndex];
    // Shuffle all spells and pick a subset to keep game length consistent
    const allSpells = this.currentItem.spells;
    const shuffled = this.shuffleArray(allSpells);
    this.currentSpells = shuffled.slice(0, EnchantingTableScene.SPELLS_PER_ITEM);
    this.currentSpellIndex = 0;

    this.itemNameText.setText(`✨ Enchanting: ${this.currentItem.display_name} ✨`);
    this.loadNextSpell();
  }

  private loadNextSpell() {
    if (this.currentSpellIndex >= this.currentSpells.length) {
      this.sound.play('levelup', { volume: 0.6 });
      showFloatingText(this, 400, 80, `ENCHANTED!`, 0xffd700);
      this.cameras.main.flash(300, 138, 43, 226, false);
      this.currentItemIndex++;
      
      this.inputEnabled = false;
      this.time.delayedCall(1500, () => {
        this.inputEnabled = true;
        this.startItem();
      });
      return;
    }

    const spell = this.currentSpells[this.currentSpellIndex];
    this.engine = new TelexEngine(spell.word, spell.sequence);
    
    this.updateDisplay();
  }

  private updateDisplay() {
    this.displayWordText.setText(this.engine.getDisplayWord());
    
    const seq = this.engine.targetSequence;
    const curr = this.engine.currentIndex;
    
    let targetDisplay = '';
    for (let i = 0; i < seq.length; i++) {
      if (i < curr) {
        // already typed
      } else if (i === curr) {
        targetDisplay += `[${seq[i] === ' ' ? 'SPACE' : seq[i].toUpperCase()}] `;
      } else {
        targetDisplay += `${seq[i] === ' ' ? '_' : seq[i].toUpperCase()} `;
      }
    }
    
    this.spellingTargetText.setText(`Word: ${this.engine['targetWord']}  |  Keys: ${targetDisplay}`);
    this.spellProgressText.setText(`Spell ${this.currentSpellIndex + 1}/${this.currentSpells.length}`);

    if (seq[curr]) {
      this.game.events.emit('target_changed', seq[curr].toUpperCase() === ' ' ? 'SPACE' : seq[curr].toUpperCase());
    } else {
      this.game.events.emit('target_changed', '');
    }
  }

  // =============================================
  //  INPUT
  // =============================================

  private handleInput(event: KeyboardEvent) {
    if (!this.inputEnabled) return;
    if (event.repeat) return; // Prevent holding down a key
    if (event.key.length !== 1 && event.key !== ' ') return;

    const key = event.key;
    const result = this.engine.processKeystroke(key);

    if (result.isCorrect) {
      this.recordCorrectKey(key, 10);
      
      if (result.isMorph) {
        this.sound.play('break', { volume: 0.6 });
        this.cameras.main.flash(150, 138, 43, 226, false);
        this.displayWordText.setColor('#ff00ff');
        this.time.delayedCall(200, () => this.displayWordText.setColor('#a020f0'));
        showFloatingText(this, 400, 90, '✨ Morph!', 0xff00ff);
      } else {
        this.sound.play('hit', { volume: 0.4 });
      }

      if (result.state === 'Hoàn tất') {
        this.score += 50;
        this.currentSpellIndex++;
        showFloatingText(this, 400, 60, '+50', 0x50c878);
        this.inputEnabled = false;
        
        // Merge analytics
        const spellAnalytics = this.engine.getAnalytics();
        this.totalTelexAnalytics.misplacedTones += spellAnalytics.misplacedTones;
        for (const [k, v] of Object.entries(spellAnalytics.confusionMap)) {
          this.totalTelexAnalytics.confusionMap[k] = (this.totalTelexAnalytics.confusionMap[k] || 0) + v;
        }

        this.time.delayedCall(500, () => {
          this.inputEnabled = true;
          this.loadNextSpell();
        });
      }

    } else {
      this.sound.play('miss', { volume: 0.5 });
      this.recordWrongKey();
      
      this.cameras.main.shake(100, 0.01);
      this.displayWordText.setColor('#ff4444');
      this.time.delayedCall(200, () => this.displayWordText.setColor('#a020f0'));
      
      showFloatingText(this, 400, 120, 'MISS!', 0xff4444);
    }

    this.updateDisplay();
    this.updateHUD();
  }

  // =============================================
  //  LEVEL COMPLETE
  // =============================================

  private completeLevel() {
    this.sound.play('levelup', { volume: 0.8 });
    this.inputEnabled = false;

    showFloatingText(this, 400, 50, `LEVEL COMPLETE!`, 0xffd700);
    this.cameras.main.flash(400, 255, 215, 0, false);

    this.emitLevelComplete({ telexAnalytics: this.totalTelexAnalytics });

    this.time.delayedCall(1000, () => {
      this.showWinOverlay(
        '🔮 MASTER ENCHANTER!',
        `Misplaced Tones: ${this.totalTelexAnalytics.misplacedTones}`,
        0x8a2be2
      );
    });
  }
}

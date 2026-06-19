import Phaser from 'phaser';
import BaseTypingScene from './BaseTypingScene';
import { showFloatingText } from './SceneUtils';

export default class DarkCaveScene extends BaseTypingScene {
  private targetText!: Phaser.GameObjects.Text;
  private currentTarget: string = 'A';

  // Vision / Darkness System
  private visionRadius: number = 50;
  private maxVision: number = 220;
  private minVision: number = 30;
  private lastDrawnRadius: number = -1; // Cache to skip redundant redraws
  private darkOverlay!: Phaser.GameObjects.Graphics;
  private torchX: number = 400;
  private torchY: number = 120;

  // HUD
  private streakBar!: Phaser.GameObjects.Graphics;
  private visionBar!: Phaser.GameObjects.Graphics;

  // Particles
  private particles!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Floor tiles
  private floorTiles: Phaser.GameObjects.Rectangle[] = [];

  // Next keys queue
  private nextKeysText!: Phaser.GameObjects.Text;
  private keyQueue: string[] = [];

  // Monster System
  private consecutiveWrong: number = 0;
  private monsterActive: boolean = false;
  private monsterSprite!: Phaser.GameObjects.Text;
  private monsterGlow!: Phaser.GameObjects.Graphics;
  private monsterComboNeeded: number = 5;
  private monsterWarningText!: Phaser.GameObjects.Text;

  // Win Condition
  private gameWon: boolean = false;
  private doorSprite!: Phaser.GameObjects.Text;

  constructor() {
    super('DarkCaveScene');
  }

  create() {
    super.create(); // BGM, stats reset, pecking handler, pause handler

    this.consecutiveWrong = 0;
    this.monsterActive = false;
    this.gameWon = false;
    this.visionRadius = 50;
    this.lastDrawnRadius = -1;

    // Create dark cave floor pattern
    this.floorTiles = [];
    for (let x = 0; x < 20; x++) {
      for (let y = 0; y < 6; y++) {
        const shade = Phaser.Math.Between(28, 42);
        const tile = this.add.rectangle(
          x * 40 + 20, y * 40 + 20, 38, 38,
          Phaser.Display.Color.GetColor(shade, shade, shade)
        );
        this.floorTiles.push(tile);
      }
    }

    // Occasional glowing ore spots
    for (let i = 0; i < 8; i++) {
      const ox = Phaser.Math.Between(50, 750);
      const oy = Phaser.Math.Between(40, 220);
      const colors = [0x3388ff, 0xff4444, 0x50c878, 0xffd700];
      const color = Phaser.Utils.Array.GetRandom(colors);
      this.add.circle(ox, oy, 3, color, 0.6);
      this.add.circle(ox, oy, 8, color, 0.1);
    }

    // Cave Door (hidden, shown on win)
    this.doorSprite = this.add.text(760, 120, '🚪', {
      fontSize: '48px',
    }).setOrigin(0.5).setAlpha(0);

    // Player torch (decorative glow layers)
    this.add.circle(this.torchX, this.torchY, 8, 0xffd700);
    this.add.circle(this.torchX, this.torchY, 12, 0xffa500, 0.4);
    this.add.circle(this.torchX, this.torchY, 18, 0xff6600, 0.15);

    // Target letter
    this.targetText = this.add.text(this.torchX, 75, '', {
      fontSize: '56px',
      fontFamily: '"Press Start 2P", "VT323", monospace',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(2);

    // Next keys queue
    this.keyQueue = this.generateQueue(5);
    this.currentTarget = this.keyQueue.shift()!;
    this.targetText.setText(this.currentTarget);
    this.game.events.emit('target_changed', this.currentTarget);

    this.nextKeysText = this.add.text(this.torchX, 115, '', {
      fontSize: '24px',
      fontFamily: '"VT323", monospace',
      color: '#666666',
    }).setOrigin(0.5).setDepth(2);
    this.updateNextKeysDisplay();

    // Particles setup
    this.particles = this.add.particles(this.torchX, this.torchY, undefined, {
      speed: { min: 20, max: 80 },
      scale: { start: 0.5, end: 0 },
      lifespan: 600,
      quantity: 0,
      tint: 0xffd700,
      emitting: false,
    });
    this.particles.setDepth(2);

    // Darkness overlay
    this.darkOverlay = this.add.graphics().setDepth(3);
    this.drawDarkness();

    // Vision bar (left side)
    this.visionBar = this.add.graphics().setDepth(4);
    this.add.text(14, 225, '🔦', { fontSize: '14px' }).setDepth(4);

    // Streak bar (right side)
    this.streakBar = this.add.graphics().setDepth(4);
    this.updateStreakBar();
    this.updateVisionBar();

    // Keyboard Input
    this.input.keyboard?.on('keydown', this.handleInput, this);

    // Countdown then enable input
    this.showCountdown(() => {
      // Input already enabled by base class
    });
  }

  // =============================================
  //  PECKING WARNING — DarkCave specific penalty
  // =============================================

  protected onPeckingWarning() {
    this.cameras.main.shake(200, 0.02);
    this.cameras.main.flash(150, 100, 0, 0, false);
    showFloatingText(this, this.torchX, 160, '🧟 MỔ CÒ!', 0xff4444, 60);

    // Vision penalty
    this.visionRadius = Math.max(this.visionRadius - 15, this.minVision);
    this.drawDarkness();
    this.updateVisionBar();
  }

  // =============================================
  //  DARKNESS DRAWING (with caching)
  // =============================================

  private drawDarkness() {
    // Skip redraw if vision radius hasn't changed (performance optimization)
    if (this.visionRadius === this.lastDrawnRadius && !this.gameWon) return;
    this.lastDrawnRadius = this.visionRadius;

    this.darkOverlay.clear();

    const W = 800;
    const H = 240;
    const cx = this.torchX;
    const cy = this.torchY;
    const r = this.visionRadius;

    // Outer full darkness (4 edge rectangles around a square aperture)
    const halfSize = r + 30;
    this.darkOverlay.fillStyle(0x000000, 0.95);

    if (cy - halfSize > 0) {
      this.darkOverlay.fillRect(0, 0, W, cy - halfSize);
    }
    if (cy + halfSize < H) {
      this.darkOverlay.fillRect(0, cy + halfSize, W, H - (cy + halfSize));
    }
    this.darkOverlay.fillRect(0, Math.max(0, cy - halfSize), Math.max(0, cx - halfSize), halfSize * 2);
    if (cx + halfSize < W) {
      this.darkOverlay.fillRect(cx + halfSize, Math.max(0, cy - halfSize), W - (cx + halfSize), halfSize * 2);
    }

    // Gradient rings
    const steps = 12;
    for (let i = steps; i >= 0; i--) {
      const ringRadius = r + (30 * (i / steps));
      const alpha = 0.92 * (i / steps);
      this.darkOverlay.fillStyle(0x000000, alpha);
      this.darkOverlay.fillCircle(cx, cy, ringRadius);
    }

    this.darkOverlay.fillStyle(0x000000, 0.15);
    this.darkOverlay.fillCircle(cx, cy, r * 0.8);
    this.darkOverlay.fillStyle(0x000000, 0.05);
    this.darkOverlay.fillCircle(cx, cy, r * 0.5);
  }

  // =============================================
  //  INPUT HANDLER
  // =============================================

  private handleInput(event: KeyboardEvent) {
    if (!this.inputEnabled) return;
    if (event.repeat) return; // Prevent holding down a key
    if (event.key.length !== 1) return;

    const pressed = event.key.toUpperCase();

    if (pressed === this.currentTarget) {
      // ✅ Correct
      this.sound.play('hit', { volume: 0.5 });
      const points = this.recordCorrectKey(event.key);
      this.consecutiveWrong = 0;
      this.events.emit('stats_update', { keyFrequencies: this.keystrokeDynamics.keyFrequencies });

      // Expand vision on correct key
      this.visionRadius = Math.min(this.visionRadius + 4, this.maxVision);

      // Visual feedback
      showFloatingText(this, this.torchX, 160, `+${points}`, 0xffd700, 50);
      if (this.combo >= 5) {
        showFloatingText(this, this.torchX, 110, `🔥 ${this.combo}x COMBO!`, 0xff6600, 50);
      }

      // Particles burst
      this.particles.explode(8 + this.combo * 2, this.torchX, this.torchY);

      // Flash the target text
      this.tweens.add({
        targets: this.targetText,
        scale: { from: 1.3, to: 1 },
        duration: 150,
        ease: 'Back.easeOut',
      });

      // Monster combat
      if (this.monsterActive && this.combo >= this.monsterComboNeeded) {
        this.sound.play('break', { volume: 0.6 });
        this.defeatMonster();
      }

      // Win condition
      if (this.visionRadius >= this.maxVision && !this.monsterActive && !this.gameWon) {
        this.updateHUD();
        this.winLevel();
        return;
      }

      // Next target
      this.keyQueue.push(this.generateChar());
      this.currentTarget = this.keyQueue.shift()!;
      this.targetText.setText(this.currentTarget);
      this.updateNextKeysDisplay();

      // Emit events to React
      this.game.events.emit('correct_keystroke', { score: this.score, combo: this.combo });
      this.game.events.emit('target_changed', this.currentTarget);

    } else if (pressed.match(/[A-Z;]/)) {
      // ❌ Wrong key
      this.sound.play('miss', { volume: 0.5 });
      this.recordWrongKey();
      this.consecutiveWrong++;

      this.visionRadius = Math.max(this.visionRadius - 8, this.minVision);

      this.cameras.main.shake(120, 0.015);
      this.cameras.main.flash(100, 80, 0, 0, false);

      showFloatingText(this, this.torchX, 160, 'MISS!', 0xff4444, 50);

      // Monster spawn: 3 consecutive wrongs
      if (this.consecutiveWrong >= 3 && !this.monsterActive) {
        this.spawnMonster();
      }
    }

    this.drawDarkness();
    this.updateHUD();
    this.updateStreakBar();
    this.updateVisionBar();
  }

  // =============================================
  //  MONSTER SYSTEM
  // =============================================

  private spawnMonster() {
    this.monsterActive = true;
    this.consecutiveWrong = 0;

    this.visionRadius = Math.max(this.visionRadius - 40, this.minVision);
    this.drawDarkness();

    const mx = Phaser.Math.Between(250, 550);
    const my = Phaser.Math.Between(60, 180);

    if (!this.monsterGlow) {
      this.monsterGlow = this.add.graphics().setDepth(2);
    }
    if (!this.monsterSprite) {
      this.monsterSprite = this.add.text(0, 0, '🧟', {
        fontSize: '48px',
      }).setOrigin(0.5).setDepth(2);
    }
    if (!this.monsterWarningText) {
      this.monsterWarningText = this.add.text(400, 145, '', {
        fontSize: '16px',
        fontFamily: '"Press Start 2P", monospace',
        color: '#ff4444',
        stroke: '#000000',
        strokeThickness: 4,
      }).setOrigin(0.5).setDepth(4);
    }

    this.monsterSprite.setPosition(mx, my);
    this.monsterSprite.setAlpha(0).setScale(0.3);
    this.tweens.add({
      targets: this.monsterSprite,
      alpha: 1, scale: 1,
      duration: 400, ease: 'Back.easeOut',
    });

    this.monsterGlow.clear();
    this.monsterGlow.fillStyle(0xff0000, 0.08);
    this.monsterGlow.fillCircle(mx, my, 60);
    this.monsterGlow.fillStyle(0xff4444, 0.04);
    this.monsterGlow.fillCircle(mx, my, 90);

    this.monsterWarningText.setText(`⚠️ GÕ ĐÚNG ${this.monsterComboNeeded} COMBO ĐỂ ĐÁNH ĐUỔI!`);
    this.monsterWarningText.setAlpha(0);
    this.tweens.add({ targets: this.monsterWarningText, alpha: 1, duration: 300 });

    this.cameras.main.shake(300, 0.025);
    this.cameras.main.flash(200, 120, 0, 0, false);
    showFloatingText(this, this.torchX, 160, '💀 QUÁI VẬT!', 0xff0000, 40);

    this.tweens.add({
      targets: this.monsterSprite,
      y: my - 8, duration: 800,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });

    this.updateStreakBar();
  }

  private defeatMonster() {
    this.monsterActive = false;
    const mx = this.monsterSprite.x;
    const my = this.monsterSprite.y;

    this.tweens.killTweensOf(this.monsterSprite);

    this.particles.setParticleTint(0xff4444);
    this.particles.explode(25, mx, my);
    this.particles.setParticleTint(0xffd700);

    this.tweens.add({
      targets: this.monsterSprite,
      alpha: 0, scale: 2, duration: 300, ease: 'Power2',
    });
    this.tweens.add({ targets: this.monsterWarningText, alpha: 0, duration: 200 });
    this.monsterGlow.clear();

    this.score += 100;
    this.visionRadius = Math.min(this.visionRadius + 50, this.maxVision);
    this.drawDarkness();
    showFloatingText(this, this.torchX, 160, '⚔️ ĐÃ ĐÁNH ĐUỔI! +100', 0x50c878, 60);
    this.cameras.main.flash(200, 0, 80, 0, false);

    this.updateStreakBar();
    this.updateVisionBar();
  }

  // =============================================
  //  WIN CONDITION
  // =============================================

  private winLevel() {
    this.gameWon = true;
    this.inputEnabled = false;
    this.sound.play('levelup', { volume: 0.8 });

    // Remove darkness
    this.darkOverlay.clear();

    // Flash floor tiles
    this.floorTiles.forEach((tile, i) => {
      this.time.delayedCall(i * 15, () => {
        tile.setFillStyle(Phaser.Display.Color.GetColor(
          Phaser.Math.Between(70, 100),
          Phaser.Math.Between(60, 85),
          Phaser.Math.Between(50, 70)
        ));
      });
    });

    // Show door
    this.tweens.add({
      targets: this.doorSprite,
      alpha: 1, scale: { from: 0.5, to: 1.2 },
      duration: 600, ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.doorSprite,
          scale: { from: 1.2, to: 1.0 }, duration: 400, ease: 'Sine.easeInOut',
        });
      }
    });

    this.cameras.main.flash(500, 255, 215, 0, false);

    this.time.delayedCall(800, () => {
      this.showWinOverlay('🕯️ HANG TỐI ĐÃ SÁNG!');
      this.emitLevelComplete();
    });
  }

  // =============================================
  //  HELPERS
  // =============================================

  private generateQueue(count: number): string[] {
    const queue: string[] = [];
    for (let i = 0; i < count; i++) queue.push(this.generateChar());
    return queue;
  }

  private generateChar(): string {
    const chars = 'ASDFJKL;';
    return chars[Math.floor(Math.random() * chars.length)];
  }

  private updateNextKeysDisplay() {
    this.nextKeysText.setText(this.keyQueue.join('  '));
  }

  private updateStreakBar() {
    this.streakBar.clear();
    const barWidth = 10;
    const barHeight = 220;
    const x = 780;
    const y = 10;

    this.streakBar.fillStyle(0x333333, 1);
    this.streakBar.fillRect(x, y, barWidth, barHeight);

    const pct = Math.max(0, Math.min(1, this.combo / 10));
    const fillColor = this.monsterActive ? 0xff4444 : pct > 0.7 ? 0x50c878 : pct > 0.3 ? 0xffd700 : 0xff4444;
    const fillHeight = barHeight * pct;

    this.streakBar.fillStyle(fillColor, 1);
    this.streakBar.fillRect(x, y + barHeight - fillHeight, barWidth, fillHeight);
  }

  private updateVisionBar() {
    this.visionBar.clear();
    const barWidth = 8;
    const barHeight = 200;
    const x = 5;
    const y = 10;

    this.visionBar.fillStyle(0x222222, 1);
    this.visionBar.fillRect(x, y, barWidth, barHeight);

    const pct = (this.visionRadius - this.minVision) / (this.maxVision - this.minVision);
    const fillColor = pct > 0.8 ? 0xffd700 : pct > 0.5 ? 0xffa500 : pct > 0.2 ? 0x3388ff : 0x666666;
    const fillHeight = barHeight * pct;

    this.visionBar.fillStyle(fillColor, 0.8);
    this.visionBar.fillRect(x, y + barHeight - fillHeight, barWidth, fillHeight);

    this.visionBar.lineStyle(1, 0x555555, 0.5);
    this.visionBar.strokeRect(x, y, barWidth, barHeight);
  }
}

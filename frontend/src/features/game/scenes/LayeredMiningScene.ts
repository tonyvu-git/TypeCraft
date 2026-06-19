import Phaser from 'phaser';
import BaseTypingScene from './BaseTypingScene';
import { showFloatingText } from './SceneUtils';

interface BlockData {
  char: string;
  depth: number;
  container: Phaser.GameObjects.Container;
  rect: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
}

export default class LayeredMiningScene extends BaseTypingScene {
  private blocks: BlockData[] = [];
  private currentDepth: number = 0;

  private particles!: Phaser.GameObjects.Particles.ParticleEmitter;
  
  // Pickaxe graphic
  private pickaxe!: Phaser.GameObjects.Sprite | Phaser.GameObjects.Text;
  private pickaxeBroken: boolean = false;

  private gameWon: boolean = false;
  private readonly WIN_DEPTH = 50;

  private blockWidth = 100;
  private blockHeight = 50;
  private startY = 120;
  private spacing = 60;

  constructor() {
    super('LayeredMiningScene');
  }

  create() {
    super.create(); // BGM, stats reset, pecking handler, pause handler

    this.currentDepth = 0;
    this.blocks = [];
    this.pickaxeBroken = false;
    this.gameWon = false;

    // Background
    this.add.rectangle(400, 120, 800, 240, 0x111111);

    // Pickaxe placeholder (emoji)
    this.pickaxe = this.add.text(450, 70, '⛏️', { fontSize: '40px' }).setOrigin(0.5);

    // Repair warning text (hidden initially)
    this.add.text(400, 50, '🔧 Cuốc hỏng! Đang sửa...', {
      fontSize: '22px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ff6644',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setAlpha(0).setDepth(10);

    // Initial blocks (5 blocks)
    for (let i = 0; i < 5; i++) {
      this.spawnBlock(i);
    }

    // Target changed event for the first block
    if (this.blocks.length > 0) {
      this.game.events.emit('target_changed', this.blocks[0].char);
    }

    // Input
    this.input.keyboard?.on('keydown', this.handleInput, this);

    // Particles setup
    this.particles = this.add.particles(400, this.startY, undefined, {
      speed: { min: 50, max: 150 },
      scale: { start: 0.6, end: 0 },
      gravityY: 300,
      lifespan: 800,
      quantity: 0,
      emitting: false,
    });

    // Countdown then enable input
    this.showCountdown(() => {});
  }

  // =============================================
  //  PECKING WARNING — Mining specific
  // =============================================

  protected onPeckingWarning() {
    if (this.pickaxeBroken || this.gameWon) return;
    this.cameras.main.shake(200, 0.02);
    this.cameras.main.flash(150, 100, 0, 0, false);
    showFloatingText(this, 400, this.startY - 40, '⚠️ MỔ CÒ! Dùng cả 10 ngón!', 0xff4444);
  }

  // =============================================
  //  BLOCK HELPERS
  // =============================================

  private getMaterialColor(depth: number): number {
    if (depth < 10) return 0x8B4513; // Dirt
    if (depth < 20) return 0x808080; // Stone
    if (depth < 30) return 0xD3D3D3; // Iron
    if (depth < 40) return 0xFFD700; // Gold
    return 0x00FFFF; // Diamond
  }

  private generateChar(depth: number): string {
    let chars = 'ASDFJKL;';
    if (depth >= 10 && depth < 20) chars = 'QWERTYUIOP';
    else if (depth >= 20 && depth < 30) chars = 'ZXCVBNM,./';
    else if (depth >= 30 && depth < 40) chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    else if (depth >= 40) chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ,./;';
    
    return chars[Math.floor(Math.random() * chars.length)];
  }

  private spawnBlock(index: number) {
    const depth = this.currentDepth + index;
    const char = this.generateChar(depth);
    const color = this.getMaterialColor(depth);
    
    const yPos = this.startY + index * this.spacing;

    const container = this.add.container(400, yPos);
    
    const rect = this.add.rectangle(0, 0, this.blockWidth, this.blockHeight, color);
    rect.setStrokeStyle(3, 0x000000);

    const text = this.add.text(0, 0, char, {
      fontSize: index === 0 ? '36px' : '24px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    container.add([rect, text]);

    this.blocks.push({ char, depth, container, rect, text });
  }

  // =============================================
  //  INPUT
  // =============================================

  private handleInput(event: KeyboardEvent) {
    if (event.key.length !== 1) return;
    if (!this.inputEnabled) return;
    if (this.pickaxeBroken) return;

    const pressed = event.key.toUpperCase();
    const currentBlock = this.blocks[0];

    if (pressed === currentBlock.char.toUpperCase()) {
      // ✅ Correct key
      this.sound.play('hit', { volume: 0.5 });
      this.sound.play('break', { volume: 0.6 });
      const points = this.recordCorrectKey(pressed);

      // Pickaxe swing
      this.tweens.add({
        targets: this.pickaxe,
        angle: 45, y: 90,
        duration: 100, yoyo: true, ease: 'Power1'
      });

      // Block breaks particles
      this.particles.setParticleTint(this.getMaterialColor(currentBlock.depth));
      this.particles.explode(15 + this.combo * 2, 400, this.startY);

      showFloatingText(this, 400, this.startY - 30, `+${points}`, 0xffd700);
      if (this.combo >= 5) {
        showFloatingText(this, 400, this.startY - 60, `🔥 ${this.combo}x COMBO!`, 0xff6600);
      }

      // Destroy top block
      currentBlock.container.destroy();
      this.blocks.shift();
      this.currentDepth++;

      // Move remaining blocks up
      this.blocks.forEach((block, index) => {
        this.tweens.add({
          targets: block.container,
          y: this.startY + index * this.spacing,
          duration: 150, ease: 'Back.easeOut'
        });
        if (index === 0) {
          block.text.setFontSize('36px');
        }
      });

      // Spawn a new block at the bottom
      this.spawnBlock(this.blocks.length);
      const newBlock = this.blocks[this.blocks.length - 1];
      newBlock.container.setAlpha(0);
      this.tweens.add({
        targets: newBlock.container,
        alpha: 1, duration: 200, delay: 150
      });

      // Emit events to React
      this.game.events.emit('correct_keystroke', { score: this.score, combo: this.combo });
      this.game.events.emit('target_changed', this.blocks[0].char);

      // Win condition
      if (this.currentDepth >= this.WIN_DEPTH && !this.gameWon) {
        this.winLevel();
      }

    } else if (pressed.match(/[A-Z0-9!@#$%^&*(),./;]/)) {
      // ❌ Wrong key — PICKAXE BREAKS!
      this.sound.play('miss', { volume: 0.5 });
      this.recordWrongKey();
      this.breakPickaxe();

      this.cameras.main.shake(200, 0.02);
      
      this.tweens.add({
        targets: currentBlock.rect,
        fillColor: 0xff4444,
        duration: 100, yoyo: true,
        onComplete: () => {
          currentBlock.rect.setFillStyle(this.getMaterialColor(currentBlock.depth));
        }
      });

      showFloatingText(this, 400, this.startY - 20, '⛏️ CUỐC HỎNG!', 0xff4444);
    }

    this.updateHUD();
  }

  // =============================================
  //  PICKAXE REPAIR
  // =============================================

  private breakPickaxe() {
    if (this.pickaxe instanceof Phaser.GameObjects.Text) {
      this.pickaxe.setText('💥');
    }
    
    // Quick visual shake
    this.tweens.add({
      targets: this.pickaxe,
      angle: { from: -10, to: 10 },
      duration: 50, yoyo: true, repeat: 3,
      onComplete: () => {
        if (this.pickaxe instanceof Phaser.GameObjects.Text) {
          this.pickaxe.setText('⛏️');
        }
        this.pickaxe.setAngle(0);
      }
    });
  }

  // =============================================
  //  WIN
  // =============================================

  private winLevel() {
    this.gameWon = true;
    this.inputEnabled = false;
    this.sound.play('levelup', { volume: 0.8 });

    this.showWinOverlay('⛏️ DEPTH ' + this.WIN_DEPTH + ' REACHED!');
    this.emitLevelComplete();
  }
}

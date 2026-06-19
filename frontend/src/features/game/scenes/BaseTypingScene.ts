import Phaser from 'phaser';
import KeystrokeDynamics from '../KeystrokeDynamics';
import { calculateStats, showFloatingText } from './SceneUtils';

/**
 * BaseTypingScene — Abstract base class cho tất cả game scenes.
 * 
 * Cung cấp:
 * - preload() audio files chung
 * - BGM initialization
 * - Stats tracking (score, combo, WPM, accuracy)
 * - HUD update via game events
 * - Pecking warning handler (với abstract callback)
 * - Win overlay hiển thị kết quả
 * - Level complete event emitter
 * - Countdown "3-2-1-GO!" trước khi bắt đầu
 * - Pause/Resume (Escape key)
 * - Lifecycle cleanup (shutdown)
 */
export default abstract class BaseTypingScene extends Phaser.Scene {
  // Stats — shared by all scenes
  protected score: number = 0;
  protected combo: number = 0;
  protected maxCombo: number = 0;
  protected correctKeys: number = 0;
  protected wrongKeys: number = 0;
  protected startTime: number = 0;
  protected inputEnabled: boolean = false; // false until countdown finishes

  // Keystroke Dynamics (AI Tầng Local)
  protected keystrokeDynamics = new KeystrokeDynamics();

  // Pause state
  private paused: boolean = false;
  private pauseOverlay!: Phaser.GameObjects.Graphics;
  private pauseText!: Phaser.GameObjects.Text;

  // =============================================
  //  LIFECYCLE — Shared across all scenes
  // =============================================

  preload() {
    // Load audio files shared by all scenes
    this.load.audio('hit', '/assets/sounds/hit.wav');
    this.load.audio('miss', '/assets/sounds/miss.wav');
    this.load.audio('break', '/assets/sounds/break.wav');
    this.load.audio('levelup', '/assets/sounds/levelup.wav');
    this.load.audio('bgm', '/assets/sounds/bgm.mp3');
  }

  /**
   * Call super.create() trong mỗi scene con để tự động:
   * - Khởi tạo BGM
   * - Reset stats
   * - Setup pecking warning handler
   * - Setup pause handler (Escape key)
   */
  create() {
    this.initBGM();
    this.resetStats();
    this.setupPeckingHandler();
    this.setupPauseHandler();
  }

  shutdown() {
    this.game.events.off('pecking_warning');
    this.game.events.off('restart_scene');
    this.input.keyboard?.removeAllListeners();
  }

  // =============================================
  //  BGM
  // =============================================

  private initBGM() {
    if (!this.sound.get('bgm')) {
      this.sound.play('bgm', { loop: true, volume: 0.2 });
    } else if (!this.sound.get('bgm').isPlaying) {
      this.sound.play('bgm', { loop: true, volume: 0.2 });
    }
  }

  // =============================================
  //  STATS
  // =============================================

  protected resetStats() {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.correctKeys = 0;
    this.wrongKeys = 0;
    this.startTime = Date.now();
    this.inputEnabled = false;
    this.paused = false;
    this.keystrokeDynamics.reset();
  }

  protected updateHUD() {
    const { wpm, accuracy } = calculateStats(this.startTime, this.correctKeys, this.wrongKeys);
    this.game.events.emit('stats_update', {
      wpm,
      accuracy,
      score: this.score,
      combo: this.combo,
    });
  }

  /**
   * Ghi nhận phím đúng + cập nhật combo/score
   * @returns điểm kiếm được (để scene con hiển thị floating text)
   */
  protected recordCorrectKey(key: string, basePoints: number = 10): number {
    this.correctKeys++;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.keystrokeDynamics.recordKeystroke(key);

    const comboBonus = Math.min(this.combo, 10);
    const points = basePoints + comboBonus * 5;
    this.score += points;
    return points;
  }

  protected recordWrongKey() {
    this.wrongKeys++;
    this.combo = 0;
  }

  // =============================================
  //  PECKING WARNING
  // =============================================

  private setupPeckingHandler() {
    this.game.events.on('pecking_warning', () => {
      if (!this.inputEnabled || this.paused) return;
      this.onPeckingWarning();
    });
  }

  /**
   * Override trong scene con để xử lý hình phạt riêng
   * (VD: DarkCave giảm vision, Builder tăng damage...)
   * Mặc định: shake + flash + floating text
   */
  protected onPeckingWarning() {
    this.cameras.main.shake(200, 0.02);
    this.cameras.main.flash(150, 100, 0, 0, false);
    showFloatingText(this, 400, 160, '🧟 MỔ CÒ!', 0xff4444, 60);
  }

  // =============================================
  //  LEVEL COMPLETE
  // =============================================

  protected emitLevelComplete(extras: Record<string, unknown> = {}) {
    const { wpm, accuracy } = calculateStats(this.startTime, this.correctKeys, this.wrongKeys);

    this.game.events.emit('level_complete', {
      wpm,
      accuracy,
      score: this.score,
      maxCombo: this.maxCombo,
      peckingWarnings: this.keystrokeDynamics.peckingWarnings,
      keyFrequencies: this.keystrokeDynamics.keyFrequencies,
      ...extras,
    });

    // Scene restart controlled by PhaserWrapper after loot overlay
    this.game.events.once('restart_scene', () => this.scene.restart());
  }

  // =============================================
  //  WIN OVERLAY — Reusable victory screen
  // =============================================

  protected showWinOverlay(
    title: string,
    extraLines: string = '',
    borderColor: number = 0xffd700
  ) {
    const { wpm, accuracy } = calculateStats(this.startTime, this.correctKeys, this.wrongKeys);

    const overlay = this.add.graphics().setDepth(20);
    overlay.fillStyle(0x000000, 0.85);
    overlay.fillRoundedRect(120, 20, 560, 200, 8);
    overlay.lineStyle(4, borderColor, 1);
    overlay.strokeRoundedRect(120, 20, 560, 200, 8);
    overlay.setAlpha(0);
    this.tweens.add({ targets: overlay, alpha: 1, duration: 400 });

    const titleText = this.add.text(400, 48, title, {
      fontSize: '20px',
      fontFamily: '"Press Start 2P", monospace',
      color: Phaser.Display.Color.IntegerToColor(borderColor).rgba,
      stroke: '#000',
      strokeThickness: 3,
    }).setOrigin(0.5).setDepth(21).setAlpha(0);

    let statsContent = `⚡ WPM: ${wpm}\n🎯 Accuracy: ${accuracy}%\n💰 Score: ${this.score}\n🔥 Max Combo: ${this.maxCombo}x`;
    if (extraLines) statsContent += '\n' + extraLines;

    const statsText = this.add.text(400, 120, statsContent, {
      fontSize: '22px',
      fontFamily: '"VT323", monospace',
      color: '#ffffff',
      align: 'center',
      lineSpacing: 6,
    }).setOrigin(0.5).setDepth(21).setAlpha(0);

    const restartHint = this.add.text(400, 195, '[ Đang tính phần thưởng... ]', {
      fontSize: '18px',
      fontFamily: '"VT323", monospace',
      color: '#aaa',
    }).setOrigin(0.5).setDepth(21).setAlpha(0);

    this.tweens.add({ targets: titleText, alpha: 1, duration: 300, delay: 100 });
    this.tweens.add({ targets: statsText, alpha: 1, duration: 300, delay: 300 });
    this.tweens.add({
      targets: restartHint, alpha: 1, duration: 300, delay: 500,
      onComplete: () => {
        this.tweens.add({ targets: restartHint, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });
      },
    });
  }

  // =============================================
  //  COUNTDOWN — "3... 2... 1... GO!"
  // =============================================

  /**
   * Hiển thị countdown trước khi bắt đầu chơi.
   * Gọi callback khi xong (thường là enable input).
   */
  protected showCountdown(onComplete: () => void) {
    this.inputEnabled = false;
    const steps = ['3', '2', '1', 'GO!'];
    const colors = ['#ffffff', '#ffd700', '#ff6600', '#50c878'];

    let i = 0;
    const countdownText = this.add.text(400, 120, '', {
      fontSize: '64px',
      fontFamily: '"Press Start 2P", monospace',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(30);

    const showNext = () => {
      if (i >= steps.length) {
        countdownText.destroy();
        this.startTime = Date.now(); // Reset timer after countdown
        this.inputEnabled = true;
        onComplete();
        return;
      }
      countdownText.setText(steps[i]).setColor(colors[i]);
      countdownText.setScale(1.5);
      this.tweens.add({
        targets: countdownText,
        scale: 1,
        duration: 400,
        ease: 'Back.easeOut',
      });
      i++;
      this.time.delayedCall(600, showNext);
    };

    this.time.delayedCall(300, showNext); // Brief pause before countdown
  }

  // =============================================
  //  PAUSE — Escape key toggle
  // =============================================

  private setupPauseHandler() {
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.paused) {
        this.resumeGame();
      } else if (this.inputEnabled) {
        this.pauseGame();
      }
    });
  }

  private pauseGame() {
    this.paused = true;
    this.inputEnabled = false;

    // Pause physics / tweens
    this.time.paused = true;
    this.tweens.pauseAll();

    // Create pause overlay
    if (!this.pauseOverlay) {
      this.pauseOverlay = this.add.graphics().setDepth(50);
    }
    this.pauseOverlay.clear();
    this.pauseOverlay.fillStyle(0x000000, 0.7);
    this.pauseOverlay.fillRect(0, 0, 800, 240);

    if (!this.pauseText) {
      this.pauseText = this.add.text(400, 100, '⏸️ TẠM DỪNG', {
        fontSize: '28px',
        fontFamily: '"Press Start 2P", monospace',
        color: '#ffd700',
        stroke: '#000', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(51);
    }

    const hintText = this.add.text(400, 150, 'Nhấn ESC để tiếp tục', {
      fontSize: '20px',
      fontFamily: '"VT323", monospace',
      color: '#aaa',
    }).setOrigin(0.5).setDepth(51);

    // Store hint for cleanup
    this.pauseText.setData('hint', hintText);
    this.pauseText.setAlpha(1);
    hintText.setAlpha(1);
  }

  private resumeGame() {
    this.paused = false;
    this.inputEnabled = true;

    // Resume physics / tweens
    this.time.paused = false;
    this.tweens.resumeAll();

    // Hide overlay
    this.pauseOverlay?.clear();
    this.pauseText?.setAlpha(0);

    const hint = this.pauseText?.getData('hint') as Phaser.GameObjects.Text;
    hint?.destroy();
  }
}

import Phaser from 'phaser';

/**
 * Tính toán WPM và Accuracy.
 * @param startTime Thời điểm bắt đầu màn chơi (ms)
 * @param correctKeys Số phím gõ đúng
 * @param wrongKeys Số phím gõ sai
 * @returns Object chứa { wpm, accuracy }
 */
export function calculateStats(startTime: number, correctKeys: number, wrongKeys: number): { wpm: number, accuracy: number } {
  const elapsed = (Date.now() - startTime) / 60000;
  // Giả sử mỗi từ dài 5 ký tự
  const wpm = elapsed > 0 ? Math.floor((correctKeys / 5) / elapsed) : 0;
  
  const totalKeys = correctKeys + wrongKeys;
  const accuracy = totalKeys > 0 ? Math.round((correctKeys / totalKeys) * 100) : 100;

  return { wpm, accuracy };
}

/**
 * Hiệu ứng Text bay lên và mờ dần (ví dụ: điểm số, sát thương)
 * @param scene Context của Scene hiện tại
 * @param x Tọa độ X ban đầu
 * @param y Tọa độ Y ban đầu
 * @param text Nội dung Text
 * @param color Mã màu (Integer, ví dụ 0xffd700)
 * @param floatDistance Khoảng cách bay lên (mặc định 60px)
 */
export function showFloatingText(scene: Phaser.Scene, x: number, y: number, text: string, color: number, floatDistance: number = 60) {
  const floater = scene.add.text(x, y, text, {
    fontSize: '28px',
    fontFamily: '"VT323", monospace',
    color: Phaser.Display.Color.IntegerToColor(color).rgba,
    stroke: '#000000',
    strokeThickness: 3,
  }).setOrigin(0.5).setDepth(20);

  scene.tweens.add({
    targets: floater,
    y: y - floatDistance,
    alpha: 0,
    duration: 800,
    ease: 'Power2',
    onComplete: () => floater.destroy(),
  });
}

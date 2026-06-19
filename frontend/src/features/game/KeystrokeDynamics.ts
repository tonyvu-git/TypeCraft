/**
 * KeystrokeDynamics — Tầng Local AI (Upgraded for Edge Tier)
 * 
 * Thu thập và phân tích nhịp gõ phím real-time:
 * 
 * 1. **Local Heuristic** (giữ nguyên): Mỗi cửa sổ 10 phím, tính avg/stdDev
 *    của inter-key intervals để phát hiện mổ cò cơ bản.
 * 
 * 2. **Edge Buffer** (MỚI): Thu thập keydown/keyup timestamps cho mỗi phím,
 *    buffer lại để PhaserWrapper gọi flush() mỗi 5 giây gửi lên Edge FastAPI.
 *    Edge service vectorize thành 30-dim → Random Forest → phát hiện mổ cò ML.
 * 
 * 3. **Key Frequency Heatmap** (giữ nguyên): Đếm tần suất mỗi phím.
 */

const WINDOW_SIZE = 10;
const AVG_THRESHOLD_MS = 1200;  // Trung bình > 1.2s giữa các phím = mổ cò
const STDDEV_THRESHOLD_MS = 500; // Độ lệch chuẩn > 500ms = nhịp không đều

const FINGER_MAP: Record<string, string> = {
  // Left Pinky
  'Q': 'L_PINKY', 'A': 'L_PINKY', 'Z': 'L_PINKY', '1': 'L_PINKY', '!': 'L_PINKY',
  // Left Ring
  'W': 'L_RING', 'S': 'L_RING', 'X': 'L_RING', '2': 'L_RING', '@': 'L_RING',
  // Left Middle
  'E': 'L_MIDDLE', 'D': 'L_MIDDLE', 'C': 'L_MIDDLE', '3': 'L_MIDDLE', '#': 'L_MIDDLE',
  // Left Index
  'R': 'L_INDEX', 'F': 'L_INDEX', 'V': 'L_INDEX', '4': 'L_INDEX', '$': 'L_INDEX',
  'T': 'L_INDEX', 'G': 'L_INDEX', 'B': 'L_INDEX', '5': 'L_INDEX', '%': 'L_INDEX',
  // Right Index
  'Y': 'R_INDEX', 'H': 'R_INDEX', 'N': 'R_INDEX', '6': 'R_INDEX', '^': 'R_INDEX',
  'U': 'R_INDEX', 'J': 'R_INDEX', 'M': 'R_INDEX', '7': 'R_INDEX', '&': 'R_INDEX',
  // Right Middle
  'I': 'R_MIDDLE', 'K': 'R_MIDDLE', ',': 'R_MIDDLE', '8': 'R_MIDDLE', '*': 'R_MIDDLE', '<': 'R_MIDDLE',
  // Right Ring
  'O': 'R_RING', 'L': 'R_RING', '.': 'R_RING', '9': 'R_RING', '(': 'R_RING', '>': 'R_RING',
  // Right Pinky
  'P': 'R_PINKY', ';': 'R_PINKY', '/': 'R_PINKY', '0': 'R_PINKY', ')': 'R_PINKY', ':': 'R_PINKY', '?': 'R_PINKY',
  // Thumbs
  ' ': 'THUMB', 'SPACE': 'THUMB'
};

/** A single keystroke event with timing data for the Edge tier. */
export interface KeyEvent {
  key: string;
  keydown_ts: number;  // performance.now() timestamp
  keyup_ts: number;    // performance.now() timestamp (0 if not yet released)
}

export default class KeystrokeDynamics {
  // --- Local heuristic data ---
  private timestamps: number[] = [];
  private _allStdDevs: number[] = []; // Used for Rhythm Score
  private _peckingWarnings: number = 0;
  private _keyFrequencies: Record<string, number> = {};

  // --- Edge buffer data ---
  /** Pending keydown events waiting for their keyup */
  private _pendingKeys: Map<string, number> = new Map();  // key → keydown timestamp
  /** Completed events ready to be flushed to Edge tier */
  private _edgeBuffer: KeyEvent[] = [];
  /** Count of pecking warnings received from Edge tier */
  private _edgePeckingWarnings: number = 0;

  // --- Getters ---

  /** Total pecking warnings (local heuristic + Edge ML) */
  get peckingWarnings(): number {
    return this._peckingWarnings + this._edgePeckingWarnings;
  }

  /** Dữ liệu Heatmap thu thập được trong session */
  get keyFrequencies(): Record<string, number> {
    return this._keyFrequencies;
  }

  /** Rhythm Score (0-100) based on inter-key interval standard deviation */
  get rhythmScore(): number {
    if (this._allStdDevs.length === 0) return 100;
    
    const avgStdDev = this._allStdDevs.reduce((a, b) => a + b, 0) / this._allStdDevs.length;
    // Normalize: 0 stdDev = 100 score. 500 stdDev = 0 score.
    const score = Math.max(0, 100 - (avgStdDev / 5));
    return Math.round(score);
  }

  /** Finger Usage Distribution (%) */
  get fingerUsage(): Record<string, number> {
    const usage: Record<string, number> = {};
    let total = 0;
    
    for (const [key, count] of Object.entries(this._keyFrequencies)) {
      const finger = FINGER_MAP[key.toUpperCase()] || 'UNKNOWN';
      usage[finger] = (usage[finger] || 0) + count;
      total += count;
    }

    // Convert to percentages
    if (total > 0) {
      for (const finger in usage) {
        usage[finger] = Math.round((usage[finger] / total) * 100);
      }
    }
    
    return usage;
  }

  /** Add Edge-detected pecking warnings */
  addEdgePeckingWarning(): void {
    this._edgePeckingWarnings++;
  }

  /** Reset toàn bộ dữ liệu (dùng khi restart scene) */
  reset(): void {
    this.timestamps = [];
    this._allStdDevs = [];
    this._peckingWarnings = 0;
    this._keyFrequencies = {};
    this._pendingKeys.clear();
    this._edgeBuffer = [];
    this._edgePeckingWarnings = 0;
  }

  // =============================================
  //  KEYDOWN HANDLER — Gọi từ Phaser Scene
  // =============================================

  /**
   * Ghi nhận một lần nhấn phím (keydown).
   * Gọi hàm này mỗi khi xử lý keydown event trong Scene.
   * 
   * - Cập nhật heatmap frequency
   * - Chạy local heuristic (cửa sổ 10 phím)
   * - Bắt đầu pending keydown cho Edge buffer
   */
  recordKeystroke(key: string): void {
    const now = performance.now();
    const upperKey = key.toUpperCase();

    // Heatmap tracking
    this._keyFrequencies[upperKey] = (this._keyFrequencies[upperKey] || 0) + 1;

    // Local heuristic: inter-key intervals
    this.timestamps.push(now);
    if (this.timestamps.length >= WINDOW_SIZE) {
      this.analyzeWindow();
      this.timestamps = [this.timestamps[this.timestamps.length - 1]];
    }

    // Edge buffer: record keydown timestamp
    // Use a composite key of key+timestamp to handle repeated keys
    this._pendingKeys.set(`${upperKey}_${now}`, now);
    // Also store as a completed event with keyup_ts=0 (will be patched by recordKeyUp)
    this._edgeBuffer.push({
      key: upperKey,
      keydown_ts: now,
      keyup_ts: 0,  // Will be filled by recordKeyUp
    });
  }

  // =============================================
  //  KEYUP HANDLER — Gọi từ PhaserWrapper (window listener)
  // =============================================

  /**
   * Ghi nhận thả phím (keyup).
   * Gọi từ window.addEventListener('keyup') trong PhaserWrapper.
   * Patches the most recent matching keydown event in the edge buffer.
   */
  recordKeyUp(key: string): void {
    const now = performance.now();
    const upperKey = key.toUpperCase();

    // Find the most recent unfinished event for this key in the buffer
    for (let i = this._edgeBuffer.length - 1; i >= 0; i--) {
      if (this._edgeBuffer[i].key === upperKey && this._edgeBuffer[i].keyup_ts === 0) {
        this._edgeBuffer[i].keyup_ts = now;
        break;
      }
    }
  }

  // =============================================
  //  FLUSH — Called every 5s by PhaserWrapper
  // =============================================

  /**
   * Flush the edge buffer: returns all completed events and clears the buffer.
   * Events without a keyup (keyup_ts === 0) get a synthetic keyup based on average hold time.
   * 
   * @returns Array of KeyEvent with both keydown_ts and keyup_ts populated
   */
  flush(): KeyEvent[] {
    if (this._edgeBuffer.length === 0) {
      return [];
    }

    // Calculate average hold time from completed events for fallback
    const completedHolds = this._edgeBuffer
      .filter(e => e.keyup_ts > 0)
      .map(e => e.keyup_ts - e.keydown_ts);
    const avgHold = completedHolds.length > 0
      ? completedHolds.reduce((a, b) => a + b, 0) / completedHolds.length
      : 100; // default 100ms

    // Patch incomplete events with synthetic keyup
    const events = this._edgeBuffer.map(e => ({
      ...e,
      keyup_ts: e.keyup_ts > 0 ? e.keyup_ts : e.keydown_ts + avgHold,
    }));

    // Clear buffers
    this._edgeBuffer = [];
    this._pendingKeys.clear();

    return events;
  }

  // =============================================
  //  LOCAL HEURISTIC (unchanged)
  // =============================================

  /** Phân tích cửa sổ N phím gần nhất */
  private analyzeWindow(): void {
    const intervals: number[] = [];
    for (let i = 1; i < this.timestamps.length; i++) {
      intervals.push(this.timestamps[i] - this.timestamps[i - 1]);
    }

    if (intervals.length === 0) return;

    const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / intervals.length;
    const stdDev = Math.sqrt(variance);

    this._allStdDevs.push(stdDev);

    // Heuristic: Nhịp quá chậm
    if (avg > AVG_THRESHOLD_MS) {
      this._peckingWarnings++;
    }

    // Heuristic: Nhịp rất không đều (dấu hiệu tìm phím)
    if (stdDev > STDDEV_THRESHOLD_MS) {
      this._peckingWarnings++;
    }
  }
}

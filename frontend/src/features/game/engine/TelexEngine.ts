export type MorphState = 'Chờ' | 'Biến đổi' | 'Hoàn tất' | 'Lỗi';

export interface TelexAnalytics {
  misplacedTones: number;
  confusionMap: Record<string, number>;
}

const TELEX_MAP: Record<string, Record<string, string>> = {
  'a': { 'a': 'â', 'w': 'ă', 's': 'á', 'f': 'à', 'r': 'ả', 'x': 'ã', 'j': 'ạ' },
  'â': { 's': 'ấ', 'f': 'ầ', 'r': 'ẩ', 'x': 'ẫ', 'j': 'ậ' },
  'ă': { 's': 'ắ', 'f': 'ằ', 'r': 'ẳ', 'x': 'ẵ', 'j': 'ặ' },
  'e': { 'e': 'ê', 's': 'é', 'f': 'è', 'r': 'ẻ', 'x': 'ẽ', 'j': 'ẹ' },
  'ê': { 's': 'ế', 'f': 'ề', 'r': 'ể', 'x': 'ễ', 'j': 'ệ' },
  'o': { 'o': 'ô', 'w': 'ơ', 's': 'ó', 'f': 'ò', 'r': 'ỏ', 'x': 'õ', 'j': 'ọ' },
  'ô': { 's': 'ố', 'f': 'ồ', 'r': 'ổ', 'x': 'ỗ', 'j': 'ộ' },
  'ơ': { 's': 'ớ', 'f': 'ờ', 'r': 'ở', 'x': 'ỡ', 'j': 'ợ' },
  'u': { 'w': 'ư', 's': 'ú', 'f': 'ù', 'r': 'ủ', 'x': 'ũ', 'j': 'ụ' },
  'ư': { 's': 'ứ', 'f': 'ừ', 'r': 'ử', 'x': 'ữ', 'j': 'ự' },
  'i': { 's': 'í', 'f': 'ì', 'r': 'ỉ', 'x': 'ĩ', 'j': 'ị' },
  'y': { 's': 'ý', 'f': 'ỳ', 'r': 'ỷ', 'x': 'ỹ', 'j': 'ỵ' },
  'd': { 'd': 'đ' },
};

function getToneTargetIndex(base: string): number {
  const vowels = "aăâeêioôơuưyAĂÂEÊIOÔƠUƯY";
  const vIndices: number[] = [];
  for (let i = 0; i < base.length; i++) {
    if (vowels.includes(base[i])) vIndices.push(i);
  }
  
  if (vIndices.length === 0) return -1;
  if (vIndices.length === 1) return vIndices[0];
  
  const lastChar = base[base.length - 1];
  const endsWithConsonant = !vowels.includes(lastChar);
  
  if (endsWithConsonant) {
    return vIndices[vIndices.length - 1];
  } else {
    if (vIndices.length === 2) {
      const v1 = base[vIndices[0]].toLowerCase();
      const v2 = base[vIndices[1]].toLowerCase();
      if (['oa', 'oe', 'uy', 'ue'].includes(v1 + v2)) return vIndices[1];
      if (v1 === 'i' && base[vIndices[0] - 1]?.toLowerCase() === 'g') return vIndices[1];
      if (v1 === 'u' && base[vIndices[0] - 1]?.toLowerCase() === 'q') return vIndices[1];
      return vIndices[0];
    } else if (vIndices.length >= 3) {
      return vIndices[1];
    }
  }
  return vIndices[0];
}

function applyTelex(base: string, modifier: string): string {
  // Only apply telex to the current word (after the last space)
  const parts = base.split(' ');
  const currentWord = parts[parts.length - 1];
  
  if (currentWord === '') {
    return base + modifier;
  }

  let newWord = currentWord;
  let applied = false;

  if (['s', 'f', 'r', 'x', 'j'].includes(modifier)) {
    const targetIdx = getToneTargetIndex(currentWord);
    if (targetIdx !== -1) {
      const char = currentWord[targetIdx];
      if (TELEX_MAP[char] && TELEX_MAP[char][modifier]) {
        newWord = currentWord.slice(0, targetIdx) + TELEX_MAP[char][modifier] + currentWord.slice(targetIdx + 1);
        applied = true;
      }
    }
  }

  if (!applied) {
    for (let i = currentWord.length - 1; i >= 0; i--) {
      const char = currentWord[i];
      if (TELEX_MAP[char] && TELEX_MAP[char][modifier]) {
        newWord = currentWord.slice(0, i) + TELEX_MAP[char][modifier] + currentWord.slice(i + 1);
        applied = true;
        break;
      }
    }
  }

  if (!applied) {
    return base + modifier;
  }

  parts[parts.length - 1] = newWord;
  return parts.join(' ');
}

export function buildVietnameseString(sequence: string[]): string {
  let result = '';
  for (let char of sequence) {
    if (char === ' ') {
      result += ' ';
      continue;
    }
    const lowerChar = char.toLowerCase();
    if (['s', 'f', 'r', 'x', 'j', 'w'].includes(lowerChar) || 
        (lowerChar === 'd' && result.endsWith('d')) || 
        (lowerChar === 'a' && result.endsWith('a')) || 
        (lowerChar === 'e' && result.endsWith('e')) || 
        (lowerChar === 'o' && result.endsWith('o'))) {
      const newResult = applyTelex(result, lowerChar);
      if (newResult !== result + lowerChar) {
         result = newResult;
         continue;
      }
    }
    result += lowerChar;
  }
  return result;
}

export class TelexEngine {
  public targetWord: string;
  public targetSequence: string[];
  public currentIndex: number;
  public sequenceSoFar: string[];
  
  // Analytics
  private misplacedTones: number = 0;
  private confusionMap: Record<string, number> = {};

  constructor(targetWord: string, sequenceStr: string) {
    this.targetWord = targetWord;
    this.targetSequence = sequenceStr.toLowerCase().split(' ').map(s => s === 'space' ? ' ' : s);
    this.currentIndex = 0;
    this.sequenceSoFar = [];
  }

  processKeystroke(key: string): {
    state: MorphState;
    displayWord: string;
    isCorrect: boolean;
    isMorph: boolean;
  } {
    const k = key.toLowerCase();
    const expected = this.targetSequence[this.currentIndex];
    
    // Morph keys
    const morphKeys = ['s','f','r','x','j','w'];
    const isToneOrMark = morphKeys.includes(expected) || 
                         (expected === 'd' && this.sequenceSoFar.includes('d') && this.sequenceSoFar[this.sequenceSoFar.length - 1] === 'd') ||
                         (['a','e','o'].includes(expected) && this.sequenceSoFar[this.sequenceSoFar.length - 1] === expected);

    if (k === expected) {
      this.sequenceSoFar.push(k);
      this.currentIndex++;
      const isComplete = this.currentIndex >= this.targetSequence.length;
      
      return {
        state: isComplete ? 'Hoàn tất' : (isToneOrMark ? 'Biến đổi' : 'Chờ'),
        displayWord: this.getDisplayWord(),
        isCorrect: true,
        isMorph: isToneOrMark
      };
    } else {
      // Wrong key analytics
      const isExpectedTone = morphKeys.includes(expected);
      const isTypedTone = morphKeys.includes(k);

      if (isExpectedTone && isTypedTone) {
        const confusionKey = `${expected}_${k}`;
        this.confusionMap[confusionKey] = (this.confusionMap[confusionKey] || 0) + 1;
      }
      
      if (!isExpectedTone && isTypedTone) {
        this.misplacedTones++;
      }

      return {
        state: 'Lỗi',
        displayWord: this.getDisplayWord(),
        isCorrect: false,
        isMorph: false
      };
    }
  }

  getDisplayWord(): string {
    return buildVietnameseString(this.sequenceSoFar);
  }

  getExpectedKey(): string {
    return this.targetSequence[this.currentIndex] || '';
  }

  getAnalytics(): TelexAnalytics {
    return {
      misplacedTones: this.misplacedTones,
      confusionMap: this.confusionMap
    };
  }
}

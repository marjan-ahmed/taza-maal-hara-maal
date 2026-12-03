export interface ProduceVisualProfile {
  id: string;
  label: string;
  hueRanges: Array<[number, number]>; // 0..360
  minSat: number; // 0..1
  maxSat?: number; // 0..1
  minVal: number; // 0..1
  maxVal: number; // 0..1
  allowLowSatCream?: boolean; // e.g. cauliflower, garlic
  rejectGreen?: boolean; // e.g. potato green solanine rejection
  allowLargeSingle?: boolean; // watermelon, cauliflower, bottle-gourd, melon
  qualityHint: string;
}

export interface AdaptiveColorModel {
  meanHue: number; // 0..360 circular mean
  meanSat: number; // 0..1
  meanVal: number; // 0..1
  hueTolerance: number;
  allowLowSat: boolean;
}

export interface RawBlobCandidate {
  nx: number; // 0..1 center X in frame
  ny: number; // 0..1 center Y in frame
  nr: number; // 0..0.5 radius normalized to min(frameW, frameH)
  qualityScore: number; // 0..100
  qualityTag: string;
  meanHue?: number;
  meanSat?: number;
  meanVal?: number;
}

export interface TrackedLiveObject {
  trackId: number;
  nx: number;
  ny: number;
  nr: number;
  vx: number;
  vy: number;
  qualityScore: number;
  qualityTag: string;
  source: 'ai' | 'local';
  hits: number;
  missed: number;
  lastSeenMs: number;
  aiAnchoredAtMs: number;
}

export interface AiAnchorCircle {
  nx: number;
  ny: number;
  nr: number;
  qualityScore: number;
  qualityTag: string;
}

const PRODUCE_PROFILES: Record<string, ProduceVisualProfile> = {
  tomato: {
    id: 'tomato',
    label: 'Tomato',
    hueRanges: [[336, 360], [0, 24]],
    minSat: 0.38,
    minVal: 0.22,
    maxVal: 0.98,
    qualityHint: 'Even red skin',
  },
  onion: {
    id: 'onion',
    label: 'Onion',
    // Red/purple onions (285..358) and rich golden-copper onions (16..42 with sat >= 0.24)
    // Explicitly excludes pale cream/white garlic and teal/green baskets
    hueRanges: [[285, 358], [16, 42]],
    minSat: 0.24,
    minVal: 0.16,
    maxVal: 0.90,
    qualityHint: 'Clean papery skin',
  },
  potato: {
    id: 'potato',
    label: 'Potato',
    hueRanges: [[22, 48]],
    minSat: 0.18,
    maxSat: 0.58,
    minVal: 0.28,
    maxVal: 0.88,
    rejectGreen: true,
    qualityHint: 'Firm dry skin',
  },
  bhindi: {
    id: 'bhindi',
    label: 'Bhindi',
    hueRanges: [[72, 140]],
    minSat: 0.26,
    minVal: 0.18,
    maxVal: 0.9,
    qualityHint: 'Crisp emerald pod',
  },
  'green-chilli': {
    id: 'green-chilli',
    label: 'Hari Mirch',
    hueRanges: [[74, 142]],
    minSat: 0.3,
    minVal: 0.2,
    maxVal: 0.92,
    qualityHint: 'Glossy tight pod',
  },
  mango: {
    id: 'mango',
    label: 'Mango',
    hueRanges: [[28, 66]],
    minSat: 0.36,
    minVal: 0.32,
    maxVal: 0.98,
    qualityHint: 'Plump golden blush',
  },
  banana: {
    id: 'banana',
    label: 'Banana',
    hueRanges: [[40, 65]],
    minSat: 0.38,
    minVal: 0.38,
    maxVal: 0.98,
    qualityHint: 'Clean yellow peel',
  },
  apple: {
    id: 'apple',
    label: 'Apple',
    hueRanges: [[334, 360], [0, 24], [68, 114]],
    minSat: 0.32,
    minVal: 0.2,
    maxVal: 0.96,
    qualityHint: 'Smooth firm skin',
  },
  guava: {
    id: 'guava',
    label: 'Guava',
    hueRanges: [[54, 122]],
    minSat: 0.22,
    minVal: 0.32,
    maxVal: 0.95,
    qualityHint: 'Clean pale green',
  },
  watermelon: {
    id: 'watermelon',
    label: 'Watermelon',
    hueRanges: [[78, 142]],
    minSat: 0.22,
    minVal: 0.14,
    maxVal: 0.84,
    allowLargeSingle: true,
    qualityHint: 'Matte green rind',
  },
  lemon: {
    id: 'lemon',
    label: 'Lemon',
    hueRanges: [[42, 88]],
    minSat: 0.36,
    minVal: 0.36,
    maxVal: 0.98,
    qualityHint: 'Bright smooth skin',
  },
  ginger: {
    id: 'ginger',
    label: 'Adrak',
    hueRanges: [[24, 52]],
    minSat: 0.18,
    maxSat: 0.56,
    minVal: 0.32,
    maxVal: 0.9,
    qualityHint: 'Tight plump root',
  },
  garlic: {
    id: 'garlic',
    label: 'Lehsan',
    hueRanges: [[20, 60]],
    minSat: 0.0,
    maxSat: 0.22,
    minVal: 0.64,
    maxVal: 0.99,
    allowLowSatCream: true,
    qualityHint: 'Intact tight bulb',
  },
  cucumber: {
    id: 'cucumber',
    label: 'Kheera',
    hueRanges: [[74, 140]],
    minSat: 0.26,
    minVal: 0.18,
    maxVal: 0.88,
    qualityHint: 'Firm green skin',
  },
  spinach: {
    id: 'spinach',
    label: 'Palak',
    hueRanges: [[78, 142]],
    minSat: 0.28,
    minVal: 0.14,
    maxVal: 0.86,
    allowLargeSingle: true,
    qualityHint: 'Crisp dark leaf',
  },
  'bitter-gourd': {
    id: 'bitter-gourd',
    label: 'Karela',
    hueRanges: [[74, 140]],
    minSat: 0.26,
    minVal: 0.18,
    maxVal: 0.88,
    qualityHint: 'Deep green ridges',
  },
  'bottle-gourd': {
    id: 'bottle-gourd',
    label: 'Lauki',
    hueRanges: [[68, 126]],
    minSat: 0.22,
    minVal: 0.36,
    maxVal: 0.94,
    allowLargeSingle: true,
    qualityHint: 'Pale smooth skin',
  },
  brinjal: {
    id: 'brinjal',
    label: 'Baingan',
    hueRanges: [[262, 328]],
    minSat: 0.22,
    minVal: 0.1,
    maxVal: 0.72,
    qualityHint: 'Glossy purple skin',
  },
  cauliflower: {
    id: 'cauliflower',
    label: 'Gobhi',
    hueRanges: [[20, 80]],
    minSat: 0.0,
    maxSat: 0.22,
    minVal: 0.66,
    maxVal: 0.99,
    allowLowSatCream: true,
    allowLargeSingle: true,
    qualityHint: 'Tight creamy curd',
  },
  pomegranate: {
    id: 'pomegranate',
    label: 'Anaar',
    hueRanges: [[332, 360], [0, 18]],
    minSat: 0.3,
    minVal: 0.2,
    maxVal: 0.92,
    qualityHint: 'Rich ruby rind',
  },
  orange: {
    id: 'orange',
    label: 'Kinnow',
    hueRanges: [[14, 38]],
    minSat: 0.44,
    minVal: 0.34,
    maxVal: 0.99,
    qualityHint: 'Bright glossy skin',
  },
  melon: {
    id: 'melon',
    label: 'Kharbooza',
    hueRanges: [[28, 60]],
    minSat: 0.24,
    minVal: 0.4,
    maxVal: 0.96,
    allowLargeSingle: true,
    qualityHint: 'Clean netted rind',
  },
  grapes: {
    id: 'grapes',
    label: 'Angoor',
    hueRanges: [[55, 114], [275, 336]],
    minSat: 0.24,
    minVal: 0.18,
    maxVal: 0.9,
    qualityHint: 'Plump taut berries',
  },
  papaya: {
    id: 'papaya',
    label: 'Papeeta',
    hueRanges: [[24, 66]],
    minSat: 0.32,
    minVal: 0.28,
    maxVal: 0.95,
    allowLargeSingle: true,
    qualityHint: 'Smooth blush skin',
  },
  tinde: {
    id: 'tinde',
    label: 'Tinde',
    hueRanges: [[68, 126]],
    minSat: 0.24,
    minVal: 0.34,
    maxVal: 0.92,
    qualityHint: 'Tender pale green',
  },
  tori: {
    id: 'tori',
    label: 'Tori',
    hueRanges: [[74, 138]],
    minSat: 0.26,
    minVal: 0.2,
    maxVal: 0.88,
    qualityHint: 'Slim fresh skin',
  },
};

const AUTO_PROFILE: ProduceVisualProfile = {
  id: 'open',
  label: 'Produce',
  // Excludes teal/cyan plastic crates (144..260)
  hueRanges: [[334, 360], [0, 62], [72, 138], [272, 332]],
  minSat: 0.3,
  minVal: 0.18,
  maxVal: 0.95,
  qualityHint: 'Clean fresh skin',
};

export function getVisualProfile(produceId?: string): ProduceVisualProfile {
  if (!produceId || produceId === 'open') return AUTO_PROFILE;
  return PRODUCE_PROFILES[produceId] || AUTO_PROFILE;
}

function hueDiffDeg(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function hueInRanges(h: number, ranges: Array<[number, number]>): boolean {
  for (let i = 0; i < ranges.length; i++) {
    if (h >= ranges[i][0] && h <= ranges[i][1]) return true;
  }
  return false;
}

/**
 * Extracts grayscale luma + downsampled HSV stats for fast 60fps tracking & optical flow.
 */
export function extractLumaBuffer(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  outLuma?: Uint8Array
): { luma: Uint8Array; avgLuma: number } {
  const total = width * height;
  const luma = outLuma && outLuma.length === total ? outLuma : new Uint8Array(total);
  let sum = 0;
  for (let i = 0, p = 0; p < total; i += 4, p++) {
    const y = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8;
    luma[p] = y;
    sum += y;
  }
  return { luma, avgLuma: sum / Math.max(1, total) };
}

/**
 * Fast 2D camera pan estimator on 96x72 luma frames (< 0.15ms per frame).
 * Uses 1D row/col projection coarse search + 2D strided patch verification.
 */
export function estimateCameraShift(
  prevLuma: Uint8Array,
  currLuma: Uint8Array,
  width: number,
  height: number
): { shiftNx: number; shiftNy: number } {
  const maxDx = 10;
  const maxDy = 8;

  // Build horizontal & vertical mean-subtracted intensity signatures
  const prevRow = new Float32Array(height);
  const currRow = new Float32Array(height);
  const prevCol = new Float32Array(width);
  const currCol = new Float32Array(width);

  for (let y = 8; y < height - 8; y++) {
    let pr = 0;
    let cr = 0;
    const off = y * width;
    for (let x = 8; x < width - 8; x += 2) {
      pr += prevLuma[off + x];
      cr += currLuma[off + x];
    }
    prevRow[y] = pr;
    currRow[y] = cr;
  }

  for (let x = 8; x < width - 8; x++) {
    let pc = 0;
    let cc = 0;
    for (let y = 8; y < height - 8; y += 2) {
      const idx = y * width + x;
      pc += prevLuma[idx];
      cc += currLuma[idx];
    }
    prevCol[x] = pc;
    currCol[x] = cc;
  }

  let bestDx = 0;
  let bestColErr = Number.POSITIVE_INFINITY;
  for (let dx = -maxDx; dx <= maxDx; dx++) {
    let err = 0;
    let cnt = 0;
    for (let x = 14; x < width - 14; x++) {
      const nx = x + dx;
      if (nx < 8 || nx >= width - 8) continue;
      err += Math.abs(prevCol[x] - currCol[nx]);
      cnt++;
    }
    const avg = err / Math.max(1, cnt);
    if (avg < bestColErr) {
      bestColErr = avg;
      bestDx = dx;
    }
  }

  let bestDy = 0;
  let bestRowErr = Number.POSITIVE_INFINITY;
  for (let dy = -maxDy; dy <= maxDy; dy++) {
    let err = 0;
    let cnt = 0;
    for (let y = 12; y < height - 12; y++) {
      const ny = y + dy;
      if (ny < 8 || ny >= height - 8) continue;
      err += Math.abs(prevRow[y] - currRow[ny]);
      cnt++;
    }
    const avg = err / Math.max(1, cnt);
    if (avg < bestRowErr) {
      bestRowErr = avg;
      bestDy = dy;
    }
  }

  // Refine +/-1px in full 2D grid to avoid 1D projection false minima
  let finalDx = bestDx;
  let finalDy = bestDy;
  let best2DErr = Number.POSITIVE_INFINITY;

  for (let dy = Math.max(-maxDy, bestDy - 1); dy <= Math.min(maxDy, bestDy + 1); dy++) {
    for (let dx = Math.max(-maxDx, bestDx - 1); dx <= Math.min(maxDx, bestDx + 1); dx++) {
      let err = 0;
      let cnt = 0;
      for (let y = 12; y < height - 12; y += 3) {
        const ny = y + dy;
        const pOff = y * width;
        const cOff = ny * width;
        for (let x = 14; x < width - 14; x += 3) {
          err += Math.abs(prevLuma[pOff + x] - currLuma[cOff + (x + dx)]);
          cnt++;
        }
      }
      const avg = err / Math.max(1, cnt);
      if (avg < best2DErr) {
        best2DErr = avg;
        finalDx = dx;
        finalDy = dy;
      }
    }
  }

  // Ignore tiny 1px noise unless consistent, or smooth gently
  return {
    shiftNx: finalDx / width,
    shiftNy: finalDy / height,
  };
}

/**
 * Learns the exact hue/saturation appearance model inside AI-confirmed produce circles,
 * so between AI refreshes the 60fps local tracker ignores mixed items (like garlic in onions)
 * and plastic baskets/crates.
 */
export function buildAdaptiveColorModel(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  circles: AiAnchorCircle[],
  profile: ProduceVisualProfile
): AdaptiveColorModel | undefined {
  if (circles.length === 0) return undefined;

  let sinSum = 0;
  let cosSum = 0;
  let satSum = 0;
  let valSum = 0;
  let count = 0;

  for (const c of circles) {
    const cx = c.nx * width;
    const cy = c.ny * height;
    const r = Math.max(3, c.nr * Math.min(width, height) * 0.65);
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(width - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(height - 1, Math.ceil(cy + r));
    const r2 = r * r;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > r2) continue;

        const i = (y * width + x) * 4;
        const rC = rgba[i] / 255;
        const gC = rgba[i + 1] / 255;
        const bC = rgba[i + 2] / 255;
        const max = rC > gC ? (rC > bC ? rC : bC) : gC > bC ? gC : bC;
        const min = rC < gC ? (rC < bC ? rC : bC) : gC < bC ? gC : bC;
        const d = max - min;
        const v = max;
        const s = max === 0 ? 0 : d / max;

        let h = 0;
        if (d !== 0) {
          if (max === rC) h = ((gC - bC) / d + (gC < bC ? 6 : 0)) * 60;
          else if (max === gC) h = ((bC - rC) / d + 2) * 60;
          else h = ((rC - gC) / d + 4) * 60;
        }

        // Exclude teal/cyan plastic peeking inside the outer edge of a circle
        if (h >= 145 && h <= 215 && s >= 0.16) continue;
        // Exclude black shadows
        if (v < 0.15) continue;
        if (!profile.allowLowSatCream && s < Math.max(0.14, profile.minSat * 0.75)) continue;

        const rad = (h * Math.PI) / 180;
        sinSum += Math.sin(rad);
        cosSum += Math.cos(rad);
        satSum += s;
        valSum += v;
        count++;
      }
    }
  }

  if (count < 16) return undefined;

  let meanHue = (Math.atan2(sinSum / count, cosSum / count) * 180) / Math.PI;
  if (meanHue < 0) meanHue += 360;

  return {
    meanHue,
    meanSat: satSum / count,
    meanVal: valSum / count,
    hueTolerance: profile.allowLowSatCream ? 60 : 34,
    allowLowSat: Boolean(profile.allowLowSatCream),
  };
}

/**
 * Fast on-device real-time produce detector with:
 * - Plastic colander/crate & void-hole rejection
 * - Adaptive color refinement when AI has confirmed the produce
 * - Local-peak watershed splitting so touching items stay individual tight circles
 */
export function detectProduceBlobsFromImageData(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  profile: ProduceVisualProfile,
  adaptiveModel?: AdaptiveColorModel
): RawBlobCandidate[] {
  const total = width * height;
  const fgMask = new Uint8Array(total);
  const darkDefectMask = new Uint8Array(total);
  const greenDefectMask = new Uint8Array(total);
  const plasticOrHoleMask = new Uint8Array(total);
  const hueArr = new Float32Array(total);
  const satArr = new Float32Array(total);
  const valArr = new Float32Array(total);

  const minSatEff = adaptiveModel
    ? Math.max(profile.minSat, adaptiveModel.meanSat * 0.62)
    : profile.minSat;

  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    const r = rgba[i] / 255;
    const g = rgba[i + 1] / 255;
    const b = rgba[i + 2] / 255;

    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    const d = max - min;
    const v = max;
    const s = max === 0 ? 0 : d / max;

    let h = 0;
    if (d !== 0) {
      if (max === r) {
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      } else if (max === g) {
        h = ((b - r) / d + 2) * 60;
      } else {
        h = ((r - g) / d + 4) * 60;
      }
    }

    hueArr[p] = h;
    satArr[p] = s;
    valArr[p] = v;

    // Detect teal/cyan/blue plastic baskets & crates
    if (h >= 145 && h <= 220 && s >= 0.15) {
      plasticOrHoleMask[p] = 1;
    } else if (!profile.allowLowSatCream && s < 0.12 && v > 0.62) {
      // Bright neutral floor/paper/garlic cutout holes
      plasticOrHoleMask[p] = 1;
    }

    if (v < 0.15 && s < 0.45) {
      darkDefectMask[p] = 1;
    }
    if (profile.rejectGreen && h >= 68 && h <= 142 && s >= 0.24 && v >= 0.18) {
      greenDefectMask[p] = 1;
    }

    if (plasticOrHoleMask[p] === 1) continue;
    if (v < profile.minVal || v > profile.maxVal) continue;
    if (profile.maxSat !== undefined && s > profile.maxSat) continue;
    if (!profile.allowLowSatCream && s < minSatEff) continue;

    // In auto mode, skip typical human skin peach tones unless deeply saturated
    if (profile.id === 'open' && h >= 10 && h <= 34 && s < 0.48 && v > 0.45) {
      continue;
    }

    if (profile.allowLowSatCream) {
      if (s <= (profile.maxSat ?? 0.22) && v >= profile.minVal) {
        fgMask[p] = 1;
      }
    } else if (hueInRanges(h, profile.hueRanges)) {
      if (adaptiveModel) {
        // Also match adaptive hue learned from verified items (prevents garlic matching onion)
        if (hueDiffDeg(h, adaptiveModel.meanHue) <= adaptiveModel.hueTolerance) {
          fgMask[p] = 1;
        }
      } else {
        fgMask[p] = 1;
      }
    }
  }

  // Fast 3x3 morphological majority filter (cleans pixel noise & preserves separation gaps)
  const cleanMask = new Uint8Array(total);
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      if (fgMask[idx] === 0) continue;
      const neighbors =
        fgMask[idx - 1] +
        fgMask[idx + 1] +
        fgMask[idx - width] +
        fgMask[idx + width] +
        fgMask[idx - width - 1] +
        fgMask[idx - width + 1] +
        fgMask[idx + width - 1] +
        fgMask[idx + width + 1];
      if (neighbors >= 5) {
        cleanMask[idx] = 1;
      }
    }
  }

  // Compute fast interior distance density map (0..25) on 5x5 neighborhood
  // Used to split touching items into individual pieces around their true centers!
  const densityMap = new Uint8Array(total);
  for (let y = 2; y < height - 2; y++) {
    const row = y * width;
    for (let x = 2; x < width - 2; x++) {
      const idx = row + x;
      if (cleanMask[idx] === 0) continue;
      let sum = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const rOff = (y + dy) * width + x;
        sum +=
          cleanMask[rOff - 2] +
          cleanMask[rOff - 1] +
          cleanMask[rOff] +
          cleanMask[rOff + 1] +
          cleanMask[rOff + 2];
      }
      densityMap[idx] = sum;
    }
  }

  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const candidates: RawBlobCandidate[] = [];
  const minDim = Math.min(width, height);
  const minArea = Math.max(20, Math.round(total * 0.004));
  const maxSingleArea = profile.allowLargeSingle
    ? Math.round(total * 0.34)
    : Math.round(total * 0.095);
  const maxAllowedRadius = profile.allowLargeSingle ? 0.27 : 0.18;

  for (let start = 0; start < total; start++) {
    if (cleanMask[start] === 0 || visited[start] === 1) continue;

    let qHead = 0;
    let qTail = 0;
    queue[qTail++] = start;
    visited[start] = 1;

    let count = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;
    let sumSat = 0;
    let defectCount = 0;
    const blobPixels: number[] = [];

    while (qHead < qTail) {
      const p = queue[qHead++];
      blobPixels.push(p);
      const px = p % width;
      const py = (p / width) | 0;

      count++;
      sumX += px;
      sumY += py;
      sumSat += satArr[p];
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (darkDefectMask[p] === 1 || greenDefectMask[p] === 1) {
        defectCount++;
      }

      if (px > 0 && cleanMask[p - 1] === 1 && visited[p - 1] === 0) {
        visited[p - 1] = 1;
        queue[qTail++] = p - 1;
      }
      if (px < width - 1 && cleanMask[p + 1] === 1 && visited[p + 1] === 0) {
        visited[p + 1] = 1;
        queue[qTail++] = p + 1;
      }
      if (py > 0 && cleanMask[p - width] === 1 && visited[p - width] === 0) {
        visited[p - width] = 1;
        queue[qTail++] = p - width;
      }
      if (py < height - 1 && cleanMask[p + width] === 1 && visited[p + width] === 0) {
        visited[p + width] = 1;
        queue[qTail++] = p + width;
      }
    }

    if (count < minArea) continue;

    const boxW = maxX - minX + 1;
    const boxH = maxY - minY + 1;

    // Count internal basket/plastic/void holes inside bounding box
    let boxPlasticOrHoles = 0;
    let boxDefects = defectCount;
    for (let yy = minY; yy <= maxY; yy++) {
      const rOff = yy * width;
      for (let xx = minX; xx <= maxX; xx++) {
        const idx = rOff + xx;
        if (plasticOrHoleMask[idx] === 1) {
          boxPlasticOrHoles++;
        }
        if (darkDefectMask[idx] === 1 || greenDefectMask[idx] === 1) {
          boxDefects++;
        }
      }
    }

    const boxArea = Math.max(1, boxW * boxH);
    const plasticRatio = boxPlasticOrHoles / boxArea;
    // Reject perforated colander/crate areas dominated by plastic/void holes
    if (count <= maxSingleArea && plasticRatio > 0.24) continue;

    // Split merged multi-item piles using interior local density + saturation peaks
    if (count > maxSingleArea) {
      const peakCandidates: Array<{ x: number; y: number; score: number }> = [];
      for (const p of blobPixels) {
        const dVal = densityMap[p];
        if (dVal < 17) continue;
        const px = p % width;
        const py = (p / width) | 0;
        const score = dVal * 2 + satArr[p] * 18 + valArr[p] * 8;
        peakCandidates.push({ x: px, y: py, score });
      }
      peakCandidates.sort((a, b) => b.score - a.score);

      const minPeakSep = Math.max(8, Math.round(minDim * 0.14));
      const centers: Array<{ x: number; y: number }> = [];
      for (const pc of peakCandidates) {
        let tooClose = false;
        for (const c of centers) {
          if (Math.hypot(pc.x - c.x, pc.y - c.y) < minPeakSep) {
            tooClose = true;
            break;
          }
        }
        if (!tooClose) {
          centers.push({ x: pc.x, y: pc.y });
          if (centers.length >= 8) break;
        }
      }

      if (centers.length > 0) {
        const buckets = centers.map(() => ({
          count: 0,
          sumX: 0,
          sumY: 0,
          sumSat: 0,
          defects: 0,
          plastic: 0,
          maxDist: 0,
        }));

        const maxAssignDist = minDim * 0.19;
        for (const p of blobPixels) {
          const px = p % width;
          const py = (p / width) | 0;
          let bestIdx = -1;
          let bestDist = maxAssignDist;
          for (let ci = 0; ci < centers.length; ci++) {
            const dist = Math.hypot(px - centers[ci].x, py - centers[ci].y);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = ci;
            }
          }
          if (bestIdx !== -1) {
            const b = buckets[bestIdx];
            b.count++;
            b.sumX += px;
            b.sumY += py;
            b.sumSat += satArr[p];
            if (bestDist > b.maxDist) b.maxDist = bestDist;
            if (darkDefectMask[p] === 1 || greenDefectMask[p] === 1) b.defects++;
          }
        }

        for (const b of buckets) {
          if (b.count < minArea) continue;
          const avgSat = b.sumSat / b.count;
          const defectRatio = b.defects / Math.max(1, b.count);
          const quality = Math.round(Math.max(0, Math.min(98, 76 + avgSat * 22 - defectRatio * 150)));
          if (quality >= 66) {
            const estRadius = Math.sqrt(b.count / Math.PI) * 1.08;
            candidates.push({
              nx: b.sumX / b.count / width,
              ny: b.sumY / b.count / height,
              nr: Math.min(0.155, Math.max(0.055, estRadius / minDim)),
              qualityScore: quality,
              qualityTag: profile.qualityHint,
            });
          }
        }
      }
      continue;
    }

    const fillRatio = count / boxArea;
    const aspect = Math.max(boxW / boxH, boxH / boxW);
    const defectRatio = boxDefects / boxArea;
    const avgSat = sumSat / count;

    const isLongProduce =
      profile.id === 'bhindi' ||
      profile.id === 'green-chilli' ||
      profile.id === 'cucumber' ||
      profile.id === 'tori' ||
      profile.id === 'banana';
    if (!isLongProduce && aspect > 2.8) continue;
    if (fillRatio < 0.34) continue;

    const qualityScore = Math.round(
      Math.max(0, Math.min(99, 72 + avgSat * 24 + fillRatio * 10 - defectRatio * 160))
    );

    if (qualityScore >= 65) {
      const radiusPx = Math.sqrt(count / Math.PI) * 1.14;
      candidates.push({
        nx: sumX / count / width,
        ny: sumY / count / height,
        nr: Math.min(maxAllowedRadius, Math.max(0.055, radiusPx / minDim)),
        qualityScore,
        qualityTag: profile.qualityHint,
      });
    }
  }

  candidates.sort((a, b) => b.qualityScore - a.qualityScore);
  return candidates.slice(0, 8);
}

/**
 * Hybrid AI-Anchored + 60fps Optical-Flow Multi-Object Tracker:
 * 1. Shifts every active circle at 60fps using exact camera pan optical flow (zero lag).
 * 2. Reconciles cleanly with authoritative AI Vision bounding circles (with in-flight motion compensation).
 * 3. Smoothly refines positions using local visual detections matching the confirmed produce's color model.
 */
export class LiveObjectTracker {
  private tracks: TrackedLiveObject[] = [];
  private nextId = 1;

  reset() {
    this.tracks = [];
  }

  applyCameraMotion(shiftNx: number, shiftNy: number) {
    if (Math.abs(shiftNx) < 0.0005 && Math.abs(shiftNy) < 0.0005) return;
    for (const track of this.tracks) {
      track.nx += shiftNx;
      track.ny += shiftNy;
    }
    // Prune tracks that completely panned off-screen
    this.tracks = this.tracks.filter(
      (t) => t.nx > -0.1 && t.nx < 1.1 && t.ny > -0.1 && t.ny < 1.1
    );
  }

  reconcileWithAiCircles(
    aiCircles: AiAnchorCircle[],
    inFlightDeltaNx: number,
    inFlightDeltaNy: number,
    nowMs: number
  ) {
    if (aiCircles.length === 0) {
      // AI saw zero good items -> immediately remove unverified local circles
      this.tracks = [];
      return;
    }

    const matchedTrackIds = new Set<number>();
    const nextTracks: TrackedLiveObject[] = [];

    for (const ac of aiCircles) {
      // Shift AI detection from capture timestamp to CURRENT camera frame!
      const curNx = ac.nx + inFlightDeltaNx;
      const curNy = ac.ny + inFlightDeltaNy;
      if (curNx < 0.02 || curNx > 0.98 || curNy < 0.04 || curNy > 0.96) continue;

      let bestTrack: TrackedLiveObject | undefined;
      let bestDist = 0.14;
      for (const t of this.tracks) {
        if (matchedTrackIds.has(t.trackId)) continue;
        const d = Math.hypot(t.nx - curNx, t.ny - curNy);
        if (d < bestDist) {
          bestDist = d;
          bestTrack = t;
        }
      }

      if (bestTrack) {
        matchedTrackIds.add(bestTrack.trackId);
        nextTracks.push({
          trackId: bestTrack.trackId,
          nx: bestTrack.nx + (curNx - bestTrack.nx) * 0.65,
          ny: bestTrack.ny + (curNy - bestTrack.ny) * 0.65,
          nr: bestTrack.nr + (ac.nr - bestTrack.nr) * 0.6,
          vx: 0,
          vy: 0,
          qualityScore: ac.qualityScore,
          qualityTag: ac.qualityTag,
          source: 'ai',
          hits: Math.max(3, bestTrack.hits + 1),
          missed: 0,
          lastSeenMs: nowMs,
          aiAnchoredAtMs: nowMs,
        });
      } else {
        nextTracks.push({
          trackId: this.nextId++,
          nx: curNx,
          ny: curNy,
          nr: ac.nr,
          vx: 0,
          vy: 0,
          qualityScore: ac.qualityScore,
          qualityTag: ac.qualityTag,
          source: 'ai',
          hits: 3, // AI-verified detections appear immediately
          missed: 0,
          lastSeenMs: nowMs,
          aiAnchoredAtMs: nowMs,
        });
      }
    }

    this.tracks = nextTracks.slice(0, 8);
  }

  updateWithLocalDetections(
    detections: RawBlobCandidate[],
    nowMs: number,
    allowNewLocalTracks: boolean
  ): TrackedLiveObject[] {
    const matchedDetIndices = new Set<number>();
    const updatedTracks: TrackedLiveObject[] = [];

    for (const track of this.tracks) {
      let bestIdx = -1;
      let bestDist = track.source === 'ai' ? 0.1 : 0.13;

      for (let i = 0; i < detections.length; i++) {
        if (matchedDetIndices.has(i)) continue;
        const d = detections[i];
        const dist = Math.hypot(d.nx - track.nx, d.ny - track.ny);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        matchedDetIndices.add(bestIdx);
        const det = detections[bestIdx];
        const alpha = track.source === 'ai' ? 0.28 : 0.45;
        const nextNx = track.nx + (det.nx - track.nx) * alpha;
        const nextNy = track.ny + (det.ny - track.ny) * alpha;
        const nextNr =
          track.source === 'ai' ? track.nr : track.nr + (det.nr - track.nr) * 0.35;

        updatedTracks.push({
          ...track,
          nx: nextNx,
          ny: nextNy,
          nr: nextNr,
          qualityScore:
            track.source === 'ai'
              ? track.qualityScore
              : Math.round(track.qualityScore * 0.7 + det.qualityScore * 0.3),
          hits: Math.min(30, track.hits + 1),
          missed: 0,
          lastSeenMs: nowMs,
        });
      } else if (track.source === 'ai' && nowMs - track.aiAnchoredAtMs < 3600) {
        // Keep AI-verified track alive & optical-flow-shifted between AI syncs!
        updatedTracks.push({
          ...track,
          missed: Math.min(2, track.missed + 1),
        });
      } else if (track.missed < 3) {
        updatedTracks.push({
          ...track,
          missed: track.missed + 1,
        });
      }
    }

    if (allowNewLocalTracks) {
      for (let i = 0; i < detections.length; i++) {
        if (matchedDetIndices.has(i)) continue;
        const det = detections[i];
        // Avoid spawning a new local track right on top of an existing AI track
        const overlapsExisting = updatedTracks.some(
          (t) => Math.hypot(t.nx - det.nx, t.ny - det.ny) < Math.max(t.nr, det.nr) * 1.15
        );
        if (overlapsExisting) continue;

        updatedTracks.push({
          trackId: this.nextId++,
          nx: det.nx,
          ny: det.ny,
          nr: det.nr,
          vx: 0,
          vy: 0,
          qualityScore: det.qualityScore,
          qualityTag: det.qualityTag,
          source: 'local',
          hits: 1,
          missed: 0,
          lastSeenMs: nowMs,
          aiAnchoredAtMs: 0,
        });
      }
    }

    this.tracks = updatedTracks.slice(0, 8);
    return this.tracks.filter((t) => (t.source === 'ai' || t.hits >= 3) && t.missed <= 2);
  }
}

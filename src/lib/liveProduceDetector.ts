export interface ContourPoint {
  x: number; // normalized 0..1 of frame width
  y: number; // normalized 0..1 of frame height
}

export const CONTOUR_POINT_COUNT = 24;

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
  allowElongatedSingle?: boolean; // banana, bhindi, tori, cucumber, brinjal, papaya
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
  nr: number; // 0..0.5 effective radius normalized to min(frameW, frameH)
  contour: ContourPoint[]; // 24-point shape-hugging normalized outline
  qualityScore: number; // 0..100
  qualityTag: string;
}

export interface TrackedLiveObject {
  trackId: number;
  nx: number;
  ny: number;
  nr: number;
  contour: ContourPoint[];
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
  contour: ContourPoint[];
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
    hueRanges: [[285, 358], [16, 42]],
    minSat: 0.24,
    minVal: 0.16,
    maxVal: 0.9,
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
    allowElongatedSingle: true,
    qualityHint: 'Crisp emerald pod',
  },
  'green-chilli': {
    id: 'green-chilli',
    label: 'Hari Mirch',
    hueRanges: [[74, 142]],
    minSat: 0.3,
    minVal: 0.2,
    maxVal: 0.92,
    allowElongatedSingle: true,
    qualityHint: 'Glossy tight pod',
  },
  mango: {
    id: 'mango',
    label: 'Mango',
    hueRanges: [[28, 66]],
    minSat: 0.36,
    minVal: 0.32,
    maxVal: 0.98,
    allowElongatedSingle: true,
    qualityHint: 'Plump golden blush',
  },
  banana: {
    id: 'banana',
    label: 'Banana',
    hueRanges: [[40, 65]],
    minSat: 0.38,
    minVal: 0.38,
    maxVal: 0.98,
    allowElongatedSingle: true,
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
    allowElongatedSingle: true,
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
    allowElongatedSingle: true,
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
    allowElongatedSingle: true,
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
    allowElongatedSingle: true,
    qualityHint: 'Pale smooth skin',
  },
  brinjal: {
    id: 'brinjal',
    label: 'Baingan',
    hueRanges: [[262, 328]],
    minSat: 0.22,
    minVal: 0.1,
    maxVal: 0.72,
    allowElongatedSingle: true,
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
    allowElongatedSingle: true,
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
    allowElongatedSingle: true,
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
    allowElongatedSingle: true,
    qualityHint: 'Slim fresh skin',
  },
};

const AUTO_PROFILE: ProduceVisualProfile = {
  id: 'open',
  label: 'Produce',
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

export function buildFallbackEllipseContour(
  nx: number,
  ny: number,
  rx: number,
  ry: number
): ContourPoint[] {
  const pts: ContourPoint[] = [];
  for (let i = 0; i < CONTOUR_POINT_COUNT; i++) {
    // Start at top-center (-PI/2) moving clockwise so vertex order matches traced contours
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / CONTOUR_POINT_COUNT;
    pts.push({
      x: nx + Math.cos(angle) * rx,
      y: ny + Math.sin(angle) * ry,
    });
  }
  return pts;
}

// 8-connected clockwise neighbor offsets (W, NW, N, NE, E, SE, S, SW)
const MOORE_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
];

/**
 * Extracts a smooth, shape-hugging 24-vertex closed polygon contour from any segmented
 * list of foreground pixel indices using morphological hole-closing, Moore-Neighbor
 * outer perimeter tracing, canonical top-center rotation, arc-length resampling, and smoothing.
 */
export function extractContourFromPixelList(
  pixels: number[],
  width: number,
  height: number,
  fallbackNx: number,
  fallbackNy: number,
  fallbackNr: number
): ContourPoint[] {
  if (pixels.length < 10) {
    const minDim = Math.min(width, height);
    const rx = (fallbackNr * minDim) / width;
    const ry = (fallbackNr * minDim) / height;
    return buildFallbackEllipseContour(fallbackNx, fallbackNy, rx, ry);
  }

  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;
  for (let i = 0; i < pixels.length; i++) {
    const p = pixels[i];
    const px = p % width;
    const py = (p / width) | 0;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  const pad = 2;
  const ox = minX - pad;
  const oy = minY - pad;
  const gw = maxX - minX + 1 + pad * 2;
  const gh = maxY - minY + 1 + pad * 2;
  const raw = new Uint8Array(gw * gh);

  for (let i = 0; i < pixels.length; i++) {
    const p = pixels[i];
    const gx = (p % width) - ox;
    const gy = ((p / width) | 0) - oy;
    raw[gy * gw + gx] = 1;
  }

  // 1-pass 3x3 morphological hole-filling so highlights/pinholes don't dent the outer edge
  const closed = new Uint8Array(raw);
  for (let y = 1; y < gh - 1; y++) {
    const row = y * gw;
    for (let x = 1; x < gw - 1; x++) {
      const idx = row + x;
      if (raw[idx] === 1) continue;
      const n4 = raw[idx - 1] + raw[idx + 1] + raw[idx - gw] + raw[idx + gw];
      if (n4 >= 3) {
        closed[idx] = 1;
      }
    }
  }

  // Find starting boundary pixel (top-most, then left-most)
  let sx = -1;
  let sy = -1;
  for (let y = 1; y < gh - 1 && sx === -1; y++) {
    const row = y * gw;
    for (let x = 1; x < gw - 1; x++) {
      if (closed[row + x] === 1) {
        sx = x;
        sy = y;
        break;
      }
    }
  }

  if (sx === -1) {
    const minDim = Math.min(width, height);
    return buildFallbackEllipseContour(
      fallbackNx,
      fallbackNy,
      (fallbackNr * minDim) / width,
      (fallbackNr * minDim) / height
    );
  }

  // Moore-Neighbor outer contour trace
  const boundary: ContourPoint[] = [{ x: sx + ox + 0.5, y: sy + oy + 0.5 }];
  let cx = sx;
  let cy = sy;
  let bx = sx - 1; // guaranteed 0 because sx is leftmost on row sy
  let by = sy;
  let startEntryBx = -1;
  let startEntryBy = -1;
  const maxSteps = Math.min(2000, gw * gh * 3);

  for (let step = 0; step < maxSteps; step++) {
    // Identify direction from current (cx, cy) back to backtrack (bx, by)
    let dirIdx = 0;
    const dxBack = bx - cx;
    const dyBack = by - cy;
    for (let d = 0; d < 8; d++) {
      if (MOORE_DIRS[d][0] === dxBack && MOORE_DIRS[d][1] === dyBack) {
        dirIdx = d;
        break;
      }
    }

    let foundNext = false;
    let prevZeroX = bx;
    let prevZeroY = by;

    for (let k = 1; k <= 8; k++) {
      const nd = (dirIdx + k) % 8;
      const nx = cx + MOORE_DIRS[nd][0];
      const ny = cy + MOORE_DIRS[nd][1];
      if (nx >= 0 && nx < gw && ny >= 0 && ny < gh && closed[ny * gw + nx] === 1) {
        if (cx === sx && cy === sy) {
          if (startEntryBx === -1) {
            startEntryBx = prevZeroX;
            startEntryBy = prevZeroY;
          } else if (prevZeroX === startEntryBx && prevZeroY === startEntryBy && boundary.length > 3) {
            foundNext = false;
            break;
          }
        }
        bx = prevZeroX;
        by = prevZeroY;
        cx = nx;
        cy = ny;
        foundNext = true;
        break;
      }
      prevZeroX = nx;
      prevZeroY = ny;
    }

    if (!foundNext) break;
    if (cx === sx && cy === sy && boundary.length > 3) {
      // Check Jacob's stopping criterion or cleanly close the loop
      break;
    }
    boundary.push({ x: cx + ox + 0.5, y: cy + oy + 0.5 });
  }

  if (boundary.length < 5) {
    const bw = Math.max(2, maxX - minX + 1) * 0.54;
    const bh = Math.max(2, maxY - minY + 1) * 0.54;
    return buildFallbackEllipseContour(
      (minX + maxX + 1) / 2 / width,
      (minY + maxY + 1) / 2 / height,
      bw / width,
      bh / height
    );
  }

  // Ensure clockwise orientation in image space (signed area > 0 for +y down)
  let signedArea2 = 0;
  for (let i = 0; i < boundary.length; i++) {
    const a = boundary[i];
    const b = boundary[(i + 1) % boundary.length];
    signedArea2 += a.x * b.y - b.x * a.y;
  }
  const ordered = signedArea2 < 0 ? [...boundary].reverse() : boundary;

  // Canonical start vertex: top-most point closest to horizontal midpoint (prevents twisting between frames)
  const midX = (minX + maxX + 1) / 2;
  let startIdx = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let i = 0; i < ordered.length; i++) {
    const s = ordered[i].y * 4 + Math.abs(ordered[i].x - midX) * 0.35;
    if (s < bestScore) {
      bestScore = s;
      startIdx = i;
    }
  }
  const rotated: ContourPoint[] = [];
  for (let i = 0; i < ordered.length; i++) {
    rotated.push(ordered[(startIdx + i) % ordered.length]);
  }

  // Compute cumulative perimeter for uniform arc-length resampling
  const cumLen = new Float32Array(rotated.length + 1);
  for (let i = 0; i < rotated.length; i++) {
    const a = rotated[i];
    const b = rotated[(i + 1) % rotated.length];
    cumLen[i + 1] = cumLen[i] + Math.hypot(b.x - a.x, b.y - a.y);
  }
  const totalPerim = cumLen[rotated.length];
  if (totalPerim < 1) {
    const minDim = Math.min(width, height);
    return buildFallbackEllipseContour(
      fallbackNx,
      fallbackNy,
      (fallbackNr * minDim) / width,
      (fallbackNr * minDim) / height
    );
  }

  const resampled: ContourPoint[] = [];
  let seg = 0;
  for (let k = 0; k < CONTOUR_POINT_COUNT; k++) {
    const target = (k * totalPerim) / CONTOUR_POINT_COUNT;
    while (seg < rotated.length - 1 && cumLen[seg + 1] < target) {
      seg++;
    }
    const segLen = Math.max(1e-5, cumLen[seg + 1] - cumLen[seg]);
    const t = Math.max(0, Math.min(1, (target - cumLen[seg]) / segLen));
    const p0 = rotated[seg];
    const p1 = rotated[(seg + 1) % rotated.length];
    resampled.push({
      x: p0.x + (p1.x - p0.x) * t,
      y: p0.y + (p1.y - p0.y) * t,
    });
  }

  // 2 passes of cyclic Laplacian smoothing for sleek organic curves
  let smoothed = resampled;
  for (let pass = 0; pass < 2; pass++) {
    const nextPts: ContourPoint[] = new Array(CONTOUR_POINT_COUNT);
    for (let i = 0; i < CONTOUR_POINT_COUNT; i++) {
      const prev = smoothed[(i - 1 + CONTOUR_POINT_COUNT) % CONTOUR_POINT_COUNT];
      const curr = smoothed[i];
      const next = smoothed[(i + 1) % CONTOUR_POINT_COUNT];
      nextPts[i] = {
        x: prev.x * 0.22 + curr.x * 0.56 + next.x * 0.22,
        y: prev.y * 0.22 + curr.y * 0.56 + next.y * 0.22,
      };
    }
    smoothed = nextPts;
  }

  // Normalize to [0..1]
  return smoothed.map((pt) => ({
    x: Math.max(0.01, Math.min(0.99, pt.x / width)),
    y: Math.max(0.01, Math.min(0.99, pt.y / height)),
  }));
}

/**
 * Extracts grayscale luma for fast 60fps optical flow.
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
 * Fast 2D camera pan estimator (< 0.15ms per frame).
 */
export function estimateCameraShift(
  prevLuma: Uint8Array,
  currLuma: Uint8Array,
  width: number,
  height: number
): { shiftNx: number; shiftNy: number } {
  const maxDx = Math.max(8, Math.round(width * 0.1));
  const maxDy = Math.max(6, Math.round(height * 0.1));

  const prevRow = new Float32Array(height);
  const currRow = new Float32Array(height);
  const prevCol = new Float32Array(width);
  const currCol = new Float32Array(width);

  for (let y = 10; y < height - 10; y++) {
    let pr = 0;
    let cr = 0;
    const off = y * width;
    for (let x = 10; x < width - 10; x += 2) {
      pr += prevLuma[off + x];
      cr += currLuma[off + x];
    }
    prevRow[y] = pr;
    currRow[y] = cr;
  }

  for (let x = 10; x < width - 10; x++) {
    let pc = 0;
    let cc = 0;
    for (let y = 10; y < height - 10; y += 2) {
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
    for (let x = 16; x < width - 16; x += 2) {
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
    for (let y = 14; y < height - 14; y += 2) {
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

  let finalDx = bestDx;
  let finalDy = bestDy;
  let best2DErr = Number.POSITIVE_INFINITY;

  for (let dy = Math.max(-maxDy, bestDy - 1); dy <= Math.min(maxDy, bestDy + 1); dy++) {
    for (let dx = Math.max(-maxDx, bestDx - 1); dx <= Math.min(maxDx, bestDx + 1); dx++) {
      let err = 0;
      let cnt = 0;
      for (let y = 14; y < height - 14; y += 4) {
        const ny = y + dy;
        const pOff = y * width;
        const cOff = ny * width;
        for (let x = 16; x < width - 16; x += 4) {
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

  return {
    shiftNx: finalDx / width,
    shiftNy: finalDy / height,
  };
}

function rgbToHsv(r8: number, g8: number, b8: number): [number, number, number] {
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return [h, s, v];
}

/**
 * Segments the exact foreground shape around an AI-confirmed piece center (nx, ny, nr)
 * directly from the captured RGBA image so even AI-anchored detections hug the real fruit/veg shape!
 */
export function extractShapeAroundAnchor(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  nx: number,
  ny: number,
  nr: number,
  profile: ProduceVisualProfile,
  adaptiveModel?: AdaptiveColorModel
): ContourPoint[] {
  const minDim = Math.min(width, height);
  const cx = Math.round(nx * width);
  const cy = Math.round(ny * height);
  const rPx = Math.max(6, nr * minDim);

  // Sample local dominant hue/sat inside core of anchor if no adaptive model yet
  let refHue = adaptiveModel?.meanHue ?? -1;
  let refSat = adaptiveModel?.meanSat ?? profile.minSat;
  if (refHue < 0) {
    let sinS = 0;
    let cosS = 0;
    let satS = 0;
    let cnt = 0;
    const coreR = Math.max(3, Math.round(rPx * 0.45));
    for (let dy = -coreR; dy <= coreR; dy++) {
      const py = cy + dy;
      if (py < 0 || py >= height) continue;
      for (let dx = -coreR; dx <= coreR; dx++) {
        const px = cx + dx;
        if (px < 0 || px >= width || dx * dx + dy * dy > coreR * coreR) continue;
        const i = (py * width + px) * 4;
        const [h, s, v] = rgbToHsv(rgba[i], rgba[i + 1], rgba[i + 2]);
        if (v < 0.14 || (h >= 145 && h <= 220 && s >= 0.15)) continue;
        if (!profile.allowLowSatCream && s < profile.minSat * 0.7) continue;
        const rad = (h * Math.PI) / 180;
        sinS += Math.sin(rad);
        cosS += Math.cos(rad);
        satS += s;
        cnt++;
      }
    }
    if (cnt >= 5) {
      refHue = (Math.atan2(sinS / cnt, cosS / cnt) * 180) / Math.PI;
      if (refHue < 0) refHue += 360;
      refSat = satS / cnt;
    }
  }

  // Allow elongated objects (banana, bhindi, mirchi, lauki) to extend further in the search box
  const spanFactor = profile.allowElongatedSingle || profile.allowLargeSingle ? 2.1 : 1.38;
  const maxSpan = Math.min(minDim * 0.44, rPx * spanFactor);
  const x0 = Math.max(0, Math.floor(cx - maxSpan));
  const x1 = Math.min(width - 1, Math.ceil(cx + maxSpan));
  const y0 = Math.max(0, Math.floor(cy - maxSpan));
  const y1 = Math.min(height - 1, Math.ceil(cy + maxSpan));

  const total = width * height;
  const localMask = new Uint8Array(total);
  let seedPixel = -1;
  let bestSeedDist = Number.POSITIVE_INFINITY;

  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const p = py * width + px;
      const i = p * 4;
      const [h, s, v] = rgbToHsv(rgba[i], rgba[i + 1], rgba[i + 2]);

      // Reject teal/cyan plastic baskets & dark cracks
      if (h >= 145 && h <= 220 && s >= 0.15) continue;
      if (v < profile.minVal || v > profile.maxVal) continue;
      if (!profile.allowLowSatCream && s < Math.max(profile.minSat * 0.78, refSat * 0.52)) continue;
      if (profile.allowLowSatCream && s > (profile.maxSat ?? 0.24)) continue;

      let colorMatch = false;
      if (profile.allowLowSatCream) {
        colorMatch = s <= (profile.maxSat ?? 0.24);
      } else if (refHue >= 0) {
        colorMatch = hueDiffDeg(h, refHue) <= 34;
      } else {
        colorMatch = hueInRanges(h, profile.hueRanges);
      }

      if (colorMatch) {
        localMask[p] = 1;
        const d = Math.hypot(px - cx, py - cy);
        if (d < bestSeedDist && d <= rPx * 0.85) {
          bestSeedDist = d;
          seedPixel = p;
        }
      }
    }
  }

  if (seedPixel === -1) {
    return buildFallbackEllipseContour(
      nx,
      ny,
      (nr * minDim) / width,
      (nr * minDim) / height
    );
  }

  // BFS flood-fill from seedPixel within the object's local window
  const visited = new Uint8Array(total);
  const queue = [seedPixel];
  visited[seedPixel] = 1;
  const pixels: number[] = [];
  const maxPixels = Math.round(Math.PI * maxSpan * maxSpan * 0.9);

  for (let qh = 0; qh < queue.length && pixels.length < maxPixels; qh++) {
    const p = queue[qh];
    pixels.push(p);
    const px = p % width;
    const py = (p / width) | 0;

    if (px > x0 && localMask[p - 1] === 1 && visited[p - 1] === 0) {
      visited[p - 1] = 1;
      queue.push(p - 1);
    }
    if (px < x1 && localMask[p + 1] === 1 && visited[p + 1] === 0) {
      visited[p + 1] = 1;
      queue.push(p + 1);
    }
    if (py > y0 && localMask[p - width] === 1 && visited[p - width] === 0) {
      visited[p - width] = 1;
      queue.push(p - width);
    }
    if (py < y1 && localMask[p + width] === 1 && visited[p + width] === 0) {
      visited[p + width] = 1;
      queue.push(p + width);
    }
  }

  if (pixels.length < 14) {
    return buildFallbackEllipseContour(
      nx,
      ny,
      (nr * minDim) / width,
      (nr * minDim) / height
    );
  }

  return extractContourFromPixelList(pixels, width, height, nx, ny, nr);
}

/**
 * Learns the exact hue/saturation appearance model inside AI-confirmed produce circles.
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
    const r = Math.max(3, c.nr * Math.min(width, height) * 0.6);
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
        const [h, s, v] = rgbToHsv(rgba[i], rgba[i + 1], rgba[i + 2]);

        if (h >= 145 && h <= 220 && s >= 0.15) continue;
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
 * Real-time shape-extracting produce detector:
 * Segments individual items (splitting touching clusters via local peaks while keeping
 * elongated curved items intact) and traces a smooth 24-point silhouette contour for each!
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
  const satArr = new Float32Array(total);
  const valArr = new Float32Array(total);

  const minSatEff = adaptiveModel
    ? Math.max(profile.minSat, adaptiveModel.meanSat * 0.62)
    : profile.minSat;

  for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
    const [h, s, v] = rgbToHsv(rgba[i], rgba[i + 1], rgba[i + 2]);
    satArr[p] = s;
    valArr[p] = v;

    if (h >= 145 && h <= 220 && s >= 0.15) {
      plasticOrHoleMask[p] = 1;
    } else if (!profile.allowLowSatCream && s < 0.12 && v > 0.62) {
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

    if (profile.id === 'open' && h >= 10 && h <= 34 && s < 0.48 && v > 0.45) {
      continue;
    }

    if (profile.allowLowSatCream) {
      if (s <= (profile.maxSat ?? 0.22) && v >= profile.minVal) {
        fgMask[p] = 1;
      }
    } else if (hueInRanges(h, profile.hueRanges)) {
      if (adaptiveModel) {
        if (hueDiffDeg(h, adaptiveModel.meanHue) <= adaptiveModel.hueTolerance) {
          fgMask[p] = 1;
        }
      } else {
        fgMask[p] = 1;
      }
    }
  }

  // Fast 3x3 morphological majority filter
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

  // 5x5 local foreground density map for splitting touching round piles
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
  const minArea = Math.max(24, Math.round(total * 0.0038));
  const maxSingleArea = profile.allowLargeSingle
    ? Math.round(total * 0.34)
    : profile.allowElongatedSingle
    ? Math.round(total * 0.24)
    : Math.round(total * 0.095);
  const maxAllowedRadius = profile.allowLargeSingle || profile.allowElongatedSingle ? 0.28 : 0.18;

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
    const boxArea = Math.max(1, boxW * boxH);

    let boxPlasticOrHoles = 0;
    let boxDefects = defectCount;
    for (let yy = minY; yy <= maxY; yy++) {
      const rOff = yy * width;
      for (let xx = minX; xx <= maxX; xx++) {
        const idx = rOff + xx;
        if (plasticOrHoleMask[idx] === 1) boxPlasticOrHoles++;
        if (darkDefectMask[idx] === 1 || greenDefectMask[idx] === 1) boxDefects++;
      }
    }

    const plasticRatio = boxPlasticOrHoles / boxArea;
    if (count <= maxSingleArea && plasticRatio > 0.24) continue;

    // Split merged multi-item round piles while preserving single elongated items
    if (count > maxSingleArea) {
      const peakCandidates: Array<{ x: number; y: number; score: number }> = [];
      for (let bi = 0; bi < blobPixels.length; bi++) {
        const p = blobPixels[bi];
        const dVal = densityMap[p];
        if (dVal < 17) continue;
        const px = p % width;
        const py = (p / width) | 0;
        const score = dVal * 2 + satArr[p] * 18 + valArr[p] * 8;
        peakCandidates.push({ x: px, y: py, score });
      }
      peakCandidates.sort((a, b) => b.score - a.score);

      const minPeakSep = Math.max(10, Math.round(minDim * 0.14));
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
          pixels: [] as number[],
          sumX: 0,
          sumY: 0,
          sumSat: 0,
          defects: 0,
        }));

        const maxAssignDist = minDim * 0.19;
        for (let bi = 0; bi < blobPixels.length; bi++) {
          const p = blobPixels[bi];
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
            b.pixels.push(p);
            b.sumX += px;
            b.sumY += py;
            b.sumSat += satArr[p];
            if (darkDefectMask[p] === 1 || greenDefectMask[p] === 1) b.defects++;
          }
        }

        for (const b of buckets) {
          if (b.pixels.length < minArea) continue;
          const avgSat = b.sumSat / b.pixels.length;
          const defectRatio = b.defects / Math.max(1, b.pixels.length);
          const quality = Math.round(Math.max(0, Math.min(98, 76 + avgSat * 22 - defectRatio * 150)));
          if (quality >= 66) {
            const nx = b.sumX / b.pixels.length / width;
            const ny = b.sumY / b.pixels.length / height;
            const nr = Math.min(0.16, Math.max(0.055, (Math.sqrt(b.pixels.length / Math.PI) * 1.08) / minDim));
            const contour = extractContourFromPixelList(b.pixels, width, height, nx, ny, nr);
            candidates.push({
              nx,
              ny,
              nr,
              contour,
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

    const isLongProduce = Boolean(profile.allowElongatedSingle || profile.id === 'open');
    if (!isLongProduce && aspect > 2.8) continue;
    // Elongated curved bananas/chillies occupy less of their axis-aligned bounding box
    const minFill = isLongProduce ? 0.22 : 0.34;
    if (fillRatio < minFill) continue;

    const qualityScore = Math.round(
      Math.max(0, Math.min(99, 72 + avgSat * 24 + fillRatio * 10 - defectRatio * 160))
    );

    if (qualityScore >= 65) {
      const nx = sumX / count / width;
      const ny = sumY / count / height;
      const nr = Math.min(maxAllowedRadius, Math.max(0.055, (Math.sqrt(count / Math.PI) * 1.14) / minDim));
      const contour = extractContourFromPixelList(blobPixels, width, height, nx, ny, nr);
      candidates.push({
        nx,
        ny,
        nr,
        contour,
        qualityScore,
        qualityTag: profile.qualityHint,
      });
    }
  }

  candidates.sort((a, b) => b.qualityScore - a.qualityScore);
  return candidates.slice(0, 8);
}

function shiftContour(contour: ContourPoint[], dx: number, dy: number): ContourPoint[] {
  return contour.map((pt) => ({ x: pt.x + dx, y: pt.y + dy }));
}

function lerpContour(prev: ContourPoint[], target: ContourPoint[], alpha: number): ContourPoint[] {
  if (prev.length !== target.length) return target;
  const out = new Array<ContourPoint>(prev.length);
  for (let i = 0; i < prev.length; i++) {
    out[i] = {
      x: prev[i].x + (target[i].x - prev[i].x) * alpha,
      y: prev[i].y + (target[i].y - prev[i].y) * alpha,
    };
  }
  return out;
}

/**
 * Hybrid AI-Anchored + 60fps Shape-Morphing Multi-Object Tracker:
 * 1. Shifts every item's silhouette contour at 60fps via optical flow.
 * 2. Morphs each item's 24-vertex outline continuously at 60fps to hug its real shape.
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
      track.contour = shiftContour(track.contour, shiftNx, shiftNy);
    }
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
      this.tracks = [];
      return;
    }

    const matchedTrackIds = new Set<number>();
    const nextTracks: TrackedLiveObject[] = [];

    for (const ac of aiCircles) {
      const curNx = ac.nx + inFlightDeltaNx;
      const curNy = ac.ny + inFlightDeltaNy;
      if (curNx < 0.02 || curNx > 0.98 || curNy < 0.04 || curNy > 0.96) continue;
      const shiftedContour = shiftContour(ac.contour, inFlightDeltaNx, inFlightDeltaNy);

      let bestTrack: TrackedLiveObject | undefined;
      let bestDist = 0.15;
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
          contour: lerpContour(bestTrack.contour, shiftedContour, 0.62),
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
          contour: shiftedContour,
          vx: 0,
          vy: 0,
          qualityScore: ac.qualityScore,
          qualityTag: ac.qualityTag,
          source: 'ai',
          hits: 3,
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
      let bestDist = track.source === 'ai' ? 0.12 : 0.14;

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
        const alpha = track.source === 'ai' ? 0.35 : 0.48;
        const nextNx = track.nx + (det.nx - track.nx) * alpha;
        const nextNy = track.ny + (det.ny - track.ny) * alpha;
        const nextNr =
          track.source === 'ai' ? track.nr : track.nr + (det.nr - track.nr) * 0.35;

        updatedTracks.push({
          ...track,
          nx: nextNx,
          ny: nextNy,
          nr: nextNr,
          contour: lerpContour(track.contour, det.contour, 0.45),
          qualityScore:
            track.source === 'ai'
              ? track.qualityScore
              : Math.round(track.qualityScore * 0.7 + det.qualityScore * 0.3),
          hits: Math.min(30, track.hits + 1),
          missed: 0,
          lastSeenMs: nowMs,
        });
      } else if (track.source === 'ai' && nowMs - track.aiAnchoredAtMs < 3600) {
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
        const overlapsExisting = updatedTracks.some(
          (t) => Math.hypot(t.nx - det.nx, t.ny - det.ny) < Math.max(t.nr, det.nr) * 1.15
        );
        if (overlapsExisting) continue;

        updatedTracks.push({
          trackId: this.nextId++,
          nx: det.nx,
          ny: det.ny,
          nr: det.nr,
          contour: det.contour,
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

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
  qualityHint: string;
}

export interface RawBlobCandidate {
  nx: number; // 0..1 center X in frame
  ny: number; // 0..1 center Y in frame
  nr: number; // 0..0.5 radius normalized to min(frameW, frameH)
  qualityScore: number; // 0..100
  qualityTag: string;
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
  hits: number;
  missed: number;
  lastSeenMs: number;
}

const PRODUCE_PROFILES: Record<string, ProduceVisualProfile> = {
  tomato: {
    id: 'tomato',
    label: 'Tomato',
    hueRanges: [[338, 360], [0, 26]],
    minSat: 0.34,
    minVal: 0.22,
    maxVal: 0.98,
    qualityHint: 'Even red skin',
  },
  onion: {
    id: 'onion',
    label: 'Onion',
    hueRanges: [[285, 358], [14, 46]],
    minSat: 0.16,
    minVal: 0.18,
    maxVal: 0.94,
    qualityHint: 'Clean papery skin',
  },
  potato: {
    id: 'potato',
    label: 'Potato',
    hueRanges: [[20, 52]],
    minSat: 0.14,
    maxSat: 0.62,
    minVal: 0.28,
    maxVal: 0.9,
    rejectGreen: true,
    qualityHint: 'Firm dry skin',
  },
  bhindi: {
    id: 'bhindi',
    label: 'Bhindi',
    hueRanges: [[72, 155]],
    minSat: 0.24,
    minVal: 0.18,
    maxVal: 0.92,
    qualityHint: 'Crisp emerald pod',
  },
  'green-chilli': {
    id: 'green-chilli',
    label: 'Hari Mirch',
    hueRanges: [[75, 156]],
    minSat: 0.28,
    minVal: 0.2,
    maxVal: 0.94,
    qualityHint: 'Glossy tight pod',
  },
  mango: {
    id: 'mango',
    label: 'Mango',
    hueRanges: [[26, 68]],
    minSat: 0.34,
    minVal: 0.32,
    maxVal: 0.99,
    qualityHint: 'Plump golden blush',
  },
  banana: {
    id: 'banana',
    label: 'Banana',
    hueRanges: [[40, 66]],
    minSat: 0.36,
    minVal: 0.38,
    maxVal: 0.99,
    qualityHint: 'Clean yellow peel',
  },
  apple: {
    id: 'apple',
    label: 'Apple',
    hueRanges: [[332, 360], [0, 24], [66, 118]],
    minSat: 0.28,
    minVal: 0.2,
    maxVal: 0.97,
    qualityHint: 'Smooth firm skin',
  },
  guava: {
    id: 'guava',
    label: 'Guava',
    hueRanges: [[52, 128]],
    minSat: 0.2,
    minVal: 0.3,
    maxVal: 0.96,
    qualityHint: 'Clean pale green',
  },
  watermelon: {
    id: 'watermelon',
    label: 'Watermelon',
    hueRanges: [[78, 158]],
    minSat: 0.2,
    minVal: 0.14,
    maxVal: 0.85,
    qualityHint: 'Matte green rind',
  },
  lemon: {
    id: 'lemon',
    label: 'Lemon',
    hueRanges: [[42, 95]],
    minSat: 0.34,
    minVal: 0.35,
    maxVal: 0.99,
    qualityHint: 'Bright smooth skin',
  },
  ginger: {
    id: 'ginger',
    label: 'Adrak',
    hueRanges: [[24, 54]],
    minSat: 0.16,
    maxSat: 0.58,
    minVal: 0.32,
    maxVal: 0.92,
    qualityHint: 'Tight plump root',
  },
  garlic: {
    id: 'garlic',
    label: 'Lehsan',
    hueRanges: [[20, 60]],
    minSat: 0.0,
    maxSat: 0.24,
    minVal: 0.6,
    maxVal: 0.99,
    allowLowSatCream: true,
    qualityHint: 'Intact tight bulb',
  },
  cucumber: {
    id: 'cucumber',
    label: 'Kheera',
    hueRanges: [[74, 154]],
    minSat: 0.24,
    minVal: 0.18,
    maxVal: 0.9,
    qualityHint: 'Firm green skin',
  },
  spinach: {
    id: 'spinach',
    label: 'Palak',
    hueRanges: [[78, 158]],
    minSat: 0.25,
    minVal: 0.14,
    maxVal: 0.88,
    qualityHint: 'Crisp dark leaf',
  },
  'bitter-gourd': {
    id: 'bitter-gourd',
    label: 'Karela',
    hueRanges: [[74, 152]],
    minSat: 0.24,
    minVal: 0.18,
    maxVal: 0.9,
    qualityHint: 'Deep green ridges',
  },
  'bottle-gourd': {
    id: 'bottle-gourd',
    label: 'Lauki',
    hueRanges: [[68, 132]],
    minSat: 0.2,
    minVal: 0.34,
    maxVal: 0.95,
    qualityHint: 'Pale smooth skin',
  },
  brinjal: {
    id: 'brinjal',
    label: 'Baingan',
    hueRanges: [[255, 330]],
    minSat: 0.2,
    minVal: 0.1,
    maxVal: 0.76,
    qualityHint: 'Glossy purple skin',
  },
  cauliflower: {
    id: 'cauliflower',
    label: 'Gobhi',
    hueRanges: [[20, 80]],
    minSat: 0.0,
    maxSat: 0.24,
    minVal: 0.62,
    maxVal: 0.99,
    allowLowSatCream: true,
    qualityHint: 'Tight creamy curd',
  },
  pomegranate: {
    id: 'pomegranate',
    label: 'Anaar',
    hueRanges: [[330, 360], [0, 18]],
    minSat: 0.28,
    minVal: 0.2,
    maxVal: 0.94,
    qualityHint: 'Rich ruby rind',
  },
  orange: {
    id: 'orange',
    label: 'Kinnow',
    hueRanges: [[14, 38]],
    minSat: 0.42,
    minVal: 0.34,
    maxVal: 0.99,
    qualityHint: 'Bright glossy skin',
  },
  melon: {
    id: 'melon',
    label: 'Kharbooza',
    hueRanges: [[26, 62]],
    minSat: 0.22,
    minVal: 0.38,
    maxVal: 0.97,
    qualityHint: 'Clean netted rind',
  },
  grapes: {
    id: 'grapes',
    label: 'Angoor',
    hueRanges: [[55, 115], [270, 338]],
    minSat: 0.22,
    minVal: 0.16,
    maxVal: 0.92,
    qualityHint: 'Plump taut berries',
  },
  papaya: {
    id: 'papaya',
    label: 'Papeeta',
    hueRanges: [[22, 68]],
    minSat: 0.3,
    minVal: 0.28,
    maxVal: 0.96,
    qualityHint: 'Smooth blush skin',
  },
  tinde: {
    id: 'tinde',
    label: 'Tinde',
    hueRanges: [[68, 128]],
    minSat: 0.22,
    minVal: 0.34,
    maxVal: 0.94,
    qualityHint: 'Tender pale green',
  },
  tori: {
    id: 'tori',
    label: 'Tori',
    hueRanges: [[74, 148]],
    minSat: 0.24,
    minVal: 0.2,
    maxVal: 0.9,
    qualityHint: 'Slim fresh skin',
  },
};

const AUTO_PROFILE: ProduceVisualProfile = {
  id: 'open',
  label: 'Produce',
  hueRanges: [[332, 360], [0, 68], [70, 158], [260, 330]],
  minSat: 0.28,
  minVal: 0.18,
  maxVal: 0.97,
  qualityHint: 'Clean fresh skin',
};

export function getVisualProfile(produceId?: string): ProduceVisualProfile {
  if (!produceId || produceId === 'open') return AUTO_PROFILE;
  return PRODUCE_PROFILES[produceId] || AUTO_PROFILE;
}

function hueInRanges(h: number, ranges: Array<[number, number]>): boolean {
  for (let i = 0; i < ranges.length; i++) {
    if (h >= ranges[i][0] && h <= ranges[i][1]) return true;
  }
  return false;
}

/**
 * Fast on-device real-time produce detector (designed to run every video frame at 24-30 FPS).
 * Extracts individual produce pieces from a 96x72 RGB frame, splits touching clusters
 * using local foreground peak separation, and scores each piece's visual skin quality.
 */
export function detectProduceBlobsFromImageData(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  profile: ProduceVisualProfile
): RawBlobCandidate[] {
  const total = width * height;
  const fgMask = new Uint8Array(total);
  const darkDefectMask = new Uint8Array(total);
  const greenDefectMask = new Uint8Array(total);
  const satArr = new Float32Array(total);
  const valArr = new Float32Array(total);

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

    satArr[p] = s;
    valArr[p] = v;

    if (v < 0.16 && s < 0.45) {
      darkDefectMask[p] = 1;
    }
    if (profile.rejectGreen && h >= 68 && h <= 148 && s >= 0.22 && v >= 0.18) {
      greenDefectMask[p] = 1;
    }

    if (v < profile.minVal || v > profile.maxVal) continue;
    if (profile.maxSat !== undefined && s > profile.maxSat) continue;
    if (!profile.allowLowSatCream && s < profile.minSat) continue;

    // In auto mode, skip typical human skin peach tones unless very saturated (tomato/orange)
    if (profile.id === 'open' && h >= 10 && h <= 34 && s < 0.48 && v > 0.45) {
      continue;
    }

    if (profile.allowLowSatCream) {
      if (s <= (profile.maxSat ?? 0.24) && v >= profile.minVal) {
        fgMask[p] = 1;
      }
    } else if (hueInRanges(h, profile.hueRanges)) {
      fgMask[p] = 1;
    }
  }

  // Fast 3x3 morphological majority filter (removes single-pixel noise & separates thin gaps)
  const cleanMask = new Uint8Array(total);
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      if (fgMask[idx] === 0) continue;
      let neighbors =
        fgMask[idx - 1] +
        fgMask[idx + 1] +
        fgMask[idx - width] +
        fgMask[idx + width] +
        fgMask[idx - width - 1] +
        fgMask[idx - width + 1] +
        fgMask[idx + width - 1] +
        fgMask[idx + width + 1];
      if (neighbors >= 4) {
        cleanMask[idx] = 1;
      }
    }
  }

  // Connected-component labeling (BFS)
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const candidates: RawBlobCandidate[] = [];
  const minDim = Math.min(width, height);
  const minArea = Math.max(22, Math.round(total * 0.0045));
  const maxSingleArea = Math.round(total * 0.28);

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

    while (qHead < qTail) {
      const p = queue[qHead++];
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

    // If a large pile/cluster merged multiple items, split it into grid-cell sub-picks
    if (count > maxSingleArea) {
      const cols = 3;
      const rows = 2;
      const cellW = Math.max(8, Math.floor((maxX - minX + 1) / cols));
      const cellH = Math.max(8, Math.floor((maxY - minY + 1) / rows));

      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const x0 = minX + gx * cellW;
          const y0 = minY + gy * cellH;
          const x1 = Math.min(maxX, x0 + cellW);
          const y1 = Math.min(maxY, y0 + cellH);

          let cCount = 0;
          let cSumX = 0;
          let cSumY = 0;
          let cDefects = 0;
          let cSat = 0;

          for (let yy = y0; yy <= y1; yy++) {
            const rOff = yy * width;
            for (let xx = x0; xx <= x1; xx++) {
              const idx = rOff + xx;
              if (cleanMask[idx] === 1) {
                cCount++;
                cSumX += xx;
                cSumY += yy;
                cSat += satArr[idx];
              } else if (darkDefectMask[idx] === 1 || greenDefectMask[idx] === 1) {
                cDefects++;
              }
            }
          }

          const cellArea = (x1 - x0 + 1) * (y1 - y0 + 1);
          if (cCount < cellArea * 0.35) continue;

          const defectRatio = cDefects / Math.max(1, cCount + cDefects);
          const avgSat = cSat / cCount;
          const quality = Math.round(Math.max(0, Math.min(99, 78 + avgSat * 22 - defectRatio * 140)));

          if (quality >= 64) {
            candidates.push({
              nx: cSumX / cCount / width,
              ny: cSumY / cCount / height,
              nr: Math.min(0.18, Math.max(0.065, Math.sqrt(cCount / Math.PI) / minDim)),
              qualityScore: quality,
              qualityTag: profile.qualityHint,
            });
          }
        }
      }
      continue;
    }

    const boxW = maxX - minX + 1;
    const boxH = maxY - minY + 1;
    const fillRatio = count / Math.max(1, boxW * boxH);
    const aspect = Math.max(boxW / boxH, boxH / boxW);

    // Check internal dark spots inside bounding box too (catches rot/bruise holes inside fruit!)
    let boxDefects = defectCount;
    for (let yy = minY; yy <= maxY; yy++) {
      const rOff = yy * width;
      for (let xx = minX; xx <= maxX; xx++) {
        const idx = rOff + xx;
        if (darkDefectMask[idx] === 1 || greenDefectMask[idx] === 1) {
          boxDefects++;
        }
      }
    }

    const defectRatio = boxDefects / Math.max(1, boxW * boxH);
    const avgSat = sumSat / count;

    // Ignore ultra-thin noisy lines (wall trim, shirt edges) unless elongated produce like bhindi/tori
    const isLongProduce =
      profile.id === 'bhindi' ||
      profile.id === 'green-chilli' ||
      profile.id === 'cucumber' ||
      profile.id === 'tori' ||
      profile.id === 'banana';
    if (!isLongProduce && aspect > 3.2) continue;
    if (fillRatio < 0.28) continue;

    const qualityScore = Math.round(
      Math.max(0, Math.min(99, 72 + avgSat * 24 + fillRatio * 10 - defectRatio * 160))
    );

    if (qualityScore >= 62) {
      const radiusPx = Math.max(boxW, boxH) * 0.54;
      candidates.push({
        nx: sumX / count / width,
        ny: sumY / count / height,
        nr: Math.min(0.32, Math.max(0.06, radiusPx / minDim)),
        qualityScore,
        qualityTag: profile.qualityHint,
      });
    }
  }

  candidates.sort((a, b) => b.qualityScore - a.qualityScore);
  return candidates.slice(0, 8);
}

/**
 * Real-Time SORT-Style Multi-Object Tracker:
 * Matches incoming frame detections to existing tracked circles by spatial distance,
 * smooths coordinates & velocity (eliminating jitter), and expires vanished items cleanly.
 */
export class LiveObjectTracker {
  private tracks: TrackedLiveObject[] = [];
  private nextId = 1;

  reset() {
    this.tracks = [];
  }

  update(detections: RawBlobCandidate[], nowMs: number): TrackedLiveObject[] {
    const matchedDetIndices = new Set<number>();
    const updatedTracks: TrackedLiveObject[] = [];

    for (const track of this.tracks) {
      // Predict position forward slightly using velocity
      const predX = track.nx + track.vx * 0.35;
      const predY = track.ny + track.vy * 0.35;

      let bestIdx = -1;
      let bestDist = 0.16; // Max normalized centroid jump per frame

      for (let i = 0; i < detections.length; i++) {
        if (matchedDetIndices.has(i)) continue;
        const d = detections[i];
        const dist = Math.hypot(d.nx - predX, d.ny - predY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        matchedDetIndices.add(bestIdx);
        const det = detections[bestIdx];
        const alpha = 0.42; // Fast, smooth highway-cam tracking responsiveness
        const nextNx = track.nx + (det.nx - track.nx) * alpha;
        const nextNy = track.ny + (det.ny - track.ny) * alpha;
        const nextNr = track.nr + (det.nr - track.nr) * 0.35;

        updatedTracks.push({
          trackId: track.trackId,
          nx: nextNx,
          ny: nextNy,
          nr: nextNr,
          vx: nextNx - track.nx,
          vy: nextNy - track.ny,
          qualityScore: Math.round(track.qualityScore * 0.7 + det.qualityScore * 0.3),
          qualityTag: det.qualityTag,
          hits: Math.min(30, track.hits + 1),
          missed: 0,
          lastSeenMs: nowMs,
        });
      } else if (track.missed < 4) {
        // Hold smoothly across 1-4 brief frames of motion blur before dropping
        updatedTracks.push({
          ...track,
          nx: track.nx + track.vx * 0.4,
          ny: track.ny + track.vy * 0.4,
          missed: track.missed + 1,
        });
      }
    }

    for (let i = 0; i < detections.length; i++) {
      if (matchedDetIndices.has(i)) continue;
      const det = detections[i];
      updatedTracks.push({
        trackId: this.nextId++,
        nx: det.nx,
        ny: det.ny,
        nr: det.nr,
        vx: 0,
        vy: 0,
        qualityScore: det.qualityScore,
        qualityTag: det.qualityTag,
        hits: 1,
        missed: 0,
        lastSeenMs: nowMs,
      });
    }

    this.tracks = updatedTracks.slice(0, 10);
    // Require >= 2 consecutive frame hits so transient noise never flickers
    return this.tracks.filter((t) => t.hits >= 2 && t.missed <= 3);
  }
}

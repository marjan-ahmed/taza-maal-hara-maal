import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Flashlight,
  Hand,
  Pause,
  Play,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Upload,
} from 'lucide-react';
import { PRODUCE_CATALOG, getProduceById } from '../data/produceCatalog';
import { logScanRecord, updateScanFeedback } from '../lib/firebase';
import {
  LiveObjectTracker,
  buildAdaptiveColorModel,
  buildFallbackEllipseContour,
  detectProduceBlobsFromImageData,
  estimateCameraShift,
  extractLumaBuffer,
  extractShapeAroundAnchor,
  getVisualProfile,
  type AdaptiveColorModel,
  type AiAnchorCircle,
  type TrackedLiveObject,
} from '../lib/liveProduceDetector';
import type { InspectionResult, ProduceItem, ToneMode } from '../types/produce';

interface LiveScannerViewProps {
  deviceId: string;
  initialProduce?: ProduceItem;
  toneMode: ToneMode;
  onOpenProduceGuide: (item: ProduceItem) => void;
  onClose: () => void;
}

const SAMPLE_W = 128;
const SAMPLE_H = 96;
const AI_BACKGROUND_INTERVAL_MS = 2100;
const AI_PAN_REFRESH_INTERVAL_MS = 1300;
const FIRESTORE_LOG_THROTTLE_MS = 15000;

export const LiveScannerView: React.FC<LiveScannerViewProps> = ({
  deviceId,
  initialProduce,
  toneMode,
  onOpenProduceGuide,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialProduce?.id || 'open');
  const [cameraState, setCameraState] = useState<'prompt' | 'starting' | 'live' | 'denied' | 'fallback_image'>('prompt');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [liveAutoEnabled, setLiveAutoEnabled] = useState(true);
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  const [liveCount, setLiveCount] = useState(0);
  const [lowLightHint, setLowLightHint] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [lastScanId, setLastScanId] = useState<string | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState<'none' | 'accurate' | 'inaccurate'>('none');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const bottomHudRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<LiveObjectTracker>(new LiveObjectTracker());

  const inFlightRef = useRef<boolean>(false);
  const lastAiEndRef = useRef<number>(0);
  const lastLoggedAtRef = useRef<number>(0);
  const lastLoggedProduceRef = useRef<string>('');
  const selectionVersionRef = useRef<number>(0);

  // Optical flow + capture motion compensation refs (zero React re-renders)
  const prevLumaRef = useRef<Uint8Array | null>(null);
  const currLumaRef = useRef<Uint8Array | null>(null);
  const latestSampleRgbaRef = useRef<Uint8ClampedArray | null>(null);
  const cumPanXRef = useRef<number>(0);
  const cumPanYRef = useRef<number>(0);
  const lastAiCapturePanXRef = useRef<number>(0);
  const lastAiCapturePanYRef = useRef<number>(0);
  const avgLumaRef = useRef<number>(0);
  const consecutiveUncertainRef = useRef<number>(0);
  const aiAdaptiveModelRef = useRef<AdaptiveColorModel | undefined>(undefined);
  const aiAnchorReceivedAtRef = useRef<number>(0);
  const uploadedMetaRef = useRef<{
    sampleRgba: Uint8ClampedArray | null;
    mediaW: number;
    mediaH: number;
  } | null>(null);

  // Refs synced for the 60fps requestAnimationFrame loop
  const selectedIdRef = useRef<string>(selectedId);
  const aiLockedProduceIdRef = useRef<string | undefined>(undefined);
  const aiGuardrailStatusRef = useRef<'ok' | 'different_produce' | 'not_produce' | 'uncertain'>('ok');
  const aiResultRef = useRef<InspectionResult | null>(null);
  const liveAutoRef = useRef<boolean>(liveAutoEnabled);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedProduce = selectedId === 'open' ? undefined : getProduceById(selectedId);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    liveAutoRef.current = liveAutoEnabled;
  }, [liveAutoEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  }, []);

  const drawTrackedCirclesOnCanvas = useCallback(
    (
      tracks: TrackedLiveObject[],
      mediaW: number,
      mediaH: number,
      mode: 'cover' | 'contain',
      activeLabel: string
    ) => {
      const canvas = overlayCanvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;

      const vw = stage.clientWidth || window.innerWidth;
      const vh = stage.clientHeight || window.innerHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
        canvas.style.width = `${vw}px`;
        canvas.style.height = `${vh}px`;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      if (tracks.length === 0 || mediaW <= 0 || mediaH <= 0) {
        return;
      }

      const scale = mode === 'cover' ? Math.max(vw / mediaW, vh / mediaH) : Math.min(vw / mediaW, vh / mediaH);
      const rw = mediaW * scale;
      const rh = mediaH * scale;
      const ox = (vw - rw) / 2;
      const oy = (vh - rh) / 2;

      const bottomHudHeight = bottomHudRef.current?.offsetHeight || 110;
      const topSafeY = 104; // Clears header bar + top status pill completely
      const bottomSafeY = Math.max(topSafeY + 60, vh - bottomHudHeight - 12);
      const placedBadges: Array<{ x: number; y: number; w: number; h: number }> = [];

      const overlapsPlaced = (bx: number, by: number, bw: number, bh: number) =>
        placedBadges.some(
          (p) => bx < p.x + p.w + 6 && bx + bw + 6 > p.x && by < p.y + p.h + 4 && by + bh + 4 > p.y
        );

      for (const track of tracks) {
        const cx = ox + track.nx * rw;
        const cy = oy + track.ny * rh;

        // Skip items whose center falls under top/bottom HUD zones
        if (cx < 14 || cx > vw - 14 || cy < topSafeY || cy > bottomSafeY) {
          continue;
        }

        const contourPts =
          track.contour && track.contour.length >= 3
            ? track.contour
            : buildFallbackEllipseContour(
                track.nx,
                track.ny,
                (track.nr * Math.min(mediaW, mediaH)) / mediaW,
                (track.nr * Math.min(mediaW, mediaH)) / mediaH
              );

        const screenPts = contourPts.map((pt) => ({
          x: ox + pt.x * rw,
          y: Math.max(topSafeY - 6, Math.min(bottomSafeY + 6, oy + pt.y * rh)),
        }));

        let minY = Number.POSITIVE_INFINITY;
        let maxY = Number.NEGATIVE_INFINITY;
        let minX = Number.POSITIVE_INFINITY;
        let maxX = Number.NEGATIVE_INFINITY;
        let topPt = screenPts[0];
        let bottomPt = screenPts[0];
        let leftPt = screenPts[0];
        let rightPt = screenPts[0];

        for (const sp of screenPts) {
          if (sp.y < minY) {
            minY = sp.y;
            topPt = sp;
          }
          if (sp.y > maxY) {
            maxY = sp.y;
            bottomPt = sp;
          }
          if (sp.x < minX) {
            minX = sp.x;
            leftPt = sp;
          }
          if (sp.x > maxX) {
            maxX = sp.x;
            rightPt = sp;
          }
        }

        // Trace smooth closed quadratic Bezier path hugging the real vegetable/fruit contour
        const traceSmoothContourPath = () => {
          const n = screenPts.length;
          const last = screenPts[n - 1];
          const first = screenPts[0];
          ctx.beginPath();
          ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
          for (let i = 0; i < n; i++) {
            const curr = screenPts[i];
            const next = screenPts[(i + 1) % n];
            const midX = (curr.x + next.x) / 2;
            const midY = (curr.y + next.y) / 2;
            ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
          }
          ctx.closePath();
        };

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Subtle translucent emerald tint inside the detected produce silhouette
        traceSmoothContourPath();
        ctx.fillStyle = 'rgba(34, 197, 94, 0.11)';
        ctx.fill();

        // Soft outer emerald glow hugging the item shape
        traceSmoothContourPath();
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.28)';
        ctx.lineWidth = 9;
        ctx.stroke();

        // Crisp primary green shape outline
        traceSmoothContourPath();
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Precision anchor markers at the 4 extreme contour points
        ctx.fillStyle = '#86EFAC';
        for (const kp of [topPt, bottomPt, leftPt, rightPt]) {
          ctx.beginPath();
          ctx.arc(kp.x, kp.y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Non-overlapping label badge perched above actual top edge of shape
        const badgeText = `✓ ${activeLabel} · ${track.qualityScore}%`;
        ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
        const metrics = ctx.measureText(badgeText);
        const padX = 7;
        const boxW = metrics.width + padX * 2;
        const boxH = 20;
        const centerShapeX = (minX + maxX) / 2;
        const boxX = Math.max(8, Math.min(vw - boxW - 8, centerShapeX - boxW / 2));

        const aboveY = Math.max(topSafeY - 2, minY - boxH - 6);
        const belowY = Math.min(bottomSafeY - boxH - 2, maxY + 6);
        const centerTopY = Math.max(topSafeY - 2, (minY + maxY) / 2 - boxH / 2);

        let chosenY: number | null = null;
        if (aboveY >= topSafeY - 2 && !overlapsPlaced(boxX, aboveY, boxW, boxH)) {
          chosenY = aboveY;
        } else if (belowY <= bottomSafeY - boxH - 2 && !overlapsPlaced(boxX, belowY, boxW, boxH)) {
          chosenY = belowY;
        } else if (!overlapsPlaced(boxX, centerTopY, boxW, boxH)) {
          chosenY = centerTopY;
        }

        if (chosenY !== null) {
          placedBadges.push({ x: boxX, y: chosenY, w: boxW, h: boxH });
          ctx.fillStyle = 'rgba(21, 122, 66, 0.94)';
          if (typeof ctx.roundRect === 'function') {
            ctx.beginPath();
            ctx.roundRect(boxX, chosenY, boxW, boxH, 6);
            ctx.fill();
          } else {
            ctx.fillRect(boxX, chosenY, boxW, boxH);
          }

          ctx.fillStyle = '#FFFFFF';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeText, boxX + padX, chosenY + boxH / 2 + 0.5);
        }
        ctx.restore();
      }
    },
    []
  );

  const startCamera = useCallback(
    async (targetFacing: 'environment' | 'user') => {
      stopStream();
      trackerRef.current.reset();
      aiLockedProduceIdRef.current = undefined;
      aiAdaptiveModelRef.current = undefined;
      aiAnchorReceivedAtRef.current = 0;
      aiGuardrailStatusRef.current = 'ok';
      consecutiveUncertainRef.current = 0;
      prevLumaRef.current = null;
      currLumaRef.current = null;
      cumPanXRef.current = 0;
      cumPanYRef.current = 0;
      setLiveCount(0);
      setErrorMsg(null);
      setCameraState('starting');
      lastAiEndRef.current = 0;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('denied');
        setErrorMsg('Live camera stream is unavailable in this browser. Use photo upload instead.');
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch (constraintErr) {
          const errName = constraintErr instanceof DOMException ? constraintErr.name : '';
          if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError' || errName === 'SecurityError') {
            throw constraintErr;
          }
          // Fallback to basic video constraints for webcams/devices rejecting ideal constraints
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
          setTorchSupported(Boolean(caps.torch));
        }
        setCameraState('live');
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : '';
        const errText = err instanceof Error ? err.message : '';
        const isPermissionIssue =
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError' ||
          /permission|denied/i.test(errText);

        setCameraState('denied');
        setErrorMsg(
          isPermissionIssue
            ? 'Camera permission is blocked in this preview or browser. Allow camera access in browser site settings, open the app directly on your phone, or snap/upload a photo below.'
            : 'No live camera stream was available on this device. You can still upload or snap a photo below.'
        );
      }
    },
    [stopStream]
  );

  useEffect(() => {
    let active = true;
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'camera' as PermissionName })
        .then((status) => {
          if (active && status.state === 'granted') {
            void startCamera('environment');
          }
        })
        .catch(() => {
          // Safari fallback: user taps Start Live Camera once
        });
    }

    return () => {
      active = false;
      stopStream();
    };
  }, [startCamera, stopStream]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      // Ignore unsupported hardware toggle failure
    }
  };

  const runVisionInspection = useCallback(
    async (
      base64Image: string,
      mimeType = 'image/jpeg',
      forceLog = false,
      captureMeta?: {
        panX: number;
        panY: number;
        sampleRgba: Uint8ClampedArray | null;
        mediaW?: number;
        mediaH?: number;
        mode?: 'cover' | 'contain';
      }
    ) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      const callSelectionVersion = selectionVersionRef.current;

      setIsInspecting(true);
      setErrorMsg(null);
      setFeedbackGiven('none');

      try {
        const res = await fetch('/api/vision/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64Image,
            mimeType,
            selectedProduceId: selectedProduce?.id || '',
            selectedProduceName: selectedProduce ? `${selectedProduce.nameEn} (${selectedProduce.nameRomanUrdu})` : '',
            toneMode,
            knownProduceList: PRODUCE_CATALOG.map((p) => p.id),
            produceCriteria: selectedProduce
              ? {
                  visualChecks: selectedProduce.sensoryGuide.visualChecks,
                  redFlags: selectedProduce.sensoryGuide.redFlags,
                }
              : undefined,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 429) {
            setLiveAutoEnabled(false);
          }
          throw new Error(data?.error || 'Could not inspect this image.');
        }

        if (callSelectionVersion !== selectionVersionRef.current) {
          return;
        }

        const parsed = data as InspectionResult;

        if (parsed.matchStatus === 'uncertain') {
          consecutiveUncertainRef.current += 1;
          // Suppress dark-frame flash during initial camera auto-exposure stabilization
          if (!forceLog && cameraState === 'live' && consecutiveUncertainRef.current < 2 && avgLumaRef.current >= 28) {
            lastAiEndRef.current = Date.now() - (AI_BACKGROUND_INTERVAL_MS - 700);
            return;
          }
        } else {
          consecutiveUncertainRef.current = 0;
        }

        aiResultRef.current = parsed;
        setResult(parsed);

        const resolvedProduceId =
          selectedIdRef.current !== 'open'
            ? selectedIdRef.current
            : parsed.matchedProduceId && parsed.matchedProduceId !== 'unknown'
            ? parsed.matchedProduceId
            : aiLockedProduceIdRef.current;
        const resolvedProfile = getVisualProfile(resolvedProduceId);

        if (parsed.matchStatus === 'different_produce') {
          aiGuardrailStatusRef.current = 'different_produce';
          aiLockedProduceIdRef.current = undefined;
          aiAdaptiveModelRef.current = undefined;
          trackerRef.current.reset();
        } else if (parsed.matchStatus === 'not_produce') {
          aiGuardrailStatusRef.current = 'not_produce';
          aiLockedProduceIdRef.current = undefined;
          aiAdaptiveModelRef.current = undefined;
          trackerRef.current.reset();
        } else if (parsed.matchStatus === 'uncertain') {
          aiGuardrailStatusRef.current = 'uncertain';
          trackerRef.current.reset();
        } else {
          aiGuardrailStatusRef.current = 'ok';
          if (parsed.matchedProduceId && parsed.matchedProduceId !== 'unknown') {
            aiLockedProduceIdRef.current = parsed.matchedProduceId;
          }

          const rawCircles = Array.isArray(parsed.detectedCircles) ? parsed.detectedCircles : [];
          const baseAnchors: AiAnchorCircle[] = rawCircles.map((c) => {
            const nx = Math.max(0.04, Math.min(0.96, c.centerX / 100));
            const ny = Math.max(0.08, Math.min(0.92, c.centerY / 100));
            const nr = Math.max(0.05, Math.min(0.26, (c.radiusPct || 11) / 100));
            return {
              nx,
              ny,
              nr,
              contour: buildFallbackEllipseContour(
                nx,
                ny,
                (nr * Math.min(SAMPLE_W, SAMPLE_H)) / SAMPLE_W,
                (nr * Math.min(SAMPLE_W, SAMPLE_H)) / SAMPLE_H
              ),
              qualityScore: Math.max(76, Math.min(98, Math.round(parsed.confidence || 88))),
              qualityTag: c.reason || resolvedProfile.qualityHint,
            };
          });

          // Compensate for any phone pan movement that happened while AI was thinking
          const panDeltaX = captureMeta
            ? Math.max(-0.35, Math.min(0.35, cumPanXRef.current - captureMeta.panX))
            : 0;
          const panDeltaY = captureMeta
            ? Math.max(-0.35, Math.min(0.35, cumPanYRef.current - captureMeta.panY))
            : 0;

          if (captureMeta?.sampleRgba && baseAnchors.length > 0) {
            aiAdaptiveModelRef.current = buildAdaptiveColorModel(
              captureMeta.sampleRgba,
              SAMPLE_W,
              SAMPLE_H,
              baseAnchors,
              resolvedProfile
            );
          }

          // Segment true vegetable/fruit silhouette contour around each AI anchor
          const anchors: AiAnchorCircle[] = baseAnchors.map((a) => ({
            ...a,
            contour: captureMeta?.sampleRgba
              ? extractShapeAroundAnchor(
                  captureMeta.sampleRgba,
                  SAMPLE_W,
                  SAMPLE_H,
                  a.nx,
                  a.ny,
                  a.nr,
                  resolvedProfile,
                  aiAdaptiveModelRef.current
                )
              : a.contour,
          }));

          aiAnchorReceivedAtRef.current = performance.now();

          if (captureMeta?.mode === 'contain' && captureMeta.mediaW && captureMeta.mediaH) {
            // Static uploaded photo: draw authoritative shape-hugging contours directly
            const staticTracks: TrackedLiveObject[] = anchors.map((a, idx) => ({
              trackId: idx + 1,
              nx: a.nx,
              ny: a.ny,
              nr: a.nr,
              contour: a.contour,
              vx: 0,
              vy: 0,
              qualityScore: a.qualityScore,
              qualityTag: a.qualityTag,
              source: 'ai',
              hits: 5,
              missed: 0,
              lastSeenMs: performance.now(),
              aiAnchoredAtMs: performance.now(),
            }));
            const labelItem = resolvedProduceId ? getProduceById(resolvedProduceId) : undefined;
            const activeLabel = labelItem?.nameRomanUrdu || resolvedProfile.label;
            setLiveCount(staticTracks.length);
            drawTrackedCirclesOnCanvas(
              staticTracks,
              captureMeta.mediaW,
              captureMeta.mediaH,
              'contain',
              activeLabel
            );
          } else {
            trackerRef.current.reconcileWithAiCircles(
              anchors,
              panDeltaX,
              panDeltaY,
              performance.now()
            );
          }
        }

        if (captureMeta?.mode === 'contain' && parsed.matchStatus !== 'confirmed') {
          setLiveCount(0);
          const canvas = overlayCanvasRef.current;
          canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
        }

        const now = Date.now();
        const shouldLog =
          forceLog ||
          parsed.matchedProduceId !== lastLoggedProduceRef.current ||
          now - lastLoggedAtRef.current >= FIRESTORE_LOG_THROTTLE_MS;

        if (shouldLog && parsed.matchStatus === 'confirmed') {
          lastLoggedAtRef.current = now;
          lastLoggedProduceRef.current = parsed.matchedProduceId;
          logScanRecord(deviceId, parsed, selectedProduce?.id || '')
            .then((newScanId) => setLastScanId(newScanId))
            .catch((dbErr) => console.error('Failed to persist scan log:', dbErr));
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Inspection failed. Try again.');
      } finally {
        lastAiEndRef.current = Date.now();
        inFlightRef.current = false;
        setIsInspecting(false);
      }
    },
    [cameraState, deviceId, drawTrackedCirclesOnCanvas, selectedProduce, toneMode]
  );

  const captureVideoAndInspect = useCallback(
    async (forceLog = false) => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0 || video.videoHeight === 0 || inFlightRef.current) return;

      const maxDim = 512;
      const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
      const width = Math.round(video.videoWidth * scale);
      const height = Math.round(video.videoHeight * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.76);

      const panX = cumPanXRef.current;
      const panY = cumPanYRef.current;
      lastAiCapturePanXRef.current = panX;
      lastAiCapturePanYRef.current = panY;
      const sampleCopy = latestSampleRgbaRef.current
        ? new Uint8ClampedArray(latestSampleRgbaRef.current)
        : null;

      await runVisionInspection(dataUrl, 'image/jpeg', forceLog, {
        panX,
        panY,
        sampleRgba: sampleCopy,
      });
    },
    [runVisionInspection]
  );

  // TRUE 60 FPS REAL-TIME HIGHWAY-CAMERA LOOP:
  // Optical flow pan tracking + AI-anchored multi-object circles + adaptive local refinement
  useEffect(() => {
    if (cameraState !== 'live') return;

    if (!sampleCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = SAMPLE_W;
      c.height = SAMPLE_H;
      sampleCanvasRef.current = c;
    }

    let rafId = 0;
    let lastCountUiSync = 0;
    let lowLightFrames = 0;
    let stableWarmupFrames = 0;
    let initialTriggered = false;

    const loop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(loop);

      const video = videoRef.current;
      const sampleCanvas = sampleCanvasRef.current;
      if (!video || !sampleCanvas || video.readyState < 2 || video.videoWidth === 0) {
        return;
      }

      const ctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, SAMPLE_W, SAMPLE_H);
      const frame = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
      latestSampleRgbaRef.current = frame;

      const { luma, avgLuma } = extractLumaBuffer(
        frame,
        SAMPLE_W,
        SAMPLE_H,
        currLumaRef.current || undefined
      );
      avgLumaRef.current = avgLuma;

      if (prevLumaRef.current) {
        const { shiftNx, shiftNy } = estimateCameraShift(
          prevLumaRef.current,
          luma,
          SAMPLE_W,
          SAMPLE_H
        );
        cumPanXRef.current += shiftNx;
        cumPanYRef.current += shiftNy;
        trackerRef.current.applyCameraMotion(shiftNx, shiftNy);
      }

      // Swap luma buffers without allocating
      if (!prevLumaRef.current) {
        prevLumaRef.current = new Uint8Array(luma);
      } else {
        prevLumaRef.current.set(luma);
      }
      currLumaRef.current = luma;

      if (avgLuma < 28) {
        lowLightFrames++;
        if (lowLightFrames === 12) setLowLightHint(true);
      } else {
        if (lowLightFrames >= 12) setLowLightHint(false);
        lowLightFrames = 0;
      }

      // Trigger first AI inspection only once hardware camera auto-exposure settles
      if (!initialTriggered) {
        if (avgLuma >= 32) {
          stableWarmupFrames++;
        } else {
          stableWarmupFrames = Math.max(0, stableWarmupFrames - 1);
        }
        if (stableWarmupFrames >= 4 && liveAutoRef.current && !inFlightRef.current) {
          initialTriggered = true;
          void captureVideoAndInspect(false);
        }
      }

      const isOpenUnconfirmed =
        selectedIdRef.current === 'open' && !aiLockedProduceIdRef.current;

      const activeId =
        selectedIdRef.current !== 'open'
          ? selectedIdRef.current
          : aiLockedProduceIdRef.current || 'open';

      const profile = getVisualProfile(activeId);

      // Gate out circles when AI rejected scene OR before Auto mode identifies the produce
      const guardrailBlocked =
        aiGuardrailStatusRef.current !== 'ok' || isOpenUnconfirmed;

      const rawCandidates = guardrailBlocked
        ? []
        : detectProduceBlobsFromImageData(
            frame,
            SAMPLE_W,
            SAMPLE_H,
            profile,
            aiAdaptiveModelRef.current
          );

      // Allow spawning new local tracks only if AI hasn't anchored recently or camera panned significantly
      const panSinceAi = Math.hypot(
        cumPanXRef.current - lastAiCapturePanXRef.current,
        cumPanYRef.current - lastAiCapturePanYRef.current
      );
      const allowNewLocal =
        !guardrailBlocked &&
        (aiAnchorReceivedAtRef.current === 0 ||
          nowMs - aiAnchorReceivedAtRef.current > 1800 ||
          panSinceAi > 0.08);

      const activeTracks = guardrailBlocked
        ? []
        : trackerRef.current.updateWithLocalDetections(
            rawCandidates,
            nowMs,
            allowNewLocal
          );

      const labelItem = activeId !== 'open' ? getProduceById(activeId) : undefined;
      const activeLabel = labelItem
        ? labelItem.nameRomanUrdu
        : aiResultRef.current?.matchedProduceId &&
          aiResultRef.current.matchedProduceId !== 'unknown'
        ? getProduceById(aiResultRef.current.matchedProduceId)?.nameRomanUrdu ||
          profile.label
        : profile.label;

      drawTrackedCirclesOnCanvas(
        activeTracks,
        video.videoWidth,
        video.videoHeight,
        'cover',
        activeLabel
      );

      if (nowMs - lastCountUiSync > 200) {
        lastCountUiSync = nowMs;
        setLiveCount((prev) =>
          prev !== activeTracks.length ? activeTracks.length : prev
        );
      }

      // Non-blocking periodic background AI refresh (faster when panning onto new piles)
      const refreshInterval =
        panSinceAi > 0.08 ? AI_PAN_REFRESH_INTERVAL_MS : AI_BACKGROUND_INTERVAL_MS;
      if (
        initialTriggered &&
        liveAutoRef.current &&
        !inFlightRef.current &&
        avgLuma >= 24 &&
        lastAiEndRef.current > 0 &&
        Date.now() - lastAiEndRef.current >= refreshInterval
      ) {
        void captureVideoAndInspect(false);
      }
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [cameraState, captureVideoAndInspect, drawTrackedCirclesOnCanvas]);

  const handleManualCheckNow = () => {
    aiGuardrailStatusRef.current = 'ok';
    consecutiveUncertainRef.current = 0;
    if (cameraState === 'live') {
      void captureVideoAndInspect(true);
    } else if (uploadedPreviewUrl) {
      const meta = uploadedMetaRef.current;
      void runVisionInspection(uploadedPreviewUrl, 'image/jpeg', true, meta ? {
        panX: 0,
        panY: 0,
        sampleRgba: meta.sampleRgba,
        mediaW: meta.mediaW,
        mediaH: meta.mediaH,
        mode: 'contain',
      } : undefined);
    }
  };

  const handleScanAnother = () => {
    setResult(null);
    aiResultRef.current = null;
    aiGuardrailStatusRef.current = 'ok';
    aiLockedProduceIdRef.current = undefined;
    aiAdaptiveModelRef.current = undefined;
    aiAnchorReceivedAtRef.current = 0;
    consecutiveUncertainRef.current = 0;
    trackerRef.current.reset();
    setLiveCount(0);
    setDetailsExpanded(false);
    setErrorMsg(null);
    setFeedbackGiven('none');
    lastAiEndRef.current = 0;

    const canvas = overlayCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    if (cameraState === 'fallback_image') {
      setUploadedPreviewUrl(null);
      setCameraState('prompt');
    } else if (cameraState === 'live') {
      void captureVideoAndInspect(true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);

        stopStream();
        trackerRef.current.reset();
        aiAdaptiveModelRef.current = undefined;
        aiGuardrailStatusRef.current = 'ok';
        consecutiveUncertainRef.current = 0;
        setUploadedPreviewUrl(compressed);
        setCameraState('fallback_image');
        setResult(null);
        setLiveCount(0);
        setDetailsExpanded(false);

        const overlay = overlayCanvasRef.current;
        overlay?.getContext('2d')?.clearRect(0, 0, overlay.width, overlay.height);

        const sample = document.createElement('canvas');
        sample.width = SAMPLE_W;
        sample.height = SAMPLE_H;
        const sctx = sample.getContext('2d');
        let sampleRgba: Uint8ClampedArray | null = null;
        if (sctx) {
          sctx.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H);
          sampleRgba = sctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
          // Only show immediate preview blobs if user explicitly picked a target produce
          if (selectedIdRef.current !== 'open') {
            const profile = getVisualProfile(selectedIdRef.current);
            const blobs = detectProduceBlobsFromImageData(sampleRgba, SAMPLE_W, SAMPLE_H, profile);
            const staticTracks: TrackedLiveObject[] = blobs.map((b, i) => ({
              trackId: i + 1,
              nx: b.nx,
              ny: b.ny,
              nr: b.nr,
              contour: b.contour,
              vx: 0,
              vy: 0,
              qualityScore: b.qualityScore,
              qualityTag: b.qualityTag,
              source: 'local',
              hits: 5,
              missed: 0,
              lastSeenMs: performance.now(),
              aiAnchoredAtMs: 0,
            }));
            setLiveCount(staticTracks.length);
            const labelItem = getProduceById(selectedIdRef.current);
            drawTrackedCirclesOnCanvas(
              staticTracks,
              w,
              h,
              'contain',
              labelItem?.nameRomanUrdu || profile.label
            );
          }
        }

        uploadedMetaRef.current = {
          sampleRgba,
          mediaW: w,
          mediaH: h,
        };

        void runVisionInspection(compressed, 'image/jpeg', true, {
          panX: 0,
          panY: 0,
          sampleRgba,
          mediaW: w,
          mediaH: h,
          mode: 'contain',
        });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleFeedback = async (choice: 'accurate' | 'inaccurate') => {
    setFeedbackGiven(choice);
    if (lastScanId) {
      try {
        await updateScanFeedback(deviceId, lastScanId, choice);
      } catch (err) {
        console.error('Feedback update error:', err);
      }
    }
  };

  const matchedGuide =
    result && result.matchedProduceId !== 'unknown'
      ? getProduceById(result.matchedProduceId)
      : undefined;

  const isCorrectMatch =
    Boolean(result) &&
    result!.matchStatus === 'confirmed' &&
    result!.visualQualityBadge !== 'visible_damage';

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-label="Full-Screen Real-Time Mandi Scanner"
      className="fixed inset-0 z-50 w-screen h-[100dvh] bg-[#0D0C0A] text-white overflow-hidden select-none"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Full-Screen Live Video Feed */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 w-full h-full object-cover ${cameraState === 'live' ? 'block' : 'hidden'}`}
      />

      {cameraState === 'fallback_image' && uploadedPreviewUrl && (
        <img
          src={uploadedPreviewUrl}
          alt="Uploaded produce snapshot"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-contain bg-black"
        />
      )}

      {/* 60 FPS Real-Time Object Detection Overlay Canvas */}
      {(cameraState === 'live' || cameraState === 'fallback_image') && (
        <canvas
          ref={overlayCanvasRef}
          className="pointer-events-none fixed inset-0 z-20"
        />
      )}

      {/* Permission Prompt / Starting / Denied Center */}
      {cameraState === 'prompt' && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-gradient-to-b from-[#171511] via-[#0D0C0A] to-[#13110E]">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-[#157A42]/20 border-2 border-[#22C55E] mx-auto flex items-center justify-center">
              <Camera className="w-7 h-7 text-[#22C55E]" />
            </div>
            <div className="space-y-2">
              <p dir="rtl" lang="ur" className="font-urdu text-2xl font-bold text-[#5CE092]">
                لائیو منڈی کیمرہ
              </p>
              <h1 className="font-display text-3xl font-bold text-white">
                Real-Time Mandi Scanner
              </h1>
              <p className="text-sm text-[#D6D0C4] leading-relaxed">
                Tracks and outlines fresh fruits &amp; vegetables live to match each item&apos;s real shape—move freely across any sabzi cart.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="h-12 px-6 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#1A9450] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Start Live Camera
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-12 px-5 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload / Snap Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {cameraState === 'starting' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0D0C0A]">
          <RefreshCw className="w-7 h-7 animate-spin text-[#22C55E]" />
          <p className="text-sm text-[#D6D0C4]">Opening real-time camera...</p>
        </div>
      )}

      {cameraState === 'denied' && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-[#0D0C0A]">
          <div className="max-w-md text-center space-y-5">
            <AlertCircle className="w-9 h-9 text-[#F59E0B] mx-auto" />
            <p className="text-sm text-[#E5DFD3] leading-relaxed">
              {errorMsg || 'Camera stream unavailable. Upload or capture a photo directly instead.'}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-11 px-5 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#1A9450] transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Take or Upload Photo
              </button>
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="h-11 px-4 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer"
              >
                Retry Camera
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Floating HUD Bar */}
      <header className="absolute top-0 inset-x-0 z-30 p-3 sm:p-4 bg-gradient-to-b from-black/80 via-black/45 to-transparent flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label="Exit full-screen scanner"
            className="h-10 px-3 rounded-xl bg-black/55 border border-white/15 text-white text-xs font-semibold hover:bg-black/80 transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit
          </button>

          <select
            id="scanner-produce-select"
            aria-label="Target produce to verify"
            value={selectedId}
            onChange={(e) => {
              selectionVersionRef.current += 1;
              const nextId = e.target.value;
              setSelectedId(nextId);
              selectedIdRef.current = nextId;
              aiLockedProduceIdRef.current = undefined;
              aiAdaptiveModelRef.current = undefined;
              aiAnchorReceivedAtRef.current = 0;
              aiGuardrailStatusRef.current = 'ok';
              consecutiveUncertainRef.current = 0;
              trackerRef.current.reset();
              setLiveCount(0);
              setResult(null);
              setDetailsExpanded(false);
              lastAiEndRef.current = Date.now() - AI_BACKGROUND_INTERVAL_MS;
            }}
            className="h-10 max-w-[190px] sm:max-w-[260px] px-3 rounded-xl bg-black/65 border border-white/20 text-xs sm:text-sm font-medium text-white focus:outline-none focus:border-[#22C55E]"
          >
            <option value="open" className="bg-[#1A1916] text-white">
              Auto-Identify Any Sabzi
            </option>
            {PRODUCE_CATALOG.map((item) => (
              <option key={item.id} value={item.id} className="bg-[#1A1916] text-white">
                {item.nameEn} ({item.nameRomanUrdu})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {cameraState === 'live' && (
            <button
              type="button"
              onClick={() => setLiveAutoEnabled((prev) => !prev)}
              aria-label={liveAutoEnabled ? 'Pause AI verification' : 'Resume AI verification'}
              className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                liveAutoEnabled
                  ? 'bg-[#157A42]/90 border-[#22C55E] text-white'
                  : 'bg-black/55 border-white/20 text-[#D6D0C4]'
              }`}
            >
              {liveAutoEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{liveAutoEnabled ? 'LIVE AI' : 'Manual'}</span>
            </button>
          )}
          {cameraState === 'live' && torchSupported && (
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-label="Toggle flashlight"
              className={`h-10 w-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                torchOn
                  ? 'bg-[#F59E0B] border-[#F59E0B] text-[#1A1916]'
                  : 'bg-black/55 border-white/20 text-white hover:bg-black/80'
              }`}
            >
              <Flashlight className="w-4 h-4" />
            </button>
          )}
          {cameraState === 'live' && (
            <button
              type="button"
              onClick={() => {
                const next = facingMode === 'environment' ? 'user' : 'environment';
                setFacingMode(next);
                void startCamera(next);
              }}
              aria-label="Flip camera"
              className="h-10 px-3 rounded-xl bg-black/55 border border-white/20 text-white text-xs font-medium hover:bg-black/80 transition-colors cursor-pointer"
            >
              Flip
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload or snap photo"
            className="h-10 px-3 rounded-xl bg-black/55 border border-white/20 text-white text-xs font-medium hover:bg-black/80 transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Photo</span>
          </button>
        </div>
      </header>

      {/* Open Full-Screen Framing Corners + Real-Time Counter */}
      {(cameraState === 'live' || cameraState === 'fallback_image') && (
        <div className="pointer-events-none absolute inset-x-4 top-16 bottom-28 z-10">
          <span className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white/40 rounded-tl-lg" />
          <span className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white/40 rounded-tr-lg" />
          <span className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white/40 rounded-bl-lg" />
          <span className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white/40 rounded-br-lg" />

          <div className="flex justify-center pt-1">
            <span className="px-3 py-1 rounded-lg bg-black/70 text-xs font-medium text-white border border-white/15 tabular-nums shadow-sm">
              {liveCount > 0
                ? `${liveCount} good ${selectedProduce?.nameEn || matchedGuide?.nameEn || 'produce'} pick${liveCount === 1 ? '' : 's'} tracked live`
                : selectedProduce
                ? `Live tracking ${selectedProduce.nameEn} (${selectedProduce.nameRomanUrdu})…`
                : isInspecting
                ? 'Identifying sabzi with AI…'
                : 'Point at any sabzi basket to track'}
            </span>
          </div>
        </div>
      )}

      {/* Low-Light Hint */}
      {lowLightHint && cameraState === 'live' && (
        <div className="pointer-events-none absolute top-28 inset-x-4 text-center z-20">
          <span className="inline-block px-3 py-1 rounded-lg bg-black/75 text-xs text-[#FCD34D]">
            Roshni kam hai — turn on torch or move near light
          </span>
        </div>
      )}

      {/* Bottom Floating HUD & Collapsible Inspection Card */}
      {(cameraState === 'live' || cameraState === 'fallback_image') && (
        <div
          ref={bottomHudRef}
          className="absolute bottom-0 inset-x-0 z-30 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/75 to-transparent pb-safe"
        >
          <div className="max-w-2xl mx-auto space-y-2.5">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#4A1712]/95 border border-[#EF4444]/60 text-xs sm:text-sm text-white flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {result && (
              <div className="rounded-2xl bg-[#161512]/92 backdrop-blur-md border border-white/15 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-bold ${
                          isCorrectMatch
                            ? 'text-[#4ADE80]'
                            : result.matchStatus === 'different_produce'
                            ? 'text-[#FBBF24]'
                            : 'text-[#F87171]'
                        }`}
                      >
                        {isCorrectMatch
                          ? 'AI Confirmed'
                          : result.matchStatus === 'different_produce'
                          ? 'Different Produce'
                          : result.matchStatus === 'not_produce'
                          ? 'No Produce Detected'
                          : 'Unclear View'}
                      </span>
                      <span className="text-xs font-mono text-[#A8A196] tabular-nums">
                        {result.confidence}%
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                        {result.detectedProduceName}
                      </h2>
                      {matchedGuide && (
                        <span dir="rtl" lang="ur" className="font-urdu text-lg text-[#5CE092] font-bold">
                          {matchedGuide.nameUrdu}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDetailsExpanded((prev) => !prev)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 text-xs font-medium text-white hover:bg-white/20 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {detailsExpanded ? 'Less' : 'Details'}
                    {detailsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-[#F3EDE0] leading-snug">
                  “{result.beopariLine}”
                </p>

                <div className="flex items-start gap-2 text-xs text-[#FCD34D]">
                  <Hand className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold">Touch Check:</strong> {result.actionableTouchPrompt}
                  </span>
                </div>

                {detailsExpanded && (
                  <div className="pt-2.5 border-t border-white/15 space-y-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold text-[#5CE092]">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Camera Observed ({result.varietyHint} · {result.ripenessEstimate})</span>
                      </div>
                      <ul className="space-y-1 text-[#E5DFD3]">
                        {result.visualObservations.map((obs, idx) => (
                          <li key={idx}>• {obs}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="text-[#A8A196]">
                      <span className="font-semibold text-[#D6D0C4]">Cannot verify by camera: </span>
                      {result.cannotVerifyByCamera.join(' · ')}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {matchedGuide ? (
                        <button
                          type="button"
                          onClick={() => {
                            stopStream();
                            onOpenProduceGuide(matchedGuide);
                          }}
                          className="inline-flex items-center gap-1.5 font-semibold text-[#5CE092] hover:underline cursor-pointer"
                        >
                          Open {matchedGuide.nameEn} Guide <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-[#A8A196]">Saved to recent inspections</span>
                      )}

                      <div className="flex items-center gap-1.5">
                        <span className="text-[#A8A196] mr-1">Accurate?</span>
                        <button
                          type="button"
                          onClick={() => void handleFeedback('accurate')}
                          aria-label="Mark scan accurate"
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            feedbackGiven === 'accurate'
                              ? 'bg-[#157A42] border-[#22C55E] text-white'
                              : 'bg-white/10 border-white/15 text-[#D6D0C4]'
                          }`}
                        >
                          {feedbackGiven === 'accurate' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ThumbsUp className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleFeedback('inaccurate')}
                          aria-label="Mark scan inaccurate"
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            feedbackGiven === 'inaccurate'
                              ? 'bg-[#D63826] border-[#EF4444] text-white'
                              : 'bg-white/10 border-white/15 text-[#D6D0C4]'
                          }`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Primary Bottom Action Row */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isInspecting}
                  onClick={handleManualCheckNow}
                  className="h-12 px-5 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#1A9450] disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {isInspecting ? 'Syncing AI…' : 'Check Now'}
                </button>
                {result && (
                  <button
                    type="button"
                    onClick={handleScanAnother}
                    className="h-12 px-4 rounded-xl bg-white/12 border border-white/20 text-sm font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <span className="text-[11px] sm:text-xs text-[#D6D0C4] text-right tabular-nums">
                {cameraState === 'live'
                  ? liveAutoEnabled
                    ? 'Real-time 60fps shape overlay'
                    : 'AI sync paused (live shape tracking)'
                  : 'Snapshot inspection'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

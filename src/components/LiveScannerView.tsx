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
import type { InspectionResult, ProduceItem, ToneMode } from '../types/produce';

interface LiveScannerViewProps {
  deviceId: string;
  initialProduce?: ProduceItem;
  toneMode: ToneMode;
  onOpenProduceGuide: (item: ProduceItem) => void;
  onClose: () => void;
}

interface MediaGeometry {
  vw: number;
  vh: number;
  mediaW: number;
  mediaH: number;
  mode: 'cover' | 'contain';
}

const STEADY_TARGET_MS = 1000;
const SAMPLE_INTERVAL_MS = 150;
const STEADY_MAD_THRESHOLD = 9.0;
const SCENE_SHIFT_MAD_THRESHOLD = 16.5;
const LIVE_COOLDOWN_MS = 3200;

function computeCirclePosition(
  result: InspectionResult,
  geom: MediaGeometry
): { left: number; top: number; radius: number } {
  const { vw, vh, mediaW, mediaH, mode } = geom;
  const circle = result.detectedCircle || { centerX: 50, centerY: 50, radiusPct: 24 };
  const cxPct = Math.min(88, Math.max(12, circle.centerX));
  const cyPct = Math.min(84, Math.max(16, circle.centerY));
  const rPct = Math.min(44, Math.max(12, circle.radiusPct));

  if (vw <= 0 || vh <= 0 || mediaW <= 0 || mediaH <= 0) {
    const fallbackBase = Math.min(vw || 360, vh || 640);
    return {
      left: (vw || 360) * (cxPct / 100),
      top: (vh || 640) * (cyPct / 100),
      radius: fallbackBase * (rPct / 100),
    };
  }

  const scale = mode === 'cover' ? Math.max(vw / mediaW, vh / mediaH) : Math.min(vw / mediaW, vh / mediaH);
  const rw = mediaW * scale;
  const rh = mediaH * scale;
  const ox = (vw - rw) / 2;
  const oy = (vh - rh) / 2;

  const rawX = ox + (cxPct / 100) * rw;
  const rawY = oy + (cyPct / 100) * rh;
  const rawRadius = (rPct / 100) * Math.min(rw, rh);

  const clampedRadius = Math.min(Math.min(vw, vh) * 0.4, Math.max(54, rawRadius));
  const left = Math.min(vw - clampedRadius - 12, Math.max(clampedRadius + 12, rawX));
  const top = Math.min(vh - clampedRadius - 96, Math.max(clampedRadius + 76, rawY));

  return { left, top, radius: clampedRadius };
}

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

  const [steadyProgress, setSteadyProgress] = useState(0);
  const [lowLightHint, setLowLightHint] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [lastScanId, setLastScanId] = useState<string | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState<'none' | 'accurate' | 'inaccurate'>('none');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);

  const [geometry, setGeometry] = useState<MediaGeometry>({
    vw: typeof window !== 'undefined' ? window.innerWidth : 390,
    vh: typeof window !== 'undefined' ? window.innerHeight : 844,
    mediaW: 1280,
    mediaH: 720,
    mode: 'cover',
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevLumaFrameRef = useRef<Uint8Array | null>(null);
  const steadyMsRef = useRef<number>(0);
  const motionFramesRef = useRef<number>(0);
  const autoTriggeredHoldRef = useRef<boolean>(false);
  const lastInspectEndRef = useRef<number>(0);
  const hasResultRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedProduce = selectedId === 'open' ? undefined : getProduceById(selectedId);

  useEffect(() => {
    hasResultRef.current = Boolean(result);
  }, [result]);

  useEffect(() => {
    const updateViewport = () => {
      const el = stageRef.current;
      const vw = el?.clientWidth || window.innerWidth;
      const vh = el?.clientHeight || window.innerHeight;
      setGeometry((prev) => ({ ...prev, vw, vh }));
    };

    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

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

  const startCamera = useCallback(
    async (targetFacing: 'environment' | 'user') => {
      stopStream();
      setErrorMsg(null);
      setCameraState('starting');
      prevLumaFrameRef.current = null;
      steadyMsRef.current = 0;
      motionFramesRef.current = 0;
      autoTriggeredHoldRef.current = false;
      setSteadyProgress(0);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraState('denied');
        setErrorMsg('Live camera stream is unavailable in this browser. Use photo upload instead.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setGeometry((prev) => ({
            ...prev,
            mediaW: videoRef.current?.videoWidth || 1280,
            mediaH: videoRef.current?.videoHeight || 720,
            mode: 'cover',
          }));
        }

        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
          setTorchSupported(Boolean(caps.torch));
        }
        setCameraState('live');
      } catch (err) {
        console.error('Camera start error:', err);
        setCameraState('denied');
        setErrorMsg(
          'Camera permission was blocked or no camera was detected. You can still upload or snap a photo below.'
        );
      }
    },
    [stopStream]
  );

  // Auto-open live camera immediately if permission was already granted previously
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
          // Safari does not support permissions.query('camera') — keep 1-tap button ready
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
    async (base64Image: string, mimeType = 'image/jpeg') => {
      setIsInspecting(true);
      setErrorMsg(null);
      setFeedbackGiven('none');
      setLastScanId(null);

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
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 429) {
            setLiveAutoEnabled(false);
          }
          throw new Error(data?.error || 'Could not inspect this image.');
        }

        const parsed = data as InspectionResult;
        setResult(parsed);

        try {
          const newScanId = await logScanRecord(deviceId, parsed, selectedProduce?.id || '');
          setLastScanId(newScanId);
        } catch (dbErr) {
          console.error('Failed to persist scan log:', dbErr);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Inspection failed. Try again.');
      } finally {
        lastInspectEndRef.current = Date.now();
        setIsInspecting(false);
      }
    },
    [deviceId, selectedProduce, toneMode]
  );

  const captureVideoAndInspect = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0 || isInspecting) return;

    const maxDim = 640;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    await runVisionInspection(dataUrl, 'image/jpeg');
  }, [isInspecting, runVisionInspection]);

  // Live continuous steady-hold & scene-change detector
  useEffect(() => {
    if (cameraState !== 'live') return;

    if (!sampleCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 48;
      sampleCanvasRef.current = c;
    }

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = sampleCanvasRef.current;
      if (!video || !canvas || video.videoWidth === 0 || isInspecting) return;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, 64, 48);
      const img = ctx.getImageData(0, 0, 64, 48).data;
      const totalPixels = 64 * 48;
      const currLuma = new Uint8Array(totalPixels);

      let lumaSum = 0;
      for (let i = 0, p = 0; i < img.length; i += 4, p += 1) {
        const y = (img[i] * 77 + img[i + 1] * 150 + img[i + 2] * 29) >> 8;
        currLuma[p] = y;
        lumaSum += y;
      }

      const avgLuma = lumaSum / totalPixels;
      setLowLightHint(avgLuma < 32);

      const prev = prevLumaFrameRef.current;
      prevLumaFrameRef.current = currLuma;
      if (!prev) return;

      let diffSum = 0;
      for (let p = 0; p < totalPixels; p += 1) {
        diffSum += Math.abs(currLuma[p] - prev[p]);
      }
      const mad = diffSum / totalPixels;

      // Clear stale green/amber circle when user moves camera to a new vegetable
      if (mad > SCENE_SHIFT_MAD_THRESHOLD) {
        motionFramesRef.current += 1;
        if (motionFramesRef.current >= 2 && liveAutoEnabled) {
          autoTriggeredHoldRef.current = false;
          if (hasResultRef.current) {
            setResult(null);
            setDetailsExpanded(false);
          }
        }
      } else {
        motionFramesRef.current = 0;
      }

      if (!liveAutoEnabled || autoTriggeredHoldRef.current) {
        return;
      }

      const cooldownOk = Date.now() - lastInspectEndRef.current >= LIVE_COOLDOWN_MS;
      if (!cooldownOk) {
        setSteadyProgress(0);
        return;
      }

      if (mad < STEADY_MAD_THRESHOLD && avgLuma >= 24) {
        steadyMsRef.current = Math.min(STEADY_TARGET_MS, steadyMsRef.current + SAMPLE_INTERVAL_MS);
        const pct = Math.round((steadyMsRef.current / STEADY_TARGET_MS) * 100);
        setSteadyProgress(pct);

        if (steadyMsRef.current >= STEADY_TARGET_MS) {
          autoTriggeredHoldRef.current = true;
          steadyMsRef.current = 0;
          setSteadyProgress(100);
          void captureVideoAndInspect();
        }
      } else {
        steadyMsRef.current = Math.max(0, steadyMsRef.current - SAMPLE_INTERVAL_MS * 2);
        setSteadyProgress(Math.round((steadyMsRef.current / STEADY_TARGET_MS) * 100));
      }
    }, SAMPLE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [cameraState, isInspecting, liveAutoEnabled, captureVideoAndInspect]);

  const handleManualCheckNow = () => {
    autoTriggeredHoldRef.current = true;
    steadyMsRef.current = 0;
    setSteadyProgress(0);
    if (cameraState === 'live') {
      void captureVideoAndInspect();
    } else if (uploadedPreviewUrl) {
      void runVisionInspection(uploadedPreviewUrl, 'image/jpeg');
    }
  };

  const handleScanAnother = () => {
    setResult(null);
    setDetailsExpanded(false);
    setErrorMsg(null);
    setFeedbackGiven('none');
    autoTriggeredHoldRef.current = false;
    steadyMsRef.current = 0;
    setSteadyProgress(0);
    if (cameraState === 'fallback_image') {
      setUploadedPreviewUrl(null);
      setCameraState('prompt');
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
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        stopStream();
        setGeometry((prev) => ({ ...prev, mediaW: w, mediaH: h, mode: 'contain' }));
        setUploadedPreviewUrl(compressed);
        setCameraState('fallback_image');
        setResult(null);
        setDetailsExpanded(false);
        void runVisionInspection(compressed, 'image/jpeg');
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

  const isCorrectItem =
    Boolean(result) &&
    result!.matchStatus === 'confirmed' &&
    result!.visualQualityBadge !== 'visible_damage' &&
    result!.visualQualityBadge !== 'unclear';

  const circlePos = result ? computeCirclePosition(result, geometry) : null;

  const borderColor = isCorrectItem
    ? '#22C55E'
    : result?.matchStatus === 'different_produce'
    ? '#F59E0B'
    : '#EF4444';

  const circleLabel = result
    ? isCorrectItem
      ? `✓ ${matchedGuide ? `${matchedGuide.nameEn} · ${matchedGuide.nameRomanUrdu}` : result.detectedProduceName}`
      : result.matchStatus === 'different_produce'
      ? `Spotted: ${result.detectedProduceName}`
      : result.visualQualityBadge === 'visible_damage'
      ? 'Visible Damage — Check Another'
      : 'Unclear View'
    : '';

  const reticleRadius = 82;
  const reticleCircumference = 2 * Math.PI * reticleRadius;
  const reticleDashOffset = reticleCircumference - (steadyProgress / 100) * reticleCircumference;

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-label="Full-Screen Live Mandi Scanner"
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

      {/* Full-Screen Video / Photo Canvas */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        onLoadedMetadata={() => {
          if (videoRef.current) {
            setGeometry((prev) => ({
              ...prev,
              mediaW: videoRef.current?.videoWidth || 1280,
              mediaH: videoRef.current?.videoHeight || 720,
              mode: 'cover',
            }));
          }
        }}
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

      {/* Permission Prompt / Starting / Denied Full-Screen Center */}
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
                Full-Screen Live Mandi Scanner
              </h1>
              <p className="text-sm text-[#D6D0C4] leading-relaxed">
                Point your rear camera at tomatoes, bhindi, or mangoes. When the item matches, a live green round border locks onto it.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="h-12 px-6 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#1A9450] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Start Full-Screen Camera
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
          <p className="text-sm text-[#D6D0C4]">Opening full-screen camera...</p>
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
              setSelectedId(e.target.value);
              setResult(null);
              setDetailsExpanded(false);
              autoTriggeredHoldRef.current = false;
              lastInspectEndRef.current = 0;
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
              onClick={() => {
                setLiveAutoEnabled((prev) => !prev);
                autoTriggeredHoldRef.current = false;
              }}
              aria-label={liveAutoEnabled ? 'Pause live auto-scan' : 'Resume live auto-scan'}
              className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                liveAutoEnabled
                  ? 'bg-[#157A42]/85 border-[#22C55E] text-white'
                  : 'bg-black/55 border-white/20 text-[#D6D0C4]'
              }`}
            >
              {liveAutoEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{liveAutoEnabled ? 'Live Auto' : 'Paused'}</span>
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

      {/* Center Steady Aiming Reticle (Before Detection / Uncertain) */}
      {(cameraState === 'live' || cameraState === 'fallback_image') &&
        (!result || result.matchStatus === 'not_produce' || result.matchStatus === 'uncertain') && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
            <div className="relative flex flex-col items-center justify-center">
              <svg width="200" height="200" viewBox="0 0 200 200" className="drop-shadow-lg">
                <circle
                  cx="100"
                  cy="100"
                  r={reticleRadius}
                  fill="none"
                  stroke={isInspecting ? '#22C55E' : steadyProgress > 15 ? '#F5B027' : '#FFFFFF'}
                  strokeWidth={isInspecting ? 3.5 : 2.5}
                  strokeDasharray={isInspecting ? 'none' : '8 6'}
                  opacity={0.9}
                />
                {cameraState === 'live' && !isInspecting && steadyProgress > 0 && (
                  <circle
                    cx="100"
                    cy="100"
                    r={reticleRadius}
                    fill="none"
                    stroke="#22C55E"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={reticleCircumference}
                    strokeDashoffset={reticleDashOffset}
                    transform="rotate(-90 100 100)"
                  />
                )}
              </svg>
              <span className="mt-2 px-3 py-1 rounded-lg bg-black/65 text-xs font-medium text-white">
                {isInspecting
                  ? 'Checking produce...'
                  : selectedProduce
                  ? `Point at ${selectedProduce.nameEn} (${selectedProduce.nameRomanUrdu})`
                  : steadyProgress > 20
                  ? `Hold steady (${steadyProgress}%)`
                  : 'Center produce in ring'}
              </span>
            </div>
          </div>
        )}

      {/* Live Green / Amber / Red Round Border Around Detected Item */}
      {(cameraState === 'live' || cameraState === 'fallback_image') &&
        result &&
        circlePos &&
        result.matchStatus !== 'not_produce' &&
        result.matchStatus !== 'uncertain' && (
          <div
            className="pointer-events-none fixed z-20 transition-all duration-300 ease-out"
            style={{
              left: `${circlePos.left - circlePos.radius}px`,
              top: `${circlePos.top - circlePos.radius}px`,
              width: `${circlePos.radius * 2}px`,
              height: `${circlePos.radius * 2}px`,
            }}
          >
            {/* Outer Round Border */}
            <div
              className="w-full h-full rounded-full transition-all duration-300"
              style={{
                border: `4px solid ${borderColor}`,
                boxShadow: isCorrectItem
                  ? '0 0 0 6px rgba(34, 197, 94, 0.25), 0 0 32px rgba(34, 197, 94, 0.65), inset 0 0 18px rgba(34, 197, 94, 0.18)'
                  : `0 0 0 4px ${borderColor}33, 0 0 24px ${borderColor}66`,
              }}
            />
            {/* Label Tag Perched Above the Round Border */}
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <div
                className="px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold text-white shadow-lg flex items-center gap-2"
                style={{ backgroundColor: isCorrectItem ? '#157A42' : borderColor }}
              >
                <span>{circleLabel}</span>
                {matchedGuide && isCorrectItem && (
                  <span dir="rtl" lang="ur" className="font-urdu text-sm font-bold text-[#D9FBE6]">
                    {matchedGuide.nameUrdu}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

      {/* Low-Light Hint */}
      {lowLightHint && cameraState === 'live' && !result && (
        <div className="pointer-events-none absolute top-16 inset-x-4 text-center z-20">
          <span className="inline-block px-3 py-1 rounded-lg bg-black/75 text-xs text-[#FCD34D]">
            Roshni kam hai — turn on torch or move near light
          </span>
        </div>
      )}

      {/* Bottom Floating HUD & Collapsible Inspection Card */}
      {(cameraState === 'live' || cameraState === 'fallback_image') && (
        <div className="absolute bottom-0 inset-x-0 z-30 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/75 to-transparent pb-safe">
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
                          isCorrectItem
                            ? 'text-[#4ADE80]'
                            : result.matchStatus === 'different_produce'
                            ? 'text-[#FBBF24]'
                            : 'text-[#F87171]'
                        }`}
                      >
                        {isCorrectItem
                          ? 'Confirmed Match'
                          : result.matchStatus === 'different_produce'
                          ? 'Different Produce'
                          : result.matchStatus === 'not_produce'
                          ? 'Not Produce'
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

                {/* Compact Touch Test + Beopari Quote */}
                <p className="text-xs sm:text-sm text-[#F3EDE0] leading-snug">
                  “{result.beopariLine}”
                </p>

                <div className="flex items-start gap-2 text-xs text-[#FCD34D]">
                  <Hand className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold">Touch Check:</strong> {result.actionableTouchPrompt}
                  </span>
                </div>

                {/* Expanded Honest Visual & Sensory Breakdown */}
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
                  {isInspecting ? 'Inspecting...' : 'Check Now'}
                </button>
                {result && (
                  <button
                    type="button"
                    onClick={handleScanAnother}
                    className="h-12 px-4 rounded-xl bg-white/12 border border-white/20 text-sm font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Scan Another
                  </button>
                )}
              </div>

              <span className="text-[11px] sm:text-xs text-[#D6D0C4] text-right tabular-nums">
                {cameraState === 'live'
                  ? liveAutoEnabled
                    ? isInspecting
                      ? 'Checking item…'
                      : steadyProgress > 0
                      ? `Holding steady: ${steadyProgress}%`
                      : 'Live auto-ring active'
                    : 'Auto-scan paused'
                  : 'Snapshot inspection'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

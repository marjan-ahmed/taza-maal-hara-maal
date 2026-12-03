import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  Flashlight,
  Hand,
  RefreshCw,
  ShieldCheck,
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
}

const STEADY_TARGET_MS = 1200;
const SAMPLE_INTERVAL_MS = 150;
const STEADY_MAD_THRESHOLD = 9.0;

export const LiveScannerView: React.FC<LiveScannerViewProps> = ({
  deviceId,
  initialProduce,
  toneMode,
  onOpenProduceGuide,
}) => {
  const [selectedId, setSelectedId] = useState<string>(initialProduce?.id || 'open');
  const [cameraState, setCameraState] = useState<'prompt' | 'starting' | 'live' | 'denied' | 'fallback_image'>('prompt');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const [steadyProgress, setSteadyProgress] = useState(0); // 0..100
  const [lowLightHint, setLowLightHint] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [lastScanId, setLastScanId] = useState<string | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState<'none' | 'accurate' | 'inaccurate'>('none');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevLumaFrameRef = useRef<Uint8Array | null>(null);
  const steadyMsRef = useRef<number>(0);
  const autoTriggeredHoldRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedProduce = selectedId === 'open' ? undefined : getProduceById(selectedId);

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

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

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
          throw new Error(data?.error || 'Could not inspect this image.');
        }

        const parsed = data as InspectionResult;
        setResult(parsed);

        // Log metadata-only scan record to Firestore (never storing photos)
        try {
          const newScanId = await logScanRecord(deviceId, parsed, selectedProduce?.id || '');
          setLastScanId(newScanId);
        } catch (dbErr) {
          console.error('Failed to persist scan log:', dbErr);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Inspection failed. Try again.');
      } finally {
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

  // 1.2s Steady-Hold Auto-Trigger Loop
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

      // Lock auto-trigger after one steady inspection until user resets via Scan Another or Check Now
      if (autoTriggeredHoldRef.current) {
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
  }, [cameraState, isInspecting, captureVideoAndInspect]);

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
        setUploadedPreviewUrl(compressed);
        setCameraState('fallback_image');
        setResult(null);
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

  // Reticle stroke color: neutral white/amber before inspection; green ONLY when produce confirmed!
  const reticleStroke = !result
    ? steadyProgress > 15
      ? '#F5B027'
      : '#FFFFFF'
    : result.matchStatus === 'confirmed'
    ? '#22C55E'
    : result.matchStatus === 'different_produce'
    ? '#F59E0B'
    : '#EF4444';

  const matchedGuide =
    result && result.matchedProduceId !== 'unknown'
      ? getProduceById(result.matchedProduceId)
      : undefined;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (steadyProgress / 100) * circumference;

  return (
    <div className="space-y-6 pb-16 pt-2">
      {/* Header & Target Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#1A1916]">
            Live Mandi Scanner
          </h1>
          <p className="text-sm text-[#5C574D]">
            Hold steady for 1.2s to auto-inspect, or tap Check Now anytime.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="scanner-produce-select" className="text-xs font-medium text-[#5C574D] whitespace-nowrap">
            Checking:
          </label>
          <select
            id="scanner-produce-select"
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setResult(null);
              autoTriggeredHoldRef.current = false;
            }}
            className="h-10 px-3 rounded-xl bg-white border border-[#DFD6C3] text-sm font-medium text-[#1A1916] focus:outline-none focus:border-[#157A42]"
          >
            <option value="open">Any Produce (Auto-Identify)</option>
            {PRODUCE_CATALOG.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nameEn} ({item.nameRomanUrdu})
              </option>
            ))}
          </select>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Camera / Viewfinder Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-[#161512] border border-[#2F2C26] aspect-[4/3] sm:aspect-[16/11] flex items-center justify-center">
            {cameraState === 'prompt' && (
              <div className="p-6 sm:p-8 max-w-md text-center space-y-5 text-white">
                <div className="w-14 h-14 rounded-2xl bg-white/10 mx-auto flex items-center justify-center">
                  <Camera className="w-7 h-7 text-[#5CE092]" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-display text-2xl font-semibold">
                    Camera Permission &amp; Privacy
                  </h2>
                  <p className="text-sm text-[#D6D0C4] leading-relaxed">
                    {toneMode === 'mixed'
                      ? 'Camera sirf sabzi pehchanne ke liye chahiye. Koi tasveer server par save nahi hoti.'
                      : 'Your camera is used only to inspect produce surfaces. Snapshots are processed in memory and never saved.'}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    type="button"
                    onClick={() => void startCamera(facingMode)}
                    className="h-11 px-5 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#1A9450] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Allow Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-11 px-5 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Upload / Snap Photo
                  </button>
                </div>
              </div>
            )}

            {cameraState === 'starting' && (
              <div className="text-center text-white space-y-2 p-6">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#5CE092]" />
                <p className="text-sm text-[#D6D0C4]">Opening rear camera...</p>
              </div>
            )}

            {cameraState === 'denied' && (
              <div className="p-6 max-w-md text-center space-y-4 text-white">
                <AlertCircle className="w-8 h-8 text-[#F59E0B] mx-auto" />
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
            )}

            {cameraState === 'fallback_image' && uploadedPreviewUrl && (
              <img
                src={uploadedPreviewUrl}
                alt="Uploaded produce snapshot"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            )}

            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`w-full h-full object-cover ${cameraState === 'live' ? 'block' : 'hidden'}`}
            />

            {/* Reticle & HUD Overlays during Live or Uploaded Inspection */}
            {(cameraState === 'live' || cameraState === 'fallback_image') && (
              <>
                {/* Top Scrim Bar */}
                <div className="absolute top-0 inset-x-0 p-3 bg-gradient-to-b from-black/75 via-black/35 to-transparent flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-white px-2.5 py-1 rounded-md bg-black/50">
                    {isInspecting
                      ? 'Inspecting surface...'
                      : result
                      ? result.matchStatus === 'confirmed'
                        ? `Identified: ${result.detectedProduceName}`
                        : result.matchStatus === 'different_produce'
                        ? `Spotted: ${result.detectedProduceName}`
                        : 'Unclear view — adjust angle'
                      : steadyProgress > 25
                      ? 'Hold steady…'
                      : 'Aim closely at 1–2 pieces'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {cameraState === 'live' && torchSupported && (
                      <button
                        type="button"
                        onClick={() => void toggleTorch()}
                        aria-label="Toggle flashlight"
                        className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                          torchOn ? 'bg-[#F59E0B] text-[#1A1916]' : 'bg-black/50 text-white hover:bg-black/70'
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
                        aria-label="Switch camera"
                        className="px-2.5 h-9 rounded-lg bg-black/50 text-white text-xs font-medium hover:bg-black/70 transition-colors cursor-pointer"
                      >
                        Flip
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 h-9 rounded-lg bg-black/50 text-white text-xs font-medium hover:bg-black/70 transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Photo
                    </button>
                  </div>
                </div>

                {/* Center Circular Reticle */}
                <div className="pointer-events-none relative flex items-center justify-center">
                  <svg width="200" height="200" viewBox="0 0 200 200" className="drop-shadow-md">
                    {/* Base Dashed Reticle */}
                    <circle
                      cx="100"
                      cy="100"
                      r={radius}
                      fill="none"
                      stroke={reticleStroke}
                      strokeWidth={result?.matchStatus === 'confirmed' ? 4 : 2.5}
                      strokeDasharray={result?.matchStatus === 'confirmed' ? 'none' : '8 6'}
                      opacity={0.92}
                    />
                    {/* 1.2s Steady Progress Ring */}
                    {cameraState === 'live' && !result && steadyProgress > 0 && (
                      <circle
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke="#F5B027"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 100 100)"
                      />
                    )}
                  </svg>
                </div>

                {/* Bottom Scrim Hint */}
                {lowLightHint && cameraState === 'live' && !result && (
                  <div className="absolute bottom-3 inset-x-4 text-center">
                    <span className="inline-block px-3 py-1 rounded-md bg-black/70 text-xs text-[#FCD34D]">
                      Roshni kam hai — move toward light or enable torch
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Primary Action Bar under Viewfinder */}
          {(cameraState === 'live' || cameraState === 'fallback_image') && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={isInspecting}
                  onClick={handleManualCheckNow}
                  className="h-12 px-6 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#0F5C31] disabled:opacity-60 transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {isInspecting ? 'Inspecting...' : 'Check Now'}
                </button>
                {result && (
                  <button
                    type="button"
                    onClick={handleScanAnother}
                    className="h-12 px-4 rounded-xl bg-white border border-[#DFD6C3] text-sm font-medium text-[#1A1916] hover:border-[#157A42] transition-colors cursor-pointer"
                  >
                    Scan Another
                  </button>
                )}
              </div>

              <span className="text-xs text-[#6B6559] tabular-nums">
                {cameraState === 'live'
                  ? steadyProgress > 0 && !result
                    ? `Steady hold: ${steadyProgress}%`
                    : 'Auto-inspects on 1.2s steady hold'
                  : 'Photo inspection mode'}
              </span>
            </div>
          )}

          {errorMsg && cameraState !== 'denied' && (
            <div className="p-4 rounded-xl bg-[#FDF2F0] border border-[#F2C7C1] text-sm text-[#8E1E12] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Inspection Output Column */}
        <div className="lg:col-span-5 space-y-4">
          {!result && !isInspecting && (
            <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#157A42]">
                <ShieldCheck className="w-5 h-5" />
                <h2 className="font-display text-xl font-semibold text-[#1A1916]">
                  Honest Visual Inspection
                </h2>
              </div>
              <p className="text-sm text-[#4A463E] leading-relaxed">
                A green circle means the produce is <strong>identified</strong>—it is never a blind guarantee of taste or softness. After visual screening, follow the hands-on prompt below.
              </p>
              {selectedProduce && (
                <div className="pt-3 border-t border-[#F0E9DA] space-y-2">
                  <p className="text-xs font-semibold text-[#6B6559]">
                    Selected Target: {selectedProduce.nameEn} ({selectedProduce.nameRomanUrdu})
                  </p>
                  <p className="text-sm text-[#1A1916]">{selectedProduce.quickChecklistLine}</p>
                </div>
              )}
            </div>
          )}

          {isInspecting && (
            <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-3">
                <RefreshCw className="w-5 h-5 animate-spin text-[#157A42]" />
                <p className="font-display text-lg font-semibold text-[#1A1916]">
                  Chacha Maal-Daar is checking…
                </p>
              </div>
              <p className="text-sm text-[#5C574D]">
                Checking skin color, visible blemishes, stem condition, and variety clues.
              </p>
            </div>
          )}

          {result && (
            <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-5">
              {/* Top Identification Header */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      result.matchStatus === 'confirmed'
                        ? 'text-[#157A42]'
                        : result.matchStatus === 'different_produce'
                        ? 'text-[#B57400]'
                        : 'text-[#D63826]'
                    }`}
                  >
                    {result.matchStatus === 'confirmed'
                      ? 'Identification Confirmed'
                      : result.matchStatus === 'different_produce'
                      ? 'Different Produce Detected'
                      : result.matchStatus === 'not_produce'
                      ? 'Not Produce'
                      : 'Uncertain View'}
                  </span>
                  <span className="font-mono text-[#6B6559] tabular-nums">
                    Confidence: {result.confidence}%
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold text-[#1A1916]">
                  {result.detectedProduceName}
                </h2>
                <p className="text-xs text-[#5C574D]">
                  {result.varietyHint} · {result.ripenessEstimate}
                </p>
              </div>

              {/* Beopari Line */}
              <div className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E5DEC9]">
                <p className="text-sm font-medium text-[#1A1916]">
                  “{result.beopariLine}”
                </p>
              </div>

              {/* What Camera Sees */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#157A42]">
                  <Eye className="w-4 h-4" />
                  <span>Visually Observed (Camera)</span>
                </div>
                <ul className="space-y-1.5 text-sm text-[#3F3B34]">
                  {result.visualObservations.map((obs, idx) => (
                    <li key={idx}>• {obs}</li>
                  ))}
                </ul>
              </div>

              {/* Touch Prompt + Camera Limitations */}
              <div className="pt-3 border-t border-[#F0E9DA] space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#D98A04]">
                    <Hand className="w-4 h-4" />
                    <span>Now Check With Your Hands</span>
                  </div>
                  <p className="text-sm font-medium text-[#1A1916]">
                    {result.actionableTouchPrompt}
                  </p>
                </div>

                <div className="text-xs text-[#6B6559] space-y-1">
                  <p className="font-medium text-[#5C574D]">Camera cannot reliably verify:</p>
                  <p>{result.cannotVerifyByCamera.join(' · ')}</p>
                </div>
              </div>

              {/* Action Footer: Open Guide & Log Feedback */}
              <div className="pt-3 border-t border-[#F0E9DA] flex flex-wrap items-center justify-between gap-3">
                {matchedGuide ? (
                  <button
                    type="button"
                    onClick={() => onOpenProduceGuide(matchedGuide)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#157A42] hover:underline cursor-pointer"
                  >
                    Open {matchedGuide.nameEn} Guide <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="text-xs text-[#6B6559]">Saved to recent inspections</span>
                )}

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#6B6559] mr-1">Accurate?</span>
                  <button
                    type="button"
                    onClick={() => void handleFeedback('accurate')}
                    aria-label="Mark scan accurate"
                    className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                      feedbackGiven === 'accurate'
                        ? 'bg-[#EAF5EE] border-[#157A42] text-[#157A42]'
                        : 'bg-white border-[#E5DEC9] text-[#5C574D] hover:text-[#157A42]'
                    }`}
                  >
                    {feedbackGiven === 'accurate' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <ThumbsUp className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleFeedback('inaccurate')}
                    aria-label="Mark scan inaccurate"
                    className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                      feedbackGiven === 'inaccurate'
                        ? 'bg-[#FDF2F0] border-[#D63826] text-[#D63826]'
                        : 'bg-white border-[#E5DEC9] text-[#5C574D] hover:text-[#D63826]'
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

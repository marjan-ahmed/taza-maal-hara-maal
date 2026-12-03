import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Camera, Volume2, VolumeX } from 'lucide-react';
import { getProduceById } from '../data/produceCatalog';
import type { ProduceItem } from '../types/produce';

interface MandiCartStageProps {
  onSelectProduce: (item: ProduceItem) => void;
  onOpenScanner: (item?: ProduceItem) => void;
}

interface CartStation {
  id: string;
  produceId?: string;
  labelRoman: string;
  labelUrdu: string;
  callRoman: string;
  callUrdu: string;
  accentBg: string;
  accentText: string;
  tipNote: string;
}

const CART_STATIONS: CartStation[] = [
  {
    id: 'all',
    labelRoman: 'Sabzi Le Lo!',
    labelUrdu: 'سبزی لے لو!',
    callRoman: 'Aao ji aao! Taza maal, hara maal — haath se check kar ke le lo!',
    callUrdu: 'تازہ مال، ہرا مال — چیک کر کے لے لو!',
    accentBg: 'bg-[#157A42]',
    accentText: 'text-white',
    tipNote: 'Tap any basket on the thela below to hear its mandi call and see the freshness test.',
  },
  {
    id: 'green-chilli',
    produceId: 'green-chilli',
    labelRoman: 'Mirchi',
    labelUrdu: 'ہری مرچ',
    callRoman: 'Teekhi hari mirchi le lo! Chamakdar aur karari mirchi!',
    callUrdu: 'ہری مرچ لے لو — تیکھی اور کڑک!',
    accentBg: 'bg-[#1F8A4C]',
    accentText: 'text-white',
    tipNote: 'Tight glossy skin and bright green firm stem — wrinkled pods lost their kick.',
  },
  {
    id: 'potato',
    produceId: 'potato',
    labelRoman: 'Aalu',
    labelUrdu: 'آلو',
    callRoman: 'Naya pahari aalu le lo! Sakht aur bina daag ke aalu!',
    callUrdu: 'آلو لے لو — نیا پہاڑی آلو!',
    accentBg: 'bg-[#B68542]',
    accentText: 'text-white',
    tipNote: 'Rock-solid feel, dry matte skin, and zero green patches or white sprouts.',
  },
  {
    id: 'onion',
    produceId: 'onion',
    labelRoman: 'Pyaaz',
    labelUrdu: 'پیاز',
    callRoman: 'Sindhi laal pyaaz le lo! Sookhe gale wala asli pyaaz!',
    callUrdu: 'پیاز لے لو — سندھی لال پیاز!',
    accentBg: 'bg-[#932F4D]',
    accentText: 'text-white',
    tipNote: 'Pinch the top neck — it must feel completely dry and tight, never wet or spongy.',
  },
  {
    id: 'cauliflower',
    produceId: 'cauliflower',
    labelRoman: 'Gobhi',
    labelUrdu: 'پھول گوبھی',
    callRoman: 'Phool gobhi le lo! Band aur safed taza gobhi!',
    callUrdu: 'پھول گوبھی — بند اور سفید!',
    accentBg: 'bg-[#9A855C]',
    accentText: 'text-white',
    tipNote: 'Tight creamy-white florets with zero dark specks and crisp green collar leaves.',
  },
  {
    id: 'brinjal',
    produceId: 'brinjal',
    labelRoman: 'Baingan',
    labelUrdu: 'بینگن',
    callRoman: 'Bhurte wale baingan le lo! Halka aur chamakdar baingan!',
    callUrdu: 'بینگن لے لو — چمکدار اور ہلکا!',
    accentBg: 'bg-[#5D245E]',
    accentText: 'text-white',
    tipNote: 'Mirror-glossy purple skin that feels light in the hand — heavy ones carry bitter seeds.',
  },
  {
    id: 'tinde',
    produceId: 'tinde',
    labelRoman: 'Tinde',
    labelUrdu: 'ٹینڈے',
    callRoman: 'Naram desi tinde le lo! Chote aur rooein-daar tinde!',
    callUrdu: 'ٹینڈے لے لو — نرم دیسی ٹینڈے!',
    accentBg: 'bg-[#5C9642]',
    accentText: 'text-white',
    tipNote: 'Golf-ball sized pale green with soft fuzz — large shiny tinde have tough seeds.',
  },
  {
    id: 'tori',
    produceId: 'tori',
    labelRoman: 'Tori',
    labelUrdu: 'توری',
    callRoman: 'Meethi hari tori le lo! Patli aur kacchi taza tori!',
    callUrdu: 'توری لے لو — پتلی اور تازہ!',
    accentBg: 'bg-[#2E7D3E]',
    accentText: 'text-white',
    tipNote: 'Slim straight cylinder, crisp from tip to stem — avoid spongy hollow-feeling ones.',
  },
  {
    id: 'tomato',
    produceId: 'tomato',
    labelRoman: 'Tamatar',
    labelUrdu: 'ٹماٹر',
    callRoman: 'Laal desi tamatar le lo! Wazan-daar aur ras-bhare tamatar!',
    callUrdu: 'ٹماٹر لے لو — لال دیسی ٹماٹر!',
    accentBg: 'bg-[#D63826]',
    accentText: 'text-white',
    tipNote: 'Heavy for size with fresh green star stem — slight shoulder yield without mushiness.',
  },
];

function MustacheSvg({ wiggling }: { wiggling: boolean }) {
  return (
    <svg
      viewBox="0 0 120 44"
      className={`w-20 h-8 ${wiggling ? 'animate-mustache-wiggle' : ''}`}
      aria-hidden="true"
    >
      <path
        d="M60 16 C50 6, 36 8, 28 19 C22 28, 12 31, 6 24 C3 20, 7 14, 12 17 C16 20, 12 24, 9 23 C14 29, 25 26, 35 20 C45 14, 54 16, 60 22 C66 16, 75 14, 85 20 C95 26, 106 29, 111 23 C108 24, 104 20, 108 17 C113 14, 117 20, 114 24 C108 31, 98 28, 92 19 C84 8, 70 6, 60 16 Z"
        fill="#1A1916"
      />
    </svg>
  );
}

function SpeakerVisual({ active, muted }: { active: boolean; muted: boolean }) {
  return (
    <div className="relative flex items-center gap-2 shrink-0">
      <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
        {active && !muted && (
          <>
            <span className="absolute inset-0 rounded-full border-2 border-[#D63826]/65 animate-speaker-wave" />
            <span
              className="absolute -inset-1.5 rounded-full border-2 border-[#D98A04]/55 animate-speaker-wave"
              style={{ animationDelay: '0.25s' }}
            />
          </>
        )}
        <svg viewBox="0 0 64 64" className="w-12 h-12 relative z-10" aria-hidden="true">
          {/* Pakistani Thela Horn Megaphone */}
          <path
            d="M12 26 L23 26 L41 13 L41 51 L23 38 L12 38 Z"
            fill={active ? '#D63826' : '#157A42'}
            stroke="#1A1916"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M16 38 L20 51 L26 51 L23 38"
            fill="#EAA30A"
            stroke="#1A1916"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {!muted && (
            <g
              stroke={active ? '#D63826' : '#157A42'}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            >
              <path d="M47 25 C51 29, 51 35, 47 39" />
              <path d="M52 19 C59 26, 59 38, 52 45" opacity={active ? 1 : 0.65} />
              <path d="M57 13 C64 23, 64 41, 57 51" opacity={active ? 1 : 0.4} />
            </g>
          )}
        </svg>
      </div>
      {/* Full Volume Level Meter */}
      <div className="hidden sm:flex items-end gap-1 h-8 px-1" aria-hidden="true">
        {[10, 16, 22, 28].map((h, i) => (
          <span
            key={h}
            style={{ height: `${h}px` }}
            className={`w-1.5 rounded-full transition-colors ${
              muted
                ? 'bg-[#D7CCB6]'
                : active
                  ? i % 2 === 0
                    ? 'bg-[#D63826]'
                    : 'bg-[#D98A04]'
                  : 'bg-[#157A42]'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function ThelaWheelSvg() {
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="#6F4724" stroke="#1A1916" strokeWidth="3" />
      <circle cx="32" cy="32" r="19" fill="#FAF6EE" stroke="#8B5E34" strokeWidth="2.5" />
      <line x1="32" y1="7" x2="32" y2="57" stroke="#6F4724" strokeWidth="3" />
      <line x1="7" y1="32" x2="57" y2="32" stroke="#6F4724" strokeWidth="3" />
      <line x1="14" y1="14" x2="50" y2="50" stroke="#6F4724" strokeWidth="2.5" />
      <line x1="50" y1="14" x2="14" y2="50" stroke="#6F4724" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="6" fill="#D98A04" stroke="#1A1916" strokeWidth="2.5" />
    </svg>
  );
}

export const MandiCartStage: React.FC<MandiCartStageProps> = ({
  onSelectProduce,
  onOpenScanner,
}) => {
  const [activeStation, setActiveStation] = useState<CartStation>(CART_STATIONS[0]);
  const [isCalling, setIsCalling] = useState(false);
  const [mustacheWiggle, setMustacheWiggle] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const callTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (callTimerRef.current) window.clearTimeout(callTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playMandiChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const freqs = [587.33, 783.99]; // D5 -> G5 bright brass bell ping
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.09);
        gain.gain.setValueAtTime(0.001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.26);
      });
    } catch {
      // Audio playback gracefully skipped if blocked
    }
  };

  const triggerCallout = (station: CartStation) => {
    setActiveStation(station);
    setIsCalling(true);
    setMustacheWiggle(false);
    window.requestAnimationFrame(() => setMustacheWiggle(true));

    if (callTimerRef.current) {
      window.clearTimeout(callTimerRef.current);
    }

    if (!soundMuted) {
      playMandiChime();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(station.callRoman);
          utter.rate = 1.02;
          utter.pitch = 1.05;
          utter.volume = 1.0;
          utter.onend = () => setIsCalling(false);
          utter.onerror = () => setIsCalling(false);
          window.speechSynthesis.speak(utter);
        } catch {
          // Ignore speech error
        }
      }
    }

    callTimerRef.current = window.setTimeout(() => {
      setIsCalling(false);
    }, 2800);
  };

  const matchedProduce = activeStation.produceId
    ? getProduceById(activeStation.produceId)
    : undefined;

  return (
    <section
      aria-label="Interactive Pakistani Sabzi Thela"
      className="bg-white border border-[#E5DEC9] rounded-3xl overflow-hidden"
    >
      {/* Top Hawker Stage: Mustache + Full-Volume Speaker + Urdu Nastaliq Callout */}
      <div className="p-5 sm:p-6 bg-[#F3EDE0] border-b border-[#E5DEC9] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => triggerCallout(activeStation)}
            aria-label="Play Beopari mandi callout at full volume"
            className="px-3 py-2 rounded-2xl bg-white border border-[#DFD6C3] hover:border-[#157A42] transition-colors cursor-pointer shrink-0"
          >
            <SpeakerVisual active={isCalling} muted={soundMuted} />
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => triggerCallout(CART_STATIONS[0])}
                aria-label="Tap Chacha Beopari mustache"
                title="Tap Chacha's mustache"
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-white border border-[#DFD6C3] hover:border-[#1A1916] transition-colors cursor-pointer"
              >
                <MustacheSvg wiggling={mustacheWiggle} />
              </button>
              <span
                dir="rtl"
                lang="ur"
                className="font-urdu text-xl sm:text-2xl font-bold text-[#157A42] bg-[#EAF5EE] px-2.5 py-0.5 rounded-lg"
              >
                {activeStation.callUrdu}
              </span>
            </div>
            <p className="text-sm sm:text-base font-semibold text-[#1A1916] leading-snug">
              “{activeStation.callRoman}”
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => triggerCallout(activeStation)}
            className="h-11 px-4 rounded-xl bg-[#D63826] text-white text-xs sm:text-sm font-semibold hover:bg-[#B82C1C] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            Sabzi Le Lo!
          </button>
          <button
            type="button"
            onClick={() => setSoundMuted((prev) => !prev)}
            aria-label={soundMuted ? 'Unmute mandi speaker' : 'Mute mandi speaker'}
            className="h-11 w-11 rounded-xl bg-white border border-[#DFD6C3] text-[#4A463E] hover:text-[#1A1916] flex items-center justify-center transition-colors cursor-pointer"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Wooden Street Cart (Thela) Deck */}
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1A1916]">
            Sabzi Thela ·{' '}
            <span dir="rtl" lang="ur" className="font-urdu text-xl text-[#157A42]">
              سبزی ٹھیلہ
            </span>
          </h2>
          <p className="text-xs text-[#6B6559]">
            Tap any basket on the cart to hear the callout and check its freshness test
          </p>
        </div>

        {/* Wooden Cart Baskets Tray & Spoked Wheels */}
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-[#EFE6D4] border border-[#8B5E34]/45">
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
              {CART_STATIONS.map((station) => {
                const selected = activeStation.id === station.id;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => triggerCallout(station)}
                    className={`min-h-[78px] p-2.5 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                      selected
                        ? `${station.accentBg} ${station.accentText} border-[#1A1916] -translate-y-0.5 shadow-sm`
                        : 'bg-[#FAF6EE] border-[#D7CCB6] text-[#1A1916] hover:border-[#157A42]'
                    }`}
                  >
                    <span
                      dir="rtl"
                      lang="ur"
                      className={`font-urdu text-sm font-bold leading-relaxed ${
                        selected ? 'text-white' : 'text-[#157A42]'
                      }`}
                    >
                      {station.labelUrdu}
                    </span>
                    <span className="text-xs font-semibold leading-tight">
                      {station.labelRoman}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart Timber Axle + Classic Pakistani Spoked Wheels */}
          <div className="px-4 sm:px-10 flex items-center justify-between gap-4">
            <ThelaWheelSvg />
            <div className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full h-2.5 rounded-full bg-[#8B5E34]/75 border border-[#5C4328]/40" />
              <div className="w-full flex items-center justify-between text-[11px] font-medium text-[#5C4328]">
                <span>Karachi · Lahore · Multan · Peshawar</span>
                <span dir="rtl" lang="ur" className="font-urdu text-sm text-[#157A42] font-bold">
                  خالص دیسی منڈی
                </span>
              </div>
            </div>
            <ThelaWheelSvg />
          </div>
        </div>

        {/* Active Basket Action Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#6B6559]">
              {matchedProduce
                ? `${matchedProduce.nameEn} (${matchedProduce.nameRomanUrdu}) Freshness Cue`
                : 'Mandi Rule of Thumb'}
            </p>
            <p className="text-sm text-[#1A1916] leading-relaxed">
              {activeStation.tipNote}
            </p>
          </div>

          {matchedProduce && (
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onSelectProduce(matchedProduce)}
                className="h-10 px-4 rounded-xl bg-white border border-[#DFD6C3] text-xs font-semibold text-[#1A1916] hover:border-[#157A42] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                Open Guide <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenScanner(matchedProduce)}
                className="h-10 px-4 rounded-xl bg-[#157A42] text-white text-xs font-semibold hover:bg-[#0F5C31] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Scan {matchedProduce.nameRomanUrdu}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

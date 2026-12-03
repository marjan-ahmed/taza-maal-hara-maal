import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Camera,
  Check,
  Eye,
  Hand,
  ThumbsUp,
  Wind,
} from 'lucide-react';
import { isInPeakSeason } from '../data/produceCatalog';
import { getToneText } from '../lib/firebase';
import type { CommunityTip, ProduceItem, ToneMode } from '../types/produce';
import { ProduceArtwork } from './ProduceArtwork';

interface ProduceDetailViewProps {
  item: ProduceItem;
  toneMode: ToneMode;
  isSaved: boolean;
  inChecklist: boolean;
  tips: CommunityTip[];
  onBack: () => void;
  onToggleSave: (id: string) => void;
  onToggleChecklist: (id: string) => void;
  onOpenScanner: (item: ProduceItem) => void;
  onVoteTipHelpful: (tip: CommunityTip) => void;
  onOpenAddTip: (produceId: string) => void;
}

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const ProduceDetailView: React.FC<ProduceDetailViewProps> = ({
  item,
  toneMode,
  isSaved,
  inChecklist,
  tips,
  onBack,
  onToggleSave,
  onToggleChecklist,
  onOpenScanner,
  onVoteTipHelpful,
  onOpenAddTip,
}) => {
  const currentMonth = new Date().getMonth() + 1;
  const inSeason = isInPeakSeason(item, currentMonth);
  const matchingTips = tips.filter((t) => t.produceId === item.id);

  return (
    <div className="space-y-8 pb-16 pt-2">
      {/* Top Breadcrumb Action */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A463E] hover:text-[#1A1916] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Guide
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleChecklist(item.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              inChecklist
                ? 'bg-[#EAF5EE] border-[#B7DEC6] text-[#157A42]'
                : 'bg-white border-[#E5DEC9] text-[#4A463E] hover:border-[#157A42]'
            }`}
          >
            {inChecklist && <Check className="w-3.5 h-3.5" />}
            {inChecklist ? 'On Mandi List' : 'Add to Mandi List'}
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(item.id)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save produce'}
            className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              isSaved
                ? 'bg-[#FDF4DC] border-[#EAD08B] text-[#B57400]'
                : 'bg-white border-[#E5DEC9] text-[#6B6559] hover:text-[#1A1916]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      {/* Hero Split Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5">
          <div className="h-full rounded-2xl overflow-hidden border border-[#E5DEC9] bg-[#F5EFE3]">
            <ProduceArtwork item={item} className="w-full h-full aspect-[4/3]" />
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E5DEC9] rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <p className="text-xs text-[#6B6559]">
              {item.category === 'fruit' ? 'Fruit' : item.category === 'aromatic' ? 'Aromatic' : 'Vegetable'}
              {' · '}
              {inSeason ? 'In Peak Pakistani Season Now' : 'Off-Peak / Cold Storage Window'}
              {' · '}
              {item.culinaryUses.join(' / ')}
            </p>

            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1A1916]">
                {item.nameEn} <span className="text-[#157A42]">({item.nameRomanUrdu})</span>
              </h1>
              <span
                dir="rtl"
                lang="ur"
                className="font-urdu text-2xl sm:text-3xl font-bold text-[#157A42] bg-[#EAF5EE] px-3 py-0.5 rounded-lg"
              >
                {item.nameUrdu}
              </span>
            </div>

            <p className="text-base text-[#1A1916] font-medium leading-relaxed">
              “{getToneText(toneMode, item.beopariQuoteMixed, item.beopariQuoteEnglish)}”
            </p>

            <div className="pt-2 border-t border-[#F0E9DA]">
              <p className="text-xs font-semibold text-[#6B6559] mb-1">10-Second Pocket Check</p>
              <p className="text-sm text-[#3F3B34] leading-relaxed">{item.quickChecklistLine}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div className="text-xs text-[#6B6559]">
              Peak months: {item.peakMonths.map((m) => MONTH_ABBR[m - 1]).join(', ')}
            </div>
            <button
              type="button"
              onClick={() => onOpenScanner(item)}
              className="h-12 px-6 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#0F5C31] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Scan {item.nameEn} with Camera
            </button>
          </div>
        </div>
      </div>

      {/* Adulteration Alert if applicable */}
      {item.sensoryGuide.adulterationAlert && (
        <div className="bg-[#FDF2F0] border border-[#F2C7C1] rounded-2xl p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#D63826] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#8E1E12]">
              Market Quality &amp; Adulteration Watch
            </h2>
            <p className="text-sm text-[#5C241D] leading-relaxed">
              {item.sensoryGuide.adulterationAlert}
            </p>
          </div>
        </div>
      )}

      {/* Sensory Breakdown: Camera Sees vs Hands Feel vs Nose/Sound */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#157A42]">
            <Eye className="w-4 h-4" />
            <h2 className="font-display text-lg font-semibold text-[#1A1916]">
              What Eyes &amp; Camera Check
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm text-[#4A463E] leading-relaxed">
            {item.sensoryGuide.visualChecks.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#157A42] font-mono text-xs mt-1">0{i + 1}</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#D98A04]">
            <Hand className="w-4 h-4" />
            <h2 className="font-display text-lg font-semibold text-[#1A1916]">
              What Only Hands Can Feel
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm text-[#4A463E] leading-relaxed">
            {item.sensoryGuide.touchChecks.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#D98A04] font-mono text-xs mt-1">0{i + 1}</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#1A1916]">
            <Wind className="w-4 h-4" />
            <h2 className="font-display text-lg font-semibold text-[#1A1916]">
              Aroma, Sound &amp; Storage
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm text-[#4A463E] leading-relaxed">
            {item.sensoryGuide.smellOrSoundChecks.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <div className="pt-3 border-t border-[#F0E9DA]">
            <p className="text-xs font-semibold text-[#6B6559] mb-1">Home Storage</p>
            <p className="text-xs text-[#4A463E] leading-relaxed">
              {item.sensoryGuide.storageTip}
            </p>
          </div>
        </div>
      </section>

      {/* Pakistani Varieties + Ripeness Stages + Red Flags */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#1A1916]">
            Pakistani Varieties &amp; Culinary Fit
          </h2>
          <div className="divide-y divide-[#F0E9DA]">
            {item.varieties.map((v) => (
              <div key={v.name} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                <h3 className="text-sm font-semibold text-[#1A1916]">{v.name}</h3>
                <p className="text-sm text-[#4A463E]">{v.visualTraits}</p>
                <p className="text-xs text-[#6B6559]">
                  Best for: <span className="text-[#1A1916] font-medium">{v.bestFor}</span> · Taste: {v.tasteProfile}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#1A1916]">
              Ripeness Guide
            </h2>
            <div className="divide-y divide-[#F0E9DA]">
              {item.sensoryGuide.ripenessStages.map((stage) => (
                <div key={stage.stage} className="py-3 first:pt-1 last:pb-1">
                  <p className="text-sm font-semibold text-[#157A42]">{stage.stage}</p>
                  <p className="text-xs text-[#6B6559] mt-0.5">{stage.look}</p>
                  <p className="text-sm text-[#4A463E] mt-1">{stage.useNote}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FAF6EE] border border-[#E5DEC9] rounded-2xl p-6 space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#D63826]">
              Leave These on the Cart
            </h2>
            <ul className="space-y-2 text-sm text-[#4A463E]">
              {item.sensoryGuide.redFlags.map((flag, idx) => (
                <li key={idx}>• {flag}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Ustad Tips for this produce */}
      <section className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#1A1916]">
              Mandi Ustad Tips for {item.nameEn}
            </h2>
            <p className="text-xs text-[#6B6559] mt-0.5">
              Curated traditional wisdom and shopper-contributed regional tricks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAddTip(item.id)}
            className="px-4 py-2 rounded-lg border border-[#157A42] text-[#157A42] text-xs font-semibold hover:bg-[#EAF5EE] transition-colors cursor-pointer"
          >
            + Suggest a Desi Tip
          </button>
        </div>

        {matchingTips.length === 0 ? (
          <p className="text-sm text-[#5C574D]">
            No regional tips added specifically for {item.nameEn} yet. Know a trick from your city mandi? Share it above.
          </p>
        ) : (
          <div className="divide-y divide-[#F0E9DA]">
            {matchingTips.map((tip) => (
              <div key={tip.tipId} className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-[#6B6559]">
                    {tip.verificationTier === 'curated_ustad' ? 'Curated Ustad' : 'Shopper Tip'}
                    {' · '}
                    {tip.city}
                    {' · '}
                    {tip.authorAlias}
                  </p>
                  <p className="text-sm font-medium text-[#1A1916]">
                    {getToneText(toneMode, tip.tipRomanUrdu, tip.tipEnglish)}
                  </p>
                  <p className="text-xs text-[#4A463E]">{tip.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onVoteTipHelpful(tip)}
                  className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DEC9] text-xs font-medium text-[#4A463E] hover:border-[#157A42] hover:text-[#157A42] transition-colors tabular-nums shrink-0 cursor-pointer"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Helpful ({tip.helpfulCount})
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

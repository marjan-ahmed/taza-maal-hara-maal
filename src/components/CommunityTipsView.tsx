import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flag, Plus, ThumbsUp, X } from 'lucide-react';
import { PRODUCE_CATALOG, getProduceById } from '../data/produceCatalog';
import { getToneText, submitCommunityTip } from '../lib/firebase';
import type { CommunityTip, TipSensoryCategory, ToneMode } from '../types/produce';

interface CommunityTipsViewProps {
  tips: CommunityTip[];
  toneMode: ToneMode;
  initialProduceId?: string;
  initialOpenModal?: boolean;
  onCloseModalFlag?: () => void;
  onVoteHelpful: (tip: CommunityTip) => void;
  onReportTip: (tip: CommunityTip) => void;
}

const CITIES = ['All Cities', 'Karachi', 'Lahore', 'Islamabad', 'Multan', 'Peshawar', 'Quetta', 'Rawalpindi'];

const SENSORY_LABELS: Record<TipSensoryCategory, string> = {
  visual: 'Visual Check',
  touch: 'Touch / Firmness',
  smell_sound: 'Smell / Sound',
  adulteration: 'Adulteration Watch',
  culinary: 'Cooking Fit',
};

export const CommunityTipsView: React.FC<CommunityTipsViewProps> = ({
  tips,
  toneMode,
  initialProduceId = 'tomato',
  initialOpenModal = false,
  onCloseModalFlag,
  onVoteHelpful,
  onReportTip,
}) => {
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [produceFilter, setProduceFilter] = useState('all');
  const [showForm, setShowForm] = useState(initialOpenModal);

  const [produceId, setProduceId] = useState(initialProduceId || 'tomato');
  const [sensoryCategory, setSensoryCategory] = useState<TipSensoryCategory>('touch');
  const [tipRomanUrdu, setTipRomanUrdu] = useState('');
  const [tipEnglish, setTipEnglish] = useState('');
  const [reason, setReason] = useState('');
  const [city, setCity] = useState('Karachi');
  const [authorAlias, setAuthorAlias] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const filteredTips = useMemo(() => {
    return tips.filter((t) => {
      if (t.reportCount >= 5) return false;
      if (cityFilter !== 'All Cities' && t.city.toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (produceFilter !== 'all' && t.produceId !== produceFilter) return false;
      return true;
    });
  }, [tips, cityFilter, produceFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);
    setSubmitting(true);

    try {
      await submitCommunityTip({
        produceId,
        sensoryCategory,
        tipRomanUrdu,
        tipEnglish,
        reason,
        city,
        authorAlias: authorAlias.trim() || 'Mandi Regular',
      });
      setTipRomanUrdu('');
      setTipEnglish('');
      setReason('');
      setSubmitSuccess(true);
      setShowForm(false);
      onCloseModalFlag?.();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save your tip.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16 pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#1A1916]">
            Ustad &amp; Regional Mandi Wisdom
          </h1>
          <p className="text-sm text-[#5C574D] max-w-2xl">
            Structured selection tricks from Karachi, Lahore, Multan, and Quetta markets. Curated tips are vetted separately from new shopper submissions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm(true);
            setSubmitSuccess(false);
          }}
          className="h-11 px-5 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#0F5C31] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Share Ustad Tip
        </button>
      </div>

      {submitSuccess && (
        <div className="p-4 rounded-xl bg-[#EAF5EE] border border-[#B7DEC6] text-sm text-[#0F5C31] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Shukriya! Your tip has been saved to the community knowledge feed.</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white border border-[#E5DEC9] rounded-2xl p-3">
        <select
          aria-label="Filter tips by produce"
          value={produceFilter}
          onChange={(e) => setProduceFilter(e.target.value)}
          className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#E5DEC9] text-sm text-[#1A1916]"
        >
          <option value="all">All Produce</option>
          {PRODUCE_CATALOG.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nameEn} ({p.nameRomanUrdu})
            </option>
          ))}
        </select>

        <select
          aria-label="Filter tips by city"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-10 px-3 rounded-lg bg-[#FAF6EE] border border-[#E5DEC9] text-sm text-[#1A1916]"
        >
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Tips List */}
      <div className="space-y-4">
        {filteredTips.length === 0 ? (
          <div className="bg-white border border-[#E5DEC9] rounded-2xl p-8 text-center space-y-2">
            <p className="font-display text-lg text-[#1A1916]">No tips match this filter yet</p>
            <p className="text-sm text-[#5C574D]">Be the first to share a regional selection tip for this item.</p>
          </div>
        ) : (
          filteredTips.map((tip) => {
            const item = getProduceById(tip.produceId);
            return (
              <article
                key={tip.tipId}
                className="bg-white border border-[#E5DEC9] rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6559]">
                  <span className="inline-flex flex-wrap items-baseline gap-1.5">
                    <strong className="text-[#1A1916] font-semibold">
                      {item ? `${item.nameEn} (${item.nameRomanUrdu})` : tip.produceId}
                    </strong>
                    {item && (
                      <span dir="rtl" lang="ur" className="font-urdu text-sm font-bold text-[#157A42]">
                        {item.nameUrdu}
                      </span>
                    )}
                    {' · '}
                    {SENSORY_LABELS[tip.sensoryCategory]}
                    {' · '}
                    {tip.city}
                  </span>
                  <span
                    className={
                      tip.verificationTier === 'curated_ustad'
                        ? 'font-semibold text-[#157A42]'
                        : 'text-[#6B6559]'
                    }
                  >
                    {tip.verificationTier === 'curated_ustad' ? 'Curated Ustad' : 'Shopper Contributed'}
                  </span>
                </div>

                <p className="text-base font-medium text-[#1A1916] leading-relaxed">
                  {getToneText(toneMode, tip.tipRomanUrdu, tip.tipEnglish)}
                </p>

                <p className="text-sm text-[#4A463E] leading-relaxed">
                  Why it works: {tip.reason}
                </p>

                <div className="pt-2 border-t border-[#F0E9DA] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#6B6559]">By {tip.authorAlias}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onVoteHelpful(tip)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5DEC9] text-xs font-medium text-[#4A463E] hover:border-[#157A42] hover:text-[#157A42] transition-colors tabular-nums cursor-pointer"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      Helpful ({tip.helpfulCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => onReportTip(tip)}
                      aria-label="Report inaccurate tip"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5DEC9] text-xs text-[#6B6559] hover:text-[#D63826] hover:border-[#F2C7C1] transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      Report
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Add Tip Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FAF6EE] border border-[#E5DEC9] rounded-t-3xl sm:rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-[#1A1916]">
                Share a Mandi Ustad Tip
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  onCloseModalFlag?.();
                }}
                aria-label="Close form"
                className="p-2 rounded-lg text-[#5C574D] hover:bg-[#EFE8D8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#4A463E]">Produce</label>
                  <select
                    value={produceId}
                    onChange={(e) => setProduceId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-white border border-[#DFD6C3] text-sm"
                  >
                    {PRODUCE_CATALOG.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameEn} ({p.nameRomanUrdu})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#4A463E]">Check Type</label>
                  <select
                    value={sensoryCategory}
                    onChange={(e) => setSensoryCategory(e.target.value as TipSensoryCategory)}
                    className="w-full h-10 px-3 rounded-lg bg-white border border-[#DFD6C3] text-sm"
                  >
                    {Object.entries(SENSORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#4A463E]">
                  Tip in Roman Urdu (min 8 chars)
                </label>
                <input
                  type="text"
                  required
                  minLength={8}
                  maxLength={240}
                  value={tipRomanUrdu}
                  onChange={(e) => setTipRomanUrdu(e.target.value)}
                  placeholder="e.g. Achhi bhindi choti, patli aur naram honi chahiye."
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#DFD6C3] text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#4A463E]">
                  Tip in English (min 8 chars)
                </label>
                <input
                  type="text"
                  required
                  minLength={8}
                  maxLength={240}
                  value={tipEnglish}
                  onChange={(e) => setTipEnglish(e.target.value)}
                  placeholder="e.g. Good bhindi should be small, slender, and crisp."
                  className="w-full h-10 px-3 rounded-lg bg-white border border-[#DFD6C3] text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[#4A463E]">
                  Why it works (practical reason)
                </label>
                <textarea
                  required
                  minLength={8}
                  maxLength={320}
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Larger mature pods develop tough woody fibers and hard seeds."
                  className="w-full p-3 rounded-lg bg-white border border-[#DFD6C3] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#4A463E]">City / Mandi</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-white border border-[#DFD6C3] text-sm"
                  >
                    {CITIES.filter((c) => c !== 'All Cities').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#4A463E]">Your Name / Alias</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={authorAlias}
                    onChange={(e) => setAuthorAlias(e.target.value)}
                    placeholder="e.g. Amna from Gulshan"
                    className="w-full h-10 px-3 rounded-lg bg-white border border-[#DFD6C3] text-sm"
                  />
                </div>
              </div>

              {submitError && (
                <p className="text-xs text-[#D63826]">{submitError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    onCloseModalFlag?.();
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#5C574D] hover:bg-[#EFE8D8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#0F5C31] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Submit Tip'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Bookmark, Camera, Check, History, Trash2 } from 'lucide-react';
import { getProduceById } from '../data/produceCatalog';
import type { ProduceItem, ScanRecord } from '../types/produce';

interface MandiChecklistViewProps {
  checklistIds: string[];
  checkedIds: string[];
  savedIds: string[];
  scanHistory: ScanRecord[];
  onToggleChecked: (id: string) => void;
  onRemoveFromChecklist: (id: string) => void;
  onToggleSave: (id: string) => void;
  onSelectProduce: (item: ProduceItem) => void;
  onOpenScanner: (item: ProduceItem) => void;
}

export const MandiChecklistView: React.FC<MandiChecklistViewProps> = ({
  checklistIds,
  checkedIds,
  savedIds,
  scanHistory,
  onToggleChecked,
  onRemoveFromChecklist,
  onToggleSave,
  onSelectProduce,
  onOpenScanner,
}) => {
  const checklistItems = checklistIds
    .map((id) => getProduceById(id))
    .filter((item): item is ProduceItem => Boolean(item));

  const savedItems = savedIds
    .map((id) => getProduceById(id))
    .filter((item): item is ProduceItem => Boolean(item));

  return (
    <div className="space-y-10 pb-16 pt-2">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-[#1A1916]">
          Mandi Pocket List &amp; Scans
        </h1>
        <p className="text-sm text-[#5C574D]">
          Your quick 1-line selection reminders for the market, saved produce guides, and recent camera inspections synced to Firestore.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Mandi Pocket Checklist */}
        <section className="lg:col-span-7 bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-[#1A1916]">
              Today’s Bazaar Checklist
            </h2>
            <span className="text-xs text-[#6B6559] tabular-nums">
              {checkedIds.filter((id) => checklistIds.includes(id)).length} / {checklistItems.length} picked
            </span>
          </div>

          {checklistItems.length === 0 ? (
            <p className="text-sm text-[#5C574D] py-4">
              Your mandi list is empty. Tap “+ List” on any fruit or vegetable to keep its 10-second selection cue handy here.
            </p>
          ) : (
            <div className="divide-y divide-[#F0E9DA]">
              {checklistItems.map((item) => {
                const isDone = checkedIds.includes(item.id);
                return (
                  <div key={item.id} className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleChecked(item.id)}
                        aria-label={isDone ? `Mark ${item.nameEn} unpicked` : `Mark ${item.nameEn} picked`}
                        className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isDone
                            ? 'bg-[#157A42] border-[#157A42] text-white'
                            : 'bg-white border-[#C9C0AC] hover:border-[#157A42]'
                        }`}
                      >
                        {isDone && <Check className="w-4 h-4" />}
                      </button>

                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectProduce(item)}
                          className={`text-left text-sm font-semibold cursor-pointer inline-flex flex-wrap items-baseline gap-2 ${
                            isDone ? 'line-through text-[#8A8375]' : 'text-[#1A1916] hover:text-[#157A42]'
                          }`}
                        >
                          <span>{item.nameEn} ({item.nameRomanUrdu})</span>
                          <span dir="rtl" lang="ur" className="font-urdu text-base text-[#157A42] font-bold">
                            {item.nameUrdu}
                          </span>
                        </button>
                        <p className="text-xs text-[#4A463E] mt-0.5 leading-relaxed">
                          {item.quickChecklistLine}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenScanner(item)}
                        aria-label={`Scan ${item.nameEn}`}
                        className="p-2 rounded-lg text-[#157A42] hover:bg-[#EAF5EE] transition-colors cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFromChecklist(item.id)}
                        aria-label={`Remove ${item.nameEn}`}
                        className="p-2 rounded-lg text-[#8A8375] hover:text-[#D63826] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Saved Produce & Scan History */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#B57400]" />
              <h2 className="font-display text-xl font-semibold text-[#1A1916]">
                Saved Produce ({savedItems.length})
              </h2>
            </div>

            {savedItems.length === 0 ? (
              <p className="text-sm text-[#5C574D]">
                Bookmark guides you refer to often for 1-tap access.
              </p>
            ) : (
              <div className="divide-y divide-[#F0E9DA]">
                {savedItems.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProduce(item)}
                      className="text-sm font-medium text-[#1A1916] hover:text-[#157A42] text-left cursor-pointer inline-flex flex-wrap items-baseline gap-2"
                    >
                      <span>{item.nameEn} · {item.nameRomanUrdu}</span>
                      <span dir="rtl" lang="ur" className="font-urdu text-base text-[#157A42] font-bold">
                        {item.nameUrdu}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSave(item.id)}
                      className="text-xs text-[#6B6559] hover:text-[#D63826] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#157A42]" />
              <h2 className="font-display text-xl font-semibold text-[#1A1916]">
                Recent Camera Inspections
              </h2>
            </div>

            {scanHistory.length === 0 ? (
              <p className="text-sm text-[#5C574D]">
                No scans logged yet. Open the Live Scanner to check tomatoes, mangoes, or bhindi.
              </p>
            ) : (
              <div className="divide-y divide-[#F0E9DA]">
                {scanHistory.slice(0, 6).map((scan) => (
                  <div key={scan.scanId} className="py-3 first:pt-1 last:pb-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1A1916]">
                        {scan.detectedProduceName}
                      </span>
                      <span className="text-xs font-mono text-[#6B6559] tabular-nums">
                        {scan.confidence}%
                      </span>
                    </div>
                    <p className="text-xs text-[#4A463E] line-clamp-2">{scan.visualSummary}</p>
                    <p className="text-xs text-[#6B6559]">
                      {scan.ripenessStage}
                      {scan.feedback !== 'none' ? ` · Marked ${scan.feedback}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

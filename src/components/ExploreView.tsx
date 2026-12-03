import React, { useMemo, useState } from 'react';
import { Bookmark, Camera, Check, Search } from 'lucide-react';
import { PRODUCE_CATALOG, isInPeakSeason } from '../data/produceCatalog';
import type { ProduceCategory, ProduceItem } from '../types/produce';
import { ProduceArtwork } from './ProduceArtwork';

interface ExploreViewProps {
  initialQuery?: string;
  initialSeasonalOnly?: boolean;
  savedIds: string[];
  checklistIds: string[];
  onToggleSave: (id: string) => void;
  onToggleChecklist: (id: string) => void;
  onSelectProduce: (item: ProduceItem) => void;
  onOpenScanner: (item: ProduceItem) => void;
}

type CategoryFilter = 'all' | ProduceCategory;

export const ExploreView: React.FC<ExploreViewProps> = ({
  initialQuery = '',
  initialSeasonalOnly = false,
  savedIds,
  checklistIds,
  onToggleSave,
  onToggleChecklist,
  onSelectProduce,
  onOpenScanner,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [seasonalOnly, setSeasonalOnly] = useState(initialSeasonalOnly);

  const currentMonth = new Date().getMonth() + 1;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCE_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (seasonalOnly && !isInPeakSeason(item, currentMonth)) return false;
      if (!q) return true;

      const haystack = [
        item.nameEn,
        item.nameRomanUrdu,
        item.nameUrdu,
        ...item.aliases,
        ...item.culinaryUses,
        ...item.varieties.map((v) => v.name),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [query, category, seasonalOnly, currentMonth]);

  return (
    <div className="space-y-6 pb-12 pt-2">
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1A1916]">
            Produce Field Guide
          </h1>
          <span dir="rtl" lang="ur" className="font-urdu text-xl text-[#157A42] font-bold">
            سبزی اور پھلوں کی پہچان
          </span>
        </div>
        <p className="text-sm sm:text-base text-[#5C574D] max-w-2xl">
          Search in English, Roman Urdu (aalu, pyaaz, tinde, tori, mirchi), Urdu Nastaliq, or dish (karahi, handi).
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-[#E5DEC9] rounded-2xl p-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B6559] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, variety, or dish..."
            className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#FAF6EE] border border-[#E5DEC9] text-sm text-[#1A1916] placeholder:text-[#8A8375] focus:outline-none focus:border-[#157A42]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F3EDE0] rounded-lg" role="group" aria-label="Produce category filter">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'vegetable', label: 'Vegetables' },
                { id: 'fruit', label: 'Fruits' },
                { id: 'aromatic', label: 'Aromatics' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === tab.id
                    ? 'bg-white text-[#1A1916] shadow-xs'
                    : 'text-[#5C574D] hover:text-[#1A1916]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSeasonalOnly((prev) => !prev)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              seasonalOnly
                ? 'bg-[#157A42] border-[#157A42] text-white'
                : 'bg-white border-[#E5DEC9] text-[#4A463E] hover:border-[#157A42]'
            }`}
          >
            {seasonalOnly ? 'Peak Season: On' : 'Peak Season Only'}
          </button>
        </div>
      </div>

      <p className="text-xs text-[#6B6559] tabular-nums">
        Showing {filtered.length} of {PRODUCE_CATALOG.length} Pakistani produce items
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5DEC9] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-xl text-[#1A1916]">Kuch nahi mila is naam se</p>
          <p className="text-sm text-[#5C574D]">
            Try searching in Roman Urdu (e.g. "karela", "tinde", "tori", "anaar") or reset filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
              setSeasonalOnly(false);
            }}
            className="px-4 py-2 rounded-lg bg-[#157A42] text-white text-xs font-medium cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const isSaved = savedIds.includes(item.id);
            const inList = checklistIds.includes(item.id);
            const inSeason = isInPeakSeason(item, currentMonth);

            return (
              <article
                key={item.id}
                className="bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduce(item)}
                  className="text-left focus:outline-none cursor-pointer"
                >
                  <ProduceArtwork item={item} className="aspect-[4/3] w-full" />
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduce(item)}
                        className="text-left font-display text-lg font-semibold text-[#1A1916] hover:text-[#157A42] transition-colors cursor-pointer"
                      >
                        {item.nameEn} · {item.nameRomanUrdu}
                      </button>
                      <span
                        dir="rtl"
                        lang="ur"
                        className="font-urdu text-lg font-bold text-[#157A42] shrink-0"
                      >
                        {item.nameUrdu}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B6559]">
                      {item.category === 'fruit' ? 'Fruit' : item.category === 'aromatic' ? 'Aromatic' : 'Vegetable'}
                      {' · '}
                      {inSeason ? 'In Peak Season' : 'Off-Peak / Storage'}
                      {' · '}
                      {item.culinaryUses[0]}
                    </p>
                    <p className="text-sm text-[#4A463E] line-clamp-2 leading-relaxed pt-1">
                      {item.quickChecklistLine}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F0E9DA] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenScanner(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#157A42] text-white text-xs font-medium hover:bg-[#0F5C31] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Scan
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleChecklist(item.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          inList
                            ? 'bg-[#EAF5EE] border-[#B7DEC6] text-[#157A42]'
                            : 'bg-white border-[#E5DEC9] text-[#4A463E] hover:border-[#157A42]'
                        }`}
                      >
                        {inList && <Check className="w-3.5 h-3.5" />}
                        {inList ? 'In List' : '+ List'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(item.id)}
                        aria-label={isSaved ? `Unsave ${item.nameEn}` : `Save ${item.nameEn}`}
                        className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-[#FDF4DC] border-[#EAD08B] text-[#B57400]'
                            : 'bg-white border-[#E5DEC9] text-[#6B6559] hover:text-[#1A1916]'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

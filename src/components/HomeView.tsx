import React, { useState } from 'react';
import { ArrowRight, Bookmark, Camera, Check, Search } from 'lucide-react';
import {
  BEOPARI_MASCOT_IMAGE,
  HERO_THELA_IMAGE,
  PRODUCE_CATALOG,
  isInPeakSeason,
} from '../data/produceCatalog';
import type { ProduceItem } from '../types/produce';
import { MandiCartStage } from './MandiCartStage';
import { ProduceArtwork } from './ProduceArtwork';

interface HomeViewProps {
  savedIds: string[];
  checklistIds: string[];
  onToggleSave: (id: string) => void;
  onToggleChecklist: (id: string) => void;
  onSelectProduce: (item: ProduceItem) => void;
  onOpenScanner: (produce?: ProduceItem) => void;
  onNavigateExplore: (query?: string, filter?: 'all' | 'seasonal') => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DISH_SHORTCUTS = [
  { label: 'Karahi & Bhuna', query: 'Karahi', subtitle: 'Desi tamatar, adrak, hari mirchi' },
  { label: 'Sabzi Handi', query: 'Handi', subtitle: 'Tinde, tori, gobhi, baingan, aalu' },
  { label: 'Biryani & Pulao', query: 'Biryani', subtitle: 'Crisp red pyaaz, kagzi leemu' },
  { label: 'Fruit Chaat', query: 'Chaat', subtitle: 'Amrood, kela, kala kulu seb, anaar' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  savedIds,
  checklistIds,
  onToggleSave,
  onToggleChecklist,
  onSelectProduce,
  onOpenScanner,
  onNavigateExplore,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [heroImgError, setHeroImgError] = useState(false);
  const [mascotImgError, setMascotImgError] = useState(false);

  const currentMonth = new Date().getMonth() + 1;
  const seasonalPicks = PRODUCE_CATALOG.filter((item) => isInPeakSeason(item, currentMonth)).slice(0, 6);
  const popularStaples = PRODUCE_CATALOG.slice(0, 6);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigateExplore(searchInput.trim(), 'all');
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-4">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-[#6B6559]">
                Sabzi Mandi Field Companion · {MONTH_NAMES[currentMonth - 1]} Harvest
              </p>
              <span
                dir="rtl"
                lang="ur"
                className="font-urdu text-lg sm:text-xl font-bold text-[#157A42] bg-[#EAF5EE] px-3 py-0.5 rounded-lg"
              >
                تازہ مال، ہرا مال
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#1A1916] leading-[1.08] max-w-2xl">
              Bhai, <span className="text-[#157A42]">maal check</span> kar ke lo.
            </h1>

            <p className="text-base sm:text-lg text-[#4A463E] leading-relaxed max-w-xl">
              Point your camera at{' '}
              <span dir="rtl" lang="ur" className="font-urdu text-lg text-[#D63826] font-bold px-1">
                ٹماٹر
              </span>
              ,{' '}
              <span dir="rtl" lang="ur" className="font-urdu text-lg text-[#157A42] font-bold px-1">
                بھنڈی
              </span>
              , or{' '}
              <span dir="rtl" lang="ur" className="font-urdu text-lg text-[#B57400] font-bold px-1">
                آم
              </span>{' '}
              for an honest visual check—and learn the exact touch, snap, and scent tests the camera cannot feel.
            </p>
          </div>

          {/* Search + Primary CTA */}
          <div className="space-y-4">
            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#6B6559] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search aalu, pyaaz, gobhi, tinde, tori, mirchi..."
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-[#DFD6C3] text-sm text-[#1A1916] placeholder:text-[#8A8375] focus:outline-none focus:border-[#157A42] focus:ring-2 focus:ring-[#157A42]/15"
                />
              </div>
              <button
                type="button"
                onClick={() => onOpenScanner()}
                className="h-12 px-6 rounded-xl bg-[#157A42] text-white text-sm font-semibold hover:bg-[#0F5C31] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Open Live Scanner
              </button>
            </form>

            {/* Chacha Beopari Editorial Note */}
            <div className="flex items-center gap-4 pt-2 border-t border-[#E6DFCF]">
              {!mascotImgError ? (
                <img
                  src={BEOPARI_MASCOT_IMAGE}
                  alt="Chacha Beopari editorial portrait"
                  referrerPolicy="no-referrer"
                  onError={() => setMascotImgError(true)}
                  className="w-14 h-14 rounded-full object-cover border border-[#DFD6C3] shrink-0 bg-[#F5EFE3]"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#EFE8D8] border border-[#DFD6C3] shrink-0 flex items-center justify-center font-display font-bold text-[#157A42]">
                  CB
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#1A1916] leading-snug">
                  “Beopari ki baat sun lo, baad mein rona mat — chamak pe nahi, wazan aur dandi pe bharosa karo.”
                </p>
                <p className="text-xs text-[#6B6559] mt-0.5 flex flex-wrap items-center gap-2">
                  <span>Chacha Maal-Daar · Mandi Selection Code</span>
                  <span dir="rtl" lang="ur" className="font-urdu text-sm text-[#157A42] font-bold">
                    چیک کر کے لو
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Hero Visual Panel */}
        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#E5DEC9] bg-[#F5EFE3] flex flex-col">
            {!heroImgError ? (
              <img
                src={HERO_THELA_IMAGE}
                alt="Traditional Pakistani sabzi mandi wooden pushcart filled with fresh tomatoes, mangoes, bhindi, and onions"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full lg:min-h-[340px] object-cover flex-1"
              />
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-center">
                <p className="font-display text-xl text-[#157A42]">Taza Maal Hara Maal</p>
              </div>
            )}
            <div className="px-4 py-3 bg-white border-t border-[#E5DEC9] flex items-center justify-between gap-4">
              <span className="text-xs text-[#5C574D]">
                {PRODUCE_CATALOG.length} Pakistani staples · Visual + Hands-on tests
              </span>
              <button
                type="button"
                onClick={() => onNavigateExplore('', 'all')}
                className="text-xs font-semibold text-[#157A42] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Browse All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Pakistani Sabzi Thela Stage */}
      <MandiCartStage
        onSelectProduce={onSelectProduce}
        onOpenScanner={onOpenScanner}
      />

      {/* Popular Everyday Staples */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A1916]">
              Daily Mandi Essentials ·{' '}
              <span dir="rtl" lang="ur" className="font-urdu text-2xl text-[#157A42]">
                روزانہ کی سبزی
              </span>
            </h2>
            <p className="text-sm text-[#5C574D] mt-1">
              Rozana ki sabzi aur phal — pehle seekho, phir thele pe jao.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateExplore('', 'all')}
            className="text-sm font-medium text-[#157A42] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all {PRODUCE_CATALOG.length} <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularStaples.map((item) => {
            const isSaved = savedIds.includes(item.id);
            const inList = checklistIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="group bg-white border border-[#E5DEC9] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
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
                      {isInPeakSeason(item, currentMonth) ? 'In Peak Season' : 'Off-Peak / Storage'}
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
                        aria-label={inList ? `Remove ${item.nameEn} from Mandi List` : `Add ${item.nameEn} to Mandi List`}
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
      </section>

      {/* Peak Season & Dish-First Pairing */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        <div className="lg:col-span-7 bg-white border border-[#E5DEC9] rounded-2xl p-6 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1A1916]">
                {MONTH_NAMES[currentMonth - 1]} Peak Harvest
              </h2>
              <p className="text-sm text-[#5C574D] mt-1">
                Produce currently at its sweetest and safest in Pakistani markets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateExplore('', 'seasonal')}
              className="text-xs font-semibold text-[#157A42] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              See seasonal guide
            </button>
          </div>

          <div className="divide-y divide-[#F0E9DA]">
            {seasonalPicks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduce(item)}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#FAF6EE]/60 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1A1916] flex flex-wrap items-baseline gap-2">
                    <span>{item.nameEn} · {item.nameRomanUrdu}</span>
                    <span dir="rtl" lang="ur" className="font-urdu text-base text-[#157A42] font-bold">
                      {item.nameUrdu}
                    </span>
                  </p>
                  <p className="text-xs text-[#5C574D] truncate mt-0.5">
                    {item.quickChecklistLine}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8A8375] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#F3EDE0] border border-[#E5DEC9] rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1A1916]">
              Cooking Something Tonight?
            </h2>
            <p className="text-sm text-[#5C574D] mt-1">
              Match produce grades to your dish before hitting the mandi.
            </p>
          </div>
          <div className="space-y-2.5">
            {DISH_SHORTCUTS.map((dish) => (
              <button
                key={dish.label}
                type="button"
                onClick={() => onNavigateExplore(dish.query, 'all')}
                className="w-full text-left p-3.5 rounded-xl bg-white border border-[#E5DEC9] hover:border-[#157A42] transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1A1916]">{dish.label}</p>
                  <p className="text-xs text-[#6B6559] mt-0.5">{dish.subtitle}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#157A42] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

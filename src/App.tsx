import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Camera, Home, ListChecks, MessageSquareQuote } from 'lucide-react';
import { CURATED_USTAD_TIPS, getProduceById } from './data/produceCatalog';
import {
  ensureDeviceWorkspace,
  getDeviceId,
  reportCommunityTip,
  saveDeviceWorkspacePatch,
  subscribeCommunityTips,
  subscribeScanHistory,
  voteTipHelpful,
} from './lib/firebase';
import type { CommunityTip, ProduceItem, ScanRecord, ToneMode } from './types/produce';
import { CommunityTipsView } from './components/CommunityTipsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreView } from './components/ExploreView';
import { HomeView } from './components/HomeView';
import { LiveScannerView } from './components/LiveScannerView';
import { MandiChecklistView } from './components/MandiChecklistView';
import { ProduceDetailView } from './components/ProduceDetailView';

type AppTab = 'home' | 'explore' | 'scanner' | 'tips' | 'checklist' | 'detail';

export default function App() {
  const [deviceId] = useState<string>(() => getDeviceId());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [previousTab, setPreviousTab] = useState<AppTab>('home');
  const [selectedProduce, setSelectedProduce] = useState<ProduceItem | undefined>(undefined);
  const [scannerTarget, setScannerTarget] = useState<ProduceItem | undefined>(undefined);

  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreSeasonalOnly, setExploreSeasonalOnly] = useState(false);
  const [tipModalProduceId, setTipModalProduceId] = useState<string | undefined>(undefined);
  const [openTipModalOnMount, setOpenTipModalOnMount] = useState(false);

  const toneMode: ToneMode = 'mixed';
  const [savedIds, setSavedIds] = useState<string[]>(['tomato', 'bhindi', 'mango']);
  const [checklistIds, setChecklistIds] = useState<string[]>(['tomato', 'onion', 'bhindi']);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [scanHistory, setScanHistory] = useState<ScanRecord[]>([]);
  const [firestoreTips, setFirestoreTips] = useState<CommunityTip[]>([]);
  const [curatedVoteOffsets, setCuratedVoteOffsets] = useState<Record<string, number>>({});

  useEffect(() => {
    let mounted = true;
    void ensureDeviceWorkspace(deviceId)
      .then((ws) => {
        if (!mounted) return;
        setSavedIds(ws.savedProduceIds);
        setChecklistIds(ws.checklistIds);
        setCheckedIds(ws.checkedIds);
      })
      .catch((err) => {
        console.error('Workspace init fallback to local defaults:', err);
      });

    const unsubScans = subscribeScanHistory(
      deviceId,
      (records) => {
        if (mounted) setScanHistory(records);
      },
      (err) => console.error('Scan history subscription error:', err)
    );

    const unsubTips = subscribeCommunityTips(
      (tips) => {
        if (mounted) setFirestoreTips(tips);
      },
      (err) => console.error('Community tips subscription error:', err)
    );

    return () => {
      mounted = false;
      unsubScans();
      unsubTips();
    };
  }, [deviceId]);

  const allTips = useMemo(() => {
    const adjustedCurated = CURATED_USTAD_TIPS.map((t) => ({
      ...t,
      helpfulCount: t.helpfulCount + (curatedVoteOffsets[t.tipId] || 0),
    }));
    return [...firestoreTips, ...adjustedCurated];
  }, [firestoreTips, curatedVoteOffsets]);

  const handleToggleSave = (id: string) => {
    const next = savedIds.includes(id)
      ? savedIds.filter((x) => x !== id)
      : [id, ...savedIds].slice(0, 40);
    setSavedIds(next);
    void saveDeviceWorkspacePatch(deviceId, { savedProduceIds: next }).catch(() => {});
  };

  const handleToggleChecklist = (id: string) => {
    const nextList = checklistIds.includes(id)
      ? checklistIds.filter((x) => x !== id)
      : [id, ...checklistIds].slice(0, 25);
    setChecklistIds(nextList);
    void saveDeviceWorkspacePatch(deviceId, { checklistIds: nextList }).catch(() => {});
  };

  const handleToggleChecked = (id: string) => {
    const nextChecked = checkedIds.includes(id)
      ? checkedIds.filter((x) => x !== id)
      : [...checkedIds, id].slice(0, 25);
    setCheckedIds(nextChecked);
    void saveDeviceWorkspacePatch(deviceId, { checkedIds: nextChecked }).catch(() => {});
  };

  const handleVoteTipHelpful = (tip: CommunityTip) => {
    if (tip.verificationTier === 'curated_ustad') {
      setCuratedVoteOffsets((prev) => ({
        ...prev,
        [tip.tipId]: (prev[tip.tipId] || 0) + 1,
      }));
      return;
    }
    void voteTipHelpful(tip.tipId, tip.helpfulCount).catch((err) => console.error(err));
  };

  const handleReportTip = (tip: CommunityTip) => {
    if (tip.verificationTier === 'curated_ustad') return;
    void reportCommunityTip(tip.tipId, tip.reportCount).catch((err) => console.error(err));
  };

  const openProduceDetail = (item: ProduceItem) => {
    setSelectedProduce(item);
    setActiveTab('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openScanner = (item?: ProduceItem) => {
    if (activeTab !== 'scanner') {
      setPreviousTab(activeTab);
    }
    setScannerTarget(item);
    setActiveTab('scanner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateExplore = (q = '', filter: 'all' | 'seasonal' = 'all') => {
    setExploreQuery(q);
    setExploreSeasonalOnly(filter === 'seasonal');
    setActiveTab('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinkClass = (tab: AppTab) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
      activeTab === tab
        ? 'text-[#157A42] border-b-2 border-[#157A42]'
        : 'text-[#4A463E] hover:text-[#1A1916]'
    }`;

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#FAF6EE] text-[#1A1916] flex flex-col">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="md:sticky md:top-0 z-30 bg-[#FAF6EE]/95 backdrop-blur-md border-b border-[#E5DEC9]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1A1916] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Taza Maal Hara Maal
            </button>

            <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
              <button type="button" onClick={() => setActiveTab('home')} className={navLinkClass('home')}>
                Home
              </button>
              <button type="button" onClick={() => navigateExplore('', 'all')} className={navLinkClass('explore')}>
                Explore
              </button>
              <button type="button" onClick={() => setActiveTab('tips')} className={navLinkClass('tips')}>
                Ustad Tips
              </button>
              <button type="button" onClick={() => setActiveTab('checklist')} className={navLinkClass('checklist')}>
                Mandi List
              </button>
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => openScanner()}
                className="px-4 py-2 rounded-lg bg-[#157A42] text-white text-xs sm:text-sm font-semibold hover:bg-[#0F5C31] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Scan Produce
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 pb-24 md:pb-12">
          {activeTab === 'home' && (
            <HomeView
              savedIds={savedIds}
              checklistIds={checklistIds}
              onToggleSave={handleToggleSave}
              onToggleChecklist={handleToggleChecklist}
              onSelectProduce={openProduceDetail}
              onOpenScanner={openScanner}
              onNavigateExplore={navigateExplore}
            />
          )}

          {activeTab === 'explore' && (
            <ExploreView
              key={`${exploreQuery}-${String(exploreSeasonalOnly)}`}
              initialQuery={exploreQuery}
              initialSeasonalOnly={exploreSeasonalOnly}
              savedIds={savedIds}
              checklistIds={checklistIds}
              onToggleSave={handleToggleSave}
              onToggleChecklist={handleToggleChecklist}
              onSelectProduce={openProduceDetail}
              onOpenScanner={openScanner}
            />
          )}

          {activeTab === 'detail' && (selectedProduce || getProduceById('tomato')) && (
            <ProduceDetailView
              item={selectedProduce || getProduceById('tomato')!}
              toneMode={toneMode}
              isSaved={savedIds.includes((selectedProduce || getProduceById('tomato')!).id)}
              inChecklist={checklistIds.includes((selectedProduce || getProduceById('tomato')!).id)}
              tips={allTips}
              onBack={() => setActiveTab('explore')}
              onToggleSave={handleToggleSave}
              onToggleChecklist={handleToggleChecklist}
              onOpenScanner={openScanner}
              onVoteTipHelpful={handleVoteTipHelpful}
              onOpenAddTip={(pid) => {
                setTipModalProduceId(pid);
                setOpenTipModalOnMount(true);
                setActiveTab('tips');
              }}
            />
          )}

          {activeTab === 'scanner' && (
            <LiveScannerView
              key={scannerTarget?.id || 'open'}
              deviceId={deviceId}
              initialProduce={scannerTarget}
              toneMode={toneMode}
              onOpenProduceGuide={openProduceDetail}
              onClose={() => setActiveTab(previousTab === 'scanner' ? 'home' : previousTab)}
            />
          )}

          {activeTab === 'tips' && (
            <CommunityTipsView
              key={`${tipModalProduceId || 'default'}-${String(openTipModalOnMount)}`}
              tips={allTips}
              toneMode={toneMode}
              initialProduceId={tipModalProduceId}
              initialOpenModal={openTipModalOnMount}
              onCloseModalFlag={() => setOpenTipModalOnMount(false)}
              onVoteHelpful={handleVoteTipHelpful}
              onReportTip={handleReportTip}
            />
          )}

          {activeTab === 'checklist' && (
            <MandiChecklistView
              checklistIds={checklistIds}
              checkedIds={checkedIds}
              savedIds={savedIds}
              scanHistory={scanHistory}
              onToggleChecked={handleToggleChecked}
              onRemoveFromChecklist={handleToggleChecklist}
              onToggleSave={handleToggleSave}
              onSelectProduce={openProduceDetail}
              onOpenScanner={openScanner}
            />
          )}
        </main>

        {/* Desktop Footer */}
        <footer className="hidden md:block border-t border-[#E5DEC9] bg-[#F3EDE0]/60">
          <div className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between text-xs text-[#5C574D]">
            <span>Taza Maal Hara Maal · Built by Team Khasara Claude</span>
            <span>Camera frames are inspected transiently and never retained.</span>
          </div>
        </footer>

        {/* Mobile Thumb-Zone Bottom Navigation (<= 15% sticky height cap) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF6EE]/95 backdrop-blur-md border-t border-[#E5DEC9] pb-safe"
        >
          <div className="grid grid-cols-5 h-16 items-center">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex flex-col items-center justify-center h-full cursor-pointer ${
                activeTab === 'home' ? 'text-[#157A42]' : 'text-[#5C574D]'
              }`}
            >
              <Home className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-1">Home</span>
            </button>

            <button
              type="button"
              onClick={() => navigateExplore('', 'all')}
              className={`flex flex-col items-center justify-center h-full cursor-pointer ${
                activeTab === 'explore' || activeTab === 'detail' ? 'text-[#157A42]' : 'text-[#5C574D]'
              }`}
            >
              <BookOpen className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-1">Explore</span>
            </button>

            <button
              type="button"
              onClick={() => openScanner()}
              className={`flex flex-col items-center justify-center h-full cursor-pointer ${
                activeTab === 'scanner' ? 'text-[#157A42]' : 'text-[#1A1916]'
              }`}
            >
              <span className="w-10 h-10 rounded-full bg-[#157A42] text-white flex items-center justify-center shadow-sm">
                <Camera className="w-5 h-5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('tips')}
              className={`flex flex-col items-center justify-center h-full cursor-pointer ${
                activeTab === 'tips' ? 'text-[#157A42]' : 'text-[#5C574D]'
              }`}
            >
              <MessageSquareQuote className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-1">Tips</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('checklist')}
              className={`flex flex-col items-center justify-center h-full cursor-pointer ${
                activeTab === 'checklist' ? 'text-[#157A42]' : 'text-[#5C574D]'
              }`}
            >
              <ListChecks className="w-5 h-5" />
              <span className="text-[10px] font-medium mt-1">List</span>
            </button>
          </div>
        </nav>
      </div>
    </ErrorBoundary>
  );
}

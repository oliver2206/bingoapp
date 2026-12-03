import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { BingoCard, CardEvaluation, CardFilter, WinPattern } from './types/bingo';
import { evaluateCard, generateRandomGrid, getCardSerial } from './utils/bingoEngine';
import { playCallTone, playUnmarkTone, playWinFanfare } from './utils/soundFx';
import { AdminPanel } from './components/AdminPanel';
import { AdminLogin } from './components/AdminLogin';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { PlayerCardsView } from './components/PlayerCardsView';
import { CardEditorModal } from './components/CardEditorModal';
import { RulesModal } from './components/RulesModal';
import { WinnerPopupModal } from './components/WinnerPopupModal';
import { ThreeToGoPopupModal } from './components/ThreeToGoPopupModal';
import { PdfImportModal } from './components/PdfImportModal';

const UI_PREFS_KEY = 'bingo_ui_prefs_v1';

type ActiveSection = 'cards' | 'admin';

interface PublicGameState {
  cards?: BingoCard[];
  calledNumbers?: number[];
  winPattern?: WinPattern;
  cardsVersion?: number;
}

// How often viewers check for newly called numbers (ms)
const POLL_INTERVAL_MS = 3000;

function getInitialSection(): ActiveSection {
  if (typeof window !== 'undefined' && window.location.hash === '#admin') {
    return 'admin';
  }
  return 'cards';
}

function loadUiPrefs(): { soundEnabled: boolean; pinnedIds: string[] } {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { soundEnabled?: boolean; pinnedIds?: string[] };
      return {
        soundEnabled: parsed.soundEnabled ?? true,
        pinnedIds: Array.isArray(parsed.pinnedIds) ? parsed.pinnedIds : [],
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { soundEnabled: true, pinnedIds: [] };
}

export default function App() {
  const initialPrefs = useMemo(() => loadUiPrefs(), []);

  const [activeSection, setActiveSection] = useState<ActiveSection>(getInitialSection);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string>('admin');

  const [cards, setCards] = useState<BingoCard[]>([]);
  const [isLoadingState, setIsLoadingState] = useState<boolean>(true);
  const [calledNumbers, setCalledNumbers] = useState<number[]>([]);
  const [winPattern, setWinPattern] = useState<WinPattern>('standard');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialPrefs.soundEnabled);
  const [pinnedIds, setPinnedIds] = useState<string[]>(initialPrefs.pinnedIds);
  const [filter, setFilter] = useState<CardFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editorState, setEditorState] = useState<{
    open: boolean;
    card: BingoCard | null;
  }>({ open: false, card: null });
  const [rulesOpen, setRulesOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [pdfImportOpen, setPdfImportOpen] = useState(false);
  const [winnerPopupOpen, setWinnerPopupOpen] = useState(false);
  const [threeToGoPopupOpen, setThreeToGoPopupOpen] = useState(false);
  const hasHydratedRef = useRef(false);
  const cardsVersionRef = useRef<number | null>(null);

  const isAdminLoggedIn = adminToken !== null;

  const applyServerState = useCallback((next: PublicGameState) => {
    if (Array.isArray(next.cards)) {
      setCards(next.cards);
      cardsVersionRef.current =
        typeof next.cardsVersion === 'number' ? next.cardsVersion : null;
    }
    if (Array.isArray(next.calledNumbers)) {
      setCalledNumbers(next.calledNumbers);
    }
    if (next.winPattern) {
      setWinPattern(next.winPattern);
    }
    hasHydratedRef.current = true;
    setIsLoadingState(false);
  }, []);

  // Sync URL hash for Home (#cards) vs Admin (#admin)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const targetHash = activeSection === 'admin' ? '#admin' : '#cards';
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    }
  }, [activeSection]);

  // Persist local player UI preferences (pinned cards, sound toggle)
  useEffect(() => {
    try {
      localStorage.setItem(
        UI_PREFS_KEY,
        JSON.stringify({ soundEnabled, pinnedIds })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [soundEnabled, pinnedIds]);

  // Live updates via polling (works on serverless hosts like Vercel, unlike SSE).
  // /api/calls is tiny; the full card list is only re-downloaded when it changed.
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const loadFullState = async () => {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as PublicGameState;
      if (active) applyServerState(data);
    };

    const tick = async () => {
      if (!active) return;
      if (document.visibilityState === 'visible') {
        try {
          if (!hasHydratedRef.current) {
            await loadFullState();
          } else {
            const res = await fetch('/api/calls', { cache: 'no-store' });
            if (res.ok) {
              const data = (await res.json()) as PublicGameState;
              if (data.cardsVersion !== cardsVersionRef.current) {
                await loadFullState();
              } else if (active) {
                applyServerState(data);
              }
            }
          }
        } catch {
          // Ignore transient network errors; next tick retries
        }
      }
      if (active) timer = setTimeout(tick, POLL_INTERVAL_MS);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (timer) clearTimeout(timer);
        void tick();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    void tick();

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (timer) clearTimeout(timer);
    };
  }, [applyServerState]);

  const adminMutation = useCallback(
    async (url: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown) => {
      if (!adminToken) return null;
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      if (res.status === 401) {
        setAdminToken(null);
        setActiveSection('admin');
        return null;
      }

      if (!res.ok) return null;
      const updated = (await res.json()) as PublicGameState;
      applyServerState(updated);
      return updated;
    },
    [adminToken, applyServerState]
  );

  const calledSet = useMemo(() => new Set(calledNumbers), [calledNumbers]);
  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);
  const lastCalled = calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null;

  // Automatic real-time evaluation of all cards
  const evaluationsById = useMemo(() => {
    const map = new Map<string, CardEvaluation>();
    for (const card of cards) {
      map.set(card.id, evaluateCard(card, calledSet, winPattern));
    }
    return map;
  }, [cards, calledSet, winPattern]);

  const { winners, oneAwayCards, threeToGoCards, sortedCards } = useMemo(() => {
    const winList: { card: BingoCard; evaluation: CardEvaluation }[] = [];
    const nearList: { card: BingoCard; evaluation: CardEvaluation }[] = [];
    const threeList: { card: BingoCard; evaluation: CardEvaluation }[] = [];

    for (const card of cards) {
      const ev = evaluationsById.get(card.id)!;
      if (ev.isWinner) {
        winList.push({ card, evaluation: ev });
      } else if (ev.bestRemaining === 1) {
        nearList.push({ card, evaluation: ev });
      } else if (ev.bestRemaining === 3) {
        threeList.push({ card, evaluation: ev });
      }
    }

    const sorted = [...cards].sort((a, b) => {
      const evA = evaluationsById.get(a.id)!;
      const evB = evaluationsById.get(b.id)!;
      if (evA.isWinner !== evB.isWinner) return evA.isWinner ? -1 : 1;
      const pinA = pinnedSet.has(a.id);
      const pinB = pinnedSet.has(b.id);
      if (pinA !== pinB) return pinA ? -1 : 1;
      if (evA.bestRemaining !== evB.bestRemaining) return evA.bestRemaining - evB.bestRemaining;
      return evB.matchedCount - evA.matchedCount;
    });

    return {
      winners: winList,
      oneAwayCards: nearList,
      threeToGoCards: threeList,
      sortedCards: sorted,
    };
  }, [cards, evaluationsById, pinnedSet]);

  const filteredCards = useMemo(() => {
    let base = sortedCards;

    if (filter === 'winners') {
      base = base.filter((c) => evaluationsById.get(c.id)?.isWinner);
    } else if (filter === 'one_away') {
      base = base.filter((c) => {
        const ev = evaluationsById.get(c.id);
        return ev && !ev.isWinner && ev.bestRemaining === 1;
      });
    } else if (filter === 'three_to_go') {
      base = base.filter((c) => {
        const ev = evaluationsById.get(c.id);
        return ev && !ev.isWinner && ev.bestRemaining === 3;
      });
    } else if (filter === 'pinned') {
      base = base.filter((c) => pinnedSet.has(c.id));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          getCardSerial(c).toLowerCase().includes(q)
      );
    }

    return base;
  }, [filter, searchQuery, sortedCards, evaluationsById, pinnedSet]);

  // Play celebratory fanfare and pop up winner modal when a new winner appears
  const prevWinnerIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const currentIds = new Set(winners.map((w) => w.card.id));

    if (winners.length === 0) {
      setWinnerPopupOpen(false);
      prevWinnerIdsRef.current = currentIds;
      return;
    }

    let hasNewWinner = false;
    for (const id of currentIds) {
      if (!prevWinnerIdsRef.current.has(id)) {
        hasNewWinner = true;
        break;
      }
    }

    if (hasNewWinner && hasHydratedRef.current) {
      playWinFanfare(soundEnabled);
      setThreeToGoPopupOpen(false);
      setWinnerPopupOpen(true);
    }

    prevWinnerIdsRef.current = currentIds;
  }, [winners, soundEnabled]);

  // Automatically pop up 3-to-go modal when new cards reach 3 to go (and no winner yet)
  const prevThreeToGoIdsRef = useRef<Set<string>>(new Set());
  const threeToGoSyncedOnceRef = useRef(false);
  useEffect(() => {
    const currentIds = new Set(threeToGoCards.map((entry) => entry.card.id));

    if (!hasHydratedRef.current) {
      return;
    }

    if (!threeToGoSyncedOnceRef.current) {
      threeToGoSyncedOnceRef.current = true;
      prevThreeToGoIdsRef.current = currentIds;
      return;
    }

    if (threeToGoCards.length === 0 || winners.length > 0 || calledNumbers.length === 0) {
      setThreeToGoPopupOpen(false);
      prevThreeToGoIdsRef.current = currentIds;
      return;
    }

    let hasNewThreeToGo = false;
    for (const id of currentIds) {
      if (!prevThreeToGoIdsRef.current.has(id)) {
        hasNewThreeToGo = true;
        break;
      }
    }

    if (hasNewThreeToGo) {
      setThreeToGoPopupOpen(true);
    }

    prevThreeToGoIdsRef.current = currentIds;
  }, [threeToGoCards, winners.length, calledNumbers.length]);

  const handleLoginSuccess = (token: string, username: string) => {
    setAdminToken(token);
    setAdminUsername(username);
    setActiveSection('admin');
  };

  const handleLogout = () => {
    setAdminToken(null);
    setPasswordModalOpen(false);
    setEditorState({ open: false, card: null });
  };

  const handleToggleNumber = (num: number) => {
    if (!isAdminLoggedIn) return;
    if (calledSet.has(num)) {
      playUnmarkTone(soundEnabled);
    } else {
      playCallTone(soundEnabled);
    }
    void adminMutation('/api/call/toggle', 'POST', { num });
  };

  const handleDrawRandom = () => {
    if (!isAdminLoggedIn) return;
    playCallTone(soundEnabled);
    void adminMutation('/api/call/draw', 'POST');
  };

  const handleUndoLast = () => {
    if (!isAdminLoggedIn || calledNumbers.length === 0) return;
    playUnmarkTone(soundEnabled);
    void adminMutation('/api/call/undo', 'POST');
  };

  const handleClearAll = () => {
    if (!isAdminLoggedIn) return;
    playUnmarkTone(soundEnabled);
    void adminMutation('/api/call/clear', 'POST');
  };

  const handleWinPatternChange = (pattern: WinPattern) => {
    if (!isAdminLoggedIn) return;
    void adminMutation('/api/pattern', 'POST', { winPattern: pattern });
  };

  const handleSaveCard = async (
    name: string,
    grid: (number | null)[][],
    existingId?: string,
    serial?: string
  ) => {
    if (!isAdminLoggedIn) return;
    if (existingId) {
      await adminMutation(`/api/cards/${encodeURIComponent(existingId)}`, 'PUT', {
        name,
        serial,
        grid,
      });
    } else {
      await adminMutation('/api/cards', 'POST', { name, serial, grid });
    }
    setEditorState({ open: false, card: null });
  };

  const handleAddQuickRandomCard = () => {
    if (!isAdminLoggedIn) return;
    const nextNum = cards.length + 1;
    void adminMutation('/api/cards', 'POST', {
      name: `Card #${String(nextNum).padStart(4, '0')}`,
      grid: generateRandomGrid(),
    });
  };

  const handleAddBulkCards = (count: number) => {
    if (!isAdminLoggedIn) return;
    void adminMutation('/api/cards/bulk', 'POST', { mode: 'append', count });
  };

  const handleSetDeckSize = (count: number) => {
    if (!isAdminLoggedIn) return;
    setFilter('all');
    setSearchQuery('');
    void adminMutation('/api/cards/bulk', 'POST', { mode: 'replace', count });
  };

  const handleResetStarterCards = () => {
    if (!isAdminLoggedIn) return;
    setFilter('all');
    setSearchQuery('');
    void adminMutation('/api/cards/reset-starter', 'POST');
  };

  const handleImportPdfCards = async (
    importedCards: BingoCard[],
    mode: 'replace' | 'append'
  ) => {
    if (!isAdminLoggedIn) return;
    const result = await adminMutation('/api/cards/import', 'POST', {
      mode,
      cards: importedCards.map((c) => ({
        name: c.name,
        serial: c.serial,
        grid: c.grid,
      })),
    });
    if (!result) {
      throw new Error('Import failed');
    }
    setFilter('all');
    setSearchQuery('');
  };

  const handleRandomizeCard = (cardId: string) => {
    if (!isAdminLoggedIn) return;
    void adminMutation(`/api/cards/${encodeURIComponent(cardId)}/randomize`, 'POST');
  };

  const handleDuplicateCard = (card: BingoCard) => {
    if (!isAdminLoggedIn) return;
    void adminMutation(`/api/cards/${encodeURIComponent(card.id)}/duplicate`, 'POST');
  };

  const handleDeleteCard = (cardId: string) => {
    if (!isAdminLoggedIn) return;
    setPinnedIds((prev) => prev.filter((id) => id !== cardId));
    void adminMutation(`/api/cards/${encodeURIComponent(cardId)}`, 'DELETE');
  };

  const handleDeleteAllCards = () => {
    if (!isAdminLoggedIn) return;
    setPinnedIds([]);
    setFilter('all');
    setSearchQuery('');
    void adminMutation('/api/cards', 'DELETE');
  };

  const handleTogglePin = (cardId: string) => {
    setPinnedIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f5f2] text-stone-900">
      {/* 3-Zone Top Bar */}
      <header className="print:hidden bg-white border-b border-stone-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#cards"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('cards');
              setFilter('all');
            }}
            className="font-display text-xl font-extrabold tracking-tight text-[#0F5132] whitespace-nowrap shrink-0"
          >
            Bingo Card Checker
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
          >
            <button
              type="button"
              onClick={() => {
                setActiveSection('cards');
                setFilter('all');
              }}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'cards' && filter !== 'winners'
                  ? 'border-[#0F5132] text-stone-900 font-semibold'
                  : 'border-transparent hover:text-stone-900'
              }`}
            >
              Home Cards ({cards.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('cards');
                setFilter('winners');
              }}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'cards' && filter === 'winners'
                  ? 'border-[#0F5132] text-stone-900 font-semibold'
                  : 'border-transparent hover:text-stone-900'
              }`}
            >
              Winners ({winners.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('admin')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'admin'
                  ? 'border-[#0F5132] text-stone-900 font-semibold'
                  : 'border-transparent hover:text-stone-900'
              }`}
            >
              {isAdminLoggedIn ? 'Admin Panel' : 'Admin Login'}
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="py-1 border-b-2 border-transparent hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How It Works
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            {isAdminLoggedIn ? (
              <button
                type="button"
                onClick={() => setEditorState({ open: true, card: null })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Card</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection('admin')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-5 print:p-0 print:max-w-none space-y-5">
        {/* Mobile Section Switcher */}
        <div className="print:hidden flex md:hidden items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveSection('cards')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeSection === 'cards' ? 'bg-white text-[#0F5132] shadow-xs' : 'text-stone-600'
            }`}
          >
            Home Cards ({cards.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('admin')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeSection === 'admin' ? 'bg-white text-[#0F5132] shadow-xs' : 'text-stone-600'
            }`}
          >
            {isAdminLoggedIn ? 'Admin Panel (1–75)' : 'Admin Login'}
          </button>
        </div>

        {activeSection === 'admin' ? (
          isAdminLoggedIn ? (
            <AdminPanel
              cards={cards}
              filteredCards={filteredCards}
              evaluationsById={evaluationsById}
              winners={winners}
              oneAwayCards={oneAwayCards}
              threeToGoCards={threeToGoCards}
              calledNumbers={calledNumbers}
              calledSet={calledSet}
              lastCalled={lastCalled}
              winPattern={winPattern}
              soundEnabled={soundEnabled}
              filter={filter}
              searchQuery={searchQuery}
              pinnedSet={pinnedSet}
              onSearchChange={setSearchQuery}
              onFilterChange={setFilter}
              onWinPatternChange={handleWinPatternChange}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              onToggleNumber={handleToggleNumber}
              onDrawRandom={handleDrawRandom}
              onUndoLast={handleUndoLast}
              onClearAll={handleClearAll}
              onAddQuickRandomCard={handleAddQuickRandomCard}
              onAddBulkCards={handleAddBulkCards}
              onSetDeckSize={handleSetDeckSize}
              onResetStarterCards={handleResetStarterCards}
              onOpenNewCardModal={() => setEditorState({ open: true, card: null })}
              onOpenPdfImport={() => setPdfImportOpen(true)}
              onEditCard={(c) => setEditorState({ open: true, card: c })}
              onRandomizeCard={handleRandomizeCard}
              onDuplicateCard={handleDuplicateCard}
              onDeleteCard={handleDeleteCard}
              onDeleteAllCards={handleDeleteAllCards}
              onTogglePin={handleTogglePin}
              onOpenPasswordSettings={() => setPasswordModalOpen(true)}
              onLogout={handleLogout}
            />
          ) : (
            <AdminLogin
              onLoginSuccess={handleLoginSuccess}
              onBackToCards={() => setActiveSection('cards')}
            />
          )
        ) : isLoadingState && cards.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-12 text-center">
            <p className="font-display text-base font-bold text-stone-900">
              Loading Bingo cards...
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Syncing live deck and called numbers from the server.
            </p>
          </div>
        ) : (
          <PlayerCardsView
            cards={cards}
            filteredCards={filteredCards}
            evaluationsById={evaluationsById}
            winners={winners}
            oneAwayCards={oneAwayCards}
            threeToGoCards={threeToGoCards}
            calledNumbers={calledNumbers}
            calledSet={calledSet}
            lastCalled={lastCalled}
            winPattern={winPattern}
            filter={filter}
            searchQuery={searchQuery}
            pinnedSet={pinnedSet}
            onSearchChange={setSearchQuery}
            onFilterChange={setFilter}
            onTogglePin={handleTogglePin}
            onGoToAdmin={() => setActiveSection('admin')}
          />
        )}
      </main>

      {editorState.open && isAdminLoggedIn && (
        <CardEditorModal
          initialCard={editorState.card}
          defaultNewName={`Card #${String(cards.length + 1).padStart(4, '0')}`}
          onSave={handleSaveCard}
          onClose={() => setEditorState({ open: false, card: null })}
        />
      )}

      {passwordModalOpen && isAdminLoggedIn && adminToken && (
        <ChangePasswordModal
          currentUsername={adminUsername}
          adminToken={adminToken}
          onUpdated={(newToken, newUsername) => {
            setAdminToken(newToken);
            setAdminUsername(newUsername);
            setPasswordModalOpen(false);
          }}
          onClose={() => setPasswordModalOpen(false)}
        />
      )}

      {rulesOpen && <RulesModal onClose={() => setRulesOpen(false)} />}

      {winnerPopupOpen && winners.length > 0 && (
        <WinnerPopupModal
          winners={winners}
          calledSet={calledSet}
          lastCalled={lastCalled}
          isAdminLoggedIn={isAdminLoggedIn}
          onViewWinners={() => {
            setFilter('winners');
            setWinnerPopupOpen(false);
          }}
          onStartNewRound={() => {
            handleClearAll();
            setWinnerPopupOpen(false);
          }}
          onClose={() => setWinnerPopupOpen(false)}
        />
      )}

      {threeToGoPopupOpen && winners.length === 0 && threeToGoCards.length > 0 && (
        <ThreeToGoPopupModal
          threeToGoCards={threeToGoCards}
          calledSet={calledSet}
          lastCalled={lastCalled}
          winPattern={winPattern}
          onViewThreeToGo={() => {
            setFilter('three_to_go');
            setThreeToGoPopupOpen(false);
          }}
          onClose={() => setThreeToGoPopupOpen(false)}
        />
      )}

      {pdfImportOpen && isAdminLoggedIn && (
        <PdfImportModal
          currentDeckCount={cards.length}
          onImportCards={handleImportPdfCards}
          onClose={() => setPdfImportOpen(false)}
        />
      )}
    </div>
  );
}

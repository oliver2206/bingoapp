import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Hand,
  KeyRound,
  Layers,
  LogOut,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Shuffle,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BingoCard, CardEvaluation, CardFilter, WinPattern } from '../types/bingo';
import { WIN_PATTERN_OPTIONS, formatBallLabel, getCardSerial } from '../utils/bingoEngine';
import { Flashboard } from './Flashboard';
import { BingoCardView } from './BingoCardView';
import { PatternMiniGrid } from './PatternMiniGrid';
import { PrintCardsView } from './PrintCardsView';

interface AdminPanelProps {
  cards: BingoCard[];
  filteredCards: BingoCard[];
  evaluationsById: Map<string, CardEvaluation>;
  winners: { card: BingoCard; evaluation: CardEvaluation }[];
  oneAwayCards: { card: BingoCard; evaluation: CardEvaluation }[];
  threeToGoCards: { card: BingoCard; evaluation: CardEvaluation }[];
  calledNumbers: number[];
  calledSet: Set<number>;
  lastCalled: number | null;
  winPattern: WinPattern;
  soundEnabled: boolean;
  filter: CardFilter;
  searchQuery: string;
  pinnedSet: Set<string>;
  onSearchChange: (q: string) => void;
  onFilterChange: (filter: CardFilter) => void;
  onWinPatternChange: (pattern: WinPattern) => void;
  onToggleSound: () => void;
  onToggleNumber: (num: number) => void;
  onDrawRandom: () => void;
  onUndoLast: () => void;
  onClearAll: () => void;
  onAddQuickRandomCard: () => void;
  onAddBulkCards: (count: number) => void;
  onSetDeckSize: (count: number) => void;
  onResetStarterCards: () => void;
  onOpenNewCardModal: () => void;
  onOpenPdfImport: () => void;
  onEditCard: (card: BingoCard) => void;
  onRandomizeCard: (cardId: string) => void;
  onDuplicateCard: (card: BingoCard) => void;
  onDeleteCard: (cardId: string) => void;
  onDeleteAllCards: () => void;
  onTogglePin: (cardId: string) => void;
  onOpenPasswordSettings: () => void;
  onLogout: () => void;
}

const ADMIN_PAGE_SIZE = 12;

export const AdminPanel: React.FC<AdminPanelProps> = ({
  cards,
  filteredCards,
  evaluationsById,
  winners,
  oneAwayCards,
  threeToGoCards,
  calledNumbers,
  calledSet,
  lastCalled,
  winPattern,
  soundEnabled,
  filter,
  searchQuery,
  pinnedSet,
  onSearchChange,
  onFilterChange,
  onWinPatternChange,
  onToggleSound,
  onToggleNumber,
  onDrawRandom,
  onUndoLast,
  onClearAll,
  onAddQuickRandomCard,
  onAddBulkCards,
  onSetDeckSize,
  onResetStarterCards,
  onOpenNewCardModal,
  onOpenPdfImport,
  onEditCard,
  onRandomizeCard,
  onDuplicateCard,
  onDeleteCard,
  onDeleteAllCards,
  onTogglePin,
  onOpenPasswordSettings,
  onLogout,
}) => {
  const [adminTab, setAdminTab] = useState<'caller' | 'print'>('caller');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(filteredCards.length / ADMIN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [filter, searchQuery, cards.length]);

  const pageStart = (safePage - 1) * ADMIN_PAGE_SIZE;
  const visibleCards = filteredCards.slice(pageStart, pageStart + ADMIN_PAGE_SIZE);

  const activePatternMeta = WIN_PATTERN_OPTIONS.find((p) => p.id === winPattern)!;

  return (
    <div className="space-y-5">
      {/* Admin Panel Control Bar */}
      <section
        aria-label="Admin Panel Controls"
        className="print:hidden bg-white border border-stone-200 rounded-xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-stone-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-stone-900 leading-tight">
                Admin Panel
              </h1>
              <p className="text-xs text-stone-500 mt-0.5">
                Click any 1–75 box to call numbers, print Bingo cards, and monitor winners live
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
              <button
                type="button"
                onClick={() => setAdminTab('caller')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  adminTab === 'caller'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span>Caller & Checker</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('print')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  adminTab === 'print'
                    ? 'bg-[#0F5132] text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print Cards</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenPdfImport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload PDF</span>
            </button>

            <button
              type="button"
              onClick={onAddQuickRandomCard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+1 Random</span>
            </button>

            <button
              type="button"
              onClick={() => onAddBulkCards(50)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+50 Cards</span>
            </button>

            <button
              type="button"
              onClick={() => onAddBulkCards(500)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+500 Cards</span>
            </button>

            <button
              type="button"
              onClick={() => onSetDeckSize(6000)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Load 6,000 Cards</span>
            </button>

            {cards.length !== 6000 && (
              <button
                type="button"
                onClick={onResetStarterCards}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Reset to 6,000</span>
              </button>
            )}

            <button
              type="button"
              disabled={cards.length === 0}
              onClick={() => setConfirmDeleteAll(true)}
              title="Delete all Bingo cards"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete All</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
              )}
              <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPasswordSettings}
              title="Change admin username or password"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Login Settings</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {confirmDeleteAll && (
          <div
            role="alertdialog"
            aria-label="Confirm delete all Bingo cards"
            className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-xs sm:text-sm font-medium text-red-900">
              Delete all <strong className="font-mono-num">{cards.length.toLocaleString()}</strong> Bingo cards? You can load 6,000 cards or upload a PDF afterward.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-stone-700 border border-stone-200 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAllCards();
                  setConfirmDeleteAll(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer"
              >
                Yes, Delete All
              </button>
            </div>
          </div>
        )}

        {adminTab === 'caller' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-600 whitespace-nowrap">
                Win Pattern ({activePatternMeta.label}):
              </span>

              <div className="text-xs text-stone-500 font-mono-num">
                <span>{calledNumbers.length}/75 called</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{cards.length} cards</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className={winners.length > 0 ? 'text-emerald-700 font-bold' : ''}>
                  {winners.length} {winners.length === 1 ? 'winner' : 'winners'}
                </span>
              </div>
            </div>

            <div
              role="group"
              aria-label="Select Bingo win pattern"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5 p-1.5 bg-stone-100 rounded-xl"
            >
              {WIN_PATTERN_OPTIONS.map((opt) => {
                const active = winPattern === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onWinPatternChange(opt.id)}
                    title={opt.description}
                    className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#0F5132] shadow-xs ring-1 ring-[#0F5132]/20'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-white/60'
                    }`}
                  >
                    <PatternMiniGrid coords={opt.previewCoords} active={active} size="sm" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {adminTab === 'print' ? (
        <PrintCardsView
          cards={cards}
          pinnedSet={pinnedSet}
          onCreateRandomDeck={onSetDeckSize}
          onAppendRandomCards={onAddBulkCards}
          onEditCard={onEditCard}
        />
      ) : (
        <>

      {/* Automatic Winner / Near-Winner Banner */}
      {winners.length > 0 ? (
        <section
          aria-live="assertive"
          className="bg-emerald-700 text-white rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                BINGO! {winners.length === 1 ? 'Winner detected' : `${winners.length} winning cards`}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 mt-0.5 font-mono-num">
                {winners
                  .slice(0, 6)
                  .map(
                    ({ card, evaluation }) =>
                      `${card.name} [${getCardSerial(card)}] (${evaluation.winningLines
                        .map((l) => l.name)
                        .join(', ')})`
                  )
                  .join(' · ')}
                {winners.length > 6 ? ` · +${winners.length - 6} more` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-white text-emerald-800 hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Start New Round</span>
          </button>
        </section>
      ) : (
        <>
          {oneAwayCards.length > 0 && (
            <section
              aria-live="polite"
              className="bg-amber-50 border border-amber-300 rounded-xl px-5 py-3 flex items-center gap-3 text-amber-950"
            >
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <p className="text-xs sm:text-sm">
                <span className="font-bold">1 Away ({activePatternMeta.label}):</span>{' '}
                {oneAwayCards
                  .slice(0, 5)
                  .map(
                    ({ card, evaluation }) =>
                      `${card.name} needs ${evaluation.neededNumbers
                        .map((n) => formatBallLabel(n))
                        .join(' or ')}`
                  )
                  .join(' · ')}
                {oneAwayCards.length > 5 ? ` · +${oneAwayCards.length - 5} more cards` : ''}
              </p>
            </section>
          )}

          {threeToGoCards.length > 0 && (
            <section
              aria-live="polite"
              className="bg-sky-50 border border-sky-300 rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sky-950"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Hand className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
                <p className="text-xs sm:text-sm">
                  <span className="font-bold">Bingo is waving to win!</span>{' '}
                  <span className="font-mono-num">
                    ({threeToGoCards.length} {threeToGoCards.length === 1 ? 'card' : 'cards'} at 3 to go ·{' '}
                    {activePatternMeta.label})
                  </span>
                  {': '}
                  {threeToGoCards
                    .slice(0, 5)
                    .map(({ card }) => `${card.name} [${getCardSerial(card)}]`)
                    .join(' · ')}
                  {threeToGoCards.length > 5 ? ` · +${threeToGoCards.length - 5} more cards` : ''}
                </p>
              </div>
              {filter !== 'three_to_go' && (
                <button
                  type="button"
                  onClick={() => onFilterChange('three_to_go')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 text-white hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View 3 to Go
                </button>
              )}
            </section>
          )}
        </>
      )}

      {/* Admin 2-Column Workspace: Sticky 1-75 Clickable Box + Live Card Checker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-5">
          <Flashboard
            calledNumbers={calledNumbers}
            calledSet={calledSet}
            onToggleNumber={onToggleNumber}
            onDrawRandom={onDrawRandom}
            onUndoLast={onUndoLast}
            onClearAll={onClearAll}
          />
        </div>

        <section aria-label="Automatic Winner Checker Cards" className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-stone-900">
                Live Card Checker
              </h2>
              <p className="text-xs text-stone-500">
                Sorted by winners & closest to Bingo · Showing {filteredCards.length} matching cards
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-lg self-start">
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === 'all' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                All ({cards.length})
              </button>
              <button
                type="button"
                onClick={() => onFilterChange('winners')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === 'winners' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Winners ({winners.length})
              </button>
              <button
                type="button"
                onClick={() => onFilterChange('one_away')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === 'one_away' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                1 Away ({oneAwayCards.length})
              </button>
              <button
                type="button"
                onClick={() => onFilterChange('three_to_go')}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === 'three_to_go' ? 'bg-white text-sky-800 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                3 to Go ({threeToGoCards.length})
              </button>
            </div>
          </div>

          {/* Search bar for large decks */}
          {cards.length > 6 && (
            <div className="relative">
              <Search
                className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search card # or player name (e.g. 247)..."
                aria-label="Search Bingo cards"
                className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132]"
              />
            </div>
          )}

          {visibleCards.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <p className="font-display text-base font-bold text-stone-900">
                {searchQuery.trim()
                  ? `No cards match "${searchQuery}"`
                  : filter === 'winners'
                  ? 'No winning cards yet'
                  : filter === 'one_away'
                  ? 'No cards are 1 number away right now'
                  : filter === 'three_to_go'
                  ? 'No cards are at 3 to go right now'
                  : 'No Bingo cards added'}
              </p>
              <p className="text-xs text-stone-500 mt-1">
                {searchQuery.trim()
                  ? 'Clear your search query to view all cards.'
                  : filter !== 'all'
                  ? 'Keep clicking numbers 1–75 on the caller board or switch back to All.'
                  : 'Add your first Bingo card to start checking numbers automatically.'}
              </p>
              <div className="mt-4">
                {searchQuery.trim() ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    Clear Search
                  </button>
                ) : filter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => onFilterChange('all')}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    Show All Cards
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenNewCardModal}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors cursor-pointer"
                    >
                      Add Bingo Card
                    </button>
                    <button
                      type="button"
                      onClick={onOpenPdfImport}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      Upload PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetDeckSize(6000)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 transition-colors cursor-pointer"
                    >
                      Load 6,000 Cards
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleCards.map((card) => (
                  <BingoCardView
                    key={card.id}
                    card={card}
                    evaluation={evaluationsById.get(card.id)!}
                    calledSet={calledSet}
                    lastCalled={lastCalled}
                    onToggleNumber={onToggleNumber}
                    onEdit={onEditCard}
                    onRandomize={onRandomizeCard}
                    onDuplicate={onDuplicateCard}
                    onDelete={onDeleteCard}
                    canDelete
                    isPinned={pinnedSet.has(card.id)}
                    onTogglePin={onTogglePin}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="bg-white border border-stone-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs font-mono-num text-stone-600">
                    Showing {pageStart + 1}–{Math.min(pageStart + ADMIN_PAGE_SIZE, filteredCards.length)} of{' '}
                    {filteredCards.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage(1)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      First
                    </button>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <span className="px-2 text-xs font-mono-num text-stone-700">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage(totalPages)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Last
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
        </>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Grid3x3,
  Hand,
  Search,
  Trophy,
} from 'lucide-react';
import { BingoCard, CardEvaluation, CardFilter, WinPattern } from '../types/bingo';
import { WIN_PATTERN_OPTIONS, formatBallLabel, getCardSerial } from '../utils/bingoEngine';
import { BingoCardView } from './BingoCardView';
import { PatternMiniGrid } from './PatternMiniGrid';

interface PlayerCardsViewProps {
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
  filter: CardFilter;
  searchQuery: string;
  pinnedSet: Set<string>;
  onSearchChange: (q: string) => void;
  onFilterChange: (filter: CardFilter) => void;
  onTogglePin: (cardId: string) => void;
  onGoToAdmin: () => void;
}

export const PlayerCardsView: React.FC<PlayerCardsViewProps> = ({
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
  filter,
  searchQuery,
  pinnedSet,
  onSearchChange,
  onFilterChange,
  onTogglePin,
  onGoToAdmin,
}) => {
  const [compact, setCompact] = useState(cards.length >= 20);
  const [page, setPage] = useState(1);

  const pageSize = compact ? 40 : 24;
  const totalPages = Math.max(1, Math.ceil(filteredCards.length / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [filter, searchQuery, compact, cards.length]);

  useEffect(() => {
    if (cards.length >= 50) {
      setCompact(true);
    }
  }, [cards.length]);

  const pageStart = (safePage - 1) * pageSize;
  const visibleCards = filteredCards.slice(pageStart, pageStart + pageSize);

  const activePatternMeta = WIN_PATTERN_OPTIONS.find((p) => p.id === winPattern)!;
  const noop = () => {};

  return (
    <div className="space-y-5">
      {/* Called Numbers History Strip */}
      {calledNumbers.length > 0 && (
        <section
          aria-label="Called Numbers History"
          className="bg-white border border-stone-200 rounded-xl px-5 py-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs"
        >
          <span className="font-semibold text-stone-700 shrink-0">Called Numbers:</span>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-num">
            {[...calledNumbers]
              .reverse()
              .slice(0, 24)
              .map((num, idx) => (
                <span
                  key={`${num}-${idx}`}
                  className={idx === 0 ? 'font-bold text-[#0F5132]' : 'text-stone-600'}
                >
                  {formatBallLabel(num)}
                  {idx < Math.min(calledNumbers.length, 24) - 1 && (
                    <span className="text-stone-300 ml-2.5" aria-hidden="true">
                      ·
                    </span>
                  )}
                </span>
              ))}
          </div>
        </section>
      )}

      {/* Automatic Winner / Near-Winner Banner + Winning Card Preview */}
      {winners.length > 0 ? (
        <div className="space-y-4">
          <section
            aria-live="assertive"
            className="bg-emerald-700 text-white rounded-xl px-5 py-4 flex items-center gap-3.5 shadow-xs"
          >
            <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                BINGO! {winners.length === 1 ? 'Winning Card Detected' : `${winners.length} Winning Cards Detected`}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 mt-0.5 font-mono-num">
                {winners
                  .slice(0, 8)
                  .map(
                    ({ card, evaluation }) =>
                      `${card.name} [${getCardSerial(card)}] · ${evaluation.winningLines
                        .map((l) => l.name)
                        .join(', ')}`
                  )
                  .join('  |  ')}
                {winners.length > 8 ? `  |  +${winners.length - 8} more` : ''}
              </p>
            </div>
          </section>

          <section
            aria-label="Winning Card Preview"
            className="bg-white border-2 border-emerald-600/30 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-stone-900">
                Winning Card Preview
              </h3>
              <span className="text-xs font-mono-num font-semibold text-emerald-700">
                {winners.map(({ card }) => `${card.name} (${getCardSerial(card)})`).slice(0, 4).join(' · ')}
                {winners.length > 4 ? ` · +${winners.length - 4} more` : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {winners.slice(0, 3).map(({ card, evaluation }) => (
                <BingoCardView
                  key={`preview-${card.id}`}
                  card={card}
                  evaluation={evaluation}
                  calledSet={calledSet}
                  lastCalled={lastCalled}
                  onToggleNumber={noop}
                  onEdit={noop}
                  onRandomize={noop}
                  onDuplicate={noop}
                  onDelete={noop}
                  canDelete={false}
                  readOnly
                  isPinned={pinnedSet.has(card.id)}
                  onTogglePin={onTogglePin}
                />
              ))}
            </div>
          </section>
        </div>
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
                  .slice(0, 6)
                  .map(
                    ({ card, evaluation }) =>
                      `${card.name} needs ${evaluation.neededNumbers
                        .map((n) => formatBallLabel(n))
                        .join(' or ')}`
                  )
                  .join(' · ')}
                {oneAwayCards.length > 6 ? ` · +${oneAwayCards.length - 6} more` : ''}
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
                  {threeToGoCards.length > 5 ? ` · +${threeToGoCards.length - 5} more` : ''}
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

      {/* Filter, Search, and Grid Density Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              All ({cards.length})
            </button>
            <button
              type="button"
              onClick={() => onFilterChange('winners')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'winners' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Winners ({winners.length})
            </button>
            <button
              type="button"
              onClick={() => onFilterChange('one_away')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'one_away' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              1 Away ({oneAwayCards.length})
            </button>
            <button
              type="button"
              onClick={() => onFilterChange('three_to_go')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'three_to_go' ? 'bg-white text-sky-800 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              3 to Go ({threeToGoCards.length})
            </button>
            <button
              type="button"
              onClick={() => onFilterChange('pinned')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'pinned' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Pinned ({pinnedSet.size})
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setCompact(false)}
              title="Standard card size (24 per page)"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !compact ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Standard</span>
            </button>
            <button
              type="button"
              onClick={() => setCompact(true)}
              title="Compact multi-card grid (40 per page)"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                compact ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Grid3x3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Compact</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 text-xs text-stone-600 whitespace-nowrap">
            <PatternMiniGrid coords={activePatternMeta.previewCoords} active size="sm" />
            <span>
              Pattern: <strong className="text-stone-900">{activePatternMeta.label}</strong>
            </span>
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Find card #, serial (SN-0036), or name..."
              aria-label="Search Bingo cards"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132]"
            />
          </div>
        </div>
      </div>

      {/* Cards Grid */}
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
              : filter === 'pinned'
              ? 'No pinned cards yet'
              : 'No Bingo cards available'}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {filter === 'pinned'
              ? 'Click the bookmark icon on any card to pin your favorite cards to the top.'
              : filter === 'three_to_go'
              ? 'Cards with 3 numbers remaining to win will show "Bingo is waving to win!" here.'
              : 'Use the Admin Panel to click numbers 1–75 or manage up to 6,000 cards.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Clear Search
              </button>
            )}
            {filter !== 'all' && (
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Show All Cards
              </button>
            )}
            <button
              type="button"
              onClick={onGoToAdmin}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors cursor-pointer"
            >
              Go to Admin Panel
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            className={
              compact
                ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3'
                : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
            }
          >
            {visibleCards.map((card) => (
              <BingoCardView
                key={card.id}
                card={card}
                evaluation={evaluationsById.get(card.id)!}
                calledSet={calledSet}
                lastCalled={lastCalled}
                onToggleNumber={noop}
                onEdit={noop}
                onRandomize={noop}
                onDuplicate={noop}
                onDelete={noop}
                canDelete={false}
                readOnly
                compact={compact}
                isPinned={pinnedSet.has(card.id)}
                onTogglePin={onTogglePin}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="bg-white border border-stone-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs font-mono-num text-stone-600">
                Showing {pageStart + 1}–{Math.min(pageStart + pageSize, filteredCards.length)} of{' '}
                {filteredCards.length} cards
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
                <span className="px-2.5 text-xs font-mono-num font-semibold text-stone-800">
                  Page {safePage} of {totalPages}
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
    </div>
  );
};

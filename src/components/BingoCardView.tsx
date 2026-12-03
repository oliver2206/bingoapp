import React from 'react';
import { Bookmark, Check, Copy, Hand, Pencil, RefreshCw, Star, Trash2, Trophy } from 'lucide-react';
import { BingoCard, CardEvaluation } from '../types/bingo';
import { BINGO_LETTERS, cellKey, formatBallLabel, getCardSerial } from '../utils/bingoEngine';

interface BingoCardViewProps {
  card: BingoCard;
  evaluation: CardEvaluation;
  calledSet: Set<number>;
  lastCalled: number | null;
  onToggleNumber: (num: number) => void;
  onEdit: (card: BingoCard) => void;
  onRandomize: (cardId: string) => void;
  onDuplicate: (card: BingoCard) => void;
  onDelete: (cardId: string) => void;
  canDelete: boolean;
  readOnly?: boolean;
  compact?: boolean;
  isPinned?: boolean;
  onTogglePin?: (cardId: string) => void;
}

export const BingoCardView: React.FC<BingoCardViewProps> = ({
  card,
  evaluation,
  calledSet,
  lastCalled,
  onToggleNumber,
  onEdit,
  onRandomize,
  onDuplicate,
  onDelete,
  canDelete,
  readOnly = false,
  compact = false,
  isPinned = false,
  onTogglePin,
}) => {
  const { isWinner, winningLines, winningCellKeys, matchedCount, bestRemaining, neededNumbers } =
    evaluation;

  const serial = getCardSerial(card);
  const isOneAway = !isWinner && bestRemaining === 1;
  const isThreeToGo = !isWinner && bestRemaining === 3;

  return (
    <article
      aria-label={`${card.name} (${serial}) — ${
        isWinner
          ? `Winner (${winningLines.map((w) => w.name).join(', ')})`
          : isOneAway
          ? '1 number away from Bingo'
          : isThreeToGo
          ? '3 to go — Bingo is waving to win'
          : `${matchedCount} of 24 matched`
      }`}
      className={`rounded-xl bg-white transition-all duration-150 ${
        compact ? 'p-3' : 'p-4'
      } ${
        isWinner
          ? 'border-2 border-emerald-600 shadow-sm ring-4 ring-emerald-600/10'
          : isOneAway
          ? 'border-2 border-amber-500/80 shadow-xs'
          : isThreeToGo
          ? 'border-2 border-sky-500 shadow-xs'
          : isPinned
          ? 'border-2 border-[#0F5132]/50 shadow-xs'
          : 'border border-stone-200 shadow-xs'
      }`}
    >
      {/* Card Header */}
      <div className={compact ? 'mb-2' : 'mb-3'}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <h3
              className={`font-display font-bold text-stone-900 truncate ${
                compact ? 'text-sm' : 'text-base'
              }`}
            >
              {card.name}
            </h3>
            <span
              className={`font-mono-num text-[11px] shrink-0 ${
                isWinner ? 'text-emerald-700 font-semibold' : 'text-stone-400 font-medium'
              }`}
            >
              {serial}
            </span>
          </div>

          {/* Pin Button (available in Player View or Admin View) + Admin Actions */}
          <div className="flex items-center gap-1 shrink-0">
            {onTogglePin && (
              <button
                type="button"
                onClick={() => onTogglePin(card.id)}
                title={isPinned ? 'Unpin card' : 'Pin card to top'}
                aria-label={isPinned ? `Unpin ${card.name}` : `Pin ${card.name}`}
                aria-pressed={isPinned}
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132] ${
                  isPinned
                    ? 'bg-[#0F5132] text-white'
                    : 'text-stone-400 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} aria-hidden="true" />
              </button>
            )}

            {!readOnly && (
              <>
                <button
                  type="button"
                  onClick={() => onEdit(card)}
                  title="Edit card numbers, name, or serial"
                  aria-label={`Edit ${card.name}`}
                  className="h-7 px-2 rounded-lg inline-flex items-center gap-1 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132]"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRandomize(card.id)}
                  title="Generate new random numbers for this card"
                  aria-label={`Randomize ${card.name}`}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132]"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicate(card)}
                  title="Duplicate card"
                  aria-label={`Duplicate ${card.name}`}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132]"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(card.id)}
                    title="Delete card"
                    aria-label={`Delete ${card.name}`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Unboxed status metadata line */}
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs">
          {isWinner ? (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                BINGO WINNER · {winningLines.map((l) => l.name).join(' + ')}
              </span>
            </span>
          ) : isOneAway ? (
            <span className="font-semibold text-amber-700 truncate">
              1 away · Needs{' '}
              <span className="font-mono-num">
                {neededNumbers.map((n) => formatBallLabel(n)).join(', ')}
              </span>
            </span>
          ) : isThreeToGo ? (
            <span
              className={`inline-flex items-center gap-1 font-semibold text-sky-700 leading-snug ${
                compact ? 'text-[11px]' : 'text-xs'
              }`}
            >
              <Hand className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                3 to go · <span className="font-mono-num">{serial}</span> · Bingo is waving to win!
              </span>
            </span>
          ) : (
            <span className="text-stone-500 font-mono-num whitespace-nowrap">
              {matchedCount}/24 marked · {bestRemaining} to win
            </span>
          )}
        </div>
      </div>

      {/* B-I-N-G-O Header Row */}
      <div className={`grid grid-cols-5 ${compact ? 'gap-1 mb-1' : 'gap-1.5 mb-1.5'}`}>
        {BINGO_LETTERS.map((letter) => (
          <div
            key={letter}
            className={`rounded-md flex items-center justify-center font-display font-extrabold tracking-wide ${
              compact ? 'h-6 text-xs' : 'h-8 text-sm'
            } ${isWinner ? 'bg-emerald-700 text-white' : 'bg-[#0F5132] text-white'}`}
          >
            {letter}
          </div>
        ))}
      </div>

      {/* 5x5 Number Grid */}
      <div className={`grid grid-cols-5 ${compact ? 'gap-1' : 'gap-1.5'}`}>
        {card.grid.map((row, rIdx) =>
          row.map((num, cIdx) => {
            const key = cellKey(rIdx, cIdx);
            const isFree = rIdx === 2 && cIdx === 2;
            const isCalled = isFree || (num !== null && calledSet.has(num));
            const isWinCell = winningCellKeys.has(key);
            const isLatestHit = num !== null && lastCalled === num;
            const isNeededHit = !isWinner && num !== null && neededNumbers.includes(num);

            if (isFree) {
              return (
                <div
                  key={key}
                  className={`rounded-lg flex flex-col items-center justify-center select-none transition-colors ${
                    compact ? 'h-8' : 'h-11 sm:h-12'
                  } ${
                    isWinCell
                      ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                      : 'bg-stone-100 text-[#0F5132] border border-stone-200'
                  }`}
                  aria-label="Free space (marked)"
                >
                  <Star
                    className={`${compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} fill-current`}
                    aria-hidden="true"
                  />
                  {!compact && (
                    <span className="text-[9px] font-bold tracking-wider mt-0.5 leading-none">
                      FREE
                    </span>
                  )}
                </div>
              );
            }

            const cellClasses = `relative rounded-lg font-mono-num font-bold flex items-center justify-center transition-all duration-150 select-none ${
              compact ? 'h-8 text-xs' : 'h-11 sm:h-12 text-sm sm:text-base'
            } ${
              readOnly
                ? ''
                : 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F5132]'
            } ${
              isWinCell
                ? 'bg-emerald-600 text-white ring-2 ring-emerald-300 shadow-xs'
                : isLatestHit
                ? 'bg-[#0F5132] text-white ring-2 ring-[#0F5132]/30'
                : isCalled
                ? readOnly
                  ? 'bg-red-600 text-white'
                  : 'bg-red-600 text-white hover:bg-red-700'
                : isNeededHit
                ? readOnly
                  ? 'bg-amber-50 text-amber-900 border-2 border-amber-400'
                  : 'bg-amber-50 text-amber-900 border-2 border-amber-400 hover:bg-amber-100'
                : readOnly
                ? 'bg-stone-50 text-stone-800 border border-stone-200'
                : 'bg-stone-50 text-stone-800 border border-stone-200 hover:bg-stone-100 hover:border-stone-300'
            }`;

            if (readOnly) {
              return (
                <div key={key} className={cellClasses}>
                  <span>{num}</span>
                  {isCalled && !compact && (
                    <Check
                      className="w-2.5 h-2.5 absolute top-1 right-1 opacity-85"
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            }

            return (
              <button
                key={key}
                type="button"
                onClick={() => num !== null && onToggleNumber(num)}
                title={
                  num !== null
                    ? `Click to ${isCalled ? 'unmark' : 'mark'} ${BINGO_LETTERS[cIdx]}-${num}`
                    : undefined
                }
                aria-pressed={isCalled}
                className={cellClasses}
              >
                <span>{num}</span>
                {isCalled && !compact && (
                  <Check
                    className="w-2.5 h-2.5 absolute top-1 right-1 opacity-85"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })
        )}
      </div>
    </article>
  );
};

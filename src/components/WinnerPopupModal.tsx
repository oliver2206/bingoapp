import React, { useState } from 'react';
import { RotateCcw, Trophy, X } from 'lucide-react';
import { BingoCard, CardEvaluation } from '../types/bingo';
import { formatBallLabel, getCardSerial } from '../utils/bingoEngine';
import { BingoCardView } from './BingoCardView';

interface WinnerPopupModalProps {
  winners: { card: BingoCard; evaluation: CardEvaluation }[];
  calledSet: Set<number>;
  lastCalled: number | null;
  isAdminLoggedIn: boolean;
  onViewWinners: () => void;
  onStartNewRound: () => void;
  onClose: () => void;
}

export const WinnerPopupModal: React.FC<WinnerPopupModalProps> = ({
  winners,
  calledSet,
  lastCalled,
  isAdminLoggedIn,
  onViewWinners,
  onStartNewRound,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (winners.length === 0) return null;

  const safeIndex = Math.min(selectedIndex, winners.length - 1);
  const activeWinner = winners[safeIndex];
  const activeSerial = getCardSerial(activeWinner.card);
  const noop = () => {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="winner-popup-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border-2 border-emerald-600 shadow-xl overflow-hidden my-auto">
        {/* Emerald Celebration Header */}
        <div className="bg-emerald-700 text-white px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="winner-popup-title" className="font-display text-xl font-extrabold leading-tight">
                {winners.length === 1 ? "BINGO! There's a Winner!" : `BINGO! ${winners.length} Winners!`}
              </h2>
              <p className="text-xs text-emerald-100 mt-1 font-mono-num">
                Serial {activeSerial}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {activeWinner.card.name}
                {lastCalled !== null && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    Ball {formatBallLabel(lastCalled)}
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close winner popup"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Winning Card Preview Body */}
        <div className="p-5 space-y-4 bg-stone-50">
          {/* Switcher if multiple cards won */}
          {winners.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {winners.slice(0, 12).map(({ card }, idx) => {
                const sn = getCardSerial(card);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono-num transition-colors cursor-pointer whitespace-nowrap ${
                      idx === safeIndex
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {card.name} ({sn})
                  </button>
                );
              })}
              {winners.length > 12 && (
                <span className="text-xs font-mono-num text-stone-500 px-1.5">
                  +{winners.length - 12} more winners
                </span>
              )}
            </div>
          )}

          {/* Full 5x5 Winning Card Preview */}
          <BingoCardView
            card={activeWinner.card}
            evaluation={activeWinner.evaluation}
            calledSet={calledSet}
            lastCalled={lastCalled}
            onToggleNumber={noop}
            onEdit={noop}
            onRandomize={noop}
            onDuplicate={noop}
            onDelete={noop}
            canDelete={false}
            readOnly
          />

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-stone-700 bg-white border border-stone-200 hover:bg-stone-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Keep Playing
            </button>

            {isAdminLoggedIn && (
              <button
                type="button"
                onClick={onStartNewRound}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-stone-800 bg-white border border-stone-200 hover:bg-stone-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New Round</span>
              </button>
            )}

            <button
              type="button"
              onClick={onViewWinners}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Show All Winning Cards
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

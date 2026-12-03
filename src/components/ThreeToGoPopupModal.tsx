import React, { useState } from 'react';
import { Hand, X } from 'lucide-react';
import { BingoCard, CardEvaluation, WinPattern } from '../types/bingo';
import { WIN_PATTERN_OPTIONS, formatBallLabel, getCardSerial } from '../utils/bingoEngine';
import { BingoCardView } from './BingoCardView';

interface ThreeToGoPopupModalProps {
  threeToGoCards: { card: BingoCard; evaluation: CardEvaluation }[];
  calledSet: Set<number>;
  lastCalled: number | null;
  winPattern: WinPattern;
  onViewThreeToGo: () => void;
  onClose: () => void;
}

export const ThreeToGoPopupModal: React.FC<ThreeToGoPopupModalProps> = ({
  threeToGoCards,
  calledSet,
  lastCalled,
  winPattern,
  onViewThreeToGo,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (threeToGoCards.length === 0) return null;

  const safeIndex = Math.min(selectedIndex, threeToGoCards.length - 1);
  const activeEntry = threeToGoCards[safeIndex];
  const activeSerial = getCardSerial(activeEntry.card);
  const patternLabel =
    WIN_PATTERN_OPTIONS.find((p) => p.id === winPattern)?.label ?? 'Bingo';
  const noop = () => {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="three-to-go-popup-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border-2 border-sky-600 shadow-xl overflow-hidden my-auto">
        {/* Sky Header */}
        <div className="bg-sky-700 text-white px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Hand className="w-6 h-6 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="three-to-go-popup-title"
                className="font-display text-xl font-extrabold leading-tight"
              >
                {threeToGoCards.length === 1
                  ? '3 to Go! Bingo is Waving to Win!'
                  : `3 to Go! ${threeToGoCards.length} Cards Waving to Win!`}
              </h2>
              <p className="text-xs text-sky-100 mt-1 font-mono-num">
                Serial {activeSerial}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {activeEntry.card.name}
                <span className="mx-1.5" aria-hidden="true">·</span>
                {patternLabel}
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
            aria-label="Close 3 to go popup"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-sky-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Preview Body */}
        <div className="p-5 space-y-4 bg-stone-50">
          {threeToGoCards.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {threeToGoCards.slice(0, 12).map(({ card }, idx) => {
                const sn = getCardSerial(card);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono-num transition-colors cursor-pointer whitespace-nowrap ${
                      idx === safeIndex
                        ? 'bg-sky-700 text-white'
                        : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {card.name} ({sn})
                  </button>
                );
              })}
              {threeToGoCards.length > 12 && (
                <span className="text-xs font-mono-num text-stone-500 px-1.5">
                  +{threeToGoCards.length - 12} more at 3 to go
                </span>
              )}
            </div>
          )}

          {/* Full 5x5 Card Preview */}
          <BingoCardView
            card={activeEntry.card}
            evaluation={activeEntry.evaluation}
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

            <button
              type="button"
              onClick={onViewThreeToGo}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Show All 3 to Go
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

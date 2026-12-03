import React, { useState } from 'react';
import { Dices, RotateCcw, Trash2, Check } from 'lucide-react';
import { BINGO_LETTERS, COLUMN_RANGES, formatBallLabel, getLetterForNumber } from '../utils/bingoEngine';

interface FlashboardProps {
  calledNumbers: number[];
  calledSet: Set<number>;
  onToggleNumber: (num: number) => void;
  onDrawRandom: () => void;
  onUndoLast: () => void;
  onClearAll: () => void;
}

export const Flashboard: React.FC<FlashboardProps> = ({
  calledNumbers,
  calledSet,
  onToggleNumber,
  onDrawRandom,
  onUndoLast,
  onClearAll,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const lastCalled = calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null;
  const remainingCount = 75 - calledNumbers.length;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickInput.trim();
    if (!trimmed) return;
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 75) {
      setInputError('Enter a number between 1 and 75');
      return;
    }
    setInputError(null);
    onToggleNumber(parsed);
    setQuickInput('');
  };

  return (
    <section
      aria-label="1 to 75 Bingo Caller Flashboard"
      className="bg-white border border-stone-200 rounded-xl p-5 shadow-xs"
    >
      {/* Top Caller Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 transition-colors duration-150 ${
              lastCalled !== null
                ? 'bg-[#0F5132] text-white'
                : 'bg-stone-100 text-stone-400 border border-stone-200'
            }`}
            aria-live="polite"
          >
            {lastCalled !== null ? (
              <>
                <span className="text-[11px] font-semibold tracking-wider leading-none opacity-85">
                  {getLetterForNumber(lastCalled)}
                </span>
                <span className="font-mono-num text-xl font-bold leading-tight">
                  {lastCalled}
                </span>
              </>
            ) : (
              <span className="font-mono-num text-xs font-semibold">--</span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-stone-900 leading-tight">
              Caller Board (1–75)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5 font-mono-num">
              {calledNumbers.length} / 75 called
              <span className="mx-1.5" aria-hidden="true">·</span>
              {remainingCount} left
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDrawRandom}
            disabled={remainingCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Draw Next</span>
          </button>

          <button
            type="button"
            onClick={onUndoLast}
            disabled={calledNumbers.length === 0}
            title="Undo last called number"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={onClearAll}
            disabled={calledNumbers.length === 0}
            title="Clear all called numbers"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-stone-100 text-stone-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Quick Number Type-to-Toggle Bar */}
      <form onSubmit={handleQuickSubmit} className="mt-3.5 flex items-center gap-2">
        <label htmlFor="quick-number-input" className="sr-only">
          Enter a number from 1 to 75 to toggle
        </label>
        <input
          id="quick-number-input"
          type="number"
          min={1}
          max={75}
          value={quickInput}
          onChange={(e) => {
            setQuickInput(e.target.value);
            if (inputError) setInputError(null);
          }}
          placeholder="Type 1–75 and press Enter to mark or unmark..."
          className="flex-1 min-w-0 h-10 px-3 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132] focus:bg-white transition-colors"
        />
        <button
          type="submit"
          className="h-10 px-4 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900 cursor-pointer"
        >
          Toggle
        </button>
      </form>
      {inputError && (
        <p className="mt-1.5 text-xs text-red-600 font-medium" role="alert">
          {inputError}
        </p>
      )}

      {/* Clickable 1-75 Number Grid */}
      <div className="mt-4 space-y-2.5">
        {BINGO_LETTERS.map((letter, colIdx) => {
          const { min, max } = COLUMN_RANGES[colIdx];
          const numbers = Array.from({ length: 15 }, (_, idx) => min + idx);
          const colCalledCount = numbers.filter((n) => calledSet.has(n)).length;

          return (
            <div
              key={letter}
              className="flex items-stretch gap-2.5 pb-2.5 border-b border-stone-100 last:border-b-0 last:pb-0"
            >
              {/* Letter Indicator */}
              <div className="w-11 shrink-0 rounded-lg bg-[#0F5132]/8 border border-[#0F5132]/15 flex flex-col items-center justify-center py-1.5">
                <span className="font-display text-lg font-extrabold text-[#0F5132] leading-none">
                  {letter}
                </span>
                <span className="font-mono-num text-[10px] font-medium text-stone-500 mt-1">
                  {colCalledCount}/15
                </span>
              </div>

              {/* 15 Clickable Number Boxes */}
              <div className="flex-1 grid grid-cols-5 sm:grid-cols-8 gap-1.5">
                {numbers.map((num) => {
                  const isCalled = calledSet.has(num);
                  const isLatest = lastCalled === num;

                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onToggleNumber(num)}
                      aria-pressed={isCalled}
                      aria-label={`${letter} ${num}, ${isCalled ? 'called' : 'not called'}`}
                      className={`relative h-11 sm:h-10 rounded-lg font-mono-num text-sm font-semibold transition-all duration-150 flex items-center justify-center select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132] ${
                        isLatest
                          ? 'bg-[#0F5132] text-white ring-2 ring-[#0F5132]/30 shadow-xs'
                          : isCalled
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'bg-stone-50 text-stone-800 border border-stone-200 hover:border-stone-400 hover:bg-stone-100 active:scale-95'
                      }`}
                    >
                      <span>{num}</span>
                      {isCalled && (
                        <Check
                          className="w-2.5 h-2.5 absolute top-1 right-1 opacity-80"
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
                {/* 16th slot on 8-column desktop grid shows range cleanly */}
                <div
                  className="hidden sm:flex items-center justify-center rounded-lg bg-stone-50/50 text-[11px] font-mono-num text-stone-400 select-none"
                  aria-hidden="true"
                >
                  {min}–{max}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Called Sequence */}
      {calledNumbers.length > 0 && (
        <div className="mt-4 pt-3.5 border-t border-stone-200">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1.5">
            <span className="font-medium text-stone-700">Recent Calls (Newest First)</span>
            <span className="font-mono-num">{calledNumbers.length} total</span>
          </div>
          <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs font-mono-num text-stone-700">
            {[...calledNumbers]
              .reverse()
              .slice(0, 15)
              .map((num, idx) => (
                <button
                  key={`${num}-${idx}`}
                  type="button"
                  onClick={() => onToggleNumber(num)}
                  title={`Click to unmark ${formatBallLabel(num)}`}
                  className={`hover:text-red-600 transition-colors cursor-pointer ${
                    idx === 0 ? 'font-bold text-[#0F5132]' : 'text-stone-600'
                  }`}
                >
                  {formatBallLabel(num)}
                  {idx < Math.min(calledNumbers.length, 15) - 1 && (
                    <span className="text-stone-300 ml-2.5" aria-hidden="true">
                      ·
                    </span>
                  )}
                </button>
              ))}
          </div>
        </div>
      )}
    </section>
  );
};

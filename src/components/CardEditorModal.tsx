import React, { useState } from 'react';
import { Dices, X } from 'lucide-react';
import { BingoCard } from '../types/bingo';
import {
  BINGO_LETTERS,
  COLUMN_RANGES,
  cellKey,
  generateRandomGrid,
  getCardSerial,
  validateCardGrid,
} from '../utils/bingoEngine';

interface CardEditorModalProps {
  initialCard: BingoCard | null; // null means creating a new card
  defaultNewName: string;
  onSave: (name: string, grid: (number | null)[][], existingId?: string, serial?: string) => void;
  onClose: () => void;
}

export const CardEditorModal: React.FC<CardEditorModalProps> = ({
  initialCard,
  defaultNewName,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialCard ? initialCard.name : defaultNewName);
  const [serial, setSerial] = useState(initialCard ? getCardSerial(initialCard) : '');
  const [grid, setGrid] = useState<(number | null)[][]>(() =>
    initialCard
      ? initialCard.grid.map((row) => [...row])
      : generateRandomGrid()
  );
  const [rawInputs, setRawInputs] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    const source = initialCard ? initialCard.grid : grid;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (r === 2 && c === 2) continue;
        const val = source[r][c];
        map[cellKey(r, c)] = val !== null ? String(val) : '';
      }
    }
    return map;
  });
  const [showValidation, setShowValidation] = useState(false);

  const validation = validateCardGrid(grid);

  const handleCellChange = (r: number, c: number, value: string) => {
    const key = cellKey(r, c);
    setRawInputs((prev) => ({ ...prev, [key]: value }));

    const nextGrid = grid.map((row) => [...row]);
    const trimmed = value.trim();
    if (trimmed === '') {
      nextGrid[r][c] = null;
    } else {
      const parsed = Number(trimmed);
      nextGrid[r][c] = Number.isInteger(parsed) ? parsed : NaN;
    }
    setGrid(nextGrid);
  };

  const handleRandomFill = () => {
    const fresh = generateRandomGrid();
    setGrid(fresh);
    const nextRaw: Record<string, string> = {};
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (r === 2 && c === 2) continue;
        nextRaw[cellKey(r, c)] = String(fresh[r][c]);
      }
    }
    setRawInputs(nextRaw);
    setShowValidation(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowValidation(true);
    if (!validation.valid) return;
    const cleanName = name.trim() || defaultNewName;
    const cleanSerial = serial.trim();
    onSave(cleanName, grid, initialCard?.id, cleanSerial || undefined);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-editor-title"
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-stone-200 shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <h2 id="card-editor-title" className="font-display text-lg font-bold text-stone-900">
            {initialCard ? 'Edit Bingo Card' : 'Add Bingo Card'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="card-name-input"
                className="block text-xs font-semibold text-stone-700 mb-1.5"
              >
                Player or Card Label
              </label>
              <input
                id="card-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Maria — Card 4"
                maxLength={40}
                className="w-full h-10 px-3 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="card-serial-input"
                className="block text-xs font-semibold text-stone-700 mb-1.5"
              >
                Serial Number
              </label>
              <input
                id="card-serial-input"
                type="text"
                value={serial}
                onChange={(e) => setSerial(e.target.value)}
                placeholder="Auto (e.g. SN-0001)"
                maxLength={30}
                className="w-full h-10 px-3 text-sm font-mono-num bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-stone-700">
                Card Numbers (B: 1–15, I: 16–30, N: 31–45, G: 46–60, O: 61–75)
              </span>
              <button
                type="button"
                onClick={handleRandomFill}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5132] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <Dices className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Auto-Fill Random</span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5 mb-1.5">
              {BINGO_LETTERS.map((letter, idx) => (
                <div
                  key={letter}
                  className="h-8 rounded-md bg-[#0F5132] text-white flex flex-col items-center justify-center"
                >
                  <span className="font-display text-xs font-extrabold leading-none">
                    {letter}
                  </span>
                  <span className="text-[9px] font-mono-num opacity-80 leading-none mt-0.5">
                    {COLUMN_RANGES[idx].min}–{COLUMN_RANGES[idx].max}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {grid.map((row, rIdx) =>
                row.map((_, cIdx) => {
                  const key = cellKey(rIdx, cIdx);
                  if (rIdx === 2 && cIdx === 2) {
                    return (
                      <div
                        key={key}
                        className="h-11 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-[11px] font-bold text-[#0F5132]"
                      >
                        FREE
                      </div>
                    );
                  }

                  const cellErr = showValidation ? validation.errors[key] : undefined;

                  return (
                    <input
                      key={key}
                      type="number"
                      min={COLUMN_RANGES[cIdx].min}
                      max={COLUMN_RANGES[cIdx].max}
                      value={rawInputs[key] ?? ''}
                      onChange={(e) => handleCellChange(rIdx, cIdx, e.target.value)}
                      aria-label={`${BINGO_LETTERS[cIdx]} row ${rIdx + 1}`}
                      title={cellErr}
                      className={`h-11 w-full rounded-lg text-center font-mono-num text-sm font-bold focus:outline-none transition-colors ${
                        cellErr
                          ? 'bg-red-50 border-2 border-red-500 text-red-700'
                          : 'bg-stone-50 border border-stone-200 text-stone-900 focus:border-[#0F5132] focus:bg-white'
                      }`}
                    />
                  );
                })
              )}
            </div>

            {showValidation && validation.summaryError && (
              <p className="mt-2 text-xs font-medium text-red-600" role="alert">
                {validation.summaryError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#0F5132] hover:bg-[#0B3D26] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {initialCard ? 'Save Changes' : 'Add Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

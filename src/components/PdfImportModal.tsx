import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Layers, Replace, X } from 'lucide-react';
import { BingoCard } from '../types/bingo';
import { parseBingoCardsFromPdf, PdfParseResult } from '../utils/pdfBingoParser';
import { getCardSerial } from '../utils/bingoEngine';

interface PdfImportModalProps {
  currentDeckCount: number;
  onImportCards: (cards: BingoCard[], mode: 'replace' | 'append') => Promise<void>;
  onClose: () => void;
}

export const PdfImportModal: React.FC<PdfImportModalProps> = ({
  currentDeckCount,
  onImportCards,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState<string>('');
  const [parseResult, setParseResult] = useState<PdfParseResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please select a valid .pdf file.');
      return;
    }

    setFileName(file.name);
    setParsing(true);
    setErrorMsg(null);
    setParseResult(null);
    setProgressText('Reading PDF...');

    try {
      const result = await parseBingoCardsFromPdf(file, (cur, total) => {
        setProgressText(`Scanning page ${cur} of ${total}...`);
      });

      setParseResult(result);
      if (result.cards.length === 0) {
        if (result.totalTextItems === 0) {
          setErrorMsg(
            'This PDF has no selectable text (it looks like a scanned image PDF). Export a text-based Bingo PDF or use Save as PDF from the Print Cards tab.'
          );
        } else {
          setErrorMsg(
            'No valid 5×5 Bingo cards (B: 1–15, I: 16–30, N: 31–45, G: 46–60, O: 61–75) were found in this PDF.'
          );
        }
      }
    } catch {
      setErrorMsg('Unable to read this PDF file. Please check that it is not password-protected or corrupted.');
    } finally {
      setParsing(false);
      setProgressText('');
    }
  };

  const handleImport = async (mode: 'replace' | 'append') => {
    if (!parseResult || parseResult.cards.length === 0) return;
    setImporting(true);
    setErrorMsg(null);
    try {
      await onImportCards(parseResult.cards, mode);
      onClose();
    } catch {
      setErrorMsg('Failed to load PDF cards onto the server. Please try again.');
    } finally {
      setImporting(false);
    }
  };

  const remainingAppendSlots = Math.max(0, 10000 - currentDeckCount);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-import-title"
    >
      <div className="w-full max-w-xl bg-white rounded-xl border border-stone-200 shadow-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <div>
            <h2 id="pdf-import-title" className="font-display text-lg font-bold text-stone-900">
              Upload PDF Bingo Cards
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Extract 5×5 Bingo cards from a PDF file and load them into the live checker
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PDF upload dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* File Picker / Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              void handleFileSelected(e.dataTransfer.files?.[0]);
            }}
            className="border-2 border-dashed border-stone-300 rounded-xl p-6 text-center bg-stone-50 hover:border-[#0F5132] transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => void handleFileSelected(e.target.files?.[0])}
              className="sr-only"
              aria-label="Choose Bingo PDF file"
            />
            <div className="w-10 h-10 rounded-lg bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center mx-auto mb-2.5">
              <FileUp className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-stone-900">
              {fileName ? fileName : 'Drop a Bingo card PDF here or choose a file'}
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Supports single-card or multi-card sheets (up to 10,000 cards)
            </p>
            <button
              type="button"
              disabled={parsing || importing}
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {parsing ? progressText || 'Scanning PDF...' : fileName ? 'Choose Another PDF' : 'Select PDF File'}
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {parseResult && parseResult.cards.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-bold">
                    Ready to load {parseResult.cards.length.toLocaleString()} Bingo{' '}
                    {parseResult.cards.length === 1 ? 'card' : 'cards'}
                  </span>{' '}
                  from {parseResult.pageCount}{' '}
                  {parseResult.pageCount === 1 ? 'page' : 'pages'}.
                  {parseResult.skippedCount > 0 && (
                    <span className="text-emerald-800">
                      {' '}
                      ({parseResult.skippedCount} incomplete grid skipped)
                    </span>
                  )}
                </div>
              </div>

              {/* Preview first 3 extracted cards */}
              <div className="border border-stone-200 rounded-lg divide-y divide-stone-100 max-h-56 overflow-y-auto">
                {parseResult.cards.slice(0, 6).map((card) => (
                  <div
                    key={card.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-stone-900">{card.name}</span>
                      <span className="mx-1.5 text-stone-300" aria-hidden="true">·</span>
                      <span className="font-mono-num text-stone-500">{getCardSerial(card)}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-stone-500 truncate">
                      Row 1: {card.grid[0].join(' ')}
                    </span>
                  </div>
                ))}
                {parseResult.cards.length > 6 && (
                  <div className="px-3.5 py-2 text-[11px] font-mono-num text-stone-500 bg-stone-50">
                    +{(parseResult.cards.length - 6).toLocaleString()} more cards ready
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>

            {parseResult && parseResult.cards.length > 0 && (
              <>
                {remainingAppendSlots > 0 && (
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => void handleImport('append')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Add to Deck (+{Math.min(parseResult.cards.length, remainingAppendSlots).toLocaleString()})
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={importing}
                  onClick={() => void handleImport('replace')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Replace className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {importing
                      ? 'Loading...'
                      : `Load & Replace Deck (${parseResult.cards.length.toLocaleString()})`}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

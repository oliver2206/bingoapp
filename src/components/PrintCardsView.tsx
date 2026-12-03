import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Layers,
  Pencil,
  Printer,
  RefreshCw,
  Scissors,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { BingoCard } from '../types/bingo';
import { BINGO_LETTERS, generateBulkCards, getCardSerial } from '../utils/bingoEngine';
import { CardEditorModal } from './CardEditorModal';

type PrintSource = 'deck' | 'pinned' | 'generated';
type PrintTheme = 'fiesta' | 'emerald' | 'crimson' | 'ink' | 'ocean';
type CardsPerPage = 1 | 2 | 4 | 6;

interface PrintCardsViewProps {
  cards: BingoCard[];
  pinnedSet: Set<string>;
  onCreateRandomDeck?: (count: number) => void;
  onAppendRandomCards?: (count: number) => void;
  onEditCard?: (card: BingoCard) => void;
}

const THEME_CONFIG: Record<
  Exclude<PrintTheme, 'fiesta'>,
  {
    label: string;
    headerBg: string;
    headerText: string;
    cardBorder: string;
    cellBorder: string;
    freeBg: string;
    freeText: string;
    accentText: string;
    swatch: string;
  }
> = {
  emerald: {
    label: 'Classic Emerald',
    headerBg: 'bg-[#0F5132]',
    headerText: 'text-white',
    cardBorder: 'border-[#0F5132]',
    cellBorder: 'border-stone-300',
    freeBg: 'bg-emerald-50',
    freeText: 'text-[#0F5132]',
    accentText: 'text-[#0F5132]',
    swatch: 'bg-[#0F5132]',
  },
  crimson: {
    label: 'Hall Crimson',
    headerBg: 'bg-red-700',
    headerText: 'text-white',
    cardBorder: 'border-red-700',
    cellBorder: 'border-stone-300',
    freeBg: 'bg-red-50',
    freeText: 'text-red-700',
    accentText: 'text-red-700',
    swatch: 'bg-red-700',
  },
  ocean: {
    label: 'Royal Blue',
    headerBg: 'bg-sky-800',
    headerText: 'text-white',
    cardBorder: 'border-sky-800',
    cellBorder: 'border-stone-300',
    freeBg: 'bg-sky-50',
    freeText: 'text-sky-800',
    accentText: 'text-sky-800',
    swatch: 'bg-sky-800',
  },
  ink: {
    label: 'Ink Saver (B&W)',
    headerBg: 'bg-stone-900',
    headerText: 'text-white',
    cardBorder: 'border-stone-900',
    cellBorder: 'border-stone-400',
    freeBg: 'bg-stone-100',
    freeText: 'text-stone-900',
    accentText: 'text-stone-900',
    swatch: 'bg-stone-900',
  },
};

const MAX_PRINT_BATCH = 200;
const MAX_DECK_SIZE = 10000;

function formatCardNo8Digits(card: BingoCard, fallbackIndex: number): string {
  const serial = getCardSerial(card);
  const digits = serial.replace(/\D/g, '');
  const numeric = digits ? Number(digits) : fallbackIndex + 1;
  return String(Math.max(1, numeric)).padStart(8, '0');
}

export const PrintCardsView: React.FC<PrintCardsViewProps> = ({
  cards,
  pinnedSet,
  onCreateRandomDeck,
  onAppendRandomCards,
  onEditCard,
}) => {
  const [source, setSource] = useState<PrintSource>('deck');
  const [editingGeneratedCard, setEditingGeneratedCard] = useState<BingoCard | null>(null);
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(() => Math.min(24, Math.max(1, cards.length)));

  const [randomCountInput, setRandomCountInput] = useState<number>(cards.length || 6000);
  const [generatedCount, setGeneratedCount] = useState<number>(24);
  const [generatedCards, setGeneratedCards] = useState<BingoCard[]>(() =>
    generateBulkCards(24, 1).map((c, idx) => ({
      ...c,
      serial: `SN-${String(idx + 1).padStart(4, '0')}`,
    }))
  );

  const [theme, setTheme] = useState<PrintTheme>('fiesta');
  const [perPage, setPerPage] = useState<CardsPerPage>(4);
  const [hallTitle, setHallTitle] = useState<string>('YOUR TOWN');
  const [hallSubtitle, setHallSubtitle] = useState<string>('FIESTA 2025');
  const [footerText, setFooterText] = useState<string>('GOOD LUCK!');
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [showSerial, setShowSerial] = useState<boolean>(true);
  const [showCutLines, setShowCutLines] = useState<boolean>(true);

  const safeMaxSource = source === 'generated' ? generatedCards.length : Math.max(1, cards.length);
  const clampedStart = Math.max(1, Math.min(safeMaxSource, rangeStart));
  const clampedEnd = Math.max(
    clampedStart,
    Math.min(safeMaxSource, clampedStart + MAX_PRINT_BATCH - 1, rangeEnd)
  );

  const handleApplyQuickRange = (start: number, end: number) => {
    const nextStart = Math.max(1, Math.min(safeMaxSource, start));
    const nextEnd = Math.max(
      nextStart,
      Math.min(safeMaxSource, nextStart + MAX_PRINT_BATCH - 1, end)
    );
    setRangeStart(nextStart);
    setRangeEnd(nextEnd);
  };

  const handleShiftBatch = (direction: -1 | 1) => {
    const batchSpan = Math.max(1, clampedEnd - clampedStart + 1);
    const nextStart =
      direction === 1
        ? Math.min(safeMaxSource, clampedEnd + 1)
        : Math.max(1, clampedStart - batchSpan);
    const nextEnd = Math.min(safeMaxSource, nextStart + batchSpan - 1);
    setRangeStart(nextStart);
    setRangeEnd(nextEnd);
  };

  const handleGenerateStandaloneBatch = (nextCount = generatedCount) => {
    const safeCount = Math.max(1, Math.min(MAX_DECK_SIZE, Math.floor(nextCount)));
    setGeneratedCount(safeCount);
    setGeneratedCards(
      generateBulkCards(safeCount, 1).map((c, idx) => ({
        ...c,
        serial: `PRT-${String(idx + 1).padStart(4, '0')}`,
      }))
    );
    setSource('generated');
    setRangeStart(1);
    setRangeEnd(Math.min(safeCount, 24));
  };

  const handleCreateLiveRandomDeck = () => {
    const safeCount = Math.max(1, Math.min(MAX_DECK_SIZE, Math.floor(randomCountInput) || 1));
    setRandomCountInput(safeCount);
    if (onCreateRandomDeck) {
      onCreateRandomDeck(safeCount);
      setSource('deck');
      setRangeStart(1);
      setRangeEnd(Math.min(safeCount, 24));
    } else {
      handleGenerateStandaloneBatch(safeCount);
    }
  };

  const handleAppendLiveRandomCards = () => {
    const safeCount = Math.max(1, Math.min(MAX_DECK_SIZE, Math.floor(randomCountInput) || 1));
    setRandomCountInput(safeCount);
    if (onAppendRandomCards) {
      onAppendRandomCards(safeCount);
      setSource('deck');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const selectedEntries = useMemo(() => {
    if (source === 'pinned') {
      return cards
        .map((card, idx) => ({ card, idx }))
        .filter(({ card }) => pinnedSet.has(card.id))
        .slice(0, MAX_PRINT_BATCH);
    }
    const pool = source === 'generated' ? generatedCards : cards;
    if (pool.length === 0) return [];
    const sIdx = Math.max(0, Math.min(pool.length - 1, clampedStart - 1));
    const eIdx = Math.max(sIdx + 1, Math.min(pool.length, sIdx + MAX_PRINT_BATCH, clampedEnd));
    return pool.slice(sIdx, eIdx).map((card, offset) => ({ card, idx: sIdx + offset }));
  }, [source, cards, pinnedSet, generatedCards, clampedStart, clampedEnd]);

  const pageSheets = useMemo(() => {
    const sheets: { card: BingoCard; idx: number }[][] = [];
    for (let i = 0; i < selectedEntries.length; i += perPage) {
      sheets.push(selectedEntries.slice(i, i + perPage));
    }
    return sheets;
  }, [selectedEntries, perPage]);

  const handlePrint = () => {
    window.print();
  };

  const handleEditPrintCard = (card: BingoCard) => {
    if (source === 'generated') {
      setEditingGeneratedCard(card);
    } else if (onEditCard) {
      onEditCard(card);
    }
  };

  const handleSaveGeneratedCard = (
    name: string,
    grid: (number | null)[][],
    existingId?: string,
    serial?: string
  ) => {
    if (!existingId) return;
    setGeneratedCards((prev) =>
      prev.map((c) =>
        c.id === existingId
          ? { ...c, name, serial: serial || c.serial, grid }
          : c
      )
    );
    setEditingGeneratedCard(null);
  };

  return (
    <div className="space-y-5">
      {/* Screen-Only Random Card Generator (1 to 10,000 Cards) */}
      <section
        aria-label="Random Bingo Card Generator 1 to 10,000"
        className="print:hidden bg-white border border-stone-200 rounded-xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-stone-900">
              Random Bingo Card Generator (1 – 10,000 Cards)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Create any number of randomized Bingo cards from 1 to 10,000 with unique serial numbers for printing and automatic winner checking
            </p>
          </div>
          <span className="text-xs font-mono-num font-semibold text-[#0F5132] shrink-0">
            Live Deck: {cards.length.toLocaleString()} / 10,000 cards
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <div className="flex items-center gap-2">
            <label htmlFor="random-deck-count" className="text-xs font-semibold text-stone-700 whitespace-nowrap">
              Card Count (1–10,000):
            </label>
            <input
              id="random-deck-count"
              type="number"
              min={1}
              max={MAX_DECK_SIZE}
              value={randomCountInput}
              onChange={(e) => setRandomCountInput(Number(e.target.value))}
              className="w-28 h-9 px-3 text-sm font-mono-num bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {[50, 100, 500, 1000, 6000, 10000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRandomCountInput(preset)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-mono-num font-semibold transition-colors cursor-pointer ${
                  randomCountInput === preset
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {preset.toLocaleString()}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {onCreateRandomDeck && (
              <button
                type="button"
                onClick={handleCreateLiveRandomDeck}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Generate Live Deck ({Math.max(1, Math.min(MAX_DECK_SIZE, Math.floor(randomCountInput) || 1)).toLocaleString()})</span>
              </button>
            )}

            {onAppendRandomCards && cards.length < MAX_DECK_SIZE && (
              <button
                type="button"
                onClick={handleAppendLiveRandomCards}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-stone-100 text-stone-800 hover:bg-stone-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>+ Add to Deck</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleGenerateStandaloneBatch(randomCountInput)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors whitespace-nowrap cursor-pointer"
              title="Generate a separate random batch strictly for printing without replacing the live deck"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print-Only Random Set</span>
            </button>
          </div>
        </div>
      </section>

      {/* Screen-Only Print Studio Controls */}
      <section
        aria-label="Printable Bingo Card Designer"
        className="print:hidden bg-white border border-stone-200 rounded-xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-stone-900 leading-tight">
              Printable Bingo Card Designer
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Customize card theme, town/fiesta title, logo, serial numbers, and cards per page before printing
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-mono-num text-stone-500 mr-1">
              {selectedEntries.length} cards · {pageSheets.length}{' '}
              {pageSheets.length === 1 ? 'page' : 'pages'}
            </span>
            <button
              type="button"
              disabled={selectedEntries.length === 0}
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0F5132] text-white hover:bg-[#0B3D26] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Cards</span>
            </button>
          </div>
        </div>

        {/* Source, Design, Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Column 1: Card Source & Batch Range */}
          <div className="lg:col-span-5 space-y-2.5">
            <label className="block text-xs font-semibold text-stone-700">
              1. Cards to Print
            </label>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-lg">
              <button
                type="button"
                onClick={() => setSource('deck')}
                className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  source === 'deck'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Live Deck ({cards.length.toLocaleString()})
              </button>
              <button
                type="button"
                onClick={() => setSource('pinned')}
                className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  source === 'pinned'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Pinned ({pinnedSet.size})
              </button>
              <button
                type="button"
                onClick={() => setSource('generated')}
                className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  source === 'generated'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Print Set ({generatedCards.length.toLocaleString()})
              </button>
            </div>

            {source !== 'pinned' && (
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-stone-600">
                    <span>From #</span>
                    <input
                      type="number"
                      min={1}
                      max={safeMaxSource}
                      value={clampedStart}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(safeMaxSource, Number(e.target.value) || 1));
                        setRangeStart(val);
                        if (rangeEnd < val) setRangeEnd(val);
                      }}
                      aria-label="Start card number"
                      className="w-20 h-9 px-2.5 text-xs font-mono-num bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132]"
                    />
                    <span>to #</span>
                    <input
                      type="number"
                      min={clampedStart}
                      max={Math.min(safeMaxSource, clampedStart + MAX_PRINT_BATCH - 1)}
                      value={clampedEnd}
                      onChange={(e) => {
                        const val = Math.max(
                          clampedStart,
                          Math.min(
                            safeMaxSource,
                            clampedStart + MAX_PRINT_BATCH - 1,
                            Number(e.target.value) || clampedStart
                          )
                        );
                        setRangeEnd(val);
                      }}
                      aria-label="End card number"
                      className="w-20 h-9 px-2.5 text-xs font-mono-num bg-stone-50 border border-stone-200 rounded-lg text-stone-900 focus:outline-none focus:border-[#0F5132]"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={clampedStart <= 1}
                      onClick={() => handleShiftBatch(-1)}
                      title="Previous print batch"
                      className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      disabled={clampedEnd >= safeMaxSource}
                      onClick={() => handleShiftBatch(1)}
                      title="Next print batch"
                      className="inline-flex items-center gap-0.5 px-2 py-1.5 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {[
                    [1, 12],
                    [1, 24],
                    [1, 100],
                    [1, 200],
                  ].map(([s, e]) => (
                    <button
                      key={`${s}-${e}`}
                      type="button"
                      onClick={() => handleApplyQuickRange(s, e)}
                      className="px-2.5 py-1.5 rounded-md text-[11px] font-mono-num font-medium bg-stone-100 text-stone-700 hover:bg-stone-200 cursor-pointer"
                    >
                      {s}–{Math.min(e, safeMaxSource)}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-stone-500">
                  Use Prev / Next to print batches of up to {MAX_PRINT_BATCH} cards at a time from all{' '}
                  {safeMaxSource.toLocaleString()} cards without slowing down your browser.
                </p>
              </div>
            )}
          </div>

          {/* Column 2: Card Design Theme & Custom Event Text/Logo */}
          <div className="lg:col-span-4 space-y-2.5">
            <label className="block text-xs font-semibold text-stone-700">
              2. Card Design & Event Branding
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setTheme('fiesta')}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  theme === 'fiesta'
                    ? 'border-[#6B21A8] bg-purple-50/50 text-stone-900'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-xs shrink-0 bg-[#6B21A8]" aria-hidden="true" />
                <span className="truncate">Fiesta Event</span>
              </button>

              {(Object.keys(THEME_CONFIG) as Exclude<PrintTheme, 'fiesta'>[]).map((key) => {
                const cfg = THEME_CONFIG[key];
                const active = theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTheme(key)}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#0F5132] bg-emerald-50/40 text-stone-900'
                        : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-xs shrink-0 ${cfg.swatch}`} aria-hidden="true" />
                    <span className="truncate">{cfg.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <input
                type="text"
                maxLength={32}
                value={hallTitle}
                onChange={(e) => setHallTitle(e.target.value)}
                aria-label="Event title"
                placeholder="Event title (e.g. YOUR TOWN)"
                className="h-9 px-3 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132]"
              />
              {theme === 'fiesta' ? (
                <input
                  type="text"
                  maxLength={32}
                  value={hallSubtitle}
                  onChange={(e) => setHallSubtitle(e.target.value)}
                  aria-label="Event subtitle"
                  placeholder="Subtitle (e.g. FIESTA 2025)"
                  className="h-9 px-3 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132]"
                />
              ) : null}
            </div>

            {theme === 'fiesta' && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  maxLength={32}
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  aria-label="Card footer message"
                  placeholder="Footer (e.g. GOOD LUCK!)"
                  className="flex-1 min-w-[120px] h-9 px-3 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#0F5132]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer whitespace-nowrap">
                  <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{logoDataUrl ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl(null)}
                    title="Remove uploaded logo"
                    aria-label="Remove uploaded logo"
                    className="w-9 h-9 rounded-lg flex items-center justify-center bg-stone-100 text-stone-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Column 3: Cards Per Page & Options */}
          <div className="lg:col-span-3 space-y-2.5">
            <label className="block text-xs font-semibold text-stone-700">
              3. Cards Per Page
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-stone-100 rounded-lg">
              {([1, 2, 4, 6] as CardsPerPage[]).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPerPage(n)}
                  className={`py-1.5 text-xs font-mono-num font-semibold rounded-md transition-colors cursor-pointer ${
                    perPage === n
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1.5 pt-1 text-xs text-stone-700">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showSerial}
                  onChange={(e) => setShowSerial(e.target.checked)}
                  className="rounded border-stone-300 text-[#0F5132] focus:ring-[#0F5132]"
                />
                <span>Print card number / serial</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showCutLines}
                  onChange={(e) => setShowCutLines(e.target.checked)}
                  className="rounded border-stone-300 text-[#0F5132] focus:ring-[#0F5132]"
                />
                <span className="inline-flex items-center gap-1">
                  <Scissors className="w-3 h-3 text-stone-400" aria-hidden="true" />
                  <span>Show dashed cut guides</span>
                </span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* Print Preview / Printable Sheets */}
      {selectedEntries.length === 0 ? (
        <div className="print:hidden bg-white border border-stone-200 rounded-xl p-10 text-center">
          <p className="font-display text-base font-bold text-stone-900">
            {source === 'pinned' ? 'No pinned cards selected' : 'No cards in selected range'}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {source === 'pinned'
              ? 'Bookmark any cards first, or switch to Live Deck to print by card number.'
              : 'Adjust your start/end range above to preview printable Bingo cards.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6 print:space-y-0">
          {pageSheets.map((sheetEntries, pageIdx) => (
            <section
              key={`sheet-${pageIdx}`}
              aria-label={`Printable Page ${pageIdx + 1}`}
              className="print-page-sheet bg-white border border-stone-200 rounded-xl p-5 sm:p-8 shadow-xs print:border-0 print:rounded-none print:shadow-none print:p-0"
            >
              <div className="print:hidden flex items-center justify-between text-xs text-stone-400 font-mono-num mb-4 pb-2 border-b border-stone-100">
                <span>
                  Print Sheet {pageIdx + 1} of {pageSheets.length}
                </span>
                <span>
                  Cards {sheetEntries[0].idx + 1}–{sheetEntries[sheetEntries.length - 1].idx + 1}
                </span>
              </div>

              <div
                className={
                  perPage === 1
                    ? 'grid grid-cols-1 max-w-md mx-auto gap-6'
                    : perPage === 2
                    ? 'grid grid-cols-1 max-w-md mx-auto gap-6 print:gap-5'
                    : perPage === 4
                    ? 'grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-5 print:gap-4'
                    : 'grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 print:gap-3'
                }
              >
                {sheetEntries.map(({ card, idx }) => {
                  const serial = getCardSerial(card);
                  const padded8 = formatCardNo8Digits(card, idx);
                  const isCompactPrint = perPage === 6;
                  const isLargePrint = perPage === 1 || perPage === 2;

                  if (theme === 'fiesta') {
                    return (
                      <div
                        key={`print-${card.id}`}
                        className={`print-card-item ${
                          showCutLines
                            ? 'p-2 border border-dashed border-stone-300 rounded-lg'
                            : ''
                        }`}
                      >
                        {(source === 'generated' || onEditCard) && (
                          <div className="print:hidden flex items-center justify-between gap-2 mb-1.5 px-0.5">
                            <span className="text-[11px] font-mono-num text-stone-400">
                              {card.name} · {serial}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleEditPrintCard(card)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>Edit Card</span>
                            </button>
                          </div>
                        )}
                        <div
                          className={`bg-white border border-stone-300 ${
                            isCompactPrint ? 'p-3' : isLargePrint ? 'p-5' : 'p-4'
                          }`}
                        >
                          {/* Top Festive Garland SVG */}
                          <svg
                            viewBox="0 0 280 18"
                            className="w-full h-3.5 mb-1"
                            aria-hidden="true"
                          >
                            <circle cx="14" cy="6" r="2.5" fill="#EAB308" />
                            <circle cx="32" cy="9" r="3" fill="#EAB308" />
                            <circle cx="52" cy="12" r="3.6" fill="#EAB308" />
                            <circle cx="72" cy="6" r="2.6" fill="#2563EB" />
                            <circle cx="92" cy="9" r="3" fill="#2563EB" />
                            <circle cx="112" cy="12" r="3.6" fill="#2563EB" />
                            <circle cx="132" cy="6" r="2.6" fill="#DC2626" />
                            <circle cx="152" cy="9" r="3" fill="#DC2626" />
                            <circle cx="172" cy="12" r="3.6" fill="#DC2626" />
                            <circle cx="192" cy="6" r="2.5" fill="#EC4899" />
                            <circle cx="212" cy="9" r="3" fill="#EC4899" />
                            <circle cx="232" cy="12" r="3.6" fill="#EC4899" />
                          </svg>

                          {/* Fiesta Header: Circular Logo + Town/Fiesta Title + Boxed Card No */}
                          <div className="flex items-center justify-between gap-3 mb-3">
                            <div className="flex flex-col items-center text-center min-w-0 flex-1">
                              <div
                                className={`rounded-full border-2 border-red-600 p-0.5 flex items-center justify-center bg-white ${
                                  isCompactPrint ? 'w-10 h-10' : 'w-12 h-12'
                                }`}
                              >
                                {logoDataUrl ? (
                                  <img
                                    src={logoDataUrl}
                                    alt="Event logo"
                                    className="w-full h-full rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full rounded-full border border-blue-600 flex items-center justify-center">
                                    <span className="text-[9px] font-display font-bold text-stone-400 tracking-tight">
                                      LOGO
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div
                                className={`font-display font-extrabold text-red-600 uppercase tracking-wide leading-tight mt-1 truncate max-w-full ${
                                  isLargePrint ? 'text-sm' : 'text-xs'
                                }`}
                              >
                                {hallTitle.trim() || 'YOUR TOWN'}
                              </div>
                              {hallSubtitle.trim() && (
                                <div className="text-[9px] font-semibold text-stone-600 uppercase tracking-widest mt-0.5 truncate max-w-full">
                                  {hallSubtitle.trim()}
                                </div>
                              )}
                            </div>

                            {showSerial && (
                              <div className="shrink-0 flex flex-col items-end">
                                <div className="border border-stone-800 px-2.5 py-1 bg-white">
                                  <span
                                    className={`font-mono-num font-bold text-stone-900 tracking-wider ${
                                      isLargePrint ? 'text-sm' : 'text-xs'
                                    }`}
                                  >
                                    {padded8}
                                  </span>
                                </div>
                                <span className="text-[9px] font-extrabold text-red-600 tracking-widest uppercase mt-1">
                                  CARD NO.
                                </span>
                                <span className="text-[9px] font-mono-num text-stone-400">
                                  {serial}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Bordered 5x5 BINGO Grid with Purple Letters & Gold Center Star */}
                          <div className="border-t border-l border-stone-700">
                            {/* B I N G O Row */}
                            <div className="grid grid-cols-5">
                              {BINGO_LETTERS.map((letter) => (
                                <div
                                  key={letter}
                                  className={`border-r border-b border-stone-700 bg-white flex items-center justify-center font-display font-extrabold text-[#6B21A8] ${
                                    isLargePrint
                                      ? 'h-12 text-2xl'
                                      : isCompactPrint
                                      ? 'h-8 text-lg'
                                      : 'h-10 text-xl'
                                  }`}
                                >
                                  {letter}
                                </div>
                              ))}
                            </div>

                            {/* 5x5 Numbers */}
                            <div className="grid grid-cols-5">
                              {card.grid.map((row, rIdx) =>
                                row.map((num, cIdx) => {
                                  const isFree = rIdx === 2 && cIdx === 2;
                                  return (
                                    <div
                                      key={`${rIdx}-${cIdx}`}
                                      className={`border-r border-b border-stone-700 bg-white flex items-center justify-center font-mono-num font-bold text-stone-900 ${
                                        isLargePrint
                                          ? 'h-14 text-xl'
                                          : isCompactPrint
                                          ? 'h-8 text-sm'
                                          : 'h-11 text-base'
                                      }`}
                                    >
                                      {isFree ? (
                                        <Star
                                          className={`${
                                            isLargePrint
                                              ? 'w-7 h-7'
                                              : isCompactPrint
                                              ? 'w-4 h-4'
                                              : 'w-5 h-5'
                                          } text-[#EAB308] fill-[#EAB308]`}
                                          aria-label="Free space"
                                        />
                                      ) : (
                                        num
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>

                          {/* Bottom GOOD LUCK! Footer with Confetti Dots */}
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <svg viewBox="0 0 44 10" className="w-10 h-2.5 shrink-0" aria-hidden="true">
                              <circle cx="5" cy="5" r="2.2" fill="#EC4899" />
                              <circle cx="16" cy="5" r="2.2" fill="#DC2626" />
                              <circle cx="27" cy="5" r="2.2" fill="#2563EB" />
                              <circle cx="38" cy="5" r="2.2" fill="#EAB308" />
                            </svg>
                            <span className="font-display text-[10px] font-bold text-[#6B21A8] uppercase tracking-[0.22em] text-center truncate">
                              {footerText.trim() || 'GOOD LUCK!'}
                            </span>
                            <svg viewBox="0 0 44 10" className="w-10 h-2.5 shrink-0" aria-hidden="true">
                              <circle cx="6" cy="5" r="2.2" fill="#EAB308" />
                              <circle cx="17" cy="5" r="2.2" fill="#2563EB" />
                              <circle cx="28" cy="5" r="2.2" fill="#DC2626" />
                              <circle cx="39" cy="5" r="2.2" fill="#EC4899" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const activeTheme = THEME_CONFIG[theme];
                  return (
                    <div
                      key={`print-${card.id}`}
                      className={`print-card-item ${
                        showCutLines
                          ? 'p-2.5 border border-dashed border-stone-300 rounded-xl'
                          : ''
                      }`}
                    >
                      {(source === 'generated' || onEditCard) && (
                        <div className="print:hidden flex items-center justify-between gap-2 mb-1.5 px-0.5">
                          <span className="text-[11px] font-mono-num text-stone-400">
                            {card.name} · {serial}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEditPrintCard(card)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>Edit Card</span>
                          </button>
                        </div>
                      )}
                      <div
                        className={`bg-white border-2 ${activeTheme.cardBorder} rounded-xl overflow-hidden ${
                          isCompactPrint ? 'p-2.5' : isLargePrint ? 'p-4' : 'p-3'
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between gap-2 ${
                            isCompactPrint ? 'mb-1.5' : 'mb-2'
                          }`}
                        >
                          <span
                            className={`font-display font-extrabold tracking-wide uppercase truncate ${
                              activeTheme.accentText
                            } ${isLargePrint ? 'text-sm' : 'text-xs'}`}
                          >
                            {hallTitle.trim() || 'BINGO'}
                          </span>
                          {showSerial && (
                            <span className="font-mono-num text-[11px] font-semibold text-stone-600 whitespace-nowrap shrink-0">
                              {serial} · {card.name}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-5 gap-1 mb-1">
                          {BINGO_LETTERS.map((letter) => (
                            <div
                              key={letter}
                              className={`${activeTheme.headerBg} ${activeTheme.headerText} rounded-md flex items-center justify-center font-display font-extrabold tracking-wider ${
                                isLargePrint
                                  ? 'h-10 text-lg'
                                  : isCompactPrint
                                  ? 'h-7 text-sm'
                                  : 'h-8 text-base'
                              }`}
                            >
                              {letter}
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-5 gap-1">
                          {card.grid.map((row, rIdx) =>
                            row.map((num, cIdx) => {
                              const isFree = rIdx === 2 && cIdx === 2;

                              if (isFree) {
                                return (
                                  <div
                                    key={`${rIdx}-${cIdx}`}
                                    className={`rounded-md border ${activeTheme.cellBorder} ${activeTheme.freeBg} ${activeTheme.freeText} flex flex-col items-center justify-center ${
                                      isLargePrint
                                        ? 'h-16'
                                        : isCompactPrint
                                        ? 'h-9'
                                        : 'h-12'
                                    }`}
                                  >
                                    <Star
                                      className={`${
                                        isLargePrint ? 'w-4 h-4' : 'w-3 h-3'
                                      } fill-current`}
                                      aria-hidden="true"
                                    />
                                    <span
                                      className={`font-display font-extrabold tracking-wider leading-none mt-0.5 ${
                                        isCompactPrint ? 'text-[8px]' : 'text-[10px]'
                                      }`}
                                    >
                                      FREE
                                    </span>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={`${rIdx}-${cIdx}`}
                                  className={`rounded-md border ${activeTheme.cellBorder} bg-white text-stone-900 font-mono-num font-bold flex items-center justify-center ${
                                    isLargePrint
                                      ? 'h-16 text-xl'
                                      : isCompactPrint
                                      ? 'h-9 text-sm'
                                      : 'h-12 text-base'
                                  }`}
                                >
                                  {num}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {editingGeneratedCard && (
        <CardEditorModal
          initialCard={editingGeneratedCard}
          defaultNewName={editingGeneratedCard.name}
          onSave={handleSaveGeneratedCard}
          onClose={() => setEditingGeneratedCard(null)}
        />
      )}
    </div>
  );
};

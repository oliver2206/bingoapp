import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { BingoCard } from '../types/bingo';
import { COLUMN_RANGES, validateCardGrid } from './bingoEngine';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfToken {
  text: string;
  x: number;
  y: number;
  width: number;
}

export interface PdfParseResult {
  cards: BingoCard[];
  pageCount: number;
  totalTextItems: number;
  skippedCount: number;
}

interface BingoHeaderAnchor {
  colX: [number, number, number, number, number];
  headerY: number;
  avgStep: number;
  leftBound: number;
  rightBound: number;
}

function splitTextItemIntoTokens(
  rawStr: string,
  x: number,
  y: number,
  totalWidth: number
): PdfToken[] {
  const trimmed = rawStr.trim();
  if (!trimmed) return [];

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return [{ text: parts[0], x, y, width: totalWidth }];
  }

  const totalChars = Math.max(1, rawStr.length);
  const tokens: PdfToken[] = [];
  let cursor = 0;

  for (const part of parts) {
    const idx = rawStr.indexOf(part, cursor);
    const ratio = idx >= 0 ? idx / totalChars : 0;
    const partWidth = (part.length / totalChars) * totalWidth;
    tokens.push({
      text: part,
      x: x + ratio * totalWidth,
      y,
      width: partWidth,
    });
    cursor = Math.max(cursor, idx + part.length);
  }

  return tokens;
}

function groupByY(tokens: PdfToken[], tolerance = 8): PdfToken[][] {
  const sorted = [...tokens].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: PdfToken[][] = [];

  for (const tok of sorted) {
    const lastRow = rows[rows.length - 1];
    if (!lastRow) {
      rows.push([tok]);
      continue;
    }
    const avgY = lastRow.reduce((sum, t) => sum + t.y, 0) / lastRow.length;
    if (Math.abs(tok.y - avgY) <= tolerance) {
      lastRow.push(tok);
    } else {
      rows.push([tok]);
    }
  }

  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
  }
  return rows;
}

function findBingoHeaderAnchors(tokens: PdfToken[]): BingoHeaderAnchor[] {
  const letterTokens = tokens.filter((t) => {
    const upper = t.text.trim().toUpperCase();
    return upper === 'B' || upper === 'I' || upper === 'N' || upper === 'G' || upper === 'O';
  });

  const rows = groupByY(letterTokens, 8);
  const anchors: BingoHeaderAnchor[] = [];

  for (const row of rows) {
    if (row.length < 5) continue;

    for (let i = 0; i <= row.length - 5; i++) {
      const b = row[i];
      if (b.text.trim().toUpperCase() !== 'B') continue;

      // Match consecutive I, N, G, O to the right of B
      const seq: PdfToken[] = [b];
      const targets = ['I', 'N', 'G', 'O'] as const;
      let searchStart = i + 1;

      for (const target of targets) {
        let matched: PdfToken | null = null;
        for (let k = searchStart; k < row.length; k++) {
          if (row[k].text.trim().toUpperCase() === target && row[k].x > seq[seq.length - 1].x + 5) {
            matched = row[k];
            searchStart = k + 1;
            break;
          }
        }
        if (matched) {
          seq.push(matched);
        } else {
          break;
        }
      }

      if (seq.length !== 5) continue;

      const gaps = [
        seq[1].x - seq[0].x,
        seq[2].x - seq[1].x,
        seq[3].x - seq[2].x,
        seq[4].x - seq[3].x,
      ];
      const minGap = Math.min(...gaps);
      const maxGap = Math.max(...gaps);

      // Columns should be fairly evenly spaced (e.g. maxGap <= 2.2 * minGap)
      if (minGap < 8 || maxGap > minGap * 2.2) continue;

      const avgStep = (seq[4].x - seq[0].x) / 4;
      const headerY = seq.reduce((sum, t) => sum + t.y, 0) / 5;

      anchors.push({
        colX: [seq[0].x, seq[1].x, seq[2].x, seq[3].x, seq[4].x],
        headerY,
        avgStep,
        leftBound: seq[0].x - avgStep * 0.75,
        rightBound: seq[4].x + avgStep * 0.75,
      });
    }
  }

  return anchors;
}

function extractSerialAndName(
  tokens: PdfToken[],
  anchor: BingoHeaderAnchor,
  cardNumber: number
): { name: string; serial: string } {
  const padded = String(cardNumber).padStart(4, '0');
  const fallbackName = `Card #${padded}`;
  const fallbackSerial = `SN-${padded}`;

  // Look in a band directly above the B-I-N-G-O header (or slightly below)
  const nearby = tokens.filter(
    (t) =>
      t.x >= anchor.leftBound - 15 &&
      t.x <= anchor.rightBound + 15 &&
      t.y >= anchor.headerY - anchor.avgStep * 7 &&
      t.y <= anchor.headerY + anchor.avgStep * 3.5
  );

  const combinedText = nearby.map((t) => t.text).join(' ');

  const snMatch = combinedText.match(/\b((?:SN|PRT|CARD)[-:]?\d{2,8})\b/i);
  if (snMatch) {
    const serial = snMatch[1].toUpperCase();
    return { name: `Card #${padded}`, serial };
  }

  // Match 8-digit card no box like 00000001
  const eightDigitMatch = combinedText.match(/\b(0{2,}\d{1,6})\b/);
  if (eightDigitMatch) {
    const numeric = parseInt(eightDigitMatch[1], 10);
    const norm = Number.isFinite(numeric) && numeric > 0 ? String(numeric).padStart(4, '0') : padded;
    return { name: `Card #${norm}`, serial: `SN-${norm}` };
  }

  return { name: fallbackName, serial: fallbackSerial };
}

function buildGridFromRows(
  rows: PdfToken[][],
  colX: [number, number, number, number, number],
  avgStep: number
): (number | null)[][] | null {
  if (rows.length < 5) return null;

  // Try sliding window of 5 consecutive rows (in case an extra row like footer slipped in)
  for (let start = 0; start <= rows.length - 5; start++) {
    const slice = rows.slice(start, start + 5);
    const grid: (number | null)[][] = Array.from({ length: 5 }, () =>
      Array.from({ length: 5 }, () => null)
    );

    let invalidRow = false;
    for (let r = 0; r < 5; r++) {
      for (const tok of slice[r]) {
        const val = Number(tok.text);
        if (!Number.isInteger(val) || val < 1 || val > 75) continue;

        let bestCol = -1;
        let bestDist = Infinity;
        for (let c = 0; c < 5; c++) {
          const dist = Math.abs(tok.x - colX[c]);
          if (dist < bestDist) {
            bestDist = dist;
            bestCol = c;
          }
        }

        if (bestCol < 0 || bestDist > avgStep * 0.7) continue;
        if (r === 2 && bestCol === 2) continue;

        const { min, max } = COLUMN_RANGES[bestCol];
        if (val >= min && val <= max && grid[r][bestCol] === null) {
          grid[r][bestCol] = val;
        }
      }

      // Check row has expected number count (4 for center row 2, 5 for others)
      const expectedFilled = r === 2 ? 4 : 5;
      const actualFilled = grid[r].filter((v) => v !== null).length;
      if (actualFilled !== expectedFilled || grid[2][2] !== null) {
        invalidRow = true;
        break;
      }
    }

    if (!invalidRow && validateCardGrid(grid).valid) {
      return grid;
    }
  }

  return null;
}

function parseAnchorCardsOnPage(
  tokens: PdfToken[],
  anchors: BingoHeaderAnchor[],
  startCardIndex: number
): { cards: BingoCard[]; skipped: number } {
  const cards: BingoCard[] = [];
  let skipped = 0;

  // Sort anchors top-to-bottom, left-to-right
  const sortedAnchors = [...anchors].sort((a, b) => b.headerY - a.headerY || a.colX[0] - b.colX[0]);

  for (let idx = 0; idx < sortedAnchors.length; idx++) {
    const anchor = sortedAnchors[idx];

    // Find vertical ceiling for next anchor in overlapping X strip
    let bottomBound = anchor.headerY - anchor.avgStep * 7.2;
    for (let otherIdx = 0; otherIdx < sortedAnchors.length; otherIdx++) {
      if (otherIdx === idx) continue;
      const other = sortedAnchors[otherIdx];
      const overlapsX =
        other.colX[0] < anchor.rightBound && other.colX[4] > anchor.leftBound;
      if (overlapsX && other.headerY < anchor.headerY - 10) {
        bottomBound = Math.max(bottomBound, other.headerY + anchor.avgStep * 0.4);
      }
    }

    const bodyNumberTokens = tokens.filter((t) => {
      if (t.x < anchor.leftBound || t.x > anchor.rightBound) return false;
      if (t.y >= anchor.headerY - 4 || t.y < bottomBound) return false;
      const n = Number(t.text);
      return Number.isInteger(n) && n >= 1 && n <= 75;
    });

    const rows = groupByY(bodyNumberTokens, Math.max(6, anchor.avgStep * 0.35));
    const grid = buildGridFromRows(rows, anchor.colX, anchor.avgStep);

    if (grid) {
      const cardNum = startCardIndex + cards.length + 1;
      const { name, serial } = extractSerialAndName(tokens, anchor, cardNum);
      cards.push({
        id: `pdf-${Date.now().toString(36)}-${cardNum}`,
        serial,
        name,
        grid,
      });
    } else {
      skipped++;
    }
  }

  return { cards, skipped };
}

function parseHeaderlessGridFallback(
  tokens: PdfToken[],
  startCardIndex: number
): BingoCard[] {
  const numTokens = tokens.filter((t) => {
    const n = Number(t.text);
    return Number.isInteger(n) && n >= 1 && n <= 75;
  });

  if (numTokens.length < 24) return [];

  const rows = groupByY(numTokens, 8);
  const cards: BingoCard[] = [];

  // Look for sequences of 5 rows where columns align to B-I-N-G-O ranges
  for (let r = 0; r <= rows.length - 5; r++) {
    const topRow = rows[r];
    if (topRow.length < 5) continue;

    // Try taking 5-column slice from topRow
    for (let cStart = 0; cStart <= topRow.length - 5; cStart++) {
      const candidateCols = topRow.slice(cStart, cStart + 5);
      let matchesRanges = true;
      for (let c = 0; c < 5; c++) {
        const val = Number(candidateCols[c].text);
        const { min, max } = COLUMN_RANGES[c];
        if (val < min || val > max) {
          matchesRanges = false;
          break;
        }
      }
      if (!matchesRanges) continue;

      const colX: [number, number, number, number, number] = [
        candidateCols[0].x,
        candidateCols[1].x,
        candidateCols[2].x,
        candidateCols[3].x,
        candidateCols[4].x,
      ];
      const avgStep = Math.max(12, (colX[4] - colX[0]) / 4);
      const grid = buildGridFromRows(rows.slice(r, r + 5), colX, avgStep);
      if (grid) {
        const cardNum = startCardIndex + cards.length + 1;
        const padded = String(cardNum).padStart(4, '0');
        cards.push({
          id: `pdf-${Date.now().toString(36)}-${cardNum}`,
          serial: `SN-${padded}`,
          name: `Card #${padded}`,
          grid,
        });
        r += 4;
        break;
      }
    }
  }

  return cards;
}

export async function parseBingoCardsFromPdf(
  file: File,
  onProgress?: (currentPage: number, totalPages: number) => void
): Promise<PdfParseResult> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  const allCards: BingoCard[] = [];
  let totalTextItems = 0;
  let skippedCount = 0;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    onProgress?.(pageNum, pdf.numPages);
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    const tokens: PdfToken[] = [];
    for (const item of content.items) {
      if (!('str' in item) || typeof item.str !== 'string') continue;
      const trimmed = item.str.trim();
      if (!trimmed) continue;
      totalTextItems++;

      const transform = item.transform as number[];
      const x = transform[4] ?? 0;
      const y = transform[5] ?? 0;
      const width = typeof item.width === 'number' ? item.width : trimmed.length * 6;

      tokens.push(...splitTextItemIntoTokens(item.str, x, y, width));
    }

    const anchors = findBingoHeaderAnchors(tokens);
    if (anchors.length > 0) {
      const { cards, skipped } = parseAnchorCardsOnPage(tokens, anchors, allCards.length);
      allCards.push(...cards);
      skippedCount += skipped;
    } else {
      const fallbackCards = parseHeaderlessGridFallback(tokens, allCards.length);
      allCards.push(...fallbackCards);
    }

    if (allCards.length >= 10000) {
      break;
    }
  }

  return {
    cards: allCards.slice(0, 10000),
    pageCount: pdf.numPages,
    totalTextItems,
    skippedCount,
  };
}

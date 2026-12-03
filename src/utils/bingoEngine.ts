import {
  BingoCard,
  BingoLetter,
  CardEvaluation,
  WinPattern,
  WinningLineMatch,
} from '../types/bingo';

export const BINGO_LETTERS: BingoLetter[] = ['B', 'I', 'N', 'G', 'O'];

export const COLUMN_RANGES: Record<number, { letter: BingoLetter; min: number; max: number }> = {
  0: { letter: 'B', min: 1, max: 15 },
  1: { letter: 'I', min: 16, max: 30 },
  2: { letter: 'N', min: 31, max: 45 },
  3: { letter: 'G', min: 46, max: 60 },
  4: { letter: 'O', min: 61, max: 75 },
};

export const WIN_PATTERN_OPTIONS: {
  id: WinPattern;
  label: string;
  description: string;
  previewCoords: [number, number][];
}[] = [
  {
    id: 'standard',
    label: 'Standard Line',
    description: 'Any 5 in a row horizontally, vertically, or diagonally.',
    previewCoords: [
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
  },
  {
    id: 'four_corners',
    label: 'Four Corners',
    description: 'All 4 outer corner squares (B1, O1, B5, O5).',
    previewCoords: [
      [0, 0],
      [0, 4],
      [4, 0],
      [4, 4],
    ],
  },
  {
    id: 'postage_stamp',
    label: 'Postage Stamp',
    description: 'Any 2×2 block in one of the four corners.',
    previewCoords: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  },
  {
    id: 'small_diamond',
    label: 'Small Diamond',
    description: 'The 4 squares surrounding the center FREE space.',
    previewCoords: [
      [1, 2],
      [2, 1],
      [2, 2],
      [2, 3],
      [3, 2],
    ],
  },
  {
    id: 'plus_sign',
    label: 'Plus Sign (+)',
    description: 'Center Row 3 and Center Column N forming a + shape.',
    previewCoords: [
      [0, 2],
      [1, 2],
      [2, 0],
      [2, 1],
      [2, 2],
      [2, 3],
      [2, 4],
      [3, 2],
      [4, 2],
    ],
  },
  {
    id: 'x_pattern',
    label: 'X Pattern',
    description: 'Both main diagonals forming a full X across the card.',
    previewCoords: [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
      [0, 4],
      [1, 3],
      [3, 1],
      [4, 0],
    ],
  },
  {
    id: 'letter_t',
    label: 'Letter T',
    description: 'Top Row 1 and Center Column N forming a T.',
    previewCoords: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 2],
      [2, 2],
      [3, 2],
      [4, 2],
    ],
  },
  {
    id: 'letter_l',
    label: 'Letter L',
    description: 'Left Column B and Bottom Row 5 forming an L.',
    previewCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [4, 1],
      [4, 2],
      [4, 3],
      [4, 4],
    ],
  },
  {
    id: 'letter_m',
    label: 'Letter M',
    description: 'Columns B and O plus upper center V forming an M.',
    previewCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [1, 1],
      [2, 2],
      [1, 3],
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ],
  },
  {
    id: 'letter_n',
    label: 'Letter N',
    description: 'Columns B and O plus top-left to bottom-right diagonal forming an N.',
    previewCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ],
  },
  {
    id: 'letter_h',
    label: 'Letter H',
    description: 'Columns B and O plus middle Row 3 forming an H.',
    previewCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [2, 1],
      [2, 2],
      [2, 3],
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ],
  },
  {
    id: 'letter_u',
    label: 'Letter U',
    description: 'Columns B and O plus Bottom Row 5 forming a U.',
    previewCoords: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [4, 1],
      [4, 2],
      [4, 3],
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ],
  },
  {
    id: 'letter_z',
    label: 'Letter Z',
    description: 'Top Row 1, anti-diagonal, and Bottom Row 5 forming a Z.',
    previewCoords: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 3],
      [2, 2],
      [3, 1],
      [4, 0],
      [4, 1],
      [4, 2],
      [4, 3],
      [4, 4],
    ],
  },
  {
    id: 'outer_frame',
    label: 'Outer Frame',
    description: 'All 16 squares around the outer border of the card.',
    previewCoords: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [4, 1],
      [4, 2],
      [4, 3],
      [4, 4],
      [1, 4],
      [2, 4],
      [3, 4],
    ],
  },
  {
    id: 'blackout',
    label: 'Blackout',
    description: 'Every single number on the card (all 24 + FREE).',
    previewCoords: Array.from({ length: 25 }, (_, i) => [Math.floor(i / 5), i % 5] as [number, number]),
  },
];

export function getLetterForNumber(num: number): BingoLetter {
  if (num <= 15) return 'B';
  if (num <= 30) return 'I';
  if (num <= 45) return 'N';
  if (num <= 60) return 'G';
  return 'O';
}

export function formatBallLabel(num: number): string {
  return `${getLetterForNumber(num)}-${num}`;
}

export function cellKey(row: number, col: number): string {
  return `${row}-${col}`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateRandomGrid(): (number | null)[][] {
  const columns: (number | null)[][] = [];
  for (let col = 0; col < 5; col++) {
    const { min, max } = COLUMN_RANGES[col];
    const pool: number[] = [];
    for (let n = min; n <= max; n++) {
      pool.push(n);
    }
    const picked = shuffle(pool).slice(0, 5);
    columns.push(picked);
  }

  const grid: (number | null)[][] = Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, col) => {
      if (row === 2 && col === 2) return null;
      return columns[col][row];
    })
  );

  return grid;
}

export function createStarterCards(): BingoCard[] {
  return generateBulkCards(6000, 1);
}

export function getCardSerial(card: BingoCard, fallbackIndex = 1): string {
  if (card.serial && card.serial.trim().length > 0) return card.serial;
  const match = card.name.match(/(\d+)/);
  const num = match ? Number(match[1]) : fallbackIndex;
  return `SN-${String(num).padStart(4, '0')}`;
}

export function generateBulkCards(count: number, startIndex = 1): BingoCard[] {
  const safeCount = Math.max(1, Math.min(10000, Math.floor(count)));
  const batchId = Date.now().toString(36);
  const cards: BingoCard[] = [];

  for (let i = 0; i < safeCount; i++) {
    const num = startIndex + i;
    const padded = String(num).padStart(4, '0');
    cards.push({
      id: `card-${batchId}-${i}`,
      serial: `SN-${padded}`,
      name: `Card #${padded}`,
      grid: generateRandomGrid(),
    });
  }

  return cards;
}

interface CandidatePattern {
  name: string;
  coords: [number, number][];
}

function getCandidatePatterns(pattern: WinPattern): CandidatePattern[] {
  if (pattern === 'four_corners') {
    return [
      {
        name: 'Four Corners',
        coords: [
          [0, 0],
          [0, 4],
          [4, 0],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'postage_stamp') {
    return [
      {
        name: 'Top-Left Stamp',
        coords: [
          [0, 0],
          [0, 1],
          [1, 0],
          [1, 1],
        ],
      },
      {
        name: 'Top-Right Stamp',
        coords: [
          [0, 3],
          [0, 4],
          [1, 3],
          [1, 4],
        ],
      },
      {
        name: 'Bottom-Left Stamp',
        coords: [
          [3, 0],
          [3, 1],
          [4, 0],
          [4, 1],
        ],
      },
      {
        name: 'Bottom-Right Stamp',
        coords: [
          [3, 3],
          [3, 4],
          [4, 3],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'small_diamond') {
    return [
      {
        name: 'Small Diamond',
        coords: [
          [1, 2],
          [2, 1],
          [2, 2],
          [2, 3],
          [3, 2],
        ],
      },
    ];
  }

  if (pattern === 'plus_sign') {
    return [
      {
        name: 'Plus Sign (+)',
        coords: [
          [0, 2],
          [1, 2],
          [2, 0],
          [2, 1],
          [2, 2],
          [2, 3],
          [2, 4],
          [3, 2],
          [4, 2],
        ],
      },
    ];
  }

  if (pattern === 'x_pattern') {
    return [
      {
        name: 'X Pattern',
        coords: [
          [0, 0],
          [1, 1],
          [2, 2],
          [3, 3],
          [4, 4],
          [0, 4],
          [1, 3],
          [3, 1],
          [4, 0],
        ],
      },
    ];
  }

  if (pattern === 'letter_t') {
    return [
      {
        name: 'Letter T',
        coords: [
          [0, 0],
          [0, 1],
          [0, 2],
          [0, 3],
          [0, 4],
          [1, 2],
          [2, 2],
          [3, 2],
          [4, 2],
        ],
      },
    ];
  }

  if (pattern === 'letter_l') {
    return [
      {
        name: 'Letter L',
        coords: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'letter_m') {
    return [
      {
        name: 'Letter M',
        coords: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
          [1, 1],
          [2, 2],
          [1, 3],
          [0, 4],
          [1, 4],
          [2, 4],
          [3, 4],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'letter_n') {
    return [
      {
        name: 'Letter N',
        coords: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
          [1, 1],
          [2, 2],
          [3, 3],
          [0, 4],
          [1, 4],
          [2, 4],
          [3, 4],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'letter_h') {
    return [
      {
        name: 'Letter H',
        coords: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
          [2, 1],
          [2, 2],
          [2, 3],
          [0, 4],
          [1, 4],
          [2, 4],
          [3, 4],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'letter_u') {
    return [
      {
        name: 'Letter U',
        coords: [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
          [0, 4],
          [1, 4],
          [2, 4],
          [3, 4],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'letter_z') {
    return [
      {
        name: 'Letter Z',
        coords: [
          [0, 0],
          [0, 1],
          [0, 2],
          [0, 3],
          [0, 4],
          [1, 3],
          [2, 2],
          [3, 1],
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
          [4, 4],
        ],
      },
    ];
  }

  if (pattern === 'outer_frame') {
    return [
      {
        name: 'Outer Frame',
        coords: [
          [0, 0],
          [0, 1],
          [0, 2],
          [0, 3],
          [0, 4],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
          [4, 4],
          [1, 4],
          [2, 4],
          [3, 4],
        ],
      },
    ];
  }

  if (pattern === 'blackout') {
    const coords: [number, number][] = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        coords.push([r, c]);
      }
    }
    return [{ name: 'Blackout', coords }];
  }

  // Standard line: 5 rows + 5 cols + 2 diagonals
  const patterns: CandidatePattern[] = [];

  for (let r = 0; r < 5; r++) {
    patterns.push({
      name: `Row ${r + 1}`,
      coords: [
        [r, 0],
        [r, 1],
        [r, 2],
        [r, 3],
        [r, 4],
      ],
    });
  }

  for (let c = 0; c < 5; c++) {
    patterns.push({
      name: `Column ${BINGO_LETTERS[c]}`,
      coords: [
        [0, c],
        [1, c],
        [2, c],
        [3, c],
        [4, c],
      ],
    });
  }

  patterns.push({
    name: 'Diagonal ↘',
    coords: [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
    ],
  });

  patterns.push({
    name: 'Diagonal ↙',
    coords: [
      [0, 4],
      [1, 3],
      [2, 2],
      [3, 1],
      [4, 0],
    ],
  });

  return patterns;
}

const CELL_KEY_MATRIX: string[][] = Array.from({ length: 5 }, (_, r) =>
  Array.from({ length: 5 }, (_, c) => `${r}-${c}`)
);

interface CachedCandidatePattern {
  name: string;
  coords: [number, number][];
  keys: string[];
}

const PATTERN_CACHE = new Map<WinPattern, CachedCandidatePattern[]>();

function getCachedCandidates(pattern: WinPattern): CachedCandidatePattern[] {
  let cached = PATTERN_CACHE.get(pattern);
  if (!cached) {
    cached = getCandidatePatterns(pattern).map((p) => ({
      name: p.name,
      coords: p.coords,
      keys: p.coords.map(([r, c]) => CELL_KEY_MATRIX[r][c]),
    }));
    PATTERN_CACHE.set(pattern, cached);
  }
  return cached;
}

const EMPTY_STRING_SET = new Set<string>();

export function evaluateCard(
  card: BingoCard,
  calledSet: Set<number>,
  pattern: WinPattern
): CardEvaluation {
  let matchedCount = 0;
  for (let r = 0; r < 5; r++) {
    const row = card.grid[r];
    for (let c = 0; c < 5; c++) {
      if (r === 2 && c === 2) continue;
      const val = row[c];
      if (val !== null && calledSet.has(val)) {
        matchedCount++;
      }
    }
  }

  const candidates = getCachedCandidates(pattern);
  const winningLines: WinningLineMatch[] = [];
  let winningCellKeys: Set<string> | null = null;
  let bestRemaining = Infinity;
  let neededNumbers: number[] | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const coords = candidate.coords;
    let missingCount = 0;
    let singleMissing = -1;

    for (let j = 0; j < coords.length; j++) {
      const r = coords[j][0];
      const c = coords[j][1];
      if (r === 2 && c === 2) continue;
      const val = card.grid[r][c];
      if (val === null || !calledSet.has(val)) {
        missingCount++;
        if (missingCount === 1 && val !== null) {
          singleMissing = val;
        } else if (missingCount > bestRemaining && bestRemaining > 1) {
          break;
        }
      }
    }

    if (missingCount === 0) {
      winningLines.push({ name: candidate.name, cells: candidate.keys });
      if (!winningCellKeys) winningCellKeys = new Set<string>();
      for (let k = 0; k < candidate.keys.length; k++) {
        winningCellKeys.add(candidate.keys[k]);
      }
      bestRemaining = 0;
    } else {
      if (missingCount < bestRemaining) {
        bestRemaining = missingCount;
      }
      if (missingCount === 1 && singleMissing !== -1) {
        if (!neededNumbers) {
          neededNumbers = [singleMissing];
        } else if (!neededNumbers.includes(singleMissing)) {
          neededNumbers.push(singleMissing);
        }
      }
    }
  }

  const isWinner = winningLines.length > 0;
  if (neededNumbers && neededNumbers.length > 1) {
    neededNumbers.sort((a, b) => a - b);
  }

  return {
    cardId: card.id,
    isWinner,
    winningLines,
    winningCellKeys: winningCellKeys ?? EMPTY_STRING_SET,
    matchedCount,
    bestRemaining: bestRemaining === Infinity ? 0 : bestRemaining,
    neededNumbers: isWinner || !neededNumbers ? [] : neededNumbers,
  };
}

export function validateCardGrid(grid: (number | null)[][]): {
  valid: boolean;
  errors: Record<string, string>;
  summaryError: string | null;
} {
  const errors: Record<string, string> = {};
  const seen = new Map<number, string>();

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (r === 2 && c === 2) continue;
      const key = cellKey(r, c);
      const val = grid[r][c];
      const { letter, min, max } = COLUMN_RANGES[c];

      if (val === null || Number.isNaN(val)) {
        errors[key] = `Enter a number (${min}–${max})`;
        continue;
      }

      if (!Number.isInteger(val) || val < min || val > max) {
        errors[key] = `${letter} must be ${min}–${max}`;
        continue;
      }

      if (seen.has(val)) {
        const prevKey = seen.get(val)!;
        errors[key] = `Duplicate ${val}`;
        if (!errors[prevKey]) {
          errors[prevKey] = `Duplicate ${val}`;
        }
      } else {
        seen.set(val, key);
      }
    }
  }

  const errorCount = Object.keys(errors).length;
  return {
    valid: errorCount === 0,
    errors,
    summaryError:
      errorCount > 0
        ? Object.values(errors)[0]
        : null,
  };
}

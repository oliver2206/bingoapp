export type BingoLetter = 'B' | 'I' | 'N' | 'G' | 'O';

export type WinPattern =
  | 'standard'
  | 'four_corners'
  | 'postage_stamp'
  | 'small_diamond'
  | 'plus_sign'
  | 'x_pattern'
  | 'letter_t'
  | 'letter_l'
  | 'letter_m'
  | 'letter_n'
  | 'letter_h'
  | 'letter_u'
  | 'letter_z'
  | 'outer_frame'
  | 'blackout';

export type CardFilter = 'all' | 'winners' | 'one_away' | 'three_to_go' | 'pinned';

export interface BingoCard {
  id: string;
  serial?: string;
  name: string;
  /** 5x5 matrix indexed as grid[row][col]. Center cell [2][2] is null (FREE). */
  grid: (number | null)[][];
}

export interface WinningLineMatch {
  name: string;
  cells: string[]; // "row-col" keys
}

export interface CardEvaluation {
  cardId: string;
  isWinner: boolean;
  winningLines: WinningLineMatch[];
  winningCellKeys: Set<string>;
  matchedCount: number; // out of 24 numbered cells
  bestRemaining: number; // fewest numbers needed to win
  neededNumbers: number[]; // numbers that complete a win if bestRemaining === 1
}

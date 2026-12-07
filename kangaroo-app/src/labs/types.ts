// What a lab is made of: a free-play area and a challenge of 5 puzzles.
// A puzzle is either multiple choice (drawn with the normal question card)
// or "build" (the child makes something, then presses Check).

import type { Question } from '../bank/types';

export type Level = 1 | 2 | 3;

/** A multiple-choice lab question. meta and optData let the tests re-solve it. */
export interface LabQuestion extends Question {
  meta: Record<string, unknown>;
  /** The data behind each option (for picture options), in option order. */
  optData?: unknown[];
}

export interface McPuzzle { kind: 'mc'; q: LabQuestion }

export interface BuildView {
  /** Pressing Check. Leave out for puzzles that report by themselves (games). */
  check?: () => { ok: boolean; tip?: string };
  /** Show one right answer. */
  reveal: () => void;
  /** Start the attempt again (games). */
  reset?: () => void;
}

export interface BuildPuzzle {
  kind: 'build';
  id: string;
  text: string;
  fig?: string;
  hint: string;
  steps: string[];
  trick: string;
  /** report(ok) is for puzzles without a Check button. */
  mount: (host: HTMLElement, report: (ok: boolean, tip?: string) => void) => BuildView;
}

export type Puzzle = McPuzzle | BuildPuzzle;

export interface PlayCtx {
  colour: string;
  /** Call on the first real interaction (counts as a play). */
  touched: () => void;
}

export interface LabModule {
  /** Free play. Return a cleanup function if timers or listeners were started. */
  play: (host: HTMLElement, ctx: PlayCtx) => void | (() => void);
  challenge: (seed: number, level: Level) => Puzzle;
}

// The whole question bank: hand-written questions plus generated ones.

import type { Question } from './types';
import { NUMBER_QUESTIONS } from './q-number';
import { LOGIC_QUESTIONS } from './q-logic';
import { SPACE_QUESTIONS } from './q-space';
import { fromGenId } from '../gen/questions';

export const BANK: Question[] = [...NUMBER_QUESTIONS, ...LOGIC_QUESTIONS, ...SPACE_QUESTIONS];

const BY_ID = new Map(BANK.map((q) => [q.id, q]));

/** Any question by id, hand-written or generated ("g:frac:123"). */
export function getQuestion(id: string): Question | undefined {
  return BY_ID.get(id) ?? fromGenId(id);
}

export type { Question } from './types';

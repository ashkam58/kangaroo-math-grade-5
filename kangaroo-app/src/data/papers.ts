// The real past papers that sit next to this app in the same folder.
// Only answer keys and topic tags live here: no question text is copied
// (the papers say "do not duplicate"). Open the PDF to read the questions.
//
// Keys for 2020-2023 were read from the bold, underlined letters on each
// PDF's answer page and checked against a picture of that page.
// The 2024 and 2025 "samples" are Parents' Contest papers: they mix questions
// from several grades, so a few are marked as beyond Grade 5-6.

import type { TopicId } from '../core/topics';

export interface Paper {
  year: 2020 | 2021 | 2022 | 2023 | 2024 | 2025;
  title: string;
  file: string;
  key: string;
  /** One topic per question, my best judgement from reading each question. */
  topics: TopicId[];
  /** Question numbers that are beyond Grade 5-6 (fine to skip). */
  beyond: number[];
  sample: boolean;
}

const t = (s: string) => s.trim().split(/\s+/) as TopicId[];

export const PAPERS: Paper[] = [
  {
    year: 2020, title: 'Grade 5–6, 2020', file: '2020-Grade 5 and 6.pdf', sample: false, beyond: [],
    key: 'EEDCEBAEEBADCCBADBBBDEADADDAEB',
    topics: t(`patterns words patterns puzzles mirrors logic words fractions mirrors words
               puzzles nets area words graphs logic digits views views fractions
               patterns area folding divis views games words folding counting graphs`),
  },
  {
    year: 2021, title: 'Grade 5–6, 2021', file: '2021-Grade 5 and 6.pdf', sample: false, beyond: [],
    key: 'BEAEDBBAADADBBCECBECBBADACBABA',
    topics: t(`digits fractions mirrors digits logic logic puzzles mirrors views views
               views logic digits graphs area games digits time mirrors logic
               views fractions gears words logic logic patterns digits logic puzzles`),
  },
  {
    year: 2022, title: 'Grade 5–6, 2022', file: '2022-Grade 5 and 6.pdf', sample: false, beyond: [],
    key: 'EEBDBACCCCCBDDAEEBACDCDCCDBBBD',
    topics: t(`area mirrors mirrors fractions words digits logic patterns area divis
               logic words digits area folding puzzles puzzles logic puzzles area
               patterns puzzles logic mirrors words divis nets views views logic`),
  },
  {
    year: 2023, title: 'Grade 5–6, 2023', file: '2023-Grade 5 and 6.pdf', sample: false, beyond: [],
    key: 'CDABBBCDCCBCDECDBDEBBDCCCBCCEC',
    topics: t(`patterns views area nets mirrors counting mirrors views digits views
               logic area mirrors divis puzzles counting logic logic patterns mirrors
               gears views games divis area counting fractions logic puzzles digits`),
  },
  {
    year: 2024, title: 'Sample 2024 (Parents’ Contest)', file: '2024_Sample.pdf', sample: true,
    beyond: [16, 25, 26, 28, 29, 30],
    key: 'CEECBDCCEDDDEBBCEDBEDCABADDBCB',
    topics: t(`logic mirrors logic mirrors area puzzles puzzles graphs digits time
               speed logic views patterns counting area logic logic area puzzles
               logic counting graphs area probability patterns nets counting digits folding`),
  },
  {
    year: 2025, title: 'Sample 2025 (Parents’ Contest)', file: '2025_Sample.pdf', sample: true,
    beyond: [27, 30],
    key: 'ECADCEDDBBBACBABADBCCDBBBCEEBB',
    topics: t(`mirrors counting views logic words views words logic words mirrors
               mirrors probability digits words patterns folding digits counting fractions digits
               fractions folding fractions logic puzzles area area counting logic area`),
  },
];

export const PAPER_BY_YEAR: Record<number, Paper> = Object.fromEntries(PAPERS.map((p) => [p.year, p]));

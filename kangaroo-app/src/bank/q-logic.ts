// Original questions: logic, number puzzles, counting, patterns, divisibility,
// clock & calendar, graphs & networks, games, and chance.

import type { Question } from './types';
import { cards, clockFace, grid, network, polyOnGrid, raw, spinner, INK } from './figs';

// Shared data so the verifier can rebuild each puzzle from the same numbers.
export const SUDOKU4 = {
  givens: [
    [0, 2, 0, 0],
    [0, 0, 1, 0],
    [2, 0, 0, 3],
    [0, 3, 0, 0],
  ],
  ask: [1, 1] as [number, number],
};

export const TRACE_GRAPHS: { n: number; edges: [number, number][]; pos: [number, number][] }[] = [
  // A: a square with both diagonals
  { n: 4, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]], pos: [[25, 105], [125, 105], [125, 25], [25, 25]] },
  // B: a plus sign (centre and four ends)
  { n: 5, edges: [[0, 1], [0, 2], [0, 3], [0, 4]], pos: [[75, 65], [75, 15], [135, 65], [75, 115], [15, 65]] },
  // C: a house (square and roof)
  { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 2]], pos: [[30, 115], [120, 115], [120, 55], [30, 55], [75, 12]] },
  // D: the letter H
  { n: 6, edges: [[0, 4], [4, 1], [2, 5], [5, 3], [4, 5]], pos: [[30, 15], [30, 115], [120, 15], [120, 115], [30, 65], [120, 65]] },
  // E: two separate triangles
  { n: 6, edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]], pos: [[15, 100], [65, 100], [40, 40], [85, 100], [135, 100], [110, 40]] },
];

export const ROADS = {
  names: ['Home', 'A', 'B', 'C', 'School'],
  edges: [[0, 1, 4], [0, 2, 2], [2, 1, 1], [1, 4, 5], [2, 3, 7], [3, 4, 2], [1, 3, 3]] as [number, number, number][],
};

export const WHEEL = {
  n: 6,
  edges: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] as [number, number][],
};

export const SPINNERS: [number, number][] = [[3, 8], [2, 5], [1, 3], [3, 10], [4, 9]];

const traceFig = (g: (typeof TRACE_GRAPHS)[number], label: string) =>
  network(g.pos.map(([x, y]) => ({ x, y, r: 7, fill: 'k' })), g.edges, { w: 150, h: 130, label, r: 7, edgeW: 4 });

const spinFig = ([k, n]: [number, number]) =>
  spinner(Array.from({ length: n }, (_, i) => ({ frac: 1 / n, fill: i < k ? 'r' : '.' })), { r: 58, label: `spinner with ${k} red parts out of ${n}` });

function beads(colours: string, label: string): string {
  const fills: Record<string, string> = { r: '#FF8A8E', b: '#7CC4FA', y: '#FFD966' };
  let body = `<line x1="10" y1="30" x2="${colours.length * 46 + 30}" y2="30" stroke="${INK}" stroke-width="3"/>`;
  [...colours].forEach((c, i) => { body += `<circle cx="${30 + i * 46}" cy="30" r="18" fill="${fills[c]}" stroke="${INK}" stroke-width="3"/>`; });
  body += `<text x="${colours.length * 46 + 34}" y="38" font-family="Fredoka, sans-serif" font-weight="700" font-size="26" fill="${INK}">…</text>`;
  return raw(colours.length * 46 + 70, 60, body, label, 520);
}

function matchsticks(): string {
  let body = '';
  const s = 54, x0 = 12, y0 = 12;
  const stick = (x1: number, y1: number, x2: number, y2: number) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#C9874A" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="${x2}" cy="${y2}" r="5" fill="#FF5A5F"/>`;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * s;
    if (i === 0) body += stick(x, y0 + s, x, y0);
    body += stick(x, y0, x + s, y0) + stick(x, y0 + s, x + s, y0 + s) + stick(x + s, y0 + s, x + s, y0);
  }
  return raw(3 * s + 24, s + 24, body, '3 squares in a row made of 10 matchsticks', 260);
}

function numberTriangle(): string {
  const rows = [[1], [2, 3], [4, 5, 6], [7, 8, 9, 10]];
  let body = '';
  rows.forEach((r, i) => r.forEach((n, j) => {
    const x = 150 + (j - (r.length - 1) / 2) * 52, y = 28 + i * 46;
    body += `<rect x="${x - 21}" y="${y - 19}" width="42" height="38" rx="9" fill="#C5E063" stroke="${INK}" stroke-width="2.5"/>`;
    body += `<text x="${x}" y="${y + 1}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="600" font-size="21" fill="${INK}">${n}</text>`;
  }));
  body += `<text x="150" y="${28 + 4 * 46}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="26" fill="${INK}">⋮</text>`;
  return raw(300, 230, body, 'numbers in rows: 1; 2 3; 4 5 6; 7 8 9 10; and so on', 300);
}

export const LOGIC_QUESTIONS: Question[] = [
  // ======================= LOGIC =======================
  {
    id: 'logic-A1', topic: 'logic', band: 'A', lesson: 1,
    text: 'Ali, Bea and Cy each have one pet: a cat, a dog or a fish. Ali does not have the cat. Bea has the dog. Who has the fish?',
    opts: ['Ali', 'Bea', 'Cy', 'Ali or Cy', 'We cannot tell'], ans: 0,
    hint: 'Bea has the dog. So the cat and the fish belong to Ali and Cy.',
    steps: ['Bea has the dog, so Ali and Cy have the cat and the fish.', 'Ali does not have the cat, so Ali has the **fish** (and Cy has the cat).'],
    trick: 'Cross it out',
  },
  {
    id: 'logic-A2', topic: 'logic', band: 'A', lesson: 5,
    text: 'Four children wait in a queue. Dan is somewhere in front of Eva. Fay is somewhere behind Eva. Gus is somewhere in front of Dan. Who is at the back of the queue?',
    opts: ['Dan', 'Eva', 'Fay', 'Gus', 'We cannot tell'], ans: 2,
    hint: 'Put the clues together into one chain from front to back.',
    steps: ['Gus is in front of Dan, Dan is in front of Eva, and Eva is in front of Fay.', 'So the order from the front is Gus, Dan, Eva, Fay.', '**Fay** is at the back.'],
    trick: 'Line it up',
  },
  {
    id: 'logic-A3', topic: 'logic', band: 'A', lesson: 1,
    text: 'A drawer is full of red, blue and green socks, all mixed up. In the dark, Pat takes socks out one at a time. How many must he take to be **sure** that two of them are the same colour?',
    opts: ['2', '3', '4', '5', '6'], ans: 2,
    hint: 'Think of the unluckiest case: how many socks could all be different colours?',
    steps: ['In the unluckiest case the first 3 socks are red, blue and green: all different.', 'The 4th sock must match one of them, because there are only 3 colours.', 'So **4** socks make it certain.'],
    trick: 'Think of the unluckiest case',
  },
  {
    id: 'logic-A4', topic: 'logic', band: 'A', lesson: 5,
    text: 'Ana, Bo, Cal and Dee ran a race. Ana finished ahead of Bo. Cal finished right after Ana. Bo was not last. Who was last?',
    opts: ['Ana', 'Bo', 'Cal', 'Dee', 'We cannot tell'], ans: 3,
    hint: 'Ana and Cal are next to each other, with Ana first. Where can Bo go?',
    steps: ['Ana is directly followed by Cal, and Bo comes after Ana. So Ana and Cal are both ahead of Bo.', 'Bo is not last, so someone finishes after Bo. The only one left is Dee.', 'The order is Ana, Cal, Bo, Dee: **Dee** was last.'],
    trick: 'Line it up',
  },
  {
    id: 'logic-B1', topic: 'logic', band: 'B', lesson: 3,
    text: 'A treasure is in one of three boxes. **Exactly one** of these signs is true.\n\nSign 1: "The treasure is in box 1."\nSign 2: "The treasure is not in box 2."\nSign 3: "The treasure is not in box 1."\n\nWhere is the treasure?',
    opts: ['Box 1', 'Box 2', 'Box 3', 'Box 1 or box 3', 'We cannot tell'], ans: 1,
    hint: 'Try each box in turn and count how many signs would be true.',
    steps: ['If it is in box 1: signs 1 and 2 are true. That is two, too many.', 'If it is in box 3: signs 2 and 3 are true. Two again.', 'If it is in **box 2**: only sign 3 is true. Exactly one! ✓'],
    trick: 'Test each case',
  },
  {
    id: 'logic-B2', topic: 'logic', band: 'B', lesson: 2,
    text: 'On Truth Island, knights always tell the truth and knaves always lie. Ava says: "Bo is a knave." Bo says: "Ava and I are the same type." What are they?',
    opts: ['Both knights', 'Both knaves', 'Ava a knight, Bo a knave', 'Ava a knave, Bo a knight', 'We cannot tell'], ans: 2,
    hint: 'Suppose Ava is a knight. What does that make Bo? Does Bo\'s sentence fit?',
    steps: ['Suppose Ava is a knight. Then Bo is a knave, so Bo\'s sentence must be false. They really are different types, so it is false. ✓', 'Suppose Ava is a knave. Then Bo is a knight, so Bo\'s sentence must be true. But a knave and a knight are not the same type. ✗', 'So **Ava is a knight and Bo is a knave**.'],
    trick: 'Suppose, then check',
  },
  {
    id: 'logic-B3', topic: 'logic', band: 'B', lesson: 1,
    text: 'Ann, Ben and Cat play the piano, the drums and the violin, one each.\n\nAnn does not play the drums.\nCat is the violinist\'s best friend.\nBen walks to school with the violinist.\nThe pianist is older than Cat.\n\nWhat does Ben play?',
    opts: ['The piano', 'The drums', 'The violin', 'Nothing', 'We cannot tell'], ans: 0,
    hint: 'Clues 2 and 3 tell you who is NOT the violinist.',
    steps: ['Cat and Ben are both with the violinist, so neither of them plays the violin. Ann does.', 'The pianist is older than Cat, so Cat is not the pianist. Cat plays the drums.', 'That leaves **the piano** for Ben.'],
    trick: 'Cross it out',
  },
  {
    id: 'logic-B4', topic: 'logic', band: 'B', lesson: 1,
    text: 'Five boxes A, B, C, D and E hold 1, 2, 3, 4 and 5 sweets, a different number each.\n\nBox C has 5 sweets.\nBox A has more than box B.\nBox D has 1 fewer than box A.\nBox E has an even number.\n\nHow many sweets are in box B?',
    opts: ['1', '2', '3', '4', '5'], ans: 0,
    hint: 'A and D are next-door numbers. Try the possible pairs.',
    steps: ['A and D are 1 apart, with A bigger: (A, D) is (2, 1), (3, 2) or (4, 3).', 'If A = 2, B must be smaller than 2, so B = 1, but D is 1. ✗', 'If A = 3 or A = 4, E takes the even number left over, and B is the last number: it is 1 both times. So box B has **1** sweet.'],
    trick: 'Test each case',
  },
  {
    id: 'logic-C1', topic: 'logic', band: 'C', lesson: 2,
    text: 'Five friends sit in a circle. Each one is either a truth-teller or a liar. Every one of them says: "All the others are liars." How many of them are liars?',
    opts: ['0', '1', '2', '3', '4'], ans: 4,
    hint: 'Can they all be liars? Can two of them be truth-tellers?',
    steps: ['If all five were liars, then "all the others are liars" would be true. A liar cannot say something true. ✗', 'If two were truth-tellers, each would be saying "all the others are liars" while another truth-teller is there. That is false. ✗', 'So there is exactly one truth-teller, and **4** liars. Check: each liar\'s sentence is false because of the truth-teller. ✓'],
    trick: 'Suppose, then check',
  },
  {
    id: 'logic-C2', topic: 'logic', band: 'C', lesson: 3,
    text: 'One of four children broke a vase.\n\nAda: "It was Bo."\nBo: "It was Dot."\nCy: "It was not me."\nDot: "Bo is lying."\n\n**Only one** of them is telling the truth. Who broke the vase?',
    opts: ['Ada', 'Bo', 'Cy', 'Dot', 'We cannot tell'], ans: 2,
    hint: 'Bo and Dot cannot both be lying or both telling the truth. So one of them is the truth-teller.',
    steps: ['Dot says Bo is lying, so exactly one of Bo and Dot tells the truth.', 'That means Ada and Cy must both be lying.', 'Cy lies when he says "It was not me", so **Cy** did it. Check: Ada is wrong, Bo is wrong, Dot is right. Only one truth. ✓'],
    trick: 'Find the pair that disagree',
  },
  {
    id: 'logic-C3', topic: 'logic', band: 'C', lesson: 7,
    fig: grid(['....', '....', '....', '....'], {
      cell: 58, label: 'a 4 by 4 grid with some numbers filled in and a question mark',
      marks: SUDOKU4.givens.map((row, r) => row.map((v, c) => (v ? String(v) : r === SUDOKU4.ask[0] && c === SUDOKU4.ask[1] ? '?' : null))),
    }),
    text: 'Fill the grid with 1, 2, 3 and 4 so that every row, every column and each of the four 2 × 2 corner squares contains each number once. Which number goes where the **?** is?',
    opts: ['1', '2', '3', '4', 'It cannot be filled'], ans: 3,
    hint: 'Look at the top-left 2 × 2 square and the row and column through the ?.',
    steps: ['The ? is in row 2, which already has a 1. Its column already has a 2 and a 3.', 'So the ? cannot be 1, 2 or 3.', 'It must be **4**.'],
    trick: 'Cross it out',
  },
  {
    id: 'logic-C4', topic: 'logic', band: 'C', lesson: 3,
    text: 'I am thinking of a whole number from 1 to 20.\n\nKim says: "It is odd."\nLee says: "It is a square number."\nMax says: "It is more than 10."\nNia says: "It is a multiple of 9."\n\n**Exactly one** of them is wrong. What is my number?',
    opts: ['1', '9', '15', '16', '18'], ans: 1,
    hint: 'Try each option and count how many of the four sentences are false.',
    steps: ['1: not more than 10 and not a multiple of 9. Two wrong. ✗', '9: odd ✓, square ✓, more than 10 ✗, multiple of 9 ✓. Exactly one wrong! ✓', 'Checking 15, 16 and 18 gives two wrong each. So the number is **9**.'],
    trick: 'Try the options',
  },

  // ======================= NUMBER PUZZLES =======================
  {
    id: 'puzzles-A1', topic: 'puzzles', band: 'A', lesson: 1,
    fig: network([{ x: 150, y: 110 }, { x: 150, y: 35 }, { x: 150, y: 185 }, { x: 70, y: 110 }, { x: 230, y: 110 }], [[1, 0], [0, 2], [3, 0], [0, 4]], { w: 300, h: 220, r: 26, label: 'five circles in a plus shape: a middle one and four around it' }),
    text: 'Put the numbers 1, 2, 3, 4 and 5 in the five circles, one in each, so that the three numbers across add up to 10 and the three numbers down add up to 10. Which number must be in the middle?',
    opts: ['1', '2', '3', '4', '5'], ans: 4,
    hint: 'The middle number is counted in both lines. Add both lines together.',
    steps: ['The two lines together add up to 10 + 10 = 20.', 'All five numbers add up to 15. The middle one is counted twice, so 20 − 15 = 5 is the extra.', 'The middle number is **5**. (For example 1, 5, 4 across and 2, 5, 3 down.)'],
    trick: 'Use the total',
  },
  {
    id: 'puzzles-B1', topic: 'puzzles', band: 'B', lesson: 2,
    fig: network([
      { x: 150, y: 28, fill: 'p' }, { x: 40, y: 205, fill: 'p' }, { x: 260, y: 205, fill: 'p' },
      { x: 95, y: 116 }, { x: 205, y: 116 }, { x: 150, y: 205 },
    ], [[0, 3], [3, 1], [0, 4], [4, 2], [1, 5], [5, 2]], { w: 300, h: 235, r: 25, label: 'a triangle with a circle at each corner and in the middle of each side' }),
    text: 'The numbers 1 to 6 go in the circles of the triangle, one in each, so that the three numbers along every side add up to 9. Which numbers are in the corners?',
    opts: ['1, 2, 3', '4, 5, 6', '1, 3, 5', '2, 4, 6', '1, 2, 6'], ans: 0,
    hint: 'Corner numbers are in two sides each. Add up all three sides.',
    steps: ['The three sides together add up to 3 × 9 = 27.', 'All six numbers add up to 21, but each corner is counted twice. So the corners add up to 27 − 21 = 6.', 'Three different numbers that add up to 6: **1, 2, 3**. (Sides: 1-6-2, 2-4-3, 3-5-1.)'],
    trick: 'Corners count twice',
  },
  {
    id: 'puzzles-C1', topic: 'puzzles', band: 'C', lesson: 2,
    fig: network([
      { x: 150, y: 125, fill: 'p' },
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ x: Math.round(150 + 95 * Math.cos((i * Math.PI) / 3 - Math.PI / 2)), y: Math.round(125 + 95 * Math.sin((i * Math.PI) / 3 - Math.PI / 2)) })),
    ], [[1, 4], [2, 5], [3, 6]], { w: 300, h: 250, r: 24, label: 'seven circles: one in the centre and six around it; three lines go through the centre' }),
    text: 'The numbers 1 to 7 go in the seven circles, one in each, so that the three numbers on each of the three straight lines have the same sum. How many different numbers could go in the centre?',
    opts: ['1', '2', '3', '4', '7'], ans: 2,
    hint: 'The six outside numbers split into three pairs with the same sum. What must their total be?',
    steps: ['If c is in the centre, the six outer numbers add up to 28 − c, and they form 3 pairs with equal sums. So 28 − c must divide by 3.', 'That works for c = 1, 4 or 7.', 'Each one really works: centre 1 with pairs adding to 9, centre 4 with pairs adding to 8, centre 7 with pairs adding to 7. So **3** numbers are possible.'],
    trick: 'Use the total',
  },

  // ======================= COUNTING =======================
  {
    id: 'counting-A1', topic: 'counting', band: 'A', lesson: 1,
    fig: grid(['...', '...', '...'], { cell: 56, label: 'a 3 by 3 grid of squares' }),
    text: 'How many squares of any size can you find in this 3 × 3 grid?',
    opts: ['9', '10', '13', '14', '15'], ans: 3,
    hint: 'Count the 1 × 1 squares, then the 2 × 2 squares, then the 3 × 3 square.',
    steps: ['1 × 1 squares: 9.', '2 × 2 squares: 4 (top-left, top-right, bottom-left, bottom-right).', '3 × 3 squares: 1. Total: 9 + 4 + 1 = **14**.'],
    trick: 'Count by size',
  },
  {
    id: 'counting-B1', topic: 'counting', band: 'B', lesson: 1,
    text: 'Ana has 3 T-shirts and 4 pairs of shorts. She can also choose to wear a cap or no cap. How many different outfits can she make?',
    opts: ['9', '12', '14', '20', '24'], ans: 4,
    hint: 'For each T-shirt, how many choices of shorts? Then cap or no cap doubles it.',
    steps: ['T-shirt and shorts: 3 × 4 = 12 ways.', 'Each of those can be with a cap or without: 12 × 2 = **24**.'],
    trick: 'Multiply the choices',
  },
  {
    id: 'counting-C1', topic: 'counting', band: 'C', lesson: 2,
    fig: polyOnGrid([], { w: 3, h: 3, cell: 60, label: 'a 3 by 3 grid of streets from A at the bottom left to B at the top right', marks: [{ x: -0.1, y: 3.15, text: 'A' }, { x: 3.1, y: -0.15, text: 'B' }] }),
    text: 'Roo walks along the grid lines from A to B. She only ever walks **right** or **up**. How many different routes can she take?',
    opts: ['9', '12', '16', '20', '27'], ans: 3,
    hint: 'Write at each corner how many ways there are to reach it. Each number is the sum of the one below and the one to the left.',
    steps: ['Every corner on the bottom edge and on the left edge can be reached in only 1 way.', 'Each other corner: add the number below it and the number to its left (2, 3, 4 … then 6, 10 …).', 'The top-right corner B gets **20**.'],
    trick: 'Add up the ways at each corner',
  },

  // ======================= PATTERNS =======================
  {
    id: 'patterns-A1', topic: 'patterns', band: 'A', lesson: 1,
    fig: beads('rbbyrbby', 'beads in a repeating pattern: red, blue, blue, yellow, red, blue, blue, yellow'),
    text: 'Beads are threaded in a repeating pattern: red, blue, blue, yellow, red, blue, blue, yellow, … What colour is the 30th bead?',
    opts: ['Red', 'Blue', 'Yellow', 'Green', 'We cannot tell'], ans: 1,
    hint: 'The pattern repeats every 4 beads. Where does bead 28 end?',
    steps: ['The pattern repeats every 4 beads, so bead 28 is the last bead of a repeat (yellow).', 'Bead 29 starts a new repeat: red. Bead 30 is the second one: **blue**.'],
    trick: 'Find the cycle',
  },
  {
    id: 'patterns-B1', topic: 'patterns', band: 'B', lesson: 3,
    fig: matchsticks(),
    text: 'A row of 1 square needs 4 matchsticks, 2 squares need 7, and 3 squares need 10. How many matchsticks are needed for a row of 15 squares?',
    opts: ['31', '45', '46', '48', '60'], ans: 2,
    hint: 'Each new square adds the same number of sticks. How many?',
    steps: ['The first square needs 4 sticks. Each new square needs 3 more.', 'For 15 squares: 4 + 14 × 3 = 4 + 42 = **46**.', '(Or: 1 stick to start, then 3 for every square: 1 + 15 × 3 = 46.)'],
    trick: 'Find the step',
  },
  {
    id: 'patterns-C1', topic: 'patterns', band: 'C', lesson: 2,
    fig: numberTriangle(),
    text: 'The numbers 1, 2, 3, … are written in rows: 1 in row 1, then 2 and 3 in row 2, then 4, 5, 6 in row 3, and so on. Each row has one more number than the row before. In which row is the number 50?',
    opts: ['7', '8', '9', '10', '11'], ans: 3,
    hint: 'Find the last number of each row: 1, 3, 6, 10, …',
    steps: ['The last numbers of the rows are 1, 3, 6, 10, 15, 21, 28, 36, 45, 55 (add 2, then 3, then 4, …).', 'Row 9 ends with 45 and row 10 ends with 55.', 'So 50 is in row **10**.'],
    trick: 'Look at the end of each row',
  },

  // ======================= DIVISIBILITY =======================
  {
    id: 'divis-A1', topic: 'divis', band: 'A', lesson: 1,
    text: 'Which number of sweets can be shared equally between 2 children, **and** between 3 children, **and** between 5 children, with none left over?',
    opts: ['25', '40', '45', '60', '75'], ans: 3,
    hint: 'It must be even, end in 0 or 5, and have a digit sum that divides by 3.',
    steps: ['Shared by 2: it must be even. That rules out 25, 45 and 75.', 'Shared by 3: the digit sum must divide by 3. 40 has digit sum 4: no. 60 has digit sum 6: yes.', 'Shared by 5: 60 ends in 0. So the answer is **60**.'],
    trick: 'Use the divisibility rules',
  },
  {
    id: 'divis-B1', topic: 'divis', band: 'B', lesson: 2,
    text: 'What is the remainder when 2026 is divided by 9?',
    opts: ['0', '1', '2', '4', '8'], ans: 1,
    hint: 'A number has the same remainder when divided by 9 as its digit sum.',
    steps: ['The digit sum of 2026 is 2 + 0 + 2 + 6 = 10.', '10 divided by 9 leaves remainder 1.', 'So 2026 ÷ 9 leaves remainder **1**. (2026 = 9 × 225 + 1.)'],
    trick: 'Digit sums for 3 and 9',
  },
  {
    id: 'divis-C1', topic: 'divis', band: 'C', lesson: 2,
    text: 'Three lighthouses flash every 6, 8 and 10 seconds. They all flash together at exactly 9:00:00. When do they next all flash together?',
    opts: ['9:00:24', '9:01:20', '9:02:00', '9:04:00', '9:08:00'], ans: 2,
    hint: 'Find the smallest number that is a multiple of 6, of 8 and of 10.',
    steps: ['Multiples of 10: 10, 20, 30, … Which ones are also multiples of 8? 40, 80, 120, …', 'Which of those divide by 6? 40 no, 80 no, 120 yes.', 'So after 120 seconds = 2 minutes: **9:02:00**.'],
    trick: 'Lowest common multiple',
  },

  // ======================= CLOCK & CALENDAR =======================
  {
    id: 'time-A1', topic: 'time', band: 'A', lesson: 1,
    fig: clockFace(6, 45, { label: 'a clock showing 6:45' }),
    text: 'A film starts at 6:45 pm and lasts 1 hour 50 minutes. When does it end?',
    opts: ['7:35 pm', '8:25 pm', '8:35 pm', '8:45 pm', '9:35 pm'], ans: 2,
    hint: 'Add 2 hours, then take away the 10 minutes you added too many.',
    steps: ['6:45 pm + 2 hours = 8:45 pm.', '1 hour 50 minutes is 10 minutes less than 2 hours.', '8:45 pm − 10 minutes = **8:35 pm**.'],
    trick: 'Round, then fix',
  },
  {
    id: 'time-B1', topic: 'time', band: 'B', lesson: 2,
    text: '1 March is a Monday. What day of the week is 1 April in the same year?',
    opts: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], ans: 3,
    hint: 'March has 31 days. Every 7 days the weekday comes round again.',
    steps: ['1, 8, 15, 22 and 29 March are all Mondays.', 'So 30 March is Tuesday and 31 March is Wednesday.', '1 April is the next day: **Thursday**. (31 = 4 × 7 + 3, so move 3 days on from Monday.)'],
    trick: 'Cycles of 7',
  },
  {
    id: 'time-C1', topic: 'time', band: 'C', lesson: 3,
    fig: cards(['2', '0', '2', '6'], { label: 'digit cards 2, 0, 2, 6' }),
    text: 'A digital clock shows hours and minutes from 00:00 to 23:59. How many different times in one day use exactly the four digits 2, 0, 2 and 6 (in any order)?',
    opts: ['2', '3', '4', '5', '6'], ans: 2,
    hint: 'The hours must be 00 to 23 and the minutes 00 to 59. Can the 6 go in the hours?',
    steps: ['The first hour digit must be 0, 1 or 2, and the first minute digit must be 0 to 5. So the 6 must be the last digit of the hours or of the minutes.', '6 in the hours: 06:22. 6 at the end of the minutes: 02:26, 20:26 and 22:06.', 'That is **4** times. (20:62 or 26:02 are not real times.)'],
    trick: 'Organised list',
  },

  // ======================= GRAPHS & NETWORKS =======================
  {
    id: 'graphs-A1', topic: 'graphs', band: 'A', lesson: 1,
    text: 'Which drawing can you draw in one go, without lifting your pencil and without going over any line twice?',
    opts: TRACE_GRAPHS.map((g, i) => traceFig(g, `drawing ${'ABCDE'[i]}`)), ans: 2,
    hint: 'Count the lines at each dot. A one-stroke drawing has at most 2 dots with an odd number of lines.',
    steps: ['At each dot, count how many lines meet. An odd number means the pencil must start or finish there.', 'A one-stroke drawing can have only 0 or 2 odd dots, and it must be all in one piece.', 'The square with both diagonals has 4 odd dots, the plus has 4, the H has 6, and the two triangles are not joined. The **house** has just 2 odd dots: start at one and finish at the other.'],
    trick: 'Count the odd dots',
  },
  {
    id: 'graphs-B1', topic: 'graphs', band: 'B', lesson: 1,
    fig: network([
      { x: 40, y: 120, label: 'H', fill: 'y', r: 24 }, { x: 170, y: 40, label: 'A', r: 22 }, { x: 140, y: 200, label: 'B', r: 22 },
      { x: 300, y: 170, label: 'C', r: 22 }, { x: 380, y: 60, label: 'S', fill: 'g', r: 24 },
    ], ROADS.edges.map(([a, b, d]) => [a, b, `${d}`] as [number, number, string]), { w: 420, h: 240, label: 'a map of roads with lengths in km between Home H, A, B, C and School S' }),
    text: 'The map shows roads and their lengths in km. What is the shortest distance from Home (H) to School (S)?',
    opts: ['7 km', '8 km', '9 km', '10 km', '11 km'], ans: 1,
    hint: 'The direct-looking road is not always shortest. Find the shortest way to reach A first.',
    steps: ['To reach A: straight there is 4 km, but H → B → A is 2 + 1 = 3 km.', 'From A to S: straight is 5 km (total 8), or A → C → S is 3 + 2 = 5 km (total 8 too).', 'H → B → C → S is 2 + 7 + 2 = 11 km. The shortest is **8 km**.'],
    trick: 'Shortest way to each dot',
  },
  {
    id: 'graphs-C1', topic: 'graphs', band: 'C', lesson: 2,
    fig: network([
      { x: 150, y: 125, label: 'P', fill: 's' },
      ...[0, 1, 2, 3, 4].map((i) => ({ x: Math.round(150 + 100 * Math.cos((i * 2 * Math.PI) / 5 - Math.PI / 2)), y: Math.round(125 + 100 * Math.sin((i * 2 * Math.PI) / 5 - Math.PI / 2)), fill: 's' })),
    ], WHEEL.edges, { w: 300, h: 245, r: 22, label: 'a town P in the middle joined to five towns in a ring; neighbours in the ring are joined too' }),
    text: 'Each town gets a flag. Two towns joined by a road must have flags of different colours. What is the **smallest** number of colours needed?',
    opts: ['2', '3', '4', '5', '6'], ans: 2,
    hint: 'The middle town touches all the others. How many colours does the ring of five need?',
    steps: ['Going round the ring of 5 towns, colours would have to alternate, but 5 is odd, so 2 colours are not enough for the ring: it needs 3.', 'The middle town is joined to all five ring towns, so it needs a colour of its own.', '3 + 1 = **4** colours.'],
    trick: 'Odd rings need 3 colours',
  },

  // ======================= GAMES & STRATEGY =======================
  {
    id: 'games-A1', topic: 'games', band: 'A', lesson: 1,
    text: 'There are 7 counters. Two players take turns to take 1 or 2 counters. Whoever takes the **last** counter wins. Ana goes first. How many counters should she take to be sure to win?',
    opts: ['1', '2', 'Either 1 or 2', 'She cannot be sure to win', 'It does not matter'], ans: 0,
    hint: 'If you leave 3 counters, your opponent is stuck. What about 6?',
    steps: ['Whoever faces 3 counters loses: if they take 1 or 2, the other player takes the rest.', 'In the same way, leaving 6 is a trap: whatever the other player takes, you can bring it down to 3.', 'So Ana takes **1** counter and leaves 6. Then she always leaves a multiple of 3.'],
    trick: 'Work back from the end',
  },
  {
    id: 'games-B1', topic: 'games', band: 'B', lesson: 1,
    text: 'There are 10 counters. Two players take turns to take 1, 2 or 3 counters. Whoever takes the **last** counter **loses**. You go first. How many should you take to be sure to win?',
    opts: ['1', '2', '3', 'Any number works', 'You cannot be sure to win'], ans: 0,
    hint: 'You want your opponent to be left with just 1 counter at the end. What should you leave before that?',
    steps: ['If your opponent has to move with 1 counter left, they lose.', 'From 5 counters, whatever they take (1, 2 or 3), you can leave 1. So leaving 5 wins; so does leaving 9.', 'From 10, take **1** to leave 9. Then keep leaving 5 and then 1.'],
    trick: 'Work back from the end',
  },
  {
    id: 'games-C1', topic: 'games', band: 'C', lesson: 1,
    text: 'Two players count up from 0. On each turn a player adds 1, 2 or 3 to the total and says the new total. Whoever says **20** wins. Who can always win, and how?',
    opts: ['The first player, by saying 3 first', 'The first player, by saying 1 first', 'The second player, by always saying a multiple of 4', 'The second player, by always saying an odd number', 'Nobody can be sure to win'], ans: 2,
    hint: 'If you say 16, can your opponent stop you saying 20?',
    steps: ['If you say 16, the other player says 17, 18 or 19, and you can always reach 20.', 'The same works one step earlier: say 12 to make sure you can say 16, and so on: 4, 8, 12, 16, 20.', 'The first player can only say 1, 2 or 3, never 4. So **the second player wins by always saying a multiple of 4**.'],
    trick: 'Work back from the end',
  },

  // ======================= CHANCE & SPEED =======================
  {
    id: 'probability-A1', topic: 'probability', band: 'A', lesson: 1,
    text: 'A bag has 3 red, 5 blue and 2 green marbles. You take one without looking. Which colour are you most likely to get?',
    opts: ['Red', 'Blue', 'Green', 'They are all equally likely', 'We cannot tell'], ans: 1,
    hint: 'Which colour has the most marbles?',
    steps: ['There are more blue marbles (5) than red (3) or green (2).', 'So **blue** is the most likely. (The chance is 5 out of 10.)'],
    trick: 'More of it, more likely',
  },
  {
    id: 'probability-B1', topic: 'probability', band: 'B', lesson: 1,
    text: 'Each spinner is cut into equal parts. Which spinner gives the **best** chance of landing on red?',
    opts: SPINNERS.map(spinFig), ans: 4,
    hint: 'Write each chance as a fraction: red parts out of all parts. Then compare.',
    steps: ['The chances are {3/8}, {2/5}, {1/3}, {3/10} and {4/9}.', 'Compare with a half: {4/9} is only {1/2} of a part short of a half; the others are further away.', 'In decimals: 0.375, 0.4, 0.33, 0.3 and 0.44. The best is **spinner E** ({4/9}).'],
    trick: 'Compare with a half',
  },
  {
    id: 'probability-C1', topic: 'probability', band: 'C', lesson: 1,
    text: 'Two ordinary dice are rolled. What is the chance that the two numbers add up to 10?',
    opts: ['{1/6}', '{1/9}', '{1/12}', '{1/18}', '{1/36}'], ans: 2,
    hint: 'There are 6 × 6 = 36 equally likely results. How many of them add up to 10?',
    steps: ['Totals of 10: 4 + 6, 5 + 5 and 6 + 4. That is 3 results.', 'Out of 36 results, 3 give 10: {3/36}.', '{3/36} = **{1/12}**.'],
    trick: 'Make a table of all results',
  },
];

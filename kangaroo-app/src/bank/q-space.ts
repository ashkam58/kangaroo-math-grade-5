// Original questions: nets, cube stacks & views, folding, mirrors & turns,
// gears, and perimeter & area. Spatial ones are built from data, and the
// verifier folds, turns and counts that same data by brute force.

import type { Question } from './types';
import { cube3, foldSteps, gearsFig, grid, iso, netFig, polyOnGrid, sheet, digital, type FoldDir, type Gear } from './figs';

// ---------- data the verifier also uses ----------

export const NET_A1 = [
  [' x  ', 'xxxx', ' x  '],
  ['xx  ', ' xx ', '  xx'],
  ['xxx  ', '  xxx'],
  ['xxxx', 'x  x'],
  ['x   ', 'xxxx', '   x'],
];

export const NET_B1 = { rows: ['x   ', 'xxx ', '  xx'], labels: ['star', 'dot', 'heart', 'tri', 'sq', 'moon'], ask: 'star', opts: ['heart', 'dot', 'sq', 'tri', 'moon'] };

export const NET_C1 = {
  rows: [' x  ', 'xxxx', ' x  '], labels: ['star', 'dot', 'heart', 'tri', 'sq', 'moon'],
  /** Cube pictures: [top, left, right]. */
  opts: [['sq', 'heart', 'dot'], ['sq', 'tri', 'star'], ['star', 'moon', 'dot'], ['sq', 'star', 'tri'], ['dot', 'tri', 'sq']] as [string, string, string][],
};

export const STACK_A1 = [[3, 1], [2, 1]];
export const STACK_B1 = { top: [[1, 3, 2], [2, 1, 1]], opts: [[1, 3, 2], [2, 1, 1], [2, 3, 2], [2, 3, 1], [3, 2]] };
export const STACK_C1 = { front: [3, 1, 2], side: [2, 3] };

export const FOLD_A1 = { n: 4, folds: ['L'] as FoldDir[], hole: [1, 0] as [number, number], opts: [[[1, 0], [1, 2]], [[1, 0], [1, 3]], [[1, 0]], [[1, 0], [2, 0]], [[1, 0], [1, 1]]] as [number, number][][] };
export const FOLD_B1 = { n: 4, folds: ['L', 'U'] as FoldDir[], hole: [0, 1] as [number, number], opts: [[[0, 1], [0, 2]], [[0, 1], [3, 1]], [[0, 0], [0, 3], [3, 0], [3, 3]], [[0, 1], [0, 2], [3, 1], [3, 2]], [[0, 1], [0, 2], [1, 1], [1, 2]]] as [number, number][][] };

export const TURN_A1 = { start: ['rb.', 'y..', '...'], opts: [['.br', '..y', '...'], ['...', '..y', '.br'], ['...', 'y..', 'rb.'], ['.yr', '..b', '...'], ['...', 'b..', 'ry.']] };
export const MIRROR_CLOCK_B1 = { real: '12:05', opts: ['20:51', '12:05', '15:02', '21:05', '12:50'] };
export const TURN_C1 = { start: ['rb.', 'y..', 'yg.'], opts: [['yyr', 'g.b', '...'], ['...', 'g.b', 'yyr'], ['ryy', 'b.g', '...'], ['...', 'b.g', 'ryy'], ['.br', '..y', '.gy']] };

export const GEARS_A1: Gear[] = [
  { x: 50, y: 70, r: 34, teeth: 12, label: 'A' },
  { x: 106, y: 70, r: 26, teeth: 9, label: 'B', fill: '#9EE6EE' },
  { x: 162, y: 70, r: 34, teeth: 12, label: 'C' },
  { x: 218, y: 70, r: 26, teeth: 9, label: 'D', fill: '#9EE6EE' },
];
export const GEARS_C1 = { A: 12, B: 18, C: 6, D: 24, turnsA: 6 };

export const AREA_A1 = ['bb', 'b ', 'b '];
export const AREA_C1: [number, number][] = [[2, 0], [6, 2], [4, 6], [0, 4]];

const symCard = (s: string) => grid(['y'], { cell: 64, marks: [[s]], label: s === 'sq' ? 'square' : s === 'tri' ? 'triangle' : s });
const colsFig = (hs: number[]) => {
  const H = Math.max(...hs);
  const rows: string[] = [];
  for (let lv = H; lv >= 1; lv--) rows.push(hs.map((h) => (h >= lv ? 'o' : ' ')).join(''));
  return grid(rows, { cell: 30, label: `columns of heights ${hs.join(', ')}` });
};

export const SPACE_QUESTIONS: Question[] = [
  // ======================= NETS =======================
  {
    id: 'nets-A1', topic: 'nets', band: 'A', lesson: 1,
    text: 'Four of these shapes can be folded into a cube. Which one can **not**?',
    opts: NET_A1.map((rows, i) => netFig(rows, [], { cell: 30, label: `net ${'ABCDE'[i]}` })), ans: 3,
    hint: 'Imagine folding up the squares one at a time. Do two squares ever land on the same face?',
    steps: ['In shape D, the row of 4 squares wraps around to make 4 sides of the cube.', 'Both extra squares hang below the two ends of that row. When the row wraps around, those two ends become neighbours, so both extra squares fold onto the same face.', 'Then one face is covered twice and one face is missing. So **D** does not make a cube.'],
    trick: 'Fold it one square at a time',
  },
  {
    id: 'nets-B1', topic: 'nets', band: 'B', lesson: 2,
    fig: netFig(NET_B1.rows, NET_B1.labels, { label: 'a cube net with a star, a dot, a heart, a triangle, a square and a moon' }),
    text: 'This net is folded into a cube. Which picture ends up on the face **opposite** the star?',
    opts: NET_B1.opts.map(symCard), ans: 2,
    hint: 'Faces that touch in the net can never be opposite. Cross those out first.',
    steps: ['The star touches the dot in the net, so they are neighbours on the cube.', 'Fold with the heart on top: the dot and the triangle become the left and right sides, the star becomes the back, and the square (hanging below the triangle) becomes the front.', 'The moon goes underneath. So the face opposite the star is the **square**.'],
    trick: 'Neighbours in the net are never opposite',
  },
  {
    id: 'nets-C1', topic: 'nets', band: 'C', lesson: 2,
    fig: netFig(NET_C1.rows, NET_C1.labels, { label: 'a cross-shaped net: star on top, then dot, heart, triangle, square in a row, and moon at the bottom' }),
    text: 'This net is folded into a cube with the pictures on the outside. Which cube could it be?',
    opts: NET_C1.opts.map(([t, l, r], i) => cube3(t, l, r, { label: `cube ${'ABCDE'[i]}` })), ans: 3,
    hint: 'First find the three pairs of opposite faces. Then check how the three faces go round the corner.',
    steps: ['Opposite pairs: heart and square, star and moon, dot and triangle. Cubes A, C and E show an opposite pair together, so they are wrong.', 'B and D both show the square, the star and the triangle. Fold the net and turn the cube so the heart is underneath and the square on top: then the star is at the front and the triangle on the right.', 'Looking at the front-right corner, you see the star on the left and the triangle on the right, exactly like cube **D**. Cube B is its mirror image.'],
    trick: 'Opposite faces first, then the corner order',
  },

  // ======================= STACKS & VIEWS =======================
  {
    id: 'views-A1', topic: 'views', band: 'A', lesson: 1,
    fig: iso(STACK_A1, { label: 'a stack of cubes: a tower of 3 at the back left, 1 at the back right, a tower of 2 at the front left and 1 at the front right' }),
    text: 'How many cubes are in this stack? Every cube that is not on the table sits on another cube.',
    opts: ['5', '6', '7', '8', '9'], ans: 2,
    hint: 'Count tower by tower. A tall tower at the back still has cubes under it that you cannot see.',
    steps: ['Front left: a tower of 2. Front right: 1 cube.', 'Back left: a tower of 3 (its bottom cubes are hidden, but they must be there). Back right: 1 cube.', '2 + 1 + 3 + 1 = **7** cubes.'],
    trick: 'Count tower by tower',
  },
  {
    id: 'views-B1', topic: 'views', band: 'B', lesson: 2,
    fig: grid(['...', '...'], { cell: 64, marks: STACK_B1.top.map((r) => r.map(String)), label: 'top view of a building: back row 1, 3, 2 and front row 2, 1, 1 cubes high' }),
    text: 'The picture shows a building from above. Each number tells how many cubes are stacked on that square. The front row is at the bottom. What do you see when you look at the building from the **front**?',
    opts: STACK_B1.opts.map(colsFig), ans: 2,
    hint: 'From the front, each column shows its tallest tower.',
    steps: ['From the front you see one column for each of the three columns of squares.', 'In each column the tallest tower hides the smaller one behind or in front of it: left column max(1, 2) = 2, middle max(3, 1) = 3, right max(2, 1) = 2.', 'So the front view is 2, 3, 2: picture **C**.'],
    trick: 'Each column shows its tallest tower',
  },
  {
    id: 'views-C1', topic: 'views', band: 'C', lesson: 3,
    fig: `<div class="fig-pair"><figure>${colsFig(STACK_C1.front)}<figcaption>Front</figcaption></figure><figure>${colsFig(STACK_C1.side)}<figcaption>Right side</figcaption></figure></div>`,
    text: 'A building is made of cubes on a grid that is 3 squares wide and 2 squares deep. Here is what it looks like from the front and from the right side. What is the **smallest** number of cubes it could have?',
    opts: ['6', '7', '8', '9', '12'], ans: 0,
    hint: 'One tall tower can show up in both views at once.',
    steps: ['The tower of 3 must be in the left column (front view) and in the back row (side view): put it at the back left. That one tower fills both "3"s.', 'The 2 in the side view (front row) and the 2 in the front view (right column) can be the same tower: front right.', 'The middle column needs a tower of 1. Total: 3 + 2 + 1 = **6** cubes.'],
    trick: 'Let one tower do two jobs',
  },

  // ======================= FOLDING & CUTTING =======================
  {
    id: 'folding-A1', topic: 'folding', band: 'A', lesson: 1,
    fig: foldSteps(FOLD_A1.n, FOLD_A1.folds, FOLD_A1.hole, { label: 'a square sheet is folded in half, right over left, and one hole is punched' }),
    text: 'A square sheet of paper is folded in half, right half over the left half. Then a hole is punched through both layers. What does the sheet look like when it is unfolded?',
    opts: FOLD_A1.opts.map((h, i) => sheet(4, h, { label: `sheet ${'ABCDE'[i]}` })), ans: 1,
    hint: 'The fold line works like a mirror.',
    steps: ['The hole goes through both layers, so there will be 2 holes.', 'The fold line is a mirror line: the second hole is the mirror image of the first, as far from the fold on the other side.', 'The first hole is next to the left edge, so the second is next to the right edge: **B**.'],
    trick: 'The fold line is a mirror',
  },
  {
    id: 'folding-B1', topic: 'folding', band: 'B', lesson: 2,
    fig: foldSteps(FOLD_B1.n, FOLD_B1.folds, FOLD_B1.hole, { label: 'a square sheet is folded right over left, then bottom up over top, and one hole is punched' }),
    text: 'A square sheet is folded right over left, and then bottom up over top. One hole is punched through all the layers. What does the sheet look like unfolded?',
    opts: FOLD_B1.opts.map((h, i) => sheet(4, h, { label: `sheet ${'ABCDE'[i]}` })), ans: 3,
    hint: 'Unfold one fold at a time, and mirror the holes each time.',
    steps: ['4 layers are punched, so there are 4 holes.', 'Undo the second fold (the horizontal one): the hole at the top gets a mirror partner at the bottom.', 'Undo the first fold (the vertical one): both holes get mirror partners on the right. The holes are near the middle line, top and bottom: **D**.'],
    trick: 'Unfold one step at a time',
  },
  {
    id: 'folding-C1', topic: 'folding', band: 'C', lesson: 2,
    text: 'A long strip of paper is folded in half, then in half again, then again, and then a fourth time, always in the same direction. Then it is unfolded. How many fold lines (creases) are there on the strip?',
    opts: ['8', '12', '15', '16', '31'], ans: 2,
    hint: 'Try it with one fold, then two folds. How many pieces does the strip get split into?',
    steps: ['1 fold: 2 parts and 1 crease. 2 folds: 4 parts and 3 creases. Each fold doubles the number of parts.', 'After 4 folds the strip has 2 × 2 × 2 × 2 = 16 parts.', 'There is one crease between neighbouring parts: 16 − 1 = **15** creases.'],
    trick: 'Small cases first',
  },

  // ======================= MIRRORS & TURNS =======================
  {
    id: 'mirrors-A1', topic: 'mirrors', band: 'A', lesson: 3,
    fig: grid(TURN_A1.start, { cell: 46, label: 'a tile with red and blue squares in the top row and a yellow square below the red one' }),
    text: 'The tile is given a **half turn**. Which picture shows the tile after the half turn?',
    opts: TURN_A1.opts.map((g, i) => grid(g, { cell: 30, label: `tile ${'ABCDE'[i]}` })), ans: 1,
    hint: 'A half turn moves the top-left corner to the bottom-right corner.',
    steps: ['A half turn sends each square to the opposite side through the centre: top-left goes to bottom-right.', 'Red was top-left, so it goes bottom-right. Blue was next to it on the right, so it goes next to it on the left. Yellow was below red, so it goes above it.', 'That is picture **B**. (A and C are mirror images, D and E are quarter turns.)'],
    trick: 'Follow one corner',
  },
  {
    id: 'mirrors-B1', topic: 'mirrors', band: 'B', lesson: 2,
    fig: digital(MIRROR_CLOCK_B1.real, { mirror: true, label: 'a digital clock seen in a mirror' }),
    text: 'Lea sees her digital clock in a mirror. This is what she sees. What time does the clock really show?',
    opts: MIRROR_CLOCK_B1.opts, ans: 1,
    hint: 'A mirror swaps left and right: read the digits from right to left, and flip each one.',
    steps: ['The mirror reverses the order, so the last digit you see is really the first digit.', 'Each digit is flipped too: a flipped 5 looks like a 2, and a flipped 2 looks like a 5. 0 and 1 look the same.', 'Reading the mirror picture from right to left and flipping each digit gives **12:05**. (20:51 is what you get if you forget about the mirror.)'],
    trick: 'Mirrors swap left and right',
  },
  {
    id: 'mirrors-C1', topic: 'mirrors', band: 'C', lesson: 3,
    fig: grid(TURN_C1.start, { cell: 46, label: 'a tile: red and blue in the top row, yellow in the left column, green at the bottom middle' }),
    text: 'The tile is turned a quarter turn **clockwise**. Then it is flipped over from left to right, like its picture in a mirror standing on its right side. Which picture shows the result?',
    opts: TURN_C1.opts.map((g, i) => grid(g, { cell: 30, label: `tile ${'ABCDE'[i]}` })), ans: 2,
    hint: 'Do one move at a time. Draw the tile after the quarter turn first.',
    steps: ['After a quarter turn clockwise, the left column becomes the top row (read from bottom to top): yellow, yellow, red. Blue goes to the right edge.', 'Flipping left to right reverses each row: the top row becomes red, yellow, yellow.', 'That is picture **C**. (Both moves together are the same as flipping over the diagonal from top-left to bottom-right.)'],
    trick: 'One move at a time',
  },

  // ======================= GEARS =======================
  {
    id: 'gears-A1', topic: 'gears', band: 'A', lesson: 1,
    fig: gearsFig(GEARS_A1, { w: 270, h: 140, arrowOn: 0, clockwise: true, label: 'four gears in a row, A, B, C and D; A turns clockwise' }),
    text: 'Gear A turns clockwise. Which way does gear D turn?',
    opts: ['Clockwise', 'Anticlockwise', 'It does not move', 'It depends on its size', 'Back and forth'], ans: 1,
    hint: 'Two gears that touch always turn in opposite directions.',
    steps: ['Touching gears turn opposite ways: A clockwise, so B anticlockwise.', 'Then C clockwise, and D **anticlockwise**.', 'In a row of gears, the 1st, 3rd, 5th … turn the same way, and the 2nd, 4th … the other way.'],
    trick: 'Neighbours turn opposite ways',
  },
  {
    id: 'gears-B1', topic: 'gears', band: 'B', lesson: 1,
    fig: gearsFig([{ x: 75, y: 75, r: 62, teeth: 30, label: '30' }, { x: 160, y: 75, r: 24, teeth: 10, label: '10', fill: '#9EE6EE' }], { w: 200, h: 150, label: 'a big gear with 30 teeth touching a small gear with 10 teeth' }),
    text: 'A big gear with 30 teeth turns a small gear with 10 teeth. The big gear makes 2 full turns. How many full turns does the small gear make?',
    opts: ['2', '3', '5', '6', '10'], ans: 3,
    hint: 'Count the teeth that pass the meeting point.',
    steps: ['In 2 turns of the big gear, 2 × 30 = 60 teeth pass the meeting point.', 'The small gear makes one turn for every 10 teeth.', '60 ÷ 10 = **6** turns.'],
    trick: 'Count the teeth',
  },
  {
    id: 'gears-C1', topic: 'gears', band: 'C', lesson: 1,
    fig: gearsFig([
      { x: 52, y: 80, r: 30, teeth: 12, label: 'A' },
      { x: 128, y: 80, r: 44, teeth: 18, label: '', fill: '#9EE6EE' },
      { x: 128, y: 80, r: 18, teeth: 6, label: '', fill: '#FFB070' },
      { x: 128 + 18 + 46, y: 80, r: 46, teeth: 24, label: 'D' },
    ], { w: 260, h: 160, label: 'gear A (12 teeth) turns gear B (18 teeth); a small gear C (6 teeth) is fixed on top of B and turns gear D (24 teeth)', extra: '<text x="128" y="152" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="16" fill="#1F1646">B with C on top</text>' }),
    text: 'Gear A (12 teeth) turns gear B (18 teeth). A small gear C (6 teeth) is fixed on top of B, on the same axle, so B and C always turn together. Gear C turns gear D (24 teeth). Gear A makes 6 full turns. How many full turns does gear D make?',
    opts: ['1', '2', '3', '4', '6'], ans: 0,
    hint: 'Go one step at a time: how many turns does B make? Then C? Then D?',
    steps: ['A turns 6 times: 6 × 12 = 72 teeth pass B. B has 18 teeth, so B turns 72 ÷ 18 = 4 times.', 'C is fixed to B, so C also turns 4 times: 4 × 6 = 24 teeth pass D.', 'D has 24 teeth, so D turns **1** time.'],
    trick: 'Same axle, same turns',
  },

  // ======================= PERIMETER & AREA =======================
  {
    id: 'area-A1', topic: 'area', band: 'A', lesson: 1,
    fig: grid(AREA_A1, { cell: 60, label: 'an L shape made of 4 squares' }),
    text: 'The shape is made of 4 squares with sides of 1 cm. What is its perimeter?',
    opts: ['4 cm', '8 cm', '9 cm', '10 cm', '12 cm'], ans: 3,
    hint: 'Walk around the outside edge and count the 1 cm sides.',
    steps: ['Walk around the outside: 2 along the top, down 1, left 1, down 2, left 1 along the bottom, and up 3 on the left side.', '2 + 1 + 1 + 2 + 1 + 3 = 10.', 'Another way: 4 squares have 16 edges, and 3 pairs of edges are hidden where squares touch: 16 − 6 = **10 cm**.'],
    trick: 'Count the outside edges',
  },
  {
    id: 'area-B1', topic: 'area', band: 'B', lesson: 1,
    text: 'A rectangle has a perimeter of 30 cm. It is twice as long as it is wide. What is its area?',
    opts: ['45 cm²', '50 cm²', '56 cm²', '60 cm²', '100 cm²'], ans: 1,
    hint: 'Half the perimeter is one length plus one width.',
    steps: ['Length + width is half of 30, which is 15 cm.', 'The length is 2 widths, so 3 widths = 15 cm and the width is 5 cm. The length is 10 cm.', 'Area = 10 × 5 = **50 cm²**.'],
    trick: 'Half the perimeter',
  },
  {
    id: 'area-C1', topic: 'area', band: 'C', lesson: 3,
    fig: polyOnGrid([{ pts: [[0, 0], [6, 0], [6, 6], [0, 6]], fill: '.' }, { pts: AREA_C1, fill: 'b' }], { w: 6, h: 6, cell: 40, label: 'a 6 by 6 square with a tilted square inside touching all four sides' }),
    text: 'The big square has sides of 6 cm, drawn on 1 cm squared paper. A tilted square is drawn inside it. What is the area of the tilted square?',
    opts: ['16 cm²', '18 cm²', '20 cm²', '24 cm²', '26 cm²'], ans: 2,
    hint: 'Take the four white corner triangles away from the big square.',
    steps: ['The big square has area 6 × 6 = 36 cm².', 'Each white corner is a right triangle with sides 2 cm and 4 cm: half of a 2 × 4 rectangle, so 4 cm². Four of them make 16 cm².', '36 − 16 = **20 cm²**.'],
    trick: 'Whole minus the corners',
  },
];

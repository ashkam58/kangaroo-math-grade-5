// Every topic the app teaches: its colour, the prop the kangaroo holds,
// how often it showed up in the 2020-2023 Grade 5-6 papers, and its priority.

export type TopicId =
  | 'speed' | 'nets' | 'views' | 'folding' | 'mirrors' | 'gears'
  | 'logic' | 'digits' | 'puzzles' | 'words' | 'area' | 'patterns'
  | 'counting' | 'fractions' | 'time' | 'divis' | 'graphs' | 'games'
  | 'probability' | 'strategy';

export type Priority = 'must' | 'memorise' | 'should' | 'low' | 'skip';

export type Prop =
  | 'stopwatch' | 'cube' | 'binoculars' | 'scissors' | 'mirror' | 'gear'
  | 'magnifier' | 'tiles' | 'wand' | 'backpack' | 'ruler' | 'beads'
  | 'abacus' | 'pizza' | 'clock' | 'sieve' | 'map' | 'trophy' | 'spinner' | 'flag';

export interface Topic {
  id: TopicId;
  name: string;
  short: string;
  colour: string;
  prop: Prop;
  priority: Priority;
  family: 'spatial' | 'logic' | 'number' | 'measure' | 'other';
  blurb: string;
  labs: string[];
}

export const TOPICS: Topic[] = [
  { id: 'speed', name: 'Speed facts', short: 'Speed', colour: '#FFC93C', prop: 'stopwatch', priority: 'memorise', family: 'number',
    blurb: 'Tables, squares and quick mental tricks so the easy steps never slow you down.', labs: ['digit'] },
  { id: 'nets', name: 'Nets & cubes', short: 'Nets', colour: '#FF5A5F', prop: 'cube', priority: 'must', family: 'spatial',
    blurb: 'Which flat shapes fold into a cube, and which faces end up opposite each other.', labs: ['nets'] },
  { id: 'views', name: 'Cube stacks & views', short: 'Views', colour: '#FF8A3D', prop: 'binoculars', priority: 'must', family: 'spatial',
    blurb: 'Count cubes you cannot see, and picture a stack from the top, front and side.', labs: ['stack'] },
  { id: 'folding', name: 'Folding & cutting', short: 'Folding', colour: '#FFA62B', prop: 'scissors', priority: 'must', family: 'spatial',
    blurb: 'Fold paper, cut a shape, and predict the pattern when it opens up.', labs: ['foldcut'] },
  { id: 'mirrors', name: 'Mirrors & rotations', short: 'Mirrors', colour: '#48D1E0', prop: 'mirror', priority: 'must', family: 'spatial',
    blurb: 'Reflections, quarter and half turns, mirror clocks and jigsaw pieces.', labs: ['mirror'] },
  { id: 'gears', name: 'Gears & turning', short: 'Gears', colour: '#C9874A', prop: 'gear', priority: 'must', family: 'spatial',
    blurb: 'Which way each gear spins, and how many turns it makes.', labs: ['gears'] },
  { id: 'logic', name: 'Logic & truth-tellers', short: 'Logic', colour: '#8E6CF0', prop: 'magnifier', priority: 'must', family: 'logic',
    blurb: 'Liars and truth-tellers, "exactly one is true", and crossing out what cannot be.', labs: ['logic'] },
  { id: 'digits', name: 'Numbers & digits', short: 'Digits', colour: '#2BA8F5', prop: 'tiles', priority: 'must', family: 'number',
    blurb: 'Place value, biggest and smallest numbers, odd and even.', labs: ['digit'] },
  { id: 'puzzles', name: 'Number puzzles', short: 'Puzzles', colour: '#E35FD3', prop: 'wand', priority: 'must', family: 'number',
    blurb: 'Magic sums on triangles, circles and hexagons, and the total trick.', labs: ['magic'] },
  { id: 'words', name: 'Word problems', short: 'Words', colour: '#2EBD6B', prop: 'backpack', priority: 'must', family: 'number',
    blurb: 'Bar models, ages, working backwards and fair sharing.', labs: ['bar'] },
  { id: 'area', name: 'Perimeter & area', short: 'Area', colour: '#3F6FFF', prop: 'ruler', priority: 'must', family: 'measure',
    blurb: 'Rectangles, L-shapes, triangles as half rectangles, and angle facts.', labs: ['area'] },
  { id: 'patterns', name: 'Patterns & cycles', short: 'Patterns', colour: '#C5E063', prop: 'beads', priority: 'must', family: 'number',
    blurb: 'Repeating cycles, the 100th item, and growing patterns.', labs: ['pattern'] },
  { id: 'counting', name: 'Counting', short: 'Counting', colour: '#5DD39E', prop: 'abacus', priority: 'must', family: 'number',
    blurb: 'Count everything exactly once: lists, trees, grid paths.', labs: ['counting'] },
  { id: 'fractions', name: 'Fractions & ratio', short: 'Fractions', colour: '#FF6FA8', prop: 'pizza', priority: 'must', family: 'number',
    blurb: 'Fair shares, a fraction of a number, recipes and mixing.', labs: ['fraction'] },
  { id: 'time', name: 'Clock & calendar', short: 'Time', colour: '#B26CF0', prop: 'clock', priority: 'must', family: 'measure',
    blurb: 'Elapsed time, digital clocks, and days of the week in cycles of 7.', labs: ['clock'] },
  { id: 'divis', name: 'Divisibility', short: 'Divisibility', colour: '#5B5BD6', prop: 'sieve', priority: 'must', family: 'number',
    blurb: 'Rules for 2 to 11, multiples, factors and remainders.', labs: ['digit'] },
  { id: 'graphs', name: 'Graphs & networks', short: 'Graphs', colour: '#2EC4B6', prop: 'map', priority: 'should', family: 'other',
    blurb: 'Dots and lines: paths, routes and colouring maps.', labs: ['graph'] },
  { id: 'games', name: 'Games & strategy', short: 'Games', colour: '#E8B730', prop: 'trophy', priority: 'should', family: 'other',
    blurb: 'Find the winning move by working back from the end.', labs: ['game'] },
  { id: 'probability', name: 'Chance & speed', short: 'Chance', colour: '#D2337C', prop: 'spinner', priority: 'should', family: 'other',
    blurb: 'Which spinner gives the best chance, and speed = distance ÷ time.', labs: ['probability'] },
  { id: 'strategy', name: 'Exam strategy', short: 'Strategy', colour: '#2F6F73', prop: 'flag', priority: 'must', family: 'other',
    blurb: 'Skip and return, eliminate, back-solve, and when a guess is worth it.', labs: [] },
];

export const TOPIC: Record<TopicId, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<TopicId, Topic>;

/** Pick black-ish ink or white for text sitting on a fill colour, whichever reads better. */
export function textOn(hex: string): string {
  const lum = relLum(hex);
  const inkLum = relLum('#1F1646');
  const cWhite = (1.05) / (lum + 0.05);
  const cInk = (lum + 0.05) / (inkLum + 0.05);
  return cInk >= cWhite ? '#1F1646' : '#FFFFFF';
}

export function relLum(hex: string): number {
  const n = hex.replace('#', '');
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/** A pale tint of the colour, for backgrounds behind topic content. */
export function tint(hex: string, amount = 0.82): string {
  const n = hex.replace('#', '');
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  const mixed = rgb.map((c) => Math.round(c + (255 - c) * amount));
  return '#' + mixed.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** A darker shade, for hard "sticker" shadows in the topic's own colour. */
export function shade(hex: string, amount = 0.35): string {
  const n = hex.replace('#', '');
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  const mixed = rgb.map((c) => Math.round(c * (1 - amount)));
  return '#' + mixed.map((c) => c.toString(16).padStart(2, '0')).join('');
}

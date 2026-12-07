// The 17 labs: what each one is for, its topic colour, and which build stage
// brings it to life. Pure data, safe to import anywhere.

import { TOPIC, type TopicId } from '../core/topics';

/** The highest build stage that has been delivered. */
export const BUILT_STAGE = 3;

export interface LabDef {
  id: string;
  title: string;
  topic: TopicId;
  /** Other topics it helps with. */
  also?: TopicId[];
  family: 'spatial' | 'number' | 'logic';
  stage: 3 | 4;
  line: string;
  play: string;
  challenge: string;
}

export const LABS: LabDef[] = [
  { id: 'nets', title: 'Cube Net Folder', topic: 'nets', family: 'spatial', stage: 4,
    line: 'Fold flat nets into cubes in 3D.', play: 'Pick a net and fold it up in 3D.', challenge: 'Which nets make a cube? Which faces are opposite?' },
  { id: 'stack', title: 'Cube Stack Builder', topic: 'views', family: 'spatial', stage: 4,
    line: 'Build stacks and see them from every side.', play: 'Build with cubes and spin the stack around.', challenge: 'Count hidden cubes and match the views.' },
  { id: 'mirror', title: 'Mirror & Turn Lab', topic: 'mirrors', family: 'spatial', stage: 3,
    line: 'Flip, turn and mirror pictures and clocks.', play: 'Paint a picture, then flip it and turn it.', challenge: 'Spot the right mirror image or turn.' },
  { id: 'foldcut', title: 'Fold-and-Cut Lab', topic: 'folding', family: 'spatial', stage: 3,
    line: 'Fold paper, punch holes, unfold.', play: 'Fold the paper, punch holes, and open it up.', challenge: 'Predict the holes before you unfold.' },
  { id: 'gears', title: 'Gears Lab', topic: 'gears', family: 'spatial', stage: 3,
    line: 'Spin gear chains and count the turns.', play: 'Build a gear chain and turn it.', challenge: 'Which way does it turn, and how many times?' },
  { id: 'logic', title: 'Logic Lab', topic: 'logic', family: 'logic', stage: 3,
    line: 'Truth-tellers, liars and cross-out grids.', play: 'Decide who lies on Hop Island, and solve grids.', challenge: 'Find the only answer that fits every clue.' },
  { id: 'counting', title: 'Counting Lab', topic: 'counting', family: 'logic', stage: 3,
    line: 'Grid paths, outfit trees, handshakes.', play: 'Watch the path numbers add up.', challenge: 'Count everything exactly once.' },
  { id: 'magic', title: 'Magic Sums Lab', topic: 'puzzles', family: 'number', stage: 3,
    line: 'Magic triangles and squares.', play: 'Place numbers so every side has the same total.', challenge: 'Finish the magic shapes.' },
  { id: 'bar', title: 'Bar-Model & Balance Lab', topic: 'words', family: 'number', stage: 3,
    line: 'Draw word problems; weigh mystery boxes.', play: 'Build bar models and balance the scales.', challenge: 'Solve word problems with bars and scales.' },
  { id: 'fraction', title: 'Fraction & Ratio Lab', topic: 'fractions', family: 'number', stage: 3,
    line: 'Fraction walls, pizzas, paint mixing.', play: 'Shade fractions and mix paint.', challenge: 'Fractions of shapes, numbers and recipes.' },
  { id: 'area', title: 'Area & Perimeter Lab', topic: 'area', family: 'number', stage: 3,
    line: 'Draw shapes on squared paper.', play: 'Paint squares and watch area and perimeter.', challenge: 'Build shapes with the right area and perimeter.' },
  { id: 'pattern', title: 'Pattern Lab', topic: 'patterns', family: 'number', stage: 3,
    line: 'Bead cycles and matchstick patterns.', play: 'Make a bead cycle and find the 100th bead.', challenge: 'Find far-away items in patterns.' },
  { id: 'clock', title: 'Clock & Calendar Lab', topic: 'time', family: 'number', stage: 3,
    line: 'Clock hops, day jumps, months.', play: 'Move the clock, jump through the week.', challenge: 'Elapsed time and days of the week.' },
  { id: 'digit', title: 'Digit Lab', topic: 'digits', also: ['divis', 'speed'], family: 'number', stage: 3,
    line: 'Digit cards and divisibility rules.', play: 'Arrange digit cards; test any number.', challenge: 'Make the biggest, smallest, even or odd number.' },
  { id: 'graph', title: 'Graph Lab', topic: 'graphs', family: 'logic', stage: 3,
    line: 'One-stroke drawings and map colouring.', play: 'Trace figures and colour maps.', challenge: 'Trace in one go; find the fewest colours.' },
  { id: 'game', title: 'Game Lab', topic: 'games', family: 'logic', stage: 3,
    line: 'Play take-away against Roo.', play: 'Take counters; try to take the last one.', challenge: 'Find the winning move, then beat Roo.' },
  { id: 'probability', title: 'Chance Lab', topic: 'probability', family: 'logic', stage: 3,
    line: 'Spinners and dice.', play: 'Build a spinner and spin it 100 times.', challenge: 'Which chance is best?' },
];

export const LAB: Record<string, LabDef> = Object.fromEntries(LABS.map((l) => [l.id, l]));

export function labLive(id: string): boolean {
  const l = LAB[id];
  return !!l && l.stage <= BUILT_STAGE;
}

/** Live labs that help with a topic. */
export function labsForTopic(topic: TopicId): LabDef[] {
  return TOPIC[topic].labs.map((id) => LAB[id]).filter((l): l is LabDef => !!l && labLive(l.id));
}

export const FAMILY_NAMES: Record<LabDef['family'], string> = {
  spatial: 'Spatial labs',
  number: 'Number labs',
  logic: 'Logic & chance labs',
};

// Every lab that is built, by id. The registry says which stage each opens in.

import type { LabModule } from './types';
import { mirrorLab } from './mirror';
import { foldcutLab } from './foldcut';
import { gearsLab } from './gears';
import { logicLab } from './logic';
import { countingLab } from './counting';
import { magicLab } from './magic';
import { barLab } from './bar';
import { fractionLab } from './fraction';
import { areaLab } from './area';
import { patternLab } from './pattern';
import { clockLab } from './clock';
import { digitLab } from './digit';
import { graphLab } from './graph';
import { gameLab } from './game';
import { probabilityLab } from './probability';

export const LAB_MODULES: Record<string, LabModule> = {
  mirror: mirrorLab,
  foldcut: foldcutLab,
  gears: gearsLab,
  logic: logicLab,
  counting: countingLab,
  magic: magicLab,
  bar: barLab,
  fraction: fractionLab,
  area: areaLab,
  pattern: patternLab,
  clock: clockLab,
  digit: digitLab,
  graph: graphLab,
  game: gameLab,
  probability: probabilityLab,
};

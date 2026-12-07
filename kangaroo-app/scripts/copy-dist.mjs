// Copies the built single-file app next to the past papers, with a friendly name.
import { copyFileSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, '../dist/index.html');
const dest = resolve(here, '../../Kangaroo-Coach.html');
copyFileSync(src, dest);
const mb = (statSync(dest).size / 1024 / 1024).toFixed(2);
console.log(`Copied single-file app to ${dest} (${mb} MB)`);

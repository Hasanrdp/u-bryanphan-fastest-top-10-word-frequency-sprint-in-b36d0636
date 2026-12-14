// Top-10 word frequency, fastest-first design.
//
// One pass over the raw input bytes. Each word is packed into two
// 32-bit integers (five bits per letter, six letters each), so words
// up to twelve letters compare exactly with three integer compares
// and no string is ever allocated per occurrence. Longer words fall
// back to a byte compare past the packed prefix. Counts live in an
// open-addressing hash table of interleaved Int32 slots:
// [count, start, length, packedA, packedB]. The table doubles (and
// rehashes from the packed keys) whenever the load would pass one
// half, so any distinct-word count stays correct. Finally a bounded
// insertion keeps only the best ten: count descending, then the word
// itself ascending byte by byte, which settles every tie at the cut.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in')) || '';
const data = readFileSync(join(inDir, name));
const total = data.length;

// Words of three letters or fewer never reach the table: their
// packed key is below 32768 and the ranges for lengths one, two and
// three do not overlap, so the key itself indexes a direct counter.
// Short words are roughly a third of a prose-like text, and this
// turns their counting into a single array increment. A parallel
// array remembers where each short word was first seen, for output.
const shortCounts = new Int32Array(32768);
const shortStarts = new Int32Array(32768);

// Avalanche mix of the packed key; crafted collisions for the plain
// textbook hashes do not survive it, and equality is always exact.
function mix(a: number, b: number, len: number): number {
  let h = Math.imul(a ^ Math.imul(b + len, 0x9e3779b1), 0x85ebca6b);
  return h ^ (h >>> 13);
}

let capacity = 1024;
while (capacity < total / 32) capacity <<= 1;
let mask = capacity - 1;
let table = new Int32Array(capacity * 5);
let occupied = new Int32Array(capacity >> 1);
let distinct = 0;

function grow(): void {
  capacity <<= 1;
  mask = capacity - 1;
  const next = new Int32Array(capacity * 5);
  const moved = new Int32Array(capacity >> 1);
  for (let d = 0; d < distinct; d++) {
    const from = occupied[d] * 5;
    let slot = mix(table[from + 3], table[from + 4], table[from + 2]) & mask;
    while (next[slot * 5] !== 0) slot = (slot + 1) & mask;
    const to = slot * 5;
    for (let k = 0; k < 5; k++) next[to + k] = table[from + k];
    moved[d] = slot;
  }
  table = next;
  occupied = moved;
}

let i = 0;
while (i < total) {
  if (data[i] < 97) { i++; continue; }
  const start = i;
  let packedA = 0;
  let packedB = 0;
  let len = 0;
  let byte = 0;
  while (i < total && (byte = data[i]) >= 97) {
    const value = byte - 96;
    if (len < 6) packedA = (packedA << 5) | value;
    else if (len < 12) packedB = (packedB << 5) | value;
    len++;
    i++;
  }
  if (len <= 3) {
    if (shortCounts[packedA] === 0) shortStarts[packedA] = start;
    shortCounts[packedA]++;
    continue;
  }
  const hash = mix(packedA, packedB, len);
  let slot = hash & mask;
  for (;;) {
    const base = slot * 5;
    const seen = table[base];
    if (seen === 0) {
      if ((distinct + 1) * 2 > capacity) { grow(); slot = hash & mask; continue; }
      table[base] = 1;
      table[base + 1] = start;
      table[base + 2] = len;
      table[base + 3] = packedA;
      table[base + 4] = packedB;
      occupied[distinct++] = slot;
      break;
    }
    if (table[base + 3] === packedA && table[base + 4] === packedB && table[base + 2] === len) {
      if (len <= 12) { table[base] = seen + 1; break; }
      const other = table[base + 1];
      let same = true;
      for (let k = 12; k < len; k++) {
        if (data[other + k] !== data[start + k]) { same = false; break; }
      }
      if (same) { table[base] = seen + 1; break; }
    }
    slot = (slot + 1) & mask;
  }
}

// Lexicographic byte order between two words given by start and
// length; a word that is a prefix of another sorts first.
function wordOrder(startA: number, lenA: number, startB: number, lenB: number): number {
  const shared = lenA < lenB ? lenA : lenB;
  for (let k = 0; k < shared; k++) {
    const diff = data[startA + k] - data[startB + k];
    if (diff !== 0) return diff;
  }
  return lenA - lenB;
}

// The best ten so far, as parallel start/length/count rows. Table
// candidates go first; the short-word counters merge in afterwards,
// each checked against the current tenth place before any compare.
const bestStarts = new Int32Array(10);
const bestLens = new Int32Array(10);
const bestCounts = new Int32Array(10);
let kept = 0;

function consider(start: number, len: number, count: number): void {
  if (kept === 10) {
    if (count < bestCounts[9]) return;
    if (count === bestCounts[9] && wordOrder(start, len, bestStarts[9], bestLens[9]) >= 0) return;
  }
  let pos = kept < 10 ? kept : 9;
  while (pos > 0) {
    const prevCount = bestCounts[pos - 1];
    if (prevCount > count) break;
    if (prevCount === count && wordOrder(bestStarts[pos - 1], bestLens[pos - 1], start, len) < 0) break;
    pos--;
  }
  const end = kept < 10 ? kept : 9;
  for (let k = end; k > pos; k--) {
    bestStarts[k] = bestStarts[k - 1];
    bestLens[k] = bestLens[k - 1];
    bestCounts[k] = bestCounts[k - 1];
  }
  bestStarts[pos] = start;
  bestLens[pos] = len;
  bestCounts[pos] = count;
  if (kept < 10) kept++;
}

for (let d = 0; d < distinct; d++) {
  const base = occupied[d] * 5;
  consider(table[base + 1], table[base + 2], table[base]);
}
for (let key = 1; key < 32768; key++) {
  const count = shortCounts[key];
  if (count === 0) continue;
  if (kept === 10 && count < bestCounts[9]) continue;
  consider(shortStarts[key], key < 32 ? 1 : key < 1024 ? 2 : 3, count);
}

let output = '';
for (let k = 0; k < kept; k++) {
  output += data.toString('latin1', bestStarts[k], bestStarts[k] + bestLens[k]);
  output += ' ' + bestCounts[k] + '\n';
}
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, name.slice(0, -3) + '.out'), output);

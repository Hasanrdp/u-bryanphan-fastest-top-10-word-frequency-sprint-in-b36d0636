# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Hasanrdp/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Hasanrdp/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the [Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) bounty on make.fun.

## What it does

`main.ts` reads the single `/input/<id>.in` file (lowercase ASCII
words separated by whitespace), counts every word, and writes the
ten most frequent to `/output/<id>.out` as `<word> <count>` lines,
sorted by count descending and then by the word itself ascending.
Fewer than ten distinct words means all of them are written. The
input and output directories can be overridden with
`MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR`, as the kit's local
grading driver does.

## Why it is fast

- One pass over the raw bytes; no string is allocated per word
  occurrence, and the text is never decoded or split.
- Each word is packed into two 32-bit integers, five bits per
  letter, so words up to twelve letters compare exactly with three
  integer compares. Longer words fall back to a byte compare past
  the packed prefix, so hash collisions can never merge two words.
- Counts live in an open-addressing hash table of interleaved
  `Int32Array` slots (count, start, length, packed key), sized from
  the input length and doubled with a rehash whenever the load
  would pass one half.
- Words of three letters or fewer bypass the table entirely: their
  packed key indexes a direct counter array, turning roughly a
  third of a prose-like text into single array increments.
- The top ten are kept by bounded insertion with a tenth-place
  threshold, so almost every distinct word is rejected by one
  integer compare; ties at the cut are settled by exact byte order.

## Running it

```sh
node main.ts
```

Standard library only, no network, deterministic: both graded runs
write identical bytes.

## Files

- `main.ts` — the entry program
- `.makefun/owner.json` — the payout wallet that signs the entry
- `LICENSE` — MIT

## Bounty

- Competition: `u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636`
- Pot: $2 (1st $1.00, 2nd $0.60, 3rd $0.40), free entry
- Window: 14 Dec 2026 02:45 UTC – 18 Dec 2026 02:00 UTC

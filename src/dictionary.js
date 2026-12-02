// Definitions from CC-CEDICT, the community Chinese–English dictionary published by
// MDBG under CC BY-SA 4.0. It isn't part of the plugin: it's downloaded from MDBG the
// first time you turn definitions on, and kept in the plugin's folder.
//
// Each line reads: 銀行 银行 [yin2 hang2] /bank/CL:家[jia1],個|个[ge4]/

import { HAN, toMarks } from "./annotate.js";

export const CEDICT_URL = "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz";
export const CEDICT_FILE = "cc-cedict.txt.gz";

const LINE = /^(\S+) (\S+) \[([^\]]*)\] \/(.*)\/\s*$/u;

// The whole file → an index from each word (Simplified and Traditional) to its lines.
// Lines are parsed only when a word is looked up.
export function parseCedict(text) {
  const lines = [];
  const index = new Map();
  let date = "";
  let longest = 1;
  // A word with one entry maps to its line number, one with several to a list.
  const add = (word, i) => {
    const had = index.get(word);
    if (had === undefined) index.set(word, i);
    else if (typeof had === "number") {
      if (had !== i) index.set(word, [had, i]);
    } else if (had[had.length - 1] !== i) had.push(i);
    if (word.length > longest) longest = Math.max(longest, [...word].length);
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("#")) {
      const m = line.match(/^#! date=(\S+)/);
      if (m) date = m[1];
      continue;
    }
    const sp = line.indexOf(" ");
    const sp2 = line.indexOf(" ", sp + 1);
    if (sp < 1 || sp2 < 0) continue;
    const i = lines.length;
    lines.push(line);
    add(line.slice(0, sp), i);
    add(line.slice(sp + 1, sp2), i);
  }
  return { lines, index, date, longest: Math.min(longest, 12), count: lines.length };
}

// A word's entries: its forms, pinyin with tone marks, and senses.
export function lookup(dict, word) {
  const at = dict.index.get(word);
  return (at === undefined ? [] : typeof at === "number" ? [at] : at)
    .map((i) => dict.lines[i].match(LINE))
    .filter(Boolean)
    .map(([, trad, simp, py, senses]) => ({
      trad,
      simp,
      pinyin: py
        .split(" ")
        .map((s) => (/[0-5]$/.test(s) ? toMarks(s) : s))
        .join(" "),
      senses: senses.split("/").filter(Boolean),
    }));
}

// The dictionary word in `text` that covers the character at `at` (a code-point
// index): the longest one, starting as early as possible; else the character itself.
export function wordAt(dict, text, at) {
  const chars = [...text];
  if (!chars[at] || !HAN.test(chars[at])) return null;
  const max = dict.longest;
  for (let len = Math.min(max, chars.length); len >= 1; len--)
    for (let start = Math.max(0, at - len + 1); start <= at && start + len <= chars.length; start++) {
      const word = chars.slice(start, start + len).join("");
      if (chars.slice(start, start + len).every((c) => HAN.test(c)) && dict.index.has(word)) return { word, start, length: len };
    }
  return { word: chars[at], start: at, length: 1 };
}

// gzip → text, with the browser's own decompressor (desktop, iPhone and iPad).
export async function gunzip(buffer) {
  if (typeof DecompressionStream === "undefined") throw new Error("This device can't unpack the dictionary.");
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).text();
}

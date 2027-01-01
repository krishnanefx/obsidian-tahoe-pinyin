// Text → pieces, each either plain text or one Chinese character with its
// pinyin. pinyin-pro reads whole phrases, so a character with several readings
// gets the one its word needs: 银行 yín háng, 行走 xíng zǒu, 重庆 chóng qìng.
// Where its dictionary doesn't know a word, corrections (built in, and your
// own) fix the reading: 律师行 lǜ shī háng.

// pinyin-pro and its dictionary (most of the plugin's size) load the first time
// they're needed, in idle time after Obsidian opens, so starting Obsidian never
// waits for them. Until then there's simply no pinyin yet.
let engine = null;
let loading = null;
export function loadEngine() {
  if (!loading)
    loading = import("pinyin-pro").then((m) => {
      engine = m;
      return m;
    });
  return loading;
}
export function engineReady() {
  return engine !== null;
}

// to-jyutping (Cantonese) loads only for those who choose Jyutping.
let jyutping = null;
let jyLoading = null;
export function loadJyutping() {
  if (!jyLoading)
    jyLoading = import("to-jyutping").then((m) => {
      jyutping = m.default && m.default.getJyutpingList ? m.default : m;
      return jyutping;
    });
  return jyLoading;
}

import { T2S } from "./data/traditional.js";

// CJK ideographs: the main block, Extension A, compatibility ideographs, and
// Extensions B and later.
export const HAN = /[㐀-䶿一-鿿豈-﫿\u{20000}-\u{3134f}]/u;
// Kana: text with it is Japanese, whose kanji pinyin would only mislabel.
export const KANA = /[぀-ヿㇰ-ㇿｦ-ﾟ]/;

export function wanted(text, settings = {}) {
  if (!HAN.test(text)) return false;
  if (settings.skipJapanese !== false && KANA.test(text)) return false;
  return true;
}

/* ---- Corrections ---- */

// 行 háng is a firm or shop, but pinyin-pro reads these as xíng. Each is
// skipped when the next character makes 行 a xíng word instead: 律师行动,
// 开车行驶, 吃药行不行, 这个车行吗.
const XING_AFTER = /^[动为驶走李人程使政进事善医礼星径刑吗不了啊吧呢得过来去将]/u;
const BUILT_IN = {
  律师行: "lǜ shī háng",
  琴行: "qín háng",
  车行: "chē háng",
  花行: "huā háng",
  米行: "mǐ háng",
  粮行: "liáng háng",
  药行: "yào háng",
  金行: "jīn háng",
  投行: "tóu háng",
  央行: "yāng háng",
  分行: "fēn háng",
  排行: "pái háng",
  典当行: "diǎn dàng háng",
  拍卖行: "pāi mài háng",
  五金行: "wǔ jīn háng",
  电器行: "diàn qì háng",
  珠宝行: "zhū bǎo háng",
  // 好好学习 (study hard): pinyin-pro reads the second 好 as hào, as in 好学 (eager to learn).
  好好学: "hǎo hǎo xué",
  // 倒 is dào (pour, reverse, upside down) in these; pinyin-pro reads dǎo (fall, collapse).
  倒水: "dào shuǐ",
  倒茶: "dào chá",
  倒酒: "dào jiǔ",
  倒掉: "dào diào",
  倒车: "dào chē",
  倒是: "dào shì",
  倒出: "dào chū",
  倒入: "dào rù",
  倒进: "dào jìn",
  倒满: "dào mǎn",
  倒退: "dào tuì",
  倒立: "dào lì",
  倒影: "dào yǐng",
  倒转: "dào zhuǎn",
  倒挂: "dào guà",
  倒叙: "dào xù",
  倒置: "dào zhì",
  倒过来: "dào guò lái",
  倒垃圾: "dào lā jī",
  倒计时: "dào jì shí",
  万俟: "mò qí",
  尉迟: "yù chí",
  // 曾 is the surname Zēng (not céng, "once") in these: pinyin-pro reads 曾国藩 and 老曾 as céng.
  曾国藩: "zēng guó fān",
  曾先生: "zēng xiān shēng",
  曾女士: "zēng nǚ shì",
  曾老师: "zēng lǎo shī",
  老曾: "lǎo zēng",
  曾子: "zēng zǐ",
  曾巩: "zēng gǒng",
  曾国荃: "zēng guó quán",
  // Surnames in well-known names that pinyin-pro reads by the character's usual sound: 华 is huà, 单 shàn, 解 xiè, 仇 qiú.
  华罗庚: "huà luó gēng",
  单田芳: "shàn tián fāng",
  单县: "shàn xiàn",
  解缙: "xiè jìn",
  仇英: "qiú yīng",
  // 卡 is qiǎ when something is stuck or checked (卡住, 卡在, 卡脖子), and 圈 is juàn for a pen where animals are kept (圈养, 圈舍).
  卡住: "qiǎ zhù",
  卡在: "qiǎ zài",
  卡脖子: "qiǎ bó zi",
  圈养: "juàn yǎng",
  圈舍: "juàn shè",
  小曾: "xiǎo zēng",
  // 数 is shǔ when it means to count (CC-CEDICT: 数数 shǔ shù, 数清, 数出, 数秒); pinyin-pro reads
  // 数数 as shuò shuò (frequently) and the others as shù (number).
  数数: "shǔ shù",
  数一数: "shǔ yi shǔ",
  数清: "shǔ qīng",
  数出: "shǔ chū",
  数秒: "shǔ miǎo",
  // 吐 is tù (vomit) in these; pinyin-pro reads tǔ (spit, put out), which stays for 吐痰, 吐露 and 吐槽.
  呕吐: "ǒu tù",
  吐血: "tù xuè",
  吐泻: "tù xiè",
  吐奶: "tù nǎi",
  上吐下泻: "shàng tù xià xiè",
  // 逮捕 is dàibǔ (arrest); pinyin-pro reads the spoken dǎi, which stays for 逮住 and 逮着. 降服 is xiángfú (subdue).
  逮捕: "dài bǔ",
  逮捕令: "dài bǔ lìng",
  降服: "xiáng fú",
  // 莘 is shēn in 莘莘学子 and 莘县, but xīn in the Shanghai district Xīnzhuāng.
  莘庄: "xīn zhuāng",
  // 还 is huán (give back) in these; pinyin-pro reads hái (still), which stays for 还是 and 还有.
  还款: "huán kuǎn",
  还钱: "huán qián",
  还贷: "huán dài",
  还书: "huán shū",
  还给: "huán gěi",
  // 场 is cháng for a spell of weather or an event that happens to you, chǎng for a match or a show (which stays).
  一场雨: "yì cháng yǔ",
  一场雪: "yì cháng xuě",
  一场大雨: "yì cháng dà yǔ",
  一场大雪: "yì cháng dà xuě",
  一场病: "yì cháng bìng",
  一场梦: "yì cháng mèng",
  一场空: "yì cháng kōng",
  // 色子 (dice) is shǎi zi; pinyin-pro reads sè zǐ.
  色子: "shǎi zi",
};

// Surnames whose reading differs from the character's usual one, said before a title:
// 解老师 Xiè (not jiě), 单先生 Shàn, 查女士 Zhā, 仇老师 Qiú. Only at the start of a run of
// Chinese, so 了解老师 (understand the teacher) and 检查老师 stay jiě and chá.
const SURNAMES = { 解: "xiè", 单: "shàn", 查: "zhā", 仇: "qiú" };
const TITLES = { 先生: "xiān shēng", 女士: "nǚ shì", 老师: "lǎo shī" };
for (const [name, py] of Object.entries(SURNAMES)) for (const [title, tpy] of Object.entries(TITLES)) BUILT_IN[name + title] = py + " " + tpy;
const AT_RUN_START = new Set(Object.keys(SURNAMES).flatMap((n) => Object.keys(TITLES).map((t) => n + t)));

// One syllable as you might type it (lv4, lü4, lu:4, de5, hang2, háng) → háng.
export function toMarks(syllable) {
  const s = String(syllable).trim().toLowerCase().replace(/u:|v/g, "\u00fc").normalize("NFC");
  const m = s.match(/^([a-z\u00c0-\u024f]+)([0-5])$/u);
  if (!m || !engine) return s;
  if (m[2] === "0" || m[2] === "5") return m[1];
  return engine.convert(m[1] + m[2], { format: "numToSymbol" });
}

/* ---- Zhuyin (bopomofo) ---- */

const ZY_INITIALS = { zh: "ㄓ", ch: "ㄔ", sh: "ㄕ", b: "ㄅ", p: "ㄆ", m: "ㄇ", f: "ㄈ", d: "ㄉ", t: "ㄊ", n: "ㄋ", l: "ㄌ", g: "ㄍ", k: "ㄎ", h: "ㄏ", j: "ㄐ", q: "ㄑ", x: "ㄒ", r: "ㄖ", z: "ㄗ", c: "ㄘ", s: "ㄙ" };
const ZY_FINALS = {
  a: "ㄚ", o: "ㄛ", e: "ㄜ", "\u00ea": "ㄝ", ai: "ㄞ", ei: "ㄟ", ao: "ㄠ", ou: "ㄡ", an: "ㄢ", en: "ㄣ", ang: "ㄤ", eng: "ㄥ", er: "ㄦ", ong: "ㄨㄥ",
  i: "ㄧ", ia: "ㄧㄚ", ie: "ㄧㄝ", io: "ㄧㄛ", iao: "ㄧㄠ", iou: "ㄧㄡ", ian: "ㄧㄢ", in: "ㄧㄣ", iang: "ㄧㄤ", ing: "ㄧㄥ", iong: "ㄩㄥ",
  u: "ㄨ", ua: "ㄨㄚ", uo: "ㄨㄛ", uai: "ㄨㄞ", uei: "ㄨㄟ", uan: "ㄨㄢ", uen: "ㄨㄣ", uang: "ㄨㄤ", ueng: "ㄨㄥ",
  "\u00fc": "ㄩ", "\u00fce": "ㄩㄝ", "\u00fcan": "ㄩㄢ", "\u00fcn": "ㄩㄣ",
};
const ZY_TONES = { 1: "", 2: "ˊ", 3: "ˇ", 4: "ˋ" };
const BARE_I = ["zh", "ch", "sh", "r", "z", "c", "s"]; // zhi, ci…: the i is silent

// A syllable with its tone number (zhong1, lü4, de0) → zhuyin (ㄓㄨㄥ, ㄌㄩˋ, ˙ㄉㄜ).
// Interjections without a vowel (m, ng, hm) come back as they are.
export function toZhuyin(numbered) {
  const m = String(numbered).match(/^([a-z\u00fc\u00ea]+)([0-5]?)$/u);
  if (!m) return numbered;
  const syl = m[1];
  const tone = Number(m[2]) || 5;
  let ini = Object.keys(ZY_INITIALS).find((i) => syl.startsWith(i) && syl.length > i.length) || "";
  let fin = syl.slice(ini.length);
  if (!ini && syl.startsWith("y")) {
    fin = syl.slice(1);
    fin = fin.startsWith("u") ? "\u00fc" + fin.slice(1) : fin.startsWith("i") ? fin : "i" + fin;
  } else if (!ini && syl.startsWith("w")) {
    fin = syl === "wu" ? "u" : "u" + syl.slice(1);
  } else if (ini) {
    if ("jqx".includes(ini) && fin.startsWith("u")) fin = "\u00fc" + fin.slice(1);
    if (fin === "iu") fin = "iou";
    else if (fin === "ui") fin = "uei";
    else if (fin === "un") fin = "uen";
    if (BARE_I.includes(ini) && fin === "i") fin = "";
  }
  if (fin && !ZY_FINALS[fin]) return syl;
  const body = (ZY_INITIALS[ini] || "") + (fin ? ZY_FINALS[fin] : "");
  return tone === 5 ? "˙" + body : body + ZY_TONES[tone];
}

// A syllable's tone number and its other spellings, worked out once each.
const styles = new Map();
function styled(marked) {
  let st = styles.get(marked);
  if (!st) {
    const num = engine.convert(marked, { format: "symbolToNum" });
    st = { tone: Number((num.match(/([0-4])$/) || [])[1]) || 5, num: num.replace(/0$/, ""), none: engine.convert(marked, { format: "toneNone" }), zhuyin: toZhuyin(num) };
    styles.set(marked, st);
  }
  return st;
}

// Your corrections, one per line: 律师行 lǜ shī háng (or lv4 shi1 hang2;
// "=" or ":" after the word works too, and syllables may be split by spaces,
// apostrophes, hyphens or commas). Lines starting with # are notes.
export function parseCorrections(text) {
  const list = [];
  const errors = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^(\S+?)\s*(?:[=:：]|\s)\s*(.+)$/u);
    const chars = m ? [...m[1]] : [];
    if (!m || !chars.every((c) => HAN.test(c))) {
      errors.push(`“${line}”: start with the Chinese word, then its pinyin`);
      continue;
    }
    const py = m[2].trim().split(/[\s'’,，、-]+/).filter(Boolean).map(toMarks);
    if (py.length !== chars.length) {
      errors.push(`“${line}”: ${chars.length} character${chars.length === 1 ? "" : "s"} but ${py.length} syllable${py.length === 1 ? "" : "s"}`);
      continue;
    }
    list.push({ word: m[1], chars, py });
  }
  return { list, errors };
}

// Your corrections and the built-in ones, ready for annotate(). Yours win.
export function buildFixes(text) {
  const byWord = new Map();
  for (const [word, py] of Object.entries(BUILT_IN)) byWord.set(word, { word, chars: [...word], py: py.split(" "), guard: word.endsWith("行") ? XING_AFTER : null, lead: AT_RUN_START.has(word) });
  // Matched on Simplified forms, so 律師行 and 律师行 are the same word.
  for (const fix of parseCorrections(text).list) byWord.set(fix.word, Object.assign({}, fix, { chars: fix.chars.map(toSimplified) }));
  // By first character, longest first, so 律师行动 (if you add it) beats 律师行.
  const index = new Map();
  for (const fix of byWord.values()) {
    if (!index.has(fix.chars[0])) index.set(fix.chars[0], []);
    index.get(fix.chars[0]).push(fix);
  }
  for (const list of index.values()) list.sort((a, b) => b.chars.length - a.chars.length);
  return { index, byWord };
}

let defaultFixes = null;
function defaults() {
  if (!defaultFixes) defaultFixes = buildFixes("");
  return defaultFixes;
}

/* ---- Annotating ---- */

const HAN_RUN = new RegExp(HAN.source + "+", "gu");

// Traditional characters are read through their Simplified forms, which is what
// pinyin-pro's dictionary knows (銀行 → 银行 yín háng); the note keeps its own.
let t2s = null;
export function toSimplified(ch) {
  if (!t2s) {
    t2s = new Map();
    const a = [...T2S];
    for (let i = 0; i + 1 < a.length; i += 2) t2s.set(a[i], a[i + 1]);
  }
  return t2s.get(ch) || ch;
}

// pinyin-pro on each run of Chinese characters by itself, with everything else
// passed through a character at a time. On a whole line that mixes in other text
// its word matching suffers (银行 in "他在银行工作 (at a bank)" came out yín xíng),
// and words never cross Latin text or punctuation anyway.
function readRuns(text, sandhi) {
  const items = [];
  const plain = (s) => {
    for (const ch of s) items.push({ origin: ch, pinyin: "", isZh: false });
  };
  let at = 0;
  for (const m of text.matchAll(HAN_RUN)) {
    plain(text.slice(at, m.index));
    const chars = [...m[0]];
    const simp = chars.map(toSimplified);
    const read = engine.pinyin(simp.join(""), { type: "all", toneType: "symbol", toneSandhi: sandhi });
    if (read.length === chars.length) read.forEach((it, k) => items.push(Object.assign({}, it, { origin: chars[k], simp: simp[k] })));
    else items.push(...engine.pinyin(m[0], { type: "all", toneType: "symbol", toneSandhi: sandhi }));
    at = m.index + m[0].length;
  }
  plain(text.slice(at));
  return items;
}

// "symbol": zhōng, "num": zhong1, "none": zhong.
// Jyutping: each character's Cantonese reading, with its tone number (1–6).
function annotateJyutping(text, settings) {
  if (!jyutping || !HAN.test(text)) return [{ text, py: null }];
  let list;
  try {
    list = jyutping.getJyutpingList(text);
  } catch {
    return [{ text, py: null }];
  }
  if (list.map((x) => x[0]).join("") !== text) return [{ text, py: null }];
  const known = settings.knownSet;
  const out = [];
  for (const [ch, jp] of list) {
    if (jp && HAN.test(ch) && !(known && (known.has(ch) || known.has(toSimplified(ch))))) out.push({ text: ch, py: jp, tone: "j" });
    else {
      const last = out[out.length - 1];
      if (last && last.py === null) last.text += ch;
      else out.push({ text: ch, py: null });
    }
  }
  return out;
}

export function annotate(text, settings = {}, fixes = defaults()) {
  if (settings.script === "jyutping") return annotateJyutping(text, settings);
  if (!engine || !HAN.test(text)) return [{ text, py: null }];
  const tone = settings.tone === "num" || settings.tone === "none" ? settings.tone : "symbol";
  let items;
  try {
    // Tone changes (一 and 不 before another tone) as spoken, unless asked for the dictionary's.
    items = readRuns(text, settings.sandhi !== false);
  } catch {
    return [{ text, py: null }];
  }
  // Every piece must come back as it went in, or the note's text would change.
  if (items.map((i) => i.origin).join("") !== text) return [{ text, py: null }];

  const marks = items.map((it) => (it.isZh && it.pinyin && HAN.test(it.origin) ? it.pinyin : null));
  for (let i = 0; i < items.length; ) {
    const key = (it) => it.simp || it.origin;
    const fix = marks[i] !== null && (fixes.index.get(key(items[i])) || []).find((f) => f.chars.every((c, k) => items[i + k] && key(items[i + k]) === c) && !(f.guard && items[i + f.chars.length] && f.guard.test(key(items[i + f.chars.length]))) && !(f.lead && i > 0 && HAN.test(items[i - 1].origin)));
    if (fix) {
      fix.py.forEach((p, k) => (marks[i + k] = p));
      i += fix.chars.length;
    } else i++;
  }

  // Characters you know show no pinyin (their neighbours' readings still use them).
  const known = settings.knownSet;
  const out = [];
  items.forEach((it, i) => {
    if (marks[i] !== null && !(known && (known.has(it.origin) || (it.simp && known.has(it.simp))))) {
      const st = styled(marks[i]);
      const py = settings.script === "zhuyin" ? st.zhuyin : tone === "symbol" ? marks[i] : st[tone];
      out.push({ text: it.origin, py, tone: st.tone });
    } else {
      const last = out[out.length - 1];
      if (last && last.py === null) last.text += it.origin;
      else out.push({ text: it.origin, py: null });
    }
  });
  return settings.spacing === "word" && settings.script !== "zhuyin" ? byWord(text, out) : out;
}

/* ---- Pinyin by word: 律师 lǜshī, 西安 xī'ān ---- */

let segmenter = null;
function words(text) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return null;
  if (!segmenter) segmenter = new Intl.Segmenter("zh", { granularity: "word" });
  return [...segmenter.segment(text)].map((s) => [s.index, s.index + s.segment.length]);
}

// A syllable that starts with a, o or e after another one gets an apostrophe.
const VOWEL_START = /^[aāáǎàoōóǒòeēéěè]/u;

// Pieces → the same pieces with each word's characters joined under one pinyin,
// keeping each syllable's tone (`tones`, `syllables`) for colouring.
export function byWord(text, pieces) {
  const bounds = words(text);
  if (!bounds) return pieces;
  const wordAt = (i) => bounds.findIndex(([a, b]) => i >= a && i < b);
  const out = [];
  let off = 0;
  for (const p of pieces) {
    const w = p.py === null ? -1 : wordAt(off);
    const last = out[out.length - 1];
    if (w >= 0 && last && last.word === w && last.py !== null && !last.manual) {
      last.text += p.text;
      last.syllables.push(p.py);
      last.tones.push(p.tone);
      last.py += (VOWEL_START.test(p.py) ? "'" : "") + p.py;
    } else out.push(p.py === null ? p : Object.assign({}, p, { word: w, syllables: [p.py], tones: [p.tone] }));
    off += p.text.length;
  }
  return out;
}

/* ---- Readings written in a note: {律师行|lǜ shī háng}, or {文字|-} for none ---- */

const MANUAL = /\{([^{}|\n]+)\|([^{}\n]*)\}/gu;

function shown(text, marked, settings) {
  if (!engine) return { text, py: marked, tone: 5 };
  const st = styled(marked);
  const tone = settings.tone === "num" || settings.tone === "none" ? settings.tone : "symbol";
  return { text, py: settings.script === "zhuyin" ? st.zhuyin : tone === "symbol" ? marked : st[tone], tone: st.tone };
}

// Each {word|reading} in a line: where it is, where its word is, and the pieces it
// shows. One syllable per character gives each its own; any other reading is
// shown as written over the whole word; "-" shows none.
export function findManual(text, settings = {}) {
  const out = [];
  for (const m of String(text).matchAll(MANUAL)) {
    const word = m[1];
    const chars = [...word];
    if (!chars.every((c) => HAN.test(c))) continue;
    const raw = m[2].trim();
    const syllables = raw === "-" ? [raw] : raw.split(/[\s'’,，、\-\u2010\u2011\u2013\u00b7\u2027]+/).filter(Boolean); // a lone hyphen means no reading; between syllables (nǐ-hǎo, also nǐ–hǎo and ni3·hao3) it separates them
    if (!syllables.length) continue;
    let pieces;
    if (raw === "-") pieces = [{ text: word, py: null }];
    else if (syllables.length === chars.length) pieces = chars.map((c, i) => (settings.script === "jyutping" ? { text: c, py: syllables[i], tone: "j" } : shown(c, toMarks(syllables[i]), settings)));
    else pieces = [{ text: word, py: raw, tone: 5 }];
    const from = m.index;
    out.push({ from, to: from + m[0].length, wordFrom: from + 1, wordTo: from + 1 + word.length, pieces });
  }
  return out;
}

// Text → pieces, with written readings in place of the braces and the rest read
// as usual by `read`.
export function withManual(text, settings, read) {
  const found = findManual(text, settings);
  if (!found.length) return read(text);
  const out = [];
  let at = 0;
  for (const f of found) {
    if (f.from > at) out.push(...read(text.slice(at, f.from)));
    out.push(...f.pieces);
    at = f.to;
  }
  if (at < text.length) out.push(...read(text.slice(at)));
  return out;
}

// Text with its pinyin written in, for pasting where Tahoe Pinyin isn't: each run of
// Chinese becomes {律师行|lǜ shī háng}, <ruby>律<rt>lǜ</rt>…</ruby> or 律师行 (lǜ shī háng).
export function writeIn(pieces, format) {
  const runs = [];
  for (const p of pieces) {
    const last = runs[runs.length - 1];
    const zh = p.py !== null;
    if (last && last.zh === zh) last.pieces.push(p);
    else runs.push({ zh, pieces: [p] });
  }
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return runs
    .map((r) => {
      const text = r.pieces.map((p) => p.text).join("");
      if (!r.zh) return text;
      const py = r.pieces.map((p) => p.py).join(" ");
      if (format === "html") return "<ruby>" + r.pieces.map((p) => `${esc(p.text)}<rt>${esc(p.py)}</rt>`).join("") + "</ruby>";
      if (format === "parens") return `${text} (${py})`;
      // Braces keep one syllable per character (even with pinyin by word), so the note reads back as it was.
      return `{${text}|${r.pieces.flatMap((p) => p.syllables || [p.py]).join(" ")}}`;
    })
    .join("");
}

// The reading of a word as one string with tone marks, for the Fix pinyin box.
export function readingOf(word, fixes = defaults()) {
  return annotate(word, { tone: "symbol" }, fixes)
    .filter((p) => p.py !== null)
    .map((p) => p.py)
    .join(" ");
}

// annotate(), remembered: the editor asks again for every visible line on every
// cursor move, and a line that hasn't changed reads the same. Make a new one
// whenever the settings or corrections change.
export function cachedAnnotator(settings, fixes, limit = 4000) {
  const memo = new Map();
  return (text) => {
    let pieces = memo.get(text);
    if (!pieces) {
      pieces = annotate(text, settings, fixes);
      if (!engine) return pieces; // not loaded yet: don't remember "no pinyin"
      if (memo.size >= limit) memo.clear();
      memo.set(text, pieces);
    }
    return pieces;
  };
}

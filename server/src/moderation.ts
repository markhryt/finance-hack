// Pure text screening for judge names and Headlines. No model call, no I/O.
// moderate() never throws; callers swap in a guest name / backup Headline on { ok: false }.

export type ModerationKind = "name" | "headline";
export type ModerationResult = { ok: true; text: string } | { ok: false; reason: string };

const MAX_CHARS: Record<ModerationKind, number> = { name: 24, headline: 280 };
const MAX_WORDS = 30;

// Kept short and mild on purpose; extend as needed. Matched as whole words
// (so "class", "assume", "Hancock" pass), with a few common suffixes allowed.
const BLOCKLIST = [
  "fuck", "shit", "bitch", "bastard", "asshole", "ass", "cunt", "pussy", "slut", "whore",
  "nazi", "porn", "fag", "retard", "rape",
];
// Compounds of the above. Whole-word matching would miss them ("bullshit"), and
// substring matching would hit innocent words, so they are listed explicitly.
const COMPOUNDS = [
  "bullshit", "horseshit", "batshit", "chickenshit", "dipshit", "shithead", "shitface",
  "shitbag", "shithole", "shitshow", "shitstorm", "dumbass", "jackass", "smartass", "fatass",
  "asshat", "asswipe", "dickhead", "dickwad", "cocksucker", "cumshot", "bitchass", "cuntface",
];
// Real names and titles ("Dick Cheney", "Kike Hernandez", "Moby Dick"), so these are
// only blocked in Headlines, and only as exact words (never "Cocker", "Dickens").
const HEADLINE_ONLY = ["dick", "cock", "kike"];
// Exact words only, no suffixes or repeated letters ("kyss" is a name).
const EXACT = ["kys"];
// Also matched after all punctuation/spaces are removed ("n.i.g g a"). Must not be
// a plausible substring of ordinary joined words, so keep this list very short.
const SEVERE = ["nigger", "nigga", "faggot", "fuck"];

const SUFFIX = "(?:s|es|ed|ing|er|ers|y|ty)?";

// Build a pattern that tolerates repeated letters ("fuuuck", "assss") but keeps a
// doubled letter required where the term has one, so "ass" never matches "as".
const termPattern = (term: string): string =>
  term.replace(/(.)\1*/g, (run) => `${run[0]}{${run.length},}`);

const wordRe = new RegExp(`(?:^| )(?:${[...BLOCKLIST, ...COMPOUNDS].map(termPattern).join("|")})${SUFFIX}(?= |$)`);
const headlineWordRe = new RegExp(`(?:^| )(?:${HEADLINE_ONLY.map(termPattern).join("|")})s?(?= |$)`);
const exactRe = new RegExp(`(?:^| )(?:${EXACT.join("|")})(?= |$)`);
const severeRe = new RegExp(SEVERE.map(termPattern).join("|"));

const INVISIBLE = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0]/g;
const SUBSTITUTIONS: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s",
};

const LINK_RES = [
  /https?:\/\//,
  /\bwww\./,
  /\b[a-z0-9-]+\.(?:com|net|org|io|co|app|dev|xyz|gg|ly|tv|ai|info|biz)\b/,
];

const reject = (reason: string): ModerationResult => ({ ok: false, reason });

export function moderate(text: string, kind: ModerationKind): ModerationResult {
  // Strip invisible characters first so they cannot split a word or hide a link;
  // remaining whitespace/control (tabs, newlines) become single spaces.
  if (typeof text !== "string") return reject("not text");
  const shown = text
    .normalize("NFC")
    .replace(INVISIBLE, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!shown) return reject("empty");
  if (shown.length > MAX_CHARS[kind]) return reject("too long");
  if (shown.split(" ").length > MAX_WORDS) return reject("too many words");

  const lower = shown.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  if (LINK_RES.some((re) => re.test(lower))) return reject("link");

  const subbed = lower
    .replace(/(?<=[a-z])!(?=[a-z])/g, "i")
    .replace(/[013457@$]/g, (c) => SUBSTITUTIONS[c]);
  const words = subbed.replace(/[^a-z]+/g, " ").trim();
  if (wordRe.test(words) || exactRe.test(words)) return reject("blocked word");
  if (kind === "headline" && headlineWordRe.test(words)) return reject("blocked word");
  if (severeRe.test(words.replace(/ /g, ""))) return reject("blocked word");

  return { ok: true, text: shown };
}

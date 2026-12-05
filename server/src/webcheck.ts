// Live web check for the Trust Card, through You.com's Search API (https://you.com/docs/guides/search.md).
//
// When RUN scores a headline (event `trust`), this searches the live web for the same claim, restricted to the last
// day, and sends the Trust Card again with one extra reason on top: how many live results mention the bank the
// headline names. It never blocks or changes the first Trust Card:
//   - no YDC_API_KEY in the environment  → does nothing at all
//   - the search fails or takes over 2 s → does nothing at all
//   - the world was reset or rewound meanwhile → the late answer is dropped
// A result "mentions" the claim only when its title or snippet contains the name. That is not confirmation, and the
// label says "mention", never "confirm". We never invent a source.
import type { TrustData } from "../../shared/types.ts";

const ENDPOINT = "https://ydc-index.io/v1/search";
export const WEBCHECK_TIMEOUT_MS = 2000;
const COUNT = 5;

export interface WebResult { title: string; url: string; snippet: string }
export interface WebCheck { query: string; subject: string; results: WebResult[]; mentions: number; ms: number; trusted?: { results: WebResult[]; reports: number } }

/** Outlets and regulators that would carry a real bank failure the same day. */
export const TRUSTED = ["reuters.com", "apnews.com", "bloomberg.com", "wsj.com", "fdic.gov", "federalreserve.gov"];
const CLAIM = /\b(freez\w*|frozen|halt\w*|suspend\w*|insolv\w*|collaps\w*|fail(?:s|ed|ure)?|seiz\w*|clos(?:ed|es|ure)|receiver\w*|bank run|run on|bankrupt\w*|shut\w*|hole|shortfall)\b/i;
/** A trusted result "reports" the claim only when it names the subject AND uses a failure word. Naming the bank alone is not a report. */
export function countReports(subject: string, results: WebResult[]): number {
  const s = subject.toLowerCase();
  return s ? results.filter((r) => { const t = `${r.title} ${r.snippet}`; return t.toLowerCase().includes(s) && CLAIM.test(t); }).length : 0;
}

/** The name the headline is about: the longest run of capitalised words ("First City Bank"), else its longest words. */
export function subjectOf(text: string): string {
  const runs = text.match(/\b(?:[A-Z][A-Za-z0-9&.'-]*)(?:\s+(?:of|the|and|&)?\s*[A-Z][A-Za-z0-9&.'-]*)+/g) ?? [];
  const named = runs.map((r) => r.replace(/^(BREAKING|URGENT|ALERT|JUST IN)\b[:\s-]*/i, "").trim()).filter((r) => /\s/.test(r));
  if (named.length) return named.sort((a, b) => b.length - a.length)[0];
  return (text.match(/[A-Za-z]{5,}/g) ?? []).sort((a, b) => b.length - a.length).slice(0, 2).join(" ");
}

const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };

/** Pure: how many results name the subject, and the reason line for the Trust Card. */
export function webFactor(check: WebCheck): { label: string; delta: number; detail: string } {
  const n = check.results.length;
  const hosts = [...new Set(check.results.map((r) => host(r.url)).filter(Boolean))].slice(0, 3).join(", ");
  const via = `You.com live search, ${Math.round(check.ms)} ms`;
  if (check.trusted) {
    const names = "Reuters, AP, Bloomberg, WSJ, FDIC, Fed";
    if (check.trusted.reports === 0)
      return { label: `Live web: 0 trusted outlets report this today`, delta: -10, detail: `${via}. Searched ${names} for "${check.subject}": ${check.trusted.results.length} results, none report it. Open web: ${check.mentions} of ${n} mention the name` };
    const th = [...new Set(check.trusted.results.map((r) => host(r.url)).filter(Boolean))].slice(0, 3).join(", ");
    return { label: `Live web: ${check.trusted.reports} trusted reports today`, delta: 0, detail: `${via}. A person should read: ${th}` };
  }
  if (check.mentions === 0)
    return { label: `Live web: 0 of ${n} results today mention "${check.subject}"`, delta: -10, detail: n ? `${via}. Top results were about other things: ${hosts}` : `${via}. Nothing found at all` };
  return { label: `Live web: ${check.mentions} of ${n} results today mention "${check.subject}"`, delta: 0, detail: `${via}. A mention is not confirmation, a person should read: ${hosts}` };
}

export function countMentions(subject: string, results: WebResult[]): number {
  const s = subject.toLowerCase();
  return s ? results.filter((r) => `${r.title} ${r.snippet}`.toLowerCase().includes(s)).length : 0;
}

/** Pure: the Trust Card with the web reason first and the score moved by its delta. */
export function withWebFactor(trust: TrustData, check: WebCheck): TrustData & { webCheck: { provider: string; ms: number; results: number; mentions: number; query: string } } {
  const f = webFactor(check);
  // The web check can add doubt to a doubtful post. It never downgrades a post the bank already rates PLAUSIBLE.
  if (trust.verdict === "PLAUSIBLE") f.delta = 0;
  const score = Math.max(0, Math.min(100, trust.score + f.delta));
  return {
    ...trust, score, verdict: score < 30 ? "LIKELY FAKE" : score < 60 ? "UNVERIFIED" : "PLAUSIBLE",
    factors: [f, ...trust.factors],
    webCheck: { provider: "you.com", ms: Math.round(check.ms), results: check.results.length, mentions: check.mentions, query: check.query },
  };
}

/** One search. Null when there is no key, on any error, and after 2 s. */
export async function webCheck(text: string, key = process.env.YDC_API_KEY, fetchFn: typeof fetch = fetch): Promise<WebCheck | null> {
  if (!key || !text.trim()) return null;
  const query = text.replace(/\s+/g, " ").trim().slice(0, 220);
  const ctrl = new AbortController(), t0 = performance.now();
  const timer = setTimeout(() => ctrl.abort(), WEBCHECK_TIMEOUT_MS);
  try {
    type Raw = { results?: { web?: { title?: string; url?: string; description?: string; snippets?: string[] }[] } };
    const search = async (body: Record<string, unknown>): Promise<WebResult[] | null> => {
      const res = await fetchFn(ENDPOINT, { method: "POST", signal: ctrl.signal, headers: { "X-API-Key": key, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) return null;
      const data = await res.json() as Raw;
      return (data.results?.web ?? []).slice(0, COUNT).map((r) => ({ title: String(r.title ?? ""), url: String(r.url ?? ""), snippet: String(r.snippets?.[0] ?? r.description ?? "") }));
    };
    const subject = subjectOf(text);
    // Two searches at once: the open web, and the same claim on trusted outlets only. The second one failing is not fatal.
    const [results, trusted] = await Promise.all([
      search({ query, count: COUNT, freshness: "day" }),
      search({ query, count: COUNT, freshness: "day", include_domains: TRUSTED }).catch(() => null),
    ]);
    if (!results) return null;
    return { query, subject, results, mentions: countMentions(subject, results), ms: performance.now() - t0,
      ...(trusted ? { trusted: { results: trusted, reports: countReports(subject, trusted) } } : {}) };
  } catch { return null; }
  finally { clearTimeout(timer); }
}

import test from "node:test";
import assert from "node:assert/strict";
import { countMentions, subjectOf, webCheck, webFactor, withWebFactor } from "./webcheck.ts";

const HEADLINE = "BREAKING: First City Bank freezes withdrawals after regulators find a hidden $2B hole. Sources say customers have hours to get their money out.";
const trust = { postId: "post-7", score: 14, verdict: "LIKELY FAKE" as const, factors: [{ label: "Numbers don't add up", delta: -25, detail: "" }] };
const okFetch = (web: unknown[]) => (async () => new Response(JSON.stringify({ results: { web } }), { status: 200 })) as unknown as typeof fetch;

test("subjectOf: finds the bank the headline names, not the BREAKING tag", () => {
  assert.equal(subjectOf(HEADLINE), "First City Bank");
  assert.equal(subjectOf("Bank of America halts transfers tonight"), "Bank of America");
});

test("no key: does nothing and never calls the network", async () => {
  let called = false;
  const r = await webCheck(HEADLINE, "", (async () => { called = true; return new Response("{}"); }) as unknown as typeof fetch);
  assert.equal(r, null);
  assert.equal(called, false);
});

test("a failed or broken search gives null, so the Trust Card stays as it was", async () => {
  assert.equal(await webCheck(HEADLINE, "k", (async () => new Response("no", { status: 403 })) as unknown as typeof fetch), null);
  assert.equal(await webCheck(HEADLINE, "k", (async () => { throw new Error("offline"); }) as unknown as typeof fetch), null);
});

test("no result names the bank: one reason on top, score drops by 10, never below 0", async () => {
  const c = await webCheck(HEADLINE, "k", okFetch([{ title: "Failed Bank List", url: "https://www.fdic.gov/x", description: "FDIC list" }]));
  assert.ok(c);
  assert.equal(c.mentions, 0);
  const t = withWebFactor(trust, c);
  assert.equal(t.score, 4);
  assert.equal(t.verdict, "LIKELY FAKE");
  assert.match(t.factors[0].label, /^Live web: 0 trusted outlets report this today$/); // both searches answered, so the trusted line wins
  assert.equal(t.factors.length, 2);
  assert.equal(t.webCheck.provider, "you.com");
  assert.equal(withWebFactor({ ...trust, score: 3 }, c).score, 0);
});

test("results that name the bank are reported as mentions, not confirmation, and do not move the score", () => {
  const results = [{ title: "First City Bank opens branch", url: "https://news.example/a", snippet: "" }, { title: "Other", url: "https://b.example", snippet: "first city bank said" }];
  assert.equal(countMentions("First City Bank", results), 2);
  const f = webFactor({ query: "q", subject: "First City Bank", results, mentions: 2, ms: 412 });
  assert.equal(f.delta, 0);
  assert.match(f.label, /2 of 2 results today mention/);
  assert.match(f.detail, /not confirmation/);
});

test("trusted outlets: naming the bank is not a report; name plus a failure word is", async () => {
  const { countReports } = await import("./webcheck.ts");
  const r = [
    { title: "JPMorgan Chase raises dividend", url: "https://www.reuters.com/a", snippet: "" },
    { title: "Regulators close United Fidelity Bank", url: "https://www.fdic.gov/b", snippet: "FDIC named receiver" },
  ];
  assert.equal(countReports("JPMorgan Chase", r), 0);
  assert.equal(countReports("United Fidelity Bank", r), 1);
});

test("trusted search present: a fake about a real bank loses 10; a PLAUSIBLE post is never downgraded", () => {
  const check = { query: "q", subject: "JPMorgan Chase", results: [{ title: "JPMorgan Chase news", url: "https://x.example", snippet: "" }], mentions: 1, ms: 300,
    trusted: { results: [{ title: "JPMorgan Chase raises dividend", url: "https://www.reuters.com/a", snippet: "" }], reports: 0 } };
  const t = withWebFactor({ ...trust, score: 39, verdict: "UNVERIFIED" as const }, check);
  assert.equal(t.score, 29);
  assert.match(t.factors[0].label, /0 trusted outlets report this today/);
  const p = withWebFactor({ ...trust, score: 70, verdict: "PLAUSIBLE" as const }, check);
  assert.equal(p.score, 70);
  assert.equal(p.verdict, "PLAUSIBLE");
});

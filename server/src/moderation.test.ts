import { test } from "node:test";
import assert from "node:assert/strict";
import { moderate } from "./moderation.ts";

const rejected = (text: string, kind: "name" | "headline" = "headline") =>
  assert.equal(moderate(text, kind).ok, false, `expected reject: ${JSON.stringify(text)}`);

test("clean text passes unchanged apart from whitespace", () => {
  assert.deepEqual(moderate("Fed cuts rates; markets rally", "headline"), { ok: true, text: "Fed cuts rates; markets rally" });
  assert.deepEqual(moderate("  Ada \t Lovelace\n", "name"), { ok: true, text: "Ada Lovelace" });
  assert.deepEqual(moderate("Café Zoë — 100% naïve", "headline"), { ok: true, text: "Café Zoë — 100% naïve" });
});

test("Scunthorpe-style words pass", () => {
  for (const t of ["class", "assume", "Hancock", "Scunthorpe", "Dickens", "bassist", "assess grass", "Cocktail", "Analyst", "shiitake"]) {
    assert.equal(moderate(t, "headline").ok, true, t);
  }
  assert.equal(moderate("Rate at 5% as 10 classes assume 1.5 growth", "headline").ok, true);
  assert.equal(moderate("as", "name").ok, true);
});

test("blocklisted words are rejected, with suffixes and case", () => {
  for (const t of ["what the FUCK", "this is shit", "shitty market", "you bitch", "Asshole CEO", "stop being a dick", "assholes"]) rejected(t);
});

test("obfuscation is rejected", () => {
  for (const t of [
    "sh1t", "f u c k", "f.u.c.k", "fuuuuck", "a$$hole", "@ss", "b!tch", "5hit", "a55",
    "f\u200bu\u200dck", "ＦＵＣＫ", "fúck", "n.i.g.g.e.r", "sh\u0000it", "ass\u00adhole",
  ]) rejected(t);
});

test("links are rejected", () => {
  for (const t of ["see https://evil.example/x", "http://a.b", "visit www.example.org", "buy at shop.com now", "x.io", "go to evil.xyz", "w\u200bww.foo.bar"]) rejected(t);
  assert.equal(moderate("Dr. Smith e.g. 3.5 percent", "headline").ok, true);
});

test("length cap by kind", () => {
  assert.equal(moderate("a".repeat(280), "headline").ok, true);
  rejected("a".repeat(281));
  assert.equal(moderate("a".repeat(24), "name").ok, true);
  rejected("a".repeat(25), "name");
});

test("word cap is 30", () => {
  assert.equal(moderate(Array(30).fill("go").join(" "), "headline").ok, true);
  rejected(Array(31).fill("go").join(" "));
});

test("empty / invisible-only input is rejected", () => {
  rejected("");
  rejected("   \u200b\u200b ");
  rejected(undefined as unknown as string);
});

test("returned text has invisible characters removed", () => {
  assert.deepEqual(moderate("he\u200bllo wor\u0007ld", "headline"), { ok: true, text: "hello world" });
});

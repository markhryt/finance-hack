// #3: nothing a stranger or a teammate sends can end the demo. Every test runs the real server as a child process on the fixture root.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocket } from "ws";
import { FIXTURES, SERVER_ENTRY, startServer, type RunningServer } from "./harness.ts";
import { Bot, Operator, Screen } from "./ws-client.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const THROWING = path.join(FIXTURES, "throwing-sim");

async function withServer(t: test.TestContext, env: Record<string, string> = {}, fixtureRoot = FIXTURES) {
  const server = await startServer({ fixtureRoot, env });
  t.after(() => server.stop());
  return server;
}

/** A bare `ws` client: can send raw frames, see the refusal status, and turn auto-pong off. */
function rawOpen(url: string, opts: { headers?: Record<string, string>; autoPong?: boolean } = {}): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, { headers: opts.headers, ...(opts.autoPong === undefined ? {} : { autoPong: opts.autoPong }) });
    ws.once("open", () => resolve(ws));
    ws.once("unexpected-response", (_req, res) => reject(new Error(`refused ${res.statusCode}`)));
    ws.once("error", (e) => reject(e));
  });
}
/** The HTTP status the server answers an upgrade with; 101 when it was accepted. */
async function upgradeStatus(url: string, headers?: Record<string, string>): Promise<number> {
  try { const ws = await rawOpen(url, { headers }); ws.close(); return 101; } catch (e) {
    const m = /refused (\d+)/.exec(String((e as Error).message));
    if (m) return Number(m[1]);
    return 0; // socket destroyed without a status
  }
}
const closedWith = (ws: WebSocket, ms = 5000) => new Promise<number>((resolve, reject) => {
  if (ws.readyState === WebSocket.CLOSED) return resolve(0);
  const timer = setTimeout(() => reject(new Error(`socket still open after ${ms}ms`)), ms);
  ws.once("close", (code) => { clearTimeout(timer); resolve(code); });
});
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The server still ticks and a brand new Customer can join. */
async function assertAlive(server: RunningServer) {
  const health = await (await fetch(`${server.base}/health`)).json() as { ok: boolean };
  assert.equal(health.ok, true);
  const screen = await new Screen(server.wsBase).connect();
  const t0 = (await screen.waitForState(() => true)).tick;
  await screen.waitForState((w) => w.tick > t0 + 3);
  await screen.close();
  const bot = new Bot(server.wsBase, "Probe");
  await bot.join();
  await bot.close();
  assert.doesNotMatch(server.log(), /uncaughtException|unhandledRejection/);
}

const GARBAGE: string[] = [
  "", "{", "not json", "null", "true", "42", "\"t\"", "[]", "[{\"t\":\"reset\"}]", "{}", "{\"t\":1}", "{\"t\":null}", "{\"t\":{}}", "{\"t\":[\"reset\"]}",
  ...["__proto__", "constructor", "prototype", "toString", "hasOwnProperty", "valueOf", "__defineGetter__", "isPrototypeOf"].map((t) => JSON.stringify({ t })),
  "{\"__proto__\":{\"t\":\"reset\"}}", "{\"t\":\"join\",\"__proto__\":{\"name\":\"x\"}}",
];
const WRONG_TYPES: unknown[] = [
  { t: "shock", text: { a: 1 } }, { t: "shock", text: ["BREAKING: x"] }, { t: "shock", text: 5 },
  { t: "reset", seed: "abc" }, { t: "reset", seed: null }, { t: "reset", seed: {} }, { t: "reset", seed: [1] },
  { t: "rewind", safetyOn: "yes" }, { t: "autoplay", on: "false" }, { t: "add_test_customers", n: "lots" }, { t: "add_test_customers", n: {} },
  { t: "join", name: { a: 1 }, hasPass: "yes" }, { t: "join", name: "Zed", token: { a: 1 } }, { t: "join", name: ["Zed"] },
  { t: "headline", text: { a: 1 } }, { t: "headline", text: 123 }, { t: "withdraw", extra: { deep: [1, 2, 3] } },
];

test("malformed, wrong-type and prototype-name messages from every role do not crash the server", async (t) => {
  const server = await withServer(t);
  const screen = await new Screen(server.wsBase).connect();
  const all = [...GARBAGE, ...WRONG_TYPES.map((m) => JSON.stringify(m))];
  const sockets: WebSocket[] = [];
  for (const role of ["op", "phone", "screen"]) {
    // fresh connections for every 12 messages so the flood limit for phones and screens is not what is being tested here
    for (let i = 0; i < all.length; i += 12) {
      const ws = await rawOpen(`${server.wsBase}/ws?role=${role}`);
      sockets.push(ws);
      for (const g of all.slice(i, i + 12)) ws.send(g);
      if (i === 0) ws.send(Buffer.from([0, 1, 2, 255, 254])); // binary frame
    }
  }
  await sleep(400);
  for (const ws of sockets) assert.equal(ws.readyState, WebSocket.OPEN, "a bad message does not drop the connection");
  // nothing wrong-typed turned into a Headline
  assert.equal(screen.events("post").length, 0);
  assert.doesNotMatch(server.log(), /failed|uncaught|unhandled/i);
  for (const ws of sockets) ws.close();
  await assertAlive(server);
});

test("a wrong-type reset seed is dropped: the world still resets, with the default seed", async (t) => {
  const server = await withServer(t);
  const op = await new Operator(server.wsBase).connect();
  t.after(() => op.close());
  op.sendRaw({ t: "reset", seed: 40 });
  await op.waitForState((w) => w.seed === 40, 5000, "seed 40");
  op.sendRaw({ t: "reset", seed: "abc" }); // a Reset with no usable seed always lands on seed 1 (#6)
  await op.waitForState((w) => w.seed === 1, 5000, "seed 1");
  op.sendRaw({ t: "reset", seed: 41 });
  await op.waitForState((w) => w.seed === 41, 5000, "seed 41");
  (op as unknown as { ws: WebSocket }).ws.send("{\"t\":\"reset\",\"seed\":1e999}"); // JSON parses this to Infinity
  await op.waitForState((w) => w.seed === 1, 5000, "seed 1 again");
});

test("phones and screens cannot send operator messages", async (t) => {
  const server = await withServer(t);
  const watcher = await new Operator(server.wsBase).connect();
  t.after(() => watcher.close());
  const bot = new Bot(server.wsBase, "Mallory");
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => Promise.all([bot.close(), screen.close()]));
  await bot.join();
  for (const c of [bot, screen]) {
    c.sendRaw({ t: "shock", text: "BREAKING: fake from a non-operator" });
    c.sendRaw({ t: "reset", seed: 77 });
    c.sendRaw({ t: "run_futures" });
    c.sendRaw({ t: "kill_sandbox" });
    c.sendRaw({ t: "rewind", safetyOn: true });
    c.sendRaw({ t: "autoplay", on: true });
  }
  await sleep(500);
  assert.equal(watcher.events("post").length, 0);
  assert.equal(watcher.events("futures_start").length, 0);
  assert.equal(watcher.events("archil_kill").length, 0);
  assert.equal((await watcher.waitForState(() => true)).seed, 1);
  assert.doesNotMatch(server.log(), /autoplay .*requested/);
});

test("a throwing sim tick is logged and the server keeps ticking and serving", async (t) => {
  const server = await withServer(t, {}, THROWING);
  const screen = await new Screen(server.wsBase).connect();
  t.after(() => screen.close());
  const t0 = (await screen.waitForState(() => true)).tick;
  await screen.waitForState((w) => w.tick > t0 + 30, 8000, "30 more ticks despite throwing ticks");
  assert.match(server.log(), /tick failed/);
  assert.match(server.log(), /fixture sim: tick exploded/);
  assert.doesNotMatch(server.log(), /uncaughtException/);
  const bot = new Bot(server.wsBase, "Brave");
  t.after(() => bot.close());
  await bot.join();
  bot.headline("BREAKING: still works");
  await screen.waitForEvent("post");
  await assertAlive(server);
});

test("a message over the size limit drops that connection and only that one", async (t) => {
  const server = await withServer(t);
  const bystander = await new Bot(server.wsBase, "Bystander").connect();
  t.after(() => bystander.close());
  for (const role of ["phone", "screen", "op"]) {
    const ws = await rawOpen(`${server.wsBase}/ws?role=${role}`);
    const closed = closedWith(ws);
    ws.send(JSON.stringify({ t: "headline", text: "x".repeat(9 * 1024) }));
    assert.equal(await closed, 1009, `${role}: message too big`);
  }
  assert.equal(bystander.open, true);
  await assertAlive(server);
});

test("a flooding phone or screen is dropped; a normal phone burst is not", async (t) => {
  const server = await withServer(t);
  for (const role of ["phone", "screen"]) {
    const polite = await rawOpen(`${server.wsBase}/ws?role=${role}`);
    for (let i = 0; i < 10; i++) polite.send(JSON.stringify({ t: "withdraw" }));
    await sleep(200);
    assert.equal(polite.readyState, WebSocket.OPEN, `${role}: ten quick messages are fine`);
    polite.close();

    const flood = await rawOpen(`${server.wsBase}/ws?role=${role}`);
    const closed = closedWith(flood);
    for (let i = 0; i < 400; i++) flood.send(JSON.stringify({ t: "withdraw" }));
    await closed;
  }
  await sleep(150);
  assert.match(server.log(), /phone connection flooding, dropped/);
  assert.match(server.log(), /screen connection flooding, dropped/);
  await assertAlive(server);
});

test("the operator gets a generous burst for auto-play, but a flood is still dropped", async (t) => {
  const server = await withServer(t);
  const op = await rawOpen(`${server.wsBase}/ws?role=op`);
  for (let i = 0; i < 60; i++) op.send(JSON.stringify({ t: "trigger_blocked" }));
  await sleep(300);
  assert.equal(op.readyState, WebSocket.OPEN, "60 quick operator messages are fine");
  const closed = closedWith(op);
  for (let i = 0; i < 1500; i++) op.send(JSON.stringify({ t: "trigger_blocked" }));
  await closed;
  await assertAlive(server);
});

test("a connection that stops answering pings is dropped; one that answers is kept", async (t) => {
  const server = await withServer(t, { WS_HEARTBEAT_MS: "100" });
  const deadScreen = await rawOpen(`${server.wsBase}/ws?role=screen`, { autoPong: false });
  const deadPhone = await rawOpen(`${server.wsBase}/ws?role=phone`, { autoPong: false });
  const healthy = await rawOpen(`${server.wsBase}/ws?role=phone`);
  const [a, b] = await Promise.all([closedWith(deadScreen, 3000), closedWith(deadPhone, 3000)]);
  assert.equal(a, 1006);
  assert.equal(b, 1006);
  await sleep(300);
  assert.equal(healthy.readyState, WebSocket.OPEN);
  healthy.close();
  await assertAlive(server);
});

test("the connection cap refuses more phones and screens, never the operator", async (t) => {
  const server = await withServer(t, { WS_MAX_CLIENTS: "3" });
  const held = [await rawOpen(`${server.wsBase}/ws?role=phone`), await rawOpen(`${server.wsBase}/ws?role=screen`), await rawOpen(`${server.wsBase}/ws?role=phone`)];
  assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=phone`), 503);
  assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=screen`), 503);
  assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=op`), 101);
  held[0]!.close();
  await closedWith(held[0]!);
  await sleep(100);
  assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=phone`), 101);
  for (const ws of held) ws.close();
});

test("unknown or missing roles are refused, not seated as screens", async (t) => {
  const server = await withServer(t);
  for (const q of ["", "?role=", "?role=admin", "?role=OP", "?role=Screen", "?role=__proto__", "?role=op%20", "?role=screen&role=x&role=", "?key=abc"]) {
    const status = await upgradeStatus(`${server.wsBase}/ws${q}`);
    // "?role=screen&role=x" resolves to the first value; the other shapes must not be accepted
    if (q.startsWith("?role=screen&")) assert.equal(status, 101, q);
    else assert.equal(status, 400, `ws${q}`);
  }
  for (const r of ["op", "phone", "screen"]) assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=${r}`), 101, r);
  assert.equal(await upgradeStatus(`${server.wsBase}/nope?role=screen`), 0, "other paths are still dropped");
  await assertAlive(server);
});

test("with OP_KEY set, a wrong or missing operator key is refused and phones and screens are still admitted", async (t) => {
  const KEY = "stage-secret-key";
  const server = await withServer(t, { OP_KEY: KEY });
  const url = (key?: string) => `${server.wsBase}/ws?role=op${key === undefined ? "" : `&key=${encodeURIComponent(key)}`}`;
  for (const bad of [undefined, "", "wrong", "stage-secret-ke", "stage-secret-keyy", KEY.toUpperCase(), "x".repeat(5000)]) {
    assert.equal(await upgradeStatus(url(bad)), 403, `key ${bad === undefined ? "(missing)" : JSON.stringify(bad.slice(0, 20))}`);
  }
  assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=op&key=${KEY}&key=wrong`), 101, "first value counts, same as before");
  assert.equal(await upgradeStatus(url(KEY)), 101);
  assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=phone`), 101);
  assert.equal(await upgradeStatus(`${server.wsBase}/ws?role=screen`), 101);
  // and the right key really drives the show
  const op = await new Operator(server.wsBase, KEY).connect();
  t.after(() => op.close());
  op.op({ t: "reset", seed: 55 });
  await op.waitForState((w) => w.seed === 55);
  await assertAlive(server);
});

test("a cross-site browser origin is refused on the operator socket even with the right key", async (t) => {
  const server = await withServer(t, { OP_KEY: "k" });
  const url = `${server.wsBase}/ws?role=op&key=k`;
  assert.equal(await upgradeStatus(url, { Origin: "https://evil.example" }), 403);
  assert.equal(await upgradeStatus(url, { Origin: `http://127.0.0.1:${server.port}` }), 101);
  assert.equal(await upgradeStatus(url, { Origin: "not a url" }), 403);
});

test("the operator key is compared in constant time", () => {
  const src = fs.readFileSync(path.resolve(here, "../src/ws.ts"), "utf8");
  assert.match(src, /timingSafeEqual/);
  assert.doesNotMatch(src, /[!=]==?\s*OP_KEY|OP_KEY\s*[!=]==?/, "no plain string comparison against OP_KEY");
});

// The startup guard lives in config.ts (frozen); these tests pin its behaviour.
function exitOf(env: Record<string, string>): Promise<{ code: number | null; out: string; stop: () => void }> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [SERVER_ENTRY], {
      env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", PORT: "0", TICK_MS: "10", RUN_FIXTURE_ROOT: FIXTURES, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let done = false;
    const finish = (code: number | null) => { if (!done) { done = true; resolve({ code, out, stop: () => child.kill("SIGKILL") }); } };
    const onData = (b: Buffer) => { out += b.toString(); if (/http:\/\/0\.0\.0\.0:\d+/.test(out)) finish(null); }; // listening: the guard let it through
    child.stdout!.on("data", onData);
    child.stderr!.on("data", onData);
    child.once("exit", (code) => finish(code));
    const timer = setTimeout(() => finish(-1), 15_000);
    child.once("exit", () => clearTimeout(timer));
  });
}

test("a deployed start (public URL) without OP_KEY refuses to run; the explicit override, a key or a local URL start it", async (t) => {
  const stops: (() => void)[] = [];
  t.after(() => { for (const s of stops) s(); });
  const refused = await exitOf({ PUBLIC_URL: "https://x.example" });
  stops.push(refused.stop);
  assert.equal(refused.code, 1);
  assert.match(refused.out, /PUBLIC_URL is set but OP_KEY is not/);

  const starting: Record<string, string>[] = [
    { PUBLIC_URL: "https://x.example", ALLOW_OPEN_OP: "1" },
    { PUBLIC_URL: "https://x.example", OP_KEY: "k" },
    { PUBLIC_URL: "http://localhost:8080" },
    {},
  ];
  for (const env of starting) {
    const r = await exitOf(env);
    stops.push(r.stop);
    assert.equal(r.code, null, `should start with ${JSON.stringify(env)}: ${r.out}`);
  }
});

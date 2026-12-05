// A Customer's WITHDRAW joins the line, Brake or no Brake, over the real WebSocket path. The server queues the Depositor through the
// sim's withdraw input and the sim pays it in turn; the server never pays a phone directly. Fixture sim: the stand-in (paces under the Brake).
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { FIXTURES, startServer } from "./harness.ts";
import { Bot, Operator, Screen } from "./ws-client.ts";

const BEATS = path.join(FIXTURES, "beats"); // HOLD: headlines freeze the street, so only withdrawals move
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const BRAKE_EVERY = 6; // stand-in: one payout per this many ticks while the Brake is on

async function setup(t: test.TestContext, root: string, tickMs: number) {
  const server = await startServer({ fixtureRoot: root, tickMs });
  t.after(() => server.stop());
  const screen = await new Screen(server.wsBase).connect();
  const op = await new Operator(server.wsBase).connect();
  t.after(() => Promise.all([screen.close(), op.close()]));
  return { server, screen, op };
}
const paid = (screen: Screen) => screen.events("withdrawal").map((e) => e.data.id);

test("a phone WITHDRAW during the Brake is queued, shown in line, and paid later with a withdrawal event", async (t) => {
  const { server, screen, op } = await setup(t, BEATS, 100);
  const first = new Bot(server.wsBase, "First");
  const second = new Bot(server.wsBase, "Second");
  t.after(() => Promise.all([first.close(), second.close()]));
  const [a, b] = [await first.join(), await second.join()];
  op.op({ t: "shock", text: "HOLD: brake test" });
  await screen.waitForEvent("post");
  op.op({ t: "apply_defense" });
  await screen.waitForEvent("brake");

  // Press early in the pacing window so the line is visible for a few ticks before the first payout.
  await screen.waitForState((w) => w.bank.brakeOn && w.tick % BRAKE_EVERY === 1);
  second.withdraw(); // `second` presses first and must be paid first, whatever its seat in the street
  const inLine = await second.waitForState((w) => w.depositors[0]?.status === "queued");
  assert.equal(inLine.bank.brakeOn, true, "the phone sees the Brake is on while it is in line");
  assert.equal(paid(screen).length, 0, "not paid on the spot");
  await sleep(150);
  first.withdraw();

  // A reconnecting phone is seated in the same Depositor and sees the same state.
  assert.equal(await second.reconnect(), b);
  const back = await second.waitForState((w) => w.depositors.length === 1);
  assert.equal(back.depositors[0]!.id, b);
  assert.equal(back.depositors[0]!.status, "queued");

  await screen.waitFor(() => paid(screen).length >= 2, 8000, "both payouts");
  assert.deepEqual(paid(screen).slice(0, 2), [b, a], "first come, first served");
  assert.equal(screen.events("withdrawal")[0]!.data.amount, 10000);
  const gone = await second.waitForState((w) => w.depositors[0]?.status === "gone");
  assert.equal(gone.depositors[0]!.balance, 0);
});

test("a phone WITHDRAW with no Brake is queued and paid in order, and a reconnect shows PAID", async (t) => {
  const { server, screen } = await setup(t, FIXTURES, 40);
  const first = new Bot(server.wsBase, "Early");
  const second = new Bot(server.wsBase, "Later");
  t.after(() => Promise.all([first.close(), second.close()]));
  const [a, b] = [await first.join(), await second.join()];
  const world = await screen.waitForState((w) => w.depositors.some((d) => d.id === a));
  assert.equal(world.bank.brakeOn, false);
  second.withdraw();
  await sleep(120);
  first.withdraw();
  await screen.waitFor(() => paid(screen).length >= 2, 5000, "both payouts");
  assert.deepEqual(paid(screen), [b, a]);
  await second.reconnect();
  const back = await second.waitForState((w) => w.depositors.length === 1);
  assert.equal(back.depositors[0]!.status, "gone");
});

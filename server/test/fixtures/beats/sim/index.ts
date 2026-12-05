// Fixture sim for the beat tests: the stand-in sim, plus
//  - tick() returns sim-style events after a Headline (known, unknown and server-derived kinds), and
//  - BEATS_SIM_FAIL_TICK=n: the bank fails by itself at tick n of every world (no Headline needed), and
//  - Headline text prefixes that set up a situation without waiting for the stand-in street:
//      HOLD: freeze the world (the tick only counts, and the teller still pays the line), LOW: freeze with cash 3000, FAIL: freeze with the bank failed,
//      PAY: pay Depositor d0 3000 and mark it gone on the next tick.
import type { Event } from "../../../../../shared/types.ts";
import { payQueue, stubSim, type Sim } from "../../../../src/sim-stub.ts";

const FAIL_TICK = Number(process.env.BEATS_SIM_FAIL_TICK ?? 0);
let frozen = false;
let pay = false;
let queued: Event[] = [];

export const sim: Sim = {
  newWorld(seed) { frozen = false; pay = false; queued = []; return stubSim.newWorld(seed); },
  tick(w) {
    if (!frozen && !pay) { stubSim.tick(w); } else { w.tick++; if (frozen) payQueue(w); } // a frozen world still has its teller
    if (FAIL_TICK && w.tick === FAIL_TICK) { w.bank.failed = true; w.phase = "dead"; }
    if (pay) {
      pay = false;
      const d = w.depositors[0]!;
      d.balance -= 3000; w.bank.cash -= 3000; d.status = "gone";
    }
    const out = queued;
    queued = [];
    return out.map((e) => ({ ...e, tick: w.tick }));
  },
  injectHeadline(w, text, poster) {
    stubSim.injectHeadline(w, text, poster);
    if (/^(HOLD|LOW|FAIL):/.test(text)) frozen = true;
    if (text.startsWith("LOW:")) w.bank.cash = 3000;
    if (text.startsWith("FAIL:")) { w.bank.failed = true; w.phase = "dead"; }
    if (text.startsWith("PAY:")) pay = true;
    queued.push(
      { tick: 0, kind: "join", data: { depositorId: "d0" } },
      { tick: 0, kind: "withdraw_request", data: { depositorId: "d1", amount: 10 } },
      { tick: 0, kind: "lie_exposed", data: { postId: "p1" } },
      { tick: 0, kind: "liquidity_action", data: { action: "fed" } },
      // the server derives these itself: the sim's copies must not reach the screen
      { tick: 0, kind: "withdrawal", data: { depositorId: "d0", name: "Ava 1", amount: 1, cashLeft: 2 } },
      { tick: 0, kind: "post", data: { sim: true } },
      { tick: 0, kind: "spike", data: { sim: true } },
      { tick: 0, kind: "recall", data: { sim: true } },
      { tick: 0, kind: "brake", data: { sim: true } },
      { tick: 0, kind: "bank_failed", data: { sim: true } },
    );
  },
  applyDefense: (w) => stubSim.applyDefense(w),
  withdraw: (w, id) => stubSim.withdraw!(w, id),
};

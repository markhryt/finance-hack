// Thin dispatcher for phone messages. Nobody edits this after #2: join goes to players.ts, headline and withdraw to beats.ts.
import type { PhoneMsg } from "../../shared/types.ts";
import { MAX_HEADLINE_CHARS } from "./config.ts";
import { clean } from "./util.ts";
import type { Client } from "./state.ts";
import { addPlayer } from "./players.ts";
import { phoneHeadline, phoneWithdraw } from "./beats.ts";

export function handlePhone(c: Client, m: PhoneMsg) {
  if (m.t === "join") {
    const name = clean(m.name, 24);
    if (!name) return;
    c.name = name; c.hasPass = !!m.hasPass;
    const token = clean(m.token, 64);
    if (token) c.token = token;
    addPlayer(c);
  } else if (m.t === "headline") {
    phoneHeadline(c, m.text);
  } else if (m.t === "withdraw") {
    phoneWithdraw(c);
  }
}

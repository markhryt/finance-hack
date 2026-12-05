// Operator auto-play (start/stop). Stub: #12 fills it in.
import type { OpMsg } from "../../shared/types.ts";

export function handleAutoplay(m: Extract<OpMsg, { t: "autoplay" }>) {
  console.log(`[server] autoplay ${m.on ? "start" : "stop"} requested (not implemented yet)`);
}

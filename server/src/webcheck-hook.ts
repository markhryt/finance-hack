// Attaches the You.com live web check (webcheck.ts) to the server's event stream, through the same listener hook the
// graded-response ladder uses. When a Trust Card goes out, search the web and send the card again with one web reason
// on top. Off without YDC_API_KEY. A late answer after a reset or a rewind is dropped.
import type { TrustData } from "../../shared/types.ts";
import { emit, onEmit, state } from "./state.ts";
import { webCheck, withWebFactor } from "./webcheck.ts";

async function webFollowUp(trust: TrustData) {
  const world = state.world, post = world.posts.find((p) => p.id === trust.postId);
  const check = post && await webCheck(post.text).catch(() => null);
  // The sim makes a new world object every tick, so compare the run and the post, not the object.
  if (check && post && state.world.runId === world.runId && state.world.safety && state.world.posts.some((p) => p.id === trust.postId && p.text === post.text))
    emit("trust", { ...withWebFactor(trust, check) });
}

onEmit((kind, data) => { if (kind === "trust" && !data.webCheck) void webFollowUp(data as unknown as TrustData); });

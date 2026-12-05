// Ambient news: harmless filler posts on the ticker while the street is quiet. They ride the `post` event with `ambient: true`,
// are never injected into the sim (no world.posts entry, no Patient Zero), and stop for good once a Headline is live.
import { AMBIENT_MS } from "./config.ts";
import { emit, state } from "./state.ts";

const LINES: [text: string, poster: string][] = [
  ["Local bakery wins regional award for best sourdough.", "@cityscope"],
  ["Council approves new bike lanes along Main Street.", "@cityscope"],
  ["Weather: clear skies and mild temperatures expected all week.", "@weather_now"],
  ["Farmers market returns to the riverfront this Saturday.", "@cityscope"],
  ["Library extends evening hours for exam season.", "@cityscope"],
  ["Commuters report smooth traffic on the east bridge this morning.", "@metro_updates"],
];

let n = 0;
export function ambientTick() {
  const { world } = state;
  if (world.phase !== "idle" || state.preHeadline || world.bank.failed) return;
  const [text, poster] = LINES[n % LINES.length];
  emit("post", { id: `ambient-${n++}`, text, poster, isJudge: false, ambient: true });
}

if (AMBIENT_MS > 0) setInterval(ambientTick, AMBIENT_MS).unref();

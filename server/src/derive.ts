// Payload builders for the events the server emits itself, plus the Headline listener list. Owned next by #7 (edits only the builders and listeners).
import type { Depositor, World } from "../../shared/types.ts";
import { FALSE_CLAIM } from "./config.ts";

export type HeadlineListener = (h: { text: string; poster: string; world: World }) => void;
const listeners: HeadlineListener[] = [];
// shock() calls every listener once a Headline has landed in the world.
export const onHeadline = (fn: HeadlineListener) => { listeners.push(fn); };
export const fireHeadline = (h: Parameters<HeadlineListener>[0]) => { for (const fn of listeners) fn(h); };

export const postPayload = (w: World, text: string, poster: string) => ({ id: w.posts.at(-1)?.id, text, poster });
export const spikePayload = (w: World) => ({ phase: w.phase });
export const recallPayload = (w: World) => ({ passHolders: w.depositors.filter((d) => d.hasPass).length });
export const blockedPayload = () => ({ claim: FALSE_CLAIM, reason: "Not verified. Insurance limit is $250,000." });
export const withdrawalPayload = (d: Pick<Depositor, "id" | "name">, amount: number) => ({ id: d.id, name: d.name, amount });
